// Oak Avenue, the playground and the yards behind the houses.
import { Kit, rng, type RGB, type V3 } from "@/game/real/kit";
import { COLORS as C, hex, mul } from "@/game/real/street";
import { airs, bench, board } from "@/game/real/town/parts";
import { BLACK, CEM, IRON, PLASTIC, ZINC, bike, bottle, cable, drum, hull, mono, paper, tinTable, trike, turned } from "@/game/real/town/lived";
import { ground } from "@/game/real/town/patina";
import type { Kits } from "@/game/real/town/ground";
import { gardens } from "../maple/s4-gardens";
import { busStop } from "../maple/s4-station";
import { yards, workshop } from "../maple/s4-sheds";

/** The other walls of a house as one stands before each: x from its left end, z out of it. */
export const sides = (k: Kit, W: number, D: number) => ({ left: (fn: () => void) => k.at(0, 0, -D, -Math.PI / 2, fn), right: (fn: () => void) => k.at(W, 0, 0, Math.PI / 2, fn), back: (fn: () => void) => k.at(W, 0, -D, Math.PI, fn) });

export { apartments } from "../maple/s4-apartments";
export { home, HOMES } from "../maple/s4-homes";
export { townHall, gym } from "../maple/s4-civic";
export { station } from "../maple/s4-station";

// Also used by the stalls in the east.
export function tarp(k: Kit, w: number, d: number, h: number, c: RGB, o: { bulbs?: boolean } = {}) {
  const sag = (u: number, v: number): V3 => [(u - 0.5) * w, h - 0.35 * Math.abs(v - 0.5) * 2 - 0.1 * Math.sin(u * Math.PI) * Math.sin(v * 2 * Math.PI) ** 2 + 0.02 * Math.sin(u * 19 + v * 7), (0.5 - v) * d], rows = Array.from({ length: 7 }, (_, j) => Array.from({ length: 9 }, (_, i) => sag(i / 8, j / 6))); const sway = { amp: 0.035, how: "lift" as const }; k.grid("cloth", rows, { tint: c, lm: 5, sway }); k.grid("cloth", rows.map((r) => r.map(([a, b, e]): V3 => [a, b - 0.006, e])), { tint: mul(c, 1.05), lm: 4, flip: true, noCast: true, sway });
  for (const s of [1, -1]) for (const q of [1, -1]) k.grid("cloth", [0, 1].map((j) => Array.from({ length: 13 }, (_, i): V3 => { const p = sag(i / 12, s > 0 ? 0 : 1); return [p[0], p[1] - (j ? 0 : 0.2 + (i % 2) * 0.05), p[2] + 0.01 * s]; })), { tint: mul(c, q > 0 ? 0.95 : 0.8), lm: 3, noCast: true, flip: q * s < 0, sway: { amp: 0.05, seed: 0.3 } }); k.tube("steel", [sag(0, 0.5), sag(1, 0.5)].map(([a, b, e]): V3 => [a, b - 0.03, e]), 0.02, 6, { tint: ZINC, lm: 1 });
  for (const a of [-1, 1]) for (const e of [-1, 1]) { const x = a * (w / 2 - 0.05), z = e * (d / 2 - 0.05); k.tube("steel", [[x, 0, z], [x, h - 0.33, z]], 0.022, 7, { tint: ZINC, lm: 2 }); k.box("steel", x, 0, z, 0.16, 0.012, 0.16, { tint: ZINC, lm: 1, fine: true }); } for (const a of [-1, 1]) k.tube("steel", [[a * (w / 2 - 0.05), 0, 0], [a * (w / 2 - 0.05), h - 0.02, 0]], 0.022, 7, { tint: ZINC, lm: 2 });
  if (o.bulbs) for (const s of [1, -1]) { const at = (t: number): V3 => { const p = sag(t, s > 0 ? 0.02 : 0.98); return [p[0], p[1] - 0.24 - 0.09 * Math.abs(Math.sin(t * Math.PI * 4)), p[2]]; }; cable(k, Array.from({ length: 17 }, (_, i) => at(i / 16)), 0.007); for (let i = 1; i < 16; i += 2) { const p = at(i / 16); k.lathe("glow", p[0], p[1] - 0.09, p[2], [[0, 0], [0.026, 0.02], [0.028, 0.045], [0.012, 0.08], [0.012, 0.095]], 8, { tint: [2.4, 1.65, 0.8], lm: 0.5, fine: true, noCast: true }); } }
}

function chowder(k: Kit) {
  const ST: RGB = [0.6, 0.61, 0.62], RED = hex("#a1372a");
  tarp(k, 4.4, 3.4, 2.75, hex("#2c524e"), { bulbs: true });
  // A cart with a griddle, a shelf for bowls and a pot of chowder.
  k.box("steel", -0.3, 0.55, 0.55, 2.5, 0.34, 0.72, { tint: RED, lm: 7, bevel: 0.012, skip: "" }); k.box("chrome", -0.3, 0.89, 0.55, 2.56, 0.03, 0.78, { tint: ST, lm: 5, skip: "" }); for (const x of [-1.5, 0.9]) for (const z of [0.24, 0.86]) k.tube("steel", [[x, 0.06, z], [x, 0.55, z]], 0.02, 6, { tint: ZINC, lm: 1 }); for (const x of [-1.5, 0.9]) for (const z of [0.24, 0.86]) turned(k, "rubber", [x - 0.015, 0.05, z], [x + 0.015, 0.05, z], [[0, 0], [0, 0.05], [0.03, 0.05], [0.03, 0]], 9, { tint: BLACK, lm: 1, fine: true }); k.box("chrome", -0.3, 0.22, 0.55, 2.4, 0.02, 0.6, { tint: ST, lm: 2, skip: "" });
  board(k, -0.3, 0.559, 2.3, 0.203, { text: "Oak Avenue Chowder", bg: "#fbf2da", fg: "#813527", edge: "#81241e", font: "serif" }, 0.93);
  airs(k, "plate", [0.5, 0.97, 0.5]);
  k.box("chrome", 0.55, 0.92, 0.5, 0.8, 0.035, 0.56, { tint: [0.16, 0.16, 0.16], lm: 3, skip: "" });
  k.lathe("chrome", .55, .955, .5, [[.192,0],[.202,.01],[.202,.29],[.215,.31],[.193,.31],[.193,.245],[0,.245]], 16, {tint: ST,lm:3});
  k.lathe("gloss", .55, 1.202, .5, [[.193,0],[0,.001]], 16, {tint:hex("#dbbd90"),lm:2});
  for (const x of [.32,.78]) k.box("steel",x,1.165,.5,.072,.036,.14,{tint:BLACK,lm:2,skip:""});
  for (const x of [-1.2, 0.1]) { k.tube("steel", [[x, 0.92, 0.3], [x, 1.34, 0.3]], 0.01, 5, { tint: ST, lm: 1, fine: true }); } k.box("chrome", -0.55, 1.34, 0.42, 1.36, 0.015, 0.3, { tint: ST, lm: 2, skip: "" }); for (let i = 0; i < 8; i++) k.lathe("gloss", -1.1 + i * 0.178 + (i > 3 ? 0.035 : 0), 1.355, 0.42, [[0.055, 0], [0.085, 0.012], [0.085, 0.05 + 0.02 * (i % 3)], [0, 0.05 + 0.02 * (i % 3)]], 10, { tint: hex(i % 2 ? "#2f8f9f" : "#e8e2d2"), lm: 1, fine: true });
  k.at(2.0, 0, 1.55, 0, () => { board(k, 0, 0.95, 0.62, 0.85, { text: " ", bg: "#20302c", fg: "#fff3d0", edge: "#8a5a30" }, 0.05); ["TODAY", "Chowder   $8", "Clam roll  $12", "Fries   $4", "Cider   $3"].forEach((s, i) => paper(k, 0, 1.61 - i * 0.15, 0.5, i ? 0.12 : 0.16, { text: s, bg: "#20302c", fg: i ? "#fff3d0" : "#f0c02c", edge: "#20302c" }, 0.076)); }); k.tube("wood", [[2.0, 0, 1.55], [2.0, 1.9, 1.55]], 0.03, 5, { tint: C.wood, lm: 2 }); drum(k, -2.35, 1.25, hex("#9f3026"));
  for (const [x, z, a, c, m] of [[-1.35, 2.85, 0.12, "#9f3026", 0], [1.15, 3.15, -0.2, "#305856", 1]] as [number, number, number, string, number][]) { tinTable(k, x, z, a, hex(c)); for (const [dx, dz, q] of [[-0.78, 0.06, 1.5], [0.8, -0.04, -1.65], [0.05, 0.82, 3.05]]) if (!(m && dz > 0.5)) mono(k, x + dx, z + dz, q, hex(m ? "#f3efe6" : "#98372d")); bottle(k, x + 0.14, 0.738, z - 0.1); k.lathe("clay", x - 0.12, 0.738, z + 0.05, [[0.04, 0], [0.065, 0.035], [0, 0.03]], 10, { tint: hex("#b8231c"), lm: 1, fine: true }); k.box("cloth", x + 0.05, 0.738, z + 0.22, 0.12, 0.09, 0.1, { tint: hex("#2f7f8a"), lm: 1, fine: true }); }
}

/** Swings, a slide and a seesaw; x to 5 m, z to 5 m. */
function playground(k: Kit) {
  const B = hex("#2f6fb0"), R = hex("#c8321f"), Y = hex("#f0b82c"); for (const s of [0, 2.9]) for (const d of [-0.9, 0.9]) k.tube("steel", [[s, 0, d], [s + (s ? -0.15 : 0.15), 2.3, 0]], 0.035, 8, { tint: B, lm: 2 }); k.tube("steel", [[0.1, 2.3, 0], [2.8, 2.3, 0]], 0.04, 8, { tint: B, lm: 2 }); for (const [x, a] of [[0.95, 0.12], [1.95, -0.05]]) { for (const s of [-0.21, 0.21]) k.tube("wire", [[x + s, 2.28, 0], [x + s, 0.48, a * 1.8]], 0.007, 4, { tint: ZINC, lm: 0.6 }); k.box("rubber", x, 0.45, a * 1.8, 0.46, 0.03, 0.2, { tint: BLACK, lm: 2, skip: "" }); }
  k.at(4.6, 0, -0.6, 0, () => {
    // Cut each post to the slope above it. The roof and the chute each have two skins.
    const post = (x: number, z: number, r: number, n: number, top: (x: number, z: number) => number) => {
      const ring = Array.from({ length: n + 1 }, (_, i) => {
        const a = i * 2 * Math.PI / n;
        return [x + r * Math.sin(a), z - r * Math.cos(a)];
      });
      k.grid("steel", [ring.map(([u, v]): V3 => [u, 0, v]), ring.map(([u, v]): V3 => [u, top(u, v), v])], { tint: R, lm: 2, flip: true });
    };
    for (const x of [-0.27, 0.27]) for (const z of [-0.3, 0.3]) post(x, z, 0.025, 7, (u, v) => 2.755 - Math.max(Math.abs(u), Math.abs(v)));
    k.box("steel", 0, 1.5, 0, 0.6, 0.04, 0.66, { tint: Y, lm: 3, skip: "" });
    for (let i = 1; i < 6; i++) {
      const y = i * 0.27, z = -0.9 + 0.6 * y / 1.52;
      k.tube("steel", [[-0.27, y, z], [0.27, y, z]], 0.014, 5, { tint: R, lm: 1 });
    }
    for (const x of [-0.27, 0.27]) k.tube("steel", [[x, 0, -0.9], [x, 1.52, -0.3]], 0.018, 6, { tint: R, lm: 1 });
    const chute = (z: number) => 1.52 - 1.24 * Math.min(1, (z - 0.33) / 2.3 * 1.08);
    const rows = [0, 0.15, 0.4, 0.7, 0.9, 1].map((t): V3[] => { const z = 0.33 + t * 2.3, y = chute(z); return [[-0.27, y + 0.16, z], [-0.25, y, z], [0.25, y, z], [0.27, y + 0.16, z]]; }); k.grid("gloss", rows, { tint: Y, lm: 5, flip: true }); k.grid("gloss", rows.map((r) => r.map(([a, b, c]): V3 => [a * 1.02, b - 0.02, c])), { tint: mul(Y, 0.8), lm: 3, noCast: true });
    post(0, 2.3, 0.03, 6, (_, z) => chute(z) - 0.01);
    const roof = (y: number, w: number): V3[] => [[-w, y, w], [w, y, w], [w, y, -w], [-w, y, -w], [-w, y, w]]; k.grid("gloss", [roof(2.32, 0.44), roof(2.75, 0.01)], { tint: B, lm: 3 }); k.grid("gloss", [roof(2.31, 0.44), roof(2.74, 0.01)], { tint: mul(B, 0.7), lm: 2, flip: true, noCast: true }); });
  k.at(1.6, 0, 3.0, 0.25, () => { k.tube("steel", [[0, 0, 0], [0, 0.5, 0]], 0.05, 8, { tint: B, lm: 2 }); k.tube("wood", [[-1.5, 0.28, 0], [1.5, 0.76, 0]], 0.055, 8, { tint: R, lm: 3 }); for (const s of [-1, 1]) { const y = 0.52 + s * 0.2; k.box("wood", s * 1.3, y + 0.05, 0, 0.32, 0.035, 0.26, { tint: Y, lm: 2, skip: "" }); k.tube("steel", [[s, 0.52 + s * 0.16, -0.03], [s, y + 0.27, -0.14], [s, y + 0.27, 0.14], [s, 0.52 + s * 0.16, 0.03]], 0.012, 5, { tint: ZINC, lm: 1 }); } });
}
/** A goal without a net, as on every village's pitch: 5 m wide, the mouth to +z. */
const goal = (k: Kit) => { k.tube("steel", [[-2.5, 0, 0], [-2.5, 2.1, 0], [2.5, 2.1, 0], [2.5, 0, 0]], 0.05, 8, { tint: [0.8, 0.8, 0.77], lm: 2 }); for (const s of [-1, 1]) k.tube("steel", [[s * 2.5, 2.1, 0], [s * 2.5, 1.95, -0.7], [s * 2.5, 0, -1.4]], 0.025, 6, { tint: [0.7, 0.7, 0.68], lm: 1 }); k.tube("steel", [[-2.5, 0.03, -1.4], [2.5, 0.03, -1.4]], 0.025, 6, { tint: [0.7, 0.7, 0.68], lm: 1 }); const r = rng(3); for (let i = 0; i <= 25; i++) { const x = -2.5 + i * 0.2; k.tube("wire", [[x, 2.08, 0], [x, 1.93 - r() * 0.04, -0.7], [x, 0.03, -1.4]], 0.004, 3, { tint: [0.75, 0.75, 0.72], lm: 0.4, noCast: true }); } for (let i = 0; i < 12; i++) { const t = i / 11, z = t < 0.3 ? -0.7 * (t / 0.3) : -0.7 - 0.7 * ((t - 0.3) / 0.7), y = t < 0.3 ? 2.08 - 0.15 * (t / 0.3) : 1.93 - 1.9 * ((t - 0.3) / 0.7); k.tube("wire", [[-2.5, y, z], [0, y - 0.03, z], [2.5, y, z]], 0.004, 3, { tint: [0.75, 0.75, 0.72], lm: 0.4, noCast: true }); } };

export function between(K: Kits) {
  const k = K.south, Y = 0.146, pave = (x0: number, z0: number, x1: number, z1: number, mat = "concrete", tint: RGB = CEM, y = 0.15) => k.rect(mat, [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { tint, lm: 6, off: [x0, -z1], noCast: true });
  gardens(k);
  busStop(k);
  k.at(0, Y, 0, 0, () => { const r = rng(8); for (let i = 0; i < 13; i++) { const t = i / 12, x = -44.0 - t * 1.0 + Math.sin(t * 5) * 0.35, z = 47.0 + t * 13.6; k.lathe("stone", x, -0.02, z, [[0.3 + r() * 0.06, 0], [0.29 + r() * 0.05, 0.028], [0.26, 0.034], [0, 0.034]], 9, { lm: 5 }); } ground(k, "path", -44.4, 53.6, 13, 1.7, { y: 0.004, rot: Math.PI / 2 - 0.07, k: 0.7, seed: 4 });
    tinTable(k, -39.6, 52.6, 0.3, hex("#2a7f8a")); mono(k, -40.4, 52.5, 1.4); mono(k, -38.8, 52.7, -1.6); mono(k, -39.5, 53.5, 3.0, PLASTIC, { up: 2 }); bottle(k, -39.5, 0.738, 52.5); k.at(-38.0, 0, 55.4, 0.4, () => { airs(k, "grill", [0, 0.93, 0]); hull(k, "steel", [[-0.42, 0.62, 0.9, 0.02], [-0.42, 0.6, 0.9, 0.27], [0.42, 0.6, 0.9, 0.27], [0.42, 0.62, 0.9, 0.02]], { tint: BLACK, lm: 4, n: 14, e: 2.4 }); k.box("steel", 0, 0.9, 0, 0.86, 0.012, 0.54, { tint: [0.18, 0.18, 0.18], lm: 2, skip: "" }); for (const x of [-0.34, 0.34]) for (const z of [-0.2, 0.2]) k.tube("steel", [[x, 0.66, z * 0.7], [x * 1.05, 0, z]], 0.014, 5, { tint: IRON, lm: 1 }); });  });
  yards(k);
  // ---- across from the station, under the trees behind the offices: a corner to wait and play dominoes in
  { const c = K.centre; c.at(0, Y, 0, 0, () => { ground(c, "path", 47, 26.2, 9.5, 5.2, { y: 0.004, k: 0.75, seed: 21 }); ground(c, "path", 44.6, 31.2, 1.6, 4.4, { y: 0.004, k: 0.7, seed: 22, rot: 0.2 });
    for (const [x, z] of [[46.6, 25.6], [51.6, 26.3]]) { c.lathe("concrete", x, 0, z, [[0.26, 0], [0.24, 0.06], [0.13, 0.1], [0.11, 0.6], [0.2, 0.7], [0.52, 0.71], [0.53, 0.765], [0, 0.768]], 20, { tint: [0.93, 0.9, 0.84], lm: 7 }); for (let i = 0; i < 4; i++) { const t = i * 1.5708 + x; c.lathe("concrete", x + Math.cos(t) * 0.94, 0, z + Math.sin(t) * 0.94, [[0.15, 0], [0.12, 0.05], [0.12, 0.4], [0.19, 0.42], [0.19, 0.465], [0, 0.468]], 14, { tint: [0.9, 0.87, 0.8], lm: 4 }); } }
    const r = rng(17); for (let i = 0; i < 11; i++) { const t = r() * 6.28, q = r() * 0.3; c.at(46.6 + Math.cos(t) * q, 0.768, 25.6 + Math.sin(t) * q, r() * 6.28, () => c.box("gloss", 0, 0, 0, 0.05, 0.011, 0.025, { tint: [0.86, 0.83, 0.74], lm: 1, fine: true, skip: "b" })); } bottle(c, 46.85, 0.768, 25.85);
    bike(c, 48.0, 28.15, 0.1, hex("#2f6fb0"), { lean: 0.14 }); trike(c, 57.0, 29.9, 2.7, hex("#2f8f7a"), () => { for (let i = 0; i < 3; i++) c.box("wood", -0.3 + i * 0.32, 0, 0.02 * i, 0.28, 0.2, 0.5, { tint: hex("#a98556"), lm: 3, fine: true }); }); });
    bench(c, 41.9, 30.5, 0); bench(c, 50.7, 30.6, 0); drum(c, 47.5, 30.9, hex("#2f5f46"), Y); }
  // ---- the corner by number 31: a playground on sand, two benches, a drinking tap
  pave(8.2, 50.4, 15.2, 57.2, "sand", [1, 0.97, 0.9], 0.149); for (const [x0, z0, x1, z1] of [[8.1, 50.3, 15.3, 50.42], [8.1, 57.18, 15.3, 57.3], [8.1, 50.42, 8.22, 57.18], [15.18, 50.42, 15.3, 57.18]]) k.box("wood", (x0 + x1) / 2, Y, (z0 + z1) / 2, x1 - x0, 0.12, z1 - z0, { tint: hex("#8a6a42"), lm: 4, bevel: 0.015 }); k.at(9.4, 0.15, 52.6, 0, () => playground(k)); bench(k, 11.6, 48.9, 0); bench(k, 13.6, 59.0, Math.PI); drum(k, 9.2, 48.8, hex("#2f5f46"), Y);
  // The chowder stand by the Town Hall and the drive to the garage.
  pave(77.3, 45.75, 83.6, 53.6, "concrete", [0.92, 0.9, 0.86], 0.149); k.at(80.5, 0.15, 50.6, Math.PI, () => chowder(k)); for (const x of [98.35, 100.15]) pave(x - 0.32, 45.75, x + 0.32, 56.2);
  // The workshop and playing field beyond number 53.
  k.at(128.2, 0.1, 49.6, Math.PI, () => k.at(-9, 0, 0, 0, () => workshop(k)));
  k.at(0, 0.1, 0, 0, () => { const X0 = 144.5, X1 = 175.5, Z0 = 49.6, Z1 = 68.4, zc = (Z0 + Z1) / 2, line = (x0: number, z0: number, x1: number, z1: number) => k.rect("mark", [x0, 0.006, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { tint: [0.78, 0.77, 0.72], lm: 0.8, noCast: true, off: [x0, z0] }); for (const z of [Z0, Z1]) line(X0, z - 0.06, X1, z + 0.06); for (const x of [X0, X1, (X0 + X1) / 2]) line(x - 0.06, Z0, x + 0.06, Z1); for (const [x, s] of [[X0, 1], [X1, -1]]) { line(Math.min(x, x + s * 4.4), zc - 5.06, Math.max(x, x + s * 4.4), zc - 4.94); line(Math.min(x, x + s * 4.4), zc + 4.94, Math.max(x, x + s * 4.4), zc + 5.06); line(x + s * 4.4 - 0.06, zc - 5, x + s * 4.4 + 0.06, zc + 5); k.at(x, 0, zc, s > 0 ? Math.PI / 2 : -Math.PI / 2, () => goal(k)); ground(k, "path", x + s * 2.4, zc, 5.2, 7, { y: 0.004, seed: x, k: 0.95 }); } ground(k, "path", (X0 + X1) / 2, zc, 13, 9, { y: 0.004, seed: 3, k: 0.8 }); ground(k, "path", (X0 + X1) / 2 - 8, zc + 3, 14, 5, { y: 0.004, seed: 7, k: 0.6, rot: 0.3 }); ground(k, "path", (X0 + X1) / 2 + 8, zc - 3.6, 14, 4.4, { y: 0.004, seed: 11, k: 0.6, rot: 0.2 });
    // three steps to sit on, a wall behind them, the pitch's name; half-buried tyres
    for (let i = 0; i < 3; i++) k.box("concrete", 160, 0, 47.9 - i * 0.62, 15, 0.38 + i * 0.36, 0.62, { tint: [0.96, 0.95, 0.92], lm: 3, bevel: 0.02 }); for (let i = 0; i < 9; i++) { const x = 145.2 + i * 0.86; if (i % 4 !== 3) k.tube("rubber", Array.from({ length: 11 }, (_, j): V3 => [x + Math.cos((j / 10) * Math.PI) * 0.3, Math.sin((j / 10) * Math.PI) * 0.3, 48.4]), 0.09, 8, { tint: mul(hex(["#87453a", "#374752", "#b99451", "#34423c", "#516977"][i % 5]), 0.8), lm: 2 }); } k.at(160, 0, 46.32, Math.PI, () => { for (const s of [-3.2, 3.2]) k.tube("steel", [[s, 0, 0], [s, 2.9, 0]], 0.045, 8, { tint: ZINC, lm: 1 }); board(k, 0, 1.75, 6.2, 0.95, { text: "Oak Avenue Field", sub: "Saturday Soccer", bg: "#1f6f4a", fg: "#ffffff", edge: "#f7eedb" }, 0.09); }); });
}
