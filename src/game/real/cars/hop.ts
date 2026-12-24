// Over the door and into the seat, and out again. The game gives this half a second: a hand on the door, the front leg up
// and over, the hips after it, the other leg, and down into the seat; the way out is the same the other way round, landing on
// both feet. The path is worked out in the car's own room from where they stand and where they will sit, so that hips and
// feet cross the door over its top; closed cars are stepped into, head down under the roof's edge.
import * as THREE from "three";
import type { Cockpit } from "./types";
import { BALL, CLA, FOOT, HAND, HEAD, NECK, PEL, Puppet, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, clamp, mix, ss, turn, type Q, type V } from "./puppet";
import { DRAPE, LOOSE } from "./seat";

/** A whole pose, kept: the bones' turns, the hips, and where the figure's room is in the car (its ground, its heading). */
export interface Kept { L: Q[]; hip: V; at: V; rot: number; fingers: (number[][] | null)[] }
export const keep = (p: Puppet, at: V, rot: number, to?: Kept): Kept => { const k = to ?? { L: p.L.map(Q4), hip: V3(), at: V3(), rot: 0, fingers: [null, null] }; k.L.forEach((q, i) => q.copy(p.L[i])); k.hip.copy(p.hip); k.at.copy(at); k.rot = rot; return k; };
/** What the way over the door is like, found once at its beginning. `side`: over which door (1: the left one). */
export interface Way { side: 1 | -1; mid: V; cross: number; closed: boolean; top: number; bar: number; feet: { p: V; q: Q }[]; seat: { p: V; q: Q }[]; hand: { p: V; q: Q }[]; lap: { p: V; q: Q }[]; h0: V; h1: V; z: number }

const Y = V3(0, 1, 0), q1 = Q4(), v1 = V3(), v2 = V3();
const bez = (a: V, m: V, b: V, t: number, o: V) => o.copy(a).multiplyScalar((1 - t) * (1 - t)).addScaledVector(m, 2 * t * (1 - t)).addScaledVector(b, t * t);
const put = (p: Puppet, k: Kept) => { p.L.forEach((q, i) => i < k.L.length && q.copy(k.L[i])); p.hip.copy(k.hip); p.fk(); };
/** where hands and feet of a kept pose are in the car's room */
function ends(p: Puppet, k: Kept, b: number) { q1.setFromAxisAngle(Y, k.rot); return [0, 1].map((s) => ({ p: p.P[b + s * SIDE].clone().applyQuaternion(q1).add(k.at), q: q1.clone().multiply(p.G[b + s * SIDE]) })); }

/** Plans the way between standing (`A`) and sitting (`B`), both in the car's room. */
export function plan(p: Puppet, A: Kept, B: Kept, C: Cockpit, closed: boolean): Way {
  put(p, A); const feet = ends(p, A, FOOT), hand = ends(p, A, HAND), h0 = p.P[PEL].clone().applyAxisAngle(Y, A.rot).add(A.at); put(p, B); const seat = ends(p, B, FOOT), lap = ends(p, B, HAND), h1 = p.P[PEL].clone().applyAxisAngle(Y, B.rot).add(B.at);
  const side = (h0.x === 0 ? h1.x : h0.x) >= 0 || (Math.abs(h0.x) < 0.75 && h1.x > 0) ? 1 : -1, bar = Math.abs(C.door[0]) + 0.01, z = clamp(mix(h1.z, h0.z, 0.35), h1.z - 0.18, h1.z + 0.22), mid = V3(side * Math.max(1.25, Math.abs(h0.x) * 0.72), 0, mix(z, h0.z, 0.25)); if (Math.sign(h1.x) !== side) mid.x = side * 0.9;
  // (from before the hood or behind the trunk: round the corner to the door, not over the car)
  if (Math.abs(h0.z) > 2 && Math.abs(h0.x) < 1.4) mid.set(side * 2.5, 0, h0.z * 0.3);
  let cross = 0.5; for (let i = 60; i >= 0; i--) { bez(h0, mid, h1, i / 60, v1); if (v1.x * side > bar) { cross = i / 60; break; } } return { side, mid, cross: clamp(cross, 0.12, 0.85), closed, top: C.door[1], bar, feet, seat, hand, lap, h0, h1, z: 0 };
}

/** One moment of it: `u` 0: standing as `A`, 0.5: the hips over the door, 1: sitting as `B`. Leaves the pose in `p` and tells where the figure's room is then. */
export function hop(p: Puppet, A: Kept, B: Kept, W: Way, u: number, out: { at: V; rot: number }) {
  const { side, top, bar, closed } = W, t = u < 0.5 ? (u / 0.5) * W.cross : W.cross + ((u - 0.5) / 0.5) * (1 - W.cross), H = bez(W.h0, W.mid, W.h1, t, V3()), over = closed ? Math.max(W.h1.y + 0.06, 0.64) : top + 0.175, air = ss(0.08, 0.42, u) * ss(1, 0.62, u);
  const far = Math.abs(W.h1.x - side * 0.4) > 0.5; // (across the other seat)
  H.y = u < 0.5 ? mix(W.h0.y, over, ss(0.12, 0.5, u)) - 0.075 * Math.sin(Math.PI * clamp(u / 0.3, 0, 1)) : mix(over, W.h1.y, ss(far ? 0.6 : 0.5, 1, u));
  // (never down into the door: the hips sink only once they are past it)
  if (!closed) H.y = Math.max(H.y, mix(W.h1.y, top + 0.125, ss(bar - 0.40, bar - 0.24, H.x * side) * ss(bar + 0.42, bar + 0.2, H.x * side))); let d = (B.rot - A.rot) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; const rot = A.rot + d * ss(0.1, 0.86, u), at = out.at.set(H.x, mix(A.at.y, B.at.y, ss(0.2, 0.7, u)), H.z); out.rot = rot; const back = Q4().setFromAxisAngle(Y, -rot), own = (v: V) => v.sub(at).applyQuaternion(back), turned = (q: Q) => q.premultiply(back);
  // ---- hips and back: rolled up while the legs go over, leaning towards the hand that holds
  const k = ss(0.3, 1, u), bend = air * (closed ? 0.46 : 0.42); for (let i = 0; i < p.n; i++) p.L[i].copy(A.L[i]).slerp(B.L[i], k); p.L[PEL].multiply(turn(closed ? bend * 0.3 : -0.30 * air, 0, 0)); p.L[S1].multiply(turn(bend * 0.35, 0, 0)); p.L[S2].multiply(turn(bend * 0.4, 0, 0)); p.L[S3].multiply(turn(bend * 0.3, 0, 0)); p.L[NECK].multiply(turn(closed ? 0.14 * air : -0.12 * air, 0, 0)); p.L[HEAD].multiply(turn(closed ? 0.12 * air : -0.1 * air, 0, 0)); own(p.hip.copy(H)); const crouch = Math.sin(Math.PI * clamp(u / 0.32, 0, 1)); p.L[PEL].multiply(turn(0.22 * crouch, 0, 0)); p.fk();
  // ---- legs: the one nearer the car's front goes first
  const first = side > 0 ? 0 : 1; if (p.legs) for (const s of [0, 1]) {
    const lead = s === first, sd = s ? -1 : 1, lift = lead ? 0.07 : 0.2, cr = lead ? 0.37 : 0.53, a = W.feet[s], b = W.seat[s], hipAt = bez(W.h0, W.mid, W.h1, (cr / 0.5) * W.cross > 1 ? 1 : cr < 0.5 ? (cr / 0.5) * W.cross : W.cross + ((cr - 0.5) / 0.5) * (1 - W.cross), v1), X = V3(side * bar, closed ? 0.46 : top + 0.15, hipAt.z + (lead ? 0.42 : 0.26)), F = V3(), Q0 = Q4();
    if (u <= lift) F.copy(a.p); else if (u < cr) { const w = (u - lift) / (cr - lift); F.lerpVectors(a.p, X, w * w * (3 - 2 * w)); F.y = mix(a.p.y, X.y, Math.sin((Math.PI / 2) * Math.min(1, w * 1.12))); } else { const w = clamp((u - cr) / (0.98 - cr), 0, 1), e = w * w * (3 - 2 * w); F.lerpVectors(X, b.p, e); F.y = mix(X.y, b.p.y, ss(0.12, 1, w)); if (far) F.y = Math.max(F.y, mix(X.y, b.p.y, ss(0.45, 1, w))); }
    const swing = ss(lift, cr, u); Q0.copy(a.q).slerp(b.q, swing * ss(0.2, 0.8, u)); if (u > lift && u < 0.95) Q0.multiply(turn(0.45 * Math.sin(Math.PI * clamp((u - lift) / (cr + 0.1 - lift), 0, 1)) * (lead ? 0.4 : 1), 0, 0)); own(F); turned(Q0); p.limb(THIGH + s * SIDE, F, V3(sd * 0.22, 1, 0.75), Q0, 0); p.fk(BALL + s * SIDE, BALL + s * SIDE);
  }
  // ---- hands: on the door's top before the hips and behind them, then to their places
  const G = [null, null] as (number[][] | null)[]; for (const s of [0, 1]) {
    const front = (s === 0) === side > 0, on = front ? 0.10 : 0.16, off = front ? 0.62 : 0.74, a = W.hand[s], b = W.lap[s], hz = bez(W.h0, W.mid, W.h1, W.cross, v1).z, D = V3(side * bar, closed ? top + (front ? 0.02 : 0.02) : top + 0.03, hz + (front ? 0.36 : -0.26)), paw = p.hands[s], f = V3(-side * 0.9, -0.12, front ? 0.35 : -0.25).normalize(), Qd = Q4(), P = V3(), Qh = Q4(), w1 = ss(on - 0.12, on + 0.04, u), w2 = ss(off, 0.97, u); if (paw) { paw.turn(f, v2.set(0, -1, 0), Qd); D.addScaledVector(f, -paw.deep * 0.85); }
    P.lerpVectors(a.p, D, w1).lerp(b.p, w2); if (w2 > 0) P.y += 0.05 * Math.sin(Math.PI * w2); Qh.copy(a.q).slerp(Qd, w1).slerp(b.q, w2); own(P); turned(Qh); const c = CLA + s * SIDE, up = UP + s * SIDE, sd = s ? -1 : 1; p.L[c].slerp(turn(0, 0, sd * 0.24), 0.7 * w1 * (1 - w2)); p.fk(c, c); p.P[up].copy(p.rest[up]).applyQuaternion(p.G[c]).add(p.P[c]); p.limb(up, P, V3(sd * 0.7, -0.25, -0.9), Qh); if (paw) { G[s] = (A.fingers[s] ?? LOOSE).map((x, i) => x.map((y, j) => mix(mix(y, DRAPE[i][j], w1), (B.fingers[s] ?? LOOSE)[i][j] ?? 0, w2))); paw.lay(G[s]!); } }
  return out;
}
