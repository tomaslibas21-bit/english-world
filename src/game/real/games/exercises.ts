// The eight exercises of the gym's workout (gym.ts), done as a trainer would show them: where the hips, the feet and the hands
// are at every moment, for a body of any size; the turns of the bones follow (cars/puppet.ts). Every exercise begins and ends in
// the way they just stand, so nothing jumps.
import type { GyMoveId } from "../../../content/gym";
import type { MatContact } from "../../soundscape";
import { JACK, SQUAT } from "./gym-takes";
import { BALL, CLA, FOOT, HAND, HEAD, LOW, NECK, PEL, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, clamp, mix, ss, turn, type Puppet, type Q, type V } from "../cars/puppet";

/** How long one takes (s), and when feet or palms meet the mat (part of the whole). */
export const LONG: Record<GyMoveId, number> = { jacks: 1.667, toes: 1.75, squats: 1.45, circles: 1.75, run: 1.5, reach: 1.7, lunges: 1.8, pushups: 2.25 };
export const BEATS: Record<GyMoveId, [number, MatContact][]> = { jacks: [[0.452, "jack"], [0.747, "jack"]], toes: [], squats: [[0, "step"]], circles: [], run: [[0.26, "left"], [0.46, "right"], [0.66, "left"], [0.86, "right"]], reach: [], lunges: [[0.24, "step"], [0.93, "step"]], pushups: [[0.19, "palm"]] };

/** One right after another of the same goes on out of the last landing, not out of standing: so long before the end of the one the next takes over (s), how long that is, and when its feet meet the mat. */
export const ON: Partial<Record<GyMoveId, { left: number; long: number; beats: [number, MatContact][] }>> = { jacks: { left: 0.30, long: 1.367, beats: [[0.300, "jack"], [0.690, "jack"]] } };
/** A recorded piece (gym-takes.ts), read smoothly between its pictures: all its numbers at picture `f`. `firm`: the numbers that stand still from one picture to the next and don't swing past (where a foot stands). */
const piece = (p: { n: number; of: number; data: string }, firm: number[] = []) => {
  const s = atob(p.data), W = p.of, d = Float32Array.from({ length: s.length / 2 }, (_, i) => (((s.charCodeAt(i * 2) | (s.charCodeAt(i * 2 + 1) << 8)) << 16) >> 16) / 1e4), o = new Float64Array(W), at = (j: number, c: number) => d[clamp(j, 0, p.n - 1) * W + c];
  return (f: number) => { const x = clamp(f, 0, p.n - 1), i = Math.min(p.n - 2, Math.floor(x)), u = x - i; for (let c = 0; c < W; c++) { const b = at(i, c), e = at(i + 1, c), p0 = b - at(i - 1, c), p1 = e - b, p2 = at(i + 2, c) - e, still = firm.includes(c), m = still && p0 * p1 <= 0 ? 0 : (p0 + p1) / 2, n = still && p1 * p2 <= 0 ? 0 : (p1 + p2) / 2; o[c] = b + u * (m + u * (3 * p1 - 2 * m - n + u * (m + n - 2 * p1))); } return o; };
};
const jack = piece(JACK, [5, 14]), squat = piece(SQUAT);

/** A moment of a body. Lengths in metres in its own room (x: their left, z: ahead), feet by the ball of the foot, arms by the way
 *  from the shoulder to the wrist: `th` how far raised (0: hanging, π: straight up), `ph` where (0: to the side, π/2: ahead), `r` how straight. */
const FEET = 6, AF = 5, A0 = 16, AA = 6, N = 28; // hips x y z, pelvis, back, head | feet (x y z turn heel) | arms (th ph r, elbow x y z)
type Key = Float64Array; const v = V3(), w = V3(), f0 = V3(), q0 = Q4(), q1 = Q4(), g1 = Q4(), pole = V3(), to = V3();
/** What is different from one body to the next, so that two never do it exactly alike: how high they jump, how far the arms go up (radians less), how deep they go down, how long they take. */
export interface Own { fly: number; arms: number; deep: number; slow: number; /** bare legs under short trousers */ shorts?: boolean }
/** Where in time they are: how much of the exercise the body has (`on`), how far each foot is on its step into the stance (or, `out`, back out of it), and which way they have turned for it, of `goal`. */
export interface When { on: number; steps: [number, number]; out: boolean; turned: number; goal: number; /** it follows another of the same (ON) */ again?: boolean }
/** How high a foot is lifted when it is put somewhere else (m). */ const LIFT = 0.04;
/** How thick a leg is in its clothes, from the line hip to knee outwards: so far below the hip joint (m; below 0: over it), so thick (m), and how much thicker ahead than at the side; measured on both learners, hers in shorts, his in trousers (with a loose shirt over them). */
interface Leg { at: [number, number][]; front: number }
const SHORTS: Leg = { at: [[-0.12, 0.074], [-0.04, 0.090], [0, 0.095], [0.17, 0.098], [0.23, 0.080], [0.40, 0.066]], front: 0.022 }, TROUSERS: Leg = { at: [[-0.12, 0.090], [0, 0.095], [0.17, 0.090], [0.28, 0.088], [0.46, 0.078]], front: 0.040 };
const thick = ({ at }: Leg, x: number) => { let i = 0; while (i < at.length - 2 && x > at[i + 1][0]) i++; const [a, b] = at[i], [c, d] = at[i + 1]; return mix(b, d, clamp((x - a) / (c - a), 0, 1)); };
/** Air between a hanging hand and the leg (m). */ const AIR = 0.007;
export interface Hold { at: V; up: V; palm: V; elbow: V; k: number }

export class Trainee {
  private a: Key = new Float64Array(N); private L0: Q[]; private hip0 = V3(); private H: number; private thigh: number; private shin: number; private ankle: number; private bx: number; private bz: number; private torso: number; private roll: V[]; /** how much the hands are at the toes */ private toes = 0; /** how much the hands are loose fists */ fists = 0; /** how far the hands are together over the head (jumping jacks) */ clap = 0; /** flat hands on the mat, in their own room */ readonly palms: [Hold, Hold]; /** a nod (0 to 1) */ nod = 0; /** they rest after an exercise (0 to 1): the weight on the leg behind, the other hip lower, its knee loose; the head down a little (`bow`) */ slack = 0; bow = 0; private roll2 = 0; /** out of breath (0 to 1), and where in a breath they are */ puff = 0; private lungs = Math.random() * 6;
  /** The places of a hand that would touch the leg first, from the wrist, the hand at rest, and how far the skin is from them (m). */
  private touch: [V, number][][];
  /** A hand that hangs keeps clear of the leg beside it, wherever the hips and the feet are: it is moved outwards as far as it takes. */
  private clear(s: 0 | 1) {
    const leg = this.own.shorts ? SHORTS : TROUSERS, p = this.p, b = UP + s * SIDE, h = HAND + s * SIDE, sd = s ? -1 : 1, H = p.P[THIGH + s * SIDE], K = p.P[THIGH + 1 + s * SIDE], line = w.copy(K).sub(H), long = line.length(); line.divideScalar(long);
    for (let n = 0; n < 3; n++) {
      let most = 0; for (const [off, skin] of this.touch[s]) { const d = v.copy(off).applyQuaternion(p.G[h]).add(p.P[h]).sub(H), x = d.dot(line); if (x < -0.16 || x > long) continue; d.addScaledVector(line, -x); const far = d.length() || 1e-4, ahead = clamp(d.z / far, 0, 1), out = (sd * d.x) / far; /* (what is before the leg, not beside it, only has to stay out of it; over the hip it matters less and less) */ most = Math.max(most, (thick(leg, x) + leg.front * ahead * ahead + skin + AIR * ss(-0.1, 0.5, out) - far) * ss(-0.16, -0.10, x)); }
      if (most < 0.0004) return; to.copy(p.P[h]); to.x += sd * most; pole.copy(p.P[b + 1]).sub(p.P[b]); pole.x += sd * 0.01; p.limb(b, to, pole); p.fk(b, h);
    }
  }
  /** Lets them breathe: faster and deeper after work, calm again within some ten seconds. */
  breathe(dt: number, works: boolean) { this.puff += ((works ? 1 : 0) - this.puff) * (1 - Math.exp(-dt / (works ? 2.6 : 5.5))); this.lungs += dt * (1.55 + 2.7 * this.puff); }
  /** where the feet are, as if they had not turned: x, z, turn */ private feet = [new Float64Array(3), new Float64Array(3)]; private from = [new Float64Array(3), new Float64Array(3)];
  constructor(readonly p: Puppet, readonly own: Own = { fly: 1, arms: 0, deep: 1, slow: 1 }) {
    const J = p.J; this.L0 = J.map(Q4); this.thigh = p.rest[THIGH + 1].length(); this.shin = p.rest[FOOT].length(); this.ankle = J[FOOT].y; this.H = J[THIGH].y - 0.006; this.bx = Math.abs(J[THIGH].x) * 1.05; this.bz = J[BALL].z - J[FOOT].z; this.torso = J[UP].y - J[THIGH].y; this.roll = [0, 1].map((s) => J[FOOT + s * SIDE].clone().sub(J[BALL + s * SIDE])); const h = (): Hold => ({ at: V3(), up: V3(), palm: V3(0, -1, 0), elbow: V3(), k: 0 }); this.palms = [h(), h()]; this.touch = p.hands.map((w) => (w ? [[V3(), 0.022] as [V, number], ...[1, 4].map((i): [V, number] => [w.fingers[i].j[0].clone().sub(w.wrist), 0.015]), ...w.fingers.map((f): [V, number] => [f.tip.clone().sub(w.wrist), 0.010])] : []));
  }
  /** What the body does now, as a moment. */
  private read(k: Key) {
    const p = this.p; p.fk(); v.copy(p.seat).applyQuaternion(p.G[PEL]).add(p.hip); k[0] = v.x; k[1] = v.y; k[2] = v.z; f0.set(0, 1, 0).applyQuaternion(p.G[PEL]); k[3] = Math.atan2(f0.z, f0.y); f0.set(0, 1, 0).applyQuaternion(p.G[S3]); k[4] = Math.atan2(f0.z, f0.y) - k[3]; k[5] = 0;
    for (const s of [0, 1]) { const o = s * SIDE, i = FEET + s * AF, b = p.P[BALL + o]; f0.set(0, 0, 1).applyQuaternion(p.G[FOOT + o]); k[i] = b.x; k[i + 1] = b.y - p.J[BALL + o].y; k[i + 2] = b.z; k[i + 3] = Math.atan2(f0.x, f0.z); k[i + 4] = Math.max(0, Math.asin(clamp(-f0.y, -1, 1)));
      this.arm(k, s, v.copy(p.P[HAND + o]).sub(p.P[UP + o]), w.copy(p.P[LOW + o]).sub(p.P[UP + o])); }
  }
  /** Writes an arm that goes along `d` (shoulder to wrist), its elbow towards `e`. */
  private arm(k: Key, s: number, d: V, e: V) { const i = A0 + s * AA, sd = s ? -1 : 1, r = d.length(), x = (d.x * sd) / r, y = d.y / r, z = d.z / r; k[i] = Math.acos(clamp(-y, -1, 1)); k[i + 1] = Math.atan2(z, x); k[i + 2] = r / this.p.armLen; const u = d.clone().divideScalar(r), q = e.clone().addScaledVector(u, -e.dot(u)); if (q.lengthSq() < 1e-6) q.set(0, 0, -1); q.normalize(); k[i + 3] = q.x * sd; k[i + 4] = q.y; k[i + 5] = q.z; }
  private bent(k: Key, s: number, swing: number, elbow: number, out = 0.1, /** how far the forearm goes in towards the middle (below 0: outwards) */ inwards = 0.6) { const a = this.p.rest[LOW].length(), b = this.p.rest[HAND].length(), sd = s ? -1 : 1, up = V3(sd * out, -Math.cos(swing), Math.sin(swing)).normalize(), fo = V3(-sd * out * inwards, -Math.cos(swing + elbow), Math.sin(swing + elbow)).normalize(); this.arm(k, s, up.clone().multiplyScalar(a).addScaledVector(fo, b), up); }
  private set(k: Key, i: number, ...x: number[]) { x.forEach((y, j) => (k[i + j] = y)); }
  /** Standing upright, ready to begin. */
  private base(): Key { const k = new Float64Array(N); this.set(k, 0, 0, this.H, 0.004, 0.03, 0, 0); for (const s of [0, 1]) { const sd = s ? -1 : 1; this.set(k, FEET + s * AF, sd * this.bx, 0, this.bz + 0.002, sd * 0.09, 0); this.set(k, A0 + s * AA, 0.2, 0.25, 0.97, 0.3, 0, -1); } return k; }
  private key(m: GyMoveId, u: number, again = false): Key {
    const k = this.base(), { thigh, shin, ankle, H, bx, bz } = this, legs = thigh + shin, F = (s: number) => FEET + s * AF, A = (s: number) => A0 + s * AA, sides = [[0, 1], [1, -1]] as const, z0 = k[FEET + 2], { palms, own } = this; palms[0].k = palms[1].k = 0; this.toes = this.fists = this.clap = 0;
    switch (m) {
      case "jacks": { // as somebody was recorded doing them (gym-takes.ts): a dip with the arms on their way already, both feet well off the mat, down on knees that give a hand's breadth while the arms come together over the head, and back the same way
        // (pictures 0 to 25: out of standing to the lowest moment with the feet apart; to 41: the lowest with the feet together; to 57: out again, which is as 25)
        const t = u * (again ? ON.jacks!.long : LONG.jacks) * 30, f = again && t < 16 ? 41 + t : Math.min(41, (again ? 9 : 0) + t), past = again && t < 16 ? 0 : Math.max(0, (again ? 9 : 0) + t - 41) / 30, D = jack(f), fly = own.fly, h = D[0] * legs, up = 1 - ss(0, 0.40, past), trunk = 1 - ss(0.06, 0.48, past);
        k[1] = H - 0.024 + (h > 0 ? h * fly : h) * up; k[2] += D[1] * legs * up; k[3] = 0.03 + D[2] * trunk; k[4] = D[3] * trunk; k[5] = (D[4] + D[3] * 0.4) * trunk; this.clap = ss(2.42, 3.13, Math.min(D[8], D[17]) - own.arms);
        for (const [s, sd] of sides) { const i = 5 + s * 9, x = D[i]; this.set(k, F(s), sd * mix(bx * 0.84, bx + 0.265, x), Math.max(0, D[i + 1]) * legs * fly, z0, sd * mix(0.09, 0.30, x), Math.max(0, D[i + 2])); this.set(k, A(s), D[i + 3] - own.arms * ss(1.6, 3.2, D[i + 3]), D[i + 4], D[i + 5], D[i + 6], D[i + 7], D[i + 8]); } break; }
      case "toes": { // the hips go back, the legs stay straight, the hands reach the toes
        const g = ss(0.03, 0.42, u) * (1 - ss(0.58, 0.97, u)); k[2] = z0 - bz * 0.9 - 0.13 * g; k[1] = Math.min(H, ankle + Math.sqrt(Math.max(0, (legs * 0.996) ** 2 - (k[2] - (z0 - bz)) ** 2))); k[3] = 1.42 * g; k[4] = 0.80 * g; k[5] = 0.10 * g; this.toes = ss(0.45, 0.98, g); for (const [s, sd] of sides) { this.set(k, A(s), mix(0.3, 0.13, g) + 0.35 * Math.sin(Math.PI * Math.min(1, g)) * (1 - g), Math.PI / 2, 0.985, 0.6, 0, -0.8); } break; }
      case "squats": { // as recorded: the hips go back before they go down, no rest at the lowest point, up again fast out of it, and ahead last; feet as wide as the shoulders, heels on the mat, thighs level, chest up; the arms swing ahead and up a moment behind the body
        const late = squat((u - 0.05) * 43)[0], D = squat(u * 43), g = D[0] * own.deep, back = D[1] * own.deep, chest = (0.68 / 0.77) * (D[2] + D[3]) * own.deep, W = bx + 0.145, za = z0 - bz, kz = za + shin * Math.sin(0.5), low = ankle + shin * Math.cos(0.5) + thigh * 0.02, up = ss(0.01, 0.80, late);
        k[1] = mix(H - 0.022, low, g); k[2] = mix(k[2], kz - thigh, back); k[3] = 0.03 + (0.62 / 0.46) * D[2] * own.deep; k[4] = 0.03 + chest - k[3]; k[5] = -0.92 * chest;
        for (const [s, sd] of sides) { this.set(k, F(s), sd * W, 0, z0, sd * 0.34, 0); this.set(k, A(s), mix(0.2, 1.58, up) + 0.10 * ss(0.80, 1, late), Math.PI / 2 - mix(0.5, 0.06, ss(0, 0.4, up)), 0.97 - 0.05 * Math.sin(Math.PI * up), 0.5, -0.8, 0); } break; }
      case "circles": { // arms straight out at the height of the shoulders, two round circles
        const g = ss(0, 0.17, u) * (1 - ss(0.83, 1, u)), c = clamp((u - 0.12) / 0.76, 0, 1) * 4 * Math.PI, q = ss(0.1, 0.2, u) * (1 - ss(0.8, 0.9, u)); k[4] = -0.04 * g + 0.015 * Math.sin(c) * q; for (const [s, sd] of sides) { this.set(k, F(s), sd * (bx + 0.03), 0, z0, sd * 0.14, 0); this.set(k, A(s), mix(0.18, 1.56, g) + 0.27 * Math.cos(c) * q, 0.05 + 0.27 * Math.sin(c) * q, 0.985, 0, 0, -1); } break; }
      case "run": { // on the spot: knees high, the other arm ahead, down on the ball of the foot
        const e = ss(0, 0.07, u) * (1 - ss(0.86, 0.97, u)), n = clamp((u - 0.06) / 0.80, 0, 1) * 4, up = (s: number) => { const t = n - s; return t <= 0 || t >= 4 ? 0 : t % 2 < 1 ? Math.sin(Math.PI * (t % 2)) ** 0.85 : 0; }, a = up(0), b = up(1), sw = a - b; k[1] = H - 0.012 * e + 0.035 * e * Math.max(a, b); k[2] += 0.02 * e; k[3] = 0.08 * e; k[4] = 0.02; for (const [s, sd] of sides) { const l = (s ? b : a) * e; this.set(k, F(s), sd * bx * mix(1, 0.86, l), mix(0, H - shin * 0.93 - ankle * 0.2, l), z0 + thigh * 0.62 * l, sd * 0.05, mix(0.22 * e, 0.42, l)); this.bent(k, s, (s ? sw : -sw) * 0.78 * e + 0.02, mix(0.35, 1.62, e), 0.12); } break; }
      case "reach": { // up on the toes, as long as one can be, looking at the hands
        const g = ss(0.02, 0.40, u) * (1 - ss(0.64, 0.98, u)), t = ss(0.18, 0.46, u) * (1 - ss(0.60, 0.88, u)), h = 0.62 * t; k[1] = H + 0.004 * g + (this.roll[0].y * Math.cos(h) - this.roll[0].z * Math.sin(h) - this.roll[0].y); k[2] = mix(k[2], z0 - 0.012, t); k[3] = 0.03 - 0.03 * g; k[4] = -0.10 * g; k[5] = -0.38 * t; for (const [s, sd] of sides) { this.set(k, F(s), sd * bx, 0, z0, sd * 0.09, h); this.set(k, A(s), mix(0.18, 2.98, g), mix(1.1, 0.75, g), mix(0.96, 0.995, g), 0.7, 0, mix(-1, 0.4, g)); } break; }
      case "lunges": { // a long step ahead, both knees at a right angle, the back upright, and back again
        const step = ss(0.02, 0.24, u) * (1 - ss(0.70, 0.93, u)), arc = Math.sin(Math.PI * clamp((u - 0.02) / 0.22, 0, 1)) + Math.sin(Math.PI * clamp((u - 0.70) / 0.23, 0, 1)), g = ss(0.17, 0.46, u) * (1 - ss(0.56, 0.80, u)), far = thigh * 0.98 + shin * 1.02, h = 0.98 * g + 0.25 * step * (1 - g), zf = z0 + far * step; this.set(k, F(0), bx, 0.075 * arc, zf, 0.05, 0.10 * arc); this.set(k, F(1), -bx, 0, z0, -0.05, h);
        k[1] = mix(H - 0.10 * step, ankle + shin * 1.0, g); k[2] = mix(mix(k[2], z0 - bz + far * 0.52, step), zf - bz - thigh * 0.99, g); k[3] = 0.04; k[4] = 0.02; k[5] = -0.02; this.bent(k, 1, 0.55 * step, mix(0.3, 1.45, step), 0.12); this.bent(k, 0, -0.45 * step, mix(0.3, 1.15, step), 0.14); break; }
      case "pushups": { // hands down, feet back into one straight line; the chest to the mat and up; feet in, and up
        const lay = ss(0.19, 0.33, u) * (1 - ss(0.68, 0.81, u)), crouch = ss(0.0, 0.18, u) * (1 - ss(0.81, 0.99, u)), dn = ss(0.33, 0.48, u) * (1 - ss(0.52, 0.68, u)), arm = this.p.armLen, zh = z0 + 0.34, hop = Math.sqrt(Math.max(0, Math.sin(Math.PI * clamp((u - 0.185) / 0.15, 0, 1)))) + Math.sqrt(Math.max(0, Math.sin(Math.PI * clamp((u - 0.675) / 0.14, 0, 1)))), wr = 0.055, b = legs * 0.995 + this.torso;
        const sy = mix(wr + arm * 0.985, 0.205, dn), h = 1.22, ay = this.roll[0].y * Math.cos(h) - this.roll[0].z * Math.sin(h) + this.p.J[BALL].y, sz = zh + 0.03 * dn, dz = Math.sqrt(Math.max(0.1, b * b - (sy - ay) ** 2)), an = sz - dz, t = (legs * 0.995) / b, P = Math.atan2(dz, sy - ay), ball = an - (this.roll[0].y * Math.sin(h) + this.roll[0].z * Math.cos(h));
        const cy = 0.40, cz = z0 - bz - 0.13; k[1] = mix(mix(H, cy, crouch), ay + (sy - ay) * t, lay); k[2] = mix(mix(k[2], cz, crouch), an + dz * t, lay); k[3] = mix(1.15 * crouch, P, lay); k[4] = mix(0.42 * crouch, 0, lay); k[5] = mix(-0.35 * crouch, -0.22, lay); for (const [s, sd] of sides) { this.set(k, F(s), sd * bx * 0.95, 0.07 * hop, mix(z0, ball, lay), sd * 0.04, mix(0.72 * crouch, h, lay)); this.set(k, A(s), mix(0.35, 0.05, crouch), Math.PI / 2, 0.9, 0.7, 0, -0.7);
          const q = palms[s]; q.k = ss(0.04, 0.15, u) * (1 - ss(0.84, 0.95, u)); q.at.set(sd * (Math.abs(this.p.J[UP].x) + 0.055), 0.004, zh + 0.045); q.up.set(-sd, 0, 0.12); q.elbow.set(sd * 0.75, 0.25, -0.72); } break; }
    } return k;
  }
  /** An exercise begins: the feet step from where they are now. */
  begin() { this.feet.forEach((f, s) => this.from[s].set(f)); }
  /** Lays moment `u` (0 to 1) of exercise `m` over the way they stand. */
  lay(m: GyMoveId, u: number, w0: When) {
    const p = this.p, a = this.a; for (let i = 0; i < p.n; i++) this.L0[i].copy(p.L[i]); this.hip0.copy(p.hip); this.read(a); const k = this.key(m, clamp(u, 0, m === "jacks" ? 1.4 : 1), w0.again), { on, turned, goal } = w0, F: Key = new Float64Array(2 * AF); k[5] += 0.20 * this.nod;
    // (a foot stands where it was put, whatever the body above it does and however it turns, until it is lifted and put somewhere else)
    for (const s of [0, 1]) { const i = FEET + s * AF, q = w0.steps[s], e = ss(0, 1, q), cg = Math.cos(goal), sg = Math.sin(goal), there = [k[i] * cg + k[i + 2] * sg, -k[i] * sg + k[i + 2] * cg, k[i + 3] + goal], A = w0.out ? there : this.from[s], B = w0.out ? [a[i], a[i + 2], a[i + 3]] : there, x = mix(A[0], B[0], e), z = mix(A[1], B[1], e), far = Math.hypot(B[0] - A[0], B[1] - A[1]) + 0.12 * Math.abs(B[2] - A[2]), up = Math.sin(Math.PI * q) * clamp(far / 0.035, 0, 1), h = w0.out ? 1 - e : e; this.feet[s].set([x, z, mix(A[2], B[2], e)]);
      const ct = Math.cos(-turned), st = Math.sin(-turned); F[s * AF] = x * ct + z * st; F[s * AF + 2] = -x * st + z * ct; F[s * AF + 1] = k[i + 1] * h + LIFT * up; F[s * AF + 3] = this.feet[s][2] - turned; F[s * AF + 4] = k[i + 4] * h + 0.30 * Math.sin(Math.PI * Math.min(1, q * 1.25)) * (up > 0 ? 1 : 0) * clamp(far / 0.035, 0, 1); }
    for (const q of this.palms) q.k *= ss(0.2, 0.9, on); this.toes *= on; this.clap *= on; this.put(k, on, m, F);
  }
  /** Between two exercises: how somebody stands who will move at once. Feet as wide as the hips, one a little ahead, the weight on one leg and slowly over to the other, soft knees, the chest up.
   *  `arms`: their own arms stay (0) or hang ready with bent elbows (1). */
  ready(t: number, on: number, lead: 0 | 1, arms: number) { this.stand(t, on, lead, arms); this.feet.forEach((f, s) => { const i = FEET + s * AF, k = this.now; f.set([k[i], k[i + 2], k[i + 3]]); }); }
  private now: Key = new Float64Array(N);
  /** The same, while the feet are on their way elsewhere. */
  stand(t: number, on: number, lead: 0 | 1, arms: number) {
    const p = this.p, a = this.a; if (on <= 0) return; for (let i = 0; i < p.n; i++) this.L0[i].copy(p.L[i]); this.hip0.copy(p.hip); this.read(a); const k = this.base(), { bx, bz, H } = this, z0 = k[FEET + 2], over = Math.sin(t * (lead ? 0.78 : 0.93) + lead * 2.4), rest = this.slack, side = mix(clamp(over * 1.9, -1, 1), (lead ? 1 : -1) * (1 - 0.12 * Math.sin(t * 0.7)), rest), air = Math.sin(this.lungs), deep = 1 + 1.9 * this.puff;
    k[0] = mix(0.027, 0.050, rest) * side; k[1] = H - 0.020 - 0.007 * rest - 0.004 * air; this.roll2 = 0.075 * side * rest; k[2] = z0 - bz + 0.035; k[3] = 0.035 + 0.05 * this.puff; k[4] = -0.055 - 0.018 * air * deep; k[5] = -0.05 * this.puff + 0.012 * air * deep + 0.17 * this.bow; for (const [s, sd] of [[0, 1], [1, -1]] as const) { this.set(k, FEET + s * AF, sd * (bx + 0.042), 0, z0 + (s === lead ? 0.085 : -0.045), sd * (s === lead ? 0.10 : 0.30), /* (the heel of the leg that has nothing to carry comes up a little) */ 0.13 * ss(0.55, 1, -side * sd)); if (arms > 0) { const q = k.slice(); this.bent(q, s, 0.02 + 0.03 * Math.sin(t * 0.9 + s * 1.7), 0.30, 0.17, -0.25); /* (beside the thighs, not before the hips) */ for (let i = A0 + s * AA; i < A0 + (s + 1) * AA; i++) k[i] = mix(a[i], q[i], arms); } else for (let i = A0 + s * AA; i < A0 + (s + 1) * AA; i++) k[i] = a[i]; }
    this.toes = this.fists = this.clap = 0; this.put(k, on, null); this.now = k; this.roll2 = 0; }
  private put(k: Key, on: number, m: GyMoveId | null, F?: Key) {
    const p = this.p, a = this.a; for (let i = 0; i < N; i++) if (i !== 5) k[i] = F && i >= FEET && i < A0 ? F[i - FEET] : mix(a[i], k[i], on);
    // ---- the trunk
    for (const b of [S1, S2, S3, NECK, HEAD]) p.L[b].slerp(q0.identity(), on * 0.7); turn(k[3], 0, this.roll2, q1); p.sit(v.set(k[0], k[1], k[2]), q1); const lean = k[4]; /* (over a hip that hangs the back bends to the other side) */ turn(lean * 0.4, 0, -0.75 * this.roll2, p.L[S1]); turn(lean * 0.35, 0, -0.55 * this.roll2, p.L[S2]); turn(lean * 0.25, 0, 0, p.L[S3]); p.L[NECK].premultiply(turn(k[5] * 0.45 * on, 0, 0, q0)); p.L[HEAD].premultiply(turn(k[5] * 0.55 * on, 0, 0, q0));
    for (const s of [0, 1] as const) { const sd = s ? -1 : 1, i = A0 + s * AA, up = ss(1.1, 3.0, k[i]); turn(0, 0, sd * 0.42 * up, q0); p.L[CLA + s * SIDE].slerp(q0, on); } p.fk();
    // ---- legs: the ball of the foot says where, the heel turns round it, the toes stay flat
    const legs = () => { for (const s of [0, 1] as const) { const o = s * SIDE, i = FEET + s * AF, heel = k[i + 4]; turn(heel, k[i + 3], 0, g1); to.copy(this.roll[s]).applyQuaternion(g1); to.x += k[i]; to.y += k[i + 1] + p.J[BALL + o].y; to.z += k[i + 2]; pole.set(Math.sin(k[i + 3]), -Math.sin(k[3] * 0.5), Math.cos(k[i + 3]) * Math.cos(k[3] * 0.5)); p.limb(THIGH + o, to, pole, g1); const bend = k[i + 1] > 0.02 ? heel * 0.35 : heel; turn(-bend, 0, 0, p.L[BALL + o]); } }; if (!F) legs();
    // ---- arms
    for (const s of [0, 1] as const) { const o = s * SIDE, sd = s ? -1 : 1, i = A0 + s * AA, th = k[i], ph = k[i + 1], r = k[i + 2] * p.armLen; to.set(sd * Math.sin(th) * Math.cos(ph), -Math.cos(th), Math.sin(th) * Math.sin(ph)).multiplyScalar(r).add(p.P[UP + o]); if (this.toes) { const j = FEET + s * AF; v.set(k[j] + sd * 0.012, 0.165, k[j + 2] + 0.045); to.lerp(v, this.toes); } pole.set(sd * k[i + 3], k[i + 4], k[i + 5]); p.limb(UP + o, to, pole); }
    if (m === "run" || m === "lunges") this.fists = ss(0.3, 1, on);
    // (the first and last moments: what these numbers can't say, a hip pushed out, a hand turned)
    const back = 1 - ss(0, 0.5, on); if (back > 0) p.blend(this.L0, this.hip0, back); p.fk(); if (F) { legs(); p.fk(); } if (!this.toes && !this.palms[0].k) for (const s of [0, 1] as const) this.clear(s);
  }
}
