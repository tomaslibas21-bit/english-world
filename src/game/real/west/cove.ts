// Slate Cove, west of the town's edge: the shore's slate as a headland with two cave mouths, the ring of standing stones in its dry wall, the stair up to the arch. All sizes and places
// are the game's own (world/slateCovePlan.ts): one walks there by its floors and walls. Shapes in code only; they take the light that lies on the ground at the town's edge, and shade each
// other by a height map of the place (`shaded`). hook.ts fetches this when one comes near.
import * as THREE from "three";
import { slateRune } from "../../world/slateRunes";
import { COVE_DOORS, COVE_GAP, COVE_TRAILS, MOUTH_UPRIGHTS, RING_DEBRIS, RING_GABLE, RING_STAIRS, RING_STONES, RING_WALLS, SLATE_COVE, STONE_RING, ringWallPoint } from "../../world/slateCovePlan";
import { Kit, rng, type RGB, type V3 } from "../kit";
import { beachGrass } from "../maple/s2-dunes";
import { MORE, materials, type Def, type Look } from "../materials";
import { FARO, ROCA, n3, shape, type Stone } from "../town/rocks";
import { arrived, standstill } from "../line";
import { squaresOf, squared } from "../squares";
import { THRIFT, short, slim } from "../thrift";
import type { Lump } from "../town/shapes";
import { View, type Sight } from "../view";

type P2 = [number, number];
/** How high the ground lies here (plan.ts `base`). */
const Y = 0.1, S = RING_STAIRS, B = SLATE_COVE;

/** The same rough stone as the lighthouse's ledge, but slate: blue-grey, split in thin beds that lie nearly level, never wet. `moss`: how much of it grows on what looks up; `whole`: how much
 *  of the cracks and the rust of a large stone it has (a cut block has nearly none: they would run on from one block into the next). */
const slate = (key: string, moss: number, whole: number): Def => ({ ...ROCA, more: { ...ROCA.more!, key, alb: ROCA.more!.alb!
  .replace("fine = rn(pr * 5.3 + 5.), n4 = rn(pr.yzx * 15. + 2.)", "fine = rn((pr + vec3(mid, big, mid - big) * .55) * 5.3 + 5.) * .58 + rn((pr.zxy + vec3(big, mid, big) * .5) * 8.9 + 1.) * .42, n4 = rn(pr.yzx * 15. + fine * 1.7)")
  .replace("float yb = pr.z * 4.7", "float yb = dot(p, vec3(.17, .93, .32)) * 8.6").replace("(fine - .5) * .45)", "(fine - .5) * .20)").replace("(fine - .5) * .018 * near1", "(fine - .5) * .010 * near1").replace("(.90 + .2 * layer * side + .1 * (1. - side))", "(.78 + .46 * layer * side + .24 * (1. - side))").replace("(layer - .5) * .008 * side", "(layer - .5) * .015 * side")
  .replace("(1. - .72 * crack)", `(1. - ${(0.62 * whole).toFixed(3)} * crack)`).replace("- crack * .03", `- crack * ${(0.022 * whole).toFixed(4)}`).replace("lev) * .45); /* (rust", `lev) * ${(0.34 * whole).toFixed(3)}); /* (rust`)
  .replace("float lev = p.y + .125 +", "float lev = 1.02 + .16 * p.y +").replace("vec3(.53, .52, .48), smoothstep(.60, .78,", "vec3(.40, .41, .38), .3 * smoothstep(.66, .84,")
  .replace("alb = c * mix(1.,", `c *= vec3(.72, .79, .84);
    { float ms = smoothstep(.30, .78, up + (mid - .5) * .55) * smoothstep(.41, .60, big * .52 + fine * .26 + mid * .22); c = mix(c, mix(vec3(.040, .055, .017), vec3(.125, .138, .042), fine * .6 + n4 * .4), ms * ${moss.toFixed(2)}); }
    alb = c * mix(1.,`) } });
MORE.slaterock = slate("slaterock", 0.85, 0.6); MORE.slatecut = slate("slatecut", 0.22, 0.12);

/** (on phones the large stones are made of larger faces) */ let coarse = 1;
const stone = (k: Kit, x: number, z: number, y: number, a: number, b: number, h: number, seed: number, o: Partial<Stone> = {}, lm = 3) => { const s: Stone = { x: x - FARO[0], z: z - FARO[1], y: Y + y, lo: -h, hi: h, a, b, turn: 0, tip: [0, 0], seed, n: 7, ...o, cell: (o.cell ?? 0.42) * coarse }, { rows, cols } = shape(s); k.grid("slaterock", rows, { cols, lm, flip: true, off: [0, 0] }); };
/** A split block of slate lying flat: five faces, no corner quite true. `y`: its underside. */
function block(k: Kit, x: number, y: number, z: number, l: number, h: number, d: number, rot: number, r: () => number, g = 1) {
  const c = Math.cos(rot), s = Math.sin(rot), j = () => (r() - 0.5) * Math.min(0.045, h * 0.22), at = (u: number, v: number, w: number): V3 => [x + u * c + w * s, y + v, z - u * s + w * c];
  const low = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, w]) => at(u * l / 2 + j(), 0, w * d / 2 + j())), top = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, w]) => at(u * l / 2 + j(), h + j() * 0.6, w * d / 2 + j())), t = g * (0.74 + r() * 0.5), w = (r() - 0.5) * 0.12, tint: RGB = [t * (1 + w), t, t * (1 - w)];
  for (let i = 0; i < 4; i++) k.grid("slatecut", [[low[i], low[(i + 1) % 4]], [top[i], top[(i + 1) % 4]]], { tint, lm: 2 });
  k.grid("slatecut", [[top[0], top[1]], [top[3], top[2]]], { tint, lm: 2 });
}
/** Dry masonry along a line of places: `lo` and `hi` say from where to where it goes up at each metre along it. A dark core stands inside it, so that nobody sees through. */
function* masonry(k: Kit, p: P2[], lo: (s: number) => number, hi: (s: number) => number, T: number, seed: number, long = 0.52) {
  const r = rng(seed), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const all = L[L.length - 1];
  const at = (s: number): { x: number; z: number; rot: number } => { let i = 1; while (i < p.length - 1 && L[i] < s) i++; const t = Math.max(0, Math.min(1, (s - L[i - 1]) / (L[i] - L[i - 1] || 1))), a = p[i - 1], b = p[i]; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, rot: Math.atan2(a[1] - b[1], b[0] - a[0]) }; };
  let top = -1e9, low = 1e9; for (let s = 0; s <= all; s += 0.2) { top = Math.max(top, hi(s)); low = Math.min(low, lo(s)); }
  for (let y = low; y < top; ) { const h = 0.115 + r() * 0.115; for (let s = -r() * long * 0.7; s < all; ) { const l = long * (0.55 + r() * 1.0), a = Math.max(0, s), b = Math.min(all, s + l), m = (a + b) / 2; s += l; if (b - a < 0.08 || y + h * 0.5 > hi(m) || y + h < lo(m)) continue; const q = at(m), up = Math.min(h, hi(m) + 0.09 - y); block(k, q.x + (r() - 0.5) * 0.03, Y + y, q.z + (r() - 0.5) * 0.03, b - a - 0.012, up - 0.008, T + (r() - 0.5) * 0.07, q.rot + (r() - 0.5) * 0.05, r); } y += h; yield; }
  const n = Math.max(1, Math.round(all / 0.9)); for (let i = 0; i < n; i++) { const a = at(all * i / n + 0.001), b = at(all * (i + 1) / n), h = Math.min(hi(all * i / n), hi(all * (i + 1) / n), hi(all * (i + 0.5) / n)) - 0.12, l = Math.max(low, Math.min(lo(all * i / n), lo(all * (i + 1) / n))); if (h - l < 0.1) continue; const x = Math.sin(a.rot) * (T / 2 - 0.07), z = Math.cos(a.rot) * (T / 2 - 0.07); for (const s of [1, -1]) k.grid("plain", [[[a.x + x * s, Y + l, a.z + z * s], [b.x + x * s, Y + l, b.z + z * s]], [[a.x + x * s, Y + h, a.z + z * s], [b.x + x * s, Y + h, b.z + z * s]]], { tint: [0.012, 0.013, 0.015], lm: 0.5, flip: s < 0, noCast: true }); }
}
/** A standing stone: split from its bed, narrower towards the top, which slopes. */
function menhir(k: Kit, x: number, z: number, w: number, h: number, d: number, rot: number, seed: number) {
  const r = rng(seed), c = Math.cos(rot), s = Math.sin(rot), N = 22, slope = (r() - 0.5) * 0.7, lean: P2 = [(r() - 0.5) * 0.05, (r() - 0.5) * 0.06], rows: V3[][] = [], cols: number[] = [], M = Math.ceil(h / 0.24);
  const ring = (y: number, q: number, g: number) => rows.push(Array.from({ length: N + 1 }, (_, i): V3 => { const a = -(i % N) / N * Math.PI * 2, C = Math.cos(a), D = Math.sin(a), e = (v: number) => Math.sign(v) * Math.abs(v) ** 0.42, u = e(C) * w / 2 * q, v = e(D) * d / 2 * (0.4 + 0.6 * q), n = (n3(u * 1.7 + seed, y * 1.9, v * 1.7) - 0.5) * 0.17 + (n3(u * 5.1, y * 4.3 + seed, v * 5.1) - 0.5) * 0.06, f = 1 + n / Math.max(0.3, Math.hypot(u, v)), X = u * f + lean[0] * y, W = v * f + lean[1] * y, Q = y + (y > h * 0.55 ? slope * u * (y / h) : 0); cols.push(g, g, g); return [x + X * c + W * s, Y + Q, z - X * s + W * c]; }));
  for (let j = 0; j <= M; j++) { const t = j / M; ring(-0.15 + t * (h + 0.05), (1.02 - 0.2 * t * t) * (t > 0.93 ? 0.93 : 1), 0.86 + 0.16 * t); } ring(h * 0.985, 0.62, 1.05); ring(h, 0.02, 1.05);
  k.grid("slaterock", rows, { cols, lm: 5, off: [0, 0] });
}

/** All of the cove as pieces (bit by bit). */
export function* coveKit(phone = false): Generator<void, Kit> {
  const k = new Kit(), r = rng(28651); coarse = phone ? 1.6 : 1;
  // ---- the ground: short turf, its edge falling to the meadow and the sand; the ways of trodden shingle with a slab here and there
  { const X0 = B.minX - 1.1, X1 = B.maxX + 0.02, Z0 = B.minZ - 1.3, Z1 = B.maxZ + 1.4, n = 58, m = 58; k.grid("grass", Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i): V3 => { const x = X0 + ((X1 - X0) * i) / n, z = Z1 + ((Z0 - Z1) * j) / m, e = Math.min(x - X0, z - Z0, Z1 - z); return [x, Y - 0.25 * Math.max(0, 1 - e / 0.8) ** 1.5 + (e > 1.2 ? (n3(x * 0.5, 3, z * 0.5) - 0.5) * 0.016 : 0), z]; })), { lm: 2, noCast: true, tint: [0.86, 0.95, 0.72], off: [X0, -Z1] }); }
  yield;
  const strip = (p: readonly (readonly number[])[], w: number, up: number, seed: number) => { const q: P2[] = [], R = rng(seed); p.forEach((a, i) => { const b = p[i + 1]; if (!b) { q.push([a[0], a[1]]); return; } const l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = Math.max(1, Math.round(l / 0.3)); for (let j = 0; j < c; j++) q.push([a[0] + ((b[0] - a[0]) * j) / c, a[1] + ((b[1] - a[1]) * j) / c]); }); for (let t = 0; t < 7; t++) for (let i = 1; i < q.length - 1; i++) { q[i][0] = (q[i - 1][0] + 2 * q[i][0] + q[i + 1][0]) / 4; q[i][1] = (q[i - 1][1] + 2 * q[i][1] + q[i + 1][1]) / 4; }
    const rows = [-1, -0.5, 0, 0.5, 1].map((s) => q.map((c, i): V3 => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = s * (w / 2 + (n3(i * 0.31, s * 2 + seed, 4) - 0.5) * 0.75 + (n3(i * 0.93, s * 2 + seed, 9) - 0.5) * 0.22); return [c[0] - ((b[1] - a[1]) / u) * d, Y + up - (Math.abs(s) === 1 ? 0.012 : 0), c[1] + ((b[0] - a[0]) / u) * d]; })), a = rows[0][0], b = rows[4][0], c = rows[0][1], turn = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) > 0;
    k.grid("soil", rows, { tint: [1.72, 1.66, 1.5], lm: 3, noCast: true, flip: !turn, off: [q[0][0], q[0][1]] });
    for (let i = 2; i < q.length - 1; i += 2 + Math.floor(R() * 4)) { const x = q[i][0] + (R() - 0.5) * w * 0.7, z = q[i][1] + (R() - 0.5) * w * 0.7; block(k, x, Y + up - 0.05, z, 0.32 + R() * 0.45, 0.055 + R() * 0.02, 0.24 + R() * 0.3, R() * 3, R, 1.25); } };
  for (const [i, t] of COVE_TRAILS.entries()) { strip(i === 2 ? [...t, [-123.4, -48.2], [-126, -48.9], [-126, -49.62]] : t, i === 2 ? 1.7 : 2.3, 0.016 + i * 0.004, 77 + i); yield; }
  // ---- the ring: its wall in three pieces, the posts of its gate, what has fallen, the seven stones
  for (const [n, arc] of RING_WALLS.entries()) { const L = (arc.to - arc.from) * arc.radius, m = Math.ceil(L / 0.4), p = Array.from({ length: m + 1 }, (_, i): P2 => { const q = ringWallPoint(arc, arc.from + ((arc.to - arc.from) * i) / m); return [q.x, q.z]; }), hi = (s: number) => { const q = ringWallPoint(arc, arc.from + ((arc.to - arc.from) * s) / L), e = Math.min(1, (arc.start === "rubble" ? s : 9) / 1.3, (arc.end === "rubble" ? L - s : 9) / 1.3); return (q.low ? 0.27 : 0.72 + 0.3 * n3(s * 0.55, 3 + n * 7, 1.5)) * (0.35 + 0.65 * Math.max(0, e)); }; yield* masonry(k, p, () => -0.04, hi, 0.58, 900 + n * 13);
    for (const [angle, end] of [[arc.from, arc.start], [arc.to, arc.end]] as const) { const q = ringWallPoint(arc, angle), rot = Math.PI / 2 - angle; if (end === "gate") menhir(k, q.x, q.z, 0.72, arc.start === "gate" ? 1.5 : 1.78, 0.6, rot + 0.1, 40 + n); if (end === "rubble") for (let i = 0; i < 6; i++) block(k, q.x + (r() - 0.5) * 1.1, Y - 0.03, q.z + (r() - 0.5) * 1.1, 0.3 + r() * 0.3, 0.1 + r() * 0.08, 0.24 + r() * 0.2, r() * 6, r); } yield; }
  for (const { x, z, r: q, angle } of RING_DEBRIS) for (let i = 0; i < 4; i++) block(k, x + (r() - 0.5) * 0.8, Y - 0.02 + (i > 2 ? 0.1 : 0), z + (r() - 0.5) * 0.8, q * (1.3 + r()), 0.1 + r() * 0.07, q * (1 + r() * 0.8), angle + r(), r);
  for (const [i, s] of RING_STONES.entries()) { yield; menhir(k, s.x, s.z, s.w * 1.04, s.h, s.d * 1.05, s.rot, 11 + i * 7); if (!("rune" in s)) continue; const y0 = s.h * 0.62, size = 0.74; k.at(s.x, Y, s.z, s.rot, () => { for (const [ax, ay, bx, by] of slateRune(s.rune)) { const p = (x: number, y: number, d: number): V3 => [((x - 64) * size) / 128, y0 + ((64 - y) * size) / 128, s.d * 0.525 + 0.012 + d]; k.tube("plain", [p(ax, ay, 0), p((ax + bx) / 2, (ay + by) / 2, 0.012), p(bx, by, 0)], 0.017, 5, { tint: [0.018, 0.022, 0.024], lm: 0.5, noCast: true }); k.tube("plain", [p(ax, ay - 2.2, 0.004), p(bx, by - 2.2, 0.004)], 0.006, 4, { tint: [0.30, 0.34, 0.32], lm: 0.4, noCast: true, fine: true }); } }); } yield;
  // ---- the stair: treads of split slabs between two walls that rise with it, up to a landing under the arch
  { const d = (S.foot - S.top) / S.treads; for (let i = 0; i < S.treads; i++) { const y = (i + 1) * (S.rise / S.treads), z = S.foot - (i + 0.5) * d; let x = -S.half; while (x < S.half - 0.05) { const l = Math.min(S.half - x, 0.7 + r() * 0.9), w = S.half - x - l < 0.35 ? S.half - x : l; block(k, S.x + x + w / 2, Y + y - 0.13 - 0.045 * r() * 0, z - 0.02, w - 0.012, 0.13, d + 0.09, 0, r, 1.12); x += w; } k.grid("slatecut", [[[S.x - S.half, Y + y - 0.3, z + d / 2 - 0.035], [S.x + S.half, Y + y - 0.3, z + d / 2 - 0.035]], [[S.x - S.half, Y + y - 0.12, z + d / 2 - 0.035], [S.x + S.half, Y + y - 0.12, z + d / 2 - 0.035]]], { tint: [0.45, 0.45, 0.45], lm: 2 }); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) block(k, S.x - S.half + (i + 0.5) * (2 * S.half / 3), Y + S.rise - 0.12, S.top - (j + 0.5) * 0.5, 2 * S.half / 3 - 0.014, 0.12, 0.49, 0, r, 1.1); yield;
    const crown = (z: number) => S.rise * Math.min(1, Math.max(0, (S.foot - z) / (S.foot - S.top)));
    for (const s of [-1, 1]) { const x = S.x + s * (S.half + 0.18), L = S.foot - S.back + 0.34; yield* masonry(k, [[x, S.foot + 0.1], [x, S.back - 0.24]], () => -0.05, (q) => 0.72 + crown(S.foot + 0.1 - q) - 0.06, 0.4, 700 + s * 9, 0.6); void L; for (let q = 0.12; q < 7.3; q += 0.56) { const z = S.foot + 0.1 - q, a = q > 0.1 && z > S.top ? Math.atan2(S.rise, S.foot - S.top) : 0; const c = Math.cos(a), t = Math.sin(a), y = 0.72 + crown(z) - 0.02, u = (e: number, h: number): V3 => [0, y + e * t + h * c, z - e * c + h * t], l = 0.545 / 2, w = 0.25; const side = (X: number): V3[][] => [[u(-l, a ? -0.34 : -0.12), u(l, a ? -0.34 : -0.12)], [u(-l, 0), u(l, 0)], [u(-l, 0.085), u(l, 0.085)]].map((R) => R.map((p): V3 => [x + X, Y + p[1], p[2]])); const g = 0.95 + r() * 0.4, tint: RGB = [g, g, g]; k.grid("slatecut", side(w), { tint, lm: 2 }); k.grid("slatecut", side(-w), { tint, lm: 2, flip: true }); for (const e of [-l, l]) k.grid("slatecut", [[[x - w, Y + u(e, -0.12)[1], u(e, -0.12)[2]], [x + w, Y + u(e, -0.12)[1], u(e, -0.12)[2]]], [[x - w, Y + u(e, 0.085)[1], u(e, 0.085)[2]], [x + w, Y + u(e, 0.085)[1], u(e, 0.085)[2]]]], { tint, lm: 2, flip: e > 0 }); k.grid("slatecut", [[[x - w, Y + u(-l, 0.085)[1], u(-l, 0.085)[2]], [x + w, Y + u(-l, 0.085)[1], u(-l, 0.085)[2]]], [[x - w, Y + u(l, 0.085)[1], u(l, 0.085)[2]], [x + w, Y + u(l, 0.085)[1], u(l, 0.085)[2]]]], { tint, lm: 3 }); } } yield;
    // the gable behind the landing, two piers on it, a lintel with a round back and the stone that rides on it
    const G = RING_GABLE, line: P2[] = [[G.x - G.w / 2, G.z], [G.x + G.w / 2, G.z]]; yield* masonry(k, line, () => -0.05, () => S.rise + 0.68, G.d, 811, 0.62); for (const s of [-1, 1]) yield* masonry(k, [[G.x + s * 0.34, G.z], [G.x + s * 2.2, G.z]], () => S.rise + 0.66, () => S.rise + 1.9, G.d * 0.98, 820 + s, 0.55);
    stone(k, G.x, G.z, S.rise + 2.12, 1.42, 0.36, 0.2, 61, { n: 6, cell: 0.24, flat: 0.5, under: true }); stone(k, G.x, G.z, S.rise + 2.62, 0.86, 0.34, 0.34, 62, { n: 7, cell: 0.24, under: true, tip: [0.02, 0.05] }); for (const s of [-1, 1]) stone(k, G.x + s * 1.5, G.z, S.rise + 2.0, 0.78, 0.35, 0.13, 63 + s, { n: 6, cell: 0.26, under: true }); } yield;
  // ---- the two mouths: a pair of tall stones each, a lintel, the hill over and behind it, and the dark way in
  for (const door of Object.values(COVE_DOORS)) {
    const main = door.id === "main", { width: w, height: h } = door, rot = main ? Math.PI / 2 : 0, at = (u: number, d: number): P2 => [door.x + u * Math.cos(rot) + d * Math.sin(rot), door.z - u * Math.sin(rot) + d * Math.cos(rot)], put = (u: number, y: number, d: number, a: number, b: number, H: number, seed: number, o: Partial<Stone> = {}) => { const [x, z] = at(u, d); stone(k, x, z, y, a, b, H, seed, { turn: rot + (o.turn ?? 0), ...o, ...(o.turn === undefined ? {} : { turn: rot + o.turn }) }); };
    const s0 = main ? 500 : 540; for (const s of [-1, 1]) { yield; put(s * (w / 2 + 0.78), 1.62, -0.7, 0.82, 0.76, 1.95, s0 + 2 + s, { n: 7, cell: 0.36, tip: [0.02, -s * 0.045] }); put(s * (w / 2 + 1.5), 1.5, -1.6, 1.3, 1.05, 2.15, s0 + 6 + s, { n: 8, cell: 0.45, tip: [-0.05, s * 0.06] }); put(s * (w / 2 + 2.5), 0.9, -1.2 - 0.4 * s, 1.15, 0.95, 1.5, s0 + 9 + s, { cell: 0.42, turn: 0.5 * s, tip: [0.1, s * 0.12] }); }
    yield; put(0.15, h + 0.82, -0.85, w / 2 + 1.35, 0.95, 0.84, s0 + 14, { n: 7, cell: 0.36, flat: 0.6, under: true, tip: [-0.05, 0.03] }); put(-0.3, h + 1.9, -2.3, w / 2 + 1.8, 1.9, 0.95, s0 + 15, { n: 8, cell: 0.5, under: true, tip: [-0.1, -0.05] }); put(0.4, main ? 2.6 : 2.0, main ? -5.3 : -5.0, w / 2 + 2.6, 1.9, main ? 3.7 : 2.9, s0 + 16, { n: 9, cell: 0.62 });
    yield; for (const [u, d, a, b, H] of main ? [[-3.6, -2.6, 1.7, 1.5, 2.6], [3.5, -2.8, 1.9, 1.6, 2.9], [-5.4, -3.2, 1.6, 1.8, 2.0], [5.3, -3.4, 1.7, 1.6, 2.3]] : [[-3.4, -2.6, 1.6, 1.5, 2.3], [3.2, -2.5, 1.5, 1.4, 2.1], [4.9, -2.4, 1.4, 1.2, 1.5], [-5.2, -2.5, 1.5, 1.3, 1.6]]) put(u, H * 0.55, d, a, b, H, s0 + 20 + Math.round(u * 3), { n: 8, cell: 0.55, tip: [0.05, u * 0.012] });
    // (the way in: rock that gets darker, and at its end nothing)
    const arch: P2[] = [[-w / 2 - 0.18, -0.05], [-w / 2 - 0.26, h * 0.5], [-w / 2 + 0.12, h * 0.9], [-w * 0.18, h + 0.1], [w * 0.2, h + 0.06], [w / 2 - 0.16, h * 0.86], [w / 2 + 0.24, h * 0.48], [w / 2 + 0.16, -0.05]], dark = [0.55, 0.2, 0.05, 0.01], cols: number[] = [], rows = [0.05, -0.8, -1.7, -2.9].map((d, i) => arch.map(([u, y], j): V3 => { const q = 1 - i * 0.07, [x, z] = at(u * q + (n3(i * 1.3, j, 5) - 0.5) * 0.2, d); cols.push(dark[i], dark[i], dark[i]); return [x, Y + y * q, z]; })); k.grid("slaterock", rows, { cols, lm: 3, noCast: true, flip: true });
    { const [x, z] = at(0, -2.85); k.at(x, Y, z, rot, () => k.rect("plain", [-w / 2 - 0.4, -0.1, 0], [w + 0.8, 0, 0], [0, h + 0.4, 0], { tint: [0.004, 0.005, 0.006], lm: 0.5, noCast: true })); const c2: number[] = [], fl = [0.8, 0.3, 0.07, 0.02]; const floor = [0.4, -0.7, -1.7, -2.85].map((d, i) => [-w / 2 - 0.1, 0, w / 2 + 0.1].map((u): V3 => { const [a, b] = at(u, d); c2.push(fl[i], fl[i], fl[i]); return [a, Y + 0.03, b]; })); k.grid("soil", floor, { cols: c2, tint: [1.25, 1.08, 0.8], lm: 2, noCast: true }); }
    yield;
  }
  MOUTH_UPRIGHTS.forEach((q, i) => menhir(k, q.x, q.z, q.w * 1.05, q.h, q.d * 1.05, q.rot, 91 + i));
  // ---- broken slate along the three edges and beside the way in
  let seed = 200; function* edge(ax: number, az: number, bx: number, bz: number, out: P2) { const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 1.65); for (let i = 0; i < n; i++) { const t = (i + 0.5 + (r() - 0.5) * 0.4) / n, h = 0.3 + r() * 0.34, o = r() * 0.35; stone(k, ax + (bx - ax) * t + out[0] * o, az + (bz - az) * t + out[1] * o, h * 0.55, 0.85 + r() * 0.45, 0.42 + r() * 0.2, h, seed++, { turn: Math.atan2(az - bz, bx - ax) + (r() - 0.5) * 0.35, tip: [(r() - 0.5) * 0.24, (r() - 0.5) * 0.2], n: 6 + Math.floor(r() * 2), cell: 0.34, chop: 1.2 }, 2); if (r() < 0.4) stone(k, ax + (bx - ax) * t + (r() - 0.5) * 0.9 - out[0] * 0.5, az + (bz - az) * t + (r() - 0.5) * 0.9 - out[1] * 0.5, 0.06, 0.24 + r() * 0.2, 0.18 + r() * 0.12, 0.14, seed++, { turn: r() * 6, tip: [(r() - 0.5) * 0.5, (r() - 0.5) * 0.5], n: 5, cell: 0.24 }, 2); yield; } }
  yield* edge(B.minX - 0.35, B.minZ, B.minX - 0.35, B.maxZ, [-1, 0]); yield* edge(B.minX, B.minZ - 0.45, B.maxX, B.minZ - 0.45, [0, -1]); yield; yield* edge(B.minX, B.maxZ + 0.4, B.maxX, B.maxZ + 0.4, [0, 1]); yield* edge(B.maxX - 0.75, B.minZ, B.maxX - 0.75, COVE_GAP.z - COVE_GAP.width / 2 - 0.55, [1, 0]); yield* edge(B.maxX - 0.75, COVE_GAP.z + COVE_GAP.width / 2 + 0.55, B.maxX - 0.75, B.maxZ, [1, 0]); yield;
  // ---- the headland: four rows of crags, each higher than the one before it, down to the bend of the road
  { const q = rng(53117); for (let row = 0; row < 13; row++) { const z = B.minZ - 4 + row * 1.7; for (const [x, w, h, d, c] of [[-144.2 - q() * 1.2, 1.7 + q() * 0.8, 1.3 + q() * 0.7, 1.5 + q() * 0.7, 0.5], [-148.7 - q() * 1.5, 2.4 + q(), 2.6 + q() * 1.3, 2.1 + q(), 0.75], [-154 - q() * 2, 3.1 + q() * 1.2, 5 + q() * 2, 2.8 + q() * 1.2, 1.05], [-160.5 - q() * 2, 4 + q() * 1.5, 6.6 + q() * 2.2, 3.5 + q() * 1.5, 1.4]] as [number, number, number, number, number][]) if (!(row % 2 && c > 1.2)) stone(k, x, z + (q() - 0.5) * 1.6 + (c > 0.6 ? 0.7 : 0), h * 0.72, w, d, h, seed++, { turn: q() * 6.28, tip: [(q() - 0.5) * 0.16, (q() - 0.5) * 0.16], n: 8, cell: c, chop: 1.3 }, 1); yield; } stone(k, -151.4, -46.8, 1.9, 2.3, 2.1, 2.7, seed++, { n: 8, cell: 0.7 }, 1); }
  // ---- grass where nobody walks: at the feet of the stones and along the edges
  for (const s of RING_STONES) for (let i = 0; i < 2; i++) beachGrass(k, s.x + (r() - 0.5) * 1.3, Y, s.z + (r() - 0.5) * 1.3, 0.5 + r() * 0.35, Math.round(s.x * 7) + i);
  for (let i = 0; i < 24; i++) { const side = i % 3, t = r(), x = side === 0 ? B.minX + 0.5 + r() * 0.6 : B.minX + 2 + t * 25, z = side === 0 ? B.minZ + 6 + t * 18 : side === 1 ? B.minZ + 0.5 + r() * 0.5 : B.maxZ - 0.5 - r() * 0.5; if (side === 1 && x > -124.5 && x < -117.5) continue; beachGrass(k, x, Y, z, 0.55 + r() * 0.5, 900 + i); yield; }
  // The omitted blades of grass do not cast a shadow. Don't shade them or keep them for the camera.
  if (phone) k.pieces = k.pieces.filter((p) => !p.o.pc);
  yield* shaded(k); return k;
}

/** How much of the sky each point sees over what stands round it (a height map of the place, a dozen rays from each point), written into its colour. */
function* shaded(k: Kit): Generator<void, void> {
  const C = 0.25, X0 = -170, Z0 = -78, W = Math.round(60 / C), D = Math.round(38 / C), H = new Float32Array(W * D).fill(-1), cell = (x: number, z: number) => { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); return i < 0 || j < 0 || i >= W || j >= D ? -1 : j * W + i; }; let n = 0;
  for (const p of k.pieces) { if (p.o.noCast || p.o.fine || p.mat !== "slaterock") continue; for (let i = 0; i < p.idx.length; i += 3) { const [a, b, c] = [p.idx[i] * 3, p.idx[i + 1] * 3, p.idx[i + 2] * 3], q = p.pos, x0 = Math.min(q[a], q[b], q[c]), x1 = Math.max(q[a], q[b], q[c]), z0 = Math.min(q[a + 2], q[b + 2], q[c + 2]), z1 = Math.max(q[a + 2], q[b + 2], q[c + 2]), den = (q[b + 2] - q[c + 2]) * (q[a] - q[c]) + (q[c] - q[b]) * (q[a + 2] - q[c + 2]);
    for (let x = Math.floor((x0 - X0) / C); x <= (x1 - X0) / C; x++) for (let z = Math.floor((z0 - Z0) / C); z <= (z1 - Z0) / C; z++) { if (x < 0 || z < 0 || x >= W || z >= D) continue; const px = X0 + (x + 0.5) * C, pz = Z0 + (z + 0.5) * C; let y = Math.max(q[a + 1], q[b + 1], q[c + 1]); if (Math.abs(den) > 1e-6 && x1 - x0 > C) { const u = ((q[b + 2] - q[c + 2]) * (px - q[c]) + (q[c] - q[b]) * (pz - q[c + 2])) / den, v = ((q[c + 2] - q[a + 2]) * (px - q[c]) + (q[a] - q[c]) * (pz - q[c + 2])) / den, w = 1 - u - v; if (u < -0.3 || v < -0.3 || w < -0.3) continue; y = Math.min(y, Math.max(0, u) * q[a + 1] + Math.max(0, v) * q[b + 1] + Math.max(0, w) * q[c + 1] + 0.05); } const g = z * W + x; if (y > H[g]) H[g] = y; } if ((n += 3) > 3000) { n = 0; yield; } } }
  const rays = Array.from({ length: 16 }, (_, i): V3 => { const a = i * 2.39996, y = 0.12 + 0.86 * ((i + 0.5) / 16), s = Math.sqrt(1 - y * y); return [Math.cos(a) * s, y, Math.sin(a) * s]; }), far = [0.3, 0.55, 0.9, 1.5, 2.6, 4.4];
  for (const p of k.pieces) { const m = p.pos.length / 3, cols = p.o.cols ?? new Array<number>(m * 3).fill(1); for (let i = 0; i < m; i++) { const nx = p.nor[i * 3], ny = p.nor[i * 3 + 1], nz = p.nor[i * 3 + 2], x = p.pos[i * 3] + nx * 0.12, y = p.pos[i * 3 + 1] + ny * 0.12 + 0.02, z = p.pos[i * 3 + 2] + nz * 0.12; let sum = 0, open = 0; for (const [a, b, c] of rays) { const w = Math.max(0, a * nx + b * ny + c * nz) + 0.06; sum += w; let free = true; for (const t of far) { const g = cell(x + a * t, z + c * t); if (g >= 0 && H[g] > y + b * t + 0.06) { free = false; break; } } if (free) open += w; } const q = 0.34 + 0.66 * (sum ? open / sum : 1); cols[i * 3] *= q; cols[i * 3 + 1] *= q; cols[i * 3 + 2] *= Math.min(1, q * 1.02); if ((n += 12) > 3000) { n = 0; yield; } } p.o = { ...p.o, cols }; }
}

export interface Cove { group: THREE.Group; /** what the camera must not go through */ view: View; dispose(): void }

/** Use the town's squares even though these meshes arrive after the town's Detail list has been made.
 *  That keeps the paths at every distance, but fine grass and the little bright rims on the runes only near the eye. */
function* shapes(phone: boolean, mat: (name: string) => THREE.Material, thrift: boolean) {
  const k = yield* coveKit(phone);
  const group = yield* k.making(mat, 2048, 0, phone, phone, true, true, true);
  if (thrift) for (const m of group.children as THREE.Mesh[]) { short(m.geometry); yield; }
  yield;
  const view = new View([k], -172, -80, -108, -40);
  return { group, view };
}

/** The heavy part (including View's triangle index) can run beside the page, as for the town.
 *  Only arrays cross over. The page supplies the actual materials and their shared textures. */
type Part = Pick<Lump, "name" | "mat" | "at" | "x" | "ball" | "cast" | "fine" | "sq">;
interface Packed { parts: Part[]; sight: Sight }
const WORK = "slate-cove";
if (typeof self !== "undefined" && typeof document === "undefined" && self.name === WORK) {
  self.onmessage = ({ data: phone }: MessageEvent<boolean>) => {
    const making = shapes(phone, (name) => new THREE.MeshBasicMaterial({ name }), true);
    let next = making.next(), last = performance.now();
    while (!next.done) {
      // A slow device can still be making progress while a jump to the Cove is covered.
      if (performance.now() - last > 1000) { self.postMessage(null); last = performance.now(); }
      next = making.next();
    }
    const { group, view } = next.value;
    const parts = (group.children as THREE.Mesh[]).map((m): Part => {
      const g = m.geometry, b = g.boundingSphere!;
      return {
        name: m.name, mat: (m.material as THREE.Material).name, cast: m.castShadow, fine: !!m.userData.fine,
        ball: [b.center.x, b.center.y, b.center.z, b.radius], sq: squaresOf(m), x: g.index!.array,
        at: Object.entries(g.attributes).map(([k, a]) => [k, a.array, a.itemSize, a.normalized, a instanceof THREE.Float16BufferAttribute]),
      };
    });
    const data: Packed = { parts, sight: view.sight }, buffers = new Set<ArrayBuffer>();
    for (const p of parts) {
      for (const [, a] of p.at) buffers.add(a.buffer as ArrayBuffer);
      buffers.add(p.x.buffer as ArrayBuffer);
    }
    const { t, from, list } = data.sight;
    for (const a of [t, from, list]) buffers.add(a.buffer as ArrayBuffer);
    self.postMessage(data, { transfer: [...buffers] });
  };
}

/** Reuse this very module and its imports from the page's cache instead of shipping another copy of three.js. */
export function beside(phone: boolean, signal: AbortSignal): Promise<Packed | null> {
  if (typeof Worker === "undefined" || signal.aborted) return Promise.resolve(null);
  return new Promise((ok) => {
    let w: Worker;
    try { w = new Worker(import.meta.url, { type: "module", name: WORK }); } catch { ok(null); return; }
    const end = (data: Packed | null) => {
      unwatch();
      signal.removeEventListener("abort", stop);
      w.terminate();
      ok(data);
    };
    const stop = () => end(null), unwatch = standstill(stop);
    signal.addEventListener("abort", stop);
    w.onmessage = (e: MessageEvent<Packed | null>) => { arrived(); if (e.data) end(e.data); };
    w.onerror = (e) => { e.preventDefault(); console.warn("the cove, beside the page", e.message); stop(); };
    w.onmessageerror = stop;
    w.postMessage(phone);
  });
}

function* unpack(data: Packed, mat: (name: string) => THREE.Material) {
  const group = new THREE.Group();
  for (const p of data.parts) {
    const g = new THREE.BufferGeometry(), [x, y, z, r] = p.ball;
    for (const [k, a, n, unit, half] of p.at) g.setAttribute(k, half ? new THREE.Float16BufferAttribute(a as Uint16Array, n) : new THREE.BufferAttribute(a, n, unit));
    g.setIndex(new THREE.BufferAttribute(p.x, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r);
    const m = new THREE.Mesh(g, mat(p.mat));
    m.name = p.name; m.castShadow = p.cast; m.receiveShadow = true; m.matrixAutoUpdate = false;
    if (p.fine) m.userData.fine = true;
    if (p.sq) { m.userData.squares = p.sq.box.length / 6; squared(m, p.sq); }
    group.add(m);
    yield;
  }
  return { group, view: View.of(data.sight) };
}

/** The cove as meshes for this device. The sample and pages without a worker use the same generator directly. */
export function* makeCove(look: Look, data?: Packed | null): Generator<void, Cove> {
  const mats = materials({ ...look, lightMap: null, open: true });
  const { group, view } = yield* (data ? unpack(data, mats) : shapes(look.tier === "phone", mats, THRIFT.on));
  group.name = "real-cove";
  for (const o of group.children) o.updateMatrix();
  slim(group);
  return { group, view, dispose() {
    group.removeFromParent();
    const used = new Set<THREE.Material>();
    for (const m of group.children as THREE.Mesh[]) { m.geometry.dispose(); used.add(m.material as THREE.Material); }
    for (const m of used) m.dispose();
  } };
}
