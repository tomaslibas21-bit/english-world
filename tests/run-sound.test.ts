import { afterEach, describe, expect, it, vi } from "vitest";
import { AudioSystem } from "../src/game/audio";
import { dbGain, RideDucking, roadChimeRate } from "../src/game/rides/runSound";

class Param {
  value = 1;
  cancelScheduledValues = vi.fn();
  setValueAtTime = vi.fn();
  linearRampToValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
  setTargetAtTime = vi.fn();
}

class Node {
  output?: Node;
  connect(node: Node) { this.output = node; }
  disconnect() { this.output = undefined; }
}

class Gain extends Node { gain = new Param(); }

class Source extends Node {
  buffer?: { file?: string };
  playbackRate = new Param();
  loop = false;
  onended?: () => void;
  start = vi.fn();
  stop = vi.fn();
}

class Context extends EventTarget {
  currentTime = 0;
  state = "running";
  sampleRate = 1000;
  destination = new Node();
  sources: Source[] = [];
  oscillators: (Source & { frequency: Param })[] = [];
  createGain() { return new Gain(); }
  createStereoPanner() { return Object.assign(new Node(), { pan: new Param() }); }
  createBiquadFilter() { return Object.assign(new Node(), { frequency: new Param(), Q: new Param() }); }
  createBufferSource() { const src = new Source(); this.sources.push(src); return src; }
  createOscillator() {
    const osc = Object.assign(new Source(), { frequency: new Param() });
    this.oscillators.push(osc);
    return osc;
  }
  createBuffer(_channels: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
  decodeAudioData = vi.fn(async (bytes: ArrayBuffer) => ({ file: new TextDecoder().decode(bytes) }));
}

function setup(empty = false) {
  const ctx = new Context();
  vi.stubGlobal("window", { AudioContext: function () { return ctx; } });
  const fetcher = vi.fn(async (url: string) => url.endsWith(".json") ? Response.json({})
    : empty ? new Response(null, { status: 204 }) : new Response(url));
  vi.stubGlobal("fetch", fetcher);
  const system = new AudioSystem();
  const files = () => fetcher.mock.calls.flatMap(([url]) => /\/sfx\/(road|sea)\//.test(url) ? [url] : []);
  return { system, ctx, files };
}

afterEach(() => vi.unstubAllGlobals());

describe("Puerto Colibrí ride sounds", () => {
  it("ducks music by 12 dB and driving audio by 6 dB in 120 ms, holding for 0.3 s after playback", () => {
    const duck = new RideDucking(), music = new Param(), drive = new Param();
    expect(duck.cue(true, 0)).toBe(true);
    duck.schedule(music as unknown as AudioParam, -12, 0);
    duck.schedule(drive as unknown as AudioParam, -6, 0);
    expect(music.setValueAtTime).toHaveBeenCalledWith(1, 0);
    expect(music.exponentialRampToValueAtTime).toHaveBeenCalledWith(dbGain(-12), 0.12);
    expect(drive.exponentialRampToValueAtTime).toHaveBeenCalledWith(dbGain(-6), 0.12);
    expect(duck.cue(false, 1)).toBe(true);
    duck.schedule(music as unknown as AudioParam, -12, 1);
    expect(music.setValueAtTime).toHaveBeenLastCalledWith(dbGain(-12), 1.3);
    expect(music.exponentialRampToValueAtTime.mock.lastCall?.[1]).toBeCloseTo(1.42);
    expect(duck.cue(true, 1.36)).toBe(true);
    duck.schedule(music as unknown as AudioParam, -12, 1.36);
    expect(music.setValueAtTime.mock.lastCall?.[0]).toBeCloseTo(dbGain(-6));
    expect(music.exponentialRampToValueAtTime.mock.lastCall?.[1]).toBeCloseTo(1.48);
    process.stdout.write(`Ride duck: ${dbGain(-12).toFixed(3)}× music / ${dbGain(-6).toFixed(3)}× vehicle, 120 ms attack and release, 300 ms hold\n`);
  });

  it("raises the chime by one semitone per streak level up to eight", () => {
    for (let streak = 1; streak <= 8; streak++) {
      expect(roadChimeRate(streak) / roadChimeRate(streak - 1)).toBeCloseTo(2 ** (1 / 12), 10);
    }
    expect(roadChimeRate(0)).toBe(1);
    expect(roadChimeRate(40)).toBe(roadChimeRate(8));
  });

  it("fetches after start, reuses decodes on replay and keeps road music off the boat", async () => {
    const { system, ctx, files } = setup();
    const radioBed = vi.fn();
    const unsubscribe = system.subscribeBed(radioBed);
    await system.init();
    system.context();
    expect(files()).toEqual([]);

    system.startRideSound("sea");
    expect(files()).toHaveLength(7);
    expect(files().some((url) => url.includes("music") || url.includes("road-engine"))).toBe(false);
    await vi.waitFor(() => expect(ctx.decodeAudioData).toHaveBeenCalledTimes(7));
    system.seaEngine(12, 16, 53, 0, 0.12, 0.6, true);
    const boat = ctx.sources.find(({ buffer }) => buffer?.file?.includes("boat-motor-loop"));
    expect(boat?.loop).toBe(true);
    expect(ctx.oscillators).toHaveLength(0);
    system.seaEngine(12, 16, 62, 1, 0.12, 0.6, true);
    expect(boat?.playbackRate.setTargetAtTime).toHaveBeenCalledWith(62 / 49, 0, 0.06);
    expect(files().filter((url) => /seabirds-flap-[12]\.mp3$/.test(url))).toHaveLength(2);
    expect(system.seaBird(0.5, 0.4)).toBe(true);
    const flap = ctx.sources.at(-1);
    expect(flap?.buffer?.file).toContain("seabirds-flap-");
    expect((flap?.output?.output as Node & { pan: Param }).pan.value).toBe(0.4);
    expect((flap?.output as Gain).gain.value).toBeCloseTo(system.volume * 0.5 * 0.23);
    system.stopRideSound("sea");

    system.startRideSound("road");
    // The three gate one-shots were already decoded by the boat.
    expect(files()).toHaveLength(13);
    await vi.waitFor(() => expect(ctx.decodeAudioData).toHaveBeenCalledTimes(13));
    system.roadEngine(23, Infinity, 0, 0, 0.2, 0);
    const car = ctx.sources.find(({ buffer }) => buffer?.file?.includes("road-engine-loop"));
    const music = ctx.sources.find(({ buffer }) => buffer?.file?.includes("pc-music-loop"));
    expect(car?.loop).toBe(true);
    expect(ctx.oscillators).toHaveLength(0);
    expect((music?.output as Gain).gain.linearRampToValueAtTime).toHaveBeenCalledWith(system.volume * dbGain(-18), 1.5);
    expect(radioBed).toHaveBeenLastCalledWith(true);
    system.roadEngine(24, Infinity, 0, 0, 0.2, 0);
    expect(car?.playbackRate.setTargetAtTime).toHaveBeenCalledWith(85.5 / 92, 0, 0.06);
    system.hush("voice", true);
    expect((music?.output?.output as Gain).gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(dbGain(-12), 0.12);
    expect((car?.output?.output as Gain).gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(dbGain(-6), 0.12);

    system.roadAccent("arch", 0);
    expect((ctx.sources.at(-1)?.output?.output as Node & { pan: Param }).pan.value).toBe(-0.55);
    system.roadAccent("right", 0, 8);
    expect(ctx.sources.at(-1)?.playbackRate.value).toBe(roadChimeRate(8));
    system.stopRideSound("road", true);
    expect(music?.stop).toHaveBeenCalledWith(0.95);
    expect(radioBed).toHaveBeenCalledTimes(1);
    music?.onended?.();
    expect(radioBed).toHaveBeenLastCalledWith(false);
    system.startRideSound("road");
    expect(files()).toHaveLength(13);
    system.stopRideSound("road");
    unsubscribe();
  });

  it("plays the synth fallbacks for empty 204 media and keeps effects silent when Sounds is off", async () => {
    const { system, ctx } = setup(true);
    system.startRideSound("road");
    await Promise.resolve();
    system.roadEngine(26, Infinity, 0, 1, 0.5);
    expect(ctx.oscillators).toHaveLength(3);
    system.roadAccent("right", 1, 1);
    expect(ctx.oscillators).toHaveLength(5);
    expect(ctx.decodeAudioData).not.toHaveBeenCalled();
    system.sounds = 0;
    system.roadAccent("right", 1, 1);
    expect(ctx.oscillators).toHaveLength(5);
    system.stopRideSound("road");
    system.sounds = 0.8;
    system.startRideSound("sea");
    await Promise.resolve();
    const bump = vi.spyOn(system, "bump");
    system.roadAccent("wrong", 0);
    expect(bump).toHaveBeenCalledWith(0.72);
    system.stopRideSound("sea");
  });
});
