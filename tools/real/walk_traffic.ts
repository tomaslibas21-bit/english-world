// Wait in each traffic lane five minutes. Then squeeze a walker between a wall and a moving obstacle.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/walk_traffic.ts
import { Vector3 } from "three";
import { townGround, townWays } from "../../src/game/real/town/solid";
import { Traffic, drivers } from "../../src/game/real/town/traffic";
import { CELL } from "../../src/game/real/walkable";
import { shove } from "../../src/game/real/play";

const dt = 1 / 20, W = townWays(), m = W.m, limit = shove(0, 0, dt, false);
for (const z of [-5.95, -10, -53.3, -56.4]) for (const tier of ["phone", "pc"] as const) {
  const t = new Traffic({ set() {}, drive() {} } as unknown as ConstructorParameters<typeof Traffic>[0], 0, drivers(tier).length);
  const p = new Vector3(0, 0, z), g = townGround(() => t.at);
  let nearest = Infinity;
  for (let i = 0; i < 300 / dt; i++) {
    t.update(dt, [p]); g.move!(p, 0, 0, 0.3, 0.3, limit);
    for (const c of t.at) nearest = Math.min(nearest, Math.hypot(c.x - p.x, c.z - p.z));
    if (p.x || p.z !== z) throw Error("traffic moved the player");
  }
  console.log(tier, z, "nearest car centre", nearest.toFixed(2));
}

// Deliberately drive *through* the player, ignoring the drivers' own brakes and routes.
for (const model of ["taxi", "bicycle", "person"]) {
  const c = { model, x: 0, z: 0, rot: 0, r: 0.28 }, one = [c], empty = townGround();
  const g = model === "person" ? townGround(undefined, () => one) : townGround(() => one);
  let through = 0, stuck = 0, biggest = 0;
  for (let j = 0; j < 2000; j++) {
    let i = (j * 27379) % m.wall.length;
    while (m.wall[i] < 32 || m.wall[i] > 43 || m.high[i] !== 15 || m.low[i] < 30) i = (i + 1) % m.wall.length;
    const a = new Vector3(m.x0 + (i % m.w + 0.5) * CELL, 0.15, m.z0 + (Math.floor(i / m.w) + 0.5) * CELL);
    const p = a.clone(), b = a.clone(), q = a.clone(), o = { x: 0, z: 0 };
    W.room(p.x, p.z, p.y, 0.3, o); c.rot = Math.atan2(-o.z, o.x);
    const v = model === "taxi" ? 7 : model === "person" ? 1.5 : 4;
    for (let t = 3; t > -4; t -= dt * v) {
      c.x = a.x + Math.cos(c.rot) * t; c.z = a.z - Math.sin(c.rot) * t;
      b.copy(p); g.move!(p, 0, 0, 0.3, 0.3, limit); biggest = Math.max(biggest, p.distanceTo(b));
      for (let k = 1; k <= 8; k++) {
        q.lerpVectors(b, p, k / 8);
        if (W.room(q.x, q.z, q.y, 0.3) < 0.03 || W.floor(q.x, q.z) === null) { through++; break; }
      }
    }
    let d = 0;
    for (let k = 0; k < 8; k++) {
      empty.move!(b.copy(p), 0.2 * Math.sin(k * Math.PI / 4), 0.2 * Math.cos(k * Math.PI / 4), 0.3, 0.3, 0.4);
      d = Math.max(d, b.distanceTo(p));
    }
    if (d < 0.08) stuck++;
  }
  console.log(model, through, "through", stuck, "pinned", biggest.toFixed(3), "largest push");
  if (through || stuck || biggest > limit) process.exitCode = 1;
}
