import { showNpcCaption } from "../kit/npcCaption";
import * as THREE from "three";
import { loadAds } from "../../content/ads";
import { courseAdOpened } from "../../content/ads/course";
import { bindAdRadio } from "../../content/ads/radio";
import type { Ad } from "../../content/ads/types";
import type { Sentence } from "../../convo/compose";
import { useStore, type HudState } from "../../state/store";
import { PassingLine } from "../life/passingLine";
import { AdBoard, BoardAtlas } from "./board";
import { adFaceRect, adHeadlineView, clearReadingView, opaqueAdScenery } from "./audit";
import { announce } from "./megaphone";
import { AdRotation } from "./rotation";
import { AD_SPOTS, adView } from "./spots";
import { boardTextureSizes, READING_TEXTURE } from "./printLayout";
import { readingBoard, type ReadingViewport } from "./readingView";
import { AD_STANDS } from "./stands";
import { PerifoneoTruck } from "./truck";

const BOARD_FAR = 34;
const READ_DISTANCE = 3.2;
const TRUCK_NEAR = 29;
const TRUCK_AWAY = 48;
const captionTime = () => performance.now() / 1000;

interface AdFrame {
  dt: number;
  zone: string;
  camera: THREE.PerspectiveCamera;
  position: THREE.Vector3;
  observable: boolean;
  truckAllowed: boolean;
  inSight: (camera: THREE.Vector3, point: THREE.Vector3) => boolean;
}

interface ReadingFrame extends ReadingViewport {
  dt: number;
  zone: string;
  player: THREE.Vector3;
  heading: number;
  moving: boolean;
  allowed: boolean;
  reduced: boolean;
  scenery: THREE.Group;
  inside: (position: THREE.Vector3) => boolean;
}

export async function loadTownAds(scene: THREE.Scene, halt: () => void, active: () => boolean) {
  const ads = await loadAds();
  if (ads.length && active()) return new TownAds(ads, scene, halt, true);
}

export class TownAds {
  private readonly atlases: BoardAtlas[];
  private readonly boards: AdBoard[];
  private readonly truck = new PerifoneoTruck();
  private readonly truckSpot = AD_SPOTS.find(({ kind }) => kind === "truck")!;
  private readonly rotation: AdRotation;
  private readonly disposeRadio: () => void;
  private readonly frustum = new THREE.Frustum();
  private readonly matrix = new THREE.Matrix4();
  private readonly offset = new THREE.Vector3();
  private readonly sight = new THREE.Vector3();
  private readonly byId: Map<string, Ad>;
  private time = 0;
  private playTime = 0;
  private zone = "";
  private nextObserve = 0;
  private truckAllowed = false;
  private truckAd?: Ad;
  private devTruckAd?: Ad;
  private truckCall?: AbortController;
  private clearTruckCaption?: () => void;
  private readonly truckCaptions: NonNullable<HudState["truckAd"]>[] = [];
  private truckCalled = false;
  private player?: THREE.Vector3;
  private origin?: { zone: string; x: number; z: number };
  private readingAtlas?: BoardAtlas;
  private cardBoard?: AdBoard;
  private waitingFor?: AdBoard;
  private stillTime = 0;
  private attempted = false;
  private reading?: { board: AdBoard; camera: THREE.PerspectiveCamera; elapsed: number; zone: string };
  private readingSpot: string | null = null;

  constructor(ads: readonly Ad[], scene: THREE.Scene, private halt: () => void, inSteps = false) {
    this.byId = new Map(ads.map((ad) => [ad.id, ad]));
    this.rotation = new AdRotation(ads, useStore.getState().progress.adsSeen, (value) => {
      useStore.getState().updateProgress((progress) => { progress.adsSeen = value; });
    }, Math.random, courseAdOpened);
    const mounts = AD_SPOTS.filter(({ kind }) => kind !== "radio" && kind !== "truck");
    this.atlases = boardTextureSizes(mounts).map(({ width, height }, index) =>
      new BoardAtlas(width, height, 1, mounts[index].kind === "wall"));
    this.boards = mounts.map((spot, index) => {
      const board = new AdBoard(spot, this.atlases[index], 0, inSteps);
      scene.add(board.mesh);
      return board;
    });
    scene.add(this.truck.mesh);
    const radioSpot = AD_SPOTS.find(({ kind }) => kind === "radio")!;
    this.disposeRadio = bindAdRadio({
      available: (ad) => this.rotation.available(ad, radioSpot.id),
      broadcast: (ad) => {
        this.rotation.release(radioSpot.id);
        if (ad) this.rotation.place(radioSpot, ad, this.time);
      },
      mark: (ad) => this.rotation.mark(ad),
    });
    document.addEventListener("visibilitychange", this.stopWhenHidden);
  }

  update({ camera, dt, position, observable, truckAllowed, zone, inSight }: AdFrame) {
    this.time += dt;
    this.player = position;
    this.truckAllowed = truckAllowed;
    const { hud, conv } = useStore.getState();
    if (hud.panel === "ad" && (conv.active || (this.origin &&
        (zone !== this.origin.zone || Math.hypot(position.x - this.origin.x, position.z - this.origin.z) > READ_DISTANCE)))) {
      useStore.getState().setHud({ panel: null });
    }
    if (zone !== this.zone) {
      this.zone = zone;
      this.nextObserve = 0;
      for (const board of this.boards) board.mesh.visible = board.printed && this.inZone(board);
    }
    for (const board of this.boards) if (board.work(3)) {
      board.mesh.visible = board.printed && this.inZone(board);
      break;
    }

    if (truckAllowed) {
      this.playTime += dt;
      if (this.devTruckAd) {
        this.startTruck(this.devTruckAd);
        this.devTruckAd = undefined;
      } else if (this.truck.due(this.playTime)) this.startTruck();
    } else if (zone !== "town") this.devTruckAd = undefined;
    const moving = this.truck.update(this.playTime, truckAllowed);
    const truckDistance = this.truck.mesh.position.distanceTo(position);
    if (!moving) this.suspendTruck();
    else if (truckDistance > TRUCK_AWAY) this.endCall();
    else if (!this.truckCalled && !this.clearTruckCaption && this.truckAd && truckDistance <= TRUCK_NEAR &&
        inSight(camera.position, this.sight.copy(this.truck.mesh.position).setY(this.truck.mesh.position.y + 1.6))) this.call(this.truckAd);

    if (this.time < this.nextObserve) return;
    this.nextObserve = this.time + 0.12;
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const visible: { board: AdBoard; distance: number }[] = [];
    for (const board of this.boards) {
      if (!this.inZone(board)) { this.away(board); continue; }
      const distance = Math.hypot(position.x - board.center.x, position.z - board.center.z);
      if (board === this.reading?.board && hud.panel === "ad" && board === this.cardBoard) {
        this.rotation.observe(board.spot.id, true, true, this.time);
        continue;
      }
      const range = board.spot.kind === "billboard" && board.spot.size[0] >= 5 ? 72 : BOARD_FAR;
      const onScreen = observable && distance <= range && this.frustum.intersectsSphere(board.bounds)
        && this.front(board, camera.position)
        && inSight(camera.position, this.sight.copy(board.center).addScaledVector(board.normal, 0.16));
      if (onScreen) visible.push({ board, distance });
      else this.away(board);
    }

    visible.sort((a, b) => a.distance - b.distance);
    for (const { board, distance } of visible) {
      if (!board.ad || this.rotation.expired(board.spot.id, this.time)) {
        board.set(this.rotation.choose(board.spot, this.time));
      }
      this.rotation.observe(board.spot.id, true, distance <= (board.spot.distance ?? 5) + 2, this.time);
    }
    if (this.truckAd) {
      const visible = moving && truckDistance < TRUCK_NEAR && this.frustum.intersectsObject(this.truck.mesh) &&
        inSight(camera.position, this.sight.copy(this.truck.mesh.position).setY(this.truck.mesh.position.y + 1.6));
      this.rotation.observe(this.truckSpot.id, visible, visible, this.time);
    }
  }

  readingView(frame: ReadingFrame) {
    const { dt, zone, width, height, player, heading, moving, allowed, reduced, scenery, inside } = frame;
    const { hud } = useStore.getState();
    const card = hud.panel === "ad";
    // The card clears the prompt. Bridge the HUD tick that restores it after the card closes.
    const closing = !hud.panel && !hud.prompt && this.cardBoard === this.waitingFor;
    const id = card || closing ? this.cardBoard?.spot.id : hud.prompt?.adSpotId;
    const board = allowed && !moving && id ? this.boards.find((b) => b.spot.id === id && readingBoard(b.spot)) : undefined;
    const candidate = board && this.facingBoard(board, player, heading) ? board : undefined;
    if (!card && (hud.prompt || candidate !== this.cardBoard)) this.cardBoard = undefined;
    if (candidate !== this.waitingFor) {
      this.waitingFor = candidate;
      this.stillTime = 0;
      this.attempted = false;
    } else if (candidate) this.stillTime += dt;

    if (this.reading && (!allowed || this.reading.zone !== zone)) this.releaseReadingView();
    if (this.reading && (this.reading.camera.view?.fullWidth !== width || this.reading.camera.view?.fullHeight !== height)) {
      this.releaseReadingView();
      this.attempted = false;
    }
    if (candidate && !this.reading && this.stillTime >= 0.4 && !this.attempted) {
      this.attempted = true;
      const meshes = opaqueAdScenery(scenery, new THREE.PerspectiveCamera());
      const camera = clearReadingView(candidate, player, frame, meshes, inside);
      if (camera) {
        this.readingAtlas ??= new BoardAtlas(READING_TEXTURE.width, READING_TEXTURE.height, 1, true);
        candidate.useAtlas(this.readingAtlas, true);
        this.reading = { board: candidate, camera, elapsed: 0, zone };
        useStore.getState().setHud({ adReadingView: true });
      }
    }
    const shot = this.reading;
    const active = !!shot && candidate === shot.board;
    this.readingSpot = active ? shot.board.spot.id : null;
    if (!shot) return;
    const step = dt / (reduced ? 0.13 : 0.6);
    shot.elapsed = THREE.MathUtils.clamp(shot.elapsed + (active ? step : -step), 0, 1);
    if (shot.elapsed === 0 && !active) { this.releaseReadingView(); return; }
    return { camera: shot.camera, weight: THREE.MathUtils.smoothstep(shot.elapsed, 0, 1) };
  }

  private releaseReadingView() {
    if (!this.reading) return;
    const { board } = this.reading;
    board.useAtlas(this.atlases[this.boards.indexOf(board)], false);
    this.reading = undefined;
    this.readingSpot = null;
    useStore.getState().setHud({ adReadingView: undefined });
  }

  cancelReadingView() {
    this.releaseReadingView();
    this.waitingFor = this.cardBoard = undefined;
    this.stillTime = 0;
    this.attempted = false;
  }

  private startTruck(ad?: Ad) {
    const selected = ad ?? this.rotation.choose(this.truckSpot, this.time);
    if (!selected || !this.rotation.place(this.truckSpot, selected, this.time)) return false;
    this.endCall();
    this.truckAd = selected;
    this.truckCalled = false;
    this.truck.start(this.playTime, this.player);
    return true;
  }

  private call(ad: Ad) {
    this.truckCalled = true;
    const call = this.truckCall = new AbortController();
    void announce(ad, call.signal, (line, sentence, playback) => this.showTruckCaption(ad, line, sentence, playback))
      .catch(() => {}).finally(() => { if (this.truckCall === call) this.endCall(); });
  }

  private showTruckCaption(ad: Ad, line: number, sentence: Sentence, playback?: Promise<boolean>) {
    const finishCaption = showNpcCaption({ key: `${ad.id}:${line}`, sentence, situationId: "street", sourceLabel: ad.sponsor });
    void playback?.then((played) => { if (played) finishCaption?.(); });
    const gloss = sentence.units.map((unit) => unit.lt).join(" ");
    const natural = useStore.getState().settings.ltNatural ? sentence.nat : undefined;
    const translation = natural ? `${gloss} ${natural}` : gloss;
    const passing = new PassingLine(sentence.en, translation, captionTime(), true);
    passing.trackVoice(playback, captionTime);
    this.truckCaptions.push({ ad, line, passing, open: () => this.open(ad, this.player) });
    if (!this.clearTruckCaption) this.nextTruckCaption();
  }

  private nextTruckCaption() {
    // The truck keeps speaking as it passes. Readers get the full hold for each line.
    const caption = this.truckCaptions.shift();
    useStore.getState().setHud({ truckAd: caption });
    if (!caption) return;
    const { passing } = caption;
    passing.show(captionTime());
    let timer: ReturnType<typeof setTimeout> | undefined;
    const clear = () => {
      clearTimeout(timer);
      unsubscribe();
      this.clearTruckCaption = undefined;
      this.nextTruckCaption();
    };
    const refresh = () => {
      clearTimeout(timer);
      const remaining = passing.remaining(captionTime());
      if (remaining <= 0) clear();
      else if (Number.isFinite(remaining)) timer = setTimeout(refresh, Math.ceil(remaining * 1000));
    };
    const unsubscribe = passing.subscribe(refresh);
    this.clearTruckCaption = clear;
    refresh();
  }

  private endCall() {
    this.truckCall?.abort();
    this.truckCall = undefined;
  }

  private stopWhenHidden = () => { if (document.hidden) this.suspendTruck(); };

  suspendTruck() {
    if (!this.truckAd) return;
    this.truckAllowed = false;
    this.truck.update(this.playTime, false);
    this.truckAd = undefined;
    this.rotation.release(this.truckSpot.id);
    this.endCall();
  }

  /** Keep nearby names readable beside the print instead of over it. */
  tagObstacles(camera: THREE.PerspectiveCamera, width: number, height: number,
    boxes: { x0: number; x1: number; y0: number; y1: number }[]) {
    for (const board of this.boards) {
      if (!board.mesh.visible || !this.front(board, camera.position) || board.center.distanceToSquared(camera.position) > 34 ** 2) continue;
      const rect = adFaceRect(board, camera, width, height);
      if (!rect.inDepth || rect.left >= width || rect.top >= height || rect.right <= 0 || rect.bottom <= 0) continue;
      boxes.push({ x0: rect.left - 4, x1: rect.right + 4, y0: rect.top - 4, y1: rect.bottom + 4 });
    }
  }

  prompt(position: THREE.Vector3, heading: number, limit: number) {
    let best: { id: string; distance: number } | undefined;
    for (const board of this.boards) {
      const distance = this.readDistance(board, position);
      if (distance >= Math.min(this.reach(board), best?.distance ?? limit)) continue;
      if (!this.facingBoard(board, position, heading, distance)) continue;
      best = { id: board.spot.id, distance };
    }
    return best;
  }

  private facingBoard(board: AdBoard, position: THREE.Vector3, heading: number, distance = this.readDistance(board, position)) {
    const dx = board.center.x - position.x, dz = board.center.z - position.z;
    return distance < this.reach(board) && dx * Math.sin(heading) + dz * Math.cos(heading) >= distance * 0.32;
  }

  /** How near E / „Skaityti“ reach: a step, or from the board's own reading spot (its approach) where that is further, as
   *  for shop windows behind a counter and the roadside billboards (b41: some approach spots were out of reach). */
  private reach(board: AdBoard) {
    const to = board.spot.approach?.[1];
    return to ? Math.min(18, Math.max(READ_DISTANCE, Math.hypot(board.center.x - to[0], board.center.z - to[1]) + 0.6)) : READ_DISTANCE;
  }

  private readDistance(board: AdBoard, position: THREE.Vector3) {
    if (!board.ad || !board.mesh.visible || !this.inZone(board) || !this.front(board, position) ||
        Math.abs(position.y + 1.4 - board.center.y) > (board.spot.kind === "billboard" ? 3.6 : 2.8)) return Infinity;
    return Math.hypot(board.center.x - position.x, board.center.z - position.z);
  }

  read(id: string, position: THREE.Vector3) {
    const board = this.boards.find((candidate) => candidate.spot.id === id);
    return !!board && this.readDistance(board, position) < this.reach(board) && this.open(board.ad, position, board);
  }

  click(ray: THREE.Raycaster, position: THREE.Vector3, inSight: AdFrame["inSight"]) {
    const targets = this.boards.filter((board) => board.mesh.visible && !!board.ad && this.front(board, ray.ray.origin));
    for (const board of targets) board.mesh.updateMatrixWorld();
    this.truck.mesh.updateMatrixWorld();
    const meshes = targets.map((board) => board.mesh as THREE.Mesh);
    if (this.truck.mesh.visible) meshes.push(this.truck.mesh);
    const hit = ray.intersectObjects(meshes, false)[0];
    if (!hit) return false;
    if (hit.object === this.truck.mesh) {
      return position.distanceTo(this.truck.mesh.position) <= TRUCK_NEAR &&
        inSight(ray.ray.origin, hit.point) && this.open(this.truckAd, position);
    }
    const board = targets.find((target) => target.mesh === hit.object);
    if (!board || Math.hypot(position.x - board.center.x, position.z - board.center.z) > BOARD_FAR
        || !inSight(ray.ray.origin, this.sight.copy(hit.point).addScaledVector(board.normal, 0.14))) return false;
    return this.open(board.ad, position, board);
  }

  private inZone(board: AdBoard) { return (board.spot.zone ?? "town") === this.zone; }

  private front(board: AdBoard, p: THREE.Vector3) {
    return this.offset.subVectors(p, board.center).dot(board.normal) > 0.08;
  }

  private open(ad: Ad | undefined, p?: THREE.Vector3, board?: AdBoard) {
    const state = useStore.getState();
    if (!ad || state.conv.active || (state.hud.panel && state.hud.panel !== "ad")) return false;
    this.halt();
    this.cardBoard = board === this.waitingFor || state.hud.prompt?.adSpotId === board?.spot.id ? board : undefined;
    this.origin = p && { zone: this.zone, x: p.x, z: p.z };
    this.rotation.mark(ad);
    this.suspendTruck();
    state.setHud({ panel: "ad", ad, prompt: null });
    return true;
  }

  private away(board: AdBoard) {
    const { id } = board.spot;
    this.rotation.observe(id, false, false, this.time);
    if (this.rotation.expired(id, this.time)) this.clear(board);
  }

  private clear(board: AdBoard) {
    this.rotation.release(board.spot.id);
    board.set(undefined);
  }

  dispose() {
    document.removeEventListener("visibilitychange", this.stopWhenHidden);
    this.cancelReadingView();
    this.suspendTruck();
    this.truckCaptions.length = 0;
    this.clearTruckCaption?.();
    this.disposeRadio();
    for (const board of this.boards) board.dispose();
    for (const atlas of this.atlases) atlas.dispose();
    this.readingAtlas?.dispose();
    this.truck.dispose();
    if (useStore.getState().hud.panel === "ad") useStore.getState().setHud({ panel: null });
  }

  dev(camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
    // The truck-only ad in each learner's deck remains available even when all street boards are occupied.
    const truckAd = [...this.byId.values()].find(({ spots }) => spots.length === 1 && spots[0] === "truck");
    return {
      readingView: () => ({ active: this.readingSpot !== null, spot: this.readingSpot }),
      stands: () => AD_STANDS.map((stand) => ({ ...stand })),
      spots: () => AD_SPOTS.map((spot) => ({
        ...spot, view: adView(spot), eligible: [...this.byId.values()].filter((ad) => ad.spots.includes(spot.kind)).map((ad) => ad.id),
      })),
      show: (spotId: string, adId: string) => {
        const board = this.boards.find((item) => item.spot.id === spotId), ad = this.byId.get(adId);
        if (!board || !ad?.spots.includes(board.spot.kind)) return false;
        const existing = this.boards.find((item) => item !== board && item.ad === ad);
        if (existing && ad.subject !== "tomas") this.clear(existing);
        if (!this.rotation.place(board.spot, ad, this.time)) return false;
        board.set(ad);
        board.mesh.visible = this.inZone(board);
        return true;
      },
      open: (adId: string) => this.open(this.byId.get(adId)),
      seen: () => this.rotation.seen(),
      truckNow: () => {
        if (this.zone !== "town" || !truckAd) return false;
        // Wait for the next eligible frame after a room transition or the reading card closes.
        this.endCall();
        this.devTruckAd = truckAd;
        return true;
      },
      state: (measure: boolean | string = false) => {
        camera.updateMatrixWorld();
        this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        const { clientWidth: width, clientHeight: height } = renderer.domElement;
        const meshes = [...this.boards.map((board) => board.mesh as THREE.Mesh), this.truck.mesh].filter((mesh) => mesh.visible);
        const selected = typeof measure === "string" ? this.boards.find((board) => board.spot.id === measure) : undefined;
        const chosen = selected?.mesh ?? (measure === this.truckSpot.id ? this.truck.mesh : undefined);
        let calls: { before: number; after: number } | undefined;
        let townCalls: typeof calls;
        if (measure) {
          try {
            meshes.forEach((mesh) => { mesh.visible = false; });
            renderer.render(scene, camera);
            const townBefore = renderer.info.render.calls;
            meshes.forEach((mesh) => { mesh.visible = true; });
            let before = townBefore;
            if (chosen && meshes.includes(chosen)) {
              chosen.visible = false;
              renderer.render(scene, camera);
              before = renderer.info.render.calls;
              chosen.visible = true;
            }
            renderer.render(scene, camera);
            const after = renderer.info.render.calls;
            calls = { before, after };
            townCalls = { before: townBefore, after };
          } finally {
            meshes.forEach((mesh) => { mesh.visible = true; });
          }
        }
        const opaque = selected && opaqueAdScenery(scene, camera);
        return {
          time: this.time, zone: this.zone, calls, townCalls,
          truck: this.truck.mesh.visible ? { position: this.truck.mesh.position.toArray(), ad: this.truckAd?.id } : undefined,
          boards: this.boards.map((board) => {
            const { spot, ad, center, mesh, pictureReady, pictureSettled } = board;
            return { id: spot.id, ad: ad?.id, visible: mesh.visible, center: center.toArray(), pictureReady, pictureSettled,
              onScreen: mesh.visible && this.frustum.intersectsSphere(board.bounds),
              ...adHeadlineView(board, camera, width, height, selected === board ? opaque : undefined) };
          }),
        };
      },
    };
  }
}
