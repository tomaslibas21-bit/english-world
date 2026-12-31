import type { WebGLRenderer } from "three";
import { ROAD_EDITION, ROAD_UI, type RoadEdge } from "../../content/road";
import { loadSituation } from "../../content/situations/catalog";
import { EDITION } from "../../edition";
import { L } from "../../ui/i18n";
import { ROAD_ACCEPT, ROAD_LINES } from "../../content/road-lines";
import { countPlay } from "../../state/playStats";
import { useStore } from "../../state/store";
import { preloadRoadOverlay } from "../../ui/roadOverlay";
import { boardFaces, preloadBoardFont } from "../kit/boardFaces";
import { audio } from "../audio";
import { ModeDialogue } from "../kit/dialogue";
import type { ModeFrame, ModeInput } from "../kit/modes";
import { PhraseRun } from "../kit/phrases";
import { PadButton } from "../padButtons";
import { WordRideControls } from "../kit/wordRideControls";
import type { Ride } from "../rides/Rides";
import { CAR_SEATS } from "../rides/shapes";
import type { SpeedFeel } from "../rides/speedFeel";
import { carHasRoof, carModelEntry, loadCarModel, type CarModel } from "../world/carModels";
import { exitCoordinates } from "../world/roadExit";
import { TAXI } from "../world/layout";
import { IS_CINEMATIC } from "../style";
import type { RoadHost, WalkEdge } from "./entry";
import { Gate, LANE_PAINT } from "./gates";
import { ghostAt, GhostRecorder, readBest, saveBest, type Pose } from "./ghost";
import { gateFeedback as feedbackClock, preloadGatePrompts, preloadGateRun, prepareGateCue, startCue } from "./gateAudio";
import { karaoke } from "./karaoke";
import { Lift } from "./lift";
import { gateFeedback } from "./phraseEntries";
import { loadPhrasePool } from "./phrasePool";
import { CHOOSE_WINDOW, EARLY_GATE_PHRASES, FIRST_GATE_SECONDS, estimatedGatesLeft, GatePacer, HURRY_RECOVERY, ROAD_BOOST_SECONDS, roadCruise, type GateFeedback } from "./pacer";
import { DRIVE_SECONDS, FIRST_GATE, gateSayItTarget, gateWord, RunScore, keepRunPhrases, loadWordPrompts, practiceResult, rememberRun, runPicker } from "./run";
import { isPlayWay, playWay, setPlayWay, type PlayWay } from "./save";
import { FINISH_COAST, ROAD_CHECKPOINTS, RoadLandmark, roadLandmarkDistance } from "./route";
import { outdoorTier } from "./tier";
import { RoadCar } from "./steering";
import { resetRoadUi, useRoad } from "./store";
import { course, laneAt, laneOffset, point, Track } from "./track";
import { RoadView } from "./view";
import type { Prompt, PromptPool } from "./words";

const { driver, id: edition } = ROAD_EDITION;
const reviewTitle = L(ROAD_UI.title);
const taxiSize = carModelEntry(TAXI.model).collisionBox;
/** (the realistic look draws the road itself: it needs no shapes of this one, unless it cannot come, view.ts) */
const newTrack = (host: RoadHost, exit: RoadEdge) => { const track = new Track(host.roadOpening(exit), exit); if (IS_CINEMATIC) track.setBare(true); return track; };
/** The boards after the next one: one at a time, some pictures after the gate. */
const betweenPictures = IS_CINEMATIC ? (work: () => void) => { setTimeout(work, 120); } : undefined;

type Run = {
  track: Track; view: RoadView; car: RoadCar; score: RunScore;
  pick?: ReturnType<typeof runPicker>; way: PlayWay; ghost: GhostRecorder;
  gate?: Gate; passing?: Gate; approach?: GatePacer; feedback?: GateFeedback; replay?: boolean;
  previousGateClear?: number;
  openingFrames?: number;
  distance: number; sampledTime: number; nextPrompt?: Prompt; target?: number;
  forced?: boolean;
  boostAge?: number;
  missUntil?: number;
  checkpoint: number; canyonStart?: number; landmark?: RoadLandmark; coast?: number;
};

function tierAtRunStart() {
  const forced = import.meta.env.DEV ? new URLSearchParams(globalThis.location?.search).get("roadTier") : null;
  if (forced === "lite" || forced === "rich") return forced;
  return outdoorTier(useStore.getState().settings.quality);
}

function rideSize(source: Ride) {
  return { width: source.m.spec.wide * 2, length: source.m.spec.half * 2 };
}

export async function prepareRoad(host: RoadHost, source: Ride, exit: RoadEdge) {
  const [pool] = await Promise.all([loadWordPrompts(), preloadRoadOverlay()]);
  const first = runPicker(pool, edition, "words")([], 18);
  preloadGatePrompts(first);
  if (first) await preloadBoardFont(first.options);
  return new PreparedRoad(host, source, pool, first, exit);
}

export class PreparedRoad {
  private track?: Track;
  private view?: RoadView;
  private gate?: Gate;
  private index = 0;
  private warming?: Promise<unknown>;
  ready = false;
  failed = false;
  private disposed = false;

  constructor(private host: RoadHost, readonly source: Ride, readonly pool: PromptPool, private first?: Prompt, readonly exit: RoadEdge = ROAD_EDITION.edge) {
    this.ready = !first;
  }

  stage(renderer: WebGLRenderer) {
    if (this.ready || this.warming || this.disposed || this.failed || !this.first) return;
    const track = this.track ??= newTrack(this.host, this.exit);
    if (this.index < 5) { track.prepare(this.index++); return; }
    const model = carModelEntry(this.source.model ?? TAXI.model);
    const view = this.view = new RoadView(this.source.mesh, rideSize(this.source), model, this.exit);
    view.prepareDeparture(this.host.environment());
    const gate = this.gate = new Gate(FIRST_GATE, this.first, view.gateMaterial, IS_CINEMATIC);
    view.scene.add(track.group, gate.mesh);
    view.stream(track, 0, 0, true);
    this.warming = view.models.then(async () => {
      if (this.disposed) return;
      view.props.update(track, true, true);
      if (!IS_CINEMATIC) await renderer.compileAsync(view.scene, view.camera);
      this.ready = !this.disposed;
    })
      .catch((error) => { this.failed = true; console.warn("Road shaders could not load", error); })
      .finally(() => {
        this.warming = undefined;
        if (this.disposed || this.failed) this.release();
      });
  }

  take() {
    const { track, view, gate } = this;
    this.track = this.view = this.gate = undefined;
    return track && view && gate ? { track, view, gate } : undefined;
  }

  dispose() {
    this.disposed = true;
    if (!this.warming) this.release();
  }

  private release() {
    this.gate?.dispose();
    this.track?.dispose();
    this.view?.dispose();
    this.track = this.view = this.gate = undefined;
  }
}

export class RoadMode {
  private phase: "town" | "briefing" | "loading" | "approach" | "offer" | "depart" | "drive" | "result" | "unavailable" = "town";
  private controls = this.rideControls();

  private rideControls() {
    return new WordRideControls((direction) => this.run?.car.nudge(direction), () => this.run?.approach);
  }
  private source?: Ride;
  private cabinet = false;
  private run?: Run;
  private lift?: Lift;
  private returnedTaxi?: { lift: Lift; ride: Ride };
  private pool?: Promise<PromptPool>;
  private crest?: PromptPool;
  private session: object | null = null;
  private feel?: SpeedFeel;
  private feelRequest?: object;
  private best = readBest(edition);
  private bestByWay: Partial<Record<PlayWay, NonNullable<typeof this.best>>> = {};
  private hornAt = -Infinity;
  private readonly currentPose: Pose = [0, 0, 0, 0];
  private readonly ghostPose: Pose = [0, 0, 0, 0];
  private review = new PhraseRun(driver.situation);
  private dialogue = new ModeDialogue({
    rideHandoff: true,
    say: (line) => {
      if (line) this.review.add(line.sentence);
      useRoad.setState({ line });
    },
    choices: (choices) => {
      this.review.lines(choices);
      useRoad.setState({ choices });
    },
    mic: (mic) => useRoad.setState({ mic }),
    acting: () => this.host.acting?.(),
    actor: () => this.lift?.driver.root.visible ? { actor: this.lift.driver, id: driver.npc, motion: "head" } : undefined,
    speechFallback: true,
  });

  constructor(private host: RoadHost) {}
  get active() { return this.phase !== "town"; }
  get padPhase() { return this.phase; }
  get padDriving() { return this.phase === "drive"; }
  get padAction() {
    return this.phase === "approach" || this.phase === "depart" ||
      (this.phase === "offer" && !useRoad.getState().choices.length);
  }

  padBack() {
    if (!this.padDriving && !this.padAction) return false;
    this.exit(false);
    return true;
  }

  /** B on the lift's answers or the run's setup: the same exit as the physical Escape (input below). */
  padBackFrom(surface: string) {
    const answers = surface === "choice" && ["approach", "offer", "depart"].includes(this.phase);
    const setup = surface === "word-setup" && this.phase === "briefing";
    if (!answers && !setup) return false;
    this.exit(false);
    return true;
  }

  padTick(_input: unknown, pressed: number, _released = 0, _dt = 0, _direction = 0, held = 0) {
    this.pad(pressed, held);
    if (this.padDriving && (pressed & PadButton.X)) {
      this.action("horn");
      return "horn" as const;
    }
  }
  get lifted() { return !!this.lift; }

  private exitEdge = ROAD_EDITION.edge;

  start(edge: WalkEdge) {
    this.exitEdge = edge.exit;
    this.session = {};
    resetRoadUi();
    this.host.entered("road");
    this.host.clearTownHud();
    this.phase = "approach";
    this.pool = loadWordPrompts();
    this.host.prepare();
    this.lift = new Lift(this.host, edge);
    this.host.hideNpc(driver.npc, true);
    useRoad.setState({ phase: "lift" });
  }

  startFromCabinet() {
    this.exitEdge = ROAD_EDITION.edge;
    this.session = {};
    this.cabinet = true;
    resetRoadUi();
    this.brief();
  }

  startFromCrest(prepared: PreparedRoad) {
    this.exitEdge = prepared.exit;
    this.session = {};
    this.source = prepared.source;
    this.pool = Promise.resolve(prepared.pool);
    resetRoadUi();
    this.host.entered("road");
    const setup = prepared.take();
    if (!setup) {
      this.host.clearTownHud();
      this.brief();
      return;
    }
    const { view, track, gate } = setup, car = new RoadCar(), { m, mesh } = prepared.source;
    car.x = exitCoordinates(m.x, m.z, this.exitEdge).x;
    car.speed = Math.max(0, m.speed);
    const heading = m.heading - this.exitEdge.outward;
    car.yaw = Math.atan2(Math.sin(heading), Math.cos(heading)) + Math.PI - course(0);
    car.slide = -m.slip * Math.cos(heading) - m.speed * Math.sin(heading);
    const dimensions = this.host.viewport();
    this.host.holdTownPose();
    view.depart(mesh, this.host.player().root, this.host.rig.cam, dimensions.width, dimensions.height, this.host.speedFeel());
    this.host.clearTownHud();
    audio.stopAmbience();
    audio.rush("squeal", 0);
    const run = this.newRun(track, view, car);
    run.gate = gate;
    this.crest = prepared.pool;
    this.brief();
  }

  private brief() {
    this.phase = "briefing";
    if (EDITION.id === "es") useRoad.setState({ phase: "briefing", way: playWay(useStore.getState().progress, edition, "road"), result: undefined });
    else this.startWay("words");
  }

  private unavailable() {
    this.phase = "unavailable";
    useRoad.setState({ phase: "unavailable" });
  }

  private async begin(session: object, way: PlayWay) {
    this.phase = "loading";
    useRoad.setState({ phase: "loading", way });
    if (way === "words") this.pool ??= loadWordPrompts();
    const pool = way === "phrases" ? await loadPhrasePool().catch(() => undefined) : await this.pool;
    if (this.session !== session) return;
    const pick = pool && runPicker(pool, edition, way);
    const first = pick?.([], 18);
    const gatePick = first && pick && preloadGateRun(pick, first, 18, betweenPictures);
    if (first) await preloadBoardFont(first.options);
    if (this.session !== session) return;
    if (!first || !gatePick) { this.unavailable(); return; }
    if (this.driveFromCrest(way, gatePick, first)) return;
    let sedan: CarModel | undefined;
    if (this.cabinet) {
      sedan = await loadCarModel("sedan");
      if (this.session !== session) return;
    }
    const mesh = sedan?.createInstance("#b9573f") ?? this.source?.mesh ?? this.lift?.take();
    if (!mesh) { this.unavailable(); return; }
    const size = this.source ? rideSize(this.source) : sedan?.entry.collisionBox ?? taxiSize;
    const seat = this.run?.view.seatedPose();
    this.clearRun();
    const model = sedan?.entry ?? carModelEntry(this.source?.model ?? TAXI.model);
    const track = newTrack(this.host, this.exitEdge);
    const view = new RoadView(mesh, size, model, this.exitEdge), car = new RoadCar();
    view.scene.add(track.group);
    if (seat) view.seatPlayer(this.host.player().root, seat.position, seat.rotation);
    if (this.lift) {
      const ch = this.lift.driver;
      ch.busy = null;
      ch.recline = 0.12;
      ch.root.position.set(CAR_SEATS.passenger[0], CAR_SEATS.floor, CAR_SEATS.passenger[1]);
      ch.root.rotation.y = 0;
      // (beside the learner under the taxi's roof: heard, not seen)
      ch.root.visible = !carHasRoof(TAXI.model);
      ch.setAnim("sit");
      ch.update(0.05);
      view.passenger(ch.root);
    }
    const run = this.newRun(track, view, car, gatePick, way);
    this.drive(run);
    this.openGate(run, first);
  }

  private driveFromCrest(way: PlayWay, pick: NonNullable<Run["pick"]>, prompt: Prompt) {
    const run = this.run;
    if (!this.crest || !run?.gate) return false;
    this.crest = undefined;
    run.pick = pick;
    run.way = way;
    this.drive(run);
    this.openGate(run, prompt);
    return true;
  }

  private newRun(track: Track, view: RoadView, car: RoadCar, pick?: Run["pick"], way: PlayWay = "words") {
    const run: Run = this.run = {
      track, view, car, score: new RunScore(DRIVE_SECONDS, reviewTitle, this.review), pick, way, ghost: new GhostRecorder(),
      distance: 0, sampledTime: 0, checkpoint: 0,
    };
    run.ghost.sample(0, car.readPose(this.currentPose));
    return run;
  }

  private drive(run: Run) {
    this.controls = this.rideControls();
    const tier = tierAtRunStart();
    run.track.setTier(tier);
    run.view.setTier(tier);
    run.view.startDrive(run.car, this.host.time());
    run.view.stream(run.track, run.car.s, 0, true);
    if (EARLY_GATE_PHRASES) {
      // Submit the opening scene and its follow-up while the loading card is still up.
      // Cold shader and buffer work can otherwise consume the entire first fade.
      run.openingFrames = 2;
      this.phase = "loading";
      useRoad.setState({ phase: "loading", way: run.way });
    } else this.enterDrive(run);
  }

  private enterDrive(run: Run) {
    this.phase = "drive";
    this.best = this.bestByWay[run.way] ?? readBest(edition, undefined, "road", run.way);
    useStore.getState().setHud({ ride: "car" });
    audio.stopAmbience();
    audio.startRideSound("road");
    countPlay("games", "road");
    useRoad.setState({ phase: "drive", way: run.way, remaining: DRIVE_SECONDS, points: 0, streak: 0, checkpointsPassed: 0, ghost: !!this.best, result: undefined, feedback: undefined });
  }

  private warmNextPrompt(run: Run) {
    const { score, way } = run;
    const remaining = estimatedGatesLeft(score.duration - score.elapsed, way === "phrases", score.total);
    run.nextPrompt = run.pick?.(score.history, remaining);
    if (run.nextPrompt) void preloadBoardFont(run.nextPrompt.options);
  }

  private say(key: string) { return this.dialogue.say(driver.situation, driver.npc, key, ROAD_LINES); }

  private async offer(session: object) {
    await loadSituation(driver.situation).catch(() => null);
    if (this.session !== session) return;
    await this.say("rd_lift");
    if (this.session !== session) return;
    const answer = await this.dialogue.expect(driver.situation, driver.npc, ["rd_a_yes", "rd_a_no"], ROAD_LINES, ROAD_ACCEPT);
    if (this.session !== session) return;
    if (answer?.key === "rd_a_yes") {
      await this.say("rd_start");
      if (this.session !== session) return;
      this.dialogue.clearLine();
      this.brief();
    } else {
      this.dialogue.clearLine();
      this.phase = "depart";
      this.lift?.decline();
    }
  }

  update(frame: ModeFrame) {
    const session = this.session;
    if (!session) return;
    this.dialogue.update(frame.dt, frame.blocked);
    const blocked = frame.blocked || (EARLY_GATE_PHRASES && !!globalThis.document?.hidden);
    audio.pauseRideSound("road", blocked);
    if (blocked) {
      this.controls.releaseTouch();
      if (this.run) this.releaseDrive();
      return;
    }
    if (this.phase === "approach" && this.lift?.arrive(frame.dt)) {
      this.phase = "offer";
      void this.offer(session);
    } else if (this.phase === "offer") this.lift?.updateActors(frame.dt);
    else if (this.phase === "depart" && this.lift?.leave(frame.dt)) this.exit(true);
    else if (this.phase === "drive" && this.run) this.updateRun(frame, this.run);
    else if (this.phase === "result") this.lift?.driver.update(frame.dt);
  }

  private openGate(run: Run, prompt = run.nextPrompt) {
    if (!prompt) return;
    const { car, score, view } = run;
    run.nextPrompt = undefined;
    const first = score.total === 0;
    const pace = EARLY_GATE_PHRASES && !first ? roadCruise(score.elapsed) : Math.max(car.speed, roadCruise(score.elapsed));
    const { cue, preview } = prepareGateCue(prompt, EARLY_GATE_PHRASES, first);
    const approach = run.approach = new GatePacer(car.s + view.bumperOffset, pace, cue, first ? FIRST_GATE_SECONDS : 0, preview);
    const arch = approach.distance;
    if (run.gate) run.gate.place(arch, prompt);
    else {
      run.gate = new Gate(arch, prompt, view.gateMaterial, IS_CINEMATIC);
      view.scene.add(run.gate.mesh);
    }
    run.track.scheduleFeedback(arch, score.total, car.s);
    view.props.update(run.track, false, true);
    useRoad.setState({ prompt, gateId: run.gate.id, choosing: false, hurryAvailable: !preview, cuePending: !!preview });
    if (!preview) {
      useRoad.setState({ answer: undefined });
      this.showCue(run, prompt, cue);
    }
  }

  private showCue(run: Run, prompt: Prompt, cue: GatePacer["cue"]) {
    run.score.show(prompt);
    useRoad.setState({ cue, cuePending: false, sayIt: run.score.sayIt.open(gateSayItTarget(prompt)) });
  }

  private replayGate(run: Run) {
    if (!run.gate || !run.approach) return;
    const cue = run.approach.repeat(startCue(run.gate.prompt));
    useRoad.setState({ cue });
  }

  private driveFeedback(run: Run, dt: number, throttle: number) {
    const feel = this.feel ??= this.host.speedFeel();
    if (feel) feel.stepRoad(dt, run.car.speed);
    else if (!this.feelRequest) {
      const request = this.feelRequest = {};
      this.host.speedFeel(() => {
        if (this.feelRequest !== request) return false;
        this.feelRequest = undefined;
        return this.run === run && this.phase === "drive" && this.host.owns("road") && this.host.canStart(this.cabinet);
      });
    }
    audio.roadEngine(run.car.speed, run.boostAge ?? Infinity, run.view.boostEnvelope, run.score.streak,
      run.view.windPace, throttle, run.view.streakEnvelope);
    if (run.boostAge !== undefined) run.boostAge += dt;
  }

  private releaseDrive() {
    this.feel = this.feelRequest = undefined;
    if (!this.host.speedFeel()?.release()) {
      audio.motor(null);
      audio.rush("wind", 0);
    }
    audio.rush("squeal", 0);
    audio.rush("road", 0);
  }

  private updateRun(frame: ModeFrame, run: Run) {
    const { car, score, view, track } = run;
    const { dt } = frame;
    const ended = score.advance(dt);
    const approach = run.approach;
    const steering = this.controls.step(frame.x, frame.y);
    const hadCue = approach?.hasCue;
    const wasChoosing = approach?.cue.end !== undefined;
    approach?.step(dt, car.s + view.bumperOffset,
      !run.feedback && !run.passing && !car.hurrying && car.s >= (run.previousGateClear ?? 0), frame.visibleDt);
    if (approach && !hadCue && approach.hasCue && run.gate) this.showCue(run, run.gate.prompt, approach.cue);
    const hurryAvailable = approach?.canChoose ?? false;
    if (useRoad.getState().hurryAvailable !== hurryAvailable) useRoad.setState({ hurryAvailable });
    if (!wasChoosing && approach?.cue.end !== undefined) useRoad.setState({ choosing: true });
    if (run.replay && approach?.cue.end !== undefined) {
      run.replay = false;
      this.replayGate(run);
    }
    const coast = run.coast;
    const motion = car.drive({ ...frame, x: steering, y: Math.min(0, frame.y) }, score.elapsed,
      track, run.target, approach, coast !== undefined, view.bumperOffset);
    // The car retains the chosen lane after the card tap is consumed.
    run.target = undefined;
    run.distance += motion.groundDistance;
    run.sampledTime += dt;
    if (run.missUntil !== undefined && run.sampledTime >= run.missUntil) {
      run.missUntil = undefined;
      const feedback = useRoad.getState().feedback;
      if (feedback?.comparison) useRoad.setState({ feedback: run.feedback ? { ...feedback, comparison: undefined } : undefined });
    }
    run.ghost.sample(run.sampledTime, car.readPose(this.currentPose));
    let ignition = car.boosted;
    if (car.hit) audio.roadAccent("cone");
    audio.rush("squeal", motion.drifting ? 0.46 : 0, motion.pace);
    view.stream(track, car.s, score.elapsed, motion.changed);
    this.lift?.driver.update(dt);

    if (run.passing && !run.passing.animatePass(dt)) {
      run.passing.dispose();
      run.passing = undefined;
      useRoad.setState({ passing: undefined, answer: undefined, pointsPop: undefined });
    }
    if (run.gate?.crossed && !run.gate.animatePass(dt)) {
      run.gate.dispose();
      run.gate = undefined;
      useRoad.setState({ prompt: undefined, gateId: undefined, answer: undefined, choosing: false, pointsPop: undefined });
    }
    if (run.gate && approach?.crossed(car.s + view.bumperOffset)) {
      run.approach = undefined;
      run.replay = false;
      audio.stop();
      score.sayIt.close();
      const { prompt, distance } = run.gate;
      const lane = import.meta.env.DEV && run.forced !== undefined
        ? (run.forced ? prompt.right : (prompt.right + 1) % 3) : car.crossingLane ?? laneAt(car.x);
      run.forced = undefined;
      audio.roadAccent("arch", lane);
      const before = score.points;
      const hurried = approach.speedBonus(car.crossingSpeed);
      const correct = score.answer(prompt, lane, hurried);
      if (correct) {
        car.boost = approach.hurrying ? HURRY_RECOVERY : ROAD_BOOST_SECONDS;
        view.celebrate(frame.time, distance, lane, LANE_PAINT[lane]);
        ignition = true;
        audio.roadAccent("right", lane, score.streak);
      } else {
        run.missUntil = run.sampledTime + 0.8;
        car.stumble(true);
        audio.roadAccent("wrong");
        view.markMiss(frame.time, lane);
      }
      run.gate.cross(lane, correct);
      const options = useRoad.getState().prompt?.options ?? prompt.options;
      const feedback = gateFeedback(prompt, reviewTitle, correct);
      if (!correct) feedback.comparison = {
        chosen: options[lane], expected: options[prompt.right], lang: prompt.phrase || prompt.gap ? EDITION.target.split("-")[0] : EDITION.helper,
      };
      useRoad.setState({ sayIt: undefined, streak: score.streak, choosing: false, hurryAvailable: false, answer: { lane, correct },
        points: score.points,
        pointsPop: correct ? { amount: score.points - before, gateId: run.gate.id, hurried } : undefined,
        feedback });
      run.feedback = feedbackClock("road", prompt, correct, () => {
        const feedback = useRoad.getState().feedback;
        if (feedback) useRoad.setState({ feedback: { ...feedback, correcting: true } });
      });
      useRoad.setState({ cue: run.feedback.cue });
      if (EARLY_GATE_PHRASES) {
        run.passing = run.gate;
        run.gate = undefined;
        run.previousGateClear = track.clearAfter;
        const ui = useRoad.getState();
        useRoad.setState({ passing: { prompt: ui.prompt ?? prompt, gateId: run.passing.id, answer: { lane, correct } },
          prompt: undefined, gateId: undefined, cuePending: false });
      }
      if (!ended) this.warmNextPrompt(run);
    } else if (run.feedback?.step(dt)) {
      run.feedback = undefined;
      if (run.missUntil === undefined) useRoad.setState({ feedback: undefined });
    }
    this.updateRoute(run, frame, ended);
    if (!ended && !run.landmark && !run.gate &&
      (EARLY_GATE_PHRASES || (!run.feedback && !car.hurrying && track.feedbackClear(car.s)))) this.openGate(run);
    if (ignition) {
      run.boostAge = 0;
      audio.roadAccent("boost");
    }
    // Both road contacts and a missed gate can reduce the car's ground speed this step.
    view.pose(car, this.best && ghostAt(this.best.frames, run.sampledTime, this.ghostPose),
      frame.time, dt, score.streak, roadCruise(score.elapsed), ignition);
    this.driveFeedback(run, dt, car.hurryFeel || Math.min(0, frame.y));
    if (view.hasSeatedPlayer) {
      const player = this.host.player();
      player.steer = -car.yaw * 3;
      player.update(dt);
    }
    const remaining = Math.ceil(DRIVE_SECONDS - score.elapsed);
    const ui = useRoad.getState();
    if (ui.remaining !== remaining || ui.points !== score.points) useRoad.setState({ remaining, points: score.points });
    if (run.coast !== undefined && run.coast >= FINISH_COAST && !run.feedback) this.finish(run);
  }

  private updateRoute(run: Run, frame: ModeFrame, ended: boolean) {
    const { car, score, track, view } = run;
    if (run.coast !== undefined) run.coast += frame.dt;
    const landmark = run.landmark;
    if (landmark) {
      if (!landmark.passed && car.s >= landmark.distance) {
        landmark.passed = true;
        audio.roadAccent("arch", laneAt(car.x));
        audio.roadAccent(landmark.kind);
        if (landmark.kind === "finish") {
          run.coast = 0;
          view.celebrate(frame.time, landmark.distance, laneAt(car.x), undefined, true);
        } else useRoad.setState({ checkpointsPassed: run.checkpoint });
      }
      if (car.s >= landmark.distance + 17) {
        landmark.dispose();
        run.landmark = undefined;
      }
    }
    if (run.coast !== undefined || landmark || (ended && (run.approach || run.gate || run.passing || run.feedback))) return;
    const checkpointTime = ROAD_CHECKPOINTS[run.checkpoint];
    if (!ended && (checkpointTime === undefined || score.elapsed < checkpointTime - 7)) return;
    const distance = roadLandmarkDistance(car.s, track.clearAfter, roadCruise(score.elapsed), ended ? undefined : checkpointTime - score.elapsed);
    const next = run.landmark = new RoadLandmark(distance, ended ? "finish" : "checkpoint", view.gateMaterial);
    view.scene.add(next.mesh);
    if (next.kind === "checkpoint") {
      if (run.checkpoint++ === 0) {
        run.canyonStart = distance;
        track.setCanyon(distance);
      } else if (run.canyonStart !== undefined) track.setCanyon(run.canyonStart, distance);
    }
  }

  private finish(run: Run) {
    this.phase = "result";
    run.score.sayIt.close();
    run.gate?.dispose();
    run.gate = undefined;
    run.passing?.dispose();
    run.passing = undefined;
    run.landmark?.dispose();
    run.landmark = undefined;
    karaoke.road.stop();
    audio.stop();
    audio.stopRideSound("road", true);
    this.releaseDrive();
    const { score } = run;
    rememberRun(edition, run.way, score.history);
    const best = { points: score.points, frames: run.ghost.frames };
    const record = saveBest(edition, best, this.best, undefined, "road", run.way);
    if (record) this.bestByWay[run.way] = this.best = best;
    const cards = keepRunPhrases(score, reviewTitle);
    useStore.getState().setHud({ ride: null });
    if (this.lift) void this.say("rd_end");
    useRoad.setState({ phase: "result", feedback: undefined, prompt: undefined, gateId: undefined, sayIt: undefined, result: {
      points: score.points, speedBonus: score.speedBonus, right: score.right, total: score.total, streak: score.bestStreak, distance: run.distance,
      record, cards, review: score.review.finish(), ...practiceResult(score, run.way), ...score.sayIt.result,
    } });
  }

  render(renderer: WebGLRenderer, width: number, height: number) {
    const run = this.run;
    if (!run) return false;
    const { view } = run;
    const feel = this.host.speedFeel();
    view.render(renderer, width, height, run.gate, feel, run.approach, run.passing);
    feel?.presentRoad(view.camera, view.speedFovDelta, view.shakeAmplitude, view.streakCount);
    if (run.openingFrames !== undefined && !view.preparing && --run.openingFrames === 0) {
      run.openingFrames = undefined;
      this.enterDrive(run);
    }
    return true;
  }

  input(input: ModeInput) {
    if (input.kind !== "key") return true;
    if (this.dialogue.key(input.key)) return true;
    if (input.key === "escape" && !input.repeat) { this.exit(false); return true; }
    if (this.phase !== "drive") return false;
    if (input.key === "h" && !input.repeat) { this.action("horn"); return true; }
    if (input.key !== " ") return this.controls.key(input);
    input.keys.add(input.key);
    return true;
  }

  padCancel() { this.pad(0, 0); }

  pad(pressed: number, held: number) { if (this.phase === "drive") this.controls.pad(pressed, held); }

  action(name: string, value?: string | boolean) {
    if (this.phase === "drive") this.controls.action(name, value);
    if (name === "start" && isPlayWay(value)) this.startWay(value);
    if (import.meta.env.DEV && name === "way" && this.phase === "briefing" && isPlayWay(value)) useRoad.setState({ way: value });
    if (name === "choose" && typeof value === "string") this.dialogue.choose(value);
    if (name === "mic" && typeof value === "boolean") {
      this.dialogue.setMic(value);
      useRoad.setState({ micOn: value });
    }
    if (name === "replay" && this.run?.gate && !this.run.gate.crossed && !this.run.gate.prompt.gap &&
      (!EARLY_GATE_PHRASES || this.run.approach?.hasCue)) {
      useRoad.getState().sayIt?.cancel();
      if (this.run.approach?.cue.end === undefined) this.run.replay = true;
      else this.replayGate(this.run);
    }
    if (name === "steer" && typeof value === "string" && this.phase === "drive" &&
      (!EARLY_GATE_PHRASES || this.run?.approach?.canChoose)) this.steer(Number(value));
    if (name === "horn" && this.phase === "drive" && this.host.time() - this.hornAt >= 0.36) {
      this.hornAt = this.host.time();
      audio.sfx("horn");
    }
    if (name === "guide" && this.phase === "result") this.exit(false, true);
    if (name === "again" && this.phase === "result" && this.session) {
      this.dialogue.cancel();
      this.review = new PhraseRun(driver.situation);
      this.session = {};
      this.brief();
    }
  }

  startWay(way: PlayWay) {
    if (this.phase !== "briefing" || !this.session || (way === "phrases" && EDITION.id !== "es")) return false;
    if (EDITION.id === "es") useStore.getState().updateProgress((progress) => setPlayWay(progress, edition, "road", way));
    const first = this.run?.gate?.prompt;
    if (way === "words" && this.crest && first) {
      return this.driveFromCrest(way, preloadGateRun(runPicker(this.crest, edition, way), first, 18, betweenPictures), first);
    }
    const session = this.session;
    void this.begin(session, way).catch((error) => {
      if (this.session !== session) return;
      console.warn("Road game could not start", error);
      this.unavailable();
    });
    return true;
  }

  private clearRun() {
    if (!this.run) return;
    this.run.score.sayIt.close();
    this.run.gate?.dispose();
    this.run.passing?.dispose();
    this.run.landmark?.dispose();
    this.run.track.dispose();
    this.run.view.dispose();
    this.run = undefined;
  }

  exit(immediate: boolean, onFoot = false) {
    const usedRoad = !!this.run?.pick;
    if (this.phase === "drive" && this.run) rememberRun(edition, this.run.way, this.run.score.history);
    this.phase = "town";
    this.session = null;
    this.dialogue.cancel();
    this.review = new PhraseRun(driver.situation);
    karaoke.road.stop();
    this.clearRun();
    audio.stop();
    audio.stopRideSound("road");
    this.releaseDrive();
    this.host.speedFeel()?.restoreTownPose();
    this.host.speedFeel()?.clearRoadPose();
    if (this.lift) {
      this.host.deferLift();
      this.host.hideNpc(driver.npc, false);
      if (usedRoad && !immediate && !this.returnedTaxi) {
        const ride = this.host.rides.createModeCar({ ...TAXI, ...this.exitEdge.return, id: "lift-taxi" }, this.lift.park(), () => {});
        this.returnedTaxi = { lift: this.lift, ride };
      }
      if (!usedRoad || immediate) this.lift.returnToEdge();
      this.lift.dispose();
      if (usedRoad && !immediate && this.returnedTaxi) this.host.returnCar(this.returnedTaxi.ride, onFoot, this.exitEdge);
    } else if (this.source && !immediate) this.host.returnCar(this.source, onFoot, this.exitEdge);
    this.lift = undefined;
    this.source = undefined;
    this.cabinet = false;
    this.pool = undefined;
    this.crest = undefined;
    resetRoadUi();
    this.host.left("road");
  }

  dispose() {
    if (this.active) this.exit(true);
    if (this.returnedTaxi) {
      this.host.rides.removeModeCar(this.returnedTaxi.ride);
      this.returnedTaxi.lift.disposeCar();
      this.returnedTaxi = undefined;
    }
  }

  previewOptions(options?: readonly string[]) {
    const gate = this.run?.gate;
    if (gate && !gate.crossed) useRoad.setState({ prompt: options ? { ...gate.prompt, options: [...options] } : gate.prompt });
  }

  forceGate(correct: boolean) {
    if (!import.meta.env.DEV || this.phase !== "drive" || !this.run) return false;
    this.run.forced = correct;
    const gate = this.run.gate;
    if (gate && !gate.crossed) this.steer(correct ? gate.prompt.right : (gate.prompt.right + 1) % 3);
    return true;
  }

  steer(lane: number) {
    if (this.run && Number.isInteger(lane) && lane >= 0 && lane <= 2) this.run.target = laneOffset(lane);
  }

  jumpTimer(seconds: number) {
    if (this.phase === "drive" && this.run && Number.isFinite(seconds)) {
      this.run.score.elapsed = Math.min(DRIVE_SECONDS, Math.max(this.run.score.elapsed, seconds));
    }
  }

  debug() {
    const run = this.run, ui = useRoad.getState();
    const gate = run?.gate?.crossed ? undefined : run?.gate;
    return { phase: this.phase, lifted: this.lifted, car: this.source?.id ?? (this.lift ? "lift-taxi" : undefined),
      model: this.source?.model ?? (this.lift ? TAXI.model : undefined),
      elapsed: run?.score.elapsed, duration: DRIVE_SECONDS, distance: run?.distance,
      lane: run && laneAt(run.car.x), x: run?.car.x, speed: run?.car.speed, roadPosition: run?.car.s,
      boost: run?.car.boost, wobble: run?.car.wobble, liftHeight: run?.car.height, drifting: run?.car.drifting,
      tier: run?.view.roadTier, windStreaks: run?.view.streakCount,
      checkpoint: run?.checkpoint, checkpointsPassed: ui.checkpointsPassed, landmark: run?.landmark?.kind,
      landmarkDistance: run?.landmark && run.landmark.distance - run.car.s, coast: run?.coast,
      choosing: ui.choosing,
      fov: run?.view.camera.fov, carFrame: run?.view.carFraming(),
      settleFrame: run?.view.settleFraming(),
      visibleGhost: run?.view.visibleGhost, continuity: run?.view.departureDebug(), renderSerial: run && boardFaces.road.serial, registration: run && boardFaces.road.debug(),
      hazards: run && [...run.track.pieces.values()].flatMap(({ index, features }) => features.map((feature, i) => {
        const { x, z } = point(feature.s, feature.x);
        return { kind: feature.kind, id: `${index}:${i}`, x, z, hit: feature.hit, lane: laneAt(feature.x), s: feature.s };
      })),
      propBatches: run?.view.props.drawnBatches,
      nextRamp: run && [...run.track.pieces.values()].flatMap(({ features }) => features)
        .filter(({ kind, s }) => kind === "ramp" && s > run.car.s).sort((a, b) => a.s - b.s)
        .map(({ s, x }) => ({ distance: s - run.car.s, lane: laneAt(x) }))[0],
      pieces: run?.track.pieces.size, released: run?.track.released,
      gates: gate?.prompt.options, right: gate?.prompt.right, gateDistance: run && gate && gate.distance - run.car.s - run.view.bumperOffset,
      archDistance: run && run.gate && run.gate.distance - run.car.s - run.view.bumperOffset,
      ...(import.meta.env.DEV ? { way: ui.way, phrasePrompt: gate?.prompt.phrase && { p: gate.prompt.phrase.p, pClip: gate.prompt.phrase.pClip },
        karaoke: karaoke.road.debug(), ...(run?.approach?.debug(run.car.s + run.view.bumperOffset, run.car.speed) ?? { cueEndsIn: 0, gateIn: undefined, window: CHOOSE_WINDOW }) } : {}),
      word: gate && gateWord(gate.prompt), gap: !!gate?.prompt.gap, points: run?.score.points, said: run?.score.sayIt.count,
      rightGates: run?.score.right, totalGates: run?.score.total, streak: run?.score.streak, result: ui.result,
      choices: ui.choices.map(({ key }) => key), line: ui.line?.key, liftFrame: this.lift?.framing(), ghost: !!this.best };
  }
}
