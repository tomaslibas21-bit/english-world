// The tools the sounds are made with (bank.ts): plain arithmetic on lists of numbers, no Web Audio, so that it runs in a worker
// and in a test. Nothing here is recorded: noise, filters, ringing bodies, plucked strings.

/** One sound: its samples (one list for each ear, or one for both) and how many of them make a second. */
export interface Take { /** peak after leveling, before fades */ peak?: number; rate: number; ch: Float32Array[]; /** it goes round without a seam */ loop?: boolean }
export type R = () => number;
/** Random numbers that come out the same each time. */
export const seeded = (seed: number): R => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const TAU = Math.PI * 2;
export const between = (r: R, a: number, b: number) => a + (b - a) * r();
export const db = (d: number) => 10 ** (d / 20);
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const blank = (rate: number, seconds: number) => new Float32Array(Math.ceil(rate * seconds));

export type Kind = "low" | "high" | "band" | "peak";
/** A filter with a memory: give it a sample, it gives one back. `set` moves it while it runs. */
export class Filter {
  private b0 = 1; private b1 = 0; private b2 = 0; private a1 = 0; private a2 = 0; private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0;
  constructor(private rate: number, private kind: Kind, f: number, q = 0.707, private gain = 0) { this.set(f, q); }
  set(f: number, q = 0.707) {
    const w = (TAU * Math.min(f, this.rate * 0.47)) / this.rate, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q); let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    if (this.kind === "low") { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (this.kind === "high") { b1 = -(1 + c); b0 = b2 = -b1 / 2; } else if (this.kind === "band") { b0 = al; b1 = 0; b2 = -al; } else { const A = 10 ** (this.gain / 40); b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0; return this;
  }
  run(x: number) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}
/** The whole list through a filter, in place. */
export function through(x: Float32Array, rate: number, kind: Kind, f: number, q = 0.707, gain = 0) { const F = new Filter(rate, kind, f, q, gain); for (let i = 0; i < x.length; i++) x[i] = F.run(x[i]); return x; }
export function noise(r: R, n: number) { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = r() * 2 - 1; return x; }
/** Noise as in nature: as much in each octave. */
export function pink(r: R, n: number) { const x = new Float32Array(n); let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; c = 0.57 * c + w * 1.0526913; x[i] = (a + b + c + w * 0.1848) * 0.2; } return x; }
/** Adds `y` to `x` from the second `at` on. */
export function add(x: Float32Array, rate: number, at: number, y: Float32Array, k = 1) { const o = Math.round(at * rate), n = Math.min(y.length, x.length - o); for (let i = Math.max(0, -o); i < n; i++) x[o + i] += y[i] * k; return x; }
/** A body that has been struck: tones [Hz, how strong, seconds until it is a thousandth], each dying away at its own pace. `soft`: how long the blow takes. */
export function strike(x: Float32Array, rate: number, at: number, tones: readonly (readonly number[])[], k = 1, soft = 0.0008, bend = 0) {
  const o = Math.round(at * rate);
  for (const [f, a, t60] of tones) { if (f > rate * 0.46) continue; const d = Math.exp(-6.9 / (t60 * rate)), n = Math.min(x.length - o, Math.ceil(t60 * rate * 1.1)), s = Math.max(1, soft * rate); let e = 1, p = 0; for (let i = 0; i < n; i++) { const up = i < s ? 0.5 - 0.5 * Math.cos((Math.PI * i) / s) : 1; if (o + i >= 0) x[o + i] += Math.sin(p) * a * k * e * up; p += (TAU * f * (1 + bend * e)) / rate; e *= d; } }
  return x;
}
/** A short burst of noise through a band: `up` seconds to its height, then dying away within `len`. */
export function puff(x: Float32Array, rate: number, r: R, at: number, f: number, q: number, up: number, len: number, k: number, kind: Kind = "band") {
  const F = new Filter(rate, kind, f, q), o = Math.round(at * rate), n = Math.min(x.length - o, Math.ceil((up + len) * rate)), s = Math.max(1, up * rate), d = Math.exp(-6.9 / (len * rate)); let e = 1; for (let i = 0; i < n; i++) { const v = F.run(r() * 2 - 1); let g; if (i < s) g = i / s; else { g = e; e *= d; } if (o + i >= 0) x[o + i] += v * g * k; } return x;
}
/** Many tiny grains, as sand, gravel, dry leaves or foam make: `often(t)` a second, each a click of `f0` to `f1` Hz. */
export function grains(x: Float32Array, rate: number, r: R, at: number, len: number, often: (t: number) => number, f0: number, f1: number, ring: number, k: number) {
  let t = 0; while (t < len) { const d = Math.max(0.5, often(t)); t += -Math.log(1 - r() * 0.9999) / d; if (t >= len) break; const f = f0 * (f1 / f0) ** r(), a = k * (0.15 + 0.85 * r() ** 2), o = Math.round((at + t) * rate), T = ring * (0.5 + r()), n = Math.ceil(T * rate), e = Math.exp(-5 / n), p0 = r() * TAU; let g = 1; for (let i = 0; i < n && o + i < x.length; i++) { if (o + i >= 0) x[o + i] += Math.sin(p0 + (TAU * f * i) / rate) * a * g * Math.min(1, i / 4); g *= e; } }
  return x;
}
/** A plucked string (a delay that runs round and gets duller): `bright` 0 to 1, `t60` seconds. */
export function pluck(rate: number, r: R, f: number, len: number, bright: number, t60: number, where = 0.2) {
  const s = 0.5 + 0.42 * bright, w0 = (TAU * f) / rate, T = rate / f - Math.atan2((1 - s) * Math.sin(w0), s + (1 - s) * Math.cos(w0)) / w0, n = Math.ceil(T) - 1, fr = n + 1 - T, z = new Float32Array(n + 2), x = blank(rate, len), g = 10 ** (-3 / (t60 * f)), L = new Filter(rate, "low", 900 + 7000 * bright, 0.6); for (let i = 0; i < n + 1; i++) z[i] = L.run(r() * 2 - 1); const w = Math.max(1, Math.round(n * where)), y = z.slice(); for (let i = 0; i < n + 1; i++) z[i] = y[i] - 0.8 * y[(i + n + 1 - w) % (n + 1)];
  let p = 0, last = 0; for (let i = 0; i < x.length; i++) { const a = z[p], b = z[(p + 1) % (n + 1)], v = a * (1 - fr) + b * fr, q = g * (s * v + (1 - s) * last); last = v; x[i] = v; z[p] = q; p = (p + 1) % (n + 1); }
  let m = 1e-6; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= 0.6 / m; const end = Math.min(x.length, Math.round(0.02 * rate)); for (let i = 0; i < end; i++) x[x.length - 1 - i] *= i / end; return x;
}
/** A tone whose height and strength follow curves (0 to 1 through its length): birds, whistles, pipes. `over`: how strong its second, third... tones are. */
export function tone(x: Float32Array, rate: number, at: number, len: number, f: (u: number) => number, a: (u: number) => number, over: readonly number[] = [], k = 1) {
  const o = Math.round(at * rate), n = Math.round(len * rate); let p = 0; for (let i = 0; i < n && o + i < x.length; i++) { const u = i / n, F = f(u); p += (TAU * F) / rate; let v = Math.sin(p); for (let h = 0; h < over.length; h++) if (F * (h + 2) < rate * 0.46) v += over[h] * Math.sin(p * (h + 2)); if (o + i >= 0) x[o + i] += v * a(u) * k; } return x;
}
/** up quickly, down slowly: the strength of most short calls */
export const bump = (up = 0.12, down = 0.35) => (u: number) => smooth(0, up, u) * smooth(1, 1 - down, u);
/** Makes a list go round without a seam: its last `over` seconds are laid over its beginning, as strong together as either alone. */
export function round(x: Float32Array, rate: number, over: number) { const f = Math.round(over * rate), n = x.length - f, y = x.slice(0, n); for (let i = 0; i < f; i++) { const u = (i / f) * Math.PI * 0.5; y[i] = x[i] * Math.sin(u) + x[n + i] * Math.cos(u); } return y; }

/** How loud it is, as the ear has it (LUFS, as broadcasters measure it): over all of it (its quiet stretches left out), and its loudest `win` seconds. */
export function loudness(ch: readonly Float32Array[], rate: number, win = 0.4): { all: number; most: number; peak: number } {
  const step = Math.max(1, Math.round((win * rate) / 4)), n = ch[0].length, m = Math.max(1, Math.floor(n / step)), E = new Float64Array(m); let peak = 0;
  for (const c of ch) { const A = new Filter(rate, "peak", 3800, 0.55, 4.2), H = new Filter(rate, "high", 38, 0.5); for (let i = 0; i < n; i++) { const s = c[i]; if (s > peak) peak = s; else if (-s > peak) peak = -s; const y = H.run(A.run(s)), b = Math.floor(i / step); if (b < m) E[b] += y * y; } }
  const L: number[] = []; for (let i = 0; i < Math.max(1, m - 3); i++) { let e = 0; for (let j = i; j < i + 4 && j < m; j++) e += E[j]; L.push(e / Math.min(n, step * 4)); }
  const lu = (e: number) => -0.691 + 10 * Math.log10(Math.max(1e-12, e)), mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 1e-12), loud = L.filter((e) => lu(e) > -70), gate = lu(mean(loud)) - 10; return { all: lu(mean(loud.filter((e) => lu(e) > gate))), most: lu(L.reduce((a, b) => Math.max(a, b), 0)), peak };
}
/** Every sound leaves here equally loud (-23 LUFS: a loop as a whole, a short one at its loudest tenth of a second), so that the desk's numbers mean the same for all of them. */
export const UNIT = -23;
export function level(t: Take): Take {
  for (const c of t.ch) { let m = 0; for (let i = 0; i < c.length; i++) m += c[i]; m /= c.length; if (t.loop) for (let i = 0; i < c.length; i++) c[i] -= m; }
  const l = loudness(t.ch, t.rate, t.loop ? 0.4 : 0.1), k = db(UNIT - (t.loop ? l.all : l.most));
  t.peak = l.peak * k;
  for (const c of t.ch) for (let i = 0; i < c.length; i++) c[i] *= k;
  if (!t.loop) for (const c of t.ch) { const a = Math.min(c.length >> 3, Math.round(t.rate * 0.001)), z = Math.min(c.length >> 2, Math.round(t.rate * 0.012)); for (let i = 0; i < a; i++) c[i] *= i / a; for (let i = 0; i < z; i++) c[c.length - 1 - i] *= i / z; } return t;
}
