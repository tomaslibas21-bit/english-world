// How a car stands on this town's ground. The game knows a flat street and where a car is on it, how far its springs are
// up and how it leans; here the kerbs, pavements, topes and the beach have their heights: each wheel rolls over them as a
// wheel does (its round edge meets the step first), the car's plane goes through the four of them, and the body follows a
// little later on its springs.
import * as THREE from "three";
import { groundY, onRoad } from "../town/ground";
import { rise } from "../far/plan";
import { exitY, land } from "./exits";

/** The topes: a hump of concrete across the street (the same as in town/props.ts; the third: exits.ts). x, z from, z to. */
export const HUMPS: [number, number, number][] = [[12, -12.6, -3.4], [46, -12.6, -3.4], [28, -59.1, -50.9]];
const PROFILE = [[0.55, 0], [0.3, 0.054], [0, 0.074], [-1, 0.074]];
/** The ground under a wheel: the town's, with the topes on it and the beach going down under the sea. */
export function ground(x: number, z: number): number {
  let y = x > 182.5 || x < -186 || z > 98 ? rise(x, z) : x < -91 ? exitY(x, z) ?? (x < -146 && z > 24 ? Math.max(rise(x, z), land(x, z)) : land(x, z)) : groundY(x, z);
  // (the pier's boards and the steps down to the sand are no way for a car: it drives on what lies under them)
  if (z < -66.6 && !(x > 123 && (x > 182.5 || onRoad(x, z)))) { y = z > -68.5 ? 0.03 + (z + 66.3) * 0.014 : z > -70.6 ? (z + 68.5) * 0.024 : z > -72.4 ? -0.05 + (z + 70.6) * 0.072 : z > -75 ? -0.18 + (z + 72.4) * 0.0923 : -0.42 + (z + 75) * 0.106; }
  else for (const [a, z0, z1] of HUMPS) { const d = Math.abs(x - a); if (d < 0.55 && z > z0 && z < z1) { for (let i = 1; i < 4; i++) if (d >= PROFILE[i][0]) { const [d0, y0] = PROFILE[i - 1], [d1, y1] = PROFILE[i]; y += y0 + ((y1 - y0) * (d0 - d)) / (d0 - d1); break; } } }
  return y;
}
const S = [-0.86, -0.62, -0.34, 0.34, 0.62, 0.86];
/** How high a wheel of radius `r` stands at (x, z), rolling along (dx, dz): over a step it rises before its middle is there. */
export function rolls(x: number, z: number, dx: number, dz: number, r: number): number {
  let y = ground(x, z); for (const s of S) { const g = ground(x + dx * s * r, z + dz * s * r) + Math.sqrt(1 - s * s) * r - r; if (g > y) y = g; } return y;
}

/** Where a car is, as the game has it: its middle, its heading; `up`, `pitch`, `roll`: what its springs and the ride do to its body. */
export interface Place { x: number; z: number; heading: number; up: number; pitch: number; roll: number; /** (in the sea) how high the game has its floor over the sea's own level there; else null */ afloat?: number | null }
export interface Wheels { /** front and back axle (z), half the track, radius */ front: number; back: number; side: number; r: number }
const e = new THREE.Euler(0, 0, 0, "YXZ"), q = new THREE.Quaternion();
export class Stance {
  /** each wheel over (or under) the car's plane: front left, front right, back left, back right */
  readonly wheel = [0, 0, 0, 0]; readonly at = new THREE.Vector3(); readonly turn = new THREE.Quaternion(); /** the body on its springs, against the wheels' plane */ readonly body = { y: 0, pitch: 0, roll: 0 };
  /** how fast the body goes up or down (m/s): for whoever sits in it */ bump = 0; pitch = 0; roll = 0; y = 0;
  private s = { y: 0, p: 0, r: 0, vy: 0, vp: 0, vr: 0 }; private fresh = true; private was = { x: 1e6, z: 0, h: 0 };
  snap() { this.fresh = true; }
  /** false: nothing has changed since the last time */
  place(dt: number, P: Place, W: Wheels): boolean {
    const jump = Math.hypot(P.x - this.was.x, P.z - this.was.z) > 3, still = !this.fresh && P.x === this.was.x && P.z === this.was.z && P.heading === this.was.h; this.was.x = P.x; this.was.z = P.z; this.was.h = P.heading;
    const s = this.s, fx = Math.sin(P.heading), fz = Math.cos(P.heading);
    if (still && P.afloat == null && !P.up && !P.pitch && !P.roll && Math.abs(s.vy) + Math.abs(s.vp) + Math.abs(s.vr) < 2e-3 && Math.abs(s.y - this.y) < 1e-3 && Math.abs(this.body.y) + Math.abs(this.body.pitch) + Math.abs(this.body.roll) < 1e-3) return false;
    const h = this.wheel; for (let i = 0; i < 4; i++) { const u = i < 2 ? W.front : W.back, v = i % 2 ? -W.side : W.side; h[i] = rolls(P.x + fx * u + fz * v, P.z + fz * u - fx * v, fx, fz, W.r); }
    const L = W.front - W.back, f = (h[0] + h[1]) / 2, b = (h[2] + h[3]) / 2, m = (h[0] + h[1] + h[2] + h[3]) / 4; let y = b + (f - b) * (-W.back / L), pitch = -Math.atan2(f - b, L), roll = Math.atan2((h[0] + h[2] - h[1] - h[3]) / 2, 2 * W.side);
    // (four points are seldom in one plane: what is left over each wheel does by itself)
    for (let i = 0; i < 4; i++) { const u = i < 2 ? 1 : -1, v = i % 2 ? -1 : 1; h[i] -= m + (u * (f - b)) / 2 + (v * (h[0] + h[2] - h[1] - h[3])) / 4; } { const d = (h[0] - h[1] - h[2] + h[3]) / 4; h[0] = h[3] = d; h[1] = h[2] = -d; }
    if (P.afloat != null && P.afloat > y) { const k = P.afloat - y; y = P.afloat; pitch *= Math.max(0, 1 - k * 4); roll *= Math.max(0, 1 - k * 4); }
    if (this.fresh || jump) { s.y = y; s.p = pitch; s.r = roll; s.vy = s.vp = s.vr = 0; this.fresh = false; }
    // the body's springs: some 1.7 Hz up and down, a bit quicker in pitch and roll, well damped
    const was = s.y; for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.008)); dt > 0 && i < n; i++) { const d = dt / n; s.vy += ((y - s.y) * 150 - s.vy * 11) * d; s.y += s.vy * d; s.vp += ((pitch - s.p) * 190 - s.vp * 13) * d; s.p += s.vp * d; s.vr += ((roll - s.r) * 190 - s.vr * 13) * d; s.r += s.vr * d; }
    this.bump = dt > 0 ? (s.y - was) / dt : 0; this.y = y; this.pitch = pitch; this.roll = roll; this.at.set(P.x, y, P.z); this.turn.setFromEuler(e.set(pitch, P.heading, roll));
    const c = (v: number, a: number) => Math.max(-a, Math.min(a, v)); this.body.y = c(s.y - y + P.up, 0.11); this.body.pitch = c(s.p - pitch + P.pitch, 0.12); this.body.roll = c(s.r - roll + P.roll, 0.13); return true;
  }
  /** puts a car there */
  to(root: THREE.Object3D, body: THREE.Object3D) { root.position.copy(this.at); root.quaternion.copy(this.turn); body.position.y = this.body.y; body.quaternion.copy(q.setFromEuler(e.set(this.body.pitch, 0, this.body.roll))); }
}
