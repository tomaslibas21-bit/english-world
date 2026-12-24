// How the two main characters move. Their walk and run are recorded (tools/real/moves.py), but the feet are set down on the
// real ground (kerbs, stairs) and stay where they are while they stand; the legs reach for them, the body does not jump.
// Standing they put the weight on one leg, then the other, and turn on the spot by stepping. Space in the game: a jump with a
// crouch, a push and a soft landing. The arms keep clear of the body and its clothes. He and she carry themselves differently.
// All of it is worked out in the character's own room (x: their left, y: up, z: ahead), then given to the bones.
import * as THREE from "three";
import { gaits, makeRun, type Gait } from "./hero-run";

type V3 = THREE.Vector3; type Qt = THREE.Quaternion; type N3 = [number, number, number];
export type Height = (x: number, z: number) => number;
/** `on`: when in the cycle each foot comes down and how long it stays (shares of the cycle; it begins with the left foot coming down). */
export interface Clip { n: number; sec: number; metres: number; q: Float32Array; m: Float32Array; on: { l: [number, number]; r: [number, number] } }
/** Off the ground: how high over it (m) and how fast they rise or fall (m/s). { up: 0, vy: 0 } for the tenth of a second before a jump: they crouch. */
export interface Air { up: number; vy: number }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t, near = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, frac = (x: number) => x - Math.floor(x), turned = (from: number, to: number) => { let d = (to - from) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
/** a slow, steady wander between -1 and 1 */
const drift = (t: number, i: number) => (Math.sin(t * 0.61 + i * 1.7) + Math.sin(t * 1.07 + i * 2.9) * 0.6 + Math.sin(t * 1.73 + i * 4.1) * 0.35) / 1.95;
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), eu = new THREE.Euler(), qa = Q(), qb = Q(), qc = Q(), va = V(), vb = V(), vc = V(), vd = V(), ve = V(), vf = V(), vg = V();
export const PEL = 0, S1 = 1, S2 = 2, S3 = 3, NECK = 4, HEAD = 5, CLA = 6, UP = 7, LOW = 8, HAND = 9, THIGH = 10, CALF = 11, FOOT = 12, BALL = 13, SIDE = 8, BODY = 22;

/** how far hands and forearms keep from the body and its clothes (m) */
const CLEAR = 0.021;
/** of what an arm goes out at the shoulder, so much again at the elbow */
const OUTER = 0.45;
/** How each of them carries themselves. Lengths in metres, turns in radians; `steps`: steps a second = a + b x speed, walking (running: hero-run.ts). */
interface Manner { wide: number; ahead: number; out: number; shift: number; tilt: number; steps: [number, number]; arm: N3; elbow: N3; hand: N3; chest: number; sway: number; dip: number }
const MANNER: Record<"man" | "woman", Manner> = {
  man: { wide: 0.27, ahead: 0.035, out: 0.21, shift: 0.031, tilt: 0.050, steps: [1.0, 0.54], arm: [0.05, 0, 0.02], elbow: [-0.02, 0, 0.05], hand: [0.02, 0, 0.02], chest: -0.035, sway: 0.7, dip: 0.13 },
  woman: { wide: 0.15, ahead: 0.055, out: 0.17, shift: 0.045, tilt: 0.085, steps: [1.08, 0.58], arm: [0.05, 0, 0.07], elbow: [-0.04, 0, 0.10], hand: [-0.04, 0, -0.03], chest: -0.05, sway: 1, dip: 0.11 },
};

/** What the hands can be asked to do (`pose`); they go there and come back by themselves. sit, stool: on a chair or a bar stool whose
 * seat is `seat` metres high (they stand with their back to it, its middle 0.4 m behind them; the stool's 0.3 m); cup: holds one and
 * sips; phone: reads it; call: holds it to the ear; wave: once; give: holds something out; cross, pocket, hip, hair, watch: what they
 * also do by themselves while they wait. */
export type Pose = "sit" | "stool" | "cup" | "phone" | "call" | "wave" | "give" | "cross" | "pocket" | "hip" | "hair" | "watch" | "hold";
/** how the fingers lie: thumb, index, middle, ring, little finger, further bent than at rest (radians a joint) */
const SHAPES: Record<string, number[]> = { loose: [0, 0, 0, 0, 0], open: [-0.10, -0.16, -0.20, -0.24, -0.26], soft: [0.02, -0.12, -0.02, 0.08, 0.14], grip: [0.20, 0.42, 0.50, 0.56, 0.60], phone: [0.10, 0.30, 0.42, 0.50, 0.55], fist: [0.45, 0.95, 1.0, 1.05, 1.05], hook: [-0.18, 0.28, 0.34, 0.40, 0.44], flat: [0.05, -0.10, -0.12, -0.14, -0.14], tuck: [0.12, 0.35, 0.40, 0.42, 0.42], run: [0.26, 0.50, 0.64, 0.76, 0.82], runs: [0.22, 0.40, 0.56, 0.72, 0.80] };

/** How far the clothed body reaches round a bone: rings of distances from its axis, taken from the shapes at rest. */
export class Shell {
  readonly R: Float32Array; private d = V(); private e1 = V(); private e2 = V(); readonly len: number;
  /** `pts`: points (x, y, z ...) at rest; `use`: which of them; `from`, `to`: the axis, at rest; `T` rings of `A` */
  constructor(readonly bone: number, readonly joint: V3, readonly from: V3, to: V3, pts: ArrayLike<number>, use: (i: number) => boolean, readonly T = 22, readonly A = 28) {
    this.d.subVectors(to, from); this.len = this.d.length(); this.d.normalize(); this.e1.copy(Z).addScaledVector(this.d, -this.d.z).normalize(); this.e2.crossVectors(this.d, this.e1); const R = (this.R = new Float32Array((T + 1) * A)), n = pts.length / 3;
    for (let i = 0; i < n; i++) { if (!use(i)) continue; va.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]).sub(from); const t = va.dot(this.d) / this.len; if (t < -0.06 || t > 1.06) continue; va.addScaledVector(this.d, -t * this.len); const r = va.length(), a = ((Math.atan2(va.dot(this.e2), va.dot(this.e1)) / 6.283185 + 1) % 1) * A, j = clamp(Math.round(t * T), 0, T), k = Math.round(a) % A; R[j * A + k] = Math.max(R[j * A + k], r); }
    for (let pass = 0; pass < 6; pass++) for (let j = 0; j <= T; j++) for (let k = 0; k < A; k++) if (!R[j * A + k]) { let s = 0, c = 0; for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const q = j + y; if (q < 0 || q > T) continue; const v = R[q * A + ((k + x + A) % A)]; if (v) { s += v; c++; } } if (c > 1) R[j * A + k] = s / c; }
    { const S = R.slice(); for (let j = 0; j <= T; j++) for (let k = 0; k < A; k++) R[j * A + k] = Math.max(S[j * A + k], j ? S[(j - 1) * A + k] - 0.004 : 0, j < T ? S[(j + 1) * A + k] - 0.004 : 0); } /* (edges, as a shirt's hem, reach a little further) */
    const S = R.slice(); for (let j = 0; j <= T; j++) for (let k = 0; k < A; k++) R[j * A + k] = Math.max(S[j * A + k], (S[j * A + ((k + 1) % A)] + S[j * A + ((k + A - 1) % A)] + 2 * S[j * A + k]) / 4);
  }
  /** how far along its axis the height `y` is */
  share(y: number) { return (y - this.from.y) / (this.d.y * this.len); }
  /** how far it reaches at the height `y` (at rest), a share `a` round from the front */
  reachAt(y: number, a: number) { return this.ring((y - this.from.y) / (this.d.y * this.len), a * this.A); }
  private ring(t: number, a: number) { const { T, A, R } = this, y = clamp(t, 0, 1) * T, j = Math.min(T - 1, Math.floor(y)), f = y - j, k = Math.floor(a), g = a - k, k0 = ((k % A) + A) % A, k1 = (k0 + 1) % A; return (R[j * A + k0] * (1 - g) + R[j * A + k1] * g) * (1 - f) + (R[(j + 1) * A + k0] * (1 - g) + R[(j + 1) * A + k1] * g) * f; }
  /** the same for a point given in the resting shape's own place */
  rest(p: V3, out: V3): number { vf.copy(p).sub(this.from); const t = vf.dot(this.d) / this.len; if (t < 0 || t > 1.02) return 9; vf.addScaledVector(this.d, -t * this.len); const r = vf.length() || 1e-6, a = (Math.atan2(vf.dot(this.e2), vf.dot(this.e1)) / 6.283185) * this.A, R = this.ring(t, a), e = 0.5 / this.T, sl = (this.ring(t + e, a) - this.ring(t - e, a)) / (2 * e * this.len), w = 0.5, sa = (this.ring(t, a + w) - this.ring(t, a - w)) / (((2 * w) / this.A) * 6.283185 * Math.max(r, 0.03)), n = Math.sqrt(1 + sl * sl + sa * sa); vg.crossVectors(this.d, vf).multiplyScalar(1 / r); out.copy(vf).multiplyScalar(1 / r).addScaledVector(this.d, -sl).addScaledVector(vg, -sa).normalize(); return (r - R) / n; }
  /** How far `p` (the character's room) is from the body's surface, less than 0 inside; `out`: which way leads out. 9 where this bone has no say. */
  dist(M: Mover, p: V3, out?: V3): number {
    qc.copy(M.G[this.bone]).invert(); vf.copy(p).sub(M.P[this.bone]).applyQuaternion(qc).add(this.joint).sub(this.from); const t = vf.dot(this.d) / this.len; if (t < -0.05 || t > 1.08) return 9; vf.addScaledVector(this.d, -t * this.len); const r = vf.length() || 1e-6, a = (Math.atan2(vf.dot(this.e2), vf.dot(this.e1)) / 6.283185) * this.A, R = this.ring(t, a), e = 0.5 / this.T, sl = (this.ring(t + e, a) - this.ring(t - e, a)) / (2 * e * this.len), n = Math.sqrt(1 + sl * sl);
    if (out) out.copy(vf).multiplyScalar(1 / r).addScaledVector(this.d, -sl).normalize().applyQuaternion(M.G[this.bone]); return (r - R) / n;
  }
}

/** One foot: where it is in the world (its ankle), how it is turned there, and what it is doing. */
interface Foot { s: 0 | 1; sg: 1 | -1; down: boolean; at: V3; yaw: number; tilt: Qt; toe: Qt; off: V3; offYaw: number; pts: V3[]; g: number; lift: number; rel: V3[]; /** where the flat of the sole ends, and the very tip of the shoe, from the ball */ tip: V3; end: V3; rem: number; /** too far away to go on standing there */ lost: boolean; /** how much the knee follows it */ knee: number; step: { t: number; T: number; from: V3; yaw0: number; g0: number; high: number; /** from up in the air: how high it was */ y0?: number; heel?: number } | null; free: boolean }

export class Mover {
  readonly L: Qt[]; readonly G: Qt[]; readonly P: V3[]; readonly J: V3[]; readonly rest: V3[]; readonly hip = V(); readonly manner: Manner;
  /** the ground's height at a place in the world; without it the ground is flat where the root stands */
  ground: Height | null = null; air: Air | null = null; /** whom they look at (a place in the world) */ look: V3 | null = null; shells: Shell[] = []; /** 0 to 1: how much they are talking, how loud just now */ talk = 0; loud = 0; /** in a conversation: they listen while they don't speak */ chat = false; pose: Pose | null = null; seat = 0.46; /** how friendly the face is, 0 to 1; how high the brows; for hero.ts */ smile = 0; brows = 0; /** how far the right hand is where it holds something (0 to 1), and for which pose */ holding = 0; doing: Pose | null = null;
  speed = 0; phase = 0; step = 0; time = 0; /** how much of what they do is walking, running, running */ go = 0; run = 0; /** how far the hands are pushed out to keep clear, for the checks */ push = [V(), V()]; eyes = { x: 0, y: 0 };
  /** the three ways of running, worked out for this body (hero-run.ts) */ runs: Clip[] = []; private readonly ways: Gait[]; private lands = new Map<Clip, V3[]>();
  private qs = new Float32Array(BODY * 4); private feet: Foot[]; private was = V(1e6, 0, 0); private wasH = 0; private acc = 0; private lean = 0; private base = 0; private vBase = 0; private low = 0; private S = 1; private want = 1; private wait = 4; private gaze = { y: 0, p: 0, auto: 0, autoP: 0, next: 2 }; private dip = 0; private vDip = 0; private fly = 0; private leap = 0; private moving = false; private slope = 0; private flying = false; private fell = 0; /** they brake to stand still: how far on they will stand (m); how fast they went; a slower sense of getting faster */ private halt = false; private ahead = 0; private top = 0; private pull = 0; private sat = 0; private high = 0; private tall = 0; private still = 0;
  constructor(joints: N3[], readonly parents: number[], readonly clips: { walk: Clip; run: Clip }, readonly man: boolean) {
    this.manner = MANNER[man ? "man" : "woman"]; this.J = joints.map((j) => V(...j)); this.rest = this.J.map((j, i) => (parents[i] < 0 ? j.clone() : j.clone().sub(this.J[parents[i]]))); this.L = joints.map(Q); this.G = joints.map(Q); this.P = this.J.map((j) => j.clone());
    this.feet = ([0, 1] as const).map((s) => { const a = this.J[FOOT + s * SIDE], b = this.J[BALL + s * SIDE], u = V(b.x - a.x, 0, b.z - a.z).normalize(); return { s, sg: s ? -1 : 1, down: true, at: V(), yaw: 0, tilt: Q(), toe: Q(), off: V(), offYaw: 0, pts: [V(), V(), V(), V()], g: 0, lift: 0, rel: [V(-u.x * 0.066, -a.y, -u.z * 0.066), V(b.x - a.x, -a.y, b.z - a.z)], tip: V(u.x * 0.074, -b.y, u.z * 0.074), end: V(u.x * 0.074, -b.y, u.z * 0.074), rem: 1, lost: false, knee: 0.88, step: null, free: false } as Foot; }); this.palms = this.readPalms(); this.ways = gaits(man); this.makeRuns();
  }
  private makeRuns() { const soles = this.feet.map((f) => ({ heel: f.rel[0], ball: f.rel[1], flat: f.tip, tip: f.end })); this.runs = this.ways.map((g) => makeRun(this.J, this.rest, this.parents, soles, g)); this.lands.clear(); }
  /** which two gaits belong to a speed, and how much of the second; steps a second, and how long a foot stands */
  private gait(sp: number) { const W = this.ways, i = sp < W[1].v ? 0 : 1, a = W[i], b = W[i + 1], t = clamp((sp - a.v) / (b.v - a.v), 0, 1), slow = Math.max(0, a.v - sp); return { a: this.runs[i], b: this.runs[i + 1], ia: i, t, per: (mix(a.steps, b.steps, t) - slow * 11) / 60, stand: mix(a.stand, b.stand, t) + slow * 0.03, ground: mix(a.v * a.stand, b.v * b.stand, t) }; }
  /** the turns down the skeleton, from bone `a` to bone `b` */
  fk(a = 0, b = this.L.length - 1) { for (let i = a; i <= b; i++) { const p = this.parents[i]; if (p < 0) { this.G[i].copy(this.L[i]); this.P[i].copy(this.rest[i]).add(this.hip); } else { this.G[i].multiplyQuaternions(this.G[p], this.L[i]); this.P[i].copy(this.rest[i]).applyQuaternion(this.G[p]).add(this.P[p]); } } }
  private sample(c: Clip, ph: number, w: number) { if (w <= 0) return; const Qs = this.qs, x = frac(ph) * c.n, i = Math.floor(x) % c.n, j = (i + 1) % c.n, f = x - Math.floor(x); for (let b = 0; b < BODY; b++) { const o = b * 4, a = (i * BODY + b) * 4, d = (j * BODY + b) * 4; let s = 0, e = 0; for (let z = 0; z < 4; z++) { s += Qs[o + z] * c.q[a + z]; e += c.q[a + z] * c.q[d + z]; } const w1 = s < 0 ? -w : w, g = e < 0 ? -f : f; for (let z = 0; z < 4; z++) Qs[o + z] += w1 * (c.q[a + z] * (1 - f) + g * c.q[d + z]); } const m = c.m; this.hip.x += w * (m[i * 3] * (1 - f) + m[j * 3] * f); this.hip.y += w * (m[i * 3 + 1] * (1 - f) + m[j * 3 + 1] * f); this.hip.z += w * (m[i * 3 + 2] * (1 - f) + m[j * 3 + 2] * f); }
  /** a standing pose's turn of one bone, laid over what is there by `w` */
  private stand(b: number, x: number, y: number, z: number, w: number) { if (w <= 0) return; const Qs = this.qs, o = b * 4; qa.setFromEuler(eu.set(x, y, z)); const s = Qs[o] * qa.x + Qs[o + 1] * qa.y + Qs[o + 2] * qa.z + Qs[o + 3] * qa.w < 0 ? -w : w; Qs[o] += s * qa.x; Qs[o + 1] += s * qa.y; Qs[o + 2] += s * qa.z; Qs[o + 3] += s * qa.w; }
  private loose(n: number) { for (let b = 0; b < n; b++) { const o = b * 4, a = this.qs, l = Math.hypot(a[o], a[o + 1], a[o + 2], a[o + 3]) || 1; this.L[b].set(a[o] / l, a[o + 1] / l, a[o + 2] / l, a[o + 3] / l); } }
  private recorded = [0, 1].map(() => ({ a: V(), tilt: Q(), toe: Q(), yaw: 0 }));
  /** where the recorded feet are from the root (steps `k` times as long), which way they point and how they are tipped */
  private steps(k: number, high: number) { for (const f of this.feet) { const w = this.recorded[f.s], o = f.s * SIDE, r = this.J[FOOT + o], G = this.G[FOOT + o], a = w.a.copy(this.P[FOOT + o]), flat = k < 0.9 ? (0.9 - k) * 0.75 : 0; a.z = r.z + (a.z - r.z) * k; a.y = r.y + (a.y - r.y) * Math.min(1.1, 0.4 + 0.6 * k) * clamp(high, 0.8, 1.08); const d = vc.copy(f.rel[1]).setY(0).normalize().applyQuaternion(G); w.yaw = Math.atan2(d.x, d.z) - Math.atan2(f.rel[1].x, f.rel[1].z); w.tilt.setFromAxisAngle(Y, -w.yaw).multiply(G).slerp(qa.identity(), flat); w.toe.copy(this.L[BALL + o]).slerp(qa.identity(), flat); } }
  /** turns bone `b` further, about the character's own axes there */
  add(b: number, x: number, y: number, z: number) { this.L[b].multiply(qa.setFromEuler(eu.set(x, y, z))); }
  height(x: number, z: number) { return this.ground ? this.ground(x, z) : this.flat; }
  private flat = 0;

  /** Bends a leg or an arm (bones `a`, `a + 1`) so that its end (`a + 2`) comes to `to`; it keeps the plane it bends in. */
  reach(a: number, to: V3, pole?: V3) {
    const A = this.P[a], B = this.P[a + 1], C = this.P[a + 2], l1 = this.rest[a + 1].length(), l2 = this.rest[a + 2].length(), ab = va.subVectors(B, A), ac = vb.subVectors(C, A), at = vc.subVectors(to, A), L = clamp(at.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.9995), u = ac.clone().normalize();
    // (which way the knee or elbow points: where it points now, or towards `pole`)
    const side = pole ? pole.clone() : ab.clone(); side.addScaledVector(u, -side.dot(u)); if (side.lengthSq() < 1e-7) side.set(0, 0, a >= THIGH && a % SIDE === THIGH % SIDE ? 1 : -1).addScaledVector(u, -u.z); side.normalize(); const t = at.clone().normalize(); qb.setFromUnitVectors(u, t); side.applyQuaternion(qb).addScaledVector(t, -side.dot(t)).normalize();
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), e1 = t.clone().multiplyScalar(x).addScaledVector(side, h), e2 = t.clone().multiplyScalar(L).sub(e1);
    // turn the upper piece from where it lies to e1, then the lower one, and keep their twist
    const p = this.parents[a]; qb.setFromUnitVectors(ab.normalize(), vd.copy(e1).normalize()); this.G[a].premultiply(qb); this.L[a].copy(qc.copy(this.G[p]).invert()).multiply(this.G[a]); this.P[a + 1].copy(this.rest[a + 1]).applyQuaternion(this.G[a]).add(A); this.G[a + 1].multiplyQuaternions(this.G[a], this.L[a + 1]);
    ve.copy(this.rest[a + 2]).applyQuaternion(this.G[a + 1]).normalize(); qb.setFromUnitVectors(ve, vd.copy(e2).normalize()); this.G[a + 1].premultiply(qb); this.L[a + 1].copy(qc.copy(this.G[a]).invert()).multiply(this.G[a + 1]); this.P[a + 2].copy(this.rest[a + 2]).applyQuaternion(this.G[a + 1]).add(this.P[a + 1]); this.G[a + 2].multiplyQuaternions(this.G[a + 1], this.L[a + 2]);
  }
  /** Sets a leg: its ankle at `to`, its knee over the foot. Thigh and calf share one hinge, across the leg: the recorded one,
   * turned `share` of the way to the one that belongs to where the foot points (`psi`, in the character's room). */
  private leg(s: number, to: V3, psi: number, share: number) {
    const a = THIGH + s * SIDE, A = this.P[a], l1 = this.rest[a + 1].length(), l2 = this.rest[a + 2].length(), t = to.clone().sub(A), L = clamp(t.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.9995); t.normalize(); const h = V(1, 0, 0).applyQuaternion(this.G[a]).lerp(V(Math.cos(psi), 0, -Math.sin(psi)), share); h.addScaledVector(t, -h.dot(t)); if (h.length() < 0.35) return this.reach(a, to); h.normalize();
    const side = t.clone().cross(h), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), e1 = t.clone().multiplyScalar(x).addScaledVector(side, y), e2 = t.clone().multiplyScalar(L).sub(e1).normalize(); e1.normalize();
    const turn = (d: V3, e: V3, o: Qt) => { const r = d.clone().normalize(), rx = V(1, 0, 0).addScaledVector(r, -r.x).normalize(), M1 = new THREE.Matrix4().makeBasis(e, h, e.clone().cross(h)), M0 = new THREE.Matrix4().makeBasis(r, rx, r.clone().cross(rx)).transpose(); o.setFromRotationMatrix(M1.multiply(M0)); };
    turn(this.rest[a + 1], e1, this.G[a]); this.L[a].copy(qc.copy(this.G[this.parents[a]]).invert()).multiply(this.G[a]); this.P[a + 1].copy(this.rest[a + 1]).applyQuaternion(this.G[a]).add(A); turn(this.rest[a + 2], e2, this.G[a + 1]); this.L[a + 1].copy(qc.copy(this.G[a]).invert()).multiply(this.G[a + 1]); this.P[a + 2].copy(this.rest[a + 2]).applyQuaternion(this.G[a + 1]).add(this.P[a + 1]); this.G[a + 2].multiplyQuaternions(this.G[a + 1], this.L[a + 2]);
  }
  /** gives a bone this turn in the character's room */
  face(b: number, g: Qt) { this.G[b].copy(g); this.L[b].copy(qc.copy(this.G[this.parents[b]]).invert()).multiply(g); }

  /** They stand somewhere else all at once: feet under them, nothing carried over. */
  private reset(root: THREE.Object3D) { const p = root.position, h = root.rotation.y; this.flat = p.y; for (const f of this.feet) { this.place(f, h, f.at).add(p); f.yaw = h + this.out(f); f.tilt.identity(); f.toe.identity(); f.g = this.height(f.at.x, f.at.z); f.at.y = f.g - f.rel[0].y; f.off.set(0, 0, 0); f.offYaw = 0; f.down = true; f.step = null; f.free = f.lost = false; f.lift = 0; this.sole(f); } this.base = (this.feet[0].g + this.feet[1].g) / 2; if (this.air) this.base = p.y; this.vBase = this.low = this.dip = this.vDip = this.acc = this.lean = 0; this.was.copy(p); this.wasH = h; this.moving = false; }
  private out(f: Foot) { const a = f.rel[1]; return f.sg * this.manner.out - Math.atan2(a.x, a.z); }
  /** where a foot belongs when they stand (from the root, turned by `h`) */
  private place(f: Foot, h: number, o: V3) { const m = this.manner, k = f.s === (this.man ? 0 : 1) ? 1 : -1; return o.set(f.sg * m.wide / 2, 0, m.ahead * 0.5 * k + 0.012).applyAxisAngle(Y, h); }
  /** heel, ball, the end of the flat of the toes and the tip in the world as the foot stands now */
  private sole(f: Foot) { qa.setFromAxisAngle(Y, f.yaw).multiply(f.tilt); f.pts[0].copy(f.rel[0]).applyQuaternion(qa).add(f.at); f.pts[1].copy(f.rel[1]).applyQuaternion(qa).add(f.at); f.pts[2].copy(this.rest[BALL + f.s * SIDE]).applyQuaternion(qa).add(f.at); qb.copy(qa).multiply(f.toe); f.pts[3].copy(f.pts[2]).add(vf.copy(f.end).applyQuaternion(qb)); f.pts[2].add(vf.copy(f.tip).applyQuaternion(qb)); }
  private lowest(f: Foot) { let j = 0; for (let i = 1; i < 4; i++) if (f.pts[i].y < f.pts[j].y - 1e-6) j = i; return j; }

  update(dt: number, root: THREE.Object3D, v: number, turn: number) {
    dt = Math.min(dt, 0.1); this.dt = dt; const at = root.position, h = root.rotation.y, M = this.manner; this.time += dt; this.step = 0; if (Math.hypot(at.x - this.was.x, at.z - this.was.z) > 1.3 || Math.abs(at.y - this.was.y) > 1.6) this.reset(root); const dh = turned(this.wasH, h), fx = Math.sin(h), fz = Math.cos(h); if (!this.ground) this.flat = this.air ? at.y - this.air.up : at.y; this.was.copy(at); this.wasH = h; if (dt <= 0) dt = 1e-4;
    const inAir = !!this.air && this.air.up > 0.012;
    // ---- how fast, and which steps go with it
    const s0 = this.speed, sp = (this.speed = Math.abs(v - s0) < 1e-4 ? v : near(s0, v, dt, 30)); this.acc = near(this.acc, clamp((sp - s0) / dt, -30, 30), dt, 22); this.pull = near(this.pull, this.acc, dt, 11); this.top = Math.max(sp, near(this.top, sp, dt, 2.2)); const W = this.clips.walk, g = this.gait(sp), was = this.moving;
    // (whoever slows down like this is about to stop: from now on the feet go where they will stand)
    if (!this.halt && was && !inAir && sp > 0.35 && sp < 3.6 && this.acc < -5) { this.halt = true; this.stopping(sp); } else if (this.halt && (sp < 0.02 || inAir || (this.acc > 1.2 && sp > 0.2) || (this.acc > -0.8 && sp > 0.5))) this.halt = false; this.ahead = this.halt ? (sp * (28 - clamp(-this.acc / Math.max(0.2, sp), 0, 14))) / 196 : 0;
    const run = (this.run = this.halt || !was ? Math.max(ss(2.3, 3.5, sp), near(this.run, 0, dt, 5)) : ss(2.3, 3.5, sp)); this.moving = !this.halt && sp > (was ? 0.07 : 0.14); const go = (this.go = near(this.go, this.moving ? 1 : 0, dt, this.moving ? 14 : 9));
    { const a = this.height(at.x + fx * 0.45, at.z + fz * 0.45), b = this.height(at.x - fx * 0.3, at.z - fz * 0.3); this.slope = near(this.slope, clamp((a - b) / 0.75, -1, 1), dt, 9); } const steep = ss(0.12, 0.4, Math.abs(this.slope));
    const per = Math.max(mix(mix(M.steps[0] + M.steps[1] * sp, g.per, run), 1.35 + 1.05 * sp, steep * (1 - run)), 2.7 * ss(2.5, 9, this.acc)), /* (they set off with short quick steps) */ kw = clamp((2 * sp) / per / W.metres, 0.16, 1.3), stride = mix(kw * W.metres, (2 * sp) / per, run);
    // (each gait stands for its own share of a step: `warp` brings the time of this step to that of the gait's)
    const lenR = clamp((g.stand * per) / 2, 0.2, 0.4), len = mix(W.on.l[1], lenR, run), k = mix(kw, clamp((lenR * stride) / g.ground, 0.3, 1.15), run), warp = (ph: number, c: Clip) => { const l = Math.min(len, 0.49), len0 = c.on.l[1], h = Math.floor(ph * 2) / 2, y = ph - h; return h + (y < l ? (y * len0) / l : len0 + ((y - l) * (0.5 - len0)) / (0.5 - l)); };
    if (this.moving && !was) { const free = this.feet.find((f) => f.step) ?? this.feet[this.S > 0 ? 1 : 0]; this.phase = (free.s ? 0.5 : 0) + len - 0.02; for (const f of this.feet) f.off.set(NaN, 0, 0); } // (they start with the leg that carries no weight)
    const old = this.phase; if (this.moving) { if (inAir && this.leap > 0.3) { const T = this.fall(), next = Math.ceil((this.phase - 1e-3) * 2) / 2; this.phase += Math.min(next - this.phase, ((next - this.phase) * dt) / Math.max(dt, T)) * 0.97; } else this.phase += (sp / stride) * dt; } else if (go > 0.01) this.phase += 0.5 * per * go * dt; /* (the arms swing out) */ if (this.moving && !inAir && Math.floor(this.phase * 2 + 0.02) !== Math.floor(old * 2 + 0.02)) this.step = 1;

    // ---- the recorded pose, and over it the way they stand
    this.qs.fill(0); this.hip.set(0, 0, 0); if (go > 0.004) { this.sample(W, this.phase, 1 - run); this.sample(g.a, warp(this.phase, g.a), run * (1 - g.t)); this.sample(g.b, warp(this.phase, g.b), run * g.t); this.loose(BODY); this.fk(0, BODY - 1); this.steps(k, 1); this.hip.multiplyScalar(Math.min(1, 0.35 + 0.65 * k) * go); for (let i = 0; i < this.qs.length; i++) this.qs[i] *= go; }
    this.wait -= dt; if (this.wait < 0) { this.want = -this.want; this.wait = (this.man ? 6 : 5) + 5 * Math.abs(drift(this.time * 3.1, 8)); } const S = (this.S = near(this.S, this.want, dt, 1.9)), T = this.time, br = Math.sin(T * 1.45), free = [Math.max(0, -S), Math.max(0, S)];
    { const w = 1 - go, d = (i: number) => drift(T * 0.8, i) * M.sway; this.stand(PEL, 0.012 + 0.006 * d(1), -0.05 * S + 0.012 * d(2), M.tilt * S, w); this.stand(S1, -0.012, 0.014 * S, -M.tilt * 0.55 * S, w); this.stand(S2, M.chest * 0.35 + 0.005 * br, 0.014 * S, -M.tilt * 0.55 * S + 0.006 * d(3), w); this.stand(S3, M.chest * 0.65 - 0.012 * br, 0.022 * S, -M.tilt * 0.35 * S, w); this.stand(NECK, 0.03 - M.chest * 0.3, 0, M.tilt * 0.2 * S, w); this.stand(HEAD, 0.0 - M.chest * 0.4 + 0.008 * br, 0, M.tilt * (this.man ? 0.1 : 0.42) * S, w);
      for (const f of this.feet) { const o = f.s * SIDE, g = f.sg; this.stand(CLA + o, 0, 0, g * 0.014 * br + (this.man ? 0 : -g * 0.03) - M.tilt * 0.25 * S, w); this.stand(UP + o, M.arm[0] + 0.012 * d(4 + f.s), g * M.arm[1], g * (M.arm[2] + 0.008 * br), w); this.stand(LOW + o, M.elbow[0] - 0.05 * free[f.s] + 0.02 * d(6 + f.s), g * M.elbow[1], g * M.elbow[2], w); this.stand(HAND + o, M.hand[0], g * M.hand[1], g * M.hand[2], w); this.stand(THIGH + o, 0, 0, 0, w); this.stand(CALF + o, 0.05, 0, 0, w); this.stand(FOOT + o, 0, 0, 0, w); this.stand(BALL + o, 0, 0, 0, w); } }
    this.loose(BODY); for (let b = BODY; b < this.L.length; b++) this.L[b].identity();
    // slow steps move the back and the arms less
    if (go > 0.01) { const a = mix(1, ss(0, 1.1, sp), 0.65) * go + (1 - go); if (a < 0.999) for (const f of this.feet) for (const b of [UP, LOW, HAND, CLA]) { const g = f.sg; qb.setFromEuler(b === UP ? eu.set(M.arm[0], g * M.arm[1], g * M.arm[2]) : b === LOW ? eu.set(M.elbow[0], g * M.elbow[1], g * M.elbow[2]) : eu.set(0, 0, 0)); this.L[b + f.s * SIDE].slerp(qb, 1 - a); } }

    // (the recorded arms belong to a slimmer person in other clothes: these swing past their own body)
    if (go > 0.01 && this.arcs.length) for (const f of this.feet) { const e = (this.arcAt(0, f.s, this.phase) * (1 - run) + (this.arcAt(1 + g.ia, f.s, warp(this.phase, g.a)) * (1 - g.t) + this.arcAt(2 + g.ia, f.s, warp(this.phase, g.b)) * g.t) * run) * go; this.add(UP + f.s * SIDE, 0, 0, f.sg * e); this.add(LOW + f.s * SIDE, 0, 0, f.sg * e * OUTER); }

    // ---- off the ground
    const crouch = this.air && !inAir ? 1 : 0; this.fly = near(this.fly, inAir ? 1 : 0, dt, inAir ? 13 : 16); if (inAir && !this.flying) { this.leap = ss(1.2, 2.6, sp); this.flying = true; } if (inAir) this.fell = this.air!.vy; if (this.flying && !inAir) { this.flying = false; this.vDip += clamp(-this.fell, 0.8, 5) * 0.62; for (const f of this.feet) { f.free = false; f.step = null; if (!this.moving) f.down = true; } }
    { const w0 = 15, aim = crouch * M.dip * (1 - 0.35 * run) + (this.halt ? 0.062 * Math.min(1, this.top / 4.2) * ss(0.05, 0.9, sp) : 0); for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.012)); i < n; i++) { const d = dt / n; this.vDip += ((aim - this.dip) * w0 * w0 - this.vDip * 2 * 0.82 * w0) * d; this.dip += this.vDip * d; } this.dip = clamp(this.dip, -0.02, 0.27); }

    // ---- the body leans into what it does
    this.lean = near(this.lean, clamp(-turn * sp * 0.03, -0.2, 0.2) * go, dt, 6); const pushOff = clamp(this.pull * 0.0125, -0.13, 0.15); this.L[PEL].premultiply(qa.setFromEuler(eu.set(pushOff + this.dip * 1.1 + steep * Math.max(0, this.slope) * 0.12, 0, this.lean))); this.add(S1, this.dip * 1.2 + pushOff * 0.2, 0, 0); this.add(S2, this.dip * 0.6, 0, 0); this.add(NECK, -this.dip * 1.3 - pushOff * 0.6, 0, -this.lean * 0.5);
    this.hip.x += (1 - go) * (M.shift * S + 0.004 * drift(T * 0.7, 1)); this.hip.z += (1 - go) * (0.004 * drift(T * 0.6, 5) + 0.004) - this.dip * 0.16 + clamp(this.pull * 0.0032, -0.045, 0.04); this.hip.y -= (1 - go) * (this.man ? 0.012 : 0.010) + this.dip;

    { const p = this.pose, on = (p === "sit" || p === "stool") && !this.moving && !inAir ? 1 : 0; if (on) this.high = p === "stool" ? 1 : 0; this.sat = clamp(this.sat + (on ? dt / 0.85 : -dt / 0.7), 0, 1); const e = this.sat * this.sat * (3 - 2 * this.sat), st = this.high; if (e > 0) { const y = this.seat + (this.man ? 0.112 : 0.104) - this.rest[0].y, back = mix(0.40, 0.30, st), arc = Math.sin(Math.PI * e); this.hip.y = mix(this.hip.y, y, e); this.hip.z = mix(this.hip.z, -back, Math.min(1, e * 1.25 - 0.25 * e * e)); this.hip.x *= 1 - e; this.L[PEL].slerp(qa.identity(), e * 0.8); this.L[PEL].premultiply(qa.setFromAxisAngle(X, 0.55 * arc - 0.16 * e)); this.add(S1, 0.10 * arc + 0.05 * e, 0, 0); this.add(S2, 0.03 * e + 0.004 * br, 0, 0); this.add(S3, 0.02 * e - this.talk * 0.03, 0, 0); this.add(NECK, -0.24 * arc, 0, 0); } }
    this.legs(dt, root, h, dh, sp, k, len, stride, inAir, turn);
    this.head(dt, root, turn, h);
    this.arms(dt);
  }
  /** They are about to stop: a foot on its way comes down ahead, heel first, where it will stand; the other one follows. */
  private stopping(sp: number) {
    const x = (f: Foot) => frac(this.phase - (f.s ? 0.5 : 0)); for (const f of this.feet) { f.lift = 0; if (f.down) continue; const g = this.height(f.at.x, f.at.z), first = !this.feet.some((q) => q !== f && !q.down && x(q) > x(f)); this.sole(f); f.step = { t: 0, T: (first ? clamp((1 - x(f)) * 0.42, 0.13, 0.26) : 0.36), from: f.at.clone(), yaw0: f.yaw, g0: g, high: 0.015, y0: Math.max(0.001, f.at.y + f.rel[0].y - g), heel: first ? 0.10 + 0.04 * Math.min(4, sp) : 0 }; }
  }
  /** seconds until they are down again */
  private fall() { const a = this.air!; return (a.vy + Math.sqrt(Math.max(0, a.vy * a.vy + 2 * 9.81 * Math.max(0, a.up)))) / 9.81; }

  private legs(dt: number, root: THREE.Object3D, h: number, dh: number, sp: number, k: number, len: number, stride: number, inAir: boolean, turn: number) {
    const at = root.position, fx = Math.sin(h), fz = Math.cos(h), M = this.manner, hq = Q().setFromAxisAngle(Y, h), ih = hq.clone().invert(), world = (p: V3) => p.applyQuaternion(hq).add(at), own = (p: V3) => p.sub(at).applyQuaternion(ih); this.fk(0, BODY - 1);
    const rate = sp / stride, ph = this.phase, want = this.recorded;
    if (this.moving && !inAir) {
      for (const f of this.feet) {
        const w = want[f.s], x = frac(ph - (f.s ? 0.5 : 0)); let down = x < len && !(f.lost && x > 0.05); const A = world(w.a.clone()); A.y -= at.y; f.step = null; if (Number.isNaN(f.off.x) || f.free) { f.off.set(f.at.x - A.x, 0, f.at.z - A.z); f.offYaw = turned(h + w.yaw, f.yaw); f.free = false; f.rem = 1; }
        if (down) {
          if (!f.down) { f.down = true; f.lift = 0; } f.offYaw = clamp(f.offYaw - dh, -0.95, 0.95); const old = f.pts.map((p) => p.clone()); f.yaw = h + w.yaw + f.offYaw; f.tilt.copy(w.tilt); f.toe.copy(w.toe); f.at.set(A.x + f.off.x, 0, A.z + f.off.z); this.sole(f); const i = this.lowest(f), dx = old[i].x - f.pts[i].x, dz = old[i].z - f.pts[i].z, d = Math.hypot(dx, dz); if (d < 0.35) { f.off.x += dx; f.off.z += dz; f.at.x += dx; f.at.z += dz; } f.rem = 1; f.g = near(f.g, this.under(f), dt, 40); f.at.y = f.g - f.pts[i].y; this.sole(f);
          // (out of the leg's reach: it lets go)
          const o = f.s * SIDE, th = this.P[THIGH + o].clone(); th.y += this.base - at.y - this.low - mix(0.04, 0.014, Math.max(this.run, 0.6 * ss(0.7, 0.95, x / len))); if (world(th).distanceTo(f.at) > (this.rest[CALF + o].length() + this.rest[FOOT + o].length()) * 0.998) { f.lost = true; down = false; }
        }
        if (!down) {
          const rem = clamp(1 - (x < len ? 0 : x - len) / (1 - len), 0, 1), T = (rem * (1 - len)) / Math.max(0.2, rate); if (f.down) { f.down = false; f.rem = 1; } if (x > len) f.lost = false;
          // where it will come down: is the ground flat there, and how high?
          const L = this.landing(f, k), hx = h, px = at.x + fx * sp * T + L.x * Math.cos(hx) + L.z * Math.sin(hx), pz = at.z + fz * sp * T - L.x * Math.sin(hx) + L.z * Math.cos(hx); let aim = 0; if (rem > 0.18) { aim = this.flatAt(f, px, pz, fx, fz, h); f.lift = 0; } else aim = f.off.x * fx + f.off.z * fz; const g1 = this.height(px + fx * aim, pz + fz * aim);
          const q = 1 - Math.pow(clamp(rem / Math.max(1e-3, f.rem), 0, 1), 1.7); f.rem = rem; f.off.x += (fx * aim - f.off.x) * q; f.off.z += (fz * aim - f.off.z) * q; f.offYaw += (0 - f.offYaw) * q; f.g += (g1 - f.g) * clamp(q * 1.5, 0, 1); f.yaw = h + w.yaw + f.offYaw; f.tilt.copy(w.tilt); f.toe.copy(w.toe); f.at.set(A.x + f.off.x, f.g + A.y, A.z + f.off.z); this.clear(f, fx, fz, dt, rem);
        }
      }
    } else if (!inAir) {
      // standing: feet stay; one that is too far from its place steps there (once a turn is over, also one that points the wrong way)
      this.still = Math.abs(turn) < 0.12 ? this.still + dt : 0;
      const busy = this.feet.some((f) => f.step && f.step.t < f.step.T * (this.top > 0.6 ? 0.62 : 1)), quick = this.top > 0.6, on = this.ahead;
      for (const f of this.feet) {
        const P = this.place(f, h + clamp(turn, -5, 5) * 0.11, V()).add(at), yw = h + clamp(turn, -5, 5) * 0.11 + this.out(f); P.x += fx * on; P.z += fz * on; if (!f.down && !f.step) f.step = { t: 0, T: 0.27, from: f.at.clone(), yaw0: f.yaw, g0: f.at.y + f.rel[0].y, high: 0.02 };
        if (!f.step && !busy) { const other = this.feet[1 - f.s], e = Math.hypot(P.x - f.at.x, P.z - f.at.z), ey = Math.abs(turned(f.yaw, yw)), mine = e + ey * 0.16, his = (() => { const p = this.place(other, h, V()).add(at); p.x += fx * on; p.z += fz * on; if (other.step) return 0; return Math.hypot(p.x - other.at.x, p.z - other.at.z) + Math.abs(turned(other.yaw, h + this.out(other))) * 0.16; })(); if ((mine >= his || f.lost) && !(quick ? busy : this.feet.some((q) => q.step)) && (e > (quick ? 0.07 : 0.1) || ey > (this.still > 0.3 ? 0.13 : 0.5) || f.lost)) f.step = { t: 0, T: quick ? clamp(0.20 + 0.16 * e, 0.22, 0.34) : clamp(0.36 - Math.abs(turn) * 0.03, 0.2, 0.36), from: f.at.clone(), yaw0: f.yaw, g0: f.g, high: 0.03 + 0.05 * Math.min(1, e / 0.25 + ey) }; }
        if (f.step) { const s = f.step; s.t += dt; const u = clamp(s.t / s.T, 0, 1), y0 = s.y0 ?? 0, e = y0 > 0 ? 1 - (1 - u) ** 2 : u * u * (3 - 2 * u), g1 = this.height(P.x, P.z); f.down = false; f.yaw = s.yaw0 + turned(s.yaw0, yw) * e; f.g = mix(s.g0, g1, e); f.tilt.slerp(qa.setFromAxisAngle(X, s.heel ? -s.heel * ss(0.2, 0.7, u) * ss(1.02, 0.86, u) : 0.28 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u)), 1 - Math.exp(-dt * 22)); f.toe.slerp(qa.identity(), 1 - Math.exp(-dt * 14)); f.at.set(mix(s.from.x, P.x, e), f.g - f.rel[0].y + 4 * u * (1 - u) * s.high + y0 * (1 - ss(0, 0.94, u)), mix(s.from.z, P.z, e)); this.clear(f, fx, fz, dt, 1 - u); if (u >= 1) { f.step = null; f.down = true; f.lost = false; f.at.set(P.x, g1 - f.rel[0].y, P.z); f.tilt.identity(); if (Math.abs(turn) > 0.5 || s.high > 0.05) this.step = 1; } this.sole(f); }
        else { const far = turned(f.yaw, h + this.out(f)); if (Math.abs(far) > 0.85) { const b = f.pts[1].clone(); f.yaw += far - Math.sign(far) * 0.85; this.sole(f); f.at.x += b.x - f.pts[1].x; f.at.z += b.z - f.pts[1].z; this.sole(f); } /* (a fast turn: the foot pivots on its ball) */ const i = this.lowest(f), old = f.pts[i].clone(); f.tilt.slerp(qa.identity(), 1 - Math.exp(-dt * 13)); f.toe.slerp(qa.identity(), 1 - Math.exp(-dt * 13)); this.sole(f); f.at.x += old.x - f.pts[i].x; f.at.z += old.z - f.pts[i].z; f.g = near(f.g, this.under(f), dt, 30); this.sole(f); f.at.y += f.g - f.pts[this.lowest(f)].y; this.sole(f); }
      }
    } else for (const f of this.feet) if (!f.free) { this.sole(f); f.down = false; }

    // ---- how high the hips are: over the feet that carry them, eased, and low enough for the legs to reach
    let g = 0, w = 0; for (const f of this.feet) { const c = f.down ? 1 : f.step ? 0.4 : 0.12 + 0.75 * ss(0.55, 0.05, f.rem); g += c * f.g; w += c; } g /= w; if (inAir || this.fly > 0.6) { this.base = at.y; this.vBase = 0; } else { const w0 = 13; for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.015)); i < n; i++) { const d = dt / n; this.vBase += ((g - this.base) * w0 * w0 - this.vBase * 2 * w0) * d; this.base += this.vBase * d; } }
    this.hip.y += this.base - at.y; if (!this.moving && !inAir) { const m = V(); for (const f of this.feet) m.add(own(f.at.clone())); this.hip.x += clamp(m.x / 2, -0.1, 0.1) * 0.7; this.hip.z += clamp(m.z / 2 - 0.012, -0.12, 0.12) * 0.7; }
    // (standing: the leg that carries is nearly straight, the other one as soft as the tilted hips make it)
    { let up = 9; if (!this.moving && !inAir && this.sat <= 0.001) { this.fk(0, BODY - 1); for (const f of this.feet) { if (!f.down) continue; const o = f.s * SIDE, th = this.P[THIGH + o], a = own(f.at.clone()), full = this.rest[CALF + o].length() + this.rest[FOOT + o].length(), e = full * mix(0.985, 0.9980, clamp((f.s ? 1 - this.S : 1 + this.S) / 2, 0, 1)); up = Math.min(up, a.y + Math.sqrt(Math.max(0, e * e - (a.x - th.x) ** 2 - (a.z - th.z) ** 2)) - th.y - this.dip); } } this.tall = near(this.tall, up > 1 ? 0 : clamp(up, -0.05, 0.04) * (1 - this.go), dt, 9); this.hip.y += this.tall; }
    this.fk(0, BODY - 1); let need = 0; const A: V3[] = []; for (const f of this.feet) { const th = this.P[THIGH + f.s * SIDE], a = own(f.at.clone()), full = this.rest[CALF + f.s * SIDE].length() + this.rest[FOOT + f.s * SIDE].length(); A.push(a); if (inAir) { if (!f.free && th.distanceTo(a) > full * 0.985) f.free = true; continue; } if (!f.down) continue; const r = Math.hypot(a.x - th.x, a.z - th.z), most = Math.sqrt(Math.max(0, (full * mix(0.9985, 0.988, this.go)) ** 2 - r * r)), n = th.y - a.y - most; if (n > 0.05) f.lost = true; need = Math.max(need, Math.min(n, 0.055)); }
    this.low = need > this.low ? near(this.low, need, dt, 26 + 24 * this.run) : near(this.low, need, dt, 10); this.hip.y -= this.low; this.fk(0, BODY - 1);
    for (const f of this.feet) { const o = f.s * SIDE; let a = A[f.s]; if (inAir && f.free) a = this.flyLeg(f, want[f.s], own, world, h, dt); const psi = f.yaw - h + Math.atan2(f.rel[1].x, f.rel[1].z); /* (only a foot on the ground has a say in where the knee points) */ f.knee = near(f.knee, (f.down || f.step) && Math.cos(psi) > 0.6 ? mix(0.88, 0.4, this.go) : 0, dt, 9); this.leg(f.s, a, psi, f.knee * ss(0.5, 0.8, Math.cos(psi))); qb.setFromAxisAngle(Y, f.yaw - h).multiply(f.tilt); this.face(FOOT + o, qb); this.L[BALL + o].copy(f.toe); this.G[BALL + o].multiplyQuaternions(this.G[FOOT + o], this.L[BALL + o]); this.P[BALL + o].copy(this.rest[BALL + o]).applyQuaternion(this.G[FOOT + o]).add(this.P[FOOT + o]); }
  }
  /** the ground under a standing foot: under its ball, or under its heel where only that is on something */
  private under(f: Foot) { return Math.max(this.height(f.pts[1].x, f.pts[1].z), this.height((f.pts[0].x + f.pts[1].x) / 2, (f.pts[0].z + f.pts[1].z) / 2)); }
  /** A foot on its way keeps over whatever lies under it and just ahead of it. */
  private clear(f: Foot, fx: number, fz: number, dt: number, rem: number) { this.sole(f); let up = 0; for (const p of f.pts) for (const d of [0, 0.05, 0.1]) { const q = this.height(p.x + fx * d * rem, p.z + fz * d * rem); up = Math.max(up, q + (d ? -0.004 : 0.004) + 0.012 * rem - p.y); } f.lift = up > f.lift ? Math.max(near(f.lift, up, dt, 40), up - 0.012) : near(f.lift, up, dt, 14); f.at.y += Math.max(0, f.lift); this.sole(f); }
  private landing(f: Foot, k: number) { const g = this.gait(this.speed), o = V(); for (const [c, w] of [[this.clips.walk, 1 - this.run], [g.a, this.run * (1 - g.t)], [g.b, this.run * g.t]] as const) if (w > 0) o.addScaledVector(this.landOf(c, f.s), w); const z = this.J[FOOT + f.s * SIDE].z; o.z = z + (o.z - z) * k; return o; }
  /** where a recorded foot is (from the root) when it comes down */
  private landOf(c: Clip, s: number) { let l = this.lands.get(c); if (!l) { const L = this.L.map((q) => q.clone()), hip = this.hip.clone(); l = [0, 1].map((i) => { this.qs.fill(0); this.hip.set(0, 0, 0); this.sample(c, i ? 0.5 : 0, 1); for (let b = 0; b < BODY; b++) this.L[b].fromArray(this.qs, b * 4).normalize(); this.fk(0, BODY - 1); return this.P[FOOT + i * SIDE].clone(); }); this.lands.set(c, l); this.L.forEach((q, i) => q.copy(L[i])); this.hip.copy(hip); this.fk(0, BODY - 1); } return l[s]; }
  /** how far to move a landing along the way so that the whole foot has flat ground (stairs, kerbs) */
  private flatAt(f: Foot, x: number, z: number, fx: number, fz: number, h: number) { const a = f.rel[1], c = Math.cos(h), s = Math.sin(h), bx = a.x * c + a.z * s, bz = -a.x * s + a.z * c, even = (d: number) => { const X0 = x + fx * d, Z0 = z + fz * d, g = this.height(X0 + bx * 0.85, Z0 + bz * 0.85), e = Math.abs(this.height(X0 - fx * 0.075, Z0 - fz * 0.075) - g), t = Math.abs(this.height(X0 + bx + fx * 0.075, Z0 + bz + fz * 0.075) - g); return (e > 0.03 ? 1 : 0) + (t > 0.03 ? 1.2 : 0); }; let best = 0, cost = even(0); if (!cost) return 0; for (const d of [0.03, -0.03, 0.06, -0.06, 0.09, -0.09, 0.12, -0.12, 0.15, -0.15, 0.18, -0.18]) { const e = even(d) + Math.abs(d) * 0.8; if (e < cost - 0.05) { cost = e; best = d; } } return best; }
  /** a leg in the air: run on in a leap, or drawn up a little and let down again before the ground comes */
  private flyLeg(f: Foot, w: { a: V3; tilt: Qt; toe: Qt; yaw: number }, own: (p: V3) => V3, world: (p: V3) => V3, h: number, dt: number) {
    const th = this.P[THIGH + f.s * SIDE], full = this.rest[CALF + f.s * SIDE].length() + this.rest[FOOT + f.s * SIDE].length(), T = this.fall(), up = ss(0.02, 0.22, this.air!.up) * ss(0.05, 0.26, T), lead = f.s === (this.S > 0 ? 1 : 0) ? 1 : 0.55, a = V(f.sg * (this.manner.wide * 0.42) + th.x * 0.35, th.y - full * mix(0.975, 0.80 - 0.09 * lead, up), th.z + 0.02 + 0.13 * up * lead - 0.05 * (1 - lead)); if (this.leap > 0.01) { const r = w.a.clone(); r.y += this.hip.y * 0; a.lerp(r, this.leap); } const now = own(f.at.clone()), q = 1 - Math.exp(-dt * 17); now.lerp(a, q); const G = Q().setFromAxisAngle(X, mix(0.12, 0.42, up)); G.slerp(w.tilt, this.leap); f.tilt.slerp(G, q); f.toe.slerp(w.toe, q * this.leap); f.yaw += turned(f.yaw, h + mix(this.out(f), w.yaw, this.leap)) * q; f.at.copy(world(now.clone())); const g = this.height(f.at.x, f.at.z); this.sole(f); const pen = g + 0.004 - f.pts[this.lowest(f)].y; if (pen > 0) { f.at.y += pen; now.y += pen; this.sole(f); } f.g = g; return now;
  }

  // ---- arms, hands
  /** the palms: which way the fingers point and which way the palm looks, at rest */
  palms: { f: V3; n: V3; ax: V3[] }[] = [];
  private readPalms() { return [0, 1].map((s) => { const o = s * SIDE, F = BODY + s * 15, J = this.J, h = J[HAND + o]; if (J.length < BODY + 30) return { f: V(0, -1, 0), n: V(s ? 1 : -1, 0, 0), ax: [] as V3[] }; const i1 = J[F + 3], p1 = J[F + 12], t3 = J[F + 2], f = J[F + 6].clone().sub(h).normalize(), n = i1.clone().sub(h).cross(p1.clone().sub(h)).normalize(); if (n.dot(t3.clone().sub(h)) < 0) n.negate(); n.addScaledVector(f, -n.dot(f)).normalize(); const ax: V3[] = []; for (let g = 0; g < 5; g++) for (let j = 0; j < 3; j++) { const a = J[F + g * 3 + Math.min(j, 1)], c = J[F + g * 3 + Math.min(j, 1) + 1], d = c.clone().sub(a).normalize(); ax.push(g ? d.cross(n).normalize() : d.cross(i1.clone().sub(h)).normalize()); } return { f, n, ax }; }); }
  private curl = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]; private shape = ["loose", "loose"];
  /** the turn of a hand whose fingers point along `f` and whose palm looks along `n` */
  private handTurn(s: number, f: V3, n: V3, out = Q()) { const p = this.palms[s], A = new THREE.Matrix4().makeBasis(p.f, p.n, p.f.clone().cross(p.n)), f1 = f.clone().normalize(), n1 = n.clone().addScaledVector(f1, -n.dot(f1)).normalize(), B = new THREE.Matrix4().makeBasis(f1, n1, f1.clone().cross(n1)); return out.setFromRotationMatrix(B.multiply(A.transpose())); }
  /** where a place of the resting body is now */
  on(b: number, x: number, y: number, z: number) { return V(x, y, z).sub(this.J[b]).applyQuaternion(this.G[b]).add(this.P[b]); }
  /** a direction of the resting body as that bone has it now */
  private way(b: number, x: number, y: number, z: number) { return V(x, y, z).applyQuaternion(this.G[b]); }
  /** Leads a hand to a place (its joint, in the character's room), `w` of the way from where it hangs. */
  private lead(s: number, to: V3, f: V3, n: V3, elbow: V3, w: number) { if (w <= 0.001) return; const o = s * SIDE, U = UP + o, was = [this.L[U].clone(), this.L[U + 1].clone(), this.L[U + 2].clone()]; this.reach(U, to, elbow); this.face(HAND + o, this.handTurn(s, f, n)); if (w < 0.999) { for (let i = 0; i < 3; i++) this.L[U + i].copy(was[i].slerp(this.L[U + i], w)); } this.fk(U, HAND + o); }
  private act: { p: Pose; t: number; T: number; w: number } | null = null; private idle = 6; private lastPose: Pose | null = null; private held: Pose | null = null; private hw = 0; private ht = 0; private gest = 0; private waited = 0;
  private arms(dt: number) {
    const fly = this.fly * (1 - 0.65 * this.leap); if (fly > 0.01 || this.dip > 0.01) for (const f of this.feet) { const o = f.s * SIDE, g = f.sg, up = this.air ? clamp(this.air.vy / 3, -1, 1) : 0; this.add(UP + o, (-0.42 - 0.22 * up) * fly + this.dip * 2.6 * (this.flying ? 0 : 1) * (this.air ? 1 : 0.35), 0, g * (0.42 - 0.1 * up) * fly); this.add(LOW + o, -0.55 * fly - this.dip * 1.1, 0, 0); }
    this.fk(CLA, HAND); this.fk(CLA + SIDE, HAND + SIDE);
    // what the hands do: what they are asked for, or, left alone for a while, something of their own
    const calm = !this.moving && !this.air && this.speed < 0.05; this.shape[0] = this.shape[1] = this.man ? "loose" : "soft"; if (this.speed > 2.6) { this.shape[0] = "run"; this.shape[1] = "runs"; } this.holding = 0; const free = [1, 1];
    if (this.pose !== this.lastPose) { if (this.pose) { this.held = this.pose; this.ht = 0; } this.lastPose = this.pose; this.act = null; } const once = this.held === "wave" || this.held === "hair" || this.held === "watch", len = this.held === "wave" ? 2.3 : 2.7, on = !!this.pose && this.pose === this.held && !(once && this.ht > len) && (calm || this.held === "cup" || this.held === "wave" || this.held === "phone" || this.held === "call" || this.held === "give"); this.ht += dt; this.hw = clamp(this.hw + (on ? dt / 0.55 : -dt / 0.5), 0, 1); if (this.hw > 0 && this.held) { this.doing = this.held; this.gesture(this.held, this.ht, this.hw, free); }
    this.waited = calm && this.talk < 0.05 && !this.pose ? this.waited + dt : 0; if (!this.act && this.waited > this.idle) { const L: [Pose, number][] = this.man ? (this.chat ? [["pocket", 9], ["pocket", 7], ["cross", 8]] : [["pocket", 8], ["watch", 2.7], ["cross", 7.5]]) : this.chat ? [["hold", 7], ["hair", 2.7], ["hip", 6]] : [["hair", 2.7], ["hip", 7], ["hold", 6]]; const q = L[Math.floor(Math.abs(drift(this.time * 9.7, 5)) * 2.999) % 3]; this.act = { p: q[0], t: 0, T: q[1], w: 0 }; }
    if (this.act) { const a = this.act; a.t += dt; const over = a.t > a.T || !calm || (this.talk > 0.3 && a.p !== "pocket" && a.p !== "hip") || !!this.pose; a.w = clamp(a.w + (over ? -dt / (calm ? 0.6 : 0.3) : dt / 0.65), 0, 1); this.gesture(a.p, a.t, a.w, free); if (over && a.w <= 0) { this.act = null; this.waited = 0; this.idle = (this.chat ? 5 : 7) + 9 * Math.abs(drift(this.time * 3.3, 9)); } }
    this.speaking(dt, free);
    // never into the body or its clothes: an arm that comes too near is turned at the shoulder, away from what it would touch
    if (this.shells.length) for (const f of this.feet) { const o = f.s * SIDE, W = this.push[f.s], sum = V(); const room = mix(0.004, CLEAR + 0.4 * Math.max(0, this.dip), clamp(free[f.s], 0, 1)); /* (a hand laid on the body may touch it) */ for (let i = 0; i < 9; i++) { const d = this.gap(f.s, va, vb); if (!i) this.gaps[f.s] = d; if (d > room) break; const r = va.sub(this.P[UP + o]), w = r.cross(vb), l = w.lengthSq(); if (l < 1e-4) break; w.multiplyScalar(Math.min(0.025, room + 0.001 - d) / l); sum.add(w); this.swing(f.s, w); }
      // (it goes out at once and comes back slowly)
      const l = sum.length(); if (l < W.length() - 1e-4) { W.lerp(sum, 1 - Math.exp(-this.dt * 9)); this.swing(f.s, vc.copy(W).sub(sum)); } else W.copy(sum); this.gaps[f.s + 2] = this.gap(f.s); }
    this.fingers(dt); this.fk(BODY);
  }
  /** One gesture, `t` seconds old, `w` (0 to 1) of the way there. `free`: which arms are left to themselves. */
  private gesture(p: Pose, t: number, w0: number, free: number[]) {
    const w = w0 * w0 * (3 - 2 * w0), M = this.man, T = this.time, br = Math.sin(T * 1.45) * 0.003, J = this.J, take = (s: number, sh: string, much = 1) => { free[s] = Math.min(free[s], 1 - w * much); if (w > 0.4) this.shape[s] = sh; }, waist = J[S1].y, both = [0, 1];
    if (p === "hip") { const s = this.S > 0 ? 1 : 0, g = s ? -1 : 1; const x = this.wide(s, waist + 0.035); this.lead(s, this.on(PEL, g * (x + 0.036), waist + 0.052, J[PEL].z - 0.052), this.way(PEL, -g * 0.30, -0.42, 0.90), this.way(PEL, -g * 0.92, 0.1, -0.25), V(g * 1, 0.1, -0.55), w); take(s, "hook"); }
    if (p === "pocket") { const s = M ? 0 : 1, g = s ? -1 : 1, x = this.wide(s, waist - 0.055), z = J[PEL].z + 0.075; this.lead(s, this.on(PEL, g * (x * 0.90 + 0.030), waist - 0.012, z - 0.010), this.way(PEL, g * 0.05, -0.96, 0.10), this.way(PEL, -g * 0.90, 0, -0.42), V(g * 0.75, 0, -0.85), w); take(s, "hook"); }
    if (p === "cross") { const c = J[S3], z = this.deep(c.y + 0.02), lo = c.y - 0.030; this.lead(0, this.on(S3, -0.075, lo + 0.050 + br, z + 0.052), V(-0.92, 0.16, -0.30), V(0.12, -0.30, -1), V(0.85, -0.5, 0.25), w); this.lead(1, this.on(S3, 0.105, lo + 0.022 + br, z + 0.085), V(0.88, 0.20, -0.42), V(-0.25, 0.1, -1), V(-0.85, -0.55, 0.25), w); take(0, "tuck"); take(1, "soft"); }
    if (p === "hold") { const c = J[S1], z = this.deep(c.y - 0.02), y = c.y - 0.012 + br; this.lead(1, this.on(PEL, 0.012, y, z + 0.060), V(0.86, -0.28, 0.10), V(0.1, 0.35, -1), V(-0.9, -0.35, -0.4), w); this.lead(0, this.on(PEL, 0.060, y + 0.020, z + 0.088), V(-0.90, -0.24, -0.06), V(0.05, 0.15, -1), V(0.9, -0.35, -0.4), w); take(0, "soft"); take(1, "soft"); }
    if (p === "hair") { // up beside the face, back over the ear, down through the hair
      const u = clamp(t / 2.7, 0, 1), s = 1, g = -1, H = J[HEAD], P = [V(g * 0.105, H.y + 0.045, H.z + 0.110), V(g * 0.112, H.y + 0.075, H.z + 0.030), V(g * 0.125, H.y - 0.010, H.z - 0.050), V(g * 0.150, H.y - 0.13, H.z - 0.010)], q = clamp((u - 0.22) / 0.6, 0, 0.999) * 3, i = Math.floor(q), e = q - i, k = e * e * (3 - 2 * e), a = P[i].clone().lerp(P[Math.min(3, i + 1)], k); this.lead(s, this.on(HEAD, a.x + g * 0.052, a.y - 0.085, a.z + 0.002), V(-g * 0.42, 0.86, -0.30 - 0.3 * q / 3), V(-g * 0.86, 0.0, -0.20), V(g * 0.8, -0.75, 0.25), w); take(s, "soft"); this.tip = -0.10 * w * Math.sin(Math.PI * clamp(u * 1.1, 0, 1)); }
    if (p === "watch") { const y = J[S3].y - 0.045; this.lead(0, this.on(S3, 0.075, y, this.deep(y) + 0.150), V(-0.96, 0.10, 0.18), V(-0.05, -0.75, -0.55), V(0.9, -0.55, 0.15), w); take(0, "loose"); this.nodTo = 0.34 * w; }
    if (p === "cup") { const sip = ss(0.72, 0.80, frac(t / 9)) * ss(0.97, 0.89, frac(t / 9)), a = this.on(S3, -0.115, J[S3].y - 0.010 + br, this.deep(J[S3].y) + 0.165), m = this.on(HEAD, -0.070, J[HEAD].y - 0.038, J[HEAD].z + 0.150); this.lead(1, a.lerp(m, sip), V(0.30, 0.10 + 0.15 * sip, 0.92 - 0.55 * sip), V(0.95, 0.0, -0.25 - 0.3 * sip), V(-0.75, -0.7, -0.2), w); take(1, "grip"); this.holding = w; this.nodTo = -0.10 * sip * w; }
    if (p === "phone") { this.lead(1, this.on(S3, -0.045, J[S3].y + 0.020 + br, this.deep(J[S3].y) + 0.215), V(0.28, 0.72, 0.50), V(0.25, 0.42, -0.88), V(-0.7, -0.8, -0.1), w); take(1, "phone"); this.holding = w; this.nodTo = 0.36 * w; }
    if (p === "call") { this.lead(1, this.on(HEAD, -0.112, J[HEAD].y - 0.078, J[HEAD].z + 0.052), V(0.16, 0.90, -0.40), V(0.95, -0.12, 0.10), V(-0.9, -1.0, -0.55), w); this.tip = -0.05 * w; take(1, "phone"); this.holding = w; }
    if (p === "wave") { const q = Math.sin(t * 9.2) * ss(0.25, 0.5, t) * ss(2.3, 1.9, t), hi = J[NECK].y + (M ? 0.06 : 0.10); this.lead(1, V(-0.31 - 0.035 * q, hi, 0.22).add(vd.set(this.P[S3].x, this.P[S3].y - J[S3].y, this.P[S3].z)), V(-0.34 * q - 0.05, 0.98, 0.10), V(0.12, 0.05, 1), V(-0.9, -0.6, -0.1), w); take(1, "open"); }
    if (p === "give") { this.lead(1, V(-0.10, J[S1].y + 0.13, 0.46).add(vd.set(this.P[S3].x, this.P[S3].y - J[S3].y, this.P[S3].z)), V(0.14, 0.06, 1), V(0.20, 0.96, 0), V(-0.8, -0.7, -0.3), w); take(1, "open"); this.holding = w; }
    if (p === "sit" || p === "stool") for (const s of both) { const g = s ? -1 : 1, hp = this.P[THIGH + s * SIDE], kn = this.P[CALF + s * SIDE], a = hp.clone().lerp(kn, M ? 0.74 : 0.60); a.y += (M ? 0.108 : 0.092); a.x += g * (M ? 0.004 : -0.030); a.z -= 0.055; this.lead(s, a, V(-g * (M ? 0.28 : 0.55), -0.10, 0.92), V(-g * 0.10, -1, 0.05), V(g * 0.9, -0.2, -0.75), w * this.sat); free[s] = Math.min(free[s], 1 - w * this.sat); this.shape[s] = "soft"; }
  }
  private tip = 0; private nodTo = 0;
  /** half the body's width with its clothes at this height, and how far it reaches forward from its middle (at rest) */
  private wide(s: number, y: number) { const c = this.shells[0]; return c ? c.reachAt(y, s ? 0.75 : 0.25) : 0.17; }
  private deep(y: number) { let z = -9; for (const c of this.shells) if (c.bone === S2 || c.bone === PEL) { const t = c.share(y); if (t > -0.04 && t < 1.04) z = Math.max(z, c.from.z + Math.max(c.reachAt(y, 0), c.reachAt(y, 0.06) * 0.93, c.reachAt(y, -0.06) * 0.93)); } return z > -9 ? z : 0.12; }
  /** While they speak a hand goes with the words: his low and open, hers higher and lighter; the other one rests. */
  private speaking(dt: number, free: number[]) {
    const T = this.time, want = this.talk > 0.25 && !this.moving && this.sat < 0.5 && !this.held ? 1 : 0; this.gest = near(this.gest, want * (0.72 + 0.28 * Math.sin(T * 0.83)), dt, 2.6); const w = this.gest * this.gest * (3 - 2 * this.gest); if (w < 0.004) return; const M = this.man, J = this.J, s = 1, g = -1, b = this.loud * this.talk, a = Math.sin(T * 1.9) * 0.5 + Math.sin(T * 3.1 + 1) * 0.3, c = Math.sin(T * 1.37 + 2), y = J[S1].y + (M ? 0.075 : 0.130) + 0.022 * a + 0.045 * b, z = this.deep(J[S2].y) + (M ? 0.150 : 0.125) + 0.030 * c;
    this.lead(s, this.on(S2, g * (M ? 0.150 : 0.135) + 0.022 * a, y, z), V(-g * (0.42 + 0.12 * c), 0.10 + 0.22 * a + 0.2 * b, 0.88), V(-g * (M ? 0.62 : 0.45), M ? 0.52 : 0.78, -0.15 + 0.25 * c), V(g * (M ? 0.95 : 0.6), -0.7, -0.45), w * free[s]); if (w > 0.35) this.shape[s] = b > 0.32 ? "open" : "soft"; free[s] = Math.min(free[s], 1 - w);
  }
  /** fingers: each a little different, never quite still */
  private fingers(dt: number) { if (this.L.length < BODY + 30) return; for (const s of [0, 1]) { const G = SHAPES[this.shape[s]], c = this.curl[s], A = this.palms[s].ax, F = BODY + s * 15; for (let f = 0; f < 5; f++) { c[f] = near(c[f], G[f], dt, 9 - f * 0.7); const live = 0.028 * drift(this.time * 1.1, f * 3 + s * 7); for (let j = 0; j < 3; j++) this.L[F + f * 3 + j].setFromAxisAngle(A[f * 3 + j], (c[f] + live) * (j === 0 ? 0.85 : j === 1 ? 1.15 : 0.75)); } } }
  gaps = [9, 9]; private dt = 0.016;
  /** turns the whole arm at the shoulder about `w` (its length: how far) */
  private swing(s: number, w: V3) { const b = UP + s * SIDE, l = w.length(); if (l < 1e-6) return; qa.setFromAxisAngle(vd.copy(w).multiplyScalar(1 / l), l); this.G[b].premultiply(qa); this.L[b].copy(qc.copy(this.G[this.parents[b]]).invert()).multiply(this.G[b]); this.fk(LOW + s * SIDE, HAND + s * SIDE); }
  /** how far out the arms go at each part of a step: for walking and running, left and right */
  private arcs: Float32Array[][] = [];
  private arcAt(c: number, s: number, ph: number) { const a = this.arcs[c][s], n = a.length, x = frac(ph) * n, i = Math.floor(x) % n; return a[i] * (1 - (x - Math.floor(x))) + a[(i + 1) % n] * (x - Math.floor(x)); }
  /** Finds how far out the arms have to swing to pass the body and its clothes, once `shells` are known. */
  tune(room = CLEAR + 0.006) {
    const N = 32, L = this.L.map((q) => q.clone()), hip = this.hip.clone(); this.arcs = [];
    for (const c of [this.clips.walk, ...this.runs]) { const two = [0, 1].map(() => new Float32Array(N)); for (let i = 0; i < N; i++) { this.qs.fill(0); this.hip.set(0, 0, 0); this.sample(c, i / N, 1); this.loose(BODY); for (let b = BODY; b < this.L.length; b++) this.L[b].identity(); this.fk(); for (const s of [0, 1]) { const o = s * SIDE, u = this.L[UP + o].clone(), l = this.L[LOW + o].clone(); let a = 0; for (; a < 0.6; a += 0.02) { this.L[UP + o].copy(u); this.L[LOW + o].copy(l); this.add(UP + o, 0, 0, (s ? -1 : 1) * a); this.add(LOW + o, 0, 0, (s ? -1 : 1) * a * OUTER); this.fk(UP + o, HAND + o); if (this.gap(s) >= room) break; } two[s][i] = a; } }
      // (both arms the same, half a step apart; smooth all the way round and never less than needed)
      const m = new Float32Array(N); for (let i = 0; i < N; i++) m[i] = Math.max(two[0][i], two[1][(i + N / 2) % N]); for (let k = 0; k < 2; k++) { const q = m.slice(); for (let i = 0; i < N; i++) m[i] = Math.max(q[(i + N - 1) % N], q[i], q[(i + 1) % N]); } for (let k = 0; k < 6; k++) { const q = m.slice(); for (let i = 0; i < N; i++) m[i] = (q[(i + N - 1) % N] + 2 * q[i] + q[(i + 1) % N]) / 4; } this.arcs.push([m, Float32Array.from(m, (_, i) => m[(i + N / 2) % N])]); }
    this.L.forEach((q, i) => q.copy(L[i])); this.hip.copy(hip); this.fk();
  }
  /** points on the skin of each hand and forearm, from their bone, at rest */
  hands: { p: V3; b: number }[][] = [[], []];
  /** the least distance of the hand and the forearm from the body */
  gap(s: number, at?: V3, out?: V3) { let d = 9; const o = V(), g = s ? -1 : 1; for (const { p, b } of this.hands[s]) { ve.copy(p).applyQuaternion(this.G[b]).add(this.P[b]); for (const c of this.shells) if (c.bone !== THIGH + (1 - s) * SIDE) { const e = c.dist(this, ve, o); if (e < d) { d = e; at?.copy(ve); out?.copy(o); if (e < 0 && o.x * g < 0.3) out?.set(g, 0, o.z * 0.5).normalize(); /* (out at their own side, never through the middle) */ } } } return d; }
  /** Takes the body's own measure from its shapes at rest: `pts` (x, y, z ...) and the bone each point follows most. */
  measure(pts: ArrayLike<number>, of: ArrayLike<number>) {
    const J = this.J, n = of.length, body = (i: number) => of[i] <= HEAD || of[i] % SIDE === CLA || [THIGH, CALF].some((b) => of[i] === b || of[i] === b + SIDE), y = J[THIGH].y; this.shells = [new Shell(PEL, J[PEL], V(0, J[S1].y + 0.03, J[PEL].z), V(0, y - 0.11, J[PEL].z), pts, (i) => body(i) && Math.abs(pts[i * 3]) < 0.27), new Shell(S2, J[S2], V(0, J[S1].y - 0.03, J[S2].z), V(0, J[UP].y - 0.03, J[S2].z), pts, (i) => body(i) && of[i] < THIGH || of[i] === CLA + SIDE)]; for (const s of [0, 1]) this.shells.push(new Shell(THIGH + s * SIDE, J[THIGH + s * SIDE], J[THIGH + s * SIDE], J[CALF + s * SIDE], pts, (i) => body(i) && (s ? pts[i * 3] < 0.004 : pts[i * 3] > -0.004) && pts[i * 3 + 1] < y + 0.02));
    for (const f of this.feet) { const a = J[FOOT + f.s * SIDE], b = J[BALL + f.s * SIDE], u = V(b.x - a.x, 0, b.z - a.z).normalize(), S: number[] = []; let low = 9; for (let i = 0; i < n; i++) if (of[i] === FOOT + f.s * SIDE || of[i] === BALL + f.s * SIDE) { S.push(i); low = Math.min(low, pts[i * 3 + 1]); } if (!S.length) continue; let lo = 0, hi = 0, far = 0, up = 9; const along = (i: number) => (pts[i * 3] - a.x) * u.x + (pts[i * 3 + 2] - a.z) * u.z; for (const i of S) { const t = along(i); far = Math.max(far, t); if (pts[i * 3 + 1] < low + 0.0016) { lo = Math.min(lo, t); hi = Math.max(hi, t); } } far -= 0.006; for (const i of S) if (along(i) > far) up = Math.min(up, pts[i * 3 + 1]); const t = (b.x - a.x) * u.x + (b.z - a.z) * u.z; f.rel[0].set(u.x * lo, low - a.y, u.z * lo); f.rel[1].y = low - a.y; f.tip.set(u.x * (hi - t), low - b.y, u.z * (hi - t)); f.end.set(u.x * (far - t), up - b.y, u.z * (far - t)); }
    this.makeRuns();
    // (a few points spread over each hand and forearm stand for all of them)
    for (const s of [0, 1]) for (const [b, k] of [[HAND + s * SIDE, 28], [LOW + s * SIDE, 10]]) { const own: V3[] = []; for (let i = 0; i < n; i++) if (of[i] === b || (b % SIDE === HAND % SIDE && of[i] >= BODY && Math.floor((of[i] - BODY) / 15) === s)) own.push(V(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2])); if (!own.length) continue; const pick = [own[0]], d = own.map((q) => q.distanceTo(own[0])); while (pick.length < k) { let m = 0; for (let i = 1; i < own.length; i++) if (d[i] > d[m]) m = i; pick.push(own[m]); own.forEach((q, i) => (d[i] = Math.min(d[i], q.distanceTo(own[m])))); } for (const q of pick) this.hands[s].push({ p: q.clone().sub(J[b]), b }); }
  }

  // ---- the head
  private nods = { t: 9, next: 3, big: 1 }; private tilt = 0; private glad = 0; private smiles = 2;
  private head(dt: number, root: THREE.Object3D, turn: number, h: number) {
    const z = this.gaze, T = this.time, M = this.man; let ly = clamp(turn * 0.13, -0.5, 0.5), lp = this.moving ? -0.03 : 0; const free = !this.look && !this.moving, listen = this.chat && this.talk < 0.2 && !!this.look;
    if (this.look) { const v = this.look.clone().sub(root.position).applyAxisAngle(Y, -h); v.sub(this.P[HEAD]); v.y -= 0.06; const y = Math.atan2(v.x, v.z); if (Math.abs(y) < 1.8) { ly = clamp(y, -1.15, 1.15); lp = clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.42, 0.42); } } else if (free) { z.next -= dt; if (z.next < 0) { const r = drift(T * 7.3, 3); z.auto = Math.abs(r) < 0.25 ? 0 : r * 0.62; z.autoP = drift(T * 5.1, 6) * 0.09 - 0.02; z.next = 1.6 + 3.5 * Math.abs(drift(T * 2.7, 4)); } ly += z.auto; lp += z.autoP; }
    // (whoever speaks looks away for a moment now and then, as people do)
    const away = this.look && this.talk > 0.5 ? ss(0.62, 0.8, drift(T * 0.9, 12)) : 0; z.y = near(z.y, ly + away * 0.16 * Math.sign(drift(T * 0.31, 7)), dt, this.look ? 5.5 : 3.8); z.p = near(z.p, lp - this.nodTo, dt, 5);
    // listening: small nods, one or two at a time; a smile now and then; her head a little to one side
    const N = this.nods; N.t += dt; N.next -= dt; if (listen && N.next < 0) { N.t = 0; N.big = 0.6 + 0.6 * Math.abs(drift(T * 4.3, 2)); N.next = 2.4 + 3.6 * Math.abs(drift(T * 3.9, 11)); } const yes = N.t < 0.95 ? Math.sin((N.t / 0.95) * Math.PI * (N.big > 0.9 ? 4 : 2)) ** 2 * (1 - N.t / 0.95) * 0.105 * N.big : 0, beat = (this.loud - 0.3) * 0.10 * this.talk;
    this.smiles -= dt; if (this.smiles < -1.8) this.smiles = 2.5 + 4 * Math.abs(drift(T * 2.1, 13)); const glad = (this.smiles < 0 ? 1 : 0) * (this.chat || this.look ? 1 : 0.25); this.glad = near(this.glad, glad, dt, 3); this.smile = (M ? 0.14 : 0.30) + 0.42 * this.glad * (1 - 0.35 * this.talk) + 0.10 * this.talk; this.brows = near(this.brows, this.talk * (0.15 + 0.75 * ss(0.4, 0.8, this.loud)) + (listen ? 0.16 + 0.3 * (N.t < 0.5 ? 1 : 0) : 0), dt, 6);
    const lean = (listen ? (M ? 0.035 : 0.11) : this.talk * (M ? 0.02 : 0.05)) * (0.6 + 0.4 * Math.sin(T * 0.37)) * (M ? 1 : this.S > 0 ? 1 : -1) + this.tip + 0.02 * drift(T * 0.6, 15); this.tilt = near(this.tilt, lean, dt, 3);
    // (first the eyes, then the head, a little of it the shoulders; small jumps of the eyes)
    const jx = drift(Math.floor(T * 1.7) * 5.3, 1) * 0.045, jy = drift(Math.floor(T * 1.7) * 7.1, 4) * 0.028; this.eyes.x = near(this.eyes.x, clamp(ly - z.y + jx, -0.55, 0.55), dt, 30); this.eyes.y = near(this.eyes.y, clamp(lp - this.nodTo * 1.5 - z.p + jy + yes, -0.38, 0.32), dt, 30); for (const [b, f] of [[S3, 0.12], [NECK, 0.36], [HEAD, 0.52]] as const) this.L[b].premultiply(qa.setFromEuler(eu.set((-z.p + (b === S3 ? 0 : (yes + beat) * 1.14)) * f, z.y * f, b === S3 ? 0 : this.tilt * f * 1.1, "YXZ"))); this.nodTo = 0; this.tip = 0; this.fk(S3, HEAD);
  }
  /** is this foot (0 left, 1 right) standing? */
  down(s: number) { return this.feet[s].down; }
  /** for the checks: which point of a standing foot carries it, how far the leg is stretched, how much the hips gave way */
  why(s: number) { const f = this.feet[s], o = s * SIDE, l = this.P[THIGH + o].distanceTo(this.P[FOOT + o]) / (this.rest[CALF + o].length() + this.rest[FOOT + o].length()); return `on its ${["heel", "ball", "toes", "tip"][this.lowest(f)]}, leg ${(l * 100).toFixed(0)} %, hips down ${(this.low * 100).toFixed(1)}`; }
  /** hands everything over to the bones */
  give(bones: THREE.Bone[]) { bones[0].position.copy(this.rest[0]).add(this.hip); for (let i = 0; i < bones.length; i++) bones[i].quaternion.copy(this.L[i]); }
}
