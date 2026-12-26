// Karaoke at Café La Ceiba: the learner sings on the small stage (rooms/karaoke.ts). The game (karaoke/mode.ts) says when words are
// sung, when one breathes in, listens, claps or bows, and how the lamps glow; here a microphone is held to the mouth, the free hand
// speaks along, the bulbs answer, and at the end the café claps.
import * as THREE from "three";
import type { KaraokeView } from "../../karaoke/mode";
import { KARAOKE_MARK as MARK } from "../../karaoke/stage";
import { BALL, FOOT, HAND, HEAD, NECK, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, frame, puppetOf, mix, near, ss, turn, type Puppet, type Q, type V } from "../cars/puppet";
import type { One } from "../folk";

import { BULBS, STAGE, mic } from "../rooms/karaoke";
import type { Speech } from "../person";
import { lamp, towards, type Lamp } from "../cast/lamp";
import { fall, type Fall } from "./fall";
import { Me, type Grip } from "./figure";
import { SINGER_NOW } from "./marks";
import { Things } from "./things";
import type { Frame, Lens, Scene, Stage } from "./types";

/** The microphone's length, where the hand has it, the middle of its head (from its foot). */
const LONG = 0.205, HOLD = 0.080, TOP = LONG * 0.885;
const q0 = Q4(), q1 = Q4(), va = V3(), vb = V3(), Y1 = V3(0, 1, 0), Z1 = V3(0, 0, 1);

/** How the mouth stands on each vowel: open, wide, round, teeth. */
const VOWELS = [[1, 0.25, 0.05, 0.2], [0.62, 0.62, 0, 0.35], [0.80, 0, 0.85, 0], [1.05, 0.2, 0.1, 0.2], [0.36, 0.85, 0, 0.5], [0.72, 0, 0.75, 0], [0.42, 0, 1, 0], [0.70, 0.5, 0, 0.3]];
/** The free hand's gestures while they sing: a wide one out to the room, an open hand to whoever sits near, the hand on the heart. Each: where the hand is (palm's middle) beside the hip, on its way, out there, on its way back; which way fingers and palm look at the first, second and third
 *  of these places. The fingers are loose, the first one the straightest. */
const SING: Grip["deg"] = [[-3, -13, -2, 5], [-3, 8, 6], [4, 14, 9], [10, 20, 13], [11, 18, 12]];
const WAVES = ([
  { at: [[0.25, 0.83, 0.13], [0.06, 1.18, 0.44], [0.57, 1.37, 0.33], [0.55, 1.02, 0.35]], fingers: [[0.05, -1, 0.14], [-0.25, 0.25, 0.93], [0.80, 0.32, 0.50]], palm: [[-1, 0, 0.15], [-0.35, 0.90, -0.33], [-0.15, 0.80, 0.58]], go: 0.95, stay: 0.85, back: 1.10, rest: 1.3 },
  { at: [[0.25, 0.83, 0.13], [0.16, 0.99, 0.40], [0.36, 1.16, 0.45], [0.40, 0.96, 0.30]], fingers: [[0.05, -1, 0.14], [0.02, -0.15, 0.95], [0.36, 0.16, 0.92]], palm: [[-1, 0, 0.15], [-0.75, 0.60, 0.05], [-0.42, 0.88, -0.05]], go: 0.72, stay: 0.80, back: 0.95, rest: 1.1 },
  { at: [[0.25, 0.83, 0.13], [0.25, 1.10, 0.42], [0.055, 1.345, 0.205], [0.27, 1.02, 0.38]], fingers: [[0.05, -1, 0.14], [-0.40, 0.10, 0.91], [-0.92, 0.38, 0.05]], palm: [[-1, 0, 0.15], [-0.80, 0.30, -0.36], [-0.10, -0.06, -1]], go: 0.85, stay: 1.15, back: 1.00, rest: 1.5 },
] as { at: [number, number, number][]; fingers: [number, number, number][]; palm: [number, number, number][]; go: number; stay: number; back: number; rest: number }[]).map((g) => { const v = (a: [number, number, number][]) => a.map((x) => V3(...x)), F = v(g.fingers).map((x) => x.normalize()), N = v(g.palm).map((n, i) => n.addScaledVector(F[i], -n.dot(F[i])).normalize()); return { ...g, at: v(g.at), palm: N, /* (the left hand's thumb) */ thumb: N.map((n, i) => V3().crossVectors(n, F[i])) }; });
const bend = (a: V, b: V, c: V, t: number, out: V) => out.set(0, 0, 0).addScaledVector(a, (1 - t) * (1 - t)).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(c, t * t);
/** The light on whoever sings: from the café's windows before them, high and from the side, and the sign's warm glow from behind. */
const light = (K: Lamp) => { K.fill.value = 0.60; K.dir.value.set(-0.66, 0.44, 0.60).normalize(); K.col.value.set(2.35, 2.05, 1.66); K.back.value.set(0.80, 0.42, -0.42).normalize(); K.backC.value.set(0.50, 0.27, 0.17); };

export const karaokeScene = (S: Stage): Scene<KaraokeView> => new Karaoke(S);

class Karaoke implements Scene<KaraokeView> {
  readonly ready = Promise.resolve(); private me: Me; private things: Things; private mic: THREE.Group; private set = new THREE.Group(); private halos: THREE.Points; private pool: THREE.Mesh; private t = 0; private n: KaraokeView | null = null; private from: { p: V; rot: number } | null = null; private up = 0.24; private glow = 0; private left = 0; private free = V3(); private live: Speech; private says = false; private cheer = new Map<One, { p: Puppet; k: number; f: number; s: number }>(); private eye = V3(); private look = V3(); private heart = 0; /** the free hand's gesture: how long ago it began (under 0: not yet), which one, how far out it is */ private wave = { t: -0.9, kind: 0, out: 0 }; private near1: { x: number; z: number } | null = null;
  constructor(private s: Stage) {
    this.me = new Me(s.hero); this.things = new Things(s.r, s.room, [0.62, 0.52, 0.42], [], 256, -Math.PI / 2); this.mic = this.things.make("microphone", (k) => mic(k, [0, 0, 0], [0, LONG, 0]), 0); this.set.add(this.mic); const f = () => new Float32Array(1); this.live = { rate: 0, n: 1, open: f(), wide: f(), round: f(), teeth: f(), loud: f() };
    // the bulbs' glow, and the warm light they throw on the boards: added over the picture
    const P: number[] = [], K: number[] = []; BULBS.forEach(([x, y], i) => { P.push(STAGE.wall - 0.036, STAGE.up + y, STAGE.z + x); K.push(i / BULBS.length); }); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aAt", new THREE.Float32BufferAttribute(K, 1));
    this.halos = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uH: { value: 600 } }, vertexShader: "attribute float aAt; varying float vA; uniform float uT, uH, uK; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vA = .72 + .28 * sin(uT * 2.1 - aAt * 25.13); gl_Position = projectionMatrix * m; gl_PointSize = uH * projectionMatrix[1][1] * (.10 + .12 * uK) / -m.z; }", fragmentShader: "varying float vA; uniform float uK; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 2.4); gl_FragColor = vec4(vec3(1., .66, .34) * a * vA * (.16 + .75 * uK), 1.); }" })); this.halos.name = "karaoke-glow"; this.halos.renderOrder = 5; this.set.add(this.halos);
    this.pool = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uK: { value: 0 } }, vertexShader: "varying vec2 v; void main(){ v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 v; uniform float uK; void main(){ float d = length(v); gl_FragColor = vec4(vec3(1., .70, .40)*smoothstep(-1.,-.12,-d) * uK, 1.); }" })); this.pool.position.set(MARK.x - 0.05, STAGE.up + 0.0045, MARK.z); this.pool.scale.set(0.98, 1, 0.92); this.pool.renderOrder = 1; this.pool.name = "karaoke-pool"; this.set.add(this.pool);
  }
  private shade: Fall[] = []; private dark = lamp(); private vowel = 0; private quiet = true; private held = 0; private lips = [0, 0, 0, 0]; private weight = 0; private foot = [0, 0];
  /** Their shade on the boards and on the painted board behind them. */
  shades() { const o = this.from ? this.s.hero.own : null; for (const f of this.shade) f.of(o, null); }
  enter() { if (!this.shade.length) { const a = fall(this.s.tier, [MARK.x + 0.15, STAGE.up + 0.016, MARK.z], [2.6, 2.6], 0.09), b = fall(this.s.tier, [STAGE.wall - 0.052, STAGE.up + 1.1, MARK.z], [2.2, 2.6], 0.09); b.mesh.rotation.z = Math.PI / 2; b.k.value = 0.5; a.k.value = 0.62; this.shade.push(a, b); this.set.add(a.mesh, b.mesh); } this.s.room.scene.add(this.set); this.mic.visible = false; this.halos.visible = this.pool.visible = true; }
  leave() {
    if (!this.set.parent) return;
    this.down(); this.set.removeFromParent(); this.s.hero.say(null);
    // Leaving during applause can skip the last frame that gives the guests their cups back.
    SINGER_NOW.t = SINGER_NOW.near = 0;
    // Leaving during the applause skips the last pose that would give everyone their things back.
    for (const [o] of this.cheer) {
      { o.s.act = undefined;
      for (const h of o.life?.things ?? []) h.m.visible = true;
      delete o.root.userData.since;
      delete o.root.userData.watch;
    }
    o.root.userData.since = o.root.userData.watch = 0; for (const h of o.life?.things ?? []) h.m.visible = true; }
    this.cheer.clear();
    SINGER_NOW.t
  = SINGER_NOW.near = 0;
  }
  /** off the stage, back to where they stood */
  private down() { if (!this.from) return; const h = this.s.hero; towards(h.lamp, this.dark, 1); for (const f of this.shade) f.of(null, null); this.me.off(); h.ground = () => 0; h.things = true; h.look = null; h.root.position.copy(this.from.p); h.root.rotation.y = this.from.rot; this.from = null; this.mic.visible = false; this.says = false; h.say(null); }
  private go() { const h = this.s.hero; light(h.lamp); this.from = { p: h.root.position.clone(), rot: h.root.rotation.y }; h.pose = null; h.chat = false; h.things = false; this.up = 0.24; this.left = 0; h.ground = () => STAGE.up + 0.004; this.me.on(); this.me.body = (p, dt) => this.body(p, dt); this.mic.visible = true; }

  /** The body goes with the song: weight from one side to the other, breath, bow; then where both hands are. */
  private body(p: Puppet, dt: number) {
    const n = this.n!, t = this.t, live = this.heart, w = t * 2 * Math.PI * 0.46, sway = Math.sin(w) * live, step = Math.sin(w * 2 + 0.6) * live, r = this.me.root; r.updateWorldMatrix(true, false);
    // (the weight goes over to one leg for some bars, then to the other: hips 8 cm from side to side; the free foot keeps time with its heel)
    { const goal = Math.tanh(2.6 * Math.sin(t * 0.83)) * live; this.weight = near(this.weight, goal, dt, 3.2); const S = this.weight, J = p.J, beat = Math.max(0, Math.sin(w * 2)) ** 0.7, wide = Math.abs(J[BALL].x) + 0.045, z0 = J[BALL].z; /* (places of their own, not what the last picture left) */
      p.sit(va.set(0.040 * S, J[THIGH].y - 0.016 - 0.006 * beat * live, z0 - (J[BALL].z - J[FOOT].z) * 0.72), turn(0.03, 0.07 * S, 0.070 * S, q1)); p.fk();
      for (const s of [0, 1] as const) { const o = s * SIDE, sd = s ? -1 : 1, free = ss(0.25, 0.9, -S * sd); this.foot[s] = near(this.foot[s], free * (0.10 + 0.30 * beat), dt, 16); const h = this.foot[s], yaw = sd * 0.20, g = turn(h, yaw, 0, Q4()), to = J[FOOT + o].clone().sub(J[BALL + o]).applyQuaternion(g).add(vb.set(sd * wide, J[BALL + o].y, z0 + (s ? -0.035 : 0.05))); p.limb(THIGH + o, to, V3(Math.sin(yaw) * 0.8, 0, 1), g); p.L[BALL + o].copy(turn(-h, 0, 0, q1)); } p.fk(); }
    /* (chest and chin go a little with the arm) */ const wide = this.wave.kind === 0 ? this.wave.out : 0, near1 = this.wave.kind === 1 ? this.wave.out : 0, heart = this.wave.kind === 2 ? this.wave.out : 0; /* (hand on the heart: the chin goes up, the shoulders come round) */
    const lean = 0.30 * n.bow - 0.050 * n.breath + 0.035 * n.clap + 0.05 * n.mark + 0.018 * step, tip = 0.030 * sway + 0.05 * n.listening; for (const [b, k] of [[S1, 0.4], [S2, 0.35], [S3, 0.25]] as const) p.L[b].premultiply(turn((lean - 0.05 * wide) * 1.5 * k, (0.05 * Math.sin(w * 0.5) * live + 0.16 * wide + 0.10 * near1) * k, (tip - 0.05 * wide) * k, q0)); p.L[NECK].premultiply(turn(0.05 * n.accent * live - 0.09 * n.breath + 0.12 * n.bow, 0.10 * Math.sin(w * 0.5 + 0.8) * live, -tip * 0.6, q0)); p.L[HEAD].premultiply(turn(-0.03 * live + 0.05 * step - 0.07 * wide - 0.09 * heart, 0.24 * n.listening, -tip * 0.5 - 0.06 * n.listening, q0)); p.fk();
    // ---- the microphone: at the lips while they sing, before the chest while they wait, down by the side after the last bow
    const o = (x: number, y: number, z: number, b: number) => V3(x, y, z).applyQuaternion(p.G[b]).add(p.P[b]), H = this.s.hero.who === "man" ? 1 : 0.94, lips = o(-0.004, this.s.hero.who === "man" ? -0.018 : 0.010, 0.110 * H, HEAD), u = ss(0.12, 1, this.up), away = ss(0.13, 0, this.up), dirS = V3(0.16, 0.74, -0.58).normalize(), headS = lips.clone().add(V3(-0.002, -0.064, 0.060 - 0.008 * n.lift)), rest = o(-0.055, 0.02 + 0.006 * Math.sin(t * 1.3), 0.235, S3), dirR = V3(0.34, 0.80, 0.05).normalize(), low = V3(-0.255 * H, 0.90 * H, 0.10), dirL = V3(0.05, 0.35, 0.94).normalize(), dir = dirR.clone().lerp(dirS, u).lerp(dirL, away).normalize(), at = rest.clone().lerp(headS.clone().addScaledVector(dirS, -(TOP - HOLD)), u).lerp(low, away), M = r.matrixWorld;
    const palm = V3(0.80, 0.15, -0.55).lerp(V3(0.72, 0.1, -0.70), u).lerp(V3(1, 0, 0), away); this.me.reach[1] = { at: at.clone().applyMatrix4(M), up: dir.clone().transformDirection(M), palm: palm.clone().transformDirection(M), grip: this.me.grip(1, 0.0172, { slant: 0.16, deep: 1.0 }), k: 1, elbow: V3(mix(-0.62, -0.75, u), -1, mix(-0.12, 0.12, u)).transformDirection(M) }; this.at.copy(at).applyMatrix4(M); this.dir.copy(dir).transformDirection(M); this.face.copy(palm).transformDirection(M);
    // ---- the free hand: out to the room, to a guest near by, and back to the hip; up for the clap, against the other hand when it claps
    const clap = Math.max(n.clap, 0), duty = Math.max(n.lead, clap, n.pickup * 0.8, 0.9 * n.mark, 0.5 * n.listening), W = this.wave, G = WAVES[W.kind], g = W.t > 0 ? ss(0, 0.30, W.t) * ss(G.go + G.stay + G.back, G.go + G.stay + G.back * 0.62, W.t) : 0; this.left = near(this.left, Math.min(1, duty), dt, duty > this.left ? 5 : 3); this.me.reach[0] = null;
    if (Math.max(this.left, g) > 0.01) {
      const go = V3(), pl = V3(), th = V3(), a = ss(0, G.go, W.t), b = ss(G.go + G.stay, G.go + G.stay + G.back, W.t), beat = 0.014 * Math.sin(w * 2) * a * (1 - b);
      if (b > 0) { bend(G.at[2], G.at[3], G.at[0], b, go); bend(G.palm[2], G.palm[1], G.palm[0], b, pl); bend(G.thumb[2], G.thumb[1], G.thumb[0], b, th); } else { bend(G.at[0], G.at[1], G.at[2], a, go); bend(G.palm[0], G.palm[1], G.palm[2], a, pl); bend(G.thumb[0], G.thumb[1], G.thumb[2], a, th); } go.multiplyScalar(H); go.y += beat + 0.02 * Math.sin(t * 1.9) * a * (1 - b); pl.normalize(); th.normalize();
      if (this.left > 0.01) { const out = V3(0.40 * H, 1.20 * H + 0.05 * Math.sin(w), 0.34), ready = V3(0.13, 1.20 * H, 0.33), hit = at.clone().add(V3(0.050, 0.0, 0.030)), k = Math.max(ss(0, 0.8, n.lead), clap), q = this.left / (this.left + g); go.lerp(out.lerp(ready, k).lerp(hit, ss(0.3, 1, clap)), q); pl.lerp(V3(-0.10, 0.62, 0.75).lerp(V3(-1, 0.1, -0.05), k).normalize(), q).normalize(); th.lerp(V3(0.55, 0.65, -0.35).lerp(V3(0, 0.6, -0.7), k).normalize(), q).normalize(); }
      this.me.reach[0] = { at: go.applyMatrix4(M), up: th.transformDirection(M), palm: pl.transformDirection(M), grip: this.loose ??= { ...this.me.flat(0), deg: SING, spread: 5 }, k: Math.max(this.left, g), open: (0.05 + 0.30 * a * (1 - b) * (1 - this.left)) * (W.kind === 2 ? 0.4 : 1), elbow: V3(0.55, -1, -0.15).transformDirection(M) };
    }
    // ---- the face goes along: brows up on the wide gesture, a smile for the guest
    { const m = this.s.hero.move; m.brows = Math.max(m.brows, live * (0.22 + [0.55, 0.15, 0.45][W.kind] * W.out)); m.smile = Math.max(m.smile, live * (0.22 + [0.10, 0.42, 0.16][W.kind] * W.out)); }
  }
  private loose?: Grip; private at = V3(); private dir = V3(0, 1, 0); private face = V3(1, 0, 0);

  update(f: Frame<KaraokeView>): Lens {
    const { dt, now: n, cam, size } = f, h = this.s.hero; this.n = n; this.t += dt; /* (the camera: all of the stage first, then slowly nearer, from the knees up: marks.ts) */ if (!n.staged) SINGER_NOW.t = SINGER_NOW.near = 0; else { if (n.singing && !n.ended) SINGER_NOW.t += dt; SINGER_NOW.near = n.ended ? 0 : ss(0.8, 7.5, SINGER_NOW.t); } if (n.staged && !this.from) this.go(); else if (!n.staged && this.from) this.down();
    this.up = near(this.up, n.ended && n.bow < 0.05 ? 0 : n.hand, dt, 7); this.heart = near(this.heart, n.staged && (n.singing || n.hand > 0.5) && !n.ended ? 1 : n.staged && !n.ended ? 0.35 : 0, dt, 2.4); { const W = this.wave, G = WAVES[W.kind], all = G.go + G.stay + G.back; /* (none begins in a pause; one that has begun is finished) */ if (W.t < 0 && W.t + dt >= 0 && !(n.singing && this.heart > 0.6)) W.t = -0.05; else W.t += dt; if (W.t > all) { W.t = -G.rest; W.kind = (W.kind + 1) % WAVES.length; } W.out = W.t > 0 ? ss(0.1, G.go, W.t) * ss(all, G.go + G.stay, W.t) : 0; }
    if (n.staged) {
      h.root.position.set(MARK.x + 0.012 * Math.sin(this.t * 1.7) * this.heart, MARK.y, MARK.z); h.root.rotation.y = MARK.rot + 0.10 * Math.sin(this.t * 0.52) * this.heart;
      // (eyes over the people's heads, now and then down to whoever looks on)
      this.look.set(1.4 + 1.6 * Math.sin(this.t * 0.31), 1.42 + 0.12 * Math.sin(this.t * 0.47), 0.6 + 1.7 * Math.sin(this.t * 0.23 + 1)); h.look = n.ended ? this.look.copy(cam.position) : this.look.lerp(cam.position, 0.45 + 0.35 * Math.sin(this.t * 0.4)); if (!n.ended && this.wave.kind === 1 && this.wave.out > 0) { /* (the open hand is for somebody: the one who sits nearest) */ this.near1 ??= (this.s.folk?.people ?? []).filter((o) => !o.s.way && o.s.seat !== undefined && Math.hypot(o.x - MARK.x, o.z - MARK.z) > 0.9).sort((a, b) => Math.hypot(a.x - MARK.x, a.z - MARK.z) - Math.hypot(b.x - MARK.x, b.z - MARK.z))[0] ?? null; if (this.near1) this.look.lerp(va.set(this.near1.x, 1.2, this.near1.z), this.wave.out); }
      const o = n.singing ? Math.min(1, 0.14 + 0.95 * n.accent) : 0, L = this.live; /* (a vowel for each syllable, a new one when a word lasts; the lips need a tenth of a second from one to the next) */ this.held += dt; if (n.accent < 0.25) this.quiet = true; else if (this.quiet || this.held > 0.42) { this.quiet = false; this.held = 0; this.vowel = (this.vowel + 1 + Math.floor(this.t * 7.3) % 3) % VOWELS.length; } this.lips = this.lips.map((x, i) => near(x, VOWELS[this.vowel][i] * (i ? Math.sqrt(o) : o), dt, 17)); const [a, b, c, d] = this.lips; L.open[0] = a; L.loud[0] = o; L.wide[0] = b * 0.8; L.round[0] = c; L.teeth[0] = d; if (n.singing !== this.says) { this.says = n.singing; h.say(n.singing ? L : null, () => 0); }
    }
    h.update(dt, 0, 0, cam, size.y); if (n.staged) { frame(q0, this.dir, this.face); frame(q1, Y1, Z1); this.mic.quaternion.copy(q0).multiply(q1.invert()); this.mic.position.copy(this.at).addScaledVector(this.dir, -HOLD); }
    // ---- the lamps
    this.glow = near(this.glow, n.glow, dt, n.glow > this.glow ? 24 : 6); const G = Math.min(1, 0.22 * this.heart + 0.85 * this.glow), u = (this.halos.material as THREE.ShaderMaterial).uniforms; u.uK.value = G; u.uT.value = this.t * (0.4 + this.heart); u.uH.value = size.y; (this.pool.material as THREE.ShaderMaterial).uniforms.uK.value = n.staged ? 0.05 + 0.10 * G : 0.03;
    this.claps(n, dt); return { focus: n.staged && !n.applause ? cam.position.distanceTo(va.set(h.root.position.x, 1.5, h.root.position.z)) : 0, aperture: n.staged && !n.applause ? 0.006 : 0 };
  }
  /** At the end those who sit near clap, each in their own time; during the song they turn to the stage. */
  private claps(n: KaraokeView, dt: number) {
    const folk = this.s.folk; if (!folk) return; for (const o of folk.people) if (!this.cheer.has(o) && !o.s.way && !o.s.act && Math.hypot(o.x - 3, o.z - 1.6) < 6.2 && Math.hypot(o.x, o.z) < 20) { const c = { p: puppetOf(o.f, folk.parents), k: 0, f: 3.4 + ((o.x * 7.3 + o.z * 3.1) % 1) * 1.1, s: Math.abs((o.x * 5.7 + o.z * 9.1) % 1) }; this.cheer.set(o, c); o.s.act = (w, d) => this.clap(w, c, d); } void n; void dt;
  }
  private clap(o: One, c: { p: Puppet; k: number; f: number; s: number }, dt: number): boolean {
    // (first as they sit by themselves; the hands, and the head turned to whoever sings, go over it)
    const act = o.s.act; o.s.act = undefined; o.pose(null, dt); o.s.act = act; const n = this.n, on = n?.applause ? 1 : 0; c.k = near(c.k, on, dt, on ? 4 - 2 * c.s : 3); for (const h of o.life?.things ?? []) h.m.visible = c.k < 0.04; /* (what they held is put away meanwhile) */ const p = c.p, B = o.bones; let a = Math.atan2(MARK.x - o.x, MARK.z - o.z) - o.rot; a = Math.atan2(Math.sin(a), Math.cos(a)); /* (one after the other: the first after 0.85 s; they look on for a while, back to their plate, and up again) */ const U = o.root.userData; U.since = n?.staged ? (U.since ?? 0) + dt : 0; const turnUp = 0.85 + c.s * 1.5, watch = n?.staged && U.since > turnUp && (n.applause || Math.sin(U.since * (0.34 + 0.1 * c.s) + c.s * 5) > -0.72) ? 1 : 0; U.watch = near(U.watch ?? 0, watch, dt, 2.6); const w = o.root.userData.watch as number; if (w < 0.01 && c.k < 0.01) return true;
    for (let i = 0; i < p.n && i < B.length; i++) p.L[i].copy(B[i].quaternion); p.hip.copy(B[0].position); const own = w > 0.02 && c.k < 0.04 && o.life?.things?.length ? (p.fk(), [0, 1].map((s) => ({ at: p.P[HAND + s * SIDE].clone(), g: p.G[HAND + s * SIDE].clone() }))) : null; /* (whoever has the stage behind them turns on the chair, shoulders too) */ const back = ss(1.3, 2.2, Math.abs(a)), tw = Math.max(-1.25 - 0.5 * back, Math.min(1.25 + 0.5 * back, a)) * w; for (const b of [NECK, HEAD]) p.L[b].slerp(q0.identity(), 0.75 * w); for (const [b, k] of [[S1, 0.10 * back], [S2, 0.08 + 0.06 * back], [S3, 0.16], [NECK, 0.32], [HEAD, 0.34]] as const) p.L[b].premultiply(turn(b === HEAD ? -0.05 * w : 0, tw * k, 0, q0)); p.fk();
    // (what they hold stays where it is, and so do the hands that hold it)
    // (whoever has something in both hands lowers it over the plate while they look on: nobody chews at a singer)
    if (own) { const m = V3().addVectors(own[0].at, own[1].at).multiplyScalar(0.5); if (own[0].at.distanceTo(own[1].at) < 0.34 && m.y > 0.86) { const d = vb.set(0, 0.845, 0.34).sub(m).multiplyScalar(ss(0.05, 0.9, w)); for (const h of own) h.at.add(d); for (const h of o.life?.things ?? []) if (va.setFromMatrixPosition(h.m.matrix).distanceTo(m) < 0.3) { h.m.matrix.setPosition(va.add(d)); h.m.matrixWorldNeedsUpdate = true; } } }
    if (own) for (const s of [0, 1] as const) p.limb(UP + s * SIDE, own[s].at, V3(s ? -0.7 : 0.7, -1, -0.2), own[s].g, 0);
    if (c.k > 0.01) { const t = this.t * c.f * 2 * Math.PI * 0.5 + c.s * 6, gap = 0.045 + 0.075 * Math.abs(Math.sin(t)) ** 0.8, mid = V3(0, -0.04, 0.27).applyQuaternion(p.G[S3]).add(p.P[S3]), keep = [UP, UP + 1, UP + 2, UP + SIDE, UP + SIDE + 1, UP + SIDE + 2].map((i) => p.L[i].clone()); for (const s of [0, 1] as const) { const g = s ? -1 : 1, b = UP + s * SIDE, F = va.set(-g * 0.18, 0.86, 0.48).normalize(), N = vb.set(-g, 0.05, 0.1), h = p.hands[s], end = h ? h.turn(F, N, Q4()) : undefined; p.limb(b, mid.clone().add(V3(g * gap, -0.02 + 0.015 * g, 0)), V3(g * 0.7, -1, -0.2), end); } keep.forEach((q: Q, i) => { const j = i < 3 ? UP + i : UP + SIDE + i - 3; p.L[j].copy(q.slerp(p.L[j], c.k)); }); }
    for (let i = 0; i < p.n && i < B.length; i++) B[i].quaternion.copy(p.L[i]); o.root.updateMatrixWorld(true); /* (`pose` has reckoned them without this) */ return true;
  }
  keep(x: number, z: number) { void x; void z; return true; }
  dispose() { this.leave(); for (const f of this.shade) f.dispose(); this.things.dispose(); this.halos.geometry.dispose(); (this.halos.material as THREE.Material).dispose(); this.pool.geometry.dispose(); (this.pool.material as THREE.Material).dispose(); }
}
void HAND;
