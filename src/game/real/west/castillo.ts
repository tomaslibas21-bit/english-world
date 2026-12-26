// The castillo on the rocky point: three stepped tiers, the stairs between their balustrades, the temple on top with its dark room, the
// frieze, the broken roof crest; and the small shrine lower down. All in the ruins' own metres (RU's middle is 0, 0; z grows to the land).
import type { Kit, RGB, V3 } from "../kit";
import { carve, glyph, hummingbird, lord, signs, waves } from "./carving";
import { RU, type P2 } from "./plan";
import { laid, lump, n3, paving, rect, wall, type Course } from "./stone";

const S = RU.stairs, SLOPE = S.rise / (S.foot - S.top);
/** how high the slope through the steps' middles is */
export const slope = (z: number) => Math.min(S.rise, Math.max(0, (S.foot - z) * SLOPE));
/** Each tier: x from the middle, z from and to, foot, top. */
export const TIERS: { x: number; z0: number; z1: number; y0: number; y1: number }[] = [{ x: 6.5, z0: -8, z1: 1.7, y0: 0.9, y1: 3.1 }, { x: 5, z0: -7.3, z1: 0.6, y0: 3.1, y1: 4.3 }, { x: 3.86, z0: -6.6, z1: -0.5, y0: 4.3, y1: 5.3 }];
/** Courses that fill a height, and a moulding on top of them. */
const fill = (h: number, seed: number, base = 0.05, cap = 0.15, capH = 0.23): Course[] => { const m = h - capH - 0.13, n = Math.round(m / 0.33), C: Course[] = []; let left = m; for (let i = 0; i < n; i++) { const q = i === n - 1 ? left : (m / n) * (0.86 + 0.28 * n3(seed, i * 1.7, 3)); left -= q; C.push({ h: q, out: i === 0 ? base : 0, len: i === 0 ? [0.5, 0.9] : [0.3, 0.6] }); } return [...C, { h: 0.13, out: -0.035, len: [0.3, 0.7], tone: 0.9 }, { h: capH, out: cap, len: [0.45, 0.85], tone: 1.05, rough: 1.2 }]; };

/** How high a tier still stands there: its corners have come down here and there. */
const FALLEN = [[1.25, 0.75, 1.4, 0.8, 0.7, 0.22, 1.0, 0.55], [1.25, 0.42, 1.4, 0.8, 0.7, 0.5, 1.0, 0.55], [1.0, 0.4, 1.4, 0.7, 0.6, 0.2, 1.0, 0.5]];
export function tierTop(i: number, x: number, z: number): number { const t = TIERS[i], F = FALLEN[i]; let y = t.y1 + (n3(x * 1.3 + i * 9, 1, z * 1.3) - 0.5) * 0.07; [[-t.x, t.z1], [t.x, t.z0], [t.x, t.z1], [-t.x, t.z0]].forEach(([a, b], j) => { const q = Math.max(0, 1 - Math.hypot(x - a, z - b) / F[j * 2]); y -= F[j * 2 + 1] * Math.min(1, q * 1.5) * (0.55 + 0.9 * n3(x * 2.3, i, z * 2.3)); }); return y; }
export function* buildCastillo(k: Kit): Generator<void> {
  for (const [i, t] of TIERS.entries()) {
    const top = (x: number, z: number) => tierTop(i, x, z);
    wall(k, rect(-t.x, t.z0, t.x, t.z1), t.y0, { seed: 100 + i * 31, courses: fill(t.y1 - t.y0, i * 7 + 1), lean: 0.07, worn: 0.075, miss: 0.02, damp: i === 0 ? 1.2 : 0.5, joint: 0.05, top, lm: 10 });
    const up = TIERS[i + 1], o = 0.12 - (t.y1 - t.y0) * 0.07, x1 = t.x + o, flat = (x: number, z: number) => Math.min(t.y1 - 0.012, top(x, z)) - 0.02; if (up) { const r = 0.08, pz: [number, number, number, number][] = [[-x1, up.z1 - r, x1, t.z1 + o], [-x1, t.z0 - o, x1, up.z0 + r], [-x1, up.z0 + r, -up.x + r, up.z1 - r], [up.x - r, up.z0 + r, x1, up.z1 - r]]; pz.forEach(([a, b, c, d], q) => paving(k, a, b, c, d, flat, { seed: 300 + i * 10 + q, lm: 8, damp: 0 })); } else paving(k, -x1, t.z0 - o, x1, t.z1 + o, flat, { seed: 340, lm: 9, row: [0.4, 0.62] }); yield;
  }
  yield* stairs(k); yield; yield* temple(k, 5.29); yield; crest(k, 8.72); yield; shrine(k, -8.4, -8); yield;
  // stones that have come down onto the terraces
  for (const [x, y, z, w, h, d, r] of [[-5.9, 3.1, 1.0, 0.52, 0.3, 0.4, 0.5], [-5.5, 3.1, 1.35, 0.34, 0.22, 0.3, 1.9], [4.55, 4.3, -0.1, 0.36, 0.24, 0.3, 0.8], [5.8, 3.1, -7.6, 0.6, 0.34, 0.42, 2.1], [-4.3, 4.3, 0.2, 0.42, 0.24, 0.34, 0.3], [5.9, 3.1, 0.9, 0.34, 0.2, 0.28, 2.6], [3.3, 5.3, -5.9, 0.42, 0.26, 0.32, 0.4]]) { const i = y > 5 ? 2 : y > 4 ? 1 : 0; lump(k, x, Math.min(y, tierTop(i, x, z)) - 0.06, z, w, h, d, r, Math.round(x * 91 + z * 17) + 500, { lm: 8 }); }
}

function* stairs(k: Kit): Generator<void> {
  const n = S.treads, run = (S.foot - S.top) / n, rise = S.rise / n, W = S.half;
  // each step: its front, its nose worn round, more in the middle where everybody has gone up, its top (its middle at the slope's height)
  for (let i = 0; i <= n; i++) {
    const y1 = i === n ? S.rise : (i + 0.5) * rise, y0 = i === 0 ? -0.12 : (i - 0.5) * rise, zf = S.foot - i * run, h = y1 - y0, deep = i === n ? 0.5 : run + 0.03, hollow = (x: number) => 0.024 * Math.exp(-((x + 0.15 * Math.sin(i * 1.7)) ** 2) / 0.5) * (i === n ? 0.4 : 1);
    laid(k, { L: W * 2, seed: 900 + i * 7, len: [0.45, 1.05], joint: 0.02, rough: 0.55, lm: 14, courses: [{ h: h + deep, vs: [[0.004, "j", 0.018], [0.03, "e"], [h * 0.55, "m"], [h - 0.028, "e"], [h + 0.004, "m", -0.01], [h + 0.03, "e", 0.0], [h + deep * 0.5, "m"], [h + deep, "j", 0.012]] }], map: (s, v, out) => { const x = s - W; return v <= h ? [x, y0 + v - hollow(x) * (v / h), zf + out] : [x, y1 + out - hollow(x), zf - (v - h)]; } });
  }
  yield;
  // the balustrades: a wall outside from the ground up to the slope, a coping of long stones, a lower face inside
  for (const s of [-1, 1]) {
    const a = 1.7, b = 2.3, z1 = S.foot + 0.42, z0 = S.top - 0.12, up = 0.5, top = (z: number) => Math.min(S.rise + 0.34, Math.max(0.62, (S.foot - z) * SLOPE + up)), side = s < 0 ? -b : b, path: P2[] = s < 0 ? [[-b, z0], [-b, z1], [-a, z1]] : [[a, z1], [b, z1], [b, z0]];
    // Keep the clipped courses in order within 5 mm of the cut under the coping. A single cut plane piles up all their faces.
    wall(k, path, -0.12, { closed: false, seed: 700 + s, courses: Array.from({ length: 17 }, (_, i) => ({ h: 0.3 + 0.09 * n3(i * 1.3, s, 4), out: i === 0 ? 0.03 : 0 })), worn: 0.05, damp: 0.9, joint: 0.045, smooth: true, top: (_x, z, h) => { const cut = top(z) - 0.07; return cut - 0.005 + (h - cut) * 0.0019; }, lm: 9 });
    const L = Math.hypot(z1 - z0, top(z0) - top(z1)) + 0.1, at = (q: number): V3 => { const z = z1 + 0.05 - ((z1 - z0 + 0.05) * q) / L; return [0, top(z), z]; }, line = (q: number, y: number, x: number): V3 => { const p = at(q); return [x, p[1] + y, p[2]]; };
    // (over the top: up the inner edge, across, down the outer one)
    laid(k, { L, seed: 730 + s, len: [0.55, 1.0], joint: 0.035, lm: 10, rough: 0.9, courses: [{ h: b - a + 0.34, tone: 1.06, vs: [[0, "j"], [0.03, "e"], [0.13, "e"], [0.17, "m"], [0.17 + (b - a) / 2, "m"], [b - a + 0.17, "m"], [b - a + 0.21, "e"], [b - a + 0.31, "e"], [b - a + 0.34, "j"]] }], map: (q, v, out) => { const w = b - a, t = s < 0 ? v : w + 0.34 - v; const x = t < 0.17 ? a - 0.02 - out * 0.6 : t > w + 0.17 ? b + 0.05 + out * 0.6 : a - 0.02 + ((t - 0.17) / w) * (w + 0.07), y = t < 0.17 ? t - 0.12 : t > w + 0.17 ? w + 0.34 - t - 0.12 : 0.05 + out; return line(q, y, s * x); } });
    laid(k, { L: z1 - z0, seed: 760 + s, len: [0.4, 0.8], joint: 0.035, lm: 10, courses: [{ h: 0.62 }], map: (q, v, out) => { const z = s > 0 ? z0 + q : z1 - q; return [s * (a - out), top(z) - 0.68 + v, z]; } });
    // its upper end: a block that closes it, a little higher than the coping
    lump(k, s * 1.99, S.rise - 0.12, S.top - 0.2, 0.74, 0.62, 0.42, 0, 770 + s, { round: 0.16, rough: 0.5, tilt: [0, 0], seg: 20, lm: 10 });
    // its foot: a carved block, a hummingbird on the one, a shell with signs on the other
    carve(k, 0.6, 0.66, 0.018, 0.07, s < 0 ? (u, v) => hummingbird((u - 0.27) * 2.1, (v - 0.34) * 2.1) : (u, v) => glyph((u - 0.3) / 0.62, (v - 0.33) / 0.62, 21), (u, v, out) => [Math.min(side, s * a) + u + (s < 0 ? 0 : 0), -0.05 + v, z1 + 0.07 + out], { seed: 40 + s, red: 0.35, worn: 0.45, lm: 26 });
  }
}

/** The temple: a room behind two columns, its walls, the frieze over them, its roof. */
function* temple(k: Kit, y: number): Generator<void> {
  const X = 3.1, F = -1.86, B = -6, t = 0.6, o = 2.3, H = 1.92, i0 = -X + t, w = 0.27, body: Course[] = [{ h: 0.36, out: 0.05, len: [0.5, 0.9] }, { h: 0.33 }, { h: 0.31 }, { h: 0.34 }, { h: 0.3 }, { h: 0.28 }], room = { seed: 0, worn: 0.045, joint: 0.035, lm: 11 };
  for (const s of [-1, 1]) { const q: P2[] = [[-X, F], [-o, F], [-o, F - t], [i0, F - t], [i0, B + t], [-w, B + t], [-w, B], [-X, B]], p = s < 0 ? q : q.map(([x, z]): P2 => [-x, z]).reverse(); wall(k, p, y, { ...room, seed: 1100 + s, courses: body, damp: 0.5, miss: 0.02, dye: stucco(0.34) }); }
  // (the little window towards the sea)
  wall(k, rect(-w - 0.02, B, w + 0.02, B + t), y, { ...room, seed: 1120, courses: body.slice(0, 2) }); wall(k, rect(-w - 0.02, B, w + 0.02, B + t), y + 1.34, { ...room, seed: 1121, courses: [{ h: 0.3 }, { h: 0.28 }] }); k.rect("w-stone", [-w, y + 1.34, B], [2 * w, 0, 0], [0, 0, t], { tint: [0.6, 0.56, 0.5], lm: 14 });
  // columns of drums between the doorways, each with its flat stone on top
  for (const x of [-0.92, 0.92]) { const z = F - 0.33, R = 0.27; laid(k, { L: Math.PI * 2 * R, ring: true, seed: 1150 + Math.round(x), courses: [0.46, 0.42, 0.44, 0.38].map((h): Course => ({ h, len: [2, 2], joint: 0.03 })), at: Array.from({ length: 11 }, (_, i) => ((i + 1) / 12) * Math.PI * 2 * R), side: 0.01, worn: 0.0, rough: 0.5, lm: 16, dye: stucco(0.5), map: (s, v, out) => { const a = -s / R + 1.9, q = R * (1 + 0.05 * Math.sin((v / 1.7) * Math.PI)) + out; return [x + Math.cos(a) * q, y + v, z - Math.sin(a) * q * -1]; } }); wall(k, rect(x - 0.36, z - 0.32, x + 0.36, z + 0.32), y + 1.7, { seed: 1160 + Math.round(x), courses: [{ h: 0.22, len: [0.9, 1.2] }], worn: 0.03, joint: 0.012, lm: 14, rough: 0.6 }); }
  // inside, under the window: a low altar with a carved front, on it a clay burner black with resin and two bowls
  wall(k, rect(-0.62, -5.42, 0.62, -4.86), y - 0.03, { ...room, seed: 1170, courses: [{ h: 0.4, out: -0.02, len: [0.5, 0.8] }, { h: 0.13, out: 0.05, len: [0.7, 1.3], tone: 1.05 }] }); k.rect("w-stone", [-0.66, y + 0.495, -4.82], [1.32, 0, 0], [0, 0, -0.62], { tint: [0.95, 0.9, 0.82], lm: 14 }); { const f = signs(83); carve(k, 1.1, 0.3, 0.02, 0.05, (u, v) => f(u / 0.275, v / 0.3), (u, v, out) => [u - 0.55, y + 0.06 + v, -4.87 + out], { seed: 88, red: 0.7, worn: 0.3, lm: 20 }); }
  k.lathe("clay", 0.02, y + 0.497, -5.08, [[0.07, 0], [0.085, 0.01], [0.05, 0.05], [0.045, 0.09], [0.1, 0.15], [0.125, 0.2], [0.13, 0.235], [0.115, 0.235], [0.1, 0.2], [0, 0.19]], 18, { tint: [0.6, 0.42, 0.32], lm: 16 }); for (const [x, z, q] of [[-0.36, -5.05, 1], [0.38, -5.12, 0.8]]) k.lathe("clay", x, y + 0.497, z, [[0.04 * q, 0], [0.05 * q, 0.008], [0.085 * q, 0.05], [0.092 * q, 0.07], [0.082 * q, 0.07], [0.045 * q, 0.02], [0, 0.016]], 16, { tint: [0.8, 0.52, 0.36], lm: 14 });
  // the floor, the ceiling, the beam over the doorways (seen from below)
  k.rect("w-stone", [-X, y + H, B + 0.05], [2 * X, 0, 0], [0, 0, F - B - 0.1], { tint: [0.62, 0.57, 0.5], lm: 6 }); // (looks down)
  yield;
  // over the doorways: a course of long stones, a moulding that leans out, the frieze, two more mouldings, the roof's edge
  wall(k, rect(-X, B, X, F), y + H, { seed: 1200, worn: 0.05, joint: 0.035, lm: 12, dye: stucco(0.45), courses: [{ h: 0.3, len: [0.8, 1.5], tone: 1.04 }, { h: 0.13, out: 0.09, len: [0.5, 0.9] }, { h: 0.74, out: -0.03, len: [0.4, 0.8], rough: 0.7 }, { h: 0.13, out: 0.08, len: [0.5, 0.9] }, { h: 0.2, out: 0.2, len: [0.5, 0.95], rough: 1.3, tone: 1.06 }] });
  yield; const y2 = y + H + 0.43, fz = F - 0.02; { const n: P2[] = [[-2.15, 0.86], [0, 1.4], [2.15, 0.86]], W = 2 * X - 0.1, f = (u: number, v: number) => { const x = u - W / 2; for (const [c, w2] of n) { const a = Math.abs(x - c), b = w2 / 2 - 0.03; if (a < b + 0.07) { if (a > b - 0.0 || v < 0.05 || v > 0.7) return 1.12; return -0.9 + 1.95 * (c === 0 ? hummingbird((x - c) * 1.2 + 0.09, (v - 0.36) * 1.28 + 0.02) : lord((x - c) * 1.4, (v - 0.375) * 1.4)); } } return waves(x * 1.55 + 0.2, (v - 0.04) / 0.66) * 0.9; }; carve(k, W, 0.73, 0.027, 0.115, f, (u, v, out) => [u - W / 2, y2 + v, fz + out], { seed: 77, red: 0.62, blue: 0.42, worn: 0.28, lm: 20, tone: 1.02 }); }
  paving(k, -X - 0.05, B - 0.1, X + 0.05, F + 0.1, (x, z) => y + H + 1.5 + 0.05 * n3(x * 0.8, 1, z * 0.8), { seed: 1250, lm: 7 });
}
/** What is left of the red and blue plaster: thin, in patches, more under the mouldings. */
export const stucco = (k: number) => (s: number, v: number, c: RGB): RGB => { const a = n3(s * 0.9 + 31, v * 1.4, 7), b = n3(s * 1.1 + 71, v * 1.2, 3), r = Math.min(1, Math.max(0, (a - (1 - k * 0.62)) * 7)), q = Math.min(1, Math.max(0, (b - (1 - k * 0.42)) * 7)); return [c[0] * (1 - q * 0.45) * (1 + r * 0.05), c[1] * (1 - r * 0.52) * (1 - q * 0.05), c[2] * (1 - r * 0.62) * (1 + q * 0.12)]; };

/** What stands of the roof's crest: a wall with openings, two rows of them, broken off. */
function crest(k: Kit, y: number) {
  const z0 = -4.35, z1 = -3.75, X = 2.55, br = (x: number) => y + 0.3 + 1.85 * Math.min(1, Math.max(0, 1.25 - Math.abs(x + 0.5) * 0.52 + (n3(x * 1.9, 5, 1) - 0.5) * 0.5)), O = { worn: 0.06, joint: 0.04, lm: 9, shelf: 0.26, top: (x: number) => br(x), miss: 0.05 }; wall(k, rect(-X, z0 - 0.06, X, z1 + 0.06), y, { ...O, seed: 1300, courses: [{ h: 0.2, out: 0.03, len: [0.4, 0.8] }] });
  for (let i = 0; i < 7; i++) { const x = -X + 0.22 + (i * (2 * X - 0.44)) / 6; wall(k, rect(x - 0.2, z0, x + 0.2, z1), y + 0.2, { ...O, seed: 1310 + i, courses: [{ h: 0.24 }, { h: 0.22 }] }); if (br(x) > y + 1.1) wall(k, rect(x - 0.18, z0 + 0.03, x + 0.18, z1 - 0.03), y + 0.88, { ...O, seed: 1330 + i, courses: [{ h: 0.26 }, { h: 0.24 }] }); }
  const run: [number, number, number][] = [[-X, 1.75, 0.66], [-1.9, 0.95, 1.38]]; for (const [a, b, h] of run) wall(k, rect(a, z0 - 0.03, b, z1 + 0.03), y + h, { ...O, seed: 1350 + Math.round(h * 10), courses: [{ h: 0.22, len: [0.5, 0.9], out: 0.03 }] });
  for (const [x, z, w] of [[-2.7, -2.7, 0.4], [2.3, -3.2, 0.5], [1.5, -5.2, 0.42], [0.4, -2.6, 0.3]]) lump(k, x, y - 0.05, z, w, w * 0.6, w * 0.8, x * 3, Math.round(x * 77) + 1400, { lm: 7 });
}

function shrine(k: Kit, x: number, z: number) {
  const R = 2.42, y = 1.78, at = Array.from({ length: 23 }, (_, i) => ((i + 1) / 24) * Math.PI * 2 * R), round = (r: number, y0: number) => (s: number, v: number, out: number): V3 => { const a = -s / R, q = r + out - v * 0.05; return [x + Math.cos(a) * q, y0 + v, z + Math.sin(a) * q]; };
  laid(k, { L: Math.PI * 2 * R, ring: true, at, side: 0.01, worn: 0.02, seed: 1500, lm: 8, damp: 0.7, courses: [{ h: 0.36, out: 0.06, len: [0.5, 0.9] }, { h: 0.32 }, { h: 0.34 }, { h: 0.2, out: 0.12, len: [0.45, 0.8], tone: 1.05 }], map: round(R, 0.56) });
  const P: V3[][] = []; for (let j = 0; j <= 7; j++) { const r = (R + 0.06) * (1 - j / 7), row: V3[] = []; for (let i = 0; i <= 24; i++) { const a = -(i / 24) * Math.PI * 2; row.push([x + Math.cos(a) * r, y - 0.02 + (n3(Math.cos(a) * r * 2, 4, Math.sin(a) * r * 2) - 0.5) * 0.05, z + Math.sin(a) * r]); } P.push(row); } k.grid("w-stone", P, { lm: 7, noCast: true, tint: [0.92, 0.9, 0.84] });
  // its cell: a doorway to the land, dark inside
  const X = 1.12, F = z + 0.98, B = z - 0.98, d = 0.34, q: P2[] = [[x - X, F], [x - d, F], [x - d, F - 0.42], [x - X + 0.4, F - 0.42], [x - X + 0.4, B + 0.4], [x + X - 0.4, B + 0.4], [x + X - 0.4, F - 0.42], [x + d, F - 0.42], [x + d, F], [x + X, F], [x + X, B], [x - X, B]];
  wall(k, q, y - 0.02, { seed: 1520, courses: [{ h: 0.3, out: 0.04 }, { h: 0.27 }, { h: 0.28 }, { h: 0.27 }], worn: 0.05, joint: 0.04, lm: 9, damp: 0.5 }); k.rect("w-stone", [x - X, y + 1.09, B + 0.05], [2 * X, 0, 0], [0, 0, F - B - 0.1], { tint: [0.55, 0.5, 0.44], lm: 6 });
  wall(k, rect(x - X, B, x + X, F), y + 1.09, { seed: 1530, courses: [{ h: 0.26, len: [0.6, 1.1] }, { h: 0.12, out: 0.09 }, { h: 0.2, out: -0.02 }, { h: 0.2, out: 0.13, len: [0.4, 0.8], tone: 1.05 }], worn: 0.06, joint: 0.035, lm: 9, top: (a, b) => y + 1.86 + (n3(a * 1.7, 3, b * 1.7) - 0.6) * 0.3 }); paving(k, x - X - 0.02, B - 0.02, x + X + 0.02, F + 0.02, (a, b) => y + 1.8 + (n3(a * 1.7, 3, b * 1.7) - 0.6) * 0.26, { seed: 1540, lm: 6 });
}
