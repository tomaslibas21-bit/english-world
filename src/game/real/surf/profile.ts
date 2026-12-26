// The shape of a breaking wave, cut across: drawn here by hand for a wave 1.5 m high, from the soft swell far out
// (phase -1) over the steep face (0), the lip that pitches (0.2 to 0.6) and lands (0.7) to the white water that rolls on
// (1 to 2). Along the crest the phase goes by how far the curl has come, so one picture holds all of it at once.
// The same table serves the water's shader (as a texture) and the code that puts the board on the water.
import { atOnce, bits } from "../turns";
type P2 = [number, number];

/** How many points across, and how many phases, the table has; which phases they stand for. */
export const ROWS = 48, P0 = -1, P1 = 2;
/** The wave's height in the drawings below (m). */
export const DRAWN = 1.5;
export interface Profile {
  cols: number;
  /** For each phase and point: how far shoreward of the crest line (m), how high (1 = the wave's height), the way along
   *  the surface as the water runs (m), how much water is behind (m). */
  a: Float32Array;
  /** Sunlight that gets there (0 to 1), open sky (0 to 1), how much of the lip this is (1 its tip), 1 = the back. */
  b: Float32Array;
  /** The points that are the lip's tip and the top of the crest. */
  tip: number; crest: number;
}

// Each drawing goes from the flat water in front, up the face, under the lip to its tip (two points), over it to the crest and down the back.
const KEYS: [number, P2[]][] = [
  [-1.0, [[6.0, 0], [4.7, 0.03], [3.5, 0.15], [2.55, 0.4], [1.8, 0.7], [1.2, 0.99], [0.78, 1.2], [0.46, 1.36], [0.24, 1.44], [0.2, 1.45], [0.08, 1.48], [-0.12, 1.5], [-0.5, 1.48], [-1.4, 1.25], [-2.8, 0.75], [-4.4, 0.3], [-6.5, 0]]],
  [-0.45, [[6.0, 0], [4.2, -0.03], [2.9, 0.03], [2.0, 0.2], [1.38, 0.49], [0.93, 0.84], [0.63, 1.12], [0.43, 1.32], [0.29, 1.43], [0.26, 1.45], [0.14, 1.49], [-0.08, 1.51], [-0.5, 1.46], [-1.4, 1.2], [-2.8, 0.72], [-4.4, 0.29], [-6.5, 0]]],
  [0.0, [[6.0, 0], [3.7, -0.06], [2.35, -0.03], [1.55, 0.12], [1.02, 0.4], [0.69, 0.77], [0.51, 1.07], [0.43, 1.29], [0.41, 1.42], [0.39, 1.46], [0.24, 1.52], [-0.04, 1.51], [-0.6, 1.4], [-1.5, 1.12], [-2.9, 0.68], [-4.4, 0.28], [-6.5, 0]]],
  [0.18, [[6.0, 0], [3.6, -0.07], [2.25, -0.05], [1.45, 0.09], [0.92, 0.36], [0.61, 0.74], [0.5, 1.05], [0.53, 1.26], [0.74, 1.33], [0.75, 1.385], [0.52, 1.5], [0.12, 1.54], [-0.5, 1.42], [-1.5, 1.12], [-2.9, 0.68], [-4.4, 0.28], [-6.5, 0]]],
  [0.34, [[6.0, 0], [3.6, -0.08], [2.2, -0.06], [1.4, 0.07], [0.87, 0.34], [0.56, 0.72], [0.5, 1.04], [0.66, 1.25], [1.1, 1.06], [1.14, 1.1], [0.88, 1.39], [0.3, 1.55], [-0.45, 1.43], [-1.5, 1.12], [-2.9, 0.67], [-4.4, 0.28], [-6.5, 0]]],
  [0.48, [[6.0, 0], [3.6, -0.08], [2.2, -0.07], [1.4, 0.05], [0.86, 0.31], [0.55, 0.68], [0.5, 1.02], [0.76, 1.22], [1.46, 0.6], [1.51, 0.63], [1.21, 1.18], [0.44, 1.54], [-0.4, 1.42], [-1.5, 1.1], [-2.9, 0.66], [-4.4, 0.28], [-6.5, 0]]],
  [0.6, [[6.0, 0], [3.7, -0.07], [2.4, -0.07], [1.5, 0.03], [0.9, 0.28], [0.58, 0.63], [0.52, 0.97], [0.8, 1.17], [1.78, 0.03], [1.84, 0.05], [1.5, 0.93], [0.58, 1.49], [-0.35, 1.38], [-1.5, 1.06], [-2.9, 0.64], [-4.4, 0.27], [-6.5, 0]]],
  [0.74, [[6.0, 0], [4.0, -0.04], [3.0, -0.03], [2.5, 0.02], [2.1, 0.1], [1.75, 0.25], [1.5, 0.5], [1.45, 0.75], [1.75, 0.66], [1.8, 0.7], [1.55, 1.04], [0.72, 1.38], [-0.3, 1.31], [-1.45, 1.01], [-2.9, 0.62], [-4.4, 0.27], [-6.5, 0]]],
  [0.95, [[6.0, 0], [4.2, -0.01], [3.3, 0.0], [2.98, 0.06], [2.76, 0.22], [2.58, 0.42], [2.4, 0.62], [2.2, 0.79], [2.0, 0.9], [1.96, 0.92], [1.6, 1.05], [0.85, 1.17], [-0.25, 1.14], [-1.4, 0.93], [-2.9, 0.6], [-4.4, 0.27], [-6.5, 0]]],
  [1.35, [[6.2, 0], [4.6, 0.0], [3.75, 0.01], [3.45, 0.06], [3.24, 0.18], [3.05, 0.34], [2.86, 0.5], [2.64, 0.64], [2.42, 0.74], [2.36, 0.76], [1.9, 0.88], [1.0, 0.99], [-0.2, 0.96], [-1.4, 0.8], [-2.9, 0.52], [-4.5, 0.24], [-6.5, 0]]],
  [2.0, [[6.4, 0], [4.9, 0.0], [4.1, 0.01], [3.75, 0.05], [3.5, 0.14], [3.28, 0.26], [3.05, 0.38], [2.78, 0.49], [2.5, 0.57], [2.42, 0.59], [1.9, 0.68], [0.95, 0.76], [-0.2, 0.74], [-1.4, 0.63], [-2.9, 0.42], [-4.6, 0.2], [-6.5, 0]]],
];
const TIP = 9, TOP = 11;

/** A smooth curve through the points (centripetal: no loops where they are close). */
function through(p: P2[], n: number): P2[] {
  const out: P2[] = [], at = (i: number): P2 => (i < 0 ? [2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1]] : i >= p.length ? [2 * p[p.length - 1][0] - p[p.length - 2][0], 2 * p[p.length - 1][1] - p[p.length - 2][1]] : p[i]);
  for (let i = 0; i < p.length - 1; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = (u: P2, v: P2) => Math.max(1e-3, Math.sqrt(Math.hypot(u[0] - v[0], u[1] - v[1]))), t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d);
    for (let j = 0; j < n; j++) {
      const t = t1 + ((t2 - t1) * j) / n, mix = (u: P2, v: P2, x: number, y: number): P2 => { const f = (t - x) / (y - x); return [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f]; };
      const A = mix(a, b, 0, t1), B = mix(b, c, t1, t2), C = mix(c, d, t2, t3); out.push(mix(mix(A, B, 0, t2), mix(B, C, t1, t3), t1, t2));
    }
  }
  out.push(p[p.length - 1]); return out;
}
/** `n + 1` points along a stretch of curve, closer together where `dense` says so. */
function spread(c: P2[], n: number, dense: (q: number, y: number, f: number) => number): P2[] {
  const w = [0]; for (let i = 1; i < c.length; i++) w.push(w[i - 1] + (Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]) + 1e-5) * dense(c[i][0], c[i][1], i / c.length));
  const out: P2[] = [], L = w[w.length - 1]; for (let k = 0, i = 1; k <= n; k++) { const x = (L * k) / n; while (i < c.length - 1 && w[i] < x) i++; const f = Math.min(1, Math.max(0, (x - w[i - 1]) / (w[i] - w[i - 1] || 1))); out.push([c[i - 1][0] + (c[i][0] - c[i - 1][0]) * f, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * f]); } return out;
}
function drawing(ph: number): P2[] {
  let i = 1; while (i < KEYS.length - 1 && KEYS[i][0] < ph) i++; const f = Math.min(1, Math.max(0, (ph - KEYS[i - 1][0]) / (KEYS[i][0] - KEYS[i - 1][0]))), at = (j: number) => KEYS[Math.min(KEYS.length - 1, Math.max(0, j))][1], a = at(i - 2), b = at(i - 1), c = at(i), d = at(i + 1);
  // (gently curved in time as well)
  return b.map((_, k) => [0, 1].map((e) => 0.5 * (2 * b[k][e] + (c[k][e] - a[k][e]) * f + (2 * a[k][e] - 5 * b[k][e] + 4 * c[k][e] - d[k][e]) * f * f + (3 * b[k][e] - a[k][e] - 3 * c[k][e] + d[k][e]) * f * f * f) * 0.6 + (b[k][e] + (c[k][e] - b[k][e]) * f) * 0.4) as P2);
}
/** Which phase a row of the table stands for. */
export const phaseOf = (row: number) => P0 + ((P1 - P0) * row) / (ROWS - 1);

/** The table: `front`, `lip`, `back` points for the face with the lip's underside, the lip's top, and the back. */
/** The same numbers for every sheet of water (the bay, the surf lesson): worked out once. */
const known = new Map<string, Profile>();
export function makeProfile(front: number, lip: number, back: number): Profile { const k = `${front} ${lip} ${back}`; let p = known.get(k); if (!p) known.set(k, (p = atOnce(profile(front, lip, back)))); return p; }
/** The same beforehand, bit by bit: it takes a tenth of a second. */
export async function readyProfile(front: number, lip: number, back: number): Promise<void> { const k = `${front} ${lip} ${back}`; if (known.has(k)) return; const p = await bits(profile(front, lip, back)); if (!known.has(k)) known.set(k, p); }
function* profile(front: number, lip: number, back: number): Generator<void, Profile> {
  const cols = front + 1 + lip + 1 + back, a = new Float32Array(ROWS * cols * 4), b = new Float32Array(ROWS * cols * 4), tip = front, crest = front + 1 + lip;
  // (the sun, seen across the wave: from the beach, a good 45° up)
  const row = new Float32Array(cols);
  const sun: P2 = [0.5 / 0.7507, 0.56 / 0.7507];
  for (let r = 0; r < ROWS; r++) {
    yield; const d = drawing(phaseOf(r)), F = spread(through(d.slice(0, TIP), 10), front, (q) => (q > 4 ? 0.35 : q > 3 ? 0.6 : 1)), C = spread(through(d.slice(TIP - 1, TOP + 2), 10).slice(10, 10 * (TOP - TIP + 1) + 1), lip, () => 1), D = spread(through(d.slice(TOP - 1), 10).slice(10), back, (q) => (q > -1.5 ? 1 : 0.45));
    const all = [...F, ...C, ...D.slice(1)]; void 0;
    const hits = (o: P2, v: P2, skip: number) => { const L: number[] = []; for (let i = 1; i < all.length; i++) { if (Math.abs(i - skip) < 2 || Math.abs(i - 1 - skip) < 2) continue; const p = all[i - 1], e: P2 = [all[i][0] - p[0], all[i][1] - p[1]], det = v[0] * -e[1] + v[1] * e[0]; if (Math.abs(det) < 1e-9) continue; const x = p[0] - o[0], y = p[1] - o[1], t = (x * -e[1] + y * e[0]) / det, u = (v[0] * y - v[1] * x) / det; if (t > 0.004 && u >= 0 && u < 1) L.push(t); } return L.sort((m, n) => m - n); };
    let s = 0; const arc = all.map((p, i) => (i ? (s += Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1])) : 0)), tipT = 6 - arc[tip];
    all.forEach((p, i) => {
      const o = (r * cols + i) * 4, g = all[Math.max(0, i - 1)], h = all[Math.min(all.length - 1, i + 1)], l = Math.hypot(h[0] - g[0], h[1] - g[1]) || 1, n: P2 = [(h[1] - g[1]) / l, -(h[0] - g[0]) / l]; // (out of the water)
      // Measure the front along its curve. Join it to the back at the crest so a
      // streak running up the lip never jumps across the last triangle.
      const isBack = i >= crest;
      const across = (arc[i] - arc[tip]) / Math.max(1e-6, arc[crest] - arc[tip]);
      const flow = i <= tip ? 6 - arc[i] : isBack ? p[0] : tipT + (all[crest][0] - tipT) * across;
      const from: P2 = [p[0] + n[0] * 0.004, p[1] + n[1] * 0.004], up = hits(from, sun, i); let lit = 1; for (let k = 0; k + 1 < up.length; k += 2) lit *= Math.exp(-(up[k + 1] - up[k]) * 2.6) * 0.8; if (n[0] * sun[0] + n[1] * sun[1] < -0.35) lit *= 0.35;
      let open = 0, all2 = 0; for (let k = 0; k < 13; k++) { const an = (Math.PI * (k + 0.5)) / 13, v: P2 = [Math.cos(an), Math.sin(an)], c = n[0] * v[0] + n[1] * v[1]; if (c <= 0) continue; all2 += c; if (!hits(from, v, i).length) open += c; } let full = 0; for (let k = 0; k < 26; k++) { const an = (Math.PI * (k + 0.5)) / 13; full += Math.max(0, n[0] * Math.cos(an) + n[1] * Math.sin(an)); } void all2;
      const into = hits([p[0] - n[0] * 0.004, p[1] - n[1] * 0.004], i <= tip && phaseOf(r) < 0.75 ? unit([-0.92, -0.12 - n[1] * 0.25]) : [-n[0], -n[1]], i), deep = into.length ? into[0] : 6;
      a.set([p[0], p[1] / DRAWN, flow, Math.min(6, deep)], o); b.set([lit, open / (full || 1), i <= tip ? Math.pow(i / tip, 6) : i < crest ? 1 - (i - tip - 1) / lip : 0, isBack ? 1 : 0], o);
    });
    // Soften the shadow across the lip. A single missed ray used to light a whole triangle.
    // Keep the positions and the distance along the curve exactly as the board reads them.
    const start = r * cols * 4;
    for (const [table, channel] of [[a, 3], [b, 0], [b, 1], [b, 3]] as const) {
      for (let i = 0; i < cols; i++) row[i] = table[start + i * 4 + channel];
      for (let i = 1; i < cols - 1; i++) {
        table[start + i * 4 + channel] = .25 * (row[i - 1] + row[i + 1]) + .5 * row[i];
      }
    }
  }
  return { cols, a, b, tip, crest };
}
const unit = (v: P2): P2 => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };

/** Height (1 = the wave's) and slope (per metre shoreward) of the face `q` m in front of the crest: where a board lies. */
export function faceAt(T: Profile, ph: number, q: number): { y: number; slope: number; /** the way along the surface there, as in the table */ flow: number } {
  const x = Math.min(ROWS - 1.001, Math.max(0, ((ph - P0) / (P1 - P0)) * (ROWS - 1))), r = Math.floor(x), f = x - r, at = (i: number, c: number) => T.a[(r * T.cols + i) * 4 + c] * (1 - f) + T.a[((r + 1) * T.cols + i) * 4 + c] * f;
  // from the flat water up the face to where it starts to hang over, else down the back
  let lo = 0; if (q >= at(0, 0)) return { y: 0, slope: 0, flow: q };
  if (q > 0.45) { for (let i = 1; i <= T.tip; i++) { const b = at(i, 0); if (b <= q) { const a = at(i - 1, 0), k = (a - q) / (a - b || 1), ya = at(i - 1, 1), yb = at(i, 1); return { y: ya + (yb - ya) * k, slope: (yb - ya) / (b - a || -1), flow: at(i - 1, 2) + (at(i, 2) - at(i - 1, 2)) * k }; } lo = i; } }
  for (let i = T.crest; i < T.cols; i++) { const b = at(i, 0); if (b <= q) { const a = at(i - 1, 0), k = Math.min(1, Math.max(0, (a - q) / (a - b || 1))), ya = at(i - 1, 1), yb = at(i, 1); return { y: ya + (yb - ya) * k, slope: (yb - ya) / (b - a || -1), flow: at(i - 1, 2) + (at(i, 2) - at(i - 1, 2)) * k }; } }
  void lo; return { y: 0, slope: 0, flow: q };
}
