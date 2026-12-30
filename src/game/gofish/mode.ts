import { flushSync } from "react-dom";
import { Vector3, type BufferGeometry, type Group, type Mesh, type MeshBasicMaterial, type Object3D, type Texture } from "three";
import { GOFISH_CONVERSATION, GOFISH_DECKS, GOFISH_NAMES, GOFISH_UI, GOFISH_WORDS, goFishWordSentence } from "../../content/gofish";
import { GOFISH_ACCEPT, GOFISH_LINES, GOFISH_SPEAKER_NAMES } from "../../content/gofish-lines";
import { NPCS } from "../../content/npcs";
import { prefetchSituations } from "../../content/situations/catalog";
import { coachVoice, npcVoice } from "../../content/voices";
import { speechSupported } from "../../convo/speech";
import { countPlay, readPlayStats } from "../../state/playStats";
import { sitProgress } from "../../state/progress";
import { useStore } from "../../state/store";
import { audio } from "../audio";
import type { GameCharacter } from "../characters";
import { ModeDialogue, type KitLine } from "../kit/dialogue";
import { actionHelp, type HelpLevel } from "../kit/help";
import type { ModeHost } from "../kit/host";
import { conversationLine } from "../kit/lines";
import type { GameMode, ModeFrame, ModeInput } from "../kit/modes";
import { keepPhrases, PhraseRun } from "../kit/phrases";
import { SayItRound } from "../kit/sayIt";
import { isPhoneDevice, reducedMotion, richFx } from "../quality";
import { STYLED } from "../style";
import { DINING, DINING_SEATS, DINNER_PROPS, GOFISH_PROMPT, SEAT_HEIGHT, TABLETOP_CORNERS,
  DiningFrame, diningShot, hostBounds } from "./framing";
import { deal, defaultTarget, finished, finishTurn, npcAsk, PLAYERS, prepareTurn, resolveAsk, seededRandom, targets,
  validAsk, type Ask, type Hands, type Npc, type Player, type Round, type TurnResult, type Word, winner } from "./logic";
import { PAIR_LAND, PAIR_SHOW, PILE_GAP, REVEAL_GAP, TableCards, pairPile } from "./props";
import { sayItCard } from "./sayIt";
import { resetGoFishUi, useGoFish, type Step } from "./store";

const { situation } = GOFISH_CONVERSATION;
const ui = useGoFish.setState;
const view = useGoFish.getState;
const askKey = (word: Word) => `gf_ask_${word}`;
const YES = "gf_yes", NO = "gf_nope";
const REACH_TIME = 0.12;
const TALLY_TIME = 0.18;
const FACE_HALF_WIDTH = 26;
const FACE_HALF_HEIGHT = 29;
const TABLE_GUTTER = 8;
const COMPACT_PILE_HALF = 13;
const PILE_REVEAL_GUTTER = 9; // Keep the full 8px after positions are rounded for CSS.
const PILE_CORNERS = {
  dan: TABLETOP_CORNERS[0], nora: TABLETOP_CORNERS[2], learner: TABLETOP_CORNERS[1],
};
type RoomHost = {
  room(): Group | null;
  npc(id: Npc): GameCharacter | undefined;
  place(x: number, z: number, rot: number): void;
  savePlace(): void;
};

/** The table as it stands this frame. The cards and their atlas still belong to the game. */
export type GoFishView = Readonly<{
  deck: number;
  atlas: Texture | null;
  dealt: boolean;
  hands: Readonly<Hands>;
  pairs: Readonly<Hands>;
  pond: number;
  turn: Player;
  step: Step;
  picked: Word | null;
  speaker: Player | null;
  target: Player | null;
  move: Readonly<{ from: Player | "pond"; to: Player; word: Word; paired: boolean; t: number }> | null;
  landing: Readonly<{ owner: Player; word: Word; t: number }> | null;
}>;

type Flight = NonNullable<TurnResult["move"]> & { paired: boolean; duration: number };
type Actor = ReturnType<typeof seatActor>;
type Run = {
  round: Round;
  actors: Record<Npc, Actor>;
  playerSeatY: GameCharacter["seatY"];
  playerVisible: boolean;
  playerFace: Vector3;
  dinnerProps?: Object3D;
  dinnerWasVisible?: boolean;
  props: TableCards;
  random: () => number;
  firstRound: boolean;
  asks: number;
  replies: number;
  right: number;
  sayIt: SayItRound;
  drawTime: number;
  pairPracticed: boolean;
  tallyTime: number;
  reach?: { host: Npc; elapsed: number };
  handovers: number;
  npcStarted: boolean;
  tipListen: boolean;
  hostExchange: boolean;
  lucky: boolean;
  phone: boolean;
  replyKey?: string;
  tracking?: { host: Npc; previous: GameCharacter["watch"]; point: Vector3 };
  lastAsk?: KitLine;
  review: PhraseRun;
  began: boolean;
  skipIntro: boolean;
  closing: boolean;
  wait?: { left: number; card?: Flight; finish(ok: boolean): void };
  takeFish?: () => void;
  frame: DiningFrame;
};

function seatedFace(ch: GameCharacter, standingHeight: number, build = 1) {
  const y = STYLED ? ch.height - 0.65 : SEAT_HEIGHT + 0.1 * build + standingHeight * (0.93 / 1.75);
  return ch.root.position.clone().add(new Vector3(0, y, 0.12).applyAxisAngle(new Vector3(0, 1, 0), ch.root.rotation.y));
}

function seatActor(ch: GameCharacter, id: Npc) {
  const { x, z, rot } = DINING_SEATS[id];
  const home = { position: ch.root.position.clone(), rot: ch.root.rotation.y, anim: ch.anim, seatY: ch.seatY,
    busy: ch.busy, watch: ch.watch, steady: ch.steady, attentive: ch.attentive };
  const height = ch.height;
  ch.root.position.set(x, 0, z);
  ch.root.rotation.y = rot;
  ch.seatY = SEAT_HEIGHT;
  ch.setAnim("sit");
  ch.busy = null;
  ch.attentive = ch.steady = true;
  return { ch, home, face: seatedFace(ch, height, NPCS[id].look.build) };
}

export function createGoFishMode(host: ModeHost, room: RoomHost) { return new GoFishMode(host, room); }

class GoFishMode implements GameMode {
  readonly id = "gofish";
  readonly cleanScreen = "menu";
  readonly camera = "stage";
  readonly indoorPrompt = true;
  readonly exitLabel = GOFISH_UI.done;
  readonly conversation = { situation, label: GOFISH_UI.start, option: "conversation" };
  private run: Run | null = null;
  private starting = false;
  private debugSeed?: number;
  private speaker: Player = "dan";
  private listener: Npc = "dan";
  private addressee: Player = "learner";
  private projection = new Vector3();
  private projectPhoneCards?: () => void;
  private playback = new ModeDialogue({
    allowBrowserVoice: true,
    framePlayback: true,
    say: (line) => {
      if (line) this.run?.review.add(line.sentence);
      ui({ line: line ? { ...line, speaker: this.speaker } : null, busy: !!line && this.active });
    },
    choices: (choices) => {
      if (view().step !== "ask") this.run?.review.lines(choices);
      ui({ choices });
    },
    mic: (mic) => ui({ mic }),
    answer: (line) => {
      this.run?.review.add(line.sentence);
      this.speaker = "learner";
      ui({ line: { ...line, speaker: "learner" }, busy: true,
        retry: view().step === "reply" && this.run?.replyKey !== line.key });
    },
    acting: () => this.host.acting?.(),
    actor: (listening) => {
      const id = listening ? this.listener : this.speaker;
      if (id === "learner") return;
      const actor = this.run?.actors[id].ch ?? this.room.npc(id);
      if (!actor) return;
      const to = listening ? "learner" : this.addressee;
      return { actor, id, player: to === "learner" && this.run ? this.host.player() : undefined,
        partner: to === "learner" || to === this.run?.tracking?.host ? undefined : this.run?.actors[to].ch };
    },
  });

  constructor(private host: ModeHost, private room: RoomHost) {}

  get active() { return this.run !== null; }
  view(): GoFishView | null {
    const run = this.run;
    if (!run) return null;
    const { round, wait } = run, { step, picked, target, line, busy, landing, round: shown } = view();
    // TableCards shares one atlas across the pile (first mesh) and all the moving cards.
    const pile = run.props.root.children[0] as Mesh<BufferGeometry, MeshBasicMaterial>;
    const card = wait?.card, speaker = busy && line ? line.speaker : null;
    // Use the very same countdown as contact with the hand or table, including pauses.
    const settle = reducedMotion() ? 1 : wait ? 1 - Math.min(1, wait.left / PAIR_LAND) : 0;
    return {
      deck: round.deck, atlas: pile.material.map, dealt: !!shown, hands: round.hands, pairs: round.pairs,
      pond: (shown ?? round).pond.length, turn: round.turn, step, picked, speaker,
      target: speaker && speaker !== "learner" ? this.addressee : target ?? (speaker ? this.listener : null),
      move: card && wait ? { from: card.from, to: round.turn, word: card.word, paired: card.paired, t: 1 - wait.left / card.duration } : null,
      landing: landing && { ...landing, t: settle },
    };
  }

  ownsNpc(id: string) { return this.active && (id === "dan" || id === "nora"); }
  available() { return sitProgress(useStore.getState().progress, situation).completions > 0; }

  prompt(x: number, z: number) {
    if (view().offered || this.starting || !this.available() || !this.room.room()) return null;
    const distance = Math.hypot(x - GOFISH_PROMPT.x, z - GOFISH_PROMPT.z);
    if (distance > 1.2) return null;
    prefetchSituations([situation]);
    return { distance, label: GOFISH_UI.start, kind: "gofish" } as const;
  }

  start(option?: string) {
    const debug = import.meta.env.DEV && option === "debug";
    const review = import.meta.env.VITE_BOOK_REVIEW === "1" && option === "review";
    if (this.active || this.starting || !this.room.room() || !this.host.canStart(true) || (!debug && !review && !this.available())) return false;
    if (debug || review || option === "conversation") return this.begin(undefined, review);
    if (!view().offered) {
      ui({ offered: true });
      this.speaker = "dan";
      this.addressee = "learner";
      void this.playback.say(situation, "dan", "gf_offer", GOFISH_LINES);
    }
    return true;
  }

  private begin(previous?: Run, skipIntro = false) {
    if (this.starting || !this.host.canStart(true)) return false;
    const offer = view().offered ? view().line : null;
    if (!this.host.fade(() => {
      if (!this.starting || !this.host.owns(this.id)) return;
      this.starting = false;
      if (previous) this.clearRun(previous);
      this.launch(offer, skipIntro);
    })) return false;
    this.starting = true;
    this.playback.cancel();
    ui({ offered: false });
    if (previous) previous.closing = true;
    return true;
  }

  private launch(offer: KitLine | null, skipIntro: boolean) {
    const room = this.room.room(), dan = this.room.npc("dan"), nora = this.room.npc("nora");
    if (!room || !dan || !nora) { resetGoFishUi(); this.host.left(this.id); return; }
    resetGoFishUi();
    this.host.prepare();
    const progress = useStore.getState().progress;
    const played = readPlayStats(progress).games.gofish ?? 0;
    const random = seededRandom(this.debugSeed ?? Math.floor(Math.random() * 4294967296));
    this.debugSeed = undefined;
    const round = deal(played % GOFISH_DECKS.length, random);
    const player = this.host.player(), playerSeatY = player.seatY, standingHeight = player.height;
    const playerVisible = player.root.visible;
    const { x, z, rot } = DINING_SEATS.learner;
    this.room.place(x, z, rot);
    player.seatY = SEAT_HEIGHT;
    player.setAnim("sit");
    player.root.visible = false;
    const playerFace = seatedFace(player, standingHeight, progress.profile?.look?.build);
    const actors = { dan: seatActor(dan, "dan"), nora: seatActor(nora, "nora") };
    const hostsFrame = [actors.dan.face, actors.nora.face].flatMap(hostBounds);
    for (const id of GOFISH_SPEAKER_NAMES) actors[id].ch.watch = playerFace;
    const dinnerProps = room.getObjectByName(DINNER_PROPS);
    const dinnerWasVisible = dinnerProps?.visible;
    if (dinnerProps) dinnerProps.visible = false;
    const phone = isPhoneDevice();
    ui({ phone });
    const props = new TableCards(round.deck, phone);
    room.add(props.root);
    this.host.rig.stage = { ...diningShot(phone), rate: 3, fov: 50 };
    this.host.rig.mode = "stage";
    this.host.rig.stageSnap();
    this.run = {
      round, actors, props, playerSeatY, playerVisible, playerFace, dinnerProps, dinnerWasVisible, random, firstRound: played === 0,
      asks: 0, replies: 0, right: 0, sayIt: new SayItRound(), drawTime: 0, pairPracticed: false, tallyTime: 0,
      handovers: 0, npcStarted: false,
      tipListen: false, hostExchange: false, lucky: false, phone, began: false, skipIntro, closing: false, review: new PhraseRun(situation),
      frame: new DiningFrame(
        [...hostsFrame, new Vector3(DINING.x, DINING.surface, DINING.z + 0.59)],
        [...hostsFrame, ...TABLETOP_CORNERS],
      ),
    };
    if (offer) this.run.review.add(offer.sentence);
    this.playback.setMic(true);
    this.host.entered(this.id);
    countPlay("games", this.id);
  }

  private live(run: Run) { return this.run === run && !run.closing; }

  private async say(run: Run, speaker: Npc, key: string, to: Player = "learner") {
    if (!this.live(run)) return false;
    this.speaker = speaker;
    this.addressee = to;
    run.actors[speaker].ch.watch = to === "learner" ? run.playerFace : run.actors[to].face;
    const line = await this.playback.say(situation, speaker, key, GOFISH_LINES);
    if (!this.live(run)) return false;
    ui({ busy: false });
    return !!line;
  }

  private async expect(run: Run, npc: Npc, keys: string[], names?: Npc[]) {
    this.listener = npc;
    const line = await this.playback.expect(situation, npc, keys, GOFISH_LINES, GOFISH_ACCEPT,
      names && {
        names, select: (name) => this.selectTarget(run, name as Npc),
        submit: (line, name) => this.submitAsk(run, line.key.slice("gf_ask_".length), (name ?? view().target) as Npc | null, true),
      });
    if (!this.live(run)) return null;
    ui({ busy: false });
    return line;
  }

  private phase(step: Step, patch: Partial<ReturnType<typeof view>> = {}) {
    if (this.run && (step === "ask" || step === "reply" || step === "fish" || step === "move")) {
      this.closeDraw(this.run);
    }
    ui({ step, target: null, picked: null, hintCard: null, hintReply: null, tip: null, retry: false, ...patch });
  }

  private closeDraw(run: Run) {
    if (!run.drawTime) return;
    run.drawTime = 0;
    run.sayIt.close();
    ui({ drawn: null, drawSayIt: null });
  }

  private delay(run: Run, seconds: number, contact?: () => void, card?: Flight) {
    return new Promise<boolean>((resolve) => {
      run.wait = { left: seconds, card, finish(ok) { if (ok) contact?.(); resolve(ok); } };
    });
  }

  private help(run: Run, count: number): HelpLevel {
    if (run.firstRound && count < 2) return 0;
    return count < 5 ? 1 : 2;
  }

  private showHelp(level: HelpLevel) {
    ui({ gloss: level < 2 });
    return actionHelp(level, 0).action;
  }

  private sync(run: Run, round: Round) {
    for (const id of round.hands.learner) run.review.add(goFishWordSentence(GOFISH_WORDS[id]));
    run.round = round;
    ui({ round });
    run.props.sync(round);
  }

  private async playRound(run: Run) {
    if (!run.skipIntro && !await this.say(run, "nora", "gf_intro")) return;
    audio.sfx("cardShuffle");
    if (!run.skipIntro && !await this.say(run, "nora", "gf_shuffle")) return;
    this.sync(run, run.round);
    if (!run.skipIntro && !await this.say(run, "nora", "gf_first")) return;
    while (this.live(run) && !finished(run.round)) {
      const { turn } = run.round;
      const preparation = prepareTurn(run.round);
      if (preparation?.kind === "skip") {
        if (!await this.advance(run, preparation.round)) return;
        continue;
      }
      if (preparation?.kind === "refill") {
        if (turn === "learner") this.showHelp(this.help(run, run.asks));
        const tip = turn === "learner" && !run.round.hands.learner.length ? GOFISH_UI.outOfCards : null;
        if (!await this.fish(run, tip) || !await this.resolve(run, preparation.outcome, false)) return;
        continue;
      }
      const ask = turn === "learner" ? await this.learnerAsk(run) : await this.computerAsk(run, turn);
      if (!ask || !this.live(run)) return;
      if (!await this.answerAsk(run, ask)) return;
    }
    if (this.live(run)) await this.score(run);
  }

  private async learnerAsk(run: Run): Promise<Ask | null> {
    const names = targets(run.round) as Npc[];
    const target = defaultTarget(run.round) as Npc;
    const guided = this.showHelp(this.help(run, run.asks));
    this.phase("ask", { target, tip: guided ? GOFISH_UI.tipAsk : null });
    const line = await this.expect(run, target, run.round.hands.learner.map(askKey), names);
    if (!line) return null;
    const addressee = view().target ?? target;
    run.actors[addressee].ch.watch = run.playerFace;
    run.lastAsk = line;
    run.asks++;
    return { target: addressee, word: line.key.slice("gf_ask_".length) };
  }

  private async computerAsk(run: Run, npc: Npc) {
    const ask = npcAsk(run.round, run.random);
    if (!ask) return null;
    const guided = this.showHelp(this.help(run, run.replies));
    const listening = ask.target !== "learner" && !run.tipListen;
    const tip = listening ? GOFISH_UI.tipListen(GOFISH_NAMES[npc].nom, GOFISH_NAMES[ask.target as Npc].gen)
      : ask.target === "learner" && guided ? GOFISH_UI.tipAsked(GOFISH_NAMES[npc].nom) : null;
    this.phase("listen", { tip });
    if (listening) run.tipListen = true;
    if (!run.npcStarted) {
      run.npcStarted = true;
      if (!await this.say(run, npc, "gf_my_turn")) return null;
    }
    const hesitates = run.random() < 0.3;
    if (!run.hostExchange && hesitates && !await this.say(run, npc, "gf_hmm", ask.target)) return null;
    return await this.say(run, npc, askKey(ask.word), ask.target) ? ask : null;
  }

  private async learnerReply(run: Run, npc: Npc, word: Word, has: boolean) {
    const question = view().line;
    const guided = actionHelp(this.help(run, run.replies), 0).action;
    const right = has ? YES : NO;
    run.replyKey = right;
    let first = true;
    for (;;) {
      this.phase("reply", {
        line: question, tip: guided ? GOFISH_UI.tipReply : null,
        hintCard: (guided || !first) && has ? word : null,
        hintReply: (guided || !first) && !has ? NO : null,
      });
      const line = await this.expect(run, npc, [YES, NO]);
      if (!line) return false;
      if (line.key === right) {
        run.replies++;
        if (first) run.right++;
        return true;
      }
      first = false;
      this.phase("listen", { retry: true });
      if (!await this.say(run, npc, "gf_sure")) return false;
    }
  }

  private async answerAsk(run: Run, ask: Ask) {
    const { turn, hands } = run.round;
    const has = hands[ask.target].includes(ask.word);
    if (ask.target === "learner") {
      if (!await this.learnerReply(run, turn as Npc, ask.word, has)) return false;
    } else {
      if (view().step !== "listen") this.phase("listen");
      if (has && turn === "learner" && !reducedMotion()) {
        run.props.showMate(turn, ask.word);
        ui({
          mate: run.phone ? ask.word : null,
          handSlot: { word: ask.word, index: hands.learner.indexOf(ask.word) },
        });
        this.projectPhoneCards?.();
      }
      if (!await this.say(run, ask.target, has ? YES : NO, turn)) return false;
    }
    const guided = turn === "learner" && actionHelp(this.help(run, run.asks - 1), 0).action;
    if (!has) audio.sfx("bloop"); // "Go fish!": a little splash into the pond
    if (!has && !await this.fish(run, guided ? GOFISH_UI.tipFish : null)) return false;
    const outcome = resolveAsk(run.round, ask);
    return !!outcome && await this.resolve(run, outcome, guided, ask);
  }

  private async fish(run: Run, tip: string | null) {
    if (!run.round.pond.length) {
      if (run.round.turn !== "learner") return true;
      this.phase("listen", { tip: GOFISH_UI.pondEmpty });
      return this.delay(run, 0.65);
    }
    if (run.round.turn !== "learner") return true;
    this.phase("fish", { tip });
    return new Promise<boolean>((finish) => {
      run.takeFish = () => { run.takeFish = undefined; finish(this.live(run)); };
    });
  }

  private async resolve(run: Run, outcome: TurnResult, guided: boolean, ask?: Ask) {
    const { round, move, pair, again } = outcome;
    const { turn: owner } = round;
    const hostExchange = !!ask && owner !== "learner" && ask.target !== "learner";
    const still = reducedMotion();
    const handSlot = owner === "learner" && pair ? { word: pair, index: run.round.hands.learner.indexOf(pair) } : null;
    const stagePair = () => {
      if (!pair) return;
      run.props.showPair(owner, pair, round.pairs[owner].length, still);
      ui({ incoming: null, mate: null, landing: { owner, word: pair }, ...(handSlot && { handSlot }) });
      this.projectPhoneCards?.();
    };
    if (move) {
      const revealed = move.from === "pond" && owner === "learner";
      if (revealed) run.review.add(goFishWordSentence(GOFISH_WORDS[move.word]));
      const duration = revealed ? 0.95 : still ? 0 : 0.38;
      const incoming = move.from !== "pond";
      this.phase("move", {
        drawn: revealed ? move.word : null,
        incoming: run.phone && incoming && !still ? move.word : null,
        mate: run.phone && incoming && !still ? pair ?? null : null,
        ...(incoming && !still && handSlot && { handSlot }),
      });
      if (revealed && speechSupported()) {
        run.drawTime = 5;
        const cue = run.sayIt.open(sayItCard(GOFISH_WORDS[move.word]));
        cue.subscribe(() => this.playback.holdMic(cue.getSnapshot() === "listening"));
        ui({ drawSayIt: cue });
      }
      if (move.from === "pond") {
        // Shrink the pond immediately, then add the received card to the hand on landing.
        ui({ round: { ...run.round, pond: round.pond } });
        run.props.sync({ ...run.round, pond: round.pond });
      }
      audio.sfx(revealed ? "cardFlip" : "cardSlide");
      if (duration && !still) run.props.slide(move.from, owner, round.pond.length, move.word, duration, !!pair);
      if (incoming) this.projectPhoneCards?.();
      if (move.from !== "pond" && move.from !== "learner" && !still) run.reach = { host: move.from, elapsed: 0 };
      if (incoming && duration && hostExchange && !run.phone && richFx()) {
        const host = move.from as Npc;
        run.tracking = { host, previous: run.actors[host].ch.watch, point: new Vector3() };
      }
      const reachedHand = () => {
        this.stopTracking(run);
        if (pair && (incoming || handSlot)) stagePair();
        else ui({ incoming: null, mate: null });
        this.sync(run, round);
        ui({ drawn: run.drawTime ? move.word : null });
      };
      const slide = duration ? this.delay(run, duration, reachedHand, still ? undefined : { ...move, paired: !!pair, duration }) : Promise.resolve(true);
      if (!duration) reachedHand();
      const thanks = move.from !== "pond" && owner !== "learner" ? this.say(run, owner, "gf_thanks", move.from) : true;
      if (!(await Promise.all([slide, thanks])).every(Boolean) || !this.live(run)) return false;
      if (move.from === "pond" && pair && again && ask && owner !== "learner") {
        run.lucky = true;
        if (!await this.say(run, owner, "gf_lucky")) return false;
      }
    }
    const next = finishTurn(outcome);
    if (hostExchange) run.hostExchange = true;
    if (pair) {
      const firstLearnerPair = owner === "learner" && !run.pairPracticed;
      const listener = ask?.target === "nora" ? "nora" : "dan";
      if (!view().landing) stagePair();
      if (firstLearnerPair) {
        this.phase("pair", { tip: guided ? GOFISH_UI.tipPair : null, hintCard: guided ? pair : null });
        if (!await this.expect(run, listener, ["gf_pair"])) return false;
        run.pairPracticed = true;
      } else if (owner !== "learner" && !await this.say(run, owner, "gf_pair")) return false;
      if (!this.live(run)) return false;
      const laid = next.turn === owner ? next : { ...next, turn: owner };
      const contact = () => {
        run.props.endPair();
        run.tallyTime = TALLY_TIME;
        flushSync(() => {
          this.sync(run, laid);
          ui({ landing: null, tallyPulse: owner, ...(handSlot && { handSlot: { ...handSlot, scored: true } }) });
        });
        audio.sfx("pairChime");
      };
      this.phase("move");
      run.props.collectPair();
      const collecting = this.delay(run, PAIR_SHOW + PAIR_LAND, contact);
      const speech = !firstLearnerPair && owner === "learner" ? this.announcePair(run, listener) : true;
      if (!(await Promise.all([collecting, speech])).every(Boolean) || !this.live(run)) return false;
      if (firstLearnerPair && again && !finished(next)) {
        this.phase("listen");
        return this.say(run, ask?.target === "dan" ? "nora" : "dan", "gf_again");
      }
    }
    return this.advance(run, next);
  }

  private async announcePair(run: Run, listener: Npc) {
    const sentence = conversationLine(situation, listener, "gf_pair", GOFISH_LINES, true);
    if (!sentence) return true;
    this.speaker = "learner";
    const gender = useStore.getState().progress.profile?.gender;
    await this.playback.sayLine({ key: "gf_pair", sentence }, coachVoice(gender), 1, gender === "m", undefined, true);
    if (!this.live(run)) return false;
    ui({ busy: false });
    return true;
  }

  private async advance(run: Run, next: Round) {
    const last = run.round.turn;
    if (run.round !== next) this.sync(run, next);
    this.phase("listen", { turnPulse: run.phone && next.turn !== "learner" && last !== next.turn && !finished(next)
      ? { host: next.turn } : null });
    if (last !== "learner" && next.turn === "learner" && !finished(next) && run.handovers < 3) {
      run.handovers++;
      this.showHelp(this.help(run, run.asks));
      return this.say(run, last, "gf_your_turn");
    }
    return true;
  }

  private async score(run: Run) {
    this.closeDraw(run);
    const won = winner(run.round);
    ui({ gloss: true });
    if (!await this.say(run, won === "nora" ? "nora" : "dan", won === "learner" ? "gf_win_you" : won ? "gf_win_me" : "gf_tie")) return;
    if (!await this.say(run, "dan", "gf_bye")) return;
    const keys = [YES, NO, "gf_pair", "gf_your_turn", ...(run.lucky ? ["gf_lucky"] : [])];
    const sentences = keys.flatMap((key) => conversationLine(situation, "dan", key, GOFISH_LINES, true) ?? []);
    if (run.lastAsk) sentences.unshift(run.lastAsk.sentence);
    keepPhrases(situation, sentences);
    for (const sentence of sentences) run.review.add(sentence);
    this.playback.clearLine();
    if (won === "learner") audio.sfx("winJingle");
    this.phase("score", {
      result: { winner: won, right: run.right, replies: run.replies, cards: sentences.length, ...run.sayIt.result },
      review: run.review.entries(),
    });
  }

  private selectTarget(run: Run, target: Npc) {
    if (!targets(run.round).includes(target)) return;
    run.actors[target].ch.watch = run.playerFace;
    this.listener = target;
    this.playback.attend(true);
    ui({ target });
  }

  private pickTarget(run: Run, target: Npc) {
    if (view().target !== target && targets(run.round).includes(target)) audio.sfx("tick", 0.25);
    this.selectTarget(run, target);
  }

  private submitAsk(run: Run, word: Word, target: Npc | null, spoken = false) {
    const { step, busy, choices } = view();
    if (!this.live(run) || busy || step !== "ask" || run.round.turn !== "learner" || !target
      || !validAsk(run.round, { target, word }) || !choices.some(({ key }) => key === askKey(word))) return false;
    this.selectTarget(run, target);
    return this.playback.choose(askKey(word), spoken);
  }

  private stopTracking(run: Run) {
    if (!run.tracking) return;
    const { host, point, previous } = run.tracking;
    if (run.actors[host].ch.watch === point) run.actors[host].ch.watch = previous;
    run.tracking = undefined;
  }

  private async replay(run: Run) {
    const { line } = view();
    if (!line) return;
    const { speaker } = line;
    this.speaker = speaker;
    ui({ busy: true });
    if (speaker === "learner") {
      const gender = useStore.getState().progress.profile?.gender;
      await this.playback.replayLine(line, coachVoice(gender), 1, gender === "m", true);
    } else {
      const npc = NPCS[speaker];
      await this.playback.replayLine(line, npcVoice(npc), npc.speed ?? 1, npc.gender === "m");
    }
    if (this.live(run)) ui({ busy: false });
  }

  tick(dt: number) {
    if (!view().offered) return;
    const { x, z } = this.host.player().root.position;
    if (!this.room.room() || Math.hypot(x - GOFISH_PROMPT.x, z - GOFISH_PROMPT.z) > 1.75 || useStore.getState().hud.panel) {
      this.exit(true);
      return;
    }
    this.playback.update(dt, false);
  }

  update({ dt, blocked }: ModeFrame) {
    const run = this.run;
    if (!run || run.closing) return;
    // (the drawn card stays while the learner is saying its word)
    if (run.drawTime && view().drawSayIt?.getSnapshot() !== "listening") {
      if (run.drawTime <= dt) this.closeDraw(run);
      else run.drawTime -= dt;
    }
    this.playback.update(dt, blocked);
    if (blocked) return;
    if (!run.began) { run.began = true; void this.playRound(run); }
    const player = this.host.player();
    const { target, step, line } = view();
    const speaker = line?.speaker;
    const partner = target ?? (speaker && speaker !== "learner" ? speaker : "dan");
    player.watch = run.actors[partner].face;
    this.host.updatePose(dt, DINING_SEATS.learner.rot);
    const still = reducedMotion();
    run.props.update(dt, step === "fish", still);
    if (run.tracking) {
      const { host, point } = run.tracking;
      run.actors[host].ch.watch = point.copy(run.props.movingAt);
    }
    for (const actor of Object.values(run.actors)) {
      actor.ch.handSurface = { x0: DINING.x - DINING.width / 2, x1: DINING.x + DINING.width / 2,
        z0: DINING.z - DINING.depth / 2, z1: DINING.z + DINING.depth / 2, top: DINING.surface, rest: true };
      actor.ch.update(dt);
    }
    if (run.reach) {
      const { host } = run.reach;
      run.reach.elapsed += dt;
      if (still || run.reach.elapsed >= REACH_TIME) run.reach = undefined;
      else {
        const ch = run.actors[host].ch, left = host === "dan";
        const arm = ch.joint(left ? "armL" : "armR"), forearm = ch.joint(left ? "foreL" : "foreR");
        const reach = Math.sin(Math.PI * run.reach.elapsed / REACH_TIME);
        arm.rotation.x -= 0.84 * reach;
        arm.rotation.z += (left ? 0.26 : -0.26) * reach;
        forearm.rotation.x += 0.5 * reach;
      }
    }
    for (const actor of Object.values(run.actors)) actor.ch.clearHands?.();
    if (run.tallyTime > 0 && (run.tallyTime -= dt) <= 0) {
      ui({ tallyPulse: null, ...(view().handSlot?.scored && { handSlot: null }) });
    }
    if (run.wait && (run.wait.left -= dt) <= 0) {
      const { finish } = run.wait;
      run.wait = undefined;
      finish(true);
    }
  }

  frameView(width: number, height: number, dt: number, textSize: number, overlay?: HTMLElement | null) {
    const run = this.run;
    if (!run || width <= 0 || height <= 0) return;
    const camera = this.host.rig.cam;
    const area = run.frame.update(camera, width, height, textSize, dt, reducedMotion());
    run.props.fitReveal(camera, width);
    if (!overlay) {
      this.projectPhoneCards = undefined;
      return;
    }
    const px = (name: string, n: number) => {
      const value = `${Math.round(n * 10) / 10}px`;
      if (overlay.style.getPropertyValue(name) !== value) overlay.style.setProperty(name, value);
    };
    const project = (point: Vector3) => this.projection.copy(point).project(camera);
    const screenX = (point: Vector3) => (1 + point.x) * width / 2;
    const screenY = (point: Vector3) => (1 - point.y) * height / 2;
    const tableEdge = Math.max(...TABLETOP_CORNERS.map((corner) => screenY(project(corner))));
    const hostRow = Math.ceil(tableEdge) + TABLE_GUTTER;
    const projectCard = (slot: string, point: Vector3, halfWidth: number, offsetX = 0, halfHeight = FACE_HALF_HEIGHT,
      left = area.left, right = area.right) => {
      const p = project(point);
      px(`--gf-${slot}-x`, Math.max(left + halfWidth, Math.min(right - halfWidth, screenX(p))) + offsetX);
      px(`--gf-${slot}-y`, Math.min(hostRow - TABLE_GUTTER - halfHeight, Math.max(area.top + halfHeight, screenY(p))));
    };
    px("--gf-table-left", area.left);
    px("--gf-table-right", area.right);
    px("--gf-tags-y", hostRow);
    for (const id of GOFISH_SPEAKER_NAMES) px(`--gf-${id}-name`, screenX(project(run.actors[id].face)) - area.left);
    if (view().drawn) projectCard("drawn", pairPile("learner"), 51, 0, 50);
    if (run.phone) {
      let left = area.left, right = area.right;
      for (const id of PLAYERS) {
        projectCard(id, pairPile(id), PILE_GAP / 2 + FACE_HALF_WIDTH);
        const corner = project(PILE_CORNERS[id]);
        const inset = TABLE_GUTTER + COMPACT_PILE_HALF;
        const x = Math.max(area.left + inset, Math.min(area.right - inset,
          screenX(corner) + (id === "nora" ? -inset : inset)));
        px(`--gf-${id}-corner-x`, x);
        const y = screenY(corner) + (id === "learner" ? -COMPACT_PILE_HALF : COMPACT_PILE_HALF);
        px(`--gf-${id}-corner-y`, Math.min(tableEdge - COMPACT_PILE_HALF, Math.max(area.top + COMPACT_PILE_HALF, y)));
        if (run.round.pairs[id].length) {
          const clearance = COMPACT_PILE_HALF + PILE_REVEAL_GUTTER;
          if (id === "nora") right = x - clearance;
          else left = Math.max(left, x + clearance);
        }
      }
      // An async turn can stage new cards between frames. Project them before they are painted.
      this.projectPhoneCards = () => {
        const { incoming, mate, landing } = view();
        const halfReveal = FACE_HALF_WIDTH + REVEAL_GAP / 2;
        const projectFace = (slot: string, point: Vector3, halfWidth: number, offsetX = 0) =>
          projectCard(slot, point, halfWidth, offsetX, FACE_HALF_HEIGHT, left, right);
        if (landing) {
          px("--gf-landing-gap", run.props.faceSpacing);
          projectFace("landing", run.props.movingAt, run.props.faceSpacing / 2 + FACE_HALF_WIDTH);
        }
        if (incoming) projectFace("incoming", run.props.movingAt, FACE_HALF_WIDTH + run.props.incomingOffset, run.props.incomingOffset);
        if (mate) projectFace("mate", run.props.receivingAt, halfReveal, -REVEAL_GAP / 2);
      };
      this.projectPhoneCards();
    }
  }

  input(input: ModeInput) {
    if (input.kind !== "key" || input.repeat) return false;
    const { key } = input;
    if (key === "escape" && (this.active || view().offered || this.starting)) { this.exit(false); return true; }
    const { step, picked, choices, mic } = view();
    if (step === "reply" && (key === "y" || key === "n")) this.action("choose", key === "y" ? YES : NO);
    else if (step === "ask" && /^[0-9]$/.test(key)) this.action("card", view().round?.hands.learner[key === "0" ? 9 : Number(key) - 1]);
    else if (step === "ask" && ["arrowleft", "arrowright", "d", "n"].includes(key)) {
      this.action("target", key === "d" || key === "arrowleft" ? "dan" : "nora");
    } else if (step === "fish" && key === "f") this.action("fish");
    else if (key === "enter" && step === "ask" && picked) this.action("choose", askKey(picked));
    else if (key === "enter" && choices.length === 1) this.action("choose", choices[0].key);
    else if (key === "m" && choices.length) this.action("mic", !(this.playback.micOn && (mic.status === "listening" || mic.status === "starting")));
    else return false;
    return true;
  }

  action(name: string, value?: string | boolean) {
    if (name === "start" && view().offered) { this.begin(); return; }
    const run = this.run;
    if (!run || run.closing) return;
    const { step, choices, picked, busy } = view();
    if (name === "again" && step === "score") this.begin(run);
    if (name === "show") ui({ gloss: true });
    if (name === "mic") {
      if (value === true) view().drawSayIt?.cancel();
      this.playback.setMic(value === true);
      ui({ micOn: this.playback.micOn });
    }
    if (busy) return;
    if (name === "hear") void this.replay(run);
    if (name === "fish" && step === "fish") run.takeFish?.();
    if (step === "ask" && choices.length) {
      if ((name === "host" || name === "target") && (value === "dan" || value === "nora")) {
        if (name === "host" && picked) this.submitAsk(run, picked, value);
        else this.pickTarget(run, value);
      }
      if (name === "drag-hover" && picked && (value === "dan" || value === "nora") &&
        validAsk(run.round, { target: value, word: picked })) audio.sfx("tick", 0.25);
      if ((name === "card" || name === "drag-card") && typeof value === "string" && run.round.hands.learner.includes(value)) {
        const selected = choices.find(({ key }) => key === askKey(value));
        if (!selected || picked === value) return;
        run.review.add(selected.sentence);
        if (name === "card") audio.sfx("tick", 0.25);
        ui({ picked: value, tip: view().tip ? GOFISH_UI.tipWhom : null });
      }
    }
    if (name === "choose" && typeof value === "string") {
      if (step === "ask") {
        if (picked && value === askKey(picked)) this.submitAsk(run, picked, view().target);
      } else if (this.playback.choose(value) && step === "pair") this.closeDraw(run);
    }
  }

  state() {
    if (this.starting) return { step: "starting" as const };
    if (view().offered) return { step: "offer" as const };
    const run = this.run;
    return run ? { step: view().step, round: run.round, asks: run.asks, replies: run.replies, right: run.right, said: run.sayIt.count } : null;
  }

  seed(seed: number) { if (import.meta.env.DEV) this.debugSeed = seed; }

  private clearRun(run: Run) {
    run.closing = true;
    this.closeDraw(run);
    this.playback.cancel();
    run.wait?.finish(false);
    run.takeFish?.();
    for (const { ch, home } of Object.values(run.actors)) {
      ch.root.position.copy(home.position);
      ch.root.rotation.y = home.rot;
      ch.seatY = home.seatY;
      ch.busy = home.busy;
      ch.watch = home.watch;
      ch.steady = home.steady;
      ch.attentive = home.attentive;
      ch.setAnim(home.anim === "wave" ? "idle" : home.anim);
    }
    const player = this.host.player();
    player.seatY = run.playerSeatY;
    player.root.visible = run.playerVisible;
    player.watch = null;
    player.setAnim("idle");
    run.props.dispose();
    if (run.dinnerProps) run.dinnerProps.visible = !!run.dinnerWasVisible;
    this.host.rig.stage = null;
    this.host.rig.cam.zoom = 1;
    this.host.rig.cam.clearViewOffset();
    this.projectPhoneCards = undefined;
    this.run = null;
  }

  exit(immediate: boolean) {
    const run = this.run;
    if (!immediate && run?.closing && !this.starting) return;
    this.starting = false;
    this.playback.cancel();
    if (run) {
      run.closing = true;
      this.closeDraw(run);
      run.props.endPair();
      ui({ incoming: null, mate: null, landing: null, handSlot: null, retry: false, turnPulse: null, tallyPulse: null });
    }
    const close = () => {
      if (run && this.run === run) {
        this.clearRun(run);
        this.room.place(GOFISH_PROMPT.x, GOFISH_PROMPT.z, GOFISH_PROMPT.rot);
        this.room.savePlace();
      }
      resetGoFishUi();
      this.host.left(this.id);
    };
    if (immediate || !run || !this.host.fade(close)) close();
  }

  dispose() { if (this.run || this.starting || view().offered) this.exit(true); }
}
