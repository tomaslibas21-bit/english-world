// A match of billiards in the pool hall: the balls roll on the room's own table, the learner and Tina walk round it, bend
// down behind the cue ball with a hand on the cloth and the cue sliding over it, and wait with the cue beside them. The game
// (billiards/mode.ts) says whose turn it is, where they aim and how the balls run; here it is only shown. The things: billiards-things.ts.
import * as THREE from "three";
import { SHOT_VIEW, type BilliardsView } from "../../billiards/mode";
import { aimGuide, FOOT as SPOT, HALF_LENGTH as B, HALF_WIDTH as A, HEAD as START, RADIUS as R, type Ball } from "../../billiards/physics";
import { rack } from "../../billiards/rules";
import { FELT_Y as Y, TINA_HOME } from "../../billiards/table";
import { isCast, makeNpc, type Npc } from "../cast";
import { breath, warm } from "../rooms/room";
import { CALF, FOOT, HAND, HEAD, LOW, NECK, PEL, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, clamp, frame, mix, near, ss, turn, type Puppet, type Q, type V } from "../cars/puppet";
import { Balls, CUE, CUE_LOOKS, Marks, RAIL, REST, WIDE, makeChalk, makeCue, makeRest, makeShade, calmFloor, pockets, shadeOnTable, type Shade } from "./billiards-things";
import { Actor3, Me, turnBy, walkOf, type Figure, type Grip } from "./figure";
import { HandAt, type Pose } from "./hands";
import { FELT, TABLE_EYE, TABLE_NOW } from "./marks";
import { contact } from "./small";
import { Things } from "./things";
import type { Frame, Lens, Scene, Stage } from "./types";

const TINA = "tina", X1 = V3(1, 0, 0), Y1 = V3(0, 1, 0), Z1 = V3(0, 0, 1), va = V3(), vb = V3(), vc = V3(), qa = Q4(), qb = Q4(), TX = A + WIDE, TZ = B + WIDE;
/** How far they keep from the table as they go round it, and where one waits while the other plays (never between the camera and the table). */
const SIDEWAYS = 0.18, ROUND = 0.34, SPOTS: Record<"me" | "tina", [number, number][]> = { me: [[-1.24, 0.12], [-1.24, -0.62], [1.24, -0.2]], tina: [[0.86, -1.34], [1.26, -0.72], [-0.7, -1.76], [-1.26, -0.8]] };
/** Where the way from the ball at `x, z` going back along `dx, dz` leaves the table (and `more` round it). */
const edge = (x: number, z: number, dx: number, dz: number, more = 0) => Math.min(Math.abs(dx) > 1e-6 ? ((A + more) * Math.sign(dx) - x) / dx : 99, Math.abs(dz) > 1e-6 ? ((B + more) * Math.sign(dz) - z) / dz : 99);

/** The way round the table from a to b: over its corners, the shorter way, or the other one if somebody stands in it. */
function wayRound(ax: number, az: number, bx: number, bz: number, them: { x: number; z: number } | null): [number, number][] {
  const w = TX + ROUND, h = TZ + ROUND, C: [number, number][] = [[w, h], [w, -h], [-w, -h], [-w, h]], L = [2 * h, 2 * w, 2 * h, 2 * w], at = (x: number, z: number): number => { const k = Math.max(Math.abs(x) / w, Math.abs(z) / h, 1e-6), X = x / k, Z = z / k; if (Math.abs(X - w) < 1e-6) return h - Z; if (Math.abs(Z + h) < 1e-6) return L[0] + (w - X); if (Math.abs(X + w) < 1e-6) return L[0] + L[1] + (Z + h); return L[0] + L[1] + L[2] + (X + w); }, all = 4 * (w + h), a = at(ax, az), b = at(bx, bz), cs = [0, L[0], L[0] + L[1], L[0] + L[1] + L[2]], go = (sd: 1 | -1) => { const d = (((b - a) * sd) % all + all) % all, on = cs.map((c, i) => [(((c - a) * sd) % all + all) % all, i] as const).filter(([q]) => q > 0.02 && q < d - 0.02).sort((p, q) => p[0] - q[0]).map(([, i]) => C[i]); return { d, on }; };
  const p = go(1), q = go(-1), stood = (way: typeof p) => { if (!them) return false; let [x, z] = [ax, az]; for (const [u, v] of [...way.on, [bx, bz] as [number, number]]) { const dx = u - x, dz = v - z, l = dx * dx + dz * dz, t = l ? clamp(((them.x - x) * dx + (them.z - z) * dz) / l, 0, 1) : 0; if (Math.hypot(x + dx * t - them.x, z + dz * t - them.z) < 0.42) return true; [x, z] = [u, v]; } return false; }, [s, l] = p.d <= q.d ? [p, q] : [q, p], best = stood(s) && !stood(l) && l.d < s.d + 2.2 ? l : s; return [...best.on, [bx, bz]];
}

/** The hand a cue slides over: its heel and its fingertips lie on the cloth, the knuckles stand up, the thumb lies against the first finger; the cue
 *  runs in the notch between the two. `high`: how far over the cloth the cue then is. `flat`: on the rail, the whole hand lower. */
function bridge(f: Figure, s: 0 | 1, flat = false): { grip: Grip; high: number; tilt: number } {
  const w = f.paw(s), tilt = flat ? 0.07 : 0.17, wrist = flat ? 0.017 : 0.023, ix = w.fingers[1].j[0].clone().sub(w.wrist), c = ix.clone().addScaledVector(w.along, -0.012).addScaledVector(w.thumb, w.round + 0.0085).addScaledVector(w.palm, flat ? -0.0085 : -0.0105), up = (p: V) => p.dot(w.along) * Math.sin(tilt) - p.dot(w.palm) * Math.cos(tilt) + wrist, deg: number[][] = [[-16, 14, -10, -14]], ch: V[] = [];
  for (let i = 1; i < 5; i++) { const more = w.fingers[i].j.length > 2; let best = 9, at = 0; for (let a = -30; a <= 60; a += 1) { const g = more ? (flat ? [a, 14, 8] : [a, 26, 14]) : [a, flat ? 20 : 34]; w.set(i, g); w.chain(i, ch); const h = Math.abs(up(ch[ch.length - 1]) - w.round * 0.45); if (h < best) { best = h; at = a; } } deg.push(more ? (flat ? [at, 14, 8] : [at, 26, 14]) : [at, flat ? 20 : 34]); }
  return { grip: { deg, c, hold: frame(Q4(), w.thumb, w.palm).invert(), spread: 7 }, high: up(c), tilt };
}

/** How the back lies over the table: how far hips, waist, ribs and shoulders are turned about the spine (the right shoulder up, so the elbow hangs from it and doesn't stick up beside the head), how high the neck is over the cue. */
const BB = [-0.62, -0.80, -1.0, -1.2, 0.150];
interface Line { x: number; z: number; a: number }
/** One of the two at the table, with their cue. */
class Player {
  /** a shot out of reach: they fetch the rest as they set off and carry it upright in the left hand, whole all the time */ fetch = false; private restAt = V3(); private restDir = V3(0, 1, 0); private had = false; /** which leg carries them while they look on (-1 right, 1 left), and for how long still */ private leg = 0; private legTo = 1; private legFor = 2; private stands = 0; private swing = 0;
  readonly L: HandAt; /** how far they are bent down over the cue (0: standing) */ u = 0; down = false; /** the shot they are at */ line: Line | null = null; pull = 0.05; chalk = 0; private hold: Grip; private easy?: Grip; private br: ReturnType<typeof bridge>; private brs: ReturnType<typeof bridge>[]; /** how far behind the tip the back hand holds the cue, so that the forearm hangs straight down at the moment it hits */ private hang = 0; /** what the eyes follow after the shot (from where they lie over the cue): sideways, down */ eyes: V | null = null; private gaze = { yaw: 0, down: 0, k: 0 }; private stick: Grip; private fine: Grip; b = 0.23; private m = 0.07; private s = 1.12; private g = 0.94; long = false; private hy = 0; private fresh = true; private fall = { th: 1.05, dz: 0.45 }; private neckY = 0; readonly tip = V3(); readonly dir = V3(); private t = Math.random() * 9; private way: [number, number][] = []; speed = 0; private rot = 0; /** their own way of walking (the cast has one) */ private own: Actor3 | null; readonly low: number; private L0: Q[] = []; private hip0 = V3(); private aim = V3(); stroke = 0; lift = 0; private fore = 0;
  constructor(readonly fig: Me | Actor3, readonly cue: THREE.Object3D, readonly cube: THREE.Object3D, readonly rest: THREE.Object3D) {
    this.own = fig instanceof Actor3 ? fig : null; this.L = new HandAt(fig, 0); this.hold = fig.grip(1, 0.0138, { deep: 1.0, slant: 0.12 }); this.stick = fig.grip(0, 0.0115, { deep: 1.0, slant: 0.2, thumb: "along" }); this.fine = fig.grip(0, 0.0118, { deep: 1.22, slant: 0.05, thumb: "round" }); this.brs = [bridge(fig, 0), bridge(fig, 0, true)]; this.br = this.brs[0]; this.low = fig.p.J[FOOT].y; fig.p.J.forEach(() => this.L0.push(Q4())); fig.body = (p, dt) => this.pose(p, dt);
  }
  get root() { return this.fig.root; }
  get at() { return this.root.position; }
  // ---- walking
  put(x: number, z: number, rot: number) { this.way = []; this.speed = 0; this.rot = rot; this.root.position.set(x, 0, z); this.root.rotation.y = rot; this.own?.put(x, z, rot); }
  go(x: number, z: number, them: Player | null) { const end = this.goal; if (Math.hypot(end[0] - x, end[1] - z) < 0.03) return; this.way = wayRound(this.at.x, this.at.z, x, z, them ? { x: them.goal[0], z: them.goal[1] } : null); if (this.own) { this.own.put(this.at.x, this.at.z, this.root.rotation.y); for (const [a, b] of this.way) this.own.go(a, b); } }
  get goal(): [number, number] { const l = this.way[this.way.length - 1]; return this.walking && l ? l : [this.at.x, this.at.z]; }
  get walking() { return this.own ? this.own.walking : this.way.length > 0; }
  get left() { if (this.own) return this.own.left; let d = 0, x = this.at.x, z = this.at.z; for (const [a, b] of this.way) { d += Math.hypot(a - x, b - z); x = a; z = b; } return d; }
  /** The learner's steps (the cast's are figure.ts's): first they turn, then they go where they look, round the table's corners in a bend; only the last hand's breadths go straight to the place. */
  private walk(dt: number, face: number, pace: number) {
    const r = this.root, W = this.way, off = (q: [number, number]) => Math.hypot(q[0] - r.position.x, q[1] - r.position.z); while (W.length > 1 && off(W[0]) < 0.34) W.shift(); const to = W[0], d = to ? off(to) : 0, last = W.length < 2, dir = to ? Math.atan2(to[0] - r.position.x, to[1] - r.position.z) : face, wrong = Math.abs(turnBy(r.rotation.y, dir));
    this.speed = near(this.speed, to ? Math.min(pace, 0.3 + this.left * 2.6) * (d > 0.4 ? ss(1.2, 0.4, wrong) : 1) : 0, dt, to ? 5 : 10); const v0 = clamp(turnBy(r.rotation.y, to && last ? dir + turnBy(dir, face) * ss(0.65, 0.12, d) : dir) * 7, -3.9, 3.9), v = (this.turning = near(this.turning, v0, dt, 16)); r.rotation.y += v * dt; if (!to) { this.speed = Math.min(this.speed, 0.4); return v; }
    const step = this.speed * dt; if (d <= step + 1e-3) { r.position.x = to[0]; r.position.z = to[1]; W.shift(); } else { const m = r.rotation.y + turnBy(r.rotation.y, dir) * mix(0.4, 1, last ? ss(0.6, 0.2, d) : 0); r.position.x += Math.sin(m) * step; r.position.z += Math.cos(m) * step; } return v;
  }
  private turning = 0; /** how far they are bent over the cue, 0 to 1 (getting up the hand leaves the cloth first, then the back comes) */ private top = 1; private get bent() { return ss(0, this.top, this.u); }

  /** Where they have to stand for a shot, how far back the hand lies, whether they need the rest. */
  plan(l: Line, balls: readonly Ball[], dt: number, set: boolean) {
    const p = this.fig.p, dx = -Math.sin(l.a), dz = -Math.cos(l.a), sE = edge(l.x, l.z, dx, dz), k = set ? 1 : 1 - Math.exp(-dt * 7), arm = p.armLen + 0.05, out = (() => { let lo = 0, hi = 4; for (let i = 0; i < 18; i++) { const q = (lo + hi) / 2, x = l.x + dx * q - dz * SIDEWAYS, z = l.z + dz * q + dx * SIDEWAYS; if (Math.abs(x) > TX + 0.16 || Math.abs(z) > TZ + 0.16) hi = q; else lo = q; } return hi; })();
    const free = (b: number) => { const x = l.x + dx * b, z = l.z + dz * b; let d = 9; for (const q of balls) if (q.id && !q.pocket) d = Math.min(d, Math.hypot(q.x - x + dz * 0.03, q.z - z - dx * 0.03)); return d; }, S = Math.max(0.77 + this.fall.dz, out), need = S - this.fall.dz - 0.055 - Math.sqrt(Math.max(0.05, arm * arm - 0.06)); const long = this.long || this.fetch ? need > 0.40 : need > 0.46; this.long = long; this.fetch = long;
    /* (the hand lies a span behind the ball: on the cloth where there is room for it, else on the rail) */ const rail = !long && need < sE - 0.036 ? sE < 0.20 : !long && need < sE + 0.16; let b = long ? 0.26 : rail ? clamp(Math.max(sE + 0.088, need), 0.13, 0.34) : clamp(Math.max(Math.min(0.23, sE - 0.037), need), 0.15, 0.42); if (!rail && free(b) < 0.085) { let best = free(b); for (const q of [0.20, 0.25, 0.27, 0.18, 0.15, 0.30, 0.33, 0.36, 0.40]) if (q >= need - 0.03 && free(q) > best + 0.004) { best = free(q); b = q; if (best > 0.09) break; } }
    // (how steep the cue is: over the hand, clear of the rail and of balls that lie behind)
    const base = b > sE - 0.035 ? RAIL : 0, hy = base ? R * 1.38 : R; if (!this.down || this.u < 0.5) this.br = this.brs[base ? 1 : 0]; let m = ((long ? REST.y : this.br.high) + base - hy) / b; if (sE < S) m = Math.max(m, (RAIL + 0.017 - hy) / Math.max(0.05, sE + 0.045)); for (const q of balls) { if (!q.id || q.pocket) continue; const s = (q.x - l.x) * dx + (q.z - l.z) * dz, t = Math.abs((q.x - l.x) * dz - (q.z - l.z) * dx); if (s > R * 2 && s < CUE && t < R + 0.012) m = Math.max(m, (2 * R + 0.011 - hy) / s); } m = clamp(m, 0.05, 0.34);
    this.b = mix(this.b, b, k); this.m = mix(this.m, m, k); this.hy = mix(this.hy, hy, k); this.s = set ? S : mix(this.s, S, k); this.g = mix(this.g, long ? clamp(this.s - 0.46, 0.94, 1.38) : (this.hang || clamp(0.98 + (this.s - 1.08) * 0.7, 0.9, 1.25)), k); this.base = base;
    /* (they stand to the left of the line: the cue passes their right hip) */ return { x: l.x + dx * this.s - dz * SIDEWAYS, z: l.z + dz * this.s + dx * SIDEWAYS, rot: l.a };
  }
  private base = 0; private ch: V[] = [];

  // ---- the body: hips back, the back nearly level, the chin over the cue, the left foot ahead
  private pose(p: Puppet, dt: number) {
    this.t += dt; const k = this.bent; if (k <= 0.001) { this.fig.lean = this.fig.side = this.fig.twist = 0; if (this.own) this.shift(p, dt); return; } for (let i = 0; i < 22; i++) this.L0[i].copy(p.L[i]); this.hip0.copy(p.hip); p.fk(); const f0 = [0, 1].map((s) => p.P[FOOT + s * SIDE].clone()), q0 = [0, 1].map((s) => p.G[FOOT + s * SIDE].clone()), leg = p.legLen, low = this.low, long = this.long, hipY = low + leg * (long ? 0.975 : 0.962), cueAt = (s: number) => Y + this.hy + this.m * s, neckY = long ? cueAt(this.s - 0.42) + 0.40 : cueAt(this.s - this.fall.dz) + BB[4] + clamp((this.m - 0.1) * 0.9, 0, 0.13), th0 = 1.5;
    const beta = long ? 0.12 : 0.36, axis = V3(Math.cos(beta), 0, Math.sin(beta)), spine = (th: number) => { const y = long ? 0.6 : 1, set = (b: number, x: number, r: number) => p.face(b, turn(0, r * y, 0, qb).premultiply(qa.setFromAxisAngle(axis, x))); p.hip.set(0, 0, 0); p.L[PEL].copy(turn(0, BB[0] * y, 0, qb)).premultiply(qa.setFromAxisAngle(axis, th * 0.52)); p.fk(0, 0); set(S1, th * 0.72, BB[1]); p.fk(S1, S1); set(S2, th * 0.92, BB[2]); p.fk(S2, S2); set(S3, th * 1.04, BB[3]); p.fk(S3, NECK); const seat = vb.copy(p.seat).applyQuaternion(p.G[PEL]).add(p.P[PEL]); return va.copy(p.P[NECK]).sub(seat); };
    let lo = 0.1, hi = th0; for (let i = 0; i < 12; i++) { const q = (lo + hi) / 2; if (spine(q).y > neckY - hipY) lo = q; else hi = q; } const d = spine((lo + hi) / 2); this.fall.th = (lo + hi) / 2; this.fall.dz = near(this.fall.dz, d.z, dt, 10); this.neckY = neckY;
    // (the neck keeps the eyes over the cue)
    const G = this.gaze, e = this.eyes, l0 = this.line; if (e && l0 && this.u > 0.5) { const w = p.P[HEAD].clone().applyMatrix4(this.root.matrixWorld), dx = e.x - w.x, dz = e.z - w.z; G.k = near(G.k, 1, dt, 7); G.yaw = near(G.yaw, clamp(turnBy(l0.a, Math.atan2(dx, dz)), -0.85, 0.85), dt, 12); G.down = near(G.down, clamp(Math.atan2(w.y + 0.07 - e.y, Math.hypot(dx, dz)), 0.02, 0.6), dt, 12); } else G.k = near(G.k, 0, dt, 8);
    const look = mix(0.30 + this.m * 0.4, G.down, G.k), side = G.yaw * G.k, th = this.fall.th; p.hip.set(0.0, neckY - d.y, 0).sub(vb.copy(p.seat).applyQuaternion(p.G[PEL])); p.hip.x += 0.05; p.fk(0, S3); p.face(NECK, turn(0, -0.24 + side * 0.4, 0, qb).premultiply(qa.setFromAxisAngle(X1, mix(th, look, 0.42)))); p.fk(NECK, NECK); p.face(HEAD, turn(0, -0.03 + side, 0.02, qb).premultiply(qa.setFromAxisAngle(X1, look))); p.fk();
    if (k < 1) { const h = p.hip.clone(); for (let i = 0; i < 6; i++) { qa.copy(p.L[i]); p.L[i].copy(this.L0[i]).slerp(qa, k); } /* (never p.L[i].slerpQuaternions(…, p.L[i], k): it overwrites itself first, and they went down and came up in one single picture) */ p.hip.lerpVectors(this.hip0, h, k); p.hip.y -= 0.05 * Math.sin(Math.PI * k); p.fk(); }
    // the feet stay flat where they stand
    for (const s of [0, 1] as const) { const to = vc.set(s ? -0.14 : 0.20, low, s ? -0.29 : 0.25); to.lerpVectors(f0[s], to, k); to.y = Math.max(low, mix(f0[s].y, low, k)) + 0.05 * Math.sin(Math.PI * k) * (s ? 0.4 : 1) * (this.down ? 1 : 0.6); const e = q0[s].slerp(turn(0, s ? -0.75 : 0.12, 0, qa), k), knee = V3(s ? -0.35 : 0.12, 0, 1); p.limb(THIGH + s * SIDE, to.clone(), knee, e.clone()); p.G[FOOT + s * SIDE].copy(e); p.L[FOOT + s * SIDE].copy(qb.copy(p.G[CALF + s * SIDE]).invert()).multiply(e); } p.fk();
  }
  /** Whoever looks on doesn't stand like a post: after some seconds the weight goes over to the other leg, the hip sinks on the free side, the shoulders answer. */
  private shift(p: Puppet, dt: number) {
    this.stands = near(this.stands, this.walking || this.speedNow > 0.05 ? 0 : 1, dt, 3); if ((this.legFor -= dt) < 0) { this.legFor = 4 + Math.random() * 5; this.legTo = -Math.sign(this.legTo) * (0.55 + Math.random() * 0.45); } this.leg = near(this.leg, this.legTo, dt, 1.7); const w = this.leg * this.stands; if (Math.abs(w) < 0.01) return;
    p.fk(); const f = [0, 1].map((s) => p.P[FOOT + s * SIDE].clone()), q = [0, 1].map((s) => p.G[FOOT + s * SIDE].clone()); p.hip.x += 0.028 * w; p.hip.y -= 0.007 * Math.abs(w); p.L[PEL].premultiply(turn(0, 0.05 * w, 0.055 * w, qb)); p.L[S1].premultiply(turn(0, -0.03 * w, -0.05 * w, qb)); p.L[S3].premultiply(turn(0, -0.03 * w, -0.03 * w, qb)); p.L[NECK].premultiply(turn(0, 0, 0.02 * w, qb)); p.fk();
    for (const s of [0, 1] as const) { p.limb(THIGH + s * SIDE, f[s], V3(s ? -0.12 : 0.12, 0, 1), q[s]); p.G[FOOT + s * SIDE].copy(q[s]); p.L[FOOT + s * SIDE].copy(qb.copy(p.G[CALF + s * SIDE]).invert()).multiply(q[s]); } p.fk();
  }
  /** Where cue and hands are, after the feet have their place and before the body moves. */
  private hands(dt: number) {
    const k = this.bent, M = this.root; M.updateMatrixWorld(true); const l = this.line, stand = (x: number, y: number, z: number, o = V3()) => o.set(x, y, z).applyMatrix4(M.matrixWorld), sw = this.speedNow, walk = ss(0.1, 0.8, sw); this.lift = near(this.lift, walk, dt, 6);
    // standing: the butt on the floor beside the right foot, the hand round the shaft at the chest
    this.fore = near(this.fore, this.chalk > 0 && this.lift < 0.3 && k < 0.02 ? 1 : 0, dt, 4); const c = this.fore; /* (to chalk it they hold the cue before them) */
    const n = this.fig.p.J[S3].y * mix(0.92, 0.84, c), P = this.fig.p.P, w = (this.swing = near(this.swing, clamp(P[FOOT].z - P[FOOT + SIDE].z, -0.75, 0.75) * this.lift, dt, 12)) /* (as they walk the cue swings with the arm, against the leg on its side) */, foot = stand(mix(-0.33, -0.60, c) + 0.02 * Math.abs(w), (0.09 + 0.05 * Math.abs(w)) * this.lift + 0.002, mix(0.23, 0.36, c) + 0.02 * Math.sin(this.t * 0.4) + 0.10 * w, V3()), up = V3(0.035 + 0.42 * c + 0.012 * Math.sin(this.t * 0.7), 1, -0.02 + 0.05 * c + 0.16 * this.lift + 0.14 * w).normalize().transformDirection(M.matrixWorld), H0 = foot.clone().addScaledVector(up, n), g0 = CUE - n, dir = this.dir.copy(up), H = V3().copy(H0); let g = g0;
    if (l && k > 0.001) { const d = V3(Math.sin(l.a), -this.m, Math.cos(l.a)).normalize(), T = V3(l.x, Y + this.hy, l.z).addScaledVector(V3(Math.sin(l.a), 0, Math.cos(l.a)), -this.pull); T.y += this.pull * this.m; const H1 = T.clone().addScaledVector(d, -this.g); qa.setFromUnitVectors(Z1, up); qb.setFromUnitVectors(Z1, d); this.dir.copy(Z1).applyQuaternion(qa.slerp(qb, k)); g = mix(g0, this.g, k); H.lerpVectors(H0, H1, k); H.y += 0.10 * Math.sin(Math.PI * k); }
    const T = this.tip.copy(H).addScaledVector(dir, g); this.cue.position.copy(T); this.cue.quaternion.setFromUnitVectors(Z1, dir); this.cue.updateMatrixWorld(true); const left = V3(1, 0, 0).transformDirection(M.matrixWorld), ahead = V3(0, 0, 1).transformDirection(M.matrixWorld);
    this.fig.reach[1] = { at: H.clone(), up: dir.clone(), palm: left.clone().multiplyScalar(1).addScaledVector(ahead, 0.55 * (1 - k)).addScaledVector(Y1, -0.10 * k).normalize(), grip: this.hold, k: 1, elbow: Y1.clone().multiplyScalar(mix(-0.9, this.long ? 0.1 : 0.42, k)).addScaledVector(left, mix(-0.5, this.long ? -1 : -0.35, k)) /* (seen from the front the elbow stays behind the head, no hump beside it) */.addScaledVector(ahead, mix(-0.5, this.long ? -0.35 : -1.5, k)) };
    // the left hand: chalk on the tip, the cloth under the cue, the end of the rest, or nothing
    const chalk = this.chalk > 0 && k < 0.02 && this.lift < 0.3 && this.fore > 0.75; if (this.fetch || (l && this.long)) this.L.idle = this.onStick; else if (l && (this.down || this.u > 0.93)) this.L.idle = this.onCloth; else this.L.idle = chalk ? this.onTip : this.own && !this.walking && k < 0.02 ? this.atSide : null; this.L.speed = 1.25; if (this.L.idle === this.onCloth && this.u >= 1 && this.L.now) this.L.update(dt * 3); else this.L.update(dt);
    const holds = this.L.idle === this.onTip || (this.cube.visible && this.L.k > 0.25 && !l); this.cube.visible = holds && this.L.k > 0.2 && this.fig.short[0] < 0.015; if (this.cube.visible && this.L.now) { frame(qa, this.L.now.up, this.L.now.palm); this.cube.position.copy(this.L.now.at); this.cube.quaternion.setFromUnitVectors(Y1, V3(1, 0, 0).applyQuaternion(qa)); this.cube.quaternion.multiply(qb.setFromAxisAngle(Y1, 0.6 * Math.sin(this.t * 3.1))); }
    // the rest: upright beside the left hip until they bend down; then its head goes ahead over the rail like the cue's tip, and is set down on the cloth
    const has = this.fetch || (this.long && !!l); if (has) { const f = stand(0.30, 0.004 + 0.10 * this.lift, 0.26, V3()), d0 = V3(-0.03 + 0.01 * Math.sin(this.t * 0.6), 1, 0.05 + 0.12 * this.lift).normalize().transformDirection(M.matrixWorld), n0 = 0.98, h = f.addScaledVector(d0, n0); let from = REST.len - n0; this.restDir.copy(d0); if (l && k > 0.001) { const p = this.stickAt(0, V3()), d1 = p.clone().sub(this.stickAt(REST.len, V3())).normalize(), n1 = this.along(); qa.setFromUnitVectors(Z1, d0); qb.setFromUnitVectors(Z1, d1); this.restDir.copy(Z1).applyQuaternion(qa.slerp(qb, k)); h.lerp(p.addScaledVector(d1, -n1), k); h.y += 0.13 * Math.sin(Math.PI * k); from = mix(from, n1, k); } this.restAt.copy(h); this.rest.position.copy(h).addScaledVector(this.restDir, from); this.rest.quaternion.setFromUnitVectors(Z1, this.restDir); }
    this.had = has && (this.had || k > 0.02 || this.L.k > 0.6); this.rest.visible = this.had;
  }
  /** After the body has its place: where the back hand has to be so that at the moment the tip meets the ball the forearm hangs straight down from the elbow. */
  private plumb(dt: number) { if (!this.line || this.long || this.u < 0.5) { if (this.u <= 0) this.hang = 0; return; } const p = this.fig.p, l = this.line, J = p.J, o = SIDE, sh = va.copy(p.P[UP + o]).applyMatrix4(this.root.matrixWorld), up = J[LOW + o].distanceTo(J[UP + o]), low = J[HAND + o].distanceTo(J[LOW + o]) + 0.055, back = (l.x - sh.x) * Math.sin(l.a) + (l.z - sh.z) * Math.cos(l.a), h = Y + this.hy + this.m * (back + 0.2) + low - sh.y, want = clamp(back + Math.sqrt(Math.max(0.01, up * up - h * h)) - R - 0.055, 0.86, 1.27); this.hang = this.hang ? near(this.hang, want, dt, 6) : want; }
  get speedNow() { return this.own ? this.own.speed : this.speed; }
  /** the rest's stick, `d` metres from its head: under the cue in front, out to the left hand behind, over the rail */
  private stickAt(d: number, out: V) { const l = this.line!, sx = -Math.sin(l.a), sz = -Math.cos(l.a), sE = edge(l.x, l.z, sx, sz), t = Math.max(0.2, sE - this.b), rise = Math.min(0.09, (RAIL + 0.012) / t), off = 0.20 / 1.3; out.set(l.x + sx * (this.b + d), Y + 0.0015 + rise * d, l.z + sz * (this.b + d)); return out.addScaledVector(V3(-sz, 0, sx), -d * off * -1); }
  /** Whoever looks on: the free arm hangs, the hand beside the thigh, its fingers a little bent, one more than the other. */
  private atSide = (): Pose => { const p = this.fig.p, M = this.root.matrixWorld, J = p.J, arm = J[LOW].distanceTo(J[UP]) + J[HAND].distanceTo(J[LOW]), g = (this.easy ??= { ...this.fig.flat(0), deg: [[12, 6, 6, 0], [-4, 3, 6], [-1, 6, 8], [2, 9, 9], [5, 13, 10]] }), at = va.copy(p.P[UP]).add(vb.set(0.075, -arm * 0.965 - 0.055, 0.055 + 0.006 * Math.sin(this.t * 0.6))).applyMatrix4(M).clone(); return { at, up: V3(-0.62, 0.12, 1).normalize().transformDirection(M), palm: V3(-1, -0.10, -0.62).normalize().transformDirection(M), grip: g, elbow: V3(0.35, 0, -1).transformDirection(M) }; };
  /** how far behind its head the left hand holds the rest while it lies on the cloth */
  private along() { return clamp(this.s - this.b - 0.30, 0.5, REST.len - 0.08); }
  private onStick = (): Pose => { const M = this.root.matrixWorld, k = this.line ? this.bent : 0, at = this.restAt.clone(); at.y += 0.009 * k; return { at, up: this.restDir.clone(), palm: V3(mix(-1, -0.55, k), mix(0, -1, k), mix(0.55, 0.1, k)).normalize().transformDirection(M), grip: this.stick, elbow: V3(mix(0.5, 0.9, k), mix(-0.9, 0.2, k), -0.5).transformDirection(M) }; };
  private onCloth = (): Pose => { const l = this.line!, d = V3(Math.sin(l.a), 0, Math.cos(l.a)), left = V3(d.z, 0, -d.x), a = 0.36, f = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(left, -Math.sin(a)), th = left.clone().multiplyScalar(-Math.cos(a)).addScaledVector(d, -Math.sin(a)), t = this.br.tilt; return { at: V3(l.x, Y + this.hy + this.m * this.b, l.z).addScaledVector(d, -this.b), up: th, palm: f.multiplyScalar(Math.sin(t)).addScaledVector(Y1, -Math.cos(t)), grip: this.br.grip, elbow: left.multiplyScalar(0.9).addScaledVector(Y1, 0.1).addScaledVector(d, -0.4) }; };
  private onTip = (): Pose => { const M = this.root.matrixWorld, a = 0.45 * Math.sin(this.t * 3.1); return { at: this.tip.clone().addScaledVector(this.dir, 0.004), up: this.dir.clone(), palm: V3(-Math.cos(a), 0, 0.25 + Math.sin(a) * 0.6).normalize().transformDirection(M), grip: this.fine, elbow: V3(0.8, -0.7, 0.1).transformDirection(M) }; };

  /** One moment. `face`: which way they look when they stand; `look`: what they look at. */
  update(dt: number, f: { cam: THREE.PerspectiveCamera; h: number; face: number; look: V | null; ch?: Parameters<Actor3["update"]>[3]["ch"]; listen?: boolean; pace?: number; hero?: Stage["hero"] }) {
    this.top = near(this.top, this.down ? 1 : 0.86, dt, 12); this.u = clamp(this.u + (this.down ? dt / 0.55 : -dt / 0.72), 0, 1); if (this.u <= 0 && !this.down) { this.line = null; this.long = this.fetch && this.long; }
    if (this.own) { this.own.pace = f.pace ?? 1.4; this.hands(dt); this.own.update(dt, f.cam, f.h, { rot: f.face, look: f.look, ch: f.ch, listen: f.listen, shade: this.u > 0 ? 2 : 4 }); }
    else { const v = this.walk(dt, f.face, f.pace ?? 1.4), h = f.hero!; this.hands(dt); h.look = this.u > 0.3 ? null : f.look; h.update(dt, this.speed, v, f.cam, f.h); }
    this.plumb(dt);
  }
  /** The shade under two feet that stand apart, and under whoever is bent over them. */
  readonly under = [contact(0.20, 0.38, 0.62), contact(0.20, 0.38, 0.62), contact(1.0, 0.95, 0.3)]; get apart() { return this.u > 0.35; }
  ground() { const M = this.root.matrixWorld, P = this.fig.p.P, [a, b, c] = this.under; this.root.userData.shaded = this.apart; for (const q of this.under) q.visible = this.apart; if (!this.apart) return; for (const [i, q] of [a, b].entries()) { va.copy(P[FOOT + i * SIDE]).applyMatrix4(M); vb.copy(P[FOOT + 1 + i * SIDE]).applyMatrix4(M); q.position.set(mix(va.x, vb.x, 0.62), 0.0135, mix(va.z, vb.z, 0.62)); q.rotation.y = Math.atan2(vb.x - va.x, vb.z - va.z); } c.position.set((a.position.x + b.position.x) / 2, 0.013, (a.position.z + b.position.z) / 2); c.rotation.y = this.root.rotation.y; }
  /** Their arms, back and head, for the shade on the table. */
  caps(U: Shade) {
    const on = this.u > 0.02, a = U.uCapA.value, b = U.uCapB.value, P = this.fig.p.P, M = this.root.matrixWorld, put = (i: number, p: V, q: V, r0: number, r1: number) => { a[i].set(p.x, p.y, p.z, r0); b[i].set(q.x, q.y, q.z, r1); }, w = (i: number, out: V) => out.copy(P[i]).applyMatrix4(M); if (!on) { for (const q of a) q.w = 0; return; }
    va.copy(this.tip).addScaledVector(this.dir, -CUE); put(0, this.tip, va, 0.006, 0.0145); for (const [i, s] of [[1, 0], [3, 1]] as const) { const o = s * SIDE; put(i, w(LOW + o, va), w(HAND + o, vb), 0.043, 0.028); vc.copy(this.fig.paw(s).along).applyQuaternion(this.fig.p.G[HAND + o]).transformDirection(M).multiplyScalar(0.085).add(vb); put(i + 1, vb, vc, 0.026, 0.024); } put(5, w(HEAD, va).addScaledVector(Y1, 0.05), w(HEAD, vb).addScaledVector(Y1, 0.09), 0.095, 0.095); put(6, w(NECK, va), w(PEL, vb), 0.13, 0.15); w(UP, va); w(LOW, vb); put(7, va, vb, 0.055, 0.045); if (a.length > 8) { const w0 = this.fig.paw(0), G = this.fig.p.G[HAND], at = this.fig.p.P[HAND]; for (let i = 1; i < 5; i++) { const c = w0.chain(i, this.ch), n = c.length; va.copy(c[n - 2]).applyQuaternion(G).add(at).applyMatrix4(M); vb.copy(c[n - 1]).applyQuaternion(G).add(at).applyMatrix4(M); put(7 + i, va, vb, w0.round, w0.round * 0.75); } } if (this.rest.visible) { va.copy(this.rest.position).setY(this.rest.position.y + 0.012); vb.copy(Z1).applyQuaternion(this.rest.quaternion).multiplyScalar(-REST.len).add(this.rest.position); put(4, va, vb, 0.009, 0.012); }
  }
  /** Bends down behind the ball, or gets up again and goes elsewhere. */
  settle() { this.u = this.down ? 1 : 0; this.L.forget(); }
  off() { this.fetch = this.had = this.long = false; this.L.forget(); this.fig.reach[1] = null; this.fig.body = null; this.cue.visible = this.cube.visible = this.rest.visible = false; this.root.userData.shaded = false; for (const q of this.under) q.visible = false; }
  on() { this.fig.body = (p, dt) => this.pose(p, dt); this.cue.visible = true; this.u = 0; this.down = false; this.line = null; this.long = this.fetch = this.had = false; this.fresh = true; void this.fresh; void this.neckY; void this.aim; void this.rot; void UP; }
}

export function billiardsScene(S: Stage): Scene<BilliardsView> {
  const { r, tier, room, hero, cast } = S, pc = tier === "pc", root = new THREE.Group(); root.name = "real-billiards"; const U = makeShade(tier), T = new Things(r, room, [0.46, 0.40, 0.33], ["gloss", "oak", "brass", "leather", "cloth", "felt", "linen", "rubber"], 256), balls = new Balls(U, tier, room.look.box!, TABLE_EYE.pos.clone().multiplyScalar(0.8)), marks = new Marks(room.exposure), shade = shadeOnTable(U, tier), frills = pockets(T), chalk = makeChalk(T), rest = makeRest(T);
  const cues = [makeCue(T, "cue-mine", CUE_LOOKS.mine), makeCue(T, "cue-theirs", CUE_LOOKS.theirs)], cubes = [chalk, chalk.clone()], rests = [rest, rest.clone()]; const calm = calmFloor(); root.add(calm.mesh, shade, frills, balls.mesh, balls.behind, marks.group, ...cues, ...cubes, ...rests); for (const o of [...cubes, ...rests]) o.visible = false; const start = rack(401);
  const me = new Player(new Me(hero), cues[0], cubes[0], rests[0]); root.add(...me.under); for (const q of me.under) q.visible = false; let tina: Player | null = null, on = false;
  // Tina is a room stand-in until she has her own cast rig. The match needs a rig with hands.
  // Claim the room figure only once the substitute is ready, so Inside doesn't wait for a missing cast entry.
  const legacy = room.plan.npcs.some((p) => p.npc === "memo");
  const native = isCast(TINA) && room.plan.npcs.some((p) => p.npc === TINA);
  const own = new Set(native ? [TINA] : []);
  let substitute: Npc | null = null;
  const prepareOpponent = async () => {
    if (native) return;
    const n = await makeNpc(r, tier, "nora", room.field ?? undefined);
    if (!root.parent) { n.dispose(); return; }
    substitute = n;
    n.root.visible = false;
    root.add(n.root);
  };
  /** Between two games: the balls racked, a cue lying on the table. */
  const quiet = () => { calm.mesh.visible = false; calm.k.value = 0; balls.forget(); balls.update(start, 0); marks.update(0, { aim: null, ball: null, pocket: null, targets: false, point: null }); for (const q of U.uCapA.value) q.w = 0; cues[1].visible = false; const c = cues[0], d = V3(0.03, -0.028, -1).normalize(); c.visible = true; c.position.set(0.37, Y + 0.0075, -0.72); /* (along the side: never over the triangle) */ c.quaternion.setFromUnitVectors(Z1, d); c.position.y += 0.012; vb.copy(c.position).addScaledVector(d, -CUE); U.uCapA.value[0].set(c.position.x, c.position.y, c.position.z, 0.006); U.uCapB.value[0].set(vb.x, vb.y, vb.z, 0.0145); };
  room.scene.add(root); quiet(); const others = () => room.scene.children.filter((o) => o !== room.group && !(o as THREE.Light).isLight);
  // Making a guest must not hold up the whole table on slower devices.
  void prepareOpponent().catch((e) => console.warn("Pool partner", e));
  const ready = (async () => { await warm(r, pc, root, room.scene, new THREE.PerspectiveCamera()).catch(() => undefined); await breath(); if (root.parent === room.scene) balls.mirror(r, room.scene, others()); })();
  // ---- the camera: the game's own while one chooses and aims (its panels and taps go by it); lower down while the balls roll or Tina
  // plays; before and after the match one for the two of them
  const mineCam = new THREE.PerspectiveCamera(), kk = { low: 0, talk: 0 }; let from = 1, turnTo = 1; let said = 0; interface Shot { pos: V; q: Q; tan: number; x: number; y: number }
  const shotOf = (c: THREE.PerspectiveCamera): Shot => ({ pos: c.position.clone(), q: c.quaternion.clone(), tan: Math.tan((c.fov * Math.PI) / 360) / c.zoom, x: c.view?.enabled ? c.view.offsetX : 0, y: c.view?.enabled ? c.view.offsetY : 0 }), blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: a.pos.clone().lerp(b.pos, k), q: a.q.clone().slerp(b.q, k), tan: mix(a.tan, b.tan, k), x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });
  /** A camera at `pos` looking to `to`, so that everything in `see` lies in the free part `a` of the screen (`above`: with so much over it). */
  const fitted = (pos: V, to: V, see: V[], a: { left: number; top: number; width: number; height: number }, above: number, w: number, h: number, lens: [number, number] = [0, 9]): Shot => { const c = mineCam; c.position.copy(pos); c.up.set(0, 1, 0); c.lookAt(to); c.fov = 45; c.aspect = w / h; c.zoom = 1; c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(true); let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9; for (const p of see) { if (va.copy(p).applyMatrix4(c.matrixWorldInverse).z > -0.95) continue; /* (whoever goes past right before the lens doesn't count) */ va.copy(p).project(c); const x = (va.x * w) / 2, y = (-va.y * h) / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const k0 = Math.min((a.width - 16) / (x1 - x0), (a.height - 16 - above) / (y1 - y0)), T45 = Math.tan(Math.PI / 8), k = clamp(k0, T45 / lens[1], lens[0] ? T45 / lens[0] : 99), tan = Math.tan((45 * Math.PI) / 360) / k; return { pos: pos.clone(), q: c.quaternion.clone(), tan, x: ((x0 + x1) / 2) * k + w / 2 - (a.left + a.width / 2), y: ((y0 + y1) / 2) * k + h / 2 - (a.top + a.height / 2 + above / 2) }; };
  const BED = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [-0.03, 0.06].map((y) => V3(x * TX, Y + y, z * TZ))));
  const film = (f: Frame<BilliardsView>, low: boolean, talk: boolean) => {
    const c = f.cam, w = f.size.x, h = f.size.y, A0 = f.now.area, a = A0 && A0.width > 40 ? A0 : { left: 0, top: 0, width: w, height: h }, tall = w < h, t = S.time.value; if (f.fresh) { kk.low = low ? 1 : 0; kk.talk = talk ? 1 : 0; } kk.low = clamp(kk.low + (low ? f.dt / 1.7 : -f.dt / 1.15), 0, 1); kk.talk = clamp(kk.talk + (talk ? f.dt / 1.2 : -f.dt / 0.9), 0, 1); if (c.userData.fixed || (kk.low <= 0 && kk.talk <= 0 && !front.on)) return; let s = shotOf(c);
    if (kk.low > 0 && kk.talk < 1) s = blend(s, fitted(tall ? V3(0.55 * from, 3.3, 3.35) : V3(1.36 * from, 2.42 + 0.02 * Math.sin(t * 0.23), 3.16), V3(0, Y, 0), tall ? BED : [...BED, ...[me, tina].flatMap((p) => (p ? [V3(p.at.x - 0.24, 1.0, p.at.z), V3(p.at.x + 0.24, 1.0, p.at.z), V3(p.at.x, 1.86 * (1 - 0.3 * ss(0, 1, p.u)), p.at.z)] : []))] /* (nobody's head and arms outside) */, a, tall ? 0 : a.height * 0.05, w, h), ss(0, 1, kk.low));
    if (kk.talk > 0) { const [p, q] = tina ? [tina.at, me.at] : [me.at, me.at], see = [V3(p.x + 0.3, 1.9, p.z), V3(p.x + 0.35, 0.95, p.z), V3(q.x - 0.22, 1.95, q.z), V3(q.x - 0.1, 0.95, q.z), V3(0.1, Y, 0.1)]; s = blend(s, fitted(tall ? V3(1.45 + 0.03 * Math.sin(t * 0.21), 1.74, 2.5) : V3(1.30 + 0.04 * Math.sin(t * 0.21), 1.58 + 0.012 * Math.sin(t * 0.33), 1.75), V3(-0.25, 1.12, -0.8), see, a, 0, w, h), ss(0, 1, kk.talk)); }
    if (front.on) { s = fitted(front.pos, front.to, front.see, a, 0, w, h, [0.2, 0.62]); } c.position.copy(s.pos); c.quaternion.copy(s.q); c.zoom = 1; c.fov = (Math.atan(s.tan) * 360) / Math.PI; c.aspect = w / h; c.setViewOffset(w, h, s.x, s.y, w, h); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  };
  /** The shot itself, from the far side of the table: low, with a long lens, the ball and the cue coming at us, their eyes behind it. It is there with a cut
   *  as soon as they lie over the cue and goes with one as the ball has left the tip: how the balls run one sees from above; whoever waits stands at the table's side in this picture. */
  const face0 = V3(), front = { on: false, done: false, /** just cut: whoever was moved has to stand still at once */ fresh: false, was: null as [number, number, number] | null, pos: V3(), to: V3(), see: [] as V[] };
  const ahead = (l: Line, one: Player, other: Player | null) => {
    const dx = Math.sin(l.a), dz = Math.cos(l.a), D = clamp(edge(l.x, l.z, dx, dz, 0.74), 1.6, 2.8); if (other) { front.was = [other.at.x, other.at.z, other.root.rotation.y]; front.fresh = other === me; /* (a cut: they may stand where the picture wants them) */ let best = -9, at: [number, number] = [other.at.x, other.at.z]; for (const s of [1, -1]) for (const b of [0, -0.25, 0.25, -0.5, -0.8, 0.5]) { const q = TX + 0.36, r = TZ + 0.36, X = l.x + dx * b + dz * s * 3, Z = l.z + dz * b - dx * s * 3, m = Math.max(Math.abs(X) / q, Math.abs(Z) / r), x = clamp(m > 1 ? X : X / m, -q, q), z = clamp(m > 1 ? Z : Z / m, -r, r), off = Math.hypot(x - one.at.x, z - one.at.z), side = Math.abs((x - l.x) * dz - (z - l.z) * dx), deep = D - (x - l.x) * dx - (z - l.z) * dz, v = Math.min(off, 0.9) + (side > 0.66 ? 1 : side - 0.4) - Math.max(0, side - 1.3) + Math.min(0, deep - 1.9) * 2 + Math.min(0, deep - 2.7) * 0.9 - Math.max(0, deep - 3.2) * 0.5 /* (a little behind the ball, as on the photograph: nearer they fill the picture) */; if (v > best) { best = v; at = [x, z]; } } other.put(at[0], at[1], Math.atan2(l.x + dx * 0.4 - at[0], l.z + dz * 0.4 - at[1])); }
    front.pos.set(l.x + dx * D + dz * 0.13, Y + 0.62, l.z + dz * D - dx * 0.13); front.to.set(l.x - dx * 0.25, Y + 0.10, l.z - dz * 0.25); front.see = []; for (const [f, r, y] of [[-0.62, 0.52, 0.2], [-0.62, -0.52, 0.2], [-0.45, 0, 0.60], [Math.min(D - 0.8, 1.3), 0, 0]] as const) front.see.push(V3(l.x + dx * f + dz * r, Y + y, l.z + dz * f - dx * r)); if (other) { const f = (other.at.x - l.x) * dx + (other.at.z - l.z) * dz, r = clamp((other.at.x - l.x) * dz - (other.at.z - l.z) * dx, -0.62, 0.62); front.see.push(V3(l.x + dx * f + dz * r, other.fig.p.J[HEAD].y + 0.22, l.z + dz * f - dx * r)); }
  };
  const waitsFor = () => !on || drawn || (side === "tina" && !tina), follow = V3(); let goal = { x: 0, z: 0, rot: 0 }, place: import("../cast/life").Place | null = null, was = "", opening = true, stop = 1, after = 0, last: Line | null = null, side = "", spot: Record<"me" | "tina", number> = { me: 0, tina: 0 }, pull = 0.05, through = 0, /** a shot has been asked for: how long they lie still over the cue, how long the ball waits, whether the cue is drawn back */ still = 0, waits = 0, drawn = false, /** the aiming line waits until whoever plays lies over the cue (or somebody turns it) */ shown = false, since = 0, steady = 0, first = 0;
  /** The waiting place that is not in the other one's way. */
  const wait = (who: "me" | "tina", one: Player, other: Player | null) => { const L = SPOTS[who], [ox, oz] = other ? other.goal : [9, 9], off = (i: number) => Math.hypot(L[i][0] - ox, L[i][1] - oz); let i = spot[who]; /* (once the match runs Tina looks on from beside the middle of the table, as on the photograph; a phone held upright has no room for her there) */ if (who === "tina" && i === 0 && !opening && innerWidth > innerHeight && off(1) > 1.2) i = spot[who] = 1; if (off(i) < 0.95) { i = L.findIndex((_, j) => off(j) > 1.05); if (i < 0) i = 0; spot[who] = i; } one.go(L[i][0], L[i][1], other); };
  const face = (p: Player, x: number, z: number) => Math.atan2(x - p.at.x, z - p.at.z), eyes = V3();
  const join = () => {
    const n = cast.get(TINA) ?? substitute;
    if (!n) return;
    own.add(TINA);
    n.root.visible = true;
    place = n.place;
    n.place = { pose: "stand" };
    n.work = null;
    if (!tina) {
      tina = new Player(new Actor3(n, walkOf(hero), r), cues[1], cubes[1], rests[1]);
      root.add(...tina.under);
    }
    tina.on();
    tina.put(...SPOTS.tina[0], -0.3);
  };
  // In the old plan there is no Tina for the room to draw under the live name tag.
  const idleEye = new THREE.PerspectiveCamera();
  let idleTime = 0;
  const idle = () => {
    const n = substitute;
    if (!n || !legacy) return;
    n.root.visible = true;
    n.root.position.set(TINA_HOME.x, 0, TINA_HOME.z);
    n.root.rotation.y = TINA_HOME.rot;
    n.look = hero.head;
    idleEye.position.copy(hero.head);
    idleEye.updateMatrixWorld(true);
    n.update(Math.min(0.06, S.time.value - idleTime), idleEye, innerHeight);
    idleTime = S.time.value;
  };
  const scene: Scene<BilliardsView> & { who(): (Player | null)[] } = {
    ready, own, idle, who: () => [me, tina],
    enter() {
      on = true; SHOT_VIEW.ready = waitsFor; root.visible = true;
      // The baked plan still lists Memo. Once Tina is claimed, Talkers sees no other actors
      // and would draw him beside her. Keep his old figure out of this match.
      if (legacy) own.add("memo");
      (me.fig as Me).on(); me.on(); join(); hero.things = false; hero.chat = false; was = side = ""; opening = true; after = 0; last = null; spot = { me: 0, tina: 0 }; me.put(...SPOTS.me[0], 1.9); balls.forget(); },
    leave() { if (!on) return; on = front.on = false; FELT.value = 0; if (SHOT_VIEW.ready === waitsFor) delete SHOT_VIEW.ready; me.off(); (me.fig as Me).off(); tina?.off(); if (substitute) { substitute.say(null); substitute.root.visible = false; own.delete(TINA); } own.delete("memo"); if (tina && place) (tina.fig as Actor3).npc.place = place; hero.things = true; hero.look = null; hero.chat = false; quiet(); },
    update(f): Lens {
      const old = cast.get("memo");
      if (old) old.root.visible = false;
      if (!tina) join();
      const v = f.now, dt = f.dt; if (v.stroke === null) drawn = false; const aiming = v.phase === "aim" || v.phase === "break", talk0 = v.phase === "reply" || v.phase === "result", cue = v.balls[0]; hero.ground = () => 0;
      // (a new rack: everybody back to the beginning)
      const racked = cue.z === START && cue.x === 0 && !cue.pocket && v.balls[1].z === SPOT; if (v.phase === "group" || (v.phase === "intro" && racked)) { if (!opening && was !== "break") { opening = true; me.down = false; if (tina) tina.down = false; balls.forget(); } } else opening = false; if (v.phase !== was) { if (was === "rolling" || v.phase === "rolling") after = 0; was = v.phase; }
      balls.update(v.balls, dt); if (!aiming) { shown = false; since = 0; first = v.angle; } else { since += dt; const p = v.side === "learner" ? me : tina; if ((p && p.down && p.u >= 1 && (steady += dt) > 0.12) || since > 2.6 || Math.abs(turnBy(first, v.angle)) > 0.004) shown = true; else if (!p?.down) steady = 0; } const s = v.shown, aim = s.aim && aiming && shown && !front.on ? { from: cue, angle: v.angle, ...aimGuide(cue, v.angle, v.balls as Ball[]) } : null; marks.update(dt, { aim, ball: front.on ? null : s.ball, pocket: front.on ? null : s.pocket, targets: s.targets && !front.on, point: s.point });
      // ---- who plays now, and at which ball
      const rolling = v.phase === "rolling" ? follow.copy(cue.pocket ? follow : va.set(cue.x, Y + R, cue.z)) : null; for (const p of [me, tina]) if (p && v.phase !== "rolling") p.eyes = null; const mine = v.side === "learner", one = mine ? me : tina, other = mine ? tina : me, striking = v.stroke !== null, plays = aiming || v.phase === "feedback" || striking; if (v.side !== side) { side = v.side; for (const p of [me, tina]) if (p) p.down = false; }
      // After the room stops waiting for a missing opponent, there is no cue to draw back.
      if (striking && !one) drawn = true;
      if (plays && one) { last = { x: cue.x, z: cue.z, a: v.angle }; through = 0; const back = R + 0.04 + 0.21 * (v.stroke ?? 0); /* (the ball waits: they take their place, bend down, lie still, draw the cue back; only then it runs forward) */ still = one.down && one.u >= 1 ? still + dt : 0; waits = striking ? waits + dt : 0; const holds = striking && !drawn, far = holds ? (still > 0.22 ? back : R + 0.022) : s.cue ? s.cue.pull : R + 0.022, feel = aiming && v.power < 0.02 ? Math.max(0, 0.022 * Math.sin(S.time.value * 2.3) * Math.sin(S.time.value * 0.55)) : 0; pull = near(pull, clamp(R + 0.013 + Math.max(0, far - R - 0.022) * 0.82 + feel, R, Math.max(R + 0.03, one.b - 0.035)), dt, holds ? 9 : striking ? 60 : 14); if (holds && still > 0.22 && (pull > Math.min(R + 0.013 + (back - R - 0.022) * 0.82, Math.max(R + 0.03, one.b - 0.035)) - 0.006 || still > 0.62)) drawn = true;
        const was0 = one.line, moved = one.down || one.u > 0 ? was0 : null, l = last, turned = moved ? Math.abs(turnBy(moved.a, l.a)) : 9; if (one.down && moved && (turned > 0.5 || Math.hypot(moved.x - l.x, moved.z - l.z) > 0.05)) one.down = false;
        // (they get up only for a longer way round; a little further they shift where they are)
        if (one.u <= 0 || one.down) { const p = one.plan(l, v.balls, dt, !one.down); if (one.down) { one.line = l; const k = 1 - Math.exp(-dt * 9); one.at.x += (p.x - one.at.x) * k; one.at.z += (p.z - one.at.z) * k; one.root.rotation.y += turnBy(one.root.rotation.y, p.rot) * k; } else { one.go(p.x, p.z, other); const there = !one.walking && Math.hypot(one.at.x - p.x, one.at.z - p.z) < 0.05; if (there && Math.abs(turnBy(one.root.rotation.y, p.rot)) < 0.2) { one.down = true; one.line = l; } else if (striking && waits > 5) { one.put(p.x, p.z, p.rot); one.down = true; one.line = l; one.settle(); } } goal = p; }
        else if (striking && waits > 5) { const p = one.plan(l, v.balls, dt, true); one.put(p.x, p.z, p.rot); one.down = true; one.line = l; one.settle(); }
        one.pull = pull; one.chalk = 0; after = 0;
      } else if (one && v.phase === "rolling") { after += dt; /* (the cue follows the ball, stays there a moment, comes back a forearm's length; then they get up) */ through = near(through, after < 0.32 ? 1 : -0.85, dt, after < 0.2 ? 26 : 8); one.pull = R - 0.135 * through; one.eyes = after > 0.12 ? rolling : null; if (after > (front.on ? 1.6 : 0.78)) one.down = false; } else if (one) one.down = false;
      if (!striking && v.phase !== "rolling") front.done = false; if (one && last && !front.on && !front.done && striking && one.down && one.u > 0.93) { front.on = front.done = true; ahead(last, one, other); }
      if (front.on && ((v.phase === "rolling" && after > 0.2) || (!striking && v.phase !== "rolling"))) { front.on = false; kk.low = 0; /* (from above, all six pockets in the picture, until the balls lie still) */ const p = one === me ? tina : me; if (p && one && front.was && Math.hypot(front.was[0] - one.at.x, front.was[1] - one.at.z) > 1.1) { p.put(...front.was); front.fresh = p === me; } front.was = null; }
      // (the camera goes to the side where nobody leans over the table before it)
      if (opening || v.phase === "call") turnTo = 1; else if (plays && one) { if (goal.z > 0.5 && goal.x > 0.34) turnTo = -1; else if (goal.x < 0.14 || goal.z < 0.3) turnTo = 1; } from = near(from, turnTo, dt, 2.6); TABLE_NOW.eye.x = TABLE_NOW.x * from;
      // ---- everybody else stands by, chalks the cue, looks on
      const goer = plays ? one : null; for (const [who, p] of [["me", me], ["tina", tina]] as const) { if (!p || p === goer || p.down || p.u > 0.25 || (front.on && p !== one)) continue; const q = p === me ? tina : me; if (p === one && v.phase === "rolling") { if (after > 1.3) wait(who, p, q); } else { p.fetch = false; wait(who, p, q); } }
      const T0 = S.time.value, chalks = v.phase === "call" || v.phase === "tina" || v.phase === "listen" || v.phase === "intro"; if (one && !plays) one.chalk = chalks && !opening && T0 % 10 < 5.4 ? 1 : 0; if (other) other.chalk = plays && !striking && !front.on && (T0 + (mine ? 3 : 9)) % 17 < 5 ? 1 : 0; /* (whoever waits chalks the cue now and then) */
      const rolls = v.phase === "rolling" ? v.balls.reduce((a, b) => (Math.hypot(b.vx, b.vz) > Math.hypot(a.vx, a.vz) ? b : a), cue) : cue, on2 = va.set(rolls.x, Y, rolls.z).clone(), said1 = ((v.opponent as unknown as { talking?: number } | undefined)?.talking ?? 0) > 0; said = near(said, said1 || opening || talk0 ? 1 : 0, dt, 4); eyes.copy(hero.head).setY(hero.head.y + 0.05); const his = tina ? (tina.fig as Actor3).npc.head.getWorldPosition(V3()).add(V3(0, 0.07, 0)) : null, hurry = v.phase === "feedback" && v.delay > 0.6 ? clamp((tina?.left ?? 0) / Math.max(0.25, v.delay - 0.62), 1.35, 1.9) : 1.35;
      const at = (p: Player, o: Player | null) => (p === one && last && plays ? goal.rot : (opening || talk0) && o ? face(p, o.at.x, o.at.z) : face(p, on2.x, on2.z)); const often = front.fresh ? 14 : 1; front.fresh = false; for (let i = 0; i < often; i++) me.update(often > 1 ? 0.06 : dt, { cam: f.cam, h: f.size.y, face: at(me, tina), look: said > 0.5 && his ? his : on2, hero, pace: mine && plays ? (striking ? 1.8 : 1.5) : 1.35 }); tina?.update(dt, { cam: f.cam, h: f.size.y, face: at(tina, me), look: said > 0.5 ? eyes : on2, ch: v.opponent as Parameters<Actor3["update"]>[3]["ch"], pace: hurry });
      const caps = me.u > 0.02 ? me : tina && tina.u > 0.02 ? tina : me; caps.caps(U); const interlude = v.phase === "feedback" || v.phase === "tina" || v.phase === "intro"; film(f, interlude, opening || talk0); calm.k.value = near(calm.k.value, on && !interlude && !opening && !talk0 ? 1 : 0, dt, 2.5); calm.mesh.visible = calm.k.value > 0.01; balls.hidden(f.cam.position); me.ground(); tina?.ground(); { const up = front.on ? 0.56 : f.cam.position.y > 2.7 ? 0.64 : 1; /* (at the shot the open door lies behind them: the eye closes for it) */ stop = f.fresh || front.on ? up : near(stop, up, f.dt, 3); FELT.value = clamp((1 - stop) / 0.36, 0, 1); } if (front.on && one) { calm.mesh.visible = false; const e = (one.fig as Me).p.P[HEAD]; face0.copy(e).applyMatrix4(one.root.matrixWorld); return { focus: mix(f.cam.position.distanceTo(face0), f.cam.position.distanceTo(va.set(last!.x, Y, last!.z)), 0.3), aperture: 0.0014, stop }; } return { focus: 0, stop };
    },
    get mine() { return me.apart; }, feet: () => (tina && !tina.apart ? [[tina.at.x, tina.at.z, tina.root.rotation.y, false]] : []),
    dispose() { this.leave(); tina?.L.forget(); substitute?.dispose(); root.removeFromParent(); balls.dispose(); marks.dispose(); shade.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); T.dispose(); },
  };
  return scene;
}
