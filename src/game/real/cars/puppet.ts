// A body as its joints, for people who sit: any figure of ours (the learner, the townspeople, Don Rigo) can be put into a
// pose here by saying where the hips, the hands and the feet are and which way elbows and knees point; the turns of the
// bones follow. All of it in the figure's own room (x: their left, y: up, z: ahead). riders.ts and seat.ts use it.
import * as THREE from "three";

export type V = THREE.Vector3; export type Q = THREE.Quaternion; type N3 = readonly [number, number, number] | number[];
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q4 = () => new THREE.Quaternion();
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t, near = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));
export const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** a slow, steady wander between -1 and 1 */
export const drift = (t: number, i: number) => (Math.sin(t * 0.61 + i * 1.7) + Math.sin(t * 1.07 + i * 2.9) * 0.6 + Math.sin(t * 1.73 + i * 4.1) * 0.35) / 1.95;
const m4 = new THREE.Matrix4(), bx = V3(), by = V3(), bz = V3(), qa = Q4(), qb = Q4(), eu = new THREE.Euler();
/** The turn whose x goes along `a` and whose z goes towards `b`. */
export const frame = (out: Q, a: V, b: V) => { bx.copy(a).normalize(); bz.copy(b).addScaledVector(bx, -b.dot(bx)); if (bz.lengthSq() < 1e-10) bz.set(0.3, 0.2, 1).addScaledVector(bx, -bx.dot(bz)); bz.normalize(); by.crossVectors(bz, bx); return out.setFromRotationMatrix(m4.makeBasis(bx, by, bz)); };
export const turn = (x: number, y: number, z: number, out = Q4(), order: THREE.EulerOrder = "YXZ") => out.setFromEuler(eu.set(x, y, z, order));

/** The order all our figures share; whoever has no legs of their own (Don Rigo) goes without them. */
export const NAMES = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "clavicle_l", "upperarm_l", "lowerarm_l", "hand_l", "thigh_l", "calf_l", "foot_l", "ball_l", "clavicle_r", "upperarm_r", "lowerarm_r", "hand_r", "thigh_r", "calf_r", "foot_r", "ball_r"];
export const PEL = 0, S1 = 1, S2 = 2, S3 = 3, NECK = 4, HEAD = 5, CLA = 6, UP = 7, LOW = 8, HAND = 9, THIGH = 10, CALF = 11, FOOT = 12, BALL = 13, SIDE = 8;
const FORE = V3(0, 0, 1);

/** One hand: how its fingers lie at rest and how they close. Two or three joints a finger, thumb first. */
export class Paw {
  readonly along = V3(); readonly palm = V3(); readonly thumb = V3(); /** from the wrist to the middle knuckle */ readonly deep: number; /** how thick the palm is there, from the bones to the skin */ thick = 0.013; /** how thick a finger is, from the bone to the skin */ round = 0.0075;
  readonly fingers: { j: V[]; tip: V; bend: V; side: V }[]; /** one turn for each joint of each finger */ readonly turns: Q[][]; private back = Q4();
  /** `j`: each finger's joints, `tips`: their ends, all at rest in the figure's room */
  constructor(readonly sd: 1 | -1, readonly wrist: V, j: V[][], tips: V[]) {
    const ix = j[1][0], mid = j[2][0], small = j[4][0]; this.deep = mid.distanceTo(wrist); this.along.subVectors(mid, wrist).normalize(); const n = this.palm.crossVectors(ix.clone().sub(wrist), small.clone().sub(wrist)); n.addScaledVector(this.along, -n.dot(this.along)).normalize(); const c = tips[2].clone().sub(j[2][1]).normalize(); if (c.dot(n) < 0) n.negate(); this.thumb.subVectors(ix, small).addScaledVector(this.along, -ix.clone().sub(small).dot(this.along)); this.thumb.addScaledVector(n, -this.thumb.dot(n)).normalize();
    frame(this.back, this.along, n).invert(); this.fingers = j.map((q, i) => { const d = q[1].clone().sub(q[0]).normalize(); return { j: q, tip: tips[i], bend: d.clone().cross(n).normalize(), side: d.clone().cross(this.thumb).negate().normalize() }; });
    this.turns = j.map((q) => q.map(Q4));
  }
  /** The hand's turn that points it along `F` with the palm looking to `N`. */
  turn(F: V, N: V, out: Q) { return frame(out, F, N).multiply(this.back); }
  /** degrees at each joint of a finger, the thumb: in front of the palm, across it, its middle and its tip */
  set(i: number, deg: readonly number[], spread = 0) { const f = this.fingers[i], R = Math.PI / 180, T = this.turns[i]; if (i) { T.forEach((q, k) => q.setFromAxisAngle(f.bend, (deg[k] ?? 0) * R)); if (spread) T[0].premultiply(qa.setFromAxisAngle(this.palm, this.sd * (i - 2.3) * spread * R)); } else { T[0].setFromAxisAngle(f.bend, deg[0] * R).multiply(qa.setFromAxisAngle(f.side, deg[1] * R)); for (let k = 1; k < T.length; k++) T[k].setFromAxisAngle(f.side, (deg[1 + k] ?? 0) * R); } }
  /** where finger `i`'s joints and its end are now, from the wrist, the hand not yet turned */
  chain(i: number, out: V[] = []) { const f = this.fingers[i], g = Q4(), at = f.j[0].clone().sub(this.wrist), n = f.j.length; for (let k = 0; k < n; k++) { (out[k] ??= V3()).copy(at); g.multiply(this.turns[i][k]); at.add((k + 1 < n ? f.j[k + 1] : f.tip).clone().sub(f.j[k]).applyQuaternion(g)); } (out[n] ??= V3()).copy(at); out.length = n + 1; return out; }
  /** Closes the fingers round a round bar: `c` a point of its middle line, `d` its way (both from the wrist, the hand at rest), `r` how thick. Returns the degrees found, for `lay`. */
  close(c: V, d: V, r: number, thumbAt?: V): number[][] {
    const D: number[][] = [], ch: V[] = [], off = (p: V) => { const v = p.clone().sub(c); return v.addScaledVector(d, -v.dot(d)).length(); }, gap = (a: V, b: V) => { let m = 9; for (let k = 0; k <= 6; k++) m = Math.min(m, off(a.clone().lerp(b, k / 6))); return m; };
    for (let i = 1; i < 5; i++) { const n = this.fingers[i].j.length, g = new Array(n).fill(0), most = n > 2 ? [82, 104, 66] : [80, 118], w = r + this.round * (i === 4 ? 0.86 : 1); this.set(i, g); for (let k = 0; k < n; k++) for (;;) { this.chain(i, ch); const e = gap(ch[k].clone().lerp(ch[k + 1], k ? 0.25 : 0.4), ch[k + 1]); if (e <= w + 0.0004 || g[k] >= most[k]) { if (e < w - 0.0012 && g[k] > 0) g[k] -= 1; this.set(i, g); break; } g[k] += 2; this.set(i, g); } D[i] = g.slice(); }
    // (the thumb feels its way to its place)
    const t = this.fingers[0].j.length > 2 ? [10, 0, 0, 0] : [10, 0, 0]; if (thumbAt) { const cost = () => { this.set(0, t); const q = this.chain(0, ch), n = q.length - 1; return q[n].distanceTo(thumbAt) + 1.6 * Math.max(0, r + this.round * 1.15 - gap(q[n - 1], q[n])) + 0.4 * Math.max(0, r + this.round * 1.2 - gap(q[n - 2], q[n - 1])) + t.reduce((a, x, k) => a + Math.max(0, Math.abs(x) - (k > 1 ? 48 : 42)) * 0.002, 0); }; let best = cost(); for (let s = 24; s > 0.7; s *= 0.7) for (let k = 0; k < t.length; k++) for (const e of [s, -s]) { t[k] += e; const c2 = cost(); if (c2 < best) best = c2; else t[k] -= e; } this.set(0, t); } D[0] = t; return D;
  }
  /** lays the fingers: between `a` and `b` */
  lay(a: readonly number[][], b: readonly number[][] = a, t = 0, spread = 0) { for (let i = 0; i < 5; i++) this.set(i, a[i].map((x, k) => mix(x, b[i][k] ?? 0, t)), spread); }
}

export class Puppet {
  readonly J: V[]; readonly rest: V[]; readonly L: Q[]; readonly G: Q[]; readonly P: V[]; /** where the hips are */ readonly hip = V3(); readonly n: number; readonly legs: boolean; hands: (Paw | null)[] = [null, null]; /** the middle between the hip joints, from the pelvis bone */ readonly seat = V3(); readonly armLen: number; readonly legLen: number; private pole: V[] = [];
  constructor(joints: N3[], readonly parents: number[]) {
    this.n = joints.length; this.J = joints.map((j) => V3(j[0], j[1], j[2])); this.rest = this.J.map((j, i) => (parents[i] < 0 ? j.clone() : j.clone().sub(this.J[parents[i]]))); this.L = this.J.map(Q4); this.G = this.J.map(Q4); this.P = this.J.map((j) => j.clone()); this.hip.copy(this.J[0]); this.legs = this.n > THIGH + SIDE; this.armLen = this.rest[LOW].length() + this.rest[HAND].length(); this.legLen = this.legs ? this.rest[CALF].length() + this.rest[FOOT].length() : 0.86; if (this.legs) this.seat.copy(this.J[THIGH]).add(this.J[THIGH + SIDE]).multiplyScalar(0.5).sub(this.J[PEL]); else this.seat.set(0, -0.012, 0);
    // (which way an elbow points as they hang there)
    for (const s of [0, 1]) { const a = this.J[UP + s * SIDE], b = this.J[LOW + s * SIDE], c = this.J[HAND + s * SIDE], u = c.clone().sub(a).normalize(), p = b.clone().sub(a); p.addScaledVector(u, -p.dot(u)); this.pole[s] = p.length() > 0.012 ? p.normalize() : V3(0, 0, -1); }
  }
  /** The turns down the skeleton, from bone `a` to `b`. */
  fk(a = 0, b = this.n - 1) { for (let i = a; i <= b; i++) { const p = this.parents[i]; if (p < 0) { this.G[i].copy(this.L[i]); this.P[i].copy(this.rest[i]).sub(this.J[0]).add(this.hip); } else { this.G[i].multiplyQuaternions(this.G[p], this.L[i]); this.P[i].copy(this.rest[i]).applyQuaternion(this.G[p]).add(this.P[p]); } } }
  /** Sets the hips so that the middle between the hip joints is at `p`. */
  sit(p: V, q: Q) { this.L[PEL].copy(q); this.hip.copy(this.seat).applyQuaternion(q).negate().add(p); }
  face(b: number, g: Q) { const p = this.parents[b]; this.G[b].copy(g); this.L[b].copy(qb.copy(this.G[p]).invert()).multiply(g); }
  /** Bends an arm or a leg (its first bone `a`) so that its end comes to `to`, the elbow or knee towards `pole`, the end turned as `end` (a hand passes `share` of its turn about the forearm on to it). Returns how far it falls short. */
  limb(a: number, to: V, pole: V, end?: Q, share = 0.55): number {
    const arm = a % SIDE === UP % SIDE, s = a >= UP + SIDE ? 1 : 0, b = a + 1, c = a + 2, d1 = this.rest[b], d2 = this.rest[c], l1 = d1.length(), l2 = d2.length(), A = this.P[a].copy(this.rest[a]).applyQuaternion(this.G[this.parents[a]]).add(this.P[this.parents[a]]), D = to.clone().sub(A), far = D.length(), L = clamp(far, Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.998), u = D.normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(u, -pole.dot(u)); if (p.lengthSq() < 1e-8) p.set(0.1, -1, 0.1).addScaledVector(u, 0); p.normalize(); const e1 = u.clone().multiplyScalar(x).addScaledVector(p, h), e2 = u.clone().multiplyScalar(L).sub(e1), rp = arm ? this.pole[s] : FORE, r1 = frame(Q4(), e1, p).multiply(frame(Q4(), d1, rp).invert()), r2 = frame(Q4(), e2, p).multiply(frame(Q4(), d2, rp).invert());
    if (end && arm && share) { qa.copy(r2).invert().multiply(end); const t = d2.clone().normalize(), w = 2 * Math.atan2(qa.x * t.x + qa.y * t.y + qa.z * t.z, qa.w), tw = w > Math.PI ? w - 2 * Math.PI : w < -Math.PI ? w + 2 * Math.PI : w; r2.multiply(qa.setFromAxisAngle(t, clamp(tw, -1.9, 1.9) * share)); }
    this.face(a, r1); this.P[b].copy(d1).applyQuaternion(r1).add(A); this.face(b, r2); this.P[c].copy(d2).applyQuaternion(r2).add(this.P[b]); if (end) this.face(c, end); else this.G[c].multiplyQuaternions(this.G[b], this.L[c]); return Math.max(0, far - (l1 + l2) * 0.998);
  }
  /** Straight to a mixture with another pose (`k`: how much of the other). */
  blend(L: readonly Q[], hip: V, k: number) { if (k <= 0) return; for (let i = 0; i < Math.min(this.n, L.length); i++) this.L[i].slerp(L[i], k); this.hip.lerp(hip, k); this.fk(); }
}
/** One of the townspeople (folk.ts) as a puppet: their figure's joints, twenty-two of the body and then two for each finger, left hand first. */
export function puppetOf(f: { joints: N3[]; tips: N3[][] }, parents: number[]): Puppet { const v = (a: N3) => V3(a[0], a[1], a[2]), p = new Puppet(f.joints.slice(0, 22), parents); p.hands = [0, 1].map((s) => { const j = f.joints.slice(22 + s * 10, 32 + s * 10); return new Paw(s ? -1 : 1, v(f.joints[HAND + s * SIDE]), [0, 1, 2, 3, 4].map((i) => [v(j[i * 2]), v(j[i * 2 + 1])]), f.tips[s].map(v)); }); return p; }
/** hands a townsperson's bones their turns */
export function dress(p: Puppet, bones: THREE.Bone[]) { bones[0].position.copy(p.hip); for (let i = 0; i < p.n; i++) bones[i].quaternion.copy(p.L[i]); p.hands.forEach((h, s) => h?.turns.forEach((q, i) => q.forEach((t, k) => bones[22 + s * 10 + i * 2 + k].quaternion.copy(t)))); }
