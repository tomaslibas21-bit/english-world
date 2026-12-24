// The rock the lighthouse stands on: old coral limestone in beds, one ledge over the other, broken along its joints; what the winter storms have torn off lies
// round it, tilted, large and small. Every stone is a real broken shape: flat sides that meet in edges, corners knocked off, the soft layers between
// the beds eaten out. Its surface (`roca`) is worked out where it stands: pale and dry above, black in the spray, brown and yellow under that, green weed and wet at the
// water line. The sea knows how far it is from the nearest stone (`rockShore`), so the foam lies in the gaps.
import { rng, type Kit, type RGB, type V3 } from "../kit";
import { MORE, type Def } from "../materials";

type P = [number, number];
/** The middle of the tower, and how high the sea lies. */
export const FARO: P = [104, -88], SEA = -0.125;
interface Stone { /** its middle, seen from the tower */ x: number; z: number; /** its middle's height; how far it goes down and up from there */ y: number; lo: number; hi: number; /** half its width and depth */ a: number; b: number; turn: number; /** how it is tipped (radians) */ tip: P; seed: number; /** how many sides */ n: number; /** about how large its fields are (m) */ cell: number; /** how much is knocked off (1) */ chop?: number; /** one sees it from below */ under?: boolean; /** how level its top is */ flat?: number }

const h3 = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 269.5 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise in space, 0 to 1. */
const n3 = (x: number, y: number, z: number) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), m = (a: number, b: number, t: number) => a + (b - a) * t, q = (a: number, b: number) => m(h3(i, j + a, k + b), h3(i + 1, j + a, k + b), u); return m(m(q(0, 0), q(1, 0), v), m(q(0, 1), q(1, 1), v), w); };

/** All stones, always the same ones. The first five are what is left of the ledge itself; the rest has come off it. */
export const STONES: Stone[] = (() => {
  const r = rng(4711), L: Stone[] = [], put = (x: number, z: number, y: number, a: number, b: number, h: number, o: Partial<Stone> = {}) => L.push({ x, z, y, lo: -h, hi: h, a, b, turn: r() * 6.283, tip: [0, 0], seed: L.length + 1, n: 7, cell: 0.42, ...o });
  // the ledge: bed over bed, each drawn back a little from the one under it (lo and hi: from just inside the bed below to its own top)
  const bed = (x: number, z: number, y0: number, y1: number, a: number, b: number, n: number, seed: number, o: Partial<Stone> = {}) => L.push({ x, z, y: (y0 + y1) / 2, lo: (y0 - y1) / 2, hi: (y1 - y0) / 2, a, b, turn: seed * 1.7, tip: [(r() - 0.5) * 0.02, (r() - 0.5) * 0.02], seed, n, cell: 0.46, ...o });
  bed(0.2, -0.4, -1.25, 0.36, 6.1, 5.6, 12, 101); bed(-0.3, 0.1, 0.22, 0.98, 5.5, 4.9, 12, 102); bed(0.15, -0.1, 0.84, 1.42, 4.75, 4.55, 11, 103); bed(0, 0, 1.28, 1.86, 3.95, 3.9, 11, 104, { flat: 0.4, tip: [0, 0] });
  bed(-4.9, -2.4, -1.2, 0.84, 2.5, 2.9, 8, 105, { tip: [0.03, 0.05] }); bed(4.7, -1.9, -1.2, 0.98, 2.4, 3.0, 8, 106, { tip: [0.04, -0.05] }); bed(0.9, -5.6, -1.2, 1.32, 3.1, 2.0, 8, 107, { tip: [-0.05, 0.02] }); bed(3.6, 4.0, -1.2, 0.66, 2.3, 1.7, 7, 108, { tip: [0.05, -0.03] }); bed(-4.4, 3.3, -1.2, 0.72, 2.2, 1.8, 7, 109, { tip: [0.04, 0.05] });
  // blocks as large as a car or a table, slid down and tipped over
  for (const [x, z, y, a, b, h, t, p, q] of [[-7.0, 1.4, 0.02, 1.35, 1.0, 0.62, 0.5, 0.22, -0.26], [-7.5, -2.6, 0.1, 1.2, 1.5, 0.7, 2.1, -0.1, 0.34], [-5.7, -5.6, 0.25, 1.5, 1.15, 0.85, 1.0, 0.3, 0.16], [-2.6, -7.3, 0.1, 1.3, 1.0, 0.75, 2.8, 0.28, -0.1], [4.6, -6.0, 0.2, 1.45, 1.1, 0.8, 0.3, 0.34, 0.12], [7.0, -4.2, 0.05, 1.2, 1.35, 0.7, 1.4, 0.14, -0.3], [7.5, 0.3, -0.02, 1.25, 1.0, 0.6, 2.4, -0.12, -0.28], [6.5, 3.5, -0.05, 1.05, 1.3, 0.55, 0.9, -0.24, -0.2], [3.9, 6.6, -0.12, 1.1, 0.8, 0.5, 1.9, -0.3, 0.1], [-3.5, 6.0, -0.08, 1.2, 0.85, 0.55, 0.2, -0.26, 0.14], [-6.3, 4.4, -0.1, 0.95, 1.1, 0.5, 2.6, -0.16, 0.3], [1.9, -8.2, -0.05, 1.0, 0.8, 0.55, 0.7, 0.4, 0.0], [-4.1, -1.2, 1.12, 1.05, 0.8, 0.42, 1.2, 0.1, 0.22], [4.4, -3.1, 1.2, 0.9, 1.1, 0.4, 2.2, 0.16, -0.18], [2.0, -4.9, 1.6, 0.8, 0.6, 0.34, 0.4, 0.24, 0.1]])
    put(x, z, y, a, b, h, { turn: t, tip: [p, q], cell: 0.36, under: y > 0.9, chop: 1.2 });
  // smaller ones that lie where the water threw them: round the foot, and some up on the beds
  const top = (x: number, z: number) => { let t = -1.2; for (const s of L) { if (s.seed < 101) continue; const c = Math.cos(s.turn), d = Math.sin(s.turn), X = x - s.x, Z = z - s.z; if (((X * c - Z * d) / (s.a * 0.8)) ** 2 + ((X * d + Z * c) / (s.b * 0.8)) ** 2 < 1) t = Math.max(t, s.y + s.hi); } return t; };
  for (let i = 0, k = 0; i < 400 && k < 46; i++) { const w = r() * 6.283, d = 4.3 + r() * 5.2, x = Math.cos(w) * d * 1.04, z = Math.sin(w) * d, on = top(x, z), q = 0.16 + Math.pow(r(), 2) * 0.46; if (x > -2.6 && x < 1.2 && z > 3.2) continue; /* (the steps and the landing) */ if (Math.hypot(x, z) < 4.3 || (on < 0 && q < 0.26)) continue; if (on > 0 && r() < 0.45) continue; const h = q * (0.5 + r() * 0.35); put(x, z, on > 0 ? on + h * 0.6 : SEA + h * (r() * 0.9 - 0.25), q * (0.9 + r() * 0.5), q, on > 0 ? h : Math.max(h, 0.3), { tip: [(r() - 0.5) * 0.8, (r() - 0.5) * 0.8], n: 5 + Math.floor(r() * 2), cell: 0.3, under: on > 0 }); k++; }
  return L;
})();

/** The sides of a stone: which way each looks (x, z: along the ground; y: how much it leans), how far off it lies. */
function sides(s: Stone) {
  const r = rng(s.seed * 97 + 5), a0 = r() * 6.283; let S = Array.from({ length: s.n }, (_, i) => { const w = a0 + ((i + (r() - 0.5) * 0.62) / s.n) * 6.2832, c = Math.cos(w), d = Math.sin(w); return { x: c, z: d, y: (r() - 0.42) * 0.42, d: Math.hypot(s.a * c, s.b * d) * (0.76 + r() * 0.3) }; });
  // (corners at height `y`: where one side meets the next; a side that would have no length any more is left out)
  const corner = (A: typeof S[0], B: typeof S[0], y: number): P => { const da = A.d - A.y * y, db = B.d - B.y * y, D = A.x * B.z - A.z * B.x; return [(da * B.z - db * A.z) / D, (A.x * db - B.x * da) / D]; };
  for (let again = true; again && S.length > 4; ) { again = false; for (let i = 0; i < S.length && !again; i++) for (const y of [s.lo, s.hi]) { const A = S[(i + S.length - 1) % S.length], B = S[i], C = S[(i + 1) % S.length], p = corner(A, B, y), q = corner(B, C, y); if ((q[0] - p[0]) * -B.z + (q[1] - p[1]) * B.x < 0.12) { S = S.filter((_, j) => j !== i); again = true; break; } } }
  return { S, corner, r };
}
/** One stone: rows go round it from its foot up its sides, over the edge and in to the middle of its top. Points lie close together beside every edge, so edges are edges. */
function shape(s: Stone): { rows: V3[][]; cols: number[] } {
  const { S, corner, r } = sides(s), H = s.hi - s.lo, big = Math.min(s.a, s.b), e = Math.min(0.05, big * 0.09), t1 = (r() - 0.5) * 0.16 * (s.flat ?? 1), t2 = (r() - 0.5) * 0.16 * (s.flat ?? 1), top = (x: number, z: number) => s.hi + x * t1 + z * t2;
  // corners knocked off: planes that cut the upper edge where two sides meet
  const chops = Array.from({ length: Math.round(S.length * 0.42 * (s.chop ?? 1)) }, () => { const i = Math.floor(r() * S.length), A = S[i], B = S[(i + 1) % S.length], c = corner(A, B, s.hi), l = Math.hypot(A.x + B.x, A.z + B.z), y = 0.35 + r() * 1.2, q = Math.hypot(1, y), n: V3 = [(A.x + B.x) / l / q, y / q, (A.z + B.z) / l / q]; return { n, d: n[0] * c[0] + n[1] * top(...c) + n[2] * c[1] - Math.min(big * 0.34, H * 0.5) * (0.35 + r() * 0.9) }; });
  // where along the outline there are points, and where the beds part
  const at: [number, number][] = []; S.forEach((B, i) => { const p = corner(S[(i + S.length - 1) % S.length], B, 0), q = corner(B, S[(i + 1) % S.length], 0), l = Math.hypot(q[0] - p[0], q[1] - p[1]), f = Math.min(0.2, e / l), m = Math.max(1, Math.round(l / s.cell)); at.push([i, f]); for (let j = 1; j < m; j++) at.push([i, j / m + (r() - 0.5) * 0.3 / m]); at.push([i, 1 - f]); }); at.push(at[0]);
  const beds: number[] = []; for (let y = s.lo + 0.2 + r() * 0.25; y < s.hi - 0.16; y += 0.24 + r() * 0.34) if (H > 0.5) beds.push(y); const out = [...beds, 9].map(() => (r() - 0.55) * 0.17 * Math.min(1, big)), soft = beds.map(() => 0.05 + r() * 0.09);
  const Y: number[] = [s.lo]; let last = s.lo; for (const b of [...beds, s.hi]) { const n = Math.max(1, Math.round((b - last) / (s.cell * 1.25))); for (let j = 1; j < n; j++) Y.push(last + ((b - last) * j) / n); if (b < s.hi) Y.push(b - 0.045, b, b + 0.045); last = b; }
  const ct = Math.cos(s.turn), st = Math.sin(s.turn), cp = Math.cos(s.tip[0]), sp = Math.sin(s.tip[0]), cq = Math.cos(s.tip[1]), sq = Math.sin(s.tip[1]), rows: V3[][] = [], cols: number[] = [], tone = 0.86 + r() * 0.24, warm = (r() - 0.5) * 0.08;
  /** from the stone's own place to where it lies, worn as such stone is; `c`: how dark (0 to 1) it is in there */
  const lay = (x: number, y: number, z: number, edge: number): [V3, number] => {
    for (const c of chops) { const o = x * c.n[0] + y * c.n[1] + z * c.n[2] - c.d; if (o > 0) { x -= o * c.n[0]; y -= o * c.n[1]; z -= o * c.n[2]; } }
    const l = Math.hypot(x, z) || 1, X = x + s.x * 3.1, Z = z + s.z * 3.1, w = Math.min(1, big); let k = 0, dark = 0; while (k < beds.length && beds[k] < y) k++; let o = out[k]; if (y >= s.hi - 0.02) o = out[beds.length]; beds.forEach((b, j) => { const f = Math.max(0, 1 - Math.abs(y - b) / 0.05); o = o * (1 - f) + f * (Math.min(out[j], out[j + 1]) - soft[j] * w * (0.5 + n3(X * 0.9, b * 7, Z * 0.9))); dark = Math.max(dark, f * 0.75); });
    const big1 = n3(X * 0.75, y * 0.9 + s.seed, Z * 0.75) - 0.5, mid = n3(X * 2.1, y * 2.6 + s.seed, Z * 2.1) - 0.5, crest = 1 - Math.abs(n3(X * 1.3 + 9, y * 1.1, Z * 1.3) * 2 - 1), side = Math.min(1, l / (big * 0.55)); o = (o + (big1 * 0.34 + mid * 0.17 + (crest - 0.6) * 0.1) * w) * side - edge * (0.012 + 0.05 * w * n3(X * 3.3, y * 3.3, Z * 3.3)); dark = Math.max(dark, 0.55 * Math.max(0, -mid - big1 * 0.6 + 0.06));
    x += (x / l) * o; z += (z / l) * o; y += (big1 * 0.16 + mid * 0.13 + (crest - 0.6) * 0.09) * w * (s.flat ?? 1) * (y > s.hi - H * 0.35 ? 1 : 0.25) - edge * 0.025 * w;
    let u = y * cp - z * sp; z = y * sp + z * cp; y = u; u = x * cq - y * sq; y = x * sq + y * cq; x = u; return [[FARO[0] + s.x + x * ct + z * st, s.y + y, FARO[1] + s.z - x * st + z * ct], dark];
  };
  const add = (pts: [number, number, number][], edge: (i: number) => number, k = 1) => { const row: V3[] = []; pts.forEach(([x, y, z], i) => { const [p, d] = lay(x, y, z, edge(i)), q = tone * k * (1 - d * 0.6) * (0.94 + 0.12 * n3(p[0] * 1.9, p[1] * 1.9, p[2] * 1.9)); row.push(p); cols.push(q * (1 + warm), q, q * (1 - warm)); }); rows.push(row); };
  const flank = (i: number, y: number): P => { const [q, f] = at[i], B = S[q], a = corner(S[(q + S.length - 1) % S.length], B, y), b = corner(B, S[(q + 1) % S.length], y); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }, near = (i: number) => { const [, f] = at[i]; return i === 0 || i === at.length - 1 || at[i][0] !== at[i - 1]?.[0] || at[i][0] !== at[i + 1]?.[0] || f < 0.02 ? 0.4 : 0; };
  // (its upper edge: where the side meets the top)
  const rim = at.map((_, i) => { let y = s.hi; for (let k = 0; k < 4; k++) y = top(...flank(i, y)); return y; });
  if (s.under) { add(at.map(() => [0, s.lo, 0]), () => 0, 0.6); }
  Y.forEach((y, j) => add(at.map((_, i) => { const h = Math.min(y, rim[i] - e * (1 + (Y.length - j) * 0.02)); return [flank(i, h)[0], h, flank(i, h)[1]]; }), near, s.under && !j ? 0.7 : 1));
  if (Y[Y.length - 1] < s.hi - 2 * e) add(at.map((_, i) => [flank(i, rim[i] - e)[0], rim[i] - e, flank(i, rim[i] - e)[1]]), (i) => 0.4 + near(i));
  add(at.map((_, i) => [flank(i, rim[i])[0], rim[i], flank(i, rim[i])[1]]), () => 1, 1.1);
  const n = Math.max(1, Math.round((big * 0.9) / (s.cell * 1.25))), ins = Math.min(0.3, e / big); for (let j = 0; j < n; j++) { const f = 1 - ins - ((1 - ins) * j) / n; add(at.map((_, i) => { const p = flank(i, rim[i]), x = p[0] * f, z = p[1] * f; return [x, top(x, z), z]; }), (i) => (j ? 0 : 0.35 + near(i) * 0.5), 1.04); }
  add(at.map(() => [0, top(0, 0), 0]), () => 0, 1.02); return { rows, cols };
}

const kept = new Map<Stone, ReturnType<typeof shape>>(), made = (s: Stone) => { const c = kept.get(s) ?? shape(s); kept.set(s, c); return c; };
/** Lays all the stones. */
export function rocks(k: Kit) { MORE.roca = ROCA; for (const s of STONES) { const { rows, cols } = made(s); k.grid("roca", rows, { cols, lm: s.cell > 0.31 ? 4.5 : 6, flip: true, off: [0, 0] }); } }

/** Where the sea's picture of the stones lies (x, z of its corner, its width): `rockShore` fills it. */
export const SHORE_AT = [FARO[0] - 13, FARO[1] - 13, 26] as const;
/** How far each point of the water is from the nearest stone at the water line, `n` by `n` points: 0 at 1 m inside it, 255 at 4 m off. */
export function rockShore(n: number): Uint8Array {
  const m0 = 64, F = new Float32Array(m0 * m0), o = new Uint8Array(n * n), y0 = SEA + 0.03, L: { p: P[]; c: P; r: number }[] = [];
  for (const s of STONES) { if (s.under) continue; const { rows } = made(s), p: P[] = []; for (let i = 0; i < rows[0].length - 1; i++) { let hit: P | null = null; for (let j = 1; j < rows.length; j++) { const a = rows[j - 1][i], b = rows[j][i]; if ((a[1] - y0) * (b[1] - y0) < 0) { const t = (y0 - a[1]) / (b[1] - a[1]); hit = [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; } } if (hit) p.push(hit); } if (p.length < 5) continue; const c: P = [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length]; L.push({ p, c, r: Math.max(...p.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1]))) }); }
  kept.clear(); /* (worked out on 64 by 64 points and drawn out: how far something is changes evenly) */
  for (let j = 0; j < m0; j++) for (let i = 0; i < m0; i++) { const x = SHORE_AT[0] + ((i + 0.5) / m0) * SHORE_AT[2], z = SHORE_AT[1] + ((j + 0.5) / m0) * SHORE_AT[2]; let m = 4; for (const { p, c, r } of L) { if (Math.hypot(x - c[0], z - c[1]) - r > m) continue; let d = 99, inn = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) { const A = p[a], B = p[b], u = B[0] - A[0], v = B[1] - A[1], t = Math.max(0, Math.min(1, ((x - A[0]) * u + (z - A[1]) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - A[0] - u * t, z - A[1] - v * t)); if (A[1] > z !== B[1] > z && x < ((B[0] - A[0]) * (z - A[1])) / (B[1] - A[1]) + A[0]) inn = !inn; } m = Math.min(m, inn ? -d : d); } F[j * m0 + i] = m; }
  const at = (v: number): [number, number] => { const q = Math.max(0, Math.min(m0 - 1.001, ((v + 0.5) / n) * m0 - 0.5)), i = Math.floor(q); return [i, q - i]; }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [a, u] = at(i), [b, v] = at(j), k = b * m0 + a, m = (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + m0] * (1 - u) + F[k + m0 + 1] * u) * v; o[j * n + i] = Math.max(0, Math.min(255, Math.round((m + 1) * 51))); }
  return o;
}

/** The stone's surface. The town's painted concrete gives the grain, looked up from three sides; beds, cracks, holes and what sun, spray and sea have made of it are worked out here. */
const ROCA: Def = { surf: "concrete", env: 0.4, bump: 1, more: { key: "roca",
  head: `
    float rH = 0., rWet = 0.; float rn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 a = i.xy + i.z * vec2(17., 9.), b = a + vec2(17., 9.); /* (whole numbers: with others the two sides of a cell's edge don't agree, and one sees a dotted line) */ return mix(mix(mix(mh(a), mh(a + vec2(1., 0.)), f.x), mix(mh(a + vec2(0., 1.)), mh(a + 1.), f.x), f.y), mix(mix(mh(b), mh(b + vec2(1., 0.)), f.x), mix(mh(b + vec2(0., 1.)), mh(b + 1.), f.x), f.y), f.z); }`,
  alb: `{ vec3 N0 = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix)), w3 = pow(abs(N0), vec3(4.)); w3 /= w3.x + w3.y + w3.z; vec3 q = vW * .62, p = vW - vec2(104., 0.).xyy; vec3 pr = vec3(dot(p, vec3(.64, .48, .60)), dot(p, vec3(-.60, .80, .0)), dot(p, vec3(-.48, -.36, .80))); /* (the fine grain is turned, or one sees its squares on level stone) */ float fw = length(fwidth(vW)), up = N0.y, side = 1. - smoothstep(.45, .8, abs(up));
    vec4 tx = texture2D(map, q.zy) * w3.x + texture2D(map, q.xz) * w3.y + texture2D(map, q.xy) * w3.z; float gr = texture2D(normalMap, q.zy).a * w3.x + texture2D(normalMap, q.xz).a * w3.y + texture2D(normalMap, q.xy).a * w3.z, lum = dot(tx.rgb * tx.rgb, vec3(.33)) / .20;
    float big = rn(p * .55 + 3.), mid = rn(p * vec3(1.7, 2.3, 1.7) + 11.), fine = rn(pr * 5.3 + 5.), n4 = rn(pr.yzx * 15. + 2.), near1 = 1. - smoothstep(.012, .05, fw), near2 = 1. - smoothstep(.004, .016, fw);
    // beds: thin layers, some harder than others; holes the spray has eaten, larger where it stands longest; cracks that run across them
    float yb = p.y * 7.5 + (big - .5) * 3. + (mid - .5) * 1.6, layer = rn(vec3(yb, 7., 4.)) * .6 + rn(vec3(yb * 2.7 + 9., 3., 1.)) * .4, seam = (1. - smoothstep(.0, .16, abs(fract(yb * .5) - .5))) * smoothstep(.4, .7, mid * .5 + big * .5) * side;
    float hole = smoothstep(.62, .80, fine * .62 + mid * .38) * .8 + smoothstep(.66, .84, n4) * .5 * near1, n5 = rn(vec3(dot(pr, vec3(.36, .80, -.48)), dot(pr, vec3(-.93, .29, -.21)), dot(pr, vec3(-.03, .52, .85))) * 33. + 9.);
    // (joints: two sets of straight cracks across the beds, each only here and there, never quite where one expects it)
    vec2 jn = vec2(dot(p.xz, vec2(.86, .51)) + p.y * .22, dot(p.xz, vec2(-.42, .91)) - p.y * .16) * vec2(.62, .47) + (mid - .5) * .13 + (big - .5) * .5, jc = floor(jn), jd = abs(fract(jn) - .5) / vec2(.62, .47); float cr = min(jd.x + step(mh(jc.xx * .37 + floor(p.y * .9 + jc.x * .4)), .45), jd.y + step(mh(jc.yy * .53 + 7. + floor(p.y * .8 + jc.y * .6)), .5)), crack = (1. - smoothstep(.001 + fw * .4, .005 + .012 * fine * fine + fw * .8, cr)) * min(1., .012 / (fw + .004));
    rH = (layer - .5) * .030 * side + (mid - .5) * .034 + (fine - .5) * .050 * near1 - hole * .034 - seam * .03 - crack * .03 + ((n4 - .5) * .024 - (1. - abs(n4 * 2. - 1.)) * .014 + (abs(n5 * 2. - 1.) - .5) * .010) * near1 + ((n5 - .5) * .016 + (gr - .5) * .016) * near2; gH = clamp(.62 + rH * 9., 0., 1.);
    // its colours, from the top down: sun-bleached; grey with lichen; black where only the spray comes; yellow brown; weed, always wet
    float lev = p.y + .125 + (big - .5) * .42 + (mid - .5) * .30 + (fine - .5) * .13 - .10 * up; vec3 pale = mix(vec3(.40, .365, .30), vec3(.57, .525, .435), mid * .6 + layer * .4 * side), grey = vec3(.285, .272, .240), black = vec3(.070, .066, .058), ochre = vec3(.285, .205, .098), weed = mix(vec3(.022, .024, .010), vec3(.070, .068, .024), fine * .6 + n5 * .4);
    vec3 c = mix(grey, pale, smoothstep(.75, 1.55, lev + (big - .5) * .9)); c = mix(c, grey * .72, smoothstep(.52, .74, fine * .4 + big * .6) * .55); c = mix(c, black, smoothstep(.98, .52, lev) * (.45 + .5 * smoothstep(.30, .62, mid * .6 + n4 * .4))); c = mix(c, ochre * (.7 + .6 * mid), smoothstep(.40, .22, lev) * .85); c = mix(c, weed, smoothstep(.20, .06, lev + (n4 - .5) * .10));
    c = mix(c, vec3(.60, .60, .55), smoothstep(.70, .78, n4 * .5 + fine * .5) * smoothstep(.10, .3, lev) * smoothstep(.62, .36, lev) * .55 * near1); /* (barnacles) */ c = mix(c, vec3(.74, .72, .66), smoothstep(.60, .78, rn(vec3(p.xz * 2.7, p.y * .55)) * .7 + n4 * .3) * smoothstep(1.0, 1.5, lev) * .5); /* (what the birds leave) */
    c = mix(c, vec3(.33, .20, .10), smoothstep(.62, .80, rn(p * vec3(1.1, .7, 1.1) + 50.)) * smoothstep(.7, 1.1, lev) * .45); /* (rust of the earth in it) */
    alb = c * mix(1., clamp(.30 + lum * .70, .4, 1.6), .5 + .5 * near1) * (1. + (n5 - .5) * .75 * near2 + (n4 - .5) * .7 * near1 + (fine - .5) * .45) * (1. - .55 * hole) * (1. - .72 * crack) * (1. - .45 * seam) * (.80 + .4 * layer * side + .2 * (1. - side)) * (.62 + .6 * smoothstep(.2, .85, gH));
    // wet: as high as the last wave came, dark and shining; it dries slowly further up
    float wave = .10 * sin(uTime * 1.36 - p.z * .62 + p.x * .2) + .05 * sin(uTime * .8 + p.x * .7); rWet = smoothstep(.42, .16, lev - wave * .8); alb *= mix(vec3(1.), vec3(.50, .48, .46), rWet * smoothstep(-.1, .25, lev)); gTx.a = mix(.95, .30, rWet * (.55 + .45 * smoothstep(.35, .7, gH))); }`,
  edit: (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `{ vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), R1 = cross(sY, normal), R2 = cross(normal, sX); float dt = dot(sX, R1); vec3 gd = sign(dt) * (dFdx(rH) * R1 + dFdy(rH) * R2); float gl = length(gd), mx = abs(dt) * 1.6; if (gl > mx) gd *= mx / gl; normal = normalize(abs(dt) * normal - gd); }`)
    // (what looks into deep shade is as light as on photographs: the town's own rule, materials.ts)
    .replace("irradiance += li;", "{ float sunny = clamp(reflectedLight.directDiffuse.g / max(diffuseColor.g, .01) * 1.6, 0., 1.), kk = 1. - .8 * sunny, mx1 = max(li.r, li.g); li.b = min(li.b, mix(li.b, mx1, .6 * kk)); li.r = max(li.r, mix(li.r, li.g, .5 * kk)); } irradiance += li;"); } } };
