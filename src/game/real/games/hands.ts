// What a hand does, step by step: it goes to a thing, closes round it, carries it, tips it over a cup, puts it back. Used by
// the scenes of the small games over figure.ts. A thing says where it is to be held (`Handle`); it then follows the hand.
import * as THREE from "three";
import { Q4, V3, frame, mix, ss, type V } from "../cars/puppet";
import type { Figure, Grip } from "./figure";

/** Where a thing is held, in its own room: the bar's middle, its way towards the thumb, where the palm looks, how thick it is. `by`: not a bar but an edge
 *  with the fingers under it, or only touched with the fingertips. */
export interface Handle { p: V; up: V; palm: V; r: number; deep?: number; slant?: number; thumb?: "round" | "along"; by?: "under" | "touch"; /** so much further off than the hand's bones say (m), so that skin and thing just meet; `fat`: so much thicker the fingers */ off?: number; fat?: number }
export interface Pose { at: V; up: V; palm: V; grip: Grip; open?: number; elbow?: V }
/** `d`: seconds; `to`: where to (asked every frame, for things that move); `lift`: how high the way there goes; `own`: takes its own time, also in a hurry.
 *  `along`: instead of the straight way to `to` a movement of its own, asked with how far it is (0 to 1); it has to begin where the hand is. */
export interface Step { d: number; to: () => Pose; lift?: number; own?: boolean; along?: (u: number) => Pose; start?: () => void; during?: (u: number) => void; done?: () => void }
const qa = Q4(), qb = Q4(), va = V3();
export const pose = (p: Pose): Pose => ({ at: p.at.clone(), up: p.up.clone(), palm: p.palm.clone(), grip: p.grip, open: p.open ?? 0, elbow: p.elbow?.clone() });

export class HandAt {
  now: Pose | null = null; private from: Pose | null = null; private way: (() => Pose) | null = null; private t = 1; private d = 0.4; private lift = 0; private steps: Step[] = []; private step: Step | null = null; /** where it rests between two tasks */ idle: (() => Pose) | null = null; /** 1: as planned; more: in a hurry */ speed = 1; /** what it holds */ held: { o: THREE.Object3D; h: Handle } | null = null; k = 0;
  constructor(readonly fig: Figure, readonly s: 0 | 1) {}
  /** how long the way to its resting place takes (s), how high it goes */ pace: [number, number] = [0.42, 0.03]; /** how long an arm takes until it does all that is asked, and to be its own again (s) */ wake: [number, number] = [0.3, 0.35];
  /** it has arrived there */ get there() { return !this.step && !!this.idle && this.way === this.idle && this.t >= 1 && this.k >= 1; }
  get busy() { return !!this.step || this.steps.length > 0; }
  get waiting() { return this.steps.length; }
  do(...s: Step[]) { this.steps.push(...s); }
  /** Everything still to be done is done at once, without the way there. */
  finish() { const all = this.step ? [this.step, ...this.steps] : this.steps; for (const s of all) { if (s !== this.step) s.start?.(); s.during?.(1); s.done?.(); } this.steps = []; this.step = null; this.way = null; }
  forget() { this.steps = []; this.step = null; this.way = null; this.held = null; this.now = null; this.k = 0; this.fig.reach[this.s] = null; }
  /** How hand and fingers have to be to hold `o` by `h`. */
  poseOn(o: THREE.Object3D, h: Handle, open = 0, elbow?: V): Pose { o.updateWorldMatrix(true, false); const M = o.matrixWorld; return { at: h.p.clone().applyMatrix4(M), up: h.up.clone().transformDirection(M), palm: h.palm.clone().transformDirection(M), grip: this.gripOf(h, o.scale.x || 1), open, elbow }; }
  private gripOf(h: Handle, k: number): Grip { return h.by === "under" ? this.fig.under(this.s, h.off) : h.by === "touch" ? this.fig.touch(this.s, h.off) : h.r ? this.fig.grip(this.s, h.r * k, h) : this.fig.flat(this.s); }
  /** … and to have it at `at`, turned by `q`. */
  poseFor(o: THREE.Object3D, h: Handle, at: V, q: THREE.Quaternion, elbow?: V): Pose { return { at: h.p.clone().multiplyScalar(o.scale.x).applyQuaternion(q).add(at), up: h.up.clone().applyQuaternion(q), palm: h.palm.clone().applyQuaternion(q), grip: this.gripOf(h, o.scale.x), open: 0, elbow }; }
  private go(way: () => Pose, d: number, lift: number) { this.way = way; this.from = this.now ? pose(this.now) : null; this.t = 0; this.d = Math.max(0.02, d); this.lift = lift; }
  update(dt: number) {
    if (this.step && this.t >= 1) { const s = this.step; this.step = null; s.done?.(); }
    if (!this.step && this.steps.length) { const s = (this.step = this.steps.shift()!); s.start?.(); this.go(s.to, s.d, s.lift ?? 0); } else if (!this.step && this.idle && this.way !== this.idle) this.go(this.idle, this.pace[0], this.pace[1]); else if (!this.step && !this.idle) this.way = null;
    const on = this.way ? 1 : 0; this.k = this.way && !this.now ? this.k : this.k; if (!this.way) { this.k = Math.max(0, this.k - dt / this.wake[1]); const r = this.fig.reach[this.s]; if (this.k <= 0) { this.fig.reach[this.s] = null; this.now = null; } else if (r) r.k = this.k; return; } void on;
    const go = this.step?.along, fast = this.step?.own ? 1 : this.speed; this.k = Math.min(1, this.k + (dt * fast) / this.wake[0]); this.t = Math.min(1, this.t + (dt * fast) / this.d); const to = go ? go(this.t) : this.way(), f = this.from ?? to, u = go ? 1 : ss(0, 1, this.t), at = f.at.clone().lerp(to.at, u); at.y += this.lift * Math.sin(Math.PI * u); const q = frame(qa, f.up, f.palm).slerp(frame(qb, to.up, to.palm), u);
    const g: Grip = u >= 1 || f.grip === to.grip ? to.grip : { deg: f.grip.deg.map((x, i) => x.map((y, j) => mix(y, to.grip.deg[i][j] ?? 0, ss(0.45, 1, u)))), c: f.grip.c.clone().lerp(to.grip.c, u), hold: f.grip.hold.clone().slerp(to.grip.hold, u), spread: mix(f.grip.spread ?? 0, to.grip.spread ?? 0, u) };
    this.now = { at, up: va.set(1, 0, 0).applyQuaternion(q).clone(), palm: va.set(0, 0, 1).applyQuaternion(q).clone(), grip: g, open: mix(f.open ?? 0, to.open ?? 0, ss(0.55, 1, u)), elbow: to.elbow ?? f.elbow };
    this.fig.reach[this.s] = { ...this.now, k: this.k }; this.hold(); this.step?.during?.(this.t);
  }
  /** Puts what is held where the hand is. */
  hold() { const H = this.held, n = this.now; if (!H || !n) return; frame(qa, n.up, n.palm); frame(qb, H.h.up, H.h.palm); H.o.quaternion.copy(qa).multiply(qb.invert()); H.o.position.copy(n.at).sub(va.copy(H.h.p).multiplyScalar(H.o.scale.x).applyQuaternion(H.o.quaternion)); H.o.updateMatrixWorld(true); }
}
