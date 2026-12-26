// The workout at Harbor Fitness: Jordan calls an exercise and shows it, the learner does the one they chose, both
// with the form a trainer would ask for (exercises.ts). The game (gym/mode.ts) says who does what and when; its rounds, times and
// buttons stay its own. Fit the whole movement, including the recovery, between quick answers.
import * as THREE from "three";
import type { GyMoveId } from "../../../content/gym";
import { GYM_ENTRY } from "../../../content/gym-entry";
import { GYM_DRAWN, type GymScene } from "../../gym/drawn";
import { GYM_STAGE } from "../../world/gym";
import { BALL, CLA, FOOT, HAND, HEAD, LOW, Q4, SIDE, UP, frame, THIGH, V3, clamp, mix, near, ss, type Paw, type V } from "../cars/puppet";
import { BEATS, LONG, ON, Trainee, type Own } from "./exercises";
import { Actor3, Me, turnBy, walkOf, type Figure, type Grip } from "./figure";
import { fall } from "./fall";
import { contact } from "./small";
import { lamp, towards, type Lamp } from "../cast/lamp";
import type { Lens, Scene, Stage } from "./types";

/** a hand that carries one's weight: the fingers long and a little apart */
const WIDE = [[12, -16, -8, 0], [-7, 0, 0], [-6, 1, 0], [-6, 1, 0], [-7, 1, 0]];
/** A hand laid flat against the other: each joint of a finger as far from the palm's skin as the finger is thick, so that no finger goes through one of the other hand (degrees). */
const pressed = (w: Paw) => { const at = w.thick + 0.0004 - w.round * 1.05, ch: V[] = []; return w.fingers.map((f, i) => { const g = f.j.map(() => 0), last = i ? g.length - 1 : 0; if (!i) { g[1] = -10; g[2] = -6; } for (let k = 0; k <= last; k++) { let lo = -50, hi = 50; for (let n = 0; n < 14; n++) { g[k] = (lo + hi) / 2; w.set(i, g); w.chain(i, ch); if (ch[i ? k + 1 : ch.length - 1].dot(w.palm) < at) lo = g[k]; else hi = g[k]; } } return g; }); };
/** a hand that does nothing */ const LOOSE = [[10, 2, 4, 0], [6, 12, 8], [8, 14, 9], [11, 15, 9], [14, 16, 10]];
/** a hand on the hip, from the hip joint: out, up, ahead (m) */ const HIP = [0.085, 0.135, 0.02];
/** how wide and high a body with its arms thrown up, or lying, can be (m) */ const BOX: [number, number] = [2.1, 2.7];
/** how high the mat's leather lies */ const MAT = 0.0292, qa = Q4(),  va = V3(), vb = V3(), vc = V3();

/** Seconds: until the exercise itself begins (the feet are on their way already), what it takes to stand as before, one step. */
const INTO = 0.22, OUT = 0.36, STEP = 0.25; /** (nobody goes down or jumps before both feet are where they are to be) */ const FEET_FIRST: Partial<Record<GyMoveId, number>> = { jacks: 0.26, squats: 0.32 };
/** The same, if they stand in its stance already. */ const READY = 0.12;
/** Which way they turn for it (rad). */ const turnOf = (m: GyMoveId, lead: boolean) => (lead && m === "squats" ? -0.72 /* (she turns to the learner: so she sees how it goes) */ : (GYM_STAGE as { turn?: Record<string, number> }).turn?.[m] ?? 0);
/** One of the two: their exercise with its clock, and the shade under them. */
export class Athlete {
  readonly body: Trainee; private move: GyMoveId | null = null; private next: GyMoveId | null = null; private t = 0; private turned = 0; private from = 0; private joined = false; /** the exercise that may well come once more (the scene says so): its feet stay where they are until something else is called */ stay: GyMoveId | null = null; /** in whose stance they have stayed (null: they stand as they wait), how long they have been stepping out of it (s; below 0: they still stand there); whether they end this one so, and whether they began it so */ private kept: GyMoveId | null = null; private go = -1; private keeps = false; private placed = false; /** right after another of the same, out of its last landing (ON) */ private again = false; private leaving = false; private hits = 0; private rot = 0; private clock = Math.random() * 6; /** hands on the hips (0 to 1), as a trainer waits */ akimbo = 0; private hips = [0, 0]; /** how many exercises they have done, how long ago the last one was (s); the forehead, from the head's joint: how high, how far ahead, how round (whoever has one wipes it) */ private sets = 0; private since = 99; brow: readonly [number, number, number] | null = null;
  private floor: Grip[]; /** the fingers of each hand, palm to palm */ private flat: number[][][]; private soft: THREE.Material[];
  readonly under = [contact(0.17, 0.32, 0.86), contact(0.17, 0.32, 0.86), contact(0.17, 0.22, 0.6), contact(0.17, 0.22, 0.6), contact(1, 1, 0.24), contact(1, 1, 0.14)];
  constructor(readonly fig: Figure, /** they give the beat: their steps are heard */ private lead: boolean, own?: Own) { this.body = new Trainee(fig.p, own); this.floor = ([0, 1] as const).map((s) => ({ ...fig.flat(s), deg: WIDE, spread: 4 })); this.flat = ([0, 1] as const).map((s) => pressed(fig.paw(s))); (fig as unknown as { body: unknown }).body = () => this.pose(); this.soft = [4, 5].map((i) => (this.under[i].material = (this.under[i].material as THREE.Material).clone())); }
  get busy() { return !!this.move; }
  /** How long the exercise itself takes here, and where in it they are (0 to 1; before it they step into the stance, after it out again). */
  private get long() { return this.move ? (this.again ? ON[this.move]!.long : LONG[this.move]) * this.body.own.slow : 1; }
  private get into() { return this.placed ? READY : (this.move && FEET_FIRST[this.move]) || INTO; }
  get u() { return this.move ? (this.t - this.into) / this.long : 0; }
  get does() { return this.move; }
  /** Where the ball of a foot is, how high over the mat (for tools/real/feet_gym.mjs). */ foot(s: number, out: V) { const p = this.fig.p; out.copy(p.P[BALL + s * SIDE]); const y = out.y - p.J[BALL + s * SIDE].y; out.applyMatrix4(this.fig.root.matrixWorld); out.y = y; return out; }
  /** Begins an exercise (`late` seconds from now), or right after the one they are at. */
  do(m: GyMoveId, late = 0) { if (!this.move || this.t < 0) this.start(m, late); else this.next = m; }
  private start(m: GyMoveId, late = 0, joined = false) { const same = joined && this.move === m; this.move = m; this.next = null; this.joined = joined; this.again = this.leaving = this.keeps = this.placed = false; /* (whoever is stepping out of a stance first has both feet on the mat) */ this.t = this.go >= 0 ? Math.min(-late, -1e-4) : -late; if (this.t >= 0) this.commence(same); }
  /** Now it begins: the feet step from where they are, or stay if they stand right (then no step is heard). */
  private commence(same = false) { this.placed = this.kept === this.move && this.go < 0; this.hits = this.move === "squats" && (same || this.placed) ? 1 : 0; this.kept = null; this.go = -1; this.from = this.turned; this.body.begin(); }
  stop() {
    this.move = this.next = this.kept = this.stay = null;
    this.go = -1; this.t = this.turned = this.sets = 0; this.since = 99;
    this.hips.fill(0); this.body.bow = this.body.slack = this.body.nod = 0;
    this.fig.reach[0] = this.fig.reach[1] = null;
  }
  dispose() { for (const m of this.soft) m.dispose(); }
  /** Lets time pass; returns which way they look. */
  step(dt: number, heading: number): number {
    this.body.breathe(dt, !!this.move && this.t > 0);
    if (!this.move) this.clock += dt; this.since = this.move ? 0 : this.since + dt; /* (the learner takes a breath after each: one time both hands on the hips, the next time the back of one over the forehead) */ const tired = this.brow && !this.move && this.sets && this.since < 5.5 ? 1 : 0; for (const s of [0, 1]) this.hips[s] = near(this.hips[s], this.move ? 0 : tired && !(s && this.wipes) ? 1 : this.akimbo, dt, this.move ? 12 : 4); this.body.slack = near(this.body.slack, tired, dt, this.move ? 9 : 3); this.body.bow = this.wiped;
    // The last calls can be just 0.9 s of feedback and 0.35 s of listening apart.
    // Play each take in a little over a second, leaving room for the learner's
    // reaction. A queued repeat joins the landing instead of backing up the next call.
    if (this.move) dt *= (this.into + this.long + OUT) / (this.next ? 0.9 : 1.1);
    else if (this.go >= 0) dt *= 2;
    if (this.move) { const was = this.u, waits = this.t < 0; this.t = this.go >= 0 ? Math.min(this.t + dt, -1e-4) : this.t + dt; if (waits && this.t >= 0) this.commence(); const u = this.u, on = ON[this.move], beats = this.again ? on!.beats : BEATS[this.move], left = on && this.next === this.move ? this.into + this.long - this.t - on.left * this.body.own.slow : 1; while (this.lead && this.hits < beats.length && u >= beats[this.hits][0]) { const [, c] = beats[this.hits++]; if (was < 1) GYM_DRAWN.hit?.(c, this.spot(c)); } if (left <= 0) { this.start(this.move, 0, true); this.again = true; this.t = this.into - left; } else if (!this.next && !this.leaving && this.t > this.into + this.long - 0.18) { this.leaving = true; this.keeps = this.stay === this.move; } if (u >= 1 && this.next && !this.leaving) { const same = this.next === this.move, past = this.t - this.into - this.long; this.start(this.next, 0, true); /* (the feet are where they are to be already) */ if (same) this.t = this.into + past; } else if (this.t >= this.into + this.long + OUT) { const n = this.next; if (this.keeps) { this.kept = this.move; this.go = -1; } else this.turned = 0; this.move = null; this.sets++; if (n) this.start(n); } }
    if (this.kept && (!this.move || this.t < 0)) { if (this.go < 0) { if (!this.move && this.stay !== this.kept) this.go = 0; } else if ((this.go += dt) > 2 * STEP + 0.02) { this.kept = null; this.go = -1; } }
    this.turned = this.move && this.t >= 0 ? (this.out ? (this.keeps ? this.goal : mix(this.goal, 0, ss(-0.18, OUT, this.t - this.into - this.long))) : mix(this.from, this.goal, ss(0.02, STEP + 0.14, this.t))) : this.kept ? turnOf(this.kept, this.lead) * (1 - ss(0, 2 * STEP, this.go)) : 0; this.rot = heading + this.turned; return this.rot;
  }
  private get goal() { return this.move ? turnOf(this.move, this.lead) : 0; }
  /** On their way back to where they wait (not if the next call has come already). */
  private get out() { return !!this.move && this.leaving; }
  /** Where the body and each foot are between waiting and the exercise: the feet go one after the other, one of them always stands. */
  private when() { const t = this.t, e = t - this.into - this.long, a = this.lead ? 0 : 1, foot = (x: number) => clamp(x / STEP, 0, 1), two = (x: number, y: number): [number, number] => (a ? [y, x] : [x, y]); return this.out ? { on: 1 - ss(-0.14, OUT, e), steps: this.keeps ? ([0, 0] as [number, number]) : two(foot(e + 0.15), foot(e - OUT + STEP)), again: this.again, out: true, turned: this.turned, goal: this.goal } : { on: this.joined ? 1 : ss(0, 0.36, t), steps: this.again ? ([1, 1] as [number, number]) : two(foot(t), foot(t - STEP - 0.01)), again: this.again, out: false, turned: this.turned, goal: this.goal }; }
  /** In the stance they have kept: the feet there, or on their way back to where they wait; the body as they wait. */
  private still(m: GyMoveId) { const foot = (x: number) => clamp(x / STEP, 0, 1), a = foot(this.go), b = foot(this.go - STEP - 0.01); this.body.stand(this.clock, 1, this.lead ? 1 : 0, 0.75); this.body.lay(m, 1, { on: 0, steps: this.lead ? [a, b] : [b, a], out: true, turned: this.turned, goal: turnOf(m, this.lead) }); }
  private spot(c: string): V { const P = this.fig.p.P, M = this.fig.root.matrixWorld, o = c === "right" ? SIDE : 0; if (c === "palm") va.copy(P[HAND]).add(P[HAND + SIDE]).multiplyScalar(0.5); else if (c === "jack") va.copy(P[BALL]).add(P[BALL + SIDE]).multiplyScalar(0.5); else va.copy(P[BALL + o]); return va.setY(0).applyMatrix4(M).setY(MAT).clone(); }
  private pose() {
    // The fade places the learner on a new mark. Blending in the walk would
    // keep the feet at the old position while the hips are already on the mat.
    const m = this.move && this.t >= 0 ? this.move : null; this.body.palms[0].k = this.body.palms[1].k = this.body.fists = 0; if (!m && this.kept) this.still(this.kept); else if (!m) this.body.ready(this.clock, 1, this.lead ? 1 : 0, 0.75); else { this.body.stand(this.clock, 1, this.lead ? 1 : 0, 0.75); this.body.lay(m, this.u, this.when()); } const M = this.fig.root; M.updateWorldMatrix(true, false);
    for (const s of [0, 1] as const) { const h = this.body.palms[s]; this.fig.reach[s] = h.k > 0.001 ? { at: h.at.clone().applyMatrix4(M.matrixWorld), up: h.up.clone().normalize().transformDirection(M.matrixWorld), palm: V3(0, -1, 0), elbow: h.elbow.clone().transformDirection(M.matrixWorld), grip: this.floor[s], k: h.k } : this.body.fists > 0.001 ? this.fist(s, this.body.fists) : s && this.wiped > 0.001 ? this.wipe(this.wiped) : this.hips[s] > 0.001 ? this.hip(s, this.hips[s]) : m && this.high(s) > 0.001 ? this.open(s, this.high(s)) : null; }
  }
  private get wipes() { return this.sets % 2 === 0; }
  /** How much the right hand is at the forehead. */
  private get wiped() { return this.brow && this.sets && this.wipes && !this.move ? clamp(this.since / 0.66, 0, 1) * (1 - clamp((this.since - 1.16) / 0.72, 0, 1)) : 0; }
  /** The back of the right hand goes over the forehead, from its middle to the temple. */
  private wipe(k: number) { const f = this.fig, p = f.p, M = f.root.matrixWorld, [up, z, round] = this.brow!, x = mix(0.036, -0.060, ss(0.50, 1.24, this.since)), n = V3(2 * round * x, 0.22, 1).normalize(), g = this.floor[1], at = V3(x, up + 0.006, z - round * x * x).addScaledVector(n, 0.030), d = V3(0.94, 0.30, 0); d.addScaledVector(n, -d.dot(n)).normalize(); const to = (v: V) => v.applyQuaternion(p.G[HEAD]); /* (a loose hand) */ const g2 = { ...g, deg: LOOSE, spread: 1.5 }; return { at: to(at).add(p.P[HEAD]).applyMatrix4(M), up: to(V3().crossVectors(d, n)).transformDirection(M), palm: to(n).transformDirection(M), elbow: V3(-1, -0.30, 0.42).transformDirection(M), grip: g2, k }; }
  /** A hand on the hip: fingers ahead round the waist, the thumb behind, the elbow out. */
  private hip(s: 0 | 1, k: number) { const f = this.fig, p = f.p, M = f.root.matrixWorld, sd = s ? -1 : 1, T = p.P[THIGH + s * SIDE], at = V3(T.x + sd * (this.lead ? HIP[0] : 0.64 * p.J[THIGH].x), T.y + HIP[1], T.z + HIP[2]); return { at: at.applyMatrix4(M), up: V3(-sd * 0.90, 0.30, -0.30).normalize().transformDirection(M), palm: V3(-sd * 0.42, -0.90, 0.05).normalize().transformDirection(M), elbow: V3(sd, 0.05, -0.55).transformDirection(M), grip: this.floor[s], k }; }
  /** A loose fist, its thumb up, where the arm ends now. */
  private fist(s: 0 | 1, k: number) { const f = this.fig, P = f.p.P, o = s * SIDE, g = f.grip(s, 0.016), M = f.root.matrixWorld, d = va.copy(P[HAND + o]).sub(P[LOW + o]).normalize(), palm = V3(s ? 1 : -1, 0, 0); palm.addScaledVector(d, -palm.dot(d)).normalize(); const up = V3().crossVectors(d, palm).multiplyScalar(s ? -1 : 1); if (up.dot(vb.set(0, 0.7, -0.7)) < 0) up.negate(); const at = g.c.clone().applyQuaternion(frame(qa, up, palm).multiply(g.hold)).add(P[HAND + o]), el = P[LOW + o].clone().sub(P[UP + o]); return { at: at.applyMatrix4(M), up: up.transformDirection(M), palm: palm.transformDirection(M), elbow: el.transformDirection(M), grip: g, k }; }
  /** How far a hand is over its shoulder: arms thrown up end in open hands, not in half a fist. */
  private high(s: 0 | 1) { const P = this.fig.p.P, o = s * SIDE; return ss(0.02, 0.26, P[HAND + o].y - P[UP + o].y); }
  private open(s: 0 | 1, k: number) {
    const P = this.fig.p.P, o = s * SIDE, sd = s ? -1 : 1, g = this.floor[s], M = this.fig.root.matrixWorld, d = V3().copy(P[HAND + o]).sub(P[LOW + o]).normalize(), palm = V3(0, 0, 1), jack = this.move === "jacks" ? 1 : 0, wide = Math.abs(P[HAND].x - P[HAND + SIDE].x) / 2; d.x += sd * 0.12;
    /* (in a jumping jack the hands turn to each other on their way up, and over the head palm meets palm: there they stay until the arms go down again) */ const meet = jack * this.body.clap, face = jack * Math.max(meet, ss(0.45, 0.16, wide)); d.x = mix(d.x, 0, meet); d.normalize(); palm.set(-sd * face, 0, 1 - 0.86 * face); palm.addScaledVector(d, -palm.dot(d)).normalize();
    /* (the thumb looks to the head, or, palm to palm, back) */ const up = V3().crossVectors(d, palm); if (up.dot(vc.set(-sd * (1 - face), 0, -face)) < 0) up.negate(); const at = g.c.clone().applyQuaternion(frame(qa, up, palm).multiply(g.hold)).add(P[HAND + o]), el = P[LOW + o].clone().sub(P[UP + o]);
    if (meet) { const q = P[HAND + SIDE - o], mid = (P[HAND + o].y + q.y) / 2, ahead = (P[HAND + o].z + q.z) / 2; at.x = mix(at.x, sd * 0.0008, meet); at.y += (mid - P[HAND + o].y) * meet; at.z += (ahead - P[HAND + o].z) * meet; } return { at: at.applyMatrix4(M), up: up.transformDirection(M), palm: palm.transformDirection(M), elbow: el.transformDirection(M), grip: face ? { ...g, deg: WIDE.map((x, i) => x.map((y, j) => mix(y, this.flat[s][i][j] ?? 0, ss(0.2, 0.9, face)))), spread: mix(4, 1.5, face) } : g, k };
  }
  /** The soft shade on the mat: feet, hands, and the trunk, the darker the lower it is. */
  shade() {
    this.fig.root.userData.shaded = true; /* (nothing from folk.ts under them) */
    const P = this.fig.p.P, M = this.fig.root.matrixWorld, U = this.under, at = (i: number, out: V) => out.copy(P[i]).applyMatrix4(M), lay = (o: THREE.Mesh, p: V, y: number, rot: number, w: number, d: number, far: number) => { const k = 1 - clamp(p.y / far, 0, 1); o.visible = k > 0.03; o.position.set(p.x, MAT + y, p.z); o.rotation.y = rot; const g = 1 + (1 - k) * 0.6; o.scale.set(w * g, 1, d * g); };
    for (const s of [0, 1]) { const o = s * SIDE; at(FOOT + o, va); at(BALL + o, vb); vc.copy(va).lerp(vb, 0.55); vc.y -= MAT + 0.06; const flat = 1 - ss(0.1, 0.24, va.y - vb.y); vc.lerp(vb, (1 - flat) * 0.7); vc.y = Math.max(0, Math.min(vc.y, vb.y - MAT - 0.02)); lay(U[s], vc, 0.0012, Math.atan2(vb.x - va.x, vb.z - va.z), 0.15, mix(0.17, 0.33, flat), 0.3); at(HAND + o, va); va.y -= MAT + 0.05; va.y = Math.max(0, va.y); vb.copy(this.fig.paw(s as 0 | 1).along).applyQuaternion(this.fig.p.G[HAND + o]).transformDirection(M); va.addScaledVector(vb, 0.07); lay(U[2 + s], va, 0.0014, Math.atan2(vb.x, vb.z), 0.15, 0.21, 0.22); }
    // (the trunk: one patch from the shoulders to the hips, one from the hips to the feet)
    at(CLA, va).add(at(CLA + SIDE, vb)).multiplyScalar(0.5); at(THIGH, vb).add(at(THIGH + SIDE, vc)).multiplyScalar(0.5); this.patch(U[4], va, vb, 0.62, 1.5); at(FOOT, va); at(FOOT + SIDE, vc); const apart = ss(0.26, 0.6, Math.hypot(va.x - vc.x, va.z - vc.z)); va.add(vc).multiplyScalar(0.5); this.patch(U[5], vb, va, 0.52, 1.5); /* (feet wide apart: hardly any shade between them) */ this.soft[0].opacity = 0.24 * (1 - 0.6 * apart); this.soft[1].opacity = 0.14 * (1 - 0.75 * apart);
  }
  private patch(o: THREE.Mesh, a: V, b: V, w: number, far: number) { const y = (a.y + b.y) / 2, l = Math.hypot(a.x - b.x, a.z - b.z), k = 1 - clamp(y / far, 0, 1); o.visible = true; o.position.set((a.x + b.x) / 2, MAT + 0.0008, (a.z + b.z) / 2); o.rotation.y = Math.atan2(a.x - b.x, a.z - b.z); o.scale.set(w * (1.35 - 0.3 * k), 1, (l + 0.5) * (1.3 - 0.25 * k)); }
}

/** The light on the two: the windows behind them, high and from their right (it draws the edge of hair, arms and legs and throws their shade ahead over the mat), and the bright room before them. */
const WINDOW = V3(0.40, 0.76, -0.52).normalize(), ROOM = V3(-0.62, 0.42, 0.66).normalize();
const light = (K: Lamp) => { K.fill.value = 0.60; K.dir.value.copy(WINDOW); K.col.value.set(2.5, 2.3, 2.0); K.back.value.copy(ROOM); K.backC.value.set(0.44, 0.42, 0.39); };

export function gymScene(S: Stage): Scene<GymScene> {
  const { r, room, hero, cast } = S, root = new THREE.Group(), id = GYM_ENTRY.npc, own = new Set<string>([id]); root.name = "real-gym"; room.scene.add(root); const down = fall(S.tier, [-6.4, MAT + 0.002, 3.1], [5.6, 4.4], 0.075), dark = lamp(); root.add(down.mesh); let mine: [number, number] | null = null, hers: [number, number] | null = null, face: number[] | null = null;
  /* (the learner is a moment behind, jumps a little lower, and doesn't get quite so far down) */ const me = new Athlete(new Me(hero), false, { fly: 0.85, arms: 0, deep: 0.96, slow: 1.04, shorts: hero.who === "woman" }); me.brow = hero.who === "man" ? [0.108, 0.101, 6.5] : [0.099, 0.092, 10]; let her: Athlete | null = null, place: import("../cast/life").Place | null = null, on = false, here = false, beat = 0; root.add(...me.under); for (const o of me.under) o.visible = false; const eyes = V3(), his = V3();
  let easeBack = false;
  /** Jordan (she may still be on her way when the workout begins). */
  const come = () => { const n = cast.get(id); if (!n || place) return; GYM_DRAWN.on = true; place = n.place; n.place = { pose: "stand" }; n.work = null; n.light = light; hers = n.own.size; n.own.box(...BOX); face = [n.life.warm, n.life.beam, n.life.wake, n.life.laugh]; if (!her) { her = new Athlete(new Actor3(n, walkOf(hero), r), true); root.add(...her.under); } };
  return {
    // Inside.play already waits for the cast listed in own before it calls enter.
    // Repeated timers here also ran while leaving the gym and ate into the scene load timeout.
    ready: Promise.resolve(), own, mine: true,
    // Ask for the incoming view. Ease back on the same side of the mat only.
    // From behind, a straight return crosses the learner. Use the live fade there.
    get soft() { return !on || easeBack; },
    enter() {
      on = true; here = easeBack = false; beat = -1; light(hero.lamp); mine = hero.own.size; hero.own.box(...BOX); root.visible = true; come(); (me.fig as Me).on(); hero.things = false; hero.chat = false; hero.move.busy = true;
    },
    leave() { if (!on) return; on = GYM_DRAWN.on = false; delete GYM_DRAWN.hit; towards(hero.lamp, dark, 1); if (mine) hero.own.box(...mine); if (her) { const n = (her.fig as Actor3).npc; n.light = null; if (hers) n.own.box(...hers); if (face) [n.life.warm, n.life.beam, n.life.wake, n.life.laugh] = face; } down.of(null, null); root.visible = false; me.stop(); her?.stop(); for (const q of [me, her]) if (q) q.fig.root.userData.shaded = false; (me.fig as Me).off(); if (her && place) (her.fig as Actor3).npc.place = place; place = null; hero.things = true; hero.look = null; hero.chat = false; hero.move.busy = false; hero.ground = () => 0; },
    update(f): Lens {
      // Inside reuses this camera for walking and blends its FOV, but never resets zoom.
      // Fold the workout framing into FOV so the same projection hands off to a normal lens.
      if (f.cam.zoom !== 1) {
        f.cam.fov = f.cam.getEffectiveFOV();
        f.cam.zoom = 1;
        f.cam.updateProjectionMatrix();
      }
      if (f.from) easeBack = f.from.getWorldDirection(va).dot(f.cam.getWorldDirection(vb)) > 0;
      come(); const v = f.now, dt = f.dt, h = her?.fig as Actor3 | undefined, ch = f.actors.find((a) => a.id === id)?.ch;
      if (h && !here) { here = true; h.put(v.at.trainer.x, v.at.trainer.z, v.at.trainer.heading); }
      if (v.beat !== beat) { beat = v.beat; if (v.player) { me.do(v.player, 0.13 + Math.random() * 0.04); her?.do(v.trainer); } }
      // they look at each other while she calls and praises, ahead of them while they move
      const { player: a, trainer: b } = v.at, R = hero.root, turnMe = turnBy(R.rotation.y, me.step(dt, a.heading)); R.position.set(a.x, MAT, a.z); R.rotation.y += turnMe; hero.ground = () => MAT; const rot = her ? her.step(dt, b.heading) : 0, calm = v.phase === "ready" || v.phase === "intro" || v.phase === "closing" || v.phase === "score";
      his.copy(R.position).setY(1.62); if (h) { h.npc.head.getWorldPosition(his); his.y += 0.07; } eyes.copy(hero.head).setY(hero.head.y + 0.055); const cam = f.cam.position;
      /* (the call is the same until the next one is heard: after a wrong answer she shows it once more, and the learner may do it twice) */ me.stay = v.phase === "retry" || v.phase === "listen" || v.phase === "choose" ? v.trainer : null; if (her) her.stay = me.stay;
      hero.look = me.busy ? null : calm || v.phase === "listen" ? his : cam; hero.update(dt, 0, 0, f.cam, f.size.y); me.shade();
      if (h && her) { her.akimbo = v.phase === "listen" || v.phase === "choose" || v.phase === "ready" ? 1 : 0; h.root.visible = true; h.root.position.set(b.x, MAT, b.z); h.root.rotation.y = rot; /* (deep in a squat she looks over to the learner, sees that it is right, and nods) */ const q = her.does === "squats" ? her.u : 0, over = q > 0.30 && q < 0.66; her.body.nod = ss(0.44, 0.52, q) * (1 - ss(0.56, 0.64, q)); /* (she likes her work: a broad smile while they move, with narrow eyes; a small one while she waits) */ { const l = h.npc.life, glad = her.busy || v.phase === "right" ? 1 : v.phase === "retry" ? 0.55 : 0.3; l.beam = near(l.beam, 0.56 * glad, dt, 3.5); l.warm = near(l.warm, 0.70 + 0.10 * glad, dt, 3.5); l.wake = near(l.wake, 0.12 + 0.12 * glad, dt, 3.5); l.laugh = 0.10; } h.update(dt, f.cam, f.size.y, { rot, look: over ? eyes : her.busy ? null : v.phase === "listen" || calm ? eyes : cam, ch, shade: her.busy || me.busy ? 1 : 2 }); her.shade(); }
      return {};
    },
    /* (their shade lies on the floor of this moment) */
    shades() { if (on) down.of(hero.own, her && (her.fig as Actor3).root.visible ? (her.fig as Actor3).npc.own : null); },
    dispose() { this.leave(); me.dispose(); her?.dispose(); down.dispose(); room.scene.remove(root); }, ...(import.meta.env.DEV ? { pair: () => [me, her] } : {}),
  };
}
