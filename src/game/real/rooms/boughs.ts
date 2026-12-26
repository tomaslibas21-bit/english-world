// A tree before a window: what one sees of it through the glass (a branch or two with their leaves, drawn on the room's sheet and laid just before the
// street's picture), and what it does to the sun (a sheet of leaves with gaps outside, which nobody sees and which breaks the hard patch of sun on the
// floor into spots). For rooms whose window looks onto bare streets or houses; the photographs nearly all have leaves there.
import { rng, type RGB } from "../kit";
import { leafShape } from "./art";
import { atOnce } from "../turns";
import { PANE } from "./parts";
import { type Draw, type Hole, type RoomSet, type Side } from "./set";

/** Branches that hang into the picture from `from` (as one looks out: left, right or both upper corners), `much` 0 to 1; `bloom`: a bush in flower at the foot, at which side and in what colour. */
const branches = (o: { seed: number; from: "l" | "r" | "lr"; much: number; bloom?: { at: number; c: string[] } }): Draw => function* (g, w, h) {
  const r = rng(o.seed * 77 + 3), S = Math.max(w, h), GREEN = [["#1d3413", "#2a4a1a", "#243d17"], ["#465f2c", "#546d38", "#4c6632"], ["#728c40", "#86a04c", "#99ae5c"]]; g.clearRect(0, 0, w, h);
  // (a leaf: dark, half lit, or with the sun behind it)
  const leaf = (x: number, y: number, l: number, a: number, k: number) => { const t = GREEN[k][Math.floor(r() * 3)]; leafShape(g, x, y, l, a, 0.36 + r() * 0.14, t, k === 2 ? "rgba(236,244,190,.55)" : k ? "rgba(200,220,150,.25)" : undefined); };
  const L = S * 0.021, twig = function* (x: number, y: number, a: number, long: number, depth: number, k: number): Generator<void, void> {
    const n = 9; let px = x, py = y, b = a; for (let i = 0; i < n; i++) { const st = long / n, nx = px + Math.cos(b) * st, ny = py + Math.sin(b) * st; g.strokeStyle = ["#2b2117", "#4a3a28", "#5a4732"][k]; g.lineWidth = Math.max(0.8, S * 0.0075 * (depth + 0.4) * (1 - (i / n) * 0.7) * 0.6); g.lineCap = "round"; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); b += (r() - 0.45) * 0.35 + 0.03; px = nx; py = ny;
      if (depth) { yield; if (i > 0) yield* twig(px, py, b + (i % 2 ? 1 : -1) * (0.5 + r() * 0.6), long * (0.34 + r() * 0.22), depth - 1, k); } else for (let j = 0; j < 6; j++) leaf(px + (r() - 0.5) * L * 1.6, py + (r() - 0.5) * L * 1.6, L * (0.7 + r() * 0.7), b + (r() - 0.5) * 2.4 + 0.5, r() < 0.45 ? k : Math.max(0, Math.min(2, k + (r() < 0.62 ? 1 : -1)))); } };
  for (const side of o.from.split("")) for (let k = 0; k < 3; k++) for (let i = 0; i < Math.round(1 + o.much * 3); i++) { const s = side === "l" ? 1 : -1, x = s > 0 ? -0.05 * w : 1.05 * w, y = h * (-0.06 + 0.3 * o.much * r()), a = s > 0 ? 0.15 + r() * 0.75 : Math.PI - 0.15 - r() * 0.75; yield* twig(x, y, a, w * (0.4 + 0.45 * o.much) * (0.8 + r() * 0.5), 1, k); }
  // the bush in flower: heaps of small bracts, dark between them
  if (o.bloom) { const X = o.bloom.at * w, C = o.bloom.c; for (let i = 0; i < 620; i++) { if (i % 80 === 79) yield; const t = r(), a = r() * 6.28, q = Math.sqrt(r()), hang = r() < 0.2 ? 1.5 : 1, x = X + Math.cos(a) * q * w * 0.26 * hang, y = h * (0.99 - 0.3 * t) + Math.sin(a) * q * h * 0.13; if (i % 3 === 0) leaf(x, y, L * 0.8, r() * 6.28, i < 260 ? 0 : 1); else { g.fillStyle = C[Math.floor(r() * C.length)]; g.globalAlpha = 0.95; g.beginPath(); const b = L * (0.18 + r() * 0.2); g.ellipse(x, y, b, b * 0.62, r() * 3, 0, 7); g.fill(); g.globalAlpha = 1; } } }
};
/** What one sees of the tree through the window `h` of the wall `side`. `bright`: how light it is out there (against the street's picture; 1 suits most rooms). */
export function bough(R: RoomSet, side: Side, h: Hole, o: { seed?: number; from?: "l" | "r" | "lr"; much?: number; bright?: number; bloom?: { at: number; c: string[] } } = {}) {
  const b = o.bright ?? 1, pic = R.pic(h.w, h.h, branches({ seed: o.seed ?? 1, from: o.from ?? "r", much: o.much ?? 0.5, bloom: o.bloom }), 230), /* (the lens takes the yellow out of leaves with the sun behind them) */ T: RGB = [b, b * 0.93, b], y1 = h.y + h.h - (h.arch ?? 0), n = 16;
  const at = (x: number, y: number): [number, number] => [pic[0] + ((x - h.x) / h.w) * (pic[2] - pic[0]), pic[1] + ((y - h.y) / h.h) * (pic[3] - pic[1])];
  R.wall(side, (k) => { const z = PANE + 0.005, q = { tint: T, lm: 0.3, noCast: true }; k.rect("pic-lit", [h.x, h.y, z], [h.w, 0, 0], [0, y1 - h.y, 0], { ...q, pic: [pic[0], pic[1], pic[2], at(0, y1)[1]] });
    // (the round top in upright strips, each as high as the arch is at its narrower side)
    if (h.arch) for (let i = 0; i < n; i++) { const a = h.x + (h.w * i) / n, c = h.x + (h.w * (i + 1)) / n, u = Math.max(Math.abs((a - h.x) / h.w - 0.5), Math.abs((c - h.x) / h.w - 0.5)) * 2, top = y1 + h.arch * Math.sqrt(Math.max(0, 1 - u * u)); if (top - y1 < 0.01) continue; const A = at(a, y1), B = at(c, top); k.rect("pic-lit", [a, y1, z], [c - a, 0, 0], [0, top - y1, 0], { ...q, pic: [A[0], A[1], B[0], B[1]] }); } });
}
/** The tree's leaves in the sun's way, `out` metres before the wall: one sheet as large as the opening and what the sun needs round it, full of gaps of all sizes. `open`: how much gets through (0 to 1). */
export const leafShade = (...a: Parameters<typeof leaves>) => atOnce(leaves(...a));
/** (with pauses: `yield* leaves(…)` in a room's `*build`; it has hundreds of gaps, and cutting them out takes a tenth of a second here) */
export function* leaves(R: RoomSet, side: Side, h: Hole, o: { seed?: number; out?: number; open?: number; low?: number; /** how large the gaps are (1: up to a hand; 0.5 for a finer tree) */ gaps?: number; /** a tall tree further off: each spot is the sun's own round picture, not the gap's */ far?: boolean } = {}): Generator<void, void> {
  const r = rng((o.seed ?? 1) * 131 + 7), out = o.out ?? 0.9, M = out * 1.6 + 0.3, x0 = h.x - M, y0 = h.y + (o.low ?? 0), W = h.w + 2 * M, H = h.h - (o.low ?? 0) + M * 1.3, holes: [number, number][][] = [], N = Math.round(260 * (o.open ?? 0.5) * W * H * 0.32);
  // A cell spans the largest pair of radii plus clearance. Only neighbours can overlap.
  const cell = 0.46 * (o.gaps ?? 1) + 0.007, stride = Math.ceil(W / cell) + 2, put: [number, number, number][][] = [];
  function fits(x: number, y: number, e: number) {
    const i = (1 + Math.floor(y / cell)) * stride + 1 + Math.floor(x / cell);
    for (let row = -1; row <= 1; row++) for (let col = -1; col <= 1; col++) {
      const near = put[i + row * stride + col];
      if (near) for (const q of near) if (Math.hypot(q[0] - x, q[1] - y) < q[2] + e + 0.006) return false;
    }
    (put[i] ??= []).push([x, y, e]); return true;
  }
  for (let m = 0; m < N; m++) { if (m % 400 === 0) yield; const e = (o.gaps ?? 1) * (m < N * 0.07 ? 0.1 + r() * 0.13 : m < N * 0.3 ? 0.045 + r() * 0.06 : 0.018 + r() * 0.03), cx = e + r() * (W - 2 * e), cy = e + r() * (H - 2 * e); if (!fits(cx, cy, e)) continue;
    const c = e > 0.1 ? 14 : e > 0.045 ? 9 : 6, t0 = r() * 6, sx = 0.7 + r() * 0.3; holes.push(Array.from({ length: c }, (_, j): [number, number] => { const a = -(j / c) * 6.283 + t0, l = e * (o.far ? 0.82 + 0.18 * r() : j % 2 ? 0.5 + 0.35 * r() : 0.8 + 0.2 * r()); return [cx + Math.cos(a) * l * sx, cy + Math.sin(a) * l]; })); }
  yield; R.wall(side, (k) => k.poly("hood", [x0, y0, -0.32 - out], [1, 0, 0], [0, 1, 0], [[0, 0], [W, 0], [W, H], [0, H]], holes, { tint: [0.3, 0.3, 0.3], lm: 0.05, part: "tree" })); yield;
}
