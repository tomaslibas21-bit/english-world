// Can someone entering Maple Harbor's post office read both lines past all four lamps?
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/post_sight.ts
import { post } from "../../src/game/real/rooms/post";
import { RoomSet, fill } from "../../src/game/real/rooms/set";
import plans from "../../src/game/real/rooms/plans.json";

const plan = plans["post-office"], R = new RoomSet(post, plan.w, plan.d);
fill(post, R);
const pieces = R.k.pieces.filter(p => !p.o.gone);
const lines = pieces.filter(p => p.mat === "pic-lit" && p.pos[2] < -5.4 && p.w > 2.5);
const lamps = pieces.filter(p => (p.mat === "brass" || p.mat === "milk") && Math.abs(p.pos[2] + 3.45) < .3 && p.pos[1] > 2.2);
if (!lines.length || !lamps.length) throw Error("Check the name and pendant positions");
let hits = 0, shots = 0;
for (const x of [-.65, 0, .65]) for (const y of [1.65, 2, 2.25]) for (const z of [5.4, plan.spawn.z, 2, 0]) {
  shots++;
  // Project each fitting onto the wall. Even the margins of the lettering should be clear.
  if (lines.some(line => lamps.some(({pos}) => {
    let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity;
    for (let i = 0; i < pos.length; i += 3) {
      const k = (z - line.pos[2]) / (z - pos[i+2]), X = x + (pos[i]-x)*k, Y = y + (pos[i+1]-y)*k;
      l = Math.min(l, X); r = Math.max(r, X); b = Math.min(b, Y); t = Math.max(t, Y);
    }
    const [u,v] = line.pos;
    return l < u + line.w && r > u && b < v + line.h && t > v;
  }))) hits++;
}
console.log("Post office name obstructed in", hits, "of", shots, "views");
if (hits) process.exitCode = 1;
