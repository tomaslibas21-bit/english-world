import * as THREE from "three";
import { BARISTA_CONVERSATION, BARISTA_ORDERS, BARISTA_UI, type OrderPiece, type Pick, type Row } from "../../content/barista";
import { BARISTA_ACCEPT } from "../../content/barista-lines";
import { getSituation, loadSituation, prefetchSituations } from "../../content/situations/catalog";
import type { SituationDef } from "../../content/types";
import { NPCS } from "../../content/npcs";
import { coachVoice } from "../../content/voices";
import { audio } from "../audio";
import { reducedMotion } from "../quality";
import { richMiniGame } from "../kit/miniGameFeel";
import { createCharacter, type GameCharacter } from "../characters";
import { nearbyHandSurface } from "../characters/hands";
import { ModeDialogue, type KitLine } from "../kit/dialogue";
import type { ModeHost } from "../kit/host";
import { conversationLine } from "../kit/lines";
import { retireNpcCaption, useNpcCaption } from "../kit/npcCaption";
import type { GameMode, ModeFrame, ModeInput } from "../kit/modes";
import { keepPhrases, PhraseRun } from "../kit/phrases";
import { useStore } from "../../state/store";
import { sitProgress } from "../../state/progress";
import { countPlay } from "../../state/playStats";
import { sendStat } from "../../state/stats";
import { L } from "../../ui/i18n";
import { BaristaShift } from "./shift";
import { matchesPick, trayPhrases, trayRows } from "./tray";
import { BaristaServing, CounterProps, CUP_AT, CUP_SERVED, disposeBaristaProps } from "./props";
import { baristaExitLabel, baristaMenu, baristaPieceLine, baristaThanks } from "./menu";
import { resetBaristaUi, useBarista } from "./store";
import { COUNTER_SEAT, COUNTER_VIEW, MIA_ASIDE, MIA_INTRO, counterDetails, counterShot, fitCounterView, scoreDetails, welcomeDetails, welcomeShot, type CounterLens } from "./framing";

const { situation, npc } = BARISTA_CONVERSATION;
export const BARISTA_PROMPT = { x: -2.55, z: -2.03, rot: Math.PI };
const STAFF = { x: -1.2, z: -4.2, rot: 0 };
const TOWARD_BARISTA = Math.atan2(STAFF.x - COUNTER_SEAT.x, STAFF.z - COUNTER_SEAT.z);
const DOOR = new THREE.Vector3(0, 0, 5.8);
const AISLE = [new THREE.Vector3(1.72, 0, 4.18), new THREE.Vector3(1.68, 0, 1.28), new THREE.Vector3(0.63, 0, -0.95)];
const QUEUE = new THREE.Vector3(0.5, 0, -1.15);
const LEAVE = [new THREE.Vector3(-2.96, 0, -1.68), new THREE.Vector3(-3.3, 0, 0.7), new THREE.Vector3(-1.9, 0, 4.46), DOOR];
const ui = useBarista.setState;
const WALK_SPEED = 2.75;
const SERVE_LEAD = 0.28;
const SERVE_SLIDE = 0.64;
const DRAG_RETURN = 0.12;
const SERVE_BADGE = 0.60;
const COURTESY_WINDOW = 1.6;
export type ServingDrag = "move" | "release" | "cancel";
const GRIP = new THREE.Vector3(-0.135, 0.18, 0.018);

type Actor = { ch: GameCharacter; path: THREE.Vector3[]; idleYaw: number; serving?: THREE.Group; leaving?: boolean };
/** What another drawing of the shift needs to know of it (real/games/barista.ts). It only reads. */
export interface BaristaView {
  step: BaristaShift["step"]; index: number; built: BaristaShift["built"]; /** the cup's way from the work place (0) to the customer (1) */ slide: number; /** they have it in their hands */ taken: boolean;
  /** what the till shows (cents) */ price: number | null; /** who is served now; everybody at the counter with their figure, `leaving` with what they bought */ customer: string; people: { id: string; ch: GameCharacter; way: readonly THREE.Vector3[]; rot: number; leaving: boolean }[];
}
/** Where the cup, the customer and Mia have their places: the other drawing has a different counter. */
export const BARISTA_MARKS = { cup: CUP_AT, served: CUP_SERVED, seat: COUNTER_SEAT, aside: MIA_ASIDE, intro: MIA_INTRO };
type RoomHost = {
  room(): THREE.Group | null;
  mia(): GameCharacter | undefined;
  guests?(): GameCharacter[];
  place(x: number, z: number, rot: number): void;
  savePlace(): void;
};
type Run = {
  shift: BaristaShift;
  cafe: SituationDef;
  menu: ReturnType<typeof baristaMenu>;
  root: THREE.Group;
  props: CounterProps;
  originalProps?: THREE.Object3D;
  actors: Actor[];
  mia: Actor;
  restoreGuests?: () => void;
  miaHome: { position: THREE.Vector3; yaw: number; busy: GameCharacter["busy"]; watch: GameCharacter["watch"]; handSurface: GameCharacter["handSurface"] };
  framing: ReturnType<typeof counterDetails>;
  picture?: { width: number; height: number; lens: CounterLens; workBottom?: number; fitBottom: number };
  drag: number;
  dragReturn?: { from: number; time: number };
  manualRow: boolean;
  courtesyChosen: boolean;
  customer: Actor;
  queued?: Actor;
  serving: BaristaServing | null;
  rich: boolean;
  contact: boolean;
  slide: number;
  kept: Map<string, KitLine>;
  review: PhraseRun;
  wait?: { left: number; finish: (ok: boolean) => void };
  introStarted: boolean;
  guided?: { piece: OrderPiece; index: number; spoken: boolean; accepted: boolean };
  repairReady: boolean;
  replaying: boolean;
  closing: boolean;
};

export function createBaristaMode(host: ModeHost, room: RoomHost) { return new BaristaMode(host, room); }

class BaristaMode implements GameMode {
  readonly id = "barista";
  readonly cleanScreen = "menu";
  readonly exitLabel = baristaExitLabel;
  readonly camera = "stage";
  readonly indoorPrompt = true;
  readonly conversation = { situation, label: L(BARISTA_UI.start), option: "conversation" };
  private run: Run | null = null;
  private offered = false;
  private starting = false;
  private loading: Promise<SituationDef | null> | null = null;
  private speaker?: GameCharacter;
  private cueAnchor = new THREE.Vector3();
  private cueAnchorRight = new THREE.Vector3();
  private serveDirection = new THREE.Vector2();
  private playback = new ModeDialogue({
    allowBrowserVoice: true,
    framePlayback: true,
    say: (line) => {
      const { hiddenOrder, repair } = useBarista.getState();
      if (line && (!hiddenOrder.length || repair || this.run?.shift.step === "correction")) this.run?.review.add(line.sentence);
      ui({ line });
    },
    choices: (choices) => {
      this.run?.review.lines(choices);
      ui({ choices });
    },
    answer: (line) => {
      const run = this.run;
      if (run && line.key === "bs_a_welcome") run.courtesyChosen = true;
    },
    mic: (mic) => ui({ mic }),
    acting: () => this.host.acting?.(),
    actor: (waiting) => {
      const run = this.run;
      const actor = waiting && run ? run.customer.ch : this.speaker;
      if (!actor) return;
      return { actor, id: run && actor === run.customer.ch ? run.shift.order.npc : npc, motion: "head" };
    },
  });

  constructor(private host: ModeHost, private café: RoomHost) {}

  get active() { return this.run !== null; }
  get offering() { return this.offered; }
  view(): BaristaView | null {
    const run = this.run;
    if (!run) return null;
    const { shift, serving } = run, id = (actor: Actor) => (actor === run.mia ? npc : actor.ch.root.name.slice("barista-".length));
    return {
      step: shift.step, index: shift.index, built: shift.built, taken: run.contact, price: useBarista.getState().price, customer: id(run.customer),
      slide: serving && !run.contact ? THREE.MathUtils.clamp((serving.position.z - CUP_AT.z) / (CUP_SERVED.z - CUP_AT.z), 0, 1) : run.contact ? 1 : 0,
      people: run.actors.map((actor) => ({ id: id(actor), ch: actor.ch, way: actor.path, rot: actor.idleYaw, leaving: !!actor.leaving })),
    };
  }
  offerLine() { return this.offered ? useBarista.getState().line : null; }
  available() { return sitProgress(useStore.getState().progress, situation).completions > 0; }

  prompt(x: number, z: number) {
    if (this.offered || this.starting || !this.available() || !this.café.room()) return null;
    const distance = Math.hypot(x - BARISTA_PROMPT.x, z - BARISTA_PROMPT.z);
    if (distance > 1.2) return null;
    prefetchSituations([situation]);
    return { distance, label: this.conversation.label, kind: "barista" } as const;
  }

  start(option?: string) {
    const debug = import.meta.env.DEV && option === "debug";
    const review = import.meta.env.VITE_BOOK_REVIEW === "1" && option === "review";
    if (this.run || !this.café.room() || !this.host.canStart(true) || (!debug && !review && !this.available())) return false;
    if (debug || review || option === "conversation") {
      const started = this.begin();
      if (started) this.host.entered(this.id);
      return started;
    }
    if (this.offered) return true;
    this.offered = true;
    ui({ offered: true });
    return this.withCafe(() => {
      void this.sayMia("bs_offer", this.café.mia());
      return true;
    });
  }

  private begin(previous?: Run) {
    return this.withCafe((cafe) => this.fadeIntoShift(cafe, previous));
  }

  private withCafe(ready: (cafe: SituationDef) => boolean) {
    const cafe = getSituation(situation);
    if (cafe) return ready(cafe);
    if (this.loading) return true;
    // The catalog applies the learner's table before publishing the café's lines.
    const loading = loadSituation(situation).catch(() => null);
    this.loading = loading;
    void loading.then((definition) => {
      if (this.loading !== loading || !this.host.owns(this.id)) return;
      this.loading = null;
      if (definition && this.café.room() && this.host.canStart(true) && ready(definition)) return;
      this.exit(true);
    });
    return true;
  }

  private fadeIntoShift(cafe: SituationDef, previous?: Run) {
    const offer = this.offered ? useBarista.getState().line : null;
    const started = this.host.fade(() => {
      this.starting = false;
      if (!this.host.owns(this.id) || (previous && previous !== this.run)) return;
      if (previous) this.clearRun(previous);
      this.launch(cafe, offer);
    });
    if (!started) return false;
    this.starting = true;
    this.host.entered(this.id);
    this.offered = false;
    this.playback.cancel();
    ui({ offered: false });
    if (previous) previous.closing = true;
    return true;
  }

  private launch(cafe: SituationDef, offer: KitLine | null) {
    const room = this.café.room();
    const barista = this.café.mia();
    if (!room || !barista) { this.host.left(this.id); return; }
    this.host.prepare();
    const player = this.host.player();
    const miaHome = {
      position: barista.root.position.clone(), yaw: barista.root.rotation.y, busy: barista.busy, watch: barista.watch, handSurface: barista.handSurface,
    };
    barista.setAnim("idle");
    barista.busy = null;
    barista.watch = null;
    this.café.place(miaHome.position.x, miaHome.position.z, STAFF.rot);
    player.setAnim("idle");

    const root = new THREE.Group();
    root.name = "barista-shift";
    const rich = richMiniGame();
    const props = new CounterProps(rich);
    root.add(props.root);
    room.add(root);
    const originalProps = room.getObjectByName("sunny-cup-counter-props");
    if (originalProps) originalProps.visible = false;
    const mia = { ch: barista, path: [], idleYaw: 0.50 };
    barista.root.position.copy(MIA_INTRO);
    barista.root.rotation.y = mia.idleYaw;
    const shift = new BaristaShift();
    const customer = this.actor(root, shift.order.npc, COUNTER_SEAT, []);
    customer.ch.root.rotation.y = customer.idleYaw = 1.95;
    // Keep passing café guests out of the opening scene's foreground.
    const guests = this.café.guests?.().filter(({ root }) => root.visible) ?? [];
    for (const { root } of guests) root.visible = false;
    const run: Run = {
      shift, cafe, menu: baristaMenu(cafe), root, props, originalProps, mia, miaHome, customer, actors: [mia, customer],
      restoreGuests: () => { for (const { root } of guests) root.visible = true; },
      framing: counterDetails(customer.ch.height, barista.height),
      serving: null, rich, contact: false, slide: 0, kept: new Map(), review: new PhraseRun(situation),
      introStarted: false, drag: 0, manualRow: false, courtesyChosen: false, repairReady: false, replaying: false, closing: false,
    };
    if (offer) run.review.add(offer.sentence);
    this.run = run;
    resetBaristaUi();
    ui({ micOn: this.playback.micOn, menu: run.menu });
    this.host.entered(this.id);
    this.host.rig.mode = "stage";
    const shot = welcomeShot();
    this.host.rig.stage = { ...shot, rate: 8 };
    this.host.rig.stageSnap();
    this.paint(run);
    sendStat("barista_start");
  }

  private actor(root: THREE.Group, id: string, at: THREE.Vector3, path: THREE.Vector3[]): Actor {
    const { look, gender } = NPCS[id];
    const ch = createCharacter({ ...look, female: look.female ?? gender === "f" });
    ch.root.name = `barista-${id}`;
    ch.root.position.copy(at);
    ch.fidgets = false;
    root.add(ch.root);
    return { ch, path, idleYaw: TOWARD_BARISTA };
  }

  private paint(run: Run) {
    const { shift } = run;
    const guided = shift.step === "order" && shift.help < 2;
    const fix = shift.correction;
    const tray = guided || run.replaying || shift.step === "build" || shift.step === "correction";
    const previous = useBarista.getState();
    const trayReview = tray
      ? previous.tray && previous.built.drink === shift.built.drink ? previous.trayReview : trayPhrases(run.menu, shift.built)
      : undefined;
    if (trayReview && trayReview !== previous.trayReview) run.review.entries(trayReview);
    ui({
      customer: shift.step === "intro" || shift.step === "closing" ? 0 : shift.index + 1,
      step: shift.step, built: { ...shift.built },
      // Owner, 29 Nov: guided customers light up the row to choose from, never the answer chip itself.
      highlight: fix?.chip ?? null,
      repair: !!fix,
      correctionSelected: fix?.selected ?? null,
      tray, trayReview,
      ready: (guided && !!run.guided && !run.guided.accepted) || run.replaying
        || (shift.step === "correction" && run.repairReady && !!fix) || shift.step === "build",
    });
  }

  private sayMia(key: string, ch?: GameCharacter) {
    this.speaker = ch;
    return this.playback.say(situation, npc, key);
  }

  private sayCustomer(run: Run, line: KitLine, listening = false) {
    const { gender } = run.shift.order;
    this.speaker = run.customer.ch;
    return this.playback.sayLine({ ...line, source: { situationId: situation, listening } }, coachVoice(gender), 1, gender === "m");
  }

  private async answer(run: Run, key: string) {
    const line = await this.playback.expect(situation, npc, [key], undefined, BARISTA_ACCEPT);
    if (!line || this.run !== run || run.closing) return false;
    run.kept.set(line.key, line);
    return true;
  }

  private delay(run: Run, seconds: number) {
    return new Promise<boolean>((finish) => { run.wait = { left: seconds, finish }; });
  }

  private async open(run: Run) {
    if (!await this.sayMia("bs_intro", run.mia.ch) || this.run !== run || run.closing) return;
    this.playback.clearLine();
    const caption = useNpcCaption.getState().caption;
    if (caption?.mode === this.id && caption.line.key === "bs_intro") retireNpcCaption(caption.id);
    run.restoreGuests?.();
    run.restoreGuests = undefined;
    run.customer.ch.root.rotation.y = run.customer.idleYaw = TOWARD_BARISTA;
    // Cut between the two marks so the camera never travels through the counter.
    const { rig } = this.host, player = this.host.player();
    rig.stage = { ...counterShot(player.root.position, player.height), rate: 8 };
    rig.stageSnap();
    run.picture = undefined;
    run.mia.idleYaw = Math.atan2(STAFF.x - MIA_ASIDE.x, STAFF.z - MIA_ASIDE.z);
    run.mia.path.push(new THREE.Vector3(MIA_ASIDE.x, 0, MIA_INTRO.z), MIA_ASIDE);
    run.shift.step = "arrive";
    this.paint(run);
  }

  private async greet(run: Run) {
    const { shift } = run;
    shift.step = "greet";
    this.paint(run);
    if (!await this.answer(run, "bs_a_hi")) return;
    if (shift.help < 2) void this.guidedPiece(run);
    else void this.fullOrder(run);
  }

  private row(row: Row, id?: string) {
    const page = id ? Math.max(0, Math.floor((this.run?.menu[row].findIndex((chip) => chip.id === id) ?? 0) / 4)) : 0;
    ui({ row, page });
  }

  private async guidedPiece(run: Run) {
    const { shift } = run;
    const piece = shift.currentPiece;
    const cue: NonNullable<Run["guided"]> = run.guided = { piece, index: shift.index, spoken: false, accepted: false };
    shift.step = "order";
    this.row(piece.row, shift.help === 0 ? piece.id : undefined);
    const voice = this.sayCustomer(run, baristaPieceLine(run.cafe, piece, shift.order.gender));
    this.paint(run);
    if (!await voice || this.run !== run || run.closing || run.guided !== cue || shift.index !== cue.index) return;
    cue.spoken = true;
    if (cue.accepted) this.advanceGuided(run);
  }

  private advanceGuided(run: Run) {
    const { shift } = run;
    run.guided = undefined;
    if (++shift.piece < shift.order.pieces.length) { void this.guidedPiece(run); return; }
    shift.step = "build";
    this.playback.clearLine();
    this.row("size");
    this.paint(run);
  }

  private async fullOrder(run: Run) {
    const { shift } = run;
    const index = shift.index;
    const lines = shift.order.pieces.map((piece) => baristaPieceLine(run.cafe, piece, shift.order.gender));
    this.setDrag(run, 0);
    run.dragReturn = undefined;
    run.replaying = true;
    shift.step = "order";
    ui({ hiddenOrder: lines });
    for (const [i, line] of lines.entries()) {
      const piece = shift.order.pieces[i];
      const voice = this.sayCustomer(run, line, true);
      if (!run.manualRow) this.row(piece.row);
      this.paint(run);
      if (!await voice || this.run !== run || run.closing || shift.index !== index) return;
      if (i < lines.length - 1 && !await this.delay(run, 0.14)) return;
    }
    this.playback.clearLine();
    run.replaying = false;
    shift.step = "build";
    this.paint(run);
  }

  private pick(run: Run, pick: Pick) {
    const { shift, guided } = run;
    const repair = shift.step === "correction" ? shift.correction : null;
    if (!useBarista.getState().ready || !trayRows(shift.built).includes(pick.row)
      || !run.menu[pick.row].some(({ id }) => id === pick.id)
      || (guided && guided.piece.row !== pick.row) || (repair && repair.chip.row !== pick.row)) return;
    const wasSelected = matchesPick(shift.built, pick);
    shift.select(pick);
    if (wasSelected !== matchesPick(shift.built, pick)) {
      this.rebuild(run);
      if (pick.row === "drink") audio.sfx("coffeePour", 0.70);
      else if (pick.row === "milk") {
        if (pick.id !== "none") audio.sfx("baristaMilk", 0.70);
      } else if (pick.row === "extras" && pick.id === "iced") {
        if (!wasSelected) audio.sfx("baristaIce", 0.65);
      } else if (pick.row === "dine" && pick.id === "togo") audio.sfx("baristaLid", 0.75);
      else audio.sfx("cupTap", 0.65);
    }
    if (guided && matchesPick(shift.built, guided.piece)) {
      guided.accepted = true;
      if (guided.spoken) { this.advanceGuided(run); return; }
    } else if (!guided && !shift.correction && !repair) {
      const rows = trayRows(shift.built);
      const next = rows[rows.indexOf(pick.row) + 1];
      const { row } = useBarista.getState();
      if (!rows.includes(row)) this.row(pick.row, pick.id);
      else if (!run.manualRow) {
        if (pick.row === row && pick.row !== "extras" && next) this.row(next);
        else if (pick.row !== row) this.row(pick.row, pick.id);
      }
    }
    this.paint(run);
  }

  private rebuild(run: Run) {
    const built = run.shift.built;
    if (!run.serving) {
      run.serving = new BaristaServing(run.rich);
      run.root.add(run.serving);
    }
    run.serving.retarget(built, reducedMotion());
  }

  dragServing(phase: ServingDrag, dx: number, dy: number) {
    const run = this.run;
    if (!run?.serving || run.closing || run.shift.step !== "build" || run.replaying) return;
    const { x, y } = this.serveDirection;
    const distance = Math.hypot(x, y);
    const threshold = THREE.MathUtils.clamp(distance * 0.35, 22, 38);
    const forward = distance ? (dx * x + dy * y) / distance : -dy;
    const progress = THREE.MathUtils.clamp(forward / threshold, 0, 1);
    if (phase === "cancel" || (phase === "release" && progress < 1)) {
      this.returnDrag(run);
      return;
    }
    run.dragReturn = undefined;
    this.setDrag(run, progress * 0.38);
    if (phase === "release" && progress === 1) void this.give(run);
  }

  private setDrag(run: Run, progress: number) {
    run.drag = progress;
    run.serving?.position.lerpVectors(CUP_AT, CUP_SERVED, progress);
  }

  private returnDrag(run: Run) {
    if (!run.drag) return;
    if (reducedMotion()) this.setDrag(run, 0);
    else run.dragReturn = { from: run.drag, time: 0 };
  }

  private async give(run: Run) {
    const { shift } = run;
    if (shift.step !== "build" || run.replaying) return;
    const fix = shift.handover();
    this.paint(run);
    if (fix) {
      this.returnDrag(run);
      const index = shift.index;
      const key = "bs_c_sorry";
      const sentence = conversationLine(situation, shift.order.npc, key, undefined, false);
      if (sentence && !await this.sayCustomer(run, { key, sentence })) return;
      if (this.run !== run || run.closing || shift.index !== index || shift.correction !== fix) return;
      this.row(fix.chip.row, fix.chip.id);
      const voice = this.sayCustomer(run, baristaPieceLine(run.cafe, fix.piece, shift.order.gender));
      run.repairReady = true;
      this.paint(run);
      if (!await voice || this.run !== run || run.closing || shift.index !== index) return;
      run.repairReady = false;
      shift.step = "build";
      this.paint(run);
      return;
    }

    this.playback.clearLine();
    ui({ hiddenOrder: [], revealed: false });
    const next = BARISTA_ORDERS[shift.index + 1];
    if (next) {
      run.queued = this.actor(run.root, next.npc, DOOR, [...AISLE, QUEUE]);
      run.actors.push(run.queued);
    }
    run.dragReturn = undefined;
    run.serving?.pack(reducedMotion());
    const packing = run.serving?.getObjectByName("barista-pastry-box");
    if (packing) audio.sfx("baristaBox", 0.65);
    run.slide = run.drag && !packing ? SERVE_LEAD : 0;
    run.contact = false;
    if (!await this.delay(run, SERVE_LEAD + SERVE_SLIDE + 0.35 - run.slide) || run.closing) return;
    run.props.price(shift.order.price);
    shift.step = "price";
    ui({ price: shift.order.price });
    this.paint(run);
    const payment = this.answer(run, shift.order.priceLine);
    this.playback.feedback("understood");
    if (!await payment) return;
    audio.sfx("baristaRegister", 0.7);
    if (shift.index > 0) {
      run.props.price(null);
      ui({ price: null });
    }
    shift.step = "thanks";
    this.paint(run);
    const thanks = this.sayCustomer(run, baristaThanks(run.cafe, shift.order.gender));
    if (shift.index > 0) this.depart(run);
    if (!await thanks || this.run !== run || run.closing) return;
    shift.step = "reply";
    this.paint(run);
    if (shift.index > 0) this.approachNext(run);
    run.courtesyChosen = false;
    const reply = this.answer(run, "bs_a_welcome");
    if (shift.index === 0) {
      if (!await reply) return;
    } else {
      const timeout = this.delay(run, COURTESY_WINDOW);
      const expired = await Promise.race([timeout, reply.then(() => false)]);
      if (run.wait) {
        run.wait.finish(false);
        run.wait = undefined;
      }
      if (expired && !run.courtesyChosen) this.playback.cancel();
      await reply;
      if (run.closing) return;
    }

    for (const piece of shift.order.pieces) {
      const line = baristaPieceLine(run.cafe, piece, shift.order.gender);
      run.kept.set(line.key, line);
    }
    this.playback.clearLine();
    run.props.price(null);
    ui({ price: null });
    this.depart(run);
    if (shift.index === 0) this.approachNext(run);
    run.serving = null;
    run.drag = 0;
    run.manualRow = false;
    run.picture = undefined;
    run.contact = false;
    ui({ handed: false });
    if (shift.next() && run.queued) {
      run.customer = run.queued;
      run.queued = undefined;
      run.framing = counterDetails(run.customer.ch.height, run.mia.ch.height);
      this.row("size");
      this.paint(run);
    } else {
      this.paint(run);
      run.framing = scoreDetails(run.mia.ch.height);
      this.host.rig.stage = {
        pos: new THREE.Vector3(-3.55, 2.82, -5.64), look: COUNTER_SEAT.clone().setY(1.1), rate: 2.4,
      };
      const walkTime = run.mia.ch.root.position.distanceTo(COUNTER_SEAT) / WALK_SPEED;
      const [line, arrived] = await Promise.all([this.sayMia("bs_done", run.mia.ch), this.delay(run, walkTime)]);
      if (!line || !arrived || this.run !== run || run.closing) return;
      this.playback.clearLine();
      shift.step = "score";
      keepPhrases(situation, [...run.kept.values()].map((line) => line.sentence));
      this.paint(run);
      ui({ result: { served: shift.served, firstTime: shift.firstTime, cards: run.kept.size, review: run.review.finish() } });
      countPlay("games", this.id);
      sendStat("barista", { n: shift.served, first: shift.firstTime, wrong: shift.wrong });
    }
  }

  private depart(run: Run) {
    if (run.customer.leaving) return;
    run.customer.path = [...LEAVE];
    run.customer.leaving = true;
    run.customer.ch.handsOccupied = Boolean(run.customer.serving);
  }

  private approachNext(run: Run) {
    // Movement continues during the courtesy turn. The shift advances after its playback settles.
    const next = run.queued ?? run.mia;
    next.idleYaw = TOWARD_BARISTA;
    next.path.push(COUNTER_SEAT);
  }

  private reach(actor: Actor, grip: THREE.Vector3, weight: number) {
    const { ch } = actor;
    if (ch.reachHand) {
      const goal = ch.rightHand.getWorldPosition(new THREE.Vector3()).lerp(grip, weight);
      ch.reachHand("R",goal,1,0,new THREE.Vector3(1,0,0),actor.leaving?undefined:1.18);
      ch.gripHand?.("R",0.04);
      return;
    }
    const upper = ch.joint("armR"), fore = ch.joint("foreR");
    const shoulder = upper.getWorldPosition(new THREE.Vector3());
    const elbow = fore.getWorldPosition(new THREE.Vector3());
    const wrist = ch.rightHand.getWorldPosition(new THREE.Vector3());
    const upperLength = shoulder.distanceTo(elbow), foreLength = elbow.distanceTo(wrist);
    const goal = wrist.clone().lerp(grip, weight);
    const axis = goal.clone().sub(shoulder);
    const distance = THREE.MathUtils.clamp(axis.length(), 0.04, upperLength + foreLength - 0.001);
    axis.normalize();
    goal.copy(shoulder).addScaledVector(axis, distance);
    const along = (upperLength ** 2 - foreLength ** 2 + distance ** 2) / (2 * distance);
    const bend = new THREE.Vector3(0, -1, 0).addScaledVector(axis, axis.y).normalize();
    const hinge = shoulder.clone().addScaledVector(axis, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2)));
    const inverse = new THREE.Quaternion(), rotation = new THREE.Quaternion();
    const aim = (joint: THREE.Object3D, end: THREE.Vector3, target: THREE.Vector3, origin: THREE.Vector3) => {
      joint.parent!.getWorldQuaternion(inverse).invert();
      end.sub(origin).applyQuaternion(inverse).normalize();
      target.sub(origin).applyQuaternion(inverse).normalize();
      joint.quaternion.premultiply(rotation.setFromUnitVectors(end, target));
    };
    aim(upper, elbow, hinge, shoulder);
    aim(fore, ch.rightHand.getWorldPosition(wrist), goal, fore.getWorldPosition(elbow));
  }

  private move(actor: Actor, dt: number) {
    const { ch, path } = actor;
    const target = path[0];
    if (target) {
      const delta = target.clone().sub(ch.root.position);
      const length = delta.length();
      const speed = WALK_SPEED * dt;
      if (length <= speed) {
        ch.root.position.copy(target);
        path.shift();
      } else {
        ch.root.rotation.y = Math.atan2(delta.x, delta.z);
        ch.root.position.addScaledVector(delta, speed / length);
        if (ch.anim !== "walk") ch.setAnim("walk");
        ch.moveSpeed = WALK_SPEED;
      }
    }
    if (target && !path.length) {
      ch.setAnim("idle");
      ch.moveSpeed = 0;
      ch.root.rotation.y = actor.idleYaw;
    }
    const room = this.café.room();
    ch.handSurface = room ? nearbyHandSurface(room, ch.root) : undefined;
    ch.update(dt);
    if (actor.serving) {
      if (!actor.leaving || (this.run?.rich && !reducedMotion())) {
        const grip = actor.leaving
          ? ch.root.localToWorld(new THREE.Vector3(0.24, 1.05, 0.36))
          : CUP_SERVED.clone().add(GRIP);
        this.reach(actor, grip, 1);
      }
      ch.rightHand.getWorldPosition(actor.serving.position).sub(GRIP);
    }
  }

  frameView(width: number, height: number, freeBottom: number, cue?: HTMLElement | null, badge?: HTMLElement | null,
    handle?: HTMLElement | null, trayTop?: number) {
    const run = this.run;
    if (!run || width <= 0 || height <= 0) return;
    const previous = run.picture;
    const closing = run.shift.step === "closing" || run.shift.step === "score";
    const portrait = width <= 600 && height >= width;
    const sideways = height <= 520 && width > height;
    const compact = portrait || sideways;
    const opening = run.shift.step === "intro";
    const working = !opening && !closing;
    // Hold the measured working shot through handover and payment.
    const transcript = run.shift.help === 2;
    const reservation = height - (portrait ? (transcript ? 276 : 209) : sideways ? 153 : (transcript ? 438 : 325));
    const sameViewport = previous?.width === width && previous.height === height;
    const previousBottom = sameViewport ? previous.workBottom : undefined;
    const workBottom = working && trayTop !== undefined
      ? Math.min(previousBottom ?? height, sideways ? trayTop : freeBottom) : previousBottom;
    const bottom = working ? workBottom ?? Math.min(reservation, freeBottom)
      : closing ? Math.min(height * 0.56, freeBottom)
      : Math.min(cue?.getBoundingClientRect().top ?? height * 0.74, freeBottom);
    const cam = this.host.rig.cam, player = this.host.player();
    if (sameViewport && !closing && previous.workBottom === workBottom && previous.fitBottom === bottom) {
      cam.zoom = previous.lens.zoom;
      cam.setViewOffset(width, height, previous.lens.offsetX, previous.lens.offsetY, width, height);
    } else {
      const hasPastry = run.shift.order.pieces.some(({ hint }) => hint.group === "order_food");
      const details = working
        ? counterDetails(run.customer.ch.height, run.mia.ch.height, compact, hasPastry)
        : opening ? welcomeDetails(run.customer.ch.height, run.mia.ch.height, player.root.position, player.height) : run.framing;
      const lens = fitCounterView(cam, width, height, bottom, details, opening ? 1 : compact && working ? 0.75 : 0);
      run.picture = { width, height, lens, workBottom, fitBottom: bottom };
    }
    if (handle && run.serving) {
      const start = this.cueAnchor.copy(CUP_AT).add(GRIP).project(cam);
      const end = this.cueAnchorRight.copy(CUP_SERVED).add(GRIP).project(cam);
      this.serveDirection.set((end.x - start.x) * width / 2, (start.y - end.y) * height / 2);
      const cup = run.serving.dragEdge(cam.position, this.cueAnchor).project(cam);
      handle.style.left = `${(1 + cup.x) * width / 2}px`;
      handle.style.top = `${(1 - cup.y) * height / 2}px`;
      handle.style.setProperty("--serve-angle", `${Math.atan2(this.serveDirection.y, this.serveDirection.x)}rad`);
      handle.style.visibility = "visible";
    }
    if (badge && run.serving && run.contact) {
      const p = this.cueAnchor.copy(run.serving.position).add(GRIP).project(cam);
      badge.style.left = `${THREE.MathUtils.clamp((1 + p.x) * width / 2 + 17, 25, width - 25)}px`;
      badge.style.top = `${THREE.MathUtils.clamp((1 - p.y) * height / 2 - 17, 54, freeBottom - 22)}px`;
    }
    if (!opening && cue && this.speaker) {
      const anchor = this.cueAnchor.copy(this.speaker.root.position);
      anchor.y += this.speaker.height * 0.91;
      // Project the far cheek so the bubble clears the head at every zoom level.
      const guided = cue.dataset.guided !== undefined;
      const before = !COUNTER_VIEW.work && (portrait || (guided && sideways)) && (this.speaker === run.customer.ch || closing);
      anchor.addScaledVector(this.cueAnchorRight.setFromMatrixColumn(cam.matrixWorld, 0), before ? -0.43 : 0.38);
      anchor.project(cam);
      cue.classList.toggle("barista-cue-before", before);
      const inset = (1 + (before ? -anchor.x : anchor.x)) * width / 2;
      cue.style.setProperty("--cue-inset", `${Math.round(inset) + 6}px`);
      cue.style.setProperty("--cue-top", `${Math.round((1 - anchor.y) * height / 2) - 17}px`);
      cue.style.setProperty("--cue-bottom", `${Math.round(freeBottom) - 5}px`);
    }
  }

  /** B on Mia's offer (it has only Start): the pad player declines, as one who walks away from the counter does. */
  padBackFrom(surface: string) {
    if (surface !== "choice" || !this.offered || this.run || this.starting) return false;
    this.exit(true);
    return true;
  }

  tick(dt: number) {
    if (!this.offered) return;
    const { x, z } = this.host.player().root.position;
    if (!this.café.room() || Math.hypot(x - BARISTA_PROMPT.x, z - BARISTA_PROMPT.z) > 1.75 || useStore.getState().hud.panel) {
      this.exit(true);
      return;
    }
    this.playback.update(dt, false);
  }

  update({ dt, blocked }: ModeFrame) {
    const run = this.run;
    if (!run || run.closing) return;
    this.playback.update(dt, blocked);
    if (blocked) return;
    this.host.updatePose(dt, STAFF.rot);
    if (!run.introStarted) {
      run.introStarted = true;
      void this.open(run);
    }
    for (const actor of run.actors) this.move(actor, dt);
    run.actors = run.actors.filter((actor) => {
      if (!actor.leaving || actor.path.length || actor === run.customer) return true;
      this.clearActor(actor);
      return false;
    });

    const approach = run.shift.index === 0 ? 0 : 1;
    if (run.shift.step === "arrive" && run.customer.path.length <= approach) void this.greet(run);
    const still = reducedMotion();
    run.serving?.update(still ? Infinity : dt);
    if (run.dragReturn) {
      const returning = run.dragReturn;
      returning.time += dt;
      const remain = 1 - THREE.MathUtils.smoothstep(returning.time, 0, DRAG_RETURN);
      this.setDrag(run, still ? 0 : returning.from * remain);
      if (!run.drag) run.dragReturn = undefined;
    }
    const dragReach = run.drag * 1.5;
    if (run.shift.step === "handover" && run.serving && !run.contact) {
      run.slide += dt;
      const time = THREE.MathUtils.smoothstep(run.slide, SERVE_LEAD, SERVE_LEAD + SERVE_SLIDE);
      run.serving.position.lerpVectors(CUP_AT, CUP_SERVED, still ? (time >= 1 ? 1 : run.drag) : THREE.MathUtils.lerp(run.drag, 1, time));
      const reach = this.cueAnchor.copy(CUP_SERVED).add(GRIP);
      if (!still && time < 1) this.reach(run.customer, reach, THREE.MathUtils.lerp(dragReach, 1, time));
      if (time >= 1) {
        this.reach(run.customer, reach, 1);
        run.customer.ch.rightHand.getWorldPosition(run.serving.position).sub(GRIP);
        run.customer.serving = run.serving;
        run.contact = true;
        audio.sfx("cupTap", 0.85);
        ui({ handed: true });
      }
    } else if (run.contact) {
      run.slide += dt;
      if (run.slide >= SERVE_LEAD + SERVE_SLIDE + SERVE_BADGE && useBarista.getState().handed) ui({ handed: false });
    } else if (dragReach && !still) {
      this.reach(run.customer, this.cueAnchor.copy(CUP_SERVED).add(GRIP), dragReach);
    }
    const wait = run.wait;
    if (wait && (wait.left -= dt) <= 0) {
      run.wait = undefined;
      wait.finish(true);
    }
  }

  input(input: ModeInput) {
    const run = this.run;
    if (input.kind !== "key" || input.repeat) return false;
    const { key } = input;
    if (key === "escape" && (run || this.offered || this.starting || this.loading)) { this.exit(false); return true; }
    if (!run || run.closing) return false;
    if (this.playback.key(key)) {
      if (key === "m") ui({ micOn: this.playback.micOn });
      return true;
    }
    const { row, page, ready } = useBarista.getState();
    if (!ready) return false;
    if (key === "enter") { void this.give(run); return true; }
    if (/^[1-4]$/.test(key)) {
      const chip = run.menu[row][page * 4 + Number(key) - 1];
      if (chip) this.pick(run, { row, id: chip.id });
      return true;
    }
    if (key === "arrowleft" || key === "arrowright") {
      const next = THREE.MathUtils.clamp(page + (key === "arrowright" ? 1 : -1), 0, Math.ceil(run.menu[row].length / 4) - 1);
      if (next !== page && run.shift.help === 2) run.manualRow = true;
      ui({ page: next });
      return true;
    }
    if (key === "arrowup" || key === "arrowdown") {
      const rows = trayRows(run.shift.built);
      const i = rows.indexOf(row) + (key === "arrowdown" ? 1 : -1);
      this.action("row", rows[(i + rows.length) % rows.length]);
      return true;
    }
    return false;
  }

  action(name: string, value?: string | boolean) {
    if (name === "start" && this.offered && useBarista.getState().line) { this.begin(); return; }
    const run = this.run;
    if (!run || run.closing) return;
    if (name === "choose" && typeof value === "string") this.playback.choose(value);
    if (name === "mic") { this.playback.setMic(value === true); ui({ micOn: this.playback.micOn }); }
    if (name === "give") void this.give(run);
    if (name === "again" && run.shift.step === "score") this.begin(run);
    if (name === "show") {
      const { hiddenOrder, revealed, repair } = useBarista.getState();
      if (hiddenOrder.length && !revealed && !repair) {
        run.review.lines(hiddenOrder);
        ui({ revealed: true });
      }
    }
    if (name === "hear" && run.shift.step === "build" && run.shift.help === 2 && !run.shift.correction) void this.fullOrder(run);
    if (typeof value === "string") {
      if (name === "row" && trayRows(run.shift.built).includes(value as Row)
        && (!run.guided || run.guided.piece.row === value)
        && (run.shift.step !== "correction" || run.shift.correction?.chip.row === value)) {
        if (run.shift.help === 2) run.manualRow = true;
        this.row(value as Row);
      }
      if (Object.hasOwn(run.menu, name)) this.pick(run, { row: name as Row, id: value });
    }
  }

  state() {
    const run = this.run;
    if (!run) {
      if (this.starting || this.loading) return { step: "starting" as const };
      return this.offered ? { step: "offer" as const } : null;
    }
    const { shift } = run;
    return {
      customer: shift.index + 1, step: shift.step, built: { ...shift.built, extras: [...shift.built.extras] },
      wrong: shift.wrong, help: shift.help, piece: shift.piece, served: shift.served, firstTime: shift.firstTime,
    };
  }

  private clearActor(actor: Actor) {
    actor.ch.root.removeFromParent();
    actor.ch.dispose?.();
    if (actor.serving) disposeBaristaProps(actor.serving);
  }

  private clearRun(run: Run) {
    run.restoreGuests?.();
    this.playback.cancel();
    this.speaker = undefined;
    run.wait?.finish(false);
    for (const actor of run.actors) {
      if (actor !== run.mia) this.clearActor(actor);
    }
    const { ch } = run.mia;
    ch.root.position.copy(run.miaHome.position);
    ch.root.rotation.y = run.miaHome.yaw;
    ch.busy = run.miaHome.busy;
    ch.watch = run.miaHome.watch;
    ch.handSurface = run.miaHome.handSurface;
    ch.setAnim("idle");
    disposeBaristaProps(run.root);
    if (run.originalProps) run.originalProps.visible = true;
    this.host.rig.stage = null;
    this.host.rig.cam.zoom = 1;
    this.host.rig.cam.clearViewOffset();
    this.run = null;
  }

  exit(immediate: boolean) {
    const run = this.run;
    if (!immediate && run?.closing && !this.starting) return;
    this.offered = false;
    this.starting = false;
    this.loading = null;
    this.playback.cancel();
    const close = () => {
      if (run && this.run !== run) return;
      if (run) {
        this.clearRun(run);
        this.café.place(BARISTA_PROMPT.x, BARISTA_PROMPT.z, BARISTA_PROMPT.rot);
        this.café.savePlace();
      }
      resetBaristaUi();
      this.host.left(this.id);
    };
    if (run) run.closing = true;
    if (immediate || !run || !this.host.fade(close)) close();
  }

  dispose() { if (this.run || this.offered || this.starting || this.loading) this.exit(true); }
}
