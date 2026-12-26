// Speech input via the browser's Web Speech API. This is the Dvikalbės Dainos speech attempt, the engine the course's
// flashcards use (fluent-steps src/lib/songs/speech-attempt.ts), with the conversation grammar in place of one
// target sentence:
//   - one learner answer may span several recogniser sessions, and silence is never a wrong answer;
//   - the attempt never ends while the learner is still speaking (onspeechstart / onspeechend);
//   - every alternative the recogniser offers is combined into a few candidates (up to 8), ranked by the grammar:
//     complete → wait a moment of silence, then hand it over (the learner may add "please" or another item);
//     open     → a short complete answer that a longer one grows from ("Yes" → "Yes, in New York"): wait longer;
//     prefix   → a valid unfinished answer: allow a long natural pause;
//     none     → wait a short silence, then hand it over (the UI shows what was heard and "Did you mean…?").
//   The candidates go to the conversation with the answer (onCommit's `alts`), which picks the most useful reading.
//
// No paid or metered service is called by this code. The browser's own speech service is used, which may send
// audio to the browser vendor (Google for Chrome, Microsoft for Edge, Apple for Safari). Recognition on the device
// (Chrome's processLocally) is an opt-in setting: more private, but it hears accents less well.

import { NEGATION_TOKENS } from "./normalize";
import { captureAudio, microphoneHandoffState, waitForCaptureRelease } from "./audioFocus";
import { createRecognitionDiagnostics } from "./audioDiagnostics";

export const SPEECH_REC: any =
  typeof window !== "undefined" ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null;
/** (`off` is set where a page may not listen although the browser could, and says why: the private page, tools/real/page-shim.js) */
export const whySpeechOff = (): string | undefined =>
  import.meta.env?.VITE_WORLD_STYLES === "1" && import.meta.env?.VITE_DEFAULT_STYLE === "cinematic"
    ? SPEECH_REC?.off || undefined : undefined;
export const speechSupported = () => !!SPEECH_REC && !whySpeechOff();

/** App attempt limits, not browser endpointing (a browser may end its own recognition sooner and need restarting).
 *  The same generous waits as the flashcards; `unclear` is the conversation's own. */
export const SPEECH_TIMING = {
  /** silence before the first word */
  firstWord: 20_000,
  /** a pause inside an unfinished answer (the grammar sees a valid beginning) */
  betweenWords: 15_000,
  /** silence after an answer the grammar understands */
  finishedAnswer: 1_200,
  /** silence (or, in Safari, an unchanged result) after a short understood answer that may be the start of a longer
   *  one ("Yes" → "Yes, in New York"): the learner who stops for breath isn't cut off (owner, 29 Oct 2026) */
  openAnswer: 2_500,
  /** silence after words the grammar can't use yet */
  unclear: 2_500,
  /** an understood answer the browser keeps as unfinished (Safari never marks results final): this long unchanged */
  interimStable: 900,
  session: 60_000,
  startup: 15_000,
} as const;

export const CONVERSATION_FINISHED_ANSWER_MS = 850;

export type SpeechStatus = "idle" | "starting" | "listening" | "reconnecting" | "denied" | "error" | "nothing";
export interface SpeechSnapshot { status: SpeechStatus; heard: string; error?: string; local?: boolean }
export type Verdict = "complete" | "open" | "prefix" | "none";

type RecognitionResult = ArrayLike<{ transcript: string }> & { isFinal: boolean };
export interface RecognitionEvent { resultIndex?: number; results: ArrayLike<RecognitionResult> }
export interface SpeechRecognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  phrases?: unknown;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onaudiostart?: (() => void) | null;
  onaudioend?: (() => void) | null;
  start(): void;
  abort(): void;
}

interface Clock {
  now(): number;
  setTimeout(callback: () => void, delay: number): ReturnType<typeof setTimeout>;
  clearTimeout(timer: ReturnType<typeof setTimeout>): void;
}

export interface SpeechOptions {
  evaluate(text: string): Verdict;
  onUpdate(s: SpeechSnapshot): void;
  /** A finished answer (understood, or given up waiting). `alts` are the other candidates, best first. */
  onCommit(text: string, alts: string[]): void;
  phrases?: string[];
  preferLocal?: boolean;
  lang?: string;
  /** Short prompts can settle sooner after speech. */
  timing?: Partial<Record<"finishedAnswer" | "unclear" | "interimStable", number>>;
  /** Identifies the feature in the microphone log. */
  source?: string;
  /** Tests: a fake recogniser and clock. */
  createRecognition?: () => SpeechRecognizer;
  clock?: Clock;
}

export type LocalAvailability = "available" | "downloadable" | "downloading" | "unavailable" | "unsupported";

/** Some Chromium-based browsers expose the methods without backing the on-device
 * service. Probing it can terminate the renderer before a promise can reject. */
export function supportsOnDeviceRecognition(): boolean {
  if (typeof navigator === "undefined" || typeof SPEECH_REC?.available !== "function") return false;
  if (/HeadlessChrome|SamsungBrowser|SamsungInternet|Electron|Edg\/|OPR\//i.test(navigator.userAgent)) return false;
  const brands = (navigator as Navigator & { userAgentData?: { brands?: readonly { brand: string }[] } }).userAgentData?.brands;
  return brands?.some(({ brand }) => brand === "Google Chrome") ?? false;
}

export async function localAvailability(): Promise<LocalAvailability> {
  if (!supportsOnDeviceRecognition()) return "unsupported";
  try {
    return await SPEECH_REC.available({ langs: ["en-US"], processLocally: true });
  } catch { return "unsupported"; }
}

export type PrivateSpeechStatus = "checking" | "starting" | "listening" | "stopping" | "waiting" | "ended" | "unavailable";
const PRIVATE_QUIET_MS = 10_000;

/** A real WebIDL setter is required: assigning an expando must never masquerade as local recognition. */
function configurePrivateRecognition(rec: SpeechRecognizer, lang: string) {
  let owner: object | null = rec;
  let setter: PropertyDescriptor | undefined;
  while (owner && !setter) { setter = Object.getOwnPropertyDescriptor(owner, "processLocally"); owner = Object.getPrototypeOf(owner); }
  if (typeof setter?.set !== "function") return false;
  try {
    rec.processLocally = true;
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    return rec.processLocally === true && rec.lang === lang;
  } catch { return false; }
}

async function privateRecognition(lang: string): Promise<SpeechRecognizer | null> {
  if (!supportsOnDeviceRecognition() || !["en-US", "es-MX"].includes(lang)) return null;
  const handoff = microphoneHandoffState();
  if (handoff.captures || handoff.unconfirmed) return null;
  try {
    if (await SPEECH_REC.available({ langs: [lang], processLocally: true }) !== "available" || !supportsOnDeviceRecognition()) return null;
    const rec: SpeechRecognizer = new SPEECH_REC();
    return configurePrivateRecognition(rec, lang) ? rec : null;
  } catch { return null; }
}

/** Read-only capability probe. Never installs a pack, requests capture or starts a recognizer. */
export async function privateSpeechAvailable(lang = "en-US") { return !!(await privateRecognition(lang)); }

/** One explicit, local-only turn. No diagnostics, transcript snapshots, reconnect or vendor-service fallback. */
export function createPrivateSpeechTurn(options: {
  lang: string;
  onWords(alternatives: readonly string[]): void;
  onStatus(status: PrivateSpeechStatus): void;
  onReleased(): void;
}) {
  let rec: SpeechRecognizer | null = null;
  let lease: ReturnType<typeof captureAudio> | undefined;
  let consumed = false, cancelled = false, stopping = false, ended = false, released = false;
  let quiet: ReturnType<typeof setTimeout> | undefined;
  let lastWords: number | undefined;
  const release = () => { if (!released) { released = true; options.onReleased(); } };
  const detachWords = () => {
    if (!rec) return;
    rec.onresult = rec.onstart = rec.onerror = rec.onspeechstart = rec.onspeechend = null;
  };
  const stop = () => {
    cancelled = true;
    lastWords = undefined;
    clearTimeout(quiet);
    if (!rec) { options.onStatus("ended"); release(); return; }
    if (ended || stopping) return;
    stopping = true;
    detachWords();
    options.onStatus("stopping");
    lease?.stopping();
    try { rec.abort(); } catch (error) { lease?.failed(error); }
  };
  const armQuiet = () => { if (!ended && !cancelled) { clearTimeout(quiet); quiet = setTimeout(stop, PRIVATE_QUIET_MS); } };
  return {
    async start() {
      if (consumed) return false;
      consumed = true;
      options.onStatus("checking");
      const checked = await privateRecognition(options.lang);
      if (cancelled) { release(); return false; }
      if (!checked || !configurePrivateRecognition(checked, options.lang)) {
        options.onStatus("unavailable"); release(); return false;
      }
      // Re-check ownership after the asynchronous pack query, immediately before acquiring the capture route.
      const handoff = microphoneHandoffState();
      if (handoff.captures || handoff.unconfirmed) { options.onStatus("unavailable"); release(); return false; }
      rec = checked;
      const own = lease = captureAudio(undefined, { requireEnd: true, onUncertain: () => options.onStatus("waiting") });
      // No onend at all (iPhone): the bounded strict release ends the turn instead.
      void own.released.then(() => {
        if (ended || lease !== own) return;
        ended = true;
        lastWords = undefined;
        clearTimeout(quiet);
        detachWords();
        if (rec) rec.onend = null;
        options.onStatus("ended");
        release();
        rec = null; lease = undefined;
      });
      rec.onend = () => {
        if (ended) return;
        ended = true;
        lastWords = undefined;
        clearTimeout(quiet);
        detachWords();
        rec!.onend = null;
        lease!.ended();
        options.onStatus("ended");
        release();
        rec = null; lease = undefined;
      };
      rec.onstart = () => { if (!cancelled && !ended) { options.onStatus("listening"); armQuiet(); } };
      rec.onspeechstart = rec.onspeechend = armQuiet;
      rec.onresult = (event) => {
        if (cancelled || ended) return;
        if (rec?.processLocally !== true || rec.lang !== options.lang) { options.onStatus("unavailable"); stop(); return; }
        let candidates = [""];
        for (const result of Array.from(event.results).slice(0, 32)) {
          const parts = Array.from(result).slice(0, 5).map((alternative) => alternative.transcript.slice(0, 2000));
          candidates = candidates.flatMap((prefix) => parts.map((part) => `${prefix} ${part}`.trim().slice(0, 2000))).slice(0, 8);
        }
        // Repeated unchanged interim events do not turn ten quiet seconds into an endless capture.
        let signature = 2166136261;
        for (const char of candidates.join("\n")) signature = Math.imul(signature ^ char.charCodeAt(0), 16777619) >>> 0;
        if (candidates.some((text) => text.trim()) && signature !== lastWords) { lastWords = signature; armQuiet(); }
        options.onWords(candidates);
      };
      rec.onerror = () => { if (!ended && !cancelled) { options.onStatus("unavailable"); stop(); } };
      options.onStatus("starting"); armQuiet();
      try {
        // No start is reachable without the exact local setting's successful readback.
        if (rec.processLocally !== true || rec.lang !== options.lang) { stop(); return false; }
        rec.start(); return true;
      } catch { options.onStatus("unavailable"); stop(); return false; }
    },
    stop,
  };
}
/** Must be called from a user gesture. Downloads the browser's English language pack (free, one time). */
export async function installLocal(): Promise<boolean> {
  if (!supportsOnDeviceRecognition() || typeof SPEECH_REC.install !== "function") return false;
  try {
    return !!(await SPEECH_REC.install({ langs: ["en-US"], processLocally: true }));
  } catch { return false; }
}

let localState: LocalAvailability | null = null;
export async function refreshLocalState() { localState = await localAvailability(); return localState; }
/** A browser that refused the contextual word list once keeps refusing it: don't ask again on every answer. */
let phrasesRefused = false;

const MAX_CANDIDATES = 8;
/** "not", "no", "never", "don't"…: a reading without the learner's negation is never preferred. */
export const hasNegation = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").split(/[^a-z']+/).some((w) => NEGATION_TOKENS.has(w) || w === "cannot" || w.endsWith("n't"));
const MAX_ALTERNATIVES = 5;

/** Android sometimes appends a growing whole hypothesis as another result slot. Only a strict,
 * multiword extension counts: repeated words or a repetition inside one transcript remain verbatim. */
const transcriptWords = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu) ?? [];
const extendsTranscript = (before: string, after: string) => {
  const a = transcriptWords(before), b = transcriptWords(after);
  return a.length >= 2 && b.length > a.length && a.every((word, i) => word === b[i]);
};

export function createSpeechAttempt(opt: SpeechOptions) {
  const clock: Clock = opt.clock ?? {
    now: () => Date.now(),
    setTimeout: (callback, delay) => setTimeout(callback, delay),
    clearTimeout: (timer) => clearTimeout(timer),
  };
  const createRecognition = opt.createRecognition ?? (() => new SPEECH_REC() as SpeechRecognizer);
  const timing = { ...SPEECH_TIMING, ...opt.timing };
  let rec: SpeechRecognizer | null = null;
  let capture: ReturnType<typeof captureAudio> | null = null;
  let recognitionTrace: (ReturnType<typeof createRecognitionDiagnostics> & { ended(): void; observeLate(): void }) | null = null;
  let running = false;
  let disposed = false;
  let generation = 0;
  let finalCandidates: string[] = [""];
  let interimCandidates: string[] = [""];
  let pendingInterim = false;
  /** Everything heard so far in this attempt, as the recogniser heard it (all its pieces, the newest last): what the
   *  live line shows while listening. The ranked candidates above are for the answer; a restart among them must not
   *  make the live line drop the words before it (owner, 27 Nov 2026: "¿y usted?" without "bien, gracias"). */
  let heardAll = "";
  let hasSpeech = false;
  let speaking = false;
  let startedAt: number | null = null;
  let lastActivity = 0;
  let emptyRestarts = 0;
  let transientRecoveries = 0;
  const lang = opt.lang ?? "en-US";
  let useLocal = lang === "en-US" && !!opt.preferLocal && localState === "available";
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  let stableTimer: ReturnType<typeof setTimeout> | undefined;
  /** the recogniser's own best guess has a negation: readings that drop it rank last */
  let topNegated = false;
  let restartTimer: ReturnType<typeof setTimeout> | undefined;
  let startupTimer: ReturnType<typeof setTimeout> | undefined;
  let snapshot: SpeechSnapshot = { status: "idle", heard: "" };
  let continuingHypothesis = false;

  // The grammar is asked about the same few texts again and again while results arrive: remember its verdicts.
  const verdicts = new Map<string, Verdict>();
  const verdict = (text: string): Verdict => {
    const t = text.trim();
    if (!t) return "none";
    let v = verdicts.get(t);
    if (!v) { v = opt.evaluate(t); verdicts.set(t, v); }
    return v;
  };
  /** an answer the grammar understands as it is ("open" ones may still grow) */
  const understood = (v: Verdict) => v === "complete" || v === "open";
  const rank = (text: string) => {
    if (topNegated && !hasNegation(text)) return -1;
    const v = verdict(text);
    return understood(v) ? 2 : v === "prefix" ? 1 : 0;
  };

  const update = (s: Partial<SpeechSnapshot>) => {
    snapshot = { ...snapshot, ...s, local: useLocal };
    if (!disposed) opt.onUpdate(snapshot);
  };
  const heard = () => (pendingInterim ? interimCandidates[0] : finalCandidates[0]) ?? "";
  const shown = () => heardAll || heard();
  const clearTimers = () => {
    for (const t of [idleTimer, restartTimer, startupTimer, stableTimer]) if (t !== undefined) clock.clearTimeout(t);
    idleTimer = restartTimer = startupTimer = stableTimer = undefined;
  };
  const release = (reason?: string) => {
    const r = rec; rec = null;
    const lease = capture; capture = null;
    const trace = recognitionTrace; recognitionTrace = null;
    if (!r) return;
    r.onresult = null;
    if (!reason) {
      r.onend = null;
      return;
    }
    r.onend = () => {
      trace?.ended();
      r.onend = null;
      lease?.ended();
    };
    lease?.stopping();
    trace?.event("abort", { reason });
    trace?.observeLate();
    try { r.abort(); } catch (error) { lease?.failed(error); }
  };
  const stopRunning = (reason: string) => { generation++; running = false; speaking = false; clearTimers(); release(reason); };

  /** Each new piece of speech (all of the recogniser's alternatives for it) continues every candidate so far. A
   *  learner may also restart from the beginning ("I… I'd like a latte"): only a piece the grammar can use on its
   *  own starts a new candidate, so an arbitrary tail is never salvaged and a negation is never dropped. */
  /** Restarts outranked by the whole answer they would cut short (combine), for the hand-over's own ranking. */
  const demoted = new Map<string, number>();
  const combine = (previous: string[], parts: string[], cumulative = false) => {
    const out: string[] = [];
    // after a negation, nothing restarts: "I don't want… oat milk" must never become "oat milk"
    const restartable = previous.some((p) => p) && !previous.some(hasNegation);
    /** A restart (the last piece on its own) and the rank of the whole answer it would replace. */
    const restarts = new Map<string, number>();
    const wholes = new Set<string>();
    for (const part of parts) {
      for (const prefix of previous) { const whole = cumulative && extendsTranscript(prefix, part) ? part : `${prefix} ${part}`.trim(); out.push(whole); wholes.add(whole); }
      if (restartable && rank(part) > 0) {
        out.push(part);
        restarts.set(part, Math.max(restarts.get(part) ?? -1, ...previous.map((prefix) => rank(`${prefix} ${part}`.trim()))));
      }
    }
    const unique = [...new Set(out)].filter((t) => t.length <= 2_000);
    // A restart wins only over words the grammar can't use at all ("um… I'd like a latte"): when the whole answer is
    // understood or a valid beginning, it is the answer, not just its last piece ("bien, gracias… ¿y usted?"; owner,
    // 27 Nov 2026).
    const score = (text: string) => {
      const r = rank(text), whole = wholes.has(text) ? undefined : restarts.get(text);
      if (whole === undefined || whole <= 0) return r;
      demoted.set(text, Math.min(r, whole) - 0.5);
      return Math.min(r, whole) - 0.5;
    };
    // a stable sort: within the same verdict, the recogniser's own order (its best guess first) stays
    return unique.map((text, i) => ({ text, i, r: score(text) })).sort((a, b) => b.r - a.r || a.i - b.i).slice(0, MAX_CANDIDATES).map((x) => x.text);
  };

  const commit = (reason = "answer settled") => {
    if (!running || disposed) return;
    const cands = pendingInterim ? interimCandidates : finalCandidates;
    const all = [...new Set([...cands, ...finalCandidates, ...interimCandidates].map((t) => t.trim()).filter(Boolean))];
    const score = (text: string) => demoted.get(text) ?? rank(text);
    all.sort((a, b) => score(b) - score(a));
    const best = all[0] ?? "";
    stopRunning(reason);
    if (!best) { update({ status: "nothing", heard: "" }); return; }
    update({ status: "idle", heard: best });
    if (!disposed) opt.onCommit(best, all.slice(1));
  };

  const scheduleIdle = () => {
    if (idleTimer !== undefined) clock.clearTimeout(idleTimer);
    idleTimer = undefined;
    if (!running || startedAt === null) return;
    const now = clock.now();
    const totalRemaining = SPEECH_TIMING.session - (now - startedAt);
    if (totalRemaining <= 0) { commit("attempt deadline"); return; }
    const best = heard();
    const v = hasSpeech && best ? verdict(best) : null;
    const allowance = !v ? SPEECH_TIMING.firstWord
      : v === "complete" && !pendingInterim ? timing.finishedAnswer
      : v === "open" && !pendingInterim ? SPEECH_TIMING.openAnswer
      : v === "prefix" ? SPEECH_TIMING.betweenWords
      : understood(v) ? SPEECH_TIMING.betweenWords // a complete reading with words still coming
      : timing.unclear;
    const silenceRemaining = allowance - (now - lastActivity);
    if (!speaking && silenceRemaining <= 0) {
      if (!hasSpeech || !best) { stopRunning("no speech before deadline"); update({ status: "nothing", heard: "" }); return; }
      commit(); return;
    }
    idleTimer = clock.setTimeout(scheduleIdle, Math.max(1, Math.min(totalRemaining, speaking ? 1_000 : silenceRemaining)));
  };
  const activity = () => { hasSpeech = true; lastActivity = clock.now(); emptyRestarts = 0; scheduleIdle(); };
  const cancelStable = () => { if (stableTimer !== undefined) clock.clearTimeout(stableTimer); stableTimer = undefined; };

  const failService = (error: string) => {
    stopRunning(`recogniser error: ${error}`);
    update({ status: error === "not-allowed" || error === "service-not-allowed" ? "denied" : "error", error });
  };
  const reconnectSoon = (run: number) => {
    restartTimer = clock.setTimeout(() => { if (running && run === generation) connect(); }, 50);
  };

  const connect = () => {
    if (!running || disposed) return;
    const run = generation;
    // A native abort only requests shutdown. A new start can fail while the previous service still owns capture.
    if (microphoneHandoffState().captures) {
      void waitForCaptureRelease().then(() => { if (run === generation) connect(); });
      return;
    }
    let r: SpeechRecognizer;
    try { r = createRecognition(); } catch { failService("unavailable"); return; }
    rec = r;
    const trace = createRecognitionDiagnostics(opt.source ?? "speech");
    let lateTimer: ReturnType<typeof setTimeout> | undefined;
    const clearAudioTrace = () => {
      clearTimeout(lateTimer);
      r.onstart = r.onaudiostart = r.onaudioend = r.onspeechstart = r.onspeechend = r.onerror = null;
    };
    const observeLate = () => {
      clearTimeout(lateTimer);
      // Native audioend can follow service end. Observe it without extending GUI/capture ownership.
      r.onstart = () => trace.event("service-start");
      r.onaudiostart = () => trace.event("audiostart");
      r.onaudioend = () => trace.event("audioend");
      r.onspeechstart = () => trace.event("speechstart");
      r.onspeechend = () => trace.event("speechend");
      r.onerror = event => trace.event("error", { error: event.error });
      lateTimer = setTimeout(clearAudioTrace, 4000);
    };
    const ended = () => { trace.event("end"); observeLate(); };
    recognitionTrace = { ...trace, ended, observeLate };
    trace.event("create");
    r.onaudiostart = () => trace.event("audiostart");
    r.onaudioend = () => trace.event("audioend");
    const lease = captureAudio(trace.id);
    capture = lease;
    const current = () => running && !disposed && run === generation && rec === r;
    // Rebuild this session from its base: some mobile recognisers replace or shrink earlier result slots, even
    // ones already marked final.
    const sessionBase = finalCandidates.slice();
    const heardBefore = heardAll;
    const extendBase = continuingHypothesis;
    continuingHypothesis = false;
    let previousResults = "";
    let utterance = 0;
    let utteranceEnded = false;
    const resultSlots: ({ utterance: number; final: boolean; words: string } | undefined)[] = [];
    const preserveSession = () => {
      continuingHypothesis = pendingInterim || !utteranceEnded;
      if (pendingInterim) { finalCandidates = interimCandidates.slice(); pendingInterim = false; }
      cancelStable();
    };
    pendingInterim = false;
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = MAX_ALTERNATIVES;
    if (useLocal) { try { r.processLocally = true; } catch { useLocal = false; } }
    // The contextual word list only helps the on-device recogniser.
    if (useLocal && !phrasesRefused && opt.phrases?.length && typeof (globalThis as any).SpeechRecognitionPhrase === "function") {
      try { r.phrases = opt.phrases.slice(0, 60).map((p) => new (globalThis as any).SpeechRecognitionPhrase(p, 3.0)); } catch { phrasesRefused = true; }
    }
    r.onstart = () => {
      trace.event("service-start");
      if (!current()) return;
      if (startupTimer !== undefined) { clock.clearTimeout(startupTimer); startupTimer = undefined; }
      if (startedAt === null) { startedAt = clock.now(); lastActivity = startedAt; }
      update({ status: "listening", heard: shown() });
      scheduleIdle();
    };
    r.onspeechstart = () => { trace.event("speechstart"); if (!current()) return; utterance++; utteranceEnded = false; speaking = true; cancelStable(); activity(); };
    r.onspeechend = () => { trace.event("speechend"); if (!current()) return; utteranceEnded = true; speaking = false; lastActivity = clock.now(); scheduleIdle(); };
    r.onresult = (ev) => {
      if (!current()) return;
      // Actual results establish service activity even if Safari omitted onstart, or resumed
      // after a no-speech error. An older startup/missing-end watchdog must not abort them.
      if (startupTimer !== undefined) { clock.clearTimeout(startupTimer); startupTimer = undefined; }
      const results = Array.from(ev.results);
      const finalSlots = results.filter(result => result.isFinal).length;
      trace.event("result", { resultIndex: ev.resultIndex ?? 0, resultSlots: results.length, finalSlots, interimSlots: results.length - finalSlots });
      const signature = JSON.stringify(results.map((res) => ({ f: res.isFinal, t: Array.from(res).slice(0, MAX_ALTERNATIVES).map((a) => (a.transcript || "").trim()) })));
      const changed = signature !== previousResults;
      previousResults = signature;
      if (changed) cancelStable();
      // the recogniser's best guess: its first alternative for each piece
      const heardNow = results.map((res) => (res[0]?.transcript || "").trim()).filter(Boolean).join(" ");
      topNegated = hasNegation(`${sessionBase[0] ?? ""} ${heardNow}`);
      let finals = sessionBase.slice();
      let interims = finals;
      let interimText = "";
      let hasFinal = false;
      const pieces: { parts: string[]; final: boolean; utterance: number }[] = [];
      resultSlots.length = results.length;
      for (const [i, res] of results.entries()) {
        const parts = Array.from(res).slice(0, MAX_ALTERNATIVES).map((a) => (a.transcript || "").trim()).filter(Boolean);
        if (!parts.length) { delete resultSlots[i]; continue; }
        const words = transcriptWords(parts[0]).join(" ");
        const slot = resultSlots[i];
        // Reused provisional slots follow new speech; unchanged late finalization keeps its original owner.
        const owner = slot && (slot.final || slot.words === words) ? slot.utterance : utterance;
        resultSlots[i] = { utterance: owner, final: res.isFinal, words };
        const piece = { parts, final: res.isFinal, utterance: owner };
        const previous = pieces[pieces.length - 1];
        // Rebuild all slots, including rewritten/shrunken lists; resultIndex alone is not reliable on mobile.
        // An explicit new speech boundary keeps intentional phrase repetitions as separate pieces.
        if (previous && previous.utterance === piece.utterance && extendsTranscript(previous.parts[0], parts[0])) pieces[pieces.length - 1] = piece;
        else pieces.push(piece);
      }
      for (const [i, piece] of pieces.entries()) {
        if (piece.final) { finals = combine(finals, piece.parts, extendBase && i === 0); interims = finals; hasFinal = true; }
        else { interims = combine(interims, piece.parts, extendBase && i === 0); interimText += ` ${piece.parts[0]}`; }
      }
      finalCandidates = finals.length ? finals : [""];
      interimCandidates = interims.length ? interims : [""];
      const said = pieces.map((piece) => piece.parts[0]).join(" ");
      heardAll = said && extendBase && extendsTranscript(heardBefore, said) ? said : [heardBefore, said].filter(Boolean).join(" ");
      pendingInterim = !!interimText.trim();
      if (changed && hasFinal && !pendingInterim) speaking = false;
      if (changed && heardNow) activity();
      if (!current()) return;
      update({ status: "listening", heard: shown() });
      // an understood answer the browser still calls unfinished (Safari in continuous mode never marks results
      // final): hand it over once it stays the same for a moment (longer for a short one that may grow)
      const interimVerdict = pendingInterim ? verdict(interimCandidates[0] ?? "") : "none";
      if (understood(interimVerdict) && stableTimer === undefined) {
        const wait = interimVerdict === "open" ? SPEECH_TIMING.openAnswer : timing.interimStable;
        stableTimer = clock.setTimeout(() => { stableTimer = undefined; if (current()) commit(); }, wait);
      }
    };
    r.onerror = (e) => {
      const err = e?.error || "error";
      trace.event("error", { error: err });
      if (!current()) return;
      const interrupted = err === "aborted" || (err === "audio-capture" && !hasSpeech);
      if (err === "no-speech" || (interrupted && transientRecoveries++ < 1)) {
        // Normal silence is not a wrong answer: onend resumes the same attempt. Some browsers omit onend after an
        // error, so don't leave a live mic showing.
        speaking = false;
        scheduleIdle();
        if (current()) {
          update({ status: "reconnecting", heard: shown() });
          if (startupTimer !== undefined) clock.clearTimeout(startupTimer);
          startupTimer = clock.setTimeout(() => {
            if (!current()) return;
            preserveSession();
            // This is a missing-end watchdog, not an actual onend from the browser.
            release(`missing onend after ${err}`); reconnectSoon(run);
          }, 2_000);
        }
        return;
      }
      if (err === "phrases-not-supported") { phrasesRefused = true; preserveSession(); release(err); reconnectSoon(run); return; }
      if ((err === "language-not-supported" || err === "service-not-allowed") && useLocal) { useLocal = false; preserveSession(); release(err); reconnectSoon(run); return; }
      // a network hiccup after an understood answer: the answer stands
      if ([...finalCandidates, ...(pendingInterim ? interimCandidates : [])].some((t) => t.trim() && understood(verdict(t)))) { commit(); return; }
      failService(err);
    };
    r.onend = () => {
      ended();
      lease.ended();
      if (!current()) return;
      speaking = false;
      // words the browser hadn't finalised yet stay with the answer through its restart
      preserveSession();
      release();
      if (startupTimer !== undefined) { clock.clearTimeout(startupTimer); startupTimer = undefined; }
      scheduleIdle();
      if (!running) return;
      // Bound restarts on browsers that end instantly or can't stay connected.
      if (++emptyRestarts > 5) { commit(); return; }
      update({ status: "reconnecting", heard: shown() });
      restartTimer = clock.setTimeout(() => { if (running && run === generation) connect(); }, Math.min(250 * 2 ** (emptyRestarts - 1), 2_000));
    };
    startupTimer = clock.setTimeout(() => { if (current()) failService("timeout"); }, SPEECH_TIMING.startup);
    try { trace.event("start"); r.start(); } catch { if (current()) failService("start"); }
  };

  return {
    start() {
      if (disposed || running) return;
      stopRunning("reset");
      // Every explicit try is a new answer; only the browser's own restarts inside an attempt keep its words.
      finalCandidates = [""]; interimCandidates = [""]; heardAll = ""; demoted.clear();
      pendingInterim = false; hasSpeech = false; speaking = false; topNegated = false;
      // The attempt's deadline includes a recognizer that never sends onstart. Repeated
      // no-speech/missing-end recovery must not keep the UI reconnecting forever.
      startedAt = clock.now(); lastActivity = startedAt; emptyRestarts = 0; transientRecoveries = 0;
      continuingHypothesis = false;
      verdicts.clear();
      running = true;
      update({ status: "starting", heard: "" });
      connect();
    },
    /** Stop listening and use what was heard so far (if anything). */
    finish() { if (running) commit("finish requested"); },
    stop(reason = "stop requested") { stopRunning(reason); update({ status: "idle", heard: "" }); },
    dispose(reason = "disposed by caller") { disposed = true; stopRunning(reason); },
    get running() { return running; },
  };
}

/** Tests: forget a browser's refusal of the word list, and pretend the device has (or lacks) the language pack. */
export function resetSpeechForTests(local: LocalAvailability | null = null) { phrasesRefused = false; localState = local; }
