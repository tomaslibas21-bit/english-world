// The town's buildings in the realistic look, each on its own lot with its own colours, name and door (plan.ts).
import { bar } from "./inside";
import { Kit, rng, type PieceOpts, type RGB, type V3 } from "../kit";
import { COLORS as C, balcony, cornice, facade, greca, hex, mul, type Hole } from "../street";
import { buildBeach } from "./beach";
import { quoins } from "./fittings";
import { ROAD_Y, groundY, zoneOf, type Kits } from "./ground";
import { FLAGS, SIGNS, airs, at, awning, board, column, cooler, foldAt, inShade, pickLamps, pipe, pot, shell, tank } from "./parts";
import { lighthouse } from "./faro";
import { FRUIT, FRUIT2, GREENS, GREENS2, produce, type Produce } from "./produce";
import { kiosk } from "./square";
import { LOTS, lot, type Lot } from "./plan";
import { along, clinic, gas, pumps, rental, sproutly } from "./east";
import { HOMES, apartments, between, gym, home, sides, station, townHall } from "./south";
import { ground, spot } from "./patina";
import { APRONS, BLOOMS, CLIMBERS, PEGS } from "./lists";
export { APRONS, BLOOMS, CLIMBERS, PEGS } from "./lists";

export const W1 = "#f6ead2", WHITE: RGB = hex("#f7f1e4"), DARK: RGB = hex("#5b3a22"), TEAL: RGB = hex("#1f7f7c"), GLASSY: RGB = [0.05, 0.055, 0.055];
type W = Partial<Hole> & { x: number; y: number };
export const sh = (o: W, frame: RGB, surround: RGB | undefined = WHITE): Hole => ({ w: 1.15, h: 1.95, kind: "shutter", frame, surround, mull: [2, 3], ...o });
export const plain = (o: W, frame: RGB): Hole => ({ w: 1.1, h: 1.5, kind: "glass", frame, mull: [2, 2], sill: false, ...o });
export const door = (x: number, w: number, h: number, frame: RGB, surround: RGB | undefined = WHITE): Hole => ({ x, y: 0, w, h, kind: "door", frame, surround });
export const row = (n: number, W: number, fn: (x: number, i: number) => Hole | null): Hole[] => Array.from({ length: n }, (_, i) => fn(((i + 0.5) * W) / n, i)).filter((h): h is Hole => !!h);
/** A roof slope of barrel tiles: its low edge from `a`, `len` along +x, going back `run` and up `rise`; its eave has real tiles. */
export function tejado(k: Kit, a: V3, len: number, run: number, rise: number, o: { tint?: RGB; lm?: number; under?: boolean } = {}) {
  const t = o.tint ?? hex("#b5563a"); k.rect("tejas", a, [len, 0, 0], [0, rise, -run], { tint: t, lm: o.lm ?? 5, off: [a[0], a[2]] }); if (o.under !== false) k.rect("wood", [a[0] + len, a[1] - 0.09, a[2]], [-len, 0, 0], [0, rise, -run], { tint: DARK, lm: 3, noCast: true, flip: false });
  k.rect("clay", [a[0], a[1] - 0.09, a[2]], [len, 0, 0], [0, 0.09, 0], { tint: mul(t, 0.8), lm: 2, noCast: true });
  k.with({ fine: true, lm: 1, tint: t }, () => { const n = Math.round(len / 0.21), s = len / n, u: V3 = [0, rise / Math.hypot(run, rise), -run / Math.hypot(run, rise)]; for (let i = 0; i < n; i++) { const x = a[0] + (i + 0.5) * s, arc = (d: number, r: number): V3[] => [0, 1, 2, 3, 4].map((q): V3 => { const g = Math.PI * (1 - q / 4); return [x + Math.cos(g) * r, a[1] + 0.01 + Math.sin(g) * r * 0.8 + u[1] * d, a[2] + 0.05 + u[2] * d]; }); k.grid("clay", [arc(0, 0.085), arc(0.34, 0.075)]); k.grid("clay", [arc(0, 0.062), arc(0, 0.085)], { tint: mul(t, 0.6), noCast: true }); } });
}
/** The ridge along the top of two slopes. */
export const ridge = (k: Kit, a: V3, len: number, t: RGB = hex("#a84f34")) => { k.tube("clay", [a, [a[0] + len, a[1], a[2]]], 0.12, 8, { tint: t, lm: 3 }); };
/** Thatch: a hipped roof over x0..x1, z0..z1, its ridge along x (or a point), eaves at y. */
export function thatch(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, h: number, o: { hip?: number; seed?: number; lm?: number; poles?: boolean } = {}) {
  const r = rng(o.seed ?? 3), hip = o.hip ?? Math.min(x1 - x0, z1 - z0) / 2, zc = (z0 + z1) / 2, R0: V3 = [x0 + hip, y + h, zc], R1: V3 = [x1 - hip, y + h, zc], A: V3 = [x0, y, z1], B: V3 = [x1, y, z1], Cc: V3 = [x1, y, z0], D: V3 = [x0, y, z0], th = 0.3, L = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], lm = o.lm ?? 4;
  const face = (p: V3, q: V3, u: V3, v: V3) => { const w = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(6, Math.round(w / 0.45)), m = 5, rows: V3[][] = [], under: V3[][] = []; for (let j = 0; j <= m; j++) { const a: V3[] = [], b: V3[] = []; for (let i = 0; i <= n; i++) { const s = L(L(p, q, i / n), L(u, v, i / n), j / m), rag = j === 0 ? r() * 0.12 : 0; a.push([s[0], s[1] + th + Math.sin(i * 1.7 + j) * 0.02 - rag, s[2]]); b.push(s); } rows.push(a); if (j % 2 === 0 || j === m) under.push(b.filter((_, i) => i % 3 === 0 || i === n)); } k.grid("thatch", rows, { lm, off: [r() * 2, 0] }); k.grid("thatch", under, { lm: lm * 0.7, flip: true, tint: [0.75, 0.68, 0.6], noCast: true }); const e0: V3[] = [], e1: V3[] = []; for (let i = 0; i <= n * 2; i++) { const s = L(p, q, i / (n * 2)); e0.push([s[0], s[1] - 0.04 - r() * 0.16, s[2]]); e1.push([s[0], s[1] + th * 0.95, s[2]]); } k.grid("thatch", [e0, e1], { lm: 3, tint: [0.92, 0.88, 0.82], noCast: true }); k.grid("thatch", [e0, e1], { lm: 1.5, tint: [0.7, 0.64, 0.56], noCast: true, flip: true }); };
  face(A, B, R0, R1); face(B, Cc, R1, R1); face(Cc, D, R1, R0); face(D, A, R0, R0); if (R1[0] - R0[0] > 0.3) k.tube("thatch", [[R0[0] - 0.2, y + h + th, zc], [R1[0] + 0.2, y + h + th, zc]], 0.2, 7, { lm: 3 }); else k.lathe("thatch", R0[0], y + h + th - 0.25, zc, [[0.45, 0], [0.2, 0.35], [0.04, 0.6], [0, 0.62]], 8, { lm: 3 });
  if (o.poles) for (const [x, z] of [[x0 + 0.5, z0 + 0.5], [x1 - 0.5, z0 + 0.5], [x0 + 0.5, z1 - 0.5], [x1 - 0.5, z1 - 0.5]]) k.tube("wood", [[x, 0, z], [x, y + 0.35, z]], 0.09, 8, { tint: C.darkwood, lm: 4 });
}
/** Loggia behind an arcade: back wall, floor, ceiling. */
export function loggia(k: Kit, x0: number, x1: number, h: number, d: number, wall: RGB, front: Hole[], lm = 5) { inner(k, x0, x1, h, front, mul(wall, 0.95), { lm }); k.rect("stucco", [x0, 0, -d], [x1 - x0, 0, 0], [0, h, 0], { tint: mul(wall, 0.95), lm }); k.rect("pavers", [x0, -0.002, 0], [x1 - x0, 0, 0], [0, 0, -d], { lm: lm + 1, noCast: true }); k.rect("wood", [x0, h, -d], [x1 - x0, 0, 0], [0, 0, d], { tint: hex("#c79a63"), lm: 3 }); for (const [x, s] of [[x0, 1], [x1, -1]] as const) k.rect("stucco", [x, 0, s > 0 ? 0 : -d], [0, 0, s > 0 ? -d : d], [0, h, 0], { tint: mul(wall, 0.95), lm: 3, flip: false }); for (let x = x0 + 1; x < x1; x += 1.1) k.box("wood", x, h - 0.16, -d / 2, 0.1, 0.16, d, { tint: DARK, lm: 2, skip: "tns" }); }
/** A glazed or wooden door leaf set on a back wall. */
export const leaf = (k: Kit, x: number, z: number, w: number, h: number, c: RGB, glass = false) => { k.box("wood", x, 0, z + 0.03, w, h, 0.07, { tint: c, lm: 5, skip: "nb", bevel: 0.01 }); if (glass) for (const s of [-1, 1]) k.rect("glass", [x + s * w / 4 - w / 4 + 0.12, 0.35, z + 0.071], [w / 2 - 0.24, 0, 0], [0, h - 0.5, 0], { lm: 0.5, noCast: true }); else for (const s of [-1, 1]) for (const [y, q] of [[0.2, 0.75], [1.1, h - 1.35]]) k.box("wood", x + (s * w) / 4, y, z + 0.07, w / 2 - 0.26, q, 0.035, { tint: mul(c, 1.12), lm: 4, bevel: 0.02, skip: "n" }); };
/** A flag on a pole over a door. */
export const flagPole = (k: Kit, x: number, y: number) => { k.tube("wood", [[x, y, 0.03], [x, y + 1.1, 1.5]], 0.025, 6, { tint: hex("#d8c9a6"), lm: 2 }); const f = (c: RGB, i: number) => k.grid("cloth", [0, 1, 2, 3, 4].map((j) => [0, 1].map((q): V3 => [x + Math.sin(j * 1.1 + q) * 0.03, y + 1.05 - j * 0.2 - (i + q) * 0.0, 1.42 - (i + q) * 0.42 - j * 0.02])).reverse(), { tint: c, lm: 2, flip: true, gone: true }); /* (the flag itself moves: life/air-cloth.ts) */ FLAGS.push({ tip: k.place([x, y + 1.08, 1.47]).p, foot: k.place([x, y, 0.03]).p, w: 1.2, h: 0.78, c: ["#006341", "#f4efe4", "#c8102e"] }); f(hex("#006341"), 0); f(WHITE, 1); f(hex("#c8102e"), 2); };
/** Plants hanging from a sill or a balcony are put in by plants (BLOOMS); this is their box. */
export const planter = (k: Kit, x: number, y: number, w: number, z = 0.18) => { k.box("clay", x, y, z, w, 0.22, 0.24, { tint: C.clay, lm: 3, bevel: 0.015, skip: "n" }); if (z < 0.3) for (const s of [-1, 1]) { const X = x + s * w * 0.34; k.tube("steel", [[X, y - 0.17, 0.012], [X, y - 0.014, 0.02], [X, y - 0.014, z + 0.13], [X, y + 0.04, z + 0.135]], 0.011, 5, { tint: C.iron, lm: 1, fine: true }); k.tube("steel", [[X, y - 0.16, 0.014], [X, y - 0.02, z]], 0.008, 4, { tint: C.iron, lm: 1, fine: true }); } /* (its two brackets) */ const q = k.place([x, y + 0.22, z]); BLOOMS.push([...q.p, w * 0.5, q.rot]); };
/** Clothes drying on a line. */
export const washing = (k: Kit, a: V3, b: V3, seed: number) => { const r = rng(seed * 71 + 7), n = 2 + Math.floor(r()*6); k.tube("steel", Array.from({ length: 7 }, (_, i): V3 => { const t = i / 6; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.12, a[2] + (b[2] - a[2]) * t]; }), 0.006, 3, { tint: [0.6, 0.6, 0.58], lm: 1, fine: true }); const L = Math.hypot(b[0] - a[0], b[2] - a[2]), d: P = [(b[0] - a[0]) / L, (b[2] - a[2]) / L]; let s = 0.25; for (let i = 0; i < n && s < L - 0.6; i++) { const w = 0.35 + r() * 0.55, h = 0.34 + r() * 0.65, c = hex([
    ["#e6e2d3","#c9d4db","#fff6da","#9eaeae","#bfcddb"],
    ["#283947","#558da6","#497485","#d49657","#a9b5b7"],
    ["#b9543b","#208875","#f2bf57","#f5eadc","#794655"],
    ["#346478","#ce7862","#fff4d8","#595837","#ded694"]
  ][Math.floor(Math.abs(seed))%4][Math.floor(r()*5)]), p = (t: number, y: number, o: number): V3 => { const q = (s + t) / L; return [a[0] + d[0] * (s + t) + o * d[1], a[1] + (b[1] - a[1]) * q - Math.sin(q * Math.PI) * 0.12 - y, a[2] + d[1] * (s + t) - o * d[0]]; }; const j9 = i + Math.floor(Math.abs(seed)), sway = { amp: 0.26 * h, cut: h > w * 1.25 ? [2, 3][j9 % 2] : h > w * 0.8 ? [1, 4, 1, 3][j9 % 4] : [4, 5, 4][j9 % 3] }; const e0 = sway.cut === 3 ? 0.31 : sway.cut < 3 ? 0.21 : 0.12; /* (pegs where there is cloth: at a dress's straps, a shirt's shoulders, trousers' waist) */ const f0 = r() * 6.28, f1 = r() * 6.28, turns = 1.3 + r() * 0.9, rows = [0, 0.36, 0.74, 1].map((v) => Array.from({ length: 8 }, (_, i2) => { /* (it hangs from two pegs: the edge sags between them, folds run down from there and open towards the hem, which is never straight) */ const u = i2 / 7, m = Math.min(1, Math.max(0, (u - e0) / (1 - 2 * e0))), sag = (4 * m * (1 - m) * 0.05 + (u < e0 || u > 1 - e0 ? 0.018 : 0)) * (0.35 + 0.65 * v); return p(w * (0.5 + (u - 0.5) * (1 - 0.09 * (1 - v) - 0.03 * v)), h * (1 - v) + sag + (1 - v) * 0.022 * Math.sin(u * 6 + f1), (0.012 + 0.036 * (1 - v)) * Math.sin(u * 6.28 * turns + f0 + v * 0.8) + 0.008 * Math.sin(u * 15 + f1)); })); for (const e of [e0, 1 - e0]) PEGS.push([...k.place(p(w * e, 0, 0)).p, k.place([0, 0, 0]).rot + Math.atan2(-d[1], d[0])]); k.grid("cloth", rows, { tint: c, lm: 3, fine: true, sway }); k.grid("cloth", rows, { tint: mul(c, 0.8), lm: 2, flip: true, noCast: true, fine: true, sway }); s += w + 0.08 + r() * 0.2; } };
type P = [number, number];
/** Steps up to a floor `h` above the ground, `n` of them, each `d` deep, their back at z = 0: every riser, tread and worn edge is one
 *  piece, the two sides one each, so nothing lies in anything else (that was the dark gap at the bandstand). `back`: how far the sides reach behind. */
export const stairs = (k: Kit, x: number, w: number, n: number, h: number, d: number, o: PieceOpts & { mat?: string; back?: number; lm?: number } = {}) => {
  const { mat = "stone", back = 0, lm = 6, ...q } = o, a = x - w / 2, b = x + w / 2, r = h / n, c = 0.014, side: P[] = [[back, 0], [back, h]];
  for (let i = n - 1; i >= 0; i--) {
    const z = (n - i) * d, y = (i + 1) * r, off: P = [i * 0.37, i * 0.61]; side.push([c - z, y], [-z, y - c], [-z, i * r]);
    k.rect(mat, [a, i * r, z], [w, 0, 0], [0, r - c, 0], { ...q, lm, off }); k.grid(mat, [[[a, y - c, z], [b, y - c, z]], [[a, y, z - c], [b, y, z - c]]], { ...q, lm: lm * 0.6, off }); k.rect(mat, [a, y, z - c], [w, 0, 0], [0, 0, c - d], { ...q, lm, off });
  }
  k.poly(mat, [b, 0, 0], [0, 0, -1], [0, 1, 0], side, [], { ...q, lm }); k.poly(mat, [a, 0, 0], [0, 0, 1], [0, 1, 0], side.map(([u, v]): P => [-u, v]).reverse(), [], { ...q, lm });
};
/** The inside of a front with arches, as one sees it from the arcade behind it (the arches are half a metre deep). */
export const inner = (k: Kit, x0: number, x1: number, h: number, holes: Hole[], c: RGB, o: { z?: number; lm?: number; mat?: string } = {}) => {
  const z = o.z ?? -0.5, W = x1 - x0, out: P[] = [[0, 0]], cut: P[][] = []; for (const q of [...holes].filter((q) => q.kind === "arcade" || q.kind === "open").sort((a, b) => b.x - a.x)) {
    const a = x1 - q.x - q.w / 2, b = a + q.w, t = q.y + q.h, s = t - (q.arch ?? 0), top: P[] = q.arch ? Array.from({ length: 11 }, (_, i): P => { const g = Math.PI * (1 - i / 10); return [(a + b) / 2 + (Math.cos(g) * q.w) / 2, s + Math.sin(g) * q.arch!]; }) : [[a, t], [b, t]];
    if (q.y < 0.05) out.push([a, 0], ...top, [b, 0]); else cut.push([[a, q.y], [b, q.y], ...top.reverse()]); }
  out.push([W, 0], [W, h], [0, h]); k.poly(o.mat ?? "stucco", [x1, 0, z], [-1, 0, 0], [0, 1, 0], out, cut, { tint: c, lm: o.lm ?? 5 });
};
/** What a lamp hangs from. */
export const cord = (k: Kit, x: number, y0: number, y1: number, z: number) => { k.tube("steel", [[x, y0, z], [x, y1, z]], 0.011, 5, { tint: C.iron, lm: 1, fine: true }); k.lathe("steel", x, y1 - 0.05, z, [[0.02, 0], [0.06, 0.03], [0.06, 0.05]], 8, { tint: C.iron, lm: 1, fine: true }); };

// ---------------------------------------------------------------------------------------------- the main street, north side
function hotel(k: Kit, b: Lot) {
  const wall = hex(b.wall), f = hex("#1c6048"), n = 5, bay = 22 / n, holes: Hole[] = [];
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * bay; holes.push({ x, y: 0, w: 3.2, h: 3.75, arch: 1.35, kind: "arcade", surround: WHITE }); for (let j = 0; j < 4; j++) holes.push(sh({ x, y: 5.15 + j * 3.0, w: 1.3, h: 2.15, balcony: (i + j) % 2 === 0 || i === 2, sill: false, mull: [2, 2] }, f)); }
  const side = [0, 1, 2, 3, 4].flatMap((j) => row(5, 24, (x) => (j === 0 ? plain({ x, y: 1.3, w: 1.6, h: 2.0, surround: WHITE, sill: true }, f) : plain({ x, y: 2.5 + j * 3.0, w: 1.3, h: 1.6, surround: WHITE, sill: true }, f))));
  // (its back looks at the sea: a balcony for every other room)
  const sea = [8.2, 11, 13.8].map((x): Hole => ({ ...plain({ x, y: 1.3, w: 1.3, h: 1.5, surround: WHITE, sill: true }, f), kind: "grille" })).concat([0, 1, 2, 3].flatMap((j) => row(5, 22, (x, i) => sh({ x, y: 5.15 + j * 3.0, w: 1.3, h: 2.15, balcony: (i + j) % 2 === 0, sill: false, mull: [2, 2] }, f))));
  shell(k, b, holes, { left: side, right: side, back: sea, base: "#b5651d", foot: 0.7, lm: 10, band: [4.55], top: 1.4 }); quoins(k, 22, 24, 4.75, 16.3, mul(WHITE, 0.94)); loggia(k, 0.3, 21.7, 4.2, 3.2, wall, holes);
  for (const x of [2.2, 6.6, 15.4, 19.8]) leaf(k, x, -3.18, 2.4, 2.9, f, true); leaf(k, 11, -3.18, 3.0, 3.1, C.darkwood, true); for (const x of [4.4, 8.8, 13.2, 17.6]) cord(k, x, 3.74, 4.2, -1.6); for (const x of [4.4, 8.8, 13.2, 17.6]) k.lathe("gloss", x, 3.35, -1.6, [[0.05, 0.4], [0.16, 0.3], [0.2, 0.1], [0.14, 0], [0, 0]], 10, { tint: [1.3, 1.12, 0.8], lm: 2, flip: true, fine: true });
  board(k, 11, 15.35, 8.6, 1.05, { text: "Hotel Mar Azul", bg: "#1b6a80", fg: "#fff7e6", edge: "#f6ead2", font: "script" }); awning(k, 9.1, 12.9, 4.35, 1.9, 0.55, "#1f6f8b");
  k.at(0, 17, 0, 0, () => { for (const [x, z] of [[4, -18], [6, -18]]) tank(k, x, 0, z); thatch(k, 11.5, -13, 20.5, -5, 2.6, 2.1, { seed: 8, poles: true }); k.box("stucco", 16, 0, -11.4, 5, 1.05, 0.7, { tint: TEAL, lm: 3 }); k.box("wood", 16, 1.05, -11.4, 5.2, 0.07, 0.9, { tint: C.wood, lm: 3, skip: "" }); });
}
function visitor(k: Kit, b: Lot) {
  const f = hex("#2f6b4f"); shell(k, { ...b, h: 3.4 }, [door(6.5, 1.8, 2.6, f), sh({ x: 2.6, y: 0.95, w: 1.7, h: 1.6 }, f), sh({ x: 10.4, y: 0.95, w: 1.7, h: 1.6 }, f)], { left: row(3, 12, (x) => plain({ x, y: 1.0, w: 1.2, surround: WHITE, sill: true }, f)), right: row(3, 12, (x) => plain({ x, y: 1.0, w: 1.2, surround: WHITE, sill: true }, f)), top: false, roof: false, lm: 12, base: "#2f6b4f", foot: 0.5 });
  // (its walls stop under the roof: ridge along the front, a deep porch)
  k.at(0, 0, 0, 0, () => { for (const [x, s] of [[13, 1], [0, -1]] as const) k.poly("stucco", [x, 3.4, 0], [0, 0, -s], [0, 1, 0], s > 0 ? [[0, 0], [12, 0], [6, 2.9]] : [[-12, 0], [0, 0], [-6, 2.9]], [], { tint: hex(b.wall), lm: 5 }); });
  tejado(k, [-0.7, 2.75, 2.5], 14.4, 8.5, 3.55); k.at(13, 0, -12, Math.PI, () => tejado(k, [-0.7, 3.05, 0.7], 14.4, 6.7, 3.25)); ridge(k, [-0.7, 6.36, -6], 14.4);
  for (const x of [0, 4.2, 8.8, 13]) { k.box("oldpaint", x, 0, 2.2, 0.18, 2.75, 0.18, { tint: WHITE, lm: 7, bevel: 0.012 }); k.box("concrete", x, 0.1, 2.2, 0.26, 0.09, 0.26, { tint: [0.8, 0.77, 0.72], lm: 2, bevel: 0.01 }); for (const s of [-1, 1]) if (x + s > -0.5 && x + s < 13.5) k.tube("wood", [[x, 2.2, 2.2], [x + s * 0.5, 2.72, 2.2]], 0.04, 5, { tint: WHITE, lm: 2 }); } k.box("wood", 6.5, 2.72, 2.2, 13.4, 0.18, 0.16, { tint: WHITE, lm: 5, skip: "" });
  k.box("concrete", 6.5, 0, 1.2, 13.6, 0.1, 2.5, { tint: [0.8, 0.77, 0.72], lm: 7 }); board(k, 6.5, 2.95, 5.6, 0.62, { text: "Información Turística", bg: "#1c5b45", fg: "#fff8e8", edge: "#f6ead2" }, 2.34); planter(k, 2.6, 0.62, 1.7); planter(k, 10.4, 0.62, 1.7);
}
function museum(k: Kit, b: Lot) {
  const st = hex("#e9d6b2"), f = hex("#5c3a22"), n = 7, bay = 30 / n, holes: Hole[] = []; for (let i = 0; i < n; i++) { const x = (i + 0.5) * bay; if (i === 3) holes.push({ x, y: 0, w: 2.8, h: 5.0, arch: 1.4, kind: "door", frame: f, surround: st }); else holes.push({ x, y: 1.35, w: 1.7, h: 3.3, arch: 0.85, frame: f, surround: st, mull: [2, 3] }); holes.push({ x, y: 6.35, w: 1.6, h: 2.35, frame: f, surround: st, mull: [2, 2], balcony: i === 3, kind: "glass" }); }
  const side = row(5, 24, (x) => plain({ x, y: 1.35, w: 1.6, h: 2.9, surround: st, sill: true }, f)).concat(row(5, 24, (x) => plain({ x, y: 6.35, w: 1.5, h: 2.2, surround: st, sill: true }, f))); shell(k, b, holes, { left: side, right: side, back: row(6, 30, (x) => plain({ x, y: 8.55, w: 1.3, h: 1.15 }, f)), base: "#a0522d", foot: 0.95, lm: 10, band: [5.65], top: 1.7 }); k.at(30, 0, -24, Math.PI, () => k.rect("mural2", [5.2, 1.12, 0.09], [19.6, 0, 0], [0, 6.7, 0], { lm: 9 })); greca(k, 30, 9.35, 0.7, hex("#a0522d"), 3);
  for (let i = 0; i <= n; i++) { const x = Math.min(29.6, Math.max(0.4, i * bay)); /* (each on a foot: a block, a rounded ring over it, a small slope into the shaft) */ k.box("stone", x, 0, 0.13, 0.84, 0.99, 0.26, { tint: mul(st, 0.9), lm: 6, bevel: 0.018, skip: "nb" }); k.box("stucco", x, 0.99, 0.12, 0.8, 0.09, 0.24, { tint: st, lm: 4, bevel: 0.03, skip: "nb" }); k.box("stucco", x, 1.08, 0.105, 0.71, 0.06, 0.21, { tint: st, lm: 3, bevel: 0.022, skip: "nb" }); k.box("stucco", x, 1.13, 0.09, 0.62, 4.42, 0.18, { tint: st, lm: 6, skip: "nb", bevel: 0.012 }); k.box("stucco", x, 5.35, 0.12, 0.82, 0.22, 0.26, { tint: st, lm: 4, skip: "n", bevel: 0.02 }); }
  k.at(0, 11, 0, 0, () => { for (let i = 0; i <= n; i++) { const x = Math.min(29.6, Math.max(0.4, i * bay)); k.box("stucco", x, 0, -0.1, 0.5, 1.0, 0.4, { tint: st, lm: 4, bevel: 0.02 }); k.lathe("stone", x, 1.0, -0.1, [[0.12, 0], [0.1, 0.08], [0.24, 0.32], [0.2, 0.42], [0.06, 0.5], [0, 0.62]], 10, { lm: 3 }); } k.box("stucco", 15, 0.8, -0.1, 29.4, 0.14, 0.3, { tint: st, lm: 3, skip: "" }); for (let x = 0.9; x < 29.4; x += 0.42) k.lathe("stucco", x, 0, -0.1, [[0.07, 0], [0.05, 0.1], [0.1, 0.3], [0.05, 0.55], [0.07, 0.8]], 6, { tint: st, lm: 1, fine: true }); });
  stairs(k, 15, 6.4, 3, 0.42, 0.42); board(k, 15, 8.84, 8.2, 0.52, { text: "Museo de la Costa Maya", bg: "#7a3416", fg: "#ffe9c4", edge: "#e9d6b2", font: "serif" }, 0.13); /* (under the frieze: below the balcony it lay in the shade) */
  for (const [x, c] of [[9.6, "#1f4e6b"], [20.4, "#8a2f1c"]] as const) { k.tube("steel", [[x - 0.78, 7.75, 0.3], [x + 0.78, 7.75, 0.3]], 0.025, 6, { tint: C.iron, lm: 1 }); k.tube("wood", [[x - 0.68, 4.75, 0.3], [x + 0.68, 4.75, 0.3]], 0.02, 6, { tint: DARK, lm: 1 }); for (const s of [-0.7, 0.7]) { k.tube("steel", [[x + s, 7.75, 0.0], [x + s, 7.75, 0.3]], 0.018, 6, { tint: C.iron, lm: 1 }); k.tube("steel", [[x + s, 7.5, 0.01], [x + s, 7.74, 0.24]], 0.01, 5, { tint: C.iron, lm: 1, fine: true }); k.box("steel", x + s, 7.44, 0.012, 0.09, 0.4, 0.02, { tint: C.iron, lm: 1, fine: true }); } { const cloth = (e: number): V3[][] => [0, 1, 2, 3, 4, 5, 6].map((j) => Array.from({ length: 11 }, (_, i): V3 => [x - 0.65 + i * 0.13, 4.76 + j * 0.4967, 0.3 + foldAt(i / 10, j / 6, 0.05) - e])); k.grid("cloth", cloth(0.004), { tint: hex(c), lm: 5 }); k.grid("cloth", cloth(0.008).map((q) => [...q].reverse()), { tint: mul(hex(c), 0.8), lm: 3, noCast: true }); const q = k.place([x, 6.25, 0.3]); SIGNS.push({ p: q.p, rot: q.rot, w: 1.3, h: 2.98, soft: 0.05, art: x < 15 ? "canoe" : "mask", text: x < 15 ? "Mareas y|mercaderes" : "Colores de|la noche", sub: x < 15 ? "sala permanente" : "nueva exposición · planta alta", bg: x < 15 ? "#17506b" : "#8a2f1c", edge: x < 15 ? "#0f3147" : "#551a12", fg: "#fff1d6" }); } }
}
function police(k: Kit, b: Lot) {
  const f = hex("#6a2224"), holes: Hole[] = [door(8, 2.2, 2.9, C.darkwood), ...[2.4, 5.0, 11.0, 13.6].map((x) => ({ x, y: 1.05, w: 1.3, h: 1.8, kind: "grille" as const, frame: f, surround: WHITE, mull: [2, 2] as [number, number] })), ...[2.4, 5.0, 8, 11.0, 13.6].map((x) => sh({ x, y: 4.75, h: 2.0, balcony: x === 8, sill: false }, f))], side = row(4, 16, (x, i): Hole => (i === 3 ? { ...plain({ x, y: 1.1, surround: WHITE, sill: true }, f), kind: "grille" } : plain({ x, y: 1.1, surround: WHITE, sill: true }, f))).concat(row(4, 16, (x) => plain({ x, y: 4.9, surround: WHITE, sill: true }, f)));
  shell(k, b, holes, { left: side, right: side, base: "#8a1c2b", foot: 1.0, lm: 11, band: [4.1], top: 1.2 }); board(k, 8, 3.25, 5.4, 0.62, { text: "Policía Municipal", bg: "#8a1c2b", fg: "#fff6e6", edge: "#f6ead2" }); awning(k, 6.4, 9.6, 3.2, 1.3, 0.4, "#8a1c2b"); for (const x of [6.3, 9.7]) { k.box("steel", x, 2.3, 0.14, 0.2, 0.32, 0.2, { tint: C.iron, lm: 2 }); k.box("gloss", x, 2.34, 0.14, 0.17, 0.22, 0.22, { tint: [0.05, 0.16, 0.7], lm: 2, skip: "n" }); } flagPole(k, 4.0, 4.3); k.at(16, 0, 0, Math.PI / 2, () => cooler(k, 6, 3.3)); k.at(0, 8, 0, 0, () => { k.tube("steel", [[12, 0, -6], [12, 5.5, -6]], 0.05, 6, { tint: [0.6, 0.6, 0.6], lm: 1 }); for (const y of [3.2, 4.2, 5.1]) k.tube("steel", [[11.4, y, -6], [12.6, y, -6]], 0.02, 4, { tint: [0.6, 0.6, 0.6], lm: 1 }); });
}
// The same front rows set the positions and names of the price cards in west.ts.
export const MARKET_ROWS: [number, Produce[], Produce[]][] = [[3.4, FRUIT, FRUIT2], [15.6, GREENS, GREENS2]];
function market(k: Kit, b: Lot) {
  const f = hex("#2a9d8f"), holes: Hole[] = [3.4, 9.5, 15.6].map((x, i) => ({ x, y: 0, w: i === 1 ? 4.6 : 4.4, h: 4.0, arch: 1.1, kind: "arcade" as const, surround: WHITE })); shell(k, b, holes, { left: row(4, 14, (x) => ({ ...plain({ x, y: 2.6, w: 1.5, h: 1.2, surround: WHITE, sill: true }, f), kind: "grille" as const })), right: row(4, 14, (x) => ({ ...plain({ x, y: 2.6, w: 1.5, h: 1.2, surround: WHITE, sill: true }, f), kind: "grille" as const })), base: "#2a9d8f", foot: 1.1, lm: 11, top: 1.2 }); loggia(k, 0.4, 18.6, 4.6, 5.5, hex("#efe3c8"), holes, 6); greca(k, 19, 5.75, 0.55, f, 3);
  board(k, 9.5, 4.55, 7.6, 0.8, { text: "Mercado Municipal", bg: "#1f7f7c", fg: "#fff6dc", edge: "#f6ead2" }); awning(k, 1.2, 5.6, 3.35, 1.7, 0.5, "#e76f51"); awning(k, 13.4, 17.8, 3.35, 1.7, 0.5, "#2a9d8f");
  // the hall itself behind the stalls, open in three bays: panes that show the market's room (town/peek.ts)
  k.rect("glass", [0.9, 0.02, -5.44], [17.2, 0, 0], [0, 4.02, 0], { lm: 0.5, noCast: true }); k.box("stucco", 9.5, 4.02, -5.4, 17.8, 0.58, 0.24, { tint: hex("#efe3c8"), lm: 4, skip: "nt" }); k.box("wood", 9.5, 3.9, -5.36, 17.4, 0.14, 0.2, { tint: f, lm: 3, skip: "n" });
  for (const x of [0.72, 6.5, 12.5, 18.28]) { k.box("stucco", x, 0, -5.34, 0.46, 4.02, 0.4, { tint: hex("#efe3c8"), lm: 4, skip: "bt", bevel: 0.02 }); k.box("stucco", x, 0, -5.34, 0.5, 1.1, 0.44, { tint: f, lm: 4, skip: "b", bevel: 0.02 }); }
  // stalls inside the arches, crates of fruit before them
  const r = rng(61), FR: [Produce[], Produce[]] = [FRUIT, GREENS], VE: [Produce[], Produce[]] = [GREENS, FRUIT2]; for (const [x, z, w] of [[3.4, -2.0, 3.6], [15.6, -2.0, 3.6], [3.4, -4.8, 3.6], [9.5, -4.9, 3.4], [15.6, -4.8, 3.6]]) crates(k, x, z, w, r, x > 9 ? VE : FR, 0, z < -4 ? 1.7 : 1.45); for (const [x, low, high] of MARKET_ROWS) crates(k, x, 0.75, 2.0, r, [low, high], 0, 1.14); for (const [x, z] of [[3.4, -2.9], [6.5, -2.4], [9.5, -3.4], [12.5, -2.4], [15.6, -2.9]]) { cord(k, x, 3.79, 4.6, z); k.lathe("gloss", x, 3.3, z, [[0.03, 0.5], [0.2, 0.22], [0.24, 0.16], [0, 0.18]], 10, { tint: [1.5, 1.25, 0.85], lm: 2, flip: true, fine: true }); }
}
/** Wooden crates heaped with fruit. */
export function crates(k: Kit, x: number, z: number, w: number, r: () => number, sorts: [Produce[], Produce[]], y = 0, /** how far off one sees them from (produce.ts) */ far = 1) {
  // (two steps of boards; on each a row of open crates that lean towards the buyer)
  const n = Math.max(1, Math.round(w / 0.62)); for (const [q, h] of [[0, 0.3], [1, 0.62]] as const) { const Z = z - q * 0.5; for (let i = 0; i < 3; i++) { const t = h / 3 - 0.012; k.box("wood", x, y + 0.008 + i * (h / 3), Z + 0.207, w, t, 0.03, { tint: mul(hex("#8a6238"), 0.82 + r() * 0.3), lm: 4, skip: "n", off: [r(), r()] }); } k.box("wood", x, y, Z - 0.02, w - 0.03, h - 0.01, 0.42, { tint: hex("#6b4a2a"), lm: 4 });
    for (let i = 0; i < n; i++) { const cw = w / n - 0.035, cx = x - w / 2 + ((i + 0.5) * w) / n, t = mul(hex("#c09a66"), 0.78 + r() * 0.35), H = y + h - 0.01, hf = 0.1, hb = 0.17; for (const [yy, hh] of [[0, 0.045], [0.055, 0.045]]) { k.box("wood", cx, H + yy, Z + 0.223, cw - 0.01, hh, 0.012, { tint: mul(t, 0.94 + r() * 0.12), lm: 2, fine: true, skip: "" }); k.box("wood", cx, H + yy + 0.07, Z - 0.223, cw - 0.01, hh, 0.012, { tint: t, lm: 1.5, fine: true, skip: "" }); } for (const s of [-1, 1]) k.poly("wood", [cx + s * (cw / 2), H, Z + 0.22], [0, 0, -1], [0, 1, 0], [[0, 0], [0.44, 0], [0.44, hb], [0, hf]], [], { tint: mul(t, 0.9), lm: 1, fine: true, noCast: true, flip: s < 0 }); for (const s of [-1, 1]) k.poly("wood", [cx + s * (cw / 2 - 0.008), H, Z + 0.22], [0, 0, -1], [0, 1, 0], [[0, 0], [0.44, 0], [0.44, hb], [0, hf]], [], { tint: mul(t, 0.6), lm: 1, fine: true, noCast: true, flip: s > 0 });
      const S = sorts[q]; produce(k, S[i % S.length], cx, Z, cw - 0.03, 0.42, H + 0.055, H + 0.125, r, far > 1 ? far : q || y ? 1.14 : 1); } }
}

// ---------------------------------------------------------------------------------------------- the main street, south side
/** Five shopkeepers, five different ways of keeping the sun off the glass. */
function shop(k: Kit, b: Lot, o: { f: RGB; base: string; sign: { bg: string; fg: string; font?: "sans" | "script" | "serif"; art?: "flower" | "cross" }; seed: number; bare?: boolean; low?: { left?: number[]; right?: number[] } }) {
  const { w: W, h: H, door: x, id } = b, f = o.f, tint = hex(b.wall), trim = hex(b.trim);
  const chemist = id === "pharmacy", cafe = id === "cafe", kitchen = id === "trattoria", linen = id === "threads", salon = id === "salon";
  const y2 = kitchen ? 4.55 : 4.2, wood = hex("#71371f"), brass = hex("#bc904f");
  // The door has the same centre and clear width in all five. Keep the two panes for the notices.
  const holes: Hole[] = [{ x, y: 0, w: 1.7, h: cafe ? 2.8 : 2.72, arch: cafe ? 0.62 : undefined, kind: "shop", frame: kitchen || cafe ? wood : f, mull: [2, 1], surround: WHITE }];
  for (const s of [-1, 1]) {
    const gap = kitchen ? 1.26 : salon ? 0.89 : 0.75, w = x - 1.6 - gap;
    const y = linen ? 0.31 : kitchen ? 0.72 : chemist ? 0.55 : 0.48;
    holes.push({ x: x + s * (1.6 + w / 2), y, w, h: (cafe ? 3.17 : kitchen ? 3.02 : 2.74) - y,
      arch: cafe ? 0.87 : salon ? 0.38 : undefined, kind: "shop", frame: kitchen ? wood : f, surround: WHITE,
      mull: [chemist ? 5 : salon ? 2 : kitchen ? 5 : 4, 1] });
  }
  if (chemist) {
    for (const a of [2.4, 6.12, 9.88, 13.6]) holes.push(plain({ x: a, y: 4.62, w: 2.45, h: 1.18, surround: WHITE, sill: true, mull: [3, 1] }, f));
  } else if (linen) {
    for (const a of [3.15, 10.85]) holes.push(plain({ x: a, y: 4.17, w: 2.48, h: 2.23, arch: 0.82, surround: WHITE, balcony: true, mull: [2, 2] }, f));
    holes.push(plain({ x, y: 4.6, w: 1.25, h: 1.35, surround: WHITE, sill: true }, f));
  } else if (salon) {
    for (const a of [2.5, 7.5]) holes.push(plain({ x: a, y: 4.12, w: 1.82, h: 1.45, surround: WHITE, mull: [3, 1] }, f));
  } else holes.push(...row(3, W, (a) => sh({ x: a, y: y2, w: kitchen ? 1.34 : 1.15, h: 2, balcony: cafe, sill: false }, f)));
  const side = row(4, b.d, (a, i) => (i % 3 === 1 ? sh({ x: a, y: y2 + 0.2, w: 1.0, h: 1.5, sill: true }, f) : plain({ x: a, y: y2 + 0.2, surround: WHITE, sill: true }, f)));
  const low = (q: number[] = []): Hole[] => q.map((a) => ({ ...plain({ x: a, y: 1.35, w: 0.95, h: 1.15, surround: WHITE, sill: true }, f), kind: "grille" }));
  const back = [...row(3, W, (a, i) => (i === 1 ? door(a, 1.1, 2.3, mul(f, 0.8)) : { ...plain({ x: a, y: 1.2, surround: WHITE, sill: true }, f), kind: "grille" as const })), ...row(3, W, (a) => plain({ x: a, y: y2 + 0.2, surround: WHITE, sill: true }, f))];
  shell(k, b, holes, { left: o.bare ? undefined : side.concat(low(o.low?.left)), noBand: o.bare ? "left" : undefined, right: side.concat(low(o.low?.right)), back,
    base: o.base, foot: linen ? 0.2 : kitchen ? 0.58 : 0.42, lm: 12, band: salon || chemist ? [] : [y2 - 0.45], top: kitchen ? false : salon ? 0.64 : 1.05,
    wear: o.seed * 13, worn: chemist ? 0.24 : cafe ? 0.84 : kitchen ? 1.03 : linen ? 0.55 : 0.36 });
  const signY = kitchen ? 3.3 : 3.02, signW = Math.min(W - 3, 6.2);
  board(k, x, signY, signW, 0.6, { text: b.name!, ...o.sign, edge: "#f6ead2" });
  pickLamps(k, x, signY + 0.7, signW);
  const ledge = (a: number, y: number, z: number, w: number, h: number, d: number, c: RGB) =>
    k.box("stucco", a, y, z, w, h, d, { tint: c, bevel: 0.016, lm: 5, skip: "" });
  // A fanlight at La Ceiba. At Lucía's the doors and jambs have dark raised panels.
  if (cafe) for (const a of [-0.98, -0.5, 0.5, 0.98]) k.tube("wood", [[x, 2.18, -0.131], [x + 0.84 * Math.sin(a), 2.18 + 0.61 * Math.cos(a), -0.131]], 0.018, 6, { tint: wood, lm: 2 });
  for (const s of [-1, 1]) {
    const a = x + s * 0.42, c = cafe || kitchen ? wood : f;
    if (kitchen || cafe || salon) {
      const h = kitchen ? 0.86 : cafe ? 0.58 : 0.29;
      k.box("wood", a, 0.04, -0.112, 0.8, h, 0.068, { tint: c, lm: 6, bevel: 0.014 });
      k.box("wood", a, 0.132, -0.057, 0.61, h - 0.17, 0.045, { tint: mul(c, 1.24), lm: 4, bevel: 0.02 });
    }
    if (kitchen || linen) for (const q of [-1, 1]) k.box("wood", a + q * 0.36, 0.06, -0.116, 0.085, 2.6, 0.07, { tint: c, lm: 4, bevel: 0.007 });
    if (linen || chemist) k.box("steel", a, 0.09, -0.116, 0.78, linen ? 0.18 : 0.09, 0.034, { tint: linen ? brass : WHITE, lm: 3 });
    if (chemist) {
      // Green safety band across both panes and a white horizontal push bar.
      k.box("steel", a, .884,-.142,.741,.119,.012,{tint:trim,lm:1});
      k.box("steel", a, .828,-.142,.741,.021,.012,{tint:WHITE,lm:1});
      k.tube("steel", [[a-.272,1.08,-.16],[a-.272,1.08,-.055],[a+.272,1.08,-.055],[a+.272,1.08,-.16]],.022,7,{tint:WHITE,lm:1});
    } else if (salon) {
      // The half-round chrome pulls meet in a circle.
      k.tube("chrome",Array.from({length:13},(_,i):V3=>{
        const t=i*Math.PI/12; return [x+s*(.061+.188*Math.sin(t)),1.28+.188*Math.cos(t),-.15+.078*Math.sin(t)];
      }),.02,6,{tint:WHITE,lm:1});
      for (const y of [.738,.81,2.25]) k.box("steel",a,y,-.154,.756,.017,.007,{tint:WHITE,lm:1});
    } else {
      if(linen) {
        // Narrow leaves of the folding doors, on brass hinges.
        k.box("wood",a,.13,-.137,.038,2.52,.055,{tint:f,lm:3});
        for(const y of [.26,1.31,2.32]) k.box("steel",a,y,-.094,.071,.11,.036,{tint:brass,lm:1});
      }
      const grip = linen ? .68 : .32, X=x+s*(kitchen||linen?.185:.125);
      k.tube("steel",[[X,1.1,-.18],[X,1.1,-.045],[X,1.1+grip,-.045],[X,1.1+grip,-.18]],.021,7,{tint:brass,lm:2});
    }
  }
  if (chemist) {
    // A concrete sun shelf with a green drip and three steps above the dispensary.
    ledge(x, 2.83, 0.57, W - 2.15, 0.12, 1.2, WHITE);
    ledge(x, 2.8, 1.17, W - 2.1, 0.09, 0.08, trim);
    for (const a of [1.32, 4.55, W - 4.55, W - 1.32]) k.tube("steel", [[a, 2.92, 1.04], [a, 3.68, 0.01]], 0.016, 5, { tint: C.iron, lm: 2 });
    for (let j = 0; j < 3; j++) ledge(x, H + j * 0.29, -0.16, 8.6 - 2.35 * j, 0.29, 0.32, tint);
    for (let i = -2; i <= 2; i++) ledge(x + i * 0.36, 6.34, 0.055, 0.125, 0.76 - 0.11 * Math.abs(i), 0.12, WHITE);
    ledge(x, H + 0.87, -0.16, 4.06, 0.085, 0.44, trim);
  } else if (cafe) {
    // A curved coping over a solid, double-sided parapet.
    const edge = Array.from({ length: 33 }, (_, i): P => { const t = (i - 16) / 16; return [x + t * 5, H + 0.13 + 1.03 * Math.cos(t * Math.PI / 2) ** 6]; });
    const outline: P[] = [[x - 5, H], [x + 5, H], ...edge.slice().reverse()];
    k.poly("stucco", [0, 0, 0], [1, 0, 0], [0, 1, 0], outline, [], { tint, lm: 7 });
    k.poly("stucco", [0, 0, -0.28], [1, 0, 0], [0, 1, 0], outline, [], { tint, lm: 3, flip: true });
    k.grid("stucco", edge.map(([a, y]) => [[a, y, -0.28], [a, y, 0]]), { tint: WHITE, lm: 4 });
    k.tube("stucco", edge.map(([a, y]) => [a, y, 0.035]), 0.071, 8, { tint: WHITE, lm: 4 });
    for (const a of [x - 5, x + 5]) {
      ledge(a, H, -0.14, 0.38, 0.44, 0.38, tint);
      ledge(a, H + 0.44, -0.14, 0.47, 0.09, 0.46, WHITE);
    }
    spot(k, "patch", 2.08, 3.1, 1.8, 0.48, { k: 0.65, seed: 107 });
  } else if (kitchen) {
    balcony(k, x, y2 - 0.05, W - 2.4, 0.85);
    tejado(k, [-0.22, H - 0.47, 0.97], W + 0.44, 1.88, 0.96);
    ridge(k, [-0.22, H + 0.49, -0.91], W + 0.44);
    for (let i = 0; i < 16; i++) k.tube("wood", [[0.5 + i, H - 0.48, 0], [0.5 + i, H - 0.57, 0.92]], 0.065, 6, { tint: C.darkwood, lm: 2 });
    for (const a of [0.57, W - 0.57]) ledge(a, 0.58, 0.045, 0.58, 3.42, 0.12, hex("#edc085"));
    spot(k, "flake", W - 0.56, 1.16, 0.48, 0.92, { z: 0.11, k: 0.84, seed: 24 });
  } else if (linen) {
    // A ventilated roof wall and a single run of canvas over both displays.
    for (const a of [0.4, W - 0.4]) ledge(a, H, -0.16, 0.4, 0.72, 0.34, trim);
    for (let j = 0; j <= 22; j++) ledge(0.74 + j * (W - 1.48) / 22, H, -0.16, 0.16, 0.52, 0.2, tint);
    ledge(x, H + 0.52, -0.16, W - 1.2, 0.11, 0.32, WHITE);
    awning(k, 0.53, W - 0.53, 2.92, 1.66, 0.46, b.awning!);
    for (const a of [1.04, W - 1.04]) spot(k, "streak", a, 3.8, 0.47, 2.8, { seed: a * 12, k: 0.4 });
  } else {
    // Curved plum shade on a light edge. Tile fins turn the corner towards the mural.
    for (const s of [-1, 1]) {
      const a = x + s * 3.18;
      const roof = Array.from({ length: 13 }, (_, j): V3[] => {
        const t = j * Math.PI / 24, y = 2.52 + 0.51 * Math.sin(t), z = 0.02 + 1.14 * Math.cos(t);
        return [[a - 1.39, y, z], [a + 1.39, y, z]];
      });
      k.grid("cloth", roof, { tint: trim, lm: 5 });
      k.grid("cloth", roof, { tint: mul(trim, 0.66), lm: 2, flip: true, noCast: true });
      for (const i of [0, 1]) {
        const rim = roof.map(r => r[i]);
        k.tube("steel", rim, 0.024, 6, { tint: WHITE, lm: 2 });
        k.grid("cloth", rim.map(p => [p, [p[0], 2.52, 0.02]]), { tint: trim, lm: 3, flip: i === 1 });
      }
      ledge(a, 2.46, 1.15, 2.8, 0.065, 0.06, WHITE);
    }
    for (let j = -2; j <= 2; j++) ledge(x + j * 0.39, 3.92, 0.048, 0.22, 3.66 - 0.35 * Math.abs(j), 0.23, j % 2 ? trim : WHITE);
    ledge(x, 5.96, 0.05, W - 0.25, 0.11, 0.15, WHITE);
  }
  k.at(0, H, 0, 0, () => { const r = rng(o.seed), a = 2 + r() * 3; tank(k, a, 0, -b.d * 0.6); if (r() < 0.6) tank(k, a + 1.4 + r(), 0, -b.d * 0.6); });
  k.at(W, 0, 0, Math.PI / 2, () => { cooler(k, 5.4, 3.2); pipe(k, 0.6, H - 0.5); });
  if (!o.bare) k.at(0, 0, -b.d, -Math.PI / 2, () => cooler(k, 6.4, 3.3));
  pipe(k, 0.22, H - 0.5);
}
function bank(k: Kit, b: Lot) {
  const f = hex("#4a2c18"), st = hex("#f2e3c2"), side = row(4, 14, (x): Hole => ({ ...plain({ x, y: 1.4, h: 2.2, surround: st, sill: true }, f), kind: "grille" })).concat(row(4, 14, (x) => plain({ x, y: 5.6, surround: st, sill: true }, f))); shell(k, b, [door(7.5, 2.2, 3.6, f, st), ...[2.6, 12.4].map((x) => ({ x, y: 1.1, w: 1.6, h: 2.7, kind: "grille" as const, frame: f, surround: st, mull: [2, 3] as [number, number] })), ...[2.6, 7.5, 12.4].map((x) => ({ x, y: 5.6, w: 1.5, h: 1.75, frame: f, surround: st, mull: [2, 2] as [number, number] }))], { left: side, right: side, base: "#7a3e1d", band: [5.05], foot: 0.9, lm: 11, top: 1.4 });
  for (const x of [4.75, 10.25]) column(k, x, 0.12, 1.35, 4.38, 0.3, st); for (const x of [1.0, 14.0]) column(k, x, 0.12, 1.35, 4.38, 0.3, st); k.box("stucco", 7.5, 4.64, 0.85, 14.6, 0.5, 1.75, { tint: st, lm: 7, skip: "n", bevel: 0.03 }); k.extrude("stucco", [0.15, 5.14, 1.75], [14.85, 5.14, 1.75], [[0, 0], [0.12, 0.05], [0.12, 0.12], [-0.3, 0.14]], { tint: st, lm: 3 }); stairs(k, 7.5, 14.6, 2, 0.24, 0.9);
  board(k, 7.5, 4.67, 7.2, 0.42, { text: "Banco del Puerto", bg: "#f2e3c2", fg: "#5b2f14", edge: "#c9a45a", font: "serif" }, 1.78); k.at(0, 9, 0, 0, () => { k.poly("stucco", [3.5, 0, -0.05], [1, 0, 0], [0, 1, 0], [[0, 0], [8, 0], [8, 0.4], [4, 1.7], [0, 0.4]], [], { tint: hex(b.wall), lm: 5 }); k.poly("stucco", [11.5, 0, -0.35], [-1, 0, 0], [0, 1, 0], [[0, 0], [8, 0], [8, 0.4], [4, 1.7], [0, 0.4]], [], { tint: hex(b.wall), lm: 2 }); for (const s of [-1, 1]) k.box("stucco", 7.5 + s * 2, 0.98, -0.2, 0.01, 0.01, 0.01); k.at(7.5, 0.75, -0.02, 0, () => { k.at(0, 0, 0, 0, () => ring(k, 0, 0, 0.03, 0.44, 0.5, hex("#7a3e1d"))); }); for (const [a, b] of [[[3.3, 0.38, -0.05], [7.5, 1.745, -0.05]], [[7.5, 1.745, -0.05], [11.7, 0.38, -0.05]]] as [V3, V3][]) k.extrude("stucco", a, b, [[0, -0.05], [0.12, -0.03], [0.12, 0.07], [-0.32, 0.09]], { tint: st, lm: 3 }); });
}
export const ring = (k: Kit, x: number, y: number, z: number, r0: number, r1: number, c: RGB, clock = false) => { const n = 32, p = (r: number, q: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r, z + q]); k.grid("stucco", [p(r0, 0.04), p(r1, 0.04)], { tint: c, lm: 4, flip: true }); k.grid("stucco", [p(0.001, 0.02), p(r0, 0.02)], { tint: WHITE, lm: 4, flip: true }); k.grid("stucco", [p(r1, 0.04), p(r1, -0.04)], { tint: c, lm: 2, flip: true }); if (clock) SIGNS.push({ ...k.place([x, y, z + 0.032]), w: 2 * r0, h: 2 * r0, text: "", art: "clock", bg: "#fff2ce", fg: "#101823", edge: "#1d3841" }); };
/** The pink letter box before the post office: a steel box on a plinth, a rounded roof with a rim, a slot under its hood, the door with hinges and lock, when it is emptied. */
function letterBox(k: Kit, x: number, z: number) {
  const P = hex("#d02a78"), D = mul(P, 0.55), W = 0.25, Z = 0.225, F = Z + 0.001; k.at(x, 0, z, 0, () => {
    k.box("steel", 0, 0, 0, 0.44, 0.075, 0.39, { tint: [0.05, 0.05, 0.055], lm: 4, skip: "b" }); k.box("gloss", 0, 0.075, 0, W * 2, 1.055, Z * 2, { tint: P, lm: 5, bevel: 0.028 }); k.box("gloss", 0, 1.108, 0, W * 2 + 0.036, 0.034, Z * 2 + 0.036, { tint: P, lm: 4, bevel: 0.01, skip: "" });
    const arc = Array.from({ length: 13 }, (_, i): [number, number] => { const a = (i / 12) * Math.PI; return [Math.cos(a) * Z, 1.14 + Math.pow(Math.sin(a), 0.85) * 0.165]; }); k.grid("gloss", arc.map(([c, y]): V3[] => [[-W, y, c], [0, y, c], [W, y, c]]), { tint: P, lm: 5 });
    for (const s of [1, -1]) k.poly("gloss", [s * W, 0, 0], [0, 0, -s], [0, 1, 0], arc.map(([c, y]): [number, number] => [c, y]), [], { tint: P, lm: 4 });
    // the slot, its frame and the hood that keeps the rain out
    k.box("gloss", 0, 1.012, F, 0.38, 0.078, 0.012, { tint: P, lm: 2, bevel: 0.004, skip: "n" }); k.box("rubber", 0, 1.03, F + 0.002, 0.31, 0.03, 0.013, { tint: [0.012, 0.012, 0.014], lm: 1, skip: "" }); const hood = [[1.034, 0.05], [1.056, 0.044], [1.076, 0.026], [1.084, 0.004]].map(([y, d]): V3[] => [[-0.18, y, F + d], [0.18, y, F + d]]); k.grid("gloss", hood, { tint: P, lm: 2 }); k.grid("gloss", hood.map((r) => r.map(([a, b, c]): V3 => [a, b - 0.003, c - 0.002])), { tint: D, lm: 1, flip: true, noCast: true });
    // the door: a dark gap round it, two hinges, a lock, the plate with the times
    k.box("rubber", 0, 0.168, F - 0.004, 0.412, 0.654, 0.008, { tint: mul(P, 0.12), lm: 2, skip: "n" }); k.box("gloss", 0, 0.174, F, 0.39, 0.642, 0.014, { tint: mul(P, 0.96), lm: 5, bevel: 0.005, skip: "n" }); for (const y of [0.27, 0.66]) k.tube("steel", [[-0.206, y, F + 0.013], [-0.206, y + 0.075, F + 0.013]], 0.0085, 7, { tint: D, lm: 1, fine: true });
    k.box("chrome", 0.158, 0.5, F + 0.014, 0.034, 0.05, 0.006, { tint: [0.6, 0.6, 0.6], lm: 1, bevel: 0.002, fine: true }); k.box("rubber", 0.158, 0.518, F + 0.0175, 0.005, 0.016, 0.004, { tint: [0.02, 0.02, 0.02], lm: 0.5, fine: true, noCast: true }); k.box("steel", 0, 0.614, F + 0.014, 0.232, 0.132, 0.003, { tint: C.iron, lm: 1, fine: true }); const q = k.place([0, 0.68, F + 0.0185]); SIGNS.push({ text: "12:00", sub: "Recolección", bg: "#f6eedb", fg: "#7a1c4a", edge: "#fff", p: q.p, rot: q.rot, w: 0.224, h: 0.124 });
  });
}
function post(k: Kit, b: Lot) {
  const f = hex("#1f6f8b"), holes: Hole[] = [2.0, 5.2, 9.8, 13.0].map((x): Hole => ({ x, y: 0.5, w: 1.7, h: 2.6, arch: 0.85, frame: f, surround: WHITE, mull: [2, 2] })); holes.push({ x: 7.5, y: 0, w: 2.0, h: 3.1, arch: 1.0, kind: "door", frame: hex("#7a2f22"), surround: WHITE }, ...[2.0, 5.2, 7.5, 9.8, 13.0].map((x) => sh({ x, y: 4.7, w: 1.0, h: 1.8, sill: true }, f)));
  shell(k, b, holes, { left: row(4, 14, (x) => plain({ x, y: 4.7, surround: WHITE, sill: true }, f)), right: row(4, 14, (x, i) => (i % 3 ? plain({ x, y: 4.7, surround: WHITE, sill: true }, f) : sh({ x, y: 4.7, w: 1.0, h: 1.6 }, f))), base: "#fff3e0", foot: 0.5, lm: 12, band: [4.15], top: 1.3 }); board(k, 7.5, 3.38, 6.2, 0.6, { text: "Oficina de Correos", bg: "#fff3e0", fg: "#b1361e", edge: "#1f6f8b" }); letterBox(k, 3.6, 0.75); flagPole(k, 11.4, 4.25);
}
function office(k: Kit, b: Lot) {
  // six floors of a tropical modern block: deep slabs with planters, wooden louvres, tall glass
  const f = hex("#24544f"), H = 22, fl = 3.5, wall = hex(b.wall); shell(k, b, [{ x: 10, y: 0, w: 5.0, h: 3.1, kind: "shop", frame: f, mull: [4, 1] }, { x: 3.6, y: 0.4, w: 5.2, h: 2.7, kind: "shop", frame: f, mull: [4, 1] }, { x: 16.4, y: 0.4, w: 5.2, h: 2.7, kind: "shop", frame: f, mull: [4, 1] }, ...[1, 2, 3, 4, 5].flatMap((j): Hole[] => [{ x: 10, y: 0.35 + j * fl, w: 18.4, h: 2.75, kind: "shop", frame: f, mull: [12, 1] }])], { left: [1, 2, 3, 4, 5].flatMap((j) => row(3, 18, (x) => plain({ x, y: 1.0 + j * fl, w: 3.2, h: 1.7, mull: [3, 1], surround: WHITE, sill: true }, f))), right: [1, 2, 3, 4, 5].flatMap((j) => row(3, 18, (x) => plain({ x, y: 1.0 + j * fl, w: 3.2, h: 1.7, mull: [3, 1], surround: WHITE, sill: true }, f))), back: [door(16.6, 1.3, 2.35, f), ...[0, 1, 2, 3, 4, 5].flatMap((j) => row(5, 20, (x, i) => (i === 2 ? plain({ x, y: 2.0 + j * fl, w: 0.8, h: 1.0, mull: [1, 1], sill: true }, f) : i === 4 && !j ? null : plain({ x, y: (j ? 1.0 : 1.3) + j * fl, w: 2.1, h: j ? 1.6 : 1.2, mull: [2, 1], surround: WHITE, sill: true }, f))))], base: "#2a6f6b", foot: 0.4, lm: 8, top: 0.8 });
  // (behind: a floor's edge at each storey, coolers that have dripped for years, the rain's pipe)
  sides(k, 20, 18).back(() => { for (let j = 1; j <= 5; j++) k.box("concrete", 10, j * fl - 0.12, 0.06, 20, 0.2, 0.12, { tint: WHITE, lm: 3, skip: "nb", bevel: 0.01 }); for (const [x, j] of [[4.0, 1], [8.0, 2], [12.0, 1], [15.9, 3], [4.0, 4], [12.0, 4], [8.0, 5]] as const) { cooler(k, x, j * fl + 0.35); spot(k, "rust", x + 0.2, j * fl - 1.6, 0.3, 1.9, { seed: x + j, k: 0.7, z: 0.009 }); } pipe(k, 19.6, H - 0.6); });
  for (let j = 1; j <= 6; j++) { const y = j * fl - 0.18; k.box("concrete", 10, y, 0.75, 20.4, 0.3, 1.5, { tint: WHITE, lm: 6, bevel: 0.02, skip: "n" }); if (j < 6) for (const x of j % 2 ? [3.4, 15.2] : [6.2, 17.2]) planter(k, x, y + 0.3, 3.2, 1.2); }
  for (let j = 1; j < 6; j++) for (let i = 0; i < 13; i++) { const x = 0.7 + i * 1.55; if ((i + j * 3) % 5 < 2) for (let q = 0; q < 3; q++) k.box("wood", x + q * 0.42, j * fl + 0.12, 1.28, 0.07, 3.2, 0.24, { tint: hex("#9c6b3c"), lm: 3, skip: "bt" }); }
  board(k, 10, 3.6, 5.6, 0.0 + 0.62, { text: "Línea Clara", bg: "#17424a", fg: "#eaf6f1", edge: "#2a6f6b" }, 1.55); k.box("concrete", 10, 3.2, 1.2, 7.5, 0.16, 2.4, { tint: WHITE, lm: 6, bevel: 0.02, skip: "n" }); k.at(0, H, 0, 0, () => { k.box("stucco", 5, 0, -9, 4, 2.6, 4, { tint: wall, lm: 3 }); tank(k, 12, 0, -10); tank(k, 13.6, 0, -10); });
}
export const bougain = (k: Kit, x: number, z: number) => { const q = k.place([x, 0, z]); CLIMBERS.push([...q.p, q.rot]); };

// ---------------------------------------------------------------------------------------------- the south streets (Las Palmas, the houses, the station: south.ts; the airport's side: east.ts)
function cantina(k: Kit, b: Lot) {
  const f = hex("#276365"), W = 11; shell(k, b, [{ x: 7, y: 0, w: 1.6, h: 2.6, kind: "arcade", surround: hex("#276365") }, { x: 3.0, y: 1.0, w: 2.2, h: 1.5, kind: "grille", frame: f, surround: hex("#276365"), mull: [3, 2] }, { x: 9.6, y: 1.1, w: 1.0, h: 1.3, kind: "grille", frame: f, surround: hex("#276365"), mull: [1, 2] }], { left: row(2, 11, (x) => ({ ...plain({ x, y: 1.45, h: 1.1, surround: f, sill: true }, f), kind: "grille" as const })), right: row(2, 11, (x) => ({ ...plain({ x, y: 1.45, h: 1.1, surround: f, sill: true }, f), kind: "grille" as const })), base: "#276365", foot: 1.25, lm: 13, top: 1 }); for (const s of [-1, 1]) { k.box("wood", 7 + s * 0.39, 0.55, -0.12, 0.72, 1.3, 0.05, { tint: hex("#7a3b22"), lm: 6, skip: "", bevel: 0.01 });
    for (let i = 1; i < 8; i++) k.rect("wood", [7 + s * 0.39 - 0.28, 0.68 + i * 0.12, -0.09], [0.56, 0, 0], [0, 0.09, 0.02], { tint: hex("#8f4a2b"), lm: 1, fine: true, noCast: true });
    for (const y of [0.676, 1.65]) k.rect("steel", [7 + s * 0.665 - 0.15, y, -0.092], [0.3, 0, 0], [0, 0.082, 0], { tint: hex("#b98748"), lm: 1, fine: true, noCast: true });
  } bar(k); board(k, 4.3, 3.2, 5.6, 0.95, { text: "Cantina La Buchaca", sub: "Billar · Botanas", bg: "#873f3b", fg: "#ffe2a6", edge: "#276365", font: "script" }); awning(k, 6.0, 8.0, 2.95, 1.1, 0.35, "#873f3b"); k.at(0, 5.25, 0, 0, () => tank(k, 8, 0, -7)); pickLamps(k, 4.3, 4.35, 4.6);
}
/** What the photographs of these places have and the shapes can't give: full colours on walls that look away from the sun, broken shade on the paving (patina.ts). */
function shades(K: Kits) {
  for (const [id, how] of [["sophie", [1.35, 1.75, 1.85]], ["dan", [1.55, 1.4, 1.2]], ["house3", [1.5, 1.45, 1.4]], ["gas", [1.55, 1.66, 1.82]]] as [string, RGB][]) inShade(id === "gas" ? K.east : K.south, lot(id), how, id === "gas" ? [1.62, 1.68, 1.76] : undefined);
  // the pavement before the families' houses lies in their own shade
  ground(K.south, "sun", -59, 44.35, 10, 3.5, { seed: 7, n: 1.12 }); ground(K.south, "sun", -27, 44.35, 14, 3.5, { seed: 7, n: 1.12 });
  // (before Sofía's house the crown over the street lets much more through: bright spots all over the pavement and the road's shade, long streaks on her side wall; the slabs themselves are warm there, not blue)
  ground(K.south, "path", -44, 44.4, 21, 3.4, { seed: 71, tint: [1.34, 1.22, 1.03], k: 0.85, y: 0.1575 }); ground(K.south, "sun", -44, 44.35, 20, 3.5, { seed: 23, n: 1.42, y: 0.159 }); ground(K.south, "sun", -53, 39.8, 12, 4.4, { y: ROAD_Y + 0.009, seed: 24, n: 1.34, k: 0.8 });
  { const c = lot("sophie"), k = K.south; k.at(c.x + c.w / 2, 0.152, c.z + c.d / 2, Math.PI / 2, () => { spot(k, "sun", 0.7, 0.8, 9.4, 4.2, { seed: 27, n: 1.2, z: 0.012, k: 0.42 }); }); } ground(K.south, "sun", 22, 44.35, 13, 3.5, { seed: 7, n: 1.12 });
  // the avenue in the shade of the tall office: only as far as that shade reaches (it leans to the east), in strips
  for (const [z0, z1, n] of [[-14.8, -13.1, 1], [-12.9, -3.1, 8], [-2.9, -0.7, 2]]) for (let i = 0; i < n; i++) { const d = (z1 - z0) / n, z = z0 + d * i, x0 = 43.4 + (1 - z) * 1.33, x1 = 86; for (let x = x0; x < x1; x += 14) ground(K.centre, "sun", Math.min(x + 7, (x + x1) / 2), z + d / 2, Math.min(14, x1 - x), d, { y: Math.max(groundY(x + 5, z + 0.02), groundY(x + 5, z + d - 0.02)) + 0.009, seed: 9, n: 1.3 }); }
  ground(K.centre, "leaves", 49, -14.4, 18, 2.9, { seed: 6, n: 0.35 }); // (the pavement before the police station, west of that shade)
  // the garden walls beside that pavement
  for (const p of K.south.pieces) { const i = p.idx[0] * 3; if (p.mat === "stucco" && !p.o.lift && Math.abs(p.pos[i + 2] - 46.15) < 0.35 && p.pos[i] > -48.5 && p.pos[i] < 8 && p.pos[i + 1] < 1.4) p.o = { ...p.o, lift: [2.1, 2.1, 2.5] }; }
  // the square's slabs under the great trees at its corners
  ground(K.centre, "leaves", 15.5, -22, 15, 13, { seed: 12, n: 0.45 }); ground(K.centre, "leaves", 44, -23.5, 10, 13, { seed: 14, n: 0.45 }); ground(K.centre, "leaves", 16, -36, 11, 9, { seed: 15, n: 0.5 });
  // the square's slabs after years of market days: what was spilled before the stalls and under the tables, chewing gum, ways walked pale
  { const k = K.centre, q = rng(6131); for (let i = 0; i < 44; i++) { const x = 9 + q() * 39, z = -46.6 + q() * 29.4, w = 0.9 + q() * q() * 3.2; if (Math.hypot(x - 30, z + 31) < 6.6) continue; ground(k, "spots", x, z, w, w * (0.6 + q() * 0.5), { seed: 100 + i, rot: q() * 3, tint: i % 3 ? [0.66, 0.62, 0.56] : [0.78, 0.7, 0.58], k: 0.55 + q() * 0.45, y: 0.158 }); }
    for (const [x, z, w, d, a] of [[20, -40.2, 19, 2.6, 0.05], [40, -40, 13, 2.4, -0.1], [13, -30, 21, 2.2, 1.5], [24, -21.4, 24, 2.3, 0.04]] as [number, number, number, number, number][]) ground(k, "path", x, z, w, d, { rot: a, seed: x, tint: [1.2, 1.16, 1.08], k: 0.7, y: 0.1578 }); }
  // before the police station: a tree behind one's back throws its shade on the pavers and on the front; sand and dust lie in the seam between the square's slabs and the pavers
  { const k = K.centre; ground(k, "leaves", 55.6, -16.6, 12.2, 4.4, { seed: 31, n: 0.58 }); ground(k, "leaves", 53.2, -18.4, 6.4, 1.0, { seed: 31, n: 0.42, y: 0.158 }); for (const [z, d, q] of [[-24, 15.6, 41], [-39.5, 15.4, 42]]) { ground(k, "path", 49.4, z, d, 0.85, { rot: Math.PI / 2, seed: q, tint: [1.28, 1.2, 1.04], k: 0.75, y: 0.1575 }); ground(k, "spots", 49.3, z, 1.5, d, { seed: q + 3, tint: [0.72, 0.68, 0.62], k: 0.7, y: 0.158 }); } ground(k, "path", 28.6, -16.2, 41.4, 0.7, { seed: 44, tint: [1.22, 1.15, 1.02], k: 0.7, y: 0.1575 });
    const c = lot("police"); k.at(c.x - c.w / 2, 0.152, c.z + c.d / 2, 0, () => { spot(k, "leaves", 0.1, 1.0, 7.0, 6.2, { seed: 31, n: 0.62, z: 0.012, k: 0.9, tint: [0.47, 0.455, 0.455] }); spot(k, "leaves", 0.1, 0, 7.0, 1.0, { seed: 31, n: 0.56, z: 0.06, k: 0.6 });
      // (the eastern half, up to its corner: `town-car.jpg` has the shade of a whole crown there)
      spot(k, "leaves", 9.75, 1.0, 6.19, 6.6, { seed: 37, n: 1.42, z: 0.012, k: 0.97, tint: [0.47, 0.455, 0.455] }); spot(k, "leaves", 9.75, 0, 6.24, 1.0, { seed: 37, n: 1.55, z: 0.06, k: 0.3 });
      // its red foot: paint that boots, a hose and wet brooms have taken off
      for (const [x, y, w, h, q] of [[10.1, 0.02, 0.8, 0.22, 3], [11.35, 0.0, 0.5, 0.34, 8], [12.5, 0.05, 1.1, 0.18, 5], [14.5, 0.0, 0.7, 0.28, 12]] as const) spot(k, "flake", x, y, w, h, { seed: q, z: 0.063, k: 0.8, tint: [1.5, 1.9, 1.8] }); }); }
  // the street between the pharmacy and the café: trees behind one's back throw their shade over road, pavements and the café's long wall
  { const k = K.west; ground(k, "leaves", -70, 14.4, 8, 14.6, { y: ROAD_Y + 0.009, seed: 21, n: 0.40 }); ground(k, "leaves", -70, 26.5, 8, 9.5, { y: ROAD_Y + 0.009, seed: 23, n: 0.55 }); ground(k, "leaves", -64.95, 13, 1.7, 14, { seed: 21, n: 0.45 }); ground(k, "leaves", -75.8, 16.2, 3.4, 8, { seed: 22, n: 0.5 });
    const c = lot("cafe"); k.at(c.x - c.w / 2, 0.152, c.z - c.d / 2, -Math.PI / 2, () => { spot(k, "leaves", 4.2, 0.9, 9.8, 4.6, { seed: 21, n: 0.42, z: 0.012, k: 0.9 }); spot(k, "leaves", 5.0, 0, 9.0, 0.92, { seed: 21, n: 0.42, z: 0.06, k: 0.9 }); }); }
  // the avenue before the visitor centre: a palm behind one's back throws its feathers over the bricks, on both sides of the café's own hard shade
  ground(K.west, "leaves", -53.5, -5.6, 13, 5.2, { y: ROAD_Y + 0.009, seed: 61, n: 0.40 }); ground(K.west, "leaves", -44, -4.8, 6, 3.6, { y: ROAD_Y + 0.009, seed: 62, n: 0.5 });
  // the other side streets, each where trees stand close by: road, the pavement on their side, the bank's long yellow wall
  for (const [K1, x, z, w, d, n, seed, road] of [[K.centre, 0, 22.5, 9, 15, 0.44, 51, 1], [K.centre, 0, 53, 9, 11, 0.64, 52, 1], [K.centre, 6.1, 21, 3.0, 13, 0.46, 51, 0], [K.centre, 70, 24, 8, 12, 0.48, 53, 1], [K.centre, 70, 56, 8, 14, 0.66, 54, 1], [K.west, -70, 57, 8, 15, 0.66, 55, 1], [K.centre, 64.4, 24, 3.0, 11, 0.5, 53, 0], [K.west, -41.5, 38, 13, 9, 0.52, 56, 1], [K.west, -24, 38, 11, 9, 0.56, 59, 1], [K.centre, -4.5, 38, 15, 9, 0.6, 57, 1], [K.centre, 24, 38, 12, 9, 0.52, 58, 1], [K.west, -41.5, 32.2, 12, 2.6, 0.5, 56, 0]] as [Kit, number, number, number, number, number, number, number][]) ground(K1, "leaves", x, z, w, d, { y: road ? ROAD_Y + 0.009 : undefined, seed, n });
  { const c = lot("bank"); K.centre.at(c.x - c.w / 2, 0.152, c.z - c.d / 2, -Math.PI / 2, () => { spot(K.centre, "leaves", 4.6, 0.95, 9.2, 5.2, { seed: 51, n: 0.44, z: 0.012, k: 0.85 }); spot(K.centre, "leaves", 5.2, 0, 8.6, 0.95, { seed: 51, n: 0.44, z: 0.06, k: 0.85 }); }); }
  // the sand between the promenade's wall and El Muelle's terrace lies in the shade of the gate and the palms: sun through their leaves
  ground(K.beach, "sun", -25.0, -67.5, 5.0, 2.3, { y: groundY(-25.0, -67.5) + 0.03, seed: 33, n: 1.22, k: 0.75 });
  // the park's west side: a tree behind one's back throws its broken shade over the pavers before the hibiscus
  ground(K.centre, "leaves", 75.7, -26.5, 3.3, 15, { seed: 81, n: 0.40 }); ground(K.centre, "leaves", 75.7, -41, 3.3, 11, { seed: 82, n: 0.58 });
  // the pharmacy's front lies in its own shade: what panes and leaves across the avenue send back
  ground(K.west, "sun", -88, -1.35, 17, 3.1, { seed: 5, n: 1.14 });
  // the meadow behind the pool's fence: high trees out of sight throw broken shade on it, in broad masses, and over a corner of the deck
  for (const [x, z, w, d, n, seed] of [[-118.6, -21, 13, 15, 0.45, 31], [-119.8, -38.5, 15.4, 19, 0.38, 33]] as const) ground(K.west, "leaves", x, z, w, d, { y: Math.max(groundY(x - w / 2, z), groundY(x + w / 2, z), groundY(x, z - d / 2), groundY(x, z + d / 2)) + 0.035, seed, n });
  ground(K.west, "leaves", -110.1, -27.4, 1.7, 5.6, { seed: 35, n: 0.5, y: 0.165 });
  // the taxi stand's paving in the sun, under the palms
  ground(K.east, "leaves", 105, -1.5, 22, 5.4, { seed: 4, n: 0.56 });
  // beside the petrol station: a tree behind one's back over the slabs with the pink chairs, the grass and the lane, and over the shop's side wall
  ground(K.east, "sun", 98.6, 5.4, 6.4, 9.4, { seed: 61, n: 1.2, k: 0.8 }); ground(K.east, "leaves", 106.3, 1.47, 7.42, 2.54, { seed: 63, n: .59, k: .38 }); { const c = lot("gas"); K.east.at(c.x - c.w / 2, 0.152, c.z - c.d / 2, -Math.PI / 2, () => spot(K.east, "leaves", 0, 0.4, 9.9, 5, { seed: 65, n: 0.7, z: 0.012, k: 0.45 })); }
  // (the strip of grass there is green, not moss: the sun comes through onto it in spots; the clinic's back, which never sees the sun, in its full blue)
  ground(K.east, "path", 102.2, 5.9, 11, 1.7, { rot: Math.PI / 2, seed: 68, tint: [1.55, 1.75, 1.05], k: 1, y: 0.158 }); ground(K.east, "sun", 102.2, 5.9, 2.2, 10.6, { seed: 67, n: 1.42, k: 0.75, y: 0.16 }); inShade(K.east, lot("clinic"), [1.12, 1.36, 1.62]);
  // the first taxi's place lies in a palm's dense shade: the sun comes through it in spots, on the car (cars/paint.ts) and on the asphalt round it
  ground(K.east, "sun", 122.2, -6.6, 7.6, 4.4, { seed: 9, n: 1.32, y: 0.05, k: 0.4 }); /* (the bricks there get some sun of their own already: at full strength the spots were white) */
}
// ---------------------------------------------------------------------------------------------- church (the lighthouse: faro.ts, the kiosk: square.ts)
function church(k: Kit) {
  const O = hex("#efb135"), Wh = hex("#f7f2e6"), D = hex("#5b3318"); k.at(47, 0.152, -45.5, -Math.PI / 2, () => { // front to the west: local x from north... 9 wide
    facade(k, 9, 8.6, [{ x: 4.5, y: 0, w: 2.3, h: 4.1, arch: 1.15, kind: "door", frame: D, surround: Wh }, { x: 4.5, y: 5.5, w: 1.5, h: 1.5, arch: 0.75, frame: D, surround: Wh, mull: [2, 1] }, { x: 1.25, y: 1.6, w: 0.8, h: 2.2, arch: 0.4, frame: D, surround: Wh, mull: [1, 2] }, { x: 7.75, y: 1.6, w: 0.8, h: 2.2, arch: 0.4, frame: D, surround: Wh, mull: [1, 2] }], O, { lm: 14, plinth: [0.9, Wh], depth: 0.35 }); cornice(k, 9, 8.62, Wh, 1.2, 6);
    for (const x of [0.3, 2.35, 6.65, 8.7]) k.box("stucco", x, 0.9, 0.09, 0.55, 7.3, 0.18, { tint: Wh, lm: 6, skip: "nb" }); k.extrude("stucco", [0, 4.75, 0], [9, 4.75, 0], [[0, -0.12], [0.16, -0.08], [0.16, 0.06], [0, 0.12]], { tint: Wh, lm: 5 });
    for (const s of [0, 1]) k.at(s ? 9 : 0, 0, s ? 0 : -10, s ? Math.PI / 2 : -Math.PI / 2, () => { facade(k, 10, 7.4, row(3, 10, (x) => ({ x, y: 3.0, w: 1.0, h: 2.4, arch: 0.5, frame: D, surround: Wh, mull: [1, 2] })), O, { lm: 6, plinth: [0.9, Wh], depth: 0.3 }); cornice(k, 10, 7.4, Wh, 1, 3); for (const x of [0.4, 3.4, 6.6, 9.6]) k.grid("stucco", [[[x - 0.4, 0, 0.95], [x + 0.4, 0, 0.95]], [[x - 0.4, 4.6, 0.6], [x + 0.4, 4.6, 0.6]], [[x - 0.4, 6.1, 0], [x + 0.4, 6.1, 0]]], { tint: O, lm: 4 }); for (const x of [0.4, 3.4, 6.6, 9.6]) for (const q of [-1, 1]) k.poly("stucco", [x + q * 0.4, 0, 0], [0, 0, q > 0 ? -1 : 1], [0, 1, 0], q > 0 ? [[-0.95, 0], [0, 0], [0, 6.1], [-0.6, 4.6]] : [[0, 0], [0.95, 0], [0.6, 4.6], [0, 6.1]], [], { tint: O, lm: 3 }); });
    k.rect("stucco", [9, 0, -10], [-9, 0, 0], [0, 7.4, 0], { tint: O, lm: 2 }); k.grid("stucco", Array.from({ length: 9 }, (_, j) => { const a = (j / 8) * Math.PI; return [[4.5 + Math.cos(a) * 4.3, 7.2 + Math.sin(a) * 1.9, -0.2], [4.5 + Math.cos(a) * 4.3, 7.2 + Math.sin(a) * 1.9, -10]] as V3[]; }), { tint: Wh, lm: 3 }); k.poly("stucco", [4.5, 7.2, -10], [-1, 0, 0], [0, 1, 0], Array.from({ length: 9 }, (_, j): P => [Math.cos((j / 8) * Math.PI) * 4.3, Math.sin((j / 8) * Math.PI) * 1.9]), [], { tint: O, lm: 2 });
    // the bell gable: three arches with bells, a cross on top
    k.at(4.5, 8.7, -0.35, 0, () => { const out: [number, number][] = [[-3.3, 0], [3.3, 0], [3.3, 2.3], [2.6, 2.5], [2.2, 3.0], [1.15, 3.1], [1.05, 4.1], [0.55, 4.5], [0, 4.62], [-0.55, 4.5], [-1.05, 4.1], [-1.15, 3.1], [-2.2, 3.0], [-2.6, 2.5], [-3.3, 2.3]], arch = (x: number, y: number, w: number, h: number): [number, number][] => { const p: [number, number][] = [[x - w / 2, y], [x + w / 2, y]]; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; p.push([x + Math.cos(a) * w / 2, y + h - w / 2 + Math.sin(a) * w / 2]); } return p; }, hs = [arch(-1.55, 0.55, 1.15, 1.9), arch(1.55, 0.55, 1.15, 1.9), arch(0, 2.7, 0.95, 1.35)]; for (const s of [0, 1]) k.poly("stucco", [0, 0, s ? 0.35 : -0.35], [s ? 1 : -1, 0, 0], [0, 1, 0], out, hs, { tint: O, lm: s ? 10 : 4 }); const loop = [...out, out[0]]; k.grid("stucco", [loop.map(([a, b]): V3 => [a, b, 0.42]), loop.map(([a, b]): V3 => [a, b + 0.02, -0.42])], { tint: Wh, lm: 3, flip: true }); for (const s of [0.42, -0.42]) k.grid("stucco", [loop, loop.map(([a, b]): P => { const l = Math.hypot(a, b - 1.6) || 1; return [a - (a / l) * 0.09, Math.max(b < 0.01 ? 0 : 0.05, b - ((b - 1.6) / l) * 0.09)]; })].map((q) => q.map(([a, b]): V3 => [a, b, s])), { tint: Wh, lm: 3, flip: s < 0 }); for (const h of hs) { const l = [...h.slice(1), h[0], h[1]]; k.grid("stucco", [l.map(([a, b]): V3 => [a, b, -0.35]), l.map(([a, b]): V3 => [a, b, 0.35])], { tint: Wh, lm: 4, flip: true }); } for (const [x, y, s] of [[-1.55, 1.15, 1], [1.55, 1.15, 1], [0, 3.0, 0.72]]) { k.lathe("steel", x, y, 0, [[0.36, 0], [0.33, 0.06], [0.25, 0.25], [0.2, 0.5], [0.13, 0.62], [0, 0.66]].map(([a, b]): [number, number] => [a * s, b * s]), 14, { tint: hex("#8a6a34"), lm: 3 }); k.box("wood", x, y + 0.66 * s, 0, 1.0 * s, 0.1, 0.12, { tint: D, lm: 2, skip: "" }); } k.box("steel", 0, 4.62, 0, 0.07, 1.15, 0.07, { tint: C.iron, lm: 2 }); k.box("steel", 0, 5.28, 0, 0.62, 0.07, 0.07, { tint: C.iron, lm: 2, skip: "" }); });
    stairs(k, 4.5, 4.4, 3, 0.36, 0.38); for (const s of [-1, 1]) pot(k, 4.5 + s * 2.6, 1.0, 1.2, 0);
  });
}
export function buildBuildings(K: Kits) {
  APRONS.length = 0;
  const put = (id: string, fn: (k: Kit, b: Lot) => void) => { const b = lot(id), k = K[zoneOf(b.x, b.z)]; at(k, b, () => fn(k, b));
    // (paving round it, out to the pavement)
    const X0 = b.x - b.w / 2, X1 = b.x + b.w / 2, Z0 = b.z - b.d / 2, Z1 = b.z + b.d / 2, m = 0.95, near = (d: Lot["face"]) => { if (d === "n" || d === "s") return m; let g = 2.6; /* (paths of two houses near each other meet in the middle: a slit between them was a black line) */ for (const o of LOTS) if (o !== b && Math.abs(o.z - b.z) < (o.d + b.d) / 2 + 4) { const q = d === "e" ? o.x - o.w / 2 - X1 : X0 - o.x - o.w / 2; if (q > -0.01) g = Math.min(g, q); } return g < 2.6 ? g / 2 : m; }, kerb = (d: Lot["face"]) => { let g = 99; for (const [c, h] of d === "e" || d === "w" ? [[-70, 4], [0, 4.5], [70, 4]] : [[-55, 4.5], [-8, 5], [38, 4.5], [76, 4]]) { const q = d === "e" ? c - h - X1 : d === "w" ? X0 - c - h : d === "s" ? c - h - Z1 : Z0 - c - h; if (q > -0.3) g = Math.min(g, q); } return Math.max(0, g - 3.0); }, f = (d: Lot["face"]) => Math.min(kerb(d), b.face === d ? 3.4 : near(d)); /* (it ends under the pavement, 3.2 m wide: at the rounded corners it reached out over the kerb) */ const q = (x0: number, z0: number, x1: number, z1: number) => { if (x1 - x0 > 0.05 && z1 - z0 > 0.05) k.rect("concrete", [x0, 0.147, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { lm: 9, off: [x0, -z1], noCast: true }); }; if (["terminal", "gas"].includes(id)) return; APRONS.push([X0 - f("w"), Z0 - f("n"), X1 + f("e"), Z1 + f("s")]); q(X0 - f("w"), Z0 - f("n"), X1 + f("e"), Z0); q(X0 - f("w"), Z1, X1 + f("e"), Z1 + f("s")); q(X0 - f("w"), Z0, X0, Z1); q(X1, Z0, X1 + f("e"), Z1); };
  put("hotel", hotel); put("visitor", visitor); put("museum", museum); put("police", police); put("market", market);
  put("pharmacy", (k, b) => { shop(k, b, { f: hex("#557868"), base: "#5b7c6b", sign: { bg: "#2e5e3e", fg: "#ffffff", art: "cross" }, seed: 2, low: { right: [10.2] } }); k.box("steel", 0.55, 3.4, 0.55, 0.1, 0.08, 1.0, { tint: C.iron, lm: 1, skip: "" }); airs(k, "cross", [0.55, 3.02, 0.95]); k.at(0.55, 2.6, 0.95, 0, () => { for (const [w, h] of [[0.28, 0.84], [0.84, 0.28]]) k.box("gloss", 0, 0.42 - h / 2, 0, w, h, 0.14, { tint: [0.02, 0.62, 0.22], lm: 3, skip: "", bevel: 0.015 }); }); });
  put("cafe", (k, b) => { shop(k, b, { f: hex("#6d2e46"), base: "#6d2e46", sign: { bg: "#2a7f76", fg: "#fff3d6", font: "script", art: "flower" }, seed: 7, low: { right: [3.1], left: [12.4] } }); bougain(k, 13.3, 0.15); });
  put("trattoria", (k, b) => { shop(k, b, { f: hex("#6b2a1c"), base: "#8a1f2a", sign: { bg: "#8a1c2b", fg: "#ffe9b8", font: "script" }, seed: 9, low: { right: [11.2], left: [9.1] } }); bougain(k, 0.7, 0.15); planter(k, 4, 4.75, 3, 0.75); planter(k, 12, 4.75, 3, 0.75); });
  put("threads", (k, b) => shop(k, b, { f: hex("#1f4e5f"), base: "#1f4e5f", sign: { bg: "#fbf3e0", fg: "#1f4e5f", font: "serif" }, seed: 12, low: { right: [12.2], left: [4.6, 9.6] } }));
  put("salon", (k, b) => { shop(k, b, { f: hex("#fff3e0"), base: "#7a1f4b", sign: { bg: "#7a1f4b", fg: "#ffd9e6", font: "script", art: "flower" }, seed: 14, bare: true, low: { right: [9.6] } }); planter(k, 2.5, 3.85, 1.3); planter(k, 7.5, 3.85, 1.3); k.at(0, 0, -14, -Math.PI / 2, () => k.rect("mural1", [0.7, 0.6, 0.012], [12.6, 0, 0], [0, 5.2, 0], { lm: 9 })); });
  put("bank", bank); put("post", post); put("office", office); put("rental", rental); put("gas", gas); pumps(K.east); put("clinic", clinic);
  put("apartments", apartments); put("sophie", (k, b) => home(k, b, HOMES.sophie)); put("dan", (k, b) => home(k, b, HOMES.dan)); put("house3", (k, b) => home(k, b, HOMES.house3)); put("house5", (k, b) => home(k, b, HOMES.house5)); put("house4", townHall); put("station", station); put("gym", gym); put("sproutly", sproutly); put("pool-hall", cantina);
  buildBeach(K.beach); church(K.centre); kiosk(K.centre, stairs, cord); lighthouse(K.beach); between(K); along(K); shades(K); void W1;
}
