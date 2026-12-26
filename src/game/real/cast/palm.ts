// A hand's flesh, as balls along its bones (measured on their skin; every hand has the same shape, only larger or smaller): so a hand can be laid on a table,
// or on the other hand, as heavy as it is (tools/real/rests.ts finds how), and nothing of it gets into the wood on its way (`sunk`).
import * as THREE from "three";
import type { Hand } from "../hands";

/** Along the hand to each knuckle, from there to the middle joint, from there to the tip: how far along (0 to 1), how far towards the palm, how thick (mm, for a hand of size 1); thumb first. */
const PALM: [number, number, number][][] = [[[0.3, 2.0, 15], [0.8, 3.5, 16]], [[0.05, 2.4, 17], [0.35, 3.6, 17.4], [0.65, 5.2, 15.8], [0.92, 4.4, 12.6]], [[0.05, 2.6, 17], [0.35, 3.8, 17.2], [0.65, 4.4, 15.2], [0.92, 6.4, 13.2]], [[0.05, 2.6, 16.8], [0.35, 3.0, 16.8], [0.65, 3.6, 14.4], [0.92, 6.0, 12.4]], [[0.05, 1.8, 16.6], [0.35, 2.0, 16.6], [0.65, 2.6, 14.6], [0.92, 3.8, 11.8]]];
const FIRST: [number, number, number][][] = [[[0.35, 6.2, 13.6], [0.8, 2.6, 13.4]], [[0.1, 5.8, 8.8], [0.55, 5.2, 8.7], [0.95, 4.4, 8.4]], [[0.1, 7.2, 10.4], [0.55, 7.2, 10.2], [0.95, 5.0, 8.8]], [[0.1, 6.4, 9.8], [0.55, 5.8, 9.0], [0.95, 4.2, 8.0]], [[0.1, 3.0, 6.6], [0.55, 3.4, 7.4], [0.95, 2.6, 7.0]]];
const LAST: [number, number, number][][] = [[[0.15, -1.4, 11.6], [0.45, -0.4, 8.8], [0.72, -0.4, 8.2], [0.90, -0.2, 7.2]], [[0.15, 3.0, 8.3], [0.42, 1.8, 8.2], [0.68, 0.9, 7.4], [0.88, 1.6, 6.2]], [[0.15, 2.8, 8.0], [0.42, 0.9, 8.4], [0.68, -0.3, 7.4], [0.88, 0.7, 6.2]], [[0.15, 1.7, 7.5], [0.42, 0.2, 8.0], [0.68, -0.4, 7.4], [0.88, 0.6, 6.2]], [[0.15, -0.6, 6.3], [0.42, 0.3, 6.8], [0.68, 0.1, 6.3], [0.88, -0.9, 5.2]]];
const p = new THREE.Vector3(), n = new THREE.Vector3(), q0 = new THREE.Quaternion(), dir = new THREE.Vector3();
/** How large a hand is (1: 88 mm from the wrist to the middle knuckle). */
export const size = (h: Hand) => (h.along.length() * h.fingers[2].a.distanceTo(h.wrist)) / 0.088;
/** the balls of a hand: x, y, z, thickness, one after the other */
export type Flesh = Float32Array;
interface Bones { k: number; /** place from the wrist, thickness; which finger; which of its two joints turn it (0 none, 1, 2) */ at: THREE.Vector3[]; r: number[]; f: number[]; j: number[] }
const KEPT = new WeakMap<Hand, Bones>();
function bones(h: Hand): Bones {
  let B = KEPT.get(h); if (B) return B; const k = size(h); B = { k, at: [], r: [], f: [], j: [] }; const add = (i: number, j: number, a: THREE.Vector3, b: THREE.Vector3, L: [number, number, number][]) => { dir.copy(b).sub(a).normalize(); n.copy(h.palm).addScaledVector(dir, -h.palm.dot(dir)).normalize(); for (const [t, off, r] of L) { B!.at.push(new THREE.Vector3().lerpVectors(a, b, t).addScaledVector(n, (off * k) / 1000)); B!.r.push((r * k) / 1000); B!.f.push(i); B!.j.push(j); } };
  h.fingers.forEach((f, i) => { add(i, 0, h.wrist, f.a, PALM[i]); add(i, 1, f.a, f.b, FIRST[i]); add(i, 2, f.b, f.t, LAST[i]); }); KEPT.set(h, B); return B;
}
/** Where a hand's flesh is with its fingers as `h.shape` left them, its wrist at `at`, turned by `q`; `only`: one finger's (the others stay as they were in `out`). */
export function flesh(h: Hand, at: THREE.Vector3, q: THREE.Quaternion, out?: Flesh, only = -1): Flesh {
  const B = bones(h), N = B.at.length; out ??= new Float32Array(N * 4); for (let i = 0; i < N; i++) { const f = B.f[i], j = B.j[i]; if (only >= 0 && (f !== only || !j)) continue; const F = h.fingers[f]; p.copy(B.at[i]); if (j === 2) p.sub(F.b).applyQuaternion(h.turns[f * 2 + 1]).add(F.b); if (j) p.sub(F.a).applyQuaternion(h.turns[f * 2]).add(F.a); p.sub(h.wrist).applyQuaternion(q).add(at); out[i * 4] = p.x; out[i * 4 + 1] = p.y; out[i * 4 + 2] = p.z; out[i * 4 + 3] = B.r[i]; } return out;
}
/** How far a hand has to be lifted so that nothing of it is in the table (`y` its top, from `z` on). */
export function sunk(h: Hand, at: THREE.Vector3, q: THREE.Quaternion, y: number, z: number, buf: Flesh): number { flesh(h, at, q, buf); let d = 0; for (let i = 0; i < buf.length; i += 4) if (buf[i + 2] > z - 0.004) d = Math.max(d, y + buf[i + 3] - buf[i + 1]); return d; }
