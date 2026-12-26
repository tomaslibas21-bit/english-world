// The Pier and its wharf, the rental sheds and the sand below the harbour walk.
import { PAINT as P, gable } from "../maple/house";
import { under, pierHouse, pierGear, pendant } from "../maple/s2-pier";
import { boatHouse, toursHut } from "../maple/s2-sheds";
import { harborSurf } from "../maple/s2-surf";
import { Kit, rng, type RGB, type V3 } from "@/game/real/kit";
import { COLORS as C, hex, mul } from "@/game/real/street";
import { groundY } from "@/game/real/town/ground";
import { FLAGS, SIGNS, STRINGS, airs, beatOf, leeOf, at, board, type Sign } from "@/game/real/town/parts";
import { dunes } from "../maple/s2-dunes";
import { harbourWalk } from "../maple/s2-walk";
import { shade, lookout } from "../maple/s2-sand";
import { lot } from "@/game/real/town/plan";
export { toursHut };

type P2 = [number, number];
const TEAK: RGB = hex("#8a5f3b"), PALE: RGB = hex("#c9ab80"), LIME: RGB = hex("#f6ecd8"), NAVY: RGB = hex(P.navy), RUST: RGB = hex(P.barn), SAND: RGB = hex("#efe3cb"), ROPE: RGB = hex("#dcc79f"), WHITE: RGB = hex("#f7f1e4"), IRON: RGB = [0.05, 0.048, 0.045], POLE: RGB = hex("#a58a66"), /** poles, piles and boards of `drift` are grey and brown by themselves */ GREY: RGB = hex("#c4b29e"), BULB: RGB = [2.3, 1.55, 0.72];
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// The hut on the west path also asks for a roof by its old name.
export function palmRoof(k:Kit,x0:number,z0:number,x1:number,z1:number,y:number,h:number,_old?:object){
  const w=x1-x0, d=z1-z0;
  k.at(x0,0,z1,0,()=>{
    // The beams sit well in from the eaves. Extend the four posts up to the slope.
    for(const x of [.9,w-.9]) for(const z of [.8,d-.8])
      k.box("drift",x,y+.06,-z,.15,h*1.6/d-.052,.15,{lm:3,skip:"bt"});
    gable(k,w,d,y,h,{roof:"cedar",mat:"cedar",over:0});
  });
}

/** A trunk as it grew, stripped of its bark, a little crooked. */
const trunk = (k: Kit, x: number, y0: number, z: number, y1: number, r = 0.12, seed = 1, tint: RGB = GREY) => { const q = rng(seed * 31 + 7), a = (q() - 0.5) * 0.05, b = (q() - 0.5) * 0.05; k.tube("drift", [[x, y0, z], [x + a, y0 + (y1 - y0) * 0.35, z + b], [x - a * 0.6, y0 + (y1 - y0) * 0.7, z - b], [x, y1, z]], (t) => r * (1.06 - 0.16 * t), 9, { tint, lm: 4, rot: true, off: [q() * 3, q() * 3] }); };
/** Weathered boards side by side with a finger's gap, each a little different; below them the dark. `along`: the boards run along z. */
function boards(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, along: boolean, seed: number, o: { screws?: number[]; w?: number; lm?: number } = {}) {
  const r = rng(seed), W = o.w ?? 0.145, L = along ? x1 - x0 : z1 - z0, n = Math.round(L / W), w = L / n; k.rect("deck", [x0, y - 0.034, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { tint: [0.14, 0.12, 0.1], lm: 2 });
  for (let i = 0; i < n; i++) { const c = (along ? x0 : z0) + (i + 0.5) * w, e0 = r() * 0.03, e1 = r() * 0.03, g = 0.96 + r() * 0.32, t: RGB = [g * (1 + (r() - 0.5) * 0.06), g, g * (1 + (r() - 0.5) * 0.08)], lx = along ? w - 0.009 : x1 - x0 + e0 + e1, lz = along ? z1 - z0 + e0 + e1 : w - 0.009, cx = along ? c : (x0 + x1) / 2 + (e1 - e0) / 2, cz = along ? (z0 + z1) / 2 + (e1 - e0) / 2 : c, off: P2 = [r() * 4, r() * 4];
    k.rect("drift", [cx - lx / 2, y, cz + lz / 2], [lx, 0, 0], [0, 0, -lz], { tint: [t[0] * 0.88, t[1] * 0.81, t[2] * 0.73], lm: o.lm ?? 6, off, rot: along }); if (along) { k.rect("drift", [cx - lx / 2, y - 0.034, cz + lz / 2], [lx, 0, 0], [0, 0.034, 0], { tint: [t[0] * 0.8, t[1] * 0.7, t[2] * 0.58], lm: 2, off, noCast: true }); } else for (const s of [1, -1]) k.rect("drift", s > 0 ? [cx + lx / 2, y - 0.034, cz + lz / 2] : [cx - lx / 2, y - 0.034, cz - lz / 2], [0, 0, s > 0 ? -lz : lz], [0, 0.034, 0], { tint: [t[0] * 0.8, t[1] * 0.7, t[2] * 0.58], lm: 2, off, noCast: true });
    for (const s of o.screws ?? []) for (const d of [-0.035, 0.035]) { const X = along ? c + d : s, Z = along ? s : c + d; k.rect("rubber", [X - 0.006, y + 0.0012, Z + 0.006], [0.012, 0, 0], [0, 0, -0.012], { tint: [0.1, 0.08, 0.07], lm: 0.4, fine: true, pc: true, noCast: true }); } }
}
/** One continuous timber, black at the foot and salt-bleached above the tide. */
function pile(k: Kit, x: number, z: number, y1: number, r = 0.15, seed = 1) {
  const q = rng(seed * 17 + 3), l = (q() - .5) * .04, tide = .025 + q() * .047;
  const n = y1 > .5 ? 10 : 8;
  k.tube("drift", [[x+l,-1.9,z],[x+l*.6,-.12,z],[x+l*.5,tide,z],[x,y1,z]], r, n, {
    tint: mul(GREY,.74+q()*.22), rot:true, lm:3, off:[q()*3,q()*2],
    shade: [.07,.12,.43,1].flatMap(v => Array(n+1).fill(v))
  });
  if (y1 > .5) k.lathe("drift",x,y1,z,[[r,0],[r*.82,.03],[0,.035]],n,{tint:GREY,lm:2});
}
/** Two ropes from post to post, held by iron eyes. */
function ropes(k: Kit, P: P2[], y: number, r = 0.15) { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (const h of [0.44, 0.84]) { const A: V3 = [a[0] + u[0] * (r + 0.03), y + h, a[1] + u[1] * (r + 0.03)], B: V3 = [b[0] - u[0] * (r + 0.03), y + h, b[1] - u[1] * (r + 0.03)]; k.tube("cloth", Array.from({ length: 7 }, (_, j): V3 => { const t = j / 6, s = mix(A, B, t); return [s[0], s[1] - Math.sin(t * Math.PI) * 0.065 * L * 0.5, s[2]]; }), 0.019, 6, { tint: mul(ROPE, 0.86), lm: 1.2, off: [-2, 0] }); for (const [q, s] of [[A, -1], [B, 1]] as [V3, number][]) k.tube("steel", [[q[0] + u[0] * s * 0.045, q[1], q[2] + u[1] * s * 0.045], [q[0], q[1], q[2]]], 0.024, 6, { tint: [0.12, 0.092, 0.068], lm: 0.5, fine: true }); } } }
/** A dining chair of round wood with a curved back and a seat of cord; looks to +z. */
function chair(k: Kit, x: number, z: number, rot: number, pad: RGB, wood: RGB = PALE, y = 0) { k.at(x, y, z, rot, () => { for (const s of [-1, 1]) { k.tube("wood", [[s * 0.2, 0, 0.2], [s * 0.19, 0.44, 0.18]], 0.018, 6, { rot: true, tint: wood, lm: 1.5 }); k.tube("wood", [[s * 0.2, 0, -0.22], [s * 0.19, 0.44, -0.18], [s * 0.2, 0.68, -0.21]], 0.018, 6, { rot: true, tint: wood, lm: 1.5 }); k.tube("wood", [[s * 0.195, 0.2, 0.19], [s * 0.195, 0.2, -0.2]], 0.011, 5, { rot: true, tint: wood, lm: 0.6, fine: true, pc: true }); } k.box("wood", 0, 0.41, 0, 0.42, 0.035, 0.4, { tint: wood, lm: 3, bevel: 0.01 }); k.box("cloth", 0, 0.445, 0.005, 0.39, 0.04, 0.37, { tint: pad, lm: 4, bevel: 0.016 }); const B = (h: number, o: number): V3[] => Array.from({ length: 9 }, (_, i): V3 => { const a = -1.75 + (i / 8) * 3.5; return [Math.sin(a) * 0.235, h, -0.03 - Math.cos(a) * (0.2 + o)]; }); k.tube("wood", B(0.69, 0.02), 0.02, 6, { rot: true, tint: wood, lm: 2 }); for (const s of [-0.55, 0, 0.55]) k.tube("wood", [[Math.sin(s) * 0.16, 0.44, -0.17], [Math.sin(s) * 0.225, 0.69, -0.03 - Math.cos(s) * 0.22]], 0.012, 5, { rot: true, tint: wood, lm: 0.6, fine: true, pc: true }); }); }
/** What stands on a table that waits for guests or has some: plates, glasses, a lime, salsa, a candle in a glass. */
function laid(k: Kit, y: number, r: number, seed: number, n = 4) { const q = rng(seed); k.with({ fine: true, pc: true, noCast: true }, () => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + 0.4, X = Math.cos(a) * r * 0.62, Z = Math.sin(a) * r * 0.62; k.lathe("gloss", X, y, Z, [[0.05, 0], [0.105, 0.012], [0.1, 0.014], [0, 0.006]], 14, { tint: i % 2 ? hex("#e9e2d2") : hex("#4f8f8c"), lm: 2 }); k.lathe("gloss", X + Math.cos(a + 1.2) * 0.14, y, Z + Math.sin(a + 1.2) * 0.14, [[0.026, 0], [0.032, 0.11], [0.029, 0.11], [0, 0.085]], 9, { tint: [hex("#d9a441"), hex("#e9e6da"), hex("#a9d2c4"), hex("#c8402f")][Math.floor(q() * 4)], lm: 1 }); } k.lathe("gloss", 0.03, y, -0.02, [[0.03, 0], [0.034, 0.08], [0.031, 0.08], [0, 0.03]], 10, { tint: hex("#f2dca0"), lm: 1 }); k.lathe("clay", -0.07, y, 0.05, [[0.03, 0], [0.05, 0.03], [0.046, 0.032], [0, 0.016]], 10, { tint: hex("#a5341f"), lm: 1 }); }); }
/** Where the chairs of such a table stand (in the town, or in the frame it is built in), and which way they look. */
export function seatsAt(x: number, z: number, seed: number, chairs = 4, r = 0.42): { x: number; z: number; rot: number }[] { const q = rng(seed), t = q() * 1.5; return Array.from({ length: chairs }, (_, i) => { const a = (i / chairs) * 6.283 + (q() - 0.5) * 0.35, d = r + 0.27 + q() * 0.14, u = Math.sin(a) * d, w = Math.cos(a) * d, C2 = Math.cos(t), S = Math.sin(t); return { x: x + u * C2 + w * S, z: z - u * S + w * C2, rot: t + a + Math.PI + (q() - 0.5) * 0.25 }; }); }
/** A round table on an iron foot with chairs round it. */
function dine(k: Kit, x: number, z: number, y: number, seed: number, pad: RGB, chairs = 4, r = 0.42) { const q = rng(seed), t = q() * 1.5; k.at(x, y, z, t, () => { k.lathe("wood", 0, 0.715, 0, [[0, 0], [r - 0.02, 0], [r, 0.012], [r, 0.03], [r - 0.012, 0.038], [0, 0.038]], 26, { tint: mul(PALE, 1.12), lm: 7 }); k.lathe("steel", 0, 0, 0, [[0.23, 0], [0.225, 0.014], [0.05, 0.035], [0.026, 0.07], [0.026, 0.66], [0.12, 0.7], [0.12, 0.716]], 14, { tint: IRON, lm: 2 }); laid(k, 0.754, r, seed + 5, chairs); for (let i = 0; i < chairs; i++) { const a = (i / chairs) * 6.283 + (q() - 0.5) * 0.35, d = r + 0.27 + q() * 0.14; chair(k, Math.sin(a) * d, Math.cos(a) * d, a + Math.PI + (q() - 0.5) * 0.25, pad); } }); }
/** A parasol of thin cloth on ribs: it sags between them, its edge has a small valance. */
export function parasol(k: Kit, x: number, z: number, y: number, R: number, a: RGB, b: RGB, o: { h?: number; foot?: boolean; tilt?: number } = {}) {
  const seed = beatOf(k, x, z), lee = leeOf(k), puff = { amp: 0.05, how: "lift", seed } as const, h = o.h ?? 2.5, n = 8, m = 4, at2 = (i: number, j: number): V3 => { const g = -(i / (n * m)) * 6.2832, f = (i % m) / m, dip = Math.sin(f * Math.PI), d = [0.05, 0.4, 0.75, 1][j], q = R * d * (1 - dip * 0.055 * d), t = o.tilt ?? 0; const X = Math.cos(g) * q; return [x + X, y + h - 0.02 - d * d * 0.2 - d * 0.26 - dip * 0.045 * d - X * t, z + Math.sin(g) * q]; };
  k.tube("wood", [[x, y + (o.foot ? 0.02 : 0.74), z], [x, y + h + 0.06, z]], 0.021, 8, { rot: true, tint: PALE, lm: 2 }); k.lathe("wood", x, y + h + 0.05, z, [[0.03, 0], [0.034, 0.03], [0.018, 0.07], [0, 0.1]], 8, { tint: TEAK, lm: 0.6, fine: true, pc: true }); if (o.foot) { k.lathe("concrete", x, y, z, [[0.27, 0], [0.27, 0.05], [0.25, 0.075], [0.05, 0.085], [0.04, 0.2], [0, 0.2]], 18, { tint: [0.95, 0.93, 0.9], lm: 3 }); }
  for (let i = 0; i < n; i++) { const c = i % 2 ? b : a, I = Array.from({ length: m + 1 }, (_, q) => i * m + q), rows = [3, 2, 1, 0].map((j) => I.map((q) => at2(q, j))); k.grid("cloth", rows, { tint: c, lm: 5, sway: puff }); k.grid("cloth", rows.map((l) => l.map(([X, Y, Z]): V3 => [X, Y - 0.006, Z])), { tint: mul(c, 0.92), lm: 4, flip: true, noCast: true, sway: puff }); const e = I.map((q) => at2(q, 3)), low = e.map(([X, Y, Z], q): V3 => [X, Y - 0.09 - (q % 2 ? 0.035 : 0), Z]); k.grid("cloth", [low, e], { tint: mul(c, 0.96), lm: 2, noCast: true, sway: { amp: 0.055, seed, dir: lee } }); k.grid("cloth", [low, e], { tint: mul(c, 0.7), lm: 1, noCast: true, flip: true, sway: { amp: 0.055, seed, dir: lee } });
    const g = -(i / n) * 6.2832, C2 = Math.cos(g), S = Math.sin(g), p = (d: number, o2: number): V3 => { const X = C2 * R * d; return [x + X, y + h - 0.02 - d * d * 0.2 - d * 0.26 - o2 - X * (o.tilt ?? 0), z + S * R * d]; }; k.tube("wood", [p(0.05, 0.016), p(0.5, 0.016), p(0.985, 0.016)], 0.008, 4, { rot: true, tint: PALE, lm: 0.6, noCast: true, fine: true, pc: true }); k.tube("wood", [[x + C2 * 0.03, y + h - 0.62, z + S * 0.03], p(0.52, 0.02)], 0.007, 4, { rot: true, tint: PALE, lm: 0.5, noCast: true, fine: true, pc: true }); } k.lathe("wood", x, y + h - 0.66, z, [[0.034, 0], [0.034, 0.07]], 8, { tint: TEAK, lm: 0.5, fine: true, pc: true, noCast: true });
}
/** Warm bulbs on a cable between two points. */
function bulbs(k: Kit, a: V3, b: V3, sag: number, n: number) { const f = (t: number): V3 => { const p = mix(a, b, t); return [p[0], p[1] - Math.sin(t * Math.PI) * sag, p[2]]; }; STRINGS.push({ a: k.place(a).p, b: k.place(b).p, sag, n, s: 1 }); k.tube("rubber", Array.from({ length: 13 }, (_, i) => f(i / 12)), 0.007, 4, { tint: [0.03, 0.03, 0.03], lm: 0.6, gone: true }); k.with({ fine: true, noCast: true, gone: true }, () => { for (let i = 0; i < n; i++) { const p = f((i + 0.5) / n); k.lathe("rubber", p[0], p[1] - 0.05, p[2], [[0.014, 0], [0.014, 0.05]], 6, { tint: [0.04, 0.04, 0.04], lm: 0.3 }); k.lathe("glow", p[0], p[1] - 0.105, p[2], [[0, 0], [0.022, 0.012], [0.029, 0.032], [0.014, 0.06]], 8, { tint: BULB, lm: 0.3 }); } }); }
/** A painted board that hangs on two chains from y1. */
function hung(k: Kit, x: number, y: number, z: number, w: number, h: number, y1: number, s: Omit<Sign, "p" | "rot" | "w" | "h">) { k.box("wood", x, y, z, w + 0.12, h + 0.12, 0.06, { tint: hex(s.edge), lm: 7, bevel: 0.015, skip: "" }); for (const d of [1, -1]) { const q = k.place([x, y + 0.06 + h / 2, z + d * 0.034]); SIGNS.push({ ...s, p: q.p, rot: q.rot + (d > 0 ? 0 : Math.PI), w, h }); } for (const e of [-1, 1]) k.tube("steel", [[x + e * w * 0.4, y + h + 0.11, z], [x + e * w * 0.4, y1, z]], 0.011, 5, { tint: [0.12, 0.11, 0.1], lm: 0.6 }); }

/** The way out, two terraces and the deck on its piles. */
export function elMuelle(k: Kit) {
  const Y = 0.32, beam = (a: V3, b: V3, h = 0.17, w = 0.11) => { const dx = Math.abs(b[0] - a[0]), dz = Math.abs(b[2] - a[2]); k.box("drift", (a[0] + b[0]) / 2, a[1] - h, (a[2] + b[2]) / 2, Math.max(w - 0.01, dx), h, Math.max(w, dz), { tint: mul(GREY, 0.62), lm: 2.5, skip: "" }); };
  // ---- the ways: boards across the walk, along the terraces, across the big deck
  boards(k, -31.5, -74.2, -28.5, -64, 0.3, false, 1, { screws: [-31.36, -30, -28.64], lm: 8 }); boards(k, -40.6, -71.6, -31.5, -68.6, Y, true, 2, { lm: 6, screws: [-68.75, -71.45] }); boards(k, -28.5, -71.6, -19.4, -68.6, Y, true, 3, { lm: 6, screws: [-68.75, -71.45] });
  boards(k, -40.6, -74.05, -19.4, -73.9, Y, false, 4, { lm: 4 }); k.rect("deck", [-40.6, Y, -74.05], [21.2, 0, 0], [0, 0, -13.05], { lm: 5, tint: [1.0, 0.98, 0.95], noCast: true }); k.rect("deck", [-40.6, Y - 0.06, -87.1], [21.2, 0, 0], [0, 0, 13.2], { lm: 1.5, tint: [0.4, 0.36, 0.32] });
  for (const [x0, z0, x1, z1] of [[-31.44, -74.1, -28.56, -64.06], [-40.55, -71.55, -31.55, -68.65], [-28.45, -71.55, -19.45, -68.65]]) { const t = Y - 0.036; beam([x0, t, z0], [x1, t, z0]); beam([x0, t, z1], [x1, t, z1]); beam([x0, t, z0], [x0, t, z1]); beam([x1, t, z0], [x1, t, z1]); for (let x = x0 + 1.7; x < x1 - 0.5; x += 1.75) beam([x, t - 0.02, z0], [x, t - 0.02, z1], 0.14, 0.07); }
  // Keep the 6 cm board ends visible. Set the heavy girders back in the shadow of the deck.
  const edge={tint:mul(GREY,.88),lm:3};
  for (const sign of [-1,1]) {
    k.rect("drift",[-30-10.6*sign,.26,-80.5+6.6*sign],[21.2*sign,0,0],[0,.06,0],edge);
    k.rect("drift",[-30+10.6*sign,.26,-80.5+6.6*sign],[0,0,-13.2*sign],[0,.06,0],edge);
  }
  for (const z of [-86.74,-84.2,-80.8,-77.4,-74.16]) beam([-40.46,.262,z],[-19.54,.262,z],.15,.17);
  for (const x of [-40.24,-19.76]) beam([x,.264,-87],[x,.264,-74],.14,.17);
  // (slats down to the sand where one could look under the terraces)
  for (const [x0, x1] of [[-40.6, -31.6], [-28.4, -19.4]]) { const n = Math.round((x1 - x0) / 0.16); for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / n; if (x > -32.6 && x < -27.4) continue; k.rect("drift", [x - 0.066, -0.14, -68.575], [0.132, 0, 0], [0, 0.42, 0], { tint: mul(GREY, 0.7 + ((i * 7) % 5) * 0.09), lm: 3, rot: true, off: [i * 0.7, i] }); } k.rect("rubber", [x0, -0.14, -68.6], [x1 - x0, 0, 0], [0, 0.42, 0], { tint: [0.03, 0.025, 0.02], lm: 1, noCast: true }); } for (const [x, s] of [[-40.62, -1], [-19.38, 1]]) for (let i = 0; i < 18; i++) k.rect("drift", s > 0 ? [x, -0.24, -68.62 - i * 0.165] : [x, -0.24, -68.75 - i * 0.165], [0, 0, s > 0 ? -0.135 : 0.135], [0, 0.52, 0], { tint: mul(GREY, 0.7 + ((i * 7) % 5) * 0.09), lm: 3, rot: true, off: [i * 0.7, i] });
  // ---- piles: thick ones round the edges, their heads above the boards to carry the ropes
  let s = 1; const top = Y + 0.98, W: P2[] = [[-40.45, -73.95], [-40.45, -77.2], [-40.45, -80.5], [-40.45, -83.8], [-40.45, -86.95], [-36.8, -86.95], [-33.4, -86.95], [-30, -86.95], [-26.6, -86.95], [-23.2, -86.95], [-19.55, -86.95], [-19.55, -83.8], [-19.55, -80.5], [-19.55, -77.2], [-19.55, -73.95]]; for (const [x, z] of W) pile(k, x, z, top, z > -78 ? .15 : .175, s++); ropes(k, W, Y);
  const N1: P2[] = [[-40.45, -73.95], [-37.4, -73.95], [-34.4, -73.95], [-31.62, -73.95]], N2: P2[] = [[-28.38, -73.95], [-25.6, -73.95], [-22.6, -73.95], [-19.55, -73.95]]; for (const [x, z] of [...N1.slice(1), ...N2.slice(0, 3)]) pile(k, x, z, top, 0.14, s++); ropes(k, N1, Y, 0.14); ropes(k, N2, Y, 0.14);
  const T1: P2[] = [[-40.45, -68.75], [-40.45, -71.45], [-37.4, -71.45], [-34.4, -71.45], [-31.62, -71.45]], T2: P2[] = [[-28.38, -71.45], [-25.6, -71.45], [-22.6, -71.45], [-19.55, -71.45], [-19.55, -68.75]]; for (const [x, z] of [...T1, ...T2]) pile(k, x, z, top, 0.14, s++); ropes(k, T1, Y, 0.14); ropes(k, T2, Y, 0.14); for (const x of [-31.62, -28.38]) ropes(k, [[x, -71.45], [x, -73.95]], 0.3, 0.14);
  for (const x of [-37.2, -33.6, -30, -26.4, -22.8]) for (const z of [-77.4, -80.8, -84.2]) pile(k, x, z, .26, .15, s++); for (const x of [-30.9, -29.1]) for (const z of [-65.6, -68, -70.4, -72.8]) pile(k, x, z, .27, .12, s++);
  // Short knees land under the planks on either side of each pile. The outboard
  // rubbing timbers run unbroken past the edge, with an iron strap above the deck.
  for (let i=0; i<W.length; i++) {
    const [x,z]=W[i];
    for (const j of [i-1,i+1]) if (W[j]) {
      const [u,v]=W[j], dx=Math.sign(u-x), dz=Math.sign(v-z);
      k.tube("drift",[[x,-.15,z],[x+dx*.79,.213,z+dz*.79]],.085,4,{rot:true,tint:mul(GREY,.85),lm:2});
    }
    // Leave the shoreward bays flush where people come in from the boat.
    if (z > -78) continue;
    const dx=Math.abs(x+30)>10 ? Math.sign(x+30) : 0, dz=z < -86 ? -1 : 0;
    const h=.82+(i*7%5)*.064, d=.239/Math.hypot(dx,dz), u=x+d*dx, v=z+d*dz;
    k.box("drift",u,-1.36,v,.18,h+1.36,.18,{rot:true,tint:mul(GREY,.69+(i%3)*.07),lm:3});
    k.box("steel",u,h-.137,v,.191,.064,.191,{tint:IRON,lm:2,skip:""});
  }
  // The posts at the head of the wharf carry the sign and the two strings of lights.
  for(const x of [-31.9,-28.1]){
    k.box("trim",x,.15,-64.75,.235,3.239,.235,{tint:WHITE,lm:5});
    k.box("trim",x,.152,-64.75,.281,.612,.281,{tint:NAVY,lm:4});
    k.box("trim",x,3.39,-64.75,.302,.073,.302,{tint:WHITE,lm:3,skip:""});
  }
  k.box("trim",-30,3.104,-64.75,4.52,.207,.19,{tint:WHITE,lm:4,skip:""});
  hung(k,-30,2.273,-64.75,3.069,.532,3.151,{text:"The Pier",bg:P.navy,fg:P.white,edge:P.cream,font:"script"});
  pierGear(k);
  // ---- terraces: tables with parasols, warm bulbs from post to post
  for (const [x, z, q, c] of [[-38.1, -70.05, 81, NAVY], [-34.4, -70.15, 82, RUST], [-25.7, -70.05, 83, NAVY], [-21.9, -70.15, 84, RUST]] as [number, number, number, RGB][]) { dine(k, x, z, Y, q, c === NAVY ? SAND : NAVY); parasol(k, x, z, Y, 1.42, q%2?NAVY:SAND, q%2?hex("#293f5d"):WHITE); }
  const H = 3.05, Q: P2[] = [[-40.45, -68.75], [-31.95, -68.75], [-28.05, -68.75], [-19.55, -68.75]]; for (const [x, z] of [[-31.95, -68.75], [-28.05, -68.75]]) trunk(k, x, -0.2, z, H + 0.1, 0.085, 9 + x); for (const [x, z] of [Q[0], Q[3]]) trunk(k, x, top - 0.1, z, H + 0.1, 0.07, 4 + x); for (const x of [-40.45, -31.62, -28.38, -19.55]) trunk(k, x, top - 0.1, -71.45, H + 0.1, 0.07, 14 + x);
  bulbs(k, [Q[0][0], H, Q[0][1]], [Q[1][0], H, Q[1][1]], 0.4, 14); bulbs(k, [-40.45, H, -71.45], [-31.62, H, -71.45], 0.4, 14); bulbs(k, [Q[2][0], H, Q[2][1]], [Q[3][0], H, Q[3][1]], 0.4, 14); bulbs(k, [-28.38, H, -71.45], [-19.55, H, -71.45], 0.4, 14); bulbs(k, [-31.95, H, -68.75], [-28.05, H, -68.75], 0.18, 7); bulbs(k, [-31.95, H, -68.75], [-31.9, 3.3, -64.8], 0.2, 7); bulbs(k, [-28.05, H, -68.75], [-28.1, 3.3, -64.8], 0.2, 7);
  // ---- the house: x 0 to 18 along its front, z 0 to -12
  at(k, lot("pier"), () => {
    k.rect("deck", [0.1, 0.012, -0.1], [17.8, 0, 0], [0, 0, -11.8], { lm: 7, noCast: true, tint: [1.12, 1.06, 0.98], rot: true });
    pierHouse(k);
    // The kitchen in the back right corner, the hood and its brick chimney.
    const kx = 13;
    k.rect("gloss", [kx + 0.1, 0.9, -11.706], [4.7, 0, 0], [0, 1.5, 0], { tint: hex("#95a5a4"), lm: 5 }); k.rect("gloss", [17.706, 0.9, -11.7], [0, 0, 4.4], [0, 1.5, 0], { tint: hex("#95a5a4"), lm: 5 }); k.box("steel", 15.4, 0, -11.35, 4.3, 0.92, 0.72, { tint: [0.52, 0.53, 0.53], lm: 5 }); k.box("trim", 15.2, 0, -8.1, 4.2, 1.02, 0.55, { tint: NAVY, lm: 5 }); k.box("wood", 15.2, 1.02, -8.1, 4.4, 0.05, 0.75, { tint: PALE, lm: 6, bevel: 0.012, skip: "" });
    k.grid("redbrick", ([[1.05, 1.95, 0.75], [1.05, 2.15, 0.75], [0.42, 3.1, 0.42], [0.42, 7.0, 0.42]] as V3[]).map(([a, y, d]): V3[] => [[15.6 - a, y, -11.3 + d], [15.6 + a, y, -11.3 + d], [15.6 + a, y, -11.3 - d * 0.52], [15.6 - a, y, -11.3 - d * 0.52], [15.6 - a, y, -11.3 + d]]), { tint: LIME, lm: 4 }); k.box("wood", 15.6, 1.9, -10.95, 2.2, 0.1, 1.1, { tint: TEAK, lm: 3, skip: "" }); k.box("stucco", 15.6, 1.98, -11.1, 1.9, 0.16, 1.0, { tint: [0.1, 0.09, 0.08], lm: 1, skip: "" }); k.box("redbrick", 15.6, 6.72, -11.214, .931, .105, .758, { lm: 3, skip: "" });
    k.box("hammered", 15.6, 7, -11.214, 1.05, .095, .85, { lm: 3, skip: "" });
    for(const x of [15.3,15.9]) k.lathe("clay",x,7.095,-11.214,[[.166,0],[.151,.262],[.175,.276],[.175,.323],[.131,.323],[.127,0]],10,{tint:C.clay,lm:3});
    airs(k,"chimney",[15.3,7.421,-11.214]);
    airs(k,"pot",[14.75,1.17,-11.3],.9);
    // The chowder pot sits on the first ring. Stack the bowls on a shelf beside the hood.
    for(const x of [14.75,15.44,16.13]){
      k.lathe("steel",x,.92,-11.3,[[.237,0],[.23,.009],[.174,.009],[.173,0]],10,{tint:IRON,lm:1});
      k.tube("steel",[[x,.811,-11.01],[x,.811,-10.93]],.041,7,{tint:IRON,lm:1});
    }
    for(const x of [13.806,14.863,15.92,16.977]){
      k.box("steel",x,.103,-10.978,1.026,.568,.032,{tint:[.43,.44,.44],lm:3});
      k.tube("steel",[[x-.267,.568,-10.97],[x-.256,.568,-10.895],[x+.256,.568,-10.895],[x+.267,.568,-10.97]],.016,6,{lm:1,tint:IRON});
    }
    k.box("drift",13.817,1.38,-11.518,1.127,.047,.388,{lm:3,skip:""});
    for(const x of [13.416,14.218]) k.tube("steel",[[x,1.182,-11.73],[x,1.392,-11.364]],.019,5,{lm:1,tint:IRON});
    for(const x of [13.478,13.814,14.152]) for(let i=0;i<2;i++)
      k.lathe("gloss",x,1.427+i*.048,-11.514,[[0,0],[.079,0],[.124,.077],[.121,.083],[.113,.083],[.067,.014],[0,.014]],10,
        {tint:i?WHITE:NAVY,lm:1,fine:true,pc:true});
    // the bar at the back, its bottles against the sea, stools before it
    k.box("trim", 7.6, 0, -9.7, 6.2, 1.05, 0.6, { tint: NAVY, lm: 6, skip: "b" }); for (let i = 0; i < 20; i++) k.box("trim", 4.65 + i * 0.31, 0.05, -9.385, 0.27, 0.95, 0.03, { tint: mul(NAVY, 0.95 + (i % 3) * 0.12), lm: 3, bevel: 0.005, skip: "nb" }); k.box("wood", 7.6, 1.05, -9.66, 6.45, 0.06, 0.8, { tint: mul(PALE, 1.1), lm: 8, bevel: 0.014, skip: "" }); for (let i = 0; i < 6; i++) { const x = 5.1 + i * 1.0; k.lathe("wood", x, 0.7, -8.95, [[0, 0], [0.16, 0], [0.18, 0.02], [0.17, 0.05], [0, 0.055]], 14, { tint: PALE, lm: 3 }); for (let j = 0; j < 4; j++) { const a = j * 1.571 + 0.4; k.tube("wood", [[x + Math.cos(a) * 0.2, 0, -8.95 + Math.sin(a) * 0.2], [x + Math.cos(a) * 0.1, 0.71, -8.95 + Math.sin(a) * 0.1]], 0.016, 5, { rot: true, tint: TEAK, lm: 1 }); } k.tube("wood", Array.from({ length: 9 }, (_, j): V3 => [x + Math.cos(j * 0.7854) * 0.17, 0.28, -8.95 + Math.sin(j * 0.7854) * 0.17]), 0.009, 5, { rot: true, tint: TEAK, lm: 0.6, fine: true, pc: true }); }
    k.box("trim",7.6,0,-11.526,5.403,.94,.421,{tint:NAVY,lm:3});
    k.box("drift",7.6,.94,-11.524,5.49,.051,.486,{lm:4,skip:""});
    for (const x of [5.0, 7.6, 10.2]) k.box("wood", x, 0.95, -11.616, 0.07, 1.62, 0.26, { tint: TEAK, lm: 3 }); for (const y of [1.34, 1.78, 2.22, 2.54]) k.box("wood", 7.6, y, -11.616, 5.3, 0.035, 0.28, { tint: PALE, lm: 4, skip: "" }); for (const y of [1.335, 1.775, 2.215]) k.rect("gloss", [5.05, y - 0.002, -11.498], [5.1, 0, 0], [0, 0, 0.03], { tint: [1.9, 1.5, 0.95], lm: 0.5, flip: true, noCast: true }); k.rect("gloss", [14.7, 1.89, -10.6], [1.8, 0, 0], [0, 0, -0.5], { tint: [1.6, 1.4, 1.1], lm: 0.5, flip: true, noCast: true });
    // Leave room between batches and headroom on the shallow top shelf.
    const glass=["#785029","#556041","#3a4436","#915b2f","#c6b597","#603627"], batch=rng(5);
    k.with({fine:true,noCast:true,lm:1},()=>{
      for (const [row,y] of [1.375,1.815,2.255].entries()) for(let i=0;i<6;i++) {
        const n=3+Math.floor(batch()*3), q=.033+batch()*.009, t=(row===2?.203:.23)+batch()*(row===2?.057:.118);
        const tint=hex(glass[(i+row*2)%glass.length]);
        for(let j=0;j<n;j++){
          const x=5.13+i*.855+j*.123, z=-11.616+.047*(batch()-.5);
          if(Math.abs(x-7.6)<.09 || x>10.1) continue;
          k.lathe("gloss",x,y,z,[[q,0],[q,t*.6],[q*.35,t*.78],[q*.35,t],[0,t]],7,{tint});
          k.lathe("trim",x,y+t*.15,z,[[q+.005,0],[q+.005,t*.275]],7,{tint:hex(i%2?"#dfc99e":"#b9afa2"),pc:true});
        }
      }
    });
    k.with({ fine: true, noCast: true }, () => { for (let i = 0; i < 9; i++) k.lathe("gloss", 5.0 + i * 0.62 + (i % 2) * 0.1, 1.11, -9.6 + (i % 3) * 0.08, i % 3 ? [[0.03, 0], [0.036, 0.13], [0.032, 0.13], [0, 0.1]] : [[0.1, 0], [0.12, 0.12], [0.1, 0.12], [0, 0.05]], 10, { tint: hex(["#d5a469", "#d9e6df", "#b3694f"][i % 3]), lm: 1 }); });
    // tables, enamel shades, two slow fans, the slate by the door
    for (const [x, z, q, n] of [[2.7, -2.7, 71, 4], [2.6, -6.2, 72, 4], [6.0, -2.2, 73, 2], [10.4, -6.7, 74, 2], [12.2, -2.3, 75, 2], [15.4, -2.7, 76, 4], [15.5, -5.6, 77, 4], [2.6, -9.7, 78, 2]]) { dine(k, x, z, 0, q, [RUST, NAVY, SAND][q % 3], n, n > 2 ? 0.45 : 0.36); if (q !== 78) pendant(k, x, 2.15, z, under(x, z), n > 2 ? 1.05 : 0.8); } for (const x of [6.2, 7.6, 9.0]) pendant(k, x, 2.2, -9.5, under(x, -9.5), 0.7); for (const x of [6.9, 11.1]) { const y = 4.15; k.tube("steel", [[x, y, -5.9], [x, under(x, -5.9), -5.9]], 0.018, 6, { tint: IRON, lm: 0.6 }); k.lathe("steel", x, y - 0.14, -5.9, [[0.03, 0], [0.11, 0.03], [0.11, 0.12], [0.04, 0.15]], 12, { tint: IRON, lm: 1 }); for (let i = 0; i < 4; i++) k.at(x, y - 0.03, -5.9, i * 1.571 + x, () => k.box("wood", 0.48, 0, 0, 0.76, 0.014, 0.13, { tint: TEAK, lm: 1.5, skip: "", gone: true })); airs(k, "fan", [x, y - 0.03, -5.9]); } /* (their blades turn: life/) */
    k.at(10.941, 0, -0.706, 2.92, () => {
      for(const s of [-1,1]) k.box("wood",s*.26,.011,0,.033,.091,.03,{tint:TEAK,lm:2});
      k.box("wood", 0, 0.06, 0, 0.62, 0.95, 0.03, { tint: TEAK, lm: 4, skip: "" }); k.tube("wood", [[0.26, 0.0, -0.34], [0.26, 0.9, -0.02]], 0.014, 5, { rot: true, tint: TEAK, lm: 0.6 }); k.tube("wood", [[-0.26, 0.0, -0.34], [-0.26, 0.9, -0.02]], 0.014, 5, { rot: true, tint: TEAK, lm: 0.6 }); const q = k.place([0, 0.55, 0.017]); SIGNS.push({ p: q.p, rot: q.rot, w: 0.54, h: 0.82, text: "Today", sub: "Clam chowder", bg: "#26302e", fg: "#f5efe2", edge: "#8a5f3b" }); });
  }, 0.34);
}

// ------------------------------------------------------------------------------------------------ on the sand
const PADS: RGB[] = [SAND, hex("#2f8f8a"), SAND, RUST, hex("#e6b04a")];
/** A lounger, its head towards z: a frame with slats, a pad with piping, the back up on its strut, a towel on every other one. */
export function lounger(k: Kit, r: () => number, pad?: RGB) {
  const T = pad ?? PADS[Math.floor(r() * 5)], W = PALE; for (const e of [-1, 1]) { k.box("wood", e * 0.31, 0.21, 0.36, 0.045, 0.085, 1.92, { tint: W, lm: 3, skip: "", bevel: 0.006 }); for (const q of [-0.5, 1.1]) k.box("wood", e * 0.31, -0.05, q, 0.05, 0.27, 0.05, { tint: W, lm: 1.5 }); } for (let i = 0; i < 8; i++) k.box("wood", 0, 0.268, -0.54 + i * 0.165, 0.6, 0.022, 0.11, { tint: mul(W, 0.95 + (i % 3) * 0.07), lm: 2, skip: "", noCast: true }); k.box("wood", 0, 0.225, -0.585, 0.62, 0.07, 0.04, { tint: W, lm: 2, skip: "" }); k.box("wood", 0, 0.225, 1.3, 0.62, 0.07, 0.04, { tint: W, lm: 2, skip: "" });
    const B = (t: number, u: number, o: number): V3 => [u, 0.29 + t * 0.47 + o * 0.8, 0.72 + t * 0.6 - o * 0.6]; for (let i = 0; i < 5; i++) { const t = 0.06 + i * 0.22; k.grid("wood", [[B(t, 0.29, 0), B(t, -0.29, 0)], [B(t + 0.14, 0.29, 0), B(t + 0.14, -0.29, 0)]], { tint: mul(W, 0.95 + (i % 2) * 0.08), lm: 2 }); } for (const e of [-1, 1]) { k.tube("wood", [B(0, e * 0.285, 0), B(1.08, e * 0.285, 0)], 0.018, 5, { rot: true, tint: W, lm: 1.5 }); k.tube("wood", [B(0.62, e * 0.27, -0.01), [e * 0.27, 0.27, 1.2]], 0.012, 4, { rot: true, tint: W, lm: 0.6 }); }
    k.box("cloth", 0, 0.29, 0.1, 0.56, 0.055, 1.22, { tint: T, lm: 5, bevel: 0.022, skip: "b" }); const P = [0, 0.35, 0.7, 1.04]; k.grid("cloth", P.map((t) => [-0.28, 0, 0.28].map((u): V3 => B(t, u, u ? 0.045 : 0.068))), { tint: T, lm: 5, flip: true }); for (const e of [-1, 1]) k.grid("cloth", P.map((t): V3[] => (e > 0 ? [B(t, 0.28, 0.045), B(t, 0.28, 0.004)] : [B(t, -0.28, 0.004), B(t, -0.28, 0.045)])), { tint: mul(T, 0.9), lm: 2 }); k.grid("cloth", [[B(1.04, -0.28, 0.045), B(1.04, 0.28, 0.045)], [B(1.04, -0.28, 0.0), B(1.04, 0.28, 0.0)]], { tint: mul(T, 0.9), lm: 1 });
    if (r() < 0.55) { const c = hex(["#e4007c", "#1f8fb0", "#f2b53a", "#5aa27c"][Math.floor(r() * 4)]), f = (Z: number, d: number): V3[] => [-0.345, -0.31, -0.29, 0, 0.29, 0.31, 0.345].map((u, i): V3 => [u, i === 0 || i === 6 ? 0.352 - d : i === 1 || i === 5 ? 0.35 : 0.354, Z + (i % 2) * 0.01]); for (let i = 0; i < 6; i++) k.grid("cloth", [f(-0.05 - i * 0.075, 0.16), f(-0.05 - (i + 1) * 0.075, 0.16)], { tint: i % 2 ? WHITE : c, lm: 4, noCast: true }); }
}
export { shade };
/** A towel spread on the sand, its corners a little up, with a book, sandals or a hat on it. */
export function towel(k: Kit, x: number, z: number, rot: number, c: string, seed: number) {
  const r = rng(seed); k.at(x, groundY(x, z) + 0.012, z, rot, () => { const n = 9, m = 8, h = Array.from({ length: (n + 1) * (m + 1) }, (_, i) => { const e = i % (n + 1) === 0 || i % (n + 1) === n || i < n + 1 || i > (n + 1) * m - 1; return 0.004 + r() * (e ? 0.018 : 0.01); }), P = (i: number, j: number): V3 => [(i / n - 0.5) * 0.92, h[j * (n + 1) + i], (0.5 - j / m) * 1.75]; for (let i = 0; i < n; i++) k.grid("cloth", Array.from({ length: m + 1 }, (_, j) => [P(i, j), P(i + 1, j)]), { tint: i % 3 === 1 ? WHITE : hex(c), lm: 5 }); for (const s of [1, -1]) for (let i = 0; i < 16; i++) { const X = -0.43 + i * 0.0573; k.rect("cloth", [X, 0.004, s * 0.875 + (s > 0 ? 0.055 : 0)], [0.012, 0, 0], [0, 0, -0.055], { tint: WHITE, lm: 0.4, fine: true, pc: true, noCast: true }); }
    k.with({ fine: true, pc: true }, () => { k.at(0.2, 0.016, -0.35, 0.4, () => { k.box("cloth", 0, 0, 0, 0.14, 0.022, 0.2, { tint: hex("#2f6fa8"), lm: 1 }); }); for (const s of [0, 1]) k.at(-0.62 + s * 0.13, -0.004, 0.5 + s * 0.05, 0.2 + s * 0.25, () => { k.box("rubber", 0, 0, 0, 0.09, 0.02, 0.25, { tint: hex("#1f7f7c"), lm: 1, bevel: 0.008 }); for (const e of [-1, 1]) k.tube("rubber", [[0, 0.022, -0.06], [e * 0.03, 0.05, -0.01], [e * 0.04, 0.022, 0.05]], 0.006, 4, { tint: RUST, lm: 0.3 }); }); if (seed % 2) k.lathe("thatch", -0.15, 0.016, 0.45, [[0.21, 0.012], [0.2, 0], [0.115, 0.02], [0.105, 0.09], [0.07, 0.12], [0, 0.125]], 18, { tint: [1.7, 1.5, 1.15], lm: 2 }); }); });
}
/** A kayak for two: its middle at 0, `l` long along x, keel down. */
function kayak(k:Kit,l:number,c:RGB) {
  const n=14, w=(t:number)=>.36*Math.sin(Math.min(1,Math.max(.03,Math.min(t,1-t)*2.2))*Math.PI/2)**.8;
  const y=(t:number)=>.13*Math.abs(2*t-1)**3;
  const side=(t:number,a:number,h:number):V3=>[(t-.5)*l,y(t)+h,w(t)*a];
  const hull=[[0,0],[.6,.02],[.95,.13],[1,.22],[.8,.265],[0,.28]];
  for(const s of [-1,1]){
    k.grid("gloss",hull.map(([a,h])=>Array.from({length:n+1},(_,i)=>side(i/n,a*s,h))),{tint:c,lm:3,flip:s<0});
    const t=s>0?1:0;
    k.grid("gloss",hull.map(([a,h])=>[side(t,-a,h),side(t,a,h)]),{tint:c,lm:1,flip:s>0});
  }
  // The cockpits follow the curve of the deck.
  for(const mid of [.34,.62]){
    const oval=(r:number,h:number)=>Array.from({length:17},(_,i):V3=>{
      const a=i*Math.PI/8, t=mid+.268*r*Math.cos(a)/l, z=-.196*r*Math.sin(a);
      return [(t-.5)*l,y(t)+.28+h-.015*Math.abs(z)/(.8*w(t)),z];
    });
    k.grid("rubber",[oval(1,-.005),oval(1,.029),oval(.895,.031),oval(.878,.011),oval(0,.01)],
      {lm:2,tint:hex("#252628")});
  }
  for(const s of [-1,1]) {
    const t=.5+s*.371;
    k.tube("rope",[side(t-s*.054,-.62,.27),side(t,0,.294),side(t+s*.042,.608,.27)],.007,4,{tint:IRON,lm:1});
    k.tube("rope",[side(t-s*.054,.62,.27),side(t,0,.291),side(t+s*.042,-.608,.27)],.007,4,{tint:IRON,lm:1});
  }
}
/** A surfboard that stands or lies: length along y. */
export function surfboard(k: Kit, x: number, y: number, z: number, c: string, i: number, lean = 0) { const L = 2.0 + (i % 3) * 0.18, n = 16, w = (t: number) => 0.265 * Math.sin(Math.min(1, t * 1.9 + 0.08) * 1.5708) * Math.sqrt(Math.max(0, 1 - Math.max(0, t - 0.35) ** 2 * 2.2)) + 0.005; k.at(x, y, z, 0, () => { const P = (t: number, u: number, d: number): V3 => [u * w(t) + lean * t * L, t * L, 0.03 * d * (1 - Math.abs(u) ** 3) * (1 - (2 * t - 1) ** 6) - t * 0.16 + (t > 0.8 ? (t - 0.8) ** 2 * 1.4 : 0)]; for (const s of [1, -1]) k.grid("gloss", Array.from({ length: n + 1 }, (_, j) => [-1, -0.6, 0, 0.6, 1].map((u) => P(j / n, u, s))), { tint: s > 0 ? hex(c) : WHITE, lm: 4, flip: s < 0 }); k.grid("gloss", Array.from({ length: n + 1 }, (_, j) => [-0.03, 0.03].map((u): V3 => { const q = P(j / n, 0, 1); return [q[0] + u, q[1], q[2] + 0.01]; })), { tint: WHITE, lm: 1, noCast: true }); }); }
/** The original counter faces west. The boats hang on the east wall. */
export function laOla(k: Kit) {
  k.at(-44.3, groundY(-44.3, -68.15), -68.15, -Math.PI / 2, () => {
    boatHouse(k);
    const t=NAVY;
    k.box("wood", 0, -0.05, 1.7, 3.3, 1.07, 0.5, { tint: t, lm: 6 }); for (let i = 0; i < 21; i++) k.box("wood", -1.6 + i * 0.16, 0.02, 1.96, 0.135, 0.96, 0.025, { tint: mul(t, 0.9 + ((i * 5) % 4) * 0.08), lm: 2.5, bevel: 0.004, skip: "nb" }); k.box("wood", 0, 1.02, 1.7, 3.6, 0.055, 0.75, { tint: mul(PALE, 1.1), lm: 7, bevel: 0.012, skip: "" });
    [P.copper,P.navy,P.cream,P.blue,P.barn,P.white].forEach((c, i) => surfboard(k, -1.6 + i * 0.64, -.005, -1.68, c, i)); for (const y of [0.5, 1.35]) k.box("wood", 0, y, -1.9, 3.7, 0.05, 0.12, { tint: TEAK, lm: 2, skip: "" });
    // Two kayaks in cradles below the dory.
    for (const [y, c] of [[0.42, "#e8a13a"], [1.22, "#4c747d"]] as [number, string][]) { k.at(0, y, -2.545, 0, () => kayak(k, 3.3, hex(c))); for (const x of [-0.9, 0.9]) k.tube("wood", [[x, y + 0.24, -2.116], [x, y + 0.005, -2.179], [x, y + 0.005, -2.941], [x, y + 0.12, -2.98]], 0.022, 5, { rot: true, tint: TEAK, lm: 1 }); }
    // vests on hooks along the beam, a roll of rope, a jar for tips, wax
    k.with({ fine: true, pc: true }, () => { for (const [i, z] of [-1.2, -0.75, -0.3, 0.15].entries()) { const c = i % 2 ? hex("#e8a13a") : RUST; k.tube("cloth", [[1.95, 2.55, z], [1.95, 2.36, z]], 0.006, 4, { tint: ROPE, lm: 0.4 }); for (const e of [-1, 1]) k.box("cloth", 1.92, 1.82, z + e * 0.085, 0.09, 0.52, 0.14, { tint: c, lm: 2, bevel: 0.03, skip: "" }); k.box("cloth", 1.92, 2.0, z, 0.1, 0.03, 0.3, { tint: [0.04, 0.04, 0.04], lm: 0.5, skip: "" }); } k.lathe("gloss", -1.2, 1.075, 1.75, [[0.05, 0], [0.055, 0.13], [0.05, 0.13], [0, 0.05]], 12, { tint: hex("#dfe9e4"), lm: 1 }); k.box("cloth", 0.9, 1.075, 1.72, 0.22, 0.02, 0.3, { tint: WHITE, lm: 1 }); }); });
}
/** Between the fishermen's boats: a net hung up to dry on poles, its floats, crates, a coil of rope. */
function nets(k: Kit) {
  const r = rng(33), X0 = 18.2, X1 = 21.4, Z = -68.75, y = groundY(19.8, Z), H = 1.75; for (const [i, x] of [X0, (X0 + X1) / 2, X1].entries()) { trunk(k, x, y - 0.3, Z, y + H + 0.1, 0.045, 120 + i); } k.tube("wood", [[X0 - 0.15, y + H, Z], [X1 + 0.15, y + H, Z]], 0.035, 6, { rot: true, tint: POLE, lm: 2 });
  const P = (u: number, v: number, s: number): V3 => { const w = 1 - 0.06 * Math.sin(u * 9 + 1), sag = 0.1 * Math.sin(u * Math.PI * 4); return [X0 + (X1 - X0) * u, y + H + 0.03 - v * (H - 0.28) * w - Math.abs(sag) * (1 - v) * 0.4, Z + s * (0.05 + v * 0.3 + 0.05 * Math.sin(u * 14 + v * 3))]; }, N = 34, M = 15; k.with({ fine: true, noCast: true, tint: hex("#3f7f78"), lm: 0.6 }, () => { for (const s of [1, -1]) { for (let i = 0; i <= N; i++) k.tube("cloth", Array.from({ length: 6 }, (_, j) => P((i + (j % 2) * 0.5) / (N + 1), j / 5, s)), 0.0028, 3); for (let j = 1; j <= M; j++) k.tube("cloth", Array.from({ length: 18 }, (_, i) => P(i / 17, j / M, s)), 0.0028, 3); } });
  for (const s of [1, -1]) { k.tube("cloth", Array.from({ length: 18 }, (_, i) => P(i / 17, 1.0, s)), 0.012, 5, { tint: ROPE, lm: 1 }); for (let i = 0; i < 9; i++) { const q = P((i + 0.5) / 9, 1.0, s); k.lathe("gloss", q[0], q[1] - 0.05, q[2], [[0, 0], [0.036, 0.018], [0.045, 0.05], [0.034, 0.085], [0, 0.1]], 8, { tint: i % 3 ? hex("#e08a3a") : WHITE, lm: 0.7, fine: true, pc: true }); } }
  for (const [x, z, a, c, up] of [[20.9, -67.9, 0.2, "#2f78b8", 0], [20.95, -67.93, 0.05, "#c8402f", 0.27], [21.65, -68.0, -0.3, "#e8b03a", 0]] as [number, number, number, string, number][]) k.at(x, groundY(x, z) + up, z, a, () => { const t = hex(c); for (const s of [-1, 1]) { for (const h of [0.02, 0.1, 0.18]) { k.box("gloss", 0, h, s * 0.17, 0.52, 0.06, 0.018, { tint: t, lm: 1.5, skip: "" }); k.box("gloss", s * 0.26, h, 0, 0.018, 0.06, 0.34, { tint: t, lm: 1.5, skip: "" }); } } for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box("gloss", e * 0.246, 0, f * 0.156, 0.03, 0.25, 0.03, { tint: mul(t, 0.9), lm: 1 }); k.rect("gloss", [-0.255, 0.012, 0.165], [0.51, 0, 0], [0, 0, -0.33], { tint: mul(t, 0.7), lm: 2 }); if (up || c === "#e8b03a") for (let i = 0; i < 7; i++) { const u = -0.17 + (i % 4) * 0.11 + r() * 0.03, w = -0.08 + Math.floor(i / 4) * 0.13; k.tube("chrome", [[u, 0.05 + (i % 3) * 0.02, w - 0.13], [u + 0.015, 0.075 + (i % 3) * 0.02, w], [u + 0.03, 0.06 + (i % 3) * 0.02, w + 0.12]], (q) => 0.012 + 0.026 * Math.sin(Math.min(1, q * 1.25) * Math.PI), 6, { tint: [0.6, 0.66, 0.7], lm: 0.6, fine: true, pc: true, noCast: true }); } });
  { const x = 18.4, z = -68.0, yy = groundY(x, z); for (let i = 0; i < 4; i++) k.tube("cloth", Array.from({ length: 17 }, (_, j): V3 => [x + Math.cos(j * 0.3927) * (0.24 - i * 0.012), yy + 0.02 + i * 0.032, z + Math.sin(j * 0.3927) * (0.24 - i * 0.012)]), 0.017, 6, { tint: ROPE, lm: 1 }); }
}
/** The lifeguard's high seat with its flag, a float hanging on it. */
function guard(k: Kit, x: number, z: number) {
  const y = groundY(x, z), W: RGB = hex("#f3ead6"); k.at(x, y, z, Math.PI, () => { const P = (s: number, t: number, front: boolean): V3 => [s * (0.62 - 0.17 * t), t * 1.6 - 0.1 * (1 - t), front ? 0.72 - 0.32 * t : -0.72 + 0.32 * t]; for (const s of [-1, 1]) for (const f of [true, false]) k.tube("wood", [P(s, 0, f), P(s, 1, f)], 0.042, 6, { rot: true, tint: W, lm: 2 }); for (const s of [-1, 1]) for (const [a, b] of [[0.12, 0.85], [0.85, 0.12]]) k.tube("wood", [P(s, a, true), P(s, b, false)], 0.022, 5, { rot: true, tint: W, lm: 1 }); for (let i = 1; i < 6; i++) { const a = P(-1, i / 6.4, true), b = P(1, i / 6.4, true); k.tube("wood", [[a[0], a[1], a[2] + 0.01], [b[0], b[1], b[2] + 0.01]], 0.022, 5, { rot: true, tint: W, lm: 1 }); } k.box("wood", 0, 1.58, 0, 1.0, 0.05, 0.95, { tint: W, lm: 5, skip: "" }); k.box("wood", 0, 2.0, -0.18, 0.72, 0.045, 0.46, { tint: W, lm: 4, skip: "" }); for (const s of [-1, 1]) { k.box("wood", s * 0.34, 1.63, 0.02, 0.05, 0.38, 0.05, { tint: W, lm: 1 }); k.box("wood", s * 0.34, 1.63, -0.38, 0.05, 1.05, 0.05, { tint: W, lm: 1.5 }); k.box("wood", s * 0.37, 2.24, -0.16, 0.07, 0.035, 0.5, { tint: W, lm: 1, skip: "" }); k.box("wood", s * 0.37, 2.04, 0.05, 0.045, 0.2, 0.045, { tint: W, lm: 0.7 }); } for (const h of [2.18, 2.36, 2.54]) k.box("wood", 0, h, -0.38, 0.72, 0.11, 0.025, { tint: W, lm: 2, skip: "" });
    k.tube("wood", [[0.5, 0.2, -0.62], [0.42, 4.0, -0.52]], 0.024, 6, { rot: true, tint: PALE, lm: 1.5 }); const f = (u: number, v: number): V3 => [0.44 + u * 0.74, 3.86 - v * 0.46 - u * u * 0.1, -0.53 + Math.sin(u * 5.5) * 0.07 * (0.3 + u)]; for (const e of [false, true]) k.grid("cloth", [1, 0.5, 0].map((v) => Array.from({ length: 9 }, (_, i) => f(i / 8, v))), { tint: hex("#2f9f5a"), lm: 3, flip: e, noCast: e, gone: true }); FLAGS.push({ tip: k.place([0.42, 3.94, -0.52]).p, foot: k.place([0.5, 0.2, -0.62]).p, w: 0.82, h: 0.5, c: ["#2f9f5a"] }); k.box("gloss", 0.47, 0.9, 0.36, 0.09, 0.62, 0.15, { tint: RUST, lm: 2, bevel: 0.04, skip: "" }); board(k, 0, 1.18, 0.78, 0.24, { text: "LIFEGUARD", bg: "#fbf3df", fg: "#b8322a", edge: "#f3ead6" }, 0.53); });
}
/** What children built: towers of wet sand with a moat, a bucket and a spade. */
function castle(k: Kit, x: number, z: number) {
  const y = groundY(x, z), T: RGB = [0.62, 0.58, 0.52]; k.lathe("sand", x, y - 0.03, z, [[0.62, 0], [0.5, 0.07], [0.42, 0.075], [0, 0.09]], 18, { tint: T, lm: 4 }); for (const [a, d, r, h] of [[0, 0, 0.13, 0.3], [0.6, 0.3, 0.085, 0.19], [2.2, 0.31, 0.08, 0.17], [3.7, 0.3, 0.085, 0.2], [5.2, 0.32, 0.08, 0.16]]) k.lathe("sand", x + Math.cos(a) * d, y + 0.03, z + Math.sin(a) * d, [[r * 1.12, 0], [r * 0.95, h * 0.8], [r * 1.02, h * 0.82], [r, h], [0, h * 0.99]], 12, { tint: T, lm: 3 }); for (const [a, b] of [[0.6, 2.2], [2.2, 3.7], [3.7, 5.2], [5.2, 6.88]]) k.tube("sand", [[x + Math.cos(a) * 0.3, y + 0.09, z + Math.sin(a) * 0.3], [x + Math.cos((a + b) / 2) * 0.27, y + 0.085, z + Math.sin((a + b) / 2) * 0.27], [x + Math.cos(b) * 0.3, y + 0.09, z + Math.sin(b) * 0.3]], 0.045, 7, { tint: T, lm: 1.5 });
  k.lathe("gloss", x + 0.72, y, z + 0.2, [[0.075, 0], [0.1, 0.17], [0.107, 0.17], [0.107, 0.185], [0.092, 0.185], [0.07, 0.02], [0, 0.02]], 14, { tint: hex("#e8b03a"), lm: 2 }); k.tube("steel", [[x + 0.62, y + 0.175, z + 0.2], [x + 0.6, y + 0.1, z + 0.3], [x + 0.72, y + 0.05, z + 0.34], [x + 0.84, y + 0.1, z + 0.3], [x + 0.82, y + 0.175, z + 0.2]], 0.004, 4, { tint: WHITE, lm: 0.4, fine: true, pc: true }); k.tube("gloss", [[x - 0.6, y + 0.02, z + 0.42], [x - 0.42, y + 0.035, z + 0.56]], 0.011, 5, { tint: RUST, lm: 0.6 }); k.at(x - 0.36, y + 0.03, z + 0.61, 0.9, () => k.box("gloss", 0, 0, 0, 0.09, 0.012, 0.12, { tint: RUST, lm: 0.8, bevel: 0.004 }));
}
/** Everything on the sand. */
export function buildBeach(k: Kit) {
  // The ground is already cut around the ways down to the sand. Keep all those edges.
  for (const p of k.pieces) {
    if (p.mat === "sand") p.o.tint = [.97,.995,1.05];
    if (p.mat === "pavers" && p.pos.every((v,i)=>i%3!==2 || v < -59.5)) p.mat = "paving";
    if ((p.mat === "stone" || p.mat === "concrete") && p.pos.every((v,i)=>i%3!==2 || (v < -66 && v > -67))) {
      p.mat = p.mat === "stone" ? "hammered" : "granite";
      p.o.tint = [1,1,1];
    }
  }
  dunes(k);
  harbourWalk(k);
  elMuelle(k); toursHut(k); laOla(k); harborSurf(k);
  ([[-90, -69], [-80, -69.2], [-64, -68.9], [-55, -69.1], [-6, -69], [3, -69.2], [31, -69], [42, -69.2], [52, -68.9], [76, -69], [90, -69.2], [100, -69]] as P2[]).forEach(([x, z], i) => shade(k, x, z, 40 + i));
  for (const [i, [x, z, r, c]] of ([[-85, -70.4, 0.1, "#e4694a"], [-58.4, -70.4, 0.3, "#a95650"], [-1.0, -70.6, -0.2, "#4c747d"], [36.5, -70.6, 0.15, "#efb040"], [82.5, -70.5, -0.25, "#2f78b8"]] as [number, number, number, string][]).entries()) towel(k, x, z, r, c, i + 3);
  nets(k); guard(k, 47, -68.9); lookout(k, 96.6, -67.88); castle(k, 6.1, -70.2);
}
