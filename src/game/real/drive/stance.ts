// How a car stands on this town's ground. The game knows a flat street and where a car is on it, how far its springs are
// up and how it leans; here the kerbs, pavements, topes and the beach have their heights: each wheel rolls over them as a
// wheel does (its round edge meets the step first) on a spring and a damper of its own, and the body is a weight on those
// four: over a tope the front comes up first and softly, then the back; it leans out of a bend and rocks once when the car
// has stopped. Numbers without a browser: tools/real/springs.ts.
import * as THREE from "three";
import { groundY, onRoad, ROAD_Y } from "../town/ground";
import { rise } from "../far/plan";
import { exitY, land } from "./exits";
import { ADOQUIN } from "../town/plan";

/** The topes: a hump of concrete across the street (the same as in town/props.ts; the third: exits.ts). x, z from, z to. */
export const HUMPS: [number, number, number][] = [[12, -12.6, -3.4], [46, -12.6, -3.4], [28, -59.1, -50.9]];
const PROFILE = [[0.55, 0], [0.3, 0.054], [0, 0.074], [-1, 0.074]];
/** Harbor Road crosses the beach and continues straight to the eastern crest. */
export const coastRoad = (x: number, z: number) => x > 123 && z < -66.3 &&
  (x <= 182 ? onRoad(x, z) : x <= 214 && Math.abs(z + 67.5) <= 4.5);

/** The ground under a wheel: the town's, with the topes on it and the beach going down under the sea. */
export function ground(x: number, z: number): number {
  // Both open intervals in the town's road test exclude the join at the hotel.
  if (x === -94 && Math.abs(z + 55) < 4.5) return ROAD_Y;
  // groundY gives the height of the sand *under* this road.
  if (coastRoad(x, z)) return x <= 182 ? ROAD_Y : rise(x, z);
  // far/ground lifts successive roads 4 mm apiece to keep crossings clear.
  // Oak leaves the baked ground at -143.6, earlier than the other two.
  if (x < -143.6 && z > 24 && z < 50) return rise(x, z) + 0.016;
  if (x < -185.6 && z < 0) return rise(x, z) + (z < -28 ? 0.028 : 0.024);
  if (x > 182 && z < 50) return rise(x, z) + (z < -54 ? 0 : z < 0 ? 0.004 : 0.008);
  if (z > 98 && Math.abs(x) < 4.5) return rise(x, z) + 0.012;
  let y = x > 182 || x < -186 || z > 98 ? rise(x, z) : x < -91 ? exitY(x, z) ?? land(x, z) : groundY(x, z);
  // (the pier's boards and the steps down to the sand are no way for a car: it drives on what lies under them)
  if (z < -66.6 && x <= 182) { y = z > -68.5 ? 0.03 + (z + 66.3) * 0.014 : z > -70.6 ? (z + 68.5) * 0.024 : z > -72.4 ? -0.05 + (z + 70.6) * 0.072 : z > -75 ? -0.18 + (z + 72.4) * 0.0923 : -0.42 + (z + 75) * 0.106; }
  else for (const [a, z0, z1] of HUMPS) { const d = Math.abs(x - a); if (d < 0.55 && z > z0 && z < z1) { for (let i = 1; i < 4; i++) if (d >= PROFILE[i][0]) { const [d0, y0] = PROFILE[i - 1], [d1, y1] = PROFILE[i]; y += y0 + ((y1 - y0) * (d0 - d)) / (d0 - d1); break; } } }
  return y;
}
const S = [-0.86, -0.62, -0.34, 0.34, 0.62, 0.86];
/** How high a wheel of radius `r` stands at (x, z), rolling along (dx, dz): over a step it rises before its middle is there. */
export function rolls(x: number, z: number, dx: number, dz: number, r: number): number {
  const flat = ground(x, z);
  let y = flat;
  for (const s of S) {
    const g = ground(x + dx * s * r, z + dz * s * r);
    if (g <= y) continue;
    // At a kerb, find where the tyre actually meets the edge. Flat ground needs no more samples.
    let hi = s;
    if (g - flat > 0.04) {
      let lo = 0;
      for (let i = 0; i < 4; i++) {
        const mid = (lo + hi) / 2;
        if (ground(x + dx * mid * r, z + dz * mid * r) > g - 0.006) hi = mid;
        else lo = mid;
      }
    }
    y = Math.max(y, g + (Math.sqrt(1 - hi * hi) - 1) * r);
    if (y > flat + 0.035 && hi * hi < 0.001) break;
  }
  return y;
}

/** Where a car is, as the game has it: its middle, its heading; `side`, `ahead`: how hard it goes to the left and speeds up (m/s²: its weight leans and nods by that); `up`, `pitch`, `roll`: what else is done to its body (a knock, the sea). */
export interface Place { x: number; z: number; heading: number; side?: number; ahead?: number; up: number; pitch: number; roll: number; /** (in the sea) how high the game has its floor over the sea's own level there; else null */ afloat?: number | null }
export interface Wheels { /** front and back axle (z), half the track, radius */ front: number; back: number; side: number; r: number }
/** What a car is like on its springs: how quick they are (Hz, in front; the back ones a tenth quicker, so that both ends come to rest together), how well damped, how far it leans in a bend and nods when it brakes (radians for each m/s²). */
export interface Ride4 { hz: number; damp: number; lean: number; nod: number }
const SEDAN: Ride4 = { hz: 1.38, damp: 0.31, lean: 0.0088, nod: 0.0048 }, RIDES: Record<string, Ride4> = {
  convertible: { hz: 1.36, damp: 0.31, lean: 0.0098, nod: 0.0052 }, beetle: { hz: 1.55, damp: 0.31, lean: 0.0092, nod: 0.0052 }, hatchback: { hz: 1.5, damp: 0.38, lean: 0.0082, nod: 0.0058 }, suv: { hz: 1.32, damp: 0.36, lean: 0.0105, nod: 0.0062 }, pickup: { hz: 1.48, damp: 0.32, lean: 0.0094, nod: 0.006 }, van: { hz: 1.28, damp: 0.36, lean: 0.0112, nod: 0.0056 }, colectivo: { hz: 1.25, damp: 0.35, lean: 0.0112, nod: 0.0055 }, ambulance: { hz: 1.28, damp: 0.36, lean: 0.0112, nod: 0.0056 },
  delivery: { hz: 1.22, damp: 0.38, lean: 0.0104, nod: 0.0046 }, firetruck: { hz: 1.2, damp: 0.4, lean: 0.0092, nod: 0.004 }, garbage: { hz: 1.2, damp: 0.4, lean: 0.0096, nod: 0.004 }, bus: { hz: 1.02, damp: 0.36, lean: 0.0105, nod: 0.0036 },
};
export const rideOf = (model: string): Ride4 => RIDES[model] ?? SEDAN;
/** The street is never quite flat: some millimetres up and down, longer and shorter waves, another one under each side. */
const rough = (x: number, z: number) => 0.0034 * Math.sin(x * 0.83 + z * 0.61 + Math.sin(z * 0.37) * 1.7) + 0.0022 * Math.sin(x * 2.1 - z * 2.6 + 1.3) + 0.0012 * Math.sin(x * 5.3 + z * 4.1);
const e = new THREE.Euler(0, 0, 0, "YXZ"), q = new THREE.Quaternion(), c = (v: number, a: number) => Math.max(-a, Math.min(a, v));
/** how far a spring gives (up into the arch) and lets go (m); towards the end it gets hard */
const IN = 0.078, OUT = 0.085;
/** How much a street makes a car tremble: laid bricks fully, asphalt a fifth of it. */
export const cobbled = (x: number, z: number) => (ADOQUIN.some(([a, b, c1, d]) => x > a && x < c1 && z > b && z < d) ? 1 : 0.2);
/** Something that shakes at `hz` and grows and fades by itself as the stones come (`s`: metres driven, `t`: seconds, `k`: which one); -1 to 1. */
const buzz = (t: number, s: number, hz: number, k: number) => Math.sin(6.2832 * hz * t + k * 2.4 + 0.9 * Math.sin(s * 0.7 + k)) * (0.62 + 0.38 * Math.sin(s * (0.9 + k * 0.13) + k * 5.1) * Math.sin(s * 0.31 + k * 1.7));
/** What a push along (or across) does: the game speeds up and brakes gently in town (3 and 5 m/s²), so little pushes count for more here and hard ones for no more than a car can lean. */
const felt = (a: number, a0: number, most: number) => most * Math.tanh(a / a0);
export class Stance {
  /** the ground right under each wheel over the plane the wheels stand on, and how far the wheel is off it (m) */ readonly spot = [0, 0, 0, 0]; readonly lift = [0, 0, 0, 0];
  /** each wheel over (or under) the car's plane: front left, front right, back left, back right */
  readonly wheel = [0, 0, 0, 0]; readonly at = new THREE.Vector3(); readonly turn = new THREE.Quaternion(); /** the body on its springs, against the wheels' plane */ readonly body = { y: 0, pitch: 0, roll: 0 };
  /** how fast the body goes up or down (m/s): for whoever sits in it */ bump = 0; /** somebody's weight on one side (0 to 1) and on which (1 left): as they get in the car sinks by 1.5 cm there */ load = 0; loadSide = 1; private sat = 0; pitch = 0; roll = 0; y = 0; ride: Ride4 = SEDAN;
  private s = { y: 0, p: 0, r: 0, vy: 0, vp: 0, vr: 0 }; private h = [0, 0, 0, 0]; private hv = [0, 0, 0, 0]; private g = [0, 0, 0, 0]; private fresh = true; heading = 0; private was = { x: 1e6, z: 0, h: 0 }; private push = { side: 0, ahead: 0 }; /** the tremble over laid stones: how strong (0 to 1), its clock, metres driven, what the wheels and the body do of it just now */ private hum = 0; private humT = 0; private humS = 0; private hop = [0, 0, 0, 0]; private shiver = { y: 0, pitch: 0, roll: 0 };
  snap() { this.fresh = true; }
  /** false: nothing has changed since the last time */
  place(dt: number, P: Place, W: Wheels): boolean {
    const gone = Math.hypot(P.x - this.was.x, P.z - this.was.z), jump = gone > 3, still = !this.fresh && P.x === this.was.x && P.z === this.was.z && P.heading === this.was.h; this.was.x = P.x; this.was.z = P.z; this.was.h = P.heading;
    const s = this.s, R = this.ride, h = this.h, hv = this.hv, g = this.g, fx = Math.sin(P.heading), fz = Math.cos(P.heading), side = felt(P.side ?? 0, 5.5, 7.4), ahead = (P.ahead ?? 0) > 0 ? felt(P.ahead!, 4.2, 6.9) : felt(P.ahead ?? 0, 6.5, 9.9), F = this.push, heavy = Math.abs(this.load - this.sat) > 1e-3;
    if (still && !heavy && P.afloat == null && !P.up && !P.pitch && !P.roll && Math.abs(side) + Math.abs(ahead) + Math.abs(F.side) + Math.abs(F.ahead) < 0.02 && Math.abs(s.vy) + Math.abs(s.vp) + Math.abs(s.vr) < 2e-3 && Math.abs(this.body.y) + Math.abs(this.body.pitch) + Math.abs(this.body.roll) < 1e-3 && this.hum < 0.01) return false;
    // ---- the four wheels: over whatever lies there at once, down again as fast as their springs push them
    const u = [W.front, W.front, W.back, W.back], v = [W.side, -W.side, W.side, -W.side], stop = this.fresh || jump; for (let i = 0; i < 4; i++) { const x = P.x + fx * u[i] + fz * v[i], z = P.z + fz * u[i] - fx * v[i]; let y = rolls(x, z, fx, fz, W.r) + (P.afloat == null ? rough(x, z) : 0); if (P.afloat != null && P.afloat > y) y = P.afloat; if (stop) { h[i] = y; hv[i] = 0; } g[i] = y; }
    if (stop) { const f = (h[0] + h[1]) / 2, b = (h[2] + h[3]) / 2, L = W.front - W.back; s.y = b + ((f - b) * -W.back) / L; s.p = -Math.atan2(f - b, L); s.r = Math.atan2((h[0] + h[2] - h[1] - h[3]) / 2, 2 * W.side); s.vy = s.vp = s.vr = 0; F.side = side; F.ahead = ahead; this.fresh = false; this.sat = this.load; s.y -= 0.008 * this.sat; s.r -= this.loadSide * 0.0095 * this.sat; }
    // ---- the body: a spring and a damper at each corner push it; how it leans and nods is its own weight, that does not stop when the car does
    const was = s.y, n = Math.max(1, Math.ceil(dt / 0.006)), from = h.slice(); if (dt > 0) for (let j = 0; j < n; j++) {
      const d = dt / n, k = (j + 1) / n; F.side += (side - F.side) * (1 - Math.exp(-d * 9)); F.ahead += (ahead - F.ahead) * (1 - Math.exp(-d * 10)); this.sat += (this.load - this.sat) * (1 - Math.exp(-d * 14)); const ws = (6.2832 * R.hz) ** 2 * this.sat; let ay = -0.008 * ws, ap = 0, ar = 0;
      for (let i = 0; i < 4; i++) {
        const to = from[i] + (g[i] - from[i]) * k, last = h[i]; if (to >= last) { h[i] = to; hv[i] = Math.min(2.2, (to - last) / d); } else { hv[i] = Math.max(Math.min(hv[i], 0.4) - 46 * d, (to - last) / d); h[i] = Math.max(to, last + hv[i] * d); }
        const w = 6.2832 * R.hz * (i > 1 ? 1.1 : 1), corner = s.y - s.p * u[i] + s.r * v[i], cv = s.vy - s.vp * u[i] + s.vr * v[i], x = h[i] - corner, hard = x > IN * 0.6 ? (x - IN * 0.6) * 160 + Math.max(0, x - IN) * 4200 : x < -OUT * 0.6 ? (x + OUT * 0.6) * 340 : 0;
        // (a damper lets a wheel go up quickly and holds the body back when it comes up)
        const rel = c(hv[i], 1.1) - cv, a = w * w * x + hard + 2 * w * R.damp * (rel > 0 ? 0.53 : 2.28) * rel; ay += a / 4; ap -= (a / 4) * u[i]; ar += (a / 4) * v[i];
      }
      const kp = Math.max(0.8, -W.front * W.back * 0.92), kr = W.side * W.side * 0.86, wp = 6.2832 * R.hz * 1.05, a2 = (W.front * W.front + W.back * W.back) / 2 / kp, sw = 6.2832 * R.hz;
      s.vy += ay * d; s.y += s.vy * d; s.vp += (ap / kp - F.ahead * R.nod * wp * wp * a2) * d; s.p += s.vp * d; s.vr += (ar / kr + F.side * R.lean * sw * sw / 0.86 - this.loadSide * 0.0095 * ws / 0.86) * d; s.r += s.vr * d;
    }
    // ---- the plane the wheels stand on, and what is left over for each of them
    const w = this.wheel, L = W.front - W.back, f = (h[0] + h[1]) / 2, b = (h[2] + h[3]) / 2, y = b + ((f - b) * -W.back) / L, pitch = -Math.atan2(f - b, L), roll = Math.atan2((h[0] + h[2] - h[1] - h[3]) / 2, 2 * W.side), left = (h[0] - h[1] - h[2] + h[3]) / 4; w[0] = w[3] = left; w[1] = w[2] = -left;
    // ---- the stones: every wheel hops by itself (2 to 3 mm, 10 to 13 times a second), the body trembles on top of its slow springs (3 to 5 mm, 6 to 9 times a second); nothing of it when the car stands
    const D = this.shiver, y0 = D.y; if (dt > 0) { const v = jump || this.fresh ? 0 : gone / dt, to = P.afloat != null ? 0 : cobbled(P.x, P.z) * Math.min(1, Math.max(0, (v - 0.4) / 4.6)); this.hum += (to - this.hum) * (1 - Math.exp(-dt * (v < 0.3 ? 14 : 7))); this.humT += dt; this.humS = (this.humS + Math.min(gone, 3)) % 6283; }
    { const k = this.hum, T = this.humT, S = this.humS, heavy = R.hz < 1.24 ? 0.7 : 1; for (let i = 0; i < 4; i++) this.hop[i] = k * 0.0026 * buzz(T, S - u[i], 10.3 + i * 0.83, i + 1); D.y = k * heavy * (0.0031 * buzz(T, S, 7.1, 5) + 0.0016 * buzz(T, S, 8.9, 6)); D.pitch = k * heavy * (0.0011 * buzz(T, S, 6.3, 7) + 0.0005 * buzz(T, S, 9.1, 8)); D.roll = k * heavy * (0.0024 * buzz(T, S, 6.8, 9) + 0.0011 * buzz(T, S, 8.3, 10)); for (let i = 0; i < 4; i++) w[i] += this.hop[i]; }
    this.bump = dt > 0 ? (s.y - was + 0.5 * (D.y - y0)) / dt : 0; this.y = y; this.pitch = pitch; this.roll = roll; for (let i = 0; i < 4; i++) { const x = P.x + fx * u[i] + fz * v[i], z = P.z + fz * u[i] - fx * v[i], G = ground(x, z); this.spot[i] = G - (y - pitch * u[i] + roll * v[i]); this.lift[i] = P.afloat != null ? 1 : Math.max(0, h[i] - rough(x, z) - G); } this.at.set(P.x, y, P.z); this.heading = P.heading; this.turn.setFromEuler(e.set(pitch, this.heading, roll));
    this.body.y = c(s.y - y + P.up, 0.12) + D.y; this.body.pitch = c(s.p - pitch + P.pitch, 0.13) + D.pitch; this.body.roll = c(s.r - roll + P.roll, 0.13) + D.roll; return true;
  }
  /** puts a car there */
  to(root: THREE.Object3D, body: THREE.Object3D) { root.position.copy(this.at); root.quaternion.copy(this.turn); body.position.y = this.body.y; body.quaternion.copy(q.setFromEuler(e.set(this.body.pitch, 0, this.body.roll))); }
}
