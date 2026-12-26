// The big town check allows 10 cm of air. At Mar Azul even a small gap shows under a wheel or the end of the pool rail.
//   npx tsx tools/real/check_mar_azul.ts
import assert from "node:assert/strict";
import { Box3, Ray, Vector3 } from "three";
import { buildTown } from "../../src/game/real/town/build";
import { UP } from "../../src/game/real/town/basin";
import { HOTEL_POOL, hotelPoolBed } from "../../src/game/world/pool";

const parts = buildTown().west.pieces.filter(p => !p.o.gone);
const ground = parts.filter(p => p.mat === "concrete" || p.mat === "grass");
for (const [x, z] of [[-91, -17.25], [-91.6, -42.8]]) {
  const wheels = parts.filter(p => p.mat === "rubber" && p.wide && Math.hypot(p.pos[0] - x, p.pos[2] - z) < 1);
  assert.equal(wheels.length, 4, `wheels on the cart at ${x}, ${z}`);
  for (const wheel of wheels) {
    const box = new Box3().setFromArray(wheel.pos), ray = new Ray(box.getCenter(new Vector3()), new Vector3(0, -1, 0));
    let y = -Infinity;
    for (const p of ground) {
      const v = (i: number) => new Vector3().fromArray(p.pos, p.idx[i] * 3);
      for (let i = 0; i < p.idx.length; i += 3) {
        const hit = ray.intersectTriangle(v(i), v(i + 1), v(i + 2), false, new Vector3());
        if (hit) y = Math.max(y, hit.y);
      }
    }
    assert(Math.abs(box.min.y - y) < 0.002, `cart at ${x}, ${z}, tyre at ${box.min.y}, ground at ${y}`);
  }
}
const rail = parts.find(p => p.mat === "chrome" && p.wide && p.pos[0] > HOTEL_POOL.x && p.pos[0] < HOTEL_POOL.x + HOTEL_POOL.halfWidth && p.pos[2] > HOTEL_POOL.z && p.pos[2] < HOTEL_POOL.z + 6 && p.pos.some((v, i) => i % 3 === 1 && v < 0));
assert(rail?.wide, "handrail at the pool steps");
for (let i = rail.pos.length - rail.wide * 3; i < rail.pos.length; i += 3) {
  const gap: number = rail.pos[i + 1] - hotelPoolBed(rail.pos[i], rail.pos[i + 2]) - UP;
  assert(gap <= 0 && gap > -0.02, `pool rail ends ${Math.round(gap * 1000)} mm above the bed`);
}
console.log("Mar Azul: eight wheels and the pool handrail touch down");
