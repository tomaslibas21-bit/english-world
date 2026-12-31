// Hands that hold things: how far each finger is bent, where a fingertip gets to when it is, and which way a hand has to
// be turned. Used by the townspeople (folk.ts), the trio (band.ts) and the people one talks to (cast.ts).
import * as THREE from "three";

type N3 = [number, number, number];
/** How far the fingers are bent beyond rest, in degrees: index, middle, ring and little finger (at the knuckle, at the
 *  middle joint), the thumb (in front of the palm, across it, its tip), and how far the fingers are spread. */
export type Grip = readonly [number, number, number, number, number, number, number, number, number, number, number, number];
export const GRIPS = {
  rest: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], open: [-10, -14, -14, -20, -18, -24, -18, -24, -8, -12, -6, 4], point: [-8, -14, 40, 62, 44, 62, 44, 58, 26, 22, 24, 0],
  /** at one's side: each finger a little more bent than the one before, close together, the thumb in */ hang: [4, 10, 9, 17, 15, 24, 21, 30, 16, 14, 8, -3],
  /** nothing to do: the fingers lie close together, each a little more bent than the one before, the thumb beside them */ loose: [-14, -14, -14, -12, -12, -8, -10, -4, 8, 26, 6, 9.5],
  /** the same, quite at ease: the fingers bend as they do when nobody thinks of them */ eased: [-9, -4, -7, 0, -3, 5, 0, 10, 8, 24, 7, 8.5],
  /** round a stick, a railing */ stick: [44, 50, 52, 58, 54, 58, 52, 56, 28, 12, 16, 0], fist: [62, 74, 62, 74, 60, 74, 58, 72, 34, 22, 26, 0],
  /** round a cup or a glass */ cup: [22, 30, 24, 32, 24, 32, 24, 30, 44, -6, 10, 2], /** a phone lying in the hand */ phone: [12, 26, 14, 30, 16, 34, 18, 38, 30, -4, 12, 2],
  /** both hands over the keys */ keys: [4, 18, 6, 18, 6, 16, 6, 16, 8, 0, 6, 5],
} as const satisfies Record<string, Grip>;
export const mixGrip = (a: Grip, b: Grip, t: number): Grip => a.map((x, i) => x + (b[i] - x) * t) as unknown as Grip;

const v3 = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]), RAD = Math.PI / 180, qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), ma = new THREE.Matrix4();
/** One hand as it hangs at rest. `sd`: 1 the left one, -1 the right one. */
export class Hand {
  /** the wrist; the way the hand points; the way the palm looks; towards the thumb */
  readonly wrist: THREE.Vector3; readonly along: THREE.Vector3; readonly palm: THREE.Vector3; readonly thumb: THREE.Vector3; private back: THREE.Quaternion;
  /** knuckle, middle joint and tip of thumb, index, middle, ring and little finger */
  readonly fingers: { a: THREE.Vector3; b: THREE.Vector3; t: THREE.Vector3; bend: THREE.Vector3; side: THREE.Vector3 }[]; readonly turns: THREE.Quaternion[] = Array.from({ length: 10 }, () => new THREE.Quaternion());
  /** `joints`: the wrist's, then two for each finger (thumb first); `tips`: their ends */
  constructor(readonly sd: 1 | -1, wrist: readonly number[], joints: readonly (readonly number[])[], tips: readonly (readonly number[])[]) {
    const J = joints.map(v3), T = tips.map(v3), H = (this.wrist = v3(wrist)), ix = J[2], mid = J[4], small = J[8], f = (this.along = mid.clone().sub(H).normalize()), n = new THREE.Vector3().crossVectors(ix.clone().sub(H), small.clone().sub(H)); n.addScaledVector(f, -n.dot(f)).normalize(); const curl = T[2].clone().sub(J[5]).normalize(); if (curl.dot(n) < 0) n.negate(); this.palm = n; const l = (this.thumb = ix.clone().sub(small)); l.addScaledVector(f, -l.dot(f)).addScaledVector(n, -l.dot(n)).normalize();
    this.back = basis(f, n, new THREE.Quaternion()).invert(); this.fingers = T.map((t, i) => { const a = J[i * 2], b = J[i * 2 + 1], d = b.clone().sub(a).normalize(); return { a, b, t, bend: d.clone().cross(n).normalize(), side: d.clone().cross(l).negate().normalize() }; });
  }
  /** Works out the ten turns (`turns`: the knuckle's and the middle joint's, thumb first). */
  shape(g: Grip) { const Q = this.turns, F = this.fingers; Q[0].setFromAxisAngle(F[0].bend, g[8] * RAD).multiply(qa.setFromAxisAngle(F[0].side, g[9] * RAD)); Q[1].setFromAxisAngle(F[0].side, g[10] * RAD); for (let i = 1; i < 5; i++) { Q[i * 2].setFromAxisAngle(this.palm, this.sd * (i - 2.3) * -g[11] * RAD * -1).multiply(qa.setFromAxisAngle(F[i].bend, g[i * 2 - 2] * RAD)); Q[i * 2 + 1].setFromAxisAngle(F[i].bend, g[i * 2 - 1] * RAD); } return Q; }
  /** Where finger `i`'s tip is now, from the wrist, with the hand not yet turned. */
  tip(i: number, out: THREE.Vector3) { const f = this.fingers[i]; return out.copy(f.t).sub(f.b).applyQuaternion(this.turns[i * 2 + 1]).add(f.b).sub(f.a).applyQuaternion(this.turns[i * 2]).add(f.a).sub(this.wrist); }
  /** The hand's turn that points it along `F` with the palm looking to `N`. */
  turn(F: THREE.Vector3, N: THREE.Vector3, out: THREE.Quaternion) { return basis(F, N, out).multiply(this.back); }
}
function basis(F: THREE.Vector3, N: THREE.Vector3, out: THREE.Quaternion) { va.copy(F).normalize(); vb.copy(N).addScaledVector(va, -N.dot(va)).normalize(); return out.setFromRotationMatrix(ma.makeBasis(va, vb, new THREE.Vector3().crossVectors(va, vb))); }
/** How much of a hand's turn is about its forearm's own line: the forearm takes part of it, as real ones do. */
export function twist(fore: THREE.Quaternion, hand: THREE.Quaternion, line: THREE.Vector3, share: number, out: THREE.Quaternion) { qb.copy(fore).invert().multiply(hand); if (qb.w < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w); const d = qb.x * line.x + qb.y * line.y + qb.z * line.z, a = 2 * Math.atan2(d, qb.w); return out.setFromAxisAngle(line, Math.max(-1.5, Math.min(1.5, a)) * share); }
export const hand3 = (a: N3) => v3(a);
