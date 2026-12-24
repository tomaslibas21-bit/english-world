// The workout on the mat of Gimnasio Colibrí: Mónica calls an exercise and shows it, the learner does the one they chose, both
// with the form a trainer would ask for (exercises.ts). The game (gym/mode.ts) says who does what and when; its rounds, times and
// buttons stay its own. An exercise takes here as long as a body needs for it and may end while the next call is already heard.
import * as THREE from "three";
import type { GyMoveId } from "../../../content/gym";
import { GYM_ENTRY } from "../../../content/gym-entry";
import { GYM_DRAWN, type GymScene } from "../../gym/drawn";
import { GYM_STAGE } from "../../world/gym";
import { BALL, CLA, FOOT, HAND, LOW, Q4, SIDE, UP, frame, THIGH, V3, clamp, mix, near, ss, type V } from "../cars/puppet";
import { BEATS, LONG, Trainee } from "./exercises";
import { Actor3, Me, turnBy, walkOf, type Figure, type Grip } from "./figure";
import { fall } from "./fall";
import { contact } from "./small";
import { lamp, towards, type Lamp } from "../cast/lamp";
import type { Lens, Scene, Stage } from "./types";

/** a hand that carries one's weight: the fingers long and a little apart */
const WIDE = [[12, -16, -8, 0], [-7, 0, 0], [-6, 1, 0], [-6, 1, 0], [-7, 1, 0]];
/** a hand on the hip, from the hip joint: out, up, ahead (m) */ const HIP = [0.085, 0.135, 0.02];
/** how wide and high a body with its arms thrown up, or lying, can be (m) */ const BOX: [number, number] = [2.1, 2.7];
/** how high the mat's leather lies */ const MAT = 0.0292, qa = Q4(),  va = V3(), vb = V3(), vc = V3();

/** One of the two: their exercise with its clock, and the shade under them. */
class Athlete {
  readonly body: Trainee; private move: GyMoveId | null = null; private next: GyMoveId | null = null; private t = 0; private long = 1; private turned = 0; private hits = 0; private rot = 0; private rest = 0; private clock = Math.random() * 6; /** hands on the hips (0 to 1), as a trainer waits */ akimbo = 0; private hips = 0;
  private floor: Grip[];
  readonly under = [contact(0.17, 0.32, 0.86), contact(0.17, 0.32, 0.86), contact(0.17, 0.22, 0.6), contact(0.17, 0.22, 0.6), contact(1, 1, 0.24), contact(1, 1, 0.14)];
  constructor(readonly fig: Figure, /** they give the beat: their steps are heard */ private lead: boolean) { this.body = new Trainee(fig.p); this.floor = ([0, 1] as const).map((s) => ({ ...fig.flat(s), deg: WIDE, spread: 4 })); (fig as unknown as { body: unknown }).body = () => this.pose(); }
  get busy() { return !!this.move || this.soon.length > 0; }
  get u() { return this.move ? this.t / this.long : 0; }
  /** Begins an exercise now, or right after the one they are at. */
  do(m: GyMoveId) { if (this.lead) this.go(m); else this.soon.push([0.09 + Math.random() * 0.12, m]); }
  /** (the learner sees it first, then moves: a tenth of a second later) */ private soon: [number, GyMoveId][] = [];
  private go(m: GyMoveId) { if (!this.move) this.start(m); else { this.next = m; this.long = Math.min(this.long, Math.max(this.t + 0.12, this.long * 0.9)); } }
  private start(m: GyMoveId) { this.move = m; this.next = null; this.t = 0; this.long = LONG[m] * (this.lead ? 1 : 1.02 + Math.random() * 0.07); this.hits = 0; }
  stop() { this.soon.length = 0; this.move = this.next = null; this.t = 0; this.fig.reach[0] = this.fig.reach[1] = null; }
  /** Lets time pass; returns which way they look. */
  step(dt: number, heading: number): number {
    for (const q of this.soon) q[0] -= dt; while (this.soon.length && this.soon[0][0] <= 0) this.go(this.soon.shift()![1]);
    this.clock += dt; this.rest = near(this.rest, this.move ? 0 : 1, dt, this.move ? 14 : 5); this.hips = near(this.hips, this.move ? 0 : this.akimbo, dt, this.move ? 12 : 4);
    if (this.move) { const was = this.u; this.t += dt; const u = this.u, beats = BEATS[this.move]; while (this.lead && this.hits < beats.length && u >= beats[this.hits][0]) { const [, c] = beats[this.hits++]; if (was < 1) GYM_DRAWN.hit?.(c, this.spot(c)); } if (u >= 1) { const n = this.next; this.move = null; if (n) this.start(n); } }
    const goal = this.move ? ((GYM_STAGE.turn as Record<string, number>)[this.move] ?? 0) * ss(0, 0.2, this.u) * (1 - ss(0.82, 1, this.u)) : 0; this.turned = near(this.turned, goal, dt, 16); this.rot = heading + this.turned; return this.rot;
  }
  private spot(c: string): V { const P = this.fig.p.P, M = this.fig.root.matrixWorld, o = c === "right" ? SIDE : 0; if (c === "palm") va.copy(P[HAND]).add(P[HAND + SIDE]).multiplyScalar(0.5); else if (c === "jack") va.copy(P[BALL]).add(P[BALL + SIDE]).multiplyScalar(0.5); else va.copy(P[BALL + o]); return va.setY(0).applyMatrix4(M).setY(MAT).clone(); }
  private pose() {
    const m = this.move; if (m) this.body.lay(m, this.u); else { this.body.palms[0].k = this.body.palms[1].k = this.body.fists = 0; this.body.ready(this.clock, this.rest, this.lead ? 1 : 0, 0.75 * this.rest); } const M = this.fig.root; M.updateWorldMatrix(true, false);
    for (const s of [0, 1] as const) { const h = this.body.palms[s]; this.fig.reach[s] = h.k > 0.001 ? { at: h.at.clone().applyMatrix4(M.matrixWorld), up: h.up.clone().normalize().transformDirection(M.matrixWorld), palm: V3(0, -1, 0), elbow: h.elbow.clone().transformDirection(M.matrixWorld), grip: this.floor[s], k: h.k } : this.body.fists > 0.001 ? this.fist(s, this.body.fists) : !m && this.hips > 0.001 ? this.hip(s, this.hips) : null; }
  }
  /** A hand on the hip: fingers ahead round the waist, the thumb behind, the elbow out. */
  private hip(s: 0 | 1, k: number) { const f = this.fig, p = f.p, M = f.root.matrixWorld, sd = s ? -1 : 1, T = p.P[THIGH + s * SIDE], at = V3(T.x + sd * HIP[0], T.y + HIP[1], T.z + HIP[2]); return { at: at.applyMatrix4(M), up: V3(-sd * 0.90, 0.30, -0.30).normalize().transformDirection(M), palm: V3(-sd * 0.42, -0.90, 0.05).normalize().transformDirection(M), elbow: V3(sd, 0.05, -0.55).transformDirection(M), grip: this.floor[s], k }; }
  /** A loose fist, its thumb up, where the arm ends now. */
  private fist(s: 0 | 1, k: number) { const f = this.fig, P = f.p.P, o = s * SIDE, g = f.grip(s, 0.016), M = f.root.matrixWorld, d = va.copy(P[HAND + o]).sub(P[LOW + o]).normalize(), palm = V3(s ? 1 : -1, 0, 0); palm.addScaledVector(d, -palm.dot(d)).normalize(); const up = V3().crossVectors(d, palm).multiplyScalar(s ? -1 : 1); if (up.dot(vb.set(0, 0.7, -0.7)) < 0) up.negate(); const at = g.c.clone().applyQuaternion(frame(qa, up, palm).multiply(g.hold)).add(P[HAND + o]), el = P[LOW + o].clone().sub(P[UP + o]); return { at: at.applyMatrix4(M), up: up.transformDirection(M), palm: palm.transformDirection(M), elbow: el.transformDirection(M), grip: g, k }; }
  /** The soft shade on the mat: feet, hands, and the trunk, the darker the lower it is. */
  shade() {
    this.fig.root.userData.shaded = true; /* (nothing from folk.ts under them) */
    const P = this.fig.p.P, M = this.fig.root.matrixWorld, U = this.under, at = (i: number, out: V) => out.copy(P[i]).applyMatrix4(M), lay = (o: THREE.Mesh, p: V, y: number, rot: number, w: number, d: number, far: number) => { const k = 1 - clamp(p.y / far, 0, 1); o.visible = k > 0.03; o.position.set(p.x, MAT + y, p.z); o.rotation.y = rot; const g = 1 + (1 - k) * 0.6; o.scale.set(w * g, 1, d * g); };
    for (const s of [0, 1]) { const o = s * SIDE; at(FOOT + o, va); at(BALL + o, vb); vc.copy(va).lerp(vb, 0.55); vc.y -= MAT + 0.06; const flat = 1 - ss(0.1, 0.24, va.y - vb.y); vc.lerp(vb, (1 - flat) * 0.7); vc.y = Math.max(0, Math.min(vc.y, vb.y - MAT - 0.02)); lay(U[s], vc, 0.0012, Math.atan2(vb.x - va.x, vb.z - va.z), 0.20, mix(0.19, 0.38, flat), 0.3); at(HAND + o, va); va.y -= MAT + 0.05; va.y = Math.max(0, va.y); vb.copy(this.fig.paw(s as 0 | 1).along).applyQuaternion(this.fig.p.G[HAND + o]).transformDirection(M); va.addScaledVector(vb, 0.07); lay(U[2 + s], va, 0.0014, Math.atan2(vb.x, vb.z), 0.15, 0.21, 0.22); }
    // (the trunk: one patch from the shoulders to the hips, one from the hips to the feet)
    at(CLA, va).add(at(CLA + SIDE, vb)).multiplyScalar(0.5); at(THIGH, vb).add(at(THIGH + SIDE, vc)).multiplyScalar(0.5); this.patch(U[4], va, vb, 0.62, 1.5); at(FOOT, va).add(at(FOOT + SIDE, vc)).multiplyScalar(0.5); this.patch(U[5], vb, va, 0.52, 1.5);
  }
  private patch(o: THREE.Mesh, a: V, b: V, w: number, far: number) { const y = (a.y + b.y) / 2, l = Math.hypot(a.x - b.x, a.z - b.z), k = 1 - clamp(y / far, 0, 1); o.visible = true; o.position.set((a.x + b.x) / 2, MAT + 0.0008, (a.z + b.z) / 2); o.rotation.y = Math.atan2(a.x - b.x, a.z - b.z); o.scale.set(w * (1.35 - 0.3 * k), 1, (l + 0.5) * (1.3 - 0.25 * k)); }
}

/** The light on the two: the windows behind them, high and from their right (it draws the edge of hair, arms and legs and throws their shade ahead over the mat), and the bright room before them. */
const WINDOW = V3(0.40, 0.76, -0.52).normalize(), ROOM = V3(-0.62, 0.42, 0.66).normalize();
const light = (K: Lamp) => { K.fill.value = 0.60; K.dir.value.copy(WINDOW); K.col.value.set(2.5, 2.3, 2.0); K.back.value.copy(ROOM); K.backC.value.set(0.44, 0.42, 0.39); };

export function gymScene(S: Stage): Scene<GymScene> {
  const { r, room, hero, cast } = S, root = new THREE.Group(), id = GYM_ENTRY.npc, own = new Set<string>([id]); root.name = "real-gym"; room.scene.add(root); const down = fall(S.tier, [-6.4, MAT + 0.002, 3.1], [5.6, 4.4], 0.075), dark = lamp(); root.add(down.mesh); let mine: [number, number] | null = null, hers: [number, number] | null = null;
  const me = new Athlete(new Me(hero), false); let her: Athlete | null = null, place: import("../cast/life").Place | null = null, on = false, here = false, beat = 0; root.add(...me.under); for (const o of me.under) o.visible = false; const eyes = V3(), his = V3();
  /** Mónica (she may still be on her way when the workout begins). */
  const come = () => { const n = cast.get(id); if (!n || place) return; place = n.place; n.place = { pose: "stand" }; n.work = null; n.light = light; hers = n.own.size; n.own.box(...BOX); if (!her) { her = new Athlete(new Actor3(n, walkOf(hero), r), true); root.add(...her.under); } };
  return {
    ready: (async () => { for (let i = 0; i < 40 && !cast.get(id); i++) await new Promise((ok) => setTimeout(ok, 150)); })(), own, mine: true,
    enter() {
      on = true; here = false; beat = -1; light(hero.lamp); mine = hero.own.size; hero.own.box(...BOX); root.visible = true; come(); (me.fig as Me).on(); hero.things = false; hero.chat = false;
    },
    leave() { if (!on) return; on = false; towards(hero.lamp, dark, 1); if (mine) hero.own.box(...mine); if (her) { const n = (her.fig as Actor3).npc; n.light = null; if (hers) n.own.box(...hers); } down.of(null, null); root.visible = false; me.stop(); her?.stop(); for (const q of [me, her]) if (q) q.fig.root.userData.shaded = false; (me.fig as Me).off(); if (her && place) (her.fig as Actor3).npc.place = place; place = null; hero.things = true; hero.look = null; hero.chat = false; hero.ground = () => 0; },
    update(f): Lens {
      come(); const v = f.now, dt = f.dt, h = her?.fig as Actor3 | undefined, ch = f.actors.find((a) => a.id === id)?.ch;
      if (beat < 0) beat = v.beat; if (h && !here) { here = true; h.put(v.at.trainer.x, v.at.trainer.z, v.at.trainer.heading); }
      if (v.beat !== beat) { beat = v.beat; if (v.player) { me.do(v.player); her?.do(v.trainer); } }
      // they look at each other while she calls and praises, ahead of them while they move
      const { player: a, trainer: b } = v.at, R = hero.root, turnMe = turnBy(R.rotation.y, me.step(dt, a.heading)); R.position.set(a.x, MAT, a.z); R.rotation.y += turnMe; hero.ground = () => MAT; const rot = her ? her.step(dt, b.heading) : 0, calm = v.phase === "ready" || v.phase === "intro" || v.phase === "closing" || v.phase === "score";
      his.copy(R.position).setY(1.62); if (h) { h.npc.head.getWorldPosition(his); his.y += 0.07; } eyes.copy(hero.head).setY(hero.head.y + 0.055); const cam = f.cam.position;
      hero.look = me.busy ? null : calm || v.phase === "listen" ? his : cam; hero.update(dt, 0, 0, f.cam, f.size.y); me.shade();
      if (h && her) { her.akimbo = v.phase === "listen" || v.phase === "choose" || v.phase === "ready" ? 1 : 0; h.root.visible = true; h.root.position.set(b.x, MAT, b.z); h.root.rotation.y = rot; h.update(dt, f.cam, f.size.y, { rot, look: her.busy ? null : v.phase === "listen" || calm ? eyes : cam, ch, shade: her.busy || me.busy ? 1 : 2 }); her.shade(); }
      return {};
    },
    /* (their shade lies on the floor of this moment) */
    shades() { if (on) down.of(hero.own, her && (her.fig as Actor3).root.visible ? (her.fig as Actor3).npc.own : null); },
    dispose() { down.dispose(); room.scene.remove(root); (me.fig as Me).off(); },
  };
}
