// The learner's own mouth. While words come in at the microphone their lips say them; an answer that was typed or picked is said by them without a
// voice, letter by letter, until the other one has begun to speak. On the phone one sees their face from near, in a talk over the other's shoulder.
import { useStore } from "../../state/store";
import type { Hero } from "./hero";
import type { Speech } from "./person";

const RATE = 50, empty = (n: number): Speech => ({ rate: RATE, n, open: new Float32Array(n), wide: new Float32Array(n), round: new Float32Array(n), teeth: new Float32Array(n), loud: new Float32Array(n) });
/** A few words nobody knows: lips that go through syllables, some wide, some round, and shut between them. */
export const words = (seconds: number): Speech => { const n = Math.ceil(seconds * RATE), S = empty(n); for (let i = 0; i < n; i++) { const t = i / RATE, k = Math.floor(t * 5.2), u = t * 5.2 - k, a = Math.abs(Math.sin(k * 12.99 + 4) * 43758.5) % 1, pause = k % 7 === 6 ? 0.1 : 1, end = Math.min(1, t * 9, (seconds - t) * 7), v = Math.sin(Math.PI * u) ** 0.8 * pause * Math.max(0, end); S.open[i] = v * (0.35 + 0.5 * a); S.wide[i] = v * (a > 0.55 ? 0.55 : 0.1); S.round[i] = v * (a < 0.3 ? 0.6 : 0); S.teeth[i] = v * (a > 0.75 ? 0.4 : 0.1); S.loud[i] = v * 0.6; } return S; };
/** open, wide, round, teeth, how long (s): Spanish is said nearly as it is written */
const LIPS: Record<string, number[]> = { a: [0.85, 0.25, 0, 0, 0.10], e: [0.5, 0.55, 0, 0.1, 0.09], i: [0.25, 0.75, 0, 0.2, 0.08], y: [0.25, 0.6, 0, 0.2, 0.07], o: [0.55, 0, 0.7, 0, 0.10], u: [0.25, 0, 0.9, 0, 0.08], m: [0, 0, 0, 0, 0.08], b: [0, 0, 0, 0, 0.06], p: [0, 0, 0, 0, 0.07], v: [0.04, 0.1, 0, 0.3, 0.06], f: [0.08, 0.15, 0, 0.6, 0.08], s: [0.14, 0.4, 0, 0.7, 0.08], z: [0.14, 0.4, 0, 0.7, 0.08], c: [0.2, 0.2, 0, 0.4, 0.06], h: [0.3, 0.2, 0, 0, 0], " ": [0.12, 0.1, 0, 0, 0.03], ",": [0, 0, 0, 0, 0.22], ".": [0, 0, 0, 0, 0.3], "?": [0, 0, 0, 0, 0.3], "!": [0, 0, 0, 0, 0.3] }, ELSE = [0.22, 0.2, 0.05, 0.2, 0.06];
/** What lips do with those words (six seconds at most), and how much of the text is said by a moment. */
export interface Said extends Speech { text: string; upTo(t: number): string }
const own = (c: string) => { const l = c.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(); return LIPS[l] ?? (/[a-z]/.test(l) ? ELSE : /\d/.test(l) ? [0.5, 0.4, 0.2, 0.1, 0.22] : null); };
export function saying(text: string): Said {
  const L: number[][] = [], ends: number[] = [], to: number[] = []; let T = 0; [...text].forEach((c, i) => { const q = own(c); if (!q || !q[4]) return; L.push(q); ends.push((T += q[4])); to.push(i + 1); }); const total = Math.min(6, T + 0.09), n = Math.ceil(total * RATE), S = empty(n); let j = 0; const v = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) { const t = i / RATE; while (j < L.length && ends[j] < t) j++; const q = L[j] ?? LIPS["."], out = Math.min(1, (total - t) * 11); for (let c = 0; c < 4; c++) v[c] += (q[c] - v[c]) * 0.55; /* (lips are on their way to the next sound already; with the last one they shut) */ S.open[i] = v[0] * out; S.wide[i] = v[1] * out; S.round[i] = v[2] * out; S.teeth[i] = v[3] * out; S.loud[i] = (0.25 + 0.6 * v[0]) * out; }
  const C = [...text]; return { ...S, text, upTo(t) { let k = 0; while (k < ends.length && ends[k] <= t) k++; return C.slice(0, k ? to[k - 1] : 0).join(""); } };
}

/** The learner's words come from the microphone one by one, as text. Their lips say each of them when it comes and are shut in between and after the last one; what they say, and how far they are with it, is
 *  there for the hands (talkacts.ts: `Mover.mood.words`, `said`). */
export class OwnVoice {
  private run = -1; private line = -1; private t = 0; private s: Said | null = null; /** all their words, and how many letters of them were said before these lips began */ private all = ""; private from = 0;
  tick(dt: number, hero: Hero) {
    const c = useStore.getState().conv, W = hero.move.mood; if (!c.active) { this.stop(hero); this.run = -1; W.words = ""; W.said = 0; return; } const last = c.transcript.findLast((l) => l.who === "you"); if (c.run !== this.run) { this.run = c.run; this.line = last?.id ?? -1; this.all = W.words = ""; this.from = W.said = 0; this.stop(hero); }
    // A fresh microphone attempt can repeat exactly the same words. A reconnect continues the old attempt.
    if (c.mic.status === "starting" && this.all) { this.stop(hero); this.all = W.words = ""; this.from = W.said = 0; }
    // (new words, or others in place of some of them: from where the lips are, or from the first one that is different)
    const mic = c.phase === "you" && c.mic.status === "listening" ? c.mic.heard : ""; if (mic && mic !== this.all) { let k = 0; while (k < mic.length && mic[k] === this.all[k]) k++; if (k < this.all.length) while (k > 0 && mic[k - 1] !== " ") k--; this.begin(hero, mic, Math.min(k, this.at())); }
    if (last && last.id !== this.line) { this.line = last.id; if (last.via !== "voice" && last.text) this.begin(hero, last.text, 0); }
    if (!this.s) { if (c.phase === "npc" || c.speaking !== null) { this.all = W.words = ""; this.from = W.said = 0; } return; }
    // (a whole handful of words at once: a little faster, or the lips would still be at it when the other one answers)
    const s = this.s, left = s.n / s.rate - this.t; this.t += dt * (1 + 0.8 * Math.min(1, Math.max(0, left - 0.7))); W.words = this.all; W.said = this.at(); if (this.t * s.rate >= s.n || (c.speaking !== null && this.t > 0.7)) this.stop(hero);
  }
  /** how many letters of it all are said */
  private at() { return this.s ? this.from + this.s.upTo(this.t).length : this.all.length; }
  private begin(hero: Hero, all: string, from: number) { this.all = all; this.from = from; this.s = saying(all.slice(from)); this.t = 0; hero.say(this.s, () => this.t); }
  private stop(hero: Hero) { if (this.s) { this.s = null; this.from = this.all.length; hero.say(null); } }
}
