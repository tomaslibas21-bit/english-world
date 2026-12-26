// Put a learner and one of the game's walkers on the loudspeaker truck's centreline on Center Street.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/truck_walk.ts
import { Vector3 } from "three";
import { Walkers } from "../../src/game/real/drive/walkers";
import { Feet } from "../../src/game/real/feet";
import { townGround } from "../../src/game/real/town/solid";
import type { Folk, One, Spot } from "../../src/game/real/folk";
import type { Ambient } from "../../src/game/ambient";

for (const hz of [20, 60]) {
  const x = 2.1, z = 18, h = Math.PI, dt = 1 / hz;
  const p = new Vector3(x, 0, z), held = p.clone(), people: One[] = [];
  const w = { kind: "walk", ch: { root: { position: held } }, heading: 0 };
  const folk = { people, add(s: Spot) { const o = { s, v: 0, start: 0 } as One; people.push(o); return o; } };
  const walkers = new Walkers(folk as unknown as Folk, { walkers: [w] } as unknown as Ambient, []);
  const o = people[0], feet = new Feet();
  const c = { x, z, h, v: 5.2, hl: 2.275, hw: 0.892, truck: true, calling: false };
  Object.assign(feet, { truck: () => c });
  feet.ground = townGround(() => [{ ...c, model: "pickup", rot: h - Math.PI / 2 }]);
  let hero = Infinity, walker = Infinity, jump = 0;
  for (let i = 0; i < hz * 4; i++) {
    c.z = z + 10 - i * dt * c.v;
    const before = p.clone(), ox = o.x, oz = o.z;
    feet.move(before, p, 0, dt);
    walkers.cars = [c]; walkers.yield(dt, [c]); o.s.led!(o, dt);
    const gap = (a: { x: number; z: number }) => Math.max(Math.abs(a.x - x) - c.hw, Math.abs(a.z - c.z) - c.hl);
    hero = Math.min(hero, gap(p)); walker = Math.min(walker, gap(o));
    jump = Math.max(jump, before.distanceTo(p), Math.hypot(o.x - ox, o.z - oz));
  }
  console.log(hz, "Hz, least distance to body", hero.toFixed(3), walker.toFixed(3), "largest step", jump.toFixed(3));
  if (hero < 0.29 || walker < 0.29 || jump > 4 * dt) process.exitCode = 1;
}
