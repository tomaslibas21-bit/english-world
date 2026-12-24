// Music of this town's own: the trio's son on the square, note for note what their hands play (tune.ts), and a bolero from the
// small radio in the cantina. Both are worked out once, as a whole, and then simply played round.
import { add, between, blank, noise, pluck, puff, seeded, smooth, strike, through, tone, type Take } from "./dsp";
import { CHORDS, EIGHTH, ROLL, TUNE, rest, third } from "./tune";

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** A list that ends where it begins: what rings on past the end is heard at the start. */
const wrap = (x: Float32Array, n: number) => { const y = x.slice(0, n); for (let i = n; i < x.length; i++) y[i - n] += x[i]; return y; };
const mallet = (rate: number, m: number, k: number) => { const f = hz(m), x = blank(rate, 0.55); strike(x, rate, 0, [[f, 0.8, 0.62 - (m - 60) * 0.009], [f * 3.93, 0.17, 0.12], [f * 9.3, 0.05, 0.04]], k, 0.0012); strike(x, rate, 0, [[240, 0.10, 0.03]], k, 0.001); return x; };

/** The trio, twice through their tune (once for phones); the second time the marimba leans into it and the guitar holds back a little. */
export function trio(fine: boolean): Take[] {
  const rate = fine ? 22050 : 14700, r = seeded(5), T = TUNE.length, len = T * EIGHTH, twice = fine ? 2 : 1, n = Math.round(twice * len * rate), x = new Float32Array(n + Math.round(1.2 * rate)), body = blank(rate, twice * len + 1.2), strings = new Map<string, Float32Array>();
  const string = (m: number, d: number, bright: number, t60: number) => { const id = `${m} ${d}`; let s = strings.get(id); if (!s) strings.set(id, (s = pluck(rate, r, hz(m), d, bright, t60, 0.17))); return s; }, late = () => (r() - 0.5) * 0.012;
  for (let p = 0; p < twice; p++) for (let i = 0; i < T; i++) {
    const t = (p * T + i) * EIGHTH + 0.004, c = CHORDS[Math.floor(i / 16)], b = i % 8, m = TUNE[i], soft = (0.82 + 0.18 * r()) * (b === 0 || b === 4 ? 1.08 : 1) * (p ? 1.08 : 0.96);
    if (m) { const q = rest(i); if (q > 2) for (let k = 0; k < Math.floor(q * ROLL * 0.92); k++) add(x, rate, t + (k * EIGHTH) / ROLL + late() * 0.4, mallet(rate, k % 2 ? third(m) : m, (0.50 - k * 0.028 + (p ? 0.05 * Math.sin(k) : 0)) * soft)); else { add(x, rate, t + late() * 0.4, mallet(rate, m, 0.86 * soft)); add(x, rate, t + 0.008 + late() * 0.4, mallet(rate, third(m), 0.52 * soft)); } }
    if (b === 0) add(body, rate, t + late(), string(c[0] - 12, 0.62, 0.2, 1.5), 0.85); if (b === 4) add(body, rate, t + late(), string(c[0] - 17 + (c[0] < 44 ? 12 : 0), 0.55, 0.2, 1.4), 0.72); if (b === 0 || b === 4) add(body, rate, t, string(c[0], 0.4, 0.2, 0.6), 0.3);
    if (b === 2 || b === 6 || b === 7) { const up = b === 7, L = up ? [...c.slice(1)].reverse() : c.slice(1), g = (up ? 0.20 : 0.34) * (p ? 0.85 : 1) * between(r, 0.85, 1.1); L.forEach((q, k) => add(body, rate, t + k * (up ? 0.007 : 0.012) + late(), string(q, 0.3, 0.55, 0.5), g)); puff(body, rate, r, t, 2600, 0.7, 0.002, 0.03, g * 0.18); }
  }
  // (wooden bodies: the guitar's and the bass's boxes swell some tones)
  through(body, rate, "peak", 105, 1.4, 5); through(body, rate, "peak", 215, 1.6, 4); through(body, rate, "low", 4200, 0.6); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.75 + body[i] * 0.9;
  // the kiosk's roof and the houses round the square
  const y = through(x.slice(), rate, "low", 3000, 0.6); for (const [d, k] of [[0.019, 0.2], [0.043, 0.16], [0.071, 0.13], [0.113, 0.10], [0.161, 0.07], [0.223, 0.05]]) add(x, rate, d, y, k); return [{ rate, ch: [wrap(x, n)], loop: true }];
}

/** A bolero from a small old radio: a voice of brass, a guitar that breaks its chords, maracas and bongos. */
export function radio(fine: boolean): Take[] {
  const rate = fine ? 16000 : 12000, r = seeded(9), beat = 60 / 96, e = beat / 2, C: Record<string, number[]> = { Am: [45, 57, 60, 64, 69], Dm: [50, 57, 62, 65, 69], G: [43, 55, 59, 62, 67], C: [48, 55, 60, 64, 67], E: [40, 56, 59, 62, 68], F: [41, 57, 60, 65, 69] }, P = ["Am", "Am", "Dm", "Dm", "G", "G", "C", "E", "Am", "Dm", "Am", "E", "F", "Dm", "E", "Am"];
  // melody: [bar, eighth, how many eighths, note]
  const M: number[][] = [[0, 2, 2, 69], [0, 4, 1, 71], [0, 5, 3, 72], [1, 1, 1, 71], [1, 2, 2, 69], [1, 4, 4, 64], [2, 2, 2, 65], [2, 4, 1, 69], [2, 5, 3, 74], [3, 0, 2, 72], [3, 2, 2, 71], [3, 4, 4, 69], [4, 2, 2, 67], [4, 4, 1, 71], [4, 5, 3, 74], [5, 1, 1, 76], [5, 2, 2, 74], [5, 4, 4, 71], [6, 0, 5, 72], [6, 6, 1, 71], [6, 7, 1, 72], [7, 0, 6, 71],
    [8, 1, 1, 64], [8, 2, 2, 69], [8, 4, 4, 76], [9, 0, 2, 74], [9, 2, 1, 72], [9, 3, 1, 71], [9, 4, 4, 74], [10, 0, 3, 72], [10, 4, 2, 69], [10, 6, 2, 72], [11, 0, 5, 71], [12, 0, 2, 72], [12, 2, 2, 69], [12, 4, 4, 77], [13, 1, 1, 76], [13, 2, 2, 74], [13, 4, 4, 69], [14, 0, 2, 71], [14, 2, 2, 74], [14, 4, 2, 71], [14, 6, 2, 68], [15, 0, 6, 69]];
  const n = Math.round(P.length * 8 * e * rate), x = new Float32Array(n + Math.round(1.5 * rate)), S = new Map<number, Float32Array>(), str = (m: number) => { let s = S.get(m); if (!s) S.set(m, (s = pluck(rate, r, hz(m), 0.9, 0.5, 1.3, 0.2))); return s; };
  P.forEach((c, b) => { const N = C[c]; for (let i = 0; i < 8; i++) { const t = (b * 8 + i) * e + 0.004 + r() * 0.008; add(x, rate, t, str([N[1], N[2], N[3], N[4], N[3], N[2], N[3], N[2]][i]), 0.34 * between(r, 0.85, 1.1)); if (i === 0 || i === 3 || i === 4 || i === 6) add(x, rate, t, str(i === 4 || i === 6 ? N[0] + 7 : N[0]), i === 0 ? 0.6 : 0.4); puff(x, rate, r, t, 5200, 0.7, 0.012, 0.03, i % 2 ? 0.10 : 0.17); strike(x, rate, t, [[[340, 470][i % 2], 0.12, 0.05], [900, 0.04, 0.02]], [0.8, 0.45, 0.6, 0.45, 0.8, 0.45, 1, 0.7][i], 0.001); } });
  for (const [b, i, l, m] of M) { const f = hz(m), L = l * e * 0.96; tone(x, rate, (b * 8 + i) * e + 0.012, L, (u) => f * (1 - 0.018 * smooth(0.12, 0, u)) * (1 + 0.007 * smooth(0.25, 0.5, u) * Math.sin(u * L * 34)), (u) => smooth(0, Math.min(0.3, 0.05 / L), u) * (0.75 + 0.25 * Math.sin(Math.PI * u)) * smooth(1, 1 - Math.min(0.4, 0.09 / L), u), [0.62, 0.42, 0.26, 0.16, 0.10], 0.20); }
  // a loudspeaker as big as a hand, turned up a little too far, and the hiss between the stations
  const y = wrap(x, n); through(y, rate, "high", 330, 0.8); through(y, rate, "low", 3400, 0.8); through(y, rate, "peak", 1250, 1.2, 6); let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); const h = through(noise(r, n), rate, "band", 2600, 0.5); for (let i = 0; i < n; i++) y[i] = Math.tanh((y[i] / m) * 2.4) * 0.5 + h[i] * 0.012; return [{ rate, ch: [y], loop: true }];
}
