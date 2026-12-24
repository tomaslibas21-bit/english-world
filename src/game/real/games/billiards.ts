// A match of billiards in Cantina La Buchaca: the balls roll on the room's own table, the learner and Don Memo walk round it, bend
// down behind the cue ball with a hand on the cloth and the cue sliding over it, and wait with the cue beside them. The game
// (billiards/mode.ts) says whose turn it is, where they aim and how the balls run; here it is only shown. The things: billiards-things.ts.
import * as THREE from "three";
import { BILLIARDS_NPC } from "../../../content/billiards-lines";
import type { BilliardsView } from "../../billiards/mode";
import { aimGuide, FOOT as SPOT, HALF_LENGTH as B, HALF_WIDTH as A, HEAD as START, RADIUS as R, type Ball } from "../../billiards/physics";
import { rack } from "../../billiards/rules";
import { FELT_Y as Y } from "../../billiards/table";
import { breath, warm } from "../rooms/room";
import { CALF, FOOT, HAND, HEAD, LOW, NECK, PEL, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, clamp, frame, mix, near, ss, turn, type Puppet, type Q, type V } from "../cars/puppet";
import { Balls, CUE, CUE_LOOKS, Marks, RAIL, REST, WIDE, makeChalk, makeCue, makeRest, makeShade, pockets, shadeOnTable, type Shade } from "./billiards-things";
import { Actor3, Me, turnBy, walkOf, type Figure, type Grip } from "./figure";
import { HandAt, type Pose } from "./hands";
import { TABLE_EYE, TABLE_NOW } from "./marks";
import { contact } from "./small";
import { Things } from "./things";
import type { Frame, Lens, Scene, Stage } from "./types";

const MEMO = BILLIARDS_NPC, X1 = V3(1, 0, 0), Y1 = V3(0, 1, 0), Z1 = V3(0, 0, 1), va = V3(), vb = V3(), vc = V3(), qa = Q4(), qb = Q4(), TX = A + WIDE, TZ = B + WIDE;
/** How far they keep from the table as they go round it, and where one waits while the other plays (never between the camera and the table). */
const SIDEWAYS = 0.18, ROUND = 0.34, SPOTS: Record<"me" | "memo", [number, number][]> = { me: [[-1.24, 0.12], [-1.24, -0.62], [1.24, -0.2]], memo: [[0.86, -1.34], [1.26, -0.72], [-0.7, -1.76], [-1.26, -0.8]] };
/** Where the way from the ball at `x, z` going back along `dx, dz` leaves the table (and `more` round it). */
const edge = (x: number, z: number, dx: number, dz: number, more = 0) => Math.min(Math.abs(dx) > 1e-6 ? ((A + more) * Math.sign(dx) - x) / dx : 99, Math.abs(dz) > 1e-6 ? ((B + more) * Math.sign(dz) - z) / dz : 99);

/** The way round the table from a to b: over its corners, the shorter way, or the other one if somebody stands in it. */
function wayRound(ax: number, az: number, bx: number, bz: number, them: { x: number; z: number } | null): [number, number][] {
  const w = TX + ROUND, h = TZ + ROUND, C: [number, number][] = [[w, h], [w, -h], [-w, -h], [-w, h]], L = [2 * h, 2 * w, 2 * h, 2 * w], at = (x: number, z: number): number => { const k = Math.max(Math.abs(x) / w, Math.abs(z) / h, 1e-6), X = x / k, Z = z / k; if (Math.abs(X - w) < 1e-6) return h - Z; if (Math.abs(Z + h) < 1e-6) return L[0] + (w - X); if (Math.abs(X + w) < 1e-6) return L[0] + L[1] + (Z + h); return L[0] + L[1] + L[2] + (X + w); }, all = 4 * (w + h), a = at(ax, az), b = at(bx, bz), cs = [0, L[0], L[0] + L[1], L[0] + L[1] + L[2]], go = (sd: 1 | -1) => { const d = (((b - a) * sd) % all + all) % all, on = cs.map((c, i) => [(((c - a) * sd) % all + all) % all, i] as const).filter(([q]) => q > 0.02 && q < d - 0.02).sort((p, q) => p[0] - q[0]).map(([, i]) => C[i]); return { d, on }; };
  const p = go(1), q = go(-1), stood = (way: typeof p) => { if (!them) return false; let [x, z] = [ax, az]; for (const [u, v] of [...way.on, [bx, bz] as [number, number]]) { const dx = u - x, dz = v - z, l = dx * dx + dz * dz, t = l ? clamp(((them.x - x) * dx + (them.z - z) * dz) / l, 0, 1) : 0; if (Math.hypot(x + dx * t - them.x, z + dz * t - them.z) < 0.42) return true; [x, z] = [u, v]; } return false; }, [s, l] = p.d <= q.d ? [p, q] : [q, p], best = stood(s) && !stood(l) && l.d < s.d + 2.2 ? l : s; return [...best.on, [bx, bz]];
}

/** The hand a cue slides over: its heel and its fingertips lie on the cloth, the knuckles stand up, the thumb lies against the first finger; the cue
 *  runs in the notch between the two. `high`: how far over the cloth the cue then is. */
function bridge(f: Figure, s: 0 | 1): { grip: Grip; high: number; tilt: number } {
  const w = f.paw(s), tilt = 0.19, wrist = 0.025, ix = w.fingers[1].j[0].clone().sub(w.wrist), c = ix.clone().addScaledVector(w.along, -0.012).addScaledVector(w.thumb, w.round + 0.0085).addScaledVector(w.palm, -0.0105), up = (p: V) => p.dot(w.along) * Math.sin(tilt) - p.dot(w.palm) * Math.cos(tilt) + wrist, deg: number[][] = [[-16, 14, -10, -14]], ch: V[] = [];
  for (let i = 1; i < 5; i++) { const more = w.fingers[i].j.length > 2; let best = 9, at = 0; for (let a = -30; a <= 60; a += 1) { const g = more ? [a, 26, 14] : [a, 34]; w.set(i, g); w.chain(i, ch); const h = Math.abs(up(ch[ch.length - 1]) - w.round * 0.45); if (h < best) { best = h; at = a; } } deg.push(more ? [at, 26, 14] : [at, 34]); }
  return { grip: { deg, c, hold: frame(Q4(), w.thumb, w.palm).invert(), spread: 7 }, high: up(c), tilt };
}

interface Line { x: number; z: number; a: number }
/** One of the two at the table, with their cue. */
class Player {
  readonly L: HandAt; /** how far they are bent down over the cue (0: standing) */ u = 0; down = false; /** the shot they are at */ line: Line | null = null; pull = 0.05; chalk = 0; private hold: Grip; private br: ReturnType<typeof bridge>; private stick: Grip; private fine: Grip; b = 0.27; private m = 0.09; private s = 1.12; private g = 0.94; long = false; private hy = 0; private fresh = true; private fall = { th: 1.05, dz: 0.45 }; private neckY = 0; readonly tip = V3(); readonly dir = V3(); private t = Math.random() * 9; private way: [number, number][] = []; speed = 0; private rot = 0; /** their own way of walking (the cast has one) */ private own: Actor3 | null; readonly low: number; private L0: Q[] = []; private hip0 = V3(); private aim = V3(); stroke = 0; lift = 0; private fore = 0;
  constructor(readonly fig: Me | Actor3, readonly cue: THREE.Object3D, readonly cube: THREE.Object3D, readonly rest: THREE.Object3D) {
    this.own = fig instanceof Actor3 ? fig : null; this.L = new HandAt(fig, 0); this.hold = fig.grip(1, 0.0138, { deep: 1.0, slant: 0.12 }); this.stick = fig.grip(0, 0.0115, { deep: 1.0, slant: 0.2, thumb: "along" }); this.fine = fig.grip(0, 0.0118, { deep: 1.22, slant: 0.05, thumb: "round" }); this.br = bridge(fig, 0); this.low = fig.p.J[FOOT].y; fig.p.J.forEach(() => this.L0.push(Q4())); fig.body = (p, dt) => this.pose(p, dt);
  }
  get root() { return this.fig.root; }
  get at() { return this.root.position; }
  // ---- walking
  put(x: number, z: number, rot: number) { this.way = []; this.speed = 0; this.rot = rot; this.root.position.set(x, 0, z); this.root.rotation.y = rot; this.own?.put(x, z, rot); }
  go(x: number, z: number, them: Player | null) { const end = this.goal; if (Math.hypot(end[0] - x, end[1] - z) < 0.03) return; this.way = wayRound(this.at.x, this.at.z, x, z, them ? { x: them.goal[0], z: them.goal[1] } : null); if (this.own) { this.own.put(this.at.x, this.at.z, this.root.rotation.y); for (const [a, b] of this.way) this.own.go(a, b); } }
  get goal(): [number, number] { const l = this.way[this.way.length - 1]; return this.walking && l ? l : [this.at.x, this.at.z]; }
  get walking() { return this.own ? this.own.walking : this.way.length > 0; }
  get left() { if (this.own) return this.own.left; let d = 0, x = this.at.x, z = this.at.z; for (const [a, b] of this.way) { d += Math.hypot(a - x, b - z); x = a; z = b; } return d; }
  /** The learner's steps (the cast's are figure.ts's). */
  private walk(dt: number, face: number, pace: number) { const r = this.root, left = this.left, to = this.way.length ? Math.min(pace, 0.3 + left * 2.6) : 0; this.speed = near(this.speed, to, dt, to > this.speed ? 6 : 10); let step = this.speed * dt, want = face; while (this.way.length && step > 0) { const [x, z] = this.way[0], d = Math.hypot(x - r.position.x, z - r.position.z); if (d <= step + 1e-4) { r.position.x = x; r.position.z = z; step -= d; this.way.shift(); } else { r.position.x += ((x - r.position.x) / d) * step; r.position.z += ((z - r.position.z) / d) * step; step = 0; } } if (!this.way.length) this.speed = Math.min(this.speed, 0.4); if (this.way.length && left > 0.1) { const [x, z] = this.way[0]; want = Math.atan2(x - r.position.x, z - r.position.z); if (this.way.length < 2) want += turnBy(want, face) * ss(0.7, 0.1, left); } const d = turnBy(r.rotation.y, want), v = clamp(d * 8, -6, 6); r.rotation.y += v * dt; return v; }

  /** Where they have to stand for a shot, how far back the hand lies, whether they need the rest. */
  plan(l: Line, balls: readonly Ball[], dt: number, set: boolean) {
    const p = this.fig.p, dx = -Math.sin(l.a), dz = -Math.cos(l.a), sE = edge(l.x, l.z, dx, dz), k = set ? 1 : 1 - Math.exp(-dt * 7), arm = p.armLen + 0.05, out = (() => { let lo = 0, hi = 4; for (let i = 0; i < 18; i++) { const q = (lo + hi) / 2, x = l.x + dx * q - dz * SIDEWAYS, z = l.z + dz * q + dx * SIDEWAYS; if (Math.abs(x) > TX + 0.16 || Math.abs(z) > TZ + 0.16) hi = q; else lo = q; } return hi; })();
    const free = (b: number) => { const x = l.x + dx * b, z = l.z + dz * b; let d = 9; for (const q of balls) if (q.id && !q.pocket) d = Math.min(d, Math.hypot(q.x - x + dz * 0.03, q.z - z - dx * 0.03)); return d; }, S = Math.max(0.68 + this.fall.dz, out), need = S - this.fall.dz - 0.12 - Math.sqrt(Math.max(0.05, arm * arm - 0.06)); const long = this.long ? need > 0.36 : need > 0.43; this.long = long;
    let b = long ? 0.26 : clamp(Math.max(0.27, need), 0.27, 0.42); if (free(b) < 0.085) { let best = free(b); for (const q of [0.24, 0.30, 0.21, 0.33, 0.18, 0.36, 0.40]) if (q >= need - 0.03 && free(q) > best + 0.004) { best = free(q); b = q; if (best > 0.09) break; } }
    // (how steep the cue is: over the hand, clear of the rail and of balls that lie behind)
    const base = b > sE - 0.035 ? RAIL : 0, hy = base ? R * 1.25 : R; let m = ((long ? REST.y : this.br.high) + base - hy) / b; if (sE < S) m = Math.max(m, (RAIL + 0.017 - hy) / Math.max(0.05, sE + 0.045)); for (const q of balls) { if (!q.id || q.pocket) continue; const s = (q.x - l.x) * dx + (q.z - l.z) * dz, t = Math.abs((q.x - l.x) * dz - (q.z - l.z) * dx); if (s > R * 2 && s < CUE && t < R + 0.012) m = Math.max(m, (2 * R + 0.011 - hy) / s); } m = clamp(m, 0.05, 0.34);
    this.b = mix(this.b, b, k); this.m = mix(this.m, m, k); this.hy = mix(this.hy, hy, k); this.s = set ? S : mix(this.s, S, k); this.g = mix(this.g, long ? clamp(this.s - 0.46, 0.94, 1.38) : clamp(0.93 + (this.s - 1.12) * 0.7, 0.9, 1.22), k); this.base = base;
    /* (they stand to the left of the line: the cue passes their right hip) */ return { x: l.x + dx * this.s - dz * SIDEWAYS, z: l.z + dz * this.s + dx * SIDEWAYS, rot: l.a };
  }
  private base = 0; private ch: V[] = [];

  // ---- the body: hips back, the back nearly level, the chin over the cue, the left foot ahead
  private pose(p: Puppet, dt: number) {
    this.t += dt; const k = ss(0, 1, this.u); if (k <= 0.001) { this.fig.lean = this.fig.side = this.fig.twist = 0; return; } for (let i = 0; i < 22; i++) this.L0[i].copy(p.L[i]); this.hip0.copy(p.hip); p.fk(); const f0 = [0, 1].map((s) => p.P[FOOT + s * SIDE].clone()), q0 = [0, 1].map((s) => p.G[FOOT + s * SIDE].clone()), leg = p.legLen, low = this.low, long = this.long, hipY = low + leg * (long ? 0.965 : 0.935), cueAt = (s: number) => Y + this.hy + this.m * s, neckY = long ? cueAt(this.s - 0.42) + 0.40 : cueAt(this.s - this.fall.dz) + 0.235, th0 = 1.42;
    const beta = long ? 0.12 : 0.36, axis = V3(Math.cos(beta), 0, Math.sin(beta)), spine = (th: number) => { const y = long ? 0.6 : 1, set = (b: number, x: number, r: number) => p.face(b, turn(0, r * y, 0, qb).premultiply(qa.setFromAxisAngle(axis, x))); p.hip.set(0, 0, 0); p.L[PEL].copy(turn(0, -0.62 * y, 0, qb)).premultiply(qa.setFromAxisAngle(axis, th * 0.52)); p.fk(0, 0); set(S1, th * 0.72, -0.56); p.fk(S1, S1); set(S2, th * 0.92, -0.50); p.fk(S2, S2); set(S3, th * 1.04, -0.42); p.fk(S3, NECK); const seat = vb.copy(p.seat).applyQuaternion(p.G[PEL]).add(p.P[PEL]); return va.copy(p.P[NECK]).sub(seat); };
    let lo = 0.1, hi = th0; for (let i = 0; i < 12; i++) { const q = (lo + hi) / 2; if (spine(q).y > neckY - hipY) lo = q; else hi = q; } const d = spine((lo + hi) / 2); this.fall.th = (lo + hi) / 2; this.fall.dz = near(this.fall.dz, d.z, dt, 10); this.neckY = neckY;
    // (the neck keeps the eyes over the cue)
    const look = 0.30 + this.m * 0.4, th = this.fall.th; p.hip.set(0.0, neckY - d.y, 0).sub(vb.copy(p.seat).applyQuaternion(p.G[PEL])); p.hip.x += 0.05; p.fk(0, S3); p.face(NECK, turn(0, -0.24, 0, qb).premultiply(qa.setFromAxisAngle(X1, mix(th, look, 0.42)))); p.fk(NECK, NECK); p.face(HEAD, turn(0, -0.03, 0.02, qb).premultiply(qa.setFromAxisAngle(X1, look))); p.fk();
    if (k < 1) { const h = p.hip.clone(); for (let i = 0; i < 6; i++) p.L[i].slerpQuaternions(this.L0[i], p.L[i], k); p.hip.lerpVectors(this.hip0, h, k); p.hip.y -= 0.05 * Math.sin(Math.PI * k); p.fk(); }
    // the feet stay flat where they stand
    for (const s of [0, 1] as const) { const to = vc.set(s ? -0.13 : 0.21, low, s ? -0.30 : 0.16); to.lerpVectors(f0[s], to, k); to.y = Math.max(low, mix(f0[s].y, low, k)) + 0.05 * Math.sin(Math.PI * k) * (s ? 0.4 : 1) * (this.down ? 1 : 0.6); const e = q0[s].slerp(turn(0, s ? -0.75 : 0.12, 0, qa), k), knee = V3(s ? -0.35 : 0.12, 0, 1); p.limb(THIGH + s * SIDE, to.clone(), knee, e.clone()); p.G[FOOT + s * SIDE].copy(e); p.L[FOOT + s * SIDE].copy(qb.copy(p.G[CALF + s * SIDE]).invert()).multiply(e); } p.fk();
  }
  /** Where cue and hands are, after the feet have their place and before the body moves. */
  private hands(dt: number) {
    const k = ss(0, 1, this.u), M = this.root; M.updateMatrixWorld(true); const l = this.line, stand = (x: number, y: number, z: number, o = V3()) => o.set(x, y, z).applyMatrix4(M.matrixWorld), sw = this.speedNow, walk = ss(0.1, 0.8, sw); this.lift = near(this.lift, walk, dt, 6);
    // standing: the butt on the floor beside the right foot, the hand round the shaft at the chest
    this.fore = near(this.fore, this.chalk > 0 && this.lift < 0.3 && k < 0.02 ? 1 : 0, dt, 4); const c = this.fore; /* (to chalk it they hold the cue before them) */
    const n = this.fig.p.J[S3].y * mix(0.92, 0.84, c), foot = stand(mix(-0.33, -0.60, c), 0.09 * this.lift + 0.002, mix(0.23, 0.36, c) + 0.02 * Math.sin(this.t * 0.4), V3()), up = V3(0.035 + 0.42 * c + 0.012 * Math.sin(this.t * 0.7), 1, -0.02 + 0.05 * c + 0.16 * this.lift).normalize().transformDirection(M.matrixWorld), H0 = foot.clone().addScaledVector(up, n), g0 = CUE - n, dir = this.dir.copy(up), H = V3().copy(H0); let g = g0;
    if (l && k > 0.001) { const d = V3(Math.sin(l.a), -this.m, Math.cos(l.a)).normalize(), T = V3(l.x, Y + this.hy, l.z).addScaledVector(V3(Math.sin(l.a), 0, Math.cos(l.a)), -this.pull); T.y += this.pull * this.m; const H1 = T.clone().addScaledVector(d, -this.g); qa.setFromUnitVectors(Z1, up); qb.setFromUnitVectors(Z1, d); this.dir.copy(Z1).applyQuaternion(qa.slerp(qb, k)); g = mix(g0, this.g, k); H.lerpVectors(H0, H1, k); H.y += 0.10 * Math.sin(Math.PI * k); }
    const T = this.tip.copy(H).addScaledVector(dir, g); this.cue.position.copy(T); this.cue.quaternion.setFromUnitVectors(Z1, dir); this.cue.updateMatrixWorld(true); const left = V3(1, 0, 0).transformDirection(M.matrixWorld), ahead = V3(0, 0, 1).transformDirection(M.matrixWorld);
    this.fig.reach[1] = { at: H.clone(), up: dir.clone(), palm: left.clone().multiplyScalar(1).addScaledVector(ahead, 0.55 * (1 - k)).addScaledVector(Y1, -0.10 * k).normalize(), grip: this.hold, k: 1, elbow: Y1.clone().multiplyScalar(mix(-0.9, this.long ? 0.1 : 1.0, k)).addScaledVector(left, mix(-0.5, this.long ? -1 : -0.42, k)).addScaledVector(ahead, mix(-0.5, -0.35, k)) };
    // the left hand: chalk on the tip, the cloth under the cue, the end of the rest, or nothing
    const chalk = this.chalk > 0 && k < 0.02 && this.lift < 0.3 && this.fore > 0.75; if (l && (this.down || this.u > 0.55)) this.L.idle = this.long ? this.onStick : this.onCloth; else this.L.idle = chalk ? this.onTip : null; this.L.speed = 1.25; if (this.L.idle === this.onCloth && this.u >= 1 && this.L.now) this.L.update(dt * 3); else this.L.update(dt);
    const holds = this.L.idle === this.onTip || (this.cube.visible && this.L.k > 0.25 && !l); this.cube.visible = holds && this.L.k > 0.2 && this.fig.short[0] < 0.015; if (this.cube.visible && this.L.now) { frame(qa, this.L.now.up, this.L.now.palm); this.cube.position.copy(this.L.now.at); this.cube.quaternion.setFromUnitVectors(Y1, V3(1, 0, 0).applyQuaternion(qa)); this.cube.quaternion.multiply(qb.setFromAxisAngle(Y1, 0.6 * Math.sin(this.t * 3.1))); }
    this.rest.visible = this.long && !!l && k > 0.02; if (this.rest.visible && l) { const p = this.stickAt(0, V3()), q = this.stickAt(REST.len, V3()); p.y -= 0.35 * (1 - k); q.y -= 0.35 * (1 - k); p.addScaledVector(left, 0.5 * (1 - k)); q.addScaledVector(left, 0.5 * (1 - k)); this.rest.position.copy(p); this.rest.quaternion.setFromUnitVectors(Z1, p.clone().sub(q).normalize()); }
  }
  get speedNow() { return this.own ? this.own.speed : this.speed; }
  /** the rest's stick, `d` metres from its head: under the cue in front, out to the left hand behind, over the rail */
  private stickAt(d: number, out: V) { const l = this.line!, sx = -Math.sin(l.a), sz = -Math.cos(l.a), sE = edge(l.x, l.z, sx, sz), t = Math.max(0.2, sE - this.b), rise = Math.min(0.09, (RAIL + 0.012) / t), off = 0.20 / 1.3; out.set(l.x + sx * (this.b + d), Y + 0.0015 + rise * d, l.z + sz * (this.b + d)); return out.addScaledVector(V3(-sz, 0, sx), -d * off * -1); }
  private onStick = (): Pose => { const d = clamp(this.s - this.b - 0.30, 0.5, REST.len - 0.08), at = this.stickAt(d, V3()), up = this.stickAt(d - 0.3, V3()).sub(at).normalize(), M = this.root.matrixWorld; at.y += 0.009; return { at, up, palm: V3(-0.55, -1, 0.1).transformDirection(M), grip: this.stick, elbow: V3(0.9, 0.2, -0.5).transformDirection(M) }; };
  private onCloth = (): Pose => { const l = this.line!, d = V3(Math.sin(l.a), 0, Math.cos(l.a)), left = V3(d.z, 0, -d.x), a = 0.36, f = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(left, -Math.sin(a)), th = left.clone().multiplyScalar(-Math.cos(a)).addScaledVector(d, -Math.sin(a)), t = this.br.tilt; return { at: V3(l.x, Y + this.hy + this.m * this.b, l.z).addScaledVector(d, -this.b), up: th, palm: f.multiplyScalar(Math.sin(t)).addScaledVector(Y1, -Math.cos(t)), grip: this.br.grip, elbow: left.multiplyScalar(0.9).addScaledVector(Y1, 0.1).addScaledVector(d, -0.4) }; };
  private onTip = (): Pose => { const M = this.root.matrixWorld, a = 0.45 * Math.sin(this.t * 3.1); return { at: this.tip.clone().addScaledVector(this.dir, 0.004), up: this.dir.clone(), palm: V3(-Math.cos(a), 0, 0.25 + Math.sin(a) * 0.6).normalize().transformDirection(M), grip: this.fine, elbow: V3(0.8, -0.7, 0.1).transformDirection(M) }; };

  /** One moment. `face`: which way they look when they stand; `look`: what they look at. */
  update(dt: number, f: { cam: THREE.PerspectiveCamera; h: number; face: number; look: V | null; ch?: Parameters<Actor3["update"]>[3]["ch"]; listen?: boolean; pace?: number; hero?: Stage["hero"] }) {
    this.u = clamp(this.u + (this.down ? dt / 0.52 : -dt / 0.6), 0, 1); if (this.u <= 0 && !this.down) { this.line = null; this.long = false; }
    if (this.own) { this.own.pace = f.pace ?? 1.7; this.hands(dt); this.own.update(dt, f.cam, f.h, { rot: f.face, look: f.look, ch: f.ch, listen: f.listen, shade: this.u > 0 ? 2 : 4 }); }
    else { const v = this.walk(dt, f.face, f.pace ?? 1.9), h = f.hero!; this.hands(dt); h.look = this.u > 0.3 ? null : f.look; h.update(dt, this.speed, v, f.cam, f.h); }
  }
  /** The shade under two feet that stand apart, and under whoever is bent over them. */
  readonly under = [contact(0.20, 0.38, 0.62), contact(0.20, 0.38, 0.62), contact(1.0, 0.95, 0.3)]; get apart() { return this.u > 0.35; }
  ground() { const M = this.root.matrixWorld, P = this.fig.p.P, [a, b, c] = this.under; for (const q of this.under) q.visible = this.apart; if (!this.apart) return; for (const [i, q] of [a, b].entries()) { va.copy(P[FOOT + i * SIDE]).applyMatrix4(M); vb.copy(P[FOOT + 1 + i * SIDE]).applyMatrix4(M); q.position.set(mix(va.x, vb.x, 0.62), 0.0135, mix(va.z, vb.z, 0.62)); q.rotation.y = Math.atan2(vb.x - va.x, vb.z - va.z); } c.position.set((a.position.x + b.position.x) / 2, 0.013, (a.position.z + b.position.z) / 2); c.rotation.y = this.root.rotation.y; }
  /** Their arms, back and head, for the shade on the table. */
  caps(U: Shade) {
    const on = this.u > 0.02, a = U.uCapA.value, b = U.uCapB.value, P = this.fig.p.P, M = this.root.matrixWorld, put = (i: number, p: V, q: V, r0: number, r1: number) => { a[i].set(p.x, p.y, p.z, r0); b[i].set(q.x, q.y, q.z, r1); }, w = (i: number, out: V) => out.copy(P[i]).applyMatrix4(M); if (!on) { for (const q of a) q.w = 0; return; }
    va.copy(this.tip).addScaledVector(this.dir, -CUE); put(0, this.tip, va, 0.006, 0.0145); for (const [i, s] of [[1, 0], [3, 1]] as const) { const o = s * SIDE; put(i, w(LOW + o, va), w(HAND + o, vb), 0.043, 0.028); vc.copy(this.fig.paw(s).along).applyQuaternion(this.fig.p.G[HAND + o]).transformDirection(M).multiplyScalar(0.085).add(vb); put(i + 1, vb, vc, 0.026, 0.024); } put(5, w(HEAD, va).addScaledVector(Y1, 0.05), w(HEAD, vb).addScaledVector(Y1, 0.09), 0.095, 0.095); put(6, w(NECK, va), w(PEL, vb), 0.13, 0.15); w(UP, va); w(LOW, vb); put(7, va, vb, 0.055, 0.045); if (a.length > 8) { const w0 = this.fig.paw(0), G = this.fig.p.G[HAND], at = this.fig.p.P[HAND]; for (let i = 1; i < 5; i++) { const c = w0.chain(i, this.ch), n = c.length; va.copy(c[n - 2]).applyQuaternion(G).add(at).applyMatrix4(M); vb.copy(c[n - 1]).applyQuaternion(G).add(at).applyMatrix4(M); put(7 + i, va, vb, w0.round, w0.round * 0.75); } } if (this.rest.visible) { va.copy(this.rest.position).setY(this.rest.position.y + 0.012); vb.copy(Z1).applyQuaternion(this.rest.quaternion).multiplyScalar(-REST.len).add(this.rest.position); put(4, va, vb, 0.009, 0.012); }
  }
  /** Bends down behind the ball, or gets up again and goes elsewhere. */
  settle() { this.u = this.down ? 1 : 0; this.L.forget(); }
  off() { this.L.forget(); this.fig.reach[1] = null; this.fig.body = null; this.cue.visible = this.cube.visible = this.rest.visible = false; for (const q of this.under) q.visible = false; }
  on() { this.fig.body = (p, dt) => this.pose(p, dt); this.cue.visible = true; this.u = 0; this.down = false; this.line = null; this.long = false; this.fresh = true; void this.fresh; void this.neckY; void this.aim; void this.rot; void UP; }
}

export function billiardsScene(S: Stage): Scene<BilliardsView> {
  const { r, tier, room, hero, cast } = S, pc = tier === "pc", root = new THREE.Group(); root.name = "real-billiards"; const U = makeShade(tier), T = new Things(r, room, [0.46, 0.40, 0.33], ["gloss", "oak", "brass", "leather", "cloth", "linen", "rubber"], 256), balls = new Balls(U, tier, room.look.box!, TABLE_EYE.pos.clone().multiplyScalar(0.8)), marks = new Marks(room.exposure), shade = shadeOnTable(U, tier), frills = pockets(T), chalk = makeChalk(T), rest = makeRest(T);
  const cues = [makeCue(T, "cue-mine", CUE_LOOKS.mine), makeCue(T, "cue-theirs", CUE_LOOKS.theirs)], cubes = [chalk, chalk.clone()], rests = [rest, rest.clone()]; root.add(shade, frills, balls.mesh, balls.behind, marks.group, ...cues, ...cubes, ...rests); for (const o of [...cubes, ...rests]) o.visible = false; const start = rack(401);
  const me = new Player(new Me(hero), cues[0], cubes[0], rests[0]); root.add(...me.under); for (const q of me.under) q.visible = false; let memo: Player | null = null, on = false; const own = new Set([MEMO]);
  /** Between two games: the balls racked, a cue lying on the table. */
  const quiet = () => { balls.forget(); balls.update(start, 0); marks.update(0, { aim: null, ball: null, pocket: null, targets: false, point: null }); for (const q of U.uCapA.value) q.w = 0; cues[1].visible = false; const c = cues[0], d = V3(0.42, -0.028, -0.9).normalize(); c.visible = true; c.position.set(0.30, Y + 0.0075, 0.02); c.quaternion.setFromUnitVectors(Z1, d); c.position.y += 0.012; vb.copy(c.position).addScaledVector(d, -CUE); U.uCapA.value[0].set(c.position.x, c.position.y, c.position.z, 0.006); U.uCapB.value[0].set(vb.x, vb.y, vb.z, 0.0145); };
  room.scene.add(root); quiet(); const others = () => room.scene.children.filter((o) => o !== room.group && !(o as THREE.Light).isLight);
  const ready = (async () => { await warm(r, pc, root, room.scene, new THREE.PerspectiveCamera()).catch(() => undefined); await breath(); balls.mirror(r, room.scene, others()); })();
  // ---- the camera: the game's own while one chooses and aims (its panels and taps go by it); lower down while the balls roll or Don Memo
  // plays; before and after the match one for the two of them
  const mineCam = new THREE.PerspectiveCamera(), kk = { low: 0, talk: 0 }; let from = 1, turnTo = 1; let said = 0; interface Shot { pos: V; q: Q; tan: number; x: number; y: number }
  const shotOf = (c: THREE.PerspectiveCamera): Shot => ({ pos: c.position.clone(), q: c.quaternion.clone(), tan: Math.tan((c.fov * Math.PI) / 360) / c.zoom, x: c.view?.enabled ? c.view.offsetX : 0, y: c.view?.enabled ? c.view.offsetY : 0 }), blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: a.pos.clone().lerp(b.pos, k), q: a.q.clone().slerp(b.q, k), tan: mix(a.tan, b.tan, k), x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });
  /** A camera at `pos` looking to `to`, so that everything in `see` lies in the free part `a` of the screen (`above`: with so much over it). */
  const fitted = (pos: V, to: V, see: V[], a: { left: number; top: number; width: number; height: number }, above: number, w: number, h: number): Shot => { const c = mineCam; c.position.copy(pos); c.up.set(0, 1, 0); c.lookAt(to); c.fov = 45; c.aspect = w / h; c.zoom = 1; c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(true); let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9; for (const p of see) { va.copy(p).project(c); const x = (va.x * w) / 2, y = (-va.y * h) / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const k = Math.min((a.width - 16) / (x1 - x0), (a.height - 16 - above) / (y1 - y0)), tan = Math.tan((45 * Math.PI) / 360) / k; return { pos: pos.clone(), q: c.quaternion.clone(), tan, x: ((x0 + x1) / 2) * k + w / 2 - (a.left + a.width / 2), y: ((y0 + y1) / 2) * k + h / 2 - (a.top + a.height / 2 + above / 2) }; };
  const BED = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [-0.03, 0.06].map((y) => V3(x * TX, Y + y, z * TZ))));
  const film = (f: Frame<BilliardsView>, low: boolean, talk: boolean) => {
    const c = f.cam, w = f.size.x, h = f.size.y, A0 = f.now.area, a = A0 && A0.width > 40 ? A0 : { left: 0, top: 0, width: w, height: h }, tall = w < h, t = S.time.value; if (f.fresh) { kk.low = low ? 1 : 0; kk.talk = talk ? 1 : 0; } kk.low = clamp(kk.low + (low ? f.dt / 1.7 : -f.dt / 0.8), 0, 1); kk.talk = clamp(kk.talk + (talk ? f.dt / 1.2 : -f.dt / 0.9), 0, 1); if (c.userData.fixed || (kk.low <= 0 && kk.talk <= 0)) return; let s = shotOf(c);
    if (kk.low > 0 && kk.talk < 1) s = blend(s, fitted(tall ? V3(0.55 * from, 3.3, 3.35) : V3(1.36 * from, 2.42 + 0.02 * Math.sin(t * 0.23), 3.16), V3(0, Y, 0), BED, a, tall ? 0 : a.height * 0.26, w, h), ss(0, 1, kk.low));
    if (kk.talk > 0) { const [p, q] = memo ? [memo.at, me.at] : [me.at, me.at], see = [V3(p.x + 0.3, 1.9, p.z), V3(p.x + 0.35, 0.95, p.z), V3(q.x - 0.22, 1.95, q.z), V3(q.x - 0.1, 0.95, q.z), V3(0.1, Y, 0.1)]; s = blend(s, fitted(tall ? V3(1.45 + 0.03 * Math.sin(t * 0.21), 1.74, 2.5) : V3(1.30 + 0.04 * Math.sin(t * 0.21), 1.58 + 0.012 * Math.sin(t * 0.33), 1.75), V3(-0.25, 1.12, -0.8), see, a, 0, w, h), ss(0, 1, kk.talk)); }
    c.position.copy(s.pos); c.quaternion.copy(s.q); c.zoom = 1; c.fov = (Math.atan(s.tan) * 360) / Math.PI; c.aspect = w / h; c.setViewOffset(w, h, s.x, s.y, w, h); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  };
  let goal = { x: 0, z: 0, rot: 0 }, place: import("../cast/life").Place | null = null, was = "", opening = true, after = 0, last: Line | null = null, side = "", spot: Record<"me" | "memo", number> = { me: 0, memo: 0 }, pull = 0.05, through = 0;
  /** The waiting place that is not in the other one's way. */
  const wait = (who: "me" | "memo", one: Player, other: Player | null) => { const L = SPOTS[who], [ox, oz] = other ? other.goal : [9, 9], off = (i: number) => Math.hypot(L[i][0] - ox, L[i][1] - oz); let i = spot[who]; if (off(i) < 0.95) { i = L.findIndex((_, j) => off(j) > 1.05); if (i < 0) i = 0; spot[who] = i; } one.go(L[i][0], L[i][1], other); };
  const face = (p: Player, x: number, z: number) => Math.atan2(x - p.at.x, z - p.at.z), eyes = V3();
  const scene: Scene<BilliardsView> & { who(): (Player | null)[] } = {
    ready, own, who: () => [me, memo],
    enter() { on = true; root.visible = true; const n = cast.get(MEMO); if (n) { place = n.place; n.place = { pose: "stand" }; } if (n && !memo) { n.work = null; memo = new Player(new Actor3(n, walkOf(hero), r), cues[1], cubes[1], rests[1]); root.add(...memo.under); } (me.fig as Me).on(); me.on(); memo?.on(); hero.things = false; hero.chat = false; was = side = ""; opening = true; after = 0; last = null; spot = { me: 0, memo: 0 }; me.put(...SPOTS.me[0], 1.9); if (memo) { memo.put(...SPOTS.memo[0], -0.3); } balls.forget(); },
    leave() { if (!on) return; on = false; me.off(); (me.fig as Me).off(); memo?.off(); if (memo && place) (memo.fig as Actor3).npc.place = place; hero.things = true; hero.look = null; hero.chat = false; quiet(); },
    update(f): Lens {
      const v = f.now, dt = f.dt, aiming = v.phase === "aim" || v.phase === "break", talk0 = v.phase === "reply" || v.phase === "result", cue = v.balls[0]; hero.ground = () => 0;
      // (a new rack: everybody back to the beginning)
      const racked = cue.z === START && cue.x === 0 && !cue.pocket && v.balls[1].z === SPOT; if (v.phase === "group" || (v.phase === "intro" && racked)) { if (!opening && was !== "break") { opening = true; me.down = false; if (memo) memo.down = false; balls.forget(); } } else opening = false; if (v.phase !== was) { if (was === "rolling" || v.phase === "rolling") after = 0; was = v.phase; }
      balls.update(v.balls, dt); const s = v.shown, aim = s.aim && aiming ? { from: cue, angle: v.angle, ...aimGuide(cue, v.angle, v.balls as Ball[]) } : null; marks.update(dt, { aim, ball: s.ball, pocket: s.pocket, targets: s.targets, point: s.point });
      // ---- who plays now, and at which ball
      const mine = v.side === "learner", one = mine ? me : memo, other = mine ? memo : me, striking = v.stroke !== null, plays = aiming || v.phase === "feedback" || striking; if (v.side !== side) { side = v.side; for (const p of [me, memo]) if (p) p.down = false; }
      if (plays && one) { last = { x: cue.x, z: cue.z, a: v.angle }; through = 0; const far = s.cue ? s.cue.pull : R + 0.022, feel = aiming && v.power < 0.02 ? 0.012 + 0.012 * Math.sin(S.time.value * 2.3) * (0.5 + 0.5 * Math.sin(S.time.value * 0.7)) : 0; pull = near(pull, clamp(R + 0.012 + (far - R) * 0.82 + feel, R, one.b - 0.03), dt, striking ? 60 : 14);
        const was0 = one.line, moved = one.down || one.u > 0 ? was0 : null, l = last, turned = moved ? Math.abs(turnBy(moved.a, l.a)) : 9; if (one.down && moved && (turned > 0.5 || Math.hypot(moved.x - l.x, moved.z - l.z) > 0.05)) one.down = false;
        // (they get up only for a longer way round; a little further they shift where they are)
        if (one.u <= 0 || one.down) { const p = one.plan(l, v.balls, dt, !one.down); if (one.down) { one.line = l; const k = 1 - Math.exp(-dt * 9); one.at.x += (p.x - one.at.x) * k; one.at.z += (p.z - one.at.z) * k; one.root.rotation.y += turnBy(one.root.rotation.y, p.rot) * k; } else { one.go(p.x, p.z, other); const there = !one.walking && Math.hypot(one.at.x - p.x, one.at.z - p.z) < 0.05; if (there && Math.abs(turnBy(one.root.rotation.y, p.rot)) < 0.2) { one.down = true; one.line = l; } else if (striking) { one.put(p.x, p.z, p.rot); one.down = true; one.line = l; one.settle(); } } goal = p; }
        else if (striking) { const p = one.plan(l, v.balls, dt, true); one.put(p.x, p.z, p.rot); one.down = true; one.line = l; one.settle(); }
        one.pull = pull; one.chalk = 0; if (striking && one.u < 1) one.u = 1; after = 0;
      } else if (one && v.phase === "rolling") { after += dt; through = near(through, after < 0.5 ? 1 : 0.4, dt, after < 0.2 ? 26 : 4); one.pull = R - 0.135 * through; if (after > 0.75) one.down = false; } else if (one) one.down = false;
      // (the camera goes to the side where nobody leans over the table before it)
      if (opening) turnTo = 1; else if (plays && one) { if (goal.z > 0.5 && goal.x > 0.34) turnTo = -1; else if (goal.x < 0.14 || goal.z < 0.3) turnTo = 1; } from = near(from, turnTo, dt, 2.6); TABLE_NOW.eye.x = TABLE_NOW.x * from;
      // ---- everybody else stands by, chalks the cue, looks on
      const goer = plays ? one : null; for (const [who, p] of [["me", me], ["memo", memo]] as const) { if (!p || p === goer || p.down || p.u > 0.25) continue; const q = p === me ? memo : me; if (p === one && v.phase === "rolling") { if (after > 1.3) wait(who, p, null); } else wait(who, p, q); }
      const T0 = S.time.value, chalks = v.phase === "call" || v.phase === "tina" || v.phase === "listen" || v.phase === "intro"; if (one && !plays) one.chalk = chalks && !opening && T0 % 10 < 5.4 ? 1 : 0; if (other) other.chalk = 0;
      const rolls = v.phase === "rolling" ? v.balls.reduce((a, b) => (Math.hypot(b.vx, b.vz) > Math.hypot(a.vx, a.vz) ? b : a), cue) : cue, on2 = va.set(rolls.x, Y, rolls.z).clone(), said1 = ((v.opponent as unknown as { talking?: number } | undefined)?.talking ?? 0) > 0; said = near(said, said1 || opening || talk0 ? 1 : 0, dt, 4); eyes.copy(hero.head).setY(hero.head.y + 0.05); const his = memo ? (memo.fig as Actor3).npc.head.getWorldPosition(V3()).add(V3(0, 0.07, 0)) : null, hurry = v.phase === "feedback" && v.delay > 0.6 ? clamp((memo?.left ?? 0) / Math.max(0.25, v.delay - 0.62), 1.7, 3.4) : 2.0;
      const at = (p: Player, o: Player | null) => (p === one && last && plays ? goal.rot : (opening || talk0) && o ? face(p, o.at.x, o.at.z) : face(p, on2.x, on2.z)); me.update(dt, { cam: f.cam, h: f.size.y, face: at(me, memo), look: said > 0.5 && his ? his : on2, hero, pace: mine && plays ? 2.3 : 1.7 }); memo?.update(dt, { cam: f.cam, h: f.size.y, face: at(memo, me), look: said > 0.5 ? eyes : on2, ch: v.opponent as Parameters<Actor3["update"]>[3]["ch"], pace: hurry });
      const caps = me.u > 0.02 ? me : memo && memo.u > 0.02 ? memo : me; caps.caps(U); const interlude = v.phase === "rolling" || v.phase === "feedback" || v.phase === "tina" || v.phase === "intro"; film(f, interlude, opening || talk0); balls.hidden(f.cam.position); me.ground(); memo?.ground(); return { focus: 0 };
    },
    get mine() { return me.apart; }, feet: () => (memo && !memo.apart ? [[memo.at.x, memo.at.z, memo.root.rotation.y, false]] : []),
    dispose() { this.leave(); memo?.L.forget(); root.removeFromParent(); balls.dispose(); marks.dispose(); shade.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); T.dispose(); },
  };
  return scene;
}
