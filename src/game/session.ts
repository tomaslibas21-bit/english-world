import { normalizeLearnerName } from "../state/learnerName";
// One conversation between the learner and an NPC: plays NPC lines, opens the learner's
// turn (speech or typing), sends answers to the dialogue engine and records progress.
import { EDITION } from "../edition";
import { sameNegation } from "../convo/offeredAnswer";
import { Conversation, type TurnOut } from "../convo/dialogue";
import { CONVERSATION_FINISHED_ANSWER_MS, createSpeechAttempt, hasNegation, speechSupported } from "../convo/speech";
import { microphoneHandoffState } from "../convo/audioFocus";
import { audioDiagnosticsPaused } from "../convo/audioDiagnostics";
import { polarityChoices, bestReading } from "../convo/readings";
import { bestPhrase } from "../convo/bestPhrase";
import { isRuinsChat, isRuinsTopic } from "../content/ruinsChats";
import { concertInvitation, PHONE_CALLS } from "../content/phoneCalls";
import { GLOBAL } from "../content/global";
import { isTownQuest } from "../content/townQuests";
import { NPCS } from "../content/npcs";
import { coachVoice, npcVoice } from "../content/voices";
import { getSituation } from "../content/situations/catalog";
import type { SituationDef } from "../content/types";
import { useStore, type ConvUI, type TranscriptLine } from "../state/store";
import { sentenceInput } from "../state/cards";
import { sitProgress, stars } from "../state/progress";
import { audio } from "./audio";
import { ANSWER_CHIMES } from "./answerChimes";
import type { VoiceVisualOwner } from "./talkNatural/contract";
import { notifyTurnReaction, trackNpcVoice, type TalkFeedback } from "./talkNatural/feedback";
import { displayNames } from "../convo/nameSpans";
import { displayUtterance } from "../convo/normalize";
import { addressInformal, compose } from "../convo/compose";
import { setKnownNames } from "../convo/slots";
import type { Nlu } from "../convo/nlu";
import { L } from "../ui/i18n";
import { CINEMA_TICKETS } from "./cinema/program";
import { answerCandidates, compareRepeat, makeGuess, pickSuggestions, playerVars, rankAnswers, repeatProgress, yesPicksGuess, type Guess } from "../convo/suggest";

const nluCache = new Map<string, Nlu>();
let lineId = 1;

export interface SessionHooks extends TalkFeedback {
  /** (`text`: what they say, for the face.) */
  npcTalk(npcId: string, seconds: number, text?: string): void;
  /** Leave unrecorded lines available as text without falling back to browser speech. */
  recordedOnly?: boolean;
  /** Whether the last turn hands off directly to an activity in the town. */
  autoClose?(): boolean;
  onEvent(name: string, data: any): void;
  onEnd(sit: SituationDef, completed: boolean): void;
}

export class Session {
  sit: SituationDef;
  conv: Conversation;
  private speech: ReturnType<typeof createSpeechAttempt> | null = null;
  /** Answers already chosen from the never-stuck help, per moment: a twist that turned one down ("we're out of
   *  oat milk") never gets it offered again. */
  private helpedTried = new Set<string>();
  private alive = true;
  private busy = false;
  private hooks: SessionHooks;
  private wasCompleted = false;
  private savedCompletion = false;
  private earnedNewStar = false;
  /** The pending "open the mic by itself" (after the person's turn, or after a miss). */
  private autoTimer: ReturnType<typeof setTimeout> | null = null;
  private unbindListening: (() => void) | null = null;
  private cancelIntro: (() => void) | null = null;
  private onVisibility = () => { if (document.visibilityState !== "visible") this.stopListening("page hidden"); };
  /** `speech` is a "listen and repeat" attempt (practice), not an answer. */
  private practicing = false;
  /** Bumped whenever a practice starts or is cancelled (a stale one never goes on to listen). */
  private practiceRun = 0;

  private get recordedOnly() { return this.hooks.recordedOnly || this.sit.id === CINEMA_TICKETS.situation; }

  constructor(sitId: string, hooks: SessionHooks, private introOverride?: string) {
    // (loaded before a session starts: Game / LightGame, src/game/prefetch.ts whenLoaded)
    const sit = getSituation(sitId);
    if (!sit) throw new Error("Situation not loaded " + sitId);
    this.sit = sit;
    this.hooks = hooks;
    const st = useStore.getState();
    const prof = st.progress.profile;
    const sp = sitProgress(st.progress, sitId);
    const player = { name: normalizeLearnerName(prof?.name) || "Tomas", surname: normalizeLearnerName(prof?.surname), gender: prof?.gender || "m", datePartner: prof?.datePartner };
    setKnownNames([player.name, player.surname].filter(Boolean));
    audio.names = [player.name, player.surname].filter(Boolean);
    this.conv = new Conversation(sit, {
      global: GLOBAL, npcs: NPCS, player, visits: isTownQuest(sitId) ? sp.visits : sp.completions, memory: sp.memory, sharedNlu: nluCache,
    });
    // „Lėčiau“ chosen last time in this situation
    if (sp.slow) this.conv.slow = true;
    st.updateProgress((p) => {
      const s = sitProgress(p, sitId);
      s.visits++; s.lastPlayed = Date.now();
      p.sits[sitId] = s;
    });
    // Entering typing or a panel releases capture immediately, without rearming it on return.
    this.unbindListening = useStore.subscribe((next, previous) => {
      if (!previous.conv.typing && next.conv.typing) this.stopListening("typing opened");
      else if (next.hud.panel && next.hud.panel !== previous.hud.panel) this.stopListening("panel opened");
    });
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  private run?: number;

  async begin(firstChoice = false) {
    if (isRuinsChat(this.sit.id)) audio.preload(["ruinsRight", "ruinsRetry"]);
    const st = useStore.getState();
    const prof = st.progress.profile;
    const date = this.sit.npc === "sam" || this.sit.npc === "emma";
    const npcId = date ? prof?.datePartner ?? (prof?.gender === "f" ? "sam" : "emma") : this.sit.npc;
    this.run = st.conv.run + 1;
    st.setConv({
      active: true, sitId: this.sit.id, npcId, hostId: npcId, mode: this.sit.mode ?? "talk", transcript: [], bestPhrase: null, phase: "npc",
      suggest: [], hints: [], chosen: {}, openHint: null, mic: { status: speechSupported() ? "off" : "unsupported", heard: "" },
      failures: 0, misses: 0, slowMode: this.conv.slow, lastHeard: "", prefix: false, completed: false, speaking: null, reveal: {}, note: null, typing: !speechSupported(), newExpressions: [],
      checklist: [], focus: 0, stepId: null, stepProgress: this.stepProgress(null), lineKey: null, guess: null, practice: null, speechChoices:undefined, run: this.run, guideHidden: false,
      introOpen: !firstChoice, introOverride: this.introOverride,
    });
    if (!(await this.introRead()) || !this.alive || useStore.getState().conv.run !== this.run) return;
    // Recorded-only turns check the clip list before playback. The scene card can open while it loads.
    if (this.recordedOnly && !firstChoice) {
      await audio.init();
      if (!this.alive || useStore.getState().conv.run !== this.run) return;
    }
    const out = this.conv.start();
    const started = useStore.getState();
    if (this.sit.id === "s34-meeting" && started.progress.phone?.office) {
      started.updateProgress((p) => { delete p.phone!.office; });
    }
    if (firstChoice) {
      // The review link opens at the learner's turn. Keep the question available to read or replay.
      const prompt = out.lines.at(-1);
      if (prompt) this.pushLine({ who: "npc", npc: prompt.npc, sentence: prompt.sentence, slow: prompt.slow });
      await this.play({ ...out, lines: [] });
    } else await this.play(out);
  }

  /** Wait for the learner to dismiss the scene card before starting the dialogue engine. */
  private introRead(): Promise<boolean> {
    if (!useStore.getState().conv.introOpen) return Promise.resolve(true);
    return new Promise((resolve) => {
      const done = (start: boolean) => { unsubscribe(); this.cancelIntro = null; resolve(start); };
      const unsubscribe = useStore.subscribe((st) => { if (!st.conv.introOpen) done(true); });
      this.cancelIntro = () => done(false);
    });
  }

  private pushLine(l: Omit<TranscriptLine, "id">) {
    const id = lineId++;
    useStore.getState().setConv((c) => ({ transcript: [...c.transcript, { ...l, id }].slice(-40) }));
    if (this.sit.saveNpcPhrases && l.who === "npc" && l.sentence) {
      const { units } = l.sentence;
      const { en, lt, ipa, sentence } = sentenceInput(l.sentence, this.sit.id);
      const key = `${this.sit.id}:heard:${en}`;
      useStore.getState().updateProgress(p => {
        p.phrases[key] = { en, lt, ipa, sentence: { ...sentence, units, lineId: key },
          speakerId: l.npc, sitId: this.sit.id,
          count: (p.phrases[key]?.count ?? 0) + 1, last: Date.now() };
      });
    }
    return id;
  }

  playVoice(...args: Parameters<typeof audio.play>) {
    const [voice, speed, say, options] = args;
    if (this.recordedOnly && !audio.hasClip(voice, speed, say)) return Promise.resolve(true);
    return this.recordedOnly && this.sit.optionalVoice
      ? audio.play(voice, speed, say, { ...options, optional: true, recordingOnly: true }).then(() => this.alive)
      : audio.play(...args);
  }

  replayVoice(npcId: string, line: number) {
    return this.alive ? this.hooks.npcVoice?.(npcId, line, "transcript") : undefined;
  }

  private stepProgress(previous: ConvUI["stepProgress"]): ConvUI["stepProgress"] {
    const { steps } = this.sit;
    if (!steps.length || this.conv.completed) return null;
    const current = this.conv.effectiveStep();
    const step = current ? steps.indexOf(current) : -1;
    return { step: step < 0 ? previous?.step ?? 1 : step + 1, of: steps.length };
  }

  private playRequiredVoice(id: number, ...args: Parameters<typeof audio.play>) {
    if (!audio.supportsDialogueRecovery?.()) return audio.play(...args);
    const run = useStore.getState().conv.run;
    const owner = new AbortController();
    const unsubscribe = useStore.subscribe(({ conv }) => {
      if (!conv.active || conv.run !== run || conv.phase !== "npc" || conv.speaking !== id) owner.abort();
    });
    const [voice, speed, text, opts] = args;
    return audio.play(voice, speed, text, {
      ...opts,
      dialogueTurn: { id, signal: owner.signal, canRetry: () => !document.hidden && !useStore.getState().hud.panel },
    }).finally(unsubscribe);
  }

  private async play(out: TurnOut, repeat = false) {
    if (!this.alive) return;
    if ((out.completed || this.conv.completed) && !this.savedCompletion) this.saveCompleted();
    const st = useStore.getState();
    const current = () => this.alive && useStore.getState().conv.run === st.conv.run;
    // the question the person is about to ask (the phase picture changes as they start speaking);
    // "closing" when this turn is the goodbye
    const optionalVoice = this.sit.optionalVoice === true;
    st.setConv({
      phase: "npc", stepId: this.conv.ended ? "closing" : this.conv.pending?.id ?? this.conv.effectiveStep()?.id ?? null,
      stepProgress: this.stepProgress(st.conv.stepProgress),
      ...(optionalVoice ? { checklist: this.conv.checklist() } : {}),
    });
    this.stopListening("NPC turn");
    if (out.note) st.setConv({ note: out.note });
    // "Slower, please" made this conversation slow: the „Lėčiau“ switch shows it, and it is remembered
    if (this.conv.slow !== useStore.getState().conv.slowMode) this.setSlowMode(this.conv.slow);
    // an event happens where it was raised among the lines: the phone rings before "Grant here", the plant falls
    // before "The plant is fine"
    void audio.prefetch(out.lines.slice(1).map((l) => ({ voice: npcVoice(NPCS[l.npc]), speed: NPCS[l.npc]?.speed ?? 1, text: l.sentence.say })));
    for (const [i, l] of out.lines.entries()) {
      if (!current()) return;
      for (const e of out.events) {
        if (e.at !== i) continue;
        if (e.name === "dialogue-pause") {
          await wait(e.data.ms);
          if (!current()) return;
        } else if (!e.data?.afterMs) this.hooks.onEvent(e.name, e.data);
      }
      const npc = NPCS[l.npc];
      const shownAt = performance.now();
      const id = this.pushLine({ who: "npc", npc: l.npc, sentence: l.sentence, slow: l.slow });
      const slow = !!l.slow || useStore.getState().settings.slowVoice;
      useStore.getState().setConv({ speaking: id, npcId: l.npc, lineKey: l.lineId });
      const voice = npcVoice(npc), speed = npc?.speed ?? 1;
      const clip = audio.clipDuration(voice, speed, l.sentence.say);
      const dur = clip ?? Math.max(1.2, l.sentence.say.length * 0.06);
      this.hooks.npcTalk(l.npc, dur / (slow ? 0.82 : 1), l.sentence.say);
      const skipped = !!this.recordedOnly && clip === null;
      const visual = trackNpcVoice(this.hooks, l.npc, id, repeat, skipped);
      const cues = out.events.filter((e) => e.at === i && e.data?.afterMs).map((e) => {
        const delay = e.data.afterMs / (slow ? 0.82 : 1);
        return setTimeout(() => { if (current()) this.hooks.onEvent(e.name, e.data); }, delay);
      });
      try {
        if (skipped) {
          if (this.hooks.recordedOnly) await wait(Math.min(2000, dur * 600));
        } else {
          const options = { slow, male: npc?.gender === "m", ...visual };
          const played = await (optionalVoice
            ? audio.play(voice, speed, l.sentence.say, { ...options, optional: true, recordingOnly: this.recordedOnly })
            : this.playRequiredVoice(id, voice, speed, l.sentence.say, options));
          if (!current()) return;
          if (!played && !optionalVoice) return;
        }
      } finally {
        cues.forEach(clearTimeout);
      }
      const pause = Math.max(!skipped || this.hooks.recordedOnly ? 160 : 0,
        (this.sit.minNpcLineMs ?? 0) - (performance.now() - shownAt));
      if (pause > 0) await wait(pause);
    }
    // the learner left (Esc, another situation) while the person was talking: no events (a taxi
    // ride…) or next turn from this conversation (close() has already counted a completed task)
    if (!current()) return;
    useStore.getState().setConv({ speaking: null });
    if (out.showMeaning) {
      // reveal the Lithuanian of the NPC's last turn
      const tr = useStore.getState().conv.transcript;
      const rv: Record<number, boolean> = {};
      for (const t of tr.slice(-out.lines.length - 3)) if (t.who === "npc") rv[t.id] = true;
      useStore.getState().setConv((c) => ({ reveal: { ...c.reveal, ...rv } }));
    }
    for (const e of out.events) if ((e.at ?? Infinity) >= out.lines.length) this.hooks.onEvent(e.name, e.data);
    if (out.completed && !this.wasCompleted) this.onCompleted();
    if (this.conv.ended) { this.finish(this.hooks.autoClose?.()); return; }
    this.yourTurn();
  }

  private yourTurn() {
    if (!this.alive) return;
    const st = useStore.getState();
    const sup = this.conv.support();
    st.setConv({ phase: "you", suggest: sup.suggest, hints: sup.hints, focus: 0, checklist: this.conv.checklist(),
      stepProgress: this.stepProgress(st.conv.stepProgress),
      openHint: st.settings.hintsOpen ? (sup.hints[0] ?? null) : st.conv.openHint && sup.hints.includes(st.conv.openHint) ? st.conv.openHint : null });
    if (speechSupported() && !st.hud.panel && !st.conv.typing && !st.conv.speechChoices?.length && document.visibilityState === "visible") this.autoListen(250);
  }

  /** Opens the mic by itself after `ms`, unless the learner has meanwhile started an attempt
   *  (listen() cancels this), switched to typing, listened to something or left. */
  private autoListen(ms: number) {
    this.cancelAutoListen();
    this.autoTimer = setTimeout(() => {
      this.autoTimer = null;
      const c = useStore.getState().conv;
      if (this.alive && c.phase === "you" && !useStore.getState().hud.panel && !c.typing && !c.speechChoices?.length && !this.speech
        && (!audio.supportsDialogueRecovery?.() || !microphoneHandoffState().captures) && document.visibilityState === "visible") this.listen();
    }, ms);
  }

  private cancelAutoListen() {
    if (this.autoTimer) { clearTimeout(this.autoTimer); this.autoTimer = null; }
  }

  /** Vocabulary to bias recognition toward for the current turn. */
  private phrases(): string[] {
    const out = new Set<string>();
    for (const list of Object.values(this.sit.entities || {})) for (const e of list) out.add(e.en.split(" | ").join(" "));
    return [...out].slice(0, 60);
  }

  listen() {
    this.cancelAutoListen();
    if (audioDiagnosticsPaused()) return;
    if (!this.alive || !speechSupported()) return;
    const st = useStore.getState();
    if (st.conv.phase !== "you" || st.hud.panel || document.visibilityState !== "visible") return;
    this.stopListening("listen restarted");
    st.setConv({ speechChoices: undefined, typing: false });
    audio.stop(); // sample/replay audio must release the speaker before opening the microphone
    const offered = this.answerCandidates([]);
    const attempt = createSpeechAttempt({
      source: "conversation",
      evaluate: (text) => this.conv.probeSpeech(text, offered, EDITION.id === "es"),
      timing: { finishedAnswer: CONVERSATION_FINISHED_ANSWER_MS },
      phrases: this.phrases(),
      preferLocal: st.settings.onDevice,
      onUpdate: (s) => {
        if (!this.alive || this.speech !== attempt) return;
        const map: Record<string, any> = { idle: "off", starting: "starting", listening: "listening", reconnecting: "reconnecting", denied: "denied", error: "error", nothing: "nothing" };
        const state = useStore.getState();
        state.setConv({ mic: { status: map[s.status], heard: s.heard, error: s.error } });
        if (s.status === "nothing" && state.conv.phase === "you" && !state.hud.panel && !state.conv.typing && !this.busy) {
          const out = this.conv.silence();
          if (out) void this.play(out);
        }
      },
      onCommit: (text, alts) => {
        if (this.alive && this.speech === attempt) void this.submit(text, alts, "voice");
      },
    });
    this.speech = attempt;
    attempt.start();
  }

  /** The mic button (or space) while listening: hand over what was heard so far, if anything, else just stop. */
  finishListening() {
    if (this.speech && !this.practicing && this.speech.running) { this.speech.finish(); return; }
    this.stopListening();
  }

  stopListening(reason = "learner turn stopped") {
    this.cancelAutoListen();
    this.cancelPractice(reason);
    if (this.speech) { this.speech.dispose(reason); this.speech = null; }
    const st = useStore.getState();
    if ((this.run === undefined || st.conv.run === this.run) && st.conv.mic.status !== "unsupported") st.setConv({ mic: { status: "off", heard: st.conv.mic.heard } });
  }

  /** The learner's answer (spoken, typed, or a picked "Did you mean…?" suggestion). Tries recogniser
   *  alternatives if the first one is not understood. */
  async submit(text: string, alts: string[] = [], via: "voice" | "typed" | "picked" | "helped" = "typed", confirmed = false) {
    const pending = useStore.getState().conv;
    if (!this.alive || this.busy || pending.phase !== "you") return;
    let clean = text.trim();
    if (!clean) return;
    // A confirmation belongs to the choice currently on screen, and cannot be replayed after it was used or cancelled.
    if (confirmed && (via !== "voice" || !pending.speechChoices?.includes(clean))) return;
    if(via === "voice" && !confirmed){
      const choices=polarityChoices(clean,alts);
      if(choices.length || useStore.getState().settings.confirmSpeech){this.stopListening();useStore.getState().setConv({phase:"you",speechChoices:choices.length ? choices : [clean],lastHeard:clean});return;}
    }
    const heard = confirmed && pending.speechChoices?.length ? pending.lastHeard : text;
    const alternatives = confirmed ? (pending.speechChoices || []).filter(s => s !== heard) : alts;
    useStore.getState().setConv({speechChoices:undefined});
    this.busy = true;
    this.stopListening();
    const st = useStore.getState();
    // "Yes" / „taip“ right after "Did you mean…?" takes the first suggestion, unless the engine has a
    // use for the "yes" itself (a yes/no question is open): an understood answer is never replaced
    const guess = st.conv.guess;
    if (guess?.options.length && this.yesPicksGuess(clean, via === "voice")) { clean = guess.options[0].en; alts = []; via = guess.stuck ? "helped" : "picked"; }
    // the recogniser's other readings: one that names something this conversation knows beats a best guess that
    // doesn't ("I'd like a lot of" vs "I'd like a latte"), and an understood one beats one that isn't
    if (via === "voice" && alts.length) {
      const best = this.bestReading(clean, alts);
      if (best !== clean) { alts = [clean, ...alts.filter((a) => a !== best)]; clean = best; }
    }
    if (via === "helped") this.helpedTried.add(`${this.momentId()}|${clean}`);
    // An answer can advance the turn, so collect its model answers before sending it.
    const candidates = this.answerCandidates([clean, ...alts.slice(0, 3)]);
    st.setConv({ phase: "thinking", lastHeard: clean, guess: null, practice: null });
    let chosen = clean;
    const offered = via === "voice" && (confirmed || sameNegation([clean, ...alts])) ? candidates : undefined;
    let out = this.conv.input(clean, offered, EDITION.id === "es", true, candidates);
    if (!out.understood) {
      for (const a of alts) {
        if (hasNegation(clean) && !hasNegation(a)) continue;
        const probe = this.conv.matchInput(a, undefined, EDITION.id === "es", true, candidates);
        if (!probe.res.ok) continue;
        this.conv.failures = Math.max(0, this.conv.failures - 1);
        chosen = a;
        out = this.conv.input(a, undefined, EDITION.id === "es", true, candidates);
        break;
      }
    }
    const nameSpans = out.understood && !out.checkNo ? out.parse?.nameSpans : undefined;
    const en = displayUtterance(displayNames(chosen, nameSpans));
    const exact = guess?.options.find((option) => option.en === chosen)
      ?? candidates.find((candidate) => displayUtterance(candidate.en) === en);
    const match = exact ? undefined : rankAnswers([chosen], candidates)[0];
    const phrase = exact ?? match?.s ?? { en, nat: "", say: en };
    const score = exact ? 1 : match?.score ?? 0;
    const answerDisplay = out.checking ? "clarify" : out.understood && !out.checkNo ? "matched" : "retry";
    const ruins = isRuinsChat(this.sit.id);
    const retry = ruins ? "ruinsRetry" : "soft";
    const aboutVisit = answerDisplay === "matched" && isRuinsTopic(this.sit.id, out.parse?.segments);
    st.setConv((c) => ({ bestPhrase: bestPhrase(c.bestPhrase, { ...phrase, spoken: via === "voice", score, aboutVisit }) }));
    const replyText = (text: string) => {
      const reply = displayUtterance(text).normalize("NFC").replace(/^[¡¿]+|[.!?]+$/gu, "");
      return nameSpans?.source === chosen ? reply : reply.toLowerCase();
    };
    const authored = answerDisplay === "matched"
      ? candidates.find((candidate) => replyText(candidate.en) === replyText(en)) : undefined;
    this.pushLine({ who: "you", text: authored?.en ?? en, sentence: authored,
      understood: out.understood, answerDisplay, tips: out.tips, via, ...(via === "voice" ? {heard, alternatives: alternatives.slice(0,3)} : {}) });
    // the one who answers (else the last to speak) shows at once whether they got it
    const who = out.lines[0]?.npc ?? (useStore.getState().conv.npcId || this.sit.npc);
    const repeat = notifyTurnReaction(this.hooks, who, out);
    if (out.understood && out.checkNo) {
      // "No" to "Sorry, did you say a latte?": the person didn't get it, so it counts as a miss (the help comes)
      if (ANSWER_CHIMES) audio.sfx(retry);
      st.setConv({ misses: useStore.getState().conv.misses + 1, prefix: false, mic: { status: "off", heard: "" } });
    } else if (out.understood) {
      if (ANSWER_CHIMES) audio.sfx(out.checking ? "soft" : ruins ? "ruinsRight" : "success");
      st.setConv({ failures: 0, misses: 0, prefix: false, mic: { status: "off", heard: "" } });
      // an answer chosen from the never-stuck help wasn't said: it earns no phrase
      if (via !== "helped") this.recordExpressions(out.hintsUsed);
      for (const t of out.tips) st.toast({ kind: "tip", title: L("Patarimas"), body: t.lt, better: t.better });
    } else {
      if (ANSWER_CHIMES) audio.sfx(retry);
      // never stuck: from the second miss in a row, the moment's own answers are offered too
      const misses = useStore.getState().conv.misses + 1;
      st.setConv({ failures: out.failures || this.conv.failures, misses, prefix: !!out.prefix, guess: this.didYouMean(clean, alts, misses >= 2) });
    }
    this.busy = false;
    if ((out.completed || this.conv.completed) && !this.savedCompletion) this.saveCompleted();
    if (out.lines.length) await this.play(out, repeat);
    else if (!out.understood) {
      // first miss: no NPC reaction, just let the learner try again (or type)
      useStore.getState().setConv({ phase: "you" });
      if (speechSupported() && !useStore.getState().conv.typing) this.autoListen(1400);
    } else this.yourTurn();
  }

  /** The moment the learner is answering: the open question, else the step. */
  private momentId(): string { return this.conv.pending?.id ?? this.conv.effectiveStep()?.id ?? ""; }

  /** Of the recogniser's readings, the most useful one (convo/readings.ts). */
  private bestReading(text: string, alts: string[]): string {
    return bestReading(this.conv.nlu, this.conv.expectedIntents(), text, alts);
  }

  private answerCandidates(heard: string[]) {
    const { conv: c, progress } = useStore.getState();
    const focused = c.suggest[c.focus]?.hint;
    const ids = focused && c.chosen[focused] ? [focused]
      : new Set([...c.suggest.flatMap((s) => s.hint ? [s.hint] : []), ...c.hints]);
    const groups = [...ids].flatMap((id) => {
      const g = this.sit.hints[id] ?? GLOBAL.hints[id];
      return g ? [{ g, chosen: c.chosen[id], focused: id === focused }] : [];
    });
    const lastNpc = c.transcript.findLast((l) => l.who === "npc" && l.npc)?.npc ?? c.npcId;
    const prof = progress.profile;
    return answerCandidates(this.sit, groups, {
      formal: !addressInformal(NPCS[c.npcId]),
      gender: prof?.gender ?? "m",
      npcGender: NPCS[lastNpc]?.gender ?? "f",
      vars: playerVars(prof, this.conv.said),
    }, heard);
  }

  /** "Did you mean…?": the 1–2 model answers of the current hint groups closest to what was heard
   *  (and understood by the engine right now), or null (silence, noise, nothing close). */
  private didYouMean(heard: string, alts: string[], stuck = false): Guess | null {
    try {
      const heardAll = [heard, ...alts.slice(0, 3)];
      const cands = this.answerCandidates(heardAll);
      const ranked = rankAnswers(heardAll, cands);
      const expected = this.conv.expectedIntents();
      const understands = (en: string) => this.conv.nlu.parse(en, expected).ok;
      let picks = pickSuggestions(ranked, understands);
      if (!stuck) return makeGuess(heard, picks);
      // the moment's model answers in their own order (the first suggestion's first), up to three in all
      const fresh = cands.filter((s) => !this.helpedTried.has(`${this.momentId()}|${s.en}`));
      const own = pickSuggestions(fresh.map((s) => ({ s, score: 1 })), understands, 3);
      picks = picks.filter((p) => !this.helpedTried.has(`${this.momentId()}|${p.s.en}`));
      picks = [...picks, ...own.filter((o) => !picks.some((p) => p.s.en === o.s.en))].slice(0, 3);
      const g = makeGuess(heard, picks);
      return g && { ...g, stuck: true };
    } catch { return null; }
  }

  /** A plain "yes" / „taip“ that should pick the first "Did you mean…?" suggestion. */
  private yesPicksGuess(text: string, spoken: boolean): boolean {
    try {
      const yesAnswers = !!(this.conv.pending?.yes || this.conv.effectiveStep()?.yes);
      return yesPicksGuess(text, spoken, { parse: (t) => this.conv.nlu.parse(t, this.conv.expectedIntents()), yesAnswers });
    } catch { return false; }
  }

  /** "Listen and repeat" a model answer from the guide (practice only: it never answers the person).
   *  Plays the sentence, then listens once and compares what was heard with it, word by word (conv.practice). */
  async practice(en: string, say: string) {
    if (!this.alive || !speechSupported() || useStore.getState().conv.phase !== "you") return;
    this.stopListening("practice requested");
    const run = ++this.practiceRun;
    useStore.getState().setConv({ practice: { en, status: "playing", heard: "" } });
    if (!await this.playVoice(coachVoice(useStore.getState().progress.profile?.gender), 1, say)) return;
    // cancelled meanwhile (another button, the mic, the person's turn, left)?
    if (run !== this.practiceRun || !this.alive || this.speech || useStore.getState().conv.phase !== "you") return;
    const attempt = createSpeechAttempt({
      source: "conversation practice",
      evaluate: (t) => repeatProgress(en, t),
      preferLocal: useStore.getState().settings.onDevice,
      onUpdate: (s) => {
        if (run !== this.practiceRun || s.status === "idle") return; // "idle": the result follows (onCommit)
        const status = s.status === "nothing" || s.status === "denied" || s.status === "error" ? s.status : "listening";
        useStore.getState().setConv({ practice: { en, status, heard: s.heard } });
        if (status !== "listening") this.endPractice(attempt);
      },
      onCommit: (heard) => {
        if (run !== this.practiceRun) return;
        this.endPractice(attempt);
        useStore.getState().setConv({ practice: { en, status: "done", heard, result: compareRepeat(en, heard) } });
      },
    });
    this.speech = attempt;
    this.practicing = true;
    attempt.start();
  }

  /** The "Pakartok" button while practising: listening → use what was heard so far; playing → cancel. */
  stopPractice() {
    const p = useStore.getState().conv.practice;
    if (this.practicing && this.speech?.running && p?.status === "listening") this.speech.finish();
    else this.cancelPractice();
  }

  private endPractice(a: ReturnType<typeof createSpeechAttempt>) {
    if (this.speech === a) { this.speech = null; this.practicing = false; }
    a.dispose();
  }

  /** Stops a practice that is playing or listening (a finished result stays until the next answer). */
  private cancelPractice(reason = "practice cancelled") {
    this.practiceRun++;
    if (this.practicing && this.speech) { this.speech.dispose(reason); this.speech = null; }
    this.practicing = false;
    const p = useStore.getState().conv.practice;
    if (p && (p.status === "playing" || p.status === "listening")) {
      if (p.status === "playing") audio.stop();
      useStore.getState().setConv({ practice: null });
    }
  }

  private recordExpressions(ids: string[]) {
    if (!ids.length) return;
    const st = useStore.getState();
    const fresh: string[] = [];
    st.updateProgress((p) => {
      const s = sitProgress(p, this.sit.id);
      for (const id of ids) {
        if (!s.used.includes(id)) { s.used.push(id); fresh.push(id); }
        const src = findHint(this.sit, id);
        if (src) {
          const key = this.sit.id + ":" + id;
          const prev = p.phrases[key];
          p.phrases[key] = { en: src.en, lt: src.lt, sitId: this.sit.id, count: (prev?.count ?? 0) + 1, last: Date.now() };
        }
      }
      p.sits[this.sit.id] = s;
    });
    if (fresh.length) st.setConv((c) => ({ newExpressions: [...c.newExpressions, ...fresh] }));
  }

  /** Persist the earned star as soon as the task is completed, before the closing lines finish playing. */
  private saveCompleted() {
    const st = useStore.getState();
    const first = !this.savedCompletion;
    this.savedCompletion = true;
    st.updateProgress((p) => {
      const s = sitProgress(p, this.sit.id);
      const before = stars(s);
      if (first) s.completions++;
      for (const t of this.conv.twists) if (!s.twists.includes(t)) s.twists.push(t);
      s.memory = { ...s.memory, ...this.conv.memoryOut };
      if (first) this.earnedNewStar = stars(s) > before;
      p.sits[this.sit.id] = s;
      if (Object.hasOwn(PHONE_CALLS, this.sit.id) && p.phone) delete p.phone.missed[this.sit.id];
      if (this.sit.id === "s83-invite-call") {
        const invitation = concertInvitation(this.conv.s, this.sit.entities?.place ?? []);
        if (invitation) {
          p.phone ??= { played: 0, missed: {} };
          p.phone.invitation = invitation;
          p.phone.followUp = "invitation";
        }
      } else if (this.sit.id === "s90-running-late") {
        p.phone ??= { played: 0, missed: {} };
        p.phone.office = true;
        p.phone.followUp = "office";
      }
    });
  }

  private onCompleted() {
    this.wasCompleted = true;
    this.saveCompleted();
    const st = useStore.getState();
    const after = stars(sitProgress(st.progress, this.sit.id));
    st.setConv({ completed: true, checklist: this.conv.checklist() });
    audio.sfx("cheer");
    // the person the learner is talking with is pleased: a little applause (after their nod and their last words)
    this.hooks.npcReact?.(st.conv.npcId || this.sit.npc, "clap");
    if (!isRuinsChat(this.sit.id)) {
      st.toast({ kind: "stamp", sitId: this.sit.id, title: this.earnedNewStar ? `${"★".repeat(after)} ${this.sit.title.en}` : `✓ ${this.sit.title.en}`, body: this.earnedNewStar ? L("Nauja žvaigždutė! Situacija įveikta.") : L("Puiku! Situacija įveikta dar kartą.") });
    }
  }

  /** The learner leaves the conversation (Esc, a button, another situation). */
  close() {
    if (!this.alive) return;
    this.finish(true);
  }

  /** A natural end (`leave` false) only shows the end box ("Kita situacija", "Dar kartą", "Kopijuoti…"),
   *  which stays until the learner picks a button or presses Esc: both call close(), and only then
   *  does the game take over (Game.endSession: the objective, a taxi ride…). */
  private finish(leave = false) {
    if (!this.alive) return;
    this.cancelIntro?.();
    this.stopListening("conversation ended");
    this.unbindListening?.();
    this.unbindListening = null;
    document.removeEventListener("visibilitychange", this.onVisibility);
    if (this.run !== undefined && useStore.getState().conv.run !== this.run) { this.alive = false; return; }
    useStore.getState().setConv({ phase: "ended", introOpen: false });
    if (!leave) return;
    this.alive = false;
    audio.stop();
    // left during the person's last lines of the turn that completed the task: it still counts
    if (this.conv.completed && !this.wasCompleted) this.onCompleted();
    if (Object.keys(this.conv.memoryOut).length) {
      useStore.getState().updateProgress((p) => { const s = sitProgress(p, this.sit.id); s.memory = { ...s.memory, ...this.conv.memoryOut }; p.sits[this.sit.id] = s; });
    }
    this.hooks.onEnd(this.sit, this.conv.completed);
  }

  /** „Lėčiau“: this conversation speaks slowly from now on (and next time), or normally again. */
  setSlowMode(on: boolean) {
    if (!this.alive) return;
    this.conv.slow = on;
    useStore.getState().setConv({ slowMode: on });
    useStore.getState().updateProgress((p) => {
      const s = sitProgress(p, this.sit.id);
      if (on) s.slow = true; else delete s.slow;
      p.sits[this.sit.id] = s;
    });
  }

  repeatLast(slow: boolean) {
    if (!this.alive || useStore.getState().conv.phase !== "you") return;
    this.stopListening("replay NPC");
    const out = this.conv.repeat(slow);
    if (out.lines[0]) notifyTurnReaction(this.hooks, out.lines[0].npc);
    this.play(out, true);
  }

  get active() { return this.alive; }
}

function wait(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

function findHint(sit: SituationDef, id: string): { en: string; lt: string } | null {
  const groups = [...Object.values(sit.hints), ...Object.values(GLOBAL.hints)];
  for (const g of groups) for (const it of g.items) if (it.id === id) {
    const look = (eid: string) => { for (const l of Object.values(sit.entities || {})) { const e = l.find((x) => x.id === eid); if (e) return e; } return undefined; };
    const ex = g.examples?.[0] ?? (g.slot ? sit.entities?.[g.slot]?.[0]?.id : undefined);
    try {
      const s = compose(it.s, { X: ex, ...playerVars(useStore.getState().progress.profile) }, { look });
      return { en: s.en, lt: s.nat };
    } catch { return null; }
  }
  return null;
}
