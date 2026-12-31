// The camera behind a car. It looks where the game's own camera looks (so the wheel and a drag mean the same), but nearer
// and lower, with some weight: it falls back when the car pulls away, closes in and dips when it brakes, comes round a
// little late, opens up with speed, takes bumps and knocks, and stays out of walls, roofs and the cars behind.
import * as THREE from "three";
import { SEE } from "../materials";
import type { Ground } from "../play";
import type { View } from "../view";
import type { Live } from "./fleet";

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), L = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ease = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));
export interface Box { x: number; z: number; h: number; hl: number; hw: number; top: number; /** how fast it goes just now (m/s) */ v?: number }
/** how far from a to b before one is inside one of the cars */
export function clearOf(a: THREE.Vector3, b: THREE.Vector3, boxes: readonly Box[], room = 0.35): number {
  let t = 1; for (const c of boxes) { if (Math.abs(a.x - c.x) > 16 || Math.abs(a.z - c.z) > 16) continue; const s = Math.sin(c.h), k = Math.cos(c.h), to = (p: THREE.Vector3) => { const dx = p.x - c.x, dz = p.z - c.z; return [dx * s + dz * k, p.y, dx * k - dz * s]; }, P = to(a), Q = to(b); let t0 = 0, t1 = 1; for (const [i, lo, hi] of [[0, -c.hl - room, c.hl + room], [1, -1, c.top + room], [2, -c.hw - room, c.hw + room]]) { const d = Q[i] - P[i]; if (Math.abs(d) < 1e-6) { if (P[i] < lo || P[i] > hi) { t0 = 2; break; } continue; } let u = (lo - P[i]) / d, v = (hi - P[i]) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } if (t0 <= t1 && t0 > 0 && t0 < t) t = t0; } return t;
}

/** how much a camera at p has to rise so that it isn't in one of the cars, nor right before its paint: softly more, the nearer it comes */
export function overCars(p: THREE.Vector3, boxes: readonly Box[], room = 0.4): number {
  let up = 0; for (const c of boxes) { const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue; const s = Math.sin(c.h), k = Math.cos(c.h), a = Math.max(0, Math.abs(dx * s + dz * k) - c.hl), b = Math.max(0, Math.abs(dx * k - dz * s) - c.hw); up = Math.max(up, (c.top + room - p.y) * ss(1.1, 0.25, Math.hypot(a, b))); } return up;
}

export class Chase {
  ready = false; private back = 0; private lift = 0; private arm = 6; private fov = 52; private bank = 0; private jolt = 0; private joltT = 9; private t = 0; private y = 0; private dip = 0; private bob = 0; private bobV = 0; private side = { x: 0, z: 0 }; private sideK = 0; private lead = 0; private want = { x: 0, z: 0 }; private lag = new THREE.Vector2(); private raise = 0; private over = 0; private down = 0;
  private reverse = 0; heading = 0; private close = 0; private across = 0; private centre = 0;
  snap() { this.ready = false; }
  /** how far round the car it stands (radians), because a trunk or a post would hide more than a quarter of it from right behind; where to, how long that has been so */ private round = 0; private roundTo = 0; private hidT = 0; private tick = 0;
  private look(dt: number, car: Live, yaw: number, size: readonly number[], aspect: number, view: View | null, snap: boolean) {
    this.tick -= dt; if (view && (snap || this.tick <= 0)) { this.tick = 0.1; const S = car.stance.at, s = Math.sin(car.was.h), k = Math.cos(car.was.h), far = (aspect < 0.9 ? 6.9 : 5.9) + (size[0] - 2.1) * 1.5; let all = 0;
      const hidden = (d: number) => { let n = 0; all = 0; A.set(S.x - Math.sin(yaw + d) * far, S.y + 2.1, S.z - Math.cos(yaw + d) * far); for (const a of [-0.85, 0, 0.85]) for (const b of [-0.8, 0, 0.8]) { all++; B.set(S.x + s * a * size[0] + k * b * size[1], S.y + 0.8, S.z + k * a * size[0] - s * b * size[1]); if (view.between(A, B)) n++; } return n / all; };
      if (hidden(this.roundTo) > 0.25) { this.hidT += 0.1; if (snap || this.hidT > 0.15) { this.hidT = 0; let best = 9, to = this.roundTo; for (const d of [0, 0.21, -0.21, 0.42, -0.42, 0.63, -0.63]) { const c = hidden(d) + Math.abs(d - this.round) * 0.12 + Math.abs(d) * 0.1; if (c < best - 0.01) { best = c; to = d; } } this.roundTo = to; } }
      else if (this.roundTo && hidden(0) <= 0.12) { this.hidT += 0.1; if (this.hidT > 0.7) { this.hidT = 0; this.roundTo = 0; } } else this.hidT = 0; }
    this.round = snap ? this.roundTo : ease(this.round, this.roundTo, dt, 5.5);
  }
  /** a knock, 0 to 1 */
  knock(k: number) { this.jolt = Math.max(this.jolt * (this.joltT < 0.4 ? 1 : 0), clamp(k, 0.15, 1)); this.joltT = 0; }
  /** `rig`: the game's camera (its turn, its lean); `calm`: somebody asked for less motion */
  update(dt: number, cam: THREE.PerspectiveCamera, car: Live, rig: { yaw: number; pitch: number }, aspect: number, free: Ground["free"], view: View | null, boxes: readonly Box[], calm = false, /** getting out (0 to 1): nearer already, and looking more at them (`who`: their feet) */ out = 0, who: THREE.Vector3 | null = null) {
    const snap = !this.ready; this.ready = true; this.t += dt; const S = car.stance, size = car.car!.size, v = car.going.v, pace = Math.abs(v), tall = aspect < 0.9, wide = aspect > 1.95, open = !car.car!.roofed, fast = ss(5, 15, pace), K = snap ? 99 : 1;
    // the car's middle, softly in height (kerbs and topes shake the body, not the horizon)
    this.y = snap ? S.at.y : ease(this.y, S.at.y, dt, 5); this.back = ease(this.back, clamp(car.ahead * 0.085, -0.75, 0.6), dt, 2.6 * K); this.dip = ease(this.dip, clamp(-car.ahead * 0.012, -0.05, 0.12), dt, 4 * K); this.bank = ease(this.bank, clamp(car.side * 0.0022, -0.02, 0.02), dt, 3 * K);
    if (dt > 0 || snap) this.look(dt, car, rig.yaw, size, aspect, view, snap); const want = rig.yaw + this.round;
    // A hit can swing the car through a right angle. Take the short way round at a steady speed.
    const delta = Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading));
    const rate = (calm ? 1.95 : 2.8) * dt;
    this.heading = snap ? want : this.heading + clamp(delta, -rate, rate);
    // Look down past the rear bumper when backing up. Leave room for both ends on a narrow phone.
    this.reverse = ease(this.reverse, ss(0.12, 1.6, -v), dt, v < 0 ? 4.2 : 2.1);
    this.across = ease(this.across, tall ? Math.abs(Math.sin(this.heading - car.was.h)) : 0, dt, 5 * K);
    const yaw = this.heading, sx = Math.sin(yaw), sz = Math.cos(yaw), lean = clamp((rig.pitch - 0.47) * 0.9, -0.28, 0.8), long = (tall ? 6.9 : wide ? 5.7 : 5.9) + (size[0] - 2.1) * 1.5 + this.back + 1.55 * this.across + 0.65 * this.reverse + fast * (calm ? 0.2 : 0.85) - (tall ? 0.6 : 2.1) * ss(0, 1, out), high = (open ? 1.98 : 2.12) + (size[2] - 1.42) * 0.8 + (tall ? 0.55 : 0) + 1.16 * this.reverse - this.dip - fast * 0.08;
    // (in a bend the car swings out of the middle for a moment, the camera comes after it)
    this.lag.x = ease(this.lag.x, clamp(car.side * 0.05, -0.42, 0.42), dt, 2.4 * K); A.set(S.at.x, this.y + Math.max(1.18, size[2] * 0.86), S.at.z); B.set(S.at.x - sx * long * Math.cos(lean) - sz * this.lag.x, this.y + high + Math.sin(lean) * long, S.at.z - sz * long * Math.cos(lean) + sx * this.lag.x);
    // ---- what stands behind: up over it if that is freer, else closer
    // (traffic that goes by behind is gone in a moment: the camera sees it coming and rises over it, it does not come up to the car for it)
    const all = boxes, goes = all.filter((c) => Math.abs(c.v ?? 0) > 0.7); if (goes.length) { boxes = all.filter((c) => !goes.includes(c)); let up = 0; const soon = goes.flatMap((c) => [0, 0.35, 0.7, 1.05].map((t) => ({ ...c, x: c.x + Math.sin(c.h) * c.v! * t, z: c.z + Math.cos(c.h) * c.v! * t }))); if (clearOf(A, B, soon) < 1) for (const u of [0.6, 1.2, 1.9, 2.6]) { up = u; C.copy(B); C.y += u; if (clearOf(A, C, soon) >= 1) break; } this.over = ease(this.over, up, dt, (up > this.over ? 4.5 : 1.3) * K); } else this.over = ease(this.over, 0, dt, 1.3 * K); B.y += this.over;
    let f = Math.min(free(A, B), clearOf(A, B, boxes)); if (f < 0.94) { let best = f, up = 0; for (const u of [0.8, 1.7, 2.65]) { C.copy(B); C.y += u; const g = Math.min(free(A, C), clearOf(A, C, boxes)); if (g > best + 0.08) { best = g; up = u; if (g > 0.98) break; } } this.raise = ease(this.raise, up, dt, 7 * K); } else this.raise = ease(this.raise, 0, dt, 1.4 * K);
    if (this.raise > 0.01) { B.y += this.raise; f = Math.min(free(A, B), clearOf(A, B, boxes)); }
    if (view) { view.aside(A, B, this.side, this.want); const k = snap ? 99 : 5; this.side.x = ease(this.side.x, this.want.x, dt, k); this.side.z = ease(this.side.z, this.want.z, dt, k); C.copy(B); C.x += this.side.x; C.z += this.side.z; if (this.side.x || this.side.z) { const g = Math.min(free(A, C), clearOf(A, C, boxes)); this.sideK = ease(this.sideK, g > f - 0.12 ? 1 : 0, dt, 6 * K); if (this.sideK > 0.004) { B.lerp(C, this.sideK); f = Math.min(free(A, B), clearOf(A, B, boxes)); } /* (over to the side and back over a third of a second: never from one picture to the next) */ } else this.sideK = 0; }
    // With a wall at our back, trade distance for height before the camera reaches the roof.
    const blocked = 1 - ss(0.35, 0.78, f);
    this.close = ease(this.close, blocked, dt, (blocked > this.close ? 9 : 2.5) * K);
    const full = A.distanceTo(B), to = clamp(f, 0.18, 1) * full; this.arm = snap ? to : to < this.arm ? ease(this.arm, to, dt, 14) : ease(this.arm, to, dt, 1.8); const q = Math.min(this.arm, to + 0.08) / full; cam.position.lerpVectors(A, B, q);
    const above = Math.max(this.close, 1 - (tall ? ss(0.51, 0.84, q) : ss(0.37, 0.67, q)));
    cam.position.y = Math.max(cam.position.y, this.y + (size[2] + (tall ? 2.68 : 1.95)) * above);
    // ---- shakes: the road, the springs, a crash
    this.bobV += (S.bump * 0.32 - this.bob * 160 - this.bobV * 13) * Math.min(dt, 0.033); this.bob += this.bobV * Math.min(dt, 0.033); const amp = calm ? 0 : 1, rough = amp * fast * 0.006; cam.position.y += clamp(this.bob, -0.05, 0.05) * amp + Math.sin(this.t * 23.1) * rough * 0.5 + Math.sin(this.t * 13.7) * rough * 0.6;
    // it looks over the car at the road ahead of it; close behind a wall more down on the car
    const near = Math.max(above, 1 - ss(0.45, 0.8, q));
    const ahead = ((tall ? 3.4 : 4.6) + fast * 1.7) * (1 - 0.92 * near) * (1 - 0.83 * this.reverse); L.set(S.at.x + sx * ahead * (1 - near * 0.6), this.y + (tall ? 0.62 : wide ? 0.92 : 0.98) - this.dip * 1.6 - near * 0.25 - Math.max(0, lean) * 0.6, S.at.z + sz * ahead * (1 - near * 0.6)); D.set(Math.sin(car.was.h), 0, Math.cos(car.was.h)); this.lead = ease(this.lead, ss(0.3, 3.5, v), dt, 3 * K); L.addScaledVector(D, 0.85 * this.lead * (1 - near)); if (who && out > 0) L.lerp(C.set(who.x, who.y + 1.15, who.z), (tall ? 0.85 : 0.5) * ss(0, 1, out)); /* (softly: all at once it threw the picture 50 points aside whenever the car set off or stopped beside the camera's way) */ cam.up.set(0, 1, 0); cam.lookAt(L);
    /* (risen over something behind it, or close to the car, it would lose the bumper below: it looks down by as much as the nearest end of the car needs, softly) */
    {
      // The garage gives half the length and half the width. Follow the
      // nearest bumper, with a little room for the curve at its corners.
      const cx = cam.position.x - S.at.x, cz = cam.position.z - S.at.z;
      const l = clamp(cx * D.x + cz * D.z, -size[0], size[0]) * 0.94;
      const w = clamp(cx * D.z - cz * D.x, -size[1], size[1]) * 0.9;
      C.set(S.at.x + D.x * l + D.z * w, this.y + 0.26, S.at.z + D.z * l - D.x * w).sub(cam.position).applyQuaternion(Q.copy(cam.quaternion).invert());
      const low = Math.atan2(-C.y, -C.z), half = this.fov * Math.PI / 360;
      const most = Math.atan((tall ? 0.72 : 0.84) * Math.tan(half));
      const want = clamp(low - most, 0, 0.57);
      this.down = snap ? want : ease(this.down, want, dt, want > this.down ? 14 : 5);
      if (this.down > 1e-4) cam.rotateX(-this.down);
    }
    // With a narrow screen a rear corner can leave the picture on a bend.
    // Aim between the two outermost corners as they approach the edges.
    if (tall) {
      Q.copy(cam.quaternion).invert();
      let left = Infinity, right = -Infinity;
      for (let i = 0; i < 4; i++) {
        const l = size[0] * (i < 2 ? -0.96 : 0.96), w = size[1] * (i % 2 ? -0.94 : 0.94);
        C.set(S.at.x + D.x * l + D.z * w, this.y + 0.55, S.at.z + D.z * l - D.x * w).sub(cam.position).applyQuaternion(Q);
        const x = C.x / Math.max(0.25, -C.z);
        left = Math.min(left, x); right = Math.max(right, x);
      }
      const edge = Math.max(-left, right) / (aspect * Math.tan(this.fov * Math.PI / 360));
      const aim = -0.5 * (Math.atan(left) + Math.atan(right)) * ss(0.64, 0.94, edge) * (1 - out);
      this.centre = ease(this.centre, clamp(aim, -0.17, 0.17), dt, 15 * K);
      if (Math.abs(this.centre) > 0.0001) {
        cam.rotateY(this.centre);
        cam.lookAt(cam.getWorldDirection(C).add(cam.position));
      }
    } else this.centre = 0;
    this.joltT += dt; const j = amp * this.jolt * Math.exp(-this.joltT * 7); if (j > 0.003) { cam.position.y += Math.cos(this.joltT * 47) * 0.055 * j; cam.position.x += Math.sin(this.joltT * 53) * 0.05 * j; cam.rotateZ(Math.sin(this.joltT * 56) * 0.016 * j); cam.rotateX(Math.sin(this.joltT * 44) * 0.014 * j); } cam.rotateZ(-this.bank * amp);
    this.fov = ease(this.fov, (tall ? 61 + this.across * 5 : wide ? 44 : 50) + this.close * 7 + fast * (calm ? 1.5 : tall ? 5 : 6) + ss(0.2, 6, car.ahead) * 0.8, dt, 2.4 * K); cam.fov = this.fov; cam.aspect = aspect; cam.near = 0.12; cam.far = 1200;
    // When the camera is high against a wall it can look down through an
    // awning. Keep the line clear across the width of the front seats.
    SEE.a.value.set(cam.position.x, cam.position.y, cam.position.z, 0.42 + (size[1] + 0.33) * near); SEE.b.value.set(S.at.x, this.y + 1, S.at.z); /* (people half-way to the car dissolve, those in it don't) */ SEE.me.value.set(cam.position.x + (S.at.x - cam.position.x) * 0.6, cam.position.z + (S.at.z - cam.position.z) * 0.6, 1);
  }
}
