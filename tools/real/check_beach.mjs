// Check contact at the sand and clearance around the four El Muelle parasols, on the built pieces.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_beach.mjs
import assert from "node:assert/strict";
import { Kit } from "../../src/game/real/kit.ts";
import { buildBeach } from "../../src/game/real/town/beach.ts";
import { groundY } from "../../src/game/real/town/ground.ts";
import { EDITION } from "../../src/edition.ts";

assert.equal(EDITION.id, "es", "run with the Spanish edition hook");
const k = new Kit();
buildBeach(k);
const atSand = (p) => {
  const d = [];
  for (let i = 0; i < p.pos.length; i += 3) d.push(p.pos[i + 1] - groundY(p.pos[i], p.pos[i + 2]));
  return d;
};
for (const x of [-85, -58.4, -1, 36.5, 82.5]) {
  const strips = k.pieces.filter(p => p.mat === "cloth" && p.idx.length === 48 && Math.abs(p.pos[0] - x) < 1 && p.pos[2] < -69.4 && p.pos[1] < 0.08);
  assert.equal(strips.length, 9);
  const d = strips.flatMap(atSand);
  assert.ok(Math.min(...d) > 0 && Math.max(...d) < 0.015, "towel off sand at x=" + x);
}
const faces = k.pieces.filter(p => p.mat === "gloss" && p.pos[0] > -43 && p.pos[0] < -42 && p.pos.at(-2) - p.pos[1] > 1.9 && p.idx.length > 100);
assert.equal(faces.length, 12);
for (const p of faces) {
  const gap = Math.min(...atSand(p));
  assert.ok(gap <= 0 && gap > -0.015, "board tail off sand at z=" + p.pos[2]);
}
for (const [x, z] of [[-38.1, -70.05], [-34.4, -70.15], [-25.7, -70.05], [-21.9, -70.15]]) {
  const settings = k.pieces.filter(p => p.mat === "gloss" && p.pos[1] > 1.07 && p.pos[1] < 1.22 && Math.hypot(p.pos[0] - x, p.pos[2] - z) < 0.46);
  assert.equal(settings.length, 9);
  for (const p of settings) for (let i = 0; i < p.pos.length; i += 3)
    assert.ok(Math.hypot(p.pos[i] - x, p.pos[i + 2] - z) > 0.021, "setting crosses pole at x=" + x);
}
console.log("Five towels, six board tails and four sets of tableware clear.");
