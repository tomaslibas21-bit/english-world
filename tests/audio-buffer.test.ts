import { CAPTURE_RELEASE_TIMEOUT } from "../src/convo/audioFocus";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Group } from "three";
import { AudioSystem, usesBufferRecordings, IOS_VOICE_BOOST } from "../src/game/audio";
import { CAPTURE_SETTLE_MS, captureAudio } from "../src/convo/audioFocus";
import { audio as gameAudio } from "../src/game/audio";
import { Session } from "../src/game/session";
import { loadSituation } from "../src/content/situations/catalog";
import { DEFAULT_SETTINGS, useStore } from "../src/state/store";
import { audioKey } from "../src/audio-key";
import type { GameCharacter } from "../src/game/characters";
import { VoiceMouth } from "../src/game/talkNatural/mouth";

vi.mock("../src/convo/speech", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/convo/speech")>(),
  speechSupported: () => true,
}));

class PCM {
  numberOfChannels: number; length: number; sampleRate: number; duration: number;
  channels: Float32Array[];
  constructor(channels = 1, length = 44100, rate = 44100) {
    this.numberOfChannels = channels; this.length = length; this.sampleRate = rate; this.duration = length / rate;
    this.channels = Array.from({ length: channels }, () => Float32Array.from({ length }, (_, i) => 0.25 * Math.sin(2 * Math.PI * 180 * i / rate)));
  }
  getChannelData(i: number) { return this.channels[i]; }
}
const param = () => ({
  value: 0, cancelScheduledValues: vi.fn(), setValueAtTime: vi.fn(),
  setTargetAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(),
});
class Context extends EventTarget {
  static initial = "running";
  static resumeWork: (() => Promise<void>) | undefined;
  state = Context.initial; currentTime = 0; sampleRate = 44100; destination = {};
  sources: any[] = []; gains: any[] = [];
  resume = vi.fn(() => Context.resumeWork?.() ?? Promise.resolve().then(() => { this.state = "running"; }));
  close = vi.fn(async () => { this.change("closed"); });
  decodeAudioData = () => Promise.resolve(new PCM());
  private connect = (target: { context?: Context }) => {
    if (target.context && target.context !== this) throw new DOMException("Cross-context connection", "InvalidAccessError");
  };
  createBufferSource() {
    const s = { context: this, buffer: null, playbackRate: param(), start: vi.fn(), stop: vi.fn(), connect: vi.fn(this.connect), disconnect: vi.fn(), onended: null as (() => void) | null };
    this.sources.push(s); return s;
  }
  oscillators: { start: ReturnType<typeof vi.fn> }[] = [];
  createGain() { const g = { context: this, gain: param(), connect: vi.fn(this.connect), disconnect: vi.fn() }; this.gains.push(g); return g; }
  createOscillator() {
    const node = { context: this, start: vi.fn(), stop: vi.fn(), frequency: param(), connect: vi.fn(this.connect), disconnect: vi.fn() };
    this.oscillators.push(node);
    return node;
  }
  createBiquadFilter() { return { context: this, Q: param(), frequency: param(), connect: vi.fn(this.connect), disconnect: vi.fn() }; }
  constructor() { super(); contexts.push(this); }
  change(state: string) { this.state = state; this.dispatchEvent(new Event("statechange")); }
  finish() { const s = this.sources.at(-1); this.currentTime += s.buffer.duration - (s.start.mock.calls[0]?.[1] ?? 0); s.onended?.(); }
  createBuffer(channels: number, length: number, rate: number) {
    const buffer = new PCM(channels, length, rate);
    buffer.channels.forEach(channel => channel.fill(0));
    return buffer;
  }
}
const contexts: Context[] = [];
const voice = "test", lines = ["Pretty good, thanks!", "What can I get you?"];
let audio: AudioSystem, fetcher: ReturnType<typeof vi.fn>, decode: ReturnType<typeof vi.fn>;
let doc: EventTarget & { hidden: boolean }, win: EventTarget;
let html: ReturnType<typeof vi.fn>, synth: ReturnType<typeof vi.fn>;
const tick = () => vi.advanceTimersByTimeAsync(0);
let freshHours = 0;
beforeEach(() => {
  // a fresh hour on the fake clock: no earlier test's microphone release is "recent" (CAPTURE_SETTLE_MS)
  vi.useFakeTimers(); vi.setSystemTime(Date.now() + 3_600_000 * ++freshHours); contexts.length = 0; Context.initial = "running"; Context.resumeWork = undefined;
  vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)", onLine: true, audioSession: { type: "auto" } });
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ token: "private-token", exp: Date.now() / 1000 + 3600 }) });
  doc = Object.assign(new EventTarget(), { hidden: false }); vi.stubGlobal("document", doc);
  decode = vi.fn(async () => new PCM());
  win = Object.assign(new EventTarget(), { AudioContext: Context, OfflineAudioContext: class { decodeAudioData = decode; createBuffer(c: number, n: number, r: number) { return new PCM(c, n, r); } } });
  vi.stubGlobal("window", win);
  html = vi.fn(function () { throw new Error("iOS must not use HTMLAudio"); }); vi.stubGlobal("Audio", html);
  synth = vi.fn(); vi.stubGlobal("speechSynthesis", { getVoices: () => [], speak: synth, cancel: vi.fn() });
  vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
  fetcher = vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "audio/mpeg" } })); vi.stubGlobal("fetch", fetcher);
  audio = new AudioSystem(); audio.ready = true;
  for (const text of lines) audio.manifest[audioKey(voice, 1, text)] = 1;
});
afterEach(() => { audio.stop(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("iOS recorded Web Audio", () => {
  it("warms one shared output for a start tap before mic, respecting the switch and mute", () => {
    try {
      vi.stubEnv("VITE_FIRST_MIC_WARMUP", "0");
      audio.warmFirstMicrophone(0.9);
      expect(contexts).toHaveLength(0);
      vi.stubEnv("VITE_FIRST_MIC_WARMUP", "1");
      audio.warmFirstMicrophone(0);
      expect(contexts).toHaveLength(0);
      audio.unlock();
      audio.warmFirstMicrophone(0.9);
      audio.warmFirstMicrophone(0.9);
      const ctx = contexts[0], source = ctx.sources[0];
      expect(contexts).toHaveLength(1);
      expect(ctx.sources).toHaveLength(1);
      expect(source.buffer.duration).toBeCloseTo(0.12);
      expect(source.buffer.getChannelData(0).every((sample: number) => sample === 0)).toBe(true);
      expect(source.start).toHaveBeenCalledOnce();
      source.onended?.();
      expect(source.disconnect).toHaveBeenCalledOnce();
      const mic = captureAudio();
      try { new AudioSystem().warmFirstMicrophone(0.9); }
      finally { mic.ended(); }
      new AudioSystem().warmFirstMicrophone(0.9);
      expect(contexts).toHaveLength(1);
      expect(html).not.toHaveBeenCalled();
    } finally { vi.unstubAllEnvs(); }
  });

  it("selects iPhone/iPad independently of version and retains desktop/Android HTML", () => {
    expect(usesBufferRecordings()).toBe(true);
    for (const [userAgent, platform, maxTouchPoints, expected] of [
      ["Mozilla Macintosh", "MacIntel", 5, true], ["Mozilla Macintosh", "MacIntel", 0, false],
      ["Mozilla Android", "Linux armv8l", 5, false], ["Mozilla iPad", "iPad", 5, true],
    ] as const) { vi.stubGlobal("navigator", { userAgent, platform, maxTouchPoints }); expect(usesBufferRecordings()).toBe(expected); }
  });

  it("unlocks the context synchronously in a gesture without priming media", () => {
    Context.initial = "suspended";
    audio.unlock();
    expect(contexts).toHaveLength(1); expect(contexts[0].resume).toHaveBeenCalledOnce(); expect(html).not.toHaveBeenCalled();
  });

  it("coalesces requests after pageshow, then clears away only when the output clock moves", async () => {
    const unbind = audio.bindGestures();
    try {
      audio.unlock();
      const ctx = contexts[0];
      doc.hidden = true;
      doc.dispatchEvent(new Event("visibilitychange"));
      win.dispatchEvent(new Event("pagehide"));
      ctx.change("interrupted");
      doc.hidden = false;
      win.dispatchEvent(new Event("pageshow"));
      audio.ambience(true);
      audio.ambience(true);
      expect(ctx.resume).toHaveBeenCalledOnce();
      await tick();
      ctx.currentTime += 0.1;
      await vi.advanceTimersByTimeAsync(150);
      expect(ctx.state).toBe("running");
      audio.motor("boat", 0.3);
      expect(ctx.oscillators).toHaveLength(3);
      expect(ctx.gains[0].gain.value).toBe(1);

      // A lifecycle wake creates a fresh graph for closed output, while a live mic keeps ownership.
      doc.dispatchEvent(new Event("freeze"));
      ctx.change("closed");
      doc.dispatchEvent(new Event("resume"));
      const mic = captureAudio();
      try {
        doc.dispatchEvent(new Event("pointerdown"));
        audio.ambience(true);
        expect(contexts).toHaveLength(1);
      } finally { mic.ended(); }
      doc.dispatchEvent(new Event("pointerdown"));
      audio.ambience(true);
      expect(contexts).toHaveLength(2);
      contexts[1].currentTime = 0.2;
      await vi.advanceTimersByTimeAsync(150);
      expect(audio.context()).toBe(contexts[1]);
      audio.motor("boat", 0.3);
      expect(contexts[1].oscillators).toHaveLength(3);
      expect(contexts[1].gains[0].gain.setTargetAtTime).toHaveBeenLastCalledWith(1, 0.2, expect.any(Number));
    } finally { unbind(); }
  });

  it.each(["pointerdown", "pointerup"])("recovers a hanging foreground resume on the first joystick %s", async (event) => {
    const unbind = audio.bindGestures();
    try {
      audio.unlock();
      const ctx = contexts[0];
      win.dispatchEvent(new Event("pagehide"));
      ctx.change("interrupted");
      win.dispatchEvent(new Event("pageshow"));
      let rejectAutomatic!: () => void;
      Context.resumeWork = () => new Promise((_resolve, reject) => {
        rejectAutomatic = () => reject(new Error("Late automatic resume rejection"));
      });
      audio.ambience(true);
      await vi.advanceTimersByTimeAsync(200);
      expect(ctx.resume).toHaveBeenCalledOnce();

      Context.resumeWork = () => { ctx.change("running"); return Promise.resolve(); };
      const drag = new Event(event);
      if (event === "pointerup") Object.assign(drag, { pointerType: "touch" });
      doc.dispatchEvent(drag);
      expect(ctx.resume).toHaveBeenCalledTimes(2);
      rejectAutomatic();
      await tick();
      ctx.currentTime += 0.1;
      await vi.advanceTimersByTimeAsync(150);
      audio.motor("boat", 0.3);
      audio.splash();
      expect(ctx.oscillators).toHaveLength(3);
      expect(ctx.sources).toHaveLength(3);
      expect(ctx.gains[0].gain.value).toBe(1);
      expect(contexts).toHaveLength(1);
    } finally { unbind(); }
  });

  it("bounds a hanging gesture resume and lets a later gesture try again", async () => {
    const unbind = audio.bindGestures();
    try {
      audio.unlock();
      const ctx = contexts[0];
      ctx.change("interrupted");
      Context.resumeWork = () => new Promise(() => {});
      doc.dispatchEvent(new Event("pointerdown"));
      audio.ambience(true);
      doc.dispatchEvent(new Event("pointerdown"));
      expect(ctx.resume).toHaveBeenCalledOnce();
      await vi.advanceTimersByTimeAsync(4000);
      Context.resumeWork = undefined;
      doc.dispatchEvent(new Event("pointerdown"));
      expect(ctx.resume).toHaveBeenCalledTimes(2);
      await tick();
      ctx.currentTime += 0.1;
      await vi.advanceTimersByTimeAsync(150);
      doc.dispatchEvent(new Event("pointerdown"));
      expect(ctx.resume).toHaveBeenCalledTimes(2);
    } finally { unbind(); }
  });

  it.each([true, false])("repairs a stationary clock once (replacement advances: %s)", async (advances) => {
    const unbind = audio.bindGestures();
    try {
      audio.unlock();
      const old = contexts[0];
      old.currentTime = 0.5;
      win.dispatchEvent(new Event("pagehide"));
      win.dispatchEvent(new Event("pageshow"));
      audio.ambience(true);
      await vi.advanceTimersByTimeAsync(150);
      expect(contexts).toHaveLength(1);

      const mic = captureAudio();
      try {
        doc.dispatchEvent(new Event("pointerdown"));
        audio.ambience(true);
        expect(contexts).toHaveLength(1);
      } finally { mic.ended(); }
      audio.volume = 0;
      doc.dispatchEvent(new Event("pointerdown"));
      await vi.advanceTimersByTimeAsync(150);
      expect(contexts).toHaveLength(1);
      expect(old.close).not.toHaveBeenCalled();

      audio.volume = 0.9;
      doc.dispatchEvent(new Event("pointerdown"));
      expect(contexts).toHaveLength(2);
      expect(old.currentTime).toBe(0.5);
      expect(old.close).toHaveBeenCalledOnce();
      const fresh = contexts[1], world = fresh.gains[0].gain;
      expect(world.value).toBe(0);
      if (advances) fresh.currentTime = 0.12;
      await vi.advanceTimersByTimeAsync(150);
      if (advances) {
        expect(world.setTargetAtTime).toHaveBeenLastCalledWith(1, 0.12, expect.any(Number));
        audio.motor("boat", 0.25);
        audio.splash();
        expect(fresh.oscillators).toHaveLength(3);
        expect(fresh.sources).toHaveLength(3);
      } else {
        doc.dispatchEvent(new Event("pointerdown"));
        await vi.advanceTimersByTimeAsync(150);
        expect(world.setTargetAtTime).not.toHaveBeenCalledWith(1, expect.any(Number), expect.any(Number));
        expect(contexts).toHaveLength(2);
      }
    } finally { unbind(); }
  });

  it.each([
    { game: "road", failure: "stalled", names: ["car", "wind", "music"] },
    { game: "sea", failure: "stalled", names: ["boat", "water"] },
    { game: "road", failure: "closed", names: ["car", "wind", "music"] },
    { game: "sea", failure: "closed", names: ["boat", "water"] },
  ] as const)("rebinds playing $game loops and the next gate after $failure output", async ({ game, failure, names }) => {
    const unbind = audio.bindGestures();
    const updateRide = () => {
      if (game === "road") audio.roadEngine(23, 2, 0, 0, 0.2);
      else audio.seaEngine(5, 16, 49, 0.2, 0, 0.2, true);
    };
    try {
      audio.startRideSound(game);
      await tick();
      updateRide();
      const loops = audio["rideLoops"];
      expect([...loops.keys()]).toEqual(names);
      const oldSources = [...loops.values()].map(({ src }) => src);
      const [old] = contexts;
      const sfxRequests = fetcher.mock.calls.length;
      audio.pauseRideSound(game, true);

      // Begin the duck release before foregrounding, with part of its hold still left.
      audio.hush("voice", true);
      old.currentTime = 1;
      audio.hush("voice", false);
      old.currentTime = 1.15;
      win.dispatchEvent(new Event("pagehide"));
      win.dispatchEvent(new Event("pageshow"));
      if (failure === "stalled") {
        updateRide();
        await vi.advanceTimersByTimeAsync(150);
        doc.dispatchEvent(new Event("pointerdown"));
        expect(old.close).toHaveBeenCalledOnce();
      } else {
        old.change("closed");
        updateRide();
      }

      const fresh = contexts[1], mix = audio["rideMix"]!;
      expect(mix.ctx).toBe(fresh);
      expect(mix.master.gain.value).toBe(0);
      expect(mix.master.connect).toHaveBeenCalledWith(audio["fxBus"]);
      expect(mix.drive.gain.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(0.501), 0);
      expect(mix.music.gain.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(0.251), 0);
      for (const src of oldSources) {
        expect(src.stop).toHaveBeenCalledOnce();
        expect(src.disconnect).toHaveBeenCalledOnce();
      }
      fresh.currentTime = 0.2;
      await vi.advanceTimersByTimeAsync(150);
      audio.pauseRideSound(game, false);
      expect(mix.master.gain.setTargetAtTime).toHaveBeenLastCalledWith(1, 0.2, expect.any(Number));
      updateRide();
      expect([...loops.keys()]).toEqual(names);
      [...loops.values()].forEach(({ src, gain }, index) => {
        expect(src.context).toBe(fresh);
        expect(src.buffer).toBe(oldSources[index].buffer);
        expect(src.start).toHaveBeenCalledOnce();
        expect(gain.connect).toHaveBeenCalledWith(names[index] === "music" ? mix.music : mix.drive);
      });
      expect(fetcher).toHaveBeenCalledTimes(sfxRequests);

      const gate = audio.playGateClip({ voice, speed: 1, say: lines[0] }, "cue");
      await tick();
      expect(gate.status).toBe("playing");
      expect(fresh.sources.at(-1)?.start).toHaveBeenCalledOnce();
      fresh.finish();
      expect(gate.status).toBe("ended");
    } finally { unbind(); }
  });

  it("keeps a frozen required clip at its saved offset until the recovery gesture", async () => {
    const unbind = audio.bindGestures();
    try {
      const done = audio.play(voice, 1, lines[0]); await tick();
      const ctx = contexts[0];
      ctx.currentTime = 0.41;
      doc.dispatchEvent(new Event("freeze"));
      ctx.change("interrupted");
      expect(audio.getState()).toBe("blocked");
      doc.dispatchEvent(new Event("resume"));
      await tick();
      expect(ctx.sources).toHaveLength(1);
      doc.dispatchEvent(new Event("pointerdown"));
      await tick();
      ctx.currentTime += 0.15;
      await vi.advanceTimersByTimeAsync(150);
      expect(ctx.sources[1].start).toHaveBeenCalledWith(0, 0.41);
      ctx.finish();
      expect(await done).toBe(true);
    } finally { unbind(); }
  });

  it("plays both post-microphone sentences once through one context with exact PCM and gain", async () => {
    audio.volume = 0.37; audio.unlock();
    const mic = captureAudio(); mic.stopping();
    const first = audio.play(voice, 1, lines[0]); await tick();
    expect(contexts[0].sources).toHaveLength(0);
    mic.ended(); await tick();
    // the phone leaves its call mode first: no voice inside the settle window
    expect(contexts[0].sources).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(CAPTURE_SETTLE_MS);
    const ctx = contexts[0], pcm = await decode.mock.results[0].value;
    expect(ctx.sources[0].buffer).toBe(pcm); expect(ctx.sources[0].playbackRate.value).toBe(1); expect(ctx.gains[0].gain.value).toBeCloseTo(0.37 * IOS_VOICE_BOOST);
    ctx.finish(); expect(await first).toBe(true);
    await vi.advanceTimersByTimeAsync(160);
    const second = audio.play(voice, 1, lines[1]); await tick(); ctx.finish(); expect(await second).toBe(true);
    expect(contexts).toHaveLength(1); expect(ctx.sources).toHaveLength(2);
    expect(ctx.sources.every(s => s.start.mock.calls.length === 1)).toBe(true);
    expect(html).not.toHaveBeenCalled(); expect(synth).not.toHaveBeenCalled();
    expect(fetcher.mock.calls.some(([url]) => url.includes("t=private-token"))).toBe(true);
  });

  it("rebases the settling clock for a driver reply on a late native end", async () => {
    const mic = captureAudio(); mic.stopping();
    const reply = audio.play(voice, 1, lines[0], { rideHandoff: true });
    await vi.advanceTimersByTimeAsync(CAPTURE_RELEASE_TIMEOUT + CAPTURE_SETTLE_MS - 50);
    const ctx = contexts[0];
    expect(ctx.sources).toHaveLength(0);
    mic.ended();
    await vi.advanceTimersByTimeAsync(CAPTURE_SETTLE_MS - 1);
    expect(ctx.sources).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(ctx.sources).toHaveLength(1);
    ctx.finish();
    expect(await reply).toBe(true);
  });

  it("keeps a missing native end bounded and defers the route reset until a gate starts", async () => {
    let type = "auto";
    const route = vi.fn((next: string) => { type = next; });
    vi.stubGlobal("navigator", { userAgent: "iPhone", onLine: true, audioSession: { get type() { return type; }, set type(value: string) { route(value); } } });
    audio.unlock();
    const mic = captureAudio(); mic.stopping();
    const reply = audio.play(voice, 1, lines[0], { rideHandoff: true });
    try {
      await vi.advanceTimersByTimeAsync(CAPTURE_RELEASE_TIMEOUT + CAPTURE_SETTLE_MS);
      const ctx = contexts[0];
      expect(ctx.sources).toHaveLength(1);
      const writes = route.mock.calls.length;
      mic.ended();
      expect(route).toHaveBeenCalledTimes(writes);
      ctx.finish();
      expect(await reply).toBe(true);

      const gate = audio.playGateClip({ voice, speed: 1, say: lines[1] }, "cue");
      await vi.advanceTimersByTimeAsync(CAPTURE_SETTLE_MS - 1);
      expect(gate.status).toBe("loading");
      expect(route.mock.calls.slice(writes)).toContainEqual(["auto"]);
      await vi.advanceTimersByTimeAsync(1);
      expect(gate.status).toBe("playing");
      ctx.finish();
      expect(gate.status).toBe("ended");
    } finally { mic.ended(); }
  });

  it("does not rebase a newer ride handoff on an older recognizer's end", async () => {
    const old = captureAudio(); old.stopping();
    await vi.advanceTimersByTimeAsync(CAPTURE_RELEASE_TIMEOUT);
    const newer = captureAudio();
    const reply = audio.play(voice, 1, lines[0], { rideHandoff: true });
    newer.ended();
    await vi.advanceTimersByTimeAsync(CAPTURE_SETTLE_MS - 25);
    old.ended();
    await vi.advanceTimersByTimeAsync(25);
    expect(contexts[0].sources).toHaveLength(1);
    contexts[0].finish();
    expect(await reply).toBe(true);
  });

  it("resumes interrupted output from its real offset, without replaying the prefix", async () => {
    const done = audio.play(voice, 1, lines[0]); await tick();
    const ctx = contexts[0], old = ctx.sources[0]; ctx.currentTime = 0.43;
    const lateEnd = old.onended;
    ctx.change("interrupted"); expect(audio.getState()).toBe("blocked"); expect(old.stop).toHaveBeenCalledOnce();
    audio.retry(); expect(ctx.resume).toHaveBeenCalledOnce(); await tick();
    ctx.currentTime += 0.02;
    await vi.advanceTimersByTimeAsync(150);
    expect(ctx.sources[1].start).toHaveBeenCalledWith(0, 0.43);
    lateEnd?.(); expect(audio.getState()).toBe("playing");
    ctx.finish(); expect(await done).toBe(true); expect(html).not.toHaveBeenCalled();
  });

  it("does not advance a line when ended fires before the audio clock reached the end", async () => {
    let settled = false;
    const done = audio.play(voice, 1, lines[0]).then(v => { settled = true; return v; }); await tick();
    contexts[0].currentTime = 0.25; contexts[0].sources[0].onended?.();
    expect(audio.getState()).toBe("blocked"); expect(settled).toBe(false);
    audio.retry(); await tick(); expect(contexts[0].sources[1].start).toHaveBeenCalledWith(0, 0.25);
    contexts[0].finish(); expect(await done).toBe(true);
  });

  it("freezes on hiding and waits for explicit retry after visibility returns", async () => {
    const done = audio.play(voice, 1, lines[0]); await tick();
    const ctx = contexts[0]; ctx.currentTime = 0.3; doc.hidden = true; doc.dispatchEvent(new Event("visibilitychange"));
    expect(audio.getState()).toBe("blocked");
    ctx.currentTime = 9; doc.hidden = false; doc.dispatchEvent(new Event("visibilitychange")); await tick();
    expect(ctx.sources).toHaveLength(1);
    audio.retry(); expect(ctx.sources[1].start).toHaveBeenCalledWith(0, 0.3);
    ctx.finish(); expect(await done).toBe(true);
  });

  it("cannot start a canceled late decode or pending resume", async () => {
    let resolveDecode!: (v: PCM) => void;
    decode.mockImplementationOnce(() => new Promise(r => { resolveDecode = r; }));
    const first = audio.play(voice, 1, lines[0]); await tick(); audio.stop(); expect(await first).toBe(false);
    resolveDecode(new PCM()); await tick(); expect(contexts).toHaveLength(0);
    Context.initial = "suspended"; let resume!: () => void;
    Context.resumeWork = () => new Promise(r => { resume = r; });
    const second = audio.play(voice, 1, lines[1]); await tick(); audio.stop(); expect(await second).toBe(false);
    contexts[0].state = "running"; resume(); await tick(); expect(contexts[0].sources).toHaveLength(0);
  });

  it("expires a hanging resume without letting its late completion play", async () => {
    Context.initial = "suspended"; let resume!: () => void;
    Context.resumeWork = () => new Promise(r => { resume = r; });
    const done = audio.play(voice, 1, lines[0]); await tick();
    await vi.advanceTimersByTimeAsync(5000); expect(audio.getState()).toBe("blocked");
    contexts[0].state = "running"; resume(); await tick(); expect(contexts[0].sources).toHaveLength(0);
    audio.stop(); expect(await done).toBe(false);
  });

  it("a microphone acquired while resume is pending must release before the source starts", async () => {
    Context.initial = "suspended"; let resume!: () => void;
    Context.resumeWork = () => new Promise(r => { resume = r; });
    const done = audio.play(voice, 1, lines[0]); await tick(); const mic = captureAudio();
    contexts[0].state = "running"; resume(); await tick(); expect(contexts[0].sources).toHaveLength(0);
    mic.ended(); await tick(); expect(contexts[0].sources).toHaveLength(0); // settling after the mic
    await vi.advanceTimersByTimeAsync(CAPTURE_SETTLE_MS - 1); expect(contexts[0].sources).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1); expect(contexts[0].sources).toHaveLength(1);
    contexts[0].finish(); expect(await done).toBe(true);
  });

  it("hangs up an optional recorded call while its MP3 is still downloading", async () => {
    let download: AbortSignal | undefined;
    fetcher.mockImplementationOnce((_url, opts) => new Promise((_resolve, reject) => {
      download = opts.signal as AbortSignal;
      download.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    }));
    const receiver = new AbortController();
    const playing = audio.play(voice, 1, lines[0], { signal: receiver.signal, recordingOnly: true, optional: true });
    await tick();
    expect(download?.aborted).toBe(false);
    receiver.abort();
    expect(await playing).toBe(false);
    expect(download?.aborted).toBe(true);
    const retry = audio.play(voice, 1, lines[0], { signal: new AbortController().signal, recordingOnly: true, optional: true });
    await tick();
    contexts[0].finish();
    expect(await retry).toBe(true);
    expect(synth).not.toHaveBeenCalled();
  });

  it("uses cached decoded recordings offline and separates repair versions", async () => {
    let done = audio.play(voice, 1, lines[0]); await tick(); contexts[0].finish(); await done;
    const downloads = fetcher.mock.calls.length; fetcher.mockRejectedValue(new TypeError("offline"));
    done = audio.play(voice, 1, lines[0]); await tick(); contexts[0].finish(); await done;
    expect(fetcher).toHaveBeenCalledTimes(downloads); expect(decode).toHaveBeenCalledOnce();
    audio.repairVersions[audioKey(voice, 1, lines[0])] = "new-version";
    done = audio.play(voice, 1, lines[0]); await tick(); expect(audio.getState()).toBe("unavailable");
    expect(html).not.toHaveBeenCalled(); expect(synth).not.toHaveBeenCalled(); audio.stop(); expect(await done).toBe(false);
  });

  it("preserves slow-mode pitch with a longer buffer played at native rate", async () => {
    const done = audio.play(voice, 1, lines[0], { slow: true }); await tick();
    const ctx = contexts[0], source = ctx.sources[0], original = await decode.mock.results[0].value;
    expect(source.buffer.duration).toBeCloseTo(original.duration / 0.82, 4); expect(source.playbackRate.value).toBe(1);
    const samples = source.buffer.getChannelData(0), start = 4410, end = samples.length - 4410;
    let crossings = 0; for (let i = start; i < end; i++) if (samples[i - 1] <= 0 && samples[i] > 0) crossings++;
    expect(crossings / ((end - start) / 44100)).toBeCloseTo(180, 0);
    ctx.finish(); expect(await done).toBe(true);
  });

  it.each([30, 60])("follows the stretched clip and keeps the visual owner on buffer retry at %i Hz", async (hz) => {
    const pcm = new PCM();
    pcm.channels[0].fill(0, 14000, 30000);
    decode.mockResolvedValueOnce(pcm);
    const actor = { root: new Group() } as GameCharacter;
    new Group().add(actor.root);
    const owner = { actor, line: 9 }, replay = { actor, line: 9 };
    const mouth = new VoiceMouth();
    const read = (seconds: number, request = owner) => {
      for (let i = 0; i < Math.round(seconds * hz); i++) mouth.read(1 / hz, audio, request);
    };
    const done = audio.play(voice, 1, lines[0], { slow: true, visual: owner });
    expect(audio.visualState(owner)).toBe("loading");
    await tick();
    const ctx = contexts[0];
    expect(audio.visualState(owner)).toBe("playing");
    ctx.currentTime = 0.14;
    read(0.25);
    expect(mouth.mouth).toBeGreaterThan(0.8);
    ctx.currentTime = 0.55;
    read(0.24);
    expect(mouth).toMatchObject({ sample: "quiet", mouth: 0 });
    ctx.change("interrupted");
    expect(audio.visualState(owner)).toBe("blocked");
    expect(audio.visualElapsed(owner)).toBeCloseTo(0.55);
    audio.retry();
    await tick();
    ctx.currentTime += 0.02;
    await vi.advanceTimersByTimeAsync(150);
    expect(ctx.sources[1].start).toHaveBeenCalledWith(0, 0.55);
    expect(audio.visualState(owner)).toBe("playing");
    ctx.currentTime += 0.45;
    read(0.2);
    expect(mouth.mouth).toBeGreaterThan(0.8);
    audio.volume = 0;
    read(1 / hz);
    expect(mouth).toMatchObject({ sample: "muted", mouth: 0 });
    audio.volume = 0.9;
    const second = audio.play(voice, 1, lines[0], { slow: true, visual: replay });
    expect(await done).toBe(false);
    expect(audio.visualState(owner)).toBe("interrupt");
    await tick();
    doc.hidden = true;
    expect(audio.visualState(replay)).toBe("blocked");
    doc.hidden = false;
    ctx.finish();
    expect(await second).toBe(true);
    expect(audio.visualState(replay)).toBe("ended");
    expect(decode).toHaveBeenCalledOnce();
    expect(html).not.toHaveBeenCalled();
    expect(synth).not.toHaveBeenCalled();
  });

  it("decode failure remains visible and never silently switches playback backend or voice", async () => {
    decode.mockRejectedValue(new DOMException("bad MP3", "EncodingError"));
    const done = audio.play(voice, 1, lines[0]); await tick();
    expect(audio.getState()).toBe("unavailable"); expect(html).not.toHaveBeenCalled(); expect(synth).not.toHaveBeenCalled();
    audio.continueReading(); expect(await done).toBe(true);
  });
});

it("falls back to speech when an optional iPhone recording is empty, then releases a stalled utterance", async () => {
  fetcher.mockImplementation(async () => new Response(null, { status: 204 }));
  const done = audio.play(voice, 1, lines[0], { optional: true });
  await tick();
  expect(synth).toHaveBeenCalledOnce();
  expect(audio.getState()).toBe("playing");

  // A native voice can fail to report either onend or onerror.
  await vi.advanceTimersByTimeAsync(10_000);
  expect(await done).toBe(false);
  expect(audio.getState()).toBe("idle");
  expect(html).not.toHaveBeenCalled();
});


describe("required café dialogue on iOS", () => {
  it.each(["cancelled", "cold-listen", "hanging-resume", "failed-download", "backgrounded", "replaced"] as const)(
    "handles %s playback and keeps recovery with the current learner turn", async (scenario) => {
      await loadSituation("s72-cafe");
      useStore.setState(useStore.getInitialState());
      useStore.setState({ settings: { ...DEFAULT_SETTINGS } });
      Object.assign(doc, { visibilityState: "visible" });
      const play = vi.spyOn(gameAudio, "play").mockImplementation((voice, speed, text, opts) => {
        audio.manifest[audioKey(voice, speed, text)] = 1;
        return audio.play(voice, speed, text, opts);
      });
      const prefetch = vi.spyOn(gameAudio, "prefetch").mockResolvedValue(undefined);
      const unbind = audio.bindGestures();
      if (scenario === "failed-download") fetcher.mockResolvedValueOnce(new Response("", { status: 503 }));
      if (scenario === "hanging-resume") {
        Context.initial = "suspended";
        Context.resumeWork = () => new Promise(() => {});
      }
      const session = new Session("s72-cafe", { npcTalk() {}, onEvent() {}, onEnd() {} });
      const listen = vi.spyOn(session, "listen").mockImplementation(() => {});
      try {
        const opening = session.begin();
        useStore.getState().setConv({ introOpen: false });
        await tick();
        const { run, speaking } = useStore.getState().conv;
        if (scenario === "hanging-resume") await vi.advanceTimersByTimeAsync(5000);
        const first = contexts[0];
        if (scenario === "cancelled" || scenario === "cold-listen" || scenario === "replaced") {
          first.currentTime = 0.36;
          audio.stop();
          await tick();
        }
        if (scenario === "backgrounded") {
          first.currentTime = 0.36;
          doc.hidden = true;
          doc.dispatchEvent(new Event("visibilitychange"));
          doc.hidden = false;
          doc.dispatchEvent(new Event("visibilitychange"));
          await tick();
        }
        expect(useStore.getState().conv.phase).toBe("npc");
        expect(listen).not.toHaveBeenCalled();
        expect(audio.getRequiredRecovery()).toBe(scenario === "failed-download" ? "unavailable" : "blocked");

        if (scenario === "replaced") {
          useStore.getState().setConv({ run: run + 1, speaking: null, phase: "npc" });
          audio.readRequiredLine(speaking);
          doc.dispatchEvent(new Event("click"));
          await opening;
          session.close();
          expect(useStore.getState().conv).toMatchObject({ run: run + 1, phase: "npc" });
          expect(audio.getRequiredRecovery()).toBeNull();
          expect(first.sources).toHaveLength(1);
          return;
        }
        if (scenario === "hanging-resume") {
          audio.readRequiredLine(speaking);
          audio.readRequiredLine(speaking);
        } else {
          if (scenario === "cold-listen") {
            audio["buffers"].clear();
            audio["bufferBytes"] = 0;
            first.change("suspended");
            let inClick = false;
            Context.resumeWork = () => {
              if (!inClick) return Promise.reject(new Error("Missing gesture"));
              first.change("running");
              return Promise.resolve();
            };
            const control = {};
            const click = new Event("click");
            Object.defineProperty(click, "target", { value: { closest: (selector: string) =>
              selector.includes("[data-required-audio-action]") ? control : null } });
            doc.dispatchEvent(click);
            expect(first.resume).not.toHaveBeenCalled();
            audio.retryRequiredLine(speaking === null ? -1 : speaking + 1);
            expect(first.resume).not.toHaveBeenCalled();
            inClick = true;
            audio.retryRequiredLine(speaking);
            inClick = false;
            expect(first.resume).toHaveBeenCalledOnce();
          } else if (scenario === "failed-download") audio.retryRequiredLine(speaking);
          else doc.dispatchEvent(new Event("click"));
          await tick();
          if (scenario === "backgrounded") {
            first.currentTime += 0.15;
            await vi.advanceTimersByTimeAsync(150);
          }
          const ctx = contexts[0];
          if (scenario === "cold-listen") {
            expect(ctx.resume).toHaveBeenCalledOnce();
            expect(ctx.sources).toHaveLength(2);
            expect(decode).toHaveBeenCalledTimes(2);
          }
          expect(ctx.sources.at(-1).start).toHaveBeenCalledWith(0, scenario === "failed-download" ? 0 : 0.36);
          ctx.finish();
        }
        await vi.advanceTimersByTimeAsync(500);
        await opening;
        expect(useStore.getState().conv.phase).toBe("you");
        expect(useStore.getState().conv.transcript.filter(({ who }) => who === "npc")).toHaveLength(1);
        expect(listen).toHaveBeenCalledOnce();
        expect(audio.getRequiredRecovery()).toBeNull();
      } finally {
        session.close();
        unbind();
        play.mockRestore();
        prefetch.mockRestore();
        useStore.setState(useStore.getInitialState());
      }
    },
  );
});
