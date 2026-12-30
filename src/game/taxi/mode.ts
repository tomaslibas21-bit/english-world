import * as THREE from "three";
import { TAXI_CAR, TAXI_CONVERSATION, TAXI_ROUTES } from "../../content/taxi";
import { TAXI_ACCEPT, TAXI_LINES } from "../../content/taxi-lines";
import { NPCS } from "../../content/npcs";
import { npcVoice } from "../../content/voices";
import { loadSituation, prefetchSituations } from "../../content/situations/catalog";
import { EDITION } from "../../edition";
import { useStore } from "../../state/store";
import { countPlay } from "../../state/playStats";
import { sendStat } from "../../state/stats";
import { audio } from "../audio";
import { createCharacter, type GameCharacter } from "../characters";
import { ModeDialogue, type KitLine } from "../kit/dialogue";
import { actionHelp, updateHelp, type HelpLevel } from "../kit/help";
import type { ModeHost } from "../kit/host";
import type { GameMode, ModeFrame, ModeInput } from "../kit/modes";
import { PadButton } from "../padButtons";
import { keepPhrases, PhraseRun } from "../kit/phrases";
import { controlsFrom } from "../rides/drive";
import { isPhoneDevice, reducedMotion, richFx } from "../quality";
import type { Ride } from "../rides/Rides";
import type { Door, StandTaxi } from "../world/town";
import { carFootprint, carHasRoof, carModelEntry } from "../world/carModels";
import { L } from "../../ui/i18n";
import { CAR_SEATS } from "../rides/shapes";
import {
  approach, approachDistance, approachSpeed, checkDecision, cueDue, decisionHeading, listeningSpeed, parkingBayInRange, resetPose,
  TAXI_LISTEN_MARGIN, taxiScore, type TaxiRoute,
} from "./route";
import { createStopBay } from "./stopBay";
import { resetTaxiUi, useTaxi } from "./store";

type Phase = "opening" | "drive" | "wrong" | "passed" | "closing" | "result";
type Run = {
  route: TaxiRoute; door: Door; phase: Phase; index: number; first: number; missed: boolean; stopMiss: boolean; hardStop: boolean;
  crashes: number; collision: boolean; nearTime: number; spoken: boolean; pending: boolean;
  passTime: number; help: HelpLevel; kept: Map<string, KitLine>; cue: KitLine | null;
  listenTime?: number; estimate?: number; resetting?: boolean; wrongReady?: boolean;
  feedback?: { index: number; clean: boolean; time: number };
  review: PhraseRun;
};

const { situation, npc } = TAXI_CONVERSATION;
const drivingKeys = new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " "]);
const Assist = { pointer: 1, space: 2, enter: 4, pad: 8 } as const;
export const TAXI_APPROACH = { x: TAXI_CAR.x, z: TAXI_CAR.z + 1.85, rot: Math.PI };
const taxiModel = carModelEntry(TAXI_CAR.model);
const wheelRadius = 0.3 * taxiModel.scale[2];
const FEEDBACK_SECONDS = 0.7;
const DECISION_BUFFER = 5;

function laneArrow() {
  const arrow = new THREE.Shape();
  arrow.moveTo(-0.27, 0.5);
  arrow.lineTo(0.27, 0.5);
  arrow.lineTo(0.27, -0.25);
  arrow.lineTo(0.5, -0.25);
  arrow.lineTo(0, -0.5);
  arrow.lineTo(-0.5, -0.25);
  arrow.lineTo(-0.27, -0.25);
  return new THREE.ShapeGeometry(arrow).rotateX(-Math.PI / 2);
}

export function createTaxiMode(host: ModeHost) {
  const stand = host.standTaxi;
  return stand && NPCS[npc] && TAXI_ROUTES.length ? new TaxiMode(host, stand) : null;
}

class TaxiMode implements GameMode {
  readonly id = "taxi";
  readonly cleanScreen = "menu";
  readonly exitLabel = L("Išlipti");
  readonly conversation = { situation, label: L("Vairuoti taksi") };
  private run: Run | null = null;
  private scoreAspect = 0;
  private passenger: GameCharacter | null = null;
  readonly car: Ride;
  private wheels?: THREE.Object3D[];
  private assist = 0;
  private marker = new THREE.Group();
  private ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.84, 36).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: "#ffd166", transparent: true, opacity: 0.85, depthWrite: false }));
  private halo = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 36).rotateX(-Math.PI / 2), this.ring.material.clone());
  private highlight = new THREE.Mesh(laneArrow(),
    new THREE.MeshBasicMaterial({ color: "#ffd166", transparent: true, opacity: 0.23, depthWrite: false }));
  private stopBay?: ReturnType<typeof createStopBay>;
  private bodySettle = 0;
  private markerTime = 0;
  private dialogue = new ModeDialogue({
    say: (line) => {
      this.padCancel();
      if (line) this.run?.review?.add(line.sentence);
      useTaxi.setState({ line, revealed: null });
    },
    choices: (choices) => {
      this.run?.review?.lines(choices);
      useTaxi.setState({ choices });
    },
    mic: (mic) => useTaxi.setState({ mic }),
    acting: () => this.host.acting?.(),
    actor: () => this.passenger?.root.visible ? { actor: this.passenger, id: npc, motion: "head" } : undefined,
  });

  constructor(private host: ModeHost, private stand: StandTaxi) {
    this.car = host.rides.createModeCar(TAXI_CAR, stand.root);
    this.marker.position.set(TAXI_APPROACH.x, 0.04, TAXI_APPROACH.z);
    this.marker.add(this.ring, this.halo);
    this.highlight.visible = false;
    host.add(this.marker, this.highlight);
  }

  get active() { return this.run !== null; }
  get camera() { return this.run?.phase === "result" && this.host.rig.stage ? "stage" : "follow"; }
  get route() { return this.run?.route; }
  get townDrive() { return this.run && this.isDriving(this.run) ? this.car : undefined; }

  private isDriving(run: Run) { return run.phase === "drive" || run.phase === "passed"; }

  private startDriving(run: Run) {
    run.phase = "drive";
    this.host.startTownDrive(this.car);
  }
  get padDriving() { return this.run?.phase === "drive" || this.run?.phase === "passed"; }
  get padAction() { return this.active && this.run?.phase !== "result" && !useTaxi.getState().choices.length; }
  get padPhase() { return this.run?.phase; }

  padBack() { this.host.exitMode(); return true; }
  /** B on the Taxi's answers: the same exit as the physical Escape. */
  padBackFrom(surface: string) {
    if (surface !== "choice" || !this.run || this.run.phase === "result") return false;
    this.host.exitMode();
    return true;
  }

  padTick(_input: unknown, pressed: number, released: number) {
    if (released & PadButton.A) this.padCancel();
    if (!this.padDriving) return;
    const { action, line } = useTaxi.getState();
    const assist = !!(pressed & PadButton.A) && action && line;
    if (assist) this.setAssist(Assist.pad, true);
    if (pressed & PadButton.RB) {
      this.host.horn?.();
      return "horn" as const;
    }
    if (assist) return "confirm" as const;
  }

  private setAssist(source: number, held: boolean) {
    if (held) this.assist |= source;
    else this.assist &= ~source;
  }

  padCancel() { this.setAssist(Assist.pad, false); }
  blur() { this.assist = 0; }

  allowsRideHints() {
    const run = this.run;
    return run?.phase === "drive" && !useTaxi.getState().line
      && !parkingBayInRange(run.route, run.index, this.car.m);
  }

  tick(dt: number, outdoors: boolean) {
    this.marker.visible = outdoors && !this.active;
    if (!this.marker.visible) return;
    this.halo.visible = !isPhoneDevice() && this.rich;
    if (!this.halo.visible) return;
    this.markerTime = (this.markerTime + dt * 0.7) % 1;
    this.halo.scale.setScalar(1 + this.markerTime * 0.6);
    this.halo.material.opacity = 0.45 * (1 - this.markerTime);
  }

  prompt(x: number, z: number) {
    const distance = Math.hypot(x - this.marker.position.x, z - this.marker.position.z);
    if (distance > 2.5) return null;
    prefetchSituations([situation]);
    return { distance, label: L("Vairuoti taksi"), kind: "taxi" } as const;
  }

  start() {
    if (!this.host.canStart(true) || this.active) return false;
    prefetchSituations([situation]);
    return this.host.fade(() => { if (this.host.owns(this.id)) this.launch(); });
  }

  private launch() {
    const progress = useStore.getState().progress;
    const next = progress.taxi?.nextRoute ?? 0;
    const index = Number.isInteger(next) && next >= 0 ? next % TAXI_ROUTES.length : 0;
    const route = TAXI_ROUTES[index];
    const door = this.host.doors.find((d) => d.loc === route.destination);
    if (!door) {
      if (this.run) this.exit(true); else this.host.left(this.id);
      return;
    }

    const { x, z } = this.car.home;
    useStore.getState().dismissRideToasts();
    this.host.prepare();
    const player = this.host.player().root.position;
    if (Math.hypot(player.x - x, player.z - z) > 5) this.host.place(x, z + 2.5, Math.PI);
    this.host.rides.resetPosition(this.car, route.start);
    if (!this.host.board(this.car)) {
      if (this.run) this.exit(true);
      else { this.host.rides.resetPosition(this.car, this.car.home); this.host.left(this.id); }
      return;
    }
    if (!this.host.snapTaxi(this.car, taxiModel.collisionBox, true)) {
      this.host.dismount(x, z + 2.5, Math.PI);
      this.host.rides.resetPosition(this.car, this.car.home);
      if (this.run) this.exit(true); else this.host.left(this.id);
      return;
    }
    if (this.run?.phase === "result") this.clearScoreShot();
    this.stopBay?.dispose();
    this.stopBay = createStopBay(route);
    this.host.add(this.stopBay.root);
    this.host.hideNpc(npc, true);
    this.passenger = createCharacter(NPCS[npc].look);
    this.passenger.root.traverse((part) => { part.castShadow = false; });
    this.passenger.fidgets = false;
    this.passenger.seatY = CAR_SEATS.seat;
    this.passenger.recline = 0.12;
    this.passenger.setAnim("sit");
    this.car.mesh.add(this.passenger.root);
    this.passenger.root.position.set(-0.43, CAR_SEATS.floor, -0.91);
    // (in the back, under the taxi's roof: heard, not seen, as the learner at the wheel is)
    this.passenger.root.visible = !carHasRoof(TAXI_CAR.model);
    this.assist = 0;
    const help = progress.miniGameHelp?.[this.id]?.level ?? 0;
    resetTaxiUi();
    useTaxi.setState({ micOn: this.dialogue.micOn, gloss: help === 0, total: route.decisions.length });
    const run: Run = {
      route, door, phase: "opening", index: 0, first: 0, missed: false, stopMiss: false, hardStop: false, crashes: 0, collision: false,
      nearTime: 0, spoken: false, pending: false, passTime: 0, help, kept: new Map(), cue: null, review: new PhraseRun(situation),
    };
    this.run = run;
    this.host.entered(this.id);
    useStore.getState().setHud({ ride: "taxi" });
    useStore.getState().updateProgress((p) => { p.taxi = { ...p.taxi, nextRoute: (index + 1) % TAXI_ROUTES.length }; });
    void this.opening(run);
  }

  private say(key: string) { return this.dialogue.say(situation, npc, key, TAXI_LINES); }

  private async answer(run: Run, key: string) {
    const answer = await this.dialogue.expect(situation, npc, [key], TAXI_LINES, TAXI_ACCEPT);
    if (answer && this.run === run) run.kept.set(answer.key, answer);
    return !!answer && this.run === run;
  }

  private async opening(run: Run) {
    // The LT catalog applies the learner table before publishing the situation.
    if (EDITION.helper === "lt") await loadSituation(situation).catch(() => null);
    if (this.run !== run) return;
    if (!await this.say("tx_hello") || this.run !== run) return;
    if (!await this.answer(run, "tx_a_where")) return;
    if (!await this.say(`tx_${run.route.id}_dest`) || this.run !== run) return;
    this.startDriving(run);
  }

  private async cue(run: Run) {
    run.spoken = true;
    run.pending = true;
    run.nearTime = 0;
    run.listenTime = (run.estimate ?? 0) + TAXI_LISTEN_MARGIN;
    const index = run.index;
    const line = await this.say(run.route.decisions[index].key);
    if (this.run !== run || run.index !== index || run.phase !== "drive") return;
    run.cue = line;
    run.listenTime = TAXI_LISTEN_MARGIN;
    run.pending = false;
    useTaxi.setState({ replay: !!line });
  }

  private async wrong(run: Run) {
    this.miss(run);
    if (run.route.decisions[run.index].action === "stop") run.stopMiss = true;
    run.phase = "wrong";
    if (this.dialogue.speaking) this.dialogue.cancel();
    useTaxi.setState({ gloss: run.help === 0, replay: false });
    await this.say("tx_wrong");
    if (this.run === run) run.wrongReady = true;
  }

  private async passed(run: Run) {
    run.stopMiss = true;
    this.miss(run);
    run.phase = "passed";
    run.passTime = 0;
    run.pending = true;
    if (this.dialogue.speaking) this.dialogue.cancel();
    useTaxi.setState({ retry: true, replay: false });
    await this.say("tx_passed");
    if (this.run === run && run.phase === "passed") run.pending = false;
  }

  private miss(run: Run) {
    run.missed = true;
    this.train(run, false);
  }

  private train(run: Run, clean: boolean) {
    useStore.getState().updateProgress((p) => {
      const help = updateHelp(p.miniGameHelp?.[this.id], clean);
      p.miniGameHelp = { ...p.miniGameHelp, [this.id]: help };
      run.help = help.level;
    });
  }

  private resetDecision(run: Run) {
    if (run.resetting) return;
    run.resetting = true;
    if (!this.host.taxiReset(() => {
      if (this.run !== run) return;
      this.dialogue.cancel();
      this.host.rides.resetPosition(this.car, resetPose(approach(run.route, run.index)));
      if (!this.host.snapTaxi(this.car, taxiModel.collisionBox, false, run.route.id === "r1" && run.index === 0)) {
        this.exit(true);
        return;
      }
      this.assist = 0;
      this.startDriving(run);
      run.spoken = run.pending = run.resetting = run.wrongReady = false;
      run.cue = null;
      run.listenTime = 0;
      run.nearTime = 0;
      run.hardStop = false;
      useTaxi.setState({ retry: false, replay: false, gloss: run.help === 0 });
    })) run.resetting = false;
  }

  private credit(run: Run, clean: boolean) {
    run.feedback = { index: run.index, clean, time: 0 };
    useTaxi.setState(({ progress }) => ({ progress: [...progress, clean], feedback: true, retry: false, replay: false }));
  }

  private get rich() {
    return richFx() && useStore.getState().settings.quality === "high";
  }

  private settleBody(offset: number) {
    const visual = this.stand.instance;
    if (visual && offset !== this.bodySettle) visual.position.y += offset - this.bodySettle;
    this.bodySettle = visual ? offset : 0;
  }

  private async closing(run: Run) {
    const { route } = run;
    const score = taxiScore(route.decisions.length - 1, run.first, !run.stopMiss && !run.hardStop, run.crashes);
    const prefix = `tx_${route.id}`;
    // (the last cue asked for again and still being said: the learner's turn would never come)
    if (this.dialogue.speaking) this.dialogue.cancel();
    if (!await this.answer(run, "tx_a_here")) return;
    if (!await this.say("tx_owe") || this.run !== run) return;
    if (!await this.answer(run, `${prefix}_a_fare`)) return;
    if (!await this.say(`${prefix}_tip_${score.tier}`) || this.run !== run) return;
    audio.sfx("coin");
    if (!await this.answer(run, "tx_a_bye")) return;
    if (!await this.say("tx_bye") || this.run !== run) return;

    this.host.fade(() => {
      if (this.run !== run) return;
      this.clearPassenger();
      const { door } = run;
      this.host.dismount(door.outX, door.outZ, door.rot, true);
      this.frameScore();
      run.phase = "result";
      this.dialogue.clearLine();
      keepPhrases(situation, [...run.kept.values()].map((line) => line.sentence));
      const tip = route.tips[score.tier];
      useStore.getState().updateProgress((p) => { if (p.taxi) p.taxi.lastFare = { routeId: route.id, fare: route.fare, tip }; });
      useTaxi.setState({ result: { ...score, fare: route.fare, tip, onTarget: !run.stopMiss, cards: run.kept.size, review: run.review.finish() } });
      countPlay("games", this.id);
      sendStat("taxi", { section: route.id, n: score.points });
    });
  }

  private clearPassenger() {
    if (!this.passenger) return;
    this.passenger.root.removeFromParent();
    this.passenger.dispose?.();
    this.passenger = null;
    this.host.hideNpc(npc, false);
  }

  private clearScoreShot() {
    const { rig } = this.host;
    rig.stage = null;
    rig.mode = "follow";
  }

  private frameScore() {
    const { rig } = this.host;
    const { x, y, z } = this.car.mesh.position;
    const { minX, maxX, minZ, maxZ } = carFootprint({ model: TAXI_CAR.model, x, z, rot: this.car.m.heading });
    const body = new THREE.Box3(new THREE.Vector3(minX, y, minZ),
      new THREE.Vector3(maxX, y + taxiModel.collisionBox.height, maxZ));
    this.scoreAspect = rig.cam.aspect;
    rig.stage = this.host.scoreShot(body);
    if (rig.stage) {
      // Switch views behind the arrival fade, and reframe if the screen turns while the card is open.
      rig.mode = "stage";
      rig.stageSnap();
    }
  }

  update({ dt, x, y, brake, blocked }: ModeFrame) {
    const run = this.run;
    if (!run) return;
    if (run.phase === "result") {
      if (this.scoreAspect !== this.host.rig.cam.aspect) this.frameScore();
      this.host.updatePose(dt, run.door.rot);
      return;
    }
    if (this.host.rides.riding !== this.car) { this.exit(true); return; }
    this.dialogue.update(dt, blocked);
    if (run.feedback && (run.feedback.time += dt) >= FEEDBACK_SECONDS) {
      run.feedback = undefined;
      this.settleBody(0);
      useTaxi.setState({ feedback: false });
    }
    if (run.phase === "wrong" && run.wrongReady && !blocked) this.resetDecision(run);
    const drive = this.isDriving(run);
    const m = this.car.m, previousPace = m.pace;
    const step = run.route.decisions[run.index];
    const path = approach(run.route, run.index);
    const before = approachDistance(path, m);
    if (run.phase === "drive" && !blocked) {
      run.estimate ??= this.dialogue.estimateNpc(situation, npc, step.key, TAXI_LINES);
      const due = cueDue(step, before.remaining, DECISION_BUFFER, run.estimate);
      if (!run.spoken && due && !this.dialogue.speaking) void this.cue(run);
      const waiting = !run.spoken && due ? TAXI_LISTEN_MARGIN : run.listenTime ?? 0;
      m.forwardLimit = Math.min(approachSpeed(before.bend), listeningSpeed(before.remaining, DECISION_BUFFER, waiting, dt));
      run.listenTime = Math.max(run.pending ? TAXI_LISTEN_MARGIN : 0, (run.listenTime ?? 0) - dt);
    } else {
      m.forwardLimit = approachSpeed(before.remaining);
    }
    if (drive && this.assist && useTaxi.getState().action) {
      x = step.action === "left" ? -1 : step.action === "right" ? 1 : 0;
      y = step.action === "stop" ? 0 : 1;
      brake = step.action === "stop";
    }
    const controls = drive && !blocked ? controlsFrom(x, y, brake) : null;
    this.host.drive(dt, controls);
    const { instance } = this.stand;
    if (!this.wheels && instance) this.wheels = taxiModel.wheelNodes.map((name) => instance.getObjectByName(name)!);
    this.wheels?.forEach((wheel) => wheel.rotateX(m.speed * dt / wheelRadius));
    this.passenger?.update(dt);
    // A panel takes the action button away, and its release is not heard over it: nothing is held any more.
    if (blocked) this.assist = 0;
    if (!drive || blocked) { this.showHelp(run, false); return; }

    const bumped = m.bump > 0.3;
    if (bumped && !run.collision) { run.crashes++; this.train(run, false); }
    run.collision = bumped;

    const { remaining, nearest } = approachDistance(path, m);
    const result = checkDecision(run.route, run.index, m);
    if (!run.spoken && result === "wrong") { void this.wrong(run); return; }
    if (!run.spoken) { this.showHelp(run, false); return; }

    const near = remaining <= (step.action === "stop" ? 25 : 18) && nearest < 18;
    run.nearTime = near ? run.nearTime + dt : 0;
    this.showHelp(run, near && run.phase === "drive");
    if (step.action === "stop" && near && remaining <= 5 && (controls?.brake || (controls?.throttle ?? 0) < 0)
      && previousPace > 2.5 && previousPace - m.pace > 9 * dt) run.hardStop = true;
    if (run.pending) return;

    if (result === "stopped") {
      if (run.cue) run.kept.set(run.cue.key, run.cue);
      if (!run.missed) this.train(run, !run.hardStop);
      const clean = !run.stopMiss && !run.hardStop;
      this.credit(run, clean);
      if (clean) audio.sfx("soft", 0.64);
      run.phase = "closing";
      this.showHelp(run, false);
      void this.closing(run);
    } else if (run.phase === "passed") {
      run.passTime += dt;
      if (run.passTime >= 5) this.resetDecision(run);
    } else if (result === "passed") {
      void this.passed(run);
    } else if (result === "wrong") {
      void this.wrong(run);
    } else if (result === "followed") {
      if (run.cue) run.kept.set(run.cue.key, run.cue);
      if (!run.missed) { run.first++; this.train(run, true); }
      this.credit(run, !run.missed);
      this.markLane(run, run.index, "feedback");
      audio.sfx("taxiTurn", 0.43);
      run.index++;
      run.missed = run.spoken = false;
      run.cue = null;
      run.estimate = undefined;
      run.listenTime = 0;
      run.nearTime = 0;
      this.assist = 0;
      this.showHelp(run, false);
    }
  }

  private showHelp(run: Run, near: boolean) {
    const help = actionHelp(run.help, run.nearTime);
    const step = run.route.decisions[run.index];
    const action = near && help.action ? step.action : null;
    const ui = useTaxi.getState();
    if (help.gloss && !ui.gloss && ui.line) run.review?.add(ui.line.sentence);
    if (ui.action !== action) this.padCancel();
    if (ui.action !== action || ui.gloss !== help.gloss) useTaxi.setState({ action, gloss: help.gloss });
    this.highlight.visible = false;
    if (this.stopBay) this.stopBay.root.visible = false;
    if (run.phase === "closing" || (run.phase === "drive" && parkingBayInRange(run.route, run.index, this.car.m))) {
      this.markLane(run, run.route.decisions.length - 1, "paint");
    }
    if (run.phase === "wrong") this.markLane(run, run.index, "wrong");
    else if (run.feedback) this.markLane(run, run.feedback.index, "feedback");
    else if (action) this.markLane(run, run.index, "help");
  }

  private markLane(run: Run, index: number, kind: "help" | "feedback" | "wrong" | "paint") {
    const step = run.route.decisions[index];
    const rich = this.rich;
    if (step.action === "stop") {
      if (!this.stopBay) return;
      this.stopBay.root.visible = true;
      if (kind === "feedback" && run.feedback) {
        const { time, clean } = run.feedback;
        const reduced = reducedMotion();
        this.stopBay.settle(time, clean, rich, reduced);
        const t = !reduced && rich && clean ? Math.min(1, time / 0.25) : 1;
        this.settleBody(-0.02 * Math.sin(Math.PI * t));
      } else if (kind === "paint") {
        this.stopBay.paint();
      } else {
        this.stopBay.pulse(run.nearTime, rich);
      }
      return;
    }
    const yaw = decisionHeading(run.route, index);
    const length = rich && kind !== "help" ? 15 : 8;
    const ahead = 3 + length / 2;
    this.highlight.visible = true;
    this.highlight.position.set(step.at.x + Math.sin(yaw) * ahead, 0.045, step.at.z + Math.cos(yaw) * ahead);
    this.highlight.rotation.y = yaw;
    this.highlight.scale.set(2.15, 1, length);
    this.highlight.material.color.set(kind === "feedback" ? "#9ff4cf" : "#ffd166");
    this.highlight.material.opacity = kind === "help" ? 0.29 : kind === "wrong" ? 0.67 : 0.78;
  }

  input(input: ModeInput) {
    if (!this.run) return false;
    if (input.kind !== "key") return true;
    const { key, keys, repeat } = input;
    const driving = this.isDriving(this.run);
    if (driving && drivingKeys.has(key)) { keys.add(key); return true; }
    if (key === "escape" && !repeat) this.host.exitMode();
    else if (key === "r" && !repeat && this.run.phase === "passed") this.resetDecision(this.run);
    else if (!repeat && this.dialogue.key(key)) useTaxi.setState({ micOn: this.dialogue.micOn });
    else return false;
    return true;
  }

  action(name: string, value?: string | boolean) {
    if (name === "choose") this.dialogue.choose(String(value));
    else if (name === "reveal" && this.run && this.run.phase !== "result") {
      const { line } = useTaxi.getState();
      if (line && line.key === value) {
        this.run.review.add(line.sentence);
        useTaxi.setState({ revealed: line });
      }
    }
    else if (name === "mic") {
      this.dialogue.setMic(!!value);
      useTaxi.setState({ micOn: this.dialogue.micOn });
    } else if (name === "retry" && this.run?.phase === "passed") this.resetDecision(this.run);
    else if (name === "replay" && this.run?.phase === "drive" && this.run.cue) {
      const rider = NPCS[npc];
      void this.dialogue.replayLine(this.run.cue, npcVoice(rider), rider.speed ?? 1, rider.gender === "m");
    } else if (name === "assist") this.setAssist(Assist.pointer, !!value);
    else if (name === "assist-space") this.setAssist(Assist.space, !!value);
    else if (name === "assist-enter") this.setAssist(Assist.enter, !!value);
    else if (name === "assist-blur") this.setAssist(Assist.pointer | Assist.space | Assist.enter, false);
    else if (name === "again" && this.run?.phase === "result") {
      const run = this.run;
      this.host.fade(() => { if (this.run === run) { this.dialogue.cancel(); this.launch(); } });
    }
  }

  exit(immediate: boolean) {
    const run = this.run;
    if (!run) return;
    const leave = () => {
      if (this.run !== run) return;
      this.dialogue.cancel();
      this.settleBody(0);
      this.clearPassenger();
      if (run.phase === "result") {
        this.host.rides.resetPosition(this.car, this.car.home);
        this.clearScoreShot();
        this.host.rig.snap();
      } else this.host.dismount();
      this.run = null;
      this.assist = 0;
      this.highlight.visible = false;
      this.stopBay?.dispose();
      this.stopBay = undefined;
      resetTaxiUi();
      this.host.left(this.id);
    };
    if (immediate || run.phase === "result" || !this.host.fade(leave)) leave();
  }

  dispose() {
    this.exit(true);
    this.host.rides.removeModeCar(this.car);
    if (this.stand.fallback?.parent) this.stand.fallback.geometry.dispose();
    this.marker.removeFromParent();
    this.highlight.removeFromParent();
    this.stopBay?.dispose();
    this.stopBay = undefined;
    for (const mesh of [this.ring, this.halo, this.highlight]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
