// Granite shoulders and loose boulders. The sea reads the same stones for its foam.
import { rng, type Kit, type RGB, type V3 } from "@/game/real/kit";
import { MORE, type Def } from "@/game/real/more";

type P = [number, number];
/** The middle of the tower, and how high the sea lies. */
export const FARO: P = [104, -88], SEA = -0.125;
export interface Stone { /** its middle, seen from the tower */ x: number; z: number; /** its middle's height; how far it goes down and up from there */ y: number; lo: number; hi: number; /** half its width and depth */ a: number; b: number; turn: number; /** how it is tipped (radians) */ tip: P; seed: number; /** how many sides */ n: number; /** about how large its fields are (m) */ cell: number; /** how much is knocked off (1) */ chop?: number; /** one sees it from below */ under?: boolean; /** how level its top is */ flat?: number }

const h3 = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 269.5 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise in space, 0 to 1. */
export const n3 = (x: number, y: number, z: number) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), m = (a: number, b: number, t: number) => a + (b - a) * t, q = (a: number, b: number) => m(h3(i, j + a, k + b), h3(i + 1, j + a, k + b), u); return m(m(q(0, 0), q(1, 0), v), m(q(0, 1), q(1, 1), v), w); };

/** The island's edge as the game walks on it (world/rides.ts), from the tower, and how high its ground is. */
export const ISLE: P[] = [[-13, -2], [-11, -7], [-6, -10], [3, -10.5], [10, -8.5], [14, -4.5], [15, 0], [12, 4.5], [7, 6.6], [0, 7], [-7, 6.5], [-11, 4.6], [-13, 1.5]], ISLE_Y = 0.72, /** The tower was drawn for a rock: on the island it stands so much lower, on the level ground. */ TOWER_DOWN = ISLE_Y - 1.72;
/** Whether a place in the town lies on the island (or so far inside its edge). */
export const onIsle = (x: number, z: number, by = 0): boolean => { const X = x - FARO[0], Z = z - FARO[1]; for (let i = 0; i < ISLE.length; i++) { const [a, b] = ISLE[i], [c, d] = ISLE[(i + 1) % ISLE.length], l = Math.hypot(c - a, d - b); if (((c - a) * (Z - b) - (d - b) * (X - a)) / l < by) return false; } return true; };
/** The jetty: x from, z from, x to, z to, how high its boards are. */
export const JETTY = [85, -85.05, 95, -81.25, 0.78] as const;

/** All loose stones, always the same ones: what has come off the ledge (`ledge`) and lies round its foot, and a few on its rim. */
export const STONES: Stone[] = (() => {
  const r = rng(4711), L: Stone[] = [], put = (x: number, z: number, y: number, a: number, b: number, h: number, o: Partial<Stone> = {}) => L.push({ x, z, y, lo: -h, hi: h, a, b, turn: r() * 6.283, tip: [0, 0], seed: L.length + 1, n: 7, cell: 0.42, ...o });
  /** a place on the edge, `t` of the way round it, and which way is out */
  const T = ISLE.map((p, i) => { const q = ISLE[(i + 1) % ISLE.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), all = T.reduce((a, b) => a + b, 0);
  const rim = (t: number): { x: number; z: number; nx: number; nz: number } => { let s = t * all, i = 0; while (s > T[i]) s -= T[i++]; const p = ISLE[i], q = ISLE[(i + 1) % ISLE.length], u = s / T[i], dx = (q[0] - p[0]) / T[i], dz = (q[1] - p[1]) / T[i]; return { x: p[0] + (q[0] - p[0]) * u, z: p[1] + (q[1] - p[1]) * u, nx: dz, nz: -dx }; };
  /** not where boats come to the jetty */
  const quay = (x: number, z: number) => x < -8 && z > 1.6 && z < 8;
  // blocks as large as a car or a table, slid down and tipped over
  for (let i = 0; i < 31; i++) { const p = rim((i + 0.5 + (r() - 0.5) * 0.7) / 31), out = 0.75 + r() * 1.5, x = p.x + p.nx * out, z = p.z + p.nz * out, a = 0.75 + r() * 0.85, b = 0.7 + r() * 0.65, h = 0.42 + r() * 0.42; if (quay(x, z)) continue; put(x, z, -0.28 + r() * 0.42 - out * 0.12, a, b, h, { tip: [(r() - 0.5) * 0.7, (r() - 0.5) * 0.7], cell: 0.38, chop: 1.2, n: 6 + Math.floor(r() * 3) }); }
  // smaller ones that lie where the water threw them
  for (let i = 0, k = 0; i < 300 && k < 58; i++) { const p = rim(r()), out = 0.7 + r() * 2.5, x = p.x + p.nx * out, z = p.z + p.nz * out, q = 0.16 + Math.pow(r(), 2) * 0.46, h = Math.max(0.3, q * (0.5 + r() * 0.35)); if (quay(x, z)) continue; put(x, z, SEA + h * (r() * 0.9 - 0.45) - out * 0.05, q * (0.9 + r() * 0.5), q, h, { tip: [(r() - 0.5) * 0.8, (r() - 0.5) * 0.8], n: 5 + Math.floor(r() * 2), cell: 0.3 }); k++; }
  // a few up on the rim, beside the ways
  for (const [x, z, q] of [[-9.9, -5.4, 0.42], [-9.2, -6.3, 0.27], [-1.6, -8.9, 0.36], [6.1, -8.4, 0.44], [6.9, -8.7, 0.24], [12.4, -4.0, 0.38], [13.1, -2.6, 0.3], [12.3, 2.7, 0.36], [4.6, 5.9, 0.33], [-4.6, 5.6, 0.41], [-5.3, 5.9, 0.22]]) put(x, z, ISLE_Y + q * 0.28, q * 1.3, q, q * 0.55, { tip: [(r() - 0.5) * 0.4, (r() - 0.5) * 0.4], n: 6, cell: 0.28, chop: 1.2 });
  return L;
})();

/** The ledge the island is: rows go round it from below the water up its steps, over the lip and a little way in, where the turf begins. Inside its edge it is level, for whoever walks there. */
export const TURF_IN = 1.15;
function ledge(): { rows: V3[][]; cols: number[] } {
  const at: { x: number; z: number; nx: number; nz: number }[] = []; ISLE.forEach((p, i) => { const q = ISLE[(i + 1) % ISLE.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.round(l / 0.4), a = ISLE[(i + ISLE.length - 1) % ISLE.length], b = ISLE[(i + 2) % ISLE.length], n = (u: P, v: P): P => { const k = Math.hypot(v[0] - u[0], v[1] - u[1]); return [(v[1] - u[1]) / k, -(v[0] - u[0]) / k]; }, n0 = n(a, p), n1 = n(p, q), n2 = n(q, b); for (let j = 0; j < m; j++) { const t = j / m, w = Math.min(1, t * 3) , v = Math.max(0, t * 3 - 2), X = (n0[0] + n1[0]) / 2 * (1 - w) + n1[0] * w * (1 - v) + (n1[0] + n2[0]) / 2 * v * w, Z = (n0[1] + n1[1]) / 2 * (1 - w) + n1[1] * w * (1 - v) + (n1[1] + n2[1]) / 2 * v * w, k = Math.hypot(X, Z) || 1; at.push({ x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, nx: X / k, nz: Z / k }); } }); at.push(at[0]);
  // (how far out it stands at each height, and how much the noise may do there: three beds, each drawn back from the one below; the lip, the level top)
  const P0: [number, number, number][] = [[-1.4, 1.55, 0.5], [-0.8, 1.35, 0.6], [-0.42, 1.2, 0.6], [-0.2, 1.12, 0.55], [-0.16, 0.86, 0.5], [0.02, 0.8, 0.5], [0.24, 0.74, 0.46], [0.27, 0.46, 0.4], [0.42, 0.4, 0.36], [0.58, 0.33, 0.3], [0.68, 0.22, 0.22], [0.71, 0.06, 0.1], [0.712, -0.25, 0], [0.705, -0.75, 0], [0.7, -1.35, 0], [0.69, -1.8, 0]], rows: V3[][] = [], cols: number[] = [];
  for (const [y, o, k] of P0) { const row: V3[] = []; for (const q of at) { const X = q.x, Z = q.z, big = n3(X * 0.31 + 5, y * 0.4, Z * 0.31) - 0.5, mid = n3(X * 0.95 + 3, y * 1.4 + 7, Z * 0.95) - 0.5, fine = n3(X * 2.6, y * 3.1 + 2, Z * 2.6) - 0.5, joint = Math.abs(((X * q.nz - Z * q.nx) * 0.42 + big * 1.4) % 1), cut = joint < 0.12 ? 0.22 * (1 - joint / 0.12) : 0, d = o + k * (big * 1.5 + mid * 0.95 + fine * 0.35) - k * cut, up = y > 0.1 && y < 0.7 ? (mid * 0.12 + fine * 0.05) * Math.min(1, (0.7 - y) * 6) : y > 0.7 ? fine * 0.018 : mid * 0.1; row.push([FARO[0] + X + q.nx * Math.max(y > 0.6 && o > 0 ? 0.03 : -9, d), y + up, FARO[1] + Z + q.nz * Math.max(y > 0.6 && o > 0 ? 0.03 : -9, d)]); const t = (0.94 + big * 0.22 + mid * 0.12) * (1 - cut * 1.6) * (y < 0.7 ? 1 : 1.04), w = (n3(X * 0.5 + 40, 2, Z * 0.5) - 0.5) * 0.09; cols.push(t * (1 + w), t, t * (1 - w)); } rows.push(row); }
  return { rows, cols };
}

/** The sides of a stone: which way each looks (x, z: along the ground; y: how much it leans), how far off it lies. */
function sides(s: Stone) {
  const r = rng(s.seed * 97 + 5), a0 = r() * 6.283; let S = Array.from({ length: s.n }, (_, i) => { const w = a0 + ((i + (r() - 0.5) * 0.62) / s.n) * 6.2832, c = Math.cos(w), d = Math.sin(w); return { x: c, z: d, y: (r() - 0.42) * 0.42, d: Math.hypot(s.a * c, s.b * d) * (0.816 + r() * 0.217) }; });
  // (corners at height `y`: where one side meets the next; a side that would have no length any more is left out)
  const corner = (A: typeof S[0], B: typeof S[0], y: number): P => { const da = A.d - A.y * y, db = B.d - B.y * y, D = A.x * B.z - A.z * B.x; return [(da * B.z - db * A.z) / D, (A.x * db - B.x * da) / D]; };
  for (let again = true; again && S.length > 4; ) { again = false; for (let i = 0; i < S.length && !again; i++) for (const y of [s.lo, s.hi]) { const A = S[(i + S.length - 1) % S.length], B = S[i], C = S[(i + 1) % S.length], p = corner(A, B, y), q = corner(B, C, y); if ((q[0] - p[0]) * -B.z + (q[1] - p[1]) * B.x < 0.12) { S = S.filter((_, j) => j !== i); again = true; break; } } }
  return { S, corner, r };
}
/** One stone: rows go round it from its foot up its sides, over the edge and in to the middle of its top. Points lie close together beside every edge, so edges are edges. */
export function shape(s: Stone): { rows: V3[][]; cols: number[] } {
  const { S, corner, r } = sides(s), H = s.hi - s.lo, big = Math.min(s.a, s.b), wear = Math.min(.195, big*.227, H*.23), e = wear * (.22 + .18 * h3(s.seed,1,7)), t1 = (r() - 0.5) * 0.16 * (s.flat ?? 1), t2 = (r() - 0.5) * 0.16 * (s.flat ?? 1), top = (x: number, z: number) => s.hi + x * t1 + z * t2;
  // corners knocked off: planes that cut the upper edge where two sides meet
  const chops = Array.from({ length: Math.round(S.length * 0.42 * (s.chop ?? 1)) }, () => { const i = Math.floor(r() * S.length), A = S[i], B = S[(i + 1) % S.length], c = corner(A, B, s.hi), l = Math.hypot(A.x + B.x, A.z + B.z), y = 0.35 + r() * 1.2, q = Math.hypot(1, y), n: V3 = [(A.x + B.x) / l / q, y / q, (A.z + B.z) / l / q]; return { n, d: n[0] * c[0] + n[1] * top(...c) + n[2] * c[1] - Math.min(big * 0.34, H * 0.5) * (0.35 + r() * 0.9) }; });
  // where along the outline there are points, and where the beds part
  const at: [number, number][] = []; S.forEach((B, i) => { const p = corner(S[(i + S.length - 1) % S.length], B, 0), q = corner(B, S[(i + 1) % S.length], 0), l = Math.hypot(q[0] - p[0], q[1] - p[1]), f = Math.min(.12, e / l), m = Math.max(1, Math.round(l / s.cell)); at.push([i, f]); for (let j = 1; j < m; j++) at.push([i, j / m + (r() - 0.5) * 0.3 / m]); at.push([i, 1 - f]); }); at.push(at[0]);
  // Granite splits across broad planes. Use the last band of each side
  // for a narrow chipped arris, even when the block is low and broad.
  const Y:number[]=[s.lo];
  const count=Math.max(2,Math.ceil(H/s.cell));
  const bands = H/count > 2*wear ? count : count-1;
  for (let i=1;i<bands;i++) Y.push(s.lo+H*i/count);
  const ct = Math.cos(s.turn), st = Math.sin(s.turn), cp = Math.cos(s.tip[0]), sp = Math.sin(s.tip[0]), cq = Math.cos(s.tip[1]), sq = Math.sin(s.tip[1]), rows: V3[][] = [], cols: number[] = [], tone = 0.86 + r() * 0.24, warm = (r() - 0.5) * 0.08;
  /** from the stone's own place to where it lies, worn as such stone is; `c`: how dark (0 to 1) it is in there */
  const lay = (x: number, y: number, z: number, edge: number): [V3, number] => {
    for (const c of chops) { const o = x * c.n[0] + y * c.n[1] + z * c.n[2] - c.d; if (o > 0) { x -= o * c.n[0]; y -= o * c.n[1]; z -= o * c.n[2]; } }
    const l = Math.hypot(x, z) || 1, X = x + s.x * 3.1, Z = z + s.z * 3.1, w = Math.min(1, big); let dark = 0;
    const lip = Math.max(0,1-Math.abs(top(x,z)-y)/(e*1.6));
    let o = -e*(.65*lip*lip+.21*edge);
    const big1 = n3(X * 0.75, y * 0.9 + s.seed, Z * 0.75) - 0.5, mid = n3(X * 2.1, y * 2.6 + s.seed, Z * 2.1) - 0.5, crest = 1 - Math.abs(n3(X * 1.3 + 9, y * 1.1, Z * 1.3) * 2 - 1), side = Math.min(1, l / (big * 0.55)); o = (o + (big1 * 0.29 + mid * 0.15 + (crest - 0.6) * 0.1) * w) * side - edge * (.006 + .028 * w * n3(X * 3.3, y * 3.3, Z * 3.3)); dark = Math.max(dark, 0.55 * Math.max(0, -mid - big1 * 0.6 + 0.06));
    x += (x / l) * o; z += (z / l) * o; y += (big1 * 0.16 + mid * 0.13 + (crest - 0.6) * 0.09) * w * (s.flat ?? 1) * (y > s.hi - H * 0.35 ? 1 : 0.25) - edge * e * .32;
    let u = y * cp - z * sp; z = y * sp + z * cp; y = u; u = x * cq - y * sq; y = x * sq + y * cq; x = u; return [[FARO[0] + s.x + x * ct + z * st, s.y + y, FARO[1] + s.z - x * st + z * ct], dark];
  };
  const add = (pts: [number, number, number][], edge: (i: number) => number, k = 1) => { const row: V3[] = []; pts.forEach(([x, y, z], i) => { const [p, d] = lay(x, y, z, edge(i)), q = tone * k * (1 - d * 0.6) * (0.94 + 0.12 * n3(p[0] * 1.9, p[1] * 1.9, p[2] * 1.9)); row.push(p); cols.push(q * (1 + warm), q, q * (1 - warm)); }); rows.push(row); };
  const flank = (i: number, y: number): P => { const [q, f] = at[i], B = S[q], a = corner(S[(q + S.length - 1) % S.length], B, y), b = corner(B, S[(q + 1) % S.length], y); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }, near = (i: number) => { const [, f] = at[i]; return i === 0 || i === at.length - 1 || at[i][0] !== at[i - 1]?.[0] || at[i][0] !== at[i + 1]?.[0] || f < 0.02 ? 0.4 : 0; };
  // (its upper edge: where the side meets the top)
  const rim = at.map((_, i) => { let y = s.hi; for (let k = 0; k < 4; k++) y = top(...flank(i, y)); return y; });
  if (s.under) { add(at.map(() => [0, s.lo, 0]), () => 0, 0.6); }
  Y.forEach((y, j) => add(at.map((_, i) => { const h = Math.min(y, rim[i] - e * (1 + (Y.length - j) * 0.02)); return [flank(i, h)[0], h, flank(i, h)[1]]; }), near, !j ? .65 : .92));
  add(at.map((_, i) => {
    const h = rim[i] - e, [x,z] = flank(i,h);
    return [x,h,z];
  }), (i) => .18 + near(i), .91);
  add(at.map((_, i) => [flank(i, rim[i])[0], rim[i], flank(i, rim[i])[1]]), () => 1, 1.1);
  const n = Math.max(2, Math.round((big * 0.9) / (s.cell * 1.25))), ins = Math.min(.28, e * 1.65 / big); for (let j = 0; j < n; j++) { const f = 1 - ins - ((1 - ins) * j) / n; add(at.map((_, i) => { const p = flank(i, rim[i]), x = p[0] * f, z = p[1] * f; return [x, top(x, z), z]; }), (i) => (j ? 0 : 0.35 + near(i) * 0.5), 1.04); }
  add(at.map(() => [0, top(0, 0), 0]), () => 0, 1.02); return { rows, cols };
}

const kept = new Map<Stone, ReturnType<typeof shape>>(), made = (s: Stone) => { const c = kept.get(s) ?? shape(s); kept.set(s, c); return c; };
/** Lays all the stones. */
export function rocks(k: Kit) { { const { rows, cols } = ledge(); k.grid("roca", rows, { cols, lm: 4, flip: true, off: [0, 0] }); } for (const s of STONES) { const { rows, cols } = made(s); k.grid("roca", rows, { cols, lm: s.cell > 0.31 ? 4.5 : 6, flip: true, off: [0, 0] }); } }

/** Where the sea's picture of the stones lies (x, z of its corner, its width): `rockShore` fills it. */
export const SHORE_AT = [FARO[0] - 20, FARO[1] - 19.5, 42] as const;
/** How far each point of the water is from the nearest stone at the water line, `n` by `n` points: 0 at 1 m inside it, 255 at 4 m off. */
export function rockShore(n: number): Uint8Array {
  const m0 = 64, F = new Float32Array(m0 * m0), o = new Uint8Array(n * n), y0 = SEA + 0.03, L: { p: P[]; c: P; r: number }[] = [];
  for (const { rows } of [ledge(), ...STONES.filter((q) => !q.under && q.y < 0.5).map(made)]) { const p: P[] = []; for (let i = 0; i < rows[0].length - 1; i++) { let hit: P | null = null; for (let j = 1; j < rows.length; j++) { const a = rows[j - 1][i], b = rows[j][i]; if ((a[1] - y0) * (b[1] - y0) < 0) { const t = (y0 - a[1]) / (b[1] - a[1]); hit = [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; } } if (hit) p.push(hit); } if (p.length < 5) continue; const c: P = [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length]; L.push({ p, c, r: Math.max(...p.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1]))) }); }
  kept.clear(); /* (worked out on 64 by 64 points and drawn out: how far something is changes evenly) */
  for (let j = 0; j < m0; j++) for (let i = 0; i < m0; i++) { const x = SHORE_AT[0] + ((i + 0.5) / m0) * SHORE_AT[2], z = SHORE_AT[1] + ((j + 0.5) / m0) * SHORE_AT[2]; let m = 4; for (const { p, c, r } of L) { if (Math.hypot(x - c[0], z - c[1]) - r > m) continue; let d = 99, inn = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) { const A = p[a], B = p[b], u = B[0] - A[0], v = B[1] - A[1], t = Math.max(0, Math.min(1, ((x - A[0]) * u + (z - A[1]) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - A[0] - u * t, z - A[1] - v * t)); if (A[1] > z !== B[1] > z && x < ((B[0] - A[0]) * (z - A[1])) / (B[1] - A[1]) + A[0]) inn = !inn; } m = Math.min(m, inn ? -d : d); } F[j * m0 + i] = m; }
  const at = (v: number): [number, number] => { const q = Math.max(0, Math.min(m0 - 1.001, ((v + 0.5) / n) * m0 - 0.5)), i = Math.floor(q); return [i, q - i]; }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [a, u] = at(i), [b, v] = at(j), k = b * m0 + a, m = (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + m0] * (1 - u) + F[k + m0 + 1] * u) * v; o[j * n + i] = Math.max(0, Math.min(255, Math.round((m + 1) * 51))); }
  return o;
}

/** The stone's surface. The town's painted concrete gives the grain, looked up from three sides; beds, cracks, holes and what sun, spray and sea have made of it are worked out here. */
export const ROCA: Def = { surf: "concrete", env: 0.4, bump: 1, more: { key: "roca",
  head: `
    float rH = 0., rWet = 0.; float rn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 a = i.xy + i.z * vec2(17., 9.), b = a + vec2(17., 9.); /* (whole numbers: with others the two sides of a cell's edge don't agree, and one sees a dotted line) */ return mix(mix(mix(mh(a), mh(a + vec2(1., 0.)), f.x), mix(mh(a + vec2(0., 1.)), mh(a + 1.), f.x), f.y), mix(mix(mh(b), mh(b + vec2(1., 0.)), f.x), mix(mh(b + vec2(0., 1.)), mh(b + 1.), f.x), f.y), f.z); }`,
  alb: `{ vec3 N0 = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix)), w3 = pow(abs(N0), vec3(4.)); w3 /= w3.x + w3.y + w3.z; vec3 q = vW * .62, p = vW - vec2(104., 0.).xyy; vec3 pr = vec3(dot(p, vec3(.64, .48, .60)), dot(p, vec3(-.60, .80, .0)), dot(p, vec3(-.48, -.36, .80))); /* (the fine grain is turned, or one sees its squares on level stone) */ float fw = length(fwidth(vW)), up = N0.y, side = 1. - smoothstep(.45, .8, abs(up));
    vec4 tx = texture2D(map, q.zy) * w3.x + texture2D(map, q.xz) * w3.y + texture2D(map, q.xy) * w3.z; float gr = texture2D(normalMap, q.zy).a * w3.x + texture2D(normalMap, q.xz).a * w3.y + texture2D(normalMap, q.xy).a * w3.z, lum = dot(tx.rgb * tx.rgb, vec3(.33)) / .20;
    float big = rn(p * .55 + 3.), mid = rn(p * vec3(1.7, 2.3, 1.7) + 11.), fine = rn(pr * 5.3 + 5.), n4 = rn(pr.yzx * 15. + 2.), near1 = 1. - smoothstep(.012, .05, fw), near2 = 1. - smoothstep(.004, .016, fw);
    // beds: thin layers, some harder than others; holes the spray has eaten, larger where it stands longest; cracks that run across them
    float yb = pr.z * 4.7 + (big - .5) * 3. + (mid - .5) * 1.6, layer = rn(vec3(yb, 7., 4.)) * .6 + rn(vec3(yb * 2.7 + 9., 3., 1.)) * .4, seam = (1. - smoothstep(.0, .16, abs(fract(yb * .5) - .5))) * smoothstep(.4, .7, mid * .5 + big * .5) * side;
    float hole = smoothstep(.62, .80, fine * .62 + mid * .38) * .8 + smoothstep(.66, .84, n4) * .5 * near1, n5 = rn(vec3(dot(pr, vec3(.36, .80, -.48)), dot(pr, vec3(-.93, .29, -.21)), dot(pr, vec3(-.03, .52, .85))) * 33. + 9.);
    // (joints: two sets of straight cracks across the beds, each only here and there, never quite where one expects it)
    vec2 jn = vec2(dot(p.xz, vec2(.86, .51)) + p.y * .22, dot(p.xz, vec2(-.42, .91)) - p.y * .16) * vec2(.62, .47) + (mid - .5) * .13 + (big - .5) * .5, jc = floor(jn), jd = abs(fract(jn) - .5) / vec2(.62, .47); float cr = min(jd.x + step(mh(jc.xx * .37 + floor(p.y * .9 + jc.x * .4)), .45), jd.y + step(mh(jc.yy * .53 + 7. + floor(p.y * .8 + jc.y * .6)), .5)), crack = (1. - smoothstep(.001 + fw * .4, .005 + .012 * fine * fine + fw * .8, cr)) * min(1., .012 / (fw + .004));
    rH = (layer - .5) * .008 * side + (mid - .5) * .031 + (fine - .5) * .018 * near1 - hole * .009 - seam * .007 - crack * .03 + (n4 - .5) * .030 * near1 + ((n5 - .5) * .016 + (gr - .5) * .016) * near2; gH = clamp(.62 + rH * 9., 0., 1.);
    // its colours, from the top down: sun-bleached; grey with lichen; black where only the spray comes; yellow brown; weed, always wet
    float lev = p.y + .125 + (big - .5) * .42 + (mid - .5) * .30 + (fine - .5) * .13 - .10 * up; vec3 pale = mix(vec3(.196, .194, .19), vec3(.401, .386, .357), mid * .6 + layer * .4 * side), grey = vec3(.162, .165, .165), black = vec3(.070, .066, .058), ochre = vec3(.116, .079, .032), weed = mix(vec3(.022, .024, .010), vec3(.070, .068, .024), fine * .6 + n5 * .4);
    vec3 c = mix(grey, pale, smoothstep(.75, 1.55, lev + (big - .5) * .9)); c = mix(c, grey * .72, smoothstep(.52, .74, fine * .4 + big * .6) * .55); c = mix(c, black, smoothstep(-.98,-.52,-lev) * (.45 + .5 * smoothstep(.30, .62, mid * .6 + n4 * .4))); c = mix(c, ochre * (.7 + .6 * mid), smoothstep(-.4,-.22,-lev) * .85); c = mix(c, weed, smoothstep(-.34,-.14,-(lev+(n4-.5)*.10)));
    c = mix(c, vec3(.46, .456, .42), smoothstep(.70, .78, n4 * .5 + fine * .5) * smoothstep(.10, .3, lev) * smoothstep(-.62,-.36,-lev) * .55 * near1); /* (barnacles) */ c = mix(c, vec3(.53, .52, .48), smoothstep(.60, .78, rn(vec3(p.xz * 2.7, p.y * .55)) * .7 + n4 * .3) * smoothstep(1.0, 1.5, lev) * .5); /* (what the birds leave) */
    c = mix(c, vec3(.33, .20, .10), smoothstep(.62, .80, rn(p * vec3(1.1, .7, 1.1) + 50.)) * smoothstep(.7, 1.1, lev) * .45); /* (rust of the earth in it) */
    alb = c * mix(1., clamp(.30 + lum * .70, .4, 1.6), .5 + .5 * near1) * (1. + (n5 - .5) * .75 * near2 + (n4 - .5) * .7 * near1 + (fine - .5) * .45) * (1. - .21 * hole) * (1. - .72 * crack) * (1. - .12 * seam) * (.90 + .2 * layer * side + .1 * (1. - side)) * (.62 + .6 * smoothstep(.2, .85, gH));
    // wet: as high as the last wave came, dark and shining; it dries slowly further up
    float wave = .10 * sin(uTime * 1.36 - p.z * .62 + p.x * .2) + .05 * sin(uTime * .8 + p.x * .7); rWet = smoothstep(-.42,-.16,-(lev-wave*.8)); alb *= mix(vec3(1.), vec3(.50, .48, .46), rWet * smoothstep(-.1, .25, lev)); gTx.a = mix(.95, .30, rWet * (.55 + .45 * smoothstep(.35, .7, gH))); }`,
  edit: (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `{ vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), R1 = cross(sY, normal), R2 = cross(normal, sX); float dt = dot(sX, R1); vec3 gd = sign(dt) * (dFdx(rH) * R1 + dFdy(rH) * R2); float gl = length(gd), mx = abs(dt) * .72; if (gl > mx) gd *= mx / gl; normal = normalize(abs(dt) * normal - gd); }`)
    // (what looks into deep shade is as light as on photographs: the town's own rule, materials.ts)
    .replace("irradiance += li;", "{ float sunny = clamp(reflectedLight.directDiffuse.g / max(diffuseColor.g, .01) * 1.6, 0., 1.), kk = 1. - .8 * sunny, mx1 = max(li.r, li.g); li.b = min(li.b, mix(li.b, mx1, .6 * kk)); li.r = max(li.r, mix(li.r, li.g, .5 * kk)); } irradiance += li;"); } } };
MORE.roca = ROCA; /* (here, not while the stones are laid: that happens beside the page) */
