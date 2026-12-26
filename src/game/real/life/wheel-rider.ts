// Somebody on a bicycle, a scooter or a tricycle: one of the townspeople (folk.ts), put onto the machine by where it has its saddle, its grips and
// its pedals. The feet go round with the cranks, the hands stay closed round the grips however the bars turn, the body gives a little with every tread.
import * as THREE from "three";
import type { One } from "../folk";
import { CLA, FOOT, BALL, HAND, HEAD, NECK, PEL, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, clamp, drift, dress, frame, near, puppetOf, ss, turn, type Puppet, type Q, type V } from "../cars/puppet";
import type { Machine } from "./wheel-kit";
import type { Spec } from "./wheel-shapes";

/** What the machine does just now. `tread`: the cranks' turn, `v`: how fast, `lean`: to the left more than 0, `down`: 0 to 1, a foot on the ground, `bend`: into a bend (to the left more than 0). */
export interface Doing { tread: number; v: number; lean: number; down: number; bend: number; /** how hard they tread, 0 to 1 */ push: number; /** a place in the machine's room they look at */ look: V | null; /** 0 to 1: a hand at the bell (the left one), or up for a greeting */ ring: number; wave: number }
const X = V3(1, 0, 0), a = V3(), b = V3(), P = V3(), G = Q4(), H = Q4(), T = V3(), N = V3(), pole = V3(), head = Q4(), pel = Q4(), mid = V3(), ball = V3(), u = V3();
/** how steep the foot stands on its pedal, `g` turns after the lowest place: heel up at the back, down at the front */
export const toeAt = (g: number) => 0.20 + 0.20 * Math.sin(g) + 0.06 * Math.cos(g);
export interface Hold { grip: number[][]; c: V; hold: Q }

/** how hand `k` (0 the left one) closes round a bar `r` thick */
export function holdOf(p: Puppet, k: number, r: number): Hold { const w = p.hands[k]!, d = w.thumb.clone().multiplyScalar(0.985).addScaledVector(w.along, 0.17).normalize(), c = w.along.clone().multiplyScalar(w.deep * 0.95).addScaledVector(w.palm, w.thick + r + 0.001), th = c.clone().addScaledVector(d, 0.052).addScaledVector(w.palm.clone().multiplyScalar(0.7).addScaledVector(w.along, -0.7).normalize(), r + w.round * 1.1); return { grip: w.close(c, d, r, th), c, hold: frame(Q4(), d, w.palm).invert() }; }

export class Rider {
  readonly p: Puppet; private holds: Hold[] = []; private t: number; private yaw = 0; private pitch = 0; private glance = { t: 3, on: 0, to: 0 }; private open: number[][] = [[-10, -12, -4, 0], [-6, -4, -2], [-8, -6, -3], [-8, -6, -3], [-6, -4, -2]]; /** how far hands and feet are from where they should be (m), for the checks */ short = 0;
  constructor(readonly one: One, readonly s: Spec, parents: number[], seed: number) {
    const p = (this.p = puppetOf(one.f, parents)); this.t = seed * 11.3;
    // (how each hand closes round its grip: found once)
    for (const k of [0, 1]) this.holds[k] = holdOf(p, k, s.grips[k].r);
  }
  /** One moment; `m`: the machine, its parts already turned. */
  pose(dt: number, m: Machine, d: Doing) {
    const { p, s, one } = this, L = p.L, t = (this.t += dt), c = s.crank, beat = Math.sin(d.tread), rock = c ? 0.022 * d.push * beat : 0, br = Math.sin(t * 1.6), G0 = this.glance;
    // ---- where they look: ahead, into the bend, now and then aside
    let yw = clamp(d.bend * 0.55, -0.6, 0.6), pt = -0.04; G0.t -= dt; if (G0.t < 0) { G0.on = 0.7 + 0.8 * Math.abs(drift(t * 9, 2)); G0.t = 4 + 5 * Math.abs(drift(t * 3.1, 5)); G0.to = drift(t * 5, 1) > 0 ? 0.75 : -0.75; } if (G0.on > 0) { G0.on -= dt; if (Math.abs(d.bend) < 0.25) yw = G0.to * (d.v > 6 ? 0.6 : 1); }
    if (d.down > 0.5) yw += 0.45 * drift(t * 0.7, 3); if (d.look) { a.copy(d.look).sub(p.P[HEAD]); yw = clamp(Math.atan2(a.x, a.z), -1.25, 1.25); pt = clamp(Math.atan2(a.y - 0.08, Math.hypot(a.x, a.z)), -0.45, 0.35); } yw += 0.05 * drift(t * 0.9, 7); this.yaw = near(this.yaw, yw, dt, 4.5); this.pitch = near(this.pitch, pt, dt, 5);
    // ---- hips on the saddle (a little off it, ahead and down, while a foot is on the ground), the back over them
    const k = ss(0, 1, d.down) * (c ? 1 : 0.35), off = c ? 1 : 0; mid.set(s.hip[0] - 0.012 * rock * 20 * off * 0.3 + d.down * off * 0.02, s.hip[1] - 0.035 * k * off + 0.003 * d.push * Math.cos(2 * d.tread), s.hip[2] + 0.09 * k * off); turn(s.lean + 0.02 * d.push, 0.05 * beat * d.push + this.yaw * 0.05, rock, pel); p.sit(mid, pel);
    const up = d.lean * 0.35; turn(s.round * 0.7, this.yaw * 0.05 - 0.03 * beat * d.push, -rock * 0.5 + up * 0.3, L[S1]); turn(s.round + 0.005 * br, this.yaw * 0.06 - 0.03 * beat * d.push, -rock * 0.4 + up * 0.3, L[S2]); turn(s.round * 1.2 - 0.007 * br, this.yaw * 0.08, -rock * 0.3 + up * 0.3, L[S3]); p.fk(PEL, S3); for (const i of [0, 1]) { L[CLA + i * SIDE].identity(); p.fk(CLA + i * SIDE, CLA + i * SIDE); }
    // ---- the head stays level
    turn(-this.pitch, this.yaw, d.lean * 0.75, head); H.copy(p.G[S3]).slerp(head, 0.5); p.face(NECK, H); p.fk(NECK, NECK); p.face(HEAD, head); p.P[HEAD].copy(p.rest[HEAD]).applyQuaternion(p.G[NECK]).add(p.P[NECK]); this.short = 0;
    for (const i of [0, 1]) {
      // ---- legs: the ball of the foot on the pedal or on the floor, the left one on the ground when they stand
      const sd = i ? -1 : 1, f = THIGH + i * SIDE + 2, J = p.J[f], Bl = p.J[f + 1]; u.set(Bl.x - J.x, 0, Bl.z - J.z); let toe = 0.05, out = sd * 0.10;
      if (c) { const g = d.tread + (i ? Math.PI : 0); P.set(sd * c.x, c.at[1] - Math.cos(g) * c.r + 0.012, c.at[2] - Math.sin(g) * c.r - 0.008); toe = toeAt(g); } else { P.set(...s.stand![i]); toe = 0; out = sd * 0.16; }
      if (!i && k > 0) { const gx = c ? 0.30 : 0.34, lift = Math.sin(Math.PI * k) * 0.05; a.set(gx, 0.004, c ? s.hip[2] + 0.30 : -0.02); /* (the ground, for a machine that leans) */ const cs = Math.cos(d.lean), sn = Math.sin(d.lean); b.set(a.x * cs - a.y * sn, a.x * sn + a.y * cs, a.z); P.lerp(b, k); P.y += lift; toe += (0.42 - toe) * k; }
      turn(toe, out, 0, G); G.multiply(turn(0, -Math.atan2(u.x, u.z), 0, H)); ball.set(Bl.x - J.x, -J.y, Bl.z - J.z).applyQuaternion(G); P.sub(ball); pole.set(sd * (s.knees + (i ? 0 : 0.25 * k)), 0.55, 1); this.short = Math.max(this.short, p.limb(THIGH + i * SIDE, P, pole, G, 0)); p.L[BALL + i * SIDE].identity(); turn(-toe * 0.55 * (c ? 0.4 : 0), 0, 0, p.L[BALL + i * SIDE]); p.G[BALL + i * SIDE].multiplyQuaternions(p.G[FOOT + i * SIDE], p.L[BALL + i * SIDE]);
      // ---- hands: round the grips, which turn with the bars
      const g = s.grips[i], bone = m.bones[s.steer], h = this.holds[i], w = p.hands[i]!; a.set(...g.at).sub(m.rest[s.steer]).applyQuaternion(bone.quaternion).add(m.rest[s.steer]); T.set(...g.thumb).normalize().applyQuaternion(bone.quaternion); N.set(...g.back).normalize().applyQuaternion(bone.quaternion); frame(H, T, b.copy(N).negate()); G.copy(H).multiply(h.hold); P.copy(a).sub(b.copy(h.c).applyQuaternion(G)); w.lay(h.grip);
      if (!i && d.wave > 0) { const e = ss(0, 1, d.wave), q = Math.sin(t * 9) * 0.05; a.set(0.17 + q, 0.24, 0.20).applyQuaternion(p.G[S3]).add(p.P[UP]); w.turn(b.set(0.15 + q * 4, 1, 0.05), N.set(0, 0.05, 1), H); P.lerp(a, e); G.slerp(H, e); w.lay(h.grip, this.open, e); }
      else if (!i && d.ring > 0) { /* (the hand goes over to the bell and turns its clapper) */ const e = ss(0, 1, d.ring), q = Math.sin(t * 17) * 0.012; a.set(-0.012 + q, 1.062, -0.088).sub(m.rest[s.steer]).applyQuaternion(bone.quaternion).add(m.rest[s.steer]); w.turn(b.set(-0.5, -0.45, 0.7), N.set(0.1, -1, -0.3), H); a.sub(b.copy(w.along).multiplyScalar(w.deep + 0.072).applyQuaternion(H)); P.lerp(a, e); P.y += 0.03 * Math.sin(Math.PI * e); G.slerp(H, e); w.lay(h.grip, this.open, e * 0.6); }
      pole.set(sd * 0.62, -1, -0.35); this.short = Math.max(this.short, p.limb(UP + i * SIDE, P, pole, G)); void HAND;
    }
    dress(p, one.bones); void X;
  }
}
