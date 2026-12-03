import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { audioDir } from "../src/content/voices";
import { EDITION } from "../src/edition";
import { audioKey } from "../src/audio-key";
import { audioDiagnosticsCount, audioDiagnosticsReport } from "../src/convo/audioDiagnostics";
import { AudioSystem, audio } from "../src/game/audio";
import { preloadGateRun, startCue } from "../src/game/road/gateAudio";
import { CHOOSE_WINDOW, GatePacer } from "../src/game/road/pacer";
import type { GateAnswer } from "../src/game/road/review";
import type { Phrase, Prompt } from "../src/game/road/words";

const folder = audioDir();
const course = EDITION.id === "es" ? (EDITION.helper === "lt" ? "spanish-master" : "spanish-master-en") : "fluent-steps";
const remote = `https://audio.dvikalbesdainos.lt/${course}/game/${folder}`;

const phrase: Phrase = { id: "slow", p: "Ar toli?", f: "Is it far?", topic: "way", src: "",
  words: ["Is", "it", "far?"], t: [[0, .1], [.1, .2], [.2, .5]], pClip: "slow.mp3", fClip: "answer.mp3" };
const prompt: Prompt = { phrase, word: { en: phrase.f, lt: phrase.p, situation: "" }, options: [phrase.f], right: 0 };

let context: FakeContext | undefined;
const sourceStart = vi.fn();
const decode = vi.fn(async (bytes: ArrayBuffer) => {
  if (context?.state !== "running") throw new Error("Decoding before the first gesture");
  return { duration: .5, length: 22050, numberOfChannels: 1, id: new Uint8Array(bytes)[0] };
});
const fetcher = vi.fn<typeof fetch>();

class FakeContext extends EventTarget {
  state = "suspended";
  currentTime = 0;
  sampleRate = 44100;
  destination = {};
  source?: ReturnType<FakeContext["createBufferSource"]>;
  constructor() { super(); context = this; }
  resume = vi.fn(async () => { this.state = "running"; this.dispatchEvent(new Event("statechange")); });
  createBufferSource() {
    const source = { buffer: null as Awaited<ReturnType<typeof decode>> | null, playbackRate: { value: 1 },
      onended: null as (() => void) | null, start: () => sourceStart(source.buffer?.id), stop() {}, connect() {}, disconnect() {} };
    this.source = source;
    return source;
  }
  createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} }; }
  decodeAudioData = decode;
  finish() { this.currentTime += .5; this.source?.onended?.(); }
}

function mp3(id: number) { return new Response(new Uint8Array([id]), { headers: { "content-type": "audio/mpeg" } }); }
async function advance(ms: number, step?: (dt: number) => void) {
  for (let passed = 0; passed < ms; passed += 50) {
    await vi.advanceTimersByTimeAsync(50);
    step?.(.05);
  }
}

let gateAudio: AudioSystem;
let diagnosticBaseline: number;
function events(event: string) {
  return audioDiagnosticsReport().events.filter(entry => entry.sequence > diagnosticBaseline && entry.event === `gate.${event}`);
}
beforeEach(() => {
  vi.useFakeTimers(); context = undefined; decode.mockClear(); sourceStart.mockClear(); fetcher.mockReset();
  vi.stubGlobal("navigator", { userAgent: "iPhone" });
  vi.stubGlobal("location", { search: "?audioDebug=1" });
  vi.stubGlobal("document", Object.assign(new EventTarget(), { hidden: false }));
  vi.stubGlobal("window", Object.assign(new EventTarget(), { AudioContext: FakeContext }));
  vi.stubGlobal("fetch", fetcher);
  vi.stubGlobal("Audio", class {
    currentTime = 0; paused = true;
    setAttribute() {} removeAttribute() {} load() {} pause() {} play() { return Promise.resolve(); }
  });
  gateAudio = new AudioSystem();
  gateAudio.base = "/gate-test/";
  diagnosticBaseline = audioDiagnosticsCount();
  vi.spyOn(audio, "playGateClip").mockImplementation(gateAudio.playGateClip.bind(gateAudio));
  vi.spyOn(audio, "preloadGateClips").mockImplementation(gateAudio.preloadGateClips.bind(gateAudio));
});
afterEach(() => { gateAudio.stop(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("road and sea gate recordings", () => {
  it("loads bundled gate cues from the app when the other recordings use a separate base", async () => {
    fetcher.mockResolvedValue(mp3(7));
    gateAudio.unlock();
    const cue = gateAudio.playGateClip("bundled/tylos-prasau.mp3", "cue");
    await advance(50);
    expect(cue.status).toBe("playing");
    expect(fetcher.mock.calls.map(([url]) => String(url).split("?")[0]))
      .toEqual([import.meta.env.BASE_URL + folder + "bundled/tylos-prasau.mp3"]);
  });

  it("plays the gate cue and its replay when the ride context is already running", async () => {
    fetcher.mockResolvedValue(mp3(5));
    // The ride can activate the shared AudioContext before the voice gesture handler runs.
    await gateAudio.context()!.resume();
    const first = startCue(prompt);
    await advance(50, dt => first.step(dt));
    expect(sourceStart).toHaveBeenCalledWith(5);
    context!.finish();

    const replay = startCue(prompt);
    await advance(50, dt => replay.step(dt));
    expect(sourceStart.mock.calls).toEqual([[5], [5]]);
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("plays a cue arriving after three seconds and gives the full window after the voice", async () => {
    fetcher.mockImplementation(async () => { await new Promise(resolve => setTimeout(resolve, 3000)); return mp3(1); });
    gateAudio.unlock();
    const cue = startCue(prompt);
    const pacer = new GatePacer(0, 10, cue);
    const advanceGate = (dt: number) => pacer.step(dt, 0);
    await advance(2000, advanceGate);
    expect(cue.end).toBeUndefined();
    await advance(1000, advanceGate);
    expect(sourceStart).toHaveBeenCalledWith(1);
    context!.finish();
    await advance(50, advanceGate);
    expect(cue.end).toBeGreaterThan(3);
    expect(pacer.crossed(pacer.distance)).toBe(false);
    await advance(CHOOSE_WINDOW * 1000, advanceGate);
    expect(pacer.crossed(pacer.distance)).toBe(true);
  });

  it("fetches before the first gesture and shares the download and post-unlock decode with playback", async () => {
    fetcher.mockResolvedValue(mp3(1));
    gateAudio.preloadGateClips([phrase.pClip]);
    await advance(250);
    expect(fetcher).toHaveBeenCalledOnce();
    expect(decode).not.toHaveBeenCalled();
    expect(context).toBeUndefined();
    const cue = startCue(prompt);
    await advance(500, dt => cue.step(dt));
    expect(sourceStart).not.toHaveBeenCalled();
    expect(decode).not.toHaveBeenCalled();
    const unbind = gateAudio.bindGestures();
    document.dispatchEvent(new Event("click"));
    expect(context?.resume).toHaveBeenCalledOnce();
    await advance(50, dt => cue.step(dt));
    expect(decode).toHaveBeenCalledOnce();
    expect(sourceStart).toHaveBeenCalledWith(1);
    expect(fetcher).toHaveBeenCalledOnce();
    unbind();
  });

  it("stops a departed gate and keeps its in-flight preload available for a comeback", async () => {
    fetcher.mockImplementation(async () => { await new Promise(resolve => setTimeout(resolve, 2000)); return mp3(3); });
    gateAudio.unlock();
    gateAudio.preloadGateClips([phrase.pClip]);
    const departed = gateAudio.playGateClip(phrase.pClip, "cue");
    await advance(50);
    departed.stop();
    await advance(2000);
    expect(sourceStart).not.toHaveBeenCalled();
    expect(departed.status).toBe("unavailable");
    const comeback = gateAudio.playGateClip(phrase.pClip, "cue");
    await advance(50);
    expect(comeback.status).toBe("playing");
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("keeps playing reachable gates under 2–4 s latency, 30% first-attempt faults and a dead clip", async () => {
    vi.stubGlobal("navigator", { userAgent: "Android Chrome" });
    const prompts: Prompt[] = Array.from({ length: 10 }, (_, n) => {
      const say = `Gate word ${n}`;
      return { word: { en: say, lt: say, situation: "", clip: { voice: "gate", speed: 1, say, male: false } }, options: [say], right: 0 };
    });
    const ids = prompts.map(({ word }) => audioKey("gate", 1, word.en));
    const requested = new Map<number, number>();
    let inFlight = 0, highWater = 0;
    fetcher.mockImplementation(async url => {
      const id = ids.indexOf(new URL(String(url), "https://test.example").pathname.split("/").at(-1)!.slice(0, -4));
      expect(id).toBeGreaterThanOrEqual(0);
      const attempt = (requested.get(id) ?? 0) + 1;
      requested.set(id, attempt);
      highWater = Math.max(highWater, ++inFlight);
      await new Promise(resolve => setTimeout(resolve, 2000 + 1000 * (id % 3)));
      inFlight--;
      if (id === 4) return new Response(null, { status: 503 });
      if (id === 5 && attempt === 1) return new Response("<html>SPA fallback</html>", { headers: { "content-type": "text/html" } });
      if ([2, 8].includes(id) && attempt === 1) throw new TypeError("connection reset");
      return mp3(id);
    });
    gateAudio.unlock();
    const pick = vi.fn((history: readonly GateAnswer[]) => prompts[history.length]);
    const next = preloadGateRun(pick, prompts[0], prompts.length);
    await advance(50);
    expect([...requested.keys()]).toEqual([0, 1, 2]);

    const history: GateAnswer[] = [];
    for (let i = 0; i < prompts.length; i++) {
      const board = next(history, prompts.length - i)!;
      const cue = startCue(board);
      const pacer = new GatePacer(0, 10, cue);
      const step = (dt: number) => {
        if (sourceStart.mock.lastCall?.[0] === i) context?.finish();
        pacer.step(dt, pacer.distance);
      };
      for (let t = 0; cue.end === undefined && t < 20_000; t += 50) await advance(50, step);
      expect(cue.end).toBe(cue.elapsed);
      expect(pacer.crossed(pacer.distance)).toBe(false);
      await advance(CHOOSE_WINDOW * 1000, dt => pacer.step(dt, pacer.distance));
      expect(pacer.crossed(pacer.distance)).toBe(true);
      history.push({ prompt: board, correct: i !== 4 });
    }
    expect(sourceStart.mock.calls.flat()).toEqual([0, 1, 2, 3, 5, 6, 7, 8, 9]);
    expect(highWater).toBe(3);
    expect(events("skipped").map(({ detail }) => detail.clipId)).toEqual([ids[4]]);
    expect(events("load-network")).toHaveLength(2);
    expect(events("load-non-audio")).toHaveLength(1);
    expect(events("load-http").every(({ detail }) => detail.error === "HTTP-503")).toBe(true);
    expect(events("playing")).toHaveLength(9);
    expect([2, 5, 8].map(id => requested.get(id))).toEqual([2, 2, 2]);
  });

  it("retries a timeout, clears a rejected clip load, and reuses its repair version", async () => {
    const clip = { voice: "gate", speed: 1, say: "Retry me" };
    const key = audioKey(clip.voice, clip.speed, clip.say);
    gateAudio.repairVersions[key] = "repair-version-test";
    fetcher.mockImplementationOnce((_url, init) => new Promise((_, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    })).mockRejectedValue(new TypeError("offline"));
    gateAudio.unlock();
    const first = gateAudio.playGateClip(clip, "cue");
    await advance(6300);
    expect(first.status).toBe("unavailable");
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(events("load-timeout")).toHaveLength(1);
    expect(events("retry")).toHaveLength(2);
    expect(fetcher.mock.calls.every(([url]) => String(url).includes("?v=repair-versi"))).toBe(true);
    fetcher.mockResolvedValue(mp3(6));
    const second = gateAudio.playGateClip(clip, "cue");
    await advance(50);
    expect(second.status).toBe("playing");
    expect(fetcher).toHaveBeenCalledTimes(4);
    context!.finish();
    expect(second.status).toBe("ended");
  });

  it("recovers a missing local edition recording through the documented clip host", async () => {
    if (import.meta.env.VITE_AUDIO_BASE) return;
    gateAudio.base = `${import.meta.env.BASE_URL}${folder}`;
    fetcher.mockResolvedValueOnce(new Response(null, { status: 404 })).mockResolvedValueOnce(mp3(7));
    gateAudio.unlock();
    const clip = gateAudio.playGateClip("ph-missing.mp3", "feedback");
    await advance(300);
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      `${gateAudio.base}ph-missing.mp3`, `${remote}ph-missing.mp3`,
    ]);
    expect(clip.status).toBe("playing");
    expect(events("load-http").map(({ detail }) => detail.error)).toEqual(["HTTP-404"]);
    expect(events("playing").map(({ detail }) => detail.stage)).toEqual(["feedback"]);
  });

  it("forwards the files token to named recordings and their R2 fallback", async () => {
    gateAudio.base = `${import.meta.env.BASE_URL}${folder}`;
    vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ token: "course-token", exp: Date.now() / 1000 + 3600 }) });
    fetcher.mockResolvedValueOnce(new Response("<html>dev fallback</html>", { headers: { "content-type": "text/html" } }))
      .mockResolvedValueOnce(mp3(8));
    gateAudio.unlock();
    const clip = gateAudio.playGateClip("ph-token.mp3", "cue");
    await advance(50);
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      `${gateAudio.base}ph-token.mp3?t=course-token`,
      `${remote}ph-token.mp3?t=course-token`,
    ]);
    expect(clip.status).toBe("playing");
  });

  it.each([401, 403, 404, 410])("fails HTTP %i immediately after fallback and avoids repeated preload requests", async status => {
    gateAudio.base = `${import.meta.env.BASE_URL}${folder}`;
    fetcher.mockImplementation(async url => String(url).includes("good.mp3") ? mp3(9) : new Response(null, { status }));
    // A dev server can serve its HTML shell for the first request.
    fetcher.mockResolvedValueOnce(new Response("<html>dev fallback</html>", { headers: { "content-type": "text/html" } }));
    gateAudio.unlock();
    const missing = gateAudio.playGateClip("missing.mp3", "cue");
    await advance(50);
    expect(missing.status).toBe("unavailable");
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(events("load-http").map(({ detail }) => detail.error)).toEqual([`HTTP-${status}`]);
    gateAudio.preloadGateClips(["missing.mp3"]);
    const repeated = gateAudio.playGateClip("missing.mp3", "cue");
    await advance(50);
    expect(repeated.status).toBe("unavailable");
    expect(fetcher).toHaveBeenCalledTimes(2);
    const next = gateAudio.playGateClip("good.mp3", "cue");
    await advance(50);
    expect(next.status).toBe("playing");
    expect(sourceStart).toHaveBeenCalledWith(9);
  });

  it("retries a refused clip when credentials renew or its short failure status expires", async () => {
    let token = "expired-token";
    vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ token, exp: Date.now() / 1000 + 3600 }) });
    fetcher.mockImplementation(async () => new Response(null, { status: 401 }));
    gateAudio.unlock();
    gateAudio.preloadGateClips(["auth.mp3"]);
    await advance(50);
    expect(fetcher).toHaveBeenCalledOnce();
    token = "renewed-token";
    gateAudio.preloadGateClips(["auth.mp3"]);
    await advance(50);
    expect(fetcher).toHaveBeenCalledTimes(2);
    await advance(30_000);
    fetcher.mockImplementation(async () => mp3(10));
    const recovered = gateAudio.playGateClip("auth.mp3", "cue");
    await advance(50);
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(recovered.status).toBe("playing");
  });

  it("takes the already warmed miss branch and keeps the adaptive picker's comeback", () => {
    const preload = vi.mocked(audio.preloadGateClips).mockImplementation(() => {});
    const alternate = (name: string): Prompt => ({ ...prompt, phrase: { ...phrase, id: name, pClip: `${name}.mp3` } });
    const right = alternate("right"), wrong = alternate("wrong"), third = alternate("third");
    const pick = vi.fn((history: readonly GateAnswer[]) => history.length === 1 ? (history[0].correct ? right : wrong)
      : (history[0].correct ? third : history[0].prompt));
    const next = preloadGateRun(pick, prompt, 6);
    expect(preload.mock.calls[0][0].slice(0, 4)).toEqual([phrase.pClip, "right.mp3", "wrong.mp3", "third.mp3"]);
    const history = [{ prompt, correct: false }];
    expect(next(history, 5)).toBe(wrong);
    expect(next([...history, { prompt: wrong, correct: true }], 4)).toBe(prompt);
    expect(pick.mock.calls.filter(([answers]) => answers.length === 1 && !answers[0].correct)).toHaveLength(1);
  });
});
