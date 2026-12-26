// What the learner does in a talk besides standing there: greets, is puzzled or glad, has a small gesture for some of their words, listens (a nod
// after a word that counts, a blink where a line ends, now and then a deeper breath), looks for a word when nothing comes at the microphone; and
// gives, taps or takes what is being talked about (their mouth: ownvoice.ts; how all of it looks: hero-move.ts). What goes from hand to hand is one thing in
// the world: it leaves the one hand where the other takes it, or lies on the counter in between.
import * as THREE from "three";
import { useStore } from "../../state/store";
import { dayLamp, lamp, setLamp, towards } from "./cast/lamp";
import type { Life } from "./cast/life";
import { GRIPS } from "./hands";
import type { Hero } from "./hero";
import type { Say } from "./hero-move";
import type { Field } from "./person";
import type { TalkCam } from "./talkcam";

const V = () => new THREE.Vector3(), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, a = V(), d = V(), f = V(), n = V(), m = new THREE.Matrix4();
/** Which words have a gesture, in both of the game's languages; the first that fits. (words that ask are known by their accents: a microphone hears no question marks) */
const W = (words: string) => new RegExp(`(?<![\\p{L}])(${words})(?![\\p{L}])`, "giu"), SAYS: [Say, RegExp, boolean?][] = [["thank", W("gracias|muy amable|se lo agradezco|te lo agradezco|thanks?|thank you|cheers")], ["self", W("duelen?|dolor(es)?|fiebre|tos|mareo|maread[oa]|enferm[oa]|alérgic[oa]|alergia|pain|hurts?|\\p{L}*ache|fever|cough|sick|dizzy|allergic"), true], ["ask", W("qué|cómo|cuál(es)?|dónde|cuándo|cuánt[oa]s?|puede|podría|hay|where|how|what|which|when|can you|could you|do you|is there|are there|and you|y (usted(es)?|tú|vos(otr[oa]s)?)")],
  ["self", W("soy|me llamo|mi nombre|mi apellido|me siento|vengo de|vivo|trabajo|my name|i am|i'm|i feel|i live|i work|i come from")], ["point", W("quiero|quisiera|me (da|pone|trae|gustaría)|para (mí|llevar)|un|una|es[aeo]|est[aeo]|aquel|aquella|aquí|allí|allá|i'd like|i want|i'll (have|take)|can i|could i|may i|this|that|here|there|please|por favor")]];
/** the gesture for a word that begins after the letter `from` and not after `to` */
function gesture(words: string, from: number, to: number): { k: Say; hurts: boolean } | null { for (const [k, r, hurts] of SAYS) for (const m of words.matchAll(r)) if (m.index > from && m.index <= to) return { k, hurts: !!hurts }; return null; }
/** how long each takes (s) */
const TAKES: Record<Say, number> = { point: 1.25, self: 1.95, thank: 1.55, ask: 1.45, beat: 1.0, seek: 1.9 };
/** where in a line the word that counts is said (0 to 1): a number, or the longest one, not among the first or the last */
function weighs(line: string): number { let best = 4.5, at = -1; for (const m of line.matchAll(/[\p{L}\d]+/gu)) { const end = (m.index + m[0].length) / line.length, v = m[0].length + (/\d/.test(m[0]) ? 6 : 0); if (end > 0.18 && end < 0.86 && v > best) { best = v; at = end; } } return at; }
/** The other one, as far as their hands go along: only the people of the cast have such hands. */
export interface Partner { root: THREE.Object3D; life: Life }
/** when the hands meet, and how long it all takes (s) */
const MEET = 1.05, LONG = 2.9;
export class Acts {
  private t = 0; private greet = 0; private doing = false; private place = V(); private flat = false; private world: THREE.Object3D | null = null; private to: "me" | "him" | "down" | null = null; private sip = 0; private lively = 0.6; private grip = new THREE.Matrix4(); private flies = V(); private him: Partner | null = null; /** how many letters of their words have had their gesture; how long nothing has been added to them; when the last gesture was */ private told = -1; private still = 9; private waved = -9; private last: Say | null = null; private count = 0; /** listening: which line, where its word that counts comes (s), how long he has been heard without a pause; the next nod, the last one, the next deep breath */ private turn = -1; private word = -1; private voiced = 0; private due = -1; private again = false; private nodded = -9; private breath = 6; private spoke = false; private lost = false;
  /** `top`: how high the counter is there, if there is one; `eyes`: the learner's, `his`: the other's. */
  update(dt: number, h: Hero, cam: TalkCam, eyes: THREE.Vector3, his: THREE.Vector3, him: Partner | null, top: (x: number, z: number) => number | null, /** they sit: their hands stay where they are */ sits = false) {
    const C = cam.cues, M = h.move; this.t += dt; if (C.t < dt * 1.5) { this.stop(h); this.greet = 0; this.waved = this.nodded = -99; this.turn = -1; this.lost = false; } this.words(dt, h, C.hand !== null && C.handT < LONG, sits); this.listen(dt, h, C, cam.cut && (cam.kind === "mine" || cam.kind === "mineClose")); this.search(h, C.over ? -1 : C.seek, sits, cam.hand);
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
  /** A gesture for the word they begin to say: not for every line, never the same one twice within five seconds; nothing while something goes from hand to hand. */
  private words(dt: number, h: Hero, hands: boolean, sits: boolean) {
    const G = h.move.mood, at = G.said, man = h.who === "man"; if (!at || at < this.told) { this.told = 0; this.count = 0; } if (!at) this.told = -1; this.still = at > this.told ? 0 : this.still + dt;
    if (at > this.told) {
      const g = gesture(G.words, this.told, at), gap = this.t - this.waved; this.told = at; if (g?.k === "thank" && this.last !== "thank" && this.due < 0) { this.due = 0.12; this.nodded = -99; } /* (whoever says thank you nods) */
      const k: Say | null = g ? g.k : at > 7 && !this.count && gap > (man ? 7 : 4) && !gesture(G.words, -1, 999) ? "beat" : null; if (k && !hands && !sits && !h.pose && gap > (this.last === "beat" || (k === "ask" && this.last === "thank") ? 0.45 : man ? 2.6 : 1.7) /* ("fine, thank you. And you?": straight from the heart to the other one) */ && !(k === this.last && gap < 5) && !(man && k === "point" && this.count)) { G.say = { k, t: 0, T: TAKES[k] * (man ? 1.1 : 1) * (g?.hurts ? 1.15 : 1), hurts: g?.hurts }; this.waved = this.t; this.last = k; this.count++; }
    } const S = G.say; if (S && ((this.still > 0.32 && S.t > 0.8 && S.k !== "seek") || hands)) S.t = Math.max(S.t, S.T - 0.35); /* (the last word is said: the hand is on its way back) */
  }
  /** They listen: a nod a quarter of a second after a word that counts or where the other one takes breath, a blink where a line ends (theirs, too), a deeper breath now and then. */
  private listen(dt: number, h: Hero, C: TalkCam["cues"], /** the camera has just turned to them */ seen: boolean) {
    const G = h.move.mood, man = h.who === "man", soon = () => { if (this.due < 0 && this.t - this.nodded > (man ? 3.3 : 2.3)) this.due = 0.18 + 0.17 * Math.random(); }; G.cued = true;
    if (C.him) { if (C.turns !== this.turn) { this.turn = C.turns; this.voiced = 0; const c = useStore.getState().conv, at = weighs(c.transcript.find((l) => l.id === c.speaking)?.sentence?.say ?? ""); this.word = at < 0 ? -1 : at * C.total; } if (C.loud > 0.25) this.voiced += dt; if (this.word > 0 && C.gone > this.word) { this.word = -1; soon(); } else if (C.loud < 0.1 && this.voiced > 0.8) { this.voiced = 0; soon(); } if (seen && this.t - this.nodded > 0.9) { this.nodded = -99; soon(); } }
    if (this.due >= 0 && (this.due -= dt) < 0) { const deep = 0.052 + 0.035 * Math.random(); G.nod = { t: 0, T: 0.30 + 0.15 * Math.random(), a: this.again ? deep * 0.55 : man ? deep * 0.85 : deep }; this.nodded = this.t; this.again = !this.again && !man && Math.random() < 0.4; this.due = this.again ? 0.34 : -1; }
    const on = C.him || h.move.talk > 0.5; if (this.spoke && !on) G.blink = true; this.spoke = on; if ((this.breath -= dt) < 0 && !C.me) { this.breath = 8 + 6 * Math.random(); G.sigh = 0; }
  }
  /** The microphone is on and nothing comes (Cues.seek; the camera goes to their face then): they look for a word, a breath, a hand that begins something and doesn't know what; back to the other one after a second, or as soon as it comes. */
  private search(h: Hero, seek: number, sits: boolean, /** which side the camera is on: they look away from it, not into the lens */ hand: 1 | -1) {
    const G = h.move.mood; if (seek >= 0 && !this.lost) { G.seek = 0; G.side = hand; G.sigh = -0.2; this.breath = Math.max(this.breath, 6); if (!sits && !h.pose && !G.say) G.say = { k: "seek", t: -0.3, T: TAKES.seek }; }
    else if (seek < 0 && this.lost && G.seek < 1.3) { G.seek = 9; if (G.say?.k === "seek") G.say.t = Math.max(G.say.t, G.say.T - 0.35); } /* (it came) */ this.lost = seek >= 0;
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
    // A stand-in without a hand rig takes the object off camera. Leave it behind only on a counter.
    if (!near && !this.flat) return;
    const w = (this.world = o.clone()); w.visible = true; w.scale.setScalar(1); w.matrixAutoUpdate = false; o.updateWorldMatrix(true, false); w.matrix.copy(o.matrixWorld); if (this.flat) { /* (flat on the counter) */ const y = Math.atan2(o.matrixWorld.elements[8], o.matrixWorld.elements[10]); w.matrix.makeRotationY(y).multiply(m.makeRotationZ(-Math.PI / 2)).setPosition(this.place.x - Math.sin(y) * 0.06, this.place.y + 0.002, this.place.z - Math.cos(y) * 0.06); } h.root.parent.add(w); w.updateMatrixWorld(true); if (near) { const b = this.him!.life.frame[17]; b.updateWorldMatrix(true, false); this.grip.copy(b.matrixWorld).invert().multiply(w.matrix); this.flies = V().setFromMatrixPosition(this.grip); }
  }
  /** Hands back to themselves. */
  stop(h: Hero) { if (this.doing || this.sip > 0) { h.pose = null; h.empty = false; h.move.aimAt = null; } if (this.him) { this.him.life.lead[1] = null; this.him.life.lively = this.lively; } this.world?.removeFromParent(); this.world = null; this.doing = false; this.to = null; this.him = null; this.sip = 0; const G = h.move.mood; G.greet = G.puzzled = G.glad = 0; G.cued = false; G.nod = null; G.seek = 9; if (G.say) G.say.t = Math.max(G.say.t, G.say.T - 0.35); this.due = -1; this.again = false; h.move.shy = false; }
}
