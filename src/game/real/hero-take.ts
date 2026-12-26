// Single moments of the two main characters played from recorded people: braking out of a run, turning right round, a leap (hero-takes.ts has the
// numbers, tools/real/takes.py makes them). A recording says how the hips, the back, the arms and the feet go; where they are and how fast they go
// the game says: the recording's own clock is hurried or slowed so that its way fits theirs, and the feet stand where they come down (hero-move.ts).
import * as THREE from "three";
import { REST, TAKES, type Packed } from "./hero-takes";

type V3 = THREE.Vector3; type Qt = THREE.Quaternion;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** the bones that are told, in the order they are told (hero-move.ts numbers them); `COL`: numbers a picture */
export const TOLD = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 15, 16, 17, 18];
const COL = 3 + TOLD.length * 3 + 12, FOOT_AT = 3 + TOLD.length * 3, Y = V(0, 1, 0);

/** One recording, as it is or its mirror image. Places are shares of the straight leg from hip to ankle, the way at the beginning is z. */
export class Take {
  readonly n: number; readonly on: [number, number][][]; /** hips: x, height of the hips' joints over the ankle that stands, z */ readonly hip: Float32Array; readonly q: Float32Array; /** each foot: its ankle from its own hip joint (x, z) and its height, and its turn */ readonly a: Float32Array[]; readonly f: Float32Array[]; /** how far they still go ahead from here (never less than later on), and from picture `far` on how far they have come back */ readonly left: Float32Array; readonly far: number; /** the way their hips face (rad, never more than a little from one picture to the next) */ readonly yaw: Float32Array;
  constructor(readonly name: string, p: Packed, readonly mirror: boolean) {
    const s = atob(p.data), b = new Int16Array(s.length / 2), n = (this.n = p.n); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i * 2) | (s.charCodeAt(i * 2 + 1) << 8); for (let c = 0; c < COL; c++) for (let i = 1, v = b[c * n]; i < n; i++) b[c * n + i] = v = (v + b[c * n + i]) << 16 >> 16;
    const m = mirror ? -1 : 1, get = (c: number, i: number) => b[c * n + i] / 1e4, K = TOLD.length, other = (k: number) => (k < 6 ? k : k < 11 ? k + 5 : k - 5), turns = (col: number) => { const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const x = get(col, i), y = m * get(col + 1, i), z = m * get(col + 2, i), w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)), e = i && o[i * 4 - 4] * x + o[i * 4 - 3] * y + o[i * 4 - 2] * z + o[i * 4 - 1] * w < 0 ? -1 : 1; o.set([x * e, y * e, z * e, w * e], i * 4); } return o; };
    this.on = mirror ? [p.on[1], p.on[0]] : p.on; this.hip = new Float32Array(n * 3); for (let i = 0; i < n; i++) this.hip.set([m * get(0, i), get(1, i), get(2, i)], i * 3); this.q = new Float32Array(n * K * 4); for (let k = 0; k < K; k++) { const t = turns(3 + (mirror ? other(k) : k) * 3); for (let i = 0; i < n; i++) this.q.set(t.subarray(i * 4, i * 4 + 4), (i * K + k) * 4); }
    this.a = []; this.f = []; for (const s of [0, 1]) { const c = FOOT_AT + (mirror ? 1 - s : s) * 6, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([m * get(c, i), get(c + 1, i), get(c + 2, i)], i * 3); this.a.push(a); this.f.push(turns(c + 3)); }
    let far = 0; for (let i = 1; i < n; i++) if (this.hip[i * 3 + 2] > this.hip[far * 3 + 2] + (i > n - 9 ? 0 : 1e-4)) far = i; if (far > n - 6) far = n - 1; this.far = far; const e = this.hip[far * 3 + 2]; this.left = new Float32Array(n); for (let i = far, v = 0; i >= 0; i--) this.left[i] = v = Math.max(v, e - this.hip[i * 3 + 2]); for (let i = far + 1, v = 0; i < n; i++) this.left[i] = v = Math.max(v, e - this.hip[i * 3 + 2]);
    this.yaw = new Float32Array(n); for (let i = 0; i < n; i++) { const o = i * K * 4, x = this.q[o], y = this.q[o + 1], z = this.q[o + 2], w = this.q[o + 3]; let a = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)); if (i) a = this.yaw[i - 1] + Math.atan2(Math.sin(a - this.yaw[i - 1]), Math.cos(a - this.yaw[i - 1])); this.yaw[i] = a; }
  }
  /** `k` numbers of an array at picture `x`, along a smooth line through its neighbours */
  private smooth(A: Float32Array, k: number, x: number, at: number, step: number, o: number[]) { const n = this.n, i = clamp(Math.floor(x), 0, n - 2), f = clamp(x - i, 0, 1), a = Math.max(0, i - 1), d = Math.min(n - 1, i + 2), f2 = f * f, f3 = f2 * f, wa = (-f + 2 * f2 - f3) / 2, wb = (2 - 5 * f2 + 3 * f3) / 2, wc = (f + 4 * f2 - 3 * f3) / 2, wd = (f3 - f2) / 2; for (let c = 0; c < k; c++) o[c] = wa * A[a * step + at + c] + wb * A[i * step + at + c] + wc * A[(i + 1) * step + at + c] + wd * A[d * step + at + c]; return o; }
  private buf = [0, 0, 0, 0];
  place(x: number, o: V3) { const b = this.smooth(this.hip, 3, x, 0, 3, this.buf); return o.set(b[0], b[1], b[2]); }
  turn(k: number, x: number, o: Qt) { const b = this.smooth(this.q, 4, x, k * 4, TOLD.length * 4, this.buf); return o.set(b[0], b[1], b[2], b[3]).normalize(); }
  foot(s: number, x: number, o: V3) { const b = this.smooth(this.a[s], 3, x, 0, 3, this.buf); return o.set(b[0], b[1], b[2]); }
  footTurn(s: number, x: number, o: Qt) { const b = this.smooth(this.f[s], 4, x, 0, 4, this.buf); return o.set(b[0], b[1], b[2], b[3]).normalize(); }
  /** is this foot on the ground, and if not: how much of its way is left (1 to 0), and at which picture it lands */
  step(s: number, x: number): { down: boolean; rem: number; land: number; off: number; /** it stays there till the end */ last: boolean; /** which time on the ground it is, or will be next */ i: number } { let was = -3, i = -1; for (const [a, b] of this.on[s]) { i++; const last = b > this.n; if (x < a) return { down: false, rem: (a - x) / Math.max(0.5, a - was), land: a, off: was, last, i }; if (x <= b) return { down: true, rem: 0, land: a, off: b, last, i }; was = b; } return { down: false, rem: clamp((this.n + 4 - x) / (this.n + 4 - was), 0, 1), land: this.n + 4, off: was, last: false, i: i + 1 }; }
  /** how much of the way (a share of the leg) is left at picture `x` */
  leftAt(x: number) { const i = clamp(Math.floor(x), 0, this.n - 2), f = clamp(x - i, 0, 1); return this.left[i] * (1 - f) + this.left[i + 1] * f; }
  /** how fast the quicker foot goes against the hips there (legs a second) */
  quick(x: number) { const i = clamp(Math.floor(x), 0, this.n - 2); let m = 0.1; for (const A of this.a) for (const j of [i, Math.min(this.n - 2, i + 1)]) m = Math.max(m, 30 * Math.hypot(A[j * 3 + 1] - A[j * 3 + 4], A[j * 3 + 2] - A[j * 3 + 5])); return m; }
  /** the picture at which as much of the way (a share of the leg) is left */
  whenLeft(d: number) { const L = this.left, n = this.far; if (d >= L[0]) return 0; let i = 0; while (i < n && L[i + 1] > d) i++; return i >= n ? n : i + clamp((L[i] - d) / Math.max(1e-5, L[i] - L[i + 1]), 0, 1); }
  /** the picture at which they have come so far back */
  whenBack(d: number) { const L = this.left, n = this.n; let i = this.far; while (i < n - 1 && L[i + 1] < d) i++; return i >= n - 1 ? n - 1 : i + clamp((d - L[i]) / Math.max(1e-5, L[i + 1] - L[i]), 0, 1); }
  yawAt(x: number) { const i = clamp(Math.floor(x), 0, this.n - 2), f = clamp(x - i, 0, 1); return this.yaw[i] * (1 - f) + this.yaw[i + 1] * f; }
}
const made = new Map<string, Take>();
export const take = (name: string, mirror: boolean) => { const k = name + (mirror ? "'" : ""); let t = made.get(k); if (!t) made.set(k, (t = new Take(name, TAKES[name], mirror))); return t; };

/** What lies between a recorded bone's pose of measure and our own bone at rest: ours lies along `own`, the recorded one along `REST`. */
export function between(own: V3, rec: readonly number[]) { return Q().setFromUnitVectors(own.clone().normalize(), V(rec[0], rec[1], rec[2]).normalize()); }
export function fits(J: V3[]) { const A = new Map<number, Qt>(); for (const [s, d] of [[0, "l"], [8, "r"]] as const) { A.set(7 + s, between(J[8 + s].clone().sub(J[7 + s]), REST["up_" + d])); const low = between(J[9 + s].clone().sub(J[8 + s]), REST["low_" + d]); A.set(8 + s, low); A.set(9 + s, low); A.set(10 + s, between(J[11 + s].clone().sub(J[10 + s]), REST["thigh_" + d])); } return A; }
export const upright = Y;
