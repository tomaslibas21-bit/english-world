// Joints on the Harborview lifebuoy and both posts in the pool fence.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/check_harborview.ts
import assert from "node:assert/strict";
import { buildTown } from "../../src/game/real/town/build";
import type { Piece } from "../../src/game/real/kit";

const { pieces } = buildTown().west;
const near = (x: number, z: number, r: number) => pieces.filter(p => Math.hypot(p.pos[0]-x, p.pos[2]-z) < r);
const buoy = near(-111.345, -31.6, .36).filter(p => p.mat === "gloss");
assert.ok(buoy.length, "No ring found");
// Each strip must end on exactly the same circle as the next, including the last joint.
const rim = (p: Piece, end: boolean) => {
  const n = p.wide!, a = end ? p.pos.length - n*3 : 0;
  return Array.from({length:n-1}, (_,i) => p.pos.slice(a+i*3, a+i*3+3));
};
const starts = buoy.flatMap(p => rim(p, false));
const gap = Math.max(...buoy.flatMap(p => rim(p, true)).map(v =>
  Math.min(...starts.map(w => Math.hypot(v[0]-w[0], v[1]-w[1], v[2]-w[2])))));
console.log("Ring joint error (mm)", gap * 1000);

assert.ok(gap < .00001, "Open joint in ring");
for (const x of [-105.8,-103.3]) {
  const post = near(x, -24.5, .04).filter(p => p.mat === "steel" && !p.o.fine);
  const pts = post.flatMap(p => p.pos);
  assert.ok(pts.some((v,i)=>i%3===1 && Math.abs(v-.14)<1e-6) &&
    pts.some((v,i)=>i%3===1 && Math.abs(v-1.35)<1e-6), "Missing gate post at " + x);
}
