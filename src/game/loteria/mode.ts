import { standaloneSentence } from "../../content/phrase-context";
import { Vector3, type Object3D } from "three";
import { NPCS } from "../../content/npcs";
import { getSituation, loadSituation } from "../../content/situations/catalog";
import type { Sentence } from "../../convo/compose";
import { EDITION } from "../../edition";
import {
  LOTERIA_CALLER as BETO, LOTERIA_DECK, LOTERIA_NEIGHBOR as TONA, LOTERIA_SITUATION as SIT, LOTERIA_UI,
  type LoteriaCard,
} from "../../editions/es/content/loteria";
import { LOTERIA_ACCEPT, LOTERIA_LINES } from "../../editions/es/content/loteria-lines";
import { countPlay } from "../../state/playStats";
import { L } from "../../ui/i18n";
import { activityExitLabel } from "../../ui/kit/GameExit";
import { isPhoneDevice, reducedMotion, richFx } from "../quality";
import { audio } from "../audio";
import { createCharacter, type GameCharacter } from "../characters";
import { ModeDialogue } from "../kit/dialogue";
import type { ModeHost } from "../kit/host";
import { conversationLine, learnerTurn } from "../kit/lines";
import type { GameMode, ModeFrame, ModeInput } from "../kit/modes";
import { SayItRound, type SayItCue, type SayItTarget } from "../kit/sayIt";
import { keepPhrases, PhraseRun } from "../kit/phrases";
import { DealArm, DEAL_LIFT, dealPoseAt, poseCallerCard } from "./dealPose";
import { BETO_DEAL_Z, BETO_STAGE_YAW, frameLoteria, HOLDER_AT, loteriaShot, TONA_STAGE_YAW } from "./framing";
import {
  BETOS_STAND, LEARNER_SEAT, LOTERIA_APPROACH, LOTERIA_BULBS, LOTERIA_HOLDER, TABLE_SEAT, TONAS_SEAT,
} from "./location";
import type { LoteriaView } from "../real/games/loteria";
import { cardsNeeded, listenStage, LoteriaRoundState, roundKind, SIDE } from "./logic";
import { CallerCardFace } from "./scene";
import { loteriaNames, loteriaUi, resetLoteriaUi, useLoteria, type CardLabel, type Phase } from "./store";

const shoutKey = "lt_a_loteria";
const cardKey = ({ id }: LoteriaCard) => `lt_c_${id}`;
const phraseKeys = ["lt_b_check", "lt_b_buena", "lt_t_tiene", "lt_t_casi"];
const prettyCards = new Set(["rosa", "estrella", "colibri", "luna"]);
const callExtras = ["lt_b_next", "lt_b_ahi_va"];
const directions: Record<string, [number, number]> = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };

type LoteriaHost = Pick<ModeHost, "acting" | "add" | "canStart" | "entered" | "fade" | "left" | "owns" | "place" | "player" | "prepare"
  | "rig" | "updatePose">;

interface LoteriaSceneHost {
  npc(id: string): GameCharacter | undefined;
  prop(id: string): Object3D | undefined;
  dusk(): () => void;
  save(): void;
}

interface Run {
  round: LoteriaRoundState;
  phase: Phase;
  busy: boolean;
  time: number;
  namedAt: number;
  coveredAt: number;
  readyAt: number;
  winning: readonly number[];
  motionTime: number;
  dealAt: number;
  namedMotionAt: number;
  hiddenDeal: boolean;
  landAt: number;
  guestUntil: number;
  rewarded: boolean;
  lastCoach: number;
  coaches: Map<string, number>;
  markTip: boolean;
  lateTip: boolean;
  uncalled: boolean;
  wrongShout: boolean;
  shout: boolean;
  shoutAt: number;
  shoutSentence: Sentence;
  speech: SayItRound;
  cue?: SayItCue;
  spotlight: number;
  review: PhraseRun;
}

interface Stage {
  beto: GameCharacter;
  tona: GameCharacter;
  guests: GameCharacter[];
  restore(): void;
  holder?: Object3D;
  holderHome?: Vector3;
  face?: CallerCardFace;
  heads: [Vector3, Vector3];
}

export function createLoteriaMode(host: LoteriaHost, scene: LoteriaSceneHost) {
  return EDITION.id === "es" ? new LoteriaMode(host, scene) : null;
}

export class LoteriaMode implements GameMode {
  readonly id = "loteria";
  readonly cleanScreen = "menu";
  readonly exitLabel = activityExitLabel;
  readonly conversation = { situation: SIT, label: L(LOTERIA_UI.start) };
  private readonly dealArm = new DealArm();
  private discardSeat?: () => void;
  private starting = false;
  private attempt = 0;
  private run: Run | null = null;
  private stage: Stage | null = null;
  private labels: Record<string, CardLabel> = {};
  private roundIndex = 0;
  private seed = 0;
  private speed = 1;
  private debugSeed: number | undefined;
  private speaker = BETO;
  private micOn = false;
  private dialogue = new ModeDialogue({
    speechFallback: true,
    allowBrowserVoice: true,
    framePlayback: true,
    say: (line) => {
      if (!line) return;
      if (line.key.startsWith("lt_c_") || line.key.startsWith("lt_v_")) {
        const sentence = standaloneSentence(line.sentence);
        if (!sentence) return;
        line = { ...line, sentence };
      }
      if (!(this.run?.round.faceDown && line.key.startsWith("lt_c_"))) this.run?.review.add(line.sentence);
      if (line.key.startsWith("lt_v_")) loteriaUi({ verse: line, caller: null });
      else if (this.speaker === TONA) loteriaUi({ neighbor: line });
      else loteriaUi({ caller: line });
    },
    choices: (choices) => loteriaUi({ choices: choices.filter((line) => line.key !== shoutKey) }),
    mic: (mic) => loteriaUi({ mic }),
    acting: () => this.host.acting?.(),
    actor: (waiting, line) => {
      if (!this.stage) return;
      const id = !waiting && line?.key.startsWith("lt_t_") ? TONA : BETO;
      return { actor: id === TONA ? this.stage.tona : this.stage.beto, id, motion: "head" };
    },
  });

  constructor(private host: LoteriaHost, private scene: LoteriaSceneHost) {}

  get active() { return !!this.starting || this.stage !== null; }
  get camera() { return this.stage ? "stage" as const : undefined; }
  controlsNpc(id: string) { return id === TONA && this.stage !== null; }
  /** What is on the table, for whoever draws it (real/games/loteria.ts). */
  get view(): LoteriaView | null {
    const { stage, run } = this, round = run?.round;
    return stage && round ? {
      beto: stage.beto, tona: stage.tona, card: round.current, hidden: round.faceDown, score: run!.phase === "score", calls: round.called.length,
      board: round.board, covered: round.covered, hers: round.neighbor, hersCovered: round.neighborCovered,
    } : null;
  }
  event(name: string) { if (name === this.id) return this.id; }

  start(option?: string) {
    if (this.active || !this.host.canStart() || !this.scene.npc(TONA)) return false;
    const firstHand = import.meta.env.VITE_BOOK_REVIEW === "1" && option === "review";
    this.starting = true;
    const attempt = ++this.attempt;
    const load = getSituation(SIT);
    if (load) return this.enter(attempt, firstHand);
    void loadSituation(SIT).then((sit) => {
      if (this.attempt !== attempt || !this.starting || !this.host.owns(this.id)) return;
      if (!sit || !this.host.canStart()) this.exit(true);
      else this.enter(attempt, firstHand);
    }, () => { if (this.attempt === attempt) this.exit(true); });
    return true;
  }

  private enter(attempt: number, firstHand: boolean) {
    const tona = this.scene.npc(TONA);
    if (!tona) { this.exit(true); return false; }
    // Prepare the cast while the plaza is still visible. Placement and lighting wait for the fade.
    const beto = this.person(BETO, BETOS_STAND.x, BETO_DEAL_Z, BETO_STAGE_YAW);
    const guests = [
      this.person("chloe", 25.1, -26.02, Math.PI - 0.3, true),
      this.person("sam", 26.2, -26.02, Math.PI - 0.25, true),
      this.person("sara", 27.15, -26.02, Math.PI + 0.1, true),
    ];
    const cast = [beto, ...guests];
    const discard = () => {
      for (const person of cast) { person.root.removeFromParent(); person.dispose?.(); }
    };
    this.discardSeat = discard;
    const fading = this.host.fade(() => {
      if (this.attempt !== attempt || !this.starting || !this.host.owns(this.id)) return;
      if (this.scene.npc(TONA) !== tona) { this.exit(true); return; }
      this.discardSeat = undefined;
      this.host.prepare();
      const player = this.host.player();
      const oldSeat = player.seatY, oldVisible = player.root.visible, oldPlayerSurface = player.handSurface;
      this.host.place(LEARNER_SEAT.x, LEARNER_SEAT.z, LEARNER_SEAT.rot);
      player.seatY = TABLE_SEAT;
      player.handSurface = { x0: 20.325, x1: 23.675, z0: -27.5, z1: -26.5, top: 1.0, rest: true };
      player.setAnim("sit");
      player.root.visible = false;

      const oldRotation = tona.root.rotation.y, oldWatch = tona.watch, oldSteady = tona.steady;
      tona.root.rotation.y = TONA_STAGE_YAW;
      const oldSurface = tona.handSurface;
      tona.handSurface = { x0: 20.325, x1: 23.675, z0: -27.5, z1: -26.5, top: 1.0, rest: true };
      tona.watch = null;
      tona.steady = true;
      this.host.add(...cast.map((person) => person.root));
      const bulbs = this.scene.prop(LOTERIA_BULBS);
      const unlit = this.scene.prop("loteria-bulbs-unlit");
      const holder = this.scene.prop(LOTERIA_HOLDER);
      const holderAngle = holder?.rotation.clone();
      const holderHome = holder?.position.clone();
      const face = holder && new CallerCardFace(holder);
      if (bulbs) bulbs.visible = true;
      if (unlit) unlit.visible = false;
      const daylight = this.scene.dusk();
      this.stage = { beto, tona, guests, holder, holderHome, face,
        heads: [this.head(beto), this.head(tona)],
        restore: () => {
          daylight();
          if (bulbs) bulbs.visible = false;
          if (unlit) unlit.visible = true;
          if (holder && holderHome && holderAngle) {
            face?.dispose();
            holder.position.copy(holderHome);
            holder.rotation.copy(holderAngle);
          }
          discard();
          tona.root.rotation.y = oldRotation;
          tona.handSurface = oldSurface;
          tona.watch = oldWatch;
          tona.steady = oldSteady;
          player.seatY = oldSeat;
          player.handSurface = oldPlayerSurface;
          player.setAnim("idle");
          player.root.visible = oldVisible;
        },
      };

      this.labels = Object.fromEntries(LOTERIA_DECK.flatMap((card) => {
        const line = conversationLine(SIT, BETO, cardKey(card), LOTERIA_LINES, false);
        const sentence = line && standaloneSentence(line);
        return sentence ? [[card.id, { name: sentence.en, gloss: sentence.nat, sentence }]] : [];
      }));
      this.roundIndex = 0;
      this.seedForCues = 0;
      this.seed = this.debugSeed ?? Math.floor(Math.random() * 0x100000000);
      this.starting = false;
      this.host.entered(this.id);
      this.host.rig.stage = loteriaShot();
      this.host.rig.mode = "stage";
      this.host.rig.stageSnap();
      this.begin(firstHand);
    });
    if (!fading) this.exit(true);
    return fading;
  }

  private person(id: string, x: number, z: number, rot: number, sit = false) {
    const npc = NPCS[id];
    const ch = createCharacter({ ...npc.look, female: npc.gender === "f" });
    ch.root.name = `loteria-${id}`;
    ch.root.position.set(x, 0, z);
    ch.root.rotation.y = rot;
    if (sit) {
      ch.seatY = TABLE_SEAT; ch.setAnim("sit");
      ch.handSurface = { x0: 20.325, x1: 27.575, z0: -27.5, z1: -26.5, top: 1.0, rest: true };
    }
    return ch;
  }

  private begin(firstHand = false) {
    this.dialogue.cancel();
    this.dialogue.setMic(this.micOn);
    resetLoteriaUi();
    const round = new LoteriaRoundState(this.roundIndex, this.seed + this.roundIndex,
      LOTERIA_DECK.filter((card) => Object.hasOwn(this.labels, card.id)));
    const shoutSentence = conversationLine(SIT, BETO, shoutKey, LOTERIA_LINES, true)!;
    const run: Run = this.run = {
      round, phase: "opening", busy: true, time: 0, namedAt: 0, coveredAt: Infinity, readyAt: Infinity,
      winning: [], motionTime: 0, dealAt: -Infinity, namedMotionAt: Infinity, hiddenDeal: false, landAt: Infinity, guestUntil: 0, rewarded: false,
      lastCoach: -Infinity, coaches: new Map(), markTip: false, lateTip: false, uncalled: false, wrongShout: false, shout: false, shoutAt: 0, speech: new SayItRound(), spotlight: -1,
      shoutSentence, review: new PhraseRun(SIT),
    };
    this.stage?.face?.show();
    this.poseDeal(run);
    run.review.lines(loteriaNames(round.board, this.labels));
    loteriaUi({ board: round.board, labels: this.labels, kind: round.kind, next: roundKind(this.roundIndex + 1), micOn: this.micOn, shoutSentence });
    countPlay("games", this.id);
    if (firstHand) void this.call(run);
    else void this.opening(run);
  }

  private async opening(run: Run) {
    if (!await this.say(run, "lt_b_open")) return;
    if (!await this.say(run, `lt_b_${run.round.kind}`)) return;
    audio.sfx("loteriaShuffle"); // Don Beto shuffles the deck
    if (run.round.index > 0 && !await this.say(run, "lt_t_suerte")) return;
    if (await this.say(run, "lt_b_go")) void this.call(run);
  }

  private async say(run: Run, key: string, replay = false) {
    if (this.run !== run) return false;
    this.speaker = key.startsWith("lt_t_") ? TONA : BETO;
    loteriaUi({ neighbor: null, ...(this.speaker === BETO ? { caller: null } : {}) });
    const line = await this.dialogue.say(SIT, this.speaker, key, LOTERIA_LINES, replay);
    return line != null && this.run === run;
  }

  private setPhase(run: Run, phase: Phase) {
    run.phase = phase;
    const ready = phase === "waiting" && !run.busy;
    loteriaUi({ phase, replay: ready && !!run.round.current, canAdvance: this.canAdvance(run), sayIt: ready ? run.cue : undefined });
  }

  private sync(run: Run) {
    const { round } = run;
    const card = round.current;
    if (card && !round.faceDown) {
      const sentence = this.labels[card.id]?.sentence;
      if (sentence) run.review.add(sentence);
    }
    const winningCells = round.winner === "neighbor" ? [] : run.winning;
    run.spotlight = round.board.findIndex((cell) => cell.id === card?.id);
    loteriaUi({
      current: card, faceDown: round.faceDown, covered: [...round.covered], ready: !round.winner && winningCells.length > 0, winningCells,
      called: round.called.slice(0, round.faceDown ? -1 : undefined).reverse(),
      glow: listenStage(round.index, round.called.length) === "glow" && !round.covered.has(run.spotlight) ? run.spotlight : -1,
    });
  }

  private async call(run: Run) {
    run.speech.close();
    run.cue = undefined;
    this.dialogue.cancelTurn();
    run.busy = true;
    this.setPhase(run, "calling");
    const { round } = run;
    const skipped = run.spotlight >= 0 && !round.covered.has(run.spotlight);
    const late = skipped && !run.lateTip;
    run.lateTip ||= late;
    loteriaUi({ tip: late ? "tipLate" : null, caller: null, neighbor: null, verse: null, glow: -1, landedCall: 0 });
    if (round.called.length && this.random() < 0.25 && !await this.say(run, callExtras[Math.floor(this.random() * 2)])) return;
    const card = round.draw();
    if (!card) { this.wait(run); return; }
    run.coveredAt = Infinity;
    run.dealAt = run.motionTime;
    run.namedMotionAt = run.landAt = Infinity;
    run.hiddenDeal = round.faceDown;
    this.poseDeal(run);
    this.stage?.face?.show(card.id);
    this.sync(run);
    if (useLoteria.getState().glow >= 0 && !run.markTip && !late) {
      run.markTip = true;
      loteriaUi({ tip: "tipMark" });
    }
    if (!await this.sing(run, card)) return;
    if (run.shout) round.shout();
    round.reveal();
    run.namedMotionAt = run.motionTime;
    run.landAt = run.motionTime + (reducedMotion() ? 0 : DEAL_LIFT);
    this.sync(run);
    if (round.winner) { void this.finish(run); return; }
    run.cue = run.speech.open({ ...this.spokenTarget(cardKey(card)), onAward: () => this.dialogue.feedback("understood") }, {
      ...this.spokenTarget(shoutKey, run.shoutSentence),
      available: () => !!round.pattern && !run.shout,
      onAward: () => this.requestShout(run, true),
    });
    run.cue.subscribe(() => { if (this.run === run) loteriaUi({ canAdvance: this.canAdvance(run) }); });
    this.wait(run);
    this.dialogue.glance(HOLDER_AT);
  }

  private poseDeal(run: Run) {
    if (!this.stage) return;
    const { beto, holder, holderHome } = this.stage;
    if (!holder || !holderHome) return;
    const pose = dealPoseAt(run.motionTime, run.dealAt, run.namedMotionAt, reducedMotion());
    const showing = poseCallerCard(holder, holderHome, BETO_STAGE_YAW, run.hiddenDeal, pose);
    this.dealArm.pose(beto, holder, pose.reach, showing);
  }

  private canAdvance(run: Run) {
    return run.phase === "waiting" && !run.busy && !run.shout && !run.wrongShout
      && !Number.isFinite(run.landAt) && run.round.canDraw && run.cue?.getSnapshot() !== "listening";
  }

  private advance(run: Run) {
    if (this.canAdvance(run)) void this.call(run);
  }

  private async sing(run: Run, card: LoteriaCard, replay = false) {
    const key = `lt_v_${card.id}`;
    const line = card.verse && conversationLine(SIT, BETO, key, LOTERIA_LINES, false);
    if (line && standaloneSentence(line) && !await this.say(run, key, replay)) return false;
    return this.say(run, cardKey(card), replay);
  }

  private random() {
    // Separate from the round RNG so dialogue has no influence on the boards or the draw.
    const n = Math.sin(++this.seedForCues * 127.1 + this.seed * 0.13) * 43758.5453;
    return n - Math.floor(n);
  }
  private seedForCues = 0;

  private wait(run: Run) {
    run.namedAt = run.time;
    if (run.round.covered.has(run.spotlight)) run.coveredAt = run.time;
    run.busy = false;
    this.setPhase(run, "waiting");
    this.dialogue.attend(true);
  }

  private spokenTarget(key: string, sentence = conversationLine(SIT, BETO, key, LOTERIA_LINES, true)!): SayItTarget {
    const match = learnerTurn([{ key, sentence }], LOTERIA_ACCEPT);
    return {
      phrases: match.phrases,
      evaluate: (text) => {
        const heard = match.read(text);
        return heard.answer ? "complete" : heard.verdict;
      },
    };
  }

  private cover(run: Run, index: number) {
    if (run.phase !== "calling" && run.phase !== "waiting") return;
    loteriaUi({ focus: index });
    const result = run.round.cover(index);
    if (result === "uncalled") {
      this.dialogue.feedback("puzzled");
      const count = (useLoteria.getState().bounce?.count ?? 0) + 1;
      loteriaUi({ bounce: { index, count }, tip: "tipNotYet" });
      audio.sfx("soft");
      if (!run.coaches.has("lt_t_noyet")) run.uncalled = true;
    }
    if (result !== "covered") return;
    audio.sfx("beanDrop");
    if (index === run.spotlight) {
      run.coveredAt = Math.max(run.namedAt, run.time);
      this.dialogue.feedback("understood");
    }
    const pattern = run.round.pattern;
    if (pattern && !run.winning.length) {
      run.winning = [...pattern];
      run.readyAt = run.time;
      audio.sfx("loteriaDing", 0.26);
      if (richFx()) {
        this.stage?.guests[0]?.react?.("nod");
        run.guestUntil = run.motionTime + 0.44;
      }
    }
    this.sync(run);
  }

  private requestShout(run: Run, spoken = false) {
    if (run.phase !== "calling" && run.phase !== "waiting") return;
    if (run.round.pattern) {
      run.shout = true;
      run.shoutAt = run.time + (spoken ? 0.55 : 0);
    } else run.wrongShout = true;
    loteriaUi({ canAdvance: false });
  }

  private async repeat(run: Run) {
    const card = run.round.current;
    if (!card || run.phase !== "waiting" || run.busy) return;
    run.busy = true;
    run.cue?.cancel();
    loteriaUi({ replay: false, canAdvance: false, sayIt: undefined, neighbor: null, caller: null, verse: null });
    this.dialogue.cancelTurn();
    if (await this.sing(run, card, true)) this.wait(run);
  }

  private coachLine(run: Run) {
    const { round } = run;
    const call = round.called.length;
    if (call - run.lastCoach < 3) return;
    const used = (key: string) => run.coaches.get(key) ?? 0;
    if (run.uncalled && !used("lt_t_noyet")) return "lt_t_noyet";
    if (round.pattern) {
      if (!used("lt_t_grite") && run.time - run.readyAt >= 5) return "lt_t_grite";
      return;
    }
    if (call > round.deck.length - 3) return;
    if (call <= 14 && run.spotlight >= 0 && !round.covered.has(run.spotlight) && run.time - run.namedAt >= 4 && used("lt_t_tiene") < 2) return "lt_t_tiene";
    if (!used("lt_t_casi") && cardsNeeded(round.kind, round.covered) === 1) return "lt_t_casi";
    if (!used("lt_t_falta") && cardsNeeded(round.kind, round.neighborCovered) === 1) return "lt_t_falta";
    if (!used("lt_t_nada") && call >= 3 && call <= 5 && !round.neighborCovered.size) return "lt_t_nada";
    if (!used("lt_t_esquites") && call >= 8 && call <= 12) return "lt_t_esquites";
    if (!used("lt_t_bonita") && prettyCards.has(round.current?.id ?? "")) return "lt_t_bonita";
  }

  private async aside(run: Run, key: string) {
    run.busy = true;
    run.cue?.cancel();
    loteriaUi({ replay: false, canAdvance: false, sayIt: undefined });
    this.dialogue.cancelTurn();
    if (key.startsWith("lt_t_")) {
      run.lastCoach = run.round.called.length;
      run.coaches.set(key, (run.coaches.get(key) ?? 0) + 1);
    }
    if (!await this.say(run, key)) return;
    loteriaUi({ neighbor: null });
    run.busy = false;
    this.setPhase(run, "waiting");
    this.dialogue.attend(true);
  }

  private async finish(run: Run) {
    run.speech.close();
    const { round } = run;
    this.dialogue.cancelTurn();
    run.busy = true;
    this.setPhase(run, "finishing");
    loteriaUi({ tip: null, glow: -1, ready: false });
    const winning = round.winner === "learner" ? run.winning.map((index) => round.board[index]) : [];
    audio.sfx("crowdCheer");
    if (round.winner === "learner") {
      if (!await this.say(run, "lt_b_buena")) return;
    } else {
      for (const key of ["lt_t_gane", "lt_b_tona", "lt_t_otra", "lt_b_end"]) if (!await this.say(run, key)) return;
    }
    this.score(run, winning);
  }

  private score(run: Run, winning = run.winning.map((index) => run.round.board[index])) {
    const { round } = run;
    if (!run.rewarded) {
      run.rewarded = true;
      const rewardKeys = [...phraseKeys, ...winning.slice(0, 3).map(cardKey)];
      const phrases = [run.shoutSentence, ...rewardKeys.flatMap((key) =>
        conversationLine(SIT, key.startsWith("lt_t_") ? TONA : BETO, key, LOTERIA_LINES, false) ?? [])];
      keepPhrases(SIT, phrases);
      run.review.add(run.shoutSentence);
      loteriaUi({ result: {
        winner: round.winner!, calls: round.called.length, covered: round.covered.size, heard: round.byEar.size,
        phrases: phrases.length, review: run.review.finish(), ...run.speech.result,
      } });
    }
    this.host.rig.stage = loteriaShot(true);
    this.setPhase(run, "score");
    loteriaUi({ caller: null, neighbor: null, read: [] });
  }

  private async practice(run: Run) {
    if (run.phase !== "score" || run.round.winner !== "learner" || run.winning.length !== SIDE) return;
    this.host.rig.stage = loteriaShot();
    const pending = run.winning.map((index) => run.round.board[index]);
    this.setPhase(run, "reading");
    loteriaUi({ read: [...pending] });
    if (!await this.say(run, "lt_b_check")) return;
    while (pending.length) {
      const choice = await this.dialogue.expect(SIT, BETO, pending.map(cardKey), LOTERIA_LINES, LOTERIA_ACCEPT);
      if (!choice || this.run !== run) return;
      pending.splice(pending.findIndex((card) => cardKey(card) === choice.key), 1);
      loteriaUi({ read: [...pending] });
    }
    this.score(run);
  }

  private head(person: GameCharacter) {
    return person.headPosition?.(new Vector3()) ?? person.root.position.clone().add(new Vector3(0, person.height * 0.86, 0));
  }

  frameStage(width: number, height: number) {
    if (!this.stage || !this.run) return;
    const score = this.run.phase === "score";
    const area = document.querySelector(score ? ".loteria-score-scene" : ".loteria-scene")?.getBoundingClientRect();
    if (!area?.height || !area.width) return;
    const panel = score && width <= 740 && width < height
      ? document.querySelector(".loteria-score .mode-score-card")?.getBoundingClientRect() : null;
    const visible = panel ? { left: area.left, top: area.top, width: area.width,
      height: Math.min(area.height, Math.max(1, panel.top - area.top - 6)) } : area;
    const [beto, tona] = this.stage.heads;
    frameLoteria(this.host.rig.cam, width, height, visible, beto, tona, score);
  }

  update({ dt, blocked }: ModeFrame) {
    const { run, stage } = this;
    if (!run || !stage) return;
    const paused = blocked || (typeof document !== "undefined" && document.hidden);
    const step = dt * this.speed;
    this.dialogue.update(step, paused);
    this.host.updatePose(dt, LEARNER_SEAT.rot);
    stage.beto.update(dt);
    stage.tona.update(dt);
    for (let i = 0; i < stage.guests.length; i++) stage.guests[i].update(dt);
    if (paused) { run.cue?.cancel(); return; }
    run.time += step;
    run.motionTime += dt;
    this.poseDeal(run);
    if (run.motionTime >= run.landAt) {
      run.landAt = Infinity;
      if (run.phase !== "leaving") {
        audio.sfx("loteriaDeal");
        loteriaUi({ landedCall: run.round.called.length, canAdvance: this.canAdvance(run) });
      }
    }
    if (run.guestUntil > 0 && run.motionTime >= run.guestUntil) {
      run.guestUntil = 0;
      stage.guests[0]?.react?.(null);
    }
    if (run.phase !== "waiting" || run.busy) return;

    if (run.shout) {
      if (run.time >= run.shoutAt && run.round.shout()) void this.finish(run);
      return;
    }
    if (run.cue?.getSnapshot() === "listening") return;
    if (run.wrongShout) { run.wrongShout = false; void this.aside(run, "lt_b_notyet"); return; }
    const coaching = this.coachLine(run);
    if (coaching) { void this.aside(run, coaching); return; }
    const call = run.round.called.length;
    if (call >= run.round.deck.length) return;
    const due = run.spotlight < 0 ? run.namedAt + 4 : Math.min(run.coveredAt + 1.2, run.namedAt + (call <= 6 ? 10 : 7));
    if (run.time >= due) this.advance(run);
  }

  input(input: ModeInput) {
    const { run } = this;
    if (input.kind !== "key" || !run) return false;
    const { key, repeat } = input;
    if (key === "escape") { if (!repeat) this.exit(false); return true; }
    if (run.phase === "reading" && this.dialogue.key(key)) {
      loteriaUi({ micOn: this.micOn = this.dialogue.micOn });
      return true;
    }
    if (run.phase !== "waiting" && run.phase !== "calling") return false;
    if (key === "n" && !isPhoneDevice()) {
      if (!repeat) this.advance(run);
      return true;
    }
    const dir = directions[key];
    if (dir) {
      const index = useLoteria.getState().focus;
      const col = Math.max(0, Math.min(SIDE - 1, index % SIDE + dir[0]));
      const row = Math.max(0, Math.min(SIDE - 1, Math.floor(index / SIDE) + dir[1]));
      loteriaUi({ focus: row * SIDE + col });
      return true;
    }
    if (![" ", "enter", "l", "r"].includes(key)) return false;
    if (!repeat) {
      if (key === "l") this.requestShout(run);
      else if (key === "r") void this.repeat(run);
      else this.cover(run, useLoteria.getState().focus);
    }
    return true;
  }

  action(name: string, value?: string | boolean) {
    const { run } = this;
    if (!run) return;
    if (name === "exit") { this.exit(false); return; }
    if (name === "again" && run.phase === "score") {
      this.roundIndex++;
      this.host.rig.stage = loteriaShot();
      this.begin();
    }
    if (name === "cover" && typeof value === "string" && /^\d+$/.test(value) && run.round.board[Number(value)]) this.cover(run, Number(value));
    if (name === "focus" && (run.phase === "waiting" || run.phase === "calling") && typeof value === "string") {
      const focus = Number(value);
      if (run.round.board[focus] && useLoteria.getState().focus !== focus) loteriaUi({ focus });
    }
    if (name === "replay") void this.repeat(run);
    if (name === "next-card") this.advance(run);
    if (name === "practice") void this.practice(run);
    if (name === "shout") this.requestShout(run);
    if (name === "read" && run.phase === "reading" && typeof value === "string") this.dialogue.choose(value);
    if (name === "mic" && run.phase === "reading") {
      this.micOn = value === true;
      this.dialogue.setMic(this.micOn);
      loteriaUi({ micOn: this.micOn });
    }
  }

  exit(immediate: boolean) {
    if (!this.active) return;
    this.run?.speech.close();
    if (!immediate && this.run && this.stage) {
      if (this.run.phase !== "leaving") {
        if (this.run.phase === "score") this.host.rig.stage = loteriaShot();
        this.dialogue.cancel();
        // Invalidate all of the previous round's pending continuations.
        const leaving = this.run = { ...this.run, phase: "leaving", busy: true, review: new PhraseRun(SIT) };
        loteriaUi({ result: null, caller: null, verse: null, read: [], ready: false, winningCells: [], replay: false, tip: null, glow: -1 });
        this.setPhase(leaving, "leaving");
        void this.say(leaving, "lt_t_bye").then(() => { if (this.run === leaving) this.exit(true); });
      }
      return;
    }

    this.starting = false;
    this.attempt++;
    this.discardSeat?.();
    this.discardSeat = undefined;
    this.run = null;
    this.labels = {};
    this.dialogue.cancel();
    const stage = this.stage;
    this.stage = null;
    if (stage) {
      stage.tona.talkPose?.interrupt();
      stage.restore();
      this.host.rig.stage = null;
      this.host.rig.cam.zoom = 1;
      this.host.rig.cam.clearViewOffset();
      this.host.place(LOTERIA_APPROACH.x, LOTERIA_APPROACH.z, LOTERIA_APPROACH.rot);
      this.scene.save();
    }
    resetLoteriaUi();
    this.host.left(this.id);
  }

  debug(seed: number, speed: number) {
    if (!import.meta.env.DEV) return;
    this.debugSeed = seed;
    this.speed = Math.max(1, Math.min(speed, 12));
  }

  state() {
    const { run, stage } = this;
    if (!import.meta.env.DEV || !run || !stage) return null;
    const { phase, round } = run;
    const holder = stage.holder;
    return { phase, kind: round.kind, board: round.board.map(({ id }) => id), current: round.current?.id, faceDown: round.faceDown, covered: [...round.covered],
      deal: holder && { holder: holder.getWorldPosition(new Vector3()), front: holder.getWorldDirection(new Vector3()),
        hand: stage.beto.joint("foreR").localToWorld(new Vector3(0, stage.beto.rightHand.position.y, 0)),
        art: stage.face?.art, landed: useLoteria.getState().landedCall },
      said: run.speech.count, winningCells: run.winning, rewarded: run.rewarded, calls: round.called.map(({ id }) => id), ready: !!round.pattern, heads: [this.head(stage.beto), this.head(stage.tona)] };
  }

  dispose() { this.exit(true); }
}
