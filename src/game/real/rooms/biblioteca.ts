// Biblioteca de Puerto Colibrí (library). The town collected for it, book by book: a wall of shelves up to the beams with a ladder that rolls
// along it, in the middle a table with green lamps for whoever does homework, under the windows to the garden the new books, and by the
// hummingbird of painted tiles two deep armchairs with their lamps, where one sits down and listens to a story. Colours: the green of the
// lagoon, cedar, cream; clay red on the boards round the foot of the walls. An old house: floor boards that creak, a ceiling of painted panels with the
// stain of a hurricane, round glass lamps from a school. By the front window the children have their corner.
import { MORE } from "../materials";
import type { Spot } from "../folk";
import { hummer } from "./art";
import { caneChair, drumTable, floorLamp, framed, jarrito, laptop, pot, sofa, stool, table } from "./furniture";
import { arrivals, jacket } from "./libros";
import { book, books, labels, labelTint } from "./goods";
import { fern, fig, monstera, snake, trailing, within } from "./greens";
import { bookcase } from "./home";
import { SERIF, TALL, fit, plaque } from "./letters";
import { deskLamp, papers, pens, program } from "./office";
import { cover, lay, putAway, topOf } from "./mostrador";
import { rng } from "../kit";
import { ceiling, entrance, fan, floor, pendant, wall, windowIn } from "./parts";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec, type V3 } from "./set";
import { rod, round, soft } from "./shapes";
import { roofView } from "./roofs";
import { backpack, rug } from "./stay";
import { notice } from "./office";
import { onFloor, onTop, onWall, overhead, roundShade, shade } from "./years";

/** The floor after its photograph: narrow boards of one kind of wood, waxed every Saturday for sixty years: hardly redder or darker from one to the next, and the windows stand in it. */
MORE.tarima = { surf: "duela", special: "floor", rough: 0.52, env: 2.3, more: { key: "tarima:", alb: `{ vec3 av = vec3(.49, .262, .118); float l = dot(alb, vec3(.33)) / dot(av, vec3(.33)); alb = av * mix(1., l, .62) * mix(vec3(1.), alb / max(dot(alb, vec3(.33)), .01) / (av / dot(av, vec3(.33))), .18); }`} };
const RED: RGB = [0.50, 0.185, 0.125], LIME: RGB = [0.87, 0.855, 0.83], LAGOON = hex("#1d5f5c"), CEDAR: RGB = [0.47, 0.265, 0.14], OAK: RGB = [0.70, 0.47, 0.27], CORAL = hex("#cf6b52"), CREAM = hex("#efe5cf"), VELVET = hex("#2a7f8a"), CLAY = hex("#b5623f"), SAND = hex("#d9c09a"), BRASS = hex("#c39550"), IRON: RGB = [0.03, 0.03, 0.033], DAY: RGB = [1, 0.93, 0.83];
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, seat: number | undefined, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, ...(seat === undefined ? {} : { seat }), t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
/** Where the reading table, the armchairs and the desk stand; games/library.ts goes by the armchairs. */
const TABLE = { x: -2.55, z: 1.15, w: 2.5, d: 1.0 }, DESK = { x: 3.75, z: 3.95 };
const people: Spot[] = [
  // two at the table with their homework, the one who looks after it all, one before the shelves
  at("sophie", TABLE.x - 0.55, TABLE.z + 0.78, P, "sit", 0.45, { top: "#cf7a5c", bottom: "#33454f", hair: "#2b1d16" }, { calm: 0.6 }), at("luis", TABLE.x + 0.6, TABLE.z - 0.78, 0.05, "sit", 0.45, { top: "#eeece6", bottom: "#4a4a48", skin: "#b07c56", hair: "#17100c" }, { calm: 0.6 }),
  at("pili", DESK.x + 0.1, DESK.z + 0.55, P, "sit", 0.45, { top: "#efe6d4", bottom: "#23363c", hair: "#54402f" }, { calm: 0.7 }), at("rene", -4.62, -1.55, -P / 2 + 0.25, "wait", undefined, { top: "#3f5f86", bottom: "#c9b48c" }, { calm: 0.6 }),
];
/** The hummingbird over red ginger, painted on eight by five glazed tiles. */
const tiles: Draw = (g, w, h) => {
  g.fillStyle = "#f3ead5"; g.fillRect(0, 0, w, h); const s = w / 8; for (let i = 0; i < 40; i++) { g.fillStyle = i % 3 ? "rgba(255,255,255,.16)" : "rgba(190,170,130,.10)"; g.fillRect((i % 8) * s, Math.floor(i / 8) * s, s, s); }
  g.strokeStyle = "#1d5f5c"; g.lineWidth = s * 0.09; g.strokeRect(s * 0.24, s * 0.24, w - s * 0.48, h - s * 0.48); g.lineWidth = s * 0.03; g.strokeRect(s * 0.38, s * 0.38, w - s * 0.76, h - s * 0.76); for (const [x, y] of [[0.62, 0.62], [7.38, 0.62], [0.62, 4.38], [7.38, 4.38]]) { g.fillStyle = "#cf6b52"; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x * s + Math.cos(i * 1.047) * s * 0.13, y * s + Math.sin(i * 1.047) * s * 0.13, s * 0.1, s * 0.055, i * 1.047, 0, 7); g.fill(); } g.fillStyle = "#e6b04a"; g.beginPath(); g.arc(x * s, y * s, s * 0.06, 0, 7); g.fill(); }
  const leaf = (x: number, y: number, l: number, a: number, c: string) => { g.save(); g.translate(x * s, y * s); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * s * 0.5, -l * s * 0.17, l * s, 0); g.quadraticCurveTo(l * s * 0.5, l * s * 0.17, 0, 0); g.fill(); g.strokeStyle = "rgba(243,234,213,.7)"; g.lineWidth = s * 0.02; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * s * 0.92, 0); g.stroke(); g.restore(); };
  for (const [x, y, l, a, c] of [[6.5, 4.4, 1.7, -2.5, "#2f7f6f"], [6.6, 4.4, 1.9, -1.9, "#1d5f5c"], [6.4, 4.4, 1.6, -3.0, "#5f9a7c"], [1.6, 4.4, 1.5, -0.7, "#2f7f6f"], [1.5, 4.4, 1.7, -1.25, "#1d5f5c"], [1.4, 4.4, 1.2, -0.25, "#5f9a7c"]] as [number, number, number, number, string][]) leaf(x, y, l, a, c);
  g.strokeStyle = "#2f7f6f"; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(6.5 * s, 4.45 * s); g.quadraticCurveTo(6.6 * s, 3.2 * s, 6.1 * s, 2.35 * s); g.stroke(); for (let i = 0; i < 9; i++) for (const q of [-1, 1]) { const t = i / 9, x = 6.32 - t * 0.35, y = 3.1 - t * 1.35; leaf(x, y, 0.5 * (1 - t * 0.55), -P / 2 - 0.18 + q * (0.75 - t * 0.35), i % 2 ? "#cf6b52" : "#b8442f"); }
  g.save(); g.beginPath(); g.rect(s * 0.42, s * 0.42, w - s * 0.84, h - s * 0.84); g.clip(); hummer(g, 3.3 * s, 2.35 * s, (3.1 * s) / 100); g.restore();
  g.strokeStyle = "rgba(120,104,76,.55)"; g.lineWidth = Math.max(1, s * 0.022); for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); } for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
};
/** The coast as somebody drew it a hundred years ago: reef, islet, lighthouse, the road into the forest. */
const chart: Draw = (g, w, h) => {
  g.fillStyle = "#e9dcbb"; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? "rgba(140,100,50,.035)" : "rgba(255,250,230,.06)"; g.beginPath(); g.arc((((i * 733) % 997) / 997) * w, (((i * 391) % 983) / 983) * h, 8 + (i % 17) * 3, 0, 7); g.fill(); }
  const Y = (x: number) => h * (0.52 + 0.06 * Math.sin(x * 5.1) + 0.035 * Math.sin(x * 13 + 1) - 0.05 * x); g.fillStyle = "rgba(74,136,134,.72)"; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 60; i++) g.lineTo((i / 60) * w, Y(i / 60)); g.lineTo(w, 0); g.fill(); g.strokeStyle = "#4a3a26"; g.lineWidth = h * 0.006; g.beginPath(); for (let i = 0; i <= 60; i++) g.lineTo((i / 60) * w, Y(i / 60)); g.stroke(); g.strokeStyle = "rgba(74,58,38,.35)"; g.lineWidth = h * 0.0025; for (let q = 1; q < 5; q++) { g.beginPath(); for (let i = 0; i <= 60; i++) g.lineTo((i / 60) * w, Y(i / 60) - q * h * 0.022); g.stroke(); }
  g.setLineDash([h * 0.02, h * 0.014]); g.strokeStyle = "#a8472f"; g.lineWidth = h * 0.005; g.beginPath(); g.moveTo(w * 0.02, h * 0.84); g.bezierCurveTo(w * 0.3, h * 0.7, w * 0.45, h * 0.92, w * 0.62, h * 0.7); g.stroke(); g.setLineDash([]); g.fillStyle = "#4f7a56"; const R = rng(5); for (let i = 0; i < 150; i++) { const x = 0.04 + R() * 0.92, y = 0.68 + Math.sqrt(R()) * 0.26; g.fillStyle = i % 3 ? "#4f7a56" : "#3f6a4a"; g.beginPath(); g.arc(x * w, y * h, h * (0.008 + R() * 0.007), 0, 7); g.fill(); }
  g.fillStyle = "#e2cf9e"; g.beginPath(); g.ellipse(w * 0.72, h * 0.2, w * 0.045, h * 0.032, 0.2, 0, 7); g.fill(); g.stroke(); const X = w * 0.86, R0 = h * 0.1, C = h * 0.2; g.strokeStyle = "#4a3a26"; g.lineWidth = h * 0.003; for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * P; g.beginPath(); g.moveTo(X, C); g.lineTo(X + Math.cos(a) * R0 * (i % 4 ? (i % 2 ? 0.5 : 0.7) : 1), C + Math.sin(a) * R0 * (i % 4 ? (i % 2 ? 0.5 : 0.7) : 1)); g.stroke(); } g.beginPath(); g.arc(X, C, R0 * 0.42, 0, 7); g.stroke();
  g.fillStyle = "#3a2c1c"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "COSTA DE PUERTO COLIBRÍ", w * 0.36, h * 0.1, w * 0.6, h * 0.1, SERIF); fit(g, "Mar Caribe", w * 0.36, h * 0.27, w * 0.34, h * 0.085, SERIF); fit(g, "Isla del Faro", w * 0.72, h * 0.27, w * 0.2, h * 0.055, SERIF); fit(g, "Selva", w * 0.3, h * 0.8, w * 0.24, h * 0.08, SERIF); g.strokeStyle = "#4a3a26"; g.lineWidth = h * 0.005; g.strokeRect(w * 0.02, h * 0.028, w * 0.96, h * 0.944);
};
/** A sign over a shelf: cream letters on the green of the lagoon. */
const label = (t: string): Draw => (g, w, h) => { g.fillStyle = "#1d5f5c"; g.fillRect(0, 0, w, h); g.fillStyle = "#f3ead5"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, w / 2, h * 0.53, w * 0.84, h * 0.62, TALL); };
/** A book lying flat, its back to +z; `h` how high one lies. */
const flat = (k: RoomSet["k"], i: number, x: number, y: number, z: number, rot: number, w: number, d: number, h: number, print?: RoomSet) => k.at(x, y, z, rot, () => { const L = labels("cover").concat(labels("book")), q = labelTint(L[i % L.length]), a = (q[0] + q[1] + q[2]) / 3, c = q.map((v) => (v * 0.6 + a * 0.4) * 0.72) as typeof q; for (const Y of [0, h - 0.0035]) k.box("lacquer", 0, Y, 0, w, 0.0035, d, { tint: c, lm: 8, skip: Y ? "" : "b" }); k.box("lacquer", 0, 0, d / 2 - 0.002, w, h, 0.004, { tint: c, lm: 5, skip: "tb" }); k.box("plaster", 0, 0.0035, -0.003, w - 0.012, h - 0.007, d - 0.012, { tint: [0.86, 0.81, 0.69], lm: 5, skip: "tb" });
  if (print) {
    const id = L[i % L.length], front = topOf(k, 0, h, 0);
    front.o.tint = [0.77, 0.74, 0.7];
    cover(front, print.pic(0.24, 0.348, jacket(id), 1300, "jacket" + id));
  }
});

export const library: RoomSpec = {
  id: "library", face: "n", h: 4.2, views: { front: 32, back: 18 }, people, day: 13, exposure: 4.4, deep: -0.05, outside: 1.9, polish: 0.4, 
  *build(R) {
    const { k, w, d, h } = R, lamp = (p: V3, q: number) => R.lamp(p, q, DAY), IN = [-w / 2, -d / 2, w / 2, d / 2], covers = labels("cover").concat(labels("book"));
    // ---- the shell: tall arched windows to the garden, two to the street
    yield; const inn = entrance(R, { frame: CEDAR, leaf: LAGOON, h: 2.55, mat: hex("#7a4a32") }), L = { tint: LIME, mat: "pintura", dado: { h: 0.92, tint: RED, mat: "boards", rail: mul(RED, 0.85) }, skirt: { h: 0.16, tint: mul(CEDAR, 0.8), mat: "oak" } }, back = [{ x: 0.95, y: 1.18, w: 1.35, h: 2.35, arch: 0.675 }, { x: 2.75, y: 1.18, w: 1.35, h: 2.35, arch: 0.675 }, { x: 4.55, y: 1.18, w: 1.35, h: 2.35, arch: 0.675 }], front = [{ x: 1.0, y: 0.95, w: 2.4, h: 2.0 }, { x: 8.6, y: 0.95, w: 2.4, h: 2.0 }];
    yield; wall(R, "back", back, L); yield; wall(R, "left", [], L); yield; wall(R, "right", [], L); yield; wall(R, "front", [inn, ...front], L); const win = { frame: CEDAR, sillTint: OAK, sill: 0.2 }; for (const q of back) windowIn(R, "back", q, { ...win, panes: [2, 4], yard: 3.4 }); yield; roofView(R, "back", 3.4, { at: -0.6, out: 3.1, bright: 0.35 }); for (const q of front) windowIn(R, "front", q, { ...win, panes: [4, 3] });
    yield; floor(R, "tarima", { lm: 22, tint: [0.70, 0.69, 0.68] }); yield; panels(R);
    yield; yield* shelves(R); yield; yield* newBooks(R); yield; yield* reading(R, lamp); yield; yield* homework(R); yield; yield* desk(R, lamp);
    // ---- over the armchairs: the bird of tiles, under it a low case with atlases
    yield; R.wall("back", () => { const X = 9.35, Y = 1.52, W = 3.04, H = 1.9; k.rect("pic-gloss", [X - W / 2, Y, 0.022], [W, 0, 0], [0, H, 0], { pic: R.pic(W, H, tiles, 330), lm: 16 }); for (const [a, b, c, e] of [[X, Y - 0.05, W + 0.1, 0.05], [X, Y + H, W + 0.1, 0.05]]) k.box("oak", a, b, 0.018, c, e, 0.036, { tint: CEDAR, lm: 6, bevel: 0.005, skip: "n" }); for (const s of [-1, 1]) k.box("oak", X + s * (W / 2 + 0.025), Y, 0.018, 0.05, H, 0.036, { tint: CEDAR, lm: 6, bevel: 0.005, skip: "tbn", rot: true }); });
    yield; bookcase(k, 4.05, -4.79, 0, 3.5, 0.98, 0.36, 4, 2, { wood: CEDAR, back: LAGOON }, (i, j, y, x0, x1, hi) => { if ((i + j) % 4 === 3) { for (let q = 0; q < 5; q++) flat(k, i * 5 + q * 3 + j, (x0 + x1) / 2 - 0.1, y + q * 0.032, 0, 0.04 * Math.sin(q * 9), 0.36, 0.26, 0.032); } else books(k, x0 + 0.02, x0 + (x1 - x0) * (0.75 + ((i * 3 + j) % 3) * 0.11), y, 0.02, i * 7 + j + 60, { h: hi * 0.84, d: 0.24, calm: true }); }); R.solids.push([2.2, -5, 5.9, -4.6]); yield; globe(k, 2.75, 0.98, -4.78); yield; pot(k, 5.4, -4.78, 0.11, 0.17, CREAM, { y: 0.98, saucer: false }); yield; trailing(k, 5.4, 1.12, -4.74, 0.6, 5, { out: P / 2, vines: 6 }); for (const [i, x] of [3.5, 3.78, 4.6].entries()) k.at(x, 0.98, -4.86, 0, () => book(k, covers[(i * 3 + 1) % covers.length], 0, 0, 0, 0.03, 0.27, 0.2)); yield; framedSmall(R);
    // ---- the right wall: the old chart of the coast, a case with the catalogue's little drawers, what one reads about the town
    yield; R.wall("right", () => { framed(k, 5.35, 2.35, 2.3, 1.5, R.pic(2.3, 1.5, chart, 330), CEDAR, { mount: 0.09, f: 0.035 }); });
    yield; k.at(5.72, 0, 0.0, -P / 2, () => catalogue(R)); R.solids.push([5.45, -0.62, 6, 0.62]);
    // ---- plants, a fan, lamps of palm; the words over the door
    yield; for (const [x, z, r, t] of [[5.45, 4.5, 0.27, CLAY], [-5.45, 4.45, 0.27, LAGOON], [1.62, -4.55, 0.25, CLAY], [-1.62, 4.62, 0.19, CREAM]] as [number, number, number, RGB][]) pot(k, x, z, r, r * 1.5, t); yield; within(k, IN, () => { fig(k, 5.45, 0.38, 4.5, 2.1, 3, { leaf: 0.24, tint: [0.1, 0.24, 0.07] }); monstera(k, -5.45, 0.38, 4.45, 1.4, 5); snake(k, 1.62, 0.34, -4.55, 0.9, 4); fern(k, -1.62, 0.27, 4.62, 0.5, 6); }); R.solids.push([5.15, 4.2, 5.8, 4.85], [-5.8, 4.1, -5.1, 4.85], [1.35, -4.85, 1.9, -4.25], [-1.85, 4.4, -1.4, 4.85]);
    yield; fan(R, 0.2, -0.6, { blades: CEDAR, drop: 0.55 }); for (const [x, z, y] of [[-3.1, 1.25, 2.86], [-3.1, -2.55, 2.88], [3.05, -2.3, 2.87], [3.1, 2.3, 2.86]]) pendant(R, x, y, z, "globe", { size: 1.12, power: 17, color: DAY }); yield; yield* returned(R); yield; yield* children(R); yield; yield* board(R); yield; yield* years(R);
    yield; R.wall("front", (_, len) => { k.box("oak", len / 2, 2.93, 0.02, 3.72, 0.5, 0.04, { tint: CEDAR, lm: 7, bevel: 0.008, skip: "n" }); k.rect("pic", [len / 2 - 1.8, 2.99, 0.0405], [3.6, 0, 0], [0, 0.38, 0], { pic: R.pic(3.6, 0.38, (g, W, H) => { g.fillStyle = "#1d5f5c"; g.fillRect(0, 0, W, H); g.fillStyle = "#f3ead5"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Quien lee viaja sin maleta", W / 2, H * 0.52, W * 0.94, H * 0.7, SERIF); }, 300), lm: 10, noCast: true }); });
  },
};
/** The ceiling: panels of painted boards between flat battens, as in a school of the thirties. */
function panels(R: RoomSet) { const { k, w, d, h } = R, G: RGB = [0.80, 0.785, 0.76], C: RGB = [0.88, 0.865, 0.84], nx = 8, nz = 7; ceiling(R, { tint: G, mat: "listones", lm: 8 }); for (let i = 0; i <= nx; i++) k.box("lacquer", Math.max(-w / 2 + 0.06, Math.min(w / 2 - 0.06, -w / 2 + (w * i) / nx)), h - 0.085, 0, 0.13, 0.085, d, { tint: C, lm: 6, skip: "tns", rot: true }); for (let j = 0; j <= nz; j++) k.box("lacquer", 0, h - 0.06, Math.max(-d / 2 + 0.06, Math.min(d / 2 - 0.06, -d / 2 + (d * j) / nz)), w, 0.06, 0.12, { tint: C, lm: 6, skip: "tew" }); }
/** What came back this morning, on a trolley: three slanting boards, castors, a card with what is to be done. */
function* returned(R: RoomSet): Generator<void, void> {
  const k = R.k, X = 1.95, Z = 2.5, A = -0.38, T = hex("#dcae4c"), W = 0.92; k.at(X, 0, Z, A, () => {
    for (const s of [-1, 1]) { k.box("lacquer", s * (W / 2), 0.16, 0, 0.026, 0.92, 0.42, { tint: T, lm: 9, bevel: 0.006, skip: "", rot: true }); for (const q of [-1, 1]) { round(k, "rubber", s * (W / 2 - 0.05), 0.0, q * 0.15, 0.048, 0.03, { tint: [0.03, 0.03, 0.03], lm: 1, seg: 16 }); k.box("steel", s * (W / 2 - 0.05), 0.03, q * 0.15, 0.03, 0.13, 0.03, { tint: IRON, lm: 1, skip: "tb" }); } rod(k, "steel", [[s * (W / 2 + 0.02), 0.98, -0.13], [s * (W / 2 + 0.075), 1.0, -0.13], [s * (W / 2 + 0.075), 1.0, 0.13], [s * (W / 2 + 0.02), 0.98, 0.13]], 0.011, { tint: IRON, lm: 2, seg: 8 }); }
    k.box("lacquer", 0, 0.2, -0.185, W - 0.026, 0.66, 0.014, { tint: mul(T, 0.95), lm: 9, skip: "" });
    for (const [j, y] of [0.2, 0.52, 0.86].entries()) { k.box("lacquer", 0, y, 0, W - 0.026, 0.022, 0.4, { tint: mul(T, 0.92), lm: 12, bevel: 0.004, skip: "" }); if (j < 2) { books(k, -W / 2 + 0.03, j ? 0.18 : 0.36, y + 0.022, 0.06, 211 + j * 9, { h: 0.25, d: 0.2, calm: true }); const e = j ? 0.2 : 0.38; book(k, labels("book")[(j * 3 + 2) % labels("book").length], e + 0.05, y + 0.022, 0.06, 0.03, 0.23, 0.18, -0.24); } }
    for (let q = 0; q < 6; q++) flat(k, q * 5 + 3, -0.24, 0.882 + q * 0.033, 0.0, 0.16 * Math.sin(q * 2.7), 0.2 + (q % 3) * 0.014, 0.28, 0.032, q === 5 ? R : undefined); for (let q = 0; q < 2; q++) flat(k, q * 4 + 6, 0.17, 0.882 + q * 0.028, 0.03, -0.4 + q * 0.5, 0.17, 0.24, 0.027, q === 1 ? R : undefined); shade(k, -0.24, 0.8825, 0, 0.22, 0.28, 0, 0.7, 0.03); shade(k, 0.17, 0.8825, 0.03, 0.19, 0.25, -0.2, 0.6, 0.03);
    k.rect("pic", [-0.2, 0.6, 0.2125], [0.4, 0, 0], [0, 0.12, 0], { pic: R.pic(0.4, 0.12, (g, w, h) => { g.fillStyle = "#f6f0df"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a3a44"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "por acomodar", w / 2, h * 0.54, w * 0.86, h * 0.7, "'Colibri Hand', cursive", "400"); }, 420), lm: 5, noCast: true }); k.box("lacquer", 0, 0.595, 0.206, 0.42, 0.13, 0.008, { tint: mul(T, 0.8), lm: 3, skip: "n" }); });
  yield; shade(k, X, 0, Z, W, 0.42, A, 0.75, 0.1); R.solids.push([X - 0.5, Z - 0.4, X + 0.5, Z + 0.4]);
}
/** A child's drawing: sun, sea, a house, a hummingbird that is mostly beak. */
const drawing = (n: number): Draw => (g, w, h) => { const r = rng(n * 53 + 1), c = ["#d8503a", "#2f7fa8", "#e6a92f", "#3f8f56", "#8a4f9c"]; g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, w, h); g.lineCap = "round"; g.lineWidth = w * 0.022; const line = (p: number[][], col: string) => { g.strokeStyle = col; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.stroke(); }; for (let i = 0; i < 26; i++) line([[i / 25, 0.8 + r() * 0.05], [i / 25 + 0.03, 0.92 + r() * 0.06]], n % 2 ? c[1] : c[3]); g.strokeStyle = c[2]; g.beginPath(); g.arc(w * 0.82, h * 0.18, w * 0.09, 0, 7); g.stroke(); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; line([[0.82 + Math.cos(a) * 0.12, 0.18 + Math.sin(a) * 0.13], [0.82 + Math.cos(a) * 0.17, 0.18 + Math.sin(a) * 0.19]], c[2]); } if (n === 3) {
    line([[0.16, 0.64], [0.71, 0.64], [0.61, 0.79], [0.27, 0.79], [0.16, 0.64]], c[0]);
    line([[0.4, 0.64], [0.4, 0.2], [0.66, 0.57], [0.4, 0.57]], c[4]);
    line([[0.35, 0.32], [0.16, 0.56], [0.34, 0.56], [0.35, 0.32]], c[1]);
  } else if (n % 2) { line([[0.2, 0.8], [0.2, 0.52], [0.5, 0.52], [0.5, 0.8]], c[0]); line([[0.16, 0.53], [0.35, 0.34], [0.54, 0.53]], c[4]); line([[0.31, 0.8], [0.31, 0.65], [0.39, 0.65], [0.39, 0.8]], c[1]); } else { line([[0.3, 0.45], [0.42, 0.38], [0.54, 0.46], [0.42, 0.55], [0.3, 0.45], [0.06, 0.4]], c[3]); line([[0.42, 0.42], [0.5, 0.2], [0.58, 0.24], [0.48, 0.44]], c[1]); line([[0.54, 0.47], [0.68, 0.58]], c[0]); } };
/** By the front window, low: a round table, three stools, a cushion, crayons, what was drawn today. */
function* children(R: RoomSet): Generator<void, void> {
  const k = R.k, X = -3.55, Z = 3.72, T = 0.5; drumTable(k, X, Z, 0.44, T, { mat: "oak", tint: hex("#d9b27c"), foot: "oak" }); roundShade(k, X, 0, Z, 0.4, 0.55); for (const [x, z, c] of [[X - 0.66, Z - 0.12, "#cf6b52"], [X + 0.32, Z - 0.6, "#d9a63a"], [X + 0.62, Z + 0.34, "#2f7f7a"]] as [number, number, string][]) { stool(k, x, z, 0.3, hex(c), { r: 0.135 }); roundShade(k, x, 0, z, 0.15, 0.5); }
  yield; soft(k, "linen", X - 1.12, 0, Z + 0.42, 0.72, 0.24, 0.66, { tint: hex("#3f7f8c"), lm: 10, e: 0.62, ev: 0.7, seg: 26, rows: 9 }); roundShade(k, X - 1.12, 0, Z + 0.42, 0.34, 0.6); flat(k, 4, X - 1.1, 0.232, Z + 0.4, 0.5, 0.24, 0.24, 0.012, R);
  yield; for (const [i, [x, z, a]] of ([[-0.17, 0.08, 0.35], [0.14, -0.14, -0.6], [0.12, 0.2, 1.3]] as [number, number, number][]).entries()) k.at(X + x, T + 0.001 * (i + 1), Z + z, a, () => k.rect("pic", [-0.105, 0, 0.148], [0.21, 0, 0], [0, 0, -0.297], { pic: R.pic(0.297, 0.21, drawing(i + 1), 330), lm: 8, noCast: true, rot: true })); k.at(X - 0.05, T, Z - 0.26, 0.4, () => k.lathe("clay", 0, 0, 0, [[0.03, 0], [0.034, 0.004], [0.032, 0.07], [0.028, 0.07], [0.026, 0.01], [0, 0.01]], 16, { tint: CREAM, lm: 3 })); const C = ["#d8503a", "#2f7fa8", "#e6a92f", "#3f8f56", "#8a4f9c", "#d9772f"]; C.forEach((c, i) => { const a = i * 1.05, s = i < 4; if (s) rod(k, "lacquer", [[X - 0.05 + Math.cos(a) * 0.012, T + 0.012, Z - 0.26 + Math.sin(a) * 0.012], [X - 0.05 + Math.cos(a) * 0.028, T + 0.115 + i * 0.004, Z - 0.26 + Math.sin(a) * 0.028]], 0.0042, { tint: hex(c), lm: 1, seg: 6 }); else rod(k, "lacquer", [[X + 0.24, T + 0.005, Z + 0.06 + i * 0.03], [X + 0.33, T + 0.005, Z + 0.13 + i * 0.05]], 0.0042, { tint: hex(c), lm: 1, seg: 6 }); });
  yield; R.wall("left", () => { const g = (i: number, x: number, y: number, a: number) => k.at(x, y, 0.003 + i * 0.0006, 0, () => { const w = 0.297, h = 0.21, c = Math.cos(a), s = Math.sin(a); k.rect("pic", [-(w / 2) * c + (h / 2) * s, -(w / 2) * s - (h / 2) * c, 0], [w * c, w * s, 0], [-h * s, h * c, 0], { pic: R.pic(w, h, drawing(i + 4), 330), lm: 6, noCast: true }); }); g(0, 1.75, 1.32, 0.05); g(1, 2.02, 1.56, -0.07); g(2, 1.66, 1.6, -0.03); });
  yield; R.solids.push([X - 1.5, Z - 0.8, X + 0.85, Z + 0.85]); void backpack;
}
/** A board of cork beside the desk: notices of several years, over each other, held by pins. */
function* board(R: RoomSet): Generator<void, void> {
  const k = R.k; R.wall("right", () => { const X = 8.3, Y = 1.32, W = 1.5, H = 1.0; k.box("carton", X, Y, 0.012, W, H, 0.024, { tint: hex("#b98a58"), lm: 12, skip: "n" }); for (const [a, b, c, e] of [[X, Y - 0.045, W + 0.09, 0.045], [X, Y + H, W + 0.09, 0.045]]) k.box("oak", a, b, 0.018, c, e, 0.036, { tint: CEDAR, lm: 5, bevel: 0.005, skip: "n" }); for (const s of [-1, 1]) k.box("oak", X + s * (W / 2 + 0.022), Y, 0.018, 0.045, H, 0.036, { tint: CEDAR, lm: 5, bevel: 0.005, skip: "tbn", rot: true });
    const N: [number, number, number, number, number, Draw][] = [
      [0.24, 0.66, 0.34, 0.44, 0.03, notice("Hora del\ncuento", ["Sábados, 11:00", "Para niños", "de 4 a 9 años", "Entrada libre"], { band: "#cf6b52" })], [0.62, 0.7, 0.3, 0.38, -0.05, notice("Club de\nlectura", ["Jueves, 18:30", "Este mes:", "cuentos del mar"], { band: "#1d5f5c", bg: "#f3ead5" })], [1.02, 0.62, 0.32, 0.42, 0.04, notice("Horario", ["Lun.–vie. 9–19 h", "Sáb. 10–14 h", "Dom. cerrado"], { band: "#2a3a44" })], [1.3, 0.72, 0.22, 0.3, -0.09, notice("Se busca", ["Gato gris", "Se llama Bigotes", "Calle 12"], { band: "#c98a2f", bg: "#fff3c4" })],
      [0.2, 0.24, 0.27, 0.19, -0.04, notice("Clases de guitarra", ["Don Chucho", "martes y jueves"], { band: "#6b4f8a", bg: "#f7f2ff" })], [0.52, 0.27, 0.26, 0.34, 0.08, notice("Donación\nde libros", ["Se reciben aquí", "todo el año"], { band: "#8a6a3a", bg: "#efe2c2" })], [0.86, 0.22, 0.3, 0.22, -0.02, notice("Bicicleta en venta", ["Casi nueva", "Pregunte por Lola"], { band: "#3f6f8c", bg: "#e6f0f4" })], [1.24, 0.28, 0.3, 0.4, 0.05, notice("Reglamento", ["1. Hable bajito", "2. Cuide los libros", "3. Devuélvalos", "   a tiempo"], { band: "#1d5f5c" })] ];
    N.forEach(([x, y, w, h, a, dr], i) => { const c = Math.cos(a), s = Math.sin(a), z = 0.0265 + i * 0.0007; k.rect("pic", [X - W / 2 + x - (w / 2) * c + (h / 2) * s, Y + y - (w / 2) * s - (h / 2) * c, z], [w * c, w * s, 0], [-h * s, h * c, 0], { pic: R.pic(w, h, dr, 460), lm: 8, noCast: true }); soft(k, "gloss", X - W / 2 + x - (h / 2 - 0.02) * s, Y + y + (h / 2 - 0.02) * c - 0.006, z + 0.005, 0.013, 0.013, 0.012, { tint: hex(["#d8402f", "#e6b02f", "#2f6fa8", "#f2efe6"][i % 4]), lm: 1, e: 1, seg: 8, rows: 5 }); }); });
}
/** What the years did: the hurricane's stain on the ceiling, a crack from a window's arch, hands by the door and the switch, a mended place, runs under the sills. */
function* years(R: RoomSet): Generator<void, void> {
  const { k, h } = R; overhead(k, "stain", 1.25, h, -3.6, 1.5, 1.2, 0.35); overhead(k, "cracks", -4.6, h, 3.5, 1.1, 1.1, 0.4);
  yield; R.wall("back", () => { onWall(k, "crack", 6.45, 3.3, 1.0, 0.42, 0.35); onWall(k, "runs", 0.52, 3.3, 0.5, 1.4, 0.3); }); R.wall("right", () => { onWall(k, "hands", 7.2, 1.15, 0.6, 0.6, 0.5); onWall(k, "crack", 2.6, 3.4, 1.3, 0.5, 0.25); onWall(k, "scuffs", 5.2, 0.5, 1.6, 0.5, 0.5); });
  yield; R.wall("front", (_, len) => { for (const s of [-1, 1]) onWall(k, "hands", len / 2 + s * 1.36, 1.12, 0.34, 0.7, 0.7); onWall(k, "runs", 2.2, 0.72, 2.1, 0.4, 0.45); });
  yield; onFloor(k, "scuffs", TABLE.x - 0.5, TABLE.z + 0.85, 1.2, 0.9, 0.3, 0.6); onFloor(k, "scuffs", TABLE.x + 0.6, TABLE.z - 0.85, 1.2, 0.9, 1.3, 0.6); onFloor(k, "scuffs", DESK.x, DESK.z + 0.55, 1.1, 0.8, 0.8, 0.6); onFloor(k, "path", 0, 3.9, 3.0, 1.7, P / 2, 0.8); onFloor(k, "path", -4.75, -1.0, 6.4, 0.9, P / 2, 0.7); onFloor(k, "wheels", -4.55, -0.6, 5.6, 0.8, P / 2, 0.8);
  yield; onTop(k, "ring", TABLE.x - 0.2, 0.7605, TABLE.z - 0.3, 0.34, 0.34, 0.8, 0.8); onTop(k, "hands", TABLE.x, 0.7603, TABLE.z, 2.3, 0.9, 0, 0.5); onTop(k, "ring", DESK.x - 0.35, 0.8003, DESK.z + 0.02, 0.26, 0.26, 2, 0.7); shade(k, TABLE.x + 0.12, 0.7604, TABLE.z + 0.16, 0.18, 0.25, 0.5, 0.7, 0.03); shade(k, TABLE.x - 0.95, 0.7604, TABLE.z - 0.2, 0.17, 0.24, -0.3, 0.6, 0.03);
}
/** Some small frames between the bird and the corner. */
function framedSmall(R: RoomSet) { const k = R.k; R.wall("right", () => { for (const [i, [z, y]] of ([[1.35, 2.55], [1.35, 1.9]] as [number, number][]).entries()) framed(k, z, y, 0.4, 0.5, R.pic(0.4, 0.5, i ? plaque("Silencio,\nestamos soñando", "#efe5cf", "#1d5f5c", { font: SERIF, border: "#cf6b52" }) : (g, w, h) => { g.fillStyle = "#efe5cf"; g.fillRect(0, 0, w, h); hummer(g, w * 0.48, h * 0.52, (w * 0.8) / 130); }, 420), CEDAR, { mount: 0.03, f: 0.018 }); }); }
/** The wall of books, seven boards high, its signs, and the ladder on its rail. */
function* shelves(R: RoomSet): Generator<void, void> {
  const k = R.k, H = 3.3, Z0 = -4.9, Z1 = 2.62, W = Z1 - Z0, names = ["NOVELA", "POESÍA", "HISTORIA", "VIAJES", "NATURALEZA", "NIÑOS"], cw = (W - 0.03) / 6;
  yield; bookcase(k, -5.8, (Z0 + Z1) / 2, P / 2, W, H, 0.38, 6, 8, { wood: CEDAR, back: LAGOON, foot: 0.12, t: 0.03 }, (i, j, y, x0, x1, hi) => {
    const n = i * 8 + j, m = (x0 + x1) / 2; if (n % 11 === 7) { for (let q = 0; q < 4; q++) flat(k, n + q, x0 + 0.24, y + q * 0.036, 0.02, 0.05 * Math.sin(q * 5 + n), 0.27, 0.2, 0.034); if (n % 2) globe(k, x1 - 0.25, y, 0.02, 0.6); else { pot(k, x1 - 0.22, 0.02, 0.07, 0.11, [CLAY, CREAM][j % 2], { y, saucer: false }); trailing(k, x1 - 0.22, y + 0.1, 0.06, 0.35, n, { out: P / 2, vines: 4 }); } books(k, m - 0.16, x1 - 0.42, y, 0.03, n + 3, { h: hi * 0.8, d: 0.2, calm: true }); }
    else { const e = n % 4 === 1 ? x0 + (x1 - x0) * 0.8 : x1 - 0.02; books(k, x0 + 0.015, e, y, 0.03, n + 100, { h: hi * 0.86, d: 0.21, calm: true }); if (e < x1 - 0.1) book(k, labels("book")[n % labels("book").length], e + 0.055, y, 0.03, 0.026, hi * 0.72, 0.19, -0.2); }
  });
  yield; k.at(-5.8, 0, (Z0 + Z1) / 2, P / 2, () => { k.box("oak", 0, H, 0.01, W + 0.06, 0.09, 0.42, { tint: CEDAR, lm: 8, bevel: 0.012, skip: "n" }); names.forEach((t, i) => { const x = -W / 2 + 0.015 + (i + 0.5) * cw; k.box("lacquer", x, H + 0.1, 0.16, 0.74, 0.17, 0.018, { tint: LAGOON, lm: 5, bevel: 0.003, skip: "" }); k.rect("pic", [x - 0.36, H + 0.105, 0.1705], [0.72, 0, 0], [0, 0.16, 0], { pic: R.pic(0.72, 0.16, label(t), 420), lm: 6, noCast: true }); });
    // (the ladder: two rails of cedar, steps with a brass edge, wheels at its feet, hooks over the bar above)
    k.tube("brass", [[-W / 2 + 0.05, 2.62, 0.262], [W / 2 - 0.05, 2.62, 0.262]], 0.014, 10, { tint: BRASS, lm: 3 }); for (let i = 0; i <= 6; i++) k.box("brass", -W / 2 + 0.06 + i * ((W - 0.12) / 6), 2.605, 0.225, 0.02, 0.03, 0.07, { tint: BRASS, lm: 1, skip: "n" });
    const X = 2.55, A: V3 = [0, 0.05, 0.80], B: V3 = [0, 2.86, 0.27]; for (const s of [-1, 1]) { rod(k, "oak", [[X + s * 0.23, A[1], A[2]], [X + s * 0.21, B[1], B[2]]], 0.021, { tint: OAK, lm: 5, seg: 8 }); k.at(X + s * 0.23, 0.05, 0.80, 0, () => round(k, "rubber", 0, -0.05, 0, 0.045, 0.03, { tint: [0.04, 0.04, 0.04], lm: 1, seg: 14 })); k.tube("brass", [[X + s * 0.212, 2.62, 0.33], [X + s * 0.212, 2.645, 0.27], [X + s * 0.212, 2.62, 0.243]], 0.008, 6, { tint: BRASS, lm: 1 }); } for (let i = 1; i <= 9; i++) { const t = i / 10, y = A[1] + (B[1] - A[1]) * t, z = A[2] + (B[2] - A[2]) * t; k.box("oak", X, y, z, 0.43, 0.022, 0.1, { tint: OAK, lm: 5, bevel: 0.004, skip: "" }); k.box("brass", X, y + 0.0225, z + 0.045, 0.42, 0.002, 0.008, { tint: BRASS, lm: 1, skip: "b" }); } });
  yield; R.solids.push([-6, -5, -5.18, 2.7]);
}
/** A globe on its brass foot. */
function globe(k: RoomSet["k"], x: number, y: number, z: number, s = 1) { k.at(x, y, z, 0.5, () => { k.lathe("oak", 0, 0, 0, [[0.075 * s, 0], [0.075 * s, 0.012 * s], [0.03 * s, 0.022 * s], [0.011 * s, 0.05 * s], [0, 0.05 * s]], 20, { tint: CEDAR, lm: 3 }); k.tube("brass", Array.from({ length: 13 }, (_, i): V3 => { const a = -P / 2 + (i / 12) * P; return [Math.cos(a) * 0.14 * s, 0.185 * s + Math.sin(a) * 0.14 * s, 0]; }), 0.005 * s, 5, { tint: BRASS, lm: 2 }); soft(k, "gloss", 0, 0.06 * s, 0, 0.25 * s, 0.25 * s, 0.25 * s, { tint: hex("#4f8f8f"), lm: 9, e: 1, ev: 1, seg: 26, rows: 15 }); for (const [a, b, u, v] of [[0.6, 0.25, 0.07, 0.05], [1.15, -0.2, 0.05, 0.07], [2.6, 0.35, 0.08, 0.05], [3.4, -0.15, 0.06, 0.06], [4.9, 0.2, 0.09, 0.06]]) k.grid("lacquer", [-1, -0.4, 0.4, 1].map((q) => Array.from({ length: 6 }, (_, i): V3 => { const t = (i / 5) * 2 - 1, A = a + (t * u * Math.sqrt(1 - q * q * 0.8)) / 0.125, B = b + (q * v) / 0.125 * 0.8, r = 0.1262 * s; return [Math.cos(A) * Math.cos(B) * r, 0.185 * s + Math.sin(B) * r, -Math.sin(A) * Math.cos(B) * r]; })), { tint: hex("#d9b878"), lm: 3, noCast: true }); }); }
/** Under the windows: the table where the new books lie, in piles and on little easels; more of them on the board below. */
function* newBooks(R: RoomSet): Generator<void, void> {
  const k = R.k, X = -2.58, Z = -4.15, W = 5.3, D = 1.0, T = 0.98; k.box("oak", X, T - 0.05, Z, W, 0.05, D, { tint: OAK, lm: 24, bevel: 0.01, skip: "" }); k.box("oak", X, 0.2, Z, W - 0.16, 0.035, D - 0.14, { tint: mul(CEDAR, 1.1), lm: 14, bevel: 0.005, skip: "" }); for (const s of [-1, 0, 1]) for (const q of [-1, 1]) k.box("oak", X + s * (W / 2 - 0.11), 0, Z + q * (D / 2 - 0.1), 0.09, T - 0.05, 0.09, { tint: CEDAR, lm: 6, bevel: 0.006, skip: "tb", rot: true }); k.box("oak", X, T - 0.15, Z + D / 2 - 0.06, W - 0.2, 0.1, 0.024, { tint: CEDAR, lm: 8, skip: "" });
  yield; k.rect("pic", [X - 0.7, T - 0.148, Z + D / 2 - 0.0475], [1.4, 0, 0], [0, 0.092, 0], { pic: R.pic(1.4, 0.092, label("RECIÉN LLEGADOS"), 420), lm: 8, noCast: true });
  yield; arrivals(R, X, T, Z);
  yield; for (let i = 0; i < 3; i++) k.at(X - 1.75 + i * 1.75, 0, Z, 0, () => books(k, -0.75, 0.72, 0.235, 0.22, i + 40, { h: 0.3, d: 0.2, calm: true }));
}
/** Two armchairs with their lamps and little tables, on a rug. */
function* reading(R: RoomSet, lamp: (p: V3, q: number) => void): Generator<void, void> {
  const k = R.k; rug(k, 3.35, -0.35, 4.1, 4.7, { ground: hex("#e8dcc2"), border: LAGOON, line: CORAL, stripes: [[0.12, CORAL], [0.145, hex("#e8dcc2"), 0.088], [0.17, LAGOON], [0.83, LAGOON], [0.855, hex("#e8dcc2"), 0.088], [0.88, CORAL]] });
  yield; for (const [i, [x, z, rot, tx, tz]] of ([[2.7, -1.6, -0.82, 3.98, -2.25], [4.1, 1.1, -1.95, 4.72, 2.33]] as [number, number, number, number, number][]).entries()) {
    sofa(k, x, z, rot, 1.06, i ? CORAL : VELVET, { mat: "linen", feet: CEDAR, d: 0.92 }); drumTable(k, tx - 0.1, tz + (i ? -0.16 : 0.16), 0.24, 0.5, { mat: "oak", tint: OAK, foot: "oak" }); floorLamp(k, tx + 0.16, tz + (i ? 0.16 : -0.16), lamp, { power: 13, h: 1.72, shade: [1, 0.92, 0.78] }); jarrito(k, tx - 0.17, 0.5, tz + (i ? -0.2 : 0.2), { turn: 1 + i }); flat(k, i * 3 + 1, tx - 0.03, 0.5, tz + (i ? -0.12 : 0.1), 0.5 + i, 0.15, 0.21, 0.026); flat(k, i * 3 + 2, tx - 0.03, 0.526, tz + (i ? -0.12 : 0.1), 0.2 + i, 0.14, 0.2, 0.022, R);
  }
}
/** Key legends and a page on each screen, on the two original faces. */
function computer(R: RoomSet, x: number, y: number, z: number, angle: number, title: string) {
  const k = R.k, first = k.pieces.length;
  laptop(k, x, y, z, angle);
  const parts = k.pieces.slice(first), keys = parts.find(p => p.mat === "rubber")!, lid = parts.find(p => p.mat === "glow")!;
  keys.o.tint = undefined;
  cover(keys, R.pic(0.27, 0.1, (g, w, h) => {
    g.fillStyle = "#272a30"; g.fillRect(0, 0, w, h);
    const u = w / 14, v = h / 5;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 14; i++) {
      if (j === 4 && i > 3 && i < 10) continue;
      const span = j === 4 && i === 3 ? 7 : 1;
      g.fillStyle = "#575962"; g.fillRect((i + 0.06) * u, (j + 0.07) * v, (span - 0.12) * u, v * 0.85);
      g.fillStyle = "#d9dce4"; g.fillRect((i + 0.28) * u, (j + 0.29) * v, u * 0.24, v * 0.12);
    }
  }, 950, "teclado"));
  cover(lid, R.pic(0.285, 0.188, program(5, { bar: "#1d5f5c", title }), 980), "pic-lit");
}

/** The long table with its green lamps, four chairs, what lies about when one learns. */
function* homework(R: RoomSet): Generator<void, void> {
  const k = R.k, { x: X, z: Z, w: W, d: D } = TABLE, T = 0.76; table(k, X, Z, 0, W, D, [0.84, 0.60, 0.35], { h: T, legs: [0.72, 0.49, 0.29] }); for (const s of [-1, 1]) deskLamp(R, X + s * 0.62, T, Z, s > 0 ? P / 2 : -P / 2, { shade: hex("#1f6b4c"), power: 9 });
  yield; for (const [x, z, r] of [[X - 0.55, Z + 0.78, P], [X + 0.6, Z + 0.8, P - 0.25], [X - 0.6, Z - 0.8, 0.2], [X + 0.6, Z - 0.78, 0]] as [number, number, number][]) caneChair(k, x, z, r, { wood: [0.72, 0.49, 0.29], pad: VELVET }); computer(R, X + 0.6, T, Z - 0.24, P, "Apuntes"); papers(k, X - 0.55, T, Z + 0.28, 0.12, 4); pens(k, X - 0.12, T, Z + 0.05); for (let q = 0; q < 4; q++) flat(k, q * 2 + 1, X + 0.12, T + q * 0.032, Z + 0.16, 0.5 + 0.12 * Math.sin(q * 4), 0.17, 0.24, 0.032, q === 3 ? R : undefined); for (let q = 0; q < 2; q++) flat(k, q * 3, X - 0.95, T + q * 0.028, Z - 0.2, -0.3 + 0.2 * q, 0.16, 0.23, 0.028, q === 1 ? R : undefined);
  yield; R.solids.push([X - W / 2 - 0.05, Z - D / 2 - 0.4, X + W / 2 + 0.05, Z + D / 2 + 0.45]);
}
/** Who looks after it: a desk of cedar and lagoon green by the door, a screen, a stamp, what came back today. */
function* desk(R: RoomSet, lamp: (p: V3, q: number) => void): Generator<void, void> {
  const k = R.k, { x: X, z: Z } = DESK, W = 1.9, D = 0.72, T = 0.8; void lamp; k.at(X, 0, Z - 0.1, P, () => { k.box("oak", 0, T - 0.045, 0, W, 0.045, D, { tint: OAK, lm: 20, bevel: 0.01, skip: "" }); k.box("lacquer", 0, 0.1, D / 2 - 0.05, W - 0.1, T - 0.145, 0.03, { tint: LAGOON, lm: 10, skip: "t" }); for (let i = 0; i < 4; i++) k.box("lacquer", -W / 2 + 0.05 + 0.23 + i * 0.45, 0.17, D / 2 - 0.0325, 0.38, T - 0.29, 0.008, { tint: mul(LAGOON, 1.25), lm: 6, bevel: 0.003, skip: "n" }); k.box("rubber", 0, 0, 0.02, W - 0.16, 0.1, D - 0.18, { tint: IRON, lm: 3, skip: "tb" }); for (const s of [-1, 1]) k.box("oak", s * (W / 2 - 0.03), 0, 0, 0.045, T - 0.045, D - 0.06, { tint: CEDAR, lm: 7, skip: "tb", rot: true }); k.rect("pic", [-0.55, T - 0.128, D / 2 - 0.0345], [1.1, 0, 0], [0, 0.082, 0], { pic: R.pic(1.1, 0.082, label("PRÉSTAMO Y DEVOLUCIÓN"), 420), lm: 8, noCast: true }); });
  yield; caneChair(k, X + 0.1, Z + 0.55, P, { wood: CEDAR, pad: CORAL });
  // The desk faces the opposite way to the study seat. Leave the old light slots intact.
  putAway(k, () => laptop(k, X + 0.1, T, Z - 0.05, P));
  lay(k, topOf(k, X + 0.1, T, Z - 0.02), () => computer(R, X + 0.1, T, Z - 0.02, 0, "Préstamos y devoluciones"));
  deskLamp(R, X - 0.72, T, Z - 0.1, P, { shade: hex("#1f6b4c"), power: 9 }); for (let q = 0; q < 5; q++) flat(k, q * 5 + 2, X + 0.66, T + q * 0.034, Z - 0.12, P + 0.1 * Math.sin(q * 3), 0.17, 0.24, 0.032, q === 4 ? R : undefined); pens(k, X - 0.42, T, Z - 0.12); R.solids.push([X - W / 2 - 0.03, Z - 0.5, X + W / 2 + 0.03, Z + 0.95]);
}
/** The old catalogue: thirty little drawers with brass pulls, their cards still in them. */
function catalogue(R: RoomSet) { const k = R.k, W = 1.2, H = 1.18, D = 0.44; k.box("oak", 0, 0.1, 0, W, H - 0.1, D, { tint: CEDAR, lm: 9, bevel: 0.008, skip: "b" }); k.box("oak", 0, H, 0, W + 0.06, 0.03, D + 0.05, { tint: mul(CEDAR, 1.15), lm: 10, bevel: 0.006, skip: "" }); for (const s of [-1, 1]) for (const q of [-1, 1]) k.box("oak", s * (W / 2 - 0.05), 0, q * (D / 2 - 0.05), 0.06, 0.1, 0.06, { tint: CEDAR, lm: 2, skip: "tb" }); for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { const x = -W / 2 + 0.04 + (i + 0.5) * ((W - 0.08) / 5), y = 0.15 + j * 0.166; k.box("oak", x, y, D / 2 + 0.004, 0.205, 0.148, 0.014, { tint: mul(OAK, 0.92 + ((i * 3 + j) % 4) * 0.05), lm: 5, bevel: 0.003, skip: "n" }); k.box("brass", x, y + 0.082, D / 2 + 0.012, 0.08, 0.04, 0.004, { tint: BRASS, lm: 1, skip: "n", pc: true }); k.box("plaster", x, y + 0.087, D / 2 + 0.0145, 0.066, 0.03, 0.002, { tint: [0.88, 0.84, 0.72], lm: 1, skip: "nb", pc: true }); k.lathe("brass", x, y + 0.03, D / 2 + 0.016, [[0.007, -0.008], [0.011, 0], [0.007, 0.008], [0, 0.009]], 8, { tint: BRASS, lm: 1, pc: true }); } pot(k, -0.38, 0, 0.09, 0.14, CREAM, { y: H + 0.03, saucer: false }); trailing(k, -0.38, H + 0.15, 0.03, 0.5, 9, { out: P / 2, vines: 5 }); for (let q = 0; q < 3; q++) flat(k, q * 4 + 1, 0.25, H + 0.03 + q * 0.034, 0, 0.1 * q, 0.2, 0.27, 0.032); }
