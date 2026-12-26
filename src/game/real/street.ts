// The taxi street in the realistic look: the east end of the main street by the airport, on the town's own plan
// (world/layout.ts: x = east, z = south, metres). What stands still is built here from kit.ts's patches; plants, taxis
// and people are in their own files.
import { Kit, rng, type RGB, type V3 } from "./kit";
import { bars, dripNose, shutterLeaf, shutterTurns } from "./town/fittings";
import { ironPost } from "./town/parts";
import { wall as yearsOn } from "./town/patina";
import { shag, slope } from "./town/thatch";
import { PANES } from "./town/lists";
export { PANES } from "./town/lists";

export const hex = (h: string): RGB => { const n = parseInt(h.slice(1), 16), f = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return [f(n >> 16), f((n >> 8) & 255), f(n & 255)]; };
export const mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
export const COLORS = { cream: hex("#f3e3c4"), red: hex("#b5482f"), teal: hex("#1f5257"), white: hex("#f4efe4"), iron: hex("#1c1f20"), green: hex("#1c7a55"), clay: hex("#c96a3f"), wood: hex("#a4703f"), darkwood: hex("#6b4526"), yellow: hex("#e8b62c") };

export interface Hole { x: number; y: number; w: number; h: number; arch?: number; kind?: "glass" | "shop" | "door" | "open" | "shutter" | "arcade" | "grille"; frame?: RGB; sill?: boolean; surround?: RGB; balcony?: boolean; mull?: [number, number] }
/** A wall (its foot along the local x axis, facing +z) with openings set into it: reveals, frames, glass, shutters. */
export function facade(k: Kit, W: number, H: number, holes: Hole[], tint: RGB, o: { lm?: number; depth?: number; mat?: string; plinth?: [number, RGB]; back?: number; /** the house goes on round the corner at both ends: its edges are rounded by so much */ round?: number } = {}) {
  const lm = o.lm ?? 6, D = o.depth ?? 0.2, R = o.round ?? 0, E = 0.013, ring = (h: Hole): [number, number][] => {
    const a = h.x - h.w / 2, b = h.x + h.w / 2, t = h.y + h.h;
    if (!h.arch) return [[a, h.y], [b, h.y], [b, t], [a, t]];
    const n = 10, s = t - h.arch, p: [number, number][] = [[a, h.y], [b, h.y]];
    for (let i = 0; i <= n; i++) { const q = (i / n) * Math.PI; p.push([h.x + Math.cos(q) * h.w / 2, s + Math.sin(q) * h.arch]); }
    return p;
  };
  // (no edge of plaster is a knife: an opening without a moulding is cut a little larger at the wall's face, and a narrow slope leads into it; a house's corner is a quarter round)
  const big = (h: Hole): Hole => (h.surround ? h : { ...h, y: h.y > 0.05 ? h.y - E : h.y, w: h.w + 2 * E, h: h.h + E * (h.y > 0.05 ? 2 : 1), arch: h.arch ? h.arch + E : h.arch });
  const corner = (from: number, to: number, mat: string, c: RGB, z: number) => { if (!R) return; const at = (y: number): V3[] => [0, 1, 2, 3, 4].map((i): V3 => { const a = (i / 4) * (Math.PI / 2); return [W + z - R + Math.sin(a) * R, y, z - R + Math.cos(a) * R]; }); k.grid(mat, [at(from), at(to)], { tint: c, lm: 3, off: [W, from] }); };
  const low = o.plinth?.[0] ?? 0, up = holes.filter((h) => h.y + h.h > low + 0.01);
  // the plinth is its own strip, a little proud of the wall
  // (it reaches past the house's corners by as much, so that two sides' strips meet; the light bake's sizes stay as if it did not)
  const cut = (from: number, to: number, mat: string, c: RGB, z: number) => {
    const size = (to: number) => { k.pieces[k.pieces.length - 1].w = to - Math.max(0, out[out.length - 1][0]); }, hs = holes.filter((h) => h.y < to - 0.01 && h.y + h.h > from + 0.01), out: [number, number][] = [[R - z, from]];
    for (const h of [...hs].sort((a, b) => a.x - b.x)) if (h.y <= from + 0.01 && h.y + h.h >= to - 0.01) { k.poly(mat, [0, 0, z], [1, 0, 0], [0, 1, 0], [out[out.length - 1], [h.x - h.w / 2, from], [h.x - h.w / 2, to], [out[out.length - 1][0], to]], [], { tint: c, lm }); size(h.x - h.w / 2); out.push([h.x + h.w / 2, from]); }
    k.poly(mat, [0, 0, z], [1, 0, 0], [0, 1, 0], [out[out.length - 1], [W + z - R, from], [W + z - R, to], [out[out.length - 1][0], to]], [], { tint: c, lm }); size(W); corner(from, to, mat, c, z);
  };
  // the plinth's top edge, left out where a door or an arch goes through it, or where a window's sill lies on it (one piece, so its place in the light map stays)
  const cap = (mat: string, c: RGB) => { const gap: number[][] = []; for (const [a, b] of holes.filter((h) => h.y < low + 0.012 && h.y + h.h > low + 0.01 && (h.y < low - 0.01 || (h.surround && h.sill !== false))).map((h) => { const s = h.y < low - 0.01 ? 0 : 0.25; return [h.x - h.w / 2 - s, h.x + h.w / 2 + s]; }).sort((a, b) => a[0] - b[0])) { const g = gap[gap.length - 1]; if (g && a <= g[1]) g[1] = Math.max(g[1], b); else gap.push([a, b]); } const xs = [-0.05, ...gap.flat(), W + 0.05], row = (z: number) => xs.map((x): V3 => [x, low, z]); k.grid(mat, [row(0.05), row(0)], { tint: c, lm: 3 }); const p = k.pieces[k.pieces.length - 1]; p.w = W; p.idx = p.idx.filter((_, i) => Math.floor(i / 6) % 2 === 0); };
  if (o.plinth) { cut(0, low, o.mat ?? "stucco", o.plinth[1], 0.05); cap(o.mat ?? "stucco", o.plinth[1]); }
  // openings that reach the plinth's top are notches in the wall's foot, the others holes
  const notch = up.filter((h) => h.y <= low + 0.01).sort((a, b) => a.x - b.x), outline: [number, number][] = [[R, low]];
  for (const h of notch) { const r = ring(big(h)); outline.push([r[0][0], low], ...r.slice(2).reverse().map(([a, b]): [number, number] => [a, b]), [r[1][0], low]); }
  outline.push([W - R, low], [W - R, H], [R, H]); corner(low, H, o.mat ?? "stucco", tint, 0);
  k.poly(o.mat ?? "stucco", [0, 0, 0], [1, 0, 0], [0, 1, 0], outline, up.filter((h) => !notch.includes(h)).map((h) => ring(big(h))), { tint, lm });
  for (const h of holes) {
    const r = ring(h), dd = h.kind === "arcade" ? 0.5 : D, closed = [...r.slice(1), r[0]];
    if (h.y > 0.05) closed.push(r[1]);
    { const face = h.surround ? 0.045 : 0, big2 = ring(big(h)), wide2 = [...big2.slice(1), big2[0]]; if (h.y > 0.05) wide2.push(big2[1]); k.grid(o.mat ?? "stucco", [closed.map(([a, b]): V3 => [a, b, -dd]), closed.map(([a, b]): V3 => [a, b, face - (h.surround ? 0.01 : E)])], { tint: mul(h.surround ?? tint, 0.96), lm, flip: true }); if (!h.surround) k.grid(o.mat ?? "stucco", [closed.map(([a, b]): V3 => [a, b, -E]), wide2.map(([a, b]): V3 => [a, b, 0])], { tint, lm: 3, flip: true, noCast: true, fine: true }); }
    if (h.surround) { // Keep the bevel shoulders at 35 mm, with the face 10 mm behind the plinth.
      const S = 0.14, e = 0.01, c = (x: number, y: number, s: number): [number, number] => { const cx = h.x, sy = h.arch ? h.y + h.h - h.arch : h.y + h.h; const dx = x - cx, top = y >= sy - 1e-3; return [x + Math.sign(dx) * s * (top && h.arch ? Math.abs(dx) / (h.w / 2) : 1), y + (top ? s * (h.arch ? Math.max(0.2, (y - sy) / h.arch) : 1) : 0)]; };
      const path = h.y > 0.05 ? closed : r.slice(1).concat([r[0]]), row = (s: number, z: number) => path.map(([a, b]): V3 => { const q = c(a, b, s); return [q[0], q[1], z]; });
      k.grid("stucco", [row(e, 0.04), row(S - e, 0.04)], { tint: h.surround, lm, flip: true }); k.grid("stucco", [row(S, 0.045 - e), row(S, 0)], { tint: h.surround, lm: 3, flip: true });
      for (const [a, b] of [[row(0, 0.045 - e), row(e, 0.04)], [row(S - e, 0.04), row(S, 0.045 - e)]]) k.grid("stucco", [a, b], { tint: h.surround, lm: 1.5, flip: true, noCast: true, fine: true });
      if (h.sill !== false && h.y > 0.3) {
        // Clear the plaster below the window, and the paving too where an arcade has a raised floor.
        const top = h.y + (h.kind === "arcade" ? 0.008 : 0.004);
        k.box("stucco", h.x, top - 0.1, 0.07, h.w + 0.5, 0.1, 0.18, { tint: h.surround, lm: 6, bevel: 0.012, skip: "n" });
        dripNose(k, h.x, top - 0.122, h.w + 0.44, 0.128, h.surround);
      }
    }
    // (where the plinth stops at an opening its end is closed: one saw into the house there)
    if (o.plinth && h.y <= 0.01) for (const q of [-1, 1]) {
      // Keep the front edge flush. Tuck the back of the return into the wall where it would share 48 mm with the arch or door lining.
      const tuck = h.surround ? 0.01 : 0;
      k.rect(o.mat ?? "stucco", [h.x + (q * h.w) / 2 + (q > 0 ? tuck : 0), 0, q < 0 ? 0.05 : -E], [-tuck, 0, q * (0.05 + E)], [0, Math.min(low, h.h), 0], { tint: o.plinth[1], lm: 3, noCast: true, flat: { at: [0, 1], w: 0.05 + E } });
    }
    if (h.kind === "arcade" || h.kind === "open") continue;
    if (h.y < 0.05) k.box("stone", h.x, -0.02, (0.06 - dd) / 2, h.w - 0.004, 0.04, dd + 0.06, { lm: 5, skip: "bn", bevel: 0.008 }); // a threshold
    const z = -dd + 0.02, f = h.frame ?? COLORS.teal, t = 0.07, wide = h.w - 0.02, hi = h.arch ? h.h - h.arch * 0.02 : h.h;
    const pane = () => { const [mx, my] = h.mull ?? (h.kind === "shop" ? [Math.max(1, Math.round(h.w / 1.5)), 2] : [2, 3]); PANES.push({ ...k.place([h.x, h.y, z]), w: h.w, h: h.h, mx, my, top: h.h - (h.arch ?? 0), shop: h.kind === "shop" }); if (h.arch) k.poly("glass", [0, 0, z], [1, 0, 0], [0, 1, 0], r, [], { lm: 0.5 }); else k.rect("glass", [h.x - h.w / 2, h.y, z], [h.w, 0, 0], [0, h.h, 0], { lm: 0.5 }); };
    if (h.kind === "shutter") { // louvred shutters, open as far as somebody pushed them this morning
      const t2 = shutterTurns(k, h.x, h.y, !!h.balcony); ([-1, 1] as const).forEach((s, i) => shutterLeaf(k, h.x + s * (h.w / 2 + 0.004), h.y + 0.004, 0.066, h.w / 2 - 0.002, h.h - 0.008, s, t2[i], f));
      pane();
    } else if (h.kind === "door") {
      k.rect("plain", [h.x - h.w / 2, h.y, z - 0.01], [h.w, 0, 0], [0, h.h, 0], { tint: [0.02, 0.016, 0.012], lm: 0.5, noCast: true }); // (dark, not daylight, between the two leaves)
      for (const s of [-1, 1]) { const cx = h.x + s * h.w / 4; k.box("wood", cx, h.y, z + 0.02, h.w / 2 - 0.015, hi, 0.06, { tint: f, lm: 8, bevel: 0.012, skip: "nb" }); for (const [py, ph] of [[0.25, 0.7], [1.1, 1.0]] as const) k.box("wood", cx, h.y + py, z + 0.06, h.w / 2 - 0.28, ph, 0.04, { tint: mul(f, 1.12), lm: 6, bevel: 0.03, skip: "n" }); }
      continue;
    } else pane();
    // the frame and its bars
    const [mx, my] = h.mull ?? (h.kind === "shop" ? [Math.max(1, Math.round(h.w / 1.5)), 2] : [2, 3]), bar = h.kind === "shop" ? "steel" : "wood", top = h.arch ? h.h - h.arch : h.h;
    for (let i = 0; i <= mx; i++) { const x = h.x - wide / 2 + t / 2 + (i * (wide - t)) / mx; k.box(bar, x, h.y, z + 0.03, t * (i % mx ? 0.7 : 1), i % mx && h.arch ? h.h - 0.05 : top, 0.06, { tint: f, lm: 4, skip: "nb" }); }
    for (let j = 0; j <= my; j++) { const y = h.y + (j * (top - t)) / my; k.box(bar, h.x, y, z + 0.032, wide, t * (j % my ? 0.7 : 1), 0.06, { tint: f, lm: 4, skip: "n" }); }
    if (h.kind === "grille") bars(k, h, (Math.floor(tint[0] * 97 + tint[1] * 57 + tint[2] * 31) % 3) as 0 | 1 | 2, COLORS.iron); // (each house has its own smith)
    if (h.balcony) balcony(k, h.x, h.y - 0.05, h.w + 1.1, 0.62);
  }
}
export function balcony(k: Kit, x: number, y: number, w: number, d: number) {
  k.box("stucco", x, y - 0.14, d / 2, w, 0.14, d, { tint: COLORS.white, lm: 6, bevel: 0.02, skip: "n" });
  for (const s of [-1, 1]) k.grid("stucco", [[[x + s * w * 0.36 - 0.08, y - 0.5, 0.02], [x + s * w * 0.36 + 0.08, y - 0.5, 0.02]], [[x + s * w * 0.36 - 0.08, y - 0.14, d * 0.7], [x + s * w * 0.36 + 0.08, y - 0.14, d * 0.7]]], { tint: COLORS.white, lm: 3, flip: true });
  const n = Math.round(w / 0.13), rail: V3[] = [[x - w / 2 + 0.03, y + 0.95, 0.02], [x - w / 2 + 0.03, y + 0.95, d - 0.03], [x + w / 2 - 0.03, y + 0.95, d - 0.03], [x + w / 2 - 0.03, y + 0.95, 0.02]];
  for (let i = 0; i < 3; i++) { k.tube("steel", [rail[i], rail[i + 1]], 0.02, 6, { tint: COLORS.iron, lm: 3 }); k.tube("steel", [rail[i], rail[i + 1]].map(([a, b, c]): V3 => [a, b - 0.86, c]), 0.014, 5, { tint: COLORS.iron, lm: 2 }); }
  for (let i = 0; i <= n; i++) k.tube("steel", [[x - w / 2 + 0.03 + (i * (w - 0.06)) / n, y + 0.08, d - 0.03], [x - w / 2 + 0.03 + (i * (w - 0.06)) / n, y + 0.95, d - 0.03]], 0.008, 4, { tint: COLORS.iron, lm: 1, fine: true });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.tube("steel", [[x + s * (w / 2 - 0.03), y + 0.08, 0.05 + i * 0.12], [x + s * (w / 2 - 0.03), y + 0.95, 0.05 + i * 0.12]], 0.008, 4, { tint: COLORS.iron, lm: 1, fine: true });
}
/** A moulding along a wall of `W` whose neighbours round both corners carry the same one: its ends are cut slanting, so that the two meet. */
export function moulding(k: Kit, W: number, y: number, prof: [number, number][], c: RGB, lm: number) { for (let i = 0; i < prof.length - 1; i++) k.grid("stucco", [0, 1].map((q) => { const [o, u] = prof[i + q]; return [[-o, y + u, o], [W + o, y + u, o]] as V3[]; }), { tint: c, lm }); }
/** A cornice along the top of a wall: stepped mouldings that throw a shadow line. (`round`: it goes on round the corners.) */
export function cornice(k: Kit, W: number, y: number, c: RGB, s = 1, lm = 4, round = false) { const p: [number, number][] = [[0, -0.42 * s], [0.06 * s, -0.4 * s], [0.06 * s, -0.27 * s], [0.12 * s, -0.22 * s], [0.2 * s, -0.12 * s], [0.24 * s, -0.1 * s], [0.24 * s, 0], [-0.22, 0.02]]; if (round) moulding(k, W, y, p, c, lm); else k.extrude("stucco", [0, y, 0], [W, y, 0], p, { tint: c, lm }); }

/** The barrel tiles of a roof slope: from its low edge (`a` to `b`) up by `rise` over `run` metres, away from the viewer. */
export function tiles(k: Kit, a: V3, len: number, run: number, rise: number, o: { lm?: number; per?: number } = {}) {
  const per = o.per ?? 0.21, n = Math.round(len / per), rows = Math.round(Math.hypot(run, rise) / 0.36), r = rng(Math.round(a[0] * 7 + a[2] * 13 + len * 31));
  const seg = 5;
  for (let j = 0; j < rows; j++) {
    const pt = (t: number, i: number, lift: number): V3 => { const q = (i / seg) * per; const arch = i % (2 * seg) <= seg ? Math.sin(((i % (2 * seg)) / seg) * Math.PI) * 0.055 : -Math.sin((((i % (2 * seg)) - seg) / seg) * Math.PI) * 0.03; return [a[0] + q / 2, a[1] + rise * t + arch + lift, a[2] - run * t]; };
    const N = n * 2 * seg / 1, lo: V3[] = [], hi: V3[] = [];
    for (let i = 0; i <= N; i++) { lo.push(pt(j / rows - 0.012, i, 0.03)); hi.push(pt((j + 1) / rows, i, 0.0)); }
    const c = mul(COLORS.clay, 0.8 + r() * 0.4); k.grid("clay", [lo, hi], { tint: c, lm: o.lm ?? 4, off: [r() * 3, r() * 3] });
    k.grid("clay", [lo.map(([x, y, z]): V3 => [x, y - 0.028, z]), lo], { tint: mul(c, 0.7), lm: 2, noCast: true });
  }
}

/** A Maya step-fret band (greca), in relief. */
export function greca(k: Kit, W: number, y: number, h: number, c: RGB, lm = 5) {
  const u = h / 4, n = Math.floor(W / (u * 7)), x0 = (W - n * u * 7) / 2;
  for (let i = 0; i < n; i++) { const x = x0 + i * u * 7, q = Math.sin(i * 12.9898 + W) * 43758.5, f = q - Math.floor(q), sun = 0.86 + f * 0.2, pale = 0.03 * ((f * 7.3) % 1), t2: RGB = [c[0] * sun * 1.42 + pale, c[1] * sun * 1.2 + pale * 0.8, c[2] * sun * 1.05 + pale * 0.7]; /* (as strong a red as on the photograph of the taxi stand) */ /* (some were painted again, some have bleached) */ const B = (a: number, b: number, w: number, t: number) => k.box("stucco", x + (a + w / 2) * u, y + b * u, 0.02, w * u, t * u, 0.06, { tint: t2, lm, skip: "nb" }); B(0, 0, 1, 1); B(1, 0, 1, 2); B(2, 0, 1, 3); B(3, 0, 1, 4); B(4, 3, 2, 1); B(5, 1, 1, 2); B(4.6, 1, 0.4, 0.9); }
}

/** The airport's front with its thatched drop-off, the taxi stand, pots, bollards and the lamps round them. */
export function buildAirport(k: Kit) {
  const C = COLORS, r = rng(5);
  // ------------------------------------------------------------------ the airport's front (x 134, facing west)
  k.at(134, 0.15, -30, -Math.PI / 2, () => { // local x = world z + 30
    const H = 9.6, W = 44, holes: Hole[] = [], fr = C.teal;
    for (const x of [3.6, 7.6, 11.6]) holes.push({ x, y: 0.55, w: 2.7, h: 3.9, arch: 1.3, frame: fr, surround: C.white, mull: [2, 2] });
    for (const x of [34.6, 38.4, 42.0]) holes.push({ x, y: 0.55, w: 2.6, h: 3.9, arch: 1.25, frame: fr, surround: C.white, mull: [2, 2] });
    for (const x of [14.9, 18.0, 26.0, 29.1]) holes.push({ x, y: 0.55, w: 2.85, h: 2.95, kind: "shop", frame: fr, mull: [2, 2] });
    holes.push({ x: 22, y: 0.0, w: 4.6, h: 3.5, kind: "shop", frame: fr, mull: [4, 1] });
    for (const x of [15.4, 18.7, 25.3, 28.6]) holes.push({ x, y: 6.35, w: 1.9, h: 1.35, frame: fr, surround: C.white, mull: [2, 1] });
    for (const x of [3.6, 7.6, 11.6, 34.6, 38.4, 42]) holes.push({ x, y: 5.75, w: 1.8, h: 1.45, frame: fr, surround: C.white, mull: [2, 1] });
    facade(k, W, H, holes, C.cream, { lm: 16, plinth: [0.55, C.red], depth: 0.24, round: 0.028 }); yearsOn(k, W, H, holes, { low: 0.55, inset: 0.03, seed: 11.3, k: 1.35 });
    k.with({ lm: 4 }, () => { cornice(k, W, H + 0.02, C.red, 1.15, 4, true); k.extrude("stucco", [0, 7.95, 0], [W, 7.95, 0], [[0, -0.1], [0.05, -0.08], [0.05, 0.02], [0, 0.06]], { tint: C.red }); });
    k.at(0, 8.12, 0, 0, () => greca(k, W, 0, 0.92, C.red, 4));
    for (const [q, r2] of [[W, Math.PI / 2], [0, -Math.PI / 2]] as const) k.at(q, 0, q ? 0 : -36, r2, () => { facade(k, 36, H, Array.from({ length: 8 }, (_, i): Hole => ({ x: 2.6 + i * 4.4, y: 1.2, w: 2.2, h: 2.6, kind: "shop", frame: fr, mull: [2, 2] })).concat(Array.from({ length: 8 }, (_, i): Hole => ({ x: 2.6 + i * 4.4, y: 5.75, w: 1.8, h: 1.45, frame: fr, mull: [2, 1], sill: false }))), C.cream, { lm: 4, plinth: [0.55, C.red], round: 0.028 }); cornice(k, 36, H + 0.02, C.red, 1.15, 2, true); }); k.at(W, 0, -36, Math.PI, () => { facade(k, W, H, Array.from({ length: 9 }, (_, i): Hole => ({ x: 3.2 + i * 4.7, y: 0.5, w: 3.4, h: 3.6, kind: "shop", frame: fr, mull: [3, 2] })), C.cream, { lm: 3, plinth: [0.55, C.red], round: 0.028 }); cornice(k, W, H + 0.02, C.red, 1.15, 2, true); }); k.rect("concrete", [0, H, -0.2], [W, 0, 0], [0, 0, -35.8], { lm: 0.6, tint: [0.95, 0.52, 0.38] });
    // Back the name above the thatch, just behind the lettering at 0.14.
    k.box("wood", 22, 6.32, 0.066, 9.5, 1.23, 0.136, { tint: C.red, lm: 5, skip: "n" });
  });
  // the palapa over the drop-off: a hipped roof of palm thatch on round columns
  {
    const xW = 125.9, xE = 134.05, zN = -17, zS = 0.95, yE = 3.72, yR = 6.1, hip = 3.4, th = 0.34;
    const A: V3 = [xW, yE, zN], B: V3 = [xW, yE, zS], R0: V3 = [xE, yR, zN + hip], R1: V3 = [xE, yR, zS - hip], CN: V3 = [xE, yE, zN], CS: V3 = [xE, yE, zS];
    const L = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    // (courses of old palm leaves, grey-brown on top, golden where the edge was cut anew: the same thatch as on the promenade, years older)
    const OLD: RGB = [0.46, 0.43, 0.395], CUT: RGB = [0.56, 0.51, 0.47];
    for (const [p, q, u, v, m] of [[A, B, R0, R1, 9], [CN, A, R0, R0, 9], [B, CS, R1, R1, 9]] as [V3, V3, V3, V3, number][]) {
      slope(k, p, q, u, v, m, r, { lm: 5, th, step: 0.12, tint: OLD, old: true }); shag(k, p, q, r, 0.34, th, CUT);
      k.grid("thatch", [0, 0.5, 1].map((t) => [0, 0.25, 0.5, 0.75, 1].map((s) => L(L(p, q, s), L(u, v, s), t))), { lm: 7, flip: true, tint: [0.95, 0.76, 0.56], noCast: true });
    }
    // (where it meets the house: a strip of lead, tarred over)
    k.box("steel", xE - 0.06, yR + th - 0.06, (zN + zS) / 2, 0.1, 0.16, zS - zN - hip * 2 + 0.3, { tint: [0.09, 0.085, 0.08], lm: 2, bevel: 0.01, skip: "e" });
    // rafters, the ring beam and the columns
    k.with({ tint: C.darkwood, lm: 6 }, () => {
      for (let z = zN + 0.9; z < zS - 0.4; z += 1.05) { const t = Math.min(1, Math.min(z - zN, zS - z) / hip); k.tube("wood", [[xW + 0.12, yE - 0.02, z], [xW + 0.12 + (xE - xW - 0.1) * Math.max(0.12, t), yE - 0.04 + (yR - yE) * Math.max(0.12, t), z]], 0.055, 7); }
      for (const f of [0.3, 0.62]) k.tube("wood", [[xW + (xE - xW) * f, yE - 0.1 + (yR - yE) * f, zN + hip * f + 0.2], [xW + (xE - xW) * f, yE - 0.1 + (yR - yE) * f, zS - hip * f - 0.2]], 0.05, 7);
      k.tube("wood", [[127.4, 3.66, zN + 0.5], [127.4, 3.66, zS - 0.45]], 0.14, 10);
    });
    for (const z of [-16.2, -13.75, -2.35, 0.2]) {
      k.lathe("stone", 127.4, 0.15, z, [[0.33, 0], [0.33, 0.42], [0.3, 0.46], [0.25, 0.47]], 20, { lm: 10 });
      k.lathe("stucco", 127.4, 0.62, z, [[0.225, 0], [0.22, 1.2], [0.205, 2.78], [0.24, 2.84], [0.24, 2.9]], 20, { tint: C.white, lm: 10 });
      for (const s of [-1, 1]) k.tube("wood", [[127.4, 2.95, z + s * 0.12], [127.4, 3.6, z + s * 0.75]], 0.05, 6, { tint: C.darkwood, lm: 4 });
    }
  }
  // ------------------------------------------------------------------ the taxi stand: a pergola with a tiled roof, its bench
  k.at(129.1, 0.152, 3.25, 0, () => {
    const w = 5, d = 2.7, s = { tint: C.teal, lm: 12, bevel: 0.012 };
    for (const x of [-w / 2 + 0.15, 0, w / 2 - 0.15]) for (const z of [-d / 2 + 0.12, d / 2 - 0.12]) { k.box("steel", x, 0, z, 0.13, z < 0 ? 2.34 : 2.78, 0.13, s); k.box("steel", x, 0, z, 0.24, 0.02, 0.24, { tint: C.teal, lm: 8 }); }
    k.box("steel", 0, 2.34, -d / 2 + 0.12, w + 0.3, 0.18, 0.13, { ...s, skip: "" }); k.box("steel", 0, 2.78, d / 2 - 0.12, w + 0.3, 0.18, 0.13, { ...s, skip: "" });
    for (let i = 0; i < 7; i++) { const x = -w / 2 + 0.1 + (i * (w - 0.2)) / 6; k.grid("wood", [[[x - 0.04, 2.5, -d / 2 - 0.3], [x - 0.04, 3.02, d / 2 + 0.25]], [[x - 0.04, 2.6, -d / 2 - 0.3], [x - 0.04, 3.12, d / 2 + 0.25]]], { tint: C.wood, lm: 6 }); k.grid("wood", [[[x + 0.04, 3.02, d / 2 + 0.25], [x + 0.04, 2.5, -d / 2 - 0.3]], [[x + 0.04, 3.12, d / 2 + 0.25], [x + 0.04, 2.6, -d / 2 - 0.3]]], { tint: C.wood, lm: 6 }); k.rect("wood", [x - 0.04, 2.5, -d / 2 - 0.3], [0, 0.52, d + 0.55], [0.08, 0, 0], { tint: C.wood, lm: 4 }); }
    /* (boards under the tiles, grey from the damp) */ for (let i = 0; i < 9; i++) k.rect("drift", [w / 2 + 0.2, 2.6 + (i * 0.55) / 9, -d / 2 - 0.34 + (i * (d + 0.62)) / 9], [-w - 0.4, 0, 0], [0, 0.55 / 9, (d + 0.62) / 9], { tint: mul([0.86, 0.72, 0.56], 0.82 + ((i * 7) % 5) * 0.07), lm: 8, flip: true, off: [i * 0.83, i * 0.37] });
    k.at(0, 0, 0, Math.PI, () => tiles(k, [-w / 2 - 0.28, 2.66, d / 2 + 0.42], w + 0.56, d + 0.75, 0.56, { lm: 6 }));
    // the bench: planks on iron legs
    k.at(-0.5, 0, 0.55, 0, () => { for (let i = 0; i < 4; i++) k.box("wood", 0, 0.43, -0.2 + i * 0.13, 2.3, 0.04, 0.11, { tint: C.wood, lm: 16, bevel: 0.008, skip: "" , off: [i * 0.7, i * 0.33] }); for (let i = 0; i < 3; i++) for (const back of [0, 0.022]) k.grid("wood", [[[-1.15, 0.6 + i * 0.14, 0.27 + i * 0.035 + back], [1.15, 0.6 + i * 0.14, 0.27 + i * 0.035 + back]], [[-1.15, 0.71 + i * 0.14, 0.297 + i * 0.035 + back], [1.15, 0.71 + i * 0.14, 0.297 + i * 0.035 + back]]].map((q) => q.map(([a, b, c]): V3 => [back ? a : -a, b, c])), { tint: C.wood, lm: 14, off: [i, i * 0.4] }); for (const x of [-0.95, 0.95]) { k.box("steel", x, 0, -0.16, 0.06, 0.43, 0.06, s); k.tube("steel", [[x, 0, 0.26], [x, 0.44, 0.24], [x, 1.02, 0.4]], 0.028, 6, { tint: C.teal, lm: 6 }); k.box("steel", x, 0.38, 0.02, 0.05, 0.05, 0.5, s); } });
  });
  // big clay pots (their plants: plants.ts POTS) and the planter by the airport's south wing
  for (const [x, z, q] of POTS) k.lathe("clay", x, 0.152, z, ([[0.2, 0], [0.24, 0.02], [0.33, 0.42], [0.35, 0.47], [0.4, 0.48], [0.4, 0.58], [0.34, 0.58], [0.33, 0.5], [0, 0.5]] as [number, number][]).map(([a, b]) => [a * q, b * q]), 24, { tint: C.clay, lm: 14 });
  k.box("stucco", 131.2, 0.15, 9.4, 4.2, 0.55, 6.4, { tint: C.cream, lm: 8, bevel: 0.04 }); k.rect("soil", [129.3, 0.72, 12.4], [3.8, 0, 0], [0, 0, -6], { lm: 5, noCast: true });
  // bollards, the stand's sign on its pole, street lamps
  for (const z of [-15.4, -14.4, -1.2, 1.6]) k.lathe("steel", 131.0 + (z > -5 && z < 1 ? 0 : 0), 0.15, z, [[0.085, 0], [0.085, 0.8], [0.075, 0.86], [0.045, 0.9], [0, 0.91]], 14, { tint: hex("#4c5a5e"), lm: 8 });
  for (const z of [0.18, 1.72]) k.tube("steel", [[125.95, 0.15, z], [125.95, 3.02, z]], 0.028, 10, { tint: hex("#8c979a"), lm: 6 }); k.box("steel", 125.95, 2.36, 0.95, 0.04, 0.56, 1.5, { tint: C.green, lm: 8, bevel: 0.006, skip: "" });
  for (const [x, z] of [[118.2, 0.2], [103.5, 0.05], [134.6, -33.3], [107.6, -19.9], [93.1, -0.25] /* (beside the car rental's awning) */, [90, -15.7]]) {
    ironPost(k, x, z, 0.15);
    k.lathe("gloss", x, 3.62, z, [[0.09, 0], [0.17, 0.08], [0.21, 0.22], [0.17, 0.37], [0.08, 0.45], [0, 0.46]], 16, { tint: [0.95, 0.9, 0.8], lm: 4 });
  }
}

export function buildStreet(k: Kit) {
  const C = COLORS;
  // ------------------------------------------------------------------ the ground
  // the roadway in lengths (fine light near the stand), its crown a little higher than the gutters
  const road = (x0: number, x1: number, lm: number) => k.grid("asphalt", [[-13, 0], [-10.5, 0.045], [-8, 0.06], [-5.5, 0.045], [-3, 0]].reverse().map(([z, y]) => [[x0, y, z], [x1, y, z]] as V3[]), { lm, off: [x0, 0], noCast: true });
  road(103, 131.4, 34); road(80, 103, 12); road(20, 80, 4);
  const curb = (a: V3, b: V3, c: RGB, lm = 14) => { k.extrude("concrete", a, b, [[0.0, 0], [0.012, 0.125], [-0.018, 0.15], [-0.16, 0.152]], { tint: c, lm }); };
  // (the kerb faces the road: `right` of its direction)
  const Y: RGB = mul(C.yellow, 1.25), G: RGB = [1.02, 1, 0.96];
  for (let x = 20; x < 126; x += 6) { const c = x >= 110 && x < 126 ? Y : G, l = x > 98 ? 14 : 4; curb([x + 6, 0, -3], [x, 0, -3], c, l); curb([x, 0, -13], [x + 6, 0, -13], G, l); }
  curb([131.4, 0, -3], [126, 0, -3], Y); curb([126, 0, -13], [131.4, 0, -13], Y); curb([131.4, 0, -13], [131.4, 0, -3], Y);
  const walk = (x0: number, z0: number, x1: number, z1: number, lm: number, mat = "pavers") => k.rect(mat, [x0, 0.152, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { lm, off: [x0, -z1], noCast: true });
  walk(103, -2.84, 134, 0.6, 40); walk(80, -2.84, 103, 0.4, 14); walk(20, -2.84, 80, 0.4, 4); walk(103, -16.2, 134, -13.16, 24); walk(80, -16.2, 103, -13.16, 10); walk(20, -16.2, 80, -13.16, 4);
  walk(131.56, -13.16, 134, -2.84, 24); walk(125.6, 0.6, 134, 15, 34); walk(126, -31, 134, -16.2, 10);
  // lawns, and the park across the street down to the shore
  const lawn = (x0: number, z0: number, x1: number, z1: number, lm: number, y = 0.1) => k.rect("grass", [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { lm, off: [x0, z1], noCast: true });
  lawn(117.6, 0.55, 125.6, 15, 18); lawn(100, 0.4, 104, 15, 6); lawn(76, -50, 126, -16.2, 5); lawn(100, 15, 170, 60, 1); lawn(126, -60, 175, -31, 1); lawn(76, -62, 175, -50, 1);
  k.extrude("concrete", [125.6, 0.1, 0.6], [125.6, 0.1, 15], [[0.05, 0], [0.05, 0.09], [-0.06, 0.09], [-0.06, 0]], { lm: 6 });
  k.rect("asphalt", [104, 0.1, 13], [13.6, 0, 0], [0, 0, -12.6], { lm: 8, noCast: true, tint: [0.9, 0.9, 0.92] });
  k.rect("soil", [40, 0.02, -62], [175, 0, 0], [0, 0, -12], { tint: [3.2, 2.9, 2.35], lm: 0.6, noCast: true }); // the beach
  // drain and manhole
  k.box("steel", 116.4, 0.005, -3.35, 0.9, 0.02, 0.45, { tint: [0.1, 0.1, 0.1], lm: 6 }); k.lathe("steel", 124.8, 0.052, -8.9, [[0.36, 0], [0.36, 0.008], [0.33, 0.012], [0, 0.012]], 24, { tint: [0.13, 0.12, 0.11], lm: 8 });

  buildAirport(k);
  // ------------------------------------------------------------------ the gas station behind the lawn (seen from the stand)
  k.with({ lm: 4 }, () => {
    k.box("stucco", 110.8, 4.5, 6.6, 12.4, 0.62, 8.4, { tint: C.white, skip: "", bevel: 0.03 }); k.box("steel", 110.8, 4.66, 6.6, 12.46, 0.3, 8.46, { tint: C.green, skip: "tb" });
    for (const [x, z] of [[106.6, 6.6], [115, 6.6]]) { k.box("steel", x, 0.1, z, 0.36, 4.4, 0.36, { tint: C.white }); k.box("concrete", x, 0.1, z, 2.6, 0.16, 1.1, { bevel: 0.03 }); k.box("gloss", x - 0.75, 0.26, z, 0.62, 1.62, 0.5, { tint: [0.82, 0.82, 0.8], bevel: 0.03, lm: 8 }); k.box("gloss", x - 0.75, 1.62, z, 0.68, 0.34, 0.56, { tint: C.green, bevel: 0.02 }); k.box("rubber", x - 0.75, 1.05, z, 0.46, 0.4, 0.52, { tint: [0.02, 0.025, 0.03] }); }
    k.at(118.6, 0.1, 13.4, Math.PI, () => { facade(k, 15.6, 5.2, [{ x: 4.2, y: 0.35, w: 5.4, h: 2.6, kind: "shop", frame: C.white }, { x: 8.8, y: 0, w: 1.9, h: 2.95, kind: "shop", frame: C.white, mull: [2, 1] }, { x: 12.7, y: 0.9, w: 2.8, h: 1.8, kind: "shop", frame: C.white }], C.cream, { lm: 4, plinth: [0.35, C.green] }); cornice(k, 15.6, 5.2, C.green, 1); k.box("steel", 7.8, 3.45, 0.06, 15.6, 0.95, 0.1, { tint: C.green, skip: "n" }); k.rect("stucco", [15.6, 0, 0], [0, 0, -9], [0, 5.2, 0], { tint: C.cream }); k.rect("stucco", [0, 0, -9], [0, 0, 9], [0, 5.2, 0], { tint: C.cream }); });
  });
  // ------------------------------------------------------------------ the painted houses down the street
  const house = (x: number, side: 1 | -1, W: number, H: number, wall: string, base: string, trim: string, kind: number, lm: number) => {
    // south side (1): faces north, its left end (seen from the street) is the east one
    k.at(side > 0 ? x + W : x, 0.15, side > 0 ? 0.45 : -16.25, side > 0 ? Math.PI : 0, () => {
      const t = hex(trim), n = Math.max(2, Math.round(W / 3.4)), st = W / n, two = H > 6, holes: Hole[] = [], fr = [hex("#2d5b4a"), hex("#6d4022"), hex("#1f5257"), hex("#7a2f22")][kind % 4], door = kind % n;
      for (let i = 0; i < n; i++) {
        const c = (i + 0.5) * st;
        if (kind === 9) holes.push({ x: c, y: 0, w: st - 0.75, h: 3.45, arch: (st - 0.75) / 2, kind: "arcade" });
        else if (i === door) holes.push({ x: c, y: 0, w: 1.35, h: 2.75, kind: "door", frame: fr, surround: t }); else holes.push({ x: c, y: 0.95, w: 1.15, h: 1.95, kind: "shutter", frame: fr, surround: t });
        if (two) holes.push({ x: c, y: 4.25, w: 1.15, h: 2.2, kind: "shutter", frame: fr, surround: t, balcony: kind === 9 ? i % 2 === 0 : i === door, sill: false });
      }
      facade(k, W, H, holes, hex(wall), { lm, plinth: [0.85, hex(base)] });
      cornice(k, W, H + 0.01, t, 1.1, lm * 0.6); if (two) k.extrude("stucco", [0, 3.85, 0], [W, 3.85, 0], [[0, -0.12], [0.07, -0.09], [0.07, 0.05], [0, 0.09]], { tint: t, lm: lm * 0.5 });
      if (kind === 9) { k.rect("stucco", [0, 0, -3], [W, 0, 0], [0, 3.7, 0], { tint: mul(hex(wall), 0.9), lm: 4 }); k.rect("pavers", [0, 0.01, 0], [W, 0, 0], [0, 0, -3], { lm: 5 }); k.rect("stucco", [0, 3.7, -3], [W, 0, 0], [0, 0, 3], { tint: C.white, lm: 3 }); for (let i = 0; i < n; i++) k.box("wood", (i + 0.5) * st, 0, -2.97, 1.4, 2.6, 0.08, { tint: fr, lm: 5, skip: "nb" }); }
      const dpt = 11; if (x === 88.6) k.at(0, 0, -dpt, -Math.PI / 2, () => { facade(k, dpt, H, [2, 5.5, 9].flatMap((q): Hole[] => [{ x: q, y: 0.95, w: 1.15, h: 1.95, kind: "shutter", frame: fr, surround: t }, { x: q, y: 4.25, w: 1.15, h: 2.2, kind: "shutter", frame: fr, surround: t }]), hex(wall), { lm, plinth: [0.85, hex(base)] }); cornice(k, dpt, H + 0.01, t, 1.1, lm * 0.6); k.extrude("stucco", [0, 3.85, 0], [dpt, 3.85, 0], [[0, -0.12], [0.07, -0.09], [0.07, 0.05], [0, 0.09]], { tint: t, lm: lm * 0.5 }); });
      k.rect("stucco", [W, 0, 0], [0, 0, -dpt], [0, H, 0], { tint: mul(hex(wall), 0.97), lm: lm * 0.5 }); if (x !== 88.6) k.rect("stucco", [0, 0, -dpt], [0, 0, dpt], [0, H, 0], { tint: mul(hex(wall), 0.97), lm: lm * 0.5 }); k.rect("concrete", [0, H, -0.2], [W, 0, 0], [0, 0, -dpt + 0.2], { lm: 0.5 });
    });
  };
  house(88.6, 1, 11, 7.4, "#e8a25a", "#8c3b22", "#f6ead2", 2, 14); house(77.8, 1, 10.8, 5.2, "#f0cf74", "#a65a1e", "#fbf3e2", 1, 10); house(64, 1, 13.8, 7.8, "#6fb3aa", "#1f5257", "#f6ead2", 6, 8); house(52, 1, 12, 5.6, "#d9674f", "#7a2f22", "#f6ead2", 3, 2.5); house(38, 1, 14, 8.4, "#f3dfb6", "#a8703c", "#ffffff", 4, 1.6);
  house(60, -1, 15.4, 7.8, "#e9a19b", "#a14a45", "#fbf3e2", 9, 10); house(46, -1, 14, 6, "#8fb9d6", "#3b678c", "#ffffff", 5, 2.5); house(30, -1, 16, 8.6, "#f0c24b", "#a65a1e", "#fbf3e2", 2, 1.6);
  // the park's low wall and its welcome board's posts
  k.at(76.4, 0.12, -16.6, 0, () => { for (const [a, b] of [[0, 21], [24.5, 49.6]]) { k.box("stucco", (a + b) / 2, 0, -0.12, b - a, 0.42, 0.24, { tint: C.white, lm: 5 }); k.box("stone", (a + b) / 2, 0.42, -0.12, b - a + 0.06, 0.07, 0.32, { lm: 5, bevel: 0.015, skip: "" }); } });
  for (const x of [109.6, 113.6]) k.box("wood", x, 0.1, -19.4, 0.16, 3.1, 0.16, { tint: C.darkwood, lm: 5 });
  // wires across the street between leaning wooden poles
  const pole = (x: number, z: number, h: number) => { k.tube("drift", [[x, 0, z], [x + 0.05, h, z]], (t) => 0.13 - t * 0.04, 9, { tint: [0.62, 0.5, 0.39], lm: 4, rot: true, off: [x, z] }); k.box("drift", x + 0.05, h - 0.9, z, 0.1, 0.12, 1.9, { tint: [0.62, 0.5, 0.39], lm: 3, skip: "" }); };
  pole(100.6, -14.0, 8.6); pole(74.6, -14.0, 8.6); pole(48, -14, 8.6);
  for (const [x0, x1] of [[74.6, 100.6], [48, 74.6], [100.6, 126]]) for (const dz of [-0.85, -0.3, 0.3, 0.85]) { const p: V3[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push([x0 + (x1 - x0) * t, 7.86 - Math.sin(t * Math.PI) * (0.5 + 0.12 * Math.abs(dz)) + (x1 > 120 ? t * 0.8 : 0), -14 + dz * (x1 > 120 ? 1 - t * 0.6 : 1) + (x1 > 120 ? t * -2 : 0)]); } k.tube("wire", p, 0.011, 3, { tint: [0.02, 0.02, 0.02], lm: 0.6 }); }
}
/** The clay pots: x, z, size. */
export const POTS: [number, number, number][] = [[126.15, 2.35, 1.05], [132.35, 2.0, 1.15], [132.9, -1.9, 1.25], [132.9, -14.3, 1.25], [126.3, 5.35, 0.85], [132.9, -4.9, 0.95], [132.9, -11.2, 0.95]];

/** Paint, stains, patches and cracks on the road, drawn from above: x 96-134, z -16.4-3.4. */
export const PAINT_AREA = { x: 96, z: -16.4, w: 38, d: 19.8 };
export function drawPaint(c: HTMLCanvasElement, px: number) {
  c.width = Math.round((PAINT_AREA.w * px) / 4) * 4; c.height = Math.round((PAINT_AREA.d * px) / 4) * 4; // (by fours: squeeze.ts)
  const x = c.getContext("2d")!, r = rng(11); x.scale(c.width / PAINT_AREA.w, c.height / PAINT_AREA.d); x.translate(-PAINT_AREA.x, -PAINT_AREA.z);
  const blob = (cx: number, cy: number, rad: number, col: string, a: number) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.55, `rgba(${col},${a * 0.6})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, 7); x.fill(); };
  // repairs in fresher asphalt, sealed cracks
  x.fillStyle = "rgba(62,61,61,.62)"; x.fillRect(107.4, -11.6, 4.6, 1.5); x.fillRect(113.2, -7.2, 1.3, 4.1); x.fillStyle = "rgba(70,68,67,.5)"; x.fillRect(126.4, -11.2, 2.4, 2.0);
  const crack = (a: number, b: number, dir: number, n: number, w: number) => { x.strokeStyle = "rgba(34,33,33,.85)"; x.lineWidth = w; x.lineJoin = "round"; x.beginPath(); x.moveTo(a, b); for (let i = 0; i < n; i++) { dir += (r() - 0.5) * 1.1; a += Math.cos(dir) * 0.3; b += Math.sin(dir) * 0.3; x.lineTo(a, b); } x.stroke(); };
  crack(98, -9.4, 0.1, 40, 0.035); crack(104, -5.2, -0.1, 34, 0.03); crack(117.5, -12.8, 1.4, 22, 0.032); crack(121, -7, 0.3, 26, 0.022); crack(109, -13, 1.6, 26, 0.03); crack(127, -6.2, 0.2, 14, 0.02);
  // tyres' dark ways, oil where the taxis wait
  for (const z of [-10.7, -9.1, -6.9, -5.3]) for (let i = 0; i < 46; i++) blob(97 + r() * 34, z + (r() - 0.5) * 0.35, 0.8 + r() * 1.4, "30,29,29", 0.1);
  for (const cx of [119.8, 121.6, 113, 115.1]) for (let i = 0; i < 5; i++) blob(cx + (r() - 0.5) * 1.4, -4.45 + (r() - 0.5) * 0.7, 0.12 + r() * 0.36, "20,18,17", 0.42);
  for (let i = 0; i < 26; i++) blob(97 + r() * 34, -12.6 + r() * 9.4, 0.3 + r() * 0.8, r() > 0.5 ? "120,110,96" : "36,35,34", 0.16);
  // paint
  const Y = "rgba(236,178,38,.95)", W = "rgba(238,235,226,.93)";
  x.fillStyle = Y; for (let i = 110; i < 121; i += 4.6) { x.fillRect(i, -8.2, 2.7, 0.11); x.fillRect(i, -7.97, 2.7, 0.11); }
  x.fillStyle = W; x.fillRect(110.6, -12.62, 12.6, 0.1);
  // the taxis' bay
  x.strokeStyle = W; x.lineWidth = 0.1; x.strokeRect(110.4, -5.72, 13.4, 2.52); x.beginPath(); x.moveTo(117.1, -5.7); x.lineTo(117.1, -3.2); x.stroke();
  x.save(); x.translate(107.4, -5.0); x.scale(1, 1); x.fillStyle = W; x.font = "900 1.35px Arial, sans-serif"; x.textAlign = "center"; x.fillText("TAXI", 0, 0.5); x.restore();
}
