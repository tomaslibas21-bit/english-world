import { afterEach, describe, expect, it, vi } from "vitest";
import { audio } from "../src/game/audio";
import { WordRideControls } from "../src/game/kit/wordRideControls";
import { prepareGateCue } from "../src/game/road/gateAudio";
import { CHOOSE_WINDOW, FIRST_GATE_SECONDS, GatePacer } from "../src/game/road/pacer";
import { RunScore } from "../src/game/road/run";
import { RoadCar } from "../src/game/road/steering";
import { Track, laneAt } from "../src/game/road/track";
import type { Prompt } from "../src/game/road/words";
import { SeaBoat } from "../src/game/sea/boat";
import { CRUISE_SPEED } from "../src/game/sea/course";

const dt = 1 / 120;
const prompt: Prompt = {
  options: ["ačiū", "labas", "prašau"],
  right: 1,
  word: { situation: "s01", en: "hello", lt: "labas", clip: { voice: "coach", speed: 1, male: false, say: "hello" } },
};

function mockAudio(duration = 1, loadSeconds = 0) {
  let time = 0;
  let began = Infinity;
  vi.spyOn(audio, "clipDuration").mockReturnValue(1);
  const play = vi.spyOn(audio, "playGateClip").mockImplementation(() => {
    began = time;
    return {
      managedLoad: true,
      get status() {
        return time < began + loadSeconds ? "loading" : time < began + loadSeconds + duration ? "playing" : "ended";
      },
      get currentTime() { return Math.min(duration, Math.max(0, time - began - loadSeconds)); },
      get duration() { return time < began + loadSeconds ? undefined : duration; },
      stop() {},
    };
  });
  return { play, get began() { return began; }, tick() { time += dt; return time; } };
}

afterEach(() => vi.restoreAllMocks());

it("waits for two readable seconds and for the route and feedback handoff before requesting a cue", () => {
  const { play } = mockAudio();
  const { cue, preview } = prepareGateCue(prompt);
  const gate = new GatePacer(0, 21, cue, FIRST_GATE_SECONDS, preview);
  expect(preview).toBeDefined();
  for (let i = 0; i < 300; i++) gate.step(dt, 0);
  expect(play).not.toHaveBeenCalled(); // Mounted or updated is not the same as painted.
  const firstOpacity = preview!.present(true, false, 0);
  expect(firstOpacity).toBeGreaterThan(0);
  expect(firstOpacity).toBeLessThan(1);
  for (let i = 0; i < 21; i++) {
    gate.step(dt, 0);
    expect(preview!.present(true, false, (i + 1) * dt)).toBeLessThan(1);
  }
  gate.step(dt, 0);
  expect(preview!.present(true, false, 22 * dt)).toBe(1);
  for (let i = 0; i < 300; i++) gate.step(dt, 0, true, 0);
  expect(play).not.toHaveBeenCalled(); // The preview clock uses visible, unpaused time.
  for (let i = 0; i < 240; i++) gate.step(dt, 0);
  expect(play).not.toHaveBeenCalled();
  gate.step(dt, 0, false);
  expect(play).not.toHaveBeenCalled();
  gate.step(dt, 0);
  expect(play).toHaveBeenCalledExactlyOnceWith(prompt.word.clip, "cue", false);
  expect(gate.hasCue).toBe(true);
});

it("keeps an intermediate frame on a stalled cold road opening or retry", () => {
  const { play } = mockAudio();
  const { cue, preview } = prepareGateCue(prompt, true, true);
  const gate = new GatePacer(0, 21, cue, FIRST_GATE_SECONDS, preview);
  const opening = preview!.present(true, false, 0);
  gate.step(0.05, 0, true, 0.3);
  const intermediate = preview!.present(true, false, 0.3);
  expect(intermediate).toBeGreaterThan(opening);
  expect(intermediate).toBeLessThan(1);
  gate.step(0.05, 0, true, 0.1);
  expect(preview!.present(true, false, 0.4)).toBe(1);
  expect(play).not.toHaveBeenCalled();
  expect(preview!.ready).toBe(false);
});

it.each([0.16, 0.21])("keeps the handoff deadline after a %s-second first frame", (stall) => {
  const { play } = mockAudio();
  const { cue, preview } = prepareGateCue(prompt);
  const gate = new GatePacer(0, 21, cue, 0, preview);
  const start = 10;
  expect(preview!.present(false, false, start - 1)).toBe(0);
  const opening = preview!.present(true, false, start);
  expect(opening).toBeGreaterThan(0);
  expect(opening).toBeLessThan(1);
  gate.step(0.05, 0, true, stall);
  const afterStall = preview!.present(true, false, start + stall);
  if (stall < 0.18) {
    expect(afterStall).toBeGreaterThan(opening);
    expect(afterStall).toBeLessThan(1);
  } else expect(afterStall).toBe(1);
  expect(preview!.present(true, false, start + Math.max(stall, 0.18))).toBe(1);
  gate.step(0.05, 0, true, 2.5);
  expect(play).not.toHaveBeenCalled(); // A stalled frame before the fade settled was never readable.
  gate.step(dt, 0, true, 2);
  expect(play).toHaveBeenCalledTimes(1);
});

it("starts the legacy cue and enables input immediately when the switch is off", () => {
  const { play } = mockAudio(1, 0.8);
  const { cue, preview } = prepareGateCue(prompt, false);
  const gate = new GatePacer(0, 21, cue, FIRST_GATE_SECONDS, preview);
  expect(preview).toBeUndefined();
  expect(play).toHaveBeenCalledTimes(1);
  expect(gate.canChoose).toBe(true);
  expect(gate.distance).toBe(21 * FIRST_GATE_SECONDS);
});

describe.each(["road", "sea"] as const)("%s early gate", (kind) => {
  function simulate({ early = true, input = "none", correct = true, duration = 1, loading = 0 } = {}) {
    const playback = mockAudio(duration, loading);
    const track = new Track();
    const vehicle = kind === "road" ? new RoadCar() : new SeaBoat(0, 0, Math.PI, CRUISE_SPEED);
    if (!correct) vehicle.x = kind === "road" ? -4 : -7;
    const position = () => vehicle instanceof RoadCar ? vehicle.s : vehicle.distance;
    const { cue, preview } = prepareGateCue(prompt, early);
    const gate = new GatePacer(position(), vehicle.speed, cue, FIRST_GATE_SECONDS, preview);
    const keys = new Set<string>();
    const controls = new WordRideControls(() => {}, () => gate);
    preview?.present(true, true, 0);
    let elapsed = 0;
    for (let step = 0; step < 12 / dt && !gate.crossed(position()); step++) {
      elapsed = playback.tick();
      if (input === "hold" || input === "preview" && elapsed < 1.5 || input === "tap" && gate.canChoose && gate.cue.elapsed < 0.06) {
        controls.key({ kind: "key", key: "arrowup", repeat: false, keys });
      } else keys.clear();
      controls.step(0, 0);
      gate.step(dt, position());
      preview?.present(true, true, elapsed);
      if (vehicle instanceof RoadCar) vehicle.drive({ dt, x: 0, y: 0, brake: false, blocked: false, time: elapsed }, 0, track, undefined, gate);
      else vehicle.drive(dt, 0, 0, gate);
    }
    const score = new RunScore();
    expect(gate.crossed(position())).toBe(true);
    const lane = vehicle.crossingLane ?? (vehicle instanceof RoadCar ? laneAt(vehicle.x) : vehicle.lane);
    score.answer(prompt, lane, undefined, gate.speedBonus(vehicle.crossingSpeed));
    expect(score.total).toBe(1);
    expect(score.right).toBe(correct ? 1 : 0);
    track.dispose();
    vi.restoreAllMocks();
    return { elapsed, bonus: score.speedBonus, end: playback.began + loading + duration };
  }

  it("preserves the first crossing minimum and leaves the full choosing window for a late, long clip", () => {
    const legacy = simulate({ early: false });
    const cruise = simulate();
    expect(Math.abs(cruise.elapsed - legacy.elapsed)).toBeLessThan(dt);
    expect(cruise.elapsed).toBeGreaterThanOrEqual(FIRST_GATE_SECONDS - 1e-8);
    const late = simulate({ duration: 4.1, loading: 0.6 });
    expect(late.elapsed - late.end).toBeGreaterThanOrEqual(CHOOSE_WINDOW - 1e-8);
  });

  it("awards exactly 50 once for a correct early hit, and zero for a miss, tap or preview-only hold", () => {
    const cruise = simulate();
    const hurry = simulate({ input: "hold", loading: 0.6 });
    expect(hurry.elapsed).toBeLessThan(cruise.elapsed);
    expect(hurry.bonus).toBe(50);
    expect(simulate({ input: "hold", correct: false }).bonus).toBe(0);
    expect(simulate({ input: "tap" }).bonus).toBe(0);
    expect(simulate({ input: "preview" }).bonus).toBe(0);
  });
});

it("counts a carried hold only after the new cue is audible", () => {
  const playback = mockAudio(1, 0.7);
  const { cue, preview } = prepareGateCue(prompt);
  const gate = new GatePacer(0, 21, cue, 0, preview);
  gate.setAccelerator(true);
  preview?.present(true, true, 0);
  while (!gate.canChoose) {
    playback.tick();
    gate.step(dt, 0);
    expect(gate.hurrying).toBe(false);
  }
  for (let i = 0; i < 14; i++) {
    playback.tick();
    gate.step(dt, 0);
    expect(gate.hurrying).toBe(false);
  }
  playback.tick();
  gate.step(dt, 0);
  expect(gate.hurrying).toBe(true);
});

it("unlocks hurry at the readable fallback when the new recording is unavailable", () => {
  const play = vi.spyOn(audio, "playGateClip").mockReturnValue({
    status: "unavailable", currentTime: 0, managedLoad: true, stop() {},
  });
  const { cue, preview } = prepareGateCue(prompt);
  const gate = new GatePacer(0, 21, cue, 0, preview);
  preview?.present(true, true, 0);
  expect(gate.canChoose).toBe(false);
  gate.step(dt, 0);
  gate.step(2, 0);
  expect(play).toHaveBeenCalledTimes(1);
  expect(gate.canChoose).toBe(true);
});
