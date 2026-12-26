// Compare Maple Harbor's fast house test with eight separate Three.js rays for each box.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/walls.mjs
import assert from "node:assert/strict";
import * as T from "three";
import { bodies } from "../../../src/game/real/town/plan.ts";
import { behind, standing } from "../../../src/game/real/squares.ts";
import { PLACES } from "../town_shots.mjs";

const H = Float32Array.from(bodies()), houses = [];
standing(Array.from(H));
for (let i = 0; i < H.length; i += 6)
  houses.push(new T.Box3(new T.Vector3().fromArray(H, i), new T.Vector3().fromArray(H, i + 3)));
const eye = new T.Vector3(), hit = new T.Vector3(), tip = new T.Vector3(), ray = new T.Ray(eye);
function hidden(box, b) {
  if (eye.x > box.min.x && eye.x < box.max.x && eye.z > box.min.z && eye.z < box.max.z) return false;
  for (let c = 0; c < 8; c++) {
    tip.set(b[c & 1 ? 3 : 0], b[c & 2 ? 4 : 1], b[c & 4 ? 5 : 2]);
    ray.direction.subVectors(tip, eye).normalize();
    if (!ray.intersectBox(box, hit) || hit.distanceToSquared(eye) > tip.distanceToSquared(eye)) return false;
  }
  return true;
}
let seed = 107, checked = 0, hiddenCount = 0;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const boxes = Array.from({length: 5000}, () => {
  const x = 346 * rand() - 156, z = 160 * rand() - 79, y = 15 * rand(), r = 7 * rand();
  return Float32Array.of(x-r, y-r, z-r, x+r, y+r, z+r);
});
for (const [pos] of Object.values(PLACES)) {
  eye.fromArray(pos);
  for (const b of boxes) {
    const blocked = behind(eye, b);
    assert.equal(blocked, houses.some(box => hidden(box, b)));
    checked++; if (blocked) hiddenCount++;
  }
}
console.log({checked, hiddenCount});
