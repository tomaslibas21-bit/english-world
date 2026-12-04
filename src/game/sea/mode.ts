import type { WebGLRenderer } from "three";
import { SEA_EDITION, SEA_UI } from "../../content/sea";
import { EDITION } from "../../edition";
import { L } from "../../ui/i18n";
import { countPlay } from "../../state/playStats";
import { useStore } from "../../state/store";
import { preloadSeaOverlay } from "../../ui/seaOverlay";
import { boardFaces, boardId, preloadBoardFont } from "../kit/boardFaces";
import { audio } from "../audio";
import type { PadScalars } from "../gamepad";
import type { ModeFrame, ModeInput } from "../kit/modes";
import { WordRideControls } from "../kit/wordRideControls";
import type { Ride } from "../rides/Rides";
import { readBest, saveBest } from "../road/ghost";
import { gateFeedback as feedbackClock, preloadGatePrompts, preloadGateRun, prepareGateCue, startCue } from "../road/gateAudio";
import { karaoke } from "../road/karaoke";
import { gateFeedback } from "../road/phraseEntries";
import { loadPhrasePool } from "../road/phrasePool";
import { CHOOSE_WINDOW, EARLY_GATE_PHRASES, FIRST_GATE_SECONDS, estimatedGatesLeft, GatePacer, HURRY_RECOVERY, type GateFeedback } from "../road/pacer";
import { gateSayItTarget, gateWord, keepRunPhrases, loadWordPrompts, practiceResult, rememberRun, runPicker, RunScore } from "../road/run";
import { isPlayWay, playWay, setPlayWay, type PlayWay } from "../road/save";
import type { Phrase, Prompt } from "../road/words";
import { seaSoundLevels, type SeaSoundLevels } from "../soundscape";
import { SeaBoat } from "./boat";
import { SeaGate } from "./buoys";
import { CRUISE_SPEED, SEA_SECONDS } from "./course";
import { TITLE_SECONDS, titleOpacity } from "./crossing";
import { seaReturn, type SeaHost } from "./entry";
import { resetSeaUi, showCrossingTitle, useSea, type CrossingTitle } from "./store";
import { outdoorTier } from "../road/tier";
import { SeaThrottleFeel, seaThrottlePitch } from "./throttle";
import { SeaView } from "./view";

const edition = SEA_EDITION.id;
const reviewTitle = L(SEA_UI.title);

export async function prepareSea() {
  const [pool] = await Promise.all([loadWordPrompts(), preloadSeaOverlay()]);
  const first = runPicker(pool, edition, "words")([], 15);
  preloadGatePrompts(first);
  if (first) await preloadBoardFont(first.options);
  return { pool, first };
}

export type PreparedSea = Awaited<ReturnType<typeof prepareSea>>;

export class SeaMode {
  private phase: "town" | "briefing" | "loading" | "drive" | "turn" | "result" | "unavailable" = "town";
  private padBrake = false;
  private readonly view: SeaView;
  private boat: SeaBoat;
  private score = new RunScore(SEA_SECONDS, reviewTitle);
  private pick?: ReturnType<typeof runPicker>;
  private way: PlayWay = "words";
  private played = false;
  private forced?: boolean;
  private best = readBest(edition, undefined, "sea");
  private bestByWay: Partial<Record<PlayWay, NonNullable<typeof this.best>>> = {};
  private gate?: SeaGate;
  private passing?: SeaGate;
  private approach?: GatePacer;
  private feedback?: GateFeedback;
  private replay = false;
  private promptsExhausted = false;
  private sailed = 0;
  private opening?: Prompt;
  private openingPreview?: { id: number; recording: ReturnType<typeof prepareGateCue> };
  private crossing?: CrossingTitle;
  private soundFrom: SeaSoundLevels = { surf: 0, wind: 0 };
  private soundAge = 0;
  private returning?: { matched?: number; presented: boolean };
  private guideAge?: number;
  /** Seconds until another nearby seabird can be heard. */
  private birdIn = 5;
  private readonly throttle = new SeaThrottleFeel();
  private controls = this.rideControls();

  private rideControls() {
    return new WordRideControls((direction) => {
      this.markSteered();
      this.boat.nudge(direction);
    }, () => this.approach);
  }

  constructor(private host: SeaHost, private source: Ride, private prepared: PreparedSea) {
    const m = source.m;
    this.boat = new SeaBoat(m.x, m.z, m.heading, m.speed);
    this.view = new SeaView(source, host.player().root, host.rig.cam, host.environment(), host.rides.buoys,
      outdoorTier(useStore.getState().settings.quality));
  }

  get active() { return this.phase !== "town"; }
  get handingOff() { return !!this.returning?.presented; }
  get guiding() { return this.guideAge !== undefined; }
  get padHandoff() { return this.phase === "turn" || !!this.returning || this.guiding; }
  get padDriving() { return this.phase === "drive" && !this.padHandoff; }

  padBack() {
    if (!this.padDriving) return false;
    this.exit(false);
    return true;
  }

  padTick(input: PadScalars) { this.padBrake = this.padDriving && input.brake; }
  padCancel() { this.padBrake = false; this.pad(0, 0); }

  start() {
    this.host.entered("sea");
    this.host.clearTownHud();
    resetSeaUi();
    this.view.begin(this.boat);
    this.brief();
  }

  private brief() {
    this.phase = "briefing";
    if (EDITION.id === "es") {
      useSea.setState({ phase: "briefing", way: playWay(useStore.getState().progress, edition, "sea"), result: undefined });
    } else this.startWay("words");
  }

  private async begin(way: PlayWay) {
    this.phase = "loading";
    useSea.setState({ phase: "loading", way });
    const pool = way === "phrases" ? await loadPhrasePool().catch(() => undefined) : this.prepared.pool;
    if (this.phase !== "loading" || this.returning) return;
    const pick = pool && runPicker(pool, edition, way);
    const warm = way === "words" && !this.played ? this.prepared.first : undefined;
    const prompt = warm ?? pick?.([], 15);
    const gatePick = prompt && pick && preloadGateRun(pick, prompt, 15);
    if (prompt && !warm) await preloadBoardFont(prompt.options);
    if (this.phase !== "loading" || this.returning) return;
    if (!prompt) {
      this.phase = "unavailable";
      useSea.setState({ phase: this.phase });
      this.quiet();
      return;
    }
    if (this.played) {
      const { worldX, worldZ, heading, speed } = this.boat;
      this.boat = new SeaBoat(worldX, worldZ, heading, speed);
      this.view.begin(this.boat, false);
    }
    this.soundFrom = audio.seaSoundTargets();
    this.crossing = this.played ? undefined : { opacity: 0 };
    this.played = true;
    this.pick = gatePick;
    this.way = way;
    this.score = new RunScore(SEA_SECONDS, reviewTitle);
    this.best = this.bestByWay[way] ?? readBest(edition, undefined, "sea", way);
    this.sailed = 0;
    this.approach = this.feedback = this.forced = undefined;
    this.replay = this.promptsExhausted = false;
    this.soundAge = 0;
    this.throttle.load = 0;
    this.birdIn = 5;
    this.controls = this.rideControls();
    resetSeaUi();
    this.phase = "drive";
    audio.startRideSound("sea");
    this.view.loadPaintedSky();
    useStore.getState().setHud({ ride: "boat" });
    useSea.setState({ phase: this.phase, way, crossing: this.crossing });
    countPlay("games", "sea");
    if (this.crossing) {
      this.opening = prompt;
      if (EARLY_GATE_PHRASES) {
        const id = boardId();
        this.openingPreview = { id, recording: prepareGateCue(prompt) };
        useSea.setState({ prompt, gateId: id, openingGate: true, cuePending: true });
      }
    } else this.openGate(prompt);
  }

  private nextPrompt() {
    const { score } = this;
    const remaining = estimatedGatesLeft(score.duration - score.elapsed, this.way === "phrases", score.total);
    return this.pick?.(score.history, remaining);
  }

  private openGate(prompt = this.nextPrompt()) {
    if (!prompt) {
      // Selection cannot change again until another answer or a new run.
      this.promptsExhausted = true;
      return;
    }
    this.opening = undefined;
    const { boat } = this;
    const openingGate = this.score.total === 0;
    const opening = this.openingPreview;
    this.openingPreview = undefined;
    const { cue, preview } = opening?.recording ?? prepareGateCue(prompt);
    const pace = preview && !openingGate ? CRUISE_SPEED : Math.max(boat.speed, CRUISE_SPEED);
    const approach = this.approach = new GatePacer(boat.distance, pace, cue, openingGate ? FIRST_GATE_SECONDS : 0, preview);
    this.gate = new SeaGate(approach.distance, prompt, boat.startX, boat.startZ - approach.distance, opening?.id, !!preview);
    this.poseGate(this.host.time());
    this.view.scene.add(this.gate.mesh);
    useSea.setState({ prompt, gateId: this.gate.id, openingGate, hurryAvailable: !preview, cuePending: !!preview });
    if (!preview) this.showCue(prompt, cue);
    void preloadBoardFont(prompt.options);
  }

  private showCue(prompt: Prompt, cue: GatePacer["cue"]) {
    this.score.show(prompt);
    useSea.setState({ cue, cuePending: false, sayIt: this.score.sayIt.open(gateSayItTarget(prompt)) });
  }

  private replayGate() {
    if (!this.gate || !this.approach) return;
    const cue = this.approach.repeat(startCue(this.gate.prompt));
    useSea.setState({ cue });
  }

  private poseGate(time: number, dt = 0) {
    const gate = this.gate;
    if (gate && !gate.pose(time, gate.distance - this.boat.distance, Math.min(1, this.boat.age / 0.65), dt)) this.closeGate();
  }

  private closeGate() {
    this.score.sayIt.close();
    this.gate?.dispose();
    this.gate = undefined;
    this.passing?.dispose();
    this.passing = undefined;
    this.openingPreview = undefined;
    useSea.setState({ prompt: undefined, gateId: undefined, openingGate: false, cuePending: false, passing: undefined,
      sayIt: undefined, answeredLane: undefined, hurryAvailable: false });
  }

  private answer(gate: SeaGate, time: number, hurried: boolean) {
    this.score.sayIt.close();
    const { prompt } = gate;
    this.approach = undefined;
    this.replay = false;
    audio.stop();
    const lane = import.meta.env.DEV && this.forced !== undefined
      ? (this.forced ? prompt.right : (prompt.right + 1) % 3) : this.boat.crossingLane ?? this.boat.lane;
    this.forced = undefined;
    const before = this.score.points;
    const correct = this.score.answer(prompt, lane, hurried);
    audio.roadAccent("arch", lane);
    audio.roadAccent(correct ? "right" : "wrong", lane, this.score.streak);
    if (!EARLY_GATE_PHRASES && this.score.elapsed < this.score.duration) this.nextPrompt(); // Warm the next boards during feedback.
    if (correct) {
      this.boat.boost = hurried ? HURRY_RECOVERY : 1.2;
      this.view.celebrate(this.boat, time);
      audio.sfx("bowSplash", 0.7); // the speed lift throws spray over the bow
    } else {
      this.boat.wobble = 1;
    }
    gate.cross(lane, correct);
    this.poseGate(time);
    useSea.setState({ sayIt: undefined, openingGate: false, hurryAvailable: false, answeredLane: lane, points: this.score.points, streak: this.score.streak,
      pointsPop: correct ? { amount: this.score.points - before, gateId: gate.id, hurried } : undefined,
      feedback: gateFeedback(prompt, reviewTitle, correct) });
    this.feedback = feedbackClock("sea", prompt, correct, () => {
      const feedback = useSea.getState().feedback;
      if (feedback) useSea.setState({ feedback: { ...feedback, correcting: true } });
    });
    useSea.setState({ cue: this.feedback.cue });
    if (EARLY_GATE_PHRASES) {
      this.passing = gate;
      this.gate = undefined;
      useSea.setState({ passing: { prompt: useSea.getState().prompt ?? prompt, gateId: gate.id, lane },
        prompt: undefined, gateId: undefined, answeredLane: undefined, cuePending: false });
    }
  }

  update({ dt, visibleDt = dt, time, x, y, blocked }: ModeFrame) {
    blocked ||= EARLY_GATE_PHRASES && !!globalThis.document?.hidden;
    audio.pauseRideSound("sea", blocked);
    if (blocked) this.controls.releaseTouch();
    const returning = this.returning;
    if (returning) {
      if (returning.presented) this.leave(false, this.view.handoff(returning.matched!));
      else if (!blocked) {
        const reached = this.boat.advanceTurn(dt);
        this.pose(time, dt);
        if (reached) returning.matched = time;
      }
      return;
    }
    if (blocked || (this.phase !== "drive" && this.phase !== "turn")) return;
    if (this.phase === "turn") {
      const turned = this.boat.advanceTurn(dt);
      this.pose(time, dt);
      if (turned) this.finish();
      return;
    }

    const { distance: oldDistance, x: oldX } = this.boat;
    const approach = this.approach;
    const steering = this.controls.step(x, y);
    const hadCue = approach?.hasCue;
    approach?.step(dt, oldDistance, !this.feedback && !this.passing && !this.boat.hurrying, visibleDt);
    if (approach && !hadCue && approach.hasCue && this.gate) this.showCue(this.gate.prompt, approach.cue);
    const hurryAvailable = approach?.canChoose ?? false;
    if (useSea.getState().hurryAvailable !== hurryAvailable) useSea.setState({ hurryAvailable });
    if (this.replay && approach?.cue.end !== undefined) {
      this.replay = false;
      this.replayGate();
    }
    if (Math.abs(steering) >= 0.35) this.markSteered();
    const throttle = this.padBrake ? -1 : Math.min(0, y);
    const turn = this.boat.drive(dt, steering, throttle, approach);
    this.sailed += Math.hypot(this.boat.distance - oldDistance, this.boat.x - oldX);
    const ended = this.score.advance(dt);
    this.pose(time, dt, this.boat.hurryFeel || throttle);

    const passing = this.passing;
    if (passing && !passing.pose(time, passing.distance - this.boat.distance, 1, dt)) {
      passing.dispose();
      this.passing = undefined;
      useSea.setState({ passing: undefined });
    }
    if (this.crossing) {
      this.openingPreview?.recording.preview?.step(visibleDt);
      if (this.boat.age + 1e-8 >= TITLE_SECONDS) {
        this.clearTitle();
        this.openGate(this.opening);
      } else showCrossingTitle(this.crossing, titleOpacity(this.boat.age));
    } else if (this.gate && approach?.crossed(this.boat.distance)) {
      this.answer(this.gate, time, approach.speedBonus(this.boat.crossingSpeed));
    } else {
      this.poseGate(time, dt);
      if (this.feedback?.step(dt)) {
        this.feedback = undefined;
        useSea.setState({ feedback: undefined, pointsPop: undefined });
      }
      if (!EARLY_GATE_PHRASES && !ended && !this.feedback && !this.gate && !this.promptsExhausted && !this.boat.hurrying) this.openGate();
    }
    if (EARLY_GATE_PHRASES && !ended && !turn && !this.crossing && !this.gate && !this.promptsExhausted) this.openGate();
    this.birdIn = Math.max(0, this.birdIn - dt);
    if (this.birdIn === 0 && this.view.birdLevel > 0.04 && audio.seaBird(this.view.birdLevel, this.view.birdPan)) {
      this.birdIn = 7 + Math.random() * 9;
    }
    const remaining = Math.ceil(SEA_SECONDS - this.score.elapsed);
    const points = this.score.points;
    const ui = useSea.getState();
    if (ui.remaining !== remaining || ui.points !== points) useSea.setState({ remaining, points });
    if (ended && !this.approach && !this.feedback && !this.crossing) this.finish();
    else if (!ended && turn) this.turnAround();
  }

  private pose(time: number, dt: number, forward = 0) {
    this.throttle.step(forward, dt);
    const { speed } = this.boat, player = this.host.player();
    player.steer = -this.boat.lateral / 12;
    player.update(dt);
    this.soundAge += dt;
    const { surf, wind } = seaSoundLevels(this.soundFrom, speed, this.soundAge, !!this.returning);
    const max = this.source.m.spec.max;
    audio.seaEngine(speed, max, seaThrottlePitch(speed, max, this.throttle.load), this.throttle.load,
      surf, wind, !globalThis.document?.hidden && !useStore.getState().hud.panel);
    const gate = this.gate;
    this.view.day = this.score.elapsed / SEA_SECONDS;
    this.view.pose(this.boat, time, dt, this.host.portrait(), gate && !gate.crossed ? gate.distance - this.boat.distance : undefined, this.throttle.load);
  }

  private clearTitle() {
    if (!this.crossing) return;
    this.crossing = undefined;
    useSea.setState({ crossing: undefined });
  }

  private turnAround() {
    if (!this.score.total) { this.returnToTown(false); return; }
    this.clearTitle();
    this.phase = "turn";
    this.closeGate();
    this.approach = this.feedback = this.opening = undefined;
    karaoke.sea.stop();
    audio.stop();
    audio.sfx("boatTurn");
    this.boat.turnAround();
    useSea.setState({ phase: this.phase, feedback: undefined, pointsPop: undefined });
  }

  private finish() {
    this.phase = "result";
    this.closeGate();
    this.clearTitle();
    this.quiet();
    const { score } = this;
    rememberRun(edition, this.way, score.history);
    const best = { points: score.points, frames: [] };
    const record = saveBest(edition, best, this.best, undefined, "sea", this.way);
    if (record) this.bestByWay[this.way] = this.best = best;
    const cards = keepRunPhrases(score, reviewTitle);
    useStore.getState().setHud({ ride: null });
    useSea.setState({ phase: this.phase, feedback: undefined, result: {
      points: score.points, speedBonus: score.speedBonus, right: score.right, total: score.total, streak: score.bestStreak, distance: this.sailed,
      record, cards, review: score.review.finish(), ...practiceResult(score, this.way), ...score.sayIt.result,
    } });
  }

  private quiet() {
    karaoke.sea.stop();
    audio.stop();
    audio.stopRideSound("sea");
    audio.stopAmbience();
    audio.motor(null);
    audio.rush("wind", 0);
  }

  render(renderer: Pick<WebGLRenderer, "render">, width: number, height: number) {
    if (!this.active) return false;
    const preview = this.approach?.preview ?? this.openingPreview?.recording.preview;
    const id = this.gate?.id ?? this.openingPreview?.id;
    this.view.render(renderer, width, height, this.gate, this.host.time(),
      preview && id !== undefined ? { id, clock: preview, canChoose: this.approach?.canChoose ?? false } : undefined,
      this.passing);
    if (this.returning?.matched !== undefined) this.returning.presented = true;
    return true;
  }

  input(input: ModeInput) {
    if (input.kind !== "key") return true;
    if (input.key === "escape" && !input.repeat) { this.exit(false); return true; }
    return this.phase === "drive" && this.controls.key(input);
  }

  pad(pressed: number, held: number) { if (this.phase === "drive") this.controls.pad(pressed, held); }

  action(name: string, value?: string | boolean) {
    if (this.returning) return;
    if (name === "start" && isPlayWay(value)) this.startWay(value);
    if (import.meta.env.DEV && name === "way" && this.phase === "briefing" && isPlayWay(value)) useSea.setState({ way: value });
    if (this.phase === "drive") {
      if (name === "steer" && typeof value === "string" && (!EARLY_GATE_PHRASES || this.approach?.canChoose)) this.steer(Number(value));
      this.controls.action(name, value);
      if (name === "replay" && !this.crossing && this.gate && !this.gate.crossed && !this.gate.prompt.gap) {
        useSea.getState().sayIt?.cancel();
        if (EARLY_GATE_PHRASES && !this.approach?.hasCue) return;
        if (this.approach?.cue.end === undefined) this.replay = true;
        else this.replayGate();
      }
    }
    if (this.phase === "result") {
      if (name === "guide") this.returnToTown(true);
      if (name === "again") this.brief();
    }
  }

  startWay(way: PlayWay) {
    if (this.returning || this.phase !== "briefing" || (way === "phrases" && EDITION.id !== "es")) return false;
    if (EDITION.id === "es") useStore.getState().updateProgress((progress) => setPlayWay(progress, edition, "sea", way));
    void this.begin(way);
    return true;
  }

  private returnToTown(onFoot: boolean) {
    if (this.returning || this.guiding) return;
    if (onFoot) {
      this.guideAge = 0;
      this.leave(true);
      return;
    }
    this.phase = "turn";
    this.clearTitle();
    this.closeGate();
    this.approach = this.feedback = this.opening = undefined;
    karaoke.sea.stop();
    audio.stop();
    this.soundFrom = audio.seaSoundTargets();
    this.soundAge = 0;
    this.returning = { presented: false };
    this.view.startReturn(seaReturn(this.source), this.boat.commitReturn(), this.host.rides);
    useStore.getState().setHud({ ride: "boat" });
    useSea.setState({ phase: this.phase, feedback: undefined, result: undefined });
  }

  tickGuide(dt: number) {
    if (this.guideAge === undefined) return;
    this.guideAge += dt;
    if (this.guideAge + 1e-8 < 0.16) return;
    this.guideAge = undefined;
    resetSeaUi();
    this.host.left("sea");
  }

  exit(immediate: boolean) {
    if (immediate && this.guiding) {
      this.tickGuide(0.16);
      return;
    }
    if (!this.active) return;
    if (immediate) this.leave(false);
    else if (!this.returning) {
      if (this.phase === "drive") this.turnAround();
      else if (this.phase !== "turn") this.returnToTown(false);
    }
  }

  private leave(onFoot: boolean, handoff?: ReturnType<SeaView["handoff"]>) {
    if (!this.active) return;
    if (this.phase === "drive" || (this.phase === "turn" && !this.returning)) rememberRun(edition, this.way, this.score.history);
    this.phase = "town";
    this.approach = this.feedback = this.opening = undefined;
    this.closeGate();
    this.view.dispose();
    if (handoff) audio.stopRideSound("sea");
    else this.quiet();
    this.host.returnBoat(this.source, onFoot, handoff);
    if (this.guiding) {
      const { result } = useSea.getState();
      useSea.setState({ phase: "guide", result: result && { ...result, review: undefined, missedEntries: undefined, practiceEntries: undefined } });
    }
    else {
      resetSeaUi();
      this.host.left("sea");
    }
  }

  private markSteered() {
    if (!useSea.getState().steered) useSea.setState({ steered: true });
  }

  steer(lane: number) {
    if (this.phase !== "drive" || !Number.isInteger(lane) || lane < 0 || lane > 2) return;
    this.markSteered();
    this.boat.steer(lane);
  }

  previewBoardOptions(options: readonly string[], phrase?: Phrase) {
    const gate = this.gate;
    if (!import.meta.env.DEV || !gate || gate.crossed || options.length !== 3) return;
    useSea.setState({ prompt: phrase ? { ...gate.prompt, options, phrase, gap: undefined } : { ...gate.prompt, options } });
  }

  forceGate(correct: boolean) {
    if (!import.meta.env.DEV || this.phase !== "drive") return false;
    this.forced = correct;
    const gate = this.gate;
    if (gate && !gate.crossed) this.steer(correct ? gate.prompt.right : (gate.prompt.right + 1) % 3);
    return true;
  }

  jumpTimer(seconds = SEA_SECONDS) {
    if (this.phase === "drive" && Number.isFinite(seconds)) {
      this.score.elapsed = Math.min(SEA_SECONDS, Math.max(this.score.elapsed, seconds));
    }
  }

  debug() {
    const { boat, score, view } = this;
    const gate = this.gate?.crossed ? undefined : this.gate;
    if (!this.active) return { phase: this.phase, gateDistance: undefined };
    return {
      phase: this.phase, boat: this.source.id, elapsed: score.elapsed, duration: SEA_SECONDS,
      lane: boat.lane, x: boat.worldX, z: boat.worldZ, heading: boat.heading, speed: boat.speed,
      renderSerial: boardFaces.sea.serial, registration: boardFaces.sea.debug(),
      boost: boat.boost, wobble: boat.wobble, gateDistance: gate && gate.distance - boat.distance,
      gates: gate?.prompt.options, right: gate?.prompt.right, totalGates: score.total, rightGates: score.right, streak: score.streak,
      ...(import.meta.env.DEV ? { way: useSea.getState().way, phrasePrompt: gate?.prompt.phrase && { p: gate.prompt.phrase.p, pClip: gate.prompt.phrase.pClip },
        boardDrop: gate?.debugLanding(),
        karaoke: karaoke.sea.debug(), ...(this.approach?.debug(boat.distance, boat.speed) ?? { cueEndsIn: 0, gateIn: undefined, window: CHOOSE_WINDOW }) } : {}),
      word: gate && gateWord(gate.prompt), gap: !!gate?.prompt.gap, points: score.points, said: score.sayIt.count,
      result: useSea.getState().result, ...view.debug(this.host.time()), hullFrame: view.hullFrame(),
    };
  }
}
