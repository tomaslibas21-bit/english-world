// The learner's own mouth. While words come in at the microphone their lips move; an answer that was typed or picked is said by them without a
// voice, letter by letter, until the other one has begun to speak. On the phone one sees their face from near, in a talk over the other's shoulder.
import { useStore } from "../../state/store";
import type { Hero } from "./hero";
import type { Speech } from "./person";

const RATE = 50, empty = (n: number): Speech => ({ rate: RATE, n, open: new Float32Array(n), wide: new Float32Array(n), round: new Float32Array(n), teeth: new Float32Array(n), loud: new Float32Array(n) });
/** A few words nobody knows: lips that go through syllables, some wide, some round, and shut between them. */
export const words = (seconds: number): Speech => { const n = Math.ceil(seconds * RATE), S = empty(n); for (let i = 0; i < n; i++) { const t = i / RATE, k = Math.floor(t * 5.2), u = t * 5.2 - k, a = Math.abs(Math.sin(k * 12.99 + 4) * 43758.5) % 1, pause = k % 7 === 6 ? 0.1 : 1, end = Math.min(1, t * 9, (seconds - t) * 7), v = Math.sin(Math.PI * u) ** 0.8 * pause * Math.max(0, end); S.open[i] = v * (0.35 + 0.5 * a); S.wide[i] = v * (a > 0.55 ? 0.55 : 0.1); S.round[i] = v * (a < 0.3 ? 0.6 : 0); S.teeth[i] = v * (a > 0.75 ? 0.4 : 0.1); S.loud[i] = v * 0.6; } return S; };
/** open, wide, round, teeth, how long (s): Spanish is said nearly as it is written */
const LIPS: Record<string, number[]> = { a: [0.85, 0.25, 0, 0, 0.10], e: [0.5, 0.55, 0, 0.1, 0.09], i: [0.25, 0.75, 0, 0.2, 0.08], y: [0.25, 0.6, 0, 0.2, 0.07], o: [0.55, 0, 0.7, 0, 0.10], u: [0.25, 0, 0.9, 0, 0.08], m: [0, 0, 0, 0, 0.08], b: [0, 0, 0, 0, 0.06], p: [0, 0, 0, 0, 0.07], v: [0.04, 0.1, 0, 0.3, 0.06], f: [0.08, 0.15, 0, 0.6, 0.08], s: [0.14, 0.4, 0, 0.7, 0.08], z: [0.14, 0.4, 0, 0.7, 0.08], c: [0.2, 0.2, 0, 0.4, 0.06], h: [0.3, 0.2, 0, 0, 0], " ": [0.12, 0.1, 0, 0, 0.03], ",": [0, 0, 0, 0, 0.22], ".": [0, 0, 0, 0, 0.3], "?": [0, 0, 0, 0, 0.3], "!": [0, 0, 0, 0, 0.3] }, ELSE = [0.22, 0.2, 0.05, 0.2, 0.06];
/** Those words, as lips say them; six seconds at most. */
export function saying(text: string): Speech {
  const L = [...text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()].filter((c) => /[a-z ,.?!]/.test(c)).map((c) => LIPS[c] ?? ELSE).filter((q) => q[4] > 0), ends: number[] = []; let T = 0; for (const q of L) ends.push((T += q[4])); const total = Math.min(6, T + 0.12), n = Math.ceil(total * RATE), S = empty(n); let j = 0; const v = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) { const t = i / RATE; while (j < L.length && ends[j] < t) j++; const q = L[j] ?? LIPS["."], out = Math.min(1, (total - t) * 8); for (let c = 0; c < 4; c++) v[c] += (q[c] - v[c]) * 0.55; /* (lips are on their way to the next sound already) */ S.open[i] = v[0] * out; S.wide[i] = v[1] * out; S.round[i] = v[2] * out; S.teeth[i] = v[3] * out; S.loud[i] = (0.25 + 0.6 * v[0]) * out; } return S;
}

export class OwnVoice {
  private run = -1; private line = -1; private heard = ""; private since = 9; private left = 0; private t = 0; private on = false;
  tick(dt: number, hero: Hero) {
    const c = useStore.getState().conv; if (!c.active) { this.stop(hero); this.run = -1; return; } const last = c.transcript.findLast((l) => l.who === "you"); if (c.run !== this.run) { this.run = c.run; this.line = last?.id ?? -1; this.heard = ""; this.since = 9; this.stop(hero); }
    this.t += dt; const mic = c.phase === "you" && c.mic.status === "listening" ? c.mic.heard : ""; this.since = mic && mic !== this.heard ? 0 : this.since + dt; this.heard = mic;
    if (last && last.id !== this.line) { this.line = last.id; if (last.via !== "voice" && last.text) this.begin(hero, saying(last.text)); }
    if (this.since < 0.7) { if (!this.on || this.left - this.t < 0.3) this.begin(hero, words(4)); this.left = Math.max(this.left, this.t + 0.3); } else if (this.on && mic && this.since < 1) this.left = Math.min(this.left, this.t + 0.15);
    if (this.on && (this.t > this.left || (c.speaking !== null && this.t > 0.7))) this.stop(hero);
  }
  private begin(hero: Hero, s: Speech) { this.on = true; this.t = 0; this.left = s.n / s.rate; hero.say(s, () => this.t); }
  private stop(hero: Hero) { if (this.on) { this.on = false; hero.say(null); } }
}
