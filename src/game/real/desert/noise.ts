// Smooth random numbers over the land, the same every time (the desert is one place, not a new one each run).
import { rng } from "../kit";
const N = 256, T = (() => { const r = rng(4711), t = new Float32Array(N * N); for (let i = 0; i < t.length; i++) t[i] = r(); return t; })();
/** 0 to 1, changing over about one unit */
export function vn(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i & 255, b = (i + 1) & 255, c = (j & 255) << 8, d = ((j + 1) & 255) << 8;
  const p = T[a + c], q = T[b + c], r = T[a + d], s = T[b + d]; return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
}
export function fbm(x: number, y: number, n: number): number { let s = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { s += a * vn(x + i * 17.3, y + i * 5.9); t += a; a *= 0.5; x *= 2.03; y *= 2.03; } return s / t; }
/** sharp crests, 0 to 1 */
export function ridge(x: number, y: number, n: number): number { let s = 0, a = 0.5, t = 0, w = 1; for (let i = 0; i < n; i++) { let q = 1 - Math.abs(vn(x + i * 11.7, y + i * 7.1) * 2 - 1); q *= q; s += a * q * w; t += a; w = Math.min(1, q * 1.6); a *= 0.5; x *= 2.07; y *= 2.07; } return s / t; }
export const ss = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** a number of its own for each whole number */
export const own = (i: number, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
