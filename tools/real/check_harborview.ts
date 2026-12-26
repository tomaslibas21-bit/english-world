// Harborview lifebuoy joints, pool gate posts and the Harbor Pharmacy pumpkin.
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

const windowBed = near(-81.25, -.23, 1.1);
const squash = windowBed.find(p => p.mat === "trim" && p.wide && p.wide > 16);
assert.ok(squash, "No pumpkin found");
const staves = windowBed.filter(p => p.mat === "wood" && p.wide === 2 && p.pos.length === 30);
assert.ok(staves.length >= 32, "Missing barrel staves");
// The first ring of the squash is almost a point. Average the opposite vertices for its axis.
const opposite = 3 * (squash.wide!-1) / 2;
const x = (squash.pos[0]+squash.pos[opposite])/2, z = (squash.pos[2]+squash.pos[opposite+2])/2;
const radii = (p: Piece) => p.pos.flatMap((v,i) => i%3 ? [] : [Math.hypot(v-x, p.pos[i+2]-z)]);
const space = Math.min(...staves.flatMap(radii)) - Math.max(...radii(squash));
console.log("Clearance to staves (mm)", space * 1000);
assert.ok(space > .02, "Pumpkin too close to the barrels");
