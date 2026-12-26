import { mailbox, postLamp, parkBench, sandwich, streetNames, stopSign, litterBasket } from "../maple/street";
import { pumpkin } from "../maple/garden";
import { parkAndInn } from "../maple/s5-park";
import { plantTubs } from "../maple/garden";
import { cafeTable } from "../maple/tables";
// What stands in the town's streets, on the square and on the beach in the realistic look, at the game's own places
// (src/editions/es/game/world/theme.ts): lamps, benches, stalls, carts, palapas, boats, wires, bunting.
import { CatmullRomCurve3, Vector3 } from "three";
import { BASIN, around } from "@/game/real/town/pit";
import { Kit, rng, type PieceOpts, type RGB, type V3 } from "@/game/real/kit";
import { COLORS as C, hex, mul } from "@/game/real/street";
import { lounger, parasol } from "@/game/real/town/beach";
import { groundY, zoneOf, type Kits } from "@/game/real/town/ground";
import { SIGNS, awning, bench, board, lamp, pot, table } from "@/game/real/town/parts";
import { thick } from "@/game/real/town/faro";
import { LAMPS, WALL_Z } from "@/game/real/town/plan";
import { lobsterTruck } from "../maple/s1-truck";
import { farmStands } from "../maple/s1-farms";
import { castLamp, clothTable } from "@/game/real/town/square";
import { turned } from "@/game/real/town/lived";
import { BUCKETS, PAPEL, POND, POOL, TOWN_POTS } from "@/game/real/town/lists";
export { BUCKETS, PAPEL, POND, POOL, TOWN_POTS } from "@/game/real/town/lists";

const WHITE: RGB = hex("#f7f1e4"), IR = C.iron, Y = 0.152;
type P = [number, number];
const cloth = (k: Kit, rows: V3[][], c: RGB, o: { lm?: number; back?: number; fine?: boolean; sway?: PieceOpts["sway"] } = {}) => { k.grid("cloth", rows, { tint: c, lm: o.lm ?? 4, fine: o.fine, sway: o.sway }); k.grid("cloth", rows, { tint: mul(c, o.back ?? 0.8), lm: (o.lm ?? 4) * 0.7, flip: true, noCast: true, fine: o.fine, sway: o.sway }); };
/** What a stall's rope is tied to: a paint bucket full of concrete. */
const weight = (k: Kit, x: number, z: number, i: number) => { k.lathe("gloss", x, 0, z, [[0, 0], [0.105, 0], [0.128, 0.2], [0.134, 0.2], [0.134, 0.215], [0.122, 0.215]], 10, { tint: hex(["#e0a526", "#2f6fb0", "#e9e4d8", "#b5382c", "#2f6fb0"][i % 5]), lm: 3 }); k.lathe("concrete", x, 0, z, [[0.123, 0.19], [0, 0.2]], 10, { lm: 2, noCast: true }); };
/** How high a tarpaulin `w` x `d` at height `y` hangs over a place under it. */
const sky = (w: number, d: number, y: number, x: number, z: number) => y - (z / d) * 0.34 - hang(x / w + 0.5, 0.5 - z / d);
/** (how far it sags at `u` across and `v` back, 0 to 1: most in the middle, a little along its edges between the poles) */
const hang = (u: number, v: number) => { const a = Math.sin(u * Math.PI), b = Math.sin(v * Math.PI), e = (t: number) => (2 * t - 1) ** 2; return a * b * 0.16 + a * e(v) * 0.075 + b * e(u) * 0.05; };
/** A tarpaulin over four poles, sagging between them. */
function lona(k: Kit, w: number, d: number, y: number, c: RGB, seed: number, /** the side where its ropes go straight down */ tight = 0) {
  const r = rng(seed), nx = 14, nz = 9, rows: V3[][] = []; for (let j = 0; j <= nz; j++) { const row: V3[] = []; for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / nz, sag = hang(u, v), pull = Math.min(u, 1 - u) * Math.min(v, 1 - v) * 4, crease = Math.sin((u * w * 2.1 + v * d * 1.3) * 3 + seed) * 0.009 + Math.sin((u * w * 1.1 - v * d * 2.3) * 4 + seed * 2) * 0.006; row.push([(u - 0.5) * w, y + (0.5 - v) * -0.34 - sag + crease * (0.35 + pull) + (r() - 0.5) * 0.008, (0.5 - v) * d]); } rows.push(row); } cloth(k, rows, c, { lm: 5, back: 1.05, sway: { amp: 0.08, how: "lift" } });
  for (const s of [1, -1]) { const z = (s * d) / 2, h = (i: number) => y - s * 0.17 - hang(i / 24, s > 0 ? 0 : 1), at = (i: number) => (i / 24 - 0.5) * w; cloth(k, [Array.from({ length: 25 }, (_, i): V3 => [at(i), h(i) - 0.19 - 0.055 * Math.abs(Math.sin((i / 24) * 6 * Math.PI)), z + (0.012 + 0.014 * Math.sin(i * 1.9 + seed)) * s]), Array.from({ length: 25 }, (_, i): V3 => [at(i), h(i), z])], mul(c, 0.94), { lm: 3, sway: { amp: 0.09, seed: (seed * 0.377) % 1 } }); }
  for (const [x, z] of [[-w / 2 + 0.12, d / 2 - 0.1], [w / 2 - 0.12, d / 2 - 0.1], [-w / 2 + 0.12, -d / 2 + 0.1], [w / 2 - 0.12, -d / 2 + 0.1]]) { k.tube("wood", [[x, 0, z], [x, y + 0.1 - Math.sign(z) * 0.15, z]], 0.032, 7, { tint: mul(hex("#a98a5e"), 0.85 + r() * 0.3), lm: 3, rot: true, off: [r(), r()] }); const X = x + Math.sign(x) * (Math.sign(x) === tight ? 0.05 : 0.55), Z = z + Math.sign(z) * 0.45; k.tube("cloth", [[x, y - Math.sign(z) * 0.15, z], [X, 0.19, Z]], 0.008, 3, { tint: hex("#d8c39a"), lm: 1, fine: true }); weight(k, X, Z, Math.floor(r() * 5)); }
}
/** A pushcart on two bicycle wheels. */
function cart(k: Kit, x: number, z: number, rot: number, c: string, sign: string, seed: number, kind: "fruit" | "coco") {
  const r = rng(seed); k.at(x, z < -62 ? Y : Y, z, rot, () => { k.box("steel", 0, 0.48, 0, 1.7, 0.42, 0.85, { tint: hex(c), lm: 7, bevel: 0.02, skip: "" }); k.box("chrome", 0, 0.9, 0, 1.76, 0.03, 0.92, { tint: [0.7, 0.7, 0.7], lm: 4, skip: "" }); for (const s of [-1, 1]) { for (const q of [1, -1]) k.at(s * 0.45, 0.33, 0.48 * q, 0, () => wheel(k, 0, 0, 0, 0.312)); /* (an axle from wheel to wheel, held under the box by two forks) */ k.tube("steel", [[s * 0.45, 0.33, -0.525], [s * 0.45, 0.33, 0.525]], 0.013, 7, { tint: [0.34, 0.33, 0.31], lm: 1.5 }); for (const q of [1, -1]) for (const d of [-0.09, 0.09]) k.tube("steel", [[s * 0.45, 0.33, 0.4 * q], [s * 0.45 + d, 0.49, 0.4 * q]], 0.011, 5, { tint: IR, lm: 1 }); } for (const s of [-1, 1]) k.tube("steel", [[0.85, 0.8, s * 0.3], [1.25, 0.92, s * 0.3]], 0.018, 5, { tint: IR, lm: 1 }); k.tube("steel", [[1.25, 0.92, -0.32], [1.25, 0.92, 0.32]], 0.02, 6, { tint: IR, lm: 1 });
    for (const [a, b] of [[-0.8, 0.4], [0.8, 0.4], [-0.8, -0.4], [0.8, -0.4]]) k.tube("steel", [[a, 0.9, b], [a, 2.05, b]], 0.014, 5, { tint: IR, lm: 1 }); awning(k, -0.95, 0.95, 2.28, 0.62, 0.22, c); k.at(0, 0, 0, Math.PI, () => awning(k, -0.95, 0.95, 2.28, 0.62, 0.22, c)); board(k, 0, 0.52, 1.3, 0.3, { text: sign, bg: "#fff6dc", fg: "#7a2a12", edge: c }, 0.45);
    { const cs = kind === "coco" ? ["#6f9e3a", "#8a6238", "#7fae48"] : ["#e8902a", "#f0c02c", "#d8402f", "#7ab03a"], R = kind === "coco" ? 0.11 : 0.065; for (let i = 0; i < 26; i++) { const c0 = hex(cs[Math.floor(r() * cs.length)]); k.lathe(kind === "coco" ? "husk" : "gloss", -0.7 + (i % 7) * 0.23, 0.92 + (i > 20 ? R * 1.5 : 0), -0.28 + Math.floor((i % 21) / 7) * 0.26, [[0, 0], [R * 0.55, R * 0.14], [R * 0.9, R * 0.55], [R, R * 1.02], [R * 0.84, R * 1.56], [R * 0.42, R * 1.92], [0, R * 2.02]], kind === "coco" ? 12 : 9, { tint: mul(c0, 0.8 + r() * 0.35), lm: 0.6, fine: true, noCast: true }); } } });
}
/** A cart's wheel in the plane of x and y: tyre, steel rim, a hub on the axle with its nut, spokes from the hub's two edges. */
const wheel = (k: Kit, x: number, y: number, z: number, R: number) => { const n = 26, c = (r: number, q: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r, z + q]), ST: RGB = [0.52, 0.52, 0.51]; k.tube("rubber", c(R, 0), 0.018, 5, { tint: [0.02, 0.02, 0.02], lm: 1 }); k.tube("chrome", c(R - 0.022, 0), 0.009, 5, { tint: ST, lm: 0.6, fine: true, noCast: true, pc: true }); for (const [r, w] of [[0.026, 0.032], [0.038, 0.007]]) for (const q of r > 0.03 ? [-0.026, 0.026] : [0]) { k.tube("chrome", [[x, y, z + q - w], [x, y, z + q + w]], r, 10, { tint: [0.42, 0.42, 0.41], lm: 0.6 }); for (const f of [1, -1]) k.grid("chrome", [0, r].map((g) => Array.from({ length: 11 }, (_, i): V3 => [x + Math.cos((i / 10) * 6.2832) * g, y + Math.sin((i / 10) * 6.2832) * g, z + q + f * w])), { tint: [0.42, 0.42, 0.41], lm: 0.4, noCast: true, flip: f > 0 }); } for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; k.tube("steel", [[x + Math.cos(a + 0.5) * 0.034, y + Math.sin(a + 0.5) * 0.034, z + (i % 2 ? 0.024 : -0.024)], [x + Math.cos(a) * (R - 0.02), y + Math.sin(a) * (R - 0.02), z]], 0.0036, 3, { tint: [0.6, 0.6, 0.6], lm: 0.5, noCast: true }); } };

/** A lancha: an open fibreglass boat, its stripe in its own colour. */
function lancha(k: Kit, x: number, y: number, z: number, rot: number, c: string, tilt = 0) {
  const n = 12, L = 6.2, sec = (t: number): { w: number; keel: number; top: number } => ({ w: 0.95 * Math.pow(Math.sin(Math.min(1, (1 - t) * 1.15 + 0.06) * Math.PI / 2), 0.55), keel: 0.02 + Math.pow(Math.max(0, t - 0.62) / 0.38, 2) * 0.55, top: 0.72 + t * t * 0.42 }), at = (t: number, s: number, f: number): V3 => { const q = sec(t), h = q.keel + (q.top - q.keel) * f, w = q.w * Math.pow(f, 0.42) * (0.86 + 0.14 * f); return [(t - 0.5) * L, h + tilt * w * s, s * w]; }; k.at(x, y, z, rot, () => {
    for (const s of [1, -1]) { const f0 = [0, 0.18, 0.45, 0.72], rows = f0.map((f) => Array.from({ length: n + 1 }, (_, i) => at(i / n, s, f))); k.grid("gloss", rows, { tint: WHITE, lm: 5, flip: s < 0 }); k.grid("gloss", [0.72, 0.9].map((f) => Array.from({ length: n + 1 }, (_, i) => at(i / n, s, f))), { tint: hex(c), lm: 5, flip: s < 0 }); k.grid("gloss", [0.9, 1].map((f) => Array.from({ length: n + 1 }, (_, i) => at(i / n, s, f))), { tint: WHITE, lm: 5, flip: s < 0 }); const inn = (i: number, d: number, h: number): V3 => { const p = at(i / n, s, 1), q = sec(i / n); return [p[0], Math.max(q.keel + 0.1, p[1] - h), s * Math.max(0, q.w - d)]; }; k.grid("gloss", [Array.from({ length: n + 1 }, (_, i) => at(i / n, s, 1)), Array.from({ length: n + 1 }, (_, i) => inn(i, 0.1, 0.0))], { tint: WHITE, lm: 3, flip: s < 0 }); k.grid("gloss", [Array.from({ length: n + 1 }, (_, i) => inn(i, 0.1, 0)), Array.from({ length: n + 1 }, (_, i) => inn(i, 0.16, 0.5))], { tint: hex("#cfe3e2"), lm: 4, flip: s < 0 }); k.grid("gloss", [Array.from({ length: n + 1 }, (_, i) => inn(i, 0.16, 0.5)), Array.from({ length: n + 1 }, (_, i): V3 => { const p = inn(i, 0.16, 0.5); return [p[0], p[1], 0]; })], { tint: hex("#b9cfce"), lm: 4, flip: s < 0 }); }
    k.poly("gloss", [-L / 2, 0, 0], [0, 0, 1], [0, 1, 0], [[-0.05, 0.02], [0.05, 0.02], [0.82, 0.4], [0.95, 0.72], [-0.95, 0.72], [-0.82, 0.4]], [], { tint: WHITE, lm: 3 }); for (const q of [0.3, 0.52, 0.72]) k.box("wood", (q - 0.5) * L, 0.5, 0, 0.26, 0.04, sec(q).w * 1.8, { tint: hex("#8fb8b8"), lm: 3, skip: "" }); k.box("rubber", -L / 2 - 0.12, 0.55, 0, 0.34, 0.5, 0.3, { tint: [0.03, 0.03, 0.035], lm: 3, bevel: 0.05, skip: "" }); k.box("rubber", -L / 2 - 0.14, -0.05, 0, 0.12, 0.62, 0.09, { tint: [0.05, 0.05, 0.055], lm: 2, skip: "" }); });
}
/** Letters as tall as a person, in the town's colours. */
function letters(k: Kit, text: string, x0: number, z: number, h: number, cols: string[]) {
  const G: Record<string, [P[], P[]?]> = { P: [[[0, 0], [0.26, 0], [0.26, 0.36], [0.5, 0.36], [0.68, 0.5], [0.68, 0.86], [0.5, 1], [0, 1]], [[0.26, 0.56], [0.42, 0.56], [0.42, 0.8], [0.26, 0.8]]], U: [[[0, 1], [0, 0.18], [0.16, 0], [0.52, 0], [0.68, 0.18], [0.68, 1], [0.44, 1], [0.44, 0.24], [0.24, 0.24], [0.24, 1]]], E: [[[0, 0], [0.62, 0], [0.62, 0.22], [0.25, 0.22], [0.25, 0.4], [0.55, 0.4], [0.55, 0.6], [0.25, 0.6], [0.25, 0.78], [0.62, 0.78], [0.62, 1], [0, 1]]], R: [[[0, 0], [0.25, 0], [0.25, 0.34], [0.32, 0.34], [0.46, 0], [0.72, 0], [0.55, 0.39], [0.68, 0.52], [0.68, 0.86], [0.5, 1], [0, 1]], [[0.25, 0.55], [0.42, 0.55], [0.42, 0.8], [0.25, 0.8]]], T: [[[0.22, 0], [0.46, 0], [0.46, 0.77], [0.68, 0.77], [0.68, 1], [0, 1], [0, 0.77], [0.22, 0.77]]], O: [[[0.16, 0], [0.54, 0], [0.7, 0.18], [0.7, 0.82], [0.54, 1], [0.16, 1], [0, 0.82], [0, 0.18]], [[0.24, 0.24], [0.46, 0.24], [0.46, 0.76], [0.24, 0.76]]], C: [[[0.16, 0], [0.64, 0], [0.64, 0.23], [0.25, 0.23], [0.25, 0.77], [0.64, 0.77], [0.64, 1], [0.16, 1], [0, 0.84], [0, 0.16]]], L: [[[0, 0], [0.6, 0], [0.6, 0.23], [0.25, 0.23], [0.25, 1], [0, 1]]], I: [[[0, 0], [0.25, 0], [0.25, 1], [0, 1]]], B: [[[0, 0], [0.52, 0], [0.7, 0.14], [0.7, 0.42], [0.58, 0.52], [0.68, 0.62], [0.68, 0.88], [0.52, 1], [0, 1]], [[0.24, 0.2], [0.45, 0.2], [0.45, 0.42], [0.24, 0.42]]] };
  let x = x0, i = 0; k.box("concrete", x0 + 7.3, Y, z, 15.2, 0.16, 0.7, { tint: [0.92, 0.88, 0.82], lm: 5, bevel: 0.02 }); for (const ch0 of text) { if (ch0 === " ") { x += 0.5; continue; } const acc = ch0 === "Í", ch = acc ? "I" : ch0, g = G[ch]; if (!g) continue; const c = hex(cols[i++ % cols.length]).map((v) => Math.max(0.024, v)) as RGB, H = h * 0.98, W = 1.32, sc = (p: P): P => [p[0] * W, p[1] * H], D = 0.36, out = g[0].map(sc), holes = g[1] ? [g[1].map(sc)] : [], w = Math.max(...out.map((p) => p[0])), y = Y + 0.16; thick(k, x, y, z, D, out, holes, c); if (acc) k.box("letra", x + 0.17, y + H + 0.05, z, 0.3, 0.2, D, { tint: c, lm: 10, skip: "", bevel: 0.016 }); x += w + 0.13; }
}
/** A coach: front to +x, its middle at 0. */
/** A hydrant of cast iron: a flange with bolts, a fluted barrel, two small mouths and a large one under their caps on chains, a bonnet with its nut. `rot`: where the large mouth looks. */
export function hydrant(k: Kit, x: number, z: number, rot = 0) {
  const R = hex("#b8301f"), W: RGB = [0.72, 0.70, 0.64], o: PieceOpts = { tint: R, lm: 9 }; k.at(x, Y, z, rot, () => {
    k.lathe("steel", 0, 0, 0, [[0.165, 0], [0.165, 0.028], [0.155, 0.036], [0.112, 0.042], [0.106, 0.075], [0.098, 0.1], [0.095, 0.44], [0.104, 0.46], [0.104, 0.49], [0.148, 0.5], [0.152, 0.506], [0.152, 0.528], [0.146, 0.535]], 20, o); k.lathe("steel", 0, 0.535, 0, [[0.146, 0], [0.128, 0.004], [0.126, 0.018], [0.116, 0.055], [0.092, 0.098], [0.056, 0.128], [0.03, 0.136], [0.03, 0.15]], 20, { ...o, tint: W }); k.lathe("steel", 0, 0.685, 0, [[0.026, 0], [0.026, 0.034], [0.018, 0.042], [0, 0.043]], 5, { ...o, tint: W, lm: 5 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832 + 0.4; k.lathe("steel", Math.cos(a) * 0.139, 0.036, Math.sin(a) * 0.139, [[0.013, 0], [0.013, 0.014], [0, 0.015]], 6, { tint: mul(R, 0.7), lm: 1, fine: true, noCast: true }); k.lathe("steel", Math.cos(a) * 0.135, 0.535, Math.sin(a) * 0.135, [[0.01, 0], [0.01, 0.012], [0, 0.013]], 6, { tint: mul(R, 0.7), lm: 1, fine: true, noCast: true }); }
    const mouth = (d: V3, r: number, y: number) => { turned(k, "steel", [d[0] * 0.08, y, d[2] * 0.08], [d[0], y, d[2]], [[0, r * 0.86], [0.045, r * 0.86], [0.05, r * 1.12], [0.066, r * 1.12]], 14, { ...o, lm: 6 }); turned(k, "steel", [d[0] * 0.146, y, d[2] * 0.146], [d[0], y, d[2]], [[0, r], [0.03, r], [0.036, r * 0.86], [0.037, 0]], 14, { ...o, tint: W, lm: 6 }); turned(k, "steel", [d[0] * 0.182, y, d[2] * 0.182], [d[0], y, d[2]], [[0, 0.017], [0.022, 0.017], [0.022, 0]], 5, { ...o, tint: W, lm: 2, fine: true }); };
    mouth([0, 0, 1], 0.066, 0.345); mouth([1, 0, 0], 0.044, 0.37); mouth([-1, 0, 0], 0.044, 0.37);
    for (const s of [-1, 1]) k.tube("steel", [[s * 0.16, 0.33, 0.012], [s * 0.145, 0.25, 0.03], [s * 0.112, 0.235, 0.045], [s * 0.094, 0.27, 0.05]], 0.0045, 4, { tint: [0.3, 0.29, 0.27], lm: 1, fine: true, noCast: true }); });
}
/** A coach's two ends. In front: windscreen of two halves with seal and wipers, twin lamps in dark housings, a grille, a bumper with fog lamps, its colours drawn round the corner; behind: louvres before the engine, round lamps one over another, a bumper, the exhaust; seams of flaps and doors on both. */
function coachEnds(k: Kit, A: number, B: number, N: number, c: string, c2: string) {
  const D: RGB = [0.03, 0.031, 0.033], SEAM: RGB = [0.10, 0.10, 0.10]; for (const e of [1, -1]) k.at(e * A, 0, 0, (e * Math.PI) / 2, () => {
    const on = (u: number, y: number, o: number): V3 => [u, y, -A + A * (1 - Math.abs(Math.min(1.2, Math.abs(u)) / B) ** N) ** (1 / N) + o - (y > 1.42 ? (y - 1.42) * 0.045 : 0)], sheet = (u0: number, u1: number, y0: number, y1: number, o: number, m: string, tint: RGB, lm = 3, n = 6, more: PieceOpts = {}) => k.grid(m, [y0, y1].map((y) => Array.from({ length: n + 1 }, (_, i) => on(u0 + ((u1 - u0) * i) / n, y, o))), { tint, lm, noCast: true, ...more });
    const round = (u: number, y: number, r: number, tint: RGB, rim: RGB = [0.62, 0.62, 0.61]) => { const p = on(u, y, 0.006); turned(k, "chrome", p, [u, y, p[2] + 1], [[0, r * 1.16], [0.014, r * 1.14], [0.016, r], [0.004, r * 0.96]], 16, { tint: rim, lm: 2 }); turned(k, "gloss", [u, y, p[2] + 0.004], [u, y, p[2] + 1], [[0, r * 0.97], [0.007, r * 0.6], [0.01, 0]], 16, { tint, lm: 2, noCast: true }); }, seam = (u0: number, y0: number, u1: number, y1: number) => { const v = Math.abs(u1 - u0) < 0.01; sheet(u0 - (v ? 0.004 : 0), u1 + (v ? 0.004 : 0), y0 - (v ? 0 : 0.004), y1 + (v ? 0 : 0.004), 0.004, "rubber", SEAM, 1, v ? 1 : 6, { fine: true }); };
    // the company's colours go round the corner; bumper and its dark lip
    sheet(-1.09, 1.09, e > 0 ? 1.04 : 1.24, e > 0 ? 1.13 : 1.33, 0.016, "gloss", hex(c2), 3, 14); sheet(-1.09, 1.09, e > 0 ? 1.15 : 1.35, e > 0 ? 1.29 : 1.405, 0.016, "gloss", hex(c), 3, 14); sheet(-1.2, 1.2, 0.30, 0.46, 0.03, "rubber", D, 2, 14); k.grid("rubber", [Array.from({ length: 15 }, (_, i) => on(-1.2 + (2.4 * i) / 14, 0.46, 0.03)), Array.from({ length: 15 }, (_, i) => on(-1.2 + (2.4 * i) / 14, 0.47, 0))], { tint: D, lm: 1, noCast: true }); for (const y of [1.0]) seam(-1.12, y, 1.12, y);
    // the window's black border and seal
    sheet(-1.18, 1.18, 1.40, 1.50, 0.004, "rubber", D, 1, 14); sheet(-1.14, 1.14, 2.40, 2.52, 0.012, "rubber", D, 1, 14);
    if (e > 0) {
      sheet(-0.012, 0.012, 1.5, 2.42, 0.008, "rubber", D, 1, 1); for (const s of [-1, 1]) { const p = (u: number, y: number, o: number) => on(u, y, o); k.tube("rubber", [p(s * 0.28, 1.44, 0.03), p(s * 0.52, 1.72, 0.035), p(s * 0.72, 1.98, 0.028)], 0.009, 5, { tint: D, lm: 1 }); k.tube("rubber", [p(s * 0.44, 1.62, 0.02), p(s * 0.92, 2.3, 0.016)], 0.007, 4, { tint: D, lm: 1 });
        sheet(s > 0 ? 0.55 : -1.12, s > 0 ? 1.12 : -0.55, 0.60, 0.90, 0.006, "rubber", D, 2, 6); round(s * 0.68, 0.75, 0.095, [0.62, 0.64, 0.66]); round(s * 0.92, 0.75, 0.095, [0.62, 0.64, 0.66]); sheet(s > 0 ? 1.03 : -1.10, s > 0 ? 1.10 : -1.03, 0.65, 0.85, 0.012, "gloss", [0.72, 0.24, 0.02], 2, 2); round(s * 0.86, 0.385, 0.05, [0.7, 0.7, 0.62], [0.2, 0.2, 0.2]); seam(s * 0.5, 0.48, s * 0.5, 1.0); }
      sheet(-0.42, 0.42, 0.60, 0.90, 0.004, "rubber", [0.018, 0.018, 0.019], 2, 4); for (let i = 0; i < 6; i++) k.box("steel", 0, 0.615 + i * 0.05, on(0, 0.7, 0.012)[2], 0.84, 0.018, 0.022, { tint: [0.30, 0.30, 0.31], lm: 1, skip: "n", fine: true }); turned(k, "chrome", on(0, 0.95, 0.004), [0, 0.95, 9], [[0, 0.055], [0.01, 0.052], [0.014, 0]], 16, { tint: [0.7, 0.7, 0.7], lm: 1, fine: true });
    } else {
      k.box("rubber", 0, 0.72, on(0, 0.7, 0.0)[2] + 0.008, 1.34, 0.5, 0.012, { tint: [0.02, 0.02, 0.021], lm: 2, skip: "n" }); for (let i = 0; i < 9; i++) k.grid("steel", [[[-0.64, 0.745 + i * 0.052, 0.012], [0.64, 0.745 + i * 0.052, 0.012]], [[-0.64, 0.79 + i * 0.052, 0.03], [0.64, 0.79 + i * 0.052, 0.03]]].map((r) => r.map(([u, y, o]) => on(u * 0.999, y, o - 0.004))), { tint: [0.34, 0.33, 0.31], lm: 2 }); seam(-0.7, 0.70, 0.7, 0.70); seam(-0.7, 0.70, -0.7, 1.24); seam(0.7, 0.70, 0.7, 1.24);
      for (const s of [-1, 1]) { sheet(s > 0 ? 0.80 : -1.08, s > 0 ? 1.08 : -0.80, 0.52, 1.20, 0.006, "rubber", D, 2, 5); for (const [y, t] of [[0.62, [0.70, 0.70, 0.68]], [0.78, [0.62, 0.20, 0.015]], [0.94, [0.36, 0.012, 0.01]], [1.10, [0.36, 0.012, 0.01]]] as [number, RGB][]) round(s * 0.93, y, 0.066, t, [0.3, 0.3, 0.3]); }
      turned(k, "steel", [-0.78, 0.27, -0.12], [-0.78, 0.26, 1], [[0, 0.045], [0.16, 0.045], [0.16, 0.038], [0.02, 0.036], [0.02, 0]], 12, { tint: [0.16, 0.14, 0.12], lm: 2 }); sheet(-0.9, 0.9, 1.52, 1.62, 0.010, "rubber", D, 1, 6); }
  });
}
function coach(k: Kit, x: number, z: number, c: string, c2: string, dest: string) {
  const A = 5.75, B = 1.25, N = 13, n = 72, pw = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e, ring = (y: number, inn: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const a = -(i / n) * 6.2832; return [(A - inn * 1.3) * pw(Math.cos(a), 2 / N), y, (B - inn) * pw(Math.sin(a), 2 / N)]; }), W: RGB = [0.8, 0.79, 0.77]; k.at(x, 0.02, z, 0, () => {
    k.grid("gloss", [ring(0.34, 0.05), ring(0.5, 0.0), ring(0.95, 0), ring(1.42, 0.0)], { tint: W, lm: 5 }); k.grid("glass", [ring(1.42, 0.012), ring(2.5, 0.05)], { lm: 0.5, tint: [0, 0, 0] }); k.grid("gloss", [ring(2.5, 0.045), ring(2.95, 0.07), ring(3.14, 0.14), ring(3.24, 0.32)], { tint: W, lm: 4 }); k.grid("gloss", [ring(3.24, 0.32), ring(3.27, 1.24)], { tint: W, lm: 3 }); k.grid("rubber", [ring(0.3, 1.2), ring(0.34, 0.05)], { tint: [0.02, 0.02, 0.02], lm: 1 });
    for (const s of [1, -1]) { const at = (px: number, y: number, o: number): V3 => [px, y, s * (B * (1 - Math.abs(px / A) ** N) ** (1 / N) + o - Math.max(0, y - 1.42) * 0.038)]; for (const px of [-4.6, -3.2, -1.8, -0.4, 1.0, 2.4, 3.8]) k.grid("rubber", [[at(px - 0.05, 1.4, 0.006), at(px + 0.05, 1.4, 0.006)], [at(px - 0.05, 2.52, 0.006), at(px + 0.05, 2.52, 0.006)]], { tint: [0.02, 0.02, 0.022], lm: 1, flip: s < 0 }); const sw = (y0: (t: number) => number, h: number, col: string, o = 0.006) => { const a: V3[] = [], b: V3[] = []; for (let i = 0; i <= 20; i++) { const t = i / 20, px = -5.2 + t * 10.2; a.push(at(px, y0(t), o)); b.push(at(px, y0(t) + h * (0.4 + t * 0.6), o)); } k.grid("gloss", [a, b], { tint: hex(col), lm: 4, flip: s < 0 }); }; sw((t) => 0.52 + 0.3 * t * t, 0.34, c); sw((t) => 0.92 + 0.12 * Math.sin(t * 3), 0.16, c2, 0.017); /* (over the first where they cross) */
      for (const px of [3.4, -2.9, -4.05]) { if (px === -4.05) continue; k.at(px, 0.5, s * (B - 0.019), s > 0 ? 0 : Math.PI, () => { const disc = (r0: number, r1: number, z0: number, z1: number, m: string, t: RGB) => { const q = (r: number, zz: number): V3[] => Array.from({ length: 25 }, (_, i): V3 => [Math.cos((i / 24) * 6.2832) * r, Math.sin((i / 24) * 6.2832) * r, zz]); k.grid(m, [q(r1, z1), q(r0, z0)], { tint: t, lm: 3 }); }; { /* the arch: a dark half round 8 cm larger than the tyre, down to the body's lower edge and no further, a pressed lip round it; the tyre goes on under the body */ const a0 = -0.27, arc = (r: number, zz: number): V3[] => Array.from({ length: 29 }, (_, i): V3 => { const g = a0 + (i / 28) * (Math.PI - 2 * a0); return [Math.cos(g) * r, Math.sin(g) * r, zz]; }); k.grid("rubber", [arc(0.56, 0.036), arc(0.001, 0.036)], { tint: [0.012, 0.012, 0.012], lm: 2, noCast: true }); k.grid("gloss", [arc(0.6, 0.036), arc(0.59, 0.052), arc(0.565, 0.052), arc(0.556, 0.034)], { tint: W, lm: 3, noCast: true }); const q = (zz: number): V3[] => Array.from({ length: 33 }, (_, i): V3 => [Math.cos((i / 32) * 6.2832) * 0.48, Math.sin((i / 32) * 6.2832) * 0.48, zz]); k.grid("rubber", [q(-0.24), q(0.045)], { tint: [0.022, 0.022, 0.023], lm: 2 }); } disc(0.29, 0.48, 0.05, 0.045, "rubber", [0.022, 0.022, 0.023]); disc(0.001, 0.29, 0.02, 0.05, "chrome", [0.55, 0.55, 0.56]); disc(0.001, 0.1, 0.09, 0.03, "chrome", [0.4, 0.4, 0.4]); }); } const q = k.place([0.8, 1.17, s * (B + 0.012)]); SIGNS.push({ p: q.p, rot: s > 0 ? 0 : Math.PI, w: 3.4, h: 0.32, text: "Maple Harbor Transit", bg: "#e9e7e1", fg: c, edge: "#fff" }); }
    for (const s of [1, -1]) { k.tube("rubber", [[A - 0.36, 2.7, s * 1.08], [A + 0.35, 2.75, s * 1.35], [A + 0.42, 2.4, s * 1.38]], 0.022, 5, { tint: [0.02, 0.02, 0.02], lm: 1 }); k.box("rubber", A + 0.42, 1.95, s * 1.38, 0.1, 0.46, 0.22, { tint: [0.03, 0.03, 0.03], lm: 2, skip: "", bevel: 0.03 }); } k.box("rubber", A - 0.05, 2.52, 0, 0.14, 0.3, 1.7, { tint: [0.015, 0.015, 0.015], lm: 2, skip: "" }); const f = k.place([A + 0.03, 2.67, 0]); SIGNS.push({ p: f.p, rot: Math.PI / 2, w: 1.5, h: 0.24, text: dest, bg: "#0b0b0b", fg: "#ffb52e", edge: "#000" }); coachEnds(k, A, B, N, c, c2); for (const [m, w2] of [[A + 0.012, 0.55], [-A - 0.012, 0.55]]) { SIGNS.push({ p: [x + m, 0.56, z], rot: m > 0 ? Math.PI / 2 : -Math.PI / 2, w: w2 * 0.8, h: 0.15, text: x < 40 ? "MH  031" : "MH  057", bg: "#f1efe8", fg: "#16181a", edge: "#fff" }); } });
}
/** The card tables on the square: two long tables under a canopy, boards and beans on them, the caller's table behind. */
function loteria(k: Kit) {
  const r = rng(91), top = (x: number, z: number, w: number, d: number, c: string) => clothTable(k, x, Y, z, w, d, hex(c), { seed: x, legs: IR });
  k.at(22.75, Y, -27.7, 0, () => lona(k, 5.5, 5.4, 2.98, hex("#ded0b8"), 90, 1)); top(22, -27, 3.3, 0.95, "#a28563"); top(25.2, -27, 2.1, 0.95, "#876845"); top(24.25, -29.86, 1.7, 0.66, "#e7d6b3");
  // folding chairs, painted
  const chair = (x: number, z: number, rot: number, c: string) => k.at(x, Y, z, rot, () => { const t = hex(c); k.box("steel", 0, 0.46, 0, 0.4, 0.03, 0.38, { tint: t, lm: 5, bevel: 0.01, skip: "" }); for (const s of [-0.18, 0.18]) { k.tube("steel", [[s, 0, 0.2], [s, 0.46, -0.02], [s, 0.86, -0.22]], 0.012, 5, { tint: t, lm: 1.5 }); k.tube("steel", [[s, 0, -0.2], [s, 0.46, 0.14]], 0.012, 5, { tint: t, lm: 1.5 }); } k.box("steel", 0, 0.68, -0.155, 0.36, 0.2, 0.02, { tint: t, lm: 5, skip: "" }); });
  for (const [x, c] of [[21.55, "#4b5541"], [22.75, "#6d4632"], [25.1, "#2b4235"], [26.2, "#4b5541"]] as [number, string][]) chair(x, -26.02, Math.PI, c); for (const [x, c, a] of [[21.2, "#2b4235", 0.15], [22.9, "#2b4235", -0.1], [25.2, "#6d4632", 0.08]] as [number, string, number][]) chair(x, -27.98, a, c);
  // the boards: four by four pictures in a red frame, some covered with beans
  const cols = ["#bc8f43", "#a94e38", "#58735b", "#445b72", "#b57361", "#a8ae86", "#e5d6bb", "#674450"], tabla = (x: number, z: number, rot: number) => k.at(x, Y + 0.752, z, rot, () => { k.box("wood", 0, 0, 0, 0.29, 0.006, 0.38, { tint: hex("#812e30"), lm: 5, noCast: true }); for (let i = 0; i < 16; i++) { const u = -0.1 + (i % 4) * 0.0667, v = -0.138 + Math.floor(i / 4) * 0.092; k.rect("cloth", [u - 0.03, 0.0075, v + 0.042], [0.06, 0, 0], [0, 0, -0.084], { tint: hex("#fff3d2"), lm: 1, fine: true, noCast: true }); k.rect("cloth", [u - 0.024, 0.0085, v + 0.026], [0.048, 0, 0], [0, 0, -0.058], { tint: hex(cols[Math.floor(r() * 8)]), lm: 1, fine: true, noCast: true }); if (r() < 0.32) k.lathe("gloss", u + (r() - 0.5) * 0.02, 0.008, v + (r() - 0.5) * 0.03, [[0, 0], [0.011, 0.003], [0.009, 0.009], [0, 0.011]], 6, { tint: hex("#5a2f22"), lm: 0.5, fine: true, noCast: true }); } });
  for (const [x, z, a] of [[21.55, -26.74, 0.05], [22.75, -26.72, -0.08], [25.1, -26.73, 0.1], [26.0, -26.74, 0], [21.2, -27.27, Math.PI + 0.1], [25.2, -27.27, Math.PI - 0.05]]) tabla(x, z, a); for (const [x, z] of [[21.95, -27.02], [24.62, -27.0], [25.72, -27.04]]) { k.lathe("clay", x, Y + 0.75, z, [[0.05, 0], [0.085, 0.045], [0.078, 0.045], [0, 0.02]], 12, { tint: hex("#b5563a"), lm: 2, noCast: true }); k.lathe("clay", x, Y + 0.765, z, [[0.07, 0], [0.05, 0.022], [0, 0.03]], 10, { tint: hex("#4a261c"), lm: 1, noCast: true }); }
  k.at(24.25, Y + 0.752, -29.8, 0, () => { k.box("cloth", -0.4, 0, 0, 0.07, 0.03, 0.105, { tint: hex("#c8231f"), lm: 1, noCast: true }); k.box("wood", 0.42, 0, -0.05, 0.3, 0.16, 0.2, { tint: hex("#7a2f22"), lm: 3 }); k.box("steel", 0.42, 0.03, 0.052, 0.22, 0.1, 0.004, { tint: [0.03, 0.03, 0.03], lm: 1, noCast: true }); }); k.at(22.75, Y, -27.7, 0, () => { k.tube("wood", [[-2.72, 2.79, 2.6], [2.72, 2.79, 2.6]], 0.027, 6, { tint: hex("#a98a5e"), lm: 2 }); for (const s of [-0.95, 0.95]) k.tube("cloth", [[s, 2.76, 2.58], [s, 2.835, 2.64], [s, 2.84, 2.72], [s, 2.5, 2.735]], 0.008, 4, { tint: hex("#d8c39a"), lm: 1, fine: true }); k.box("wood", 0, 2.105, 2.731, 2.83, .4, .047, {tint:hex("#644831"),lm:4,skip:""});
    SIGNS.push({...k.place([0,2.305,2.759]),w:2.79,h:.365,text:"Farmers’ Market · Saturday",bg:"#2d493c",fg:"#f3e7c9",edge:"#caa26a",font:"serif"});
  });
}

export function buildProps(K: Kits) {
  plantTubs(K);
  mailbox(K.centre,22,-.75,-Math.PI*.93);
  parkBench(K.west,-65.402,9.21,-Math.PI/2);
  pumpkin(K.west,-65.47,11.109,1.14);
  pumpkin(K.west,-65.712,11.278,.826);
  sandwich(K.west,-59.687,-.279,-Math.PI-.16,"Sunny Cup","Coffee & pies");
  sandwich(K.west,-42.691,-.358,-Math.PI+.19,"Lunch","Pizza & pasta");
  const k = (x: number, z: number) => K[zoneOf(x, z)];
  for (const [x, z] of LAMPS) if((x<26 && z>=-22 && z<19) || (x===52 && z===-15.6) || (x===65.39 && z===-17.09)) postLamp(k(x,z),x,z,z===-15.6 || z===-17.09); else lamp(k(x, z), x, z, z < -60 && z > -66 ? 2 : 0, z < WALL_Z ? 0.005 : undefined); for (const [x, z] of [[22.2, -22.2], [37.8, -22.2], [22.2, -37.8], [35.2, -39.4]]) castLamp(K.centre, x, z);
  // benches: the street's, the square's in iron green, the malecón's with their backs to the town
  for (const [x, z, r] of [[-75, -17.5, 0], [-48, -17.5, 0], [-6, -17.5, -Math.PI / 2], [-64, 2, Math.PI], [40, 2, Math.PI], [-84, 44.5, 0.22]]) parkBench(k(x, z), x, z, r); for (const [x, z, r] of [[18, -23.2, 0], [30, -22.6, 0], [40, -30, Math.PI / 2], [24.5, -17.4, Math.PI], [37, -17.4, Math.PI], [17, -27.5, Math.PI / 2], [43.5, -25, -Math.PI / 2]]) bench(K.centre, x, z, r); for (const x of [-88, -60, -40, -21, 0, 22, 46, 70, 94, 116]) bench(K.beach, x, -65.05, Math.PI);
  // Hydrants, litter baskets and the signs at the crossings.
  for (const [x, z] of [[-76.6, -2.3], [-7.2, -2.3], [44, -14.2], [61.6, -14.14], [-78, 43], [62.6, 43.2]]) hydrant(k(x, z), x, z, z > 0 ? Math.PI : 0);
  for (const [x, z] of [[-45, -15], [8, -15], [-30, -1], [26, -1], [-14, 43], [19.5, -13.7], [-36, -2.4], [-17, -2.4], [20, -2.4], [56, -2.4], [-4.8, -30]]) litterBasket(k(x,z),x,z);
  for(const [x,z] of [[-75,32],[5,32],[65,32],[-5,-14],[75,-14]]) stopSign(k(x,z),x,z);
  for(const [x,b] of [[-64,"West St"],[6.2,"Center St"],[64,"East St"]] as const){
    streetNames(k(x,-14.5),x,-14.5,"Main St",b);
    streetNames(k(x,-48.6),x,-48.6,"Harbor Rd",b);
  }
  for(const [x,z,b] of [[-64,44.2,"West St"],[-6.2,31.9,"Center St"],[76,31.9,"East St"],
    [-64,70.4,"West St"],[6.2,70.4,"Center St"],[64,70.4,"East St"]] as const) streetNames(k(x,z),x,z,z>50?"Station Rd":"Oak Ave",b);
  // clay pots by the doors, iron bollards at the square's corners
  for (const [x, z, d] of [[30, -0.35, 1.9]]) for (const s of [-1, 1]) { pot(k(x, z), x + s * d, z, 0.95, 0.152, hex(s > 0 ? "#b0805f" : "#a8765a")); TOWN_POTS.push([x + s * d, z, 0.95]); } for (const [x, z] of [[8.2, -13.5], [9.6, -13.5], [11, -13.5], [12.4, -13.5], [46.2, -13.5], [47.4, -13.5], [48.6, -13.5], [49.8, -13.5]]) K.centre.lathe("steel", x, Y, z, [[0.09, 0], [0.09, 0.06], [0.055, 0.12], [0.05, 0.62], [0.075, 0.66], [0.05, 0.7], [0.07, 0.78], [0, 0.85]], 10, { tint: IR, lm: 4 });
  // Saturday on the square.
  farmStands(K.centre);
  lobsterTruck(K.centre);
  // (a platform of boards with a step, on it a wooden armchair with a cushion; behind, where one passes, a shelf with tins, brushes and a folded cloth)
  K.centre.at(44.6, Y, -17.4, Math.PI, () => { const q = K.centre, W1 = hex("#7a4a2c"), W2 = hex("#8f5a34"), RED = hex("#7a2f22"), bd = (x: number, y: number, z: number, w: number, h: number, d: number, i: number, c = W2) => q.box("wood", x, y, z, w, h, d, { tint: mul(c, 0.82 + ((i * 7) % 5) * 0.07), lm: 4, bevel: 0.006, skip: "", off: [i * 0.37, i * 0.21] });
    for (const x of [-0.41, 0.41]) for (const z of [-0.52, 0.18]) bd(x, 0, z, 0.06, 0.34, 0.06, 1, W1); for (let i = 0; i < 5; i++) bd(0, 0.34, -0.48 + i * 0.158, 0.92, 0.028, 0.146, i); for (let i = 0; i < 3; i++) { bd(-0.31 + i * 0.31, 0.03, 0.21, 0.29, 0.29, 0.022, i + 2, RED); } for (const s of [-0.44, 0.44]) for (let i = 0; i < 2; i++) bd(s, 0.05 + i * 0.145, -0.17, 0.022, 0.13, 0.7, i + 4, RED); bd(0, 0.0, 0.42, 0.62, 0.15, 0.34, 3, W1); for (const s of [-0.14, 0.14]) { q.box("steel", s, 0.368, 0.2, 0.09, 0.1, 0.2, { tint: IR, lm: 1.5, skip: "", bevel: 0.01 }); }
    // the chair
    for (const x of [-0.29, 0.29]) { bd(x, 0.368, 0.02, 0.05, 0.62, 0.05, 2, W1); bd(x, 0.368, -0.46, 0.05, 1.08, 0.05, 3, W1); bd(x, 0.98, -0.2, 0.075, 0.03, 0.52, 4); } bd(0, 0.76, -0.21, 0.56, 0.035, 0.5, 1); q.box("cloth", 0, 0.79, -0.2, 0.5, 0.075, 0.46, { tint: hex("#5a2420"), lm: 4, bevel: 0.03 }); q.box("cloth", 0, 0.92, -0.425, 0.48, 0.44, 0.06, { tint: hex("#5a2420"), lm: 4, bevel: 0.025 }); for (let i = 0; i < 4; i++) bd(0, 0.9 + i * 0.135, -0.485, 0.56, 0.11, 0.022, i + 1);
    // the shelf at its back
    bd(0, 0.62, -0.6, 0.8, 0.026, 0.2, 2); for (const s of [-0.38, 0.38]) bd(s, 0.366, -0.6, 0.026, 0.26, 0.18, 3); const r = rng(77); for (let i = 0; i < 6; i++) q.lathe("steel", -0.32 + i * 0.075 + r() * 0.012, 0.646, -0.6 + (r() - 0.5) * 0.07, [[0, 0], [0.03, 0], [0.03, 0.022], [0.031, 0.024], [0.031, 0.034], [0, 0.034]], 12, { tint: [hex("#1c1c1e"), hex("#6b3a1e"), hex("#8a1f1c"), hex("#c9a24a")][i % 4], lm: 0.6, fine: true }); q.box("cloth", 0.24, 0.646, -0.6, 0.2, 0.04, 0.14, { tint: hex("#c98a3a"), lm: 1.5, bevel: 0.014, skip: "" }); for (const [x, a] of [[-0.18, 0.2], [0.05, -0.3]] as const) q.at(x, 0.368, -0.6, a, () => { q.box("wood", 0, 0.03, 0, 0.17, 0.03, 0.055, { tint: hex("#a06a3c"), lm: 1, bevel: 0.01, skip: "", fine: true }); q.box("rubber", 0, 0, 0, 0.155, 0.032, 0.046, { tint: [0.05, 0.04, 0.035], lm: 0.5, skip: "", fine: true }); });
    for (const s of [-0.4, 0.4]) q.tube("steel", [[s, 0.36, -0.5], [s, 2.1, -0.5]], 0.014, 5, { tint: IR, lm: 1 }); cloth(q, [[[-0.62, 1.96, 0.55], [0.62, 1.96, 0.55]], [[-0.62, 2.14, -0.02], [0.62, 2.14, -0.02]], [[-0.62, 2.12, -0.62], [0.62, 2.12, -0.62]]], hex("#d8402f"), { lm: 4 }); cloth(q, [[[-0.62, 1.82, 0.56], [0.62, 1.82, 0.56]], [[-0.62, 1.96, 0.55], [0.62, 1.96, 0.55]]], hex("#f1e6d0"), { lm: 2 }); cloth(q, [[[0.62, 1.98, -0.63], [-0.62, 1.98, -0.63]], [[0.62, 2.12, -0.62], [-0.62, 2.12, -0.62]]], hex("#f1e6d0"), { lm: 2 }); for (const s of [-0.4, 0.4]) q.tube("steel", [[s, 1.5, -0.5], [s * 1.2, 1.97, 0.52]], 0.01, 5, { tint: IR, lm: 0.6, fine: true }); });
  loteria(K.centre);
  // Main Street. Feather the asphalt down at both gutters. White wedges point with traffic.
  {
    const q = K.centre, profile = [[-.55,.021],[-.3,.075],[0,.095],[.3,.075],[.55,.021]];
    q.grid("asphalt", profile.map(([d,y]): V3[] => [
      [46+d,.02,-3.4],[46+d,y,-3.7],[46+d,y,-12.3],[46+d,.02,-12.6]
    ]).reverse(), { lm: 6, noCast: true, tint: [.86,.84,.82] });
    for (const offset of [-3.1,-1.45,0,1.45,3.1]) {
      const z = -8+offset, dir = offset < 0 ? -1 : 1;
      const paint = [[-.52,.033],[-.3,.08],[0,.1],[.3,.08]].map(([d,y]): V3[] => {
        const half = .52 - (d+.52)*.61;
        return [[46+dir*d,y,z+half],[46+dir*d,y,z-half]];
      });
      // Keep the old centre stripe's space on the light sheet, clear of paint.
      q.grid("mark", dir > 0 ? paint.reverse() : paint, { lm: 4.2, gone: offset === 0, noCast: true, tint: [1.02,1,.96], off: [46,z] });
    }
  }
  // ---- café tables on the pavement
  for (const [i,x] of [-61.4,-54.6,-44,-38].entries()) cafeTable(K.west,x,-1.35,i+1);
  // the bus stop's shelter, the waiting benches at the station
  for (const x of [33.2, 37.8, 52.2, 56.9]) parkBench(K.south, x, 47.65, Math.PI);
  coach(K.south, 31, 41.3, "#20324a", "#b7996b", "12  Downtown"); coach(K.south, 57.5, 41.3, "#243248", "#983e32", "7  Downtown");
  // manholes and drains (drawn by streets.ts now; these keep their places in the light map)
  for (const [x, z] of [[92, -9.5], [58, -6], [23, -10], [-22, -6.2], [-52, -9.8], [-84, -7], [-30, -53], [18, -56.8], [58, -53.4], [96, -57], [1.6, 12], [-1.4, 58], [71.4, 8], [-68.6, -30], [24, 36.4], [-46, 39.6], [70.8, 56]]) { const q = k(x, z); q.lathe("steel", x, 0.021, z, [[0.36, 0], [0.36, 0.006], [0.33, 0.01], [0, 0.01]], 20, { tint: [0.11, 0.105, 0.1], lm: 5, noCast: true, gone: true }); } for (const [x, z] of [[84, -3.35], [36, -3.35], [-30, -3.35], [-82, -3.35], [16, -12.65], [-50, -12.65], [40, -50.85], [-24, -50.85], [90, 33.85], [20, 42.15]]) { const q = k(x, z); q.box("steel", x, 0.005, z, 0.9, 0.022, 0.42, { tint: [0.08, 0.08, 0.08], lm: 5, gone: true }); for (let i = 0; i < 9; i++) q.box("steel", x - 0.36 + i * 0.09, 0.027, z, 0.03, 0.006, 0.34, { tint: [0.2, 0.2, 0.2], lm: 1, fine: true, noCast: true, gone: true }); }
  parkAndInn(K);
  // wooden poles and wires along calle Hidalgo, with drops to the houses
  { const pol = [-100, -80, -58, -36, -21.5, 10, 34, 58, 80, 104].map((x): P => [x, 33]), H = 8.4; for (const [x, z] of pol) { const q = k(x, z - 1); q.tube("drift", [[x, 0, z], [x + 0.04, H, z]], (t) => 0.14 - t * 0.04, 8, { tint: [0.62, 0.5, 0.39], lm: 3, rot: true, off: [x, 0] }); q.lathe("steel", x + 0.01, 1.62, z, [[0.137, 0], [0.139, 0.02], [0.137, 0.1]], 9, { tint: [0.5, 0.5, 0.5], lm: 1, fine: true }); for (const y of [H - 0.5, H - 1.25]) q.box("drift", x, y, z, 0.1, 0.12, 1.8, { tint: [0.62, 0.5, 0.39], lm: 2, skip: "" }); { const g: RGB = [0.36, 0.37, 0.37]; q.tube("steel", [[x + 0.03, 5.35, z + 0.08], [x + 0.03, 5.85, z + 0.5], [x + 0.03, 6.02, z + 1.15], [x + 0.03, 6.04, z + 1.75]], 0.027, 6, { tint: g, lm: 2 }); for (const y of [5.3, 5.62]) q.lathe("steel", x + 0.027, y, z, [[0.13, 0], [0.142, 0.01], [0.142, 0.05], [0.13, 0.06]], 9, { tint: g, lm: 1 }); q.tube("steel", [[x + 0.03, 5.65, z + 0.1], [x + 0.03, 5.8, z + 0.44]], 0.014, 5, { tint: g, lm: 1 }); q.box("steel", x + 0.03, 6.0, z + 1.9, 0.2, 0.11, 0.62, { tint: g, lm: 3, skip: "", bevel: 0.03 }); q.box("gloss", x + 0.03, 5.965, z + 1.95, 0.15, 0.05, 0.4, { tint: [1.05, 0.98, 0.84], lm: 3, skip: "t", bevel: 0.015 }); } /* (the street's lamp on its arm, over the roadway) */ if (x % 3 === 1 || x === 34) q.lathe("steel", x + 0.32, H - 2.5, z, [[0.22, 0], [0.22, 0.85], [0.18, 0.92], [0, 0.95]], 10, { tint: [0.45, 0.47, 0.46], lm: 2 }); for (const [dz, y] of [[-0.8, H - 0.36], [0, H - 0.36], [0.8, H - 0.36], [-0.6, H - 1.1], [0.6, H - 1.1]]) q.lathe("gloss", x, y, z + dz, [[0.035, 0], [0.05, 0.05], [0.03, 0.12], [0, 0.13]], 6, { tint: [0.45, 0.3, 0.2], lm: 0.5, fine: true }); }
    const wire = (a: V3, b: V3, sag: number, r = 0.011) => { const n = 10, q = k((a[0] + b[0]) / 2, Math.min(33, (a[2] + b[2]) / 2)); q.tube("wire", Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]; }), r, 3, { tint: [0.02, 0.02, 0.02], lm: 0.4 }); }; for (let i = 1; i < pol.length; i++) for (const [dz, y, s] of [[-0.8, H - 0.24, 0.55], [0, H - 0.24, 0.62], [0.8, H - 0.24, 0.55], [-0.6, H - 1.0, 0.7], [0.6, H - 1.0, 0.82], [0.1, H - 1.9, 0.9]]) wire([pol[i - 1][0], y, 33 + dz], [pol[i][0], y, 33 + dz], s, y < 7 ? 0.02 : 0.011);
    /** Where a house's cables end: an iron bar on its wall with an insulator for each. `to`: the wall is south (1) or north (-1) of it. */
    const DROP = [0, 0.22, 0.4], hold = (x: number, y: number, z: number, to: number, n = 3) => { const q = k(x, z), d = DROP.slice(0, n); if (to) q.box("steel", x, y - d[n - 1] - 0.07, z + to * 0.096, 0.05, d[n - 1] + 0.14, 0.024, { tint: IR, lm: 1, fine: true, skip: "" }); for (const e of d) { if (to) q.tube("steel", [[x, y - e, z + to * 0.09], [x, y - e, z - to * 0.02]], 0.009, 5, { tint: IR, lm: 0.5, fine: true }); q.lathe("gloss", x, y - e - 0.035, z, [[0.012, 0], [0.036, 0.012], [0.024, 0.035], [0.036, 0.058], [0.012, 0.07]], 8, { tint: [0.45, 0.3, 0.2], lm: 0.5, fine: true }); } };
    // (to the houses' corners, where no shutter is in the way)
    for (const [x, hx, hz] of [[-58, -60.15, 47.4], [-36, -36.15, 47.4], [10, 16.3, 48.9], [80, 84.3, 48.9], [104, 102.8, 48.9]]) { wire([x, H - 1, 33], [hx, 5.6, hz], 0.5); hold(hx, 5.6, hz, 1, 1); }
    // cables from house to house along avenida Juárez, and a few across it (x, y, z of each end, the side its wall is on; 0: the masts on the tourist office's roof)
    for (const [a, b, sa, sb] of [[[-80.12, 6.2, 0.4], [-64.88, 6.3, 0.4], 1, 1], [[-51.12, 6.4, 0.4], [-48.88, 6.6, 0.4], 1, 1], [[-33.12, 6.5, 0.4], [-30.88, 6.2, 0.4], 1, 1], [[-17.12, 6.2, 0.4], [-14.88, 5.9, 0.4], 1, 1], [[-5.12, 5.9, 0.4], [5.62, 7.6, 0.4], 1, 1], [[20.38, 7.4, 0.4], [22.62, 6.9, 0.4], 1, 1], [[37.38, 6.9, 0.4], [42.12, 7.4, 0.9], 1, 1], [[61.88, 7.4, 0.9], [76.12, 6.0, 0.4], 1, 1], [[-76.12, 8.5, -17.9], [-62.49, 5.6, -16], -1, 0], [[-49.51, 5.6, -16], [-40.88, 8.4, -18.9], 0, -1], [[-60, 6.4, 0.4], [-49.69, 5.6, -16], 1, 0], [[76.6, 5.6, 0.4], [65.88, 7.4, -18.9], 1, -1]] as [V3, V3, number, number][]) { for (const d of DROP) wire([a[0], a[1] - d, a[2]], [b[0], b[1] - d, b[2]], 0.35 + d); hold(a[0], a[1], a[2], sa); hold(b[0], b[1], b[2], sb); }
    for (const x of [-62.4, -49.6]) { const q = K.west; q.tube("steel", [[x, 3.7, -16], [x, 5.85, -16], [x, 5.95, -15.95], [x, 5.92, -15.86]], 0.03, 7, { tint: [0.5, 0.51, 0.5], lm: 2 }); q.lathe("steel", x, 3.88, -16, [[0.13, 0], [0.05, 0.1], [0.032, 0.14]], 9, { tint: [0.5, 0.51, 0.5], lm: 1 }); for (const d of DROP) q.tube("steel", [[x - 0.1, 5.6 - d, -16], [x + 0.1, 5.6 - d, -16]], 0.009, 5, { tint: IR, lm: 0.5, fine: true }); }
    // and one to the mast on the square: its lamps
    wire([28.12, 6.5, 0.4], [30, 4.6, -15.93], 0.4); hold(28.12, 6.5, 0.4, 1, 1); K.centre.lathe("gloss", 30, 4.565, -15.93, [[0.012, 0], [0.036, 0.012], [0.024, 0.035], [0.036, 0.058], [0.012, 0.07]], 8, { tint: [0.45, 0.3, 0.2], lm: 0.5, fine: true }); }
  // ---- the malecón and the beach
  // The planter, benches and lemonade cart are built with the pier in beach.ts.
  // the hotel's pool behind its fence
  pool(K.west);
  // the welcome by the airport, the park's low wall and pond
  K.east.at(127.2,Y,-21.6,-1.15,()=>{
    for (const s of [-2, 2]) K.east.box("wood",s,0,0,.16,3.62,.16,{tint:C.darkwood,lm:5});
    for(const [angle,text,sub] of [[0,"Welcome","to Maple Harbor, Maine"],[Math.PI,"Maple Harbor Airport","Arrivals  •  Departures"]] as const)
      K.east.at(0,0,0,angle,()=>board(K.east,0,1.78,4.4,1.6,
        {text,sub,font:"serif",bg:"#243d35",fg:"#f6f1e7",edge:"#d5c293"},.148));
  });
  { const q=K.east;
    const N = 28, e = (rx: number, rz: number): V3[] => Array.from({ length: N + 1 }, (_, i): V3 => { const a = -(i / N) * 6.2832; return [106 + Math.cos(a) * rx + Math.sin(a) * rz * 0.25, 0, -36 + Math.sin(a) * rz - Math.cos(a) * rx * 0.0]; }), lay = (l: V3[], y: number) => l.map(([x, , z]): V3 => [x, y, z]); q.grid("stone", [lay(e(6.9, 4.6), 0.14), lay(e(6.7, 4.4), 0.3)], { lm: 5 }); q.grid("stone", [lay(e(6.7, 4.4), 0.3), lay(e(6.2, 3.9), 0.3)], { lm: 5 }); q.grid("stone", [lay(e(6.2, 3.9), 0.3), lay(e(6.2, 3.9), -0.1)], { lm: 3 }); POND.push(...lay(e(6.2, 3.9), 0.2)); }
  // (the park's path)
  void PALE2; void WALL_Z;
}
const PALE2 = 0;
/** The hotel's pool with its deck, loungers and fence (x -111..-100.5, z -41..-24.5). */
function pool(k: Kit) {
  for (const [x0, z0, x1, z1] of around(-111.4, -40.8, -100.6, -24.6)) k.rect("plaza", [x0, 0.149, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { tint: [0.98, 0.86, 0.71], lm: 7, off: [x0, -z1], noCast: true }); const W: RGB = hex("#f7f1e4"); /* (coping stones round the basin, rounded towards the water, a joint every 60 cm) */ { const [x0, z0, x1, z1] = BASIN, w = 0.34, o = 0.035, y = 0.128, h = 0.052, run = (a: P, b: P, side: number) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.6), along = Math.abs(b[0] - a[0]) > 0.1; { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; /* (mortar in the joints: no black gaps) */ k.box("stone", along ? mx : mx + side * (w / 2 - o), y - 0.0075, along ? mz + side * (w / 2 - o) : mz, along ? L - 0.02 : w - 0.03, h, along ? w - 0.03 : L - 0.02, { lm: 6, tint: [W[0] * 0.86, W[1] * 0.84, W[2] * 0.8] }); } for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, l = L / n - 0.008, cx = a[0] + (b[0] - a[0]) * t, cz = a[1] + (b[1] - a[1]) * t, tone = 1.22 + ((i * 7 + (along ? 3 : 0)) % 5) * 0.022, c: RGB = [W[0] * tone, W[1] * tone, W[2] * tone]; k.box("stone", along ? cx : cx + side * (w / 2 - o), along ? y : y - 0.004, along ? cz + side * (w / 2 - o) : cz, along ? l : w, h, along ? w : l, { lm: 6, tint: c, bevel: 0.014 }); } }; run([x0 - w + o, z0], [x1 + w - o, z0], -1); run([x0 - w + o, z1], [x1 + w - o, z1], 1); run([x0, z0], [x0, z1], -1); run([x1, z0], [x1, z1], 1); } POOL.push([...BASIN]);
  // Each run owns its first corner. Only the run ending at the opening needs a last post.
  const fence = (a: P, b: P, endPost = false) => {
    const n = Math.round(Math.hypot(b[0]-a[0], b[1]-a[1]) / .16);
    const at = (t: number, y: number): V3 => [a[0]+(b[0]-a[0])*t, y, a[1]+(b[1]-a[1])*t];
    for (const y of [.3,1.25]) k.tube("steel", [at(0,y),at(1,y)], .018, 5, { tint: W, lm: 1.5 });
    for (let i=0; i<n+(endPost ? 1 : 0); i++) {
      const foot = at(i/n,.14);
      if (i%12 === 0 || i === n) k.box("steel", ...foot, .046,1.21,.046, { tint: W, lm: 1 });
      else k.tube("steel", [foot,at(i/n,1.35)], .008, 4, { tint: W, lm: .7, fine: true });
    }
  };
  fence([-111.5, -40.9], [-100.5, -40.9]);
  fence([-100.5, -40.9], [-100.5, -24.5]);
  fence([-100.5, -24.5], [-103.3, -24.5], true);
  fence([-105.8, -24.5], [-111.5, -24.5]);
  fence([-111.5, -24.5], [-111.5, -40.9]);
  // loungers under two parasols at the north end, a small table between each two; towels on a stand
  { const r = rng(71), T = hex("#354b66"), S = hex("#f1e6cf"), K = hex("#658695"); for (const [x, c] of [[-110.2, T], [-107.6, T], [-105.6, K], [-103.0, K]] as [number, RGB][]) k.at(x, 0.15, -38.55, Math.PI, () => lounger(k, r, c)); for (const [x, c] of [[-108.9, T], [-104.3, K]] as [number, RGB][]) { parasol(k, x, -39.2, 0.15, 1.45, S, c, { h: 2.45, foot: true, tilt: 0.05 }); k.lathe("wood", x, 0.15, -38.35, [[0.13, 0], [0.13, 0.02], [0.025, 0.035], [0.025, 0.40], [0.20, 0.42], [0.215, 0.435], [0.205, 0.45], [0, 0.45]], 18, { tint: [1.25, 1.1, 0.9], lm: 2 }); k.with({ fine: true, pc: true, noCast: true }, () => { k.lathe("gloss", x - 0.06, 0.6, -38.33, [[0.028, 0], [0.036, 0.13], [0.032, 0.13], [0, 0.10]], 10, { tint: hex("#e0a030"), lm: 1 }); k.tube("gloss", [[x - 0.06, 0.70, -38.33], [x - 0.035, 0.80, -38.32]], 0.004, 4, { tint: hex("#e4572e"), lm: 0.3 }); k.lathe("gloss", x + 0.08, 0.6, -38.42, [[0.026, 0], [0.034, 0.12], [0.03, 0.12], [0, 0.09]], 10, { tint: hex("#b8dccf"), lm: 1 }); }); } }
  // a steel rail at the steps (on the side the game's camera does not look over), a ladder at the deep end, a lifebuoy on the fence with its line
  const round = (p: V3[]): V3[] => new CatmullRomCurve3(p.map((v) => new Vector3(...v)), false, "centripetal").getPoints(p.length * 4).map((v): V3 => [v.x, v.y, v.z]);
  for (const x of [-103.42]) { k.tube("chrome", round([[x, 0.15, -26.62], [x, 0.78, -26.66], [x, 0.99, -26.8], [x, 1.0, -26.98], [x, 0.86, -27.25], [x, 0.05, -28.4], [x, -0.52, -28.42]]), 0.021, 10, { lm: 1.5 }); k.lathe("chrome", x, 0.15, -26.62, [[0.05, 0], [0.05, 0.008], [0.024, 0.014]], 12, { lm: 0.6, fine: true }); }
  for (const z of [-35.65, -35.15]) { k.tube("chrome", round([[-109.42, 0.15, z], [-109.40, 0.72, z], [-109.28, 0.92, z], [-109.08, 0.94, z], [-108.94, 0.80, z], [-108.92, 0.3, z], [-108.92, -0.95, z]]), 0.020, 10, { lm: 1.5 }); k.lathe("chrome", -109.42, 0.15, z, [[0.05, 0], [0.05, 0.008], [0.024, 0.014]], 12, { lm: 0.6, fine: true }); } for (const y of [-0.12, -0.4, -0.68]) k.box("chrome", -108.92, y, -35.4, 0.09, 0.022, 0.48, { lm: 1, bevel: 0.006, skip: "" });
  k.at(-111.42, .92, -31.6, Math.PI/2, () => {
    // All eight panels meet on radial planes, even at the wrap back to zero.
    const section = (i: number) => {
      const a = i%28 * Math.PI/14;
      return Array.from({length:11}, (_,j): V3 => {
        const b = j*Math.PI/5, r = .27 + .058*Math.cos(b);
        return [r*Math.cos(a),r*Math.sin(a),.075-.058*Math.sin(b)];
      });
    };
    for (let q=0; q<4; q++) {
      k.grid("gloss", Array.from({length:5}, (_,i)=>section(7*q+i)), { tint: hex("#f3efe4"), lm: 3 });
      k.grid("gloss", Array.from({length:4}, (_,i)=>section(7*q+4+i)), { tint: hex("#c8321f"), lm: 3 });
    }
    k.tube("wire", Array.from({length:33}, (_,i): V3 => {
      const a = i*Math.PI/16, r = .321 + .031*Math.abs(Math.sin(a*2));
      return [r*Math.cos(a),r*Math.sin(a),.08];
    }), .007, 4, { tint: [.9,.86,.75], lm: .5, fine: true, pc: true });
    // Take the weight on the inner lip, with the back of each hook on the top rail.
    for (const x of [-.09,.09]) k.tube("steel", [[x,.33,-.08],[x,.182,-.042],[x,.182,.075],
      [x,.184,.146],[x,.24,.15]], .01, 5, { lm: .4, tint: [.7,.7,.7] });
  });
}
