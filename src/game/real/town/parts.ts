// What the town's buildings share: walls all round, awnings, painted signs, columns, water tanks, coolers, benches, lamps.
import { Kit, rng, type RGB, type V3 } from "../kit";
import { BLOWS } from "../wind";
import { COLORS as C, cornice, facade, hex, moulding, mul, type Hole } from "../street";
import type { Lot } from "./plan";
import { acUnit, pickAt, rainPipe } from "./fittings";
import { ground, wall as yearsOn } from "./patina";
import { AIRS, FLAGS, SIGNS, STRINGS } from "./lists";
export { AIRS, FLAGS, SIGNS, STRINGS } from "./lists"; // (what the houses write down for others)

export interface Sign { p: V3; rot: number; w: number; h: number; text: string; sub?: string; bg: string; fg: string; edge: string; font?: "sans" | "script" | "serif"; art?: "flower" | "cross" | "none" | "mask" | "canoe" | "clock" | "meter" | "fuel"; /** printed on cloth that hangs in folds: how deep they are (m) */ soft?: number; /** metres back per metre up on a leaning board */ lean?: number }
/** How far cloth that hangs between two rods stands out at u (0 to 1 across) and v (0 to 1 up). */
export const foldAt = (u: number, v: number, a: number) => a * (Math.sin(u * 9.4 + v * 1.3) * 0.62 + Math.sin(u * 17 + 2 - v * 2.1) * 0.3) * (0.45 + 0.55 * Math.sin(v * Math.PI));
/** A painted board on a wall: its frame is built, its face is drawn with all the others on one sheet (signs.ts). */
export function board(k: Kit, x: number, y: number, w: number, h: number, s: Omit<Sign, "p" | "rot" | "w" | "h">, z = 0.1) {
  const e = hex(s.edge); k.box("wood", x, y, z - 0.03, w + 0.12, h + 0.12, 0.08, { tint: e, lm: 7, bevel: 0.018, skip: "n" }); const q = k.place([x, y + 0.06 + h / 2, z + 0.022]); SIGNS.push({ ...s, p: q.p, rot: q.rot, w, h });
}
/** Two small lamps on arms over a sign. */
export function pickLamps(k: Kit, x: number, y: number, w: number) { k.with({ fine: true, tint: C.iron, lm: 2 }, () => { for (const s of [-0.32, 0.32]) { k.tube("steel", [[x + s * w, y, 0.02], [x + s * w, y + 0.22, 0.12], [x + s * w, y + 0.24, 0.42], [x + s * w, y + 0.12, 0.5]], 0.013, 5); k.lathe("steel", x + s * w, y + 0.0, 0.5, [[0.09, 0], [0.075, 0.06], [0.03, 0.13], [0, 0.135]], 10); } }); }

/** The four walls of a building, its foot and its cornice; the front's openings are given, the sides' too if wanted. */
export function shell(k: Kit, b: Lot, front: Hole[], o: { left?: Hole[]; right?: Hole[]; back?: Hole[]; base?: string; foot?: number; sideFoot?: number; mat?: string; lm?: number; noBand?: "left" | "right"; top?: number | false; band?: number[]; roof?: boolean; wall?: RGB; /** what the years did to its walls (patina.ts): a number of its own for each house, `worn` how much (1) */ wear?: number; worn?: number } = {}) {
  const wall = o.wall ?? hex(b.wall), trim = hex(b.trim), foot: [number, RGB] = [o.foot ?? 0.62, o.base ? hex(o.base) : mul(trim, 0.85)], lm = o.lm ?? 14, W = b.face === "n" || b.face === "s" ? b.w : b.d, D = b.face === "n" || b.face === "s" ? b.d : b.w, H = b.h, mat = o.mat;
  const side = (hs: Hole[] | undefined, w: number, q: number, bands = true, base = foot[0]) => { facade(k, w, H, hs ?? [], wall, { lm: q, plinth: [base, foot[1]], mat, round: 0.028 }); yearsOn(k, w, H, hs ?? [], { low: base, seed: (o.wear ?? 30 + pickAt(k, 0, 0) * 50) + w * 0.7 + q, k: o.worn ?? (o.wear ? 1 : 0.62), inset: 0.028 }); if (o.top !== false) cornice(k, w, H + 0.02, trim, o.top ?? 1, q * 0.5, true); for (const y of bands ? o.band ?? [] : []) moulding(k, w, y, [[0, -0.12], [0.07, -0.09], [0.07, 0.05], [0, 0.09]], trim, q * 0.4); };
  side(front, W, lm); k.at(W, 0, 0, Math.PI / 2, () => side(o.right, D, lm * 0.6, o.noBand !== "right", o.sideFoot)); k.at(0, 0, -D, -Math.PI / 2, () => side(o.left, D, lm * 0.6, o.noBand !== "left", o.sideFoot)); k.at(W, 0, -D, Math.PI, () => side(o.back, W, lm * 0.35));
  if (o.roof !== false) k.rect("concrete", [0, H - 0.004, 0], [W, 0, 0], [0, 0, -D], { tint: [0.95, 0.52, 0.38], lm: 1 }); // (the red sealing coat of the region's flat roofs)
  return { W, D, H, wall, trim };
}
/** A house's walls that look away from the sun (north and east): their colours as full as the eye, used to the shade, sees them. `how`: for red, green, blue; call it when the house is finished. */
export function inShade(k: Kit, b: Lot, how: RGB, /** its west side as well */ west?: RGB) {
  for (const p of k.pieces) { if (!["stucco", "wood", "steel", "enamel", "stone"].includes(p.mat) || p.o.lift) continue; const i = p.idx[0] * 3, nx = p.nor[i], nz = p.nor[i + 2]; if (!(nz < -0.7 || nx > 0.7 || (west && nx < -0.7))) continue; const x = p.pos[i] - b.x, z = p.pos[i + 2] - b.z; if (Math.abs(x) < b.w / 2 + 0.7 && Math.abs(z) < b.d / 2 + 0.7 && (nz < -0.7 ? z < -b.d / 2 + 0.6 : nx < 0 ? x < 0.6 - b.w / 2 : x > b.w / 2 - 0.6)) p.o = { ...p.o, lift: nx < -0.7 && west ? west : how }; }
}
/** Moves the kit to a building's front: x along it from its left end (seen from the street), z out of it. */
export function at(k: Kit, b: Lot, fn: () => void, y = 0.15) {
  const f = b.face, x = f === "s" ? b.x - b.w / 2 : f === "n" ? b.x + b.w / 2 : f === "w" ? b.x - b.w / 2 : b.x + b.w / 2, z = f === "s" ? b.z + b.d / 2 : f === "n" ? b.z - b.d / 2 : f === "w" ? b.z - b.d / 2 : b.z + b.d / 2; k.at(x, y, z, f === "s" ? 0 : f === "n" ? Math.PI : f === "w" ? -Math.PI / 2 : Math.PI / 2, fn);
}
/** Something moves by itself here (life/airs.ts draws it). */
export const airs = (k: Kit, is: (typeof AIRS)[number]["is"], p: V3, s = 1) => { AIRS.push({ is, ...k.place(p), s }); };
/** A beat of its own for cloth that is made of several pieces: they all ask with the same place. */
export const beatOf = (k: Kit, x: number, z: number) => { const [a, , b] = k.place([x, 0, z]).p; return (((a * 0.377 + b * 0.619) % 1) + 1) % 1; };
/** The way the wind blows, in the kit's own frame: edges that hang round something (a parasol's) all go the same way, so they stay together at its ribs. */
export const leeOf = (k: Kit): V3 => { const t = k.place([0, 0, 0]).rot, C2 = Math.cos(t), S = Math.sin(t); return [BLOWS[0] * C2 - BLOWS[1] * S, 0, BLOWS[0] * S + BLOWS[1] * C2]; };
/** A striped awning of cloth with a scalloped edge, on thin iron arms. */
export function awning(k: Kit, x0: number, x1: number, y: number, out: number, drop: number, a: string, b = "#f6f0e2") {
  const n = Math.max(3, Math.round((x1 - x0) / 0.34)), w = (x1 - x0) / n, A = hex(a), B = hex(b), seed = beatOf(k, x0, out), roof = { amp: 0.055, how: "belly", dir: [0, 1, 0], seed } as const; for (let i = 0; i < n; i++) { const p = x0 + i * w, q = p + w, t = i % 2 ? B : A, sag = (f: number) => y - drop * f - 0.05 * Math.sin(f * Math.PI), row = (f: number): V3[] => [[p, sag(f), 0.03 + (out - 0.03) * f], [q, sag(f), 0.03 + (out - 0.03) * f]], rows = [1, 0.66, 0.33, 0].map(row); k.grid("cloth", rows, { tint: t, lm: 5, sway: { ...roof, dir: [0, 1, 0] } }); k.grid("cloth", [...rows].reverse().map((r) => r.map(([X, Y, Z]): V3 => [X, Y - 0.012, Z])), { tint: mul(t, 1.0), lm: 4, noCast: true, sway: { ...roof, dir: [0, 1, 0] } }); const e = y - drop; for (const s of [1, -1]) k.grid("cloth", [[0, 1, 2, 3, 4].map((g): V3 => [p + (w * g) / 4, e - 0.12 - 0.085 * Math.sin((g / 4) * Math.PI), out]), [0, 1, 2, 3, 4].map((g): V3 => [p + (w * g) / 4, e, out])], { tint: mul(t, s > 0 ? 1.0 : 0.9), lm: 3, flip: s < 0, noCast: true, sway: { amp: 0.09, seed } }); }
  // The sewn return on the two open ends. The narrow roll at the front
  // holds the scallops against the wind.
  for (const x of [x0,x1]) {
    const lip = [0,.33,.66,1].map((t): V3 => [x,y-drop*t-.05*Math.sin(t*Math.PI),.03+(out-.03)*t]);
    const below = lip.map(([X,Y,Z]):V3 => [X,Y-.048,Z]);
    k.grid("cloth",[below,lip],{tint:mul(A,.82),lm:2,flip:x===x0});
    k.tube("cloth",below,.012,4,{tint:mul(A,.65),lm:1});
  }
  k.tube("cloth",[[x0,y-drop-.017,out-.009],[x1,y-drop-.017,out-.009]],.022,6,{tint:mul(A,.69),lm:1});
  // (its arms: on a plate with a joint at the wall, up to the bar that holds the cloth's front edge)
  for (const [x, q] of [[x0, 1], [x1, -1]]) { const X = x + q * 0.03; k.tube("steel", [[X, y - drop - 0.55, 0.045], [X, y - drop - 0.03, out - 0.03]], 0.012, 5, { tint: C.iron, lm: 2, fine: true }); k.box("steel", X, y - drop - 0.64, 0.008, 0.075, 0.18, 0.014, { tint: C.iron, lm: 1, fine: true, skip: "n" }); k.box("steel", X, y - drop - 0.575, 0.035, 0.03, 0.05, 0.05, { tint: C.iron, lm: 0.6, fine: true, skip: "n" }); } k.tube("steel", [[x0, y - drop - 0.02, out - 0.03], [x1, y - drop - 0.02, out - 0.03]], 0.011, 5, { tint: C.iron, lm: 1, fine: true });
}
/** A round column with a base and a head. */
export function column(k: Kit, x: number, y: number, z: number, h: number, r: number, c: RGB, mat = "stucco", seg = 22) { k.box("stone", x, y, z, r * 2.7, 0.16, r * 2.7, { lm: 6, bevel: 0.02 }); k.lathe(mat, x, y + 0.16, z, [[r * 1.22, 0], [r * 1.22, 0.07], [r * 1.02, 0.13], [r, 0.2], [r * 0.98, h * 0.4], [r * 0.86, h - 0.42], [r * 0.95, h - 0.38], [r * 0.9, h - 0.34], [r * 1.2, h - 0.2], [r * 1.25, h - 0.16]], seg, { tint: c, lm: 8 }); k.box("stucco", x, y + h, z, r * 2.8, 0.14, r * 2.8, { tint: c, lm: 6, bevel: 0.02, skip: "" }); }
/** A black water tank on its stand, as on every roof of the coast. */
export function tank(k: Kit, x: number, y: number, z: number) { k.box("concrete", x, y, z, 1.2, 0.3, 1.2, { lm: 2 }); k.lathe("plain", x, y + 0.3, z, [[0.52, 0], [0.55, 0.05], [0.54, 0.3], [0.56, 0.34], [0.54, 0.38], [0.54, 0.7], [0.56, 0.74], [0.54, 0.78], [0.52, 1.05], [0.38, 1.24], [0.2, 1.3], [0.2, 1.38], [0, 1.4]], 18, { tint: [0.03, 0.03, 0.032], lm: 2 }); }
/** An air conditioner's outside unit with its pipe, on a side wall. */
export const cooler = (k: Kit, x: number, y: number) => acUnit(k, x, y); // (three kinds, by its place: fittings.ts)
/** A rain pipe down a wall: a funnel at its top, clips, a foot that lets the water out. */
export const pipe = (k: Kit, x: number, h: number, c?: RGB) => rainPipe(k, x, h, c);
/** An iron bench with wooden planks; looks to +z. */
export function bench(k: Kit, x: number, z: number, rot: number, y = 0.152, iron: RGB = hex("#14583f")) {
  ground(k, "path", x, z, 2.04, .86, { y:y+.004, rot, tint:[.64,.6,.54], k:.61, seed:Math.floor(x*27+z) });
  const plank = (i: number) => mul(hex("#8f5a30"), 0.74 + ((Math.abs(Math.round(x * 3 + z * 5)) * 3 + i * 5) % 9) * 0.052); // (each plank bleached and oiled in its own way)
  k.at(x, y, z, rot, () => { for (let i = 0; i < 5; i++) k.box("wood", 0, 0.42 + (i === 0 || i === 4 ? 0.004 : 0), -0.19 + i * 0.105, 1.7, 0.035, 0.088, { tint: plank(i), lm: 8, bevel: 0.009, skip: "", off: [i * 0.7, i * 0.33] }); for (let i = 0; i < 4; i++) k.at(0, 0.56 + i * 0.115, -0.25 - i * 0.032, 0, () => k.box("wood", 0, 0, 0, 1.7, 0.088, 0.032, { tint: plank(i + 5), lm: 7, bevel: 0.009, skip: "", off: [i * 0.4, i * 0.21] })); for (const s of [-0.72, 0.72]) k.with({ tint: iron, lm: 3 }, () => { k.tube("steel", [[s, 0, 0.24], [s, 0.4, 0.2], [s, 0.42, -0.2], [s, 0.98, -0.38]], 0.026, 6); k.tube("steel", [[s, 0, -0.3], [s, 0.4, -0.2]], 0.024, 6); k.tube("steel", [[s, 0.42, 0.22], [s, 0.64, 0.24], [s, 0.66, 0], [s, 0.64, -0.27]], 0.018, 6); for (const v of [0.24, -0.3]) k.lathe("steel", s, 0, v, [[0.04, 0], [0.04, 0.012], [0.026, 0.02]], 7, { fine: true, noCast: true, lm: 0.4 }); for (let i = 0; i < 4; i++) k.lathe("steel", s, 0.455 + (i === 0 ? 0.004 : 0), -0.19 + i * 0.105, [[0.011, 0], [0.008, 0.005], [0, 0.006]], 6, { fine: true, noCast: true, lm: 0.2, tint: [0.2, 0.19, 0.17] }); }); });
}
/** The post of a street lamp in cast iron: an eight-sided foot, a fluted bell with rings, a slender shaft that narrows, a collar, a cup for the glass. */
export function ironPost(k: Kit, x: number, z: number, y: number) {
  const o = { tint: C.iron, lm: 3 }, bell = [[0.128, 0.155], [0.120, 0.24], [0.104, 0.40], [0.086, 0.54], [0.079, 0.60]], N = 32; k.lathe("steel", x, y, z, [[0.192, 0], [0.192, 0.075], [0.176, 0.09], [0.150, 0.098], [0.142, 0.13], [0.132, 0.152]], 8, o);
  k.grid("steel", bell.map(([r, h]) => Array.from({ length: N + 1 }, (_, i): V3 => { const a = -(i / N) * Math.PI * 2, q = r * (i % 4 === 0 ? 1.03 : i % 4 === 2 ? 0.90 : 0.955); return [x + Math.cos(a) * q, y + h, z + Math.sin(a) * q]; })), o);
  k.lathe("steel", x, y, z, [[0.080, 0.596], [0.097, 0.612], [0.099, 0.632], [0.080, 0.65], [0.066, 0.668], [0.070, 0.70], [0.058, 0.735], [0.054, 0.80], [0.051, 1.18], [0.066, 1.195], [0.066, 1.222], [0.050, 1.238], [0.0415, 3.20], [0.058, 3.215], [0.060, 3.235], [0.043, 3.255], [0.045, 3.36], [0.074, 3.40], [0.094, 3.455], [0.098, 3.49], [0.084, 3.50]], 12, o);
}
/** A street lamp: a black post with a round glass, or a square lantern. */
export function lamp(k: Kit, x: number, z: number, kind: 0 | 1 | 2 = 0, y = 0.152) {
  ironPost(k, x, z, y); const glass: RGB = [1.05, 0.98, 0.84];
  if (kind === 0) k.lathe("gloss", x, y + 3.47, z, [[0.09, 0], [0.17, 0.08], [0.21, 0.22], [0.17, 0.37], [0.08, 0.45], [0, 0.46]], 14, { tint: glass, lm: 3 });
  else if (kind === 1) { k.grid("gloss", [[[-0.1, 0], [0.1, 0], [0.1, 0], [-0.1, 0]].map(([a], i): V3 => [x + (i === 0 || i === 3 ? -0.11 : 0.11), y + 3.5, z + (i < 2 ? 0.11 : -0.11)]).concat([[x - 0.11, y + 3.5, z + 0.11]]), [0, 1, 2, 3, 0].map((i): V3 => [x + (i === 0 || i === 3 ? -0.17 : 0.17), y + 3.95, z + (i < 2 ? 0.17 : -0.17)])], { tint: glass, lm: 3 }); k.lathe("steel", x, y + 3.95, z, [[0.27, 0], [0.12, 0.17], [0.05, 0.2], [0.03, 0.3], [0, 0.33]], 4, { tint: C.iron, lm: 2 }); }
  else for (const s of [-1, 1]) { k.tube("steel", [[x, y + 3.35, z], [x + s * 0.25, y + 3.62, z], [x + s * 0.55, y + 3.62, z], [x + s * 0.62, y + 3.5, z]], 0.022, 6, { tint: C.iron, lm: 2 }); k.lathe("gloss", x + s * 0.62, y + 3.12, z, [[0.05, 0], [0.13, 0.08], [0.16, 0.24], [0.1, 0.36], [0, 0.37]], 12, { tint: glass, lm: 3 }); k.lathe("steel", x + s * 0.62, y + 3.46, z, [[0.19, 0], [0.08, 0.1], [0, 0.12]], 12, { tint: C.iron, lm: 2 }); }
}
/** A terracotta pot (its plant is put in by plants.ts). */
export const pot = (k: Kit, x: number, z: number, s = 1, y = 0.152, c: RGB = C.clay) => k.lathe("clay", x, y, z, ([[0.2, 0], [0.24, 0.02], [0.33, 0.42], [0.35, 0.47], [0.4, 0.48], [0.4, 0.58], [0.34, 0.58], [0.33, 0.5], [0, 0.5]] as [number, number][]).map(([a, b]) => [a * s, b * s]), 18, { tint: c, lm: 7 });
/** A café table with four chairs and, if wanted, a parasol. */
export function table(k: Kit, x: number, z: number, y: number, seed: number, parasol?: string) {
  const r = rng(seed), cols = ["#d9532c", "#1f7f7c", "#e0a526", "#c23b6e", "#2f6fb0"]; k.at(x, y, z, r() * 1.5, () => { k.lathe("wood", 0, 0.70, 0, [[0, 0], [0.40, 0], [0.42, 0.018], [0.41, 0.035], [0, 0.036]], 20, { tint: mul(C.wood, 1.2), lm: 8 }); k.lathe("steel", 0, 0, 0, [[0.24, 0], [0.22, 0.02], [0.035, 0.05], [0.03, 0.68], [0.1, 0.7]], 12, { tint: C.iron, lm: 3 });
    for (let i = 0; i < 4; i++) k.at(0, 0, 0, i * Math.PI / 2 + (r() - 0.5) * 0.4, () => k.at(0, 0, 0.66 + r() * 0.12, Math.PI + (r() - 0.5) * 0.3, () => { const t = hex(cols[Math.floor(r() * 5)]); k.box("wood", 0, 0.43, 0, 0.4, 0.035, 0.4, { tint: t, lm: 6, bevel: 0.01, skip: "" }); for (const s of [-0.17, 0.17]) { k.tube("wood", [[s, 0, 0.17], [s, 0.43, 0.16]], 0.018, 5, { tint: t, lm: 2 }); k.tube("wood", [[s, 0, -0.18], [s, 0.45, -0.17], [s, 0.88, -0.24]], 0.018, 5, { tint: t, lm: 2 }); } for (const h of [0.6, 0.74]) k.box("wood", 0, h, -0.2 - (h - 0.45) * 0.14, 0.36, 0.08, 0.02, { tint: t, lm: 4, skip: "" }); }));
    if (parasol) { const A = hex(parasol), W = hex("#f6f0e2"); k.tube("wood", [[0, 0.7, 0], [0, 2.55, 0]], 0.022, 6, { tint: C.wood, lm: 2 }); const seed2 = beatOf(k, 0, 0); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4, R = 1.35, p = (g: number, q: number, h: number): V3 => [Math.cos(g) * q, h, -Math.sin(g) * q], t = i % 2 ? W : A; k.grid("cloth", [[p(a, R, 2.06), p(b, R, 2.06)], [p(a, R * 0.55, 2.36), p(b, R * 0.55, 2.36)], [[0, 2.55, 0], [0, 2.55, 0]]], { tint: t, lm: 5, sway: { amp: 0.05, how: "lift", seed: seed2 } }); k.grid("cloth", [[[0, 2.53, 0], [0, 2.53, 0]], [p(a, R, 2.04), p(b, R, 2.04)]], { tint: mul(t, 0.75), lm: 3, noCast: true }); k.grid("cloth", [[p(a, R, 1.94), p(b, R, 1.94)], [p(a, R, 2.06), p(b, R, 2.06)]], { tint: t, lm: 2, noCast: true, sway: { amp: 0.055, seed: seed2, dir: leeOf(k) } }); } } });
}
