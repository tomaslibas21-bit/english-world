// How the two main characters run: three gaits (jog, run, sprint) worked out from measures of real runners when they are loaded, so there
// is nothing to download and every number can be changed here (briefs/hero-moves.md has the targets, tools/real/gait.ts measures them).
// A foot comes down under a knee that is a little bent, stays where it is while the hips go over it, rises over its toes; the hips sink
// and are thrown up again; in the air the leg folds, the knee comes up, the foot reaches out and is already on its way back when it lands.
// Back, chest and arms turn against the hips, each a little later than the one before. hero-move.ts mixes the gaits by speed and sets the
// feet on the real ground.
import * as THREE from "three";
import type { Clip } from "./hero-move";

type V3 = THREE.Vector3; type P2 = [number, number][];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), RAD = Math.PI / 180, TAU = Math.PI * 2, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t, frac = (x: number) => x - Math.floor(x);
const PEL = 0, S1 = 1, S2 = 2, S3 = 3, NECK = 4, HEAD = 5, CLA = 6, UP = 7, LOW = 8, HAND = 9, THIGH = 10, CALF = 11, FOOT = 12, BALL = 13, SIDE = 8, BODY = 22, N = 60;

/** One way of running. Angles in degrees, lengths in metres. */
export interface Gait {
  /** metres a second, steps a minute, how long a foot stands (s) */ v: number; steps: number; stand: number;
  /** the trunk forward in all, of it in the back; the hips' turn to each side and how far their free side drops; the chest's turn */ lean: number; waist: number; hips: number; drop: number; chest: number;
  /** landing: the knee's bend, the ankle before the hips, the sole's tip above level; the sole when it leaves */ knee: number; ahead: number; sole: number; off: number;
  /** (worked out so that a foot comes down in one way, 8 cm and more over the ground in mid swing, onto a knee bent by 15 degrees and more, not far ahead of the hips) the leg on its way (share of the way from leaving to landing, degrees): thigh forward of upright, knee's bend, the foot against the shin (up is more) */ thigh: P2; bend: P2; foot: P2;
  /** the upper arm most forward and back; the elbow's inside angle in front and behind; how far the arm is out from the body in front and behind, the forearm turned in in front and behind; how late the forearm is (s) */ fore: number; back: number; elbow: [number, number]; out: [number, number]; turn: [number, number]; late: number; /** how much sooner the arm is foremost than in the middle of the step (s), so that it goes with the other knee */ arm: number;
  /** the shoulder blade's way forward */ blade: number; /** between the two lines the feet run on; how far out of its line the free foot goes past the other one (- inwards) */ apart: number; pass: number; /** how far the hips go over to the leg that stands (to each side) */ sway: number;
}
const MAN: Gait[] = [
  { v: 4.4, steps: 195, stand: 0.170, lean: 8.5, waist: 3, hips: 6, drop: 3, chest: 12.5, knee: 15, ahead: 0.170, sole: 9, off: 49, sway: 0.030,
    thigh: [[0.2, -14], [0.42, 14], [0.64, 43], [0.8, 36], [0.92, 30]], bend: [[0.18, 60], [0.42, 106], [0.58, 97.5], [0.78, 44.5], [0.92, 26]], foot: [[0.16, -24], [0.45, -8], [0.75, 4.5], [0.93, -1.5]],
    fore: 20, back: 31, elbow: [94, 111], out: [12, 16], turn: [16, 14], late: 0.034, arm: 0.04, blade: 5, apart: 0.150, pass: 0.008 },
  { v: 6.0, steps: 226, stand: 0.127, lean: 11.5, waist: 3.5, hips: 7.5, drop: 3, chest: 14.5, knee: 17, ahead: 0.183, sole: 4, off: 55, sway: 0.027,
    thigh: [[0.18, -15], [0.4, 20], [0.62, 53], [0.76, 47], [0.9, 36]], bend: [[0.17, 73], [0.4, 118.5], [0.56, 106], [0.77, 50], [0.92, 26]], foot: [[0.16, -26], [0.45, -9], [0.75, 1], [0.93, -6]],
    fore: 30, back: 43, elbow: [91, 110], out: [12, 16], turn: [17, 14], late: 0.034, arm: 0.032, blade: 7, apart: 0.144, pass: 0.008 },
  { v: 7.4, steps: 245, stand: 0.107, lean: 14.5, waist: 4, hips: 9, drop: 3, chest: 16, knee: 19, ahead: 0.198, sole: -2, off: 59, sway: 0.024,
    thigh: [[0.16, -14], [0.38, 28], [0.58, 65], [0.72, 64], [0.88, 44.5]], bend: [[0.18, 76], [0.4, 126], [0.56, 120], [0.77, 62], [0.92, 26]], foot: [[0.15, -26], [0.45, -7], [0.75, 0], [0.93, -10]],
    fore: 41, back: 56, elbow: [86, 107], out: [12, 15], turn: [18, 16], late: 0.034, arm: 0.027, blade: 9, apart: 0.135, pass: 0.008 },
];
const WOMAN: Gait[] = [
  { v: 4.4, steps: 200, stand: 0.158, lean: 9, waist: 2.5, hips: 5, drop: 3.2, chest: 13.5, knee: 15, ahead: 0.162, sole: 7, off: 50, sway: 0.028,
    thigh: [[0.2, -14], [0.42, 12], [0.64, 44], [0.8, 35], [0.92, 31.5]], bend: [[0.18, 58], [0.43, 100], [0.6, 91], [0.79, 40.5], [0.92, 27.5]], foot: [[0.16, -24], [0.45, -11.5], [0.75, 6.5], [0.93, -3]],
    fore: 19, back: 28, elbow: [86, 103], out: [10, 10], turn: [16, 13], late: 0.032, arm: 0.044, blade: 4, apart: 0.106, pass: -0.016 },
  { v: 6.0, steps: 234, stand: 0.117, lean: 11, waist: 3, hips: 6, drop: 3.2, chest: 16, knee: 17, ahead: 0.175, sole: 3, off: 56, sway: 0.025,
    thigh: [[0.18, -15], [0.4, 18], [0.62, 53], [0.77, 48], [0.9, 37]], bend: [[0.17, 72], [0.41, 116], [0.58, 105], [0.78, 51.5], [0.92, 27]], foot: [[0.16, -26], [0.45, -12], [0.75, 0.5], [0.93, -7.5]],
    fore: 29, back: 40, elbow: [82, 103], out: [10, 10], turn: [16, 13], late: 0.032, arm: 0.022, blade: 6, apart: 0.101, pass: -0.016 },
  { v: 7.4, steps: 253, stand: 0.099, lean: 13.5, waist: 3.5, hips: 7, drop: 3, chest: 18, knee: 19, ahead: 0.190, sole: -3, off: 60, sway: 0.022,
    thigh: [[0.16, -15], [0.38, 26], [0.58, 60.5], [0.73, 61.5], [0.88, 43]], bend: [[0.18, 76], [0.41, 124], [0.57, 118], [0.78, 59], [0.92, 26]], foot: [[0.15, -28], [0.45, -10.5], [0.75, -2.5], [0.93, -11.5]],
    fore: 39, back: 53, elbow: [79, 102], out: [10, 10], turn: [16, 14], late: 0.032, arm: 0.009, blade: 8, apart: 0.095, pass: -0.016 },
];
export const gaits = (man: boolean) => (man ? MAN : WOMAN);

/** a smooth line through these points that sets out and arrives with the slopes `d0` and `d1` */
function through(p: P2, d0: number, d1: number) {
  const n = p.length, h = p.slice(1).map((q, i) => q[0] - p[i][0]), s = h.map((w, i) => (p[i + 1][1] - p[i][1]) / w), m = new Array<number>(n).fill(0), c = new Array<number>(n).fill(0), d = new Array<number>(n).fill(0); m[0] = d0; m[n - 1] = d1; d[0] = d0;
  for (let i = 1; i < n - 1; i++) { const a = h[i], b = 2 * (h[i - 1] + h[i]), e = h[i - 1], r = 3 * (h[i] * s[i - 1] + h[i - 1] * s[i]), k = b - a * c[i - 1]; c[i] = e / k; d[i] = (r - a * d[i - 1]) / k; } for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
  return (x: number) => { let i = 0; while (i < n - 2 && x > p[i + 1][0]) i++; const w = h[i], t = clamp((x - p[i][0]) / w, 0, 1), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * w * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * w * m[i + 1]; };
}
/** the turn that lays a bone resting along `rest` (its hinge along `r0`) along `now` with its hinge along `h` */
function lay(rest: V3, now: V3, h: V3, r0 = V(1, 0, 0)) { const r = rest.clone().normalize(), rx = r0.clone().addScaledVector(r, -r0.dot(r)).normalize(), e = now.clone().normalize(), hx = h.clone().addScaledVector(e, -h.dot(e)).normalize(), A = new THREE.Matrix4().makeBasis(e, hx, e.clone().cross(hx)), B = new THREE.Matrix4().makeBasis(r, rx, r.clone().cross(rx)).transpose(); return Q().setFromRotationMatrix(A.multiply(B)); }
const about = (x: number, y: number, z: number) => Q().setFromEuler(new THREE.Euler(x, y, z, "YXZ"));

/** The parts of a foot that touch the ground, from its ankle (heel, ball) and from the ball's joint (end of the flat, tip). */
export interface Sole { heel: V3; ball: V3; flat: V3; tip: V3 }
/** Works one gait out for this body. `J`: the joints at rest; `rest`: each from the one before; `soles`: left and right. */
export function makeRun(J: V3[], rest: V3[], parents: number[], soles: Sole[], g: Gait): Clip {
  const T = 120 / g.steps, len = g.stand / T, metres = g.v * T, q = new Float32Array(N * BODY * 4), m = new Float32Array(N * 3), air = T / 2 - g.stand, up0 = (9.81 * air) / 2, l1 = rest[CALF].length(), l2 = rest[FOOT].length(), wave = (p: number, at: number) => Math.cos(TAU * (p - at)), sec = (s: number) => s / T;
  // (the hips: the side whose leg swings goes ahead, the free side hangs a little; the chest against them, later)
  const LEAD = -0.055, hipTurn = (p: number) => -g.hips * RAD * wave(p, LEAD), hipRoll = (p: number) => g.drop * RAD * wave(p, len * 0.48), chestTurn = (p: number) => g.chest * RAD * wave(p, LEAD + sec(0.050)), pel = (p: number) => about((g.lean - g.waist) * RAD - 1.2 * RAD * Math.cos(2 * TAU * (p - len * 0.4)), hipTurn(p), hipRoll(p)), side = (p: number) => g.sway * wave(p, len * 0.5);
  // ---- the left foot while it stands: its sole over the share of that time, then where the ankle is from the root
  const K = 60, sole = through([[0, g.sole], [0.10, g.sole * 0.45], [0.20, 0], [0.42, -1], [0.58, -7], [0.74, -21], [0.88, -40], [1, -g.off]], -g.sole * 6, -150), track: { a: V3; F: THREE.Quaternion; toe: number }[] = [], S = soles[0], own = Math.atan2(S.ball.x, S.ball.z), ax = V(Math.cos(own), 0, -Math.sin(own)), foot = (deg: number, yaw = 0) => Q().setFromAxisAngle(V(0, 1, 0), yaw).multiply(Q().setFromAxisAngle(ax, -deg * RAD)), toes = (deg: number) => clamp(-deg, 0, 30), pts = (F: THREE.Quaternion, toe: number) => { const b = rest[BALL].clone().applyQuaternion(F), G = F.clone().multiply(Q().setFromAxisAngle(ax, -toe * RAD)); return [S.heel.clone().applyQuaternion(F), S.ball.clone().applyQuaternion(F), S.flat.clone().applyQuaternion(G).add(b), S.tip.clone().applyQuaternion(G).add(b)]; }, low = (P: V3[]) => P.reduce((i, p, j) => (p.y < P[i].y - 1e-6 ? j : i), 0);
  { let old: V3[] | null = null; const at = V(g.apart / 2, 0, J[PEL].z + g.ahead); for (let i = 0; i <= K; i++) { const deg = sole(i / K), F = foot(deg, -own + 0.09), toe = toes(deg), P = pts(F, toe), j = low(P); if (old) { const d = old[j].clone().sub(P[j]); at.x += d.x; at.z += d.z; } at.y = -P[j].y; track.push({ a: at.clone().setZ(at.z - (g.v * g.stand * i) / K), F, toe }); old = P; } }
  // ---- how high the hips are: at the landing the knee has its bend, then they sink and are thrown up, and fly
  const hipAt = (p: number, y: number, s = 0) => rest[THIGH + s * SIDE].clone().applyQuaternion(pel(p)).add(V(J[PEL].x + side(p), y, J[PEL].z)), L0 = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(g.knee * RAD)), y0 = (() => { const h = hipAt(0, 0), a = track[0].a; return a.y + Math.sqrt(Math.max(0.01, L0 * L0 - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y; })();
  // (down as fast as they fell, up as fast as they fly off, lowest a little before the middle)
  const sink = (u: number) => { const A = (up0 * g.stand) / Math.PI; return A * (Math.sin(Math.PI * u) + 0.10 * Math.sin(TAU * u)); }, height = (p: number) => { const t = frac(p * 2) * (T / 2); return t < g.stand ? y0 - sink(t / g.stand) : y0 + up0 * (t - g.stand) - (9.81 / 2) * (t - g.stand) ** 2; };
  const angles = (p: number, a: V3) => { const h = hipAt(p, height(p)), y = h.y - a.y, z = a.z - h.z, L = clamp(Math.hypot(y, z), 0.2, (l1 + l2) * 0.9992), kn = Math.acos(clamp((L * L - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1)), th = Math.atan2(z, y) + Math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)); return [th / RAD, kn / RAD]; };
  // ---- the leg on its way: from how it left to how it lands, without a jump in place or speed
  const an = (i: number) => angles((i / K) * len, track[i].a), a0 = an(0), a1 = an(1), z0 = an(K - 1), z1 = an(K), per = (K * (1 - len)) / len, way = (pt: P2, c: number) => through([[0, z1[c]], ...pt, [1, a0[c]]], (z1[c] - z0[c]) * per * 0.8, (a1[c] - a0[c]) * per * 0.85), thigh = way(g.thigh, 0), bend = way(g.bend, 1), shin = (a: number[]) => a[0] - a[1], fl = through([[0, -g.off - shin(z1)], ...g.foot, [1, g.sole - shin(a0)]], -60, 0);
  const legAt = (p: number) => { const x = frac(p), h = hipAt(x, height(x)); if (x < len) { const f = (x / len) * K, i = Math.min(K - 1, Math.floor(f)), w = f - i, A = track[i], B = track[i + 1]; return { h, a: A.a.clone().lerp(B.a, w), F: A.F.clone().slerp(B.F, w), toe: mix(A.toe, B.toe, w) }; }
    const u = (x - len) / (1 - len), th = thigh(u) * RAD, kn = bend(u) * RAD, s = th - kn, a = V(0, h.y - l1 * Math.cos(th) - l2 * Math.cos(s), h.z + l1 * Math.sin(th) + l2 * Math.sin(s)), e = u * u * (3 - 2 * u); a.x = mix(track[K].a.x, track[0].a.x, e) + g.pass * Math.sin(Math.PI * u) ** 2; /* (the free foot goes past straight: further out one sees the folded leg's heel swing out at every step, from in front and a little beside them) */
    // (what little the plane's sums are off at both ends)
    const off = (p2: number, d: number[], b: V3) => { const g2 = hipAt(p2, height(p2)), t = d[0] * RAD, k = t - d[1] * RAD; return V(0, b.y - (g2.y - l1 * Math.cos(t) - l2 * Math.cos(k)), b.z - (g2.z + l1 * Math.sin(t) + l2 * Math.sin(k))); }; a.addScaledVector(off(len - 1e-6, z1, track[K].a), 1 - e).addScaledVector(off(0, a0, track[0].a), e);
    const deg = s / RAD + fl(u), F = foot(deg, -own + 0.09), toe = 30 * Math.max(0, 1 - u / 0.16); const lo = Math.min(...pts(F, toe).map((v) => v.y)) + a.y, need = 0.014 * Math.sin(Math.PI * clamp(u, 0, 1)) - lo; if (need > 0) a.y += need; return { h, a, F, toe }; };
  // ---- the arms: against the legs; the forearm swings on when the upper arm has turned round already
  const AT = 0.5 + LEAD + 0.02 - sec(g.arm), armAt = (p: number) => { const c = wave(p, AT), c2 = wave(p, AT + sec(g.late)), f = 0.5 + 0.5 * c, f2 = 0.5 + 0.5 * c2, th = mix(-g.back, g.fore, f) * RAD, out = mix(g.out[1], g.out[0], f) * RAD, el = (180 - mix(g.elbow[1], g.elbow[0], f2 ** 0.9)) * RAD, inn = mix(g.turn[1], g.turn[0], f2) * RAD; return { c, c2, th, out, el, inn }; };
  for (let i = 0; i < N; i++) {
    const p = i / N, G: THREE.Quaternion[] = [], set = (b: number, w: THREE.Quaternion) => { G[b] = w; const l = parents[b] < 0 ? w.clone() : G[parents[b]].clone().invert().multiply(w); l.normalize().toArray(q, (i * BODY + b) * 4); }, P = pel(p);
    m[i * 3] = side(p); m[i * 3 + 1] = height(p) - J[PEL].y; m[i * 3 + 2] = 0; set(PEL, P);
    // the back: a fifth of the turn low, a third in the middle, the rest at the chest; the head stays with the way ahead, a little late
    const y1 = hipTurn(p), y2 = chestTurn(p), r1 = hipRoll(p), r2 = -0.35 * r1, x1 = (g.lean - g.waist) * RAD, x2 = (g.lean + g.waist * 0.6) * RAD + 1.6 * RAD * Math.cos(2 * TAU * (p - len * 0.62)), b = (k: number) => about(mix(x1, x2, k), mix(y1, y2, k), mix(r1, r2, k)), hy = 0.26 * g.chest * RAD * wave(p, LEAD + sec(0.030 + 0.032)), hx = 2.5 * RAD + 1.1 * RAD * Math.cos(2 * TAU * (p - len * 0.75));
    set(S1, b(0.20)); set(S2, b(0.55)); set(S3, b(1)); set(NECK, about(mix(x2, hx, 0.45), mix(y2, hy, 0.5), r2 * 0.5)); set(HEAD, about(hx, hy, r2 * 0.15));
    for (const s of [0, 1]) {
      const o = s * SIDE, sg = s ? -1 : 1, ps = p + s * 0.5, L = legAt(ps), flip = (v: V3) => (s ? V(-v.x, v.y, v.z) : v), Fq = s ? new THREE.Quaternion(L.F.x, -L.F.y, -L.F.z, L.F.w) : L.F, h = rest[THIGH + o].clone().applyQuaternion(P).add(V(J[PEL].x + side(p), height(p), J[PEL].z)), a = flip(L.a), d = a.clone().sub(h), D = Math.min(d.length(), (l1 + l2) * 0.9992), u = d.normalize();
      // (the knee looks ahead: turned out, it left the heel hooked in behind the other thigh)
      const k = V(sg * 0.03, 0, 1); k.addScaledVector(u, -k.dot(u)).normalize(); const xx = (l1 * l1 - l2 * l2 + D * D) / (2 * D), yy = Math.sqrt(Math.max(0, l1 * l1 - xx * xx)), e1 = u.clone().multiplyScalar(xx).addScaledVector(k, yy), e2 = u.clone().multiplyScalar(D).sub(e1), hinge = k.clone().cross(u).negate(); if (hinge.x < 0) hinge.negate();
      set(THIGH + o, lay(rest[CALF + o], e1, hinge)); set(CALF + o, lay(rest[FOOT + o], e2, hinge)); set(FOOT + o, Fq); { const o2 = Math.atan2(soles[s].ball.x, soles[s].ball.z); set(BALL + o, Fq.clone().multiply(Q().setFromAxisAngle(V(Math.cos(o2), 0, -Math.sin(o2)), -L.toe * RAD))); }
      const A = armAt(ps); { const w = G[S3].clone().multiply(about(0, -sg * g.blade * RAD * (A.c > 0 ? A.c : A.c * 0.25), sg * (-3 + 1.2 * A.c) * RAD)); set(CLA + o, w); }
      const dir = V(sg * Math.sin(A.out), -Math.cos(A.out) * Math.cos(A.th), Math.cos(A.out) * Math.sin(A.th)), hx2 = V(1, 0, 0).applyAxisAngle(dir, sg * A.inn); hx2.addScaledVector(dir, -hx2.dot(dir)).normalize(); const fo = dir.clone().applyAxisAngle(hx2, -A.el);
      set(UP + o, lay(rest[LOW + o], dir, hx2)); const low2 = lay(rest[HAND + o], fo, hx2); set(LOW + o, low2); set(HAND + o, low2.clone().multiply(Q().setFromAxisAngle(hx2.clone().applyQuaternion(low2.clone().invert()).normalize(), (-2 - 13 * wave(ps, AT + sec(g.late + 0.050))) * RAD)).multiply(Q().setFromAxisAngle(rest[HAND + o].clone().normalize(), sg * (0.05 - 0.07 * A.c2)))); /* (the wrist hangs loose behind the forearm) */
    }
  }
  return { n: N, sec: T, metres, q, m, on: { l: [0, len], r: [0.5, len] } };
}
