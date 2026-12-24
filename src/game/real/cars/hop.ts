// Over the door and into the seat, and out again, in about a second and a half: a step up to the door, turning along the car, both hands
// on it, the leg beside it up and over, the hips onto the door's top while the other foot still stands on its toes, that leg after it,
// and down into the seat; the way out is the same the other way round. The path is worked out in the car's own room from where they stand and where they will sit, so that hips and
// feet cross the door over its top; closed cars are stepped into, head down under the roof's edge.
import * as THREE from "three";
import type { Cockpit } from "./types";
import { BALL, CLA, FOOT, HAND, HEAD, NECK, PEL, Puppet, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, clamp, mix, ss, turn, type Q, type V } from "./puppet";
import { DRAPE, LOOSE } from "./seat";

/** A whole pose, kept: the bones' turns, the hips, and where the figure's room is in the car (its ground, its heading). */
export interface Kept { L: Q[]; hip: V; at: V; rot: number; fingers: (number[][] | null)[] }
export const keep = (p: Puppet, at: V, rot: number, to?: Kept): Kept => { const k = to ?? { L: p.L.map(Q4), hip: V3(), at: V3(), rot: 0, fingers: [null, null] }; k.L.forEach((q, i) => q.copy(p.L[i])); k.hip.copy(p.hip); k.at.copy(at); k.rot = rot; return k; };
/** What the way over the door is like, found once at its beginning. `side`: over which door (1: the left one). */
export interface Way { side: 1 | -1; mid: V; cross: number; closed: boolean; top: number; bar: number; feet: { p: V; q: Q }[]; seat: { p: V; q: Q }[]; hand: { p: V; q: Q }[]; lap: { p: V; q: Q }[]; h0: V; h1: V; z: number; /** right beside an open car: where the outer foot stands meanwhile, the hips over it, the hips on the door, the front foot inside */ step: { foot: V; by: V; on: V; inn: V } | null }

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
  let cross = 0.5; for (let i = 60; i >= 0; i--) { bez(h0, mid, h1, i / 60, v1); if (v1.x * side > bar) { cross = i / 60; break; } } let step: Way["step"] = null; if (!closed && Math.abs(h0.z - h1.z) < 1.3 && h0.x * side > bar + 0.12 && h0.x * side < 2.9) {
    const far = Math.sign(h1.x) !== side || Math.abs(h1.x - side * 0.4) > 0.5, zz = clamp(h0.z, h1.z + 0.04, h1.z + 0.24), first = side > 0 ? 1 : 0; step = { foot: V3(side * (bar + 0.25), feet[1 - first].p.y, zz - 0.02), by: V3(side * (bar + 0.245), h0.y, zz), on: V3(side * (bar + 0.06), C.door[1] + 0.135, zz), inn: V3(side * (far ? 0.42 : Math.abs(h1.x) + 0.1), seat[first].p.y + 0.02, zz + 0.46) }; }
  return { side, mid, cross: clamp(cross, 0.12, 0.85), closed, top: C.door[1], bar, feet, seat, hand, lap, h0, h1, z: 0, step };
}

/** One moment of it: `u` 0: standing as `A`, 0.5: the hips over the door, 1: sitting as `B`. Leaves the pose in `p` and tells where the figure's room is then. */
export function hop(p: Puppet, A: Kept, B: Kept, W: Way, u: number, out: { at: V; rot: number }) {
  const { side, top, bar, closed, step: ST } = W, t = u < 0.5 ? (u / 0.5) * W.cross : W.cross + ((u - 0.5) / 0.5) * (1 - W.cross), H = bez(W.h0, W.mid, W.h1, t, V3()), over = closed ? Math.max(W.h1.y + 0.06, 0.64) : top + 0.175, air = ss(0.08, 0.42, u) * ss(1, 0.62, u);
  const far = Math.abs(W.h1.x - side * 0.4) > 0.5; // (across the other seat)
  H.y = u < 0.5 ? mix(W.h0.y, over, ss(0.12, 0.5, u)) - 0.075 * Math.sin(Math.PI * clamp(u / 0.3, 0, 1)) : mix(over, W.h1.y, ss(far ? 0.6 : 0.5, 1, u));
  // (never down into the door: the hips sink only once they are past it)
  if (!closed) H.y = Math.max(H.y, mix(W.h1.y, top + 0.125, ss(bar - 0.40, bar - 0.24, H.x * side) * ss(bar + 0.42, bar + 0.2, H.x * side))); let d = (B.rot - A.rot) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (ST) { /* (over the standing foot, onto the door, along it a hand's breadth while the other leg comes, into the seat) */ const a = ss(0, 0.24, u), b = ss(0.24, 0.52, u), c = ss(0.61, 0.98, u); H.copy(W.h0).addScaledVector(v1.subVectors(ST.by, W.h0), a).addScaledVector(v1.subVectors(ST.on, ST.by), b).addScaledVector(v1.subVectors(W.h1, ST.on), c); H.y = mix(mix(W.h0.y, ST.on.y, ss(0.18, 0.42, u)), W.h1.y, ss(far ? 0.70 : 0.64, 0.98, u)) - 0.09 * ss(0.03, 0.17, u) * ss(0.33, 0.19, u); H.y = Math.max(H.y, mix(W.h1.y, top + 0.125, ss(bar - 0.38, bar - 0.24, H.x * side) * ss(bar + 0.16, bar + 0.04, H.x * side))); }
  const rot = A.rot + d * (ST ? 0.86 * ss(0.02, 0.32, u) + 0.14 * ss(0.5, 0.9, u) : ss(0.1, 0.86, u)), at = out.at.set(H.x, mix(A.at.y, B.at.y, ss(0.2, 0.7, u)), H.z); out.rot = rot; const back = Q4().setFromAxisAngle(Y, -rot), own = (v: V) => v.sub(at).applyQuaternion(back), turned = (q: Q) => q.premultiply(back);
  // ---- hips and back: rolled up while the legs go over, leaning towards the hand that holds
  const k = ss(0.3, 1, u), bend = air * (closed ? 0.46 : 0.42); for (let i = 0; i < p.n; i++) p.L[i].copy(A.L[i]).slerp(B.L[i], k); p.L[PEL].multiply(turn(closed ? bend * 0.3 : -0.30 * air, 0, 0)); p.L[S1].multiply(turn(bend * 0.35, 0, 0)); p.L[S2].multiply(turn(bend * 0.4, 0, 0)); p.L[S3].multiply(turn(bend * 0.3, 0, 0)); p.L[NECK].multiply(turn(closed ? 0.14 * air : -0.12 * air, 0, 0)); p.L[HEAD].multiply(turn(closed ? 0.12 * air : -0.1 * air, 0, 0)); own(p.hip.copy(H)); const crouch = Math.sin(Math.PI * clamp(u / (ST ? 0.40 : 0.32), 0, 1)); p.L[PEL].multiply(turn((ST ? 0.30 : 0.22) * crouch, 0, 0)); p.fk();
  // ---- legs: the one nearer the car's front goes first
  const first = (side > 0) === !ST ? 0 : 1, faced = (o: Q, q: Q, k: number) => o.setFromAxisAngle(Y, d * 0.86 * k).multiply(q); if (p.legs) for (const s of [0, 1]) {
    const lead = s === first, sd = s ? -1 : 1, lift = ST ? (lead ? 0.15 : 0.50) : lead ? 0.07 : 0.2, cr = ST ? (lead ? 0.385 : 0.68) : lead ? 0.37 : 0.53, a = W.feet[s], b = W.seat[s], hipAt = bez(W.h0, W.mid, W.h1, (cr / 0.5) * W.cross > 1 ? 1 : cr < 0.5 ? (cr / 0.5) * W.cross : W.cross + ((cr - 0.5) / 0.5) * (1 - W.cross), v1), X = V3(side * bar, closed ? 0.46 : top + 0.15, hipAt.z + (lead ? 0.42 : 0.26)), F = V3(), Q0 = Q4();
    // (right beside the car: one short step up to it; then this foot stands, and goes up onto its toes as the hips rise)
    let heel = 0; if (ST) { hipAt.copy(ST.on); X.z = ST.on.z + (lead ? 0.34 : 0.38); X.y = top + (lead ? 0.19 : 0.225); if (lead) { const w = clamp((u - cr) / 0.20, 0, 1), e = ss(0.80, 0.97, u); if (u <= lift) F.copy(a.p); else if (u < cr) { const w0 = (u - lift) / (cr - lift); bez(a.p, v2.set(side * (bar + 0.12), X.y + 0.02, ST.on.z - 0.36), X, w0 * w0 * (3 - 2 * w0), F); /* (behind the standing leg, up beside the door, over it) */ } else { F.lerpVectors(X, ST.inn, w * w * (3 - 2 * w)); F.y = mix(X.y, ST.inn.y, ss(0.1, 1, w)); F.lerp(b.p, e); F.y += 0.05 * Math.sin(Math.PI * e); } } else {
      const go = clamp((u - 0.02) / 0.13, 0, 1), up = ss(0.27, lift, u); heel = 0.95 * up; F.lerpVectors(a.p, ST.foot, go * go * (3 - 2 * go)); F.y += 0.07 * Math.sin(Math.PI * go); v2.copy(p.rest[BALL + s * SIDE]).applyQuaternion(faced(Q0, a.q, go)); F.add(v2).sub(v2.copy(p.rest[BALL + s * SIDE]).applyQuaternion(Q0.multiply(turn(heel, 0, 0)))); if (u > lift) { const w = clamp((u - lift) / (cr - lift), 0, 1), e = clamp((u - cr) / (0.95 - cr), 0, 1), from = v2.copy(F); if (u < cr) { F.lerpVectors(from, X, w * w * (3 - 2 * w)); F.y = mix(from.y, X.y, Math.sin((Math.PI / 2) * Math.min(1, w * 1.1))); } else { F.lerpVectors(X, b.p, e * e * (3 - 2 * e)); F.y = mix(X.y, b.p.y, ss(0.15, 1, e)); } } } }
    else if (u <= lift) F.copy(a.p); else if (u < cr) { const w = (u - lift) / (cr - lift); F.lerpVectors(a.p, X, w * w * (3 - 2 * w)); F.y = mix(a.p.y, X.y, Math.sin((Math.PI / 2) * Math.min(1, w * 1.12))); } else { const w = clamp((u - cr) / (0.98 - cr), 0, 1), e = w * w * (3 - 2 * w); F.lerpVectors(X, b.p, e); F.y = mix(X.y, b.p.y, ss(0.12, 1, w)); if (far) F.y = Math.max(F.y, mix(X.y, b.p.y, ss(0.45, 1, w))); }
    const swing = ss(lift, cr, u); (ST ? faced(Q0, a.q, lead ? ss(0.08, 0.34, u) : ss(0.02, 0.15, u)) : Q0.copy(a.q)).slerp(b.q, swing * ss(0.2, 0.8, u)); if (u > lift && u < 0.95) Q0.multiply(turn(0.45 * Math.sin(Math.PI * clamp((u - lift) / (cr + 0.1 - lift), 0, 1)) * (lead ? 0.4 : 1), 0, 0)); if (heel) Q0.multiply(turn(heel * ss(cr, lift, u), 0, 0)); own(F); turned(Q0); p.limb(THIGH + s * SIDE, F, V3(sd * (ST && lead ? mix(-0.75, 0.22, ss(0.30, 0.42, u)) : 0.22), 1, 0.75), Q0, 0); if (heel) p.L[BALL + s * SIDE].multiply(turn(-heel * ss(lift + 0.03, lift - 0.02, u), 0, 0)); p.fk(BALL + s * SIDE, BALL + s * SIDE);
  }
  // ---- hands: on the door's top before the hips and behind them, then to their places
  const G = [null, null] as (number[][] | null)[]; for (const s of [0, 1]) {
    const front = (s === 0) === side > 0, on = front ? 0.10 : 0.16, off = ST ? (front ? 0.66 : 0.80) : front ? 0.62 : 0.74, a = W.hand[s], b = W.lap[s], hz = ST ? ST.on.z : bez(W.h0, W.mid, W.h1, W.cross, v1).z, D = V3(side * bar, closed ? top + (front ? 0.02 : 0.02) : top + 0.03, hz + (front ? 0.36 : -0.26)), paw = p.hands[s], f = V3(-side * 0.9, -0.12, front ? 0.35 : -0.25).normalize(), Qd = Q4(), P = V3(), Qh = Q4(), w1 = ss(on - 0.12, on + 0.04, u), w2 = ss(off, 0.97, u); if (paw) { paw.turn(f, v2.set(0, -1, 0), Qd); D.addScaledVector(f, -paw.deep * 0.85); }
    P.lerpVectors(a.p, D, w1).lerp(b.p, w2); if (w2 > 0) P.y += 0.05 * Math.sin(Math.PI * w2); Qh.copy(a.q).slerp(Qd, w1).slerp(b.q, w2); own(P); turned(Qh); const c = CLA + s * SIDE, up = UP + s * SIDE, sd = s ? -1 : 1; p.L[c].slerp(turn(0, 0, sd * 0.24), 0.7 * w1 * (1 - w2)); p.fk(c, c); p.P[up].copy(p.rest[up]).applyQuaternion(p.G[c]).add(p.P[c]); p.limb(up, P, V3(sd * 0.7, -0.25, -0.9), Qh); if (paw) { G[s] = (A.fingers[s] ?? LOOSE).map((x, i) => x.map((y, j) => mix(mix(y, DRAPE[i][j], w1), (B.fingers[s] ?? LOOSE)[i][j] ?? 0, w2))); paw.lay(G[s]!); } }
  return out;
}
