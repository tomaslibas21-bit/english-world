// The speech attempt (src/convo/speech.ts) with a simulated recogniser and clock, after the course flashcards' tests
// (fluent-steps tests/speech-attempt.test.mjs). These don't test a real microphone.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONVERSATION_FINISHED_ANSWER_MS, createSpeechAttempt, resetSpeechForTests, SPEECH_TIMING, type SpeechRecognizer, type SpeechSnapshot, type Verdict } from "../src/convo/speech";
import { bestReading } from "../src/convo/readings";
import { SITUATION_BY_ID } from "../src/content/situations";
import { GLOBAL } from "../src/content/global";
import { NPCS } from "../src/content/npcs";
import { Conversation } from "../src/convo/dialogue";

// A tiny grammar: these answers are complete, and any start of one is a valid beginning. "No" is complete too, but
// a longer answer grows from it ("open").
const COMPLETE = ["i'd like a latte", "i'd like a latte please", "a latte please", "yes", "large", "i want to go there", "oat milk",
  "no it was a direct flight"];
const OPEN = ["no"];
const norm = (t: string) => t.toLowerCase().replace(/[^a-z' ]/g, "").replace(/\s+/g, " ").trim();
function evaluate(text: string): Verdict {
  const t = norm(text);
  if (OPEN.includes(t)) return "open";
  if (COMPLETE.includes(t)) return "complete";
  return COMPLETE.some((c) => c.startsWith(t + " ")) ? "prefix" : "none";
}

class FakeRec implements SpeechRecognizer {
  lang = ""; continuous = false; interimResults = false; maxAlternatives = 1;
  processLocally?: boolean; phrases?: unknown;
  onstart: (() => void) | null = null;
  onresult: ((e: any) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  onspeechstart: (() => void) | null = null;
  onspeechend: (() => void) | null = null;
  aborted = false;
  delayAbortEnd = false;
  constructor(private list: FakeRec[]) {}
  start() { this.list.push(this); }
  abort() { this.aborted = true; if (!this.delayAbortEnd) this.end(); }
  emitStart() { this.onstart?.(); }
  speech() { this.onspeechstart?.(); }
  silence() { this.onspeechend?.(); }
  results(rs: { final: boolean; alts: string[] }[], resultIndex = 0) {
    this.onresult?.({ resultIndex, results: rs.map((r) => Object.assign(r.alts.map((transcript) => ({ transcript })), { isFinal: r.final })) });
  }
  error(error: string) { this.onerror?.({ error }); }
  end() { this.onend?.(); }
}

const cleanup: (() => void)[] = [];

function harness(opts: { preferLocal?: boolean; phrases?: string[]; evaluate?: (text: string) => Verdict; serviceStarted?: boolean; timing?: { finishedAnswer?: number } } = {}) {
  let now = 0, id = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  const clock = {
    now: () => now,
    setTimeout: (fn: () => void, delay: number) => { const t = ++id; timers.set(t, { at: now + delay, fn }); return t as any; },
    clearTimeout: (t: any) => { timers.delete(t); },
  };
  const advance = (ms: number) => {
    const until = now + ms;
    for (let guard = 0; guard < 2_000; guard++) {
      const next = [...timers.entries()].filter(([, t]) => t.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      timers.delete(next[0]);
      now = next[1].at;
      next[1].fn();
    }
    now = until;
  };
  const recs: FakeRec[] = [];
  const updates: SpeechSnapshot[] = [];
  const commits: { text: string; alts: string[] }[] = [];
  const attempt = createSpeechAttempt({
    evaluate,
    onUpdate: (s) => updates.push(s),
    onCommit: (text, alts) => commits.push({ text, alts }),
    createRecognition: () => new FakeRec(recs),
    clock,
    ...opts,
  });
  cleanup.push(() => { attempt.dispose(); for (const recogniser of recs) recogniser.end(); });
  attempt.start();
  const rec = () => recs[recs.length - 1];
  if (opts.serviceStarted !== false) rec().emitStart();
  const status = () => updates[updates.length - 1]?.status;
  return { attempt, advance, rec, recs, updates, commits, status };
}

beforeEach(() => resetSpeechForTests());
afterEach(() => { for (const dispose of cleanup.splice(0)) dispose(); });

describe("speech attempt", () => {
  it("submits a complete final conversation reading within one second while an unfinished one can continue", () => {
    const timing = { finishedAnswer: CONVERSATION_FINISHED_ANSWER_MS };
    const h = harness({ timing });
    h.rec().results([{ final: true, alts: ["I'd like a"] }]);
    h.advance(2000);
    expect(h.commits).toHaveLength(0);
    h.rec().results([{ final: true, alts: ["I'd like a latte"] }]);
    h.advance(849);
    expect(h.commits).toHaveLength(0);
    h.advance(1);
    expect(h.commits[0]?.text).toBe("I'd like a latte");
  });

  it("waits for an aborted recogniser's onend before starting a replacement", async () => {
    const h = harness();
    const first = h.rec();
    first.delayAbortEnd = true;
    h.attempt.stop();
    h.attempt.start();
    expect(h.recs).toHaveLength(1);
    expect(h.status()).toBe("starting");
    first.end();
    await vi.waitFor(() => expect(h.recs).toHaveLength(2));
  });

  it.each([false, true])("accepts a complete current size answer promptly (final=%s)", final => {
    const conv = new Conversation(SITUATION_BY_ID["s72-cafe"], { global: GLOBAL, npcs: NPCS, player: { name: "Tomas", surname: "", gender: "m" }, visits: 0, seed: 3 });
    conv.start();
    conv.input("A latte please.");
    expect(conv.expectedIntents()).toContain("size_ans");
    expect(conv.nlu.probe("Large please", conv.expectedIntents())).toBe("complete");
    expect(conv.nlu.probe("Large", conv.expectedIntents())).toBe("open");
    const h = harness({ evaluate: text => conv.nlu.probe(text, conv.expectedIntents()) });
    h.rec().speech();
    h.rec().results([{ final, alts: ["Large please"] }]);
    if (final) h.rec().silence();
    const wait = final ? SPEECH_TIMING.finishedAnswer : SPEECH_TIMING.interimStable;
    h.advance(wait - 1);
    expect(h.commits).toHaveLength(0);
    h.advance(1);
    expect(h.commits[0].text).toBe("Large please");
    const out = conv.input(h.commits[0].text);
    expect(out.parse?.segments.map(s => s.intent)).toContain("size_ans");
    expect(out.lines.map(l => l.lineId)).not.toContain("ask_size");
  });

  it.each([false, true])("waits for a café Yes to grow into its intended order (final=%s)", final => {
    const conv = new Conversation(SITUATION_BY_ID["s72-cafe"], { global: GLOBAL, npcs: NPCS, player: { name: "Tomas", surname: "", gender: "m" }, visits: 0, seed: 3 });
    conv.start();
    expect(conv.nlu.probe("Yes", conv.expectedIntents())).toBe("open");
    expect(conv.nlu.probe("Large please", conv.expectedIntents())).toBe("open");
    const h = harness({ evaluate: text => conv.nlu.probe(text, conv.expectedIntents()) });
    h.rec().speech();
    h.rec().results([{ final, alts: ["Yes"] }]);
    if (final) h.rec().silence();
    h.advance(SPEECH_TIMING.openAnswer - 100);
    expect(h.commits).toHaveLength(0);
    h.rec().speech();
    h.rec().results([{ final, alts: ["Yes", "yeah"] }, { final, alts: ["I'd like a latte please"] }], 1);
    if (final) h.rec().silence();
    h.advance((final ? SPEECH_TIMING.finishedAnswer : SPEECH_TIMING.interimStable) + 1);
    expect(h.commits[0].text).toBe("Yes I'd like a latte please");
    const out = conv.input(h.commits[0].text);
    expect(out.parse?.segments.map(s => s.intent)).toEqual(["order"]);
    expect(out.lines.map(l => l.lineId)).toContain("ask_size");
  });

  it("bounds repeated no-speech errors without service-start or service-end and allows a fresh retry", () => {
    const h = harness({ serviceStarted: false });
    const stale = h.rec().onresult;
    for (let i = 0; i < 12 && h.attempt.running; i++) {
      h.rec().error("no-speech");
      h.advance(2100);
    }
    expect(h.attempt.running).toBe(false);
    expect(h.status()).toBe("nothing");
    expect(h.commits).toHaveLength(0);
    const previous = h.recs.length;
    h.attempt.start();
    expect(h.recs.length).toBe(previous + 1);
    h.rec().emitStart();
    stale?.({ results: [Object.assign([{ transcript: "stale answer" }], { isFinal: true })] });
    h.rec().results([{ final: true, alts: ["Large"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 1);
    expect(h.commits).toEqual([{ text: "Large", alts: [] }]);
  });

  it("recovers from a service-start timeout with a new recognizer, without reloading", () => {
    const h = harness({ serviceStarted: false });
    const first = h.rec();
    const lateStart = first.onstart;
    h.advance(SPEECH_TIMING.startup + 1);
    expect(h.status()).toBe("error");
    expect(h.attempt.running).toBe(false);
    expect(first.aborted).toBe(true);
    h.attempt.start();
    expect(h.rec()).not.toBe(first);
    lateStart?.();
    expect(h.status()).toBe("starting");
    h.rec().emitStart();
    h.rec().results([{ final: true, alts: ["Large"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 1);
    expect(h.commits).toEqual([{ text: "Large", alts: [] }]);
  });

  it("keeps real recognition results when Safari omits the service-start event", () => {
    const h = harness({ serviceStarted: false });
    h.advance(5000);
    h.rec().results([{ final: false, alts: ["I'd like a"] }]);
    h.advance(SPEECH_TIMING.startup - 5000 + 1);
    expect(h.attempt.running).toBe(true);
    expect(h.status()).toBe("listening");
    h.rec().results([{ final: false, alts: ["I'd like a latte"] }]);
    h.advance(SPEECH_TIMING.interimStable + 1);
    expect(h.commits).toEqual([{ text: "I'd like a latte", alts: [] }]);
  });

  it("cancels a missing-end recovery watchdog when the recognizer produces words again", () => {
    const h = harness();
    h.rec().error("no-speech");
    h.advance(1000);
    h.rec().results([{ final: false, alts: ["I'd like a"] }]);
    h.advance(1500);
    expect(h.recs).toHaveLength(1);
    expect(h.status()).toBe("listening");
    h.rec().results([{ final: false, alts: ["I'd like a latte"] }]);
    h.advance(SPEECH_TIMING.interimStable + 1);
    expect(h.commits).toEqual([{ text: "I'd like a latte", alts: [] }]);
  });

  it("keeps a later phrase when an empty interim placeholder is reused after a speech boundary", () => {
    const target = "thank you thank you very much";
    for (const initial of ["", "thank you"]) {
      const h = harness({ evaluate: text => norm(text) === target ? "complete" : target.startsWith(norm(text) + " ") ? "prefix" : "none" });
      h.rec().speech();
      h.rec().results([{ final: true, alts: ["thank you"] }, { final: false, alts: [initial] }]);
      if (initial) h.rec().results([{ final: true, alts: ["thank you"] }, { final: false, alts: [""] }]);
      h.rec().silence();
      h.rec().speech();
      h.rec().results([{ final: true, alts: ["thank you"] }, { final: true, alts: ["thank you very much"] }], 1);
      h.attempt.finish();
      expect(h.commits[0].text).toBe(target);
    }
  });

  it("assigns changed provisional slots to a new utterance", () => {
    const target = "thank you thank you very much";
    const repeated = harness({ evaluate: text => norm(text) === target ? "complete" : target.startsWith(norm(text) + " ") ? "prefix" : "none" });
    repeated.rec().speech();
    repeated.rec().results([{ final: true, alts: ["thank you"] }, { final: false, alts: ["thank you"] }]);
    repeated.rec().silence();
    repeated.rec().speech();
    repeated.rec().results([{ final: true, alts: ["thank you"] }, { final: true, alts: ["thank you very much"] }], 1);
    repeated.attempt.finish();
    expect(repeated.commits[0].text).toBe(target);
  });

  it("keeps late unchanged finalization in its original utterance", () => {
    const late = harness();
    late.rec().speech();
    late.rec().results([{ final: true, alts: ["I'd like a"] }, { final: false, alts: ["I'd like a latte"] }]);
    late.rec().silence();
    late.rec().speech();
    late.rec().results([{ final: true, alts: ["I'd like a"] }, { final: true, alts: ["I'd like a latte"] }, { final: true, alts: ["please"] }], 1);
    late.attempt.finish();
    expect(late.commits[0].text).toBe("I'd like a latte please");
  });

  it("replaces Android's growing cumulative final slots before the café grammar sees them", () => {
    const conv = new Conversation(SITUATION_BY_ID["s72-cafe"], { global: GLOBAL, npcs: NPCS, player: { name: "Tomas", surname: "", gender: "m" }, visits: 0, seed: 3 });
    conv.start();
    const h = harness({ evaluate: text => conv.nlu.probe(text, conv.expectedIntents()) });
    h.rec().speech();
    const partials = ["I'd like a", "I'd like a cappuccino", "I'd like a cappuccino please"];
    partials.forEach((_, i) => h.rec().results(partials.slice(0, i + 1).map(text => ({ final: true, alts: [text] })), i));
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 100);
    expect(h.commits[0].text).toBe("I'd like a cappuccino please");
    const out = conv.input(h.commits[0].text);
    expect(out.parse?.segments.map(segment => segment.intent)).toEqual(["order"]);
    expect(out.lines.map(line => line.lineId)).not.toContain("menu_line");
    expect(out.lines.map(line => line.lineId)).toContain("ask_size");
  });

  it("continues a cumulative whole hypothesis after an automatic recognizer restart", () => {
    const h = harness({ evaluate: text => text.includes("latte") ? "complete" : "prefix" });
    h.rec().speech();
    h.rec().results([{ final: false, alts: ["I'd like a"] }]);
    h.rec().silence();
    h.rec().end();
    h.advance(300);
    h.rec().emitStart();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I'd like a latte please"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 100);
    expect(h.commits[0].text).toBe("I'd like a latte please");
  });

  it("keeps an unfinished cumulative answer through a local-service fallback", () => {
    resetSpeechForTests("available");
    const h = harness({ preferLocal: true, evaluate: text => text.includes("latte") ? "complete" : "prefix" });
    h.rec().speech();
    h.rec().results([{ final: false, alts: ["I'd like a"] }]);
    h.rec().error("language-not-supported");
    h.advance(100);
    h.rec().emitStart();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I'd like a latte please"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 100);
    expect(h.commits[0].text).toBe("I'd like a latte please");
    expect(h.rec().processLocally).toBeUndefined();
  });

  it("does not duplicate rewritten final slots or delay stable results with unchanged events", () => {
    const h = harness();
    h.rec().results([{ final: true, alts: ["I'd like a"] }]);
    const stable = [{ final: false, alts: ["I'd like a latte"] }];
    h.rec().results(stable, 0);
    const late = h.rec().onresult;
    for (let i = 0; i < 4; i++) { h.advance(200); h.rec().results(stable, 0); }
    h.advance(150);
    expect(h.commits).toEqual([{ text: "I'd like a latte", alts: [] }]);
    late?.({ results: [Object.assign([{ transcript: "I'd like a latte please" }], { isFinal: true })] });
    h.attempt.finish();
    h.advance(SPEECH_TIMING.session);
    expect(h.commits).toHaveLength(1);
  });

  it("keeps real repetitions inside a transcript and separate speech boundaries", () => {
    const raw = harness({ evaluate: () => "complete" });
    raw.rec().results([{ final: true, alts: ["very very hot"] }]);
    raw.attempt.finish();
    expect(raw.commits[0].text).toBe("very very hot");
    const words = harness({ evaluate: () => "complete" });
    words.rec().results([{ final: true, alts: ["very"] }, { final: true, alts: ["very hot"] }]);
    words.attempt.finish();
    expect(words.commits[0].text).toBe("very very hot");
    const phrases = harness({ evaluate: () => "complete" });
    phrases.rec().speech();
    phrases.rec().results([{ final: true, alts: ["thank you"] }]);
    phrases.rec().silence();
    phrases.rec().speech();
    phrases.rec().results([{ final: true, alts: ["thank you"] }, { final: true, alts: ["thank you very much"] }], 1);
    phrases.attempt.finish();
    expect(phrases.commits[0].text).toBe("thank you thank you very much");
  });

  it("does not leave an earlier stable-result timer armed when unchanged interim events repeat", () => {
    const h = harness();
    const results = [{ final: false, alts: ["I'd like a latte"] }];
    h.rec().results(results);
    h.advance(200);
    h.rec().results(results);
    h.advance(200);
    h.rec().results(results);
    h.advance(200);
    h.rec().results([{ final: false, alts: ["I'd like a"] }]);
    h.advance(SPEECH_TIMING.interimStable + 100);
    expect(h.commits).toHaveLength(0);
    expect(h.attempt.running).toBe(true);
  });

  it("treats silence as no answer, not a wrong one", () => {
    const h = harness();
    h.advance(SPEECH_TIMING.firstWord - 1_000);
    expect(h.commits).toHaveLength(0);
    expect(h.status()).toBe("listening");
    h.advance(1_500);
    expect(h.commits).toHaveLength(0);
    expect(h.status()).toBe("nothing");
  });

  it("hands over an understood answer after a short silence, not before", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I'd like a latte"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer - 100);
    expect(h.commits).toHaveLength(0);
    h.advance(200);
    expect(h.commits).toEqual([{ text: "I'd like a latte", alts: [] }]);
  });

  it("lets the learner add a word to an understood answer", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I'd like a latte"] }]);
    h.advance(SPEECH_TIMING.finishedAnswer - 400);
    h.rec().results([{ final: true, alts: ["I'd like a latte"] }, { final: false, alts: ["please"] }]);
    h.advance(400);
    expect(h.commits).toHaveLength(0);
    h.rec().results([{ final: true, alts: ["I'd like a latte"] }, { final: true, alts: ["please"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 100);
    expect(h.commits[0].text).toBe("I'd like a latte please");
  });

  it("hands over an understood answer the browser never marks final (Safari), once it stays the same", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: false, alts: ["I'd like a latte"] }]);
    h.advance(SPEECH_TIMING.interimStable - 100);
    expect(h.commits).toHaveLength(0);
    h.advance(200);
    expect(h.commits[0].text).toBe("I'd like a latte");
  });

  // owner, 29 Oct 2026: "Yes" on the way to "Yes, the connection was in New York" was taken at once
  it("gives a short answer that a longer one grows from a longer pause", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["No"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.openAnswer - 100);
    expect(h.commits).toHaveLength(0);
    h.advance(200);
    expect(h.commits).toEqual([{ text: "No", alts: [] }]);
  });

  it("lets the learner finish after a breath: “No… it was a direct flight”", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["No"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 800);
    expect(h.commits).toHaveLength(0);
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["No"] }, { final: true, alts: ["it was a direct flight"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 100);
    expect(h.commits[0].text).toBe("No it was a direct flight");
  });

  it("waits as long for a short answer the browser never marks final (Safari)", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: false, alts: ["No"] }]);
    h.advance(SPEECH_TIMING.openAnswer - 100);
    expect(h.commits).toHaveLength(0);
    h.advance(200);
    expect(h.commits[0].text).toBe("No");
  });

  it("never drops the learner's negation after a pause", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I don't want"] }, { final: true, alts: ["oat milk"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.betweenWords + 1_000);
    expect(h.commits[0].text).toBe("I don't want oat milk");
    expect(h.commits[0].alts).not.toContain("oat milk");
  });

  it("never prefers a guess without the negation the best guess has", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I don't want oat milk", "oat milk"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.betweenWords + 1_000);
    expect(h.commits[0].text).toBe("I don't want oat milk");
  });

  it("keeps words the browser hadn't finalised when it restarts", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: false, alts: ["I'd like a"] }]);
    h.rec().end();
    h.advance(300);
    h.rec().emitStart();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["latte"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 100);
    expect(h.commits[0].text).toBe("I'd like a latte");
  });

  it("keeps an understood answer when the network fails during the last pause", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I'd like a latte"] }]);
    h.rec().silence();
    h.advance(600);
    h.rec().error("network");
    expect(h.commits[0].text).toBe("I'd like a latte");
  });

  it("never ends while the learner is still speaking", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: false, alts: ["blah"] }]);
    h.advance(30_000);
    expect(h.commits).toHaveLength(0);
    h.advance(SPEECH_TIMING.session);
    expect(h.commits).toHaveLength(1); // the whole attempt has a limit
  });

  it("gives an unfinished answer a long pause", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I'd like a"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.betweenWords - 1_000);
    expect(h.commits).toHaveLength(0);
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I'd like a"] }, { final: true, alts: ["latte"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 100);
    expect(h.commits[0].text).toBe("I'd like a latte");
  });

  it("hands over words the grammar can't use after a short pause, so the learner sees what was heard", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["banana telephone"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.unclear - 200);
    expect(h.commits).toHaveLength(0);
    h.advance(400);
    expect(h.commits[0].text).toBe("banana telephone");
  });

  it("takes the recogniser's other guess when only that one is understood", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I'd like a lot of", "I'd like a latte"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 100);
    expect(h.commits[0].text).toBe("I'd like a latte");
    expect(h.commits[0].alts).toContain("I'd like a lot of");
  });

  it("combines the guesses for each piece of the answer", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I like", "I'd like"] }, { final: true, alts: ["a lot of", "a latte"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 100);
    expect(h.commits[0].text).toBe("I'd like a latte");
  });

  it("keeps the words across the browser's own restarts", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I'd like a"] }]);
    h.rec().end();
    expect(h.rec().aborted).toBe(false);
    expect(h.status()).toBe("reconnecting");
    h.advance(300);
    expect(h.recs).toHaveLength(2);
    h.rec().emitStart();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["latte"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 100);
    expect(h.commits[0].text).toBe("I'd like a latte");
  });

  it("shows everything heard so far while listening, and answers with all of it (owner, 27 Nov 2026)", () => {
    // "¿Y usted?" alone is an answer here, and the whole "bien, gracias, ¿y usted?" only the start of a longer one: the
    // live line still shows all of it, and so does the answer, never just the newest piece
    const evaluate = (text: string): Verdict => {
      const t = text.toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
      if (t === "y usted") return "complete";
      return "bien gracias y usted como esta".startsWith(t + " ") ? "prefix" : t === "bien gracias y usted como esta" ? "complete" : "none";
    };
    const h = harness({ evaluate });
    h.rec().speech();
    h.rec().results([{ final: false, alts: ["bien"] }]);
    expect(h.updates.at(-1)?.heard).toBe("bien");
    h.rec().results([{ final: true, alts: ["bien gracias"] }, { final: false, alts: ["y usted"] }]);
    expect(h.updates.at(-1)).toMatchObject({ status: "listening", heard: "bien gracias y usted" });
    h.rec().results([{ final: true, alts: ["bien gracias"] }, { final: true, alts: ["y usted"] }]);
    expect(h.updates.at(-1)).toMatchObject({ status: "listening", heard: "bien gracias y usted" });
    h.rec().silence();
    h.advance(SPEECH_TIMING.session);
    expect(h.commits[0].text).toBe("bien gracias y usted");
  });

  it("keeps the words before a browser restart on the live line", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["I'd like"] }]);
    h.rec().end();
    h.advance(400);
    h.rec().emitStart();
    h.rec().speech();
    h.rec().results([{ final: false, alts: ["a latte"] }]);
    expect(h.updates.at(-1)?.heard).toBe("I'd like a latte");
  });

  it("lets the learner start the answer again in the same breath", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: true, alts: ["um"] }, { final: true, alts: ["I'd like a latte"] }]);
    h.rec().silence();
    h.advance(SPEECH_TIMING.finishedAnswer + 100);
    expect(h.commits[0].text).toBe("I'd like a latte");
  });

  it("gives up on a browser that keeps ending at once", () => {
    const h = harness();
    for (let i = 0; i < 8 && h.attempt.running; i++) { h.rec().end(); h.advance(2_100); h.rec().emitStart(); }
    expect(h.attempt.running).toBe(false);
    expect(h.commits).toHaveLength(0);
    expect(h.status()).toBe("nothing");
  });

  it("reports a blocked microphone", () => {
    const h = harness();
    h.rec().error("not-allowed");
    expect(h.status()).toBe("denied");
    expect(h.attempt.running).toBe(false);
  });

  it("treats the browser's no-speech as silence and listens on", () => {
    const h = harness();
    h.rec().error("no-speech");
    expect(h.status()).toBe("reconnecting");
    h.rec().end();
    h.advance(300);
    expect(h.recs).toHaveLength(2);
    expect(h.attempt.running).toBe(true);
  });

  it("uses what was heard so far when the learner stops it", () => {
    const h = harness();
    h.rec().speech();
    h.rec().results([{ final: false, alts: ["I'd like a lat"] }]);
    h.attempt.finish();
    expect(h.commits[0].text).toBe("I'd like a lat");
  });

  it("uses the server recogniser unless the device is chosen, and the word list only on the device", () => {
    (globalThis as any).SpeechRecognitionPhrase = class { constructor(public phrase: string, public boost: number) {} };
    try {
      const server = harness({ phrases: ["latte"] });
      expect(server.rec().processLocally).toBeUndefined();
      expect(server.rec().phrases).toBeUndefined();
      server.attempt.dispose();

      resetSpeechForTests("available");
      const device = harness({ preferLocal: true, phrases: ["latte"] });
      expect(device.rec().processLocally).toBe(true);
      expect(Array.isArray(device.rec().phrases)).toBe(true);
      // a browser that refuses the list: try again without it, and don't ask again
      device.rec().error("phrases-not-supported");
      device.advance(100);
      expect(device.recs).toHaveLength(2);
      expect(device.rec().phrases).toBeUndefined();
      device.attempt.dispose();
      const again = harness({ preferLocal: true, phrases: ["latte"] });
      expect(again.rec().phrases).toBeUndefined();
    } finally {
      delete (globalThis as any).SpeechRecognitionPhrase;
    }
  });
});

describe("the most useful reading", () => {
  const cafe = () => {
    const sit = SITUATION_BY_ID["s72-cafe"];
    const conv = new Conversation(sit, { global: GLOBAL, npcs: NPCS, player: { name: "Tomas", surname: "", gender: "m" }, visits: 0, seed: 1, memory: {} });
    conv.start();
    return conv;
  };
  it("prefers a reading that names a drink on the menu over an unknown order", () => {
    const conv = cafe();
    const pick = bestReading(conv.nlu, conv.expectedIntents(), "I'd like a lot of", ["I'd like a latte"]);
    expect(pick).toBe("I'd like a latte");
  });
  it("keeps the recogniser's best guess when it is understood", () => {
    const conv = cafe();
    expect(bestReading(conv.nlu, conv.expectedIntents(), "A cappuccino, please", ["A cappuccino, peas"])).toBe("A cappuccino, please");
  });
  it("prefers an understood reading over one that isn't", () => {
    const conv = cafe();
    expect(bestReading(conv.nlu, conv.expectedIntents(), "banana telephone", ["a latte please"])).toBe("a latte please");
  });
});
