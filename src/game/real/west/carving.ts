// What is carved into the ruins' stones: all of it invented here (a hummingbird with a flower, a lord with a headdress of feathers, waves
// that turn into steps, shells, and signs that mean nothing). Each is a function: how far the stone stands out at a point (0 to 1).
import type { Kit, RGB, V3 } from "../kit";
import { n3 } from "./stone";

type Relief = (u: number, v: number) => number;
const cl = (x: number) => Math.min(1, Math.max(0, x)), soft = (d: number, w = 0.012) => { const t = cl(0.5 - d / (2 * w)); return t * t * (3 - 2 * t); };
const disc = (x: number, y: number, r: number) => Math.hypot(x, y) - r, box = (x: number, y: number, w: number, h: number, r = 0) => { const a = Math.abs(x) - w + r, b = Math.abs(y) - h + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
const seg = (x: number, y: number, ax: number, ay: number, bx: number, by: number, r: number, r2 = r) => { const dx = bx - ax, dy = by - ay, t = cl(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - ax - dx * t, y - ay - dy * t) - r - (r2 - r) * t; };
const oval = (x: number, y: number, a: number, b: number) => (Math.hypot(x / a, y / b) - 1) * Math.min(a, b), ring = (x: number, y: number, r: number, w: number) => Math.abs(Math.hypot(x, y) - r) - w;
const max = Math.max, h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** One sign in its rounded frame: u, v from -0.5 to 0.5. */
export function glyph(u: number, v: number, seed: number): number {
  const f = box(u, v, 0.44, 0.44, 0.15); let h = 0.45 * soft(f, 0.02) + 0.3 * soft(Math.abs(f + 0.055) - 0.022, 0.012); const k = Math.floor(h1(seed) * 7), a = h1(seed + 3), m = h1(seed + 5) < 0.5 ? -1 : 1, x = u * m, y = v; let g = 0;
  if (k === 0) { g = max(soft(ring(x + 0.04, y - 0.02, 0.17, 0.035)), soft(disc(x + 0.04, y - 0.02, 0.06)), soft(seg(x, y, 0.16, -0.24, 0.26, 0.2, 0.035))); for (let i = 0; i < 3; i++) g = max(g, soft(disc(x + 0.2 - i * 0.12, y + 0.27, 0.035))); } // (an eye with its brow, three dots)
  else if (k === 1) { const w = 0.15 * Math.sin((x + 0.3) * 11); g = max(soft(Math.abs(y - 0.12 - w * 0.6) - 0.04), soft(Math.abs(y + 0.1 - w * 0.6) - 0.04), soft(disc(x - 0.2, y + 0.26, 0.045))); } // (water)
  else if (k === 2) { g = max(soft(oval(x + 0.02, y + 0.03, 0.2, 0.25)) - 0.6 * soft(disc(x + 0.02, y - 0.06, 0.05)), soft(seg(x, y, 0.14, 0.02, 0.3, -0.04, 0.05, 0.02)), soft(box(x + 0.02, y - 0.3, 0.2, 0.04, 0.02))); g -= 0.5 * soft(seg(x, y, 0.06, -0.12, 0.2, -0.14, 0.012)); } // (a face)
  else if (k === 3) { const r = Math.hypot(x, y), t = Math.atan2(y, x); g = r < 0.32 ? soft(Math.abs(((r * 14 - t) / 6.283 + 9) % 1 - 0.5) * 0.45 - 0.11, 0.03) : 0; } // (a shell, cut through)
  else if (k === 4) { for (let i = 0; i < 3; i++) g = max(g, soft(box(x, y - 0.22 + i * 0.2, 0.28 - (i === 1 ? 0.09 : 0), 0.06, 0.03))); g = max(g, soft(disc(x - 0.27, y - 0.02, 0.04)), soft(disc(x + 0.27, y - 0.02, 0.04))); } // (bars and dots)
  else if (k === 5) { for (let i = 0; i < 4; i++) { const t = i * 1.571 + 0.785; g = max(g, soft(oval((x * Math.cos(t) + y * Math.sin(t)) - 0.15, -x * Math.sin(t) + y * Math.cos(t), 0.14, 0.075))); } g = max(g, soft(disc(x, y, 0.07))) - 0.4 * soft(disc(x, y, 0.03)); } // (a flower with four petals)
  else { g = max(soft(seg(x, y, -0.24, -0.2, 0.05, 0.02, 0.06, 0.09)), soft(seg(x, y, 0.05, 0.02, 0.3, 0.1, 0.02, 0.008)), soft(oval(x + 0.1, y - 0.13, 0.17, 0.07))); } // (a small bird)
  return h + 0.55 * cl(g) * soft(f + 0.1, 0.02) + 0.06 * a;
}
/** A hummingbird before a flower: about 1.5 wide, 1 high, its middle at 0, 0. */
export function hummingbird(x: number, y: number): number {
  let h = 0; const C = Math.SQRT1_2, u = (x + 0.02) * C + (y + 0.02) * C, w = -(x + 0.02) * C + (y + 0.02) * C;
  for (let i = 0; i < 4; i++) { const a = 3.62 + i * 0.2, L = 0.40 - 0.03 * Math.abs(i - 1.5); h = max(h, (0.72 + 0.07 * i) * soft(seg(x, y, -0.13, -0.13, -0.13 + Math.cos(a) * L, -0.13 + Math.sin(a) * L, 0.022, 0.04), 0.01)); } // (the tail, four feathers)
  for (let i = 5; i >= 0; i--) { const a = 1.42 + i * 0.24, L = 0.47 - 0.035 * i; h = max(h, (0.92 - 0.07 * i) * soft(seg(x, y, -0.06, 0.05, -0.06 + Math.cos(a) * L, 0.05 + Math.sin(a) * L, 0.024, 0.046), 0.01)); } // (the wing, raised)
  h = max(h, soft(oval(u, w, 0.19, 0.105), 0.03)); h -= 0.3 * soft(Math.abs(oval(u - 0.02, w, 0.19, 0.105) + 0.045) - 0.006, 0.008) * (u > -0.1 ? 1 : 0); h = max(h, soft(disc(x - 0.17, y - 0.155, 0.098), 0.02), soft(seg(x, y, 0.24, 0.175, 0.56, 0.245, 0.026, 0.012), 0.01));
  h -= 0.6 * soft(disc(x - 0.185, y - 0.17, 0.026), 0.006) - 0.35 * soft(ring(x - 0.185, y - 0.17, 0.045, 0.01), 0.006); const fx = x - 0.66, fy = y - 0.25; for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.4; h = max(h, 0.8 * soft(oval((fx * Math.cos(a) + fy * Math.sin(a)) - 0.075, -fx * Math.sin(a) + fy * Math.cos(a), 0.075, 0.04))); } return max(h, soft(disc(fx, fy, 0.035)), 0.7 * soft(seg(x, y, 0.66, 0.2, 0.62, -0.42, 0.018)), 0.6 * soft(oval(x - 0.55, y + 0.24, 0.1, 0.035)));
}
/** A seated lord seen from the front, feathers round his head: 1 wide, 1 high, his middle at 0, 0. */
export function lord(x: number, y: number): number {
  const X = Math.abs(x), t = Math.atan2(y - 0.14, x), r = Math.hypot(x, y - 0.14); let h = t > -0.25 && t < 3.39 ? soft(r - 0.33 + 0.02 * Math.cos(t * 22), 0.02) * (0.36 + 0.24 * Math.pow(Math.abs(Math.cos(t * 5.5)), 0.6)) + 0.16 * soft(ring(x, y - 0.14, 0.2, 0.016)) : 0;
  h = max(h, 0.95 * soft(oval(x, y - 0.13, 0.095, 0.115), 0.02), 0.85 * soft(box(x, y - 0.255, 0.125, 0.03, 0.012)), 0.75 * soft(ring(X - 0.14, y - 0.1, 0.034, 0.014))); h -= 0.35 * soft(oval(X - 0.04, y - 0.15, 0.022, 0.011), 0.008) + 0.3 * soft(oval(x, y - 0.075, 0.035, 0.009), 0.007); h = max(h, soft(seg(x, y, 0, 0.155, 0, 0.115, 0.013, 0.021)) * 1.06);
  // (his body: narrow at the waist, arms bent before it, a bar with two knobs held across the chest, a belt with its hanging end, legs crossed)
  h = max(h, 0.62 * soft(box(x, y + 0.13, 0.105 + 0.10 * Math.max(0, y + 0.09), 0.13, 0.03), 0.02)); h -= 0.3 * soft(Math.abs(X - 0.125) - 0.006, 0.008) * (y < -0.02 && y > -0.2 ? 1 : 0);
  h = max(h, 0.88 * soft(seg(X, y, 0.185, -0.03, 0.195, -0.17, 0.036, 0.032), 0.012), 0.96 * soft(seg(X, y, 0.195, -0.17, 0.085, -0.115, 0.031, 0.027), 0.012), 0.8 * soft(seg(x, y, -0.25, -0.10, 0.25, -0.10, 0.017), 0.008), 1.0 * soft(disc(X - 0.275, y + 0.10, 0.04), 0.012), 1.0 * soft(oval(X - 0.075, y + 0.105, 0.032, 0.026), 0.01)); h -= 0.35 * soft(disc(X - 0.275, y + 0.10, 0.014), 0.006);
  h = max(h, 0.85 * soft(box(x, y + 0.245, 0.125, 0.018, 0.006), 0.008), 0.92 * soft(box(x, y + 0.31, 0.034, 0.075, 0.01), 0.008), 0.86 * soft(seg(X, y, 0.07, -0.30, 0.25, -0.345, 0.05, 0.052), 0.016), 0.72 * soft(seg(X, y, 0.25, -0.35, 0.07, -0.405, 0.04, 0.034), 0.014), 0.95 * soft(ring(X - 0.115, y + 0.40, 0.03, 0.008), 0.006)); h -= 0.28 * soft(Math.abs(y + 0.372 - 0.1 * (X - 0.16)) - 0.004, 0.006) * (X < 0.28 && X > 0.05 ? 1 : 0);
  for (let i = -3; i <= 3; i++) h = max(h, 0.9 * soft(disc(x - i * 0.034, y + 0.0 + 0.0055 * i * i, 0.0155), 0.006)); h = max(h, 0.95 * soft(disc(x, y + 0.045, 0.026), 0.008)); return max(h, 0.5 * soft(box(x, y + 0.47, 0.42, 0.03, 0.01)));
}
/** Waves that climb a stair, one after the other along x (each 1 wide), 0 to 1 high. */
export function waves(x: number, y: number): number {
  const u = x - Math.floor(x), q = Math.floor(cl(u / 0.55) * 4) / 4, st = u < 0.55 && y < 0.14 + q * 0.62 ? 1 : 0, cx = u - 0.72, cy = y - 0.52, r = Math.hypot(cx, cy), t = Math.atan2(cy, cx); let h = st * 0.8; h = max(h, r < 0.3 ? 0.8 * soft(Math.abs(((r * 15 + t) / 6.283 + 9) % 1 - 0.5) * 0.4 - 0.1, 0.03) : 0, 0.8 * soft(box(u - 0.72, y - 0.09, 0.28, 0.06))); return max(h, y < 0.02 || y > 0.985 ? 0.9 : 0);
}
/** A row of signs, `n` in a row, one row for each metre of `v`: u from 0 to n. */
export const signs = (seed: number): Relief => (u, v) => { const i = Math.floor(u), j = Math.floor(v); return glyph(u - i - 0.5, v - j - 0.5, seed + i * 13 + j * 57); };

/** Cuts a relief into a panel: `w` by `h` metres in cells of `cell`, `deep` at the most; `at(u, v, out)`: where that is (u from the left, v from below, m). Worn: rain and hands have rounded it, a corner has come off. */
export function carve(k: Kit, w: number, h: number, cell: number, deep: number, f: Relief, at: (u: number, v: number, out: number) => V3, o: { seed: number; tint?: RGB; red?: number; blue?: number; lm?: number; worn?: number; tone?: number }) {
  const nx = Math.ceil(w / cell), ny = Math.ceil(h / cell), H: number[] = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = (w * i) / nx, v = (h * j) / ny; let a = 0; for (const [p, q] of [[0, 0], [0.33, 0.33], [-0.33, 0.33], [0.33, -0.33], [-0.33, -0.33]]) a += f(u + p * cell, v + q * cell) / 5; const g = n3(u * 1.9 + o.seed, v * 1.9, o.seed * 0.31), y = o.worn ?? 0.5, gone = cl((g - (1 - y * 0.55)) * 7); H.push(a * (1 - 0.75 * gone) * (1 - 0.3 * y * n3(u * 5 + o.seed, v * 5, 2)) - gone * 0.35); }
  const P: V3[][] = [], cols: number[] = [], uvs: number[] = [], T = o.tone ?? 1; for (let j = 0; j <= ny; j++) { const row: V3[] = []; for (let i = 0; i <= nx; i++) { const u = (w * i) / nx, v = (h * j) / ny, a = H[j * (nx + 1) + i], rim = i === 0 || j === 0 || i === nx || j === ny; row.push(at(u, v, rim ? -0.05 : deep * a + (n3(u * 9 + o.seed, v * 9, 3) - 0.5) * 0.012)); let s = 0, c = 0; for (const [p, q] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const x = i + p, y = j + q; if (x < 0 || y < 0 || x > nx || y > ny) continue; s += H[y * (nx + 1) + x]; c++; } const hollow = cl((s / c - a) * 1.8), t = T * (0.62 + 0.5 * cl(a) - 0.62 * hollow) * (rim ? 0.55 : 1), n = n3(u * 2.3 + o.seed * 1.7, v * 2.6, 9), red = cl((n - (1 - (o.red ?? 0) * 0.62)) * 6) * (a < 0.35 ? 1 : 0.45), bl = cl((n3(u * 2.9 + 40, v * 3.1, o.seed) - (1 - (o.blue ?? 0) * 0.62)) * 6) * (a > 0.3 ? 1 : 0.3); let c3: RGB = [t, t * 0.98, t * 0.94]; c3 = [c3[0] * (1 + red * 0.0), c3[1] * (1 - red * 0.6), c3[2] * (1 - red * 0.72)]; c3 = [c3[0] * (1 - bl * 0.62), c3[1] * (1 - bl * 0.12), c3[2] * (1 + bl * 0.12)]; cols.push(...c3); uvs.push(u + o.seed, v + o.seed * 0.7); } P.push(row); }
  k.grid("w-carved", P, { tint: o.tint, cols, uvs, lm: o.lm ?? 22 });
}
