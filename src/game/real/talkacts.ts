// What the learner does in a talk besides standing there: greets, speaks (their mouth goes with the words that come in at the
// microphone), is puzzled or glad, and gives, taps or takes what is being talked about. What goes from hand to hand is one thing in
// the world: it leaves the one hand where the other takes it, or lies on the counter in between.
import * as THREE from "three";
import { dayLamp, lamp, setLamp, towards } from "./cast/lamp";
import type { Life } from "./cast/life";
import { GRIPS } from "./hands";
import type { Hero } from "./hero";
import type { Field, Speech } from "./person";
import type { TalkCam } from "./talkcam";

const V = () => new THREE.Vector3(), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, a = V(), d = V(), f = V(), n = V(), m = new THREE.Matrix4();
/** The other one, as far as their hands go along: only the people of the cast have such hands. */
export interface Partner { root: THREE.Object3D; life: Life }
/** when the hands meet, and how long it all takes (s) */
const MEET = 1.05, LONG = 2.9;
export class Acts {
  private live: Speech = { rate: 0, n: 1, open: new Float32Array(1), wide: new Float32Array(1), round: new Float32Array(1), teeth: new Float32Array(1), loud: new Float32Array(1) }; private speaks = false; private t = 0; private greet = 0; private doing = false; private place = V(); private flat = false; private world: THREE.Object3D | null = null; private to: "me" | "him" | "down" | null = null; private sip = 0; private lively = 0.6; private grip = new THREE.Matrix4(); private flies = V(); private him: Partner | null = null;
  /** `top`: how high the counter is there, if there is one; `eyes`: the learner's, `his`: the other's. */
  update(dt: number, h: Hero, cam: TalkCam, eyes: THREE.Vector3, his: THREE.Vector3, him: Partner | null, top: (x: number, z: number) => number | null, /** they sit: their hands stay where they are */ sits = false) {
    const C = cam.cues, M = h.move; this.t += dt; if (C.t < dt * 1.5) { this.stop(h); this.greet = 0; }
    // ---- their voice: nobody hears it but the microphone, but the mouth goes with it
    if (C.me !== this.speaks) { this.speaks = C.me; h.say(C.me ? this.live : null, () => 0); } if (C.me) { const t = this.t, L = this.live, o = Math.abs(Math.sin(t * 13.4 + Math.sin(t * 3.1))) ** 1.2 * (0.78 + 0.22 * Math.sin(t * 2.3 + 1)) /* (four syllables a second) */, r = 0.5 + 0.5 * Math.sin(t * 5.7 + 2 * Math.sin(t * 1.9)); L.open[0] = o * 0.9; L.loud[0] = Math.min(1, o * 1.1); L.round[0] = o * r * 0.7; L.wide[0] = o * (1 - r) * 0.6; L.teeth[0] = 0.25 * (1 - r) * o; }
    // ---- greeting, puzzled, glad
    if (C.turns > 0 && this.greet < 2) this.greet += dt; const G = M.mood; G.greet = Math.max(0, this.greet - 0.35); G.puzzled = ss(0, 0.35, C.puzzled) * ss(3.2, 2.4, C.puzzled); G.glad = C.over ? 1 : 0.7 * ss(0, 0.3, C.glad) * ss(2, 1.2, C.glad); M.shy = cam.kind === "mine" || cam.kind === "mineClose" || cam.kind === "both";
    // ---- from hand to hand
    const u = C.handT; if (C.hand && u < 0.3 && !this.doing && !sits) this.begin(h, C.hand === "take", eyes, his, him, top); if (!this.doing) { if (this.sip > 0) { this.sip -= dt; h.pose = this.sip > 0 ? "cup" : null; } return; }
    const take = C.hand === "take", tap = C.hand === "tap", L = this.him?.life; if (u > LONG || C.over) { const cup = take && C.thing === "cup" && !C.over; this.stop(h); if (cup) { h.pose = "cup"; this.sip = 6.5; } return; }
    h.pose = u < (take ? MEET + 0.25 : tap ? 1.75 : MEET + 0.12) ? (take ? "take" : C.thing === "cup" ? "paper" : C.thing) : take && this.to === "me" && C.thing !== "cup" ? null : take && this.to === "me" ? "cup" : null; h.empty = !take && this.to !== null;
    // (the other's hand: out to meet it, back with it)
    if (L && this.him && !tap) { const near = this.reach(this.him); if (near) { const out = ss(take ? 0.15 : 0.35, take ? 0.85 : MEET, u) * ss(take ? 2.0 : 2.3, take ? MEET + 0.2 : MEET + 0.25, u); f.set(0.10, this.flat && !take ? -0.22 : -0.02, 1).normalize(); n.set(0.35, this.flat && !take ? -0.9 : 0.5, 0).normalize(); a.copy(this.place); this.him.root.worldToLocal(a); d.copy(a).addScaledVector(f, -0.135); d.y += this.flat ? 0.035 : 0; L.lively = Math.min(L.lively, 0.12); L.lead[1] = { to: d.clone(), turn: L.palms[1].turn(f, n, new THREE.Quaternion()), grip: GRIPS.open, share: out }; } }
    // (the thing itself)
    if (!tap && u >= MEET && this.to === null) this.pass(h, take);
    if (this.world && this.to === "him" && this.him) { const b = this.him.life.frame[17]; b.updateWorldMatrix(true, false); const k = Math.min(1, 0.11 / Math.max(0.01, this.flies.length())), z = 1 + (k - 1) * ss(MEET, MEET + 0.22, u); this.grip.setPosition(d.copy(this.flies).multiplyScalar(z)); this.world.matrix.multiplyMatrices(b.matrixWorld, this.grip); this.world.matrixWorldNeedsUpdate = true; if (u > 2.25) this.world.visible = false; } if (this.world && this.to === "down" && cam.kind !== "both" && u > 1.6) this.world.visible = false;
  }
  private aim = lamp(); private dark = lamp();
  /** Light on the learner's face as on the other's: one soft lamp from the side the camera isn't on, a little from behind on the other; gone again after the talk. */
  light(dt: number, h: Hero, F: Field | null | undefined, side: number, /** at least so bright (the grotto: from the fire) */ least?: THREE.Vector3) { let on = side !== 0 && !!F && setLamp(this.aim, F, h.root.position.x, h.root.position.z, h.root.rotation.y, side); if (on) { this.aim.col.value.multiplyScalar(0.8); this.aim.fill.value = 0.7; if (least) this.aim.col.value.max(least); } else if (side && least) { const r = h.root.rotation.y, a = r + side * 0.72, b = r - side * 2.45; this.aim.dir.value.set(Math.sin(a) * 0.85, 0.35, Math.cos(a) * 0.85).normalize(); this.aim.back.value.set(Math.sin(b) * 0.86, 0.5, Math.cos(b) * 0.86).normalize(); this.aim.col.value.copy(least); this.aim.backC.value.copy(least).multiplyScalar(0.25); this.aim.fill.value = 0.85; on = true; } const day = !on && !least && dayLamp(this.dark, F, h.root.position.x, h.root.position.z); if (on || day || h.lamp.fill.value < 0.999) towards(h.lamp, on ? this.aim : this.dark, 1 - Math.exp(-dt * 4)); return on; }
  private begin(h: Hero, take: boolean, eyes: THREE.Vector3, his: THREE.Vector3, him: Partner | null, top: (x: number, z: number) => number | null) {
    this.doing = true; this.to = null; this.him = him; this.lively = him?.life.lively ?? 0.6; h.empty = false; d.subVectors(his, eyes).setY(0); const l = d.length(); d.multiplyScalar(1 / Math.max(l, 0.1)); const k = Math.min(l * 0.5, 0.60), P = this.place.copy(eyes).addScaledVector(d, k); let y: number | null = null; for (let s = k; s > 0.3 && y === null; s -= 0.06) { y = top(eyes.x + d.x * s, eyes.z + d.z * s); if (y !== null) { P.x = eyes.x + d.x * s; P.z = eyes.z + d.z * s; } } this.flat = y !== null; P.y = y !== null ? y + 0.012 : Math.min(eyes.y, his.y) - 0.52; P.x -= d.z * 0.06; P.z += d.x * 0.06; h.move.aimAt = P; if (take) h.empty = true;
  }
  /** can they get there with the right hand? */
  private reach(p: Partner) { const s = p.life.joint(15, a).clone(); p.root.localToWorld(s); return s.distanceTo(this.place) < 1.3; /* (not quite there: nobody sees it from behind the learner; the thing goes the last hand's breadth by itself) */ }
  /** It changes hands now. */
  private pass(h: Hero, take: boolean) {
    if (take) { this.to = "me"; h.empty = false; return; } const o = h.held[h.move.doing ?? "papers"]; const near = !!this.him && this.reach(this.him); this.to = near ? "him" : "down"; if (!o || !h.root.parent) return;
    const w = (this.world = o.clone()); w.visible = true; w.scale.setScalar(1); w.matrixAutoUpdate = false; o.updateWorldMatrix(true, false); w.matrix.copy(o.matrixWorld); if (this.flat) { /* (flat on the counter) */ const y = Math.atan2(o.matrixWorld.elements[8], o.matrixWorld.elements[10]); w.matrix.makeRotationY(y).multiply(m.makeRotationZ(-Math.PI / 2)).setPosition(this.place.x - Math.sin(y) * 0.06, this.place.y + 0.002, this.place.z - Math.cos(y) * 0.06); } h.root.parent.add(w); w.updateMatrixWorld(true); if (near) { const b = this.him!.life.frame[17]; b.updateWorldMatrix(true, false); this.grip.copy(b.matrixWorld).invert().multiply(w.matrix); this.flies = V().setFromMatrixPosition(this.grip); }
  }
  /** Hands back to themselves. */
  stop(h: Hero) { if (this.speaks) { this.speaks = false; h.say(null); } if (this.doing || this.sip > 0) { h.pose = null; h.empty = false; h.move.aimAt = null; } if (this.him) { this.him.life.lead[1] = null; this.him.life.lively = this.lively; } this.world?.removeFromParent(); this.world = null; this.doing = false; this.to = null; this.him = null; this.sip = 0; const G = h.move.mood; G.greet = G.puzzled = G.glad = 0; h.move.shy = false; }
}
