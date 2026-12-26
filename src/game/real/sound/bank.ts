// Every sound of the town and its rooms, worked out from numbers: steps on different kinds of ground, waves, wind, birds, crickets, people
// who murmur without a word, engines, cups, bells. A sound is a list of takes, so that nothing is heard twice in a row.
// It runs in a worker while the town is built (worker.ts); play.ts plays what comes out.
import { Filter, TAU, add, between, blank, bump, grains, level, noise, pink, puff, round, seeded, smooth, strike, through, tone, type R, type Take } from "./dsp";
import { radio, trio } from "./music";

/** How fine they are: samples a second for what is bright, in between and dull. */
let HI = 32000, MID = 24000, LOW = 16000, share = 1;
/** For phones: half the memory (fewer takes of each, a little less brilliance). */
export function thrifty() { HI = 24000; MID = 19200; LOW = 12800; share = 0.6; }
const one = (rate: number, x: Float32Array, loop = false): Take => ({ rate, ch: [x], loop });
const takes = (n: number, seed: number, f: (r: R, i: number) => Take): Take[] => Array.from({ length: Math.ceil(n * share) }, (_, i) => f(seeded(seed * 97 + i * 13 + 1), i));

// ---------------------------------------------------------------- steps
export const GROUNDS = ["paving", "asphalt", "sand", "wood", "grass", "tile", "boards", "shingle", "slate", "gravel", "brick", "deck", "damp", "carpet"] as const;
export type GroundKind = (typeof GROUNDS)[number];
export type Shoe = "sneaker" | "sandal" | "boot";
export type Gait = "walk" | "run" | "land";
interface G { /** what rings when it is hit: Hz, strength, seconds */ ring: number[][]; /** the dull weight of the body: Hz, strength */ low: [number, number]; /** the sole's knock: Hz, width, strength, seconds */ knock: [number, number, number, number]; /** grains under the sole: how many a second, from and to Hz, how long each rings, strength */ grit: [number, number, number, number, number]; /** the sole that slides a little: Hz, strength */ rub: [number, number]; /** how soft the ground is (s until the blow is there) */ give: number }
const GROUND: Record<GroundKind, G> = {
  paving: { ring: [[640, 0.16, 0.035], [1180, 0.10, 0.026], [2350, 0.05, 0.014]], low: [92, 0.42], knock: [1250, 0.8, 0.55, 0.045], grit: [260, 2600, 8200, 0.0016, 0.13], rub: [2700, 0.05], give: 0.002 },
  asphalt: { ring: [[430, 0.10, 0.03]], low: [84, 0.46], knock: [820, 0.7, 0.5, 0.05], grit: [420, 1900, 7000, 0.0018, 0.16], rub: [2100, 0.07], give: 0.003 },
  sand: { ring: [], low: [66, 0.34], knock: [360, 0.6, 0.38, 0.09], grit: [2100, 1100, 5200, 0.0022, 0.10], rub: [1500, 0.16], give: 0.016 },
  wood: { ring: [[118, 0.42, 0.13], [196, 0.34, 0.10], [331, 0.24, 0.075], [612, 0.11, 0.045], [1050, 0.05, 0.03]], low: [78, 0.30], knock: [760, 0.9, 0.42, 0.04], grit: [70, 2200, 6400, 0.0015, 0.08], rub: [1700, 0.05], give: 0.003 },
  grass: { ring: [], low: [70, 0.36], knock: [310, 0.6, 0.30, 0.08], grit: [620, 2400, 8800, 0.0028, 0.09], rub: [4300, 0.11], give: 0.012 },
  tile: { ring: [[910, 0.17, 0.045], [1740, 0.12, 0.032], [3260, 0.07, 0.02], [4800, 0.03, 0.012]], low: [96, 0.36], knock: [1650, 0.9, 0.5, 0.03], grit: [60, 3400, 9000, 0.0012, 0.07], rub: [3100, 0.035], give: 0.0015 },
  // Thick, shifting flakes on the trodden paths, finer loose shell on the island.
  shingle: { ring: [[560, 0.12, 0.035]], low: [77, 0.35], knock: [640, 0.8, 0.39, 0.075], grit: [740, 670, 3700, 0.009, 0.25], rub: [1450, 0.095], give: 0.011 },
  gravel: { ring: [], low: [81, 0.31], knock: [890, 0.55, 0.37, 0.067], grit: [1520, 1700, 7800, 0.0045, 0.21], rub: [3100, 0.1], give: 0.012 },
  slate: { ring: [[720, 0.23, 0.062], [1620, 0.26, 0.051], [2940, 0.15, 0.036], [4530, 0.061, 0.017]], low: [99, 0.38], knock: [1720, 1.2, 0.48, 0.031], grit: [110, 2600, 7200, 0.002, 0.08], rub: [2900, 0.045], give: 0.0014 },
  brick: { ring: [[495, 0.26, 0.046], [940, 0.16, 0.032], [1990, 0.08, 0.015]], low: [89, 0.41], knock: [980, 1.1, 0.52, 0.039], grit: [290, 2100, 6200, 0.002, 0.12], rub: [2300, 0.063], give: 0.0024 },
  // Boards over an open space between joists. The low modes outlast the heel strike.
  deck: { ring: [[122, 0.49, 0.21], [216, 0.36, 0.155], [382, 0.3, 0.096], [790, 0.13, 0.063]], low: [74, 0.24], knock: [740, 0.95, 0.38, 0.044], grit: [65, 1600, 5400, 0.0018, 0.066], rub: [1800, 0.045], give: 0.0028 },
  boards: { ring: [[172, 0.30, 0.09], [288, 0.22, 0.07], [540, 0.12, 0.045], [1220, 0.05, 0.022]], low: [90, 0.36], knock: [980, 0.8, 0.45, 0.035], grit: [40, 2800, 7000, 0.0013, 0.06], rub: [2200, 0.04], give: 0.0025 },
  // Packed sand near the waves gives less and scatters fewer grains. Carpet absorbs the heel and has no loose grit.
  damp: { ring: [], low: [77, 0.44], knock: [470, 0.65, 0.44, 0.058], grit: [540, 920, 4200, 0.002, 0.075], rub: [1250, 0.12], give: 0.008 },
  carpet: { ring: [], low: [76, 0.38], knock: [260, 0.65, 0.24, 0.06], grit: [0, 900, 2000, 0.002, 0], rub: [880, 0.09], give: 0.013 },
};
const SHOE: Record<Shoe, { top: number; ring: number; low: number; knock: number; give: number; slap: number }> = { sneaker: { top: 5200, ring: 0.75, low: 1.1, knock: 0.85, give: 2.2, slap: 0 }, sandal: { top: 9500, ring: 1.25, low: 0.8, knock: 1.15, give: 1, slap: 0.22 }, /* (a leather heel: a round, dry knock) */ boot: { top: 6800, ring: 1.05, low: 1.2, knock: 1.2, give: 1.3, slap: 0 } };
/** One foot that comes down: the heel first, the ball after it (at a run nearly together), then what slides or trickles. */
function step(g: GroundKind, shoe: Shoe, gait: Gait, r: R): Take {
  const G0 = GROUND[g], S = SHOE[shoe], x = blank(HI, gait === "walk" ? 0.40 : 0.36), v = (k = 0.12) => 1 + (r() * 2 - 1) * k, hard = gait === "walk" ? 0.7 : gait === "run" ? 1 : 1.25;
  const hit = (at: number, k: number, front: number) => {
    const give = Math.max(0.0008, G0.give * S.give * (front ? 1.6 : 1) * v(0.2)), wide = v(0.1);
    strike(x, HI, at, [[G0.low[0] * wide * (front ? 1.25 : 1), G0.low[1] * S.low, 0.07 + 0.03 * hard]], k * hard, give + 0.0025, 0.35);
    if (G0.ring.length) strike(x, HI, at, G0.ring.map(([f, a, t]) => [f * wide * v(0.05), a * v(0.3), t]), k * S.ring * hard ** 0.6, give);
    puff(x, HI, r, at, G0.knock[0] * wide * (front ? 0.82 : 1), G0.knock[1], give, G0.knock[3] * v(), k * G0.knock[2] * S.knock * 1.5);
    grains(x, HI, r, at + give, 0.05 + G0.give * 4, (t) => G0.grit[0] * 1.6 * Math.exp(-t * 26), G0.grit[1], G0.grit[2], G0.grit[3], k * G0.grit[4] * 1.5);
  };
  const at = 0.004, gap = gait === "walk" ? between(r, 0.085, 0.12) : gait === "run" ? between(r, 0.012, 0.026) : between(r, 0.020, 0.045);
  hit(at, 1, 0); hit(at + gap, gait === "walk" ? between(r, 0.42, 0.6) : gait === "run" ? 0.75 : 0.9, 1);
  // the foot rolls: the sole rubs over the ground until it leaves it
  const roll = gait === "walk" ? 0.24 : 0.13; { const F = new Filter(HI, "band", G0.rub[0] * v(), 0.7), o = Math.round((at + gap * 0.4) * HI), n = Math.round(roll * HI); for (let i = 0; i < n; i++) x[o + i] += F.run(r() * 2 - 1) * G0.rub[1] * 1.6 * bump(0.25, 0.7)(i / n) * (0.7 + 0.3 * Math.sin(i / 260 + 1)); }
  if (G0.give > 0.01) grains(x, HI, r, at + gap, roll, (t) => G0.grit[0] * 0.75 * (1 - t / roll), G0.grit[1] * 1.1, G0.grit[2], G0.grit[3], G0.grit[4] * 0.9);
  if (S.slap && gait === "walk") puff(x, HI, r, at + gap + between(r, 0.10, 0.13), 1500 * v(), 1.1, 0.0015, 0.022, S.slap * (G0.give > 0.01 ? 0.4 : 0.8));
  if (g === "wood" && r() < 0.25) tone(x, HI, at + 0.09, 0.16, (u) => (330 + 90 * u) * v(0.004), (u) => bump(0.3, 0.5)(u) * (0.6 + 0.4 * Math.sin(u * 160)), [0.5, 0.4, 0.2], 0.022); // (a plank that creaks)
  through(x, HI, "low", S.top * (G0.give > 0.01 ? 0.8 : 1), 0.6); through(x, HI, "high", 48, 0.6); return one(HI, x);
}

// ---------------------------------------------------------------- the sea, the wind, water
/** One wave: it rises, falls over, runs up the sand and drags back over it. */
function wave(r: R): Take {
  const len = between(r, 7.2, 8.6), n = Math.ceil(len * MID), x = new Float32Array(n), fall = between(r, 1.5, 1.9), big = between(r, 0.8, 1), a = noise(r, n), b = pink(r, n), L = new Filter(MID, "low", 300, 0.8), M = new Filter(MID, "band", 900, 0.5), H = new Filter(MID, "band", 3000, 0.45), B = new Filter(MID, "band", 4300, 0.8); let wob = 0;
  for (let i = 0; i < n; i++) {
    const t = i / MID, up = smooth(0.1, fall, t), crash = up * Math.exp(-Math.max(0, t - fall) * 1.35), run = smooth(fall - 0.1, fall + 0.9, t) * Math.exp(-Math.max(0, t - fall - 0.9) * 0.85), back = smooth(fall + 1.7, fall + 3.1, t) * (1 - smooth(len - 2.1, len - 0.1, t)); wob += ((r() * 2 - 1) * 0.5 - wob * 0.6) * 0.0016;
    if (i % 32 === 0) { L.set(170 + 330 * crash, 0.8); M.set(420 + 1000 * run + 300 * crash, 0.5); H.set(1900 + 1700 * Math.exp(-Math.max(0, t - fall) * 0.7), 0.45); }
    x[i] = (L.run(b[i]) * (0.42 * up * up * (1 - smooth(fall + 0.6, len - 0.4, t)) + 1.0 * crash) * 2.6 + M.run(b[i]) * (0.95 * crash + 0.5 * run) * 1.7 + H.run(a[i]) * (0.52 * crash + 0.60 * run) * (1 + wob * 5) + B.run(a[i]) * back * 0.21) * big;
  }
  grains(x, MID, r, fall + 0.9, len - fall - 1.6, (t) => 420 * smooth(0, 1.2, t) * (1 - smooth(1.6, len - fall - 1.8, t)) + 8, 2300, 7000, 0.003, 0.05); return one(MID, through(x, MID, "high", 60, 0.6));
}
/** The sea as a whole, far along the beach: no single wave, only that it never quite stops. */
function sea(r: R): Take { const o = 3, len = 13.7 + o, x = pink(r, Math.ceil(len * LOW)), F = new Filter(LOW, "band", 420, 0.35), p = [r() * 6, r() * 6, r() * 6]; for (let i = 0; i < x.length; i++) { const t = i / LOW, k = 0.62 + 0.2 * Math.sin((TAU * t) / 6.85 + p[0]) + 0.13 * Math.sin((TAU * t) / 4.57 + p[1]) + 0.05 * Math.sin((TAU * t) / 1.96 + p[2]); if (i % 64 === 0) F.set(300 + 420 * k, 0.35); x[i] = F.run(x[i]) * k; } return one(LOW, round(through(x, LOW, "low", 2600, 0.6), LOW, o), true); }
/** Moving air by itself: low, soft, never the same height for long. */
function air(r: R): Take { const o = 2.5, x = pink(r, Math.ceil((11.3 + o) * LOW)), F = new Filter(LOW, "band", 260, 0.6), p = r() * 6; for (let i = 0; i < x.length; i++) { const t = i / LOW, k = 0.6 + 0.25 * Math.sin((TAU * t) / 5.65 + p) + 0.15 * Math.sin((TAU * t) / 2.26); if (i % 64 === 0) F.set(180 + 260 * k, 0.55); x[i] = F.run(x[i]) * k; } return one(LOW, round(x, LOW, o), true); }
/** Palm leaves in the wind: dry blades that beat on each other, in flurries. */
function palms(r: R): Take {
  const o = 1.6, len = 9.7 + o, n = Math.ceil(len * HI), x = blank(HI, len), a = noise(r, n), F = new Filter(HI, "band", 3300, 0.5), K = new Filter(HI, "high", 1500, 0.6), p = r() * 6, gust = (t: number) => Math.max(0.12, 0.5 + 0.32 * Math.sin((TAU * t) / 4.85 + p) + 0.22 * Math.sin((TAU * t) / 1.94 + 2 * p) + 0.12 * Math.sin((TAU * t) / 0.97));
  for (let i = 0; i < n; i++) { const t = i / HI, g = gust(t); if (i % 64 === 0) F.set(2300 + 1900 * g, 0.5); x[i] = K.run(F.run(a[i])) * g * g * 0.5; } grains(x, HI, r, 0, len, (t) => 60 + 360 * gust(t) ** 2, 1500, 6200, 0.004, 0.16); return one(HI, round(x, HI, o), true);
}
/** The leaves of broad trees and hedges: softer, denser. */
function leaves(r: R): Take { const o = 1.6, len = 8.3 + o, n = Math.ceil(len * MID), a = pink(r, n), F = new Filter(MID, "band", 2600, 0.4), H = new Filter(MID, "high", 900, 0.6), p = r() * 6; for (let i = 0; i < n; i++) { const t = i / MID, g = 0.55 + 0.3 * Math.sin((TAU * t) / 4.15 + p) + 0.15 * Math.sin((TAU * t) / 1.66 + p); a[i] = H.run(F.run(a[i])) * g; } return one(MID, round(a, MID, o), true); }
/** Somebody's leg, arm or hip through twigs and leaves. */
function brushing(r: R): Take { const len = between(r, 0.28, 0.42), x = blank(HI, len), n = x.length, F = new Filter(HI, "band", between(r, 2800, 4000), 0.6); for (let i = 0; i < n; i++) x[i] = F.run(r() * 2 - 1) * bump(0.3, 0.6)(i / n) * (0.6 + 0.4 * Math.sin((i / n) * between(r, 18, 19))) * 0.4; grains(x, HI, r, 0.01, len - 0.06, (t) => 700 * bump(0.25, 0.6)(t / len), 1800, 7500, 0.003, 0.35); return one(HI, x); }
/** A small spring or basin: drops and little gurgles, one after the other. */
function water(r: R): Take { const o = 1, len = 7.9 + o, x = blank(MID, len), a = pink(r, x.length), F = new Filter(MID, "band", 1500, 0.5); for (let i = 0; i < a.length; i++) x[i] = F.run(a[i]) * 0.3; for (let t = 0; t < len; t += -Math.log(1 - r() * 0.999) / 34) { const f = 420 * 5 ** r(), T = between(r, 0.02, 0.07), up = between(r, 1.1, 1.7); tone(x, MID, t, T, (u) => f * (1 + (up - 1) * u), bump(0.08, 0.8), [], 0.2 * r() ** 1.5); } return one(MID, round(x, MID, o), true); }
/** Cloth and rope at a pole. */
function flag(r: R): Take { const len = between(r, 0.9, 1.4), x = blank(MID, len); for (let t = 0.02; t < len - 0.2; t += between(r, 0.07, 0.19)) puff(x, MID, r, t, between(r, 320, 760), 0.8, 0.012, between(r, 0.05, 0.10), between(r, 0.3, 1) * bump(0.2, 0.5)(t / len)); if (r() < 0.6) strike(x, MID, between(r, 0.2, len - 0.4), [[1480, 0.06, 0.24], [2930, 0.05, 0.16], [4600, 0.03, 0.1]], 1); return one(MID, x); }

// ---------------------------------------------------------------- animals
type Note = [at: number, len: number, f0: number, f1: number, k: number, over: number[], wob?: number, rate?: number];
function song(rate: number, len: number, N: Note[], r: R, rough = 0): Float32Array {
  const x = blank(rate, len + 0.35);
  // (no throat holds a tone quite still: the height bends, the strength trembles, a little breath goes with it)
  for (const [at, l, a, b, k, over, wob = 0, w = 0] of N) {
    const j = 1 + (r() - 0.5) * 0.03, bow = between(r, -0.03, 0.05), up = between(r, 0.08, 0.24), down = between(r, 0.35, 0.7), way = between(r, 0.8, 1.7), B = blank(rate, l); let q = 0, m = 1, aim = 1; const P = Math.round(rate * 0.006); let i = 0;
    tone(B, rate, 0, l, (u) => { if (rough) q += (r() * 2 - 1 - q) * 0.12; return j * a * (b / a) ** (u ** way) * (1 + bow * Math.sin(Math.PI * u) + wob * Math.sin(TAU * w * u * l) + rough * q); }, (u) => { if (i++ % P === 0) aim = between(r, 0.62, 1.12); m += (aim - m) * 0.012; return m * smooth(0, up, u) * (1 - 0.35 * u) * smooth(1, 1 - down, u) ** 1.3; }, over, k);
    const F = new Filter(rate, "band", Math.sqrt(a * b) * 1.1, 1.6); for (let n = 0; n < B.length; n++) B[n] += F.run(r() * 2 - 1) * Math.abs(B[n]) * 0.35; add(x, rate, at, B);
  }
  return outdoors(x, rate, r);
}
/** Heard across a street and over roofs: a few faint, dull copies from the walls behind the first one. */
function outdoors(x: Float32Array, rate: number, r: R, k = 1): Float32Array { const y = through(through(x.slice(), rate, "low", 2600, 0.6), rate, "high", 250, 0.6); for (const [d, g] of [[0.023, 0.26], [0.041, 0.22], [0.067, 0.18], [0.096, 0.15], [0.139, 0.11], [0.188, 0.08], [0.247, 0.05]]) add(x, rate, d * between(r, 0.9, 1.12), y, g * k); return x; }
/** Grackles, the town's own birds: a creak, a run of clacks, a long whistle that rises, or two of these. */
function grackle(r: R, i: number): Take {
  const N: Note[] = [], H = [0.5, 0.35, 0.2, 0.1]; let t = 0.02; const creak = () => { const n = 3 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { N.push([t, 0.07, between(r, 1500, 1900), between(r, 2100, 2500), 0.6, H, 0.05, 130]); t += 0.105; } t += 0.05; }, whistle = () => { const l = between(r, 0.42, 0.75), f = between(r, 2500, 3100); N.push([t, l, f, f * between(r, 1.5, 1.85), 0.9, [0.12]]); t += l + 0.08; }, clack = () => { const n = 5 + Math.floor(r() * 6); for (let k = 0; k < n; k++) { N.push([t, 0.022, 3300, 2100, 0.8, H]); t += 0.048; } t += 0.08; }, squeak = () => { N.push([t, 0.16, 4100, 5200, 0.55, [0.2], 0.04, 60], [t + 0.2, 0.2, 5000, 3600, 0.55, [0.2]]); t += 0.48; };
  const P = [[whistle], [creak, whistle], [clack], [squeak, whistle], [creak, clack], [whistle, squeak]][i % 6]; for (const f of P) f(); return one(HI, song(HI, t + 0.1, N, r, 0.02));
}
/** The great kiskadee: three rough notes that say its name. */
function kiskadee(r: R, i: number): Take { const N: Note[] = [], H = [0.55, 0.3, 0.12]; let t = 0.02; for (let k = 0; k <= i % 2; k++) { const f = between(r, 2500, 2750); N.push([t, 0.13, f, f * 1.25, 0.7, H, 0.03, 90], [t + 0.17, 0.09, f * 1.1, f * 0.95, 0.5, H, 0.03, 90], [t + 0.29, 0.27, f * 1.45, f * 0.92, 0.95, H, 0.03, 90]); t += 0.95; } return one(HI, song(HI, t, N, r, 0.015)); }
/** Doves: low, round, slow. */
function dove(r: R, i: number): Take { const f = between(r, 480, 560), N: Note[] = []; let t = 0.05; const P = i % 2 ? [[0.22, 1, 0], [0.16, 0.8, 0.12], [0.42, 1.06, 0.16], [0.5, 0.96, 0.14]] : [[0.3, 0.97, 0], [0.55, 1.08, 0.16], [0.28, 0.95, 0.2], [0.28, 0.95, 0.12], [0.34, 0.93, 0.12]]; for (const [l, m, gap] of P) { t += gap; N.push([t, l, f * m * 0.97, f * m, 0.8, [0.08, 0.02], 0.004, 22]); t += l; } const x = song(LOW, t + 0.15, N, r), b = noise(r, x.length), F = new Filter(LOW, "band", f * 1.3, 1.2); for (let k = 0; k < x.length; k++) x[k] += F.run(b[k]) * 0.05 * Math.abs(x[k]); return one(LOW, x); }
/** A small singer in a hedge: a quick phrase, never the same twice. */
function warbler(r: R): Take { const N: Note[] = [], n = 5 + Math.floor(r() * 6); let t = 0.02, f = between(r, 3600, 5000); for (let k = 0; k < n; k++) { const l = between(r, 0.05, 0.14); f = Math.min(6800, Math.max(2900, f * between(r, 0.78, 1.3))); N.push([t, l, f, f * between(r, 0.82, 1.25), between(r, 0.4, 0.9), [0.06], r() < 0.3 ? 0.05 : 0, 45]); t += l + between(r, 0.02, 0.07); } return one(HI, song(HI, t + 0.06, N, r)); }
/** Parrots that fly over, talking all at once. */
function parrots(r: R): Take { const N: Note[] = [], H = [0.7, 0.55, 0.4, 0.25, 0.15]; const len = between(r, 1.6, 2.4); for (let t = 0.05; t < len - 0.25; t += between(r, 0.05, 0.22)) { const f = between(r, 950, 1450); N.push([t, between(r, 0.08, 0.17), f, f * between(r, 0.75, 1.2), between(r, 0.3, 0.9) * bump(0.3, 0.4)(t / len), H, 0.07, between(r, 60, 110)]); } return one(MID, song(MID, len, N, r, 0.05)); }
/** Gulls: a long call, or a laugh that gets lower. */
function gull(r: R, i: number): Take { const N: Note[] = [], H = [0.75, 0.6, 0.35, 0.2, 0.1], n = i % 3 === 0 ? 2 : 4 + Math.floor(r() * 4); let t = 0.02, f = between(r, 900, 1080); for (let k = 0; k < n; k++) { const l = n === 2 ? between(r, 0.34, 0.5) : between(r, 0.14, 0.2); N.push([t, l, f * 1.12, f * 0.86, 0.8 * (1 - k / (n + 3)), H, 0.012, 34]); t += l + (n === 2 ? 0.14 : 0.055); f *= n === 2 ? 0.93 : 0.975; } return one(MID, song(MID, t + 0.08, N, r, 0.012)); }
/** Crickets: several, each with its own pitch and pace, so that together they shimmer. */
function crickets(r: R): Take {
  const n = 5, len = 12, x = blank(MID, len); for (let c = 0; c < n; c++) { const f = between(r, 4150, 5050), pace = Math.round(between(r, 9, 17)), every = len / pace, k = between(r, 0.25, 1), pulses = 3 + Math.floor(r() * 2), o = r() * every; for (let q = 0; q < pace; q++) { const at = (o + q * every) % len; for (let p = 0; p < pulses; p++) { const a = Math.round((at + p * 0.034) * MID), l = Math.round(0.021 * MID); for (let i = 0; i < l; i++) x[(a + i) % x.length] += Math.sin((TAU * f * i) / MID) * bump(0.3, 0.5)(i / l) * k * 0.3; } } } return one(MID, x, true);
}
/** A dog somewhere, two to four times. */
function dog(r: R, i: number): Take {
  const x = blank(LOW, 2.3), n = 2 + (i % 3), f = between(r, 210, 340); let t = 0.03; const F = [new Filter(LOW, "band", 620, 2.2), new Filter(LOW, "band", 1250, 2.4), new Filter(LOW, "band", 2600, 3)];
  for (let k = 0; k < n; k++) { const l = between(r, 0.12, 0.19), o = Math.round(t * LOW), m = Math.round(l * LOW), j = between(r, 0.93, 1.07); let p = 0; for (let q = 0; q < m && o + q < x.length; q++) { const u = q / m; p += (f * j * (0.85 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.4)) - 0.25 * u)) / LOW; const s = ((p % 1) * 2 - 1) * 0.8 + (r() * 2 - 1) * 0.35, e = bump(0.1, 0.6)(u); F[0].set(520 + 380 * Math.sin(Math.PI * u), 2.2); x[o + q] += (F[0].run(s) + 0.7 * F[1].run(s) + 0.25 * F[2].run(s)) * e; } t += l + between(r, 0.14, 0.42); }
  return one(LOW, outdoors(x, LOW, r).slice(0, Math.min(x.length, Math.round((t + 0.3) * LOW))));
}

// ---------------------------------------------------------------- Slate Cove, Harbor Surf and Harbor Light
/** Wind through a gap. The broad rush excites a much narrower, wandering resonance.
 * The tower sings higher than the arch; at a cave mouth mostly the low air comes through. */
function windIn(r: R, throat: number, whistle: number, seconds: number): Take {
  const x = pink(r, Math.ceil((seconds + 1.6) * LOW));
  const body = new Filter(LOW, "band", throat, 1.2), lip = new Filter(LOW, "band", whistle, 11);
  const a = r() * TAU, b = r() * TAU;
  for (let i = 0; i < x.length; i++) {
    const t = i / LOW, w = 0.53 + 0.27 * Math.sin(1.43 * t + a) + 0.17 * Math.sin(2.79 * t + b);
    if (!(i % 64)) { body.set(throat * (0.8 + w * 0.45), 1.2); lip.set(whistle * (0.9 + w * 0.16), 11); }
    x[i] = body.run(x[i]) * (0.55 + w * 0.3) + lip.run(x[i]) * (0.34 + w * w * 1.7);
  }
  return one(LOW, round(through(x, LOW, "high", 75), LOW, 1.6), true);
}

/** Short rushes of dry blades with a finer rattle at their tips. */
function marram(r: R): Take {
  const x = blank(LOW, 9.7);
  for (let t = 0; t < 9.7; t += between(r, 0.035, 0.19)) {
    const len = between(r, 0.18, 0.6);
    puff(x, LOW, r, t, between(r, 1400, 3900), 0.8, len * 0.45, len, between(r, 0.1, 0.35));
    grains(x, LOW, r, t, len, (u) => 110 * (1 - u / len), 2200, 5600, 0.006, 0.08);
  }
  return one(LOW, round(x, LOW, 1.5), true);
}

/** A swell fills the clefts, then drains back in several streams. Out on the sand a
 * steeper crest folds over, with a much brighter sheet of foam and no rock resonance. */
function surf(r: R, rocks: boolean): Take {
  const rate = rocks ? LOW : MID, len = between(r, 4.3, 5.7), x = blank(rate, len);
  const hit = between(r, 0.8, 1.6), deep = pink(r, x.length), roll = new Filter(rate, "low", rocks ? 190 : 380);
  const spray = new Filter(rate, "band", rocks ? 980 : 2800, 0.6);
  for (let i = 0; i < x.length; i++) {
    const t = i / rate, up = smooth(0, hit, t), out = Math.max(0, t - hit);
    const crest = up * up * Math.exp(-out * (rocks ? 1.6 : 1.12));
    const foam = smooth(hit - 0.32, hit + 0.24, t) * smooth(len, hit + 0.55, t);
    x[i] = roll.run(deep[i]) * crest + spray.run(r() * 2 - 1) * (rocks ? 0.12 : 0.42) * foam;
  }
  for (let i = 0; i < 6; i++) {
    const at = hit + between(r, -0.18, 0.82);
    puff(x, rate, r, at, rocks ? between(r, 110, 340) : between(r, 900, 3400), 1.2, between(r, 0.04, 0.25), 1.1, 0.5);
    if (rocks) grains(x, rate, r, at + 0.55, 2.2, (t) => 150 * (1 - t / 2.2), 410, 2100, 0.027, 0.14);
  }
  return one(rate, through(x, rate, "high", 55));
}

/** A drop, the bubble it traps, then the short path back from the two walls behind it. */
function drip(r: R): Take {
  const x = blank(MID, 0.85), f = between(r, 720, 1550);
  puff(x, MID, r, 0.01, 3200, 0.7, 0.002, 0.08, 0.14);
  tone(x, MID, 0.014, 0.085, (u) => f * (1 + 0.47 * u), (u) => smooth(0, 0.05, u) * Math.exp(-7 * u), [0.18], 0.28);
  const direct = x.slice(0, Math.round(MID * 0.11));
  for (let t = 0.043; t < 0.66; t += between(r, 0.008, 0.051)) add(x, MID, t, direct, between(r, 0.17, 0.5) * Math.exp(-7 * t));
  return one(MID, x);
}

/** A board tips against the next on its rack, or a halyard slaps a steel pole. */
function knock(r: R, rope: boolean): Take {
  const x = blank(MID, 1.35), f = rope ? between(r, 575, 620) : between(r, 152, 192);
  const body = rope ? [[f, 0.24, 0.47], [f * 2.74, 0.15, 0.23], [f * 4.1, 0.06, 0.15]]
    : [[f, 0.33, 0.18], [f * 1.89, 0.4, 0.135], [f * 3.34, 0.22, 0.095], [f * 6.2, 0.1, 0.038]];
  if (rope) puff(x, MID, r, 0.004, 2400, 0.7, 0.09, 0.16, 0.05);
  const n = r() < 0.35 ? 1 : r() < 0.65 ? 2 : 3;
  let t = 0.105;
  for (let i = 0; i < n; i++) {
    const k = 0.7 ** i;
    strike(x, MID, t, body, k, rope ? 0.003 : 0.0016);
    puff(x, MID, r, t, rope ? 2200 : 920, 0.65, 0.002, 0.058, k * 0.46);
    t += between(r, 0.11, 0.33);
  }
  return one(MID, x);
}

/** A slow electric drive behind the tower door. Mains hum below the whir of the gears. */
function lampMotor(r: R): Take {
  const x = pink(r, Math.ceil(6.7 * LOW)), gear = new Filter(LOW, "band", 610, 3.5);
  for (let i = 0; i < x.length; i++) {
    const t = i / LOW, p = TAU * 60 * t, turn = Math.sin(t * 3.28) + 0.4 * Math.sin(t * 5.7);
    x[i] = 0.045 * Math.sin(2 * p) + (0.08 + 0.012 * turn) * Math.sin(4 * p + 0.19 * turn)
      + gear.run(x[i]) * (0.38 + 0.07 * turn) + 0.023 * Math.sin(11 * p + 0.55 * turn);
  }
  return one(LOW, round(x, LOW, 1.2), true);
}

/** Paired, slightly split modes of a bronze bell, its clapper moved by the swell. */
function buoy(r: R): Take {
  const x = blank(LOW, 4.85), f = between(r, 314, 319);
  strike(x, LOW, 0.02, [[f, 0.32, 4.2], [f * 1.004, 0.18, 3.9], [f * 2.02, 0.43, 3.4],
    [f * 2.027, 0.19, 3.1], [f * 2.44, 0.21, 2.3], [f * 3.05, 0.16, 1.9], [f * 4.19, 0.09, 1.3]], 1, 0.005);
  puff(x, LOW, r, 0.018, 650, 0.8, 0.005, 0.12, 0.12);
  return one(LOW, x);
}


// ---------------------------------------------------------------- people, without a word
const VOWEL = [[760, 1350, 2500], [480, 1900, 2550], [310, 2250, 2950], [500, 950, 2450], [340, 800, 2300]];
/** Somebody who talks in no language: the tune and the pace of speech, vowels by chance. */
function talker(rate: number, len: number, f0: number, r: R, k: number, x: Float32Array) {
  const F = [new Filter(rate, "band", 500, 5), new Filter(rate, "band", 1500, 7), new Filter(rate, "band", 2500, 8)], cur = [500, 1500, 2500], n = Math.min(x.length, Math.round(len * rate)); let t = r() * 1.2, p = 0, lp = 0;
  while (t < len) {
    const N = 4 + Math.floor(r() * 11), tune = between(r, 0.96, 1.12), pace = between(r, 0.13, 0.185);
    for (let s = 0; s < N; s++) {
      const V = VOWEL[Math.floor(r() * 5)], l = pace * between(r, 0.75, 1.35) * (s === N - 1 ? 1.6 : 1), o = Math.round(t * rate), m = Math.round(l * rate), stress = s % 3 === 1 ? 1.25 : 0.85, u0 = s / N, hiss = r() < 0.22 ? 0.35 : 0;
      for (let i = 0; i < m && o + i < n; i++) { const u = i / m, f = f0 * tune * (1.1 - 0.22 * u0 + 0.05 * Math.sin(u0 * 9) + 0.04 * stress * Math.sin(Math.PI * u)); p += f / rate; const g = (p % 1) * 2 - 1; lp += (g - lp) * 0.35; if (i % 48 === 0) for (let q = 0; q < 3; q++) { cur[q] += (V[q] * (f0 > 160 ? 1.13 : 1) - cur[q]) * 0.22; F[q].set(cur[q], 4 + q * 2); } const e = smooth(0, 0.22, u) * smooth(1, 0.8, u) * stress; x[o + i] += ((F[0].run(lp) + 0.6 * F[1].run(lp) + 0.28 * F[2].run(lp)) * e + (hiss && u < 0.25 ? (r() * 2 - 1) * hiss * 0.12 * Math.sin((u / 0.25) * Math.PI) : 0)) * k; }
      t += l;
    } t += between(r, 0.25, 2.4);
  }
}
/** Many of them at once: a market or a full café from a little way off. */
function murmur(r: R, many: number, len: number, top: number): Take {
  const o = 1.8, L = len + o, x = blank(LOW, L); for (let i = 0; i < many; i++) talker(LOW, L, i % 2 ? between(r, 175, 235) : between(r, 98, 140), r, between(r, 0.35, 1), x);
  // (heard from walls and awnings as much as from the people themselves: that takes the edges off it)
  const y = x.slice(); for (const [d, k] of [[0.017, 0.6], [0.031, 0.5], [0.047, 0.42], [0.071, 0.34], [0.103, 0.26], [0.147, 0.18]]) add(y, LOW, d, x, k); through(y, LOW, "low", top, 0.6); through(y, LOW, "high", 140, 0.7); return one(LOW, round(y, LOW, o), true);
}

// ---------------------------------------------------------------- engines and what belongs to them
/** An engine that turns evenly (play.ts plays it slower and faster): `hz` how often it fires, `body` what its exhaust sounds like. */
function engine(r: R, hz: number, body: number[][], rough: number, hiss: number): Take {
  const cycles = 4 * Math.round((1.9 * hz) / 4), n = Math.round((cycles / hz) * LOW), x = new Float32Array(n), cyl = [1, 0.82, 0.94, 0.78], one0 = blank(LOW, 0.09); strike(one0, LOW, 0, body, 1, 0.0022, 0.12);
  for (let c = 0; c < cycles; c++) { const at = Math.round((c / hz + (r() - 0.5) * rough * 0.0035) * LOW), k = cyl[c % 4] * (1 + (r() - 0.5) * rough); for (let i = 0; i < one0.length; i++) x[(at + i + n) % n] += one0[i] * k; const m = Math.round(0.012 * LOW); for (let i = 0; i < m; i++) x[(at + i + n) % n] += (r() * 2 - 1) * hiss * k * (1 - i / m); }
  const F = new Filter(LOW, "low", 1500, 0.6); for (let i = 0; i < n; i++) F.run(x[i]); for (let i = 0; i < n; i++) x[i] = F.run(x[i]); return one(LOW, x, true);
}
/** Tyres on this town's bricks: a hum with a patter in it. */
function tyres(r: R): Take { const o = 0.6, len = 3.1 + o, a = pink(r, Math.ceil(len * MID)), F = new Filter(MID, "band", 780, 0.45); let k = 1, w = 1; for (let i = 0; i < a.length; i++) { if (i % 430 === 0) w = between(r, 0.55, 1.25); k += (w - k) * 0.012; a[i] = F.run(a[i]) * k; } return one(MID, round(through(a, MID, "low", 3600, 0.6), MID, o), true); }
function airBrake(r: R): Take { const len = 1.15, x = blank(MID, len), n = x.length, F = new Filter(MID, "band", 4200, 0.5); for (let i = 0; i < n; i++) { const t = i / MID; if (i % 64 === 0) F.set(5200 - 2600 * smooth(0.05, 0.9, t), 0.5); x[i] = F.run(r() * 2 - 1) * smooth(0, 0.012, t) * Math.exp(-t * 4.2) * 0.8; } puff(x, MID, r, 0.36, 2600, 0.6, 0.006, 0.12, 0.25); return one(MID, x); }
function carDoor(r: R, i: number): Take { const x = blank(MID, 0.5); if (i % 2 === 0) { strike(x, MID, 0.005, [[1900, 0.12, 0.02], [3100, 0.08, 0.014]], 1); puff(x, MID, r, 0.06, 420, 0.7, 0.03, 0.12, 0.16); } const at = i % 2 ? 0.01 : 0.2; strike(x, MID, at, [[74, 0.9, 0.16], [128, 0.55, 0.12], [240, 0.3, 0.07], [560, 0.12, 0.04]], between(r, 0.85, 1.1), 0.003); puff(x, MID, r, at, 900, 0.6, 0.002, 0.05, 0.5); strike(x, MID, at + 0.018, [[1400, 0.10, 0.03], [2300, 0.07, 0.02]], 1); return one(MID, x); }
function horn(r: R, i: number): Take { const x = blank(LOW, 1.1), n = i % 2 ? 2 : 1, f = between(r, 385, 430); let t = 0.02; for (let k = 0; k < n; k++) { const l = n === 2 ? 0.13 : 0.42; for (const m of [1, 1.26]) tone(x, LOW, t, l, () => f * m, (u) => smooth(0, 0.08, u) * smooth(1, 0.9, u), [0.6, 0.7, 0.4, 0.35, 0.2, 0.15], 0.3); t += l + 0.11; } return one(LOW, outdoors(through(x, LOW, "low", 2300, 0.7), LOW, r, 1.4).slice(0, Math.round((t + 0.28) * LOW))); }
/** A moped that comes from somewhere, passes by streets away and is gone. */
function moped(r: R): Take { const len = 9, x = blank(LOW, len), P = blank(LOW, 0.03); strike(P, LOW, 0, [[190, 1, 0.022], [410, 0.6, 0.016], [980, 0.3, 0.01]], 1, 0.0008); const f0 = between(r, 62, 78); let t = 0.02; while (t < len - 0.05) { const u = t / len, k = Math.exp(-(((u - 0.5) / 0.2) ** 2)), f = f0 * (u < 0.3 ? 0.9 + 0.5 * smooth(0, 0.3, u) : 1.4) * (1.05 - 0.10 * smooth(0.36, 0.64, u)); add(x, LOW, t, P, k * between(r, 0.7, 1)); t += 1 / f; } return one(LOW, through(x, LOW, "low", 1700, 0.6)); }

/** Fat on a hot plate: a hiss that never settles, and drops that burst. */
function fry(r: R): Take { const o = 1, len = 6.7 + o, x = blank(HI, len), F = new Filter(HI, "band", 5200, 0.5); let k = 0.6, w = 0.6; for (let i = 0; i < x.length; i++) { if (i % 900 === 0) w = between(r, 0.3, 1); k += (w - k) * 0.0009; x[i] = F.run(r() * 2 - 1) * k * 0.3; } grains(x, HI, r, 0, len, () => 95, 1800, 9000, 0.0025, 0.5); return one(HI, round(x, HI, o), true); }
/** The free wheel of a bicycle, and its tyres. */
function bike(r: R): Take { const x = blank(MID, 2), n = x.length, F = new Filter(MID, "band", 900, 0.5); for (let k = 0; k < 44; k++) { const o = Math.round((k / 22) * MID), a = between(r, 0.7, 1); for (let i = 0; i < 0.006 * MID; i++) x[(o + i) % n] += Math.sin((TAU * 4300 * i) / MID) * Math.exp(-i / 24) * a * 0.5; } const y = round(pink(r, n + 4000), MID, 4000 / MID); for (let i = 0; i < n; i++) x[i] += F.run(y[i]) * 0.12; return one(MID, x, true); }
/** Wings that go up all at once. */
function wings(r: R): Take { const len = between(r, 0.7, 1.1), x = blank(MID, len); let t = 0.01, d = 0.045; while (t < len - 0.08) { puff(x, MID, r, t, between(r, 700, 1300), 0.7, 0.008, 0.03, bump(0.05, 0.7)(t / len) * between(r, 0.7, 1)); t += d; d = Math.min(0.09, d * 1.04); } return one(MID, x); }
function cat(r: R): Take { const len = between(r, 0.5, 0.8), x = blank(MID, len + 0.1), f = between(r, 520, 680), A = new Filter(MID, "band", 1100, 1.4), y = blank(MID, len + 0.1); tone(y, MID, 0.02, len, (u) => f * (0.85 + 0.45 * Math.sin(Math.PI * u ** 0.7)), bump(0.2, 0.5), [0.7, 0.55, 0.4, 0.3, 0.2]); for (let i = 0; i < x.length; i++) { if (i % 64 === 0) A.set(700 + 1300 * Math.sin((Math.PI * i) / x.length), 1.2); x[i] = A.run(y[i]) + y[i] * 0.15; } return one(MID, outdoors(x, MID, r)); }

// ---------------------------------------------------------------- bells, sellers, small things
const BELL = [[0.5, 0.55, 1.2], [1, 0.9, 1], [1.19, 0.5, 0.82], [1.5, 0.32, 0.66], [2, 0.42, 0.55], [2.61, 0.2, 0.38], [3.04, 0.14, 0.3], [4.1, 0.08, 0.2]];
const bell = (r: R, f: number, ring: number): Take => { const x = blank(LOW, ring * 1.25); strike(x, LOW, 0.004, BELL.map(([m, a, t]) => [f * m * between(r, 0.998, 1.002), a, t * ring]), 1, 0.002); return one(LOW, x); };
/** The knife grinder's pipe: up the reeds and down again. */
function pipe(r: R): Take { const x = blank(MID, 2.2), S = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16], W = [...S, ...S.slice(0, -1).reverse()], F = new Filter(MID, "band", 2600, 1); W.forEach((s, i) => { const f = 1180 * 2 ** (s / 12), t = 0.03 + i * 0.085 + (i > 9 ? 0.06 : 0); tone(x, MID, t, 0.1, () => f * between(r, 0.998, 1.002), bump(0.2, 0.3), [0.12, 0.05], 0.7); const o = Math.round(t * MID); for (let k = 0; k < 0.1 * MID; k++) x[o + k] += F.run(r() * 2 - 1) * 0.10 * bump(0.1, 0.4)(k / (0.1 * MID)); }); return one(MID, outdoors(x, MID, r)); }
/** The sweet-potato cart's steam whistle: one long sad note. */
const steam = (r: R): Take => { const x = blank(LOW, 3), f = between(r, 1650, 1780); tone(x, LOW, 0.05, 2.8, (u) => f * (0.86 + 0.14 * smooth(0, 0.16, u) - 0.12 * smooth(0.72, 1, u)) * (1 + 0.012 * Math.sin(u * 116)), (u) => smooth(0, 0.12, u) * smooth(1, 0.55, u), [0.25, 0.08], 0.6); return one(LOW, outdoors(x, LOW, r)); };
const cartBells = (r: R): Take => { const x = blank(HI, 1.5); for (const s of [0.01, between(r, 0.5, 0.62)]) for (let i = 0; i < 4; i++) for (const f of [2950, 4380, 6900]) strike(x, HI, s + i * 0.075 + r() * 0.012, [[f * between(r, 0.985, 1.015), 0.3, 0.32]], between(r, 0.5, 1)); return one(HI, x); };
/** Cups, plates, spoons. */
function china(r: R, i: number): Take { const x = blank(HI, 0.5), f = between(r, 1900, 3100), plate = i % 3 === 0; const hit = (t: number, k: number) => { strike(x, HI, t, [[f, 0.5, plate ? 0.2 : 0.09], [f * 2.31, 0.34, plate ? 0.14 : 0.06], [f * 3.87, 0.2, 0.05], [f * 0.52, 0.2, 0.05]], k); puff(x, HI, r, t, 5200, 0.7, 0.0006, 0.008, k * 0.5); }; hit(0.004, 1); if (r() < 0.6) hit(0.004 + between(r, 0.03, 0.09), between(r, 0.2, 0.5)); if (i % 4 === 3) for (let k = 1; k < 5; k++) hit(0.05 + k * 0.075 + r() * 0.012, between(r, 0.25, 0.45)); return one(HI, x); }
function cutlery(r: R): Take { const x = blank(HI, 0.45), f = between(r, 2500, 3900); let t = 0.004; const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { strike(x, HI, t, [[f, 0.4, 0.12], [f * 1.72, 0.34, 0.1], [f * 2.63, 0.22, 0.07]], between(r, 0.4, 1)); puff(x, HI, r, t, 6500, 0.8, 0.0005, 0.007, 0.5); t += between(r, 0.04, 0.13); } return one(HI, x); }
/** The coffee machine: steam into milk, or the grinder. */
function milk(r: R): Take { const len = between(r, 2.4, 3.2), x = blank(HI, len), n = x.length, F = new Filter(HI, "band", 4200, 0.6), Q = new Filter(HI, "band", 900, 1.4); let w = 0; for (let i = 0; i < n; i++) { const u = i / n; w += (r() * 2 - 1 - w) * 0.006; if (i % 64 === 0) { F.set(5200 - 2100 * smooth(0, 0.7, u), 0.6); Q.set(700 + 700 * u + 1500 * w, 1.4); } const a = r() * 2 - 1; x[i] = (F.run(a) * 0.5 * (1 - 0.4 * u) + Q.run(a) * 0.8 * smooth(0.1, 0.4, u) * (1 + w * 4)) * smooth(0, 0.03, u) * smooth(1, 0.95, u); } return one(HI, x); }
function grinder(r: R): Take { const len = between(r, 2.1, 2.8), x = blank(MID, len), n = x.length, F = new Filter(MID, "band", 1900, 0.5); let p = 0; for (let i = 0; i < n; i++) { const u = i / n, on = smooth(0, 0.05, u) * smooth(1, 0.94, u); p += (118 * (0.8 + 0.2 * on)) / MID; const s = Math.sin(TAU * p) * 0.4 + Math.sin(TAU * p * 2) * 0.35 + Math.sin(TAU * p * 6) * 0.18; x[i] = (s * 0.5 + F.run(r() * 2 - 1) * (0.7 + 0.3 * Math.sin(TAU * p * 2))) * on * 0.5; } grains(x, MID, r, 0.1, len - 0.3, (t) => 260 * (1 - t / len), 1200, 5000, 0.003, 0.25); return one(MID, x); }
/** Paper: a page, a form, a bag. */
function paper(r: R, i: number): Take { const len = i % 2 ? between(r, 0.3, 0.45) : between(r, 0.5, 0.75), x = blank(HI, len), n = x.length, F = new Filter(HI, "band", 3600, 0.5), a = between(r, 5, 9); for (let k = 0; k < n; k++) { const u = k / n; if (k % 64 === 0) F.set(2400 + 2600 * u, 0.5); x[k] = F.run(r() * 2 - 1) * bump(0.4, 0.4)(u) * (0.35 + 0.65 * Math.max(0, Math.sin(u * a + 1))) * 0.35; } grains(x, HI, r, 0, len - 0.05, (t) => 330 * bump(0.4, 0.5)(t / len), 1800, 8000, 0.0018, 0.5); return one(HI, x); }
function till(r: R): Take { const x = blank(HI, 1.25); let t = 0.01; const n = 3 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { strike(x, HI, t, [[1750, 0.2, 0.02], [3100, 0.16, 0.013]], 0.8); puff(x, HI, r, t, 2600, 0.8, 0.0008, 0.014, 0.4); t += between(r, 0.10, 0.17); } const m = Math.round(0.34 * HI), o = Math.round((t + 0.05) * HI); let p = 0; const F = new Filter(HI, "band", 2300, 0.8); for (let k = 0; k < m && o + k < x.length; k++) { p += 62 / HI; x[o + k] += F.run((r() * 2 - 1) * (p % 1 < 0.45 ? 1 : 0.15)) * 0.35 * bump(0.05, 0.1)(k / m); } puff(x, HI, r, Math.min(1.1, t + 0.45), 3800, 0.6, 0.003, 0.05, 0.5); return one(HI, x); }
/** A few keys of a keyboard. */
function typing(r: R): Take { const len = between(r, 1.1, 2.3), x = blank(HI, len); for (let t = 0.02; t < len - 0.1; t += r() < 0.12 ? between(r, 0.25, 0.5) : between(r, 0.075, 0.17)) { const k = between(r, 0.45, 1); puff(x, HI, r, t, between(r, 2100, 3300), 0.9, 0.0007, 0.012, k * 0.7); strike(x, HI, t, [[between(r, 230, 330), 0.25, 0.03], [between(r, 1400, 1900), 0.12, 0.012]], k); puff(x, HI, r, t + 0.055, 3400, 1, 0.0006, 0.007, k * 0.22); } return one(HI, x); }
const stamp = (r: R): Take => { const x = blank(MID, 0.6); for (const [t, k] of [[0.01, 0.5], [between(r, 0.26, 0.36), 1]]) { strike(x, MID, t, [[105, 0.8, 0.09], [215, 0.4, 0.06], [480, 0.15, 0.03]], k, 0.002); puff(x, MID, r, t, 1100, 0.7, 0.001, 0.02, k * 0.7); } return one(MID, x); };
/** Two billiard balls, or more. */
function balls(r: R, i: number): Take { const x = blank(HI, 0.6), hit = (t: number, k: number) => { strike(x, HI, t, [[2850, 0.5, 0.018], [4700, 0.4, 0.013], [7300, 0.25, 0.008], [1250, 0.18, 0.012]], k, 0.0004); }; hit(0.004, 1); const n = [0, 1, 1, 3][i % 4]; let t = 0.004; for (let k = 0; k < n; k++) { t += between(r, 0.05, 0.16); hit(t, between(r, 0.15, 0.5)); } if (i % 4 === 2) strike(x, HI, 0.33, [[140, 0.5, 0.07], [330, 0.25, 0.05]], 0.7, 0.004); return one(HI, x); }
/** The gong before an announcement: three soft notes. */
const gong = (r: R, i: number): Take => { const x = blank(MID, 2.9), N = [[523.25, 659.25, 783.99], [783.99, 659.25, 523.25]][i % 2]; N.forEach((f, k) => strike(x, MID, 0.01 + k * 0.42, [[f, 0.7, 1.7], [f * 2, 0.16, 0.9], [f * 3, 0.07, 0.5], [f * 4.02, 0.03, 0.25]], between(r, 0.95, 1), 0.006)); return one(MID, x); };
/** What hums or turns in a room, going round: a fan, a fridge, the air conditioning of a hall. */
function fan(r: R, slow: number, hum: number, f0: number): Take { const o = 0.8, len = Math.max(1, Math.round(17 * slow)) / slow + o, a = pink(r, Math.ceil(len * LOW)), F = new Filter(LOW, "band", f0, 0.5); for (let i = 0; i < a.length; i++) { const t = i / LOW; a[i] = F.run(a[i]) * (0.75 + 0.25 * Math.sin(TAU * slow * t)); } const y = round(a, LOW, o), T = y.length / LOW, h = Math.round(hum * T) / T; for (let i = 0; i < y.length; i++) y[i] += (Math.sin((TAU * h * i) / LOW) * 0.5 + Math.sin((TAU * h * 2 * i) / LOW) * 0.3 + Math.sin((TAU * h * 4 * i) / LOW) * 0.08) * 0.05; return one(LOW, y, true); }
const tick = (r: R, i: number): Take => { const x = blank(MID, 0.09); strike(x, MID, 0.002, [[i % 2 ? 1650 : 1950, 0.4, 0.02], [3900, 0.25, 0.01], [410, 0.2, 0.03]], between(r, 0.9, 1.1)); return one(MID, x); };
/** Scissors at work, and a dryer. */
const snip = (r: R): Take => { const x = blank(HI, 1.1), n = 3 + Math.floor(r() * 4); for (let k = 0; k < n; k++) { const t = 0.01 + k * between(r, 0.15, 0.17); puff(x, HI, r, t, 6200, 0.7, 0.012, 0.02, 0.4); strike(x, HI, t + 0.03, [[4300, 0.2, 0.04], [6900, 0.16, 0.03]], between(r, 0.6, 1)); } return one(HI, x); };
const dryer = (r: R): Take => { const len = between(r, 5, 6.5), x = pink(r, Math.ceil(len * MID)), n = x.length, F = new Filter(MID, "band", 1500, 0.35); let p = 0; for (let i = 0; i < n; i++) { const u = i / n, on = smooth(0, 0.06, u) * smooth(1, 0.92, u); p += (150 + 90 * on) / MID; x[i] = (F.run(x[i]) + Math.sin(TAU * p) * 0.05 + Math.sin(TAU * p * 3) * 0.03) * on; } return one(MID, x); };
/** Weights that are put down, a rope, a treadmill's belt. */
const iron = (r: R): Take => { const x = blank(HI, 0.9), f = between(r, 380, 520); for (const [t, k] of [[0.005, 1], [between(r, 0.06, 0.12), 0.5]]) { strike(x, HI, t, [[f, 0.3, 0.4], [f * 2.7, 0.25, 0.3], [f * 5.1, 0.16, 0.18], [f * 8.3, 0.08, 0.1]], k); strike(x, HI, t, [[70, 0.7, 0.12]], k, 0.003); puff(x, HI, r, t, 2500, 0.6, 0.0008, 0.015, k * 0.4); } return one(HI, x); };
const phone = (): Take => { const x = blank(MID, 2.2); for (const t of [0.01, 1.05]) for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) strike(x, MID, t + k * 0.4 + i * 0.05, [[1240, 0.3, 0.16], [1560, 0.25, 0.14]], 1, 0.002); return one(MID, x); };
/** A room's door: the latch, the leaf that swings, the street that comes in with it; and shut again. */
function door(r: R, i: number): Take { const x = blank(MID, 0.95); strike(x, MID, 0.01, [[1350, 0.2, 0.03], [2400, 0.14, 0.02], [310, 0.2, 0.05]], 0.8); puff(x, MID, r, 0.05, 520, 0.5, 0.12, 0.3, 0.14); if (i % 2) tone(x, MID, 0.1, 0.3, (u) => 420 + 120 * u, (u) => bump(0.3, 0.5)(u) * (0.5 + 0.5 * Math.sin(u * 210)), [0.6, 0.4, 0.3], 0.02); strike(x, MID, 0.62, [[88, 0.6, 0.12], [170, 0.35, 0.08], [420, 0.14, 0.04]], 1, 0.004); puff(x, MID, r, 0.62, 800, 0.6, 0.003, 0.04, 0.3); return one(MID, x); }
/** Bags, boxes, a chair that is moved. */
const chair = (r: R): Take => { const x = blank(MID, 0.6), n = x.length, l = between(r, 0.25, 0.42), F = new Filter(MID, "band", between(r, 500, 900), 1.2); let q = 0; for (let i = 0; i < n * l * 2 && i < n; i++) { const u = i / (n * l * 2); q += between(r, 60, 110) / MID; x[i] = F.run((q % 1) * 2 - 1 + (r() - 0.5)) * bump(0.2, 0.5)(u) * 0.5; } strike(x, MID, l * 1.2, [[160, 0.3, 0.06], [390, 0.18, 0.04]], 0.7, 0.002); return one(MID, x); };

// ---------------------------------------------------------------- of the game
/** A mission is done: a warm chord that opens like a door into the light, nothing that sounds like a prize machine. */
function swell(r: R): Take {
  const len = 3.4, n = Math.ceil(len * HI), L = new Float32Array(n), Q = new Float32Array(n); [[196, 0.5], [293.66, 0.5], [392, 0.55], [493.88, 0.42], [587.33, 0.38], [783.99, 0.22]].forEach(([f, k], j) => { for (const [c, d] of [[L, -1], [Q, 1]] as const) { const g = f * (1 + d * 0.0011 * (1 + r())), p0 = r() * TAU; let p = p0; const late = j * 0.055; for (let i = 0; i < n; i++) { const t = i / HI, e = smooth(late, late + 0.5, t) * Math.exp(-Math.max(0, t - 0.8) * 1.45) * smooth(len, len - 0.5, t); p += (TAU * g) / HI; c[i] += (Math.sin(p) + 0.22 * Math.sin(2 * p) * e + 0.09 * Math.sin(3 * p) * e) * k * e * 0.3; } } });
  [783.99, 987.77, 1174.66, 1567.98].forEach((f, j) => { strike(j % 2 ? L : Q, HI, 0.30 + j * 0.105, [[f, 0.10, 1.1], [f * 4, 0.02, 0.2]], 1, 0.003); strike(j % 2 ? Q : L, HI, 0.31 + j * 0.105, [[f, 0.05, 1.1]], 1, 0.003); }); return { rate: HI, ch: [L, Q] };
}
/** The pages' and menus' own: a fingertip on wood, dry and small. */
const tap = (r: R, i: number): Take => { const x = blank(HI, 0.06), f = [620, 760, 540][i % 3]; strike(x, HI, 0.001, [[f, 0.5, 0.03], [f * 2.6, 0.22, 0.016], [f * 5.2, 0.08, 0.008]], between(r, 0.95, 1.05), 0.0006); return one(HI, x); };
/** The push of a jump: shoe and cloth. */
const push = (r: R): Take => { const x = blank(HI, 0.34); puff(x, HI, r, 0.004, 900, 0.6, 0.012, 0.06, 0.5); puff(x, HI, r, 0.05, 620, 0.5, 0.09, 0.14, 0.32); strike(x, HI, 0.004, [[95, 0.3, 0.06]], 1, 0.004); return one(HI, x); };

const RECIPES: Record<string, () => Take[]> = {
  archWind: () => takes(1, 101, (r) => windIn(r, 285, 690, 10.7)),
  towerWind: () => takes(1, 102, (r) => windIn(r, 380, 1120, 9.3)),
  draft: () => takes(1, 103, (r) => windIn(r, 155, 385, 8.5)),
  marram: () => takes(1, 104, marram), drip: () => takes(7, 105, drip),
  rockWash: () => takes(4, 106, (r) => surf(r, true)), breaker: () => takes(4, 107, (r) => surf(r, false)),
  boardKnock: () => takes(6, 108, (r) => knock(r, false)), halyard: () => takes(6, 109, (r) => knock(r, true)),
  lampMotor: () => takes(1, 110, lampMotor), buoy: () => takes(3, 111, buoy),
  wave: () => takes(4, 11, wave), sea: () => takes(1, 12, sea), air: () => takes(1, 13, air), palms: () => takes(1, 14, palms), leaves: () => takes(1, 15, leaves), brush: () => takes(5, 16, brushing), water: () => takes(1, 17, water), flag: () => takes(3, 18, flag),
  grackle: () => takes(8, 21, grackle), kiskadee: () => takes(4, 22, kiskadee), dove: () => takes(4, 23, dove), warbler: () => takes(6, 24, warbler), parrots: () => takes(3, 25, parrots), gull: () => takes(5, 26, gull), crickets: () => takes(1, 27, crickets), dog: () => takes(4, 28, dog),
  crowd: () => takes(1, 31, (r) => murmur(r, 13, 14.3, 2100)), few: () => takes(1, 32, (r) => murmur(r, 5, 12.1, 2500)),
  engine: () => takes(1, 41, (r) => engine(r, 52, [[84, 1, 0.05], [168, 0.55, 0.035], [310, 0.28, 0.022], [620, 0.1, 0.012]], 0.35, 0.05)), diesel: () => takes(1, 42, (r) => engine(r, 40, [[62, 1, 0.055], [135, 0.7, 0.035], [420, 0.4, 0.016], [1150, 0.28, 0.006]], 0.6, 0.12)),
  tyres: () => takes(1, 43, tyres), brake: () => takes(3, 44, airBrake), carDoor: () => takes(4, 45, carDoor), horn: () => takes(4, 46, horn), moped: () => takes(2, 47, moped),
  scooter: () => takes(1, 48, (r) => engine(r, 58, [[120, 1, 0.018], [260, 0.6, 0.012], [720, 0.35, 0.007], [1500, 0.18, 0.004]], 0.5, 0.1)), bike: () => takes(1, 49, bike), fry: () => takes(1, 56, fry), wings: () => takes(4, 57, wings), cat: () => takes(3, 58, cat),
  bell: () => takes(1, 51, (r) => bell(r, 392, 4.4)), chime: () => takes(1, 52, (r) => bell(r, 587, 2.6)), pipe: () => takes(2, 53, pipe), steam: () => takes(2, 54, steam), cart: () => takes(2, 55, cartBells),
  china: () => takes(8, 61, china), cutlery: () => takes(6, 62, cutlery), milk: () => takes(2, 63, milk), grinder: () => takes(2, 64, grinder), paper: () => takes(6, 65, paper), till: () => takes(3, 66, till), typing: () => takes(5, 67, typing), stamp: () => takes(3, 68, stamp), balls: () => takes(8, 69, balls), gong: () => takes(2, 70, gong),
  fan: () => takes(1, 71, (r) => fan(r, 2.5, 58, 420)), fridge: () => takes(1, 72, (r) => fan(r, 0.31, 100, 210)), hall: () => takes(1, 73, (r) => fan(r, 0.16, 50, 330)), clock: () => takes(4, 74, tick), snip: () => takes(4, 75, snip), dryer: () => takes(2, 76, dryer), iron: () => takes(4, 77, iron), phone: () => takes(1, 78, phone), door: () => takes(3, 79, door), chair: () => takes(4, 80, chair),
  trio: () => trio(share === 1), radio: () => radio(share === 1),
  swell: () => takes(1, 91, swell), tap: () => takes(3, 92, tap), push: () => takes(4, 93, push),
};
GROUNDS.forEach((g, i) => { for (const s of ["sneaker", "sandal", "boot"] as const) for (const [w, n] of [["walk", 8], ["run", 7], ["land", 3]] as const) RECIPES[`${g}-${s}-${w}`] = () => takes(n, 200 + i * 20 + (s === "sandal" ? 7 : s === "boot" ? 11 : 0) + (w === "run" ? 3 : w === "land" ? 5 : 0), (r) => step(g, s, w, r)); });
export const names = () => Object.keys(RECIPES);
export const make = (name: string): Take[] => { const f = RECIPES[name]; if (!f) throw new Error(`no sound called ${name}`); return f().map(level); };
