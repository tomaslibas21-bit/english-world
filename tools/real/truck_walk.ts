// Meet the announcement truck on foot on all four streets and bends, as the learner and as a passer-by.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/truck_walk.ts
import { Vector3 } from "three";
import { PerifoneoTruck } from "../../src/game/ads/truck";
import { Walkers } from "../../src/game/real/drive/walkers";
import { Feet } from "../../src/game/real/feet";
import { townGround } from "../../src/game/real/town/solid";
import type { Folk, One, Spot } from "../../src/game/real/folk";
import type { Ambient } from "../../src/game/ambient";

const truck = new PerifoneoTruck();
for (const hz of [20, 60]) {
  const dt = 1 / hz;
  truck.start(0);
  const route = [];
  for (let i = 0; truck.update(i * dt, true); i++) {
    const { x, z } = truck.mesh.position;
    route.push({ x, z, h: truck.mesh.rotation.y, v: 5.2, hl: 2.275, hw: 0.892, truck: true, calling: false });
  }
  let c = route[0];
  const ground = townGround(() => [{ ...c, model: "pickup", rot: c.h - Math.PI / 2 }]);
  let hero = Infinity, walker = Infinity, jump = 0, tested = 0;
  for (let j = 0; j < route.length; j += hz / 10) for (const offset of [-1.2, -0.6, 0, 0.6, 1.2]) {
    const r = route[j], x = r.x + offset * Math.cos(r.h), z = r.z - offset * Math.sin(r.h);
    if (ground.floor!(x, z) === null || ground.room!(x, z, 0, 0.3) < 0.3) continue;
    tested++;
    const p = new Vector3(x, 0, z), held = p.clone(), people: One[] = [];
    const w = { kind: "walk", ch: { root: { position: held } }, heading: 0 };
    const folk = { people, add(s: Spot) { const o = { s, v: 0, start: 0 } as One; people.push(o); return o; } };
    const walkers = new Walkers(folk as unknown as Folk, { walkers: [w] } as unknown as Ambient, []);
    const o = people[0], feet = new Feet();
    feet.truck = () => c;
    feet.ground = ground;
    // Two seconds before the truck gets here to two seconds after, wrapping over the start of the round.
    for (let i = j - 2 * hz; i <= j + 2 * hz; i++) {
      c = route[(i + route.length) % route.length];
      const before = p.clone(), ox = o.x, oz = o.z;
      feet.move(before, p, 0, dt);
      walkers.cars = [c]; walkers.yield(dt, [c]); o.s.led!(o, dt);
      const s = Math.sin(c.h), k = Math.cos(c.h);
      const gap = (a: { x: number; z: number }) => Math.max(Math.abs((a.x - c.x) * k - (a.z - c.z) * s) - c.hw,
        Math.abs((a.x - c.x) * s + (a.z - c.z) * k) - c.hl);
      hero = Math.min(hero, gap(p)); walker = Math.min(walker, gap(o));
      jump = Math.max(jump, before.distanceTo(p), Math.hypot(o.x - ox, o.z - oz));
    }
  }
  console.log(hz, "Hz,", tested, "starts, least distance to body", hero.toFixed(3), walker.toFixed(3), "largest step", jump.toFixed(3));
  if (tested < 2000 || hero < 0.29 || walker < 0.29 || jump > 4 * dt) process.exitCode = 1;
}
truck.dispose();
