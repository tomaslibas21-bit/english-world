// Take the game's own steps (including the brake and the half-second jump), without drawing.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/walk_edges.ts
import { Vector3 } from "three";
import { Gait } from "../../src/game/movement";
import { floorY } from "../../src/game/water";
import { Follow, Walk } from "../../src/game/real/play";
import { planRise } from "../../src/game/real/climb";
import { Feet } from "../../src/game/real/feet";
import { townGround } from "../../src/game/real/town/solid";

import { POOL } from "../../src/game/real/town/lists";
import { BASIN } from "../../src/game/real/town/pit";

POOL.push([...BASIN]);
const ground = townGround();
function walk(x: number, z: number, dir: number, speed: number, hz: number, seconds: number, jump = -1, pause = -1) {
  const feet = new Feet(), h = feet.hop, gait = new Gait(), a = new Vector3(), p = new Vector3(x, 0, z);
  feet.out = feet.life = true; feet.ground = ground; gait.sync(dir, 0);
  h.land(feet.floor(x, z, 0) ?? floorY(x, z)); feet.stand(1 / hz, x, z, dir, true);
  let far = 0, peak = 0;
  for (let i = 0; i < hz * seconds; i++) {
    const dt = Math.min(0.05, i === pause ? 2 : 1 / hz), v = gait.step(dt, dir, speed);
    if (i === jump) h.start();
    a.copy(p); p.x += v.vx * dt; p.z += v.vz * dt;
    const up = h.clearance(dt);
    const here = feet.here(a.x, a.z);
    if (here) feet.move(a, p, up, dt);
    h.update(dt, (here ? feet.floor(p.x, p.z, up) : null) ?? floorY(p.x, p.z));
    p.y = feet.stand(dt, p.x, p.z, dir, false).y;
    far = Math.max(far, Math.hypot(p.x - a.x, p.z - a.z)); peak = Math.max(peak, p.y);
  }
  return { p, far, peak, air: h.air };
}

for (const hz of [20, 60]) for (const speed of [4.4, 7.4]) {
  const { p, peak } = walk(30, -23.6, Math.PI, speed, hz, 3);
  console.log(hz, speed, "bandstand", p.z.toFixed(2), peak.toFixed(2));
  if (p.z > -26 || peak < 1.12) process.exitCode = 1;
  if (walk(12.51, 49.6, 0, speed, hz, 1).p.z < 50.6 || walk(7, 51.55, Math.PI / 2, speed, hz, 1).p.x < 8.5) throw Error("sandpit border");
  const pool = walk(-107.1123, -38.9123, -Math.PI / 8, 0, hz, 3, 1);
  if (pool.air || pool.peak < 0.6) throw Error("jump by the hotel pool");
  for (const jump of [-1, Math.floor(hz * 0.5)]) {
    const { far, air, p } = walk(0, -8, Math.PI / 2, speed, hz, 2, jump, Math.floor(hz * 0.9));
    if (far > 0.39 || air || !Number.isFinite(p.y)) throw Error("pause");
  }
}

// A fine column cut out of the side of a mound lies between two open samples.
for (const hz of [60, 20, 10]) {
  const follow = new Follow(), w = new Walk(ground, follow);
  w.put(125.6877, 52.4877, 0); follow.yaw = 3.28;
  for (let i = 0; i < 2 * hz; i++) {
    w.step(1 / hz, 0, 1, true);
    if (ground.floor!(w.at.x, w.at.z) === null) throw Error("fell inside the mound");
  }
}

// A beach seat 29 cm up, seen from sand 2 cm below zero, is right on the tolerance.
if (ground.room!(50.68, -69.70, -0.02, 0.3) < 0.30) throw Error("phantom wall in the sand");

// A low seat by the station has room in front of its backrest. A table behind a chair doesn't.
const seat = planRise(ground, -10.7123, 44.5877, 0.15, 0, 4.4);
if (!seat || ground.room!(seat.x, seat.z + seat.to, seat.y + seat.h) < 0.29) throw Error("landing on backrest");
if (planRise(ground, -61.7123, -2.1123, 0.15, 0, 4.4)) throw Error("climbing through a chair");
