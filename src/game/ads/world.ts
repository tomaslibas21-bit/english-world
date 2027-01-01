import * as THREE from "three";
import { loadAds } from "../../content/ads";
import { courseAdOpened } from "../../content/ads/course";
import { bindAdRadio } from "../../content/ads/radio";
import type { Ad } from "../../content/ads/types";
import { useStore } from "../../state/store";
import { AdBoard, BoardAtlas } from "./board";
import { adAircraftView, adFaceRect, adHeadlineView, clearReadingView, frameAdTow, opaqueAdScenery } from "./audit";
import { boardTextureSizes, READING_TEXTURE } from "./printLayout";
import { readingBoard, type ReadingViewport } from "./readingView";
import { AD_STANDS } from "./stands";
import { BannerPlane } from "./plane";
import { AD_SPOTS, PLANE_SPOT, RADIO_SPOT, adView } from "./spots";
import { AdRotation } from "./rotation";

const BOARD_FAR = 34;
const READ_DISTANCE = 3.2;

interface AdFrame {
  dt: number;
  zone: string;
  camera: THREE.PerspectiveCamera;
  position: THREE.Vector3;
  observable: boolean;
  planeAllowed: boolean;
  inSight?: (camera: THREE.Vector3, point: THREE.Vector3) => boolean;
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
  if (active()) return new TownAds(ads, scene, halt, true);
}

export class TownAds {
  private readonly atlases: BoardAtlas[];
  private readonly boards: AdBoard[];
  private readonly plane: BannerPlane;
  private readonly banner: AdBoard;
  private readonly rotation: AdRotation;
  private readonly disposeRadio: () => void;
  private readonly frustum = new THREE.Frustum();
  private readonly matrix = new THREE.Matrix4();
  private readonly offset = new THREE.Vector3();
  private readonly sightPoint = new THREE.Vector3();
  private readonly byId: Map<string, Ad>;
  private time = 0;
  private zone = "";
  private planeAllowed = false;
  private nextObserve = 0;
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
    this.atlases = boardTextureSizes(mounts).map(({ width, height }) => new BoardAtlas(width, height, 1));
    this.boards = mounts.map((spot, index) => {
      const board = new AdBoard(spot, this.atlases[index], 0, inSteps);
      scene.add(board.mesh);
      return board;
    });
    this.banner = this.boards.find((board) => board.spot === PLANE_SPOT)!;
    this.plane = new BannerPlane(this.banner);
    scene.add(this.plane.craft);
    this.disposeRadio = bindAdRadio({
      available: (ad) => this.rotation.available(ad, RADIO_SPOT.id),
      broadcast: (ad) => {
        this.rotation.release(RADIO_SPOT.id);
        if (ad) this.rotation.place(RADIO_SPOT, ad, this.time);
      },
      mark: (ad) => this.rotation.mark(ad),
    });
  }

  update(frame: AdFrame) {
    const { camera, dt, position, observable, planeAllowed, zone, inSight } = frame;
    this.time += dt;
    this.planeAllowed = planeAllowed;
    const { hud, conv } = useStore.getState();
    if (hud.panel === "ad" && (conv.active || (this.origin &&
        (zone !== this.origin.zone || Math.hypot(position.x - this.origin.x, position.z - this.origin.z) > READ_DISTANCE)))) {
      useStore.getState().setHud({ panel: null });
    }
    if (zone !== this.zone) {
      this.zone = zone;
      this.nextObserve = 0;
      for (const board of this.boards) board.mesh.visible = board !== this.banner && board.printed && this.inZone(board);
    }
    for (const board of this.boards) if (board.work(3)) {
      board.mesh.visible = board.printed && this.inZone(board);
      break;
    }
    if (planeAllowed && this.plane.due(this.time)) {
      const ad = this.rotation.choose(PLANE_SPOT, this.time);
      if (ad) { this.banner.set(ad); this.plane.start(this.time); }
    }
    const flying = this.plane.update(this.time, planeAllowed, !!this.banner.ad);
    this.banner.mesh.visible = flying && !!this.banner.ad;
    if (!flying && this.banner.ad) this.clear(this.banner);

    if (this.time < this.nextObserve) return;
    this.nextObserve = this.time + 0.12;
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const visible: { board: AdBoard; distance: number }[] = [];
    for (const board of this.boards) {
      const banner = board === this.banner;
      if (banner ? !flying : !this.inZone(board)) {
        if (!banner) this.away(board);
        continue;
      }
      const distance = Math.hypot(position.x - board.center.x, position.z - board.center.z);
      if (board === this.reading?.board && hud.panel === "ad" && board === this.cardBoard) {
        this.rotation.observe(board.spot.id, true, true, this.time);
        continue;
      }
      const range = banner ? 100 : board.spot.kind === "billboard" ? 70 : BOARD_FAR;
      const onScreen = observable && distance <= range && this.frustum.intersectsSphere(board.bounds)
        && (banner || this.front(board, camera.position))
        && (!inSight || inSight(camera.position, this.sightPoint.copy(board.center).addScaledVector(board.normal, banner ? 0 : 0.45)));
      // The overhead room camera can see the front of the bus while the learner is already behind it.
      const approach = !banner && board.spot.approach?.[1];
      const atReadingPoint = approach && this.front(board, position) && Math.hypot(position.x - approach[0], position.z - approach[1]) < 1;
      if (onScreen || (observable && atReadingPoint)) visible.push({ board, distance });
      else if (banner) this.rotation.observe(board.spot.id, false, false, this.time);
      else this.away(board);
    }

    // The nearest empty mounts get first choice when the set has fewer ads than mounts.
    visible.sort((a, b) => a.distance - b.distance);
    for (const { board, distance } of visible) {
      if (board !== this.banner && (!board.ad || this.rotation.expired(board.spot.id, this.time))) {
        const selected = this.rotation.choose(board.spot, this.time);
        board.set(selected);
        board.mesh.visible = board.printed;
      }
      const near = distance <= (board === this.banner ? 45 : (board.spot.distance ?? 5) + 2);
      this.rotation.observe(board.spot.id, true, near, this.time);
    }
  }

  readingView(frame: ReadingFrame) {
    const { dt, zone, width, height, player, heading, moving, allowed, reduced, scenery, inside } = frame;
    const { hud } = useStore.getState();
    const ready = allowed && !hud.fade;
    const card = hud.panel === "ad";
    // The card clears the prompt. Bridge the HUD tick that restores it after the card closes.
    const closing = !hud.panel && !hud.prompt && this.cardBoard === this.waitingFor;
    const id = card || closing ? this.cardBoard?.spot.id : hud.prompt?.adSpotId;
    const board = ready && !moving && id ? this.boards.find((b) => b.spot.id === id && readingBoard(b.spot)) : undefined;
    const candidate = board && this.facingBoard(board, player, heading) ? board : undefined;
    if (!card && (hud.prompt || candidate !== this.cardBoard)) this.cardBoard = undefined;
    if (candidate !== this.waitingFor) {
      this.waitingFor = candidate;
      this.stillTime = 0;
      this.attempted = false;
    } else if (candidate) this.stillTime += dt;

    if (this.reading && (!ready || this.reading.zone !== zone)) this.releaseReadingView();
    if (this.reading && (this.reading.camera.view?.fullWidth !== width || this.reading.camera.view?.fullHeight !== height)) {
      this.releaseReadingView();
      this.attempted = false;
    }
    if (candidate && !this.reading && this.stillTime >= 0.4 && !this.attempted) {
      this.attempted = true;
      const meshes = opaqueAdScenery(scenery, new THREE.PerspectiveCamera());
      const camera = clearReadingView(candidate, player, frame, meshes, inside);
      if (camera) {
        this.readingAtlas ??= new BoardAtlas(READING_TEXTURE.width, READING_TEXTURE.height, 1);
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

  /** Keep nearby names readable beside the print instead of over it. */
  tagObstacles(camera: THREE.PerspectiveCamera, width: number, height: number,
    boxes: { x0: number; x1: number; y0: number; y1: number }[]) {
    for (const board of this.boards) {
      if (board === this.banner || !board.mesh.visible || !this.front(board, camera.position) || board.center.distanceToSquared(camera.position) > 34 ** 2) continue;
      const rect = adFaceRect(board, camera, width, height);
      if (!rect.inDepth || rect.left >= width || rect.top >= height || rect.right <= 0 || rect.bottom <= 0) continue;
      boxes.push({ x0: rect.left - 4, x1: rect.right + 4, y0: rect.top - 4, y1: rect.bottom + 4 });
    }
  }

  prompt(position: THREE.Vector3, heading: number, limit: number) {
    let best: { id: string; distance: number } | undefined;
    for (const board of this.boards) {
      const distance = this.readDistance(board, position);
      if (distance >= Math.min(best?.distance ?? limit, this.reach(board))) continue;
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
    if (board === this.banner || !board.ad || !board.mesh.visible || !this.inZone(board) ||
        !this.front(board, position) || Math.abs(position.y + 1.4 - board.center.y) > (board.spot.kind === "billboard" ? 3.6 : 2.8)) return Infinity;
    return Math.hypot(board.center.x - position.x, board.center.z - position.z);
  }

  read(id: string, position: THREE.Vector3) {
    const board = this.boards.find((candidate) => candidate.spot.id === id);
    return !!board && this.readDistance(board, position) < this.reach(board) && this.open(board.ad, position, board);
  }

  click(ray: THREE.Raycaster, position: THREE.Vector3, inSight?: AdFrame["inSight"]) {
    const targets = this.boards.filter((board) => board.mesh.visible && !!board.ad &&
        (board === this.banner || this.front(board, ray.ray.origin)));
    for (const board of targets) board.mesh.updateMatrixWorld();
    this.plane.craft.updateMatrixWorld();
    const hit = ray.intersectObjects([...targets.map((board) => board.mesh), ...(this.plane.craft.visible ? [this.plane.craft] : [])], false)[0];
    if (!hit) return false;
    const board = hit.object === this.plane.craft ? this.banner : targets.find((target) => target.mesh === hit.object);
    if (!board || (board !== this.banner && Math.hypot(position.x - board.center.x, position.z - board.center.z) > BOARD_FAR)
        || (inSight && !inSight(ray.ray.origin, this.sightPoint.copy(hit.point).addScaledVector(board.normal, board === this.banner ? 0 : 0.45)))) return false;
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
    this.cancelReadingView();
    this.disposeRadio();
    for (const board of this.boards) board.dispose();
    for (const atlas of this.atlases) atlas.dispose();
    this.readingAtlas?.dispose();
    this.plane.dispose();
    if (useStore.getState().hud.panel === "ad") useStore.getState().setHud({ panel: null });
  }

  dev(camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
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
        board.mesh.visible = board !== this.banner && board.printed && this.inZone(board);
        return true;
      },
      open: (adId: string) => this.open(this.byId.get(adId)),
      seen: () => this.rotation.seen(),
      planeNow: () => {
        if (!this.planeAllowed) return false;
        const ad = this.banner.ad ?? this.rotation.choose(PLANE_SPOT, this.time);
        if (!ad) return false;
        this.banner.set(ad);
        this.plane.start(this.time, true);
        return true;
      },
      framePlane: () => {
        if (!this.banner.mesh.visible || !this.plane.craft.visible) return undefined;
        const { clientWidth, clientHeight } = renderer.domElement;
        return frameAdTow(camera, clientWidth, clientHeight, this.banner.mesh, this.plane.craft);
      },
      state: (measure: boolean | string = false) => {
        camera.updateMatrixWorld();
        this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        const { clientWidth: width, clientHeight: height } = renderer.domElement;
        const meshes = [...this.boards.map((board) => board.mesh), this.plane.craft].filter((mesh) => mesh.visible);
        const selected = typeof measure === "string" ? this.boards.find((board) => board.spot.id === measure) : undefined;
        let calls: { before: number; after: number } | undefined;
        let townCalls: typeof calls;
        if (measure) {
          try {
            meshes.forEach((mesh) => { mesh.visible = false; });
            renderer.render(scene, camera);
            const townBefore = renderer.info.render.calls;
            meshes.forEach((mesh) => { mesh.visible = true; });
            let before = townBefore;
            if (selected) {
              selected.mesh.visible = false;
              if (selected === this.banner) this.plane.craft.visible = false;
              renderer.render(scene, camera);
              before = renderer.info.render.calls;
              if (meshes.includes(selected.mesh)) selected.mesh.visible = true;
              if (meshes.includes(this.plane.craft)) this.plane.craft.visible = true;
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
          time: this.time, zone: this.zone, plane: this.plane.craft.visible, calls, townCalls,
          aircraft: this.plane.craft.visible ? this.plane.craft.position.toArray() : undefined,
          aircraftView: selected === this.banner && opaque && this.plane.craft.visible
            ? adAircraftView(this.plane.craft, camera, width, height, opaque) : undefined,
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
