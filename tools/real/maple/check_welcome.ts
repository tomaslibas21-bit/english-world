// Check the pendant lights against the welcome sign along the main aisle.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/check_welcome.ts
import { visitor } from "../../../src/editions/en/game/real/rooms/visitor";
import { RoomSet, fill } from "../../../src/game/real/rooms/set";
import plans from "../../../src/game/real/rooms/plans.json";

const { w, d } = plans["visitor-center"];
const room = new RoomSet(visitor, w, d);
fill(visitor, room);
const pieces = room.k.pieces;
const sign = pieces.findLast(p => p.mat === "pic-lit" && p.w > 6 && p.pos[2] < -5.9)!;
const [left, bottom, back, right] = sign.pos;
const top = bottom + sign.h;
// Project each triangle onto the sign. Count even a partial overlap with the lettering strip.
for (const [eye, z] of [[1.65, 4.45], [1.85, 3.75], [1.65, -.54], [1.65, -2.2]]) {
  let blocked = 0;
  for (const p of pieces) {
    if (p.mat !== "milk" && p.mat !== "brass") continue;
    const points: number[][] = [];
    for (let i = 0; i < p.pos.length; i += 3) {
      const t = (z - back) / (z - p.pos[i+2]);
      points.push([t * p.pos[i], eye + t * (p.pos[i+1] - eye), t]);
    }
    for (let i = 0; i < p.idx.length; i += 3) {
      const tri = [points[p.idx[i]], points[p.idx[i+1]], points[p.idx[i+2]]];
      if (tri.some(q => q[2] < 1) || tri.every(q => q[0] < left) || tri.every(q => q[0] > right)
        || tri.every(q => q[1] < bottom) || tri.every(q => q[1] > top)) continue;
      blocked++;
    }
  }
  console.log(`y=${eye}, z=${z}: ${blocked} lamp triangles across the greeting`);
  if (blocked) process.exitCode = 1;
}
