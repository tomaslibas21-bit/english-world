// The ruins' walled lawn and what stands on it: the broken walls with the gateway towards the beach, the kerb over the shore, flagstones,
// the low platform, the stela with its signs, the custodian's table, the painter's easel, a stone bench, fallen drums. In the ruins' own metres.
import type { Kit, RGB, V3 } from "../kit";
import type { Sign } from "../town/parts";
import { stucco } from "./castillo";
import { carve, lord, signs, waves } from "./carving";
import { RU } from "./plan";
import { laid, lump, n3, paving, rect, wall, type Course } from "./stone";

/** The game's own random numbers (world/util.ts): the walls are as high as the game has them, for one can stand on them. */
const rand = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const WOOD: RGB = [0.62, 0.5, 0.4], DARK: RGB = [0.36, 0.27, 0.2];
/** The boards out here (drawn on a sheet of their own); places in the town's metres. */
export const BOARDS: Sign[] = [];
const BROWN = { bg: "#6b4226", fg: "#fff7e6", edge: "#3b2414" } as const;
/** A painted board on posts: its middle's height, its size, the way it looks. */
export function boardAt(k: Kit, x: number, y: number, z: number, rot: number, w: number, h: number, text: string, sub: string, posts: number[], colours: { bg: string; fg: string; edge: string } = BROWN) {
  k.at(x, 0, z, rot, () => { for (const p of posts) { const lean = (n3(x + p, 1, z) - 0.5) * 0.04; k.tube("wood", [[p, -0.1, -0.05], [p + lean * 0.5, y * 0.6, -0.05], [p + lean, y + h / 2 + 0.06, -0.05]], (t) => 0.052 - t * 0.008, 9, { tint: DARK, lm: 10 }); } k.box("wood", 0, y - h / 2 - 0.05, 0.02, w + 0.1, h + 0.1, 0.045, { tint: DARK, lm: 12, bevel: 0.008, skip: "" }); const q = k.place([0, y, 0.046]); BOARDS.push({ p: q.p, rot: q.rot, w, h, text, sub: sub || undefined, ...colours }); });
}
const layers = (h: number, first = 0.36): Course[] => { const C: Course[] = [{ h: first, out: 0.035, len: [0.45, 0.85] }]; let y = first, i = 0; while (y < h) { const q = 0.26 + 0.12 * n3(i * 1.7, h, 2); C.push({ h: q }); y += q; i++; } return C; };

/** A stretch of wall between two rows of heights: `hs` along x or z, each its own length. */
function stretch(k: Kit, x0: number, z0: number, x1: number, z1: number, hs: number[], along: "x" | "z", from: number, step: number, seed: number, foot = -0.12) {
  const at = (x: number, z: number) => { const s = ((along === "x" ? x : z) - from) / step - 0.5, i = Math.floor(s), f = ss(0.3, 0.7, s - i), g = (j: number) => hs[Math.min(hs.length - 1, Math.max(0, j))], h = g(i) * (1 - f) + g(i + 1) * f; const q = Math.floor(n3(x * 1.15 + seed, 1, z * 1.15) * 5) / 5; const m = n3(x * 1.15 + seed, 1, z * 1.15), u = m * 5 - Math.floor(m * 5), st = q + ss(0.55, 1, u) / 5; return Math.max(0.12, h + 0.1 + (st - 0.5) * 0.42 * Math.min(1, h)) + (n3(x * 3.1, 2, z * 3.1) - 0.5) * 0.05; }, top = Math.max(...hs) + 0.5;
  wall(k, rect(x0, z0, x1, z1), foot, { seed, courses: layers(top - foot), worn: 0.07, miss: 0.03, damp: 1.0, joint: 0.055, rough: 1.35, lm: 8.5, top: at, len: [0.3, 0.62], shelf: 0.74 });
  // (what fills it, seen where the outer stones are gone)
  { const long = along === "x" ? x1 - x0 : z1 - z0, n = Math.ceil(long / 0.3), C: [number, number][] = [[-0.46, -2], [-0.42, -0.13], [0, -0.04], [0.42, -0.13], [0.46, -2]], P: V3[][] = C.map(([o, d]) => Array.from({ length: n + 1 }, (_, i): V3 => { const s = 0.2 + ((long - 0.4) * i) / n, x = along === "x" ? x0 + s : (x0 + x1) / 2 + o, z = along === "x" ? (z0 + z1) / 2 - o : z1 - s, t = at(x, z); return [x, d < -1 ? foot : t + d + (n3(x * 4, 3, z * 4) - 0.5) * 0.16, z]; })); if (along === "z") P.reverse(); k.grid("w-block", P, { lm: 4, tint: [0.62, 0.58, 0.5], flip: along === "z" }); }
  // (loose stones along the top)
  const n = Math.round((x1 - x0) * (z1 - z0) * 0.95), r = rand(seed + 77); for (let i = 0; i < n; i++) { const x = x0 + 0.22 + r() * (x1 - x0 - 0.44), z = z0 + 0.22 + r() * (z1 - z0 - 0.44), w = 0.24 + r() * 0.26; lump(k, x, at(x, z) - 0.17, z, w, w * (0.55 + r() * 0.3), w * (0.6 + r() * 0.4), r() * 6.3, seed + 200 + i, { seg: 10, lm: 5, rough: 1.2 }); }
}

export function* buildSite(k: Kit): Generator<void> {
  const q = rand(923), R = RU, top = R.s + 1.4, g1 = R.gate + R.gateHalf + 0.6, g0 = R.gate - R.gateHalf - 0.6;
  // ---- the walls, as high as the game has each stretch of them (in the game's order)
  const e = Array.from({ length: 4 }, () => 1.3 + q() * 0.7).reverse(), s = Array.from({ length: 11 }, (_, i) => (i === 4 || i === 8 ? 0.75 + q() * 0.2 : 1.2 + q() * 0.8)).reverse(), w = Array.from({ length: 6 }, (_, i) => (i === 3 ? 0.8 : 1.1 + q() * 0.8)).reverse();
  stretch(k, R.e, g1 - 0.05, R.e + 1.4, top, e, "z", g1, (top - g1) / 4, 3000); yield; stretch(k, R.w - 1.4, R.s, R.e + 0.06, top, s, "x", R.w - 1.4, (R.e + 1.4 - R.w + 1.4) / 11, 3040); yield; stretch(k, R.w - 1.4, R.n - 0.6, R.w, R.s + 0.06, w, "z", R.n - 0.6, (top - R.n + 0.6) / 6, 3080);
  yield;
  // (north of the gateway the old wall goes on down over the rocks to the sea)
  stretch(k, R.e, -9.8, R.e + 1.4, g0 + 0.05, [1.9, 1.35, 1.75, 1.0, 1.6, 0.85, 1.45], "z", -9.8, 2.24, 3120, -0.5);
  yield;
  // ---- the kerb over the shore
  for (const [k0, k1] of [[R.w, -2.3], [2.3, R.e]]) { const n = Math.round((k1 - k0) / 1.75), len = (k1 - k0) / n; for (let i = 0; i < n; i++) { const h = 0.36 + q() * 0.12; lump(k, k0 + (i + 0.5) * len, 0.2 + h / 2 - 0.52, R.n - 0.3, len - 0.03 - 0.09 * n3(i, 5, k0), 0.54, 0.62 + 0.1 * n3(i, 6, k0), (n3(i, 3, k0) - 0.5) * 0.09, 3200 + i + Math.round(k0 * 10), { round: 0.24, rough: 1.15, tilt: [(n3(i, 8, k0) - 0.5) * 0.07, (n3(i, 9, k0) - 0.5) * 0.07], seg: 26, lm: 9 }); } }
  yield; gateway(k, g0, g1); yield;
  // ---- flagstones: from the gateway to the stairs, a branch to the stela
  const flags = (ax: number, az: number, bx: number, bz: number, seed: number, wide = 0) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.92)), r = rand(seed); for (let i = 0; i <= n; i++) for (const o of wide ? [-0.42, 0.42] : [0]) { if (r() < 0.1) continue; const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l, x = ax + ((bx - ax) * i) / n + nx * o + (r() - 0.5) * 0.28, z = az + ((bz - az) * i) / n + nz * o + (r() - 0.5) * 0.28; lump(k, x, -0.075, z, 0.62 + r() * 0.34, 0.12, 0.58 + r() * 0.3, r() * 3, seed + i * 3 + Math.round(o), { round: 0.34, seg: 12, rough: 0.8, tilt: [(r() - 0.5) * 0.05, (r() - 0.5) * 0.05], lm: 7 }); } };
  flags(R.e + 1.2, R.gate, 0.7, R.gate - 0.3, 3300, 1); flags(0, R.gate - 1.0, 0, R.stairs.foot + 0.5, 3360); flags(-0.9, R.gate + 0.5, R.stela.x + 1.6, R.stela.z - 1.6, 3390);
  yield;
  // ---- the low platform: steps of old dances, waves along its sides
  const P = R.platform, a = P.w / 2; wall(k, rect(P.x - a + 0.06, P.z - a + 0.06, P.x + a - 0.06, P.z + a - 0.06), -0.1, { seed: 3400, worn: 0.05, damp: 0.5, joint: 0.04, lm: 10, courses: [{ h: 0.19, out: 0.05, len: [0.5, 0.9] }, { h: 0.23, out: -0.02 }, { h: 0.175, out: 0.07, len: [0.5, 0.95], tone: 1.05 }] }); paving(k, P.x - a + 0.0, P.z - a, P.x + a, P.z + a, () => P.h - 0.012, { seed: 3420, lm: 9, row: [0.5, 0.8], len: [0.5, 1.05], rough: 0.5 });
  { const W = P.w - 0.7, H = 0.23, f = (u: number, v: number) => waves(u / 0.42, v / H), z0 = P.z - a + 0.05, x1 = P.x + a - 0.05; carve(k, W, H, 0.021, 0.055, f, (u, v, out) => [P.x + W / 2 - u, 0.075 + v, z0 - out], { seed: 51, red: 0.4, worn: 0.5, lm: 14 }); carve(k, W, H, 0.021, 0.055, f, (u, v, out) => [x1 + out, 0.075 + v, P.z + W / 2 - u], { seed: 52, red: 0.3, worn: 0.6, lm: 14 }); }
  lump(k, P.x + a - 0.2, -0.1, P.z + a + 0.5, 0.92, 0.4, 0.92, 0.02, 3440, { round: 0.18, rough: 0.6, tilt: [0, 0], seg: 18, lm: 9 });
  yield; stela(k); yield; things(k); roots(k); yield;
  // ---- fallen stones and drums
  const D = R.drums; lump(k, D[0][0], 0.05, D[0][1], 0.72, 0.62, 0.72, 0.5 + Math.PI / 2, 3500, { round: 0.12, plan: 1, lie: true, rough: 0.35, seg: 22, lm: 12, tilt: [0.02, 0] }); lump(k, D[1][0], -0.05, D[1][1], 0.75, 0.52, 0.75, 0.3, 3501, { round: 0.12, plan: 1, rough: 0.35, seg: 22, lm: 12, tilt: [0.03, 0.02] });
  for (const [x, y, z, b, h, d, r] of [[-3.4, -0.12, 14.6, 0.55, 0.36, 0.42, 0.4], [-6.3, -0.1, 15.9, 0.7, 0.42, 0.5, 1.7], [8.9, -0.12, 14.9, 0.62, 0.4, 0.46, 0.9], [8.2, -0.1, 15.7, 0.42, 0.3, 0.36, 2.2], [-12.2, -0.1, 12.6, 0.52, 0.34, 0.4, 0.2], [2.95, -0.1, 4.7, 0.6, 0.36, 0.44, 0.7], [-3.6, -0.2, 3.9, 0.8, 0.5, 0.6, 1.1], [5.2, -0.15, 3.6, 0.9, 0.6, 0.62, 0.2], [12.1, -0.12, 13.4, 0.7, 0.42, 0.5, 0.3], [12.6, -0.12, 14.2, 0.44, 0.3, 0.38, 1.3], [12.0, -0.12, 5.0, 0.62, 0.4, 0.5, 2.2]]) lump(k, x, y, z, b, h, d, r, 3520 + Math.round(x * 7), { lm: 8, rough: 1.2, seg: 16 });
  // (what has come down from the walls, and from the castillo behind the kerb: close to the foot, where nobody walks)
  { const f = rand(5119), one = (x: number, y: number, z: number, i: number) => { const b = 0.16 + f() * f() * 0.34; lump(k, x, y - b * 0.22, z, b, b * (0.55 + f() * 0.3), b * (0.6 + f() * 0.45), f() * 6.3, 3900 + i, { seg: 11, lm: 6, rough: 1.3 }); }; for (let i = 0; i < 34; i++) { const s = i % 3, t = f(), e = 0.08 + f() * 0.24, x = s === 0 ? R.w + e : s === 1 ? R.w + 1 + t * 21 : R.e - e, z = s === 0 ? 5.2 + t * 11 : s === 1 ? R.s - e : 9.6 + t * 6.8; if (Math.abs(z - R.bench.z) < 1.1 && s === 0 || (s === 2 && z < 12)) continue; one(x, 0, z, i); } }
  lump(k, R.rock.x, -0.2, R.rock.z, 1.55, 0.86, 1.35, 0.4, 3580, { round: 0.62, lm: 10, seg: 26, tilt: [0.03, -0.05] });
  // ---- the boards
  boardAt(k, 12.26, 1.75, R.gate + 2.9, Math.PI / 2, 2.2, 0.82, "Zona Arqueológica", "Ruinas mayas · Templo del Mar", [-0.98, 0.98]); boardAt(k, R.stela.x + 1.5, 0.98, R.stela.z - 0.5, Math.PI, 0.86, 0.4, "Estela 1", "Piedra labrada", [0]); boardAt(k, 2.9, 1.08, R.stairs.foot + 0.75, 0, 0.95, 0.44, "Suba con cuidado", "Escalones altos", [0])
}

/** The gateway to the beach: two piers, stones that come closer over them course by course, a carved band. */
function gateway(k: Kit, g0: number, g1: number) {
  const x0 = RU.e - 0.06, x1 = RU.e + 1.46, z = RU.gate, half = RU.gateHalf, H = 1.98, up = [0.05, 0.22, 0.44, 0.68], O = { worn: 0.05, joint: 0.045, lm: 11 };
  for (const s of [-1, 1]) { const a = s < 0 ? g0 - 0.12 : z + half, b = s < 0 ? z - half : g1 + 0.12; wall(k, rect(x0, a, x1, b), -0.12, { ...O, seed: 3600 + s, damp: 0.8, courses: [{ h: 0.4, out: 0.04, len: [0.5, 0.8] }, { h: 0.34 }, { h: 0.33 }, { h: 0.35 }, { h: 0.34 }, { h: 0.34 }], dye: stucco(0.2) }); let y = H; up.forEach((u, i) => { wall(k, rect(x0, s < 0 ? a : z + half - u, x1, s < 0 ? z - half + u : b), y, { ...O, seed: 3610 + i * 2 + s, courses: [{ h: 0.27, len: [0.45, 0.8] }] }); const p0 = z + s * half - s * (i ? up[i - 1] : 0), p1 = z + s * half - s * u; k.rect("w-stone", [x0, y + 0.012, Math.min(p0, p1) - (s < 0 ? 0.08 : 0.0)], [x1 - x0, 0, 0], [0, 0, Math.abs(p1 - p0) + 0.08], { tint: [0.6, 0.56, 0.48], lm: 9 }); y += 0.27; }); }
  const y = H + up.length * 0.27, a = g0 - 0.12, b = g1 + 0.12; k.rect("w-stone", [x0, y + 0.005, a], [x1 - x0, 0, 0], [0, 0, b - a], { tint: [0.6, 0.56, 0.5], lm: 8 }); const last = [{ h: 0.24, len: [0.8, 1.3] as [number, number] }, { h: 0.12, out: 0.07 }, { h: 0.52, out: -0.03, rough: 0.6 }, { h: 0.12, out: 0.06 }, { h: 0.19, out: 0.16, len: [0.45, 0.8] as [number, number], rough: 1.3, tone: 1.05 }], roof = (x: number, w: number) => y + 1.17 + (n3(x * 1.5, 7, w * 1.1) - 0.5) * 0.2;
  wall(k, rect(x0, a, x1, b), y, { ...O, seed: 3640, courses: last, top: roof, dye: stucco(0.4) }); paving(k, x0 - 0.1, a - 0.1, x1 + 0.1, b + 0.1, (x, w) => roof(x, w) - 0.03, { seed: 3650, row: [0.3, 0.5], len: [0.3, 0.6], rough: 1.8, lm: 7 });
  const W = b - a - 0.24, h = 0.5, n = Math.round(W / 0.5), f = signs(7), at = (u: number, v: number) => f((u / W) * n, v / h); for (const s of [1, -1]) carve(k, W, h, 0.021, 0.085, at, (u, v, out) => [s > 0 ? x1 + 0.0 + out : x0 - out, y + 0.37 + v, z + (s > 0 ? W / 2 - u : u - W / 2)], { seed: 60 + s, red: 0.55, blue: 0.3, worn: 0.45, lm: 20 });
}

/** The stela: a lord above, eight signs under him. */
function stela(k: Kit) {
  const T = RU.stela, w = 0.86, h = 2.34; wall(k, rect(T.x - 0.65, T.z - 0.45, T.x + 0.65, T.z + 0.45), -0.08, { seed: 3700, worn: 0.06, damp: 0.5, lm: 12, courses: [{ h: 0.2, out: 0.02, len: [0.6, 0.9] }, { h: 0.18, len: [0.8, 1.4] }] }); lump(k, T.x, 0.27, T.z, 1.26, 0.06, 0.86, 0, 3701, { round: 0.15, rough: 0.4, tilt: [0, 0], lm: 10 });
  const top = (x: number) => 2.47 + 0.02 * n3(x * 9, 1, 3); wall(k, rect(T.x - w / 2, T.z - 0.13, T.x + w / 2, T.z + 0.17), 0.26, { seed: 3705, worn: 0.03, joint: 0.01, lm: 13, damp: 0.9, side: 0.03, top, smooth: true, courses: [{ h: h + 0.1, len: [6, 7], vs: [[0, "e"], [0.4, "m"], [0.8, "m"], [1.2, "m"], [1.6, "m"], [1.9, "m"], [2.1, "m"], [2.2, "m"], [2.28, "m"], [2.34, "m"], [2.4, "m"]] }] }); /* (its end is one worn, broken block: rounded, higher on one side) */ lump(k, T.x + 0.005, 2.29, T.z + 0.022, w - 0.045, 0.4, 0.312, 0.012, 3712, { round: 0.3, rough: 0.45, tilt: [0.015, 0.06], seg: 30, lm: 11, tint: [0.92, 0.91, 0.88] });
  const f = signs(31), W = w - 0.04, H = 2.16, rel = (u: number, v: number) => { const x = u - W / 2, e = Math.min(u, W - u, v, H - v); if (e < 0.045) return 0.8; if (v < 1.27) { const y = (v - 0.06) / 0.3, a = x / 0.3 + 1; return y < 0 || y >= 4 || a < 0 || a >= 2 ? 0.05 : f(a, y); } if (v < 1.31) return 0.7; return lord(x * 1.16, (v - 1.76) * 1.12) * 1.15; }; carve(k, W, H, 0.0165, 0.07, rel, (u, v, out) => { const x = T.x + W / 2 - u, y = 0.3 + v; return [x, Math.min(y, top(x) - 0.01), T.z - 0.145 - out]; }, { seed: 71, red: 0.5, blue: 0.2, worn: 0.42, lm: 26 });
}

function things(k: Kit) {
  const R = RU, B = R.table, m = (c: RGB, lm = 14) => ({ tint: c, lm });
  // the custodian's table: boards, the visitors' book on its rest, a jug and a cup
  k.at(B.x, 0, B.z, 0.04, () => { for (let i = 0; i < 4; i++) k.box("wood", 0, 0.775, -0.232 + i * 0.155, 1.17 - 0.012 * (i % 2), 0.036, 0.149, { ...m([WOOD[0] * (0.9 + i * 0.05), WOOD[1] * (0.9 + i * 0.05), WOOD[2]]), bevel: 0.005, skip: "" }); for (const x of [-0.5, 0.5]) { for (const z of [-0.24, 0.24]) k.box("wood", x, 0, z, 0.062, 0.775, 0.062, { ...m(DARK), bevel: 0.006 }); k.box("wood", x, 0.64, 0, 0.03, 0.09, 0.44, { ...m(DARK) }); } k.box("wood", 0, 0.68, 0.245, 0.94, 0.08, 0.025, m(DARK)); k.box("wood", 0, 0.68, -0.245, 0.94, 0.08, 0.025, m(DARK));
    k.at(-0.245, 0.812, 0, -2.34, () => { const sl = 0.4663, y = (z: number) => (0.17 - z) * sl;
      // A solid rest up to the underside of the book, faces outwards.
      for (const s of [-1, 1]) k.poly("wood", [s * 0.2, 0, 0.17], [0, 0, -1], [0, 1, 0], [[0, 0], [0.33, 0], [0.33, y(-0.16)]], [], { ...m(DARK), flip: s < 0 });
      k.rect("wood", [0.2, 0, -0.16], [-0.4, 0, 0], [0, y(-0.16), 0], m(DARK));
      const cover = m([0.34, 0.1, 0.06]);
      k.rect("plain", [-0.28, 0, 0.17], [0, y(-0.17), -0.34], [0.56, 0, 0], cover);
      for (const s of [-1, 1]) {
        k.rect("plain", [s * 0.28, 0, 0.17], [0, y(-0.17), -0.34], [0, 0.004, 0], { ...cover, flip: s < 0 });
        k.rect("plain", [-0.28, y(s * 0.17), s * 0.17], [0.56, 0, 0], [0, 0.004, 0], { ...cover, flip: s < 0 });
      }
      k.grid("plain", [[[-0.28, y(0.17) + 0.004, 0.17], [0, y(0.17) + 0.004, 0.17], [0.28, y(0.17) + 0.004, 0.17]], [[-0.28, y(-0.17) + 0.004, -0.17], [0, y(-0.17) + 0.004, -0.17], [0.28, y(-0.17) + 0.004, -0.17]]], cover); for (const s of [-1, 1]) { const row = (z: number): V3[] => Array.from({ length: 7 }, (_, i): V3 => { const u = (i / 6) * 0.265; return [s < 0 ? -0.265 + u : u, 0, z]; }).map(([x, , zz]) => [x, y(zz) + 0.012 + 0.02 * Math.sin(Math.min(1, Math.abs(x) / 0.1) * 1.57) * (1 - Math.abs(x) * 1.6), zz]); k.grid("plain", [row(0.16), row(0), row(-0.16)], { tint: s < 0 ? [0.86, 0.8, 0.66] : [0.88, 0.83, 0.7], lm: 26 }); } });
    k.lathe("clay", 0.3, 0.811, -0.05, [[0.055, 0], [0.085, 0.012], [0.118, 0.075], [0.122, 0.12], [0.095, 0.185], [0.058, 0.215], [0.053, 0.245], [0.072, 0.275], [0.065, 0.278], [0.045, 0.245], [0, 0.2]], 20, m([0.86, 0.5, 0.32], 20)); k.tube("clay", [[0.355, 1.055, -0.05], [0.425, 1.05, -0.05], [0.445, 0.99, -0.05], [0.415, 0.93, -0.05]], 0.012, 7, m([0.86, 0.5, 0.32])); k.lathe("clay", 0.1, 0.811, 0.15, [[0.03, 0], [0.04, 0.01], [0.047, 0.07], [0.043, 0.07], [0.036, 0.015], [0, 0.012]], 14, m([0.95, 0.56, 0.36], 20)); });
  // the painter's easel and her stool with the paints
  const E = R.easel; k.at(E.x, 0, E.z, 0, () => {
    // Match the back of the tilted canvas in ruins.ts. Join the rear leg at the crossbar.
    for (const x of [-0.3, 0.3]) k.tube("wood", [[x, 0, 0.415], [x * 0.55, 1.78, 0.236]], 0.018, 6, m(WOOD));
    k.tube("wood", [[0, 0, -0.42], [0, 1.68, 0.246]], 0.017, 6, m(WOOD));
    k.box("wood", 0, 1.655, 0.246, 0.38, 0.05, 0.04, { ...m(WOOD), skip: "" });
    k.box("wood", 0, 0.915, 0.34, 0.74, 0.03, 0.14, { ...m(WOOD), bevel: 0.004, skip: "" });
    for (const [x, c] of [[-0.24, [0.5, 0.08, 0.05]], [-0.135, [0.75, 0.5, 0.1]], [0.2, [0.1, 0.3, 0.4]]] as [number, RGB][]) k.box("plain", x + 0.045, 0.945, 0.383, 0.09, 0.016, 0.018, { tint: c, lm: 8, fine: true });
  });
  k.at(R.stool.x, 0, R.stool.z, 0.5, () => { k.lathe("wood", 0, 0.41, 0, [[0, 0], [0.175, 0], [0.19, 0.012], [0.19, 0.03], [0.175, 0.042], [0, 0.042]], 16, m(WOOD)); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; k.tube("wood", [[Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], [Math.cos(a) * 0.12, 0.415, Math.sin(a) * 0.12]], 0.016, 6, m(DARK)); } k.box("wood", 0, 0.452, 0, 0.3, 0.022, 0.2, { ...m([0.9, 0.84, 0.72]), bevel: 0.003 }); const C: RGB[] = [[0.62, 0.06, 0.03], [0.82, 0.5, 0.05], [0.05, 0.2, 0.45], [0.06, 0.22, 0.07], [0.85, 0.82, 0.74]]; C.forEach((c, i) => k.lathe("plain", -0.11 + i * 0.055, 0.474, 0.03 - (i % 2) * 0.05, [[0.02, 0], [0.021, 0.012], [0.017, 0.016], [0, 0.017]], 10, { tint: c, lm: 10, fine: true })); });
  // the bench along the west wall, a basket of thread on it
  const N = R.bench; for (const z of [-0.6, 0.6]) lump(k, N.x, -0.08, N.z + z, 0.42, 0.42, 0.34, 0, 3800 + Math.round(z * 10), { round: 0.2, rough: 0.6, lm: 9, tilt: [0, 0] }); lump(k, N.x, 0.3, N.z, 0.54, 0.13, 1.74, 0, 3810, { round: 0.16, rough: 0.4, seg: 22, lm: 11, tilt: [0, 0] });
  k.at(N.x, 0.425, N.z + 0.5, 0, () => { const w = (r: number, i: number) => r * (1 + 0.016 * Math.cos(i * Math.PI)); k.lathe("thatch", 0, 0, 0, Array.from({ length: 10 }, (_, i): [number, number] => [w(0.15 + 0.05 * (i / 9), i), i * 0.021]), 26, m([0.95, 0.8, 0.55], 16)); k.lathe("thatch", 0, 0.185, 0, [[0.195, 0], [0.212, 0.012], [0.205, 0.028], [0.188, 0.02], [0.18, -0.03], [0, -0.06]], 26, m([0.62, 0.44, 0.3], 14)); for (const [x, z, c, r] of [[-0.09, 0.04, [0.68, 0.09, 0.05], 0.085], [0.075, 0.065, [0.8, 0.46, 0.05], 0.08], [0.016, -0.09, [0.03, 0.27, 0.24], 0.085]] as [number, number, RGB, number][]) k.lathe("cloth", x, 0.15, z, Array.from({ length: 9 }, (_, i): [number, number] => { const a = -1.571 + (i / 8) * Math.PI; return [Math.cos(a) * r * (1 + (i % 2) * 0.05), r + Math.sin(a) * r]; }), 14, m(c, 12)); });
}

/** What the camera keeps out of besides what is there: over the walls round the lawn it would look through between their broken stones. */
export function guard(k: Kit) { const R = RU, box = (x0: number, z0: number, x1: number, z1: number, h: number) => k.box("w-stone", (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, h, z1 - z0); box(R.e - 0.22, R.gate + 1.7, R.e + 1.3, R.s + 1.3, 2.6); box(R.w - 1.3, R.s - 0.22, R.e + 1.3, R.s + 1.3, 2.6); box(R.w - 1.3, R.n - 0.5, R.w + 0.22, R.s + 1.3, 2.6); }
/** A fig has seeded itself on the west wall: its roots have run over the stones down to the ground (the tree itself: ruins.ts). */
export const FIG = { x: RU.w - 0.62, z: 12.1, y: 1.75 };
function roots(k: Kit) {
  const r = rand(4711), F = FIG, x1 = RU.w; for (let i = 0; i < 16; i++) { const s = i < 13 ? 1 : -1, z0 = F.z + (r() - 0.5) * 0.3, z1 = F.z + (i < 13 ? (i - 6) * 0.23 : (i - 14) * 0.4) + (r() - 0.5) * 0.3, face = s > 0 ? x1 + 0.03 : RU.w - 1.43, P: V3[] = [[F.x, F.y + 0.12, z0]], n = 11, big = 0.045 + r() * 0.05; let z = z0; const wa = r() * 9, wb = 0.09 + r() * 0.12; for (let j = 1; j <= n; j++) { const t = j / n; z = z0 + (z1 - z0) * Math.pow(t, 0.8) + wb * Math.sin(wa + t * 7) * t + (r() - 0.5) * 0.05; if (t < 0.25) P.push([F.x + (face - F.x) * (t / 0.25) * 0.96, F.y - 0.12 * t + 0.03, z]); else { const u = (t - 0.25) / 0.75; P.push([face + s * (0.012 + 0.03 * r() + Math.max(0, u - 0.86) * 2.4), F.y * (1 - u * 1.07) + 0.02, z]); } } k.tube("bark", P, (t) => big * (1 - 0.62 * Math.sqrt(t)) * (0.8 + 0.4 * n3(t * 9, i, 2)), 8, { tint: [0.74, 0.69, 0.6], lm: 10 });
    if (r() < 0.6) { const q = P[6], e = z1 + (r() - 0.5) * 0.9; k.tube("bark", [q, [q[0] + s * 0.02, q[1] * 0.72, (q[2] * 2 + e) / 3], [q[0] + s * 0.015, q[1] * 0.4, (q[2] + e * 2) / 3], [q[0] + s * 0.05, -0.05, e]], (t) => big * 0.5 * (1 - 0.5 * t), 6, { tint: [0.74, 0.69, 0.6], lm: 9 }); } }
  k.lathe("bark", F.x, F.y - 0.12, F.z, [[0.34, 0], [0.24, 0.1], [0.17, 0.26], [0.13, 0.5], [0.12, 0.75]], 12, { tint: [0.74, 0.69, 0.6], lm: 8 });
}
