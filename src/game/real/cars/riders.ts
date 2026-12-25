// The people in the cars. What is here so far:
//
//   const me = makeDriver(hero);                       // once; `hero` is the learner (hero.ts)
//   me.drive(dt, car, { going, side, ahead }, cam, h); // every frame at the wheel, after the car has its place and car.go(): instead of hero.update
//   me.hop(dt, car, { out: false, k, at, yaw }, cam, h);   // getting in, while the game's phase is "in": `k` 0 to 1 = max(0, phaseT - wait) / OVER (INTO: closed cars),
//                                                      // `at`, `yaw`: where they stood (Rides.from) and which way they looked; then me.drive (it settles by itself)
//   me.hop(dt, car, { out: true, k, at, yaw }, cam, h);    // getting out, phase "out": `at`: where they will stand (Rides.to), `yaw`: away from the car
//   me.leave();                                        // back on their feet (hero.update goes on from there)
//   (while they are in the car: no soft shade for hero.root from the townspeople, folk.update(…, others) without it)
//   me.door                                            // 0 to 1: how far the car's door is open just now, for closed cars (which: me.side, 1 left, -1 right)
//
// `car`: a RealCar (types.ts), `going` as given to car.go, `side`: how hard it goes to the left and `ahead`: how hard it speeds up (m/s²; the
// game's Motion has them as yaw * pace and surge), `cam`, `h`: as for hero.update. Shadows as ever: hero.shadow or castWalker.
import * as THREE from "three";
import type { Hero } from "../hero";
import { fingersOf } from "./fingers";
import { hop, keep, openDoor, plan, type Kept, type Way } from "./hop";
import { HAND, Puppet, Q4, SIDE, V3, clamp, near, type V } from "./puppet";
import { REST, Sitter, type Drive } from "./seat";
import type { RealCar } from "./types";

export type { Drive } from "./seat";
const m4 = new THREE.Matrix4(), mi = new THREE.Matrix4(), q1 = Q4(), v1 = V3(), one = V3(1, 1, 1);
/** How far a car's steering wheel is turned, to the left more than 0. */
export function wheelTurn(car: RealCar): number { const q = car.wheel.quaternion; car.wheel.updateWorldMatrix(true, false); const a = 2 * Math.atan2(q.z, q.w), t = a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; v1.set(0, 0, 1).transformDirection(car.wheel.matrixWorld).transformDirection(m4.copy(car.body.matrixWorld).invert()); return v1.z < 0 ? t : -t; }

/** `out`: out of the car (or into it), `k`: how far (0 to 1), `at`: the place beside the car, `yaw`: which way they look there. */
export interface Step { out: boolean; k: number; at: V; yaw: number }
/** How long the way over a door takes, and the step into a closed car (s; the game waits for it: `HOPS` in rides/Rides.ts, set by drive/index.ts). */
export const OVER = 1.5, INTO = 1.15;
/** That time, as the way over the door goes: slowly off, quicker over it. */
export const pace = (k: number) => 0.3 * k + 0.7 * k * k * (3 - 2 * k);
export interface Driver { readonly hero: Hero; readonly sitter: Sitter; readonly puppet: Puppet; /** a place in the world they look at */ look: V | null; door: number; side: 1 | -1; drive(dt: number, car: RealCar, d: Drive, cam: THREE.PerspectiveCamera, h: number): void; hop(dt: number, car: RealCar, s: Step, cam: THREE.PerspectiveCamera, h: number): void; leave(): void }
export function makeDriver(hero: Hero): Driver {
  const move = hero.move, J = move.J.map((j) => [j.x, j.y, j.z]), p = new Puppet(J.slice(0, 22), (move.parents as number[]).slice(0, 22)), skin = hero.root.getObjectByName("hero-skin") as THREE.SkinnedMesh, F = [0, 1].map((s) => fingersOf(skin, J, HAND + s * SIDE)); p.hands = F.map((f) => f.paw); const sit = new Sitter(p, hero.who === "man", hero.who === "man" ? 1 : 2), wind = V3(), look = V3(), still: Drive = { going: { v: 0, steer: 0 }, side: 0, ahead: 0 };
  // `u`: 1 sitting, 0 standing, between the two on the way
  let car: RealCar | null = null, d: Drive = still, u = 1, A: Kept | null = null, B: Kept | null = null, W: Way | null = null, own = false; const at = V3(), place = { at: V3(), rot: 0 };
  const stand = () => { for (let i = 0; i < p.n; i++) p.L[i].copy(move.L[i]); p.hip.copy(move.hip).add(p.J[0]); mi.copy(car!.body.matrixWorld).invert(); const y = new THREE.Euler().setFromQuaternion(hero.root.quaternion, "YXZ").y - new THREE.Euler().setFromRotationMatrix(car!.body.matrixWorld, "YXZ").y; A = keep(p, at.copy(hero.root.position).applyMatrix4(mi), y, A ?? undefined); A.fingers = [REST, REST]; };
  const over = (dt: number) => {
    if (!car) return; sit.look = self.look ? look.copy(self.look).applyMatrix4(mi.copy(car.body.matrixWorld).invert()) : null; if (own) stand(); sit.update(dt, car.cockpit, "driver", d, wheelTurn(car)); place.at.copy(sit.o); place.rot = 0;
    if (u < 1 && A) { B = keep(p, sit.o, 0, B ?? undefined); B.fingers = sit.fingers; if (!W) W = plan(p, A, B, car.cockpit, car.roofed); self.side = W.side; hop(p, A, B, W, u, place); } self.door = car.roofed && W && u < 1 ? openDoor(u) : 0;
    for (let i = 0; i < p.n; i++) move.L[i].copy(p.L[i]); move.hip.copy(p.hip).sub(p.J[0]); F.forEach((f) => f.paw.turns.forEach((q, i) => q.forEach((t, k) => { f.bones[i][k].quaternion.copy(t); if (f.at) move.L[f.at[i][k]].copy(t); }))); m4.makeRotationY(place.rot).setPosition(place.at).premultiply(car.body.matrixWorld).decompose(hero.root.position, hero.root.quaternion, one);
  };
  /** (the wind comes over the windscreen: less of it than there is outside) */
  const blow = (dt: number, v: number, side: number, roofed: boolean) => { wind.x = near(wind.x, -side * (roofed ? 0.04 : 0.22), dt, 3); wind.y = near(wind.y, Math.abs(v) * (roofed ? 0.015 : 0.085), dt, 3); wind.z = near(wind.z, roofed ? -v * 0.035 : -v * 0.46, dt, 3); hero.wind = wind; };
  const self: Driver = { hero, sitter: sit, puppet: p, look: null, door: 0, side: 1,
    drive(dt, c, w, cam, h) { if (car !== c) { car = c; sit.still(); u = 1; } d = w; own = false; if (u < 1) u = Math.min(1, u + dt / 1.9); else W = null; hero.over = over; hero.air = null; c.body.updateWorldMatrix(true, false); blow(dt, w.going.v, w.side, c.roofed); hero.update(dt, 0, 0, cam, h); },
    hop(dt, c, s, cam, h) {
      if (car !== c || (!own && s.out)) { if (car !== c) { car = c; sit.still(); } W = null; if (s.out) (move as unknown as { was: V }).was.x = 1e6; } own = true; d = still; u = s.out ? 1 - pace(clamp(s.k, 0, 1)) : 0.88 * pace(clamp(s.k, 0, 1)); hero.over = over; hero.air = null; c.body.updateWorldMatrix(true, false); blow(dt, 0, 0, c.roofed);
      // (they stand where the game has them: the figure's own way of standing there is one end of the way)
      hero.root.position.copy(s.at); if (hero.ground) hero.root.position.y = hero.ground(s.at.x, s.at.z); hero.root.rotation.set(0, s.yaw, 0); hero.update(dt, 0, 0, cam, h); },
    leave() { car = null; W = null; own = false; self.door = 0; hero.over = null; hero.wind = null; hero.root.rotation.set(0, new THREE.Euler().setFromQuaternion(hero.root.quaternion, "YXZ").y, 0); F.forEach((f) => f.bones.forEach((q) => q.forEach((b) => b.quaternion.identity()))); },
  }; return self;
}
