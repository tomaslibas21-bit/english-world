// How somebody sits in a car: at the wheel with both hands closed round its rim, or beside the driver with an arm on the
// door; the body goes along with bends, braking and bumps a little late, the head looks where the road goes. It is worked
// out from what a car is (types.ts) and what a body is (puppet.ts), so it fits every car and every figure of ours.
import * as THREE from "three";
import type { Cockpit, Going, Seat } from "./types";
import { BALL, CLA, FOOT, HAND, HEAD, NECK, PEL, Puppet, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, clamp, drift, frame, mix, near, ss, turn, type Q, type V } from "./puppet";

/** What the drive does to whoever is in the car. `side`: how hard it goes to the left (m/s², less than 0: right), `ahead`: how hard it speeds up (less than 0: brakes), `bump`: how fast the body of the car goes up or down just now (m/s). */
export interface Drive { going: Going; side: number; ahead: number; bump?: number }
export type Where = "driver" | "passenger" | "backL" | "backR";
export const seatOf = (C: Cockpit, w: Where): Seat => (w === "driver" ? C.driver : w === "passenger" ? C.passenger : C.back[w === "backL" ? 0 : 1] ?? C.passenger);
/** A place for an arm: on the wheel, on the door's top, in the lap, up on the next seat's back, free (`to`: a place in the car's room for the wrist, `fingers`, `palm`: which way they look). */
export interface Arm { do: "wheel" | "door" | "lap" | "over" | "free"; to?: V; fingers?: V; palm?: V; pole?: V; /** 1: the hand open, 2: laid over something */ grip?: number }
export const REST = [[0, 0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], LOOSE = [[6, 4, 6, 4], [10, 16, 8], [14, 20, 10], [18, 24, 12], [20, 26, 12]], OPEN = [[-10, -12, -4, 0], [-6, -4, -2], [-8, -6, -3], [-8, -6, -3], [-6, -4, -2]], DRAPE = [[4, 0, 4, 2], [26, 14, 8], [30, 16, 8], [32, 18, 9], [32, 18, 9]];

interface Grab { at: number; /** where it lets go and where it takes hold again; how far along the way (1: holding) */ from: number; t: number; wait: number }
interface Spring { x: number; v: number }
const spring = (s: Spring, to: number, dt: number, w: number, z: number) => { for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.01)); i < n; i++) { const d = dt / n; s.v += ((to - s.x) * w * w - 2 * z * w * s.v) * d; s.x += s.v * d; } return s.x; };
const id = Q4(), X = V3(1, 0, 0), a1 = V3(), a2 = V3(), q1 = Q4();

export class Sitter {
  /** the middle of the figure's room in the car: under the hips, on the ground */
  readonly o = V3(); time: number; private roll: Spring = { x: 0, v: 0 }; private lean: Spring = { x: 0, v: 0 }; private up: Spring = { x: 0, v: 0 }; private neck: Spring = { x: 0, v: 0 }; private yaw = 0; private pitch = 0; private tilt = 0; private twist = 0; private back = 0; private foot = 0; private press = 0; private glance = { t: 6, on: 0, to: 0 };
  private grab: Grab[]; private was = 0; private jolt: number[] = [0]; private closed: { grip: number[][]; c: V; d: V; hold: Q }[] = []; private rim = 0; private far = 0; /** how the arms are held (left, right) when they are not on the wheel */ arms: [Arm, Arm] = [{ do: "wheel" }, { do: "wheel" }]; private armK = [1, 1]; private last: ({ p: V; q: Q } | null)[] = [null, null]; /** a place in the car's room they look at */ look: V | null = null; /** -1 to 1: a nod to the music, a turn of the head on top of all */ nod = 0; aside = 0; eyes = { x: 0, y: 0 }; /** how far hands and feet are from where they should be, for the checks */ short = 0; private lack = 0; /** at ease in a parked car: further back in the seat, looking about */ ease = false; /** how high a hand lies over the thigh's bone */ thigh = 0.098; /** how far they lean forward out of the seat (radians) */ forward = 0;
  constructor(readonly p: Puppet, readonly man: boolean, seed = 0) { this.time = seed * 7.3; this.grab = [HOME[0], HOME[1]].map((h) => ({ at: h, from: h, t: 1, wait: 0 })); }
  /** the hand's grip round a bar `r` thick: found once */
  private fit(s: number, r: number) { if (this.rim !== r) { this.closed = []; this.rim = r; } let k = this.closed[s]; if (!k) { const w = this.p.hands[s]!, d = w.thumb.clone().multiplyScalar(0.988).addScaledVector(w.along, 0.155), c = w.along.clone().multiplyScalar(w.deep * 0.93).addScaledVector(w.palm, w.thick + r + 0.0005), th = c.clone().addScaledVector(d, 0.056).addScaledVector(w.palm.clone().multiplyScalar(0.15).addScaledVector(w.along, -0.99).normalize(), r + w.round * 1.1); k = this.closed[s] = { grip: w.close(c, d, r, th), c, d, hold: frame(Q4(), d, w.palm).invert() }; } return k; }

  /** One moment. `wheel`: how far the steering wheel is turned (radians, to the left more than 0). */
  update(dt: number, C: Cockpit, where: Where, d: Drive, wheel = 0) {
    const p = this.p, S = seatOf(C, where), drives = where === "driver", g = d.going, man = this.man, T = (this.time += dt), o = this.o.set(S.hip[0], 0, S.hip[2]), sd0 = S.hip[0] >= 0 ? 1 : -1, br = Math.sin(T * 1.5);
    // ---- what the car does to the body: sideways, lengthwise, up and down, each a little late
    const roll = spring(this.roll, clamp(d.side * 0.0135, -0.2, 0.2), dt, 7.5, 0.42), push = spring(this.lean, d.ahead > 0 ? -0.075 * Math.tanh(d.ahead / 3.5) : 0.16 * Math.tanh(-d.ahead / 7), dt, 8, 0.45), up = clamp(spring(this.up, 0, dt, 17, 0.32), -0.02, 0.025), nk = spring(this.neck, clamp(-d.ahead * 0.012, -0.12, 0.14), dt, 6, 0.4); if (d.bump) this.up.v -= clamp(d.bump, -1.2, 1.2) * dt * 5; /* (the head comes 90 ms after the car) */ this.jolt.push(d.bump ?? 0); if (this.jolt.length > Math.max(2, Math.round(0.09 / Math.max(dt, 0.004)))) this.jolt.shift(); this.neck.v += clamp(this.jolt[0], -0.9, 0.9) * dt * 9;
    // ---- where they look: into the bend, over the shoulder when it goes backwards, into the mirror now and then
    this.back = near(this.back, drives && g.v < -0.25 ? 1 : 0, dt, 4.2); const bk = ss(0, 1, this.back), speed = Math.abs(g.v); let yw = 0, pt = -0.02;
    if (drives && !this.ease) { const will = g.steer * 2.25; yw = clamp((0.7 * will + 0.3 * wheel) * 0.30, -0.62, 0.62) * (0.4 + 0.6 * ss(0, 5, speed)); const G = this.glance; G.t -= dt; if (G.t < 0) { G.on = 0.55 + 0.35 * Math.abs(drift(T * 9, 2)); G.t = 5 + 6 * Math.abs(drift(T * 3.7, 5)); G.to = drift(T * 5, 1) > -0.35 ? 1 : 2; } if (G.on > 0) { G.on -= dt; if (Math.abs(wheel) < 0.5 && Math.abs(will) < 0.5 && bk < 0.1) { if (G.to === 1) { yw = -0.42; pt = 0.09; } else { yw = 0.62; pt = -0.10; } } } yw += 0.05 * drift(T * 0.9, 3); pt += 0.02 * drift(T * 0.8, 7); }
    else { yw = 0.42 * drift(T * 0.45, 2 + sd0) + clamp(wheel * 0.15, -0.3, 0.3); pt = 0.05 * drift(T * 0.6, 5); }
    if (this.look) { a1.copy(this.look).sub(o).sub(p.P[HEAD]); a1.y -= 0.06; yw = clamp(Math.atan2(a1.x, a1.z), -1.5, 1.5); pt = clamp(Math.atan2(a1.y, Math.hypot(a1.x, a1.z)), -0.5, 0.45); }
    yw = mix(yw + this.aside, -2.15, bk); pt = mix(pt, 0.02, bk); this.yaw = near(this.yaw, yw, dt, bk > 0.02 ? 5 : 7); this.pitch = near(this.pitch, pt, dt, 6); this.eyes.x = clamp(yw - this.yaw, -0.5, 0.5); this.eyes.y = clamp(pt - this.pitch, -0.3, 0.3);
    this.twist = near(this.twist, clamp(this.yaw * 0.10 + wheel * 0.035, -0.2, 0.2) * (1 - bk) - 0.62 * bk, dt, 7); this.tilt = near(this.tilt, clamp(-d.side * 0.011, -0.12, 0.12), dt, 4);
    // (an arm that does not get there takes the shoulders along)
    this.far = near(this.far, clamp(this.far * 0.9 + this.lack * 3.2, 0, 0.34), dt, 14);
    // ---- the back: against the seat, the hips deep in it, the chest a little rounder than that
    // In a low saloon the taller driver sits a little deeper in the cushion.
    const sink = drives && man && C.hinge && S.hip[1] < 0.515 ? 0.016 : 0;
    const L = p.L, slide = clamp((0.905 - p.legLen) * 0.55, -0.02, 0.06) * (where === "driver" ? 1 : 0.4), fwd = push > 0 ? push : push * 0.62, le = S.lean + (this.ease ? 0.07 : drives ? (man ? -0.03 : -0.075) : 0) - this.forward, sway = 0.012 * drift(T * 0.5, 4), h = V3(S.hip[0] + roll * -0.05 + 0.004 * drift(T * 0.4, 6), S.hip[1] + up - sink, S.hip[2] + slide + (this.ease ? 0.045 : 0)).sub(o); turn(-(le + 0.10) + fwd * 0.25, this.twist * 0.18 , roll * 0.30, q1); p.sit(h, q1);
    turn(0.03 + fwd * 0.3, this.twist * 0.2, roll * 0.26 + sway, L[S1]); turn(0.06 + this.far * 0.5 + fwd * 0.35 + 0.004 * br, this.twist * 0.27, roll * 0.24, L[S2]); turn(0.075 + this.far * 0.6 + fwd * 0.3 + push * 0.2 - 0.008 * br, this.twist * 0.35, roll * 0.20 - sway, L[S3]); p.fk(PEL, S3);
    // ---- the head stays level, on a neck that comes forward from the seat
    { const G = turn(-this.pitch + nk * 0.8 + 0.13 * this.nod + 0.03, this.yaw, this.tilt - roll * 0.35 + 0.02 * drift(T * 0.5, 8)); if (bk > 0) G.setFromEuler(new THREE.Euler(-this.pitch * (1 - bk), this.yaw, 0.10 * bk, "YXZ")); const N = Q4().copy(p.G[S3]).slerp(G, 0.42); L[NECK].copy(p.G[S3]).invert().multiply(N); p.fk(NECK, NECK); p.face(HEAD, G); p.P[HEAD].copy(p.rest[HEAD]).applyQuaternion(p.G[NECK]).add(p.P[NECK]); }
    // ---- legs: thighs on the cushion, heels on the floor, the right foot from one pedal to the other
    if (p.legs) this.legs(dt, C, S, drives, d, o, roll);
    // ---- arms
    const now = wheel; if (drives) this.steer(dt, now, bk > 0.4); this.short = this.lack = 0;
    for (const s of [0, 1]) this.arm(s, dt, C, S, where, now, bk, br);
  }

  private legs(dt: number, C: Cockpit, S: Seat, drives: boolean, d: Drive, o: V, roll: number) {
    const p = this.p, floor = S.floor, brake = !!d.going.brake || d.ahead < -1.2; this.foot = near(this.foot, drives && brake ? 1 : 0, dt, 13); this.press = near(this.press, drives ? (brake ? clamp(-d.ahead / 8, 0.25, 1) : clamp(0.25 + d.ahead / 6, 0.05, 1)) : 0, dt, 9);
    for (const s of [0, 1]) {
      const f = THIGH + s * SIDE + 2, sd = s ? -1 : 1, J = p.J[f], B = p.J[f + 1], u = V3(B.x - J.x, 0, B.z - J.z), long = u.length(); u.normalize(); const heel = 0.066 * (long / 0.132); let t: V, out = sd * (this.man ? 0.2 : 0.1), lift = 0;
      if (drives) { if (s) { t = V3(C.gas[0] + PEDAL[0] * this.foot, C.gas[1] + PEDAL[1] * this.foot, C.gas[2] + PEDAL[2] * this.foot + 0.028 * this.press); lift = 0.045 * Math.sin(Math.PI * this.foot); out *= 0.6; } else t = V3(2 * S.hip[0] - C.gas[0] + 0.03, C.gas[1] - 0.05, C.gas[2] - 0.01); }
      else { const front = S === C.passenger, z = front ? C.rest[2] : S.hip[2] + 0.66, x = S.hip[0] + sd * (this.man ? 0.115 : 0.075), y = front ? C.rest[1] : floor + 0.02; t = s ? V3(x, y - 0.03, z - 0.02) : V3(x, Math.max(floor + 0.012, y - 0.10), z - 0.10); }
      // (the heel on the floor, the ball of the foot at its place: that says how steep the foot stands)
      const pitch = Math.asin(clamp((t.y - floor) / (long + heel), 0.02, 0.86)), G = turn(-pitch, out, 0).multiply(turn(0, -Math.atan2(u.x, u.z), 0));  const ball = V3(B.x - J.x, -J.y, B.z - J.z).applyQuaternion(G); t.sub(o).sub(ball); t.y += lift; t.z -= lift * 0.3;
      const pole = V3(sd * (this.man ? 0.30 : 0.13) - roll * 0.5, 1, 0.35); this.short = Math.max(this.short, p.limb(THIGH + s * SIDE, t, pole, G, 0)); p.L[BALL + s * SIDE].copy(id).slerp(turn(-0.12, 0, 0), 0.5); p.G[BALL + s * SIDE].multiplyQuaternions(p.G[FOOT + s * SIDE], p.L[BALL + s * SIDE]);
    }
  }

  /** Each hand works its own half of the rim. While one changes grip the other can let the rim slide through it. */
  private steer(dt: number, w: number, backing: boolean) {
    const delta = w - this.was, moving = Math.abs(delta) > dt * 0.4;
    this.was = w;
    for (const [s, g] of this.grab.entries()) {
      const home = HOME[s], side = s ? -1 : 1;
      const held = home + side * clamp(side * (g.at - w - home), -0.83, 0.70);
      if (backing) {
        // Only the left hand stays on the wheel while looking back.
        g.at = near(held, s ? home : 0.70, dt, 6) + w;
        g.t = 1; g.wait = 0; continue;
      }
      if (g.t < 1) {
        g.at += delta;
        g.t = Math.min(1, g.t + dt / 0.29);
        continue;
      }
      g.at = held + w;
      const off = held - home;
      g.wait = Math.abs(off) > 0.26 && !moving ? g.wait + dt : 0;
      if (this.grab[1 - s].t < 1 || this.armK[1 - s] < 1) continue;
      if ((moving && off * delta < 0 && Math.abs(off) >= (side * off > 0 ? 0.56 : 0.72)) || g.wait > 0.52) {
        g.from = held; g.at = home + w + (moving ? Math.sign(delta) * 0.38 : 0);
        g.t = g.wait = 0;
      }
    }
  }

  private hold(s: number, a: number, C: Cockpit, off: number, P: V, G: Q) {
    const W = C.wheel, k = this.fit(s, W.rim), ct = Math.cos(W.tilt), st = Math.sin(W.tilt), U = V3(0, ct, st), N = V3(0, st, -ct), R = X.clone().multiplyScalar(Math.cos(a)).addScaledVector(U, Math.sin(a)), T = X.clone().multiplyScalar(-Math.sin(a)).addScaledVector(U, Math.cos(a)); if (s) T.negate(); const f = 1.12, c = N.clone().multiplyScalar(Math.cos(f)).addScaledVector(R, Math.sin(f)); G.copy(frame(q1, T, c.clone().negate())).multiply(k.hold);
    P.set(W.at[0], W.at[1], W.at[2]).addScaledVector(R, W.r).sub(this.o).sub(a1.copy(k.c).applyQuaternion(G)).addScaledVector(c, off * 0.5).addScaledVector(N, off); return k;
  }

  private arm(s: number, dt: number, C: Cockpit, S: Seat, where: Where, w: number, bk: number, br: number) {
    const p = this.p, sd = s ? -1 : 1, b = UP + s * SIDE, paw = p.hands[s], A = this.arms[s], what = where === "driver" ? (A.do === "wheel" && bk > 0.5 && s ? "over" : A.do) : A.do === "wheel" ? "lap" : A.do, P = V3(), G = Q4(), pole = V3(sd * 0.62, -1, -0.28); let grip = LOOSE, open = 0;
    if (what === "wheel") { const g = this.grab[s], /* (a fifth of the time to let go, a fifth to take hold) */ e = ss(0.16, 0.84, g.t), a = mix(g.from, g.at - w, e), away = ss(0, 0.24, g.t) * ss(1, 0.76, g.t); const k = this.hold(s, g.t < 1 ? a : g.at - w, C, 0.05 * away, P, G); grip = k.grip; open = ss(0, 0.6, away); const high = ss(0.4, 1.5, Math.abs(a - HOME[s])); pole.x *= (1 + 0.5 * high) * clamp((C.door[0] - S.hip[0] - 0.27) * 7, 0.42, 1); }
    else if (what === "door") { const D = C.door, E = V3(sd * Math.abs(D[0]) , D[1] + 0.045, S.hip[2] + 0.02).sub(this.o), f = V3(-sd * 0.10, -0.03, 1).normalize(), l = p.rest[HAND + s * SIDE].length(); P.copy(E).addScaledVector(f, l * 0.98); P.y += 0.006; const F = V3(sd * 0.55, -0.22 + 0.05 * br, 0.8), N = V3(sd * 0.12, -1, -0.05); if (paw) paw.turn(F, N, G); pole.copy(E).sub(p.P[b]).multiplyScalar(1).addScaledVector(P.clone().sub(p.P[b]), -0.5); grip = DRAPE; }
    else if (what === "over") { P.set(C.passenger.hip[0] + 0.175, C.passenger.hip[1] + 0.472, C.passenger.hip[2] - 0.258).sub(this.o); if (paw) paw.turn(V3(sd * 0.42, -0.14, -0.85), V3(0, -1, 0.1), G); pole.set(sd * 0.3, -0.28, -1); grip = DRAPE; }
    else if (what === "free") { P.copy(A.to!).sub(this.o); if (paw && A.fingers && A.palm) paw.turn(A.fingers, A.palm, G); if (A.pole) pole.copy(A.pole); grip = A.grip === 2 ? DRAPE : A.grip ? OPEN : LOOSE; }
    else { const t = THIGH + s * SIDE; if (p.legs) { P.copy(p.P[t]).lerp(p.P[t + 1], 0.60); a2.subVectors(p.P[t + 1], p.P[t]).normalize(); } else { P.set(sd * 0.12, S.hip[1] + 0.06, 0.24); a2.set(0, 0.15, 1); } const n = V3(sd * 0.10, 1, 0.1); n.addScaledVector(a2, -n.dot(a2)).normalize(); P.addScaledVector(n, this.thigh).addScaledVector(a2, -0.03); if (paw) paw.turn(a2.clone().addScaledVector(X, -sd * 0.42), n.negate(), G); pole.set(sd * 0.75, -0.55, -0.5); grip = DRAPE; }
    // (from one thing to the next the hand goes over, it does not jump)
    const was = this.last[s]; if (A.do !== this.did[s] || what !== this.does[s]) { this.did[s] = A.do; this.does[s] = what; this.from[s] = was ? { p: was.p.clone(), q: was.q.clone(), g: this.laid[s] } : null; this.armK[s] = was ? 0 : 1; } if (this.armK[s] < 1) { this.armK[s] = Math.min(1, this.armK[s] + dt / 0.55); const k = ss(0, 1, this.armK[s]), f = this.from[s]!; P.lerpVectors(f.p, P, k); P.y += 0.07 * Math.sin(Math.PI * k); G.copy(f.q.clone().slerp(G, k)); grip = f.g.map((x, i) => x.map((y, j) => mix(y, grip[i][j] ?? 0, k))); } this.last[s] = { p: P.clone(), q: G.clone() }; this.laid[s] = grip;
    // the shoulder goes along with an arm that reaches up or ahead
    const cl = CLA + s * SIDE; p.fk(cl, cl); p.P[b].copy(p.rest[b]).applyQuaternion(p.G[cl]).add(p.P[cl]); a1.copy(P).sub(p.P[b]); const far = clamp(a1.length() / p.armLen, 0, 1.12); a1.normalize().applyQuaternion(q1.copy(p.G[S3]).invert()); turn(0, -sd * clamp(a1.z * 0.42, -0.25, 0.34) * ss(0.62, 1.0, far), sd * clamp((a1.y + 0.16) * 0.34, -0.10, 0.32), p.L[cl], "ZYX"); p.fk(cl, cl); p.P[b].copy(p.rest[b]).applyQuaternion(p.G[cl]).add(p.P[cl]);
    { const e = p.limb(b, P, pole, G); this.short = Math.max(this.short, e); if (this.armK[s] >= 1) this.lack = Math.max(this.lack, e); } if (paw) paw.lay(grip, OPEN, open * 0.8);
  }
  private did: string[] = ["", ""]; private does: string[] = ["", ""]; private from: ({ p: V; q: Q; g: number[][] } | null)[] = [null, null]; private laid: number[][][] = [LOOSE, LOOSE];
  /** how the fingers lie just now */
  get fingers() { return this.laid; }
  /** nothing carried over from before: they are just there */
  still() { this.last = [null, null]; this.did = ["", ""]; this.does = ["", ""]; for (const s of [this.roll, this.lean, this.up, this.neck]) s.x = s.v = 0; this.grab.forEach((g, s) => { g.at = g.from = HOME[s]; g.t = 1; g.wait = 0; }); this.was = this.back = this.twist = this.far = this.foot = this.press = this.lack = this.yaw = this.pitch = this.tilt = 0; this.jolt = [0]; this.armK = [1, 1]; }
}
/** where the hands belong on the rim: a little over the middle, left and right (0: the left end, a quarter turn: the top) */
const HOME = [0.12, Math.PI - 0.12];
/** the brake pedal, from the gas pedal */
const PEDAL = [0.105, 0.012, -0.022];
