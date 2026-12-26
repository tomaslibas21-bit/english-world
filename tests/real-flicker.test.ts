// Fast checks for the depth test, visibility and the owner's arcade.
// npx vitest run tests/real-flicker.test.ts
import { expect, test } from "vitest";
import { Kit } from "../src/game/real/kit";
import { COLORS, facade } from "../src/game/real/street";
import { additions, scan } from "../tools/real/flicker";

const ground = () => 0;

function wall(z: number, mat: string, w = 1) {
  const k = new Kit();
  k.rect(mat, [0, 1, z], [w, 0, 0], [0, 1, 0]);
  return k.pieces[0];
}

test("both halves have half a square metre in common, contact along a diagonal has none", () => {
  const a = wall(0, "oak"), b = wall(0, "oak");
  expect(scan([a, b], ground, 10)).toHaveLength(0);
  b.o.tint = COLORS.red;
  const pairs = scan([a, b], ground, 10);
  expect(pairs.map(p => p.area)).toEqual([.5, .5]);
  b.idx.reverse();
  expect(scan([a, b], ground, 10)).toHaveLength(0);
});

test("strictly over one square centimetre and within one perspective depth step", () => {
  const a = wall(0, "steel");
  expect(scan([a, wall(0, "oak", .0002)], ground, 10)).toHaveLength(0);
  expect(scan([a, wall(0, "oak", .0003)], ground, 10)).toHaveLength(2);
  expect(scan([a, wall(.001, "oak")], ground, 10)).toHaveLength(0);
  expect(scan([a, wall(.001, "oak")], ground, 50)).toHaveLength(2);
  expect(scan([a, wall(.008, "oak")], ground, 100)).toHaveLength(0);
});

test("a wall between the eye and the contact, and painted overlays with depth bias", () => {
  const a = wall(0, "steel"), b = wall(0, "oak"), k = new Kit();
  k.rect("stone", [-20, -20, .1], [40, 0, 0], [0, 40, 0]);
  const inFront = (_: number, z: number) => z > .2 ? 0 : undefined;
  expect(scan([a, b, ...k.pieces], inFront, 10)).toHaveLength(0);
  expect(scan([a, { ...b, bias: -3, write: false }], ground, 10)).toHaveLength(0);
  expect(scan([a, b], () => undefined, 10)).toHaveLength(0);
});

test("the red ends of a Palacio plinth no longer share the plaster inside an arch", () => {
  const k = new Kit(), { red, cream } = COLORS;
  facade(k, 5, 5, [{ x: 2.5, y: 0, w: 2, h: 3.5, arch: 1, kind: "arcade", surround: cream }],
    cream, { plinth: [.8, red] });
  expect(k.pieces.some(p => p.o.tint === red)).toBe(true);
  expect(scan(k.pieces, ground, 12)).toEqual([]);
});

test("the scene check accepts removals but flags replacements and duplicate contacts", () => {
  const known = ["door", "door", "frame"];
  expect(additions(known, ["frame", "door"])).toEqual([]);
  expect(additions(known, ["frame", "shutter", "door"])).toEqual(["shutter"]);
  expect(additions(known, ["door", "door", "door"])).toEqual(["door"]);
});
