// The people in the cars. What is here so far:
//
//   const me = makeDriver(hero);                       // once; `hero` is the learner (hero.ts)
//   me.drive(dt, car, { going, side, ahead }, cam, h); // every frame at the wheel, after the car has its place and car.go(): instead of hero.update
//   me.leave();                                        // back on their feet (hero.update goes on from there)
//
// `car`: a RealCar (types.ts), `going` as given to car.go, `side`: how hard it goes to the left and `ahead`: how hard it speeds up (m/s²; the
// game's Motion has them as yaw * pace and surge), `cam`, `h`: as for hero.update. Shadows as ever: hero.shadow or castWalker.
import * as THREE from "three";
import type { Hero } from "../hero";
import { growFingers } from "./fingers";
import { HAND, PEL, Puppet, Q4, SIDE, V3, near, type V } from "./puppet";
import { Sitter, type Drive } from "./seat";
import type { RealCar } from "./types";

export type { Drive } from "./seat";
const m4 = new THREE.Matrix4(), q1 = Q4(), v1 = V3(), one = V3(1, 1, 1);
/** How far a car's steering wheel is turned, to the left more than 0. */
export function wheelTurn(car: RealCar): number { const q = car.wheel.quaternion; car.wheel.updateWorldMatrix(true, false); const a = 2 * Math.atan2(q.z, q.w), t = a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; v1.set(0, 0, 1).transformDirection(car.wheel.matrixWorld).transformDirection(m4.copy(car.body.matrixWorld).invert()); return v1.z < 0 ? t : -t; }

export interface Driver { readonly hero: Hero; readonly sitter: Sitter; readonly puppet: Puppet; /** a place in the world they look at */ look: V | null; drive(dt: number, car: RealCar, d: Drive, cam: THREE.PerspectiveCamera, h: number): void; leave(): void }
export function makeDriver(hero: Hero): Driver {
  const J = hero.move.J.map((j) => [j.x, j.y, j.z]), p = new Puppet(J, hero.move.parents as number[]), skin = hero.root.getObjectByName("hero-skin") as THREE.SkinnedMesh, F = [0, 1].map((s) => growFingers(skin, J, HAND + s * SIDE)); p.hands = F.map((f) => f.paw); const sit = new Sitter(p, hero.who === "man", hero.who === "man" ? 1 : 2), wind = V3(), look = V3(); let car: RealCar | null = null, d: Drive | null = null;
  const lay = () => F.forEach((f) => f.paw.turns.forEach((q, i) => q.forEach((t, k) => f.bones[i][k].quaternion.copy(t)))), over = (dt: number) => { if (!car || !d) return; const M = hero.move; sit.look = self.look ? look.copy(self.look).applyMatrix4(m4.copy(car.body.matrixWorld).invert()) : null; sit.update(dt, car.cockpit, "driver", d, wheelTurn(car)); for (let i = 0; i < p.n; i++) M.L[i].copy(p.L[i]); M.hip.copy(p.hip).sub(p.J[0]); lay(); };
  const self: Driver = { hero, sitter: sit, puppet: p, look: null,
    drive(dt, c, w, cam, h) {
      if (car !== c) { car = c; sit.still(); } d = w; hero.over = over; hero.air = null; const S = c.cockpit.driver; c.body.updateWorldMatrix(true, false); m4.makeTranslation(S.hip[0], 0, S.hip[2]).premultiply(c.body.matrixWorld).decompose(hero.root.position, hero.root.quaternion, one);
      // (the wind comes over the windscreen: less of it than there is outside)
      const v = w.going.v; wind.x = near(wind.x, -w.side * 0.35, dt, 3); wind.y = near(wind.y, Math.abs(v) * 0.16, dt, 3); wind.z = near(wind.z, c.roofed ? -v * 0.12 : -v * 0.62, dt, 3); hero.wind = wind; q1.copy(hero.root.quaternion); hero.update(dt, 0, 0, cam, h);
    },
    leave() { car = d = null; hero.over = null; hero.wind = null; hero.root.rotation.set(0, new THREE.Euler().setFromQuaternion(hero.root.quaternion, "YXZ").y, 0); F.forEach((f) => f.bones.forEach((q) => q.forEach((b) => b.quaternion.identity()))); },
  }; void PEL; return self;
}
