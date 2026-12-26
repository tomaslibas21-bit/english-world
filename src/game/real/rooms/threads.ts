// Boutique Hilos (threads). Valeria's shop: clothes of the peninsula as one would wear them today, hung with room around them. An old house
// she has done up: white lime walls, honey brown beams, a floor of fired clay that shines where one walks, trees before the windows; new light oak; the one strong idea is the long wall of threads, as if on a loom, that gives the shop its name. On the rails
// no two pieces are cut alike (clothes.ts, garments.ts), and they hang as they do by the afternoon: close here, a gap there, one put back askew. She mends and sews here herself: her grandmother's machine, cloth she has
// dyed over the lamps, a carton that came this morning. The rails, shelves, counter and fitting rooms stand where the game has them (plans.json).
import type { Spot } from "../folk";
import { normals } from "./bends";
import { rng, type Piece } from "../kit";
import { curves } from "./curves";
import { lay, topOf } from "./mostrador";
import { brush, print } from "./art";
import { clothLamp, folded, form, hat as straw, hung, paperBag, rail, sandals, sewing, shawlOver, wardrobe, worn, type Kind } from "./clothes";
import { fringe, ironed, needlework, piled, priceBoard } from "./bordados";
import { cloths, garment, type Cut } from "./garments";
import { bough, leaves } from "./boughs";
import { filled, rolled } from "./hilos";
import { calendar, camera, cardReader, codeStand, deskThings, exitSign, extinguisher, handCard, papers, powerStrip, receipts, register } from "./details";
import { BRASS, WHITE, basket, framed, jar, minisplit, posy, pot, rattanChair, sconce, socket, spots, table, tubeWord } from "./furniture";
import { box, labels } from "./goods";
import { chips } from "./house";
import { glassIn, mirrors } from "./mirrors";
import { fig, monstera, palm, within } from "./greens";
import { carton, ladder } from "./home";
import { SERIF, menu, plaque, sign } from "./letters";
import { gooseneck } from "./machines";
import { ceiling, curtain, curtainRod, door, entrance, fan, pendant, wall, windowIn } from "./parts";
import { hex, mul, type RGB, type RoomSpec, type V3 } from "./set";
import { rod, round, soft, turned } from "./shapes";

const LIME = hex("#f7f0e0"), OAK: RGB = [0.63, 0.405, 0.22], BRONZE = hex("#2b2622"), STONE = hex("#efe4d2"), LINEN = hex("#eadfca"), CLAY = hex("#b9694a"), GRANA = hex("#8f2f45"), OCHRE = hex("#d9a04a"), SAND = hex("#d9c4a0"), INDIGO = hex("#2f4f6b"), SAGE = hex("#9aa886"), ROSE = hex("#d98b7c"), CREAM = hex("#f4ecdc"), SKY = hex("#a9bfc6");
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, calm: 0.8, t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  at("pili", -4.35, 0.32, P - 0.2, "hip", { top: "#efe6d4", bottom: "#b9694a" }), at("rene", 6.72, -3.2, P / 2, "shift", { top: "#7f93a0", bottom: "#d8cbb2" }), at("ana", 0.55, 1.5, P, "hip", { top: "#d9a04a", bottom: "#efe4d2" }), at("lucy", 1.6, 1.62, -P + 0.55, "talkA", { top: "#efe6d4", bottom: "#2f4f6b" }),
  at("frank", 6.05, 2.46, P, "sit", { top: "#a7b596", bottom: "#5a4a3c" }, { seat: 0.455 }), at("maggie", -7.06, -1.9, P / 2, "sitTalk", { top: "#c98263", bottom: "#efe4d0" }, { seat: 0.4 }), at("ines", 6.75, -0.98, P / 2, "hip", { top: "#8f2f45", skin: "#a8734b" }), at("luis", -5.35, 3.78, 0.35, "shift", { top: "#f2ead8", bottom: "#5f6a56" }), at("sophie", -2.3, -4.75, P, "wait", { top: "#7fa0a6", bottom: "#e6dcc8" }), at("beto", -6.3, 1.95, P + 0.25, "shift", { top: "#e6dcc8", bottom: "#3a4048" }),
];
/** "hilos" as one line of thread, letter by letter (in letter heights). */
const HILOS: [number, number][][] = [
  [[-0.5, 0.35], [-0.2, 0.5], [0.15, 1.3], [0.36, 2.15], [0.22, 2.42], [0.06, 2.0], [0.0, 1.0], [-0.04, 0.04]], [[-0.02, 0.45], [0.2, 0.88], [0.46, 0.98], [0.56, 0.66], [0.54, 0.22], [0.7, 0.03], [0.94, 0.3], [1.1, 0.72], [1.14, 0.98]], [[1.14, 0.98], [1.08, 0.5], [1.12, 0.12], [1.32, 0.05], [1.58, 0.4], [1.84, 1.1], [1.98, 1.86], [1.88, 2.3], [1.72, 2.06], [1.68, 1.2], [1.7, 0.4], [1.86, 0.04], [2.12, 0.14], [2.34, 0.5]],
  [[2.9, 0.92], [2.62, 0.98], [2.4, 0.62], [2.46, 0.18], [2.74, 0.02], [3.02, 0.3], [3.04, 0.7], [2.86, 0.94], [3.0, 0.82], [3.3, 0.78], [3.5, 0.95]], [[3.42, 0.74], [3.62, 1.12], [3.7, 0.9], [3.84, 0.5], [3.78, 0.14], [3.5, 0.02], [3.3, 0.2]], [[3.72, 0.06], [4.05, 0.1], [4.5, 0.42], [5.1, 0.36], [5.7, 0.02], [6.5, 0.16]],
];
/** The rug in the middle: broad quiet stripes and one diamond, as the weavers of Teotitlán do them. */
const zarape = (g: CanvasRenderingContext2D, w: number, h: number) => { const r = rng(4); g.fillStyle = "#e9ddc4"; g.fillRect(0, 0, w, h); const bar = (y: number, t: number, c: string) => { g.fillStyle = c; g.fillRect(0, h * y, w, h * t); }; for (const s of [0, 1]) { const f = (y: number, t: number) => (s ? 1 - y - t : y); for (const [y, t, c] of [[0.035, 0.03, "#8f2f45"], [0.075, 0.008, "#d9a04a"], [0.095, 0.05, "#b9694a"], [0.155, 0.008, "#2f4f6b"], [0.18, 0.02, "#d9b98a"]] as [number, number, string][]) bar(f(y, t), t, c); }
  const dia = (a: number, c: string) => { g.fillStyle = c; const n = 9; for (let i = -n; i <= n; i++) { const q = 1 - Math.abs(i) / (n + 1), W = w * a * q; g.fillRect(w / 2 - W, h / 2 + (i - 0.5) * h * a * 0.052, W * 2, h * a * 0.054); } }; dia(0.4, "#b9694a"); dia(0.31, "#e9ddc4"); dia(0.24, "#8f2f45"); dia(0.13, "#d9a04a"); for (let y = 0; y < h; y += 3) { g.fillStyle = r() < 0.5 ? `rgba(255,248,230,${r() * 0.16})` : `rgba(60,35,20,${r() * 0.14})`; g.fillRect(0, y, w, 1.6); } for (let i = 0; i < (w * h) / 60; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,250,235,.10)" : "rgba(50,30,20,.10)"; g.fillRect(r() * w, r() * h, 3 + r() * 5, 1.4); } brush(g, w, h, 8, 0.8); };
export const threads: RoomSpec = {
  id: "threads", face: "n", h: 4.6, views: { front: 15, back: 11 }, people, day: 8, exposure: 4.6, outside: 1.6, deep: -0.05, polish: 0.5,
  *build(R) {
    const hats: { first: number; centre: V3; right: boolean; size: number }[] = [];
    function hat(...a: Parameters<typeof straw>) {
      const [k, x, y, z,, o] = a;
      if (o?.wall) hats.push({ first: k.pieces.length, centre: k.place([x, y, z]).p, right: x < 3.2, size: o.s ?? 1 });
      straw(...a);
    }
    mirrors(R); const { k, w, d } = R, W = wardrobe(R), G = cloths(R), N = needlework(R), IN = [-w / 2, -d / 2, w / 2, d / 2], lamp = (p: V3, q: number) => R.lamp(p, q);
    // ---- the shell: two arched windows to the garden, a band of light over the shelves, two shop windows
    yield; const inn = entrance(R, { frame: OAK, leaf: OAK, h: 2.7, mat: hex("#a8865c") }), shop = [{ x: 3.3, y: 0.55, w: 2.4, h: 2.75 }, { x: 10.32, y: 0.55, w: 4.6, h: 2.75 }], garden = [{ x: 0.55, y: 0.55, w: 1.85, h: 3.2, arch: 0.6 }, { x: 14.4, y: 0.55, w: 1.25, h: 3.2, arch: 0.6 }], band = { x: 3.3, y: 3.52, w: 5.4, h: 0.72 }, L = { tint: LIME, mat: "plaster", skirt: { h: 0.1, tint: mul(LIME, 0.86), mat: "plaster" } }, OLD: RGB = [0.27, 0.165, 0.1];
    yield; wall(R, "back", [...garden, band], L); yield; wall(R, "left", [], L); yield; wall(R, "right", [], L); yield; wall(R, "front", [inn, ...shop], L); for (const [i, q] of garden.entries()) bough(R, "back", q, { seed: 11 + i, from: i ? "lr" : "l", much: 0.42, bright: 0.55 }); for (const [i, q] of [inn, ...shop].entries()) yield* leaves(R, "front", q, { seed: 21 + i, open: 0.5 });
    yield; const win = { frame: BRONZE, sillTint: OAK }; for (const q of garden) windowIn(R, "back", q, { ...win, panes: [2, 3], sill: 0.12 }); yield; windowIn(R, "back", band, { ...win, panes: [5, 1] }); yield; windowIn(R, "front", shop[0], { ...win, panes: [2, 2], sill: 0.1 }); yield; windowIn(R, "front", shop[1], { ...win, panes: [4, 2], sill: 0.1 });
    yield; for (const q of garden) { curtainRod(R, "back", q.x - 0.36, q.x + q.w + (q.x > 9 ? 0.3 : 0.36), 3.95, 0.13, BRONZE); curtain(R, "back", q.x - 0.34, q.x + 0.06, 0.05, 3.93, LINEN, { out: 0.13 }); curtain(R, "back", q.x + q.w - 0.06, q.x + q.w + 0.28, 0.05, 3.93, LINEN, { out: 0.13 }); }
    yield; { const Q = 0.8, A = w / 2, B = d / 2; k.grid("barrito", [[[-A, 0, B], [A, 0, B]], [[-A, 0, -B], [A, 0, -B]]], { uvs: [0, 0, w * Q, 0, 0, d * Q, w * Q, d * Q], lm: 24, noCast: true, tint: [0.58, 0.6, 0.6] }); } ceiling(R, { tint: [0.95, 0.925, 0.875], beams: { gap: 1.23, w: 0.165, h: 0.2, tint: [0.33, 0.185, 0.095], uneven: 0.05 } });
    yield; k.box("wool", -1.5, 0.002, 1.05, 1.92, 0.011, 3.9, { tint: hex("#d9c8a6"), lm: 10, skip: "bt" }); k.rect("pic", [-2.46, 0.0135, 3.0], [1.92, 0, 0], [0, 0, -3.9], { pic: R.pic(1.92, 3.9, zarape, 230), lm: 20, noCast: true });
    // ---- the wall of threads: strung from beam to beam, from cochineal red over clay and ochre to undyed cotton and indigo
    yield; const yarn = k.pieces.length; R.wall("left", (_, len) => { const x0 = 2.75, x1 = 10.0, y0 = 0.5, y1 = 4.18, n = 236, r = rng(77), ramp: [number, RGB][] = [[0, GRANA], [0.16, hex("#a8433f")], [0.32, CLAY], [0.48, OCHRE], [0.6, hex("#e6cf9c")], [0.68, LINEN], [0.93, hex("#d8cbb4")], [0.95, INDIGO], [1, hex("#243f58")]], col = (t: number): RGB => { const i = Math.max(1, ramp.findIndex((q) => q[0] >= t)), [a, A] = ramp[i - 1], [b, B] = ramp[i], u = (t - a) / (b - a); return [0, 1, 2].map((c) => A[c] + (B[c] - A[c]) * u) as RGB; };
      for (let i = 0; i < 29; i++) { const a = x0 + ((x1 - x0) * i) / 29; k.rect("linen", [a, y0 + 0.07, 0.006], [(x1 - x0) / 29, 0, 0], [0, y1 - y0 - 0.1, 0], { tint: mul(col((i + 0.5) / 29), 0.95), lm: 12 }); }
      for (const y of [y0, y1 - 0.02]) { k.box("oak", (x0 + x1) / 2, y, 0.052, x1 - x0 + 0.24, 0.09, 0.1, { tint: OAK, lm: 9, bevel: 0.008, skip: "n" }); } for (let i = 0; i < n; i++) { const X = x0 + 0.02 + ((x1 - x0 - 0.04) * i) / (n - 1), t = Math.min(0.999, Math.max(0.001, i / (n - 1) + (r() - 0.5) * 0.07)), z = 0.05 + (i % 2) * 0.016; k.tube("wool", [[X, y0 + 0.085, z], [X + (r() - 0.5) * 0.004, (y0 + y1) / 2, z + 0.003], [X, y1 - 0.018, z]], 0.0062 + r() * 0.0025, 5, { tint: mul(col(t), 1.0 + r() * 0.35), lm: 4 }); }
      tubeWord(k, HILOS, [[1.22, 1.42]], 4.95, 2.05, 0.36, { out: 0.125, r: 0.011, tint: [5.4, 4.3, 3.2] }); { const x = 10.55; k.tube("brass", [[x, 1.36, 0.004], [x, 1.36, 0.1]], 0.012, 8, { tint: BRASS, lm: 1 }); papers(R, 10.72, 1.86, 3, 5, { w: 0.18, notes: ["Dobladillo\nSra. Pech", "Botones\nde nácar", "Vestido\nsábado"] }); } for (const x of [5.2, 6.2, 7.2]) R.lamp([x, 2.45, 0.3], 1.6, [1, 0.78, 0.55], 0.14); spots(k, x0 + 0.3, x1 - 0.3, 4.3, 1.1, -1, 6, lamp, { power: 10, up: 0.305 }); socket(k, 1.9, 0.35); extinguisher(R, 2.2); framed(k, 1.35, 1.95, 0.6, 0.8, R.pic(0.6, 0.8, print(1, { calm: true }), 300), OAK, { mount: 0.08, f: 0.018 }); void len; });
    // the folding table before it, a chair for whoever waits
    yield; sewing(k, -6.72, 0.82, P, { cloth: GRANA }); for (const x of [-7.07, -6.37]) k.tube("steel", [[x, 0.08, 0.8], [x, 0.15, 0.8]], 0.007, 6, { tint: [0.03, 0.03, 0.034], lm: 2 }); yield; folded(k, -7.02, 0.76, 0.92, 0.1, [INDIGO, SKY, CREAM], { w: 0.24, d: 0.2 }); { const [x, z] = [-6.62, 0.2]; k.lathe("oak", x, 0.44, z, [[0.001, 0], [0.15, 0], [0.165, 0.012], [0.16, 0.03], [0.001, 0.032]], 24, { tint: OLD, lm: 9 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5; turned(k, "oak", [x + Math.cos(a) * 0.17, 0, z + Math.sin(a) * 0.17], [x + Math.cos(a) * 0.1, 0.445, z + Math.sin(a) * 0.1], [[0.012, 0], [0.017, 0.5], [0.013, 1]], 8, { tint: OLD, lm: 3 }); } soft(k, "weave", x, 0.468, z, 0.31, 0.045, 0.31, { tint: SAGE, lm: 9, e: 1, ev: 0.6, seg: 20, rows: 5 }); }
    yield; basket(k, -7.42, 0, 0.42, 0.2, 0.26, [0.86, 0.68, 0.48]); for (let i = 0; i < 6; i++) k.at(-7.42 + Math.cos(i * 1.4) * 0.085, 0.2 + (i % 2) * 0.03, 0.42 + Math.sin(i * 1.4) * 0.085, i, () => turned(k, "linen", [-0.03, 0.02, 0], [0.05, 0.3, 0.03], [[0.03, 0], [0.032, 0.5], [0.028, 0.97], [0.002, 1]], 10, { tint: [CREAM, OCHRE, SAGE, ROSE, INDIGO, CLAY][i], lm: 5 })); yield; powerStrip(k, -7.7, 1.3, P / 2, [[-0.2, -0.05]]);
    yield; rattanChair(k, -7.1, -1.9, P / 2, { linen: LINEN, pillow: GRANA }); yield; round(k, "marble", -7.2, 0.46, -2.78, 0.21, 0.025, { tint: STONE, lm: 14, seg: 28 }); k.lathe("brass", -7.2, 0, -2.78, [[0.14, 0], [0.14, 0.01], [0.012, 0.02], [0.012, 0.455], [0.05, 0.462]], 20, { tint: BRASS, lm: 7 }); yield; posy(k, -7.16, 0.485, -2.8, CLAY, CREAM, 4, 1.4); R.solids.push([-7.56, -2.32, -6.66, -1.46], [-7.42, -3.0, -6.98, -2.56]);
    // ---- the back wall: an oak shelf with folded linen, light under each board; hats over it; the shop's words
    // Stop short of the door casing at 8.82, including the cap over the shelves.
    const shelfW = 5.72, shelfX = 3.05 + shelfW / 2;
    yield; R.wall("back", () => {
      const X = shelfX, D = 0.42, S = shelfW; k.box("oak", X, 0, 0.036, S - 0.064, 2.2, 0.03, { tint: mul(OAK, 0.62), lm: 9, skip: "bn" }); for (let i = 0; i < 6; i++) k.box("oak", X - S / 2 + 0.016 + (i * (S - 0.032)) / 5, 0, D / 2 + 0.03, 0.032, 2.2, D, { tint: OAK, lm: 9, bevel: 0.004, skip: "bn" }); const Y = [0.08, 0.52, 0.94, 1.36, 1.78, 2.2]; for (const [j, y] of Y.entries()) for (let i = 0; i < 5; i++) { const cx = X - S / 2 + 0.032 + ((S - 0.032) / 5) * (i + 0.5) - 0.016, cw = (S - 0.032) / 5 - 0.034; if (j < 5) k.box("oak", cx, y - 0.028, D / 2 + 0.03, cw, 0.028, D - 0.01, { tint: OAK, lm: 11, bevel: 0.003, skip: "ewn", off: [i, j] }); if (j > 1) { k.box("glow", cx, y - 0.036 - (j === 5 ? 0.0 : 0), D - 0.02, cw - 0.1, 0.007, 0.012, { tint: [5, 3.9, 2.6], lm: 0.4, skip: "", noCast: true }); R.lamp([cx, y - 0.07, D - 0.03], 1.7, [1, 0.78, 0.54]); } } k.box("oak", X, 2.2, D / 2 + 0.035, S + 0.03, 0.035, D + 0.03, { tint: OAK, lm: 12, bevel: 0.006, skip: "n" });
      const T: RGB[] = [CREAM, SAND, CLAY, SAGE, INDIGO, ROSE, OCHRE, SKY, LINEN, GRANA], r = rng(41); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const cx = X - S / 2 + 0.016 + ((S - 0.032) / 5) * (i + 0.5), y = Y[j], z = 0.25, kind = (i * 2 + j * 3) % 7; if (kind === 2 && j > 0) { k.lathe("clay", cx - 0.24, y, z, [[0.05, 0], [0.09, 0.05], [0.1, 0.13], [0.06, 0.2], [0.04, 0.24], [0.05, 0.26]], 18, { tint: [CLAY, STONE, hex("#8a7a5c")][(i + j) % 3], lm: 10 }); folded(k, cx + 0.16, y, z, 0.02, [T[(i + j) % 10], T[(i + j + 3) % 10], T[(i + j) % 10]], { w: 0.32, d: 0.27 }); }
        else if (kind === 5 && j < 4) { basket(k, cx - 0.2, y, z, 0.15, 0.2, [1, 0.9, 0.74]); folded(k, cx - 0.2, y + 0.13, z, 0.5, [T[(i * 3 + j) % 10], T[(i + 5) % 10]], { w: 0.2, d: 0.18 }); basket(k, cx + 0.24, y, z, 0.13, 0.15, [0.78, 0.6, 0.42]); }
        else for (const [q, s] of (j === 0 ? [[-0.36, 0], [0, 1], [0.36, 2]] : [[-0.35, 0], [0.01, 1], [0.36, 2]]) as [number, number][]) { const m = 3 + Math.floor(r() * 4), base = T[(i * 3 + j * 2 + s) % 10]; folded(k, cx + q * 0.98, y, z + (r() - 0.5) * 0.02, (r() - 0.5) * 0.05, Array.from({ length: m }, (_, a) => (a === m - 2 && s === 1 ? T[(i + j + 6) % 10] : mul(base, 0.92 + (a % 2) * 0.1))), { w: 0.3, d: 0.27, collar: (i + j + s) % 3 === 0 }); } }
      for (const [i, [x, y, s, c]] of ([[4.0, 2.88, 1.12, GRANA], [4.62, 2.82, 0.98, BRONZE], [5.2, 2.93, 1.1, INDIGO], [5.82, 2.83, 1.02, CLAY], [6.42, 2.92, 1.12, BRONZE], [7.03, 2.82, 0.98, OCHRE], [7.62, 2.9, 1.08, GRANA], [8.24, 2.84, 1.04, BRONZE]] as [number, number, number, RGB][]).entries()) { hat(k, x - 0.2, y, 0.012, i * 0.7 - 1.2, { wall: true, s, band: c, tint: [[1.05, 0.98, 0.84], [0.95, 0.78, 0.55], [1.08, 1.03, 0.94], [0.82, 0.62, 0.42]][i % 4] as RGB, roll: 0.02 }); }
      // behind the counter: the prices, and a long low cupboard
      framed(k, 11.95, 2.56, 1.64, 1.66, R.pic(1.64, 1.66, menu("Precios", ["Guayaberas|$950", "Blusas bordadas|$550", "Vestidos|$890", "Sombreros|$390", "Sandalias|$750"], { bg: "#2b2622", accent: "#e0b980", seed: 4 }), 340), BRONZE, { f: 0.02, mat: "lacquer" }); for (const x of [11.5, 12.4]) R.lamp(gooseneck(k, x, 3.62, BRASS, { out: 0.5 }), 5);
      framed(k, 10.03, 2.75, 1.26, 0.66, R.pic(1.26, 0.66, plaque(sign("SALE 20% OFF").replace("! ", "!\n"), "#8f2f45", "#f7ecd8", { font: SERIF, size: 0.42, sub: 0.3, border: "#e7c98f", seed: 6, worn: 0.4 }), 420), OAK, { f: 0.02 });
      k.box("oak", 11.95, 0.08, 0.24, 3.3, 0.8, 0.42, { tint: mul(OAK, 0.86), lm: 9, skip: "bn", bevel: 0.006 }); k.box("marble", 11.95, 0.88, 0.245, 3.38, 0.035, 0.45, { tint: STONE, lm: 16, skip: "", bevel: 0.006 }); for (let i = 0; i < 5; i++) { k.box("petate", 10.63 + i * 0.66, 0.15, 0.455, 0.6, 0.66, 0.014, { tint: [1.02, 0.94, 0.78], lm: 9, skip: "n" }); soft(k, "brass", 10.63 + i * 0.66 + (i % 2 ? -0.24 : 0.24), 0.46, 0.475, 0.024, 0.024, 0.028, { tint: BRASS, lm: 2, e: 1, seg: 10, rows: 6 }); }
      const t = 0.915; folded(k, 10.6, t, 0.26, 0.05, [GRANA, CREAM, CLAY], { w: 0.34, d: 0.26 }); k.lathe("clay", 11.05, t, 0.25, [[0.06, 0], [0.11, 0.07], [0.12, 0.18], [0.07, 0.29], [0.045, 0.35], [0.06, 0.38]], 22, { tint: hex("#a86a4a"), lm: 12 }); spools(12.9, t, 0.25); posy(k, 13.35, t, 0.25, STONE, ROSE, 8, 1.7); jar(k, 11.42, t, 0.25, 0.07, 0.16, OCHRE); jar(k, 11.6, t, 0.28, 0.06, 0.13, GRANA); for (let i = 0; i < 2; i++) box(k, labels("box")[8], 12.35, t + i * 0.09, 0.24, 0.26, 0.088, 0.2);
      socket(k, 10.18, 1.25, "switch"); });
    yield; door(R, "back", 9.35, 0.86, 2.1, OAK, OAK, { mat: "oak" });
    yield; function spools(x: number, y: number, z: number) { for (const [i, c] of [GRANA, OCHRE, INDIGO, CREAM, CLAY].entries()) { const X = x + (i % 3) * 0.1 - 0.1, Z = z + (i > 2 ? 0.09 : -0.02) + 0.0; k.lathe("wool", X, y + 0.012, Z, [[0.02, 0], [0.04, 0.012], [0.036, 0.07], [0.018, 0.092]], 14, { tint: c, lm: 7 }); k.lathe("oak", X, y, Z, [[0.036, 0], [0.036, 0.012], [0.014, 0.013]], 12, { tint: OAK, lm: 3 }); k.lathe("oak", X, y + 0.1, Z, [[0.016, 0], [0.016, 0.01], [0, 0.011]], 10, { tint: OAK, lm: 2 }); } }
    // the shop's words on a painted board over the shelf, one for each bay
    yield; R.wall("back", () => { k.box("oak", shelfX, 2.235, 0.33, shelfW + 0.03, 0.2, 0.022, { tint: mul(OAK, 0.9), lm: 8, bevel: 0.004, skip: "" }); k.rect("pic", [3.05, 2.243, 0.3425], [shelfW, 0, 0], [0, 0.184, 0], { lm: 14, noCast: true, pic: R.pic(5.9, 0.184, (g, a, b) => { g.fillStyle = "#f3e8d4"; g.fillRect(0, 0, a, b); g.fillStyle = "#6d2f33"; g.textAlign = "center"; g.textBaseline = "middle"; const q = g as unknown as { letterSpacing: string }; if ("letterSpacing" in g) q.letterSpacing = `${b * 0.05}px`; g.font = `700 ${b * 0.7}px ${SERIF}`; ["ROPA TÍPICA", "GUAYABERAS", "REBOZOS", "HUIPILES", "SOMBREROS"].forEach((t, i) => g.fillText(t, (a * (i + 0.5)) / 5, b * 0.54, a * 0.19)); if ("letterSpacing" in g) q.letterSpacing = "0px"; brush(g, a, b, 5, 0.5); }, 420) }); });
    // ---- the rails: guayaberas, shawls, huipiles and dresses, embroidered blouses
    yield; const railStart = k.pieces.length; const RAILS: [number, number][] = [[-4, -1], [-4, 2.5], [1, 0.5]]; for (const [i, [x, z]] of RAILS.entries()) rail(k, x, z, 0, 2.52, 1.62, { wood: i % 2 ? OAK : mul(OAK, 0.92), d: 0.6 }); // (what she sells most, as it hangs: `hung` for the pieces with embroidery and pleats, `garment` for the other cuts)
    yield; const D1 = hex("#c9d6da"), D2 = hex("#e9ded0"), one = (x: number, z: number, i: number, a: number, m: number, c: Kind | Cut, tint: RGB | undefined, v = 0, long = false) => { const y = 1.632; tint = tint && mul(tint, 1.14); const pc = i % 5 === 1 || i % 5 === 3; if (c === "guayabera" || c === "blusa" || c === "huipil" || c === "vestido" || c === "falda" || c === "pantalon") hung(k, W, c, x, y, z, a, { tint, v, long, seed: i * 3 + Math.round(x * 7) + 40, pc, sway: 0.7 + m * 0.7, tag: i % 4 === 3 }); else garment(k, G, c, x, y, z, a, { tint, cloth: v ? ["", "rayas", "hojas", "flores"][v] : undefined, seed: i * 5 + Math.round(z * 3) + 11, size: 0.93 + ((i * 7) % 6) * 0.028, pc, room: m }); };
    // (as a shop hangs them: by colour, from white over sand to blue; the women's from white with embroidery to green and brick)
    yield; const MEN: [Kind | Cut, RGB | undefined, number?, boolean?][] = [["guayabera", CREAM], ["guayabera", hex("#9db4c6"), 0, true], ["camisa", hex("#4a7296")], ["guayabera", hex("#7f9cb4")], ["guayabera", hex("#c9b48c")], ["camisa", hex("#a89a72")], ["guayabera", SAND, 0, true], ["camisa", hex("#b3a27c")], ["guayabera", hex("#cdbf9f")], ["guayabera", LINEN], ["guayabera", CREAM, 0, true], ["camisa", hex("#ece4d2")], ["guayabera", CREAM], ["guayabera", CREAM, 0, true], ["camisa", CREAM], ["guayabera", hex("#efe9dc")], ["guayabera", CREAM], ["camisa", hex("#a9bccb")], ["guayabera", hex("#8fa9bd"), 0, true], ["guayabera", hex("#9fb4c4")], ["camisa", hex("#6f8fae")], ["guayabera", hex("#a9c0d0")]];
    yield; const WOMEN: [Kind | Cut, RGB | undefined, number?][] = [["blusa", undefined, 0], ["huipil", undefined, 0], ["blusa", undefined, 1], ["huipil", undefined, 1], ["recto", CREAM], ["blusa", undefined, 2], ["huipil", undefined, 2], ["blusa", undefined, 0], ["tunica", CREAM], ["blusa", undefined, 1], ["cruzado", CREAM], ["huipil", undefined, 0], ["tirantes", CREAM], ["blusa", undefined, 2], ["recto", LINEN], ["kimono", hex("#5f7358")], ["cruzado", hex("#3f5a45")], ["tablones", hex("#4d6650")], ["kimono", hex("#7a8a6a")], ["recto", hex("#5a6b4c")], ["cruzado", CLAY], ["tablones", GRANA], ["kimono", hex("#a8433f")], ["recto", CLAY], ["vestido", [0.93, 0.62, 0.5], 2], ["cruzado", hex("#9c4a34")], ["tablones", hex("#b5562c")]];
    yield; filled(-5.12, -2.9, 3, (i, x, a, m) => { const q = MEN[i % MEN.length]; one(x, -1, i, a, m, ...q); }, { at: 0.62, hole: 0.12 }); filled(-0.12, 2.1, 8, (i, x, a, m) => { const q = WOMEN[i % WOMEN.length]; one(x, 0.5, i, a, m, ...q); }, { at: 0.4, hole: 0.12 });
    yield; for (const [i, v] of [0, 3, 1, 5, 2].entries()) shawlOver(k, W, v, -4 - 1.04 + i * 0.27 + (i === 3 ? 0.03 : 0), 1.62, 2.5, (i % 3 - 1) * 0.05, { w: 0.26 + (i % 2) * 0.05, drop: 0.82 + ((i * 5) % 4) * 0.055, seed: i + 2, rail: 0.0125 }); for (const [i, [x, c, t, v]] of ([[-3.52, "quex", GRANA, 0], [-3.4, "quex", undefined, 2], [-3.14, "quex", hex("#c9b18a"), 0], [-3.05, "tunica", D2, 0], [-2.94, "kimono", CLAY, 0]] as [number, Cut, RGB | undefined, number][]).entries()) one(x, 2.5, i + 3, P / 2 + [0.1, -0.12, 0.66, 0.05, -0.1][i], 0.8, c, t, v);
    yield; for (const [x, z, s] of [[-4.75, -1, 0], [-3.4, -1, 1], [0.4, 0.5, 2], [1.7, 0.5, 3]]) { if (s % 2) { sandals(k, x, 0.262, z + 0.02, 0.1, [hex("#8a5230"), hex("#c39a6a"), hex("#4a2a1c")][s % 3], { rope: s === 3 }); sandals(k, x - 0.3, 0.262, z, -0.05, [hex("#4a2a1c"), CLAY, hex("#8a5230")][s % 3], { rope: s === 5 }); } else { basket(k, x, 0.262, z, 0.17, 0.17, [1, 0.92, 0.78]); folded(k, x, 0.36, z, 0.6, [[GRANA, CREAM], [INDIGO, SAND], [SAGE, CREAM]][s / 2], { w: 0.22, d: 0.2 }); } }
    // ---- by the entrance a low table instead of a fourth rail, so one sees the counter and Valeria from the door
    yield; k.at(1.03, 0, 3.4, 0, () => { const T = 0.76; table(k, 0, 0, 0, 2.6, 0.7, OAK, { h: T, turned: true }); for (let i = 0; i < 4; i++) k.box("oak", 0, 0.2, (i - 1.5) * 0.14, 2.42, 0.018, 0.13, { tint: mul(OAK, 0.88 + (i % 3) * 0.06), lm: 9, bevel: 0.003, skip: "", off: [i * 0.6, i * 0.3] });
      // (guayaberas as they come from the ironing board, a basket of rolled shawls, a hat, cloths by the metre)
      for (const [i, [x, z, s, u]] of ([[-1.04, -0.2, 0, [2, 1, 3]], [-0.63, -0.19, 1, [2, 4]], [-1.03, 0.14, 3, [2]], [-0.62, 0.15, 2, [1, 5]]] as [number, number, number, number[]][]).entries()) ironed(k, N, s, x, T, z, (i % 3 - 1) * 0.05, { under: u, s: 1.0 });
      basket(k, -0.2, T, -0.15, 0.17, 0.16, [0.62, 0.52, 0.38], "petate"); for (let i = 0; i < 7; i++) { const a = i * 0.9, q = i === 6 ? 0 : 0.085; turned(k, "wool", [-0.2 + Math.cos(a) * q, T + 0.06, -0.15 + Math.sin(a) * q], [-0.2 + Math.cos(a) * q * 1.45, T + 0.29 + (i % 3) * 0.025, -0.15 + Math.sin(a) * q * 1.45], [[0.036, 0], [0.038, 0.5], [0.036, 0.97], [0.022, 0.985], [0.002, 0.965]], 16, { tint: [hex("#3f6b4a"), GRANA, hex("#1f5a8a"), OCHRE, INDIGO, hex("#a8433f"), hex("#5f8a68")][i], lm: 7 }); }
      hat(k, 0.27, T, -0.08, 0.5, { s: 1.0, band: GRANA, tint: [1.08, 1.02, 0.9] }); folded(k, 0.76, T, -0.18, -0.06, [SAGE, CREAM, OCHRE], { w: 0.42, d: 0.3, h: 0.042, mat: "wool" }); folded(k, 0.92, T, 0.21, 0.09, [GRANA, hex("#c2356f")], { w: 0.4, d: 0.2, h: 0.042, mat: "wool" }); folded(k, 1.13, T, -0.17, 0.03, [hex("#b0305c"), GRANA], { w: 0.2, d: 0.3, h: 0.042, mat: "wool" });
      basket(k, -0.95, 0.219, 0, 0.18, 0.2, [0.92, 0.76, 0.54]); folded(k, -0.4, 0.219, 0.02, 0.03, [CREAM, SAND, CREAM, LINEN, CREAM], { w: 0.42, d: 0.3, h: 0.045 }); folded(k, 0.1, 0.219, 0.02, -0.05, [INDIGO, SKY, INDIGO], { w: 0.42, d: 0.3, h: 0.045 }); sandals(k, 0.6, 0.219, 0.08, 0.1, hex("#8a5230")); sandals(k, 0.86, 0.219, 0.05, -0.06, hex("#c39a6a"), { rope: true }); sandals(k, 1.12, 0.219, -0.03, 0.2, hex("#4a2a1c")); });
    yield; basket(k, -0.62, 0, 3.5, 0.2, 0.34, [0.96, 0.82, 0.6]); for (let i = 0; i < 6; i++) { const a = i * 2.4, q = i ? 0.09 : 0; rolled(k, -0.62 + Math.cos(a) * q, 0.1, 3.5 + Math.sin(a) * q, 0.34 + ((i * 7) % 5) * 0.03, 0.04, [GRANA, OCHRE, CREAM, INDIGO, SAGE, CLAY][i], 0.05, a); } R.solids.push([-0.82, 3.3, -0.42, 3.7]);
    yield; handCard(R, 1.18, 0.76, 3.12, "Guayaberas\n$950", { w: 0.15, h: 0.1, rot: 0.1 }); yield; handCard(R, -4.8, 0.855, 4.94, "Sombreros\n$390", { w: 0.13, h: 0.09, rot: 0.5 }); R.wall("front", () => exitSign(R, 8, 2.98, { w: 0.4 }));
    // ---- the dress forms, the round table of hats
    yield; form(k, -6.6, -4.3, 0.5, {}); yield; worn(k, W, "huipil", -6.6, -4.3, 0.5, { v: 0, skirt: hex("#efe4cf"), seed: 3 }); { const [x, z] = [-0.98, -2.05]; k.lathe("oak", x, 0, z, [[0.52, 0], [0.52, 0.13], [0.54, 0.14], [0.54, 0.165], [0.53, 0.172]], 36, { tint: OLD, lm: 11 }); k.poly("boards", [x, 0.172, z], [1, 0, 0], [0, 0, -1], Array.from({ length: 36 }, (_, i): [number, number] => [Math.cos((i / 36) * 6.283) * 0.53, Math.sin((i / 36) * 6.283) * 0.53]), [], { tint: OLD, lm: 14 }); k.at(0, 0.172, 0, 0, () => { form(k, x, z, 0.12, {}); worn(k, W, "vestido", x, z, 0.12, { v: 7, tint: hex("#ff9488"), belt: OCHRE, seed: 5 }); }); shawlOver(k, W, 5, x + 0.135, 1.592, z - 0.005, 0.12, { w: 0.13, drop: 0.5, seed: 3, rail: 0.02 }); handCard(R, x + 0.3, 0.174, z + 0.34, "Hecho en\ncasa", { w: 0.15, h: 0.1, rot: 0.1 }); R.solids.push([x - 0.5, z - 0.5, x + 0.5, z + 0.5]); for (const [a, b] of [[-0.5, 0.9], [0.55, 0.75], [0.1, -0.9]]) R.lamp([x + a, 3.5, z + b], 9, [1, 0.84, 0.66], 0.03); }
    yield; form(k, -3.55, -4.2, 0.25, {}); yield; worn(k, W, "blusa", -3.55, -4.2, 0.25, { v: 1, skirt: INDIGO, seed: 6 }); yield; form(k, 6.9, 0.8, -P / 2 - 0.35, {}); yield; worn(k, W, "vestido", 6.9, 0.8, -P / 2 - 0.35, { v: 9, tint: hex("#d9a878"), belt: CREAM, seed: 7 }); yield; form(k, -2.4, 4.7, P - 0.35, { man: true }); yield; worn(k, W, "guayabera", -2.4, 4.7, P - 0.35, { man: true, seed: 4 });
    yield; round(k, "boards", -5, 0.82, 4.6, 0.43, 0.034, { tint: OAK, lm: 18, seg: 36 }); k.lathe("oak", -5, 0, 4.6, [[0.2, 0], [0.2, 0.02], [0.06, 0.045], [0.045, 0.1], [0.04, 0.7], [0.07, 0.8], [0.12, 0.82]], 22, { tint: mul(OAK, 0.85), lm: 9 }); for (let i = 0; i < 4; i++) hat(k, -5.17, 0.858 + i * 0.03, 4.5, 0.3 + i * 0.35, { band: [BRONZE, GRANA, INDIGO, BRONZE][i], tint: [1.05 - i * 0.02, 0.98 - i * 0.03, 0.84 - i * 0.04] }); for (let i = 0; i < 2; i++) hat(k, -4.83, 0.858 + i * 0.03, 4.79, 1.4 + i * 0.4, { band: [CLAY, OCHRE][i], tint: [[0.86, 0.66, 0.45], [1.08, 1.03, 0.94]][i] as RGB, s: 0.94 });
    // ---- the counter: fluted oak under stone, bags, the till, ribbon and paper
    yield; const cx = 4.6, cz = -3.6, CW = 3.4, D = 1.0, top = 1.06, F = cz + D / 2; k.box("marble", cx, top - 0.05, cz, CW, 0.05, D, { tint: STONE, lm: 22, bevel: 0.012, skip: "" }); k.box("oak", cx, 0.09, cz, CW - 0.12, top - 0.14, D - 0.12, { tint: mul(OAK, 0.7), lm: 8, skip: "tb" }); k.box("rubber", cx, 0, cz, CW - 0.2, 0.09, D - 0.2, { tint: [0.03, 0.025, 0.02], lm: 4, skip: "tb" }); const flute = (n: number, x0: number, z0: number, dx: number, dz: number) => { for (let i = 0; i < n; i++) { const X = x0 + dx * (i + 0.5), Z = z0 + dz * (i + 0.5), s = Math.hypot(dx, dz) * 0.5; k.grid("oak", [0.1, top - 0.055].map((y) => Array.from({ length: 7 }, (_, j): V3 => { const a = P - (j / 6) * P, u = Math.cos(a) * s, v = Math.sin(a) * s * 0.7; return dz ? [X + (dz < 0 ? v : -v), y, Z + Math.sign(dz) * u] : [X + u, y, Z + v]; })), { tint: mul(OAK, 0.94 + ((i * 7) % 5) * 0.03), lm: 9, rot: true, off: [i * 0.37, 0] }); } }; flute(54, cx - CW / 2 + 0.06, F - 0.06, (CW - 0.12) / 54, 0); flute(14, cx - CW / 2 + 0.06, cz - D / 2 + 0.06, 0, (D - 0.12) / 14); flute(14, cx + CW / 2 - 0.06, F - 0.06, 0, -(D - 0.12) / 14); k.box("brass", cx, 0.088, cz, CW - 0.07, 0.014, D - 0.07, { tint: BRASS, lm: 5, skip: "tb" });
    yield; const logo = R.pic(0.24, 0.12, plaque("Hilos", "#efe4cf", "#8f2f45", { font: "'Colibri Script', cursive", border: null, size: 0.74, worn: 0 }), 500, "bag"); yield; register(R, 5.6, top, cz - 0.02, P, { tint: BRONZE, lines: ["Venta 27", "1 × Guayabera|950", "1 × Sombrero|390"] }); yield; cardReader(k, 5.24, top, cz + 0.3, -0.2); yield; receipts(R, 5.98, top, cz - 0.12, P + 0.1, { tint: BRONZE }); yield; codeStand(R, 5.05, top, cz + 0.34, 0.15, "Catálogo"); yield; deskThings(k, 4.22, top, cz + 0.3, 0.3, ["pens"], INDIGO); k.tube("linen", [[4.36, top + 0.006, cz + 0.12], [4.46, top + 0.004, cz + 0.28], [4.62, top + 0.007, cz + 0.33], [4.74, top + 0.004, cz + 0.27], [4.84, top + 0.006, cz + 0.36]], 0.008, 4, { tint: hex("#e6b84a"), lm: 5 }); k.lathe("wool", 4.33, top, cz + 0.1, [[0.03, 0], [0.036, 0.012], [0.03, 0.022], [0.001, 0.022]], 16, { tint: hex("#e6b84a"), lm: 5 }); for (const e of [1, -1]) { rod(k, "steel", [[4.98, top + 0.004, cz - 0.02], [4.88, top + 0.005, cz + e * 0.012 - 0.01]], 0.0055, { tint: [0.75, 0.75, 0.76], lm: 2 }); k.tube("lacquer", Array.from({ length: 11 }, (_, i): V3 => [5.02 + Math.cos((i / 10) * 6.283) * 0.024, top + 0.006, cz - 0.02 - e * 0.022 + Math.sin((i / 10) * 6.283) * 0.018]), 0.0045, 5, { tint: [0.03, 0.03, 0.03], lm: 1 }); } paperBag(k, 3.3, top, cz + 0.08, 0.12, 0.27, 0.33, logo, hex("#efe4cf")); yield; paperBag(k, 3.66, top, cz - 0.02, -0.18, 0.22, 0.27, R.pic(0.24, 0.12, plaque("Hilos", "#8f2f45", "#f3e6cf", { font: "'Colibri Script', cursive", border: null, size: 0.74, worn: 0 }), 500, "bag2"), hex("#8f2f45")); yield; ironed(k, N, 4, 4.55, top, cz + 0.06, 0.08, { under: [2], s: 0.98 }); k.box("paper", 4.98, top, cz + 0.2, 0.3, 0.004, 0.22, { tint: WHITE, lm: 6 }); yield; round(k, "oak", 6.1, top, cz + 0.32, 0.09, 0.014, { tint: OAK, lm: 8, seg: 20 }); for (let i = 0; i < 3; i++) k.lathe("brass", 6.07 + i * 0.03, top + 0.014, cz + 0.3 + (i % 2) * 0.04, [[0.013, 0], [0.016, 0.004], [0.013, 0.008]], 14, { tint: BRASS, lm: 2 }); yield; posy(k, 6.18, top, cz - 0.3, CLAY, hex("#f0c98a"), 3, 1.5); yield; jar(k, 4.06, top, cz - 0.2, 0.055, 0.12, OCHRE, { level: 0.5 }); for (const [x, y, z] of [[5.15, 2.3, cz + 0.2], [5.82, 2.62, cz - 0.05]]) pendant(R, x, y, z, "enamel", { size: 1.25, power: 8, tint: GRANA });
    yield; carton(k, 2.62, 0, -4.78, 0.2, 0.46, 0.32, 0.36, { open: true }); yield; folded(k, 2.62, 0.2, -4.78, 0.2, [SKY, CREAM], { w: 0.34, d: 0.25 }); yield; carton(k, 2.5, 0, -5.3, -0.1, 0.42, 0.36, 0.34, {}); yield; carton(k, 2.52, 0.36, -5.3, 0.15, 0.36, 0.24, 0.3, {}); R.solids.push([2.2, -5.55, 2.95, -4.5]); yield; ladder(k, 1.28, -4.62, 0.12, { h: 1.7, wood: mul(OAK, 0.85) }); R.solids.push([1.0, -5.05, 1.6, -4.2]); R.wall("back", () => calendar(R, 14.02, 1.62, { from: "Mercería La Aguja · Puerto Colibrí" })); yield; camera(k, 7.55, R.h, -5.55);
    // the round table before it: today's pieces
    yield; round(k, "marble", 1.15, 0.74, -2.15, 0.52, 0.036, { tint: STONE, lm: 20, seg: 44, edge: "brass", edgeTint: BRASS }); k.lathe("oak", 1.15, 0, -2.15, [[0.3, 0], [0.3, 0.03], [0.12, 0.07], [0.075, 0.18], [0.075, 0.6], [0.16, 0.73], [0.18, 0.74]], 26, { tint: mul(OAK, 0.9), lm: 11 }); R.solids.push([0.75, -2.55, 1.55, -1.75]); yield; folded(k, 0.98, 0.776, -2.02, 0.35, [GRANA, ROSE, GRANA, CREAM], { w: 0.34, d: 0.27 }); yield; basket(k, 1.38, 0.776, -2.3, 0.14, 0.15, [0.86, 0.68, 0.48]); for (let i = 0; i < 4; i++) k.at(1.38 + Math.cos(i * 1.6) * 0.055, 0.86, -2.3 + Math.sin(i * 1.6) * 0.055, i, () => k.lathe("wool", 0, 0, 0, [[0.012, 0], [0.042, 0.02], [0.05, 0.045], [0.042, 0.07], [0.012, 0.088]], 14, { tint: [OCHRE, INDIGO, CLAY, SAGE][i], lm: 7 })); k.lathe("clay", 1.1, 0.776, -2.42, [[0.05, 0], [0.085, 0.05], [0.095, 0.14], [0.055, 0.22], [0.035, 0.27], [0.046, 0.29]], 20, { tint: hex("#efe0c8"), lm: 12 }); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = 0.05 + (i % 3) * 0.03; k.tube("leafy", [[1.1, 1.04, -2.42], [1.1 + Math.cos(a) * q * 0.6, 1.25, -2.42 + Math.sin(a) * q * 0.6], [1.1 + Math.cos(a) * q * 1.5, 1.42 + (i % 2) * 0.07, -2.42 + Math.sin(a) * q * 1.5]], 0.0018, 4, { tint: [0.6, 0.45, 0.25], lm: 2 }); soft(k, "wool", 1.1 + Math.cos(a) * q * 1.55, 1.4 + (i % 2) * 0.07, -2.42 + Math.sin(a) * q * 1.55, 0.022, 0.09, 0.022, { tint: [0.82, 0.66, 0.42], lm: 3, e: 1, seg: 8, rows: 6 }); } sandals(k, 1.42, 0.776, -1.92, 0.5, hex("#8a5230"));
    // ---- the right wall: sandals on oak boards, the tall mirror, a picture
    yield; R.wall("right", () => { const X = 2.4, S = 2.36, Y = [0.34, 0.76, 1.18, 1.6]; for (const s of [-1, 1]) k.box("oak", X + s * (S / 2 - 0.016), 0, 0.2, 0.032, 2.02, 0.37, { tint: OAK, lm: 9, bevel: 0.004, skip: "bn" }); k.box("oak", X, 2.0, 0.2, S + 0.02, 0.034, 0.39, { tint: OAK, lm: 12, bevel: 0.005, skip: "n" }); k.box("plaster", X, 0, 0.012, S - 0.06, 2.0, 0.012, { tint: hex("#d8b08c"), lm: 11, skip: "bn" }); const L2: RGB[] = [hex("#8a5230"), hex("#c39a6a"), hex("#4a2a1c"), CLAY, hex("#d9c4a0"), GRANA, INDIGO, SAGE]; for (const [j, y] of Y.entries()) { k.box("oak", X, y - 0.026, 0.2, S - 0.064, 0.026, 0.36, { tint: OAK, lm: 12, bevel: 0.003, skip: "ewn" }); k.box("glow", X, (Y[j + 1] ?? 2.0) - 0.033, 0.36, S - 0.24, 0.007, 0.01, { tint: [5, 3.9, 2.6], lm: 0.4, skip: "", noCast: true }); for (const q of [-0.7, 0, 0.7]) R.lamp([X + q, (Y[j + 1] ?? 2.0) - 0.07, 0.34], 2, [1, 0.78, 0.54]); for (let i = 0; i < 8; i++) sandals(k, X - S / 2 + 0.2 + i * 0.281, y, 0.215 + (i % 2) * 0.012, ((i * 5 + j) % 5 - 2) * 0.05, L2[(i * 3 + j * 2) % 8], { rope: (i + j * 3) % 4 === 1, pc: i % 2 === 1 }); } for (let i = 0; i < 4; i++) box(k, labels("box")[[8, 3, 8, 7][i]], X - 0.75 + i * 0.5, 0.012, 0.2, 0.32, 0.12, 0.26); for (const [x, y] of [[1.75, 2.62], [2.4, 2.72], [3.05, 2.62]]) hat(k, x, y, 0.012, x, { wall: true, s: 1.02, band: [BRONZE, GRANA, INDIGO][Math.round(x) % 3] });
      const m = 5.0, mw = 1.06, mh = 2.25, ar = mw / 2, N = 18, O: [number, number][] = [[-mw / 2, 0.1], [mw / 2, 0.1], ...Array.from({ length: N + 1 }, (_, i): [number, number] => [Math.cos((i / N) * P) * ar, 0.1 + mh - ar + Math.sin((i / N) * P) * ar])]; glassIn(k, "tall", [m, 0, 0.03], [1, 0, 0], [0, 1, 0], O); const E: V3[] = [[m - mw / 2, 0.08, 0.03], [m - mw / 2, 0.1 + mh - ar, 0.03], ...Array.from({ length: N - 1 }, (_, i): V3 => [m - Math.cos(((i + 1) / N) * P) * ar, 0.1 + mh - ar + Math.sin(((i + 1) / N) * P) * ar, 0.03]), [m + mw / 2, 0.1 + mh - ar, 0.03], [m + mw / 2, 0.08, 0.03]]; k.tube("oak", E, 0.026, 8, { tint: OAK, lm: 7 }); k.box("oak", m, 0.05, 0.035, mw + 0.05, 0.055, 0.06, { tint: OAK, lm: 7, bevel: 0.008, skip: "n" });
      sconce(k, m - 0.95, 1.95, lamp, { tint: STONE }); sconce(k, m + 0.95, 1.95, lamp, { tint: STONE }); minisplit(k, 6.6, 3.75); framed(k, 8.15, 1.95, 0.62, 0.82, R.pic(0.62, 0.82, print(3, { calm: true }), 300), OAK, { mount: 0.08, f: 0.018 }); spots(k, 1.0, 6.2, 4.3, 1.1, -1, 5, lamp, { power: 9, up: 0.305 }); });
    // ---- the table of folded things in the middle, a wooden bench by the fitting rooms
    yield; const front = k.pieces.length; table(k, 4.2, 1.0, 0, 1.38, 0.68, OAK, { h: 0.78 }); for (const [i, [x, c]] of ([[3.76, [ROSE, CLAY, ROSE, CREAM]], [4.16, [CREAM, CREAM, SAND]], [4.56, [SAGE, CREAM, SAGE, SAGE]]] as [number, RGB[]][]).entries()) folded(k, x, 0.78, 1.0 + (i % 2) * 0.04, (1 - i) * 0.06, c, { collar: i > 0 }); for (let i = 0; i < 2; i++) k.box("oak", 4.2, 0.2, 0.84 + i * 0.32, 1.2, 0.02, 0.28, { tint: mul(OAK, 0.9), lm: 8, bevel: 0.004, skip: "" }); for (const [i, x] of [3.85, 4.2, 4.55].entries()) { k.box("oak", x, 0.22, 1.0, 0.3, 0.15, 0.4, { tint: mul(OAK, 0.8 + i * 0.1), lm: 8, bevel: 0.005 }); }
    yield; const tableTop = topOf(k, 4.2, 0.78, 1);
    lay(k, tableTop, () => {
      for (const [x, z, y, turn, tint] of [[4.16, 1.04, 0.882, 0, SAND], [4.56, 1, 0.915, -0.06, SAGE]] as [number, number, number, number, RGB][]) k.at(x, y, z, turn, () => {
        k.rect("linen", [-0.013, 0.001, 0.11], [0.026, 0, 0], [0, 0, -0.097], { tint: mul(tint, 0.83), noCast: true });
        for (const z of [0.041, 0.09]) k.lathe("gloss", 0, 0.002, z, [[0.005, 0], [0.005, 0.002], [0, 0.002]], 8, { tint: CREAM });
      });
      k.at(3.76, 0.915, 1, 0.06, () => {
        for (const x of [-0.105, 0.087]) for (const u of [0, 0.011])
          k.rect("linen", [x + u, 0.001, 0.114], [u ? 0.003 : 0.007, 0, 0], [0, 0, -0.228], { tint: u ? CLAY : GRANA });
      });
    });
    k.box("oak", 6.4, 0.38, 2.5, 1.58, 0.045, 0.42, { tint: OAK, lm: 14, bevel: 0.008, skip: "" }); for (const s of [-1, 1]) k.box("oak", 6.4 + s * 0.62, 0, 2.5, 0.05, 0.38, 0.36, { tint: mul(OAK, 0.85), lm: 6, bevel: 0.006 }); yield; soft(k, "linen", 6.4, 0.42, 2.5, 1.5, 0.07, 0.4, { tint: LINEN, lm: 13, e: 0.12, ev: 0.5, seg: 36, rows: 7, puff: 0.008 });
    // ---- two fitting rooms under a plaster beam, linen curtains on brass
    yield; { const z0 = 3.6, x0 = 5.12, x1 = 8, H = 2.42, mid = 6.56, T = 0.09; for (const x of [x0, mid]) { k.box("plaster", x, 0, (z0 + 6) / 2, T, x === x0 ? H + 0.42 : H, 6 - z0, { tint: hex("#e0b896"), lm: 13, skip: "bs" }); } k.box("plaster", (x0 + T / 2 + x1) / 2, H, z0 + 0.13, x1 - x0 - T / 2, 0.42, 0.26, { tint: hex("#e0b896"), lm: 13, bevel: 0.012, skip: "e" }); k.box("plaster", (x0 - T / 2 + x1) / 2, H + 0.42, (z0 + 6) / 2, x1 - x0 + T / 2, 0.03, 6 - z0, { tint: LIME, lm: 9, skip: "es" }); k.rect("plaster", [x0, H, z0 + 0.26], [x1 - x0, 0, 0], [0, 0, 6 - z0 - 0.26], { tint: LIME, lm: 8 });
      k.at((x0 + x1) / 2, H + 0.075, z0 - 0.004, P, () => { k.box("oak", 0, 0, 0.004, 1.5, 0.27, 0.016, { tint: OAK, lm: 8, bevel: 0.004, skip: "n" }); k.rect("pic", [-0.735, 0.013, 0.0135], [1.47, 0, 0], [0, 0.244, 0], { lm: 14, noCast: true, pic: R.pic(1.47, 0.244, plaque(sign("Fitting Rooms"), "#f3e8d4", "#6d2f33", { font: SERIF, border: null, size: 0.74, worn: 0.3 }), 420) }); });
      k.tube("brass", [[x0 + T / 2, H - 0.09, z0 + 0.1], [x1, H - 0.09, z0 + 0.1]], 0.0125, 9, { tint: BRASS, lm: 4 }); for (const [a, b, t] of [[5.2, 6.44, hex("#dcb795")], [6.65, 7.1, hex("#dcb795")]] as [number, number, RGB][]) { const n = Math.round((b - a) / 0.075), rr = rng(Math.round(a * 9)); const FF = Array.from({ length: n * 4 + 1 }, (_, i) => ({ x: a + ((b - a) * i) / (n * 4), z: Math.sin((i / 4) * P * 2) * (0.03 + rr() * 0.012) })); k.grid("linen", [0.04, 0.8, 1.6, H - 0.1].map((y, j) => FF.map((f): V3 => [f.x + Math.sin(j * 1.3 + f.x * 9) * 0.01, y, z0 + 0.1 + f.z * (1.2 - j * 0.2)]).reverse()), { tint: t, lm: 9 }); for (let i = 0; i <= n; i += 2) k.lathe("brass", a + ((b - a) * i) / n, H - 0.11, z0 + 0.1, [[0.02, 0], [0.022, 0.02], [0.02, 0.04]], 10, { tint: BRASS, lm: 2, pc: true }); }
      for (const x of [5.84, 7.28]) { R.lamp([x, H - 0.12, 4.9], 7); k.lathe("glow", x, H - 0.018, 4.9, [[0.001, 0], [0.08, 0], [0.085, 0.017]], 18, { tint: [5, 3.9, 2.7], lm: 0.5, noCast: true }); k.box("oak", x, 0.42, 5.78, 0.9, 0.045, 0.36, { tint: OAK, lm: 10, bevel: 0.006, skip: "" }); } R.wall("front", () => { for (const x of [0.72, 2.16]) k.rect("mirror", [x - 0.32, 0.7, 0.012], [0.64, 0, 0], [0, 1.45, 0], { lm: 2 }); }); R.wall("right", () => { for (const y of [1.65]) k.box("oak", 10.9, y, 0.02, 0.5, 0.07, 0.03, { tint: OAK, lm: 5, bevel: 0.005, skip: "n" }); }); hung(k, W, "vestido", 7.86, 1.66, 4.75, -P / 2, { v: 1, seed: 4 }); rod(k, "brass", [[7.985, 1.69, 4.75], [7.86, 1.672, 4.75], [7.845, 1.7, 4.75]], 0.005, { tint: BRASS, lm: 1 });
      R.tall.push([5.05, 3.5, 5.2, 6, H + 0.45], [6.5, 3.6, 6.62, 6, H + 0.45], [5.05, 3.55, 8, 3.8, H + 0.45]); R.solids.push([5.05, 5.6, 8, 6]); }
    // ---- light and plants
    yield; for (const [x, z, y, r, h, a, b] of [[-4.1, 0.75, 3.05, 0.35, 0.6, INDIGO, CREAM], [-1.22, 1.95, 3.0, 0.4, 0.66, CREAM, GRANA], [1.07, 1.85, 3.12, 0.34, 0.6, CREAM, OCHRE], [4.25, 1.0, 3.0, 0.35, 0.62, SAGE, CREAM]] as [number, number, number, number, number, RGB, RGB][]) clothLamp(R, x, y, z, r, h, a, b, { power: r > 0.3 ? 9 : 7, color: [1, 0.8, 0.58] }); yield; fan(R, 2.6, -1.5, { blades: OAK }); yield; fan(R, -4.2, -3.0, { blades: OAK });
    yield; spots(k, -4.4, 0.4, 4.2, -4.3, -1, 5, lamp, { power: 11, up: 0.405 }); yield; spots(k, -6.6, -2.2, 4.2, 3.6, 1, 4, lamp, { power: 10, up: 0.405 });
    // (one short track before each rail: the clothes get the light, not the floor between)
    yield; for (const [x0, x1, z] of [[-5.0, -3.0, 0.15], [0.05, 2.0, 1.62], [-5.0, -3.0, 3.6]]) { spots(k, x0, x1, 3.98, z, -1, 4, lamp, { power: 6, up: 0.6  }); for (let i = 0; i < 4; i++) R.lamp([x0 + ((x1 - x0) * (i + 0.5)) / 4, 2.55, z - 0.32], 4.2, [1, 0.86, 0.68], 0.12); /* (their beams are narrow: most of their light arrives on the cloth) */ } spots(k, 0.6, 2.2, 3.98, 4.45, -1, 3, lamp, { power: 9, up: 0.6  });
    // (where the wall was mended, where bags and chairs knock the lime off)
    yield; R.wall("front", () => { chips(k, 6.0, 6.6, 0.5, 9, hex("#d9c9b0"), 3, 0.3); }); R.wall("right", () => { chips(k, 3.8, 6.0, 0.4, 18, hex("#d9c9b0"), 7, 0.24); });
    yield; pot(k, -7.2, 5.2, 0.29, 0.5, STONE); yield; within(k, IN, () => fig(k, -7.2, 0.45, 5.2, 2.0, 4, { leaf: 0.28 })); yield; pot(k, 1.92, -5.52, 0.2, 0.36, CLAY); yield; within(k, IN, () => monstera(k, 1.92, 0.31, -5.52, 1.25, 6)); yield; pot(k, 7.35, 1.95, 0.22, 0.4, STONE); yield; within(k, IN, () => palm(k, 7.35, 0.35, 1.95, 1.75, 5)); R.solids.push([1.68, -5.8, 2.16, -5.3], [7.1, 1.7, 7.6, 2.2]);
    const cuff = W.cuff();
    R.detail = function* (phone) {
      yield* curves(k, phone);
      // The hats hang by their centres. Their straw and the cloth keep the light of the rack.
      for (const [i, { first, centre: c, right, size }] of hats.entries()) {
        const [width, height, curl, dye] = [[1.24, 0.86, 0.008, 0.56], [0.73, 1.25, 0.048, 0.78], [1.09, 1.06, 0.02, 0.93], [0.93, 0.73, 0.006, 0.64], [1.28, 1.1, 0.041, 0.98]][i % 5];
        for (let j = 0; j < 4; j++) {
          const p = k.pieces[first + j], cols: number[] = [];
          for (let a = 0; a < p.pos.length; a += 3) {
            const v = p.pos, X = right ? 2 : 0, Z = right ? 0 : 2, x = (v[a + X] - c[X]) / size, y = (v[a + 1] - c[1]) / size;
            const r = Math.hypot(x, y), t = Math.atan2(y, x) + i, brim = Math.max(0, (r - 0.1) / 0.09);
            const h = (v[a + Z] - c[Z]) * (right ? -1 : 1) / size, top = Math.max(0, (h - 0.04) / 0.08);
            const s = 1 + (width - 1 + 0.042 * Math.sin(4 * t)) * brim - 0.19 * top * Math.cos(t * 2);
            v[a + X] = c[X] + size * x * s;
            v[a + 1] = c[1] + size * y * s * (0.92 + 0.07 * Math.cos(i * 3));
            v[a + Z] = c[Z] + (right ? -1 : 1) * size * (h * height + brim * (curl * Math.cos(t) ** 2 + 0.006 * Math.sin(t * 5)) - top * 0.019 * Math.cos(2 * t));
            const rim = (j === 0 && a < 6 * p.wide! && i % 3 !== 2) || j === 3;
            cols.push(...(rim ? (j === 3 ? [1, 1, 1] : [0.33, 0.2, 0.13]) : [dye, dye ** 1.3, dye ** 1.75]));
          }
          p.o = { ...p.o, cols }; normals(p);
        }
      }
      yield;

      for (let i = yarn; i < k.pieces.length; i++) {
        const p = k.pieces[i];
        if (i % 512 === 0) yield;
        if (p.o.gone || phone && p.o.pc) continue;
        if (i < railStart && p.pos[0] < -7.89 && (p.mat === "wool" || p.mat === "linen") && p.h > 3.3) warm(p);
        if (!p.wide || !["linen", "wool", "pic"].includes(p.mat)) continue;
        const rows = p.pos.length / 3 / p.wide;
        if (rows === 4 && p.wide >= 7 && p.h < 0.055 && p.w > 0.55) {
          const cols: number[] = [];
          for (let a = 0; a < p.pos.length; a += 3) {
            const row = Math.floor(a / (3 * p.wide)), u = a / 3 % p.wide;
            const fold = Math.sin(i + u * 2 * P / (p.wide - 1));
            const c = [0.38, 0.96, 1.05, 0.79][row] + 0.12 * fold;
            cols.push(c, c, c);
            if (row === 1 || row === 2) p.pos[a + 1] += fold * 0.004;
          }
          p.o = { ...p.o, cols };
          if (i >= front && p.pos[2] < 1.3) tuck(p);
        } else if (i >= railStart && i < front && p.wide >= 5 && rows >= 3 && p.pos[1] < 1.64 && p.pos[1] > 0.45 && Math.abs(p.pos[2]) < 3.2 && p.pos[0] < 2.6) {
          const cols: number[] = [], sleeve = p.o.pic === cuff;
          for (let a = 0; a < p.pos.length; a += 3) {
            const x = p.pos[a], y = p.pos[a + 1], z = p.pos[a + 2], drop = Math.min(1, (1.63 - y) * 4);
            const fold = Math.sin(47 * (x + z) + y * 3) * Math.cos(z * 14 - y * 3);
            p.pos[a + 1] -= drop * (0.009 * fold + 0.018 * Math.sin(z * 15) ** 2);
            p.pos[a] += drop * fold * 0.009;
            let c = 0.92 + drop * (fold * 0.24 - 0.09 * Math.cos(x * 73 + z * 48));
            if (sleeve) {
              // Gather the cuff and darken the inside of the opening.
              const u = p.st[a / 3 * 2], row = Math.floor(a / (3 * p.wide));
              const cut = Math.min(1, row / (rows - 2)), wave = Math.sin(i * 3.2 + u * P * 6);
              const mid = (rows - 1) * 3 * p.wide;
              const pinch = (0.28 + 0.095 * Math.sin(i)) * cut * cut;
              p.pos[a] += (p.pos[mid] - x) * pinch;
              p.pos[a + 2] += (p.pos[mid + 2] - z) * pinch;
              p.pos[a + 1] += cut * (0.013 * wave - 0.025 + 0.014 * Math.sin(i * 2));
              c *= row === rows - 1 ? 0.14 : 0.95 + 0.25 * wave * cut;
            }
            cols.push(c, c, c);
          }
          p.o = { ...p.o, cols }; normals(p);
        }
      }
    };
  },
};

/** Add rows along an existing grid. Interpolate both the weave and the light. */
function rowsOf(p: Piece, rows: number[], tone: (x: number, y: number, z: number, row: number) => RGB) {
  const n = p.wide!, m = p.pos.length / 3 / n;
  const sample = (a: number[], size: number) => rows.flatMap(t => {
    const j = Math.min(m - 2, Math.floor(t)), f = t - j, d = n * size;
    return Array.from({ length: d }, (_, i) => a[j * d + i] * (1 - f) + a[(j + 1) * d + i] * f);
  });
  p.pos = sample(p.pos, 3); p.nor = sample(p.nor, 3); p.uv = sample(p.uv, 2); p.st = sample(p.st, 2);
  const cols: number[] = []; p.idx = [];
  for (let a = 0; a < rows.length * n; a++) {
    cols.push(...tone(p.pos[a * 3], p.pos[a * 3 + 1], p.pos[a * 3 + 2], Math.floor(a / n)));
    if (a % n < n - 1 && a + n < rows.length * n) {
      if (p.o.flip) p.idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      else p.idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
  }
  p.o = { ...p.o, cols };
}

function tuck(p: Piece) {
  rowsOf(p, [0, 1, 1.31, 1.5, 1.65, 2, 3], (_, _y, _z, j) => {
    const c = [0.42, 0.96, 0.87, 0.26, 0.69, 1.06, 0.93][j]; return [c, c, c];
  });
  const n = p.wide!;
  for (let i = n * 9; i < n * 12; i += 3) p.pos[i + 2] += p.pos[i + 2] > p.pos[2] ? -0.004 : 0.004;
  normals(p);
}

// The straight yarn needs extra points only close to the glass tube.
const letters = HILOS.flatMap(path => path.map(([x, y]) => [4.95 + 0.36 * (x + 0.16 * y), 2.05 + y * 0.36]));
function warm(p: Piece) {
  const m = p.pos.length / 3 / p.wide! - 1, u = 6 - p.pos[2];
  if (u < 4.39 || u > 7.64) {
    if (m === 2) rowsOf(p, [0, 2], () => [1, 1, 1]);
    return;
  }
  const y0 = p.pos[1], h = p.pos[p.pos.length - 2] - y0;
  const levels = p.mat === "linen" ? [1.77, 2.08, 2.26, 2.4, 2.63, 2.89, 3.2] : [1.76, 2.13, 2.34, 2.83, 3.18];
  rowsOf(p, [0, ...levels.map(y => m * (y - y0) / h), m], (_, y, z) => {
    let d = 2;
    for (const [a, b] of letters) d = Math.min(d, (6 - z - a) ** 2 + (y - b) ** 2);
    const f = 1 / (1 + d * 87);
    return [1 + f * 3.7, 1 + f * 2.1, 1 + f * 0.92];
  });
}
