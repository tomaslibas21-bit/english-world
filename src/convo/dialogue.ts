import { specificKey, specificOfferedAnswer } from "./specificForms";
// Dialogue manager: runs one conversation for a situation.
//
// Each learner utterance is parsed (NLU), then:
//   1. a pending question (set by ctx.expect) gets the first chance to handle it;
//   2. each intent segment runs its situation handler (or the global one);
//   3. a bare yes/no goes to the pending question or the current step;
//   4. unless a handler held the turn, the NPC asks the next unfinished step.
// Nothing here is generative: every NPC sentence is an authored line.

import { offeredAnswer, type OfferedAnswer, type PickedChoice } from "./offeredAnswer";
import { learnerLabel } from "../content/learner";
import type { Ctx, EntityDef, Handler, HintGroup, Pending, SentSrc, SituationDef, StepDef, Suggestion, Tip } from "../content/types";
import { addressInformal, compose, variety, type Sentence, type Vars, type Variety } from "./compose";
import { Nlu, type NluResult, type Parse, type ParsedSegment } from "./nlu";
import { soundRepair } from "./soundalike";
import { isConfirmation } from "./normalize";
import { LANG } from "./lang";
import type { Gender } from "./lt-morph";
import { returningSuggestion } from "../content/returning";


/** Global intents that carry no content of their own ("okay", "thanks", "sorry"). */
const SOFT_INTENTS = new Set(["g_ok", "g_thanks", "g_sorry"]);
export interface GlobalContent {
  intents: Record<string, { patterns: string[] }>;
  lines: Record<string, SentSrc[]>;
  hints: Record<string, HintGroup>;
  tips: Record<string, Tip>;
  entities: EntityDef[];
  handlers: Record<string, (c: ConvCtx, slots: any) => void>;
  macros: Record<string, string | string[]>;
  /** How a turn reads in the open question's context, before it is answered: the parse to use (the Spanish edition
   *  reads a polite "Gracias" or "Está bien, gracias" at an offer as its no). Optional. */
  reread?: (c: ConvCtx, p: Parse) => Parse;
}

export interface NpcInfo { id: string; name: string; gender: Gender; voice: string; speed?: number; /** addresses the player with "tu" */ informal?: boolean; /** and in Spain's Spanish too (compose.ts addressInformal) */ informalSpain?: boolean }

export interface SpokenLine {
  npc: string;
  lineId: string;
  variant: number;
  vars: Vars;
  sentence: Sentence;
  slow?: boolean;
}

export interface TurnOut {
  lines: SpokenLine[];
  understood: boolean;
  heard?: string;
  parse?: Parse;
  /** Consecutive failures (first one is shown only in the UI, no NPC reaction). */
  failures: number;
  prefix?: boolean;
  tips: Tip[];
  hintsUsed: string[];
  completed: boolean;
  ended: boolean;
  /** World and screen events, each with the number of lines said before it (`at`): it happens right there. */
  events: { name: string; data?: any; at?: number }[];
  note?: { en: string; lt?: string };
  showMeaning?: boolean;
  /** This turn asks "Sorry, did you say a latte?" (soundalike.ts). */
  checking?: boolean;
  /** The learner said no to that check: for the session it counts as a miss. */
  checkNo?: boolean;
}

export interface ConvOptions {
  global: GlobalContent;
  npcs: Record<string, NpcInfo>;
  player: { name: string; surname: string; gender: Gender; datePartner?: string };
  visits: number;
  seed?: number;
  variety?: Variety;
  sharedNlu?: Map<string, Nlu>;
  /** Audit switch for the scoped offered-line recognition forms. */
  offeredForms?: boolean;
  /** Memory saved from earlier visits of this situation. */
  memory?: Record<string, any>;
}

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build (and cache) the NLU for a situation: situation intents + global intents. With `npcs`, the
 *  learner may also address the situation's people by name ("Hi Mia, …", "Thank you, Officer Diaz"). */
export function buildNlu(sit: SituationDef, global: GlobalContent, npcs?: Record<string, NpcInfo>): Nlu {
  const nlu = new Nlu();
  if (npcs) nlu.setVocatives([sit.npc, ...(sit.npcs || [])].map((id) => npcs[id]?.name).filter(Boolean) as string[]);
  const g = nlu.g;
  // entities → lexicon slots
  const allEnts: Record<string, EntityDef[]> = { ...(sit.entities || {}) };
  const lex: Record<string, { lexicon: { id: string; forms: string[] }[] }> = {};
  for (const [type, list] of Object.entries(allEnts)) {
    lex[type] = { lexicon: list.map((e) => ({ id: e.id, forms: entityForms(e) })) };
  }
  g.defineSlots(lex);
  for (const [name, p] of Object.entries(global.macros)) g.defineMacro(name, p);
  if (sit.grammar?.macros) for (const [name, p] of Object.entries(sit.grammar.macros)) g.defineMacro(name, p);
  if (sit.grammar?.slots) g.defineSlots(sit.grammar.slots);
  for (const [id, def] of Object.entries(sit.intents)) nlu.addIntent(id, def.patterns, { catchAll: id.endsWith("_unknown"), contextual: id.endsWith("_ctx") });
  for (const [id, def] of Object.entries(global.intents)) if (!sit.intents[id]) nlu.addIntent(id, def.patterns, { global: true });
  return nlu;
}

export function entityForms(e: EntityDef): string[] {
  const f = new Set<string>();
  f.add(e.en.split(" | ").join(" "));
  if (e.pl) f.add(e.pl.split(" | ").join(" "));
  for (const x of e.forms || []) f.add(x);
  return [...f];
}

export interface ConvCtx extends Ctx {
  conv: Conversation;
}

export class Conversation {
  sit: SituationDef;
  opt: ConvOptions;
  nlu: Nlu;
  s: Record<string, any> = {};
  step: string | null = null;
  pending: Pending | null = null;
  completed = false;
  ended = false;
  speakerId: string;
  slow = false;
  failures = 0;
  lastTurn: SpokenLine[] = [];
  history: { who: "npc" | "you"; text: string }[] = [];
  /** The learner's words by slot, the last of each this conversation (e.g. the last name they gave): suggest.playerVars. */
  said: Record<string, unknown> = {};
  private rng: () => number;
  private out!: TurnOut;
  private held = false;
  /** "Sorry, a latte?" is open: a yes says the answer with the name (soundalike.ts). */
  private soundCheck: { fixed: string } | null = null;
  /** The goodbye that a side question ("Hi! How are you?") took the place of: open again once that is answered. */
  private goodbye: Pending | null = null;
  /** This turn replays the previous one ("Say that again", "Slower"): it never becomes the last turn. */
  private replayed = false;
  /** A later piece of an intent already handled this turn: its lines never repeat one already said. */
  private quietRepeats = false;
  private lastVariant = new Map<string, number>();
  private tipShown = new Set<string>();
  private entIndex = new Map<string, EntityDef>();
  twists = new Set<string>();
  /** Values to persist for the next visit. */
  memoryOut: Record<string, any> = {};

  constructor(sit: SituationDef, opt: ConvOptions) {
    this.sit = sit;
    this.opt = opt;
    this.rng = mulberry32(opt.seed ?? (Date.now() & 0xffffffff));
    const cache = opt.sharedNlu;
    const cached = cache?.get(sit.id);
    this.nlu = cached ?? buildNlu(sit, opt.global, opt.npcs);
    if (cache && !cached) cache.set(sit.id, this.nlu);
    this.speakerId = sit.npc;
    for (const list of Object.values(sit.entities || {})) for (const e of list) this.entIndex.set(e.id, e);
    for (const e of opt.global.entities) if (!this.entIndex.has(e.id)) this.entIndex.set(e.id, e);
  }

  look = (id: string) => this.entIndex.get(id);
  entities(type: string): EntityDef[] { return this.sit.entities?.[type] || []; }

  private newOut(): TurnOut {
    return { lines: [], understood: true, failures: this.failures, tips: [], hintsUsed: [], completed: false, ended: false, events: [] };
  }

  private ctx(heard = ""): ConvCtx {
    const self = this;
    const c: ConvCtx = {
      conv: self,
      s: self.s,
      visits: self.opt.visits,
      get variety() { return self.opt.variety ?? variety(); },
      player: self.opt.player,
      get step() { return self.step; },
      heard,
      rng: () => self.rng(),
      chance: (p) => self.rng() < p,
      pick: <T,>(arr: readonly T[]) => arr[Math.floor(self.rng() * arr.length)],
      say: (lineId, vars, variant) => self.say(lineId, vars || {}, variant),
      speaker: (id) => { self.speakerId = id; },
      ask: (stepId) => {
        const st = self.sit.steps.find((x) => x.id === stepId);
        if (!st) throw new Error(`Unknown step ${stepId}`);
        self.step = st.id; st.ask(c); self.held = true;
      },
      hold: () => { self.held = true; },
      expect: (p) => { self.pending = p; self.held = true; },
      tip: (t) => self.tip(t),
      complete: () => { if (!self.completed) { self.completed = true; self.out.completed = true; } },
      end: () => { self.ended = true; self.out.ended = true; },
      twist: (id) => { self.twists.add(id); },
      event: (name, data) => { self.out.events.push({ name, data, at: self.out.lines.length }); },
      memory: self.opt.memory || {},
      remember: (patch) => { Object.assign(self.memoryOut, patch); },
    };
    return c;
  }

  say(lineId: string, vars: Vars = {}, variant?: number) {
    const variants = this.sit.lines[lineId] ?? this.opt.global.lines[lineId];
    if (!variants || !variants.length) throw new Error(`Unknown line "${lineId}" in ${this.sit.id}`);
    if (this.quietRepeats && this.out.lines.some((l) => l.lineId === lineId && sameValue(l.vars, vars))) return;
    let idx = variant ?? Math.floor(this.rng() * variants.length);
    const last = this.lastVariant.get(lineId);
    if (variant === undefined && variants.length > 1 && idx === last) idx = (idx + 1) % variants.length;
    this.lastVariant.set(lineId, idx);
    this.pushLine(lineId, idx, vars);
  }

  /** Say a specific variant (used by tools and repeats). */
  pushLine(lineId: string, idx: number, vars: Vars, slow = false) {
    const variants = this.sit.lines[lineId] ?? this.opt.global.lines[lineId];
    const npc = this.opt.npcs[this.speakerId];
    const sentence = compose(variants[idx], vars, { look: this.look, addressee: this.opt.player.gender, speaker: npc?.gender ?? "f", formal: !addressInformal(npc, this.opt.variety), variety: this.opt.variety });
    const line: SpokenLine = { npc: this.speakerId, lineId, variant: idx, vars, sentence, slow: slow || this.slow };
    this.out.lines.push(line);
  }

  private tip(t: Tip) {
    if (this.tipShown.has(t.key)) return;
    this.tipShown.add(t.key);
    this.out.tips.push(t);
  }

  // ---------------------------------------------------------------------

  start(): TurnOut {
    this.out = this.newOut();
    const c = this.ctx();
    this.sit.init?.(c);
    this.sit.start(c);
    if (!this.held) this.advance(c);
    return this.finishTurn();
  }

  /** Read a transcript at this moment without moving the conversation. */
  matchInput(text: string, offered?: readonly OfferedAnswer[], spanish = false, rule = true, candidates = offered) {
    const pickedAnswer = (reply: string) => {
      if (!candidates?.length || this.soundCheck) return;
      const key = specificKey(reply);
      return candidates.find((candidate) => candidate.picked && specificKey(candidate.en) === key)?.picked;
    };
    const original = text;
    const exact = pickedAnswer(text);
    if (exact?.intent) return this.matchPicked(text, exact, exact.intent);
    const expected = this.expectedIntents();
    const primary = this.pending ? [...(this.pending.expects || []), ...Object.keys(this.pending.on || {})] : [];
    let res: NluResult | undefined;
    const specific = this.opt.offeredForms !== false && offered?.length && !this.soundCheck
      ? specificOfferedAnswer(this.sit.id, text, offered, spanish) : undefined;
    if (specific) {
      const repaired = this.nlu.parse(specific.en, expected, primary);
      if (repaired.best && (repaired.best.yn || repaired.best.segments.some((segment) => !this.nlu.isCatchAll(segment.intent)))) {
        text = specific.en;
        res = repaired;
      }
    }
    res ??= this.nlu.parse(text, expected, primary);
    const expectedReading = res.best?.segments.some((segment) => expected.includes(segment.intent) && !this.nlu.isCatchAll(segment.intent));
    const fallbackReading = res.best?.segments.some((segment) => this.nlu.isCatchAll(segment.intent));
    if (!specific && rule && (!res.ok || (fallbackReading && !expectedReading)) && offered?.length && !this.soundCheck) {
      const target = offeredAnswer(text, offered, (en) => this.nlu.parse(en, expected).ok, spanish);
      if (target) {
        const repaired = this.nlu.parse(target.en, expected, primary);
        if (repaired.best?.segments.some((segment) => expected.includes(segment.intent) && !this.nlu.isCatchAll(segment.intent))) {
          text = target.en;
          res = repaired;
        }
      }
    }
    const onlyCatchAll = res.best?.segments.length && res.best.segments.every((sg) => this.nlu.isCatchAll(sg.intent));
    const fix = !res.ok || !res.best || onlyCatchAll ? soundRepair(this.nlu, this.sit.entities, expected, text) : null;
    const picked = text === original ? exact : pickedAnswer(text);
    return picked?.intent ? this.matchPicked(text, picked, picked.intent) : { res, text, fix, picked };
  }

  /** A full offered reply should settle quickly, including a scoped recognition repair. */
  probeSpeech(text: string, offered: readonly OfferedAnswer[], spanish: boolean) {
    const expected = this.expectedIntents();
    const verdict = this.nlu.probe(text, expected);
    if (verdict === "complete" || this.soundCheck) return verdict;
    const key = specificKey(text);
    const exact = verdict === "open" && key.split(" ").length >= 3 && offered.some(({ en }) => specificKey(en) === key);
    if (exact) return "complete";
    const repair = this.opt.offeredForms !== false && specificOfferedAnswer(this.sit.id, text, offered, spanish);
    if (repair) {
      const probe = this.nlu.probe(repair.en, expected);
      if (probe === "complete" || probe === "open") return "complete";
    }
    return verdict;
  }

  get awaitingSoundConfirmation() { return this.soundCheck !== null; }

  /** A chip supplies the entity omitted by an exact, authored fallback. Use normal turn handlers. */
  private matchPicked(text: string, picked: PickedChoice, intent: string) {
    const tags = ["h:" + picked.hintId];
    const segment = { intent, slots: { [picked.slot]: picked.option }, tags };
    const tokens = specificKey(text).split(" ");
    const best: Parse = { segments: [segment], tags, flags: new Set(), cost: 0, tokens };
    return { res: { ok: true, best, alternatives: [], prefix: false, tokens }, text, fix: null, picked };
  }

  /** The learner said/typed something. */
  input(text: string, offered?: readonly OfferedAnswer[], spanish = false, rule = true, candidates?: readonly OfferedAnswer[]): TurnOut {
    this.out = this.newOut();
    this.held = false;
    this.replayed = false;
    this.quietRepeats = false;
    // the answer to "Sorry, a latte?": yes (or „taip“) says the answer with the name; no asks again; "No, a
    // cappuccino" is the new answer. A replay ("Sorry?", "Slower, please"), a side question or a miss keeps the check
    // open; any other understood answer closes it (below).
    let checkOpen = false;
    if (this.soundCheck) {
      candidates = [];
      const sc = this.soundCheck;
      const reply = this.checkReply(text);
      if (reply === "yes") { this.soundCheck = null; text = sc.fixed; }
      else if (reply === "no") {
        this.soundCheck = null;
        this.out.heard = text; this.out.checkNo = true;
        this.say("g_soundcheck_no"); this.held = true;
        return this.finishTurn();
      } else if (reply) { this.soundCheck = null; text = reply.rest; }
      else checkOpen = true;
    }
    this.out.heard = text;
    const { res, text: matched, fix, picked } = this.matchInput(text, offered, spanish, rule, candidates);
    text = matched;
    // Entity names heard only by sound still require confirmation.
    if (fix) {
      this.soundCheck = { fixed: fix.fixed };
      this.out.checking = true;
      this.say("g_soundcheck", { X: fix.entity });
      this.held = true;
      return this.finishTurn();
    }
    if (!res.ok || !res.best) {
      this.failures++;
      this.out.understood = false;
      this.out.failures = this.failures;
      this.out.prefix = res.prefix;
      if (this.failures >= 2) {
        // a recording never answers back (a voicemail step or question marked silent)
        if (!(this.pending?.silent || this.effectiveStep()?.silent)) this.say("g_not_understood");
        this.failures = 0;
      }
      return this.out;
    }
    this.failures = 0;
    const p = this.opt.global.reread?.(this.ctx(text), res.best) ?? res.best;
    // A compatible displayed reply can refer to the current pick without naming it.
    if (picked && !p.segments.some((segment) => picked.slot in segment.slots)) {
      const segment = p.segments.find(({ tags }) => tags.includes("h:" + picked.hintId))
        ?? p.segments.find(({ intent }) => !this.nlu.isCatchAll(intent) && !this.opt.global.handlers[intent]);
      if (segment) segment.slots[picked.slot] = picked.option;
      else this.said[picked.slot] = picked.option;
    }
    this.out.parse = p;
    // an answer of this conversation's own closes an open check; the global skills (say that again, slower, what
    // does it mean, spell it) keep it, so a yes after them still takes the name
    if (checkOpen && p.segments.some((sg) => !this.opt.global.handlers[sg.intent])) this.soundCheck = null;
    this.history.push({ who: "you", text });
    this.collectTags(p);
    for (const sg of p.segments) for (const [k, v] of Object.entries(sg.slots)) if (!k.startsWith("__") && typeof v === "string") this.said[k] = v;
    const c = this.ctx(text);

    // "Yes, perfect." / "No, sorry.": a yes/no plus only soft words still answers the question
    const softOnly = !!p.yn && p.segments.length > 0 && p.segments.every((sg) => SOFT_INTENTS.has(sg.intent) && !this.sit.handlers[sg.intent]);
    const bareYn = !!p.yn && (!p.segments.length || softOnly);
    const consumeSoft = () => { if (softOnly) for (const sg of p.segments) sg.slots.__handled = true; };

    // 1. pending question
    const pend = this.pending;
    const atBye = this.s.__finished ? pend : null;
    let handled = false;
    const done: ParsedSegment[] = []; // pieces handled this turn
    if (pend) {
      this.pending = null;
      if (this.goodbye === pend) this.goodbye = null;
      if (bareYn && !(softOnly && p.segments.some((sg) => pend.on?.[sg.intent]))) {
        const f = p.yn === "yes" ? pend.yes : pend.no;
        if (f) { f(c); handled = true; consumeSoft(); }
      }
      if (!handled && pend.on) {
        for (const seg of p.segments) {
          const h = pend.on[seg.intent];
          if (h && this.runPiece(seg, done, () => h(c, seg.slots, seg) !== false)) { handled = true; seg.slots.__handled = true; }
        }
      }
      if (!handled && p.yn && p.segments.length) {
        const f = p.yn === "yes" ? pend.yes : pend.no;
        if (f && !pend.on) { f(c); handled = true; }
      }
      // keep it if the learner did something else; an optional question is dropped, except once the goodbye
      // has started (finish ran): there is no step to go back to, so the closing stays open through a last
      // side question ("Can I get a note for work?") and its suggestions stay, and "Thanks!" still ends it.
      // Requests to repeat, slow down or explain also keep optional offers open for the eventual answer.
      const clarification = p.segments.length > 0 && p.segments.every(sg =>
        ["g_repeat", "g_slower", "g_dont_understand", "g_spell", "g_write", "g_meaning"].includes(sg.intent));
      if (!handled && (!pend.optional || this.s.__finished || clarification)) this.pending = pend;
      if (this.pending === pend && this.s.__finished) this.goodbye ??= pend;
    }

    // a yes/no (with only soft words) for the current step's question
    if (!handled && softOnly) {
      const st = this.effectiveStep();
      const f = st ? (p.yn === "yes" ? st.yes : st.no) : undefined;
      if (f) { f(c); handled = true; consumeSoft(); }
    }

    // 2. intents
    for (const seg of p.segments) {
      if (seg.slots.__handled) continue;
      const h: Handler | undefined = this.sit.handlers[seg.intent];
      if (h) { this.runPiece(seg, done, () => { h(c, seg.slots, seg); return true; }); handled = true; continue; }
      const gh = this.opt.global.handlers[seg.intent];
      if (gh) { this.runPiece(seg, done, () => { gh(c, seg.slots); return true; }); handled = true; continue; }
    }

    // 3. bare yes/no for the current step
    if (!handled && p.yn && !p.segments.length) {
      const st = this.effectiveStep();
      const f = st ? (p.yn === "yes" ? st.yes : st.no) : undefined;
      if (f) { f(c); handled = true; }
      else if (!st && !this.pending) { this.say(p.yn === "yes" ? "g_yes_what" : "g_no_ok"); handled = true; }
      else if (this.pending?.ask) { this.pending.ask(c); this.held = true; handled = true; }
    }

    // a side question was handled while a question is still open: ask it again
    if (handled && pend && this.pending === pend && !this.held && pend.ask) { pend.ask(c); this.held = true; }

    // politeness: greeting/thanks flags
    if (p.flags.has("greet") && !this.s.__greeted) this.s.__greeted = true;

    if (!this.held && !this.ended) this.advance(c);

    // never leave an understood answer without a reply (e.g. something already said, repeated at the
    // goodbye): ask the open question again, or at least acknowledge it
    if (!this.out.lines.length && !this.ended && !this.out.note && !this.out.events.length) {
      if (this.pending?.ask) { this.pending.ask(c); this.held = true; }
      if (!this.out.lines.length) this.say("g_ack");
    }
    // nothing is open after a side question or a remark at the goodbye: the goodbye stays open, with its answers
    const bye = this.goodbye ?? atBye;
    if (bye && !this.pending && !this.step && !this.ended) { this.pending = bye; this.goodbye = null; }
    return this.finishTurn();
  }

  silence(): TurnOut | undefined {
    const reply = !this.ended && !this.pending && this.effectiveStep()?.onSilence;
    if (!reply) return undefined;
    this.out = this.newOut();
    this.held = false;
    this.replayed = false;
    this.quietRepeats = false;
    this.failures = 0;
    const c = this.ctx();
    reply(c);
    if (!this.held && !this.ended) this.advance(c);
    return this.finishTurn();
  }

  /** Run one piece's handler (`run` returns false if the handler declined it). A piece identical to one
   *  already handled this turn is skipped ("Goodbye, see you soon"); another piece of the same intent
   *  still runs for what it adds ("Tomas. My last name is Mikalauskas"), but a line already said this
   *  turn isn't said again ("4.5.6" is not "You can pay when we arrive" twice). */
  private runPiece(seg: ParsedSegment, done: ParsedSegment[], run: () => boolean): boolean {
    if (done.some((d) => d.intent === seg.intent && sameValue(d.slots, seg.slots) && sameValue(d.tags, seg.tags))) return true;
    this.quietRepeats = done.some((d) => d.intent === seg.intent);
    try {
      if (!run()) return false;
      done.push(seg);
      return true;
    } finally { this.quietRepeats = false; }
  }

  /** Ask the next unfinished step, or finish. */
  advance(c: ConvCtx) {
    if (this.pending) return;
    const st = this.nextStep(c);
    if (st) {
      this.step = st.id;
      st.ask(c);
      return;
    }
    if (!this.s.__finished) {
      this.s.__finished = true;
      this.step = null;
      this.sit.finish?.(c);
    }
  }

  nextStep(c: ConvCtx): StepDef | null {
    for (const st of this.sit.steps) {
      if (st.when && !st.when(c)) continue;
      if (st.done(c)) continue;
      return st;
    }
    return null;
  }

  currentStep(): StepDef | null {
    return this.step ? this.sit.steps.find((x) => x.id === this.step) ?? null : null;
  }

  /** The steps not done yet, whose questions may still come (the scripted sims use it: tools/sim-play.ts). */
  stepsLeft(): StepDef[] {
    const c = this.ctx();
    return this.sit.steps.filter((st) => { try { return !st.done(c); } catch { return true; } });
  }

  /** The step whose answer we are waiting for: the last one asked, or (after an opener that asked
   *  implicitly) the next unfinished one. */
  effectiveStep(): StepDef | null {
    const cur = this.currentStep();
    if (cur) return cur;
    try { return this.nextStep(this.ctx()); } catch { return null; }
  }

  expectedIntents(): string[] {
    const e: string[] = [];
    if (this.pending?.expects) e.push(...this.pending.expects);
    if (this.pending?.on) e.push(...Object.keys(this.pending.on));
    const st = this.effectiveStep();
    if (st?.expects) e.push(...st.expects);
    return e;
  }

  /** Suggestions and hint groups for the learner's current turn. */
  /** The mission checklist: the situation's steps that apply in this conversation, in order
   *  (a situation may name its own `mission` steps and labels). Items appear as they become relevant. */
  private seenSteps = new Set<string>();
  checklist(): { id: string; lt: string; done: boolean; current: boolean }[] {
    const c = this.ctx();
    const safe = (f: () => boolean, dflt: boolean) => { try { return f(); } catch { return dflt; } };
    const out: { id: string; lt: string; done: boolean; current: boolean }[] = [];
    // steps that have been asked and no longer apply count as resolved (e.g. the size was given)
    for (const st of this.sit.steps) {
      const applies = safe(() => !st.when || st.when(c), false);
      if (applies && !safe(() => st.done(c), false)) this.seenSteps.add(st.id);
    }
    const stepState = (st: StepDef) => {
      const applies = safe(() => !st.when || st.when(c), false);
      let done = safe(() => st.done(c), false);
      if (!applies && !done && this.seenSteps.has(st.id)) done = true;
      return { applies, done };
    };
    if (this.sit.mission?.length) {
      this.sit.mission.forEach((m, i) => {
        const st = m.step ? this.sit.steps.find((x) => x.id === m.step) : undefined;
        const ss = st ? stepState(st) : { applies: true, done: false };
        const applies = ss.applies && (m.when ? safe(() => m.when!(c), false) : true);
        const done = (m.done ? safe(() => m.done!(c), false) : false) || (st ? ss.done : false);
        if (m.optional && !applies && !done) return;
        out.push({ id: m.step ?? `m${i}`, lt: m.lt, done, current: false });
      });
    } else {
      for (const st of this.sit.steps) {
        const { applies, done } = stepState(st);
        if (!applies && !done) continue;
        const lt = st.label ?? learnerLabel(this.sit.id, this.stepSuggest(st)?.[0]?.lt ?? "");
        if (lt) out.push({ id: st.id, lt, done, current: false });
      }
    }
    const cur = out.find((x) => !x.done);
    if (cur && !this.completed) cur.current = true;
    return out;
  }

  support(): { suggest: Suggestion[]; hints: string[] } {
    const st = this.effectiveStep();
    const suggest = this.pending?.suggest ?? (st ? this.stepSuggest(st) : undefined) ?? this.sit.suggest ?? [];
    const hints = this.pending?.hints ?? st?.hints ?? suggest.map((x) => x.hint).filter(Boolean) as string[];
    const returning = returningSuggestion(this.sit.id, this.opt.visits ?? 0, this.lastTurn.map(l => l.lineId), this.pending?.id, st?.id);
    return {
      suggest: (returning ? [returning, ...suggest] : suggest).map((x) => ({ ...x, lt: learnerLabel(this.sit.id, x.lt) })),
      hints: [...new Set(returning?.hint ? [returning.hint, ...hints] : hints)],
    };
  }

  /** A step's suggestions now (some depend on the conversation so far). */
  stepSuggest(st: StepDef): Suggestion[] | undefined {
    if (typeof st.suggest !== "function") return st.suggest;
    try { return st.suggest(this.ctx()); } catch { return undefined; }
  }

  /** Repeat the NPC's last turn (UI button or "Could you say that again?"). */
  repeat(slow = false): TurnOut {
    this.out = this.newOut();
    for (const l of this.lastTurn) this.out.lines.push({ ...l, slow: slow || l.slow || this.slow });
    return this.out;
  }

  private collectTags(p: Parse) {
    const all = new Set<string>(p.tags);
    for (const s of p.segments) for (const t of s.tags) all.add(t);
    const used: string[] = [];
    for (const t of all) {
      if (t.startsWith("h:")) used.push(t.slice(2));
      if (t.startsWith("tip:")) {
        const key = t.slice(4);
        // (Spain's Spanish: tú to the café's or the shop's staff is what Spain says, so no tip about it)
        if (key === "tu_staff" && addressInformal(this.opt.npcs[this.speakerId], this.opt.variety)) continue;
        const tip = this.opt.global.tips[key] ?? this.sit.tips?.[key];
        if (tip) this.tip(tip);
      }
      if (t === "blunt") { const tip = this.opt.global.tips.blunt; if (tip) this.tip(tip); }
    }
    this.out.hintsUsed = used;
  }

  private finishTurn(): TurnOut {
    if (this.out.lines.length) {
      // a replay keeps the earlier turn, so "Slower, please" twice doesn't repeat its own intro
      if (!this.replayed) this.lastTurn = this.out.lines.slice();
      for (const l of this.out.lines) this.history.push({ who: "npc", text: l.sentence.en });
    }
    this.replayed = false;
    this.out.completed = this.completed;
    this.out.ended = this.ended;
    return this.out;
  }

  /** The reply to a sound check: yes, no, a correction ("No, a cappuccino" → its rest), or null (something else). */
  private checkReply(text: string): "yes" | "no" | { rest: string } | null {
    if (isConfirmation(text, true)) return "yes";
    const t = text.trim().toLowerCase().replace(/[.!?]+$/, "");
    if (LANG.checkYes.test(t)) return "yes";
    const yn = this.bareYesNo(text);
    if (yn) return yn;
    const m = LANG.checkNo.exec(text.trim());
    if (m && m[2].replace(/[^a-z]/gi, "")) return { rest: m[2] };
    return null;
  }

  /** "Yes" / "No" (with only soft words such as "please" or "thanks") as the whole answer, else null. */
  private bareYesNo(text: string): "yes" | "no" | null {
    const r = this.nlu.parse(text, []);
    const p = r.best;
    if (!r.ok || !p?.yn) return null;
    return p.segments.every((sg) => SOFT_INTENTS.has(sg.intent) && !this.sit.handlers[sg.intent]) ? p.yn : null;
  }

  /** For global handlers. */
  get lastLines() { return this.lastTurn; }
  /** The lines said so far in this turn. */
  saidThisTurn(): readonly SpokenLine[] { return this.out.lines; }
  markSlow() { this.slow = true; }
  addNote(note: { en: string; lt?: string }) { this.out.note = note; }
  showMeaning() { this.out.showMeaning = true; }
  replayLine(line: SpokenLine, slow: boolean) {
    this.out.lines.push({ ...line, slow: slow || line.slow || this.slow });
  }
  replayLast(slow: boolean) {
    this.replayed = true;
    // (after "Slower, please" the conversation stays slow, also for lines said before it)
    for (const l of this.lastTurn) this.replayLine(l, slow);
  }
}

/** Same slot values / tags / line variables (ignoring the dialogue's own "__handled" mark). */
function sameValue(a: unknown, b: unknown): boolean {
  const key = (v: unknown) => JSON.stringify(v, (k, x) => (k === "__handled" ? undefined : x));
  return key(a) === key(b);
}
