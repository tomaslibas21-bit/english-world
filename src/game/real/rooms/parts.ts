// What every room has: floor, walls with their openings, ceiling, windows, the way in, skirting, curtains, lamps, fans.
import { type Kit, type PieceOpts, type RGB, type V3, rng } from "../kit";
import { board, rod, soft } from "./shapes";
import { hex, mul, type Hole, type RoomSet, type Side } from "./set";

type P2 = [number, number];
const EPS = 1e-4, IRON = hex("#1c1d1f");
/** The outline of an opening between two heights. */
function outline(h: Hole, y0: number, y1: number): P2[] { const a = h.x, b = h.x + h.w, lo = Math.max(h.y, y0), hi = Math.min(h.y + h.h, y1); if (!h.arch || hi < h.y + h.h - EPS) return [[a, lo], [b, lo], [b, hi], [a, hi]]; const s = h.y + h.h - h.arch, n = 14, o: P2[] = [[a, lo], [b, lo]]; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI; o.push([(a + b) / 2 + Math.cos(t) * (h.w / 2), s + Math.sin(t) * h.arch]); } return o; }
/** A strip of wall from one height to another round its openings. */
export function strip(k: Kit, mat: string, len: number, y0: number, y1: number, holes: Hole[], o: PieceOpts = {}) {
  const cut = holes.filter((h) => h.y < y1 - EPS && h.y + h.h > y0 + EPS).sort((a, b) => a.x - b.x), through = cut.filter((h) => h.y <= y0 + EPS && h.y + h.h >= y1 - EPS), ends = [0, ...through.flatMap((h) => [h.x, h.x + h.w]), len];
  for (let i = 0; i < ends.length; i += 2) { const a = ends[i], b = ends[i + 1]; if (b - a < 0.005) continue; const mine = cut.filter((h) => !through.includes(h) && h.x >= a - EPS && h.x + h.w <= b + EPS), low = mine.filter((h) => h.y <= y0 + EPS), high = mine.filter((h) => !low.includes(h) && h.y + h.h >= y1 - EPS), P: P2[] = [[a, y0]];
    for (const h of low) { const q = outline(h, y0, y1); P.push(q[0], ...q.slice(2).reverse(), q[1]); } P.push([b, y0], [b, y1]); for (const h of high.slice().reverse()) { const q = outline(h, y0, y1); P.push(q[2], q[1], q[0], q[3]); } P.push([a, y1]);
    k.poly(mat, [0, 0, 0], [1, 0, 0], [0, 1, 0], P, mine.filter((h) => !low.includes(h) && !high.includes(h)).map((h) => outline(h, y0, y1)), o); }
}
export interface WallLook { mat?: string; tint: RGB; lm?: number; /** a lower band: height, colour, and its surface */ dado?: { h: number; tint?: RGB; mat?: string; lm?: number; rail?: RGB }; skirt?: { h: number; tint?: RGB; mat?: string } | null; crown?: RGB | null }
/** How thick the walls are; the glass sits near their outside. */
export const THICK = 0.32, PANE = -0.25;
/** A wall with its openings, their reveals, skirting, lower band and crown. */
export function wall(R: RoomSet, side: Side, holes: Hole[], L: WallLook) {
  R.wall(side, (k, len) => {
    const H = R.h, lm = L.lm ?? 13, D = L.dado, dh = D?.h ?? 0; if (D) strip(k, D.mat ?? L.mat ?? "plaster", len, 0, dh, holes, { tint: D.tint ?? [1, 1, 1], lm: D.lm ?? lm }); strip(k, L.mat ?? "plaster", len, dh, H, holes, { tint: L.tint, lm });
    if (D?.rail) line(k, len, dh, holes, [[0, -0.035], [0.022, -0.03], [0.03, 0], [0.022, 0.03], [0, 0.035]], "lacquer", D.rail); const S = L.skirt === undefined ? { h: 0.11 } : L.skirt; if (S) line(k, len, 0, holes, [[0.016, 0], [0.016, S.h - 0.012], [0.006, S.h], [0, S.h]], S.mat ?? "lacquer", S.tint ?? mul(L.tint, 0.8)); if (L.crown) k.extrude("plaster", [0, H, 0], [len, H, 0], [[0, -0.16], [0.03, -0.15], [0.035, -0.10], [0.085, -0.045], [0.11, -0.04], [0.11, 0]], { tint: L.crown, lm: 5 });
    for (const h of holes) reveal(k, h, L.tint, lm);
    // (the outside of the wall, a little larger than the room: nobody sees it, but no light gets round the corners)
    k.at(-0.5, 0, -THICK, 0, () => strip(k, "hood", len + 1, -0.3, H + 0.5, holes.filter((h) => !h.blind).map((h) => ({ ...h, x: h.x + 0.5 })), { tint: [0.3, 0.3, 0.3], lm: 0.05 }));
  });
}
/** A moulding along a wall that stops at the openings it meets. */
export function line(k: Kit, len: number, y: number, holes: Hole[], prof: P2[], mat: string, tint: RGB, lm = 6) { const lo = y + Math.min(...prof.map((p) => p[1])), hi = y + Math.max(...prof.map((p) => p[1])), stop = holes.filter((h) => h.y < hi - 0.01 && h.y + h.h > lo + 0.01).sort((a, b) => a.x - b.x); let x = 0; for (const h of [...stop, { x: len, w: 0 }]) { if (h.x - x > 0.02) k.extrude(mat, [x, y, 0], [h.x, y, 0], prof, { tint, lm }); x = h.x + h.w; } }
/** The sides of an opening through the wall. */
function reveal(k: Kit, h: Hole, tint: RGB, lm: number) {
  const a = h.x, b = h.x + h.w, y0 = h.y, y1 = h.y + h.h - (h.arch ?? 0), T = -(h.blind ?? THICK), o = { tint, lm: lm * 1.2 }; if (h.blind) k.poly("plaster", [0, 0, T], [1, 0, 0], [0, 1, 0], outline(h, 0, 99), [], o); k.rect("plaster", [a, y0, 0], [0, 0, T], [0, y1 - y0, 0], o); k.rect("plaster", [b, y0, T], [0, 0, -T], [0, y1 - y0, 0], o); if (y0 > 0.02) k.rect("plaster", [a, y0, 0], [h.w, 0, 0], [0, 0, T], o);
  if (!h.arch) k.rect("plaster", [a, y1, T], [h.w, 0, 0], [0, 0, -T], o); else { const n = 14, P = Array.from({ length: n + 1 }, (_, i): P2 => { const t = (i / n) * Math.PI; return [(a + b) / 2 - Math.cos(t) * (h.w / 2), y1 + Math.sin(t) * h.arch!]; }); k.grid("plaster", [P.map(([x, y]): V3 => [x, y, T]), P.map(([x, y]): V3 => [x, y, 0])], o); }
}
export interface WindowLook { frame: RGB; /** panes across and up */ panes?: [number, number]; mat?: string; /** a board to put things on, its depth into the room */ sill?: number; sillMat?: string; sillTint?: RGB; bars?: boolean; /** wooden shutters folded back against the wall */ shutters?: RGB; /** slats in front of the glass that let the sun through in stripes */ louvres?: RGB; plain?: boolean }
/** A window in an opening: frame, bars, glass with the street behind it. */
export function windowIn(R: RoomSet, side: Side, h: Hole, L: WindowLook) {
  R.wall(side, (k) => {
    const { x, y, w, h: H } = h, z = PANE, mat = L.mat ?? "lacquer", [nx, ny] = L.panes ?? [2, 2], f = 0.055, o = { tint: L.frame, lm: 9 }; const top = H - (h.arch ?? 0);
    k.poly(`view-${side}`, [0, 0, z], [1, 0, 0], [0, 1, 0], outline(h, 0, 99), [], { noCast: true, lm: 0.5 }); R.glass.push({ side, p: k.place([x, y, z]).p, u: [w, 0, 0], v: [0, H, 0] });
    if (!L.plain) { for (const X of [x, x + w - f]) k.box(mat, X + f / 2, y, z + 0.03, f, top, 0.075, { ...o, skip: "", bevel: 0.006 }); k.box(mat, x + w / 2, y, z + 0.03, w, f, 0.075, { ...o, skip: "", bevel: 0.006 }); if (h.arch) board(k, mat, Array.from({ length: 15 }, (_, i): V3 => { const t = (i / 14) * Math.PI; return [x + w / 2 - Math.cos(t) * (w / 2 - f / 2), y + top + Math.sin(t) * (h.arch! - f / 2), z + 0.03]; }), [0, 0, 1], 0.075, f, o); else k.box(mat, x + w / 2, y + H - f, z + 0.03, w, f, 0.075, { ...o, skip: "", bevel: 0.006 });
      for (let i = 1; i < nx; i++) k.box(mat, x + (w * i) / nx, y + f, z + 0.03, nx === 2 ? 0.05 : 0.032, (h.arch && nx === 2 ? H : top) - f * 1.2, 0.05, { ...o, skip: "tb", bevel: 0.005 }); for (let j = 1; j < ny + (h.arch ? 1 : 0); j++) k.box(mat, x + w / 2, y + (top * j) / ny - 0.014, z + 0.028, w - f * 2, 0.028, 0.042, { ...o, skip: "ew", bevel: 0.005 }); }
    if (L.sill) { const s = L.sill; k.box(L.sillMat ?? "oak", x + w / 2, y - 0.035, (z + s) / 2 + 0.03, w + 0.14, 0.04, s - z, { tint: L.sillTint ?? [0.5, 0.33, 0.2], lm: 18, bevel: 0.008, skip: "" }); }
    if (L.bars) for (let i = 1; i < Math.round(w / 0.14); i++) k.tube("steel", [[x + i * 0.14, y, z - 0.03], [x + i * 0.14, y + top, z - 0.03]], 0.008, 5, { tint: IRON, lm: 1, pc: true });
    if (L.louvres) for (const [a, b] of w > 1.5 ? [[x, w / 2], [x + w / 2, w / 2]] : [[x, w]]) { const m = 0.05; for (const X of [a + m / 2, a + b - m / 2]) k.box("lacquer", X, y, z + 0.1, m, top, 0.035, { tint: L.louvres, lm: 6, skip: "" }); for (const Y of [y, y + top / 2 - m / 2, y + top - m]) k.box("lacquer", a + b / 2, Y, z + 0.1, b, m, 0.035, { tint: L.louvres, lm: 6, skip: "" }); for (let Y = y + 0.08; Y < y + top - 0.06; Y += 0.062) if (Math.abs(Y - y - top / 2) > 0.05) k.grid("lacquer", [[[a + m, Y, z + 0.118], [a + b - m, Y, z + 0.118]], [[a + m, Y + 0.044, z + 0.082], [a + b - m, Y + 0.044, z + 0.082]]], { tint: L.louvres, lm: 5 }); }
    if (L.shutters) for (const s of [-1, 1]) { const sw = Math.min(w / 2, 0.62), X = s < 0 ? x - sw / 2 - 0.03 : x + w + sw / 2 + 0.03; k.box("lacquer", X, y, 0.03, sw, top, 0.034, { tint: L.shutters, lm: 12, bevel: 0.005, skip: "n" }); for (const [a, b] of [[0.08, 0.46], [0.54, 0.92]]) { k.box("lacquer", X, y + top * a, 0.05, sw - 0.13, top * (b - a), 0.014, { tint: mul(L.shutters, 0.92), lm: 8, bevel: 0.006, skip: "n" }); } }
  });
}
/** The way in from the street: an open double door whose leaves stand against the wall inside. */
export function entrance(R: RoomSet, o: { w?: number; h?: number; frame: RGB; leaf: RGB; glazed?: boolean; mat?: RGB | null }): Hole {
  const w = o.w ?? 2.2, h = o.h ?? 2.5, hole: Hole = { x: R.w / 2 - w / 2, y: 0, w, h }, lw = w / 2 - 0.02;
  R.wall("front", (k) => { const { x } = hole; k.rect("view-front", [x, 0, -THICK], [w, 0, 0], [0, h, 0], { noCast: true, lm: 0.5 }); R.glass.push({ side: "front", p: k.place([x, 0, -THICK]).p, u: [w, 0, 0], v: [0, h, 0] });
    k.rect("stone", [x, 0.004, 0.02], [w, 0, 0], [0, 0, -THICK - 0.02], { lm: 16, noCast: true }); for (const X of [x + 0.03, x + w - 0.03]) k.box("lacquer", X, 0, -0.1, 0.06, h, 0.16, { tint: o.frame, lm: 8, bevel: 0.008, skip: "b" }); k.box("lacquer", x + w / 2, h - 0.06, -0.1, w, 0.06, 0.16, { tint: o.frame, lm: 8, bevel: 0.008, skip: "" });
    for (const X of [x - 0.05, x + w + 0.05]) k.box("lacquer", X, 0, 0.012, 0.1, h + 0.1, 0.024, { tint: o.frame, lm: 8, bevel: 0.006, skip: "bn" }); k.box("lacquer", x + w / 2, h, 0.012, w + 0.2, 0.1, 0.024, { tint: o.frame, lm: 8, bevel: 0.006, skip: "n" });
    for (const s of [-1, 1]) k.at(s < 0 ? x - 0.11 : x + w + 0.11, 0.012, 0.06, s < 0 ? Math.PI + 0.10 : -0.10, () => leaf(k, lw, h - 0.09, o.leaf, o.glazed ?? true)); });
  if (o.mat !== null) { const t = o.mat ?? hex("#7a3b2a"); R.k.box("wool", 0, 0.001, R.d / 2 - 0.55, 1.7, 0.016, 0.85, { tint: t, lm: 14, bevel: 0.006 }); }
  return hole;
}
/** One door leaf, from its hinge along +x: panels below, glass above (or panels all the way). */
export function leaf(k: Kit, w: number, h: number, tint: RGB, glazed: boolean, o: { mat?: string; handle?: RGB } = {}) {
  const mat = o.mat ?? "lacquer", t = 0.042, s = 0.11, q = { tint, lm: 12 }, mid = glazed ? h * 0.36 : h * 0.46; for (const X of [s / 2, w - s / 2]) k.box(mat, X, 0, 0, s, h, t, { ...q, bevel: 0.004, skip: "" }); for (const [Y, a] of [[0, 0.2], [mid, s], [h - s, s]]) k.box(mat, w / 2, Y, 0, w - 2 * s, a, t, { ...q, skip: "ew" });
  const panel = (y0: number, y1: number) => { k.box(mat, w / 2, y0, 0, w - 2 * s, y1 - y0, 0.014, { ...q, tint: mul(tint, 0.9), skip: "ewtb" }); for (const f of [1, -1]) k.box(mat, w / 2, y0 + 0.05, f * 0.009, w - 2 * s - 0.1, y1 - y0 - 0.1, 0.014, { ...q, bevel: 0.007, skip: f > 0 ? "n" : "s" }); }; panel(0.2, mid);
  if (glazed) { k.rect("pane", [s, mid + s, 0], [w - 2 * s, 0, 0], [0, h - mid - 2 * s, 0], { noCast: true, lm: 0.5 }); for (const Y of [1, 2].map((i) => mid + s + ((h - mid - 2 * s) * i) / 3)) k.box(mat, w / 2, Y - 0.012, 0, w - 2 * s, 0.024, 0.03, { ...q, lm: 6, skip: "ew" }); k.box(mat, w / 2, mid + s, 0, 0.024, h - mid - 2 * s, 0.03, { ...q, lm: 6, skip: "tb" }); } else panel(mid + s, h - s);
  for (const f of [1, -1]) { k.box("brass", w - s / 2, 0.92, f * (t / 2 + 0.004), 0.045, 0.2, 0.008, { tint: o.handle ?? [0.75, 0.55, 0.28], lm: 5, bevel: 0.003, skip: f > 0 ? "n" : "s" }); rod(k, "brass", [[w - s / 2, 1.04, f * (t / 2 + 0.005)], [w - s / 2, 1.04, f * (t / 2 + 0.05)], [w - s / 2 - 0.11, 1.04, f * (t / 2 + 0.052)]], 0.009, { tint: o.handle ?? [0.75, 0.55, 0.28], lm: 3, steps: 3 }); }
}
/** A closed door in a wall, with its frame; `x` its middle along the wall. */
export function door(R: RoomSet, side: Side, x: number, w: number, h: number, tint: RGB, frame: RGB, o: { glazed?: boolean; mat?: string } = {}) { R.wall(side, (k) => { for (const s of [-1, 1]) k.box("lacquer", x + s * (w / 2 + 0.05), 0, 0.02, 0.1, h + 0.1, 0.05, { tint: frame, lm: 8, bevel: 0.006, skip: "bn" }); k.box("lacquer", x, h, 0.02, w, 0.1, 0.05, { tint: frame, lm: 8, bevel: 0.006, skip: "nb" }); k.at(x - w / 2, 0.006, 0.012, 0, () => leaf(k, w, h - 0.008, tint, o.glazed ?? false, { mat: o.mat })); k.box("rubber", x, 0, 0.005, w, 0.008, 0.03, { tint: [0.03, 0.03, 0.03], lm: 1, skip: "nb" }); }); }
/** The floor in one piece. */
export function floor(R: RoomSet, mat: string, o: PieceOpts = {}) { R.k.rect(mat, [-R.w / 2, 0, R.d / 2], [R.w, 0, 0], [0, 0, -R.d], { lm: 24, noCast: true, ...o }); }
/** The ceiling: plaster between wooden beams (`beams`: how far apart, running from front to back or across), or plain. */
export function ceiling(R: RoomSet, o: { tint?: RGB; mat?: string; lm?: number; beams?: { gap: number; w?: number; h?: number; tint?: RGB; across?: boolean; mat?: string } } = {}) {
  const { k, w, d, h } = R, r = rng(5); k.rect(o.mat ?? "plaster", [-w / 2, h, -d / 2], [w, 0, 0], [0, 0, d], { tint: o.tint ?? [0.95, 0.92, 0.86], lm: o.lm ?? 9 }); k.rect("hood", [-w / 2 - 0.5, h + 0.3, -d / 2 - 0.5], [w + 1, 0, 0], [0, 0, d + 1], { tint: [0.3, 0.3, 0.3], lm: 0.05 }); const B = o.beams; if (!B) return; const [L, W] = B.across ? [d, w] : [w, d], bw = B.w ?? 0.16, bh = B.h ?? 0.2, n = Math.round(L / B.gap);
  for (let i = 0; i < n; i++) { const a = -L / 2 + (L * (i + 0.5)) / n, t = mul(B.tint ?? [0.36, 0.22, 0.13], 0.85 + r() * 0.3); k.at(0, 0, 0, B.across ? Math.PI / 2 : 0, () => { const p = B.across ? -a : a; k.with({ tint: t, off: [r() * 9, r() * 9] }, () => { k.rect(B.mat ?? "oak", [p - bw / 2, h - bh, -W / 2], [bw, 0, 0], [0, 0, W], { lm: 9, rot: true }); k.rect(B.mat ?? "oak", [p - bw / 2, h - bh, -W / 2], [0, 0, W], [0, bh, 0], { lm: 12 }); k.rect(B.mat ?? "oak", [p + bw / 2, h - bh, W / 2], [0, 0, -W], [0, bh, 0], { lm: 12 }); }); }); }
}
/** Curtains on a rod: gathered cloth, drawn aside. `x0`, `x1` along the wall, from `y1` down to `y0`. */
export function curtain(R: RoomSet, side: Side, x0: number, x1: number, y0: number, y1: number, tint: RGB, o: { mat?: string; folds?: number; out?: number } = {}) { R.wall(side, (k) => { const n = Math.max(4, o.folds ?? Math.round((x1 - x0) / 0.09)), z = o.out ?? 0.1, r = rng(Math.round(x0 * 50) + 3), F = Array.from({ length: n * 4 + 1 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / (n * 4), z: z + Math.sin((i / 4) * Math.PI * 2) * (0.028 + r() * 0.012) })), rows = [0, 0.3, 0.7, 1].map((t) => F.map((f): V3 => [f.x + Math.sin(t * 2 + f.x * 9) * 0.012, y0 + (y1 - y0) * t, z + (f.z - z) * (1.25 - t * 0.5)])); k.grid(o.mat ?? "linen", rows, { tint, lm: 8 }); }); }
export const curtainRod = (R: RoomSet, side: Side, x0: number, x1: number, y: number, z = 0.1, tint: RGB = IRON) => R.wall(side, (k) => { k.tube("steel", [[x0, y, z], [x1, y, z]], 0.012, 8, { tint, lm: 2 }); for (const x of [x0, x1]) { soft(k, "steel", x, y - 0.022, z, 0.045, 0.045, 0.045, { tint, lm: 2, e: 1, seg: 10, rows: 6 }); k.tube("steel", [[x + (x === x0 ? 0.08 : -0.08), y, 0], [x + (x === x0 ? 0.08 : -0.08), y, z]], 0.008, 6, { tint, lm: 1 }); } });

// ---------------------------------------------------------------------------------------------- lamps and fans
const WARM: RGB = [6.5, 4.4, 2.3];
/** A lamp on a cord: `kind` woven palm, enamel, glass globe or clay; its light goes to the room (power as set.ts Lamp). */
export function pendant(R: RoomSet, x: number, y: number, z: number, kind: "woven" | "enamel" | "globe" | "clay" | "bell" | "disc" | "drum" = "woven", o: { size?: number; tint?: RGB; power?: number; color?: RGB } = {}) {
  const k = R.k, s = o.size ?? 1, H = R.h; k.lathe("lacquer", x, H - 0.03, z, [[0, 0.0], [0.05, 0.002], [0.055, 0.02], [0.055, 0.03]], 12, { tint: IRON, lm: 3 }); k.tube("rubber", [[x, H - 0.02, z], [x, y + 0.2 * s, z]], 0.0035, 5, { tint: IRON, lm: 1 });
  if (kind === "woven") { const P: P2[] = [[0.27, 0], [0.275, 0.012], [0.25, 0.09], [0.2, 0.17], [0.12, 0.235], [0.045, 0.26]]; k.lathe("tule", x, y, z, P.map(([a, b]): P2 => [a * s, b * s]), 28, { tint: o.tint ?? [1, 0.95, 0.85], lm: 14, rot: true }); k.lathe("tule", x, y, z, P.slice().reverse().map(([a, b]): P2 => [(a - 0.006) * s, (b - 0.004) * s]), 28, { tint: [1.0, 0.86, 0.62], lm: 9, rot: true }); }
  else if (kind === "bell" || kind === "disc" || kind === "drum") { const P: P2[] = kind === "bell" ? [[0.25, 0], [0.255, 0.01], [0.235, 0.12], [0.2, 0.26], [0.13, 0.4], [0.06, 0.48], [0.03, 0.5]] : kind === "disc" ? [[0.42, 0], [0.425, 0.01], [0.36, 0.045], [0.22, 0.085], [0.08, 0.12], [0.03, 0.13]] : [[0.24, 0], [0.245, 0.01], [0.245, 0.24], [0.2, 0.29], [0.06, 0.32], [0.03, 0.325]]; k.lathe("tule", x, y, z, P.map(([a, b]): P2 => [a * s, b * s]), 34, { tint: o.tint ?? [1, 0.95, 0.85], lm: 13, rot: true }); k.lathe("tule", x, y, z, P.slice().reverse().map(([a, b]): P2 => [(a - 0.007) * s, (b - 0.005) * s]), 34, { tint: [1.0, 0.86, 0.62], lm: 8, rot: true }); for (const [r0, y0] of kind === "disc" ? [[0.425, 0.005]] : [[P[1][0], 0.006], [P[2][0], P[2][1]]]) k.grid("oak", [0, 1, 2, 3, 4, 5, 6].map((j) => { const b = (j / 6) * Math.PI * 2; return Array.from({ length: 35 }, (_, i): V3 => { const a = (i / 34) * Math.PI * 2, R1 = (r0 + Math.cos(b) * 0.007) * s; return [x + Math.cos(a) * R1, y + (y0 + Math.sin(b) * 0.007) * s, z + Math.sin(a) * R1]; }); }), { tint: [0.62, 0.4, 0.22], lm: 5, flip: true }); }
  else if (kind === "enamel") { const P: P2[] = [[0.19, 0], [0.194, 0.006], [0.165, 0.055], [0.1, 0.115], [0.05, 0.145], [0.045, 0.2]]; k.lathe("lacquer", x, y, z, P.map(([a, b]): P2 => [a * s, b * s]), 28, { tint: o.tint ?? hex("#1f5f5b"), lm: 12 }); k.lathe("lacquer", x, y, z, P.slice(0, 5).reverse().map(([a, b]): P2 => [(a - 0.004) * s, (b - 0.002) * s]), 28, { tint: [0.95, 0.93, 0.88], lm: 9 }); }
  else if (kind === "clay") { const P: P2[] = [[0.17, 0], [0.175, 0.01], [0.16, 0.12], [0.11, 0.2], [0.05, 0.24], [0.04, 0.27]]; k.lathe("clay", x, y, z, P.map(([a, b]): P2 => [a * s, b * s]), 24, { tint: o.tint ?? hex("#b5623c"), lm: 12 }); k.lathe("clay", x, y, z, P.slice(0, 5).reverse().map(([a, b]): P2 => [(a - 0.008) * s, (b - 0.004) * s]), 24, { tint: [0.95, 0.85, 0.7], lm: 8 }); }
  if (kind === "globe") { soft(k, "glow", x, y, z, 0.26 * s, 0.26 * s, 0.26 * s, { tint: [3.4, 2.7, 1.8], lm: 1, e: 1, seg: 24, rows: 14, noCast: true }); k.lathe("brass", x, y + 0.24 * s, z, [[0.05, 0], [0.05, 0.05], [0.02, 0.07]], 12, { tint: [0.8, 0.6, 0.3], lm: 3 }); } else { soft(k, "glow", x, y + 0.045 * s, z, 0.07, 0.09, 0.07, { tint: WARM, lm: 1, e: 1, seg: 14, rows: 8, noCast: true }); k.lathe("brass", x, y + 0.12 * s, z, [[0.018, 0], [0.02, 0.05]], 10, { tint: [0.5, 0.4, 0.25], lm: 2 }); }
  R.lamp([x, kind === "globe" ? y + 0.13 * s : y + 0.03 * s, z], o.power ?? 14, o.color, kind === "globe" ? 0.13 * s : 0.06);
}
/** A ceiling fan with wooden blades; they turn (`R.moves`). */
export function fan(R: RoomSet, x: number, z: number, o: { drop?: number; blades?: RGB; lit?: boolean } = {}) {
  const k = R.k, y = R.h - (o.drop ?? 0.75), t = o.blades ?? [0.33, 0.2, 0.12]; k.lathe("lacquer", x, R.h - 0.05, z, [[0, 0], [0.07, 0.004], [0.07, 0.05]], 14, { tint: IRON, lm: 3 }); k.tube("lacquer", [[x, R.h - 0.04, z], [x, y + 0.08, z]], 0.012, 8, { tint: IRON, lm: 2 }); k.lathe("lacquer", x, y - 0.06, z, [[0, 0], [0.05, 0.004], [0.1, 0.03], [0.115, 0.07], [0.1, 0.12], [0.04, 0.15]], 20, { tint: IRON, lm: 5 });
  R.fans.push({ x, y, z, tint: t });
}
