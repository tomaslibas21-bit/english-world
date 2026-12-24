// Where bicycles, scooters and the bread man's tricycle go: along the right-hand edge of the town's streets, round what is parked there, slower in
// bends and over the topes. A way is a row of points half a metre apart, with how fast one may go at each.
import { STANDING, rise } from "../far/plan";
import { SIZES } from "../taxi";
import { groundY, onRoad } from "../town/ground";
import { PARKED } from "../town/plan";

type P2 = [number, number];
export interface Parked { x: number; z: number; rot: number; model: string }
export interface Way { x: Float32Array; z: Float32Array; /** as fast as one may go there */ v: Float32Array; /** how it bends, to the left more than 0 (1 / m) */ k: Float32Array; n: number; step: number; round: boolean; len: number }
const TOPES = [12, 46];
/** the hump across avenida Juárez */
const tope = (x: number, z: number) => { if (z < -12.6 || z > -3.4) return 0; for (const t of TOPES) { const d = Math.abs(x - t); if (d < 0.55) return d < 0.3 ? 0.075 - 0.02 * (d / 0.3) ** 2 : 0.055 * (0.55 - d) / 0.25; } return 0; };
/** how high the street is */
export const streetY = (x: number, z: number) => (x > 182 || x < (z < 60 ? -146 : -190) ? rise(x, z) + 0.008 : groundY(x, z)) + tope(x, z);

/** Round corners (`r` metres before and after each), points half a metre apart, pushed to the left past parked cars. `half`: half as wide as whoever goes there. */
export function way(corners: P2[], r: number, round: boolean, half: number, fast: number, parked: Parked[]): Way {
  const n0 = corners.length, raw: P2[] = [], u = (a: P2, b: P2): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  corners.forEach((c, i) => { if (!round && (i === 0 || i === n0 - 1)) { raw.push(c); return; } const a = corners[(i + n0 - 1) % n0], b = corners[(i + 1) % n0], p = u(c, a), q = u(c, b), R = Math.min(r, Math.hypot(a[0] - c[0], a[1] - c[1]) * 0.45, Math.hypot(b[0] - c[0], b[1] - c[1]) * 0.45), A: P2 = [c[0] + p[0] * R, c[1] + p[1] * R], B: P2 = [c[0] + q[0] * R, c[1] + q[1] * R]; if (p[0] * q[0] + p[1] * q[1] < -0.995) { raw.push(c); return; } for (let j = 0; j <= 10; j++) { const t = j / 10, k = 1 - t, w = 0.80; /* (nearly a circle) */ const e = k * k + 2 * k * t * w + t * t; raw.push([(k * k * A[0] + 2 * k * t * w * c[0] + t * t * B[0]) / e, (k * k * A[1] + 2 * k * t * w * c[1] + t * t * B[1]) / e]); } });
  if (round) raw.push(raw[0]); const S = [0]; for (let i = 1; i < raw.length; i++) S.push(S[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); const len = S[S.length - 1], n = Math.round(len / 0.5), step = len / n, N = round ? n : n + 1, X = new Float32Array(N), Z = new Float32Array(N), D = new Float32Array(N); let j = 1; for (let i = 0; i < N; i++) { const s = i * step; while (j < S.length - 1 && S[j] < s) j++; const t = (s - S[j - 1]) / (S[j] - S[j - 1] || 1); X[i] = raw[j - 1][0] + (raw[j][0] - raw[j - 1][0]) * t; Z[i] = raw[j - 1][1] + (raw[j][1] - raw[j - 1][1]) * t; }
  const at = (i: number) => (round ? ((i % N) + N) % N : Math.min(N - 1, Math.max(0, i))), dir = (i: number): P2 => u([X[at(i - 1)], Z[at(i - 1)]], [X[at(i + 1)], Z[at(i + 1)]]), sx = X.slice(), sz = Z.slice(), dirs = Array.from({ length: N }, (_, i) => dir(i));
  // ---- parked cars: how far to the left one has to be beside each, spread out before and after it
  for (const c of parked) { const b = SIZES[c.model] ?? SIZES.suv, cs = Math.abs(Math.cos(c.rot)), sn = Math.abs(Math.sin(c.rot)); for (let i = 0; i < N; i++) { const dx = c.x - sx[i], dz = c.z - sz[i]; if (Math.abs(dx) > 7 || Math.abs(dz) > 7) continue; const [ux, uz] = dirs[i], f = dx * ux + dz * uz, right = -dx * uz + dz * ux, a = Math.abs(ux) * cs + Math.abs(uz) * sn, L = b.A * a + b.B * (1 - a), W = b.B * a + b.A * (1 - a); if (Math.abs(f) > L + 0.6 || right < -W || right > W + 2) continue; const need = W + half + 0.55 - right; if (need <= 0) continue; for (let q = -18; q <= 18; q++) { const t = 1 - Math.abs(q) / 18, e = at(i + q); D[e] = Math.max(D[e], need * t * t * (3 - 2 * t)); } } }
  // ---- corners: wide enough that no wheel runs over the kerb
  { const more = new Float32Array(N); for (let i = 0; i < N; i++) { if (sx[i] < -140 || sx[i] > 170) continue; const [ux, uz] = dirs[i]; let q = D[i]; while (q < D[i] + 1.8 && !onRoad(sx[i] + uz * (q - half - 0.42), sz[i] - ux * (q - half - 0.42))) q += 0.05; more[i] = q - D[i]; } for (let i = 0; i < N; i++) if (more[i] > 0) for (let q = -14; q <= 14; q++) { const t = 1 - Math.abs(q) / 15, e = at(i + q); if (more[e] <= 0 || q === 0) D[e] = Math.max(D[e], more[i] * t * t * (3 - 2 * t)); } }
  for (let i = 0; i < N; i++) { X[i] = sx[i] + dirs[i][1] * D[i]; Z[i] = sz[i] - dirs[i][0] * D[i]; }
  // ---- smoothed, then how it bends and how fast that lets one go
  for (let k = 0; k < 6; k++) { const a = X.slice(), b = Z.slice(); for (let i = 0; i < N; i++) { X[i] = a[i] * 0.5 + (a[at(i - 1)] + a[at(i + 1)]) * 0.25; Z[i] = b[i] * 0.5 + (b[at(i - 1)] + b[at(i + 1)]) * 0.25; } }
  const K = new Float32Array(N), V = new Float32Array(N); for (let i = 0; i < N; i++) { const p = dir(i - 1), q = dir(i + 1); K[i] = -(p[0] * q[1] - p[1] * q[0]) / (2 * step); } for (let k = 0; k < 4; k++) { const a = K.slice(); for (let i = 0; i < N; i++) K[i] = a[i] * 0.5 + (a[at(i - 1)] + a[at(i + 1)]) * 0.25; }
  for (let i = 0; i < N; i++) { V[i] = Math.min(fast * (X[i] > 188 || X[i] < -160 ? 1.7 : 1), Math.sqrt(2.1 / Math.max(0.004, Math.abs(K[i])))); if (Z[i] > -12.8 && Z[i] < -3.2) for (const t of TOPES) if (Math.abs(X[i] - t) < 2.2) V[i] = Math.min(V[i], fast > 6 ? 3 : 1.8); } // (and they brake in time)
  for (let k = 0; k < 2; k++) for (let i = N - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[at(i + 1)] ** 2 + 2 * 1.3 * step)); if (round) for (let i = N - 1; i >= N - 60 && i > 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[at(i + 1)] ** 2 + 2 * 1.3 * step));
  return { x: X, z: Z, v: V, k: K, n: N, step, round, len: round ? len : len - step };
}
/** everything that stands at the streets' edges */
export const standing = (): Parked[] => [...PARKED.map(([model, x, z, rot]) => ({ model, x, z, rot })), ...STANDING.map(([model, , x, z, rot]) => ({ model, x, z, rot })), { model: "taxi", x: 120.6, z: -4.35, rot: 0 }, { model: "taxi", x: 114, z: -4.4, rot: 0 }, { model: "bus", x: 31, z: 41.3, rot: 0 }, { model: "bus", x: 57.5, z: 41.3, rot: 0 }];
/** a place on the way, `s` metres along it */
export function on(w: Way, s: number, out: { x: number; z: number; v: number; k: number }) { let f = s / w.step; if (w.round) f = ((f % w.n) + w.n) % w.n; else f = Math.min(w.n - 1.001, Math.max(0, f)); const i = Math.floor(f), j = w.round ? (i + 1) % w.n : i + 1, t = f - i; out.x = w.x[i] + (w.x[j] - w.x[i]) * t; out.z = w.z[i] + (w.z[j] - w.z[i]) * t; out.v = w.v[i]; out.k = w.k[i] + (w.k[j] - w.k[i]) * t; return out; }
