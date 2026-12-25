// How somebody listens and waits. While the learner looks for a word nobody hurries them: the eyes rest on them, go aside for a moment to give them room and
// come back; after a while a small nod, the head a little to one side, a hint of a smile: "take your time". While words come in, the eyes go between the
// learner's eyes and mouth, and a nod answers what was said. Understood: yes. Not understood: a little nearer, brows together. Never the same twice in a row.
import { ss } from "./face";

/** Where the talk is just now, seen from the one who isn't the learner. */
export interface Turn { /** it is the learner's turn */ yours: boolean; /** their words are coming in */ hears: boolean; /** how long nobody has spoken (s) */ quiet: number; /** understood them; didn't understand them: how long ago (s) */ got: number; lost: number; /** they had asked something */ asked: boolean }
type Kind = "expect" | "aside" | "down" | "ease" | "breath" | "shift" | "hands" | "nod" | "yes" | "what" | "greet";
interface Act { kind: Kind; t: number; long: number; side: number; k: number }
/** up over `a` seconds, down over the last `b` */
const swell = (t: number, long: number, a: number, b: number) => ss(0, a, t) * (1 - ss(long - b, long, t)), one = (t: number, long: number) => (t <= 0 || t >= long ? 0 : Math.sin((Math.PI * t) / long) ** 1.4);

export class Attend {
  /** what comes of it: added to what the face, the head and the body do anyhow (weights; radians; m) */
  smile = 0; brow = 0; care = 0; frown = 0; tilt = 0; lean = 0; nod = 0; chest = 0; /** eyes, and a part of the head with them */ yaw = 0; pitch = 0; /** lids down slowly (0 to 1) */ lids = 0; /** how much of all this counts */ on = 0; /** they may do something with their hands now (Life takes it) */ hands = false;
  private acts: Act[] = []; private last: Kind | "" = ""; private next = 0; private step = 0; private heard = 0; private silent = 0; private nodded = 9; private gaze = [0, 0]; private look = 0; private side = 1; private got = 99; private lost = 99; private met = false;
  constructor(private r: () => number) {}
  private do(kind: Kind, long: number, k = 1, side = this.r() < 0.5 ? -1 : 1) { this.acts.push({ kind, t: 0, long, side, k }); this.last = kind; }
  update(dt: number, T: Turn | null, talk: number) {
    this.on += ((T ? 1 : 0) - this.on) * (1 - Math.exp(-dt * 4)); const r = this.r; this.nodded += dt; if (!T) this.met = false;
    if (!T || !T.yours) { this.step = 0; this.next = 0.35 + r() * 0.3; this.heard = this.silent = 0; }
    if (T) {
      if (!this.met) { this.met = true; this.do("greet", 2.1); }
      if (T.got < this.got && T.got < 0.5) { this.acts.length = 0; this.do("yes", 1.5); } if (T.lost < this.lost && T.lost < 0.5) { this.acts.length = 0; this.do("what", 2.2); } this.got = T.got; this.lost = T.lost;
      if (T.yours && T.hears) { this.heard += dt; this.silent = 0; this.step = Math.min(this.step, 1); this.next = 1.4 + r(); }
      else if (T.yours) {
        // (they have said a few words and stop: a nod, a moment later)
        if (this.heard > 0.7) { this.silent += dt; if (this.silent > 0.22 + 0.12 * Math.sin(this.heard * 9) && this.nodded > 1.5) { this.do("nod", 0.46, 0.75 + 0.45 * r()); this.nodded = 0; this.heard = 0; } }
        if ((this.next -= dt) < 0) this.wait(T);
      }
    }
    // ---- where the eyes rest: on the learner's eyes, now and then on their mouth
    if ((this.look -= dt) < 0) { const m = T?.yours && T.hears ? 0.55 : 0.25; this.gaze = r() < m ? [(r() - 0.5) * 0.02, -0.052 - r() * 0.012] : [(r() < 0.5 ? -1 : 1) * 0.026, 0.004]; this.look = 0.7 + r() * (T?.hears ? 1.1 : 1.9); }
    let sm = 0, br = 0, ca = 0, fr = 0, ti = 0, le = 0, no = 0, ch = 0, ya = this.gaze[0], pi = this.gaze[1], li = 0; const quietly = 1 - talk;
    if (T?.yours && T.hears) { br += 0.12; ti += 0.030 * this.side; ca += 0.06; }
    for (const a of this.acts) { a.t += dt; const { t, long, k, side } = a;
      if (a.kind === "expect") { const v = swell(t, long, 0.28, 0.6) * k; br += 0.42 * v; no -= 0.022 * v; }
      else if (a.kind === "aside" || a.kind === "down") { const v = swell(t, long, 0.10, 0.12), h = swell(t, long, 0.35, 0.4); if (a.kind === "aside") { ya += side * 0.36 * v * k; pi += (0.02 + 0.05 * k) * v; ti += side * 0.018 * h; } else { ya += side * 0.10 * v; pi -= 0.46 * v; no += 0.035 * h; } }
      else if (a.kind === "ease") { const v = swell(t, long, 0.55, 0.9) * k; sm += 0.50 * v; ca += 0.14 * v; br += 0.16 * v; ti += side * 0.080 * v; no += 0.050 * one(t - 0.25, 0.62) * k; this.side = side; }
      else if (a.kind === "breath") { const v = one(t, long); ch += 0.0075 * v; li += 0.75 * one(t - long * 0.45, 0.55); no -= 0.012 * v; }
      else if (a.kind === "shift") { const v = swell(t, long, 0.7, 0.9); le -= 0.022 * v; ti -= side * 0.03 * v; }
      else if (a.kind === "nod") { no += 0.072 * one(t, long) * k; li += 0.35 * one(t - 0.1, 0.2); br += 0.10 * one(t, long * 1.6); }
      else if (a.kind === "yes") { no += (0.085 * one(t, 0.42) + 0.045 * one(t - 0.44, 0.40)) * k; sm += 0.42 * swell(t, long, 0.3, 0.6); br += 0.34 * one(t - 0.02, 0.5); }
      else if (a.kind === "greet") { const v = swell(t, long, 0.35, 0.8); sm += 0.55 * v; br += 0.40 * one(t, 0.8); no += 0.045 * one(t - 0.12, 0.5); }
      else if (a.kind === "what") { const v = swell(t, long, 0.32, 0.8); le += 0.040 * v; ti += side * 0.085 * v; fr += 0.42 * v; ca += 0.22 * v; no += 0.02 * v; } }
    this.acts = this.acts.filter((a) => a.t < a.long);
    const e = 1 - Math.exp(-dt * 11), f = 1 - Math.exp(-dt * 7), g = 1 - Math.exp(-dt * 26), w = this.on * quietly; this.smile += (sm * this.on * (1 - 0.45 * talk) - this.smile) * f; this.brow += (br * w - this.brow) * e; this.care += (ca * w - this.care) * f; this.frown += (fr * w - this.frown) * f; this.tilt += (ti * w - this.tilt) * (1 - Math.exp(-dt * 5)); this.lean += (le * w - this.lean) * f; this.nod += (no * w - this.nod) * (1 - Math.exp(-dt * 20)); this.chest += (ch * w - this.chest) * f; this.yaw += (ya * this.on - this.yaw) * g; this.pitch += (pi * this.on - this.pitch) * g; this.lids += (li * w - this.lids) * g;
  }
  /** Nobody speaks, and it is the learner's turn: what now? */
  private wait(T: Turn) {
    const r = this.r, k = this.step++;
    if (k === 0) { this.do("expect", 1.3 + r() * 0.5, T.asked ? 1 : 0.6); this.next = 1.7 + r() * 0.9; return; }
    if (k === 1) { this.do(r() < 0.6 ? "aside" : "down", 0.75 + r() * 0.5, 0.7 + r() * 0.5); this.next = 1.7 + r() * 1.1; return; }
    if (k === 2) { this.do("ease", 2.9 + r() * 0.9, 0.85); this.next = 3.6 + r() * 1.4; return; }
    const some = (["aside", "down", "breath", "shift", "hands", "ease"] as Kind[]).filter((q) => q !== this.last && !(q === "ease" && k % 3 !== 2)), q = k % 3 === 2 && this.last !== "ease" ? "ease" : some[Math.floor(r() * some.length)];
    if (q === "hands") { this.hands = true; this.last = q; if (r() < 0.6) this.do("down", 1.0 + r() * 0.5); this.next = 2.4 + r() * 1.6; } else if (q === "ease") { this.do(q, 3.1 + r(), 0.9 + r() * 0.25); this.next = 4 + r() * 2; } else { this.do(q, q === "breath" ? 2.0 : q === "shift" ? 3.4 : 0.8 + r() * 0.7, 0.6 + r() * 0.6); this.next = (q === "shift" ? 3.2 : 2.0) + r() * 2.0; }
  }
}
