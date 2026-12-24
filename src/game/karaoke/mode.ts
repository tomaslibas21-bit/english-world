import * as THREE from "three";
import { EDITION } from "../../edition";
import { KARAOKE_UI } from "../../content/karaokeCopy";
import type { Radio } from "../../radio/radio";
import type { KaraokeSession } from "../../radio/karaokeSession";
import type { GameCharacter, CharacterJoint } from "../characters";
import type { ModeHost } from "../kit/host";
import type { GameMode, ModeFrame, ModeInput } from "../kit/modes";
import { useKaraoke, resetKaraokeUi } from "./store";
import { KARAOKE_MARK, KARAOKE_PICKUP_LAMP, KARAOKE_PROMPT, aimKaraokeShot, disposeKaraokeMic, karaokeLamp, karaokePreviewShot, karaokeShot, karaokeVoice, makeKaraokeMic, poseKaraokeSinger } from "./stage";
import { audio } from "../audio";
import { loadKaraokeCovers } from "../../radio/songs";
import { reducedMotion } from "../quality";
import { richMiniGame, SIDEWAYS_PHONE } from "../kit/miniGameFeel";
import { KaraokeMicrophone } from "./microphone";

const DESKTOP_STAGE = "(min-width: 900px) and (min-height: 521px)";
const desktopStage = () => typeof matchMedia !== "undefined" && matchMedia(DESKTOP_STAGE).matches;

interface CafeHost {
  room(): THREE.Group | null;
  audience(): GameCharacter[];
  place(x: number, z: number, rot: number): void;
}
type BoothRadio = Pick<Radio, "store" | "init" | "karaokeCatalog" | "karaokeCatalogReady" | "openKaraoke" | "hold" | "release">;

function parkActor(actor: GameCharacter) {
  const position = actor.root.position.clone(), rotation = actor.root.rotation.clone(), scale = actor.root.scale.clone();
  const { anim, watch, steady, attentive, busy, bank, moveSpeed } = actor;
  const joints: CharacterJoint[] = ["body", "head", "armL", "armR", "foreL", "foreR", "legL", "legR", "shinL", "shinR"];
  const poses = joints.map((name) => ({ joint: actor.joint(name), rotation: actor.joint(name).quaternion.clone() }));
  return () => {
    actor.root.position.copy(position);
    actor.root.rotation.copy(rotation);
    actor.root.scale.copy(scale);
    actor.setAnim(anim);
    Object.assign(actor, { watch, steady, attentive, busy, bank, moveSpeed });
    for (const pose of poses) pose.joint.quaternion.copy(pose.rotation);
  };
}

/** What goes on at the microphone, for whoever draws it (real/games/karaoke.ts). */
export interface KaraokeView {
  /** the songs are being looked through; somebody sings */ staged: boolean;
  /** how far the microphone is up (0 to 1), and what else the singer does just now (`poseKaraokeSinger`) */
  hand: number; lift: number; breath: number; listening: number; bow: number; accent: number; lead: number; pickup: number; mark: number; clap: number;
  /** words are being sung; the song is over */ singing: boolean; ended: boolean; /** how strongly the lamps glow */ glow: number;
  /** somebody in the room claps, nods */ applause: boolean; nods: number;
}

export class KaraokeMode implements GameMode {
  readonly id = "karaoke";
  // (the song itself plays on the radio)
  readonly keepsRadio = true;
  readonly cleanScreen = "menu";
  readonly indoorPrompt = true;
  readonly exitLabel = KARAOKE_UI.leave;
  private opened = false;
  private staged = false;
  private request = 0;
  private take: KaraokeSession | null = null;
  private unsubscribe?: () => void;
  private restoreCamera?: () => void;
  private restorePlayer?: () => void;
  private restoreActors: (() => void)[] = [];
  private mic?: THREE.Group;
  private docked?: THREE.Object3D;
  private dockedVisible = true;
  private origin?: { x: number; z: number; rot: number };
  private watched = new THREE.Vector3();
  private pictureHead = new THREE.Vector3();
  private pictureLamp = new THREE.Vector3();
  private openingAccents = false;
  private celebrated = false;
  private effectsPreloaded = false;
  private reacting = false;
  private microphone?: KaraokeMicrophone;
  private captureId = 0;
  private lamp?: ReturnType<typeof karaokeLamp>;
  private lampStrength = 0;
  private tallyUntil = 0;
  private section?: number;
  private guestDelay?: number;
  private lampUntil = 0;
  private hand = 0.24;
  private listening = 0;
  private lead = 0;
  private bowTime = 0;
  private finishGuest?: GameCharacter;
  private reactedSections = new Set<number>();

  constructor(private host: ModeHost, private cafe: CafeHost, private radio: BoothRadio) {}

  get active() { return this.opened; }
  get modal() { return this.opened; }
  get performing() { return this.staged; }
  private shown: Omit<KaraokeView, "staged" | "glow" | "nods"> | null = null;
  view(): KaraokeView | null {
    if (!this.opened) return null;
    const rest = { hand: 0.24, lift: 0, breath: 0, listening: 0, bow: 0, accent: 0, lead: 0, pickup: 0, mark: 0, clap: 0, singing: false, ended: false, applause: false };
    return { ...rest, ...(this.staged ? this.shown : null), staged: this.staged, glow: this.lampStrength, nods: this.reactedSections.size };
  }
  get camera() { return this.opened ? "stage" as const : undefined; }
  available() { return this.radio.store.getState().musicAvailable; }

  prompt(x: number, z: number) {
    if (this.opened || !this.available() || !this.cafe.room()) return null;
    const distance = Math.hypot(x - KARAOKE_PROMPT.x, z - KARAOKE_PROMPT.z);
    return distance <= 1.2 ? { distance, label: KARAOKE_UI.enter, kind: "karaoke" as const } : null;
  }

  start() {
    if (this.opened || !this.available() || !this.cafe.room() || !this.host.canStart(true)) return false;
    this.opened = true;
    const player = this.host.player(), p = player.root.position;
    this.origin = { x: p.x, z: p.z, rot: player.root.rotation.y };
    this.restoreCamera = this.host.rig.parkView();
    this.restorePlayer = parkActor(player);
    this.host.prepare();
    player.moveSpeed = 0;
    player.setAnim("idle");
    this.host.entered(this.id);
    resetKaraokeUi();
    useKaraoke.setState({ phase: "picker" });
    this.previewStage();
    void this.loadCatalog();
    return true;
  }

  private previewStage() {
    const { rig } = this.host;
    rig.stage = karaokePreviewShot();
    rig.mode = "stage";
    rig.cam.zoom = 1;
    rig.cam.clearViewOffset();
    rig.stageSnap();
    rig.applyPose();
  }

  private async loadCatalog() {
    const request = ++this.request;
    useKaraoke.setState({ loading: true, failed: false });
    await Promise.all([this.radio.init(), loadKaraokeCovers().catch(() => { /* paper sleeves remain available */ })]);
    if (!this.opened || request !== this.request) return;
    useKaraoke.setState({ loading: false, failed: !this.radio.karaokeCatalogReady() });
  }

  private startSong(id: string) {
    if (this.staged || useKaraoke.getState().starting || !this.radio.karaokeCatalog().some(({ song }) => song.id === id)) return;
    useKaraoke.setState({ starting: true, startFailed: false });
    this.take ??= this.radio.openKaraoke();
    if (!this.take) {
      const request = ++this.request;
      // Paint the initiating tap once before placing Retry under the same action.
      const failed = () => {
        if (this.opened && request === this.request) useKaraoke.setState({ starting: false, startFailed: true });
      };
      if (typeof requestAnimationFrame === "undefined") failed();
      else requestAnimationFrame(() => requestAnimationFrame(failed));
      return;
    }
    this.unsubscribe?.();
    this.microphone?.dispose();
    this.microphone = new KaraokeMicrophone(this.take, {
      silence: () => audio.silenceForPrivateCapture(),
      hold: () => {
        const reason = `karaoke-private-${++this.captureId}` as const;
        this.radio.hold(reason, true);
        return () => this.radio.release(reason);
      },
    });
    this.celebrated = false;
    this.reactedSections.clear();
    this.section = this.guestDelay = undefined;
    this.tallyUntil = this.lampStrength = 0;
    this.bowTime = this.lampUntil = this.listening = this.lead = 0;
    this.hand = 0.24;
    this.finishGuest = undefined;
    this.unsubscribe = this.take.store.subscribe((state) => {
      if (this.opened && state.status === "closed") this.exit(true);
      if (this.opened && state.status === "ended" && !state.held && !this.celebrated) {
        this.celebrated = true;
        audio.sfx("karaokeApplause", 0.75);
        if (richMiniGame()) {
          this.finishGuest = this.cafe.audience().find((guest) => guest.react);
          if (this.finishGuest) {
            this.reacting = true;
            this.finishGuest.react?.(null);
            this.finishGuest.react?.("clap");
          }
        }
      }
    });
    const take = this.take;
    void take.start(id, useKaraoke.getState().mode);
    if (this.opened) this.stage(take);
  }

  private stage(take: KaraokeSession) {
    const room = this.cafe.room();
    if (!room || !this.opened) { this.exit(true); return; }
    this.staged = true;
    const player = this.host.player();
    this.restoreActors = [player, ...this.cafe.audience()].map(parkActor);
    this.cafe.place(KARAOKE_MARK.x, KARAOKE_MARK.z, KARAOKE_MARK.rot);
    player.root.position.y = KARAOKE_MARK.y;
    player.setAnim("idle");
    player.busy = null;
    this.mic = makeKaraokeMic();
    player.rightHand.add(this.mic);
    poseKaraokeSinger(player, this.mic, { hand: this.hand });
    this.lamp = karaokeLamp(room);
    this.docked = room.getObjectByName("karaoke-docked-mic");
    if (this.docked) { this.dockedVisible = this.docked.visible; this.docked.visible = false; }
    this.host.rig.stage = karaokeShot(this.host.rig.cam.aspect, richMiniGame() && this.cafe.audience().length > 0, desktopStage());
    this.host.rig.cam.zoom = 1;
    this.host.rig.cam.updateProjectionMatrix();
    this.host.rig.mode = "stage";
    this.host.rig.stageSnap();
    this.host.rig.applyPose();
    this.host.rig.cam.updateMatrixWorld(true);
    useKaraoke.setState({ phase: "stage", take, starting: false, sectionTally: null });
  }

  update(frame: ModeFrame) {
    if (!this.opened) return;
    this.take?.tick();
    this.host.updatePose(frame.dt, this.staged ? KARAOKE_MARK.rot : this.origin!.rot);
    if (!this.staged) return;
    const player = this.host.player(), guests = this.cafe.audience();
    const take = this.take;
    if (!take) return;
    const state = take.store.getState();
    const cues = take.cues();
    const seconds = take.position();
    const voice = karaokeVoice(cues, seconds, state.rate ?? 1);
    const reduced = reducedMotion(), rich = richMiniGame();
    const phrase = cues?.phrase, echo = !!state.practice?.turn;
    if (seconds > 0 && cues && !this.effectsPreloaded) {
      this.effectsPreloaded = true;
      audio.preload(["karaokeClap", "karaokeApplause"]);
    }
    if (take.takeClapSound()) audio.sfx("karaokeClap", 0.7);
    const ended = state.status === "ended";
    const now = performance.now();
    if (phrase && this.section !== phrase.section) {
      const completed = state.practice?.completed ?? 0;
      if (this.section !== undefined && completed > 0) {
        this.tallyUntil = now + 700;
        useKaraoke.setState({ sectionTally: completed });
      }
      this.section = phrase.section;
      if (rich && !this.reactedSections.has(phrase.section)) {
        this.reactedSections.add(phrase.section);
        this.reacting = true;
        guests[0]?.react?.("nod");
        this.guestDelay = 0.15;
      }
    }
    if (this.guestDelay !== undefined) {
      if (!cues || !rich) this.guestDelay = undefined;
      else if ((this.guestDelay -= frame.dt) <= 0) {
        guests[1]?.react?.("nod");
        this.guestDelay = undefined;
      }
    }
    if (this.tallyUntil && (now >= this.tallyUntil || state.held || ended)) {
      this.tallyUntil = 0;
      useKaraoke.setState({ sectionTally: null });
    }
    if (!rich && this.reacting) {
      for (const guest of guests) guest.react?.(null);
      this.reacting = false;
    }
    if (ended) this.bowTime = reduced ? 1 : Math.min(1, this.bowTime + frame.dt);
    const bow = ended ? Math.sin(Math.PI * THREE.MathUtils.clamp((this.bowTime - 0.06) / 0.82, 0, 1)) : 0;
    const singing = !!phrase || (!reduced && voice.raised) || (state.curtain === "holding" && state.status === "playing");
    const settle = 1 - Math.exp(-frame.dt / 0.045);
    const frozen = state.status === "paused" && !echo && (!state.curtain || state.curtainPaused);
    const lead = cues?.clap === "ready" || cues?.clap === "now" ? 0.62 + 0.38 * cues.clapLead : 0;
    this.lead = reduced ? +!!lead : THREE.MathUtils.lerp(this.lead, lead, settle);
    if (!frozen || reduced) {
      const hand = singing ? 1 : echo || state.curtain === "holding" ? 0.11 : ended || state.curtain === "fading" ? 0 : 0.24;
      this.hand = reduced ? hand : THREE.MathUtils.lerp(this.hand, hand, settle);
      this.listening = reduced ? +echo : THREE.MathUtils.lerp(this.listening, +echo, settle);
    }
    player.root.position.x = KARAOKE_MARK.x + (rich && phrase ? 0.025 * Math.sin((seconds - phrase.start) * 1.7) : 0);
    this.watched.copy(player.root.position).y += player.height * 0.8;
    for (const guest of guests) {
      guest.watch = this.watched;
      guest.steady = guest.attentive = true;
    }
    player.watch = null;
    player.steady = true;
    if (!cues) this.lampUntil = 0;
    const clap = this.lampUntil > now ? 1 : 0;
    const mark = cues?.mark ?? 0;
    const pose = {
      clap, lead: this.lead, pickup: clap || reduced ? 0 : cues?.pickup ?? 0, mark: reduced ? 0 : mark,
      hand: this.hand, listening: this.listening, bow,
      lift: reduced ? 0 : voice.lift, breath: reduced ? 0 : voice.breath, accent: reduced ? 0 : voice.accent,
    };
    if (this.mic) poseKaraokeSinger(player, this.mic, pose);
    this.shown = { ...pose, singing: !!phrase && !echo, ended, applause: ended && state.status === "ended" };
    this.openingAccents = cues?.dots === 2;
    const accent = cues?.openingAccent;
    const glow = clap || (accent ? 0.65 : mark > 0 ? reduced ? 0.55 : 0.55 * mark : 0);
    if (glow !== this.lampStrength) { this.lampStrength = glow; this.lamp?.(glow); }
    const rig = this.host.rig, shot = rig.stage!;
    const previousX = shot.pos.x, previousZ = shot.pos.z;
    aimKaraokeShot(shot, rig.cam.aspect, rich && guests.length > 0, rich && ended ? this.finishGuest : undefined, !ended && desktopStage());
    if (reduced && (shot.pos.x !== previousX || shot.pos.z !== previousZ)) {
      this.host.rig.stageSnap(); this.host.rig.applyPose(); this.host.rig.cam.updateMatrixWorld(true);
    }
  }

  /** Keep the face below the real title at large text sizes; the lyric card owns the lower picture. */
  frameView(w: number, h: number, headerBottom = 0, readerLeft?: number) {
    const sideways = typeof matchMedia === "undefined" ? w > h && h <= 520 : matchMedia(SIDEWAYS_PHONE).matches;
    const beside = w >= 900 && h > 520 && !!this.take && this.take.store.getState().status !== "ended";
    const shiftX = beside ? (w - (readerLeft ?? w * 0.49)) / 2 : sideways ? w * (EDITION.id === "es" && w >= 700 ? 0.305 : 0.2) : 0;
    const shiftY = sideways || beside ? 0 : h * 0.06;
    const rig = this.host.rig;
    rig.applyViewShift(w, h, shiftX, shiftY);
    rig.cam.updateMatrixWorld(true);
    if (!sideways && headerBottom) {
      const player = this.host.player();
      this.pictureHead.set(KARAOKE_MARK.x, KARAOKE_MARK.y + player.height, KARAOKE_MARK.z).project(rig.cam);
      const headY = (0.5 - this.pictureHead.y * 0.5) * h;
      if (headY < headerBottom + 12) rig.applyViewShift(w, h, shiftX, shiftY - (headerBottom + 12 - headY));
    }
    const accent = this.openingAccents ? document.querySelector<HTMLElement>(".karaoke-pickup") : null;
    if (accent && !accent.style.getPropertyValue("--kk-flight-x")) {
      const { x, y, z } = KARAOKE_PICKUP_LAMP;
      const lamp = this.pictureLamp.set(x, y, z).project(rig.cam);
      const target = accent.parentElement!.getBoundingClientRect();
      accent.style.setProperty("--kk-flight-x", `${(lamp.x + 1) * w / 2 - target.left - target.width / 2}px`);
      accent.style.setProperty("--kk-flight-y", `${(1 - lamp.y) * h / 2 - target.top - target.height / 2}px`);
    }
  }

  private leaveMark() {
    if (!this.staged) return;
    this.staged = false;
    if (this.mic) disposeKaraokeMic(this.mic);
    this.mic = undefined;
    this.lamp?.(-1);
    this.lamp = undefined;
    this.finishGuest = undefined;
    if (this.docked) this.docked.visible = this.dockedVisible;
    this.docked = undefined;
    if (this.origin) this.cafe.place(this.origin.x, this.origin.z, this.origin.rot);
    if (this.reacting) for (const guest of this.cafe.audience()) guest.react?.(null);
    this.reacting = false;
    for (const restore of this.restoreActors) restore();
    this.restoreActors = [];
  }

  private releaseTake() {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.microphone?.dispose();
    this.microphone = undefined;
    this.take?.close();
    this.take = null;
  }

  action(name: string, value?: string | boolean) {
    if (!this.opened) return;
    if (name === "leave") { this.exit(false); return; }
    if (name === "back" || name === "another") {
      if (this.staged) {
        const detail = name === "another" ? null : useKaraoke.getState().detail;
        this.releaseTake();
        this.leaveMark();
        this.previewStage();
        useKaraoke.setState({ phase: "picker", take: null, detail });
      } else if (useKaraoke.getState().detail) {
        this.releaseTake();
        this.request++;
        useKaraoke.setState({ detail: null, take: null, starting: false, startFailed: false });
      } else this.exit(false);
      return;
    }
    if (name === "filter" && typeof value === "string") useKaraoke.setState({ filter: value, scroll: 0, selected: null });
    if (name === "select" && typeof value === "string" && this.radio.karaokeCatalog().some(({ song }) => song.id === value)) {
      useKaraoke.setState({ detail: value, selected: value });
    }
    if (name === "start") {
      const id = useKaraoke.getState().detail;
      if (id) this.startSong(id);
    }
    if (name === "mode" && (value === "along" || value === "echo" || value === "word")) useKaraoke.setState({ mode: value });
    if (name === "catalog-retry") void this.loadCatalog();
    if (name === "clap" && this.take?.clap()) {
      this.lampUntil = performance.now() + 250;
      this.lampStrength = 1;
      this.lamp?.(1);
      if (this.take.takeClapSound()) audio.sfx("karaokeClap", 0.7);
      if (richMiniGame()) {
        const guest = this.cafe.audience()[1];
        if (guest?.react) { guest.react(null); guest.react("clap"); this.reacting = true; }
      }
    }
    if (name === "pause") this.take?.pause();
    if (name === "resume") void this.take?.resume();
    if (name === "retry") void this.take?.retry();
    if (name === "replay") void this.take?.replayLine();
    if (name === "continue") void this.take?.continueTurn();
    if (name === "reveal") this.take?.revealWord();
    if (name === "rate" && typeof value === "string") this.take?.setRate(Number(value));
    if (name === "microphone") this.microphone?.start();
    if (name === "microphone-stop") this.microphone?.stop();
    if (name === "microphone-focus" && typeof value === "boolean") this.take?.focusMicrophone(value);
  }

  input(input: ModeInput) {
    if (!this.opened || input.kind !== "key" || input.repeat) return false;
    if (input.key === "escape") { this.action("back"); return true; }
    return false;
  }

  exit(_immediate: boolean) {
    if (!this.opened) return;
    this.opened = false;
    this.request++;
    this.releaseTake();
    this.leaveMark();
    this.restoreCamera?.();
    this.restoreCamera = undefined;
    this.restorePlayer?.();
    this.restorePlayer = undefined;
    this.origin = undefined;
    resetKaraokeUi();
    this.host.left(this.id);
  }

  dispose() { this.exit(true); }
}
