// The eight exercises of the gym's workout (gym.ts), done as a trainer would show them: where the hips, the feet and the hands
// are at every moment, for a body of any size; the turns of the bones follow (cars/puppet.ts). Every exercise begins and ends in
// the way they just stand, so nothing jumps.
import type { GyMoveId } from "../../../content/gym";
import type { MatContact } from "../../soundscape";
import { BALL, CLA, FOOT, HAND, HEAD, LOW, NECK, PEL, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, clamp, mix, ss, turn, type Puppet, type Q, type V } from "../cars/puppet";

/** How long one takes (s), and when feet or palms meet the mat (part of the whole). */
export const LONG: Record<GyMoveId, number> = { jacks: 1.42, toes: 1.75, squats: 1.55, circles: 1.75, run: 1.5, reach: 1.7, lunges: 1.8, pushups: 2.25 };
export const BEATS: Record<GyMoveId, [number, MatContact][]> = { jacks: [[0.345, "jack"], [0.795, "jack"]], toes: [], squats: [[0.03, "step"]], circles: [], run: [[0.26, "left"], [0.46, "right"], [0.66, "left"], [0.86, "right"]], reach: [], lunges: [[0.24, "step"], [0.93, "step"]], pushups: [[0.19, "palm"]] };

/** A moment of a body. Lengths in metres in its own room (x: their left, z: ahead), feet by the ball of the foot, arms by the way
 *  from the shoulder to the wrist: `th` how far raised (0: hanging, π: straight up), `ph` where (0: to the side, π/2: ahead), `r` how straight. */
const FEET = 6, AF = 5, A0 = 16, AA = 6, N = 28; // hips x y z, pelvis, back, head | feet (x y z turn heel) | arms (th ph r, elbow x y z)
type Key = Float64Array; const v = V3(), w = V3(), f0 = V3(), q0 = Q4(), q1 = Q4(), g1 = Q4(), pole = V3(), to = V3();
/** What is different from one body to the next, so that two never do it exactly alike: how high they jump, how far the arms go up (radians less), how deep they go down, how long they take. */
export interface Own { fly: number; arms: number; deep: number; slow: number }
/** Where in time they are: how much of the exercise the body has (`on`), how far each foot is on its step into the stance (or, `out`, back out of it), and which way they have turned for it, of `goal`. */
export interface When { on: number; steps: [number, number]; out: boolean; turned: number; goal: number }
/** How high a foot is lifted when it is put somewhere else (m). */ const LIFT = 0.04;
export interface Hold { at: V; up: V; palm: V; elbow: V; k: number }

export class Trainee {
  private a: Key = new Float64Array(N); private L0: Q[]; private hip0 = V3(); private H: number; private thigh: number; private shin: number; private ankle: number; private bx: number; private bz: number; private torso: number; private roll: V[]; /** how much the hands are at the toes */ private toes = 0; /** how much the hands are loose fists */ fists = 0; /** flat hands on the mat, in their own room */ readonly palms: [Hold, Hold]; /** a nod (0 to 1) */ nod = 0; /** out of breath (0 to 1), and where in a breath they are */ puff = 0; private lungs = Math.random() * 6;
  /** Lets them breathe: faster and deeper after work, calm again within some ten seconds. */
  breathe(dt: number, works: boolean) { this.puff += ((works ? 1 : 0) - this.puff) * (1 - Math.exp(-dt / (works ? 2.6 : 5.5))); this.lungs += dt * (1.55 + 2.7 * this.puff); }
  /** where the feet are, as if they had not turned: x, z, turn */ private feet = [new Float64Array(3), new Float64Array(3)]; private from = [new Float64Array(3), new Float64Array(3)];
  constructor(readonly p: Puppet, readonly own: Own = { fly: 1, arms: 0, deep: 1, slow: 1 }) {
    const J = p.J; this.L0 = J.map(Q4); this.thigh = p.rest[THIGH + 1].length(); this.shin = p.rest[FOOT].length(); this.ankle = J[FOOT].y; this.H = J[THIGH].y - 0.006; this.bx = Math.abs(J[THIGH].x) * 1.05; this.bz = J[BALL].z - J[FOOT].z; this.torso = J[UP].y - J[THIGH].y; this.roll = [0, 1].map((s) => J[FOOT + s * SIDE].clone().sub(J[BALL + s * SIDE])); const h = (): Hold => ({ at: V3(), up: V3(), palm: V3(0, -1, 0), elbow: V3(), k: 0 }); this.palms = [h(), h()];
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
  private key(m: GyMoveId, u: number): Key {
    const k = this.base(), { thigh, shin, ankle, H, bx, bz } = this, legs = thigh + shin, F = (s: number) => FEET + s * AF, A = (s: number) => A0 + s * AA, sides = [[0, 1], [1, -1]] as const, z0 = k[FEET + 2], { palms, own } = this; palms[0].k = palms[1].k = 0; this.toes = this.fists = 0;
    switch (m) {
      case "jacks": { // a small bend, out in the air, arms up at the sides; down on bent knees; and back the same way
        // (a quarter of a second in the air, 7 cm high; the toes land first, the heels some 70 thousandths after them, on knees that give)
        const out = ss(0.150, 0.350, u) * (1 - ss(0.600, 0.800, u)), arms = ss(0.09, 0.385, u) * (1 - ss(0.555, 0.85, u)), air = (a: number, b: number) => { const t = clamp((u - a) / (b - a), 0, 1); return 4 * t * (1 - t); }, fly = air(0.165, 0.345) + air(0.615, 0.795), toe = (a: number, b: number) => ss(a - 0.05, a, u) * (1 - ss(b, b + 0.055, u)), heel = toe(0.165, 0.345) + toe(0.615, 0.795), /* (how low the hips are: loaded before each jump; the ground is hit, the knees give for a tenth of a second, and come up again more slowly than they went down) */ dip = 0.95 * ss(0.015, 0.105, u) * (1 - ss(0.115, 0.165, u)) + ss(0.335, 0.425, u) * (1.45 - 0.75 * ss(0.435, 0.545, u)) * (1 - ss(0.575, 0.617, u)) + 0.25 * ss(0.53, 0.575, u) * (1 - ss(0.58, 0.617, u)) + 1.45 * ss(0.785, 0.875, u) * (1 - ss(0.885, 1, u)), /* the arms' weight comes down a moment after the feet */ late = ss(0.385, 0.455, u) * (1 - ss(0.47, 0.56, u)), wide = mix(bx, bx + 0.29, out);
        k[1] = Math.sqrt(Math.max(0.01, legs * legs * 0.985 - (wide - bx) ** 2)) + ankle - 0.066 * dip + 0.082 * own.fly * fly; k[2] -= 0.022 * dip; k[3] = 0.05 + 0.13 * dip; k[4] = -0.05 * dip; for (const [s, sd] of sides) { this.set(k, F(s), sd * wide, 0.076 * own.fly * fly, z0, sd * mix(0.09, 0.3, out), 0.05 + 0.42 * heel); this.set(k, A(s), mix(0.16, 2.78 - own.arms - 0.17 * late, ss(0.05, 0.95, arms)), mix(0.1, 0.16, arms) + 0.10 * Math.sin(Math.PI * arms), mix(0.96, 0.94, arms) - 0.055 * late - 0.05 * Math.sin(Math.PI * arms), 0.2, -0.1, mix(-1, -0.55, arms)); } k[5] = -0.05 * arms + 0.055 * dip - 0.03 * fly; break; }
      case "toes": { // the hips go back, the legs stay straight, the hands reach the toes
        const g = ss(0.03, 0.42, u) * (1 - ss(0.58, 0.97, u)); k[2] = z0 - bz * 0.9 - 0.13 * g; k[1] = Math.min(H, ankle + Math.sqrt(Math.max(0, (legs * 0.996) ** 2 - (k[2] - (z0 - bz)) ** 2))); k[3] = 1.42 * g; k[4] = 0.80 * g; k[5] = 0.10 * g; this.toes = ss(0.45, 0.98, g); for (const [s, sd] of sides) { this.set(k, A(s), mix(0.3, 0.13, g) + 0.35 * Math.sin(Math.PI * Math.min(1, g)) * (1 - g), Math.PI / 2, 0.985, 0.6, 0, -0.8); } break; }
      case "squats": { // feet as wide as the shoulders, hips back and down, heels on the mat, chest up, arms ahead
        /* (down slowly, the last centimetres a little further than meant, as the thighs catch the weight; up with a push that is strongest at the bottom) */ const g = ss(0.04, 0.43, u) * (1 - ss(0.555, 0.93, u) ** 0.86) * (1 + 0.045 * Math.sin(Math.PI * clamp((u - 0.38) / 0.20, 0, 1))) * own.deep, W = bx + 0.105, lean = 0.50 * g, za = z0 - bz, flex = lean, kz = za + shin * Math.sin(flex), ky = ankle + shin * Math.cos(flex); k[1] = mix(H - 0.010, ky + thigh * 0.02, g); const hz = kz - Math.sqrt(Math.max(0, thigh * thigh - (ky - k[1]) ** 2)); k[2] = mix(k[2], hz, ss(0, 1, g)); k[3] = 0.62 * g; k[4] = -0.10 * g; k[5] = -0.40 * g; for (const [s, sd] of sides) { this.set(k, F(s), sd * W, 0, z0, sd * 0.34, 0); this.set(k, A(s), mix(0.2, 1.62, ss(0.05, 0.75, g)), Math.PI / 2 - 0.06, 0.97, 0.5, -0.8, 0); } break; }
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
          const q = palms[s]; q.k = ss(0.05, 0.18, u) * (1 - ss(0.80, 0.91, u)); q.at.set(sd * (Math.abs(this.p.J[UP].x) + 0.055), 0.004, zh + 0.045); q.up.set(-sd, 0, 0.12); q.elbow.set(sd * 0.75, 0.25, -0.72); } break; }
    } return k;
  }
  /** An exercise begins: the feet step from where they are now. */
  begin() { this.feet.forEach((f, s) => this.from[s].set(f)); }
  /** Lays moment `u` (0 to 1) of exercise `m` over the way they stand. */
  lay(m: GyMoveId, u: number, w0: When) {
    const p = this.p, a = this.a; for (let i = 0; i < p.n; i++) this.L0[i].copy(p.L[i]); this.hip0.copy(p.hip); this.read(a); const k = this.key(m, clamp(u, 0, 1)), { on, turned, goal } = w0, F: Key = new Float64Array(2 * AF); k[5] += 0.20 * this.nod;
    // (a foot stands where it was put, whatever the body above it does and however it turns, until it is lifted and put somewhere else)
    for (const s of [0, 1]) { const i = FEET + s * AF, q = w0.steps[s], e = ss(0, 1, q), cg = Math.cos(goal), sg = Math.sin(goal), there = [k[i] * cg + k[i + 2] * sg, -k[i] * sg + k[i + 2] * cg, k[i + 3] + goal], A = w0.out ? there : this.from[s], B = w0.out ? [a[i], a[i + 2], a[i + 3]] : there, x = mix(A[0], B[0], e), z = mix(A[1], B[1], e), far = Math.hypot(B[0] - A[0], B[1] - A[1]) + 0.12 * Math.abs(B[2] - A[2]), up = Math.sin(Math.PI * q) * clamp(far / 0.035, 0, 1), h = w0.out ? 1 - e : e; this.feet[s].set([x, z, mix(A[2], B[2], e)]);
      const ct = Math.cos(-turned), st = Math.sin(-turned); F[s * AF] = x * ct + z * st; F[s * AF + 2] = -x * st + z * ct; F[s * AF + 1] = k[i + 1] * h + LIFT * up; F[s * AF + 3] = this.feet[s][2] - turned; F[s * AF + 4] = k[i + 4] * h + 0.30 * Math.sin(Math.PI * Math.min(1, q * 1.25)) * (up > 0 ? 1 : 0) * clamp(far / 0.035, 0, 1); }
    for (const q of this.palms) q.k *= ss(0.2, 0.9, on); this.toes *= on; this.put(k, on, m, F);
  }
  /** Between two exercises: how somebody stands who will move at once. Feet as wide as the hips, one a little ahead, the weight on one leg and slowly over to the other, soft knees, the chest up.
   *  `arms`: their own arms stay (0) or hang ready with bent elbows (1). */
  ready(t: number, on: number, lead: 0 | 1, arms: number) { this.stand(t, on, lead, arms); this.feet.forEach((f, s) => { const i = FEET + s * AF, k = this.now; f.set([k[i], k[i + 2], k[i + 3]]); }); }
  private now: Key = new Float64Array(N);
  /** The same, while the feet are on their way elsewhere. */
  stand(t: number, on: number, lead: 0 | 1, arms: number) {
    const p = this.p, a = this.a; if (on <= 0) return; for (let i = 0; i < p.n; i++) this.L0[i].copy(p.L[i]); this.hip0.copy(p.hip); this.read(a); const k = this.base(), { bx, bz, H } = this, z0 = k[FEET + 2], over = Math.sin(t * (lead ? 0.78 : 0.93) + lead * 2.4), side = clamp(over * 1.9, -1, 1), air = Math.sin(this.lungs), deep = 1 + 1.9 * this.puff;
    k[0] = 0.027 * side; k[1] = H - 0.020 - 0.004 * air; k[2] = z0 - bz + 0.035; k[3] = 0.035 + 0.05 * this.puff; k[4] = -0.055 - 0.018 * air * deep; k[5] = -0.05 * this.puff + 0.012 * air * deep; for (const [s, sd] of [[0, 1], [1, -1]] as const) { this.set(k, FEET + s * AF, sd * (bx + 0.042), 0, z0 + (s === lead ? 0.085 : -0.045), sd * (s === lead ? 0.10 : 0.30), /* (the heel of the leg that has nothing to carry comes up a little) */ 0.13 * ss(0.55, 1, -side * sd)); if (arms > 0) { const q = k.slice(); this.bent(q, s, 0.02 + 0.03 * Math.sin(t * 0.9 + s * 1.7), 0.30, 0.17, -0.25); /* (beside the thighs, not before the hips) */ for (let i = A0 + s * AA; i < A0 + (s + 1) * AA; i++) k[i] = mix(a[i], q[i], arms); } else for (let i = A0 + s * AA; i < A0 + (s + 1) * AA; i++) k[i] = a[i]; }
    this.toes = this.fists = 0; this.put(k, on, null); this.now = k; }
  private put(k: Key, on: number, m: GyMoveId | null, F?: Key) {
    const p = this.p, a = this.a; for (let i = 0; i < N; i++) if (i !== 5) k[i] = F && i >= FEET && i < A0 ? F[i - FEET] : mix(a[i], k[i], on);
    // ---- the trunk
    for (const b of [S1, S2, S3, NECK, HEAD]) p.L[b].slerp(q0.identity(), on * 0.7); turn(k[3], 0, 0, q1); p.sit(v.set(k[0], k[1], k[2]), q1); const lean = k[4]; turn(lean * 0.4, 0, 0, p.L[S1]); turn(lean * 0.35, 0, 0, p.L[S2]); turn(lean * 0.25, 0, 0, p.L[S3]); p.L[NECK].premultiply(turn(k[5] * 0.45 * on, 0, 0, q0)); p.L[HEAD].premultiply(turn(k[5] * 0.55 * on, 0, 0, q0));
    for (const s of [0, 1] as const) { const sd = s ? -1 : 1, i = A0 + s * AA, up = ss(1.1, 3.0, k[i]); turn(0, 0, sd * 0.42 * up, q0); p.L[CLA + s * SIDE].slerp(q0, on); } p.fk();
    // ---- legs: the ball of the foot says where, the heel turns round it, the toes stay flat
    const legs = () => { for (const s of [0, 1] as const) { const o = s * SIDE, i = FEET + s * AF, heel = k[i + 4]; turn(heel, k[i + 3], 0, g1); to.copy(this.roll[s]).applyQuaternion(g1); to.x += k[i]; to.y += k[i + 1] + p.J[BALL + o].y; to.z += k[i + 2]; pole.set(Math.sin(k[i + 3]), -Math.sin(k[3] * 0.5), Math.cos(k[i + 3]) * Math.cos(k[3] * 0.5)); p.limb(THIGH + o, to, pole, g1); const bend = k[i + 1] > 0.02 ? heel * 0.35 : heel; turn(-bend, 0, 0, p.L[BALL + o]); } }; if (!F) legs();
    // ---- arms
    for (const s of [0, 1] as const) { const o = s * SIDE, sd = s ? -1 : 1, i = A0 + s * AA, th = k[i], ph = k[i + 1], r = k[i + 2] * p.armLen; to.set(sd * Math.sin(th) * Math.cos(ph), -Math.cos(th), Math.sin(th) * Math.sin(ph)).multiplyScalar(r).add(p.P[UP + o]); if (this.toes) { const j = FEET + s * AF; v.set(k[j] + sd * 0.012, 0.165, k[j + 2] + 0.045); to.lerp(v, this.toes); } pole.set(sd * k[i + 3], k[i + 4], k[i + 5]); p.limb(UP + o, to, pole); }
    if (m === "run" || m === "lunges") this.fists = ss(0.3, 1, on);
    // (the first and last moments: what these numbers can't say, a hip pushed out, a hand turned)
    const back = 1 - ss(0, 0.5, on); if (back > 0) p.blend(this.L0, this.hip0, back); p.fk(); if (F) { legs(); p.fk(); }
  }
}
