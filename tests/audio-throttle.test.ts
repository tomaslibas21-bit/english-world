import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Execute the browser probe from the reviewer script with its module dependencies supplied locally.
const source = readFileSync(new URL("../tools/audio-throttle.mjs", import.meta.url), "utf8");
const probe = source.slice(source.indexOf("async function installVoiceProbe("), source.indexOf("async function run("))
  .replaceAll("import(", "loadModule(");
let now: number;
let clock: { status: string; currentTime: number; stop: () => void };
let windowState: any;

async function install(buffer: boolean) {
  const audio = {
    playFile: (_file: string) => clock,
    ...(buffer ? { playGateClip: (_file: string, _role: string) => clock } : {}),
    play: () => Promise.resolve(false), getState: () => "playing", visualElapsed: () => 0,
  };
  windowState = { __ew: { audio } };
  const loadModule = async (url: string) => {
    if (url.includes("audioDiagnostics")) return {
      audioDiagnosticsReport: () => ({ totalEvents: 0, events: [] }), subscribeAudioDiagnostics: () => () => {},
    };
    if (url.includes("phrasePool")) return { loadPhrasePool: async () => ({ phrases: [{ pClip: "cue.mp3" }] }) };
    return { useRoad: { getState: () => ({}) } };
  };
  const installProbe = new Function("window", "loadModule", "setInterval", "clearInterval", "performance", `return (${probe});`)(
    windowState, loadModule, setInterval, clearInterval, { now: () => now },
  );
  await installProbe({ root: "https://game.example/", game: "road" });
  windowState.__voiceProbe.begin();
  return audio;
}

beforeEach(() => {
  vi.useFakeTimers(); now = 0;
  clock = { status: "loading", currentTime: 0, stop: () => { clock.status = "unavailable"; } };
});
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });

describe("reviewer voice measurements", () => {
  it.each([false, true])("measures an advancing %s buffer voice without depending on gate diagnostics", async buffer => {
    const audio = await install(buffer);
    if (buffer) audio.playGateClip!("cue.mp3", "cue");
    else audio.playFile("cue.mp3");
    clock.status = "playing";
    now = 400;
    await vi.advanceTimersByTimeAsync(20);
    // A scheduled source or a suspended context with no rendered audio is insufficient.
    clock.currentTime = .12;
    now = 520;
    await vi.advanceTimersByTimeAsync(20);
    clock.status = "ended";
    await vi.advanceTimersByTimeAsync(20);
    const { voices } = windowState.__voiceProbe.finish();
    expect(voices).toEqual([{ role: "cue", began: 0, finished: true, delayMs: 400 }]);
  });

  it("records a failed download as failed even when the engine's global state says playing", async () => {
    const audio = await install(false);
    audio.playFile("cue.mp3");
    clock.status = "unavailable";
    await vi.advanceTimersByTimeAsync(20);
    expect(windowState.__voiceProbe.finish().voices).toEqual([{ role: "cue", began: 0, finished: true }]);
  });

  it("keeps the first cue when mode startup precedes the measured throttle", async () => {
    const audio = await install(true);
    audio.playGateClip!("cue.mp3", "cue");
    windowState.__voiceProbe.begin();
    now = 500; clock.status = "playing"; clock.currentTime = .1;
    await vi.advanceTimersByTimeAsync(20);
    expect(windowState.__voiceProbe.finish().voices).toEqual([{ role: "cue", began: 0, finished: false, delayMs: 400 }]);
  });
});
