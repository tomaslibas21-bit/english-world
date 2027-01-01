// West of the town: the meadow with the white path (sacbé) to Cenote Ka'an, and the Maya ruins on the rocky point. Where
// everything is, as in the game's own plan (cave/groundsPlan.ts, world/mexican.ts RUINS, theme.ts), in the town's metres
// (x = east, z = south), and how high the ground lies. Heights: the game's floors count from the ground; `base` is the
// ground itself, `floor` what is built or dug there.
export type P2 = [number, number];
/** The part of the map that is ours (the town's own ground ends at x -112). */
export const WEST = { x0: -176, x1: -112, z0: -92, z1: 34 };
/** The cenote's middle and its water's radius; the water lies this high. */
export const CEN = { x: -136, z: -6, R: 6, y: 0.04 };
/** The ruins: the temple's place, and round it (relative) the lawn within its walls, the gateway, the stairs, the landing. */
export const RU = { x: -124, z: -74, w: -13, e: 9.8, n: 5.2, s: 16.6, gate: 7.5, gateHalf: 1, stairs: { half: 1.7, foot: 5.26, top: -0.54, rise: 5.3, treads: 24 }, landing: { half: 3.8, back: -1.8 },
  platform: { x: 3.8, z: 13.3, w: 4.4, h: 0.5 }, stela: { x: -8.6, z: 13.6 }, table: { x: 8.75, z: 10.7 }, easel: { x: -5.9, z: 6.75 }, stool: { x: -6.9, z: 7.7 }, bench: { x: -12.68, z: 8.8 }, rock: { x: -11.2, z: 6.5 }, drums: [[-5.3, 15.3], [-4.2, 15.8]] as P2[], palm: [-11.6, 15.3] as P2 };
/** Ways down to the water between the rim's stones: a beach at the north-east, rock steps at the south-east (angle from
 *  the middle, 0 = east, a quarter = south; half their width). */
export const GAPS = [{ id: "playa", a: -0.27 * Math.PI, half: 0.46 }, { id: "escalones", a: 0.27 * Math.PI, half: 0.46 }] as const;
/** El Salto, the ledge on the cliff one jumps from: its height, half its width, from and to how far west of the middle, the foot of its stair. */
export const SALTO = { y: 4.6, half: 1.5, top0: 5.3, top1: 8.2, foot: 13.4 };
export const OJO = { r: 1.45, deep: 1.5 };
/** The deck: its middle's x, its top; three steps up from the path, four down into the water. */
export const DECK = { x: CEN.x + CEN.R + 0.4, top: 0.86, half: 1.2 };
export const ang = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const polar = (a: number, d: number): P2 => [CEN.x + Math.cos(a) * d, CEN.z + Math.sin(a) * d];
/** The cleft into the grotto (its foot), the sinkhole that drops one into it. */
export const GRIETA = polar(0.68 * Math.PI, 9.7), HOLE = polar(1.3 * Math.PI, 13);
export const inGap = (a: number, more = 0) => GAPS.some((g) => Math.abs(ang(a - g.a)) < g.half + more);
/** The trail of stones round the cenote's jungle side. */
export const TRAIL: P2[] = ([[0.34, 10.4], [0.5, 10.4], [0.62, 10.6], [0.74, 11.2], [0.86, 13.6], [1.0, 15.6], [1.14, 15], [1.26, 15.4], [1.39, 13.2], [1.5, 10.8], [1.64, 10.2]] as P2[]).map(([a, d]) => polar(a * Math.PI, d));
/** The white path from the end of avenida Juárez to the deck, and its branch to the ticket hut. */
export const SACBE: P2[] = [[-109.6, -6.6], [-117, -6.5], [-123, -6.2], [DECK.x + 1.7, CEN.z]], BRANCH: P2[] = [[-122.4, -5.4], [-123.8, -2.4]];
/** The ticket hut's middle (its palm roof), the sign, the palms and clumps the game has on the clearing. */
export const HUT = { x: CEN.x + CEN.R + 4.8, z: CEN.z + 4.6 }, SIGN = { x: CEN.x + CEN.R + 6.2, z: CEN.z - 2.4 };
/** Coconut palms: x, z, height, the way they lean, how far. */
export const PALMS: [number, number, number, number, number][] = [[-133.5, 1.6, 8.5, -1.89, 0.32], [-135.5, -13.8, 9.5, 1.64, 0.28], [-139.5, 0.8, 10, -1.09, 0.22], [-122.5, 1.5, 8, -2.5, 0.12], [-126.8, -11.5, 9, 2.55, 0.16]];
export const CEIBAS: P2[] = [[-150, -16], [-147, 9]];

const rand = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** The low jungle that closes the grounds (x, z, size): the game's own places, each with its own ground plan there. */
export function crowns(): [number, number, number][] {
  const r = rand(7321), out: [number, number, number][] = [], row = (x0: number, z0: number, x1: number, z1: number, n: number, off = 0) => { for (let i = 0; i < n; i++) { const t = (i + off) / n; out.push([x0 + (x1 - x0) * t + (r() - 0.5) * 1.2, z0 + (z1 - z0) * t + (r() - 0.5) * 1.2, 2.9 + r() * 1.1]); r(); } };
  const n = CEN.z - 22.1, s = CEN.z + 22.1, w = CEN.x - 23.1, e = -112; row(e + 1, n, w, n, 11); row(e - 1, n - 3.4, w, n - 3.4, 10, 0.5); row(e + 1, s, w, s, 11); row(e - 1, s + 3.4, w, s + 3.4, 10, 0.5); row(w, n, w, s, 11, 0.5);
  for (const [a, d, q] of [[0.875, 10.2, 2.3], [1.125, 10.2, 2.3], [1.47, 8.6, 1.9]]) { const [x, z] = polar(a * Math.PI, d); out.push([x, z, q]); } return out;
}
export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const h2 = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise, 0 to 1. */
export const noise = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
export const segment = (x: number, z: number, p: P2[]) => { let d = 1e9; for (let i = 1; i < p.length; i++) { const A = p[i - 1], C = p[i], a = A[0], b = A[1], c = C[0], e = C[1], u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); d = Math.min(d, Math.hypot(x - a - (c - a) * u, z - b - (e - b) * u)); } return d; };
/** Inside the ruins' walls (1), and half a metre further out (0). */
const court = (x: number, z: number) => ss(0.6, 0, Math.max(RU.x + RU.w - 1.6 - x, x - RU.x - RU.e - 1.6, RU.z + RU.landing.back - 2 - z, z - RU.z - RU.s - 1.6));
/** How high the ground lies: level round the cenote and in the ruins, softly uneven in the meadow, and as high as the
 *  town's streets and lawns where they meet. */
export function base(x: number, z: number): number {
  const c = Math.hypot(x - CEN.x, z - CEN.z), town = ss(-119, -112, x), road = ss(-13.6, -12.6, z) * ss(-2.4, -3.4, z) + ss(-60, -59, z) * ss(-50, -51, z), edge = 0.14 - 0.125 * road;
  let y = 0.05 + (noise(x * 0.16, z * 0.16) - 0.5) * 0.34 + (noise(x * 0.6 + 9, z * 0.6) - 0.5) * 0.08; y += (0 - y) * ss(17, 11, c); const p = segment(x, z, SACBE); y += (0.02 - y) * ss(3.4, 1.4, p) * (1 - town); y += (edge - y) * town;
  const k = court(x, z); y += (0.1 - y) * k; const n = ss(-66.5, -70.5, z) * (1 - k); return y - n * 0.35 * ss(-66, -74, z);
}
/** What is built or dug over the ground (as in the game's FLOORS), or null: the ground itself. */
export function floor(x: number, z: number): number | null {
  const dx = DECK.x, X = x - CEN.x, Z = z - CEN.z, d = Math.hypot(X, Z), S = RU.stairs, rx = x - RU.x, rz = z - RU.z;
  if (Math.abs(Z) < 1.2 && x > dx - 4.6 && x < dx + 3.05) return x > dx + 1.6 ? (DECK.top * (dx + 3.05 - x)) / 1.45 : x > dx - 1.6 ? DECK.top : DECK.top - ((DECK.top + 0.75) * (dx - 1.6 - x)) / 3;
  if (d < CEN.R - 0.1) return bed(x, z); for (const g of GAPS) { const [mx, mz] = polar(g.a, 6.6); if (Math.abs(x - mx) < 3.4 && Math.abs(z - mz) < 3.4 && (g.a < 0 ? Z < -1.25 : Z > 1.25)) return -0.41 * Math.max(0, Math.min(1, (CEN.R + 0.55 - d) / 0.65)); }
  if (Math.abs(Z) < SALTO.half && X > -SALTO.foot && X < -SALTO.top0) return X > -SALTO.top1 ? SALTO.y : (SALTO.y * (X + SALTO.foot)) / (SALTO.foot - SALTO.top1);
  if (Math.hypot(x - HOLE[0], z - HOLE[1]) < OJO.r - 0.1) return -OJO.deep;
  if (rz >= RU.landing.back && rz <= S.top && Math.abs(rx) <= RU.landing.half) return S.rise; if (rz >= S.top && rz <= S.foot && Math.abs(rx) <= S.half + 0.05) return Math.min(S.rise, Math.max(0, ((S.foot - rz) * S.rise) / (S.foot - S.top)));
  return null;
}
/** The top of the castillo's step at this place (over the ground there), or null: the body goes up a slope through the steps' middles, the feet come down on them. */
export const treads = (x: number, z: number): number | null => { const c = steps(x, z); if (c !== null) return c; const S = RU.stairs, rz = z - RU.z; if (Math.abs(x - RU.x) > S.half + 0.05 || rz > S.foot || rz < S.top) return null; const i = Math.min(S.treads - 1, Math.floor(((S.foot - rz) * S.treads) / (S.foot - S.top))); return ((i + 0.5) * S.rise) / S.treads; };
/** The same at the cenote: the deck's steps, up from the path and down into the water, El Salto's twenty steps, the sand and the slabs at the two ways down (they lie a little over the ground). */
const steps = (x: number, z: number): number | null => {
  const X = x - CEN.x, Z = z - CEN.z, dx = x - DECK.x, d = Math.hypot(X, Z); if (d > 14) return null; if (Math.abs(Z) < 1.2 && dx > 1.6 && dx < 3.05) return DECK.top - 0.215 * (Math.floor((dx - 1.6) / 0.483) + 1) + 0.03; if (Math.abs(Z) < 1.1 && dx < -1.6 && dx > -4.6) return DECK.top - (DECK.top + 0.75) * ((Math.floor((-1.6 - dx) / 0.3) + 0.5) / 10) + 0.012;
  if (Math.abs(Z) < SALTO.half && X > -SALTO.foot && X < -SALTO.top1) return 0.23 * (Math.floor((X + SALTO.foot) / 0.26) + 0.5); if (d > 6.62 && d < 7.9 && Math.abs(Z) > 1.3 && inGap(Math.atan2(Z, X), -0.06)) return 0.045; return null; };
/** The pool's bed as the game has it (feet stand there when one wades). */
export const bed = (x: number, z: number) => { const t = Math.min(1, Math.hypot(x - CEN.x, z - CEN.z) / (CEN.R - 0.1)), k = 1 - t * t; return CEN.y - 0.45 - 2.95 * k * (2 - k); };
/** Whether this place is out here. */
export const isWest = (x: number, z: number) => x < -112 && x > WEST.x0 && z > WEST.z0 && z < WEST.z1;
