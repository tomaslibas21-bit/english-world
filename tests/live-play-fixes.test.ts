import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { CueClock, GatePacer, FIRST_GATE_SECONDS } from "../src/game/road/pacer";
import { RunScore, SPEED_BONUS } from "../src/game/road/run";
import { loadPool, wordPrompts, type Prompt } from "../src/game/road/words";
import { Track } from "../src/game/road/track";
import { palmFade } from "../src/game/fade";
import { emptyProgress } from "../src/state/progress";

const position = (x: number, y: number, z: number) => new Vector3(x, y, z);

describe("live word rides", () => {
  it("allows seven seconds for the first unhurried gate and keeps the later cue window", () => {
    const first = new GatePacer(12, 21, new CueClock(1), FIRST_GATE_SECONDS);
    const later = new GatePacer(first.distance, 21, new CueClock(1));
    expect(first.distance - 12).toBe(147);
    expect(later.distance - first.distance).toBe(84);
    first.step(6.99, first.distance);
    expect(first.crossed(first.distance)).toBe(false);
    first.step(0.01, first.distance);
    expect(first.crossed(first.distance)).toBe(true);
    later.step(3.99, later.distance);
    expect(later.crossed(later.distance)).toBe(false);
    later.step(0.01, later.distance);
    expect(later.crossed(later.distance)).toBe(true);
  });

  it("builds translation gates with three distinct options and no contextual gaps", async () => {
    const pool = await loadPool(emptyProgress(), [], () => true, true, true);
    expect(pool.gaps).toEqual([]);
    expect([...pool.words, ...pool.reserve ?? []].some(word => word.inContext)).toBe(false);
    const { listen } = wordPrompts(pool);
    expect(listen.length).toBeGreaterThan(2);
    for (const prompt of listen) {
      expect(new Set(prompt.options).size).toBe(3);
      expect(prompt.options[prompt.right]).toBe(prompt.word.lt);
    }
  });

  it("adds speed points to correct gates only", () => {
    const prompt: Prompt = { word: { en: "Good morning", lt: "Labas rytas", situation: "",
      clip: { voice: "coach", speed: 1, male: false, say: "Good morning" } },
      options: ["Labas rytas", "Labas vakaras", "Labanakt"], right: 0 };
    const score = new RunScore();
    score.answer(prompt, 1, undefined, true);
    score.answer(prompt, 0);
    score.answer(prompt, 0, undefined, true);
    expect(score.speedBonus).toBe(SPEED_BONUS);
    expect(score.points).toBe(100 + 125 + SPEED_BONUS);
  });

  it("keeps solid cones and ramps off the route", () => {
    const track = new Track();
    track.stream(0);
    for (let gate = 0; gate < 8; gate++) track.scheduleFeedback(52 + 55 * gate, gate, 55 * gate);
    track.stream(145);
    const kinds = [...track.pieces.values()].flatMap(piece => piece.features.map(({ kind }) => kind));
    expect(kinds).toContain("boost");
    expect(kinds.every(kind => kind === "boost")).toBe(true);
    track.dispose();
  });
});

it("fades the palm that blocks the lens and leaves an adjacent palm whole", () => {
  const palms = new Float32Array([0, 0, 1, 3.5, 0, 1]);
  expect(palmFade(palms, 0, position(0.5, 2, 0.1), position(0, 1, -8))).toBe(1);
  expect(palmFade(palms, 1, position(0.5, 2, 0.1), position(0, 1, -8))).toBe(0);
  expect(palmFade(palms, 0, position(0, 6, 8), position(0, 3, -8))).toBeGreaterThan(0);
  expect(palmFade(palms, 0, position(0, 1, 8), position(0, 1, 4))).toBe(0);
});
