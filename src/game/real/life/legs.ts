// How four-legged animals stand, walk, trot, sit, lie and sleep: worked out from their bones, feet that stay where they are put. Dogs and cats have the
// same bones (tools/real/life_dog.py), so one way of moving serves both; `Style` says what is different.
import * as THREE from "three";
import type { Beast } from "./zoo";

const V = () => new THREE.Vector3(), foot = V(), wrist = V(), pole = V(), a = V(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), AHEAD = new THREE.Vector3(0, 0, 1), BACK = new THREE.Vector3(0, 0, -1);
export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t, near = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));
export const turnTo = (a: number, b: number) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
export const drift = (t: number, s: number) => Math.sin(t * 1.0 + s * 5.1) * 0.5 + Math.sin(t * 0.57 + s * 2.3) * 0.3 + Math.sin(t * 1.73 + s * 9.7) * 0.2;
/** What it does: all numbers 0 to 1 and free to be mixed. */
export interface Pose { /** m/s, and how far it has gone (m) */ v: number; way: number; sit: number; /** on its belly, head up */ down: number; /** on its side, asleep */ side: number; /** curled up asleep */ curl: number; /** head: to the left, up (radians) */ yaw: number; nod: number; /** nose to the ground */ sniff: number; /** the tail: how high, how much it wags, how fast */ tail: number; wag: number; pant: number; /** a paw at the mouth (cats) */ lick: number; stretch: number; t: number; /** turning left (rad/s) */ bend: number }
export const still = (): Pose => ({ v: 0, way: 0, sit: 0, down: 0, side: 0, curl: 0, yaw: 0, nod: 0, sniff: 0, tail: 0.5, wag: 0, pant: 0, lick: 0, stretch: 0, t: Math.random() * 50, bend: 0 });
export interface Style { /** a whole step of all four (m) at a walk and at a run */ step: [number, number]; lift: number; cat?: boolean; /** (cats) how the tail lies when they lie, when they sit */ tail?: number[]; seat?: number[] }
const LEG = [["farmL", "felbL", "fwriL", "ftoeL", 0.25, 1], ["farmR", "felbR", "fwriR", "ftoeR", 0.75, -1], ["thighL", "kneeL", "hockL", "htoeL", 0, 1], ["thighR", "kneeR", "hockR", "htoeR", 0.5, -1]] as const;

export function pose(b: Beast, p: Pose, s: Style) {
  b.rest(); const J = b.K.J, at = b.K.at, T = p.t, go = ss(0.05, 0.25, p.v), run = ss(1.5, 2.3, p.v / b.size), step = mix(s.step[0], s.step[1], ss(0.8, 3.2, p.v / b.size)), ph = p.way / b.size / step, duty = mix(0.64, 0.46, run), up = 1 - Math.max(p.sit, p.down, p.side, p.curl), br = Math.sin(T * (p.pant > 0.3 ? 9 : 2.1)) * (p.pant > 0.3 ? 0.35 : 1), k = s.cat ? 0.55 : 1;
  const high = J[at.root * 3 + 1], sway = Math.sin(ph * 6.2832) * go * up;
  // ---- the trunk
  const lie = Math.max(p.down, p.side, p.curl), rest = p.down * (1 - p.side) * (1 - p.curl) /* (a dog on its belly: the chest just touches the ground; the back stays a good hand's length above it, or it looks like a seal) */, drop = lie * (high - (s.cat ? 0.062 + 0.030 * rest : 0.112 + 0.045 * rest) + p.side * (s.cat ? 0.012 : 0.02)) + p.sit * (1 - lie) * (high * (s.cat ? 0.56 : 0.60)), bob = go * up * (mix(0.004, 0.016, run) * Math.sin(ph * 12.566 + 0.6) - 0.012 * k);
  b.hip.set(-sway * 0.008, -drop + bob, p.sit * (1 - lie) * (s.cat ? 0.05 : 0.06)); const roll = p.side * 1.42; b.tilt.setFromEuler(E.set(-p.sit * (1 - lie) * (s.cat ? 0.80 : 0.72) + p.stretch * up * -0.05 - (s.cat ? 0.06 : 0.12) * rest, sway * 0.05, roll, "YXZ"));
  b.turn("root", 0, 0, sway * 0.05); const c = p.curl, arch = p.sit * (1 - lie); b.turn("loin", c * 0.10 + arch * -0.02 + p.stretch * 0.22 * up, -c * 0.62 - sway * 0.05 + p.bend * 0.10, 0); b.turn("chest", br * 0.006 + arch * (s.cat ? 0.10 : -0.05) + p.stretch * 0.30 * up + p.sniff * up * 0.16, -c * 0.62 - sway * 0.05 + p.bend * 0.12, -sway * 0.03);
  if (p.stretch > 0) b.hip.y += p.stretch * up * 0.0;
  // ---- neck and head
  const hd = 1 - Math.max(p.side, p.curl), awake = hd * (1 - p.sniff), nodding = go * up * Math.sin(ph * 12.566 + 1.2) * 0.035; b.turn("neck", p.sniff * (up > 0.5 ? 1.62 : 0.7) - p.nod * 0.45 * awake + arch * (s.cat ? 0.42 : 0.34) + nodding + p.side * 0.55 + c * 1.45 + p.lick * 0.55, (p.yaw * 0.45) * hd - c * 0.75 - p.side * 0.26 + p.sniff * 0.12 * Math.sin(T * 1.3), 0);
  b.turn("head", p.sniff * -0.30 - p.nod * 0.55 * awake + arch * (s.cat ? 0.22 : 0.30) - nodding - p.side * 0.05 + c * 0.15 + p.lick * (0.35 + 0.12 * Math.sin(T * 7)), (p.yaw * 0.55) * hd - c * 0.55 - p.side * 0.10 + p.sniff * 0.1 * Math.sin(T * 2.7), p.yaw * 0.12 * hd + c * 0.4);
  b.turn("jaw", p.pant * (0.30 + 0.05 * Math.sin(T * 18)) + p.lick * 0.12 * (1 + Math.sin(T * 7))); if (at.tongue !== undefined) { b.turn("tongue", p.pant * 0.42); } const flick = Math.max(0, Math.sin(T * 0.9 + b.tint[3]) - 0.985) * 40, twitch = Math.sin(T * 31) * flick; b.turn("earL", run * -0.4 + twitch * 0.4, 0, twitch * 0.3); b.turn("earR", run * -0.4, 0, -Math.max(0, Math.sin(T * 0.7 + 2) - 0.99) * 50 * Math.sin(T * 27) * 0.3);
  // ---- the tail: a whip, each piece a moment later than the one before
  const w = p.wag, sat = p.sit * (1 - lie); for (let i = 0; i < 4; i++) {
    const n = "tail" + (i + 1), l = Math.sin(T * (s.cat ? 1.7 : 14) - i * 0.75) * w * (s.cat ? 0.16 + i * 0.10 : 0.34 - i * 0.03) + sway * 0.06, hang = s.cat ? [0.7, 0.3, 0.1, -0.3][i] : [0.75, 0.42, 0.30, 0.20][i], flat = s.cat ? s.tail![i] : mix([-0.72, -0.36, -0.42, -0.42][i], [-1.25, -0.30, 0.08, -0.45][i], rest), seat = s.cat ? s.seat![i] : [-0.62, -0.10, -0.42, -0.42][i];
    b.turn(n, mix((p.tail - 0.5) * 2 * hang * (1 - sat), flat, lie * (1 - p.side)) + seat * sat + p.side * [-0.3, -0.3, -0.3, -0.2][i], l * (1 - lie * 0.7) + c * (i ? 0.75 : 0.95) + (p.down * (1 - c) + sat) * (s.cat ? [0.25, 0.7, 0.75, 0.6][i] : 0.14), 0); }
  b.solve();
  // ---- the legs: each foot has a place of its own, the joints follow
  for (const [A, B, C, D, off, sd] of LEG) {
    const f = A[0] === "f", ia = at[A], ib = at[B], ic = at[C], id = at[D], hs = f ? mix(off, off < 0.5 ? 0.5 : 1, run) : off, u = (((ph + hs) % 1) + 1) % 1, stance = u < duty, t = stance ? u / duty : (u - duty) / (1 - duty), reach = step * duty * 0.5; let z = stance ? mix(reach, -reach, t) : mix(-reach, reach, t * t * (3 - 2 * t)), y = stance ? 0 : Math.sin(t * Math.PI) * s.lift * mix(1, 1.7, run), flex = stance ? ss(0.75, 1, t) * 0.55 : f ? Math.sin(t * Math.PI) * 1.25 + (1 - t) * 0.55 : Math.sin(t * Math.PI) * 0.5 + (1 - t) * 0.45; z *= go; y *= go; flex *= go;
    a.fromArray(J, id * 3); const fx = a.x * (1 - 0.18 * go * (s.cat ? 2 : 1)), fz = a.z, fy = a.y; foot.set(fx, fy + y, fz + z); let pitch = flex; pole.set(0, 0, f ? -1 : 1);
    if (lie < 0.999 && p.sit > 0) { const m = p.sit * (1 - lie); if (f) { foot.z += m * (s.cat ? -0.075 : -0.075) * (s.cat ? 0.7 : 1); foot.x *= 1 - m * 0.25; } else { foot.z += m * (s.cat ? 0.085 : 0.16); foot.x += sd * m * (s.cat ? 0.012 : 0.03); pitch -= m * 0.0; pole.x += sd * m * 0.55; } }
    if (p.stretch > 0 && up > 0.5 && f) foot.z += p.stretch * 0.16;
    if (lie > 0) {
      // lying: elbows and hocks on the ground, paws before them
      const gy = fy * 0.9; if (f) { a.set(sd * Math.abs(fx) * (p.curl > 0.5 ? 0.6 : 0.95), gy, J[at.felbL * 3 + 2] + (s.cat ? 0.03 + 0.035 * rest : 0.13 + 0.10 * rest) - p.curl * 0.06); } else { a.set(sd * (Math.abs(fx) + (s.cat ? 0.03 : 0.045) + (s.cat ? 0.004 : 0.014) * rest), gy, J[at.kneeL * 3 + 2] + (s.cat ? -0.025 - 0.012 * rest : -0.005 - 0.035 * rest) + p.curl * (s.cat ? 0.02 : 0.04)); }
      foot.lerp(a, lie); pitch = mix(pitch, f ? 0.05 : 0, lie); pole.set(sd * (f ? 0.75 - 0.60 * rest : 0.40) * lie + (1 - lie) * pole.x, (f ? 0.12 - 0.75 * rest : 0.16) * lie, f ? -1 : 1); /* (elbows down on the ground beside the chest, not out like wings) */
    }
    if (p.lick > 0 && A === "farmL") { a.copy(b.P[at.head]).add(wrist.set(0, s.cat ? -0.045 : -0.05, s.cat ? 0.07 : 0.1).applyQuaternion(b.G[at.head])); a.y += Math.sin(T * 7) * 0.008; foot.lerp(a, p.lick); pitch = mix(pitch, 1.9, p.lick); }
    if (p.side > 0) { // asleep on the side: the legs lie out from the body, one over the other, half bent
      const low = sd > 0 ? 0 : 1, g = b.G[f ? at.chest : at.root]; a.fromArray(J, ia * 3); const l = f ? 0.80 : 0.86, hh = J[ia * 3 + 1] - fy; wrist.set(sd * 0.012 - (low ? -0.02 : 0.035) * 0, -hh * l, (f ? 0.10 : 0.09) + (low ? 0.05 : -0.02)).applyQuaternion(g).add(b.P[ia]); wrist.y = Math.max(fy * 1.0, wrist.y - 0.06 * (1 - low)); foot.lerp(wrist, p.side); }
    // the pastern: from the foot up to the wrist or hock, leaning as the step has it
    const px = J[ic * 3] - J[id * 3], py = J[ic * 3 + 1] - J[id * 3 + 1], pz = J[ic * 3 + 2] - J[id * 3 + 2], flat = lie * (1 - p.side) + (f ? 0 : p.sit * (1 - lie) * 0.92); q.setFromAxisAngle(X, f ? pitch * 0.9 - flat * 1.45 : pitch * 0.75 - flat * 1.28); wrist.set(px, py, pz); if (p.side > 0) { const g = b.G[f ? at.chest : at.root]; q.slerp(TQ.copy(g).multiply(TX.setFromAxisAngle(X, f ? 0.7 : 0.35)), p.side); } wrist.applyQuaternion(q).add(foot); if (p.side < 0.5) wrist.y = Math.max(wrist.y, fy * 0.6); else wrist.y = mix(wrist.y, (sd > 0 ? 1.6 : 0.62) * fy, p.side);
    if (p.side > 0) { pole.lerp(TV.set(0, 0, f ? -1 : 1).applyQuaternion(b.G[f ? at.chest : at.root]), p.side); }
    b.reach(ia, ib, ic, wrist, pole, f ? BACK : AHEAD); b.whole(ic, q, [id]); const toe = TQ.copy(q); if (p.side < 0.5) { TX.setFromAxisAngle(X, f ? Math.max(0, pitch - 0.7) * 0.6 : pitch * 0.3); toe.identity().multiply(TX); if (p.lick > 0 && A === "farmL") toe.slerp(q, p.lick); } b.whole(id, toe);
  }
  b.done();
}
const E = new THREE.Euler(), TQ = new THREE.Quaternion(), TX = new THREE.Quaternion(), TV = V();
