// The camera of a talk, as in a film: a few set-ups, and a rule that picks one of them. On the way to a talk one sees both and the
// place; then it looks over a shoulder at whoever speaks, comes closer when it matters, shows the listener for a nod in the middle
// of a long line, and both from the side while something goes from hand to hand. It never crosses the line between the two, never
// cuts within the first two seconds of a picture, and tries every set-up before it uses it. If none is free: as before (play.ts).
import * as THREE from "three";
import { useStore } from "../../state/store";
import { reducedMotion } from "../quality";

/** What goes from hand to hand: the learner gives papers, taps a card, pays in cash; or gets something. */
export type Hand = "give" | "tap" | "take"; export type Thing = "papers" | "card" | "cash" | "paper" | "cup";
/** The set-ups. first: both, from behind the learner; over: over the learner's shoulder; close: nearer to the face; mine: over the other's shoulder at the learner; mineClose: the same from beside them; both: from the side; hands: the same from further behind the learner, where something stands beside the two; eyes: out of the learner's own eyes. */
export type Kind = "first" | "hands" | "over" | "close" | "mine" | "mineClose" | "both" | "eyes";
/** Is the way from a face to the camera open? */
export type Clear = ((face: THREE.Vector3, eye: THREE.Vector3) => boolean) & { /** …is there a square post in it? (asked only for the view out of the learner's own eyes) */ bars?(eye: THREE.Vector3, face: THREE.Vector3): boolean };
interface Voice { talking?: number; mouthOpen?: number }

/** What happens in the talk just now, read off the game: who speaks, how long still, whether the learner was understood, what is handed over. */
export class Cues {
  him = false; me = false; /** how long the learner has been speaking this answer (s) */ spoke = 0; /** how loud he is */ loud = 0; /** how long he has been speaking this line, and how long it may take (s) */ gone = 0; total = 0; /** how many lines he has begun */ turns = 0; asks = false; /** how long nobody has spoken */ quiet = 0; /** the learner wasn't understood, or didn't understand: how long ago (s) */ puzzled = 99; /** a moment ago one of them said something that a hand goes with */ hand: Hand | null = null; thing: Thing = "papers"; handT = 99; over = false; /** how long the talk is on (s) */ t = 0; /** the card that sets the scene is still open */ waits = false; /** the learner has just been understood (s ago) */ glad = 99; /** the microphone is on and nothing comes: they look for a word, for so long already (s; -1: no) */ seek = -1;
  private mute = 0; private sought = -99; private run = -1; private line: number | null = null; private you = -1; private misses = 0; private words = ""; private since = 9; private before = ""; /** a card is asked for in this line */ private due = false;
  read(dt: number, who: Voice | undefined) {
    const c = useStore.getState().conv; if (c.run !== this.run) { this.run = c.run; this.line = null; this.you = c.transcript.at(-1)?.id ?? -1; this.turns = 0; this.t = 0; this.misses = 0; this.hand = null; this.handT = this.puzzled = this.glad = 99; this.gone = this.total = 0; this.before = this.words = ""; this.sought = -99; this.due = false; this.seek = -1; this.mute = this.quiet = 0; }
    this.waits = c.active && c.introOpen; this.t += dt; this.handT += dt; this.puzzled += dt; this.glad += dt; this.over = !c.active || c.phase === "ended"; this.him = (who?.talking ?? 0) > 0; const w = who?.mouthOpen ?? 0; this.loud += (w - this.loud) * (1 - Math.exp(-dt * 12)); if (this.him) this.gone += dt;
    const last = c.transcript.findLast((l) => l.who === "you"); if (last && last.id > this.you) { this.you = last.id; const s = last.text ?? ""; if (last.understood) {
      this.glad = 0;
      const shop = c.sitId === "x04-surf" || c.sitId === "x09-box-office";
      if (shop && OFFER_ID.test(s)) this.pass("give", "papers");
      else if (shop && PAY_CASH.test(s)) this.pass("give", "cash");
      else if (shop && PAY_CARD.test(s)) this.pass("tap", "card");
      else if (HERE.test(s) || BY_CARD.test(s) || (/\bhere['’]s my\b/i.test(s) && (DOCS.test(s) || PAPER.test(s) || CARD.test(s)))) { const all = s + " " + this.before; if (CASH.test(s)) this.pass("give", "cash"); else if (CARD.test(all) && !DOCS.test(all)) this.pass("tap", "card"); else if (DOCS.test(all)) this.pass("give", "papers"); else this.pass("give", PAPER.test(all) ? "paper" : "cash"); }
    } }
    if (c.speaking !== null && c.speaking !== this.line) { this.line = c.speaking; const s = c.transcript.find((l) => l.id === c.speaking)?.sentence?.say ?? ""; this.gone = 0; this.total = Math.max(1.1, s.length * 0.066) / (c.slowMode ? 0.82 : 1); this.turns++; this.asks = /\?\s*$/.test(s); this.before = s; const g = GIVES.test(s) ? THINGS.find(([r]) => r.test(s))?.[1] : null; if (g) this.pass("take", g); this.due = TAP.test(s); }
    if (this.due && this.gone > Math.min(1.6, this.total * 0.65)) { this.due = false; this.pass("tap", "card"); }
    // (the learner speaks as long as new words come in at the microphone)
    const on = c.phase === "you" && c.mic.status === "listening", said = on ? c.mic.heard : ""; this.since = said && said !== this.words ? 0 : this.since + dt; this.words = said; this.me = on && !!said && this.since < 0.9; this.spoke = this.me ? this.spoke + dt : 0;
    // (nothing for more than a second: they think; now and then only)
    this.mute = on && !this.me ? this.mute + dt : 0; this.seek = this.seek >= 0 ? (on && !this.me && this.seek < 2.8 ? this.seek + dt : (this.seek < 0.8 && (this.sought = -99), -1) /* (cut short by a word: it doesn't count) */) : this.mute > 1.3 && this.mute < 3 && this.t - this.sought > 14 ? ((this.sought = this.t), 0) : -1;
    if (c.misses > this.misses) this.puzzled = 0; this.misses = c.misses; this.quiet = this.him || this.me ? 0 : this.quiet + dt; return this;
  }
  private pass(h: Hand, what: Thing) { if (this.handT > 3.4) { this.hand = h; this.thing = what; this.handT = 0; } }
}
// An offer at the counter. Asking whether they take cards or explaining that one has no cash is different.
const OFFER_ID = /^here(?:['’]s| is) my (?:student id|id|passport|driver['’]s license)\b/i;
const PAY_CASH = /^(?:i(?:['’]ll| will) pay |actually,? )?(?:in )?cash\b/i;
const PAY_CARD = /^(?:i(?:['’]ll| will) pay |(?:great|perfect),? )?(?:by |with (?:my |a )?)?card\b|^here(?:['’]s| is) my card\b/i;
const GIVES = /\b(aqu[ií] (tiene|está|tienes|van|están) (su|tu|el|la|los|las|sus|una?)|here(['’]s| is) your|here (is|are) (the|your))\b/i, HERE = /\b(aqu[ií] (tiene|está|tienes|lo tiene|la tiene|van|están)|tenga|tome|here you (go|are)|here it is|here is (my|the|your))(?![\p{L}\d_])/iu, BY_CARD = /\b(pago|voy a pagar|le pago)? ?con (mi |la )?tarjeta\b/i;
const CASH = /\b(efectivo|pesos|cambio|billetes?|cash)\b/i, CARD = /\b(tarjeta|terminal|card)\b/i, DOCS = /\b(pasaporte|passport|id|driver['’]s license|boarding card|insurance card|identificación|visa|licencia|documentos?|residente)\b/i, PAPER = /\b(boletos?|pase|recibo|cuenta|mapa|folleto|receta|formulario|tickets?|paper|receipt|boarding pass|contrato|factura)\b/i;
const TAP = /\b(acerque|acerca|inserte|inserta|pase|pasa) (la|su|tu) tarjeta\b|\btap your card\b/i;
const THINGS: [RegExp, Thing][] = [[DOCS, "papers"], [/\b(café|té|chocolate|jugo|agua|latte|capuchino|coffee|tea)(?![\p{L}\d_])/iu, "cup"], [PAPER, "paper"], [/\b(tarjeta|cards?)\b/i, "card"], [/\bcambio|change\b/i, "cash"]];

const D = new THREE.Vector3(), R = new THREE.Vector3(), p = new THREE.Vector3(), at = new THREE.Vector3(), q0 = new THREE.Quaternion(), p0 = new THREE.Vector3(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
const ss = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, /* (for the camera's ways: no jerk where they begin and end) */ soft = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (6 * t - 15) + 10); }, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), deg = 180 / Math.PI;

/** How much of whoever speaks one sees, top to bottom of the picture (m): head, chest and hands, as one sees somebody one stands and talks with. (A face that fills the picture looks as if it stared.) */
/* how far one leans to the side, stretches or stoops to see a face (m) */ const LEAN = [[0, 0], [0.2, 0], [-0.2, 0], [0.35, 0], [-0.35, 0], [0, 0.12], [0, -0.14], [0.5, 0], [-0.5, 0], [0, 0.24], [0, -0.26], [0.65, 0], [-0.65, 0], [0.25, 0.24], [-0.25, 0.24], [0, 0.36]];
const WIDE = { over: 1.42, close: 1.02, mine: 1.36, mineClose: 1.06, eyes: 0.72 };
const WAYS = [[-1.25, 0.95, 0.16, 1.5], [-0.95, 1.30, 0.05, 1.9], [-1.45, 0.72, 0.30, 1.2]];

export class TalkCam {
  readonly cues = new Cues(); kind: Kind | "old" = "first"; /** which shoulder: 1 the learner's right, -1 the left */ hand: 1 | -1 = 1; /** the face the picture is about */ readonly sharp = new THREE.Vector3(); /** how much of the lens is open: less where two are to be seen */ open = 1;
  private whom = new THREE.Vector3(); private held = 0; private t = 0; private on = false; private from: { p: THREE.Vector3; q: THREE.Quaternion; fov: number; t: number; T: number } | null = null; private last = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 30 }; private talks = 0; /** how far behind, beside and above the learner a talk begins, and how long one sees both (s) */ private way = WAYS[0]; private nodded = 0; private nod = false; /** this picture is only a glance at the one who listens */ private brief = false; private line = -1; private base: Kind = "over"; private bad = 0; private check = 0; private free: Partial<Record<Kind, boolean>> = {};
  /** when one last saw the learner */ private saw = -99; /** they sit at a table: nothing is handed over */ sits = false; /** the speaker is on a large video screen */ screen = false; /** whom one talks with is a film (talkfilm.ts): it has one side only */ flat = false; /** …made to be seen out of the learner's own eyes: there the camera goes after two seconds, and stays */ face = false; /** a cut, in this picture */ cut = false;
  /** Where it was last (the talk is over, the walking camera takes over). */
  /** The fallback and the shot across a table are taken by the caller. They need a way back too. */
  remember(cam: THREE.PerspectiveCamera) { this.shown = cam.fov; this.last.p.copy(cam.position); this.last.q.copy(cam.quaternion); this.last.fov = cam.fov; }
  // The card goes away at once. Glide back from the lens that was on screen, including the crop above the card.
  private shown = 30;
  frame(cam: THREE.PerspectiveCamera, tall: number, scale = tall < 0.5 ? 0.8 : 1) {
    this.shown = cam.fov = 2 * deg * Math.atan(Math.tan(cam.fov / (2 * deg)) * scale / tall);
  }
  // Pixel offsets from the other orientation can put the face behind the card or above the screen.
  private upright?: boolean; private narrow = false;
  offset(off: number[], w: number, h: number, b: { x0: number; x1: number; y0: number; y1: number }, dt: number) {
    const upright = w < h, k = this.upright !== undefined && this.upright !== upright ? 1 : 1 - Math.exp(-dt * 6);
    this.upright = upright;
    off[0] += (w / 2 - (b.x0 + b.x1) / 2 - off[0]) * k;
    off[1] += (h / 2 - (b.y0 + b.y1) / 2 - off[1]) * k;
  }
  hold(cam: THREE.PerspectiveCamera) { cam.position.copy(this.last.p); cam.quaternion.copy(this.last.q); cam.fov = this.shown; }
  /** The talk is over: true if the camera must not glide back, for it stands on the other side or far to one side. */
  /** The talk's own camera is on (not yet while one sees the learner sitting down). */ get rolling() { return this.on; }
  end(): boolean { const cut = this.on && (this.kind === "mine" || this.kind === "mineClose" || this.kind === "both" || this.kind === "hands"); this.on = false; return cut; }
  /** One set-up: where the camera is (`p`), what it looks at (`at`), how wide it is (degrees). `me`, `him`: their eyes; `aspect`: of the part of the picture that is free. */
  private set(k: Kind, me: THREE.Vector3, him: THREE.Vector3, aspect: number, h: 1 | -1): number {
    D.subVectors(him, me).setY(0); const d = D.length() || 1; D.multiplyScalar(1 / d); R.set(-D.z * h, 0, D.x * h); const thin = clamp((1.7 - aspect) / 0.9, 0, 1), tall = (k1: number, w: number) => Math.max(k1, w / Math.max(0.6, aspect)); let want = 1, down = 0.33, aside = 0;
    // (from further back where they stand far from each other: the near one would be a giant)
    const back = clamp(0.52 + d * 0.34, 0.95, 1.50);
    if (k === "first") {
      // Keep the near head in frame even when the words leave less than half the phone for the picture.
      const narrow = clamp(2 - aspect, 0, 1);
      if (!this.sits && me.y - him.y > 0.28) {
        // Look down between the two when a cave companion is well below eye level.
        p.copy(me).addScaledVector(D, -1.68).addScaledVector(R, 1.48 - 0.30 * narrow); p.y = me.y + 0.31;
        at.copy(me).lerp(him, 0.48); at.y = him.y + 0.34 * (me.y - him.y); want = tall(2.40, 2.50); down = 0.16;
      } else {
        const w = this.way, extra = 0.42 * narrow + 0.24 * clamp(d - 1.9, 0, 1);
        p.copy(me).addScaledVector(D, w[0] - extra).addScaledVector(R, Math.max(0.60, w[1] - 0.40 * narrow)); p.y = Math.max(me.y, him.y) + w[2];
        at.copy(me).lerp(him, 0.70 - 0.22 * narrow); at.y = (me.y + him.y) / 2 - 0.06; want = tall(1.95 + 0.28 * narrow, 2.2); down = 0.26;
        if (this.cues.hand && this.cues.handT < 3) { want *= 0.86; down = 0.34; }
      }
    }
    else if (k === "hands") { at.copy(me).lerp(him, 0.48); p.copy(me).addScaledVector(D, -0.42).addScaledVector(R, 1.45); p.y = Math.max(me.y, him.y) + 0.06; at.y = (me.y + him.y) / 2; want = tall(1.35, d + 0.85); down = 0.38; }
    else if (k === "over") { p.copy(me).addScaledVector(D, -back).addScaledVector(R, 0.58 - 0.08 * thin); p.y = Math.max(me.y + (him.y - me.y) * 0.35, him.y - 0.04, him.y + (me.y - 0.17 - him.y) * (1 + back / d)) + 0.07; /* (whoever sits is seen over the learner's shoulder, not through it) */ at.copy(him); want = tall(WIDE.over, WIDE.over * 0.86); aside = 0.06; }
    else if (k === "close") { p.copy(me).addScaledVector(D, d * 0.14 - 0.10).addScaledVector(R, 0.42); p.y = me.y + (him.y - me.y) * 0.55 + 0.03; at.copy(him); want = tall(WIDE.close, WIDE.close); aside = 0.07; }
    else if (k === "eyes") { p.copy(me).addScaledVector(D, 0.1).addScaledVector(R, this.lean[0] * h); p.y += this.lean[1]; at.copy(him); const low = aspect > 2; /* (the words stand low across a computer's window: one sees them down to the waist before their dark ground begins) */ want = low ? 0.78 : tall(WIDE.eyes, WIDE.eyes * 0.8); down = low ? 0.64 : 0.50; }
    else if (k === "mine") { p.copy(him).addScaledVector(D, back).addScaledVector(R, 0.56 - 0.07 * thin); p.y = Math.max(him.y + (me.y - him.y) * 0.35, me.y - 0.04) + 0.04; at.copy(me); want = tall(WIDE.mine, WIDE.mine * 0.86); aside = 0.06; }
    else if (k === "mineClose") { p.copy(him).addScaledVector(D, -d * 0.10 + 0.02).addScaledVector(R, 0.44); p.y = him.y + (me.y - him.y) * 0.6 + 0.02; at.copy(me); want = tall(WIDE.mineClose, WIDE.mineClose); aside = 0.07; }
    else { at.copy(me).lerp(him, 0.5); want = tall(1.22, d + 0.95); const l = clamp(want / (2 * Math.tan(15 / deg)), 1.55, 2.5); p.copy(at).addScaledVector(R, l).addScaledVector(D, -0.30); p.y = Math.max(me.y, him.y) - 0.02; at.y = (me.y + him.y) / 2; down = 0.36; /* (their hands are what one looks at: higher up than the words) */ }
    if (this.screen && (k === "over" || k === "close")) { want = 2; down = 0.1; aside = 0; }
    const l = p.distanceTo(at), fov = clamp(2 * Math.atan(want / 2 / l) * deg, 9, 58), half = Math.tan(fov / 2 / deg) * l; side.subVectors(at, p).cross(UP).normalize(); at.addScaledVector(side, (k === "mine" || k === "mineClose" ? h : -h) * aside * half * 2 * Math.min(aspect, 1.8)); /* (room in the direction they look) */ at.y -= half * down; return fov;
  }
  /** Is this set-up free, for whom it shows? */
  private good(k: Kind, me: THREE.Vector3, him: THREE.Vector3, aspect: number, h: 1 | -1, clear: Clear): boolean {
    // A sideways phone leaves a narrow strip. Even the widest lens can miss one of the two faces.
    if (k === "first" && (aspect < 0.95 || Math.abs(me.y - him.y) > 0.35)) return false;
    // In the narrow strip beside a sideways phone's card there is room for one face.
    if (aspect < 0.65 && (k === "both" || k === "hands")) return false;
    const fov = this.set(k, me, him, aspect, h);
    if (k === "both" || k === "hands") {
      const forward = t1.subVectors(at, p).normalize(), up = t2.crossVectors(side, forward), slope = Math.tan(fov / 2 / deg) * 0.8; // allow for the closer crop above a tall card
      for (const face of [me, him]) {
        const v = p0.subVectors(face, p), half = v.dot(forward) * slope;
        if (Math.abs(v.dot(side)) + 0.12 > half * aspect || Math.abs(v.dot(up)) + 0.14 > half) return false;
      }
    }
    const eye = t1.copy(p); if (k === "both" || k === "first" || k === "hands") return clear(me, eye) && clear(him, eye) && clear(t2.copy(him).setY(him.y - 0.08), eye) && clear(t2.copy(me).lerp(him, 0.5).setY(Math.min(me.y, him.y) - 0.22), eye);
    const face = k === "mine" || k === "mineClose" ? me : him; if (!clear(face, eye) || !clear(t2.copy(face).setY(face.y - (k === "eyes" ? 0.12 : 0.22)), eye)) return false; /* (out of the learner's own eyes flowers or a till before a chest are as it is; a face is to be free) */ if (k === "eyes") return !clear.bars?.(eye, him); if (k === "over" || k === "mine") return true; const other = k === "close" ? me : him; return Math.hypot(eye.x - other.x, eye.z - other.z) > 0.27;
  }
  private look(me: THREE.Vector3, him: THREE.Vector3, aspect: number, clear: Clear) { for (const k of ["first", "over", "close", "mine", "mineClose", "both", "hands", ...(this.face ? ["eyes" as const] : [])] as const) this.free[k] = this.good(k, me, him, aspect, this.hand, clear); /* (a post or a bunch of flowers stands before their face: one leans past it, looks over it, or under the edge of an awning) */ if (this.face && !this.free.eyes) { const was = this.lean; for (const s of LEAN) { this.lean = s; if ((this.free.eyes = this.good("eyes", me, him, aspect, this.hand, clear))) break; } if (!this.free.eyes) this.lean = was; else if (this.kind === "eyes" && this.on) this.cut = true; } }
  /** how far the learner leans to the side to see a face behind a post, or stretches or stoops to see it over flowers or under an awning (m) */ private lean = LEAN[0];
  /** the set-up to use for `k`, if that one isn't free */
  private or(k: Kind): Kind | "old" { const f = this.free, L: Kind[] = k === "over" ? ["over", "close"] : k === "close" ? ["close", "over"] : k === "mine" ? ["mine", "mineClose"] : k === "mineClose" ? ["mineClose", "mine"] : k === "both" ? ["both", "hands", "first", "over", "close"] : [k, "over", "close"]; return L.find((q) => f[q]) ?? (k === "mine" || k === "mineClose" ? this.or(this.base) : "old"); }
  /** What this moment asks for. */
  private wish(): Kind {
    const C = this.cues, there = this.kind === "mine" || this.kind === "mineClose"; if (this.line !== C.turns) { this.line = C.turns; this.nod = false; /* (nobody is stared at from near: the closer one is only for where the other isn't free) */ this.base = "over"; }
    if (this.face) return this.t >= 2 ? "eyes" : this.kind === "first" ? "first" : "over"; /* (two seconds from behind the learner) */ if (this.t < this.way[3]) return "first"; if (C.hand && !this.sits && !this.flat && C.handT > 0.05 && C.handT < 3) return this.kind === "first" || this.kind === "hands" ? this.kind : "both"; if (C.over) return this.base === "close" ? "over" : this.base;
    // (the learner, as soon as they speak; but not to and fro for every "sí, gracias" of a quick exchange)
    if (C.me && !there && this.t - this.saw < 10 && C.spoke < 1.7) return this.kind === "close" ? "close" : "over";
    if (C.me) return this.free.mine && C.turns % 2 ? "mine" : "mineClose";
    if (C.him) {
      // (in the middle of a long line, where they take breath: the listener)
      if (this.nod) { if (this.held < 1.5 && C.total - C.gone > 0.3) return "mine"; this.nod = false; } else if (C.total - C.gone > 2.1 && C.gone > 2 && C.loud < 0.12 && this.t - this.nodded > 9 && this.held > 2 && !there) { this.nod = true; this.nodded = this.t; return "mine"; }
      // (a voice may begin while one still sees who has just spoken)
      if (there && C.gone < 0.55) return this.kind as Kind; return this.base;
    }
    if (C.seek >= 0 && C.seek < 2.4) return "mineClose"; if (there && C.quiet < 1.6) return this.kind as Kind; return C.quiet > 8 ? "over" : this.kind === "over" || this.kind === "close" ? this.kind : this.base; /* (whoever reads and thinks isn't disturbed) */
  }
  /** Sets `cam` for this moment. `now`: how much of the way from the walking camera is done already (0: the talk begins). `aspect`: of the free part of the picture. */
  shot(cam: THREE.PerspectiveCamera, me: THREE.Vector3, him: THREE.Vector3, who: Voice | undefined, dt: number, aspect: number, clear: Clear): boolean {
    const C = this.cues.read(dt, who); this.cut = false; if (reducedMotion()) { this.sharp.copy(him); this.open = 1; return false; }
    // On rotating into the narrow strip, a two-shot and any glide from the old frame no longer fit.
    const narrow = aspect < 0.95;
    if (this.on && narrow !== this.narrow) {
      this.look(me, him, aspect, clear); this.from = null; this.kind = this.or(this.wish()); this.cut = true;
    }
    this.narrow = narrow;
    // (somebody else joins in: over to them)
    const other = this.on && Math.hypot(him.x - this.whom.x, him.z - this.whom.z) > 0.6; this.whom.copy(him);
    if (!this.on || other) { this.on = true; this.t = other ? 9 : 0; if (!other) this.way = WAYS[this.talks++ % WAYS.length]; this.held = this.nodded = 0; this.kind = other ? "over" : "first"; this.saw = -99; this.cut = other; this.from = null; this.nod = false; this.line = -1; this.base = "over"; this.bad = 0; const n = (h: 1 | -1) => { this.hand = h; this.look(me, him, aspect, clear); const f = this.free; return +!!f.over * 3 + +!!f.close * 2 + +!!(f.mine || f.mineClose) * 2 + +!!f.both * 1.5 + +!!f.first + (h > 0 ? (this.flat ? 1.4 : 0.4) : 0); }, r = n(1), l = n(-1); this.hand = r >= l ? 1 : -1; this.look(me, him, aspect, clear); if (other || !this.free.first) this.kind = this.or("over"); }
    this.t = C.waits ? Math.min(this.t + dt, 0.3) : this.t + dt; if (this.kind === "mine" || this.kind === "mineClose") this.saw = this.t; this.held += dt; this.check -= dt; if (this.check < 0) { this.check = 0.35; this.look(me, him, aspect, clear); this.bad = this.kind !== "old" && !this.free[this.kind] ? this.bad + 0.35 : 0; }
    const want = this.or(this.wish()); if (want !== this.kind && (this.held > (this.brief ? 1.4 : 2) || (C.me && this.held > 1.2) || this.bad > (this.kind === "first" ? 0.3 : 0.9) || (this.kind === "first" && this.t >= this.way[3]) || (C.hand && C.handT < 1.2 && this.held > 0.6 && (want === "both" || want === "hands" || want === "first")) || this.kind === "old")) { const turned = (k: Kind | "old") => (k === "mine" || k === "mineClose" ? 1 : k === "both" ? 2 : k === "hands" ? 3 : 0), glide = !this.bad && turned(want) === turned(this.kind); /* (cut across the line or out of a blocked view, never glide through a passer-by) */ this.from = glide ? { p: this.last.p.clone(), q: this.last.q.clone(), fov: this.last.fov, t: 0, T: this.kind === "first" ? 1.25 : 1.35 } : null; this.kind = want; this.held = 0; this.cut = !glide; this.brief = this.nod && want === "mine"; }
    if (import.meta.env.DEV) (window as unknown as { __cut?: string }).__cut = `${this.kind}${this.hand > 0 ? "" : " (left)"} [${Object.entries(this.free).filter((e) => e[1]).map((e) => e[0]).join(" ")}]${C.hand && C.handT < 3 ? " " + C.hand : ""}`;
    if (this.kind === "old") { this.sharp.copy(him); this.open = 1; return false; } const fov = this.set(this.kind, me, him, aspect, this.hand); p.addScaledVector(R, 0.010 * Math.sin(this.t * 0.35)); p.y += 0.005 * Math.sin(this.t * 0.6); cam.position.copy(p); cam.quaternion.setFromRotationMatrix(M.lookAt(p, at, UP)); cam.fov = fov;
    const f = this.from; if (f) { f.t += dt; const u = soft(f.t / f.T); q0.copy(cam.quaternion); p0.copy(cam.position); cam.position.lerpVectors(f.p, p0, u); cam.quaternion.slerpQuaternions(f.q, q0, u); cam.fov = f.fov + (fov - f.fov) * u; if (f.t >= f.T) this.from = null; }
    this.remember(cam); const face = this.kind === "mine" || this.kind === "mineClose" ? me : him; if (this.held < dt * 1.5 || !f) this.sharp.copy(face); else this.sharp.lerp(face, 1 - Math.exp(-dt * 5)); const open = this.kind === "both" || this.kind === "first" || this.kind === "hands" ? 0.35 : 1; this.open = this.cut || this.t < 0.1 ? open : this.open + (open - this.open) * (1 - Math.exp(-dt * 7)); /* (the lens opens as slowly as a hand turns it) */ return true;
  }
}
