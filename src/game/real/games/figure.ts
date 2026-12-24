// People at work in the small games: whoever plays (the learner) and whom one plays with keep their own way of standing,
// and over it their hands go where they are needed, close round things and let go again; the cast can walk here too. All
// places are given in the world; the arms are bent by the same puppet as the drivers' (cars/puppet.ts).
import * as THREE from "three";
import type { Npc } from "../cast";
import { fingersOf } from "../cars/fingers";
import { CLA, FOOT, HAND, LOW, Paw, Puppet, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, clamp, frame, mix, near, ss, turn, type Q, type V } from "../cars/puppet";
import type { Hero } from "../hero";
import type { Clip } from "../hero-move";
import { BEND } from "../hero-wear";
import type { Speech } from "../person";

/** Fingers closed round a bar: `c` the bar's middle line where the hand has it and `d` its way (from the wrist, the hand at
 *  rest; it runs towards the thumb), `hold` for turning the hand so that the bar lies as wanted. */
export interface Grip { deg: number[][]; c: V; hold: Q; /** how far the fingers are apart (degrees between two of them) */ spread?: number }
/** What a hand is asked to do. `at`: where the bar's middle (or, without a bar, the middle of the palm) is to be, `up`: the
 *  bar's way towards the thumb, `palm`: where the palm looks, `k`: how much of it (0: their own way), `elbow`: where the elbow goes. */
export interface Reach { at: V; up: V; palm: V; grip: Grip; k: number; open?: number; elbow?: V }
const m4 = new THREE.Matrix4(), q0 = Q4(), q1 = Q4(), q2 = Q4(), v0 = V3(), v1 = V3(), X = V3(1, 0, 0), Y = V3(0, 1, 0);
/** straightened fingers, for a hand that is about to close */
const OPEN = [[0, -14, -6, 0], [-6, -4, -2], [-5, -4, -2], [-5, -4, -2], [-6, -4, -2]];
export const FLAT: number[][] = [[4, 4, 4, 0], [2, 6, 4], [3, 7, 5], [4, 8, 6], [6, 9, 7]];

export abstract class Figure {
  readonly p: Puppet; private grips = new Map<string, Grip>(); /** how far they lean ahead, to their left, and turn to their left (rad) */ lean = 0; side = 0; twist = 0; /** what the hands do: left, right (null: nothing) */ readonly reach: [Reach | null, Reach | null] = [null, null]; /** how far a hand fell short of its place (m) */ short = [0, 0];
  protected world = new THREE.Matrix4(); protected inv = new THREE.Matrix4(); abstract readonly root: THREE.Object3D;
  constructor(p: Puppet) { this.p = p; }
  paw(s: 0 | 1) { return this.p.hands[s]!; }
  /** The fingers round a bar of radius `r`; `slant`: how much it runs across the palm towards the fingertips. `deep`: 0.93 at the finger roots, more: held in the fingers. `off`: so much further from the palm's bones, `fat`: so much thicker are the fingers than the hand's bones say (m; measured on the skin, tools/real/barista-hold.mjs). */
  grip(s: 0 | 1, r: number, o: { slant?: number; deep?: number; thumb?: "round" | "along"; off?: number; fat?: number } = {}): Grip {
    const fat = o.fat ?? 0, key = `${s}:${r}:${o.slant ?? 0.1}:${o.deep ?? 0.93}:${o.thumb ?? ""}:${o.off ?? 0}:${fat}`; let g = this.grips.get(key); if (g) return g; const w = this.paw(s), sl = o.slant ?? 0.1, d = w.thumb.clone().multiplyScalar(Math.cos(sl)).addScaledVector(w.along, Math.sin(sl)), c = w.along.clone().multiplyScalar(w.deep * (o.deep ?? 0.93)).addScaledVector(w.palm, w.thick + r + 0.0005 + (o.off ?? 0));
    const th = o.thumb === "along" ? c.clone().addScaledVector(d, 0.062).addScaledVector(w.palm, -(r + fat + w.round) * 0.2).addScaledVector(w.along, -(r + fat + w.round) * 0.95) : c.clone().addScaledVector(d, 0.030).addScaledVector(w.palm.clone().multiplyScalar(0.72).addScaledVector(w.along, -0.69).normalize(), r + fat + w.round * 1.1);
    g = { deg: w.close(c, d, r + fat, th), c, hold: frame(Q4(), d, w.palm).invert() }; this.grips.set(key, g); return g;
  }
  /** A flat hand: lying on something, pushing. */
  flat(s: 0 | 1): Grip { const key = "flat" + s; let g = this.grips.get(key); if (!g) { const w = this.paw(s); this.grips.set(key, (g = { deg: FLAT, c: w.along.clone().multiplyScalar(w.deep * 0.9).addScaledVector(w.palm, w.thick + 0.001), hold: frame(Q4(), w.thumb, w.palm).invert() })); } return g; }
  /** (degrees found on the skin itself: fingers and thumb just meet board and rim; tools/real/barista-hold.mjs) */ static UNDER: number[][] = [[-5, 27, 0, 0], [-23, -7, -6], [-27, -7, -6], [-31, -7, -6], [-35, -7, -6]]; static TOUCH: number[][] = [[16, 6, 10, 6], [25, 20, 12], [24, 22, 10], [30, 26, 15], [36, 28, 16]];
  /** A tray carried by its edge: the fingers' ends under it, the palm a little lower, the thumb on the rim. The edge runs towards the thumb, its lower corner lies where the fingers begin; `off`: how far under it the palm is. */
  under(s: 0 | 1, off = 0.025): Grip {
    const key = `under${s}:${off}`; let g = this.grips.get(key); if (!g) { const w = this.paw(s); this.grips.set(key, (g = { deg: Figure.UNDER, c: w.along.clone().multiplyScalar(w.deep * 1.05).addScaledVector(w.palm, w.thick + 0.0008 + off), hold: frame(Q4(), w.thumb, w.palm).invert() })); } return g;
  }
  /** The tips of the first two fingers laid on something, the hand arched over it: `c` is where their pads touch. */
  touch(s: 0 | 1, off = 0): Grip {
    const key = `touch${s}:${off}`; let g = this.grips.get(key); if (g) return g; const w = this.paw(s), deg = Figure.TOUCH, c = V3(); w.lay(deg); for (const i of [1, 2]) { const q = w.chain(i), n = q.length - 1, d = q[n].clone().sub(q[n - 1]).normalize(), out = w.palm.clone().addScaledVector(d, -w.palm.dot(d)).normalize(); c.addScaledVector(q[n - 1].clone().lerp(q[n], 0.62).addScaledVector(out, w.round * 0.92 + off), 0.5); }
    g = { deg, c, hold: frame(Q4(), w.thumb, w.palm).invert() }; this.grips.set(key, g); return g;
  }
  /** Lays what the hands do over the pose that `p` has now. */
  protected work() {
    const p = this.p; if (this.lean || this.side || this.twist) { for (const [b, k] of [[S1, 0.34], [S2, 0.36], [S3, 0.30]] as const) p.L[b].premultiply(turn(this.lean * k, this.twist * k, -this.side * k, q0)); p.L[4].premultiply(turn(-this.lean * 0.45, 0, this.side * 0.4, q0)); } p.fk(); this.root.updateWorldMatrix(true, false); this.world.copy(this.root.matrixWorld); this.inv.copy(this.world).invert();
    for (const s of [0, 1] as const) {
      const h = this.reach[s]; if (!h || h.k <= 0) { this.short[s] = 0; continue; } const b = UP + s * SIDE, sd = s ? -1 : 1, keep = [CLA + s * SIDE, b, b + 1, b + 2].map((i) => p.L[i].clone()), g = h.grip, up = v0.copy(h.up).transformDirection(this.inv).clone(), palm = v1.copy(h.palm).transformDirection(this.inv).clone(), G = frame(Q4(), up, palm).multiply(g.hold), P = h.at.clone().applyMatrix4(this.inv).sub(g.c.clone().applyQuaternion(G)), pole = h.elbow ? h.elbow.clone().transformDirection(this.inv) : V3(sd * 0.55, -1, -0.25);
      // (the shoulder goes along with an arm that reaches ahead or up)
      const cl = CLA + s * SIDE, a = P.clone().sub(p.P[b]), far = clamp(a.length() / p.armLen, 0, 1.12); a.normalize().applyQuaternion(q1.copy(p.G[S3]).invert()); turn(0, -sd * clamp(a.z * 0.42, -0.25, 0.36) * ss(0.62, 1.0, far), sd * clamp((a.y + 0.35) * 0.3, -0.08, 0.32), p.L[cl], "ZYX"); p.fk(cl, cl);
      this.short[s] = p.limb(b, P, pole, G); if (h.k < 1) { const k = ss(0, 1, h.k); keep.forEach((q, i) => { const j = i ? b + i - 1 : cl; p.L[j].copy(q.slerp(p.L[j], k)); }); p.fk(cl, b + 2); }
    }
  }
  /** Bends the fingers of hand `s` for what it does (over `was`, how they lie by themselves). */
  protected close(s: 0 | 1, rest: number[][]) { const h = this.reach[s], w = this.paw(s); if (!h || h.k <= 0) w.lay(rest); else { const k = ss(0.15, 0.9, h.k), o = h.open ?? 0; w.lay(rest, h.grip.deg, k, (h.grip.spread ?? 0) * k); if (o > 0) w.lay(h.grip.deg.map((x, i) => x.map((y, j) => mix(rest[i][j] ?? 0, y, k))), OPEN, o); } }
}
const REST = [[8, 4, 6, 0], [10, 16, 9], [12, 18, 11], [14, 20, 12], [16, 21, 12]];

/** The learner. `on()` before the game, `off()` after it; what they do goes over their own way of standing. */
export class Me extends Figure {
  readonly root: THREE.Object3D; private f: { paw: Paw; bones: THREE.Bone[][]; at: number[][] | null }[]; /** (a pose of the whole body laid over the standing one, before the hands) */ body: ((p: Puppet, dt: number) => void) | null = null;
  constructor(readonly hero: Hero) { const J = hero.move.J.map((j) => [j.x, j.y, j.z]), p = new Puppet(J.slice(0, 22), (hero.move.parents as number[]).slice(0, 22)), skin = hero.root.getObjectByName("hero-skin") as THREE.SkinnedMesh; super(p); this.root = hero.root; this.f = [0, 1].map((s) => fingersOf(skin, J, HAND + s * SIDE)); p.hands = this.f.map((f) => f.paw); }
  on() {
    this.hero.over = (dt, m) => { const p = this.p; for (let i = 0; i < p.n; i++) p.L[i].copy(m.L[i]); p.hip.copy(m.hip).add(p.J[0]); this.body?.(p, dt); this.work(); if (this.folds) this.bend(); for (let i = 0; i < p.n; i++) m.L[i].copy(p.L[i]); m.hip.copy(p.hip).sub(p.J[0]); for (const s of [0, 1] as const) { if (!this.reach[s] || this.reach[s]!.k <= 0) continue; this.close(s, REST); const f = this.f[s]; f.paw.turns.forEach((q, i) => q.forEach((t, k) => { f.bones[i][k].quaternion.copy(t); if (f.at) m.L[f.at[i][k]].copy(t); })); } };
  }
  /** their shirt lies in folds where they bend (for games that show them from near) */ folds = false;
  private bend() { const p = this.p; for (const s of [0, 1] as const) { const u = UP + s * SIDE, a = v0.subVectors(p.P[u + 1], p.P[u]).normalize(), b = v1.subVectors(p.P[u + 2], p.P[u + 1]).normalize(), up = a.y; BEND[s].set(p.J[u + 1].x, p.J[u + 1].y, p.J[u + 1].z, ss(0.25, 1.5, a.angleTo(b))); BEND[s + 2].set(p.J[u].x, p.J[u].y, p.J[u].z, 0.25 + 0.75 * ss(-0.98, -0.25, up)); } BEND[4].set(ss(0.02, 0.34, this.lean), ss(0.04, 0.3, Math.abs(this.twist)), 0, 1); }
  off() { BEND[4].w = 0; this.hero.over = null; this.reach[0] = this.reach[1] = null; this.lean = this.side = this.twist = 0; this.f.forEach((f) => f.bones.forEach((q) => q.forEach((b) => b.quaternion.identity()))); }
}

/** One of the cast (cast.ts), who here also walks and takes things. Give them their place with `go`, then `update` each frame. */
export class Actor3 extends Figure {
  readonly root: THREE.Object3D; /** (a pose of the whole body laid over their own, before the hands) */ body: ((p: Puppet, dt: number) => void) | null = null; private bones: THREE.Bone[]; private phase = 0; private walk = 0; private at: V[] = []; private live: Speech; private says = false; speed = 0; /** how fast they walk (m/s) */ pace = 1.62; private turnV = 0; private n = 0; private sole: number;
  constructor(readonly npc: Npc, private clip: Clip, private r: THREE.WebGLRenderer) {
    const L = npc.life as unknown as { J: [number, number, number][]; hands: { fingers: { t: V }[] }[] }, info = npc.root.children[0] as THREE.Bone, all: THREE.Bone[] = []; info.traverse((o) => { if ((o as THREE.Bone).isBone) all.push(o as THREE.Bone); }); const sk = (npc.root.children.find((o) => (o as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh).skeleton.bones, par = sk.slice(0, 22).map((b) => sk.indexOf(b.parent as THREE.Bone)), p = new Puppet(L.J.slice(0, 22), par);
    super(p); this.root = npc.root; this.bones = sk; p.hands = [0, 1].map((s) => { const j = L.J.slice(22 + s * 10, 32 + s * 10); return new Paw(s ? -1 : 1, V3(...L.J[HAND + s * SIDE]), [0, 1, 2, 3, 4].map((i) => [V3(...j[i * 2]), V3(...j[i * 2 + 1])]), L.hands[s].fingers.map((f) => f.t.clone())); }); const f = () => new Float32Array(1); this.live = { rate: 0, n: 1, open: f(), wide: f(), round: f(), teeth: f(), loud: f() }; this.sole = L.J[FOOT][1];
  }
  /** They stand there now. */
  put(x: number, z: number, rot: number) { this.at.length = 0; this.root.position.set(x, 0, z); this.root.rotation.y = rot; this.speed = this.walk = 0; }
  /** They walk there next (after where they are on their way to already). */
  go(x: number, z: number) { const l = this.at[this.at.length - 1] ?? this.root.position; if (Math.hypot(l.x - x, l.z - z) > 0.02) this.at.push(V3(x, 0, z)); }
  get walking() { return this.at.length > 0; }
  get left() { let d = 0, p = this.root.position as V; for (const q of this.at) { d += Math.hypot(q.x - p.x, q.z - p.z); p = q; } return d; }
  /** `rot`: which way they look once they stand; `ch`: the game's figure, for the mouth. */
  update(dt: number, cam: THREE.PerspectiveCamera, height: number, o: { rot: number; look: V | null; ch?: { talking?: number; mouthOpen?: number; vowel?: (() => number | null) | null }; listen?: boolean; hurry?: number; shade?: number }) {
    const n = this.npc, r = this.root, says = (o.ch?.talking ?? 0) > 0, w = o.ch?.mouthOpen ?? 0, q = o.ch?.vowel?.() ?? 0.4, L = this.live; L.open[0] = w * 0.95; L.loud[0] = w; L.round[0] = w * q * 0.8; L.wide[0] = w * (1 - q) * 0.7; L.teeth[0] = w * (1 - q) * 0.35; if (says !== this.says) { this.says = says; n.say(says ? L : null, () => 0); }
    // ---- the way: round its corners, slower at its end
    const left = this.left, to = this.at.length ? Math.min(this.pace * (o.hurry ?? 1), 0.35 + left * 2.2) : 0; this.speed = near(this.speed, to, dt, to > this.speed ? 5 : 9); let want = o.rot, step = this.speed * dt; while (this.at.length && step > 0) { const a = this.at[0], d = Math.hypot(a.x - r.position.x, a.z - r.position.z); if (d <= step + 1e-4) { r.position.x = a.x; r.position.z = a.z; step -= d; this.at.shift(); } else { r.position.x += ((a.x - r.position.x) / d) * step; r.position.z += ((a.z - r.position.z) / d) * step; step = 0; } }
    if (this.at.length && left > 0.12) { const a = this.at[0], d = Math.hypot(a.x - r.position.x, a.z - r.position.z), b = this.at[1], k = b ? ss(0.55, 0, d) * 0.5 : 0; v0.set(a.x - r.position.x, 0, a.z - r.position.z).normalize(); if (b) v0.lerp(v1.set(b.x - a.x, 0, b.z - a.z).normalize(), k); want = Math.atan2(v0.x, v0.z); if (!b) want += turnBy(want, o.rot) * ss(0.7, 0.1, left); } const dy = turnBy(r.rotation.y, want); this.turnV = near(this.turnV, clamp(dy * 7, -5, 5), dt, 12); r.rotation.y += this.turnV * dt;
    n.look = o.look; n.listen = !!o.listen && !says; n.update(dt, cam, height); const p = this.p, B = this.bones; for (let i = 0; i < 22; i++) p.L[i].copy(B[i].quaternion); p.hip.copy(B[0].position);
    // ---- steps, as recorded (the learner's walk), on legs of their own length
    const s = this.speed + Math.min(0.5, Math.abs(this.turnV) * 0.12) * (1 - ss(0, 0.5, this.speed)); this.walk = near(this.walk, ss(0.08, 0.5, s), dt, 9); if (this.walk > 0.004) { const C = this.clip, k = p.legLen / 0.86, m = C.metres * k * mix(0.72, 1, ss(0.4, 1.4, s)); this.phase = (this.phase + (s * dt) / m) % 1; const f = this.phase * C.n, a = Math.floor(f) % C.n, b = (a + 1) % C.n, u = f - Math.floor(f), W = this.walk, calm = mix(0.72, 1, ss(0.4, 1.4, s)); for (let i = 0; i < 22; i++) { const j = (a * 22 + i) * 4, e = (b * 22 + i) * 4; q1.fromArray(C.q as unknown as number[], j); q2.fromArray(C.q as unknown as number[], e); q1.slerp(q2, u); const part = i === 4 || i === 5 ? 0.12 : i === 1 || i === 2 || i === 3 ? 0.55 : i % 8 === 7 || i % 8 === 0 || i === 9 || i === 17 ? 0.85 : 1; if (i >= THIGH && (i < CLA + SIDE || i >= THIGH + SIDE) && calm < 1) q1.slerp(q0.identity(), 1 - calm); p.L[i].slerp(q1, W * part); }
      p.fk(); let low = 9; for (const j of [FOOT, FOOT + SIDE]) low = Math.min(low, p.P[j].y - p.J[j].y, p.P[j + 1].y - p.J[j + 1].y); p.hip.y -= low * W + (1 - W) * Math.min(0, low); void this.sole; }
    // (whoever carries something with both hands keeps still above the hips)
    this.body?.(p, dt); this.work(); B[0].position.copy(p.hip); for (let i = 0; i < 22; i++) B[i].quaternion.copy(p.L[i]); for (const s2 of [0, 1] as const) if (this.reach[s2]?.k) { const rest = REST.map((x) => x.slice(0, 2)); this.close(s2, rest); this.paw(s2).turns.forEach((t, i) => t.forEach((x, k) => B[22 + s2 * 10 + i * 2 + k].quaternion.copy(x))); } r.updateMatrixWorld(true);
    if (++this.n % (o.shade ?? 3) === 0 || this.n < 3) n.shadow(this.r);
  }
  /** a place before them, in the world: x to their left, y up, z ahead */
  before(x: number, y: number, z: number, out = V3()) { return out.set(x, y, z).applyMatrix4(this.root.matrixWorld); }
  dispose() { this.npc.dispose(); }
}
export const turnBy = (a: number, b: number) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
/** The learner's recorded walk, for the others. */
export const walkOf = (h: Hero) => h.move.clips.walk;
export { LOW, X, Y };
