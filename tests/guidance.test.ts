// The way to the objective, marked on the ground (src/game/guidance.ts): small arrowheads that lie still, fewer than
// the discs there were, fading in before the player and out with distance, a brightening travelling along them.
import { describe, expect, it } from "vitest";
import { Guidance, guideVisualTarget, objectiveWalkTarget, wayMarks, WAY } from "../src/game/guidance";

it("continues task walks through exits and doors and ends at the destination", () => {
  expect(objectiveWalkTarget({ kind: "exit" }, false)).toMatchObject({ kind: "exit", onward: true });
  expect(objectiveWalkTarget({ kind: "door", id: "hotel" }, false)).toEqual({ kind: "door", id: "hotel", onward: true });
  expect(objectiveWalkTarget({ kind: "npc", id: "olivia" }, false)).toEqual({ kind: "npc", id: "olivia", onward: false });
  expect(objectiveWalkTarget({ kind: "point" }, false)).toMatchObject({ kind: "point", onward: false });
});

it("continues the office follow-up out of other buildings and lets its arrival trigger take over", () => {
  expect(objectiveWalkTarget({ kind: "exit" }, true)).toMatchObject({ kind: "exit", onward: true });
  expect(objectiveWalkTarget({ kind: "door", id: "office" }, true)).toEqual({ kind: "point" });
  expect(objectiveWalkTarget({ kind: "npc", id: "kate" }, true)).toEqual({ kind: "point" });
});
import { MeshBasicMaterial } from "three";
import { ASK_WAY_PLACES } from "../src/content/ask-way-lines";

/** A way of 60 m: 30 m east, then 30 m north (towards -z). */
const way = (from = 0): [number, number][] => [[from, 0], [30, 0], [30, -30]];

describe("markers for a requested route", () => {
  const [post, cafe] = ASK_WAY_PLACES;
  const guide = { id: post.location, directions: post };
  const target = { ...guide, kind: "point" };

  it("marks the exit approach indoors and the requested door outside", () => {
    expect(guideVisualTarget([[4, 2]], { ...guide, kind: "exit" }, post)).toEqual({ kind: "exit", x: 4, z: 2 });
    expect(guideVisualTarget(way(), target, post)).toEqual({ kind: "point", x: 30, z: -30 });
    expect(guideVisualTarget(way(), { kind: "point", id: post.location }, null)).toEqual({ kind: "point", x: 30, z: -30 });
  });

  it("falls back to the saved objective after manual cancellation or arrival", () => {
    const saved = { kind: "npc", x: 0, z: 8 };
    expect(guideVisualTarget(null, null, post) ?? saved).toBe(saved);
    expect(guideVisualTarget([], target, post) ?? saved).toBe(saved);
  });

  it("ignores unrelated walks and directions that were closed or replaced", () => {
    expect(guideVisualTarget(way(), { kind: "point" }, post)).toBeNull();
    expect(guideVisualTarget(way(), target, null)).toBeNull();
    expect(guideVisualTarget(way(), target, cafe)).toBeNull();
  });
});

describe("the way's marks", () => {
  it("lie along the way, a mark every 2.2 m, each pointing on, the last one short of the destination", () => {
    const m = wayMarks(way(), 0);
    expect(m.length).toBeGreaterThan(8);
    for (let i = 1; i < m.length; i++) expect(Math.hypot(m[i].x - m[i - 1].x, m[i].z - m[i - 1].z)).toBeLessThanOrEqual(WAY.spacing + 1e-6);
    // on the first stretch they point east (a heading of π/2), round the corner north (π)
    const east = m.filter((k) => k.z === 0 && k.x < 29), north = m.filter((k) => k.x === 30 && k.z < -1);
    expect(east.length).toBeGreaterThan(5);
    for (const k of east) expect(k.rot).toBeCloseTo(Math.PI / 2, 5);
    for (const k of north) expect(Math.abs(k.rot)).toBeCloseTo(Math.PI, 5);
    // fewer than the discs there were (one every 1.3 m all the way)
    expect(m.length).toBeLessThan(60 / 1.3 / 2);
    const short = wayMarks([[0, 0], [10, 0]], 0);
    expect(Math.max(...short.map((k) => k.x))).toBeLessThanOrEqual(10 - WAY.spacing * 0.5);
  });

  it("stay where they are as the player walks on (they are counted from the destination)", () => {
    const a = wayMarks(way(0), 3), b = wayMarks(way(1.3), 3);
    const at = (k: { x: number; z: number }) => `${k.x.toFixed(3)},${k.z.toFixed(3)}`;
    const before = new Set(a.map(at));
    // every mark of the next 30 m is one that was there (the nearest have faded out behind the player, and far off
    // one more has come into sight)
    const next = b.filter((k) => (k.z === 0 ? k.x - 1.3 : 30 - 1.3 - k.z) < 30);
    expect(next.length).toBeGreaterThan(5);
    for (const k of next) expect(before.has(at(k))).toBe(true);
  });

  it("fade in over the first metres before the player, are all there in the middle, and are gone far off", () => {
    const m = wayMarks(way(), 0);
    const dist = (k: { x: number; z: number }) => (k.z === 0 ? k.x : 30 - k.z);
    for (const k of m) {
      const d = dist(k);
      expect(d).toBeGreaterThanOrEqual(WAY.from);
      expect(d).toBeLessThan(WAY.gone);
      expect(k.alpha).toBeGreaterThan(0);
      expect(k.alpha).toBeLessThanOrEqual(1);
    }
    const near = m.filter((k) => dist(k) < 3), mid = m.filter((k) => dist(k) > 6 && dist(k) < 20), far = m.filter((k) => dist(k) > 34);
    expect(Math.max(...near.map((k) => k.alpha), 0)).toBeLessThan(0.5);
    expect(Math.min(...mid.map((k) => k.alpha))).toBeGreaterThanOrEqual(0.54);
    expect(Math.max(...far.map((k) => k.alpha), 0)).toBeLessThan(0.35);
  });

  it("a brightening travels along them towards the destination", () => {
    // where the brightest mark of the middle stretch is, a second later: further on
    const brightest = (t: number) => {
      const m = wayMarks([[0, 0], [60, 0]], t).filter((k) => k.x > 6 && k.x < 19);
      return m.reduce((a, b) => (b.alpha > a.alpha ? b : a)).x;
    };
    const x0 = brightest(1.3), x1 = brightest(2.3);
    expect(x1).toBeGreaterThan(x0);
    expect(x1 - x0).toBeLessThan(7);
  });

  it("no way, no marks", () => {
    expect(wayMarks([], 0)).toEqual([]);
    expect(wayMarks([[1, 1]], 0)).toEqual([]);
  });
});

it("keeps the library exit ring within the open doorway and restores the street beacon on leaving", () => {
  const guide = new Guidance();
  const target = guideVisualTarget([[0, 3.4], [0, 4.2]], { kind: "exit", id: "library" }, null)!;
  expect(target).toEqual({ kind: "exit", x: 0, z: 4.2 });
  guide.setBeacon(target.x, target.z, 3.4, undefined, 0, true);
  guide.update(1 / 60);
  expect(guide["beacon"].position.toArray()).toEqual([0, 0, 4.2]);
  expect(guide["ring"].position.y).toBe(0.04);
  expect(1.05 * guide["ring"].scale.x).toBeLessThan(2.4 / 2);
  expect((guide["ring"].material as MeshBasicMaterial).opacity).toBe(0.4);
  expect(guide["beam"].visible || guide["gem"].visible).toBe(false);
  guide.setBeacon(null);
  expect(guide["beacon"].visible).toBe(false);
  guide.setBeacon(22, 46.8);
  expect(guide["beam"].visible && guide["gem"].visible).toBe(true);
  expect(guide["ring"].scale.x).toBe(1);
  expect((guide["ring"].material as MeshBasicMaterial).opacity).toBe(0.8);
});
