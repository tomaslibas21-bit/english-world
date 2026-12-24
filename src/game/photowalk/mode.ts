import { L } from "../../ui/i18n";
import { loadSituation } from "../../content/situations/catalog";
import { EDITION } from "../../edition";
import { Vector3, type PerspectiveCamera } from "three";
import { ASK_WAY_LINES, ASK_WAY_NPC, ASK_WAY_PLACES, ASK_WAY_SITUATION, ASK_WAY_UI } from "../../content/ask-way-lines";
import { LOCATIONS } from "../../content/locations";
import { PHOTO_THINGS, PHOTO_WALK_ACCEPT, PHOTO_WALK_LINES, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION, PHOTO_WALK_UI } from "../../content/photo-walk-lines";
import type { PhotoSpot, PhotoThingId } from "../../content/townQuests";
import { createSpeechAttempt, speechSupported } from "../../convo/speech";
import { countPlay } from "../../state/playStats";
import { useStore } from "../../state/store";
import { audio } from "../audio";
import type { GameCharacter } from "../characters";
import { ModeDialogue } from "../kit/dialogue";
import type { ModeHost } from "../kit/host";
import type { GameMode, ModeInput } from "../kit/modes";
import { MODE_SAMPLES } from "../soundscape";
import { reducedMotion } from "../quality";
import { framedSubject, photoFrame, photoGuidePoint, PHOTO_EMPTY_MS, PHOTO_FILE_MS, PHOTO_FLASH_MS, PHOTO_HINT_MS, type Framing, type PhotoFrame, type PhotoHint } from "./finder";
import { readPhoto, takePhoto, savePhoto } from "./photos";
import { IS_CINEMATIC } from "../style";
import { fitPhoneMailbox, photoComposition } from "./subjects";
import { EMPTY_WALK, photoNameMatcher, photoWalkTransition } from "./state";
import { EMPTY_QUEST_UI, MIC_OFF, useTownQuests, type Destination, type Quiz } from "./store";

type View = { id: PhotoThingId; crop: PhotoFrame; camera: PerspectiveCamera };
type World = {
  spots: PhotoSpot[];
  available(): boolean;
  cameraReady?(): boolean;
  zone(): string;
  guide(location: string): void;
  guidePhoto(point: { x: number; z: number; rot?: number }): void;
  cancelPhotoGuide?(): void;
  walkable(x: number, z: number): boolean;
  visible(camera: Vector3, spot: PhotoSpot): boolean;
  returnTo(): { x: number; z: number } | undefined;
  actor(): GameCharacter | undefined;
};

const things = new Map<PhotoThingId, { near: number }>(PHOTO_THINGS.map((thing) => [thing.id, thing]));
const firstPhoto = EDITION.id === "es" ? PHOTO_THINGS[0].id : "mailbox";
const ui = useTownQuests.setState;
const walk = () => useStore.getState().progress.photoWalk ?? EMPTY_WALK;
function change(action: Parameters<typeof photoWalkTransition>[1]) {
  const before = walk(), after = photoWalkTransition(before, action);
  if (after !== before) useStore.getState().updateProgress((p) => { p.photoWalk = after; });
  return after !== before;
}
function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export class TownQuests implements GameMode {
  readonly id = "photowalk";
  readonly cleanScreen = "menu";
  get active() { return useTownQuests.getState().screen !== null || this.shutter !== null; }
  get guiding() {
    const { status } = walk();
    return status === "on" || status === "found";
  }
  private viewCamera: PerspectiveCamera | null = null;
  private frameSize = { width: 0, height: 0 };
  private framing: { spot: PhotoSpot; state: Framing } | null = null;
  private hintSince = 0;
  private firstClue = false;
  private samplesReady = false;
  private albumPractice = false;
  private launcher: HTMLElement | null = null;
  private shutter: View | null = null;
  private reader: ReturnType<typeof createSpeechAttempt> | null = null;
  private arrived = 0;
  private bookLines?: ReturnType<typeof loadSituation>;
  private arrivalTime = 0;
  private visit?: object;
  private readonly projected = new Vector3();
  private readonly dialogue = new ModeDialogue({
    say: (line) => ui({ line }), choices: (choices) => ui({ choices }), mic: (mic) => ui({ mic }),
    acting: () => this.host.acting?.(),
    actor: () => {
      const { screen, visit } = useTownQuests.getState();
      const actor = (visit || screen === "finale") && this.world.actor();
      return actor ? { actor, id: PHOTO_WALK_NPC, player: this.host.player() } : undefined;
    },
    allowBrowserVoice: true, framePlayback: true,
  });
  private readonly replay = new ModeDialogue({
    say() {}, choices() {}, mic() {}, allowBrowserVoice: true, framePlayback: true,
  });

  private readonly clue = new ModeDialogue({
    say() {}, choices() {}, mic() {}, allowBrowserVoice: true, framePlayback: true,
    optionalVoice: true, speechFallback: true,
  });

  constructor(private host: ModeHost, private world: World) {
    if (walk().status !== "off") this.loadBook();
  }

  private loadBook() {
    if (EDITION.id !== "es" || EDITION.helper !== "lt") return;
    return this.bookLines ??= loadSituation(PHOTO_WALK_SITUATION).then((sit) => {
      if (this.active) ui({});
      return sit;
    }, () => {
      this.bookLines = undefined;
      return null;
    });
  }

  private canShoot() {
    return this.world.zone() === "town" && this.world.available() && this.world.cameraReady?.() !== false;
  }

  handlesNpc(npc: string) {
    return npc === PHOTO_WALK_NPC && walk().status !== "off";
  }

  marker(npc: string) {
    return npc === ASK_WAY_NPC || (npc === PHOTO_WALK_NPC && (walk().status === "off" || walk().status === "found"));
  }

  event(name: string, data: unknown): undefined {
    if (name === this.id && this.world.zone() === "town") {
      const first = !useStore.getState().progress.photoWalk;
      if (change({ type: "accept" })) {
        this.loadBook();
        countPlay("games", this.id);
        if (first) {
          this.firstClue = true;
          ui({ pinned: firstPhoto, help: true });
        }
      }
    }
    if (name === "directions-asked") countPlay("games", "directions");
    if (name === "directions") {
      const dest = (data as { dest?: unknown } | null)?.dest;
      const place = ASK_WAY_PLACES.find((place) => place.id === dest);
      if (!place) return;
      this.stopReplay();
      ui({ directions: place });
    }
  }

  start(option?: string) {
    const status = walk().status;
    if (this.active || this.shutter || status === "off" || !this.host.canStart(true)) return false;
    if (option === "visit" && !this.canShoot()) return false;
    if (option === "camera" && (status !== "on" || !this.canShoot())) return false;
    if (option === "guide") {
      const guided = this.guideCurrent();
      this.host.left(this.id);
      return guided;
    }
    if (option === "pause-finder") {
      if (!change({ type: "pause" })) return false;
      this.world.cancelPhotoGuide?.();
      this.stopClue();
      ui({ camera: false, near: null, frame: null, feedback: null, hint: null, help: false });
      this.host.left(this.id);
      useStore.getState().toast({ kind: "info", title: L(PHOTO_WALK_UI.paused) });
      return true;
    }
    const { frame } = useTownQuests.getState();
    if (option === "camera") {
      const camera = this.viewCamera;
      if (!camera || !frame) return false;
      const spot = this.subject(this.currentPin());
      const { width, height } = this.frameSize;
      if (IS_CINEMATIC && spot?.id === "mailbox" && width <= height && this.see(camera, frame, spot) !== "ready") fitPhoneMailbox(camera, frame, spot, width, height);
      if (!spot || this.see(camera, frame, spot) !== "ready") {
        ui({ feedback: { kind: "empty", crop: frame, at: performance.now() } });
        this.host.left(this.id);
        return true;
      }
      this.shutter = { id: spot.id, crop: frame, camera: camera.clone() };
      this.stopReplay();
      this.stopClue();
      this.rememberLauncher();
      this.loadBook();
      this.host.entered(this.id);
      audio.sfx("shutter");
      return true;
    }
    this.stopReplay();
    this.stopClue();
    ui({ feedback: null });
    this.rememberLauncher();
    this.dialogue.micOn = false;
    const lines = this.loadBook();
    if (option === "visit" && status === "paused") change({ type: "resume" });
    const finale = option === "visit" && walk().status === "found";
    ui({ screen: finale ? "finale" : "book", visit: option === "visit" && !finale });
    audio.sfx("bookPage");
    this.host.entered(this.id);
    if (option === "visit") {
      const visit = this.visit = {};
      const speak = () => {
        if (this.visit !== visit || useTownQuests.getState().screen !== (finale ? "finale" : "book")) return;
        if (finale) void this.finale();
        else void this.say(status === "done" ? "pw_thanks_again" : "pw_going");
      };
      if (lines) void lines.then(speak);
      else speak();
    }
    return true;
  }

  private say(key: string) {
    return this.dialogue.say(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, key, PHOTO_WALK_LINES);
  }

  private async finale() {
    if (!await this.say("pw_fin_1")) return;
    for (const [answer, replies] of [
      ["pw_a_here", ["pw_fin_2", "pw_fin_3"]],
      ["pw_a_welcome", ["pw_fin_bye"]],
    ] as const) {
      const line = await this.dialogue.expect(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, [answer], PHOTO_WALK_LINES, PHOTO_WALK_ACCEPT);
      if (!line) return;
      for (const reply of replies) if (!await this.say(reply)) return;
    }
    change({ type: "finish" });
    this.dialogue.clearLine();
    ui({ screen: "book" });
  }

  private rememberLauncher() {
    const target = document.activeElement;
    this.launcher = target instanceof HTMLElement && target !== document.body ? target : null;
  }

  private restoreFocus(target: HTMLElement | null, fallback?: string) {
    if (!target && !fallback) return;
    const restore = (retry: boolean) => {
      if (document.activeElement !== document.body) return;
      const key = target?.dataset.photoLaunch;
      const next = target?.isConnected ? target
        : (key && document.querySelector<HTMLElement>(`[data-photo-launch="${key}"]`))
          || document.querySelector<HTMLElement>(fallback ?? "[data-photo-launch=album], [data-pad-tool=phone]");
      if (next) next.focus({ preventScroll: !fallback });
      else if (retry) requestAnimationFrame(() => restore(false));
    };
    requestAnimationFrame(() => restore(true));
  }

  private currentPin() {
    const { pinned } = useTownQuests.getState(), { found } = walk();
    return pinned && !found.includes(pinned) ? pinned : found.length ? this.nextPin(found.at(-1)!) : firstPhoto;
  }

  private distance(spot: { x: number; z: number }) {
    const p = this.host.player().root.position;
    return Math.hypot(spot.x - p.x, spot.z - p.z);
  }

  private subject(id: PhotoThingId | null) {
    let nearest: PhotoSpot | undefined, distance = Infinity;
    let hidden: PhotoSpot | undefined, hiddenDistance = Infinity;
    for (const spot of this.world.spots) {
      if (spot.id !== id) continue;
      const d = this.distance(spot);
      if (spot.visible?.() === false) {
        if (d < hiddenDistance) { hidden = spot; hiddenDistance = d; }
      } else if (d < distance) { nearest = spot; distance = d; }
    }
    return nearest ?? hidden;
  }

  private see(camera: PerspectiveCamera, crop: PhotoFrame, spot: PhotoSpot) {
    return framedSubject(camera, crop, spot, this.distance(spot), things.get(spot.id)!.near,
      this.framing?.spot === spot ? this.framing.state : null,
      (from, subject) => subject.visible?.() !== false && this.world.visible(from, subject), this.projected);
  }

  guideCurrent() {
    if (!this.guiding || !this.canShoot()) return false;
    if (walk().status === "found") {
      const point = this.world.returnTo();
      if (point) this.world.guidePhoto(point);
      return !!point;
    }
    const spot = this.subject(this.currentPin());
    if (!spot) return false;
    const point = photoGuidePoint(this.host.player().root.position, spot, things.get(spot.id)!.near,
      this.world.walkable, (from, s) => s.from?.(from) !== false && this.world.visible(from, s));
    if (point) this.world.guidePhoto(point);
    return !!point;
  }

  observe(camera: PerspectiveCamera, width: number, height: number) {
    const resized = width !== this.frameSize.width || height !== this.frameSize.height;
    if (resized) {
      this.frameSize = { width, height };
      // A different viewport cannot render the composition latched before the resize.
      if (this.shutter) this.exit();
    }
    const { status } = walk();
    const inTown = this.world.zone() === "town";
    const cameraOn = (status === "on" || status === "found") && this.canShoot();
    if (cameraOn && !this.samplesReady) {
      this.samplesReady = true;
      audio.preload(MODE_SAMPLES.photowalk ?? []);
    }
    const state = useTownQuests.getState();
    this.viewCamera = cameraOn ? camera : null;
    let frame = cameraOn && status === "on" && width > 0 && height > 0
      ? photoFrame(width, height, state.cardBounds, state.controlsTop ?? height) : null;
    if (frame && state.frame && !resized && frame.x === state.frame.x && frame.y === state.frame.y
      && frame.width === state.frame.width && frame.height === state.frame.height) frame = state.frame;
    const pinned = status === "on" ? this.currentPin() : state.pinned;
    const spot = status === "on" ? this.subject(pinned) : undefined;
    let framing = frame && spot ? this.see(camera, frame, spot) : null;
    if (frame && spot?.id === "mailbox" && width <= height && framing === "ready") {
      fitPhoneMailbox(camera, frame, spot, width, height);
      framing = this.see(camera, frame, spot);
    }
    this.framing = framing && spot ? { spot, state: framing } : null;

    const ride = useStore.getState().hud.ride;
    const unavailable = ride === "car" || ride === "boat" || ride === "taxi" ? "unavailable"
      : ride === "swim" || ride === "dive" ? "swimming" : "waiting";
    const candidate: PhotoHint | null = status === "found" ? "finish"
      : status !== "on" ? null
        : !inTown ? "outside" : !cameraOn ? unavailable
          : this.host.player().anim === "sit" && framing !== "ready" ? "seated" : framing ?? "aim";
    const now = performance.now();
    let hint = state.hint;
    if (candidate !== hint && (!hint || !candidate || cameraOn !== state.camera || pinned !== state.pinned
      || (!frame && candidate === "outside") || now - this.hintSince >= PHOTO_HINT_MS)) {
      hint = candidate;
      this.hintSince = now;
    }
    const near = frame && hint === "ready" ? pinned : null;
    let composition = near && frame && spot
      ? photoComposition(camera, frame, spot, state.near === near && state.composition?.partial) : null;
    if (composition && state.composition && composition.partial === state.composition.partial
      && composition.outlineOnly === state.composition.outlineOnly
      && composition.paths.join("") === state.composition.paths.join("")) composition = state.composition;
    const destination = inTown ? (status === "found" ? this.world.returnTo() : spot) : undefined;
    let bearing = state.bearing;
    if (destination) {
      const p = this.host.player().root.position;
      const dist = Math.round(this.distance(destination));
      const angle = Math.atan2(destination.x - p.x, destination.z - p.z);
      if (!bearing || bearing.dist !== dist || Math.abs(bearing.angle - angle) > 0.05) bearing = { dist, angle };
    } else bearing = null;
    const canGuide = cameraOn && !!destination;
    if (state.camera !== cameraOn || state.near !== near || state.frame !== frame || state.hint !== hint
      || state.pinned !== pinned || state.bearing !== bearing || state.canGuide !== canGuide || state.composition !== composition) {
      ui({ camera: cameraOn, near, frame, hint, pinned, bearing, canGuide, composition });
    }
  }

  /** The things to photograph, for a look that has them a little elsewhere. */
  get spots() { return this.world.spots; }

  /** What the finder is after while it is within reach, for a look with a camera of its own (src/game/real/finder.ts). */
  aim() {
    const { frame, hint, camera } = useTownQuests.getState();
    if (!camera || !frame || walk().status !== "on" || hint === "far") return null;
    const id = this.currentPin(), spot = this.subject(id);
    if (!id || !spot || this.distance(spot) > things.get(id)!.near) return null;
    return { id, x: spot.x, y: spot.y, z: spot.z, cx: frame.x + frame.width / 2, cy: frame.y + frame.height / 2 };
  }

  get captureCamera() { return this.shutter?.camera; }

  private makeQuiz(id: PhotoThingId, jpeg: string | null, practice = false): Quiz {
    const others = shuffle(PHOTO_THINGS.map((thing) => thing.id).filter((other) => other !== id)).slice(0, 2);
    return { id, jpeg, choices: shuffle([...others, id]), misses: [], wrong: false, got: false, practice };
  }

  capture(canvas: HTMLCanvasElement) {
    const view = this.shutter;
    if (!view) return;
    this.shutter = null;
    const jpeg = takePhoto(canvas, view.crop);
    const feedback = reducedMotion() ? null : { kind: "exposure" as const, crop: view.crop, at: performance.now() };
    ui({ feedback, screen: "quiz", quiz: { ...this.makeQuiz(view.id, jpeg), crop: view.crop } });
  }

  private award(id: PhotoThingId, jpeg: string | null) {
    if (!change({ type: "find", id })) return false;
    if (jpeg) savePhoto(id, jpeg);
    ui({ filed: { id, jpeg, crop: null, at: performance.now() }, pinned: this.nextPin(id) });
    audio.sfx("photoFile", 0.55);
    if (walk().status === "found") useStore.getState().toast({ kind: "success", title: L(PHOTO_WALK_UI.allFound) });
    return true;
  }

  private stopClue() {
    this.clue.cancel();
  }

  private nextPin(id: PhotoThingId) {
    const { found } = walk();
    const next = PHOTO_THINGS.findIndex((thing) => thing.id === id) + 1;
    return (PHOTO_THINGS.slice(next).find((thing) => !found.includes(thing.id))
      ?? PHOTO_THINGS.find((thing) => !found.includes(thing.id)))?.id ?? null;
  }

  replayClue() {
    const { pinned, screen, camera } = useTownQuests.getState();
    if (!pinned || (screen !== "book" && (!camera || !this.canShoot()))) return;
    this.stopReplay();
    if (!this.clue.speaking) void this.clue.say(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, `pw_w_${pinned}`, PHOTO_WALK_LINES);
  }

  private stopMic() {
    const reader = this.reader;
    this.reader = null;
    reader?.dispose();
    ui({ mic: MIC_OFF });
  }

  private listen() {
    if (this.reader) { this.stopMic(); return; }
    const quiz = useTownQuests.getState().quiz;
    if (!quiz || quiz.got || !speechSupported() || document.hidden) return;
    const { read, phrases } = photoNameMatcher(quiz.id);
    const reader = createSpeechAttempt({
      phrases, preferLocal: useStore.getState().settings.onDevice,
      evaluate: (text) => read(text).verdict,
      onUpdate: ({ status, heard }) => {
        if (this.reader !== reader) return;
        if (status === "denied" || status === "error" || status === "nothing") this.stopMic();
        else ui({ mic: { status: status === "starting" ? "starting" : status === "idle" ? "off" : "listening", heard } });
      },
      onCommit: (text, alternatives) => {
        if (this.reader !== reader) return;
        this.stopMic();
        if ([text, ...alternatives].some((heard) => !!read(heard).answer)) this.pick(quiz.id);
        else if (useTownQuests.getState().quiz === quiz) ui({ quiz: { ...quiz, wrong: true } });
      },
    });
    this.reader = reader;
    reader.start();
  }

  private pick(id: string) {
    const quiz = useTownQuests.getState().quiz;
    if (!quiz || quiz.got || !quiz.choices.includes(id as PhotoThingId)) return;
    this.stopMic();
    if (id !== quiz.id) {
      ui({ quiz: { ...quiz, misses: [...new Set([...quiz.misses, id as PhotoThingId])], wrong: true } });
      return;
    }
    if (quiz.practice || this.award(quiz.id, quiz.jpeg)) {
      ui({ quiz: { ...quiz, got: true, wrong: false } });
      void this.say(`pw_n_${quiz.id}`);
    }
  }

  private closeSheet() {
    if (this.albumPractice) {
      const id = useTownQuests.getState().quiz?.id;
      this.albumPractice = false;
      this.stopMic();
      this.dialogue.cancel();
      ui({ screen: "book", quiz: null, feedback: null });
      this.restoreFocus(null, `[data-thing="${id}"] .photo-practice`);
    } else this.exit();
  }

  action(name: string, value?: string | boolean) {
    const { screen, quiz } = useTownQuests.getState();
    if (name === "close" && screen) { this.closeSheet(); return; }
    if (screen === "quiz") {
      if (name === "pick" && typeof value === "string") this.pick(value);
      if (name === "mic") this.listen();
      if (name === "practice" && quiz?.got) {
        this.dialogue.cancel();
        ui({ quiz: this.makeQuiz(quiz.id, quiz.jpeg, true), feedback: null });
      }
      if (name === "book" && quiz?.got) {
        this.albumPractice = false;
        // Keep the name's voice playing as the book opens.
        ui({ screen: "book", quiz: null, feedback: null });
      }
    }
    if (screen === "finale") {
      if (name === "choose" && typeof value === "string") this.dialogue.choose(value);
      if (name === "mic") this.dialogue.setMic(!!value);
    }
    if (screen === "book") {
      const thing = typeof value === "string" ? PHOTO_THINGS.find(({ id }) => id === value) : undefined;
      if (name === "pin" && thing && !walk().found.includes(thing.id)) {
        this.visit = undefined;
        this.dialogue.cancel();
        this.stopClue();
        this.firstClue = false;
        ui({ pinned: thing.id });
      }
      if (name === "practice" && thing && walk().found.includes(thing.id)) {
        this.visit = undefined;
        this.stopClue();
        this.dialogue.cancel();
        this.albumPractice = true;
        ui({ screen: "quiz", quiz: this.makeQuiz(thing.id, readPhoto(thing.id), true), visit: false, feedback: null });
      }
      if (name === "pause" && change({ type: "pause" })) {
        ui({ help: false });
        this.exit();
        useStore.getState().toast({ kind: "info", title: L(PHOTO_WALK_UI.paused) });
      }
      if (name === "resume" && change({ type: "resume" })) this.exit();
      if (name === "quit" && change({ type: "quit" })) {
        this.firstClue = false;
        ui({ pinned: null, filed: null, help: false });
        this.exit();
      }
    }
  }

  directionAction(name: string) {
    const { directions, replaying } = useTownQuests.getState();
    if (!directions || !this.world.available()) return;
    if (name === "close") this.clearDirections();
    if (name === "guide") this.world.guide(directions.location);
    if (name === "replay" && !replaying) void this.replayDirections(directions);
  }

  private async replayDirections(directions: Destination) {
    ui({ replaying: true });
    for (const line of directions.lines) {
      if (!await this.replay.say(ASK_WAY_SITUATION, ASK_WAY_NPC, line, ASK_WAY_LINES)) break;
    }
    ui({ replaying: false });
  }

  stopReplay() {
    if (useTownQuests.getState().replaying) {
      this.replay.cancel();
      ui({ replaying: false });
    }
  }

  private clearDirections() {
    this.stopReplay();
    ui({ directions: null });
  }

  private checkArrival() {
    const { directions } = useTownQuests.getState();
    if (!directions) return;
    const { location } = directions, zone = this.world.zone();
    const door = this.host.doors.find((door) => door.loc === location);
    const p = this.host.player().root.position;
    if (zone !== location && !(zone === "town" && door && Math.hypot(p.x - door.outX, p.z - door.outZ) <= 6)) return;
    this.clearDirections();
    this.arrivalTime = 0.9;
    audio.sfx("arrive");
    ui({ arrival: ++this.arrived });
    audio.sfx("success");
    useStore.getState().toast({ kind: "success", title: L(ASK_WAY_UI.arrived), body: LOCATIONS[location].lt });
  }

  tick(dt: number) {
    const hidden = document.hidden, available = this.world.available();
    if (hidden && this.reader) this.stopMic();
    this.dialogue.update(dt, hidden);
    const { feedback, filed, pinned, screen } = useTownQuests.getState();
    const now = performance.now();
    if (feedback && now >= feedback.at + (feedback.kind === "empty" ? PHOTO_EMPTY_MS : PHOTO_FLASH_MS)) ui({ feedback: null });
    if (filed?.crop && now >= filed.at + PHOTO_FILE_MS) ui({ filed: { ...filed, crop: null } });
    if (this.firstClue && pinned === firstPhoto && !hidden && this.canShoot()) {
      this.firstClue = false;
      this.stopReplay();
      void this.clue.say(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, `pw_w_${pinned}`, PHOTO_WALK_LINES);
    }
    if (available || screen === "book") this.clue.update(dt, hidden);
    else if (this.clue.speaking) this.stopClue();
    if (available) {
      this.replay.update(dt, hidden);
      this.checkArrival();
    } else this.stopReplay();
    if (this.arrivalTime > 0 && (this.arrivalTime -= dt) <= 0) ui({ arrival: 0 });
  }


  update() {}
  input(input: ModeInput) {
    if (input.kind !== "key") return false;
    if (input.key === "escape") { this.closeSheet(); return true; }
    return useTownQuests.getState().screen === "finale" && this.dialogue.key(input.key);
  }

  exit() {
    this.visit = undefined;
    const { quiz, filed } = useTownQuests.getState();
    if (quiz?.got && !quiz.practice && quiz.crop && filed?.jpeg && !reducedMotion()) {
      ui({ filed: { ...filed, crop: quiz.crop, at: performance.now() } });
    }
    this.shutter = null;
    this.albumPractice = false;
    this.stopClue();
    this.stopMic();
    this.dialogue.cancel();
    ui({ screen: null, quiz: null, visit: false, feedback: null });
    this.host.left(this.id);
    this.restoreFocus(this.launcher);
    this.launcher = null;
  }

  dispose() {
    this.exit();
    this.stopReplay();
    ui(EMPTY_QUEST_UI);
  }
}
