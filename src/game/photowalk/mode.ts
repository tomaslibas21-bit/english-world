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
import { reducedMotion } from "../quality";
import { framedSubject, photoFrame, PHOTO_FILE_MS, type PhotoFrame } from "./finder";
import { readPhoto, takePhoto, savePhoto } from "./photos";
import { EMPTY_WALK, photoNameMatcher, photoWalkTransition } from "./state";
import { EMPTY_QUEST_UI, MIC_OFF, useTownQuests, type Destination, type Quiz } from "./store";

type View = { id: PhotoThingId; crop: PhotoFrame; camera: PerspectiveCamera; pinned: boolean };
type World = {
  spots: PhotoSpot[];
  walking(): boolean;
  available(): boolean;
  zone(): string;
  guide(location: string): void;
  actor(): GameCharacter | undefined;
};

const things = new Map<PhotoThingId, { near: number }>(PHOTO_THINGS.map((thing) => [thing.id, thing]));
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
  private viewCamera: PerspectiveCamera | null = null;
  private frameSize = { width: 0, height: 0 };
  private filingAt = 0;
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

  handlesNpc(npc: string) {
    return npc === PHOTO_WALK_NPC && walk().status !== "off";
  }

  marker(npc: string) {
    return npc === ASK_WAY_NPC || (npc === PHOTO_WALK_NPC && (walk().status === "off" || walk().status === "found"));
  }

  event(name: string, data: unknown): undefined {
    if (name === this.id && this.world.zone() === "town" && change({ type: "accept" })) {
      this.loadBook();
      countPlay("games", this.id);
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
    if (this.active || status === "off" || !this.host.canStart(true)) return false;
    if (option === "visit" && !this.world.walking()) return false;
    if (option === "camera" && (status !== "on" || !this.world.walking())) return false;
    if (option === "pause-finder") {
      if (!this.world.walking() || !change({ type: "pause" })) return false;
      this.clue.cancel();
      ui({ camera: false, near: null, frame: null });
      this.host.left(this.id);
      useStore.getState().toast({ kind: "info", title: L(PHOTO_WALK_UI.paused) });
      return true;
    }
    const { frame, pinned } = useTownQuests.getState();
    if (option === "camera") {
      const camera = this.viewCamera;
      const id = camera && frame && this.see(camera, frame);
      if (!camera || !frame || !id) return false;
      this.shutter = { id, crop: frame, camera: camera.clone(), pinned: pinned === id };
      this.stopReplay();
      this.clue.cancel();
      this.rememberLauncher();
      this.loadBook();
      this.host.entered(this.id);
      audio.sfx("shutter");
      return true;
    }
    this.stopReplay();
    this.clue.cancel();
    this.rememberLauncher();
    this.dialogue.micOn = false;
    const lines = this.loadBook();
    if (option === "visit" && status === "paused") change({ type: "resume" });
    const finale = option === "visit" && status === "found";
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

  private see(camera: PerspectiveCamera, crop: PhotoFrame) {
    const found = walk().found;
    return framedSubject(camera, crop, this.host.player().root.position, this.world.spots,
      ({ id }) => found.includes(id) ? -1 : things.get(id)?.near ?? -1, this.projected);
  }

  observe(camera: PerspectiveCamera, width: number, height: number) {
    const resized = width !== this.frameSize.width || height !== this.frameSize.height;
    if (resized) {
      this.frameSize = { width, height };
      // A different viewport cannot render the composition latched before the resize.
      if (this.shutter) this.exit();
    }
    const cameraOn = walk().status === "on" && this.world.walking();
    const state = useTownQuests.getState();
    this.viewCamera = cameraOn ? camera : null;
    const frame = cameraOn && width > 0 && height > 0
      ? (!resized && state.frame) || photoFrame(width, height) : null;
    const near = frame ? this.see(camera, frame) : null;
    if (state.camera !== cameraOn || state.near !== near || state.frame !== frame) ui({ camera: cameraOn, near, frame });
  }

  get captureCamera() { return this.shutter?.camera; }

  private makeQuiz(id: PhotoThingId, jpeg: string | null, practice = false): Quiz {
    const others = shuffle(PHOTO_THINGS.map((thing) => thing.id).filter((other) => other !== id)).slice(0, 2);
    return { id, jpeg, choices: shuffle([...others, id]), misses: [], wrong: false, got: false, practice, filing: false };
  }

  capture(canvas: HTMLCanvasElement) {
    const view = this.shutter;
    if (!view) return;
    this.shutter = null;
    const jpeg = takePhoto(canvas, view.crop);
    const quiz = this.makeQuiz(view.id, jpeg);
    if (view.pinned && this.award({ ...quiz, crop: view.crop })) return;
    ui({ screen: "quiz", quiz });
  }

  private award(quiz: Quiz) {
    if (!change({ type: "find", id: quiz.id })) return false;
    if (quiz.jpeg) savePhoto(quiz.id, quiz.jpeg);
    const filing = !!quiz.jpeg && !reducedMotion();
    this.filingAt = filing ? performance.now() + PHOTO_FILE_MS : 0;
    ui({
      screen: "quiz", quiz: { ...quiz, got: true, practice: true, filing, wrong: false },
      ...(useTownQuests.getState().pinned === quiz.id && { pinned: null }),
    });
    if (filing) audio.sample("photoFile", 0.55);
    else this.filed();
    if (walk().status === "found") useStore.getState().toast({ kind: "success", title: L(PHOTO_WALK_UI.allFound) });
    return true;
  }

  private filed() {
    const { quiz } = useTownQuests.getState();
    if (!quiz?.got) return;
    this.filingAt = 0;
    if (quiz.filing) ui({ quiz: { ...quiz, filing: false } });
    audio.sfx("tick", 0.55);
    void this.say(`pw_n_${quiz.id}`);
  }

  replayClue() {
    const { pinned, screen, camera } = useTownQuests.getState();
    if (!pinned || (screen !== "book" && (!camera || !this.world.walking()))) return;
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
    if (quiz.practice) {
      ui({ quiz: { ...quiz, got: true, wrong: false } });
      void this.say(`pw_n_${quiz.id}`);
    } else this.award(quiz);
  }

  private closeSheet() {
    if (this.albumPractice) {
      const id = useTownQuests.getState().quiz?.id;
      this.albumPractice = false;
      this.stopMic();
      this.dialogue.cancel();
      ui({ screen: "book", quiz: null });
      this.restoreFocus(null, `[data-thing="${id}"] .photo-practice`);
    } else this.exit();
  }

  action(name: string, value?: string | boolean) {
    const { screen, quiz } = useTownQuests.getState();
    if (name === "close" && screen) { this.closeSheet(); return; }
    if (screen === "quiz") {
      if (name === "pick" && typeof value === "string") this.pick(value);
      if (name === "mic") this.listen();
      if (name === "practice" && quiz?.got && !quiz.filing) {
        this.dialogue.cancel();
        ui({ quiz: this.makeQuiz(quiz.id, quiz.jpeg, true) });
      }
      if (name === "book" && quiz?.got && !quiz.filing) {
        this.albumPractice = false;
        // Keep the name's voice playing as the book opens.
        ui({ screen: "book", quiz: null });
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
        this.clue.cancel();
        ui({ pinned: thing.id });
      }
      if (name === "practice" && thing && walk().found.includes(thing.id)) {
        this.visit = undefined;
        this.clue.cancel();
        this.dialogue.cancel();
        this.albumPractice = true;
        ui({ screen: "quiz", quiz: this.makeQuiz(thing.id, readPhoto(thing.id), true), visit: false });
      }
      if (name === "pause" && change({ type: "pause" })) {
        this.exit();
        useStore.getState().toast({ kind: "info", title: L(PHOTO_WALK_UI.paused) });
      }
      if (name === "resume" && change({ type: "resume" })) this.exit();
      if (name === "quit" && change({ type: "quit" })) {
        ui({ pinned: null });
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
    if (!hidden && this.filingAt && performance.now() >= this.filingAt) this.filed();
    if (available || useTownQuests.getState().screen === "book") this.clue.update(dt, hidden);
    else if (this.clue.speaking) this.clue.cancel();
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
    this.shutter = null;
    this.albumPractice = false;
    this.filingAt = 0;
    this.clue.cancel();
    this.stopMic();
    this.dialogue.cancel();
    ui({ screen: null, quiz: null, visit: false });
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
