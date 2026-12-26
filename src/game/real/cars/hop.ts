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
export interface Way { side: 1 | -1; mid: V; cross: number; closed: boolean; hinge: Cockpit["hinge"]; top: number; bar: number; feet: { p: V; q: Q }[]; seat: { p: V; q: Q }[]; hand: { p: V; q: Q }[]; lap: { p: V; q: Q }[]; h0: V; h1: V; z: number; /** right beside the car: where the outer foot stands meanwhile, the hips over it, the hips on the door, the front foot inside */ step: { foot: V; by: V; on: V; inn: V } | null }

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
  let cross = 0.5; for (let i = 60; i >= 0; i--) { bez(h0, mid, h1, i / 60, v1); if (v1.x * side > bar) { cross = i / 60; break; } } let step: Way["step"] = null; if (Math.abs(h0.z - h1.z) < 1.3 && h0.x * side > bar + 0.12 && h0.x * side < 2.9) {
    const far = Math.sign(h1.x) !== side || Math.abs(h1.x - side * 0.4) > 0.5, zz = clamp(h0.z, h1.z + 0.04, h1.z + 0.24), first = side > 0 ? 1 : 0; step = { foot: V3(side * (bar + 0.25), feet[1 - first].p.y, zz - 0.02), by: V3(side * (bar + 0.245), h0.y, zz), on: closed ? V3(side * (bar - 0.16), h1.y + 0.10, zz) : V3(side * (bar + 0.06), C.door[1] + 0.15, zz), inn: V3(side * (far ? 0.42 : Math.abs(h1.x) + 0.1), seat[first].p.y + 0.02, zz + 0.46) }; }
  if (step && closed && C.hinge) {
    // Stay behind the swing of the door. Step in only when the door is wide open.
    const z = h1.z + 0.015;
    step.by.set(side * (bar + 0.32), h0.y, z - 0.18);
    step.on.set(side * (bar - 0.12), h1.y + 0.025, z);
    step.foot.set(step.by.x, step.foot.y, z - 0.045);
    step.inn.set(side * (bar - 0.145), seat[side > 0 ? 1 : 0].p.y + 0.025, z + 0.36);
  }
  return { side, mid, cross: clamp(cross, 0.12, 0.85), closed, hinge: C.hinge, top: C.door[1], bar, feet, seat, hand, lap, h0, h1, z: 0, step };
}

/** Share the angle with the door itself. On the way out the same path runs backwards. */
export const openDoor = (u: number) => ss(0.06, 0.30, u) * ss(0.99, 0.82, u);

/** One moment of it: `u` 0: standing as `A`, 0.5: the hips over the door, 1: sitting as `B`. Leaves the pose in `p` and tells where the figure's room is then. */
export function hop(p: Puppet, A: Kept, B: Kept, W: Way, u: number, out: { at: V; rot: number }) {
  const { side, top, bar, closed, step: ST } = W, t = u < 0.5 ? (u / 0.5) * W.cross : W.cross + ((u - 0.5) / 0.5) * (1 - W.cross), H = bez(W.h0, W.mid, W.h1, t, V3()), over = closed ? Math.max(W.h1.y + 0.06, 0.64) : top + 0.175, air = ss(0.08, 0.42, u) * ss(1, 0.62, u);
  const far = Math.abs(W.h1.x - side * 0.4) > 0.5; // (across the other seat)
  H.y = u < 0.5 ? mix(W.h0.y, over, ss(0.12, 0.5, u)) - 0.075 * Math.sin(Math.PI * clamp(u / 0.3, 0, 1)) : mix(over, W.h1.y, ss(far ? 0.6 : 0.5, 1, u));
  // (never down into the door: the hips sink only once they are past it)
  if (!closed) H.y = Math.max(H.y, mix(W.h1.y, top + 0.125, ss(bar - 0.40, bar - 0.24, H.x * side) * ss(bar + 0.42, bar + 0.2, H.x * side))); let d = (B.rot - A.rot) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (ST && !closed) { /* (over the standing foot, onto the door, along it a hand's breadth while the other leg comes, into the seat) */ const a = ss(0, 0.24, u), b = ss(0.24, 0.52, u), c = ss(0.50, 0.72, u); /* (sideways first, the hands carry; then down) */ H.copy(W.h0).addScaledVector(v1.subVectors(ST.by, W.h0), a).addScaledVector(v1.subVectors(ST.on, ST.by), b).addScaledVector(v1.subVectors(W.h1, ST.on), c); H.y = mix(mix(W.h0.y, ST.on.y, ss(0.18, 0.42, u)), W.h1.y, ss(far ? 0.64 : 0.62, 0.98, u)) - 0.09 * ss(0.03, 0.17, u) * ss(0.33, 0.19, u); if (!closed) H.y = Math.max(H.y, mix(W.h1.y, top + 0.125, ss(bar - 0.38, bar - 0.24, H.x * side) * ss(bar + 0.16, bar + 0.04, H.x * side))); }
  if (ST && closed) {
    const back = v1.copy(W.h0);
    back.z = Math.min(back.z, W.h1.z - 0.72);
    H.lerpVectors(W.h0, back, ss(0, 0.14, u)).lerp(ST.by, ss(0.18, 0.42, u))
      .lerp(ST.on, ss(0.36, 0.64, u)).lerp(W.h1, ss(0.60, 0.94, u));
    H.y = mix(W.h0.y, ST.on.y, ss(0.24, 0.47, u)) - 0.065 * ss(0.04, 0.18, u) * ss(0.39, 0.20, u);
    H.y = mix(H.y, W.h1.y, ss(0.45, 0.69, u)) - 0.016 * ss(0.78, 0.9, u) * ss(1, 0.94, u);
  }
  /* (the seat gives by three centimetres and comes back) */ if (ST && !closed) H.y += 0.073 * ss(0.18, 0.27, u) * ss(0.42, 0.32, u) - 0.03 * Math.sin(Math.PI * clamp((u - 0.86) / 0.14, 0, 1)) ** 2;
  const rot = A.rot + d * (ST && closed ? ss(0.08, 0.54, u) : ST ? 0.86 * ss(0.02, 0.32, u) + 0.14 * ss(0.5, 0.9, u) : ss(0.1, 0.86, u)), at = out.at.set(H.x, mix(A.at.y, B.at.y, ss(0.2, 0.7, u)), H.z); out.rot = rot; const back = Q4().setFromAxisAngle(Y, -rot), own = (v: V) => v.sub(at).applyQuaternion(back), turned = (q: Q) => q.premultiply(back);
  // ---- hips and back: rolled up while the legs go over, leaning towards the hand that holds
  // Duck towards the middle of the cabin. Bending only forwards puts
  // the head into the sloping post at the front of the side window.
  const tuck = closed && ST ? side * ss(1.02, 0.73, W.h1.y) * ss(0.27, 0.53, u) * ss(0.94, 0.71, u) : 0;
  const k = ss(0.3, 1, u), /* (onto the door and over it: the back comes 25 degrees forward over the hands and goes back only in the seat) */ bow = closed ? 0 : 0.26 * ss(0.22, 0.40, u) * ss(0.92, 0.66, u), bend = closed ? (0.49 - 0.225 * Math.abs(tuck)) * ss(0.16, 0.44, u) * ss(0.975, 0.79, u) : air * 0.42 + bow; for (let i = 0; i < p.n; i++) p.L[i].copy(A.L[i]).slerp(B.L[i], k); p.L[PEL].multiply(turn(closed ? bend * 0.3 : -0.30 * air + bow * 0.9, 0, tuck * 0.15)); p.L[S1].multiply(turn(bend * 0.35, 0, tuck * 0.24)); p.L[S2].multiply(turn(bend * 0.4, 0, tuck * 0.18)); p.L[S3].multiply(turn(bend * 0.3, 0, 0)); p.L[NECK].multiply(turn(closed ? 0.14 * air : -0.12 * air, 0, 0)); p.L[HEAD].multiply(turn(closed ? 0.12 * air : -0.1 * air, 0, 0)); own(p.hip.copy(H)); const crouch = Math.sin(Math.PI * clamp(u / (ST ? 0.40 : 0.32), 0, 1)); p.L[PEL].multiply(turn((ST ? 0.30 : 0.22) * crouch, 0, 0)); p.fk();
  // ---- legs: the one nearer the car's front goes first
  const first = (side > 0) === !ST ? 0 : 1, faced = (o: Q, q: Q, k: number) => o.setFromAxisAngle(Y, d * 0.86 * k).multiply(q); if (p.legs) for (const s of [0, 1]) {
    const lead = s === first, sd = s ? -1 : 1, lift = ST ? (lead ? 0.15 : closed ? 0.47 : 0.435) : lead ? 0.07 : 0.2, cr = ST ? (lead ? 0.385 : 0.70) : lead ? 0.37 : 0.53, a = W.feet[s], b = W.seat[s], hipAt = bez(W.h0, W.mid, W.h1, (cr / 0.5) * W.cross > 1 ? 1 : cr < 0.5 ? (cr / 0.5) * W.cross : W.cross + ((cr - 0.5) / 0.5) * (1 - W.cross), v1), X = V3(side * bar, closed ? 0.46 : top + 0.15, hipAt.z + (lead ? 0.42 : 0.26)), F = V3(), Q0 = Q4();
    // (right beside the car: one short step up to it; then this foot stands, and goes up onto its toes as the hips rise)
    let heel = 0;
    if (ST && closed) {
      // The leading foot passes below the wheel. The outside heel stays planted until the hips are supported.
      const move = ss(0.12, 0.39, u), start = lead ? 0.24 : 0.56, end = lead ? 0.52 : 0.79;
      const through = ss(start, end, u), to = ss(end - 0.025, lead ? 0.91 : 0.965, u);
      F.lerpVectors(a.p, ST.foot, move);
      F.z -= 0.42 * ss(0, 0.16, u) * (1 - move);
      F.y += 0.07 * Math.sin(Math.PI * move);
      X.set(side * (bar - (lead ? 0.16 : 0.08)), ST.inn.y, ST.inn.z - (lead ? 0 : 0.11));
      F.lerp(X, through);
      F.y += 0.14 * Math.sin(Math.PI * through);
      F.lerp(b.p, to);
      if (lead) F.z += 0.052 * ss(0.63, 0.82, u) * ss(0.98, 0.89, u);
    } else if (ST) {
      X.z = ST.on.z + (lead ? 0.20 : 0.25);
      X.y = top + (lead ? 0.17 : 0.205);
      if (lead) {
        const rise = ss(lift, cr, u), inwards = ss(cr, 0.53, u);
        F.lerpVectors(a.p, X, rise); F.x += side * 0.105 * ss(lift, 0.29, u) * ss(cr, 0.31, u);
        F.y = mix(a.p.y, X.y, ss(lift, cr - 0.069, u));
        F.x -= side * 0.34 * inwards;
        F.y = mix(F.y, ST.inn.y, ss(0.46, 0.665, u));
        F.z -= 0.09 * ss(0.44, 0.62, u);
        F.lerp(b.p, ss(0.77, 0.975, u));
      } else {
        const go = ss(0.02, 0.15, u);
        heel = 0.86 * ss(0.27, lift, u);
        F.lerpVectors(a.p, ST.foot, go);
        F.y += 0.07 * Math.sin(Math.PI * go);
        v2.copy(p.rest[BALL + s * SIDE]).applyQuaternion(faced(Q0, a.q, go));
        F.add(v2).sub(v2.copy(p.rest[BALL + s * SIDE]).applyQuaternion(Q0.multiply(turn(heel, 0, 0))));
        const y = F.y;
        F.lerp(X, ss(0.52, 0.69, u));
        F.y = mix(y, X.y, ss(lift, 0.63, u));
        F.x -= side * 0.20 * ss(0.68, 0.775, u);
        F.y = mix(F.y, b.p.y, ss(0.745, 0.93, u));
        F.lerp(b.p, ss(0.845, 0.98, u));
      }
    }
    else if (u <= lift) F.copy(a.p); else if (u < cr) { const w = (u - lift) / (cr - lift); F.lerpVectors(a.p, X, w * w * (3 - 2 * w)); F.y = mix(a.p.y, X.y, Math.sin((Math.PI / 2) * Math.min(1, w * 1.12))); } else { const w = clamp((u - cr) / (0.98 - cr), 0, 1), e = w * w * (3 - 2 * w); F.lerpVectors(X, b.p, e); F.y = mix(X.y, b.p.y, ss(0.12, 1, w)); if (far) F.y = Math.max(F.y, mix(X.y, b.p.y, ss(0.45, 1, w))); }
    const swing = ss(lift, cr, u); (ST ? faced(Q0, a.q, lead ? ss(0.08, 0.34, u) : ss(0.02, 0.15, u)) : Q0.copy(a.q)).slerp(b.q, swing * ss(0.2, 0.8, u)); if (u > lift && u < 0.95) Q0.multiply(turn((ST ? 0.12 : 0.45) * Math.sin(Math.PI * clamp((u - lift) / (cr + 0.1 - lift), 0, 1)) * (lead ? 0.4 : 1), 0, 0)); if (heel) Q0.multiply(turn(heel * ss(cr, lift, u), 0, 0)); own(F); turned(Q0); const knee = V3(sd * 0.22, 1, 0.75);
    if (ST) {
      // Hold the bent knee beside the column until the foot can go forward under the rim.
      const bend = ss(lead ? 0.18 : 0.44, lead ? 0.33 : 0.58, u) * ss(0.94, 0.78, u);
      if (closed) {
        knee.lerp(v2.set(side * (lead ? 0.9 : 0.75), 0.45, 1), bend);
        if (!far) knee.x -= sd * (lead ? -0.44 : -0.085) * ss(0.80, 0.885, u) * ss(0.98, 0.90, u);
      }
      else {
        const across = lead ? ss(0.32, 0.53, u) : ss(0.57, 0.76, u);
        if (lead) knee.x += side * 1.12 * ss(0.13, 0.26, u) * ss(0.43, 0.34, u);
        knee.lerp(v2.set(-side * (lead ? 0.95 : 0.10), 0.84, 0.55), bend * across);
        if (!lead) knee.x += side * 0.36 * ss(0.52, 0.61, u) * ss(0.79, 0.68, u);
        knee.x += sd * (lead ? 0.73 : mix(0.22, 0.135, ss(0.84, 0.92, p.legLen))) * ss(0.82, 0.89, u) * ss(0.98, 0.93, u);
        knee.z -= 0.26 * ss(0.80, 0.88, u) * ss(0.99, 0.92, u);
      }
    }
    p.limb(THIGH + s * SIDE, F, knee, Q0, 0); if (heel) p.L[BALL + s * SIDE].multiply(turn(-heel * ss(lift + 0.03, lift - 0.02, u), 0, 0)); p.fk(BALL + s * SIDE, BALL + s * SIDE);
  }
  // ---- hands: on the door's top before the hips and behind them, then to their places
  const G = [null, null] as (number[][] | null)[]; for (const s of [0, 1]) {
    const front = (s === 0) === side > 0, on = closed ? (front ? 0.265 : 0.32) : front ? 0.10 : 0.16, off = ST ? (closed ? (front ? 0.80 : 0.37) : (front ? 0.64 : 0.60)) : front ? 0.62 : 0.74, a = W.hand[s], b = W.lap[s], hz = ST && !closed ? ST.on.z : bez(W.h0, W.mid, W.h1, W.cross, v1).z, D = V3(side * bar, closed ? top + (front ? 0.02 : 0.02) : top + 0.03, hz + (front ? 0.36 : -0.26)), paw = p.hands[s], f = V3(-side * 0.9, -0.12, front ? 0.35 : -0.25).normalize(), Qd = Q4(), P = V3(), Qh = Q4(), w1 = ss(on - 0.12, on + 0.04, u), w2 = ss(off, 0.97, u); if (closed && W.hinge && ST) {
      if (front) {
        const [x, , z] = W.hinge, a = openDoor(u) * 1.12;
        const along = Math.max(0.27, z - W.h1.z - 0.16) * (1 - 0.42 * ss(0.32, 0.65, u));
        // Follow the pull on the inside of the swinging door.
        D.set(side * (x + along * Math.sin(a) - 0.15 * Math.cos(a)), top - 0.105, z - along * Math.cos(a) - 0.15 * Math.sin(a));
        f.set(side * Math.cos(a), -0.25, Math.sin(a)).normalize();
      } else {
        D.set(side * (bar - 0.18), W.h1.y + 0.12, W.h1.z + 0.23);
        f.set(-side, -0.25, 0.2).normalize();
      }
    }
    if (paw) { paw.turn(f, v2.set(0, -1, 0), Qd); D.addScaledVector(f, -paw.deep * 0.85); }
    P.lerpVectors(a.p, D, w1).lerp(b.p, w2); if (closed && ST && u < 0.32) {
      // The trailing edge has to pass in front of the elbow before the hand goes inside.
      P.z -= (front ? 0.53 : 0.19) * ss(0.02, 0.13, u) * ss(0.31, 0.205, u);
    }
    if (w2 > 0) {
      const arc = Math.sin(Math.PI * w2);
      P.y += (closed ? 0.135 : 0.125) * arc;
      if (!closed && front) P.x -= side * 0.11 * arc;
      if (closed && !front) {
        // Lift the inside forearm over the wheel as the legs go in.
        const cab = ss(0.65, 1, W.h1.y);
        P.x -= side * 0.21 * arc;
        P.y += (0.08 + 0.21 * cab) * arc;
        P.z -= (0.08 + 0.14 * cab) * arc;
      }
    } Qh.copy(a.q).slerp(Qd, w1).slerp(b.q, w2); own(P); turned(Qh); const c = CLA + s * SIDE, up = UP + s * SIDE, sd = s ? -1 : 1; p.L[c].slerp(turn(0, 0, sd * 0.24), 0.7 * w1 * (1 - w2)); p.fk(c, c); p.P[up].copy(p.rest[up]).applyQuaternion(p.G[c]).add(p.P[c]); const pole = closed && !front ? V3(-side * 0.8, -0.85, 0.08) : V3(sd * (closed ? 0.35 : 0.7), -0.25, -0.9);
    pole.lerp(v2.set(sd * 0.62 * clamp((bar - W.h1.x - 0.32) * 7, 0.24, 1), -1, -0.28), ss(closed ? 0.78 : 0.68, 0.945, u));
    if (!closed && front) pole.x -= side * 0.52 * ss(0.64, 0.85, u) * ss(0.98, 0.93, u);
    p.limb(up, P, pole, Qh); if (paw) { G[s] = (A.fingers[s] ?? LOOSE).map((x, i) => x.map((y, j) => mix(mix(y, DRAPE[i][j], w1), (B.fingers[s] ?? LOOSE)[i][j] ?? 0, w2))); paw.lay(G[s]!); } }
  return out;
}
