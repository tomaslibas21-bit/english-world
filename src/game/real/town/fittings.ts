// What hangs on a house's walls and differs from house to house: air conditioners of three kinds, rain pipes, louvred shutters that stand open as somebody left
// them, a door's bell, number and letter box, junction boxes and vents. Which one it is follows from where it hangs (`pickAt`), so neighbours differ and it is the
// same after every start. All pieces take x and y along the wall, z out of it. (Shapes only; years and stains: patina.ts.)
import type { Kit, PieceOpts, RGB, V3 } from "../kit";
import type { Hole } from "../street";
import { ground, spot } from "./patina";

type P = [number, number];
const IRON: RGB = [0.045, 0.05, 0.052], ZINC: RGB = [0.5, 0.52, 0.52], DARK: RGB = [0.03, 0.032, 0.034], IVORY: RGB = [0.8, 0.78, 0.72], TAU = Math.PI * 2;
const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
const f = (tint: RGB, lm = 1, o: PieceOpts = {}): PieceOpts => ({ tint, lm, fine: true, ...o });
/** A number from 0 to 1 that belongs to a place in the town (and to what it is asked for). */
export function pickAt(k: Kit, x: number, y: number, salt = 0) { const [a, b, c] = k.place([x, y, 0]).p, h = Math.sin(Math.round(a * 4) * 12.9898 + Math.round(b * 4) * 37.719 + Math.round(c * 4) * 78.233 + salt * 41.13) * 43758.5453; return h - Math.floor(h); }

// ------------------------------------------------------------------------------------------ air conditioners
/** A fan behind its grille, looking out of the wall: dark well, three blades, rings of wire, the motor's cap. */
function fan(k: Kit, x: number, y: number, z: number, R: number, c: RGB, turn: number) {
  z += 0.005; // fan and cage together, clear of the cabinet
  const n = 18, ring = (r: number, d: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => [x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r, z + d]);
  k.grid("steel", [ring(R, 0.001), ring(0.001, 0.001)], f([0.02, 0.022, 0.024], 1, { noCast: true }));
  for (let i = 0; i < 3; i++) { const a = turn + (i / 3) * TAU, p = (r: number, g: number, d: number): V3 => [x + Math.cos(a + g) * r, y + Math.sin(a + g) * r, z + d]; k.grid("steel", [[p(R * 0.22, 0.75, 0.002), p(R * 0.88, 0.95, 0.002)], [p(R * 0.22, -0.2, 0.008), p(R * 0.9, 0.12, 0.007)]], f([0.11, 0.115, 0.12], 0.6, { noCast: true, flip: true })); }
  // (the wires: one round sheet each, bright on its ridge)
  for (let q = 0; q < 6; q++) { const r = R * (0.32 + q * 0.128); k.grid("steel", [ring(r + 0.0042, 0.02), ring(r - 0.0042, 0.02)], f(dim(c, 0.72), 0.5, { noCast: true, pc: q % 2 === 1 })); }
  k.grid("steel", [ring(R + 0.022, 0.004), ring(R + 0.012, 0.022), ring(R - 0.004, 0.02)], f(c, 1, { noCast: true })); for (let i = 0; i < 6; i++) { const a = turn * 0.4 + (i / 6) * TAU; k.tube("steel", [[x + Math.cos(a) * R * 0.2, y + Math.sin(a) * R * 0.2, z + 0.021], [x + Math.cos(a) * R, y + Math.sin(a) * R, z + 0.021]], 0.003, 3, f(dim(c, 0.65), 0.4, { noCast: true, pc: true })); }
  k.grid("steel", [ring(R * 0.24, 0.018), ring(R * 0.2, 0.028), ring(0.001, 0.029)], f(c, 1, { noCast: true }));
}
/** Slits in sheet steel: `n` dark lines, each under a small lip. */
function slits(k: Kit, x: number, y: number, z: number, w: number, h: number, n: number, c: RGB) { for (let i = 0; i < n; i++) { const q = y + (i + 0.2) * (h / n); k.rect("steel", [x - w / 2, q, z + 0.0055], [w, 0, 0], [0, (h / n) * 0.42, 0], f(DARK, 0.5, { noCast: true })); k.grid("steel", [[[x - w / 2, q + (h / n) * 0.4, z + 0.013], [x + w / 2, q + (h / n) * 0.4, z + 0.013]], [[x - w / 2, q + (h / n) * 0.66, z + 0.001], [x + w / 2, q + (h / n) * 0.66, z + 0.001]]], f(dim(c, 1.04), 0.5, { noCast: true, pc: true })); } }
/** Its two copper pipes in white foam, taped, up to a hole in the wall with a collar; the hose its water runs out of, and the stain below. */
function lines(k: Kit, x: number, y: number, x1: number, y1: number, z: number, drain: number, seed: number) {
  const t: RGB = [0.7, 0.69, 0.64], p: V3[] = [[x, y, z], [x + (x1 - x) * 0.6, y - 0.05, z * 0.72], [x1, y + 0.02, 0.055], [x1, (y + y1) / 2, 0.045], [x1, y1 - 0.06, 0.045], [x1, y1, -0.02]]; k.tube("rubber", p, 0.026, 7, f(t, 1)); k.lathe("steel", x1, y1 - 0.03, 0.02, [[0.0, 0.055], [0.048, 0.052], [0.05, 0.03]], 10, f([0.62, 0.61, 0.57], 0.5));
  for (const q of [0.35, 0.72]) k.box("steel", x1, y + (y1 - y) * q, 0.05, 0.085, 0.018, 0.075, f(ZINC, 0.4));
  k.tube("rubber", [[x - 0.03, y - 0.03, z], [x + 0.05, y - 0.12, z * 0.5], [x + 0.06, y - 0.22, 0.03], [x + 0.05 + 0.02 * Math.sin(seed), y - drain * 0.6, 0.026], [x + 0.07, y - drain, 0.03]], 0.0075, 5, f([0.55, 0.56, 0.53], 0.4)); if (y - drain > 0.7) spot(k, "streak", x - 0.12, Math.max(0.5, y - drain - 1.5), 0.38, Math.min(1.5, y - drain - 0.5), { seed: seed + 5, k: 0.8, z: 0.0075 });
}
/** Two angle irons that carry it, each with a stay down to the wall and its bolts. */
const arms = (k: Kit, x: number, y: number, s: number, d: number, c: RGB = IRON) => { for (const q of [-s, s]) { k.box("steel", x + q, y - 0.03, d / 2 + 0.01, 0.035, 0.03, d, f(c, 0.6)); k.box("steel", x + q, y - 0.36, 0.008, 0.045, 0.36, 0.012, f(c, 0.6)); k.tube("steel", [[x + q, y - 0.32, 0.012], [x + q, y - 0.03, d - 0.05]], 0.011, 4, f(c, 0.5)); } };
/** An air conditioner's outside unit on a wall, its foot at y: 0 the usual one with a round grille, 1 a wide old one with a square net of wire, 2 one that sits
 *  in the wall itself, its slits outside; 3 a tall one with two fans (only on high houses). */
export function acUnit(k: Kit, x: number, y: number, kind?: 0 | 1 | 2 | 3) {
  const u = pickAt(k, x, y, 3), v = pickAt(k, x, y, 7), what = kind ?? (u < 0.46 ? 0 : u < 0.76 ? 1 : 2), age = 0.72 + 0.3 * v, c: RGB = v < 0.4 ? dim(IVORY, age) : v < 0.75 ? [0.82 * age, 0.82 * age, 0.8 * age] : [0.72 * age, 0.7 * age, 0.6 * age], box = (cx: number, cy: number, cz: number, w: number, h: number, d: number, o: PieceOpts & { bevel?: number; skip?: string } = {}) => k.box("steel", cx, cy, cz, w, h, d, { ...f(c, 4), bevel: 0.014, skip: "", ...o });
  if (what === 0) { const w = 0.8, h = 0.56, d = 0.29, z = 0.1 + d; box(x, y, 0.1 + d / 2, w, h, d); box(x, y + h - 0.004, 0.1 + d / 2, w + 0.016, 0.022, d + 0.02, { tint: dim(c, 1.06), lm: 2, bevel: 0.006 }); k.rect("steel", [x + w / 2 - 0.205, y + 0.02, z + 0.0055], [0.006, 0, 0], [0, h - 0.05, 0], f(dim(c, 0.4), 0.5, { noCast: true })); fan(k, x - 0.1, y + h / 2 - 0.01, z, 0.215, c, u * 6); k.at(x + w / 2, 0, 0.1 + d / 2, Math.PI / 2, () => slits(k, 0, y + 0.1, 0, d - 0.1, 0.34, 5, c)); k.box("gloss", x + w / 2 - 0.105, y + h - 0.1, z + 0.002, 0.1, 0.028, 0.004, f(v < 0.5 ? [0.05, 0.12, 0.4] : [0.45, 0.05, 0.05], 0.5, { noCast: true })); for (const s of [-0.27, 0.27]) k.box("rubber", x + s, y - 0.028, 0.1 + d / 2, 0.06, 0.03, d - 0.04, f(DARK, 0.4)); arms(k, x, y - 0.028, 0.27, 0.42); lines(k, x + w / 2 + 0.01, y + 0.1, x + w / 2 + 0.15, y + 0.72, 0.24, 0.6 + v * 0.8, u * 40); }
  else if (what === 1) { const w = 0.95, h = 0.66, d = 0.34, z = 0.08 + d; box(x, y, 0.08 + d / 2, w, h, d, { bevel: 0.02 }); const g = 0.5, cx = x - 0.16; k.rect("steel", [cx - g / 2, y + 0.075, z + 0.0046], [g, 0, 0], [0, g, 0], f([0.03, 0.033, 0.035], 1, { noCast: true })); fan(k, cx, y + 0.075 + g / 2, z + 0.0052, 0.225, dim(c, 0.25), u * 5); for (let i = 0; i <= 9; i++) { const q = -g / 2 + (i * g) / 9; k.box("steel", cx + q, y + 0.075, z + 0.032, 0.0055, g, 0.004, { ...f(dim(c, 0.9), 0.4, { noCast: true, pc: true }), skip: "nbt" }); k.box("steel", cx, y + 0.075 + g / 2 + q, z + 0.036, g, 0.0055, 0.004, { ...f(dim(c, 0.9), 0.4, { noCast: true, pc: true }), skip: "n" }); }
    slits(k, x + w / 2 - 0.115, y + 0.16, z, 0.15, 0.4, 6, c); k.box("steel", x + w / 2 - 0.115, y + 0.06, z + 0.004, 0.13, 0.06, 0.008, f(dim(c, 0.8), 0.5, { noCast: true })); spot(k, "rust", x - w / 2 + 0.02, y + 0.005, w * 0.5, 0.2, { seed: u * 60, k: 0.9, z: z + 0.004 }); arms(k, x, y, 0.36, 0.46, [0.2, 0.09, 0.05]); lines(k, x + w / 2, y + 0.12, x + w / 2 + 0.12, y + 0.5, 0.2, 0.9 + v, u * 40); }
  else if (what === 2) { const w = 0.66, h = 0.43, d = 0.4; k.box("wood", x, y - 0.05, 0.01, w + 0.13, h + 0.12, 0.036, f([0.42, 0.36, 0.28], 2, { })); box(x, y, d / 2, w, h, d, { bevel: 0.01, skip: "n" }); slits(k, x, y + 0.05, d, w - 0.08, h - 0.1, 9, c); for (const s of [-1, 1]) k.at(x + (s * w) / 2, 0, d / 2 + 0.04, (s * Math.PI) / 2, () => slits(k, 0, y + 0.07, 0, d - 0.16, h - 0.14, 7, c)); k.box("steel", x, y + h, d / 2 + 0.03, w + 0.1, 0.012, d + 0.14, f([0.4, 0.4, 0.39], 1, { })); arms(k, x, y - 0.004, 0.24, 0.36); k.tube("rubber", [[x + 0.2, y + 0.01, d - 0.05], [x + 0.21, y - 0.06, d - 0.05], [x + 0.21, y - 0.1, d - 0.02]], 0.009, 5, f(DARK, 0.4)); if (y > 1.4) spot(k, "streak", x - 0.05, Math.max(0.5, y - 1.9), 0.44, Math.min(1.8, y - 0.6), { seed: v * 50, k: 0.95, z: 0.0075 }); }
  else { const w = 0.88, h = 1.22, d = 0.33, z = 0.1 + d; box(x, y, 0.1 + d / 2, w, h, d); for (const q of [0.31, 0.89]) fan(k, x - 0.1, y + q, z + 0.004, 0.24, c, u * 6 + q); k.rect("steel", [x + w / 2 - 0.18, y + 0.02, z + 0.0055], [0.006, 0, 0], [0, h - 0.04, 0], f(dim(c, 0.4), 0.5, { noCast: true })); arms(k, x, y, 0.3, 0.46); lines(k, x + w / 2, y + 0.12, x + w / 2 + 0.14, y + 1.0, 0.24, 0.7, u * 30); }
}

// ------------------------------------------------------------------------------------------ rain pipes
/** A rain pipe down a wall: its funnel under the roof, couplings, straps with their stand-offs, a shoe that throws the water on a splash stone (`stone`: false on a
 *  pavement that has none), the wall damp beside it. Painted plastic, zinc with a square section, or clay-coloured, by its place. */
export function rainPipe(k: Kit, x: number, h: number, c?: RGB, o: { stone?: boolean } = {}) {
  const u = pickAt(k, x, h, 11), sq = u > 0.62, t: RGB = c ?? (u < 0.4 ? [0.75, 0.72, 0.66] : u < 0.7 ? ZINC : [0.5, 0.26, 0.17]), r = 0.043, q = f(t, 2), z = 0.075, n = Math.max(2, Math.round(h / 1.9));
  if (sq) { k.box("steel", x, 0.24, z, 0.09, h - 0.24, 0.075, { ...q, bevel: 0.008, skip: "bt" }); k.grid("steel", [[[x - 0.045, 0.08, 0.235], [x + 0.045, 0.08, 0.235]], [[x - 0.045, 0.25, z + 0.0375], [x + 0.045, 0.25, z + 0.0375]]], q); for (const s of [-1, 1]) k.grid("steel", [[[x + s * 0.045, 0.02, 0.2], [x + s * 0.045, 0.08, 0.235]], [[x + s * 0.045, 0.24, 0.0375], [x + s * 0.045, 0.25, z + 0.0375]]], { ...q, flip: s < 0 }); }
  else { k.tube("steel", [[x, 0.055, 0.225], [x, 0.1, 0.13], [x, 0.19, z + 0.012], [x, 0.3, z], [x, h, z]], r, 8, q); k.lathe("steel", x, 0.33, z, [[r, 0], [r + 0.008, 0.006], [r + 0.008, 0.07], [r, 0.076]], 8, f(dim(t, 0.94), 1)); }
  // the funnel, the couplings, the straps
  k.lathe("steel", x, h - 0.04, z + 0.012, sq ? [[0.062, 0], [0.066, 0.05], [0.125, 0.14], [0.125, 0.27], [0.112, 0.27], [0.1, 0.16], [0, 0.14]] : [[r, 0], [0.05, 0.04], [0.098, 0.12], [0.1, 0.23], [0.088, 0.23], [0.08, 0.14], [0, 0.12]], sq ? 4 : 9, f(t, 1));
  for (let i = 1; i < n; i++) { const y = (h * i) / n + 0.18 * Math.sin(i * 2.3 + u * 9); if (!sq) k.lathe("steel", x, y, z, [[r, 0], [r + 0.007, 0.005], [r + 0.007, 0.075], [r, 0.08]], 8, f(dim(t, 0.93), 0.6)); }
  for (let i = 0; i <= n; i++) { const y = 0.62 + ((h - 1.1) * i) / n; k.box("steel", x, y, z - 0.004, sq ? 0.112 : 0.106, 0.022, sq ? 0.092 : 0.104, f(dim(ZINC, 0.8), 0.6)); for (const s of [-1, 1]) k.box("steel", x + s * 0.063, y - 0.004, 0.006, 0.036, 0.03, 0.01, f(dim(ZINC, 0.7), 0.4, { pc: true })); }
  if (o.stone !== false) { const w = 0.3, a = 0.12, b = 0.5; k.box("concrete", x, -0.05, (a + b) / 2, w, 0.075, b - a, { tint: [0.92, 0.9, 0.86], lm: 2, bevel: 0.012 }); k.grid("concrete", [[[x - 0.075, 0.0262, b - 0.005], [x + 0.075, 0.0262, b - 0.005]], [[x - 0.05, 0.0262, a + 0.03], [x + 0.05, 0.0262, a + 0.03]]], f([0.5, 0.47, 0.42], 1, { noCast: true })); }
  // At pavement level, water runs off the little stone under the pipe.
  if (Math.abs(k.place([x, 0, 0]).p[1] - 0.15) < 0.001 && u > 0.23)
    ground(k, "spots", x + (u - 0.6) * 0.26, 0.51, 0.44 + u * 0.29, 0.58 + u * 0.51, { y: 0.006, seed: u * 52, k: 0.96, tint: [0.31, 0.30, 0.26] });
  spot(k, "soot", x - 0.34, -0.12, 0.72, 0.6 + 0.3 * u, { seed: u * 77, k: 0.34, z: 0.058 });
}

// ------------------------------------------------------------------------------------------ shutters
/** How far each window's two leaves stand open (radians; 0: shut, π: folded flat on the wall), as whoever lives there left them. `calm`: nothing that would stand in a balcony's way. */
export function shutterTurns(k: Kit, x: number, y: number, calm = false): P {
  const u = pickAt(k, x, y, 23), v = pickAt(k, x, y, 29), d = Math.PI / 180, j = (a: number) => (a + (v - 0.5) * 8) * d, L: P[] = [[176, 174], [175, 152], [172, 118], [146, 156], [2, 174], [175, 2], [1.5, 1.5], [24, 38], [100, 168], [172, 176]], q = u < 0.24 ? 0 : u < 0.36 ? 1 : u < 0.46 ? 2 : u < 0.56 ? 3 : u < 0.64 ? 4 : u < 0.71 ? 5 : u < 0.83 ? 6 : u < 0.9 ? 7 : u < 0.95 ? 8 : 9, [a, b] = L[calm ? [0, 1, 9, 3, 4, 5, 6, 7, 0, 9][q] : q];
  const t = (g: number) => (g < 5 ? g * d : Math.min(176.5 * d, j(g))); return [t(a), t(b)];
}
/** One louvred leaf on its hinge at (x, z): `s` 1 for the right one, -1 for the left; `turn` as above. A frame with a rail across, slats that let the air through and not the sun. */
export function shutterLeaf(k: Kit, x: number, y: number, z: number, w: number, h: number, s: 1 | -1, turn: number, c: RGB, lm = 5) {
  const T = 0.017, st = 0.062, mid = h * 0.44, open: P[] = [[0.085, mid - 0.04], [mid + 0.04, h - 0.075]], both = turn > 0.09 && turn < 2.9, shut = turn <= 0.09, hole = (a: number, b: number): P[] => [[st, a], [w - st, a], [w - st, b], [st, b]];
  k.at(x, y, z, s > 0 ? -(Math.PI - turn) : Math.PI - turn, () => { // (its own frame: from the hinge along x, away from the window when it is open)
    const X = (u: number) => s * u, side = (front: boolean) => { const q = front ? 1 : -1; // `front`: the side that looks at the street when it is folded back
      k.poly("wood", [q > 0 ? Math.min(0, s * w) : Math.max(0, s * w), 0, q * T], [q, 0, 0], [0, 1, 0], [[0, 0], [w, 0], [w, h], [0, h]], open.map(([a, b]) => hole(a, b)), { tint: c, lm });
      for (const [a, b] of open) { const n = Math.max(3, Math.round((b - a) / 0.082)), xs = [X(st), X(w - st)].sort((m, o) => (m - o) * q), rows: V3[][] = [[], []], shade: number[] = []; for (let i = 0; i < n; i++) { const y0 = a + ((b - a) * i) / n, y1 = a + ((b - a) * (i + 0.86)) / n; for (const [Y, d, g] of [[y0, 0.014, 0.98], [y1, 0.0, 0.5]] as [number, number, number][]) { rows[0].push([xs[0], Y, q * d]); rows[1].push([xs[1], Y, q * d]); shade.push(g); } } k.grid("wood", rows, { tint: dim(c, 0.94), lm: lm * 0.6, flip: true, rot: true, shade, noCast: true, fine: true }); k.grid("wood", [[[xs[1], a, -q * 0.004], [xs[0], a, -q * 0.004]], [[xs[1], b, -q * 0.004], [xs[0], b, -q * 0.004]]], { tint: dim(c, 0.6), lm: 1, noCast: true, flip: true }); /* (what one sees from afar: a board) */ } };
    // (seen folded back: its outer face looks out; shut: the other face does)
    if (!shut) side(true); if (shut || both) side(false);
    const e: P[] = [[0, 0], [w, 0], [w, h], [0, h], [0, 0]]; k.grid("wood", [e.map(([u, v]): V3 => [X(u), v, -T]), e.map(([u, v]): V3 => [X(u), v, T])], { tint: dim(c, 0.9), lm: 2, flip: s < 0 });
    for (const v of [h * 0.16, h * 0.84]) k.box("steel", X(0.07), v, (shut ? -1 : 1) * (T + 0.003), 0.14, 0.026, 0.006, f(IRON, 0.4, { noCast: true, pc: true }));
  });
}

// ------------------------------------------------------------------------------------------ bars
/** Welded bars before a window: 0 straight with rings, 1 with a belly at their foot, 2 a lattice. */
export function bars(k: Kit, h: Hole, kind: 0 | 1 | 2 = 0, tint: RGB = IRON) {
  const x0 = h.x - h.w / 2 - 0.05, x1 = h.x + h.w / 2 + 0.05, y0 = h.y - 0.02, y1 = h.y + h.h + 0.05, W = x1 - x0, H = y1 - y0, z = 0.07, q = f(tint, 1), belly = (t: number) => (kind === 1 ? 0.17 * Math.exp(-(((t - 0.16) / 0.17) ** 2)) : 0), n = Math.max(4, Math.round(W / 0.125));
  for (const t of kind === 1 ? [0.02, 0.36, 0.7, 0.98] : kind === 2 ? [0.5] : [0.02, 0.33, 0.67, 0.98]) k.box("steel", (x0 + x1) / 2, y0 + H * t - 0.012, z + belly(t), W, 0.026, 0.008, { ...q, skip: "" });
  if (kind === 2) { const s = 0.17, m = Math.ceil((W + H) / s); for (let i = 1; i < m; i++) for (const d of [1, -1]) { const c = i * s, a: P = c < H ? [0, c] : [c - H, H], b: P = c < W ? [c, 0] : [W, c - W]; k.tube("steel", [a, b].map(([u, v]): V3 => [d > 0 ? x0 + u : x1 - u, y0 + v, z]), 0.006, 4, q); } for (const x of [x0, x1]) k.box("steel", x, y0, z, 0.026, H, 0.01, { ...q, skip: "" }); for (const y of [y0, y1]) k.box("steel", (x0 + x1) / 2, y - 0.013, z, W, 0.026, 0.01, { ...q, skip: "" }); }
  else for (let i = 0; i <= n; i++) { const x = x0 + (W * i) / n; k.tube("steel", kind === 1 ? [0, 0.06, 0.12, 0.18, 0.25, 0.36, 0.6, 1].map((t): V3 => [x, y0 + H * t, z + belly(t)]) : [[x, y0, z], [x, y1, z]], 0.0075, 4, q); if (kind === 0 && i < n) { const cx = x + W / n / 2, cy = y0 + H * 0.67 + W / n / 2 + 0.012, r = W / n / 2 - 0.008; k.tube("steel", Array.from({ length: 11 }, (_, j): V3 => [cx + Math.cos((j / 10) * TAU) * r, cy + Math.sin((j / 10) * TAU) * r, z]), 0.005, 4, { ...q, pc: true }); } }
  for (const x of [x0, x1]) for (const t of [0.02, 0.98]) k.tube("steel", [[x, y0 + H * t, 0], [x, y0 + H * t, z + belly(t)]], 0.009, 4, q);
}

// ------------------------------------------------------------------------------------------ small things
/** A sill's underside: the nose that throws the rain off, a hand's breadth out of the wall. */
export const dripNose = (k: Kit, x: number, y: number, w: number, z: number, c: RGB) => k.box("stucco", x, y, z, w, 0.026, 0.022, { tint: dim(c, 0.88), lm: 1, fine: true, pc: true, skip: "n" });
/** A grey junction box with the pipes that go into it (`to`: where they lead, up or down along the wall). */
export function junction(k: Kit, x: number, y: number, to: number[]) { k.box("steel", x, y - 0.07, 0.034, 0.15, 0.15, 0.068, { ...f([0.52, 0.53, 0.52], 2), bevel: 0.008, skip: "n" }); k.box("steel", x, y - 0.052, 0.071, 0.115, 0.115, 0.006, f([0.58, 0.59, 0.57], 0.6, { noCast: true })); to.forEach((Y, i) => { const X = x + (i - (to.length - 1) / 2) * 0.045; k.tube("steel", [[X, y + (Y > y ? 0.08 : -0.07), 0.026], [X, Y, 0.026]], 0.0105, 5, f(ZINC, 0.4)); const n = Math.floor(Math.abs(Y - y) / 0.9); for (let q = 1; q <= n; q++) k.box("steel", X, y + ((Y - y) * q) / (n + 0.6), 0.016, 0.05, 0.016, 0.034, f(ZINC, 0.3)); }); }
/** Corner stones laid in plaster round a house's four corners, long and short in turn, 25 mm proud, from y0 to y1. */
export function quoins(k: Kit, W: number, D: number, y0: number, y1: number, c: RGB, h = 0.36) {
  const n = Math.floor((y1 - y0) / h), H = (y1 - y0) / n, e = 0.026; for (const [x, z, sx, sz] of [[0, 0, 1, -1], [W, 0, -1, -1], [0, -D, 1, 1], [W, -D, -1, 1]]) for (let i = 0; i < n; i++) { const a = i % 2 ? 0.52 : 0.3, b = i % 2 ? 0.3 : 0.52; k.box("stucco", x + sx * (a / 2 - e), y0 + i * H + 0.012, z + sz * (b / 2 - e), a, H - 0.024, b, { tint: dim(c, 0.97 + 0.05 * pickAt(k, x + i, z, 5)), lm: 2.2, skip: "" }); }
}
