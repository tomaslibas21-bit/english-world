// Hotel Mar Azul (hotel). A small house by the sea whose owners wanted nothing between the guest and the water: arches to the beach behind
// the desk, arches to the pool on the west side, and behind reception the sea itself in hand-glazed tiles, from foam to deep blue. Colours:
// lime white, honey wood, that blue. Fernanda is at the desk; keys 207, 305, 412 and 518 hang behind her, the lifts are on the right, as she says.
import { curves } from "./curves";
import { cover, label, lay, putAway, topOf } from "./mostrador";
import { jacket } from "./libros";
import type { Spot } from "../folk";
import { leaves } from "./boughs";
import { vitrolero } from "./food";
import { MORE } from "../materials";
import { BRASS, WHITE, basket, cafeTable, caneChair, cup, drumTable, floorLamp, framed, glass, laptop, posy, pot, rattanChair, sconce, socket, spots, table, till } from "./furniture";
import { book, books, labels } from "./goods";
import { aloe, fern, fig, monstera, palm, trailing, within } from "./greens";
import { bin, camera, evacuation, exitSign, extinguisher, rubberMat, sandMat } from "./details";
import { cardReader, lectern } from "./halls";
import { HAND, SCRIPT, fit, plaque, sign } from "./letters";
import { cover } from "./mostrador";
import { flutes, form, keys, leaflets, monitor, papers, pens, phone, program, sheetSign, trays } from "./office";
import { ceiling, curtain, curtainRod, entrance, fan, floor, wall, windowIn } from "./parts";
import type { Kit, V3 } from "../kit";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec } from "./set";
import { board, soft } from "./shapes";
import { onFloor, onTop, onWall, roundShade, shade } from "./years";
import { backpack, bell, caneSofa, hammock, keyRack, lift, luggageCart, plumes, rug, suitcase, telescope, trap, vase } from "./stay";

/** The floor after its photograph: square slabs of pale reef stone (44 cm), polished by twenty years of bare feet, each its own tone; the arches stand in it. */
// Unwaxed cement flowers in the polished stone.
MORE.florSeca = { surf: "pastaflor", special: "floor", rough: 1.65, env: 0.21, palette: true };
MORE.arrecife = { surf: "marble", special: "floor", rough: 0.85, env: 1.8, more: { key: "arrecife:", alb: `{ vec2 S = vec2(.44, .44), q = vW.xz / S + vec2(.31, .12), id = floor(q), e = (.5 - abs(q - id - .5)) * S, fw = max(fwidth(vW.xz), vec2(.0005)); float a = mh(id * .37 + 3.1), b = mh(id * .71 + 9.4), c = mh(id * 1.13 + 5.7); vec3 base = mix(vec3(dot(alb, vec3(.333))), vec3(dot(vColor.rgb, vec3(.333))), .7) * mix(vec3(1.), vColor.rgb / max(dot(vColor.rgb, vec3(.333)), .01), .62);
    vec2 w = (b > .5 ? vW.xz : vW.zx) + id * 3.7; float bed = mn(w * vec2(2.2, 17.) + mn(w * 4.) * 1.6), cl = mn(w * 5.3) * .6 + mn(w * 14.) * .4, po = smoothstep(.77, .86, mn(w * vec2(46., 120.))) * smoothstep(.45, .7, cl) * (1. - smoothstep(.002, .008, max(fw.x, fw.y)));
    alb = base * mix(vec3(.84, .82, .79), vec3(1.10, 1.09, 1.07), a) * (.90 + .13 * bed + .10 * (cl - .5)); alb *= mix(vec3(1.), vec3(1.05, .985, .90), step(.62, b) * .55); alb *= mix(vec3(1.), vec3(.94, .95, .965), step(.78, c)); alb *= 1. - .35 * po;
    vec2 j2 = (1. - smoothstep(vec2(.0012), vec2(.0012) + fw, e)) * min(vec2(1.), .0034 / fw); float j = max(j2.x, j2.y); alb *= 1. - .42 * j; gTx.a = mix(gTx.a * (.75 + .5 * c) + .25 * po, 1.1, j); }` } };
const LIME = hex("#f8f2e6"), OAK: RGB = [0.7, 0.47, 0.27], BRONZE = hex("#2b2622"), STONE = hex("#ece2d0"), LINEN = hex("#ece2cf"), SAND = hex("#d9c4a0"), SEA = hex("#2c6e8c"), DEEP = hex("#123f5c"), CLAY = hex("#b9694a"), SAGE = hex("#a7b596"), COFFEE: RGB = [0.05, 0.022, 0.01];
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, seat: number | undefined, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, ...(seat === undefined ? {} : { seat }), t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  // two who arrive, and the colleague who looks after them
  at("mark", 2.25, -3.15, P + 0.05, "wait", undefined, { top: "#e9e0cd", bottom: "#51606b" }, { calm: 0.6 }), at("lucy", 3.0, -2.85, P + 0.35, "talkB", undefined, { top: "#d98b6a", bottom: "#efe6d6" }, { calm: 0.7 }), at("pili", 2.35, -5.65, 0, "talkA", undefined, { top: "#f6efe0", bottom: "#224250", hair: "#2b1d16" }, { calm: 0.8 }),
  // the lounge by the pool
  at("maggie", -6.96, 1.58, P / 2, "sitTalk", 0.415, { top: "#7f9aa3", bottom: "#ece2cf" }), at("frank", -6.96, 2.46, P / 2 + 0.1, "sitTalk", 0.415, { top: "#f1e8d6", bottom: "#7a6a56" }), at("ana", -4.6, 4.72, P, "sit", 0.38, { top: "#dcae7c", bottom: "#5a6a78" }),
  // whoever works with a view of the water
  at("luis", -9.12, 4.35, -P / 2, "sit", 0.45, { top: "#3f6f7a", bottom: "#d8cbb2" }),
  // the corner by the lifts
  at("sophie", 7.62, 4.56, P, "sitTalk", 0.415, { top: "#efe4d0", bottom: "#a98a68", hair: "#5e4a3a" }), at("beto", 9.36, 1.95, -P / 2, "sitTalk", 0.415, { top: "#c98263", bottom: "#4f5a4a" }), at("ines", 9.36, 2.86, -P / 2 - 0.15, "sitTalk", 0.415, { top: "#dfe6e2", bottom: "#4a5a68" }), at("gael", 9.7, -1.45, P / 2, "shift", undefined, { top: "#f2ead8", bottom: "#5f6a56", hair: "#3b2618" }, { hold: "phone", calm: 0.5 }),
  // under the arches, and over a game
  at("vinnie", -10.16, -0.5, P / 2, "sit", 0.415, { top: "#e6d3b0" }), at("frank", 3.3, 5.6, P / 2, "sitTalk", 0.45, { top: "#8fa39a", bottom: "#4a4a44", skin: "#8a5a3c" }), at("rene", 4.9, 5.6, -P / 2, "sitTalk", 0.45, { top: "#f0e8d8", bottom: "#6b5a48" }),
  // by the arches to the sea
  at("rene", -5.55, -6.55, P, "hip", undefined, { top: "#e8d3a8", bottom: "#3f4f5a" }, { calm: 0.6 }), at("dot", 5.7, -6.35, 0.55, "sit", 0.4, { top: "#8fb0b5", bottom: "#efe6d6" }),
];
/** A large painting: evening over the water, in a few broad fields. */
const evening: Draw = (g, w, h) => { const B = ["#f0dcc0", "#ecc9a4", "#e2a987", "#7fa3a8", "#3f7c93", "#235a78", "#e9dcc4"], Y = [0, 0.2, 0.36, 0.5, 0.63, 0.78, 0.92, 1]; for (let i = 0; i < 7; i++) { g.fillStyle = B[i]; g.beginPath(); g.moveTo(0, h * Y[i]); for (let j = 0; j <= 40; j++) g.lineTo((w * j) / 40, h * (Y[i] + (i > 2 ? Math.sin(j * 0.33 + i * 2) * 0.008 + Math.sin(j * 0.9 + i) * 0.003 : 0))); g.lineTo(w, h); g.lineTo(0, h); g.fill(); } g.fillStyle = "#f7e3b4"; g.beginPath(); g.arc(w * 0.66, h * 0.36, h * 0.13, 0, 7); g.fill(); g.fillStyle = "#7fa3a8"; g.fillRect(w * 0.5, h * 0.5, w * 0.34, h * 0.03); g.strokeStyle = "rgba(247,227,180,.8)"; g.lineWidth = h * 0.007; for (let i = 0; i < 9; i++) { const l = w * (0.11 - i * 0.008); g.beginPath(); g.moveTo(w * 0.66 - l, h * (0.55 + i * 0.045)); g.lineTo(w * 0.66 + l * (i % 2 ? 0.6 : 1), h * (0.55 + i * 0.045)); g.stroke(); } g.fillStyle = "rgba(255,250,235,.05)"; for (let i = 0; i < 2600; i++) g.fillRect(((i * 7919) % 9973) / 9973 * w, ((i * 6151) % 9949) / 9949 * h, w * 0.012, 1.4); };
const tour = (t: string, c: string, i: number): Draw => (g, w, h) => { g.fillStyle = "#faf4e6"; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, 0, w, h * 0.62); g.fillStyle = "rgba(255,246,222,.85)"; g.beginPath(); if (i % 3 === 0) { g.arc(w * 0.6, h * 0.24, w * 0.17, 0, 7); g.fill(); g.fillStyle = "rgba(20,50,60,.45)"; g.beginPath(); g.moveTo(0, h * 0.62); g.quadraticCurveTo(w * 0.4, h * 0.36, w, h * 0.5); g.lineTo(w, h * 0.62); } else if (i % 3 === 1) { g.moveTo(w * 0.2, h * 0.54); g.lineTo(w * 0.5, h * 0.18); g.lineTo(w * 0.8, h * 0.54); } else { g.moveTo(w * 0.25, h * 0.45); g.quadraticCurveTo(w * 0.5, h * 0.62, w * 0.78, h * 0.45); g.lineTo(w * 0.55, h * 0.42); g.lineTo(w * 0.52, h * 0.14); g.lineTo(w * 0.3, h * 0.42); } g.fill(); g.fillStyle = "#2b3a42"; g.textAlign = "center"; g.textBaseline = "middle"; let q = h * 0.1; do { g.font = `700 ${q}px 'EB Garamond', Georgia, serif`; q *= 0.95; } while (g.measureText(t).width > w * 0.86); g.fillText(t, w / 2, h * 0.73); g.fillStyle = "rgba(43,58,66,.45)"; for (let j = 0; j < 4; j++) g.fillRect(w * 0.14, h * (0.82 + j * 0.035), w * (0.72 - ((j * 3 + i) % 4) * 0.08), h * 0.011); };

/** A game of dominoes in the middle of being played. */
function dominoes(R: RoomSet, x: number, y: number, z: number) {
  // Read along the table from left to right, then towards the drink. The doubles lie crosswise.
  const k = R.k, run = [6, 3, 3, 5, 1, 1, 4, 2, 6, 0, 4, 5];
  const face = (a: number, b: number) => R.pic(0.02, 0.044, (g, w, h) => {
    g.fillStyle = "#fffcf2"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#473e33"; g.fillRect(w * 0.04, h * 0.49, w * 0.92, h * 0.02);
    const dot = (u: number, v: number, r: number) => { g.beginPath(); g.arc(u * w, v * h, r * w, 0, 2 * P); g.fill(); };
    g.fillStyle = "#b58942"; dot(0.5, 0.5, 0.075);
    g.fillStyle = "#161821";
    [a, b].forEach((n, i) => {
      const cy = 0.25 + 0.5 * i;
      if (n % 2) dot(0.5, cy, 0.1);
      for (const s of [-1, 1]) {
        if (n >= 2) dot(0.5 + s * 0.26, cy + s * 0.127, 0.1);
        if (n >= 4) dot(0.5 - s * 0.26, cy + s * 0.127, 0.1);
        if (n === 6) dot(0.5 + s * 0.26, cy, 0.1);
      }
    });
  }, 2400);
  const tile = (a: number, b: number, r: number, u: number, v: number, side = 0) => k.at(x + a, y, z + b, r, () => {
    const start = k.pieces.length;
    k.box("gloss", 0, 0, 0, 0.024, side ? 0.046 : 0.009, side ? 0.01 : 0.048, { tint: [0.9, 0.87, 0.78], lm: 4, bevel: 0.002, skip: "b" });
    // The bevel starts at +z. Face each standing hand towards its own chair.
    cover(k.pieces[side ? start + (side < 0 ? 4 : 0) : k.pieces.length - 1], face(u, v), "pic-gloss");
  });
  for (let i = 0; i < 7; i++) tile(-0.13 + i * 0.05, i % 3 === 1 ? 0.004 : 0, i % 3 === 1 ? 0 : P / 2, run[i], run[i + 1]);
  for (let i = 0; i < 4; i++) tile(0.19, 0.036 + i * 0.05, 0, run[7 + i], run[8 + i]);
  const hands = [[[0, 0], [1, 6], [3, 4], [2, 5], [2, 2]], [[0, 1], [4, 4], [2, 3], [5, 6], [0, 3]]];
  for (const [j, s] of [-1, 1].entries()) hands[j].forEach(([a, b], i) => tile(s * 0.3, -0.055 + i * 0.027, P / 2, a, b, s));
}

/** Towels rolled up, `n` of them side by side and on each other, in a basket of palm. */
function towels(k: Kit, x: number, z: number) { k.lathe("tule", x, 0, z, [[0, 0], [0.26, 0], [0.31, 0.14], [0.33, 0.4], [0.32, 0.42], [0.3, 0.4], [0.28, 0.14], [0.2, 0.1]], 24, { tint: [1, 0.94, 0.82], lm: 8 }); const C = [WHITE, hex("#8fb0b8"), WHITE, LINEN, SEA, WHITE, WHITE, hex("#8fb0b8"), LINEN]; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.075 * Math.sqrt(i) : 0; k.lathe("wool", x + Math.cos(a) * r, 0.2 + (i % 3) * 0.035, z + Math.sin(a) * r, [[0.058, 0], [0.06, 0.3], [0.05, 0.315], [0.03, 0.31], [0.026, 0.3], [0, 0.3]], 12, { tint: C[i], lm: 4 }); } }
/** A card in front of the wireless reader, visible even at phone size. */
const payment: Draw = (g, w, h) => {
  g.fillStyle = "#123e4b"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff3d4"; g.fillRect(w * 0.1, h * 0.34, w * 0.42, h * 0.38);
  g.fillStyle = "#175460"; g.fillRect(w * 0.1, h * 0.42, w * 0.42, h * 0.08);
  g.strokeStyle = "#8ff3c3"; g.lineWidth = h * 0.07; g.lineCap = "round";
  for (const r of [0.22, 0.4, 0.58]) {
    g.beginPath(); g.arc(w * 0.48, h / 2, h * r, -0.75, 0.75); g.stroke();
  }
};
function reader(R: RoomSet, start: number) {
  for (const p of R.k.pieces.slice(start)) {
    if (p.mat === "rubber") p.o.pc = false;
    if (p.mat === "glow" && p.h < 0.05) cover(p, R.pic(0.056, 0.042, payment, 1800, "pago"), "pic-lit");
  }
}
/** What makes a house by the sea out of the hall: flowers one walks up to, the day's plans by hand, towels, sandals, the maid's cart, a corner to rest. */
function* lived(R: RoomSet): Generator<void, void> {
  const k = R.k;
  // a round table in front, a great jar with leaves on it, a bowl, the guests' own book
  yield; { const x = -2.85, z = 5.0; drumTable(k, x, z, 0.52, 0.74, { mat: "marble", tint: STONE }); vase(k, x - 0.05, 0.74, z, 0.5, SEA, 1, "gloss"); monstera(k, x - 0.05, 1.14, z, 1.0, 11); k.lathe("oak", x + 0.24, 0.74, z + 0.24, [[0.04, 0], [0.11, 0.025], [0.14, 0.06], [0.13, 0.062], [0.08, 0.025], [0, 0.015]], 22, { tint: mul(OAK, 0.8), lm: 6 }); for (let i = 0; i < 5; i++) soft(k, "clay", x + 0.24 + Math.cos(i * 1.4) * 0.05, 0.765 + (i > 3 ? 0.035 : 0), z + 0.24 + Math.sin(i * 1.4) * 0.05, 0.055, 0.05, 0.055, { tint: [hex("#6f9a35"), hex("#86ad3f")][i % 2], lm: 2, e: 0.9, seg: 10, rows: 6 });
    const id = labels("book")[4], start = k.pieces.length;
    book(k, id, x + 0.12, 0.74, z - 0.3, 0.035, 0.24, 0.18);
    const cover = k.pieces.slice(start).find(p => p.mat === "lacquer" && p.nor[0] > 0.99)!;
    lay(k, cover, () => {
      k.rect("pic", [x + 0.138, 0.74, z - 0.21], [0, 0, -0.18], [0, 0.24, 0], { pic: R.pic(0.18, 0.24, jacket(id), 1200), noCast: true });
      k.rect("paper", [x + 0.1355, 0.74, z - 0.384], [-0.031, 0, 0], [0, 0.2364, 0], { tint: [0.85, 0.8, 0.68] });
    });
    R.solids.push([x - 0.5, z - 0.5, x + 0.5, z + 0.5]); }
  // today's plans, by hand, on an easel by the way to the lifts
  yield; k.at(2.75, 0, 6.35, P + 0.35, () => { for (const s of [-1, 1]) k.tube("oak", [[s * 0.33, 0, 0.12], [s * 0.2, 1.62, -0.1]], 0.016, 8, { tint: OAK, lm: 3 }); k.tube("oak", [[0, 0, -0.52], [0, 1.5, -0.1]], 0.014, 8, { tint: OAK, lm: 2 }); k.box("oak", 0, 0.52, 0.075, 0.72, 0.03, 0.06, { tint: OAK, lm: 5, bevel: 0.006, skip: "" }); const U: V3 = [0, 0.93, -0.13]; k.grid("oak", [[[-0.34, 0.55, 0.066], [0.34, 0.55, 0.066]], [[-0.34, 0.55 + U[1], 0.066 + U[2]], [0.34, 0.55 + U[1], 0.066 + U[2]]]], { tint: mul(OAK, 0.8), lm: 5 });
    // A guest coming in sees the back and the cut edges of this board.
    lay(k, k.pieces[k.pieces.length - 1], () => {
      const wood = { tint: mul(OAK, 0.8) };
      k.rect("oak", [0.34, 0.55, 0.057], [-0.68, 0, 0], U, wood);
      k.rect("oak", [-0.34, 0.55, 0.057], [0, 0, 0.009], U, wood);
      k.rect("oak", [0.34, 0.55, 0.066], [0, 0, -0.009], U, wood);
      k.rect("oak", [-0.34, 1.48, -0.064], [0.68, 0, 0], [0, 0, -0.009], wood);
    });
    Approaching from the drinks table, see the wood behind the chalkboard.
    const board = k.pieces[k.pieces.length - 1];
    k.loose.push({ on: board, p: { ...board, o: { ...board.o, noCast: true }, nor: board.nor.map(n => -n), idx: board.idx.slice().reverse() } });
    k.grid("pic", [[[-0.31, 0.58, 0.066], [0.31, 0.58, 0.066]], [[-0.31, 0.55 + 0.9, 0.066 - 0.122], [0.31, 0.55 + 0.9, 0.066 - 0.122]]], { pic: R.pic(0.62, 0.88, (g, w, h) => { g.fillStyle = "#23302f"; g.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(230,235,230,.03)"; g.beginPath(); g.ellipse(((i * 61) % 100) / 100 * w, ((i * 37) % 100) / 100 * h, w * 0.3, h * 0.05, i, 0, 7); g.fill(); } g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = "#f2c97a"; fit(g, "Hoy", w / 2, h * 0.12, w * 0.6, h * 0.15, SCRIPT); g.textAlign = "left"; [["8:00", "yoga en la playa", "#f3efe2"], ["10:30", "cenote y bicicletas", "#f3efe2"], ["15:00", "cocina con Lupita", "#f3efe2"], ["18:10", "puesta de sol", "#f0a58a"], ["20:00", "cena y música", "#f3efe2"]].forEach(([a, b, c], i) => { const y = h * (0.29 + i * 0.125); g.fillStyle = "#8fc4bb"; fit(g, a, w * 0.07, y, w * 0.24, h * 0.062, HAND); g.fillStyle = c; fit(g, b, w * 0.31, y, w * 0.63, h * 0.066, HAND); }); g.strokeStyle = "rgba(243,239,226,.7)"; g.lineWidth = h * 0.005; g.beginPath(); for (let i = 0; i <= 30; i++) g.lineTo(w * (0.12 + i * 0.0255), h * (0.93 + Math.sin(i * 0.8) * 0.009)); g.stroke(); }, 380), lm: 10, noCast: true }); k.box("paper", 0.2, 0.55, 0.095, 0.06, 0.02, 0.02, { tint: WHITE, lm: 1 }); }); R.solids.push([2.35, 6.0, 3.15, 6.85]);
  // at the desk: the card reader, key cards in their sleeves, a pad of maps with a round drawn on it, a dish of sweets
  yield; const startReader = k.pieces.length;
  cardReader(k, 1.22, 1.08, -4.3, 0.15);
  const reader(R, startReader);
  const key = R.pic(0.055, 0.088, (g, w, h) => {
    evening(g, w, h);
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#153f53";
    fit(g, "Mar Azul", w / 2, h * 0.15, w * 0.9, h * 0.17, SCRIPT, "700");
    g.fillStyle = "#fff6df"; fit(g, "HOTEL", w / 2, h * 0.83, w * 0.64, h * 0.1, "sans-serif", "800");
  }, 1800);
  sleeves = ["#fffaf0", "#1a5268"].map((paper, i) => R.pic(0.055, 0.088, (g, w, h) => {
    g.fillStyle = paper; g.fillRect(0, 0, w, h);
    // The same band of sea and the setting sun on the two colours of key sleeve.
    g.fillStyle = "#edb24d"; g.beginPath(); g.arc(w * 0.5, h * 0.39, w * 0.22, 0, 2 * P); g.fill();
    for (const [j, ink] of ["#72c6c1", "#2986a1", "#133f5c"].entries()) {
      g.fillStyle = ink; g.beginPath(); g.moveTo(0, h);
      for (let u = 0; u <= 32; u++) g.lineTo(w * u / 32, h * (0.41 + 0.08 * j + 0.035 * Math.sin(u * 0.19 + j)));
      g.lineTo(w, h); g.fill();
    }
    g.textAlign = "center"; g.fillStyle = i ? "#ffedc5" : "#163f59"; fit(g, "HOTEL", w / 2, h * 0.17, w * 0.8, w * 0.14, "sans-serif", "bold");
    g.fillStyle = "#fff1d2"; fit(g, "MAR AZUL", w / 2, h * 0.82, w * 0.92, w * 0.21, "sans-serif", "bold");
  }, 1760));
  for (let i = 0; i < 5; i++) k.at(-0.12 + i * 0.022, 1.08 + i * 0.0014, -4.36, -0.5 + i * 0.16, () => {
    k.box("paper", 0, 0, 0, 0.055, 0.0013, 0.088, { tint: i % 2 ? SEA : WHITE, lm: 2, skip: "b", noCast: true });
    lay(k, topOf(k, 0, 0.0013, 0), () => label(k, key, 0, 0.00165, 0, 0.055, 0.088);
    const top = k.pieces[k.pieces.length - 1]; cover(top, sleeves[i % 2]);
  });
  top.o.tint = WHITE;
  });
  k.at(-1.35, 1.08, -4.34, -0.08, () => { k.box("paper", 0, 0, 0, 0.3, 0.012, 0.21, { tint: WHITE, lm: 3, skip: "b" }); k.rect("pic", [-0.15, 0.0125, 0.105], [0.3, 0, 0], [0, 0, -0.21], { pic: R.pic(0.3, 0.21, (g, w, h) => { g.fillStyle = "#f4ecd6"; g.fillRect(0, 0, w, h); g.fillStyle = "#a9d3d0"; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * 0.2); g.quadraticCurveTo(w * 0.5, h * 0.36, 0, h * 0.22); g.fill(); g.strokeStyle = "#cfc09a"; g.lineWidth = h * 0.03; for (const y of [0.4, 0.62, 0.84]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * (y + 0.02)); g.stroke(); } for (const x of [0.22, 0.46, 0.7]) { g.beginPath(); g.moveTo(w * x, h * 0.32); g.lineTo(w * x, h); g.stroke(); } g.fillStyle = "#d8694a"; for (const [x, y] of [[0.3, 0.5], [0.58, 0.48], [0.82, 0.7], [0.12, 0.74]]) { g.beginPath(); g.arc(w * x, h * y, h * 0.025, 0, 7); g.fill(); } g.strokeStyle = "#1d3f8a"; g.lineWidth = h * 0.014; g.beginPath(); g.ellipse(w * 0.58, h * 0.49, w * 0.09, h * 0.1, 0.3, 0, 6.6); g.stroke(); g.beginPath(); g.moveTo(w * 0.66, h * 0.42); g.lineTo(w * 0.84, h * 0.3); g.stroke(); }, 520), lm: 7, noCast: true }); k.tube("lacquer", [[0.08, 0.018, 0.06], [0.2, 0.018, 0.02]], 0.0045, 6, { tint: SEA, lm: 1 }); });
  // the way in from the pool: towels, hooks with a bag and a hat, sandals left as they fell, sand on the mat
  yield; towels(k, -10.45, -2.75); R.solids.push([-10.8, -3.1, -10.1, -2.4]);
  yield; for (const [x, z, a, c] of [[-9.95, 0.72, 1.2, CLAY], [-9.82, 0.9, 1.7, CLAY], [-10.35, 0.62, 0.3, DEEP], [-10.2, 0.66, 0.1, DEEP]] as [number, number, number, RGB][]) k.at(x, 0, z, a, () => { soft(k, "rubber", 0, 0, 0, 0.095, 0.018, 0.25, { tint: mul(c, 0.8), lm: 3, e: 0.55, ev: 0.4, seg: 16, rows: 4 }); k.tube("rubber", [[-0.04, 0.015, 0.0], [-0.02, 0.05, 0.03], [0, 0.02, 0.085], [0.02, 0.05, 0.03], [0.04, 0.015, 0.0]], 0.006, 5, { tint: WHITE, lm: 1 }); });
  // the maid's cart between two rooms: fresh towels, a bag for the used ones, bottles
  yield; k.at(10.25, 0, -5.45, 0, () => { for (const [a, b] of [[-0.25, -0.42], [0.25, -0.42], [-0.25, 0.42], [0.25, 0.42]]) { k.tube("steel", [[a, 0.08, b], [a, 0.98, b]], 0.012, 7, { tint: [0.7, 0.68, 0.62], lm: 2 }); k.lathe("rubber", a, 0, b, [[0.02, 0], [0.04, 0.02], [0.04, 0.05], [0.015, 0.08]], 10, { tint: [0.05, 0.05, 0.05], lm: 1 }); } for (const y of [0.16, 0.54, 0.92]) k.box("oak", 0, y, 0, 0.52, 0.02, 0.88, { tint: OAK, lm: 6, bevel: 0.004, skip: "" }); for (let i = 0; i < 6; i++) k.box("wool", -0.02 + (i % 2) * 0.01, 0.56 + i * 0.05, -0.2, 0.42, 0.048, 0.32, { tint: i === 3 ? hex("#8fb0b8") : WHITE, lm: 4, bevel: 0.016, skip: "" }); for (let i = 0; i < 4; i++) k.box("wool", 0.0, 0.18 + i * 0.055, -0.16, 0.44, 0.052, 0.4, { tint: i % 2 ? LINEN : WHITE, lm: 4, bevel: 0.016, skip: "" }); for (const [a, b, c, h] of [[-0.14, -0.3, "#3f8a86", 0.22], [-0.03, -0.31, "#e6d9c0", 0.2], [0.09, -0.29, "#d8694a", 0.24]] as [number, number, string, number][]) { k.lathe("gloss", a, 0.94, b, [[0, 0], [0.034, 0], [0.036, h * 0.6], [0.014, h * 0.74], [0.014, h * 0.8]], 12, { tint: hex(c), lm: 2 }); k.box("lacquer", a, 0.94 + h * 0.8, b + 0.012, 0.022, 0.035, 0.06, { tint: WHITE, lm: 1, bevel: 0.004, skip: "" }); } for (let i = 0; i < 6; i++) k.lathe("linen", -0.1 + (i % 3) * 0.1, 0.94, 0.05 + Math.floor(i / 3) * 0.1, [[0.03, 0], [0.034, 0.05], [0.03, 0.07], [0, 0.07]], 9, { tint: WHITE, lm: 1.5 }); soft(k, "linen", 0, 0.24, 0.66, 0.44, 0.66, 0.4, { tint: [0.62, 0.56, 0.44], lm: 7, e: 0.45, ev: 0.35, seg: 20, rows: 9, at: (p, u) => [p[0], p[1], p[2] + Math.sin(u * 40) * 0.008] }); k.tube("steel", [[-0.24, 0.9, 0.46], [-0.24, 0.92, 0.88], [0.24, 0.92, 0.88], [0.24, 0.9, 0.46]], 0.01, 6, { tint: [0.7, 0.68, 0.62], lm: 1 }); }); R.solids.push([9.95, -5.95, 10.6, -4.5]);
  // the corner to rest: a low table by the hammock with a lantern, a book face down, a glass
  yield; { const x = -8.15, z = -5.15; drumTable(k, x, z, 0.27, 0.42, { mat: "boards", tint: OAK, foot: "oak" }); k.at(x - 0.08, 0.42, z + 0.05, 0.5, () => { for (const s of [-1, 1]) k.grid("linen", s > 0 ? [[[0, 0.045, 0.09], [0.12, 0.004, 0.09]], [[0, 0.045, -0.09], [0.12, 0.004, -0.09]]] : [[[-0.12, 0.004, 0.09], [0, 0.045, 0.09]], [[-0.12, 0.004, -0.09], [0, 0.045, -0.09]]], { tint: CLAY, lm: 4 }); }); glass(k, x + 0.14, 0.42, z - 0.08, 0.034, 0.12, hex("#dfe6b0")); R.solids.push([x - 0.25, z - 0.25, x + 0.25, z + 0.25]); }
  yield; sandMat(k, 0, 6.85, 2.0, 0.95); rubberMat(k, 0, -5.75, 4.4, 0.65); R.wall("front", () => exitSign(R, 11, 3.12, { w: 0.4 })); R.wall("right", () => { extinguisher(R, 9.85); evacuation(R, 3.1, 1.65); }); R.wall("back", () => k.at(6.9, 0, 0, 0, () => camera(k, 0, 3.75, 0.0, "barrel"))); bin(R, 10.45, -0.05 + 1.55, -P / 2, "pedal");
  yield; lectern(R, 3.95, -2.05 + 6.0, -P / 2 - 0.3, OAK);
  // a tray somebody sent back, a hat and sunglasses on the table by the lifts, a can for the plants
  yield; k.lathe("tule", 7.72, 0.38, 2.36 + 0.42, [[0.17, 0], [0.165, 0.008], [0.09, 0.012], [0.085, 0.08], [0.05, 0.1], [0, 0.102]], 24, { tint: [1.05, 0.97, 0.82], lm: 6 }); { const x = -9.7, z = 6.75; k.lathe("lacquer", x, 0, z, [[0, 0], [0.1, 0], [0.105, 0.17], [0.06, 0.2], [0.05, 0.2]], 18, { tint: hex("#5f8a7a"), lm: 4 }); k.tube("lacquer", [[x + 0.09, 0.05, z], [x + 0.2, 0.17, z], [x + 0.27, 0.25, z]], 0.014, 8, { tint: hex("#5f8a7a"), lm: 2 }); k.tube("lacquer", [[x - 0.09, 0.05, z], [x - 0.17, 0.14, z], [x - 0.1, 0.24, z], [x + 0.03, 0.2, z]], 0.009, 7, { tint: hex("#5f8a7a"), lm: 1 }); }
}

/** A stem of heliconia: red boats with a yellow edge, one after the other to both sides. */
function heliconia(k: Kit, x: number, y: number, z: number, h: number, a: number, seed = 1) { const c = Math.cos(a), s = Math.sin(a), at2 = (t: number): V3 => [x + c * h * 0.28 * t * t, y + h * t, z + s * h * 0.28 * t * t]; k.tube("leafy", Array.from({ length: 8 }, (_, i) => at2(i / 7)), (t) => 0.006 - 0.003 * t, 6, { tint: [0.12, 0.26, 0.07], lm: 2 }); for (let i = 0; i < 6; i++) { const t = 0.56 + i * 0.075, p = at2(t), q = (i % 2 ? 1 : -1) * (0.85 - i * 0.05), l = h * (0.24 - i * 0.026), dx = Math.cos(a + P / 2) * q, dz = Math.sin(a + P / 2) * q; for (const [w, tint, lift] of [[0.034, [0.62, 0.05, 0.03], 0], [0.012, [0.85, 0.5, 0.05], 0.006]] as [number, RGB, number][]) board(k, "gloss", Array.from({ length: 7 }, (_, j): V3 => { const u = j / 6; return [p[0] + dx * l * u, p[1] + lift + l * (0.1 * u + 0.52 * u * u) + 0.004 * seed, p[2] + dz * l * u]; }), [0, 0.86, 0.5], (u) => 0.003 + w * Math.sin(Math.min(1, u * 0.86 + 0.14) * P * 0.96) ** 0.7, 0.004, { tint, lm: 3 }); } }
/** What one gets on the first sofa: water with lime, a cool cloth, flowers; somebody's hat. And a great plant in a basket on the other side of the way. */
function* welcome(R: RoomSet): Generator<void, void> {
  const k = R.k, X = -5, Z = 2.4, T = 0.38; vase(k, X - 0.06, T, Z - 0.3, 0.26, [0.62, 0.72, 0.7], 0, "gloss"); roundShade(k, X - 0.06, T, Z - 0.3, 0.09, 0.7); heliconia(k, X - 0.06, T + 0.18, Z - 0.3, 0.62, 0.6, 1); heliconia(k, X - 0.07, T + 0.18, Z - 0.31, 0.5, 2.6, 2); heliconia(k, X - 0.05, T + 0.18, Z - 0.29, 0.42, 4.6, 0);
  yield; { const x = X + 0.28, z = Z - 0.14; k.lathe("oak", x, T, z, [[0.19, 0], [0.204, 0.001], [0.206, 0.024], [0.198, 0.024], [0.19, 0.007], [0, 0.007]], 30, { tint: mul(OAK, 0.55), lm: 7 }); roundShade(k, x, T, z, 0.2, 0.6); for (const [a, b] of [[-0.07, 0.05], [0.07, 0.07], [0.01, -0.08]]) { glass(k, x + a, T + 0.007, z + b, 0.035, 0.125, [0.78, 0.84, 0.66]); for (const q of [0, 1]) k.lathe("gloss", x + a + 0.008 - q * 0.014, T + 0.05 + q * 0.03, z + b + 0.004, [[0, 0], [0.022, 0], [0.023, 0.003], [0, 0.004]], 14, { tint: [0.35, 0.52, 0.1], lm: 1 }); } }
  yield; k.lathe("tule", X + 0.18, T, Z + 0.26, [[0.2, 0], [0.205, 0.006], [0.12, 0.014], [0.098, 0.03], [0.094, 0.095], [0.07, 0.118], [0, 0.12]], 30, { tint: [1.05, 0.96, 0.78], lm: 8 }); k.lathe("linen", X + 0.18, T + 0.026, Z + 0.26, [[0.1005, 0], [0.0985, 0.03]], 30, { tint: DEEP, lm: 3 }); roundShade(k, X + 0.18, T, Z + 0.26, 0.2, 0.6); k.at(X + 0.5, T, Z + 0.1, 0.35, () => { for (let i = 0; i < 3; i++) k.box("wool", 0, i * 0.014, 0, 0.24 - i * 0.004, 0.014, 0.13, { tint: i === 1 ? hex("#8fb0b8") : WHITE, lm: 3, bevel: 0.005, skip: "" }); }); shade(k, X + 0.5, T, Z + 0.1, 0.24, 0.13, 0.35, 0.6, 0.03);
  yield; const x = 3.7, z = 3.15; k.lathe("trenza", x, 0, z, [[0.24, 0], [0.29, 0.01], [0.325, 0.14], [0.335, 0.3], [0.32, 0.44], [0.31, 0.49], [0.318, 0.505], [0.305, 0.52], [0.29, 0.505], [0.288, 0.4]], 40, { tint: [0.74, 0.55, 0.36], lm: 11, rot: true }); roundShade(k, x, 0, z, 0.38, 0.85); k.lathe("soil", x, 0.44, z, [[0.292, 0], [0, 0.02]], 20, { lm: 3 }); monstera(k, x, 0.45, z, 1.0, 21, { leaf: 1.5, n: 16 }); R.solids.push([x - 0.36, z - 0.36, x + 0.36, z + 0.36]);
}
/** Salt air, wet feet from the pool, thousands of cases on wheels. */
function* years(R: RoomSet): Generator<void, void> {
  const k = R.k; onFloor(k, "wheels", 1.1, 1.4, 8.6, 1.1, P / 2 + 0.04, 0.7); onFloor(k, "wheels", 5.6, -1.3, 6.4, 1.3, 0.12, 0.7); onFloor(k, "path", 0, 2.4, 8.4, 2.6, P / 2, 0.9); onFloor(k, "path", 5.4, -1.2, 7.4, 1.5, 0.08, 0.7); onFloor(k, "path", 0, -3.35, 6.6, 1.0, 0, 0.9); for (const [x, z, r] of [[-9.6, -0.9, 1.5], [-8.7, -1.05, 1.62], [-7.8, -1.2, 1.7], [-6.9, -1.5, 1.95]]) onFloor(k, "feet", x, z, 0.5, 0.95, r, 0.75); onFloor(k, "splash", -10.2, 0.6, 1.0, 0.9, 0, 0.7);
  yield; for (const [x, z, y] of [[-5, 2.4, 0.38], [7.4, 2.6, 0.38]]) onTop(k, "ring", x + 0.1, y + 0.0004, z + 0.1, 0.36, 0.36, x, 0.7); onTop(k, "hands", 0, 1.0803, -4.2, 6.4, 0.5, 0, 0.5);
  yield; R.wall("left", (_, len) => { for (const x of [1.4, 6.4, 9.0]) onWall(k, "stain", x, 4.35, 1.3, 0.9, 0.5); onWall(k, "crack", len - 4.3, 4.3, 1.4, 0.5, 0.6); onWall(k, "runs", 3.7, 0.6, 0.3, 0.9, 0.5); }); R.wall("right", () => { onWall(k, "hands", 6.5, 1.15, 0.7, 0.6, 0.6, 0.0265); onWall(k, "scuffs", 1.8, 0.4, 2.2, 0.7, 0.6); onWall(k, "scuffs", 11.4, 0.35, 2.0, 0.6, 0.6); onWall(k, "crack", 12.6, 4.2, 1.6, 0.6, 0.6); }); R.wall("front", (_, len) => { for (const s of [-1, 1]) { onWall(k, "hands", len / 2 + s * 1.45, 1.14, 0.4, 0.7, 0.6); onWall(k, "runs", len / 2 + s * 5.2, 0.3, 1.4, 0.4, 0.5); } });
}

export const hotel: RoomSpec = {
  // The pool fence is 12 m from the west panorama's eye. Keep its uprights vertical from the towel stand.
  id: "hotel", face: "s", h: 5.0, size: 2048, views: { front: 18, back: 60, left: 12 }, sea: { back: 15 }, people, day: 7, exposure: 4.3, deep: -0.05, outside: 1.7, polish: 0.48,
  palettes: { florSeca: [hex("#2f6f8c"), hex("#d9bd8c"), hex("#8fb3b8"), hex("#efe6d3")] },
  *build(R) {
    const { k, w, d, h } = R, lamp = (p: [number, number, number], q: number) => R.lamp(p, q), IN = [-w / 2, -d / 2, w / 2, d / 2];
    // ---- the shell: arches to the street, to the pool and to the sea
    yield; const inn = entrance(R, { frame: OAK, leaf: OAK, h: 2.8, mat: null }), arch = (x: number, ww = 1.7, hh = 3.35) => ({ x: x - ww / 2, y: 0.1, w: ww, h: hh, arch: ww / 2 }), C = [4.9, 7.1, 9.3], sea = [...C.map((c) => arch(11 - c)), ...C.map((c) => arch(11 + c))], street = sea.map((q) => ({ ...q, y: 0.5, h: q.h - 0.4 })), pool = [2.4, 5.0, 7.6, 10.2].map((x) => arch(x, 1.9)), L = { tint: LIME, skirt: { h: 0.09, tint: mul(LIME, 0.74), mat: "plaster" } };
    yield; wall(R, "back", sea, L); yield; wall(R, "front", [inn, ...street], L); yield; wall(R, "left", pool, L); yield; wall(R, "right", [], L);
    yield; const win = { frame: BRONZE, panes: [2, 3] as [number, number] }; for (const q of sea) windowIn(R, "back", q, win); for (const q of pool) windowIn(R, "left", q, win); for (const [i, q] of [...street, inn].entries()) yield* leaves(R, "front", q, { seed: 71 + i, open: 0.42, gaps: 0.85, out: 1.2 }); /* (the palms and almonds before the house break the sun on the floor) */ for (const q of street) windowIn(R, "front", q, { ...win, sill: 0.1, sillTint: OAK });
    yield; for (const x0 of [-9.3 - 1.25, 4.9 - 1.25]) { const a = x0 + 11, b = a + 6.9, y = 3.95; curtainRod(R, "back", a - 0.15, b + 0.15, y, 0.14, BRONZE); for (const x of [a, b - 0.55]) curtain(R, "back", x, x + 0.55, 0.03, y - 0.02, LINEN, { out: 0.14, folds: 6 }); }
    yield; curtainRod(R, "left", 1.0, 11.4, 3.95, 0.14, BRONZE); for (const x of [1.05, 3.5, 6.1, 8.7]) curtain(R, "left", x, x + 0.4, 0.03, 3.93, LINEN, { out: 0.14, folds: 5 });
    yield; floor(R, "arrecife", { tint: [0.74, 0.715, 0.665] }); for (const [x, z, a, b] of [[-10.4, 7.4, 20.8, 0.3], [-10.4, -7.1, 20.8, 0.3], [-10.4, 7.1, 0.3, 14.2], [10.1, 7.1, 0.3, 14.2]]) k.rect("marble", [x, 0.0035, z], [a, 0, 0], [0, 0, -b], { lm: 12, noCast: true, tint: hex("#8a9ea2") }); k.rect("florSeca", [-1.6, 0.004, 5.6], [3.2, 0, 0], [0, 0, -8.8], { lm: 20, noCast: true }); for (const [x, z, a, b] of [[-1.72, 5.72, 3.44, 0.12], [-1.72, -3.2, 3.44, 0.12], [-1.72, 5.6, 0.12, 8.8], [1.6, 5.6, 0.12, 8.8]]) k.rect("marble", [x, 0.005, z], [a, 0, 0], [0, 0, -b], { lm: 14, noCast: true, tint: hex("#7fa3b0") });
    yield; ceiling(R, { tint: hex("#f5eee0"), mat: "plaster", lm: 8, beams: { gap: 1.1, w: 0.17, h: 0.26, tint: mul(OAK, 0.9), uneven: 0.13 } }); yield; yield* welcome(R); yield; yield* years(R);
    // ---- the sea in tiles behind reception, the keys, the name
    yield; R.wall("back", () => {
      const X0 = 7.25, X1 = 14.75, H = h - 0.02, n = Math.floor(H / 0.15), stop: [number, RGB][] = [[0, hex("#efe6d2")], [0.22, hex("#dfe8dd")], [0.4, hex("#8fc6c6")], [0.58, hex("#3c93a8")], [0.78, hex("#1d6285")], [1, hex("#123f60")]];
      for (let j = 0; j <= n; j++) { const y = j * 0.15, t = (y + 0.07) / H, i = Math.min(stop.length - 2, stop.findIndex(([v], q) => t <= (stop[q + 1]?.[0] ?? 9))), [a, A] = stop[i], [b, B] = stop[i + 1], f = Math.min(1, (t - a) / (b - a)), c = A.map((v, q) => (v + (B[q] - v) * f) * 1.12) as RGB; k.rect("zellige", [X0, y, 0.02], [X1 - X0, 0, 0], [0, Math.min(0.15, H - y), 0], { tint: c, lm: 13, off: [0, y] }); }
      for (const x of [X0 - 0.05, X1 + 0.05]) k.box("oak", x, 0, 0.035, 0.1, h, 0.07, { tint: OAK, lm: 7, bevel: 0.008, skip: "tbn", rot: true });
      const [name, desk] = sign("Harborview Hotel · Reception").split(" · ");
      // At the door a stroke can be less than one pixel. Print on opaque enamel so it survives minification.
      // Keep all six planes of the raised letters in the light atlas, drawing just the face.
      const enamel = (text: string, y: number, w: number, h: number, z: number, depth: number, px: number) => {
        const pic = R.pic(w, h, plaque(text.toUpperCase(), "#103a54", "#fff1c9", { size: 0.88, wt: "900", worn: 0, border: "#e5ba78" }), px);
        for (let i = 0; i <= 5; i++) k.rect("pic-lit", [11 - w / 2, y - h / 2, z + depth * i / 5], [w, 0, 0], [0, h, 0], { pic, tint: [0.53, 0.5, 0.43], lm: 0.4, noCast: true, gone: i < 5 });
      };
      enamel(name, 3.98, 5.6, 0.56, 0.045, 0.03, 260); enamel(desk, 3.42, 2.4, 0.27, 0.03, 0.014, 420);
      for (const s of [-1, 1]) k.box("brass", 11 + s * 2.05, 3.415, 0.03, 1.2, 0.007, 0.012, { tint: BRASS, lm: 2, skip: "n" });
      k.at(0, 0, 0.02, 0, () => { keyRack(R, 11, 1.62, [[410, 516], [204, 302], [101, 106]].map((pair) => pair.flatMap((first) => Array.from({ length: 5 }, (_, i) => String(first + i)))), { cell: [0.31, 0.36], wood: OAK, tassel: [DEEP, CLAY, LINEN], back: mul(OAK, 0.62) }); }); k.box("glow", 11, 2.725, 0.06, 3.0, 0.01, 0.02, { tint: [5.2, 3.9, 2.5], lm: 0.5, skip: "", noCast: true }); for (const x of [9.9, 11, 12.1]) R.lamp([x, 2.8, 0.13], 5, [1, 0.8, 0.56]);
      for (const x of [8.35, 13.65]) { k.box("oak", x, 1.5, 0.15, 1.1, 0.045, 0.26, { tint: OAK, lm: 12, bevel: 0.006, skip: "" }); k.box("oak", x, 2.12, 0.15, 1.1, 0.045, 0.26, { tint: OAK, lm: 12, bevel: 0.006, skip: "" }); k.box("glow", x, 2.11, 0.06, 0.9, 0.008, 0.014, { tint: [5, 3.8, 2.4], lm: 0.4, skip: "", noCast: true }); R.lamp([x, 2.06, 0.14], 2.4, [1, 0.78, 0.52]); }
      vase(k, 7.98, 1.545, 0.15, 0.3, STONE, 1); vase(k, 8.3, 1.545, 0.16, 0.42, CLAY, 2); books(k, 8.5, 8.86, 1.545, 0.15, 5, { h: 0.24, d: 0.17 }); pot(k, 8.1, 0.15, 0.065, 0.1, STONE, { y: 2.165, saucer: false }); trailing(k, 8.1, 2.255, 0.17, 0.42, 6, { out: P / 2, vines: 5 }); k.lathe("clay", 8.62, 2.165, 0.15, [[0.05, 0], [0.12, 0.03], [0.13, 0.07], [0.12, 0.07], [0.05, 0.02], [0, 0.02]], 22, { tint: SEA, lm: 9 });
      books(k, 13.16, 13.6, 1.545, 0.15, 11, { h: 0.25, d: 0.17 }); vase(k, 13.92, 1.545, 0.15, 0.38, SAND, 0); vase(k, 13.36, 2.165, 0.15, 0.3, STONE, 2); vase(k, 13.6, 2.165, 0.16, 0.2, CLAY, 1); pot(k, 14.02, 0.15, 0.065, 0.1, STONE, { y: 2.165, saucer: false }); trailing(k, 14.02, 2.255, 0.17, 0.5, 9, { out: P / 2, vines: 5 });
      // the low cupboard under it, with what a reception needs
      k.box("oak", 11, 0.07, 0.27, 6.4, 0.75, 0.46, { tint: mul(OAK, 0.82), lm: 7, skip: "tbn" }); k.box("marble", 11, 0.82, 0.28, 6.5, 0.035, 0.52, { tint: STONE, lm: 14, bevel: 0.006, skip: "" }); for (let i = 0; i < 8; i++) k.box("oak", 7.8 + 0.8 * (i + 0.5), 0.1, 0.505, 0.784, 0.68, 0.02, { tint: OAK, lm: 6, bevel: 0.004, skip: "n", rot: true, off: [i * 0.7, i * 0.3] });
      const T = 0.855; k.box("lacquer", 8.5, T, 0.26, 0.44, 0.24, 0.36, { tint: [0.8, 0.8, 0.79], lm: 6, bevel: 0.02 }); k.box("lacquer", 8.5, T + 0.14, 0.445, 0.3, 0.05, 0.02, { tint: [0.05, 0.05, 0.055], lm: 3, skip: "n" }); papers(k, 8.5, T + 0.241, 0.24, 0, 4); trays(k, 9.15, T, 0.27, 0.04, 3, SEA); phone(k, 12.95, T, 0.28, 0.1); books(k, 9.5, 10.0, T, 0.22, 8, { h: 0.27, d: 0.2 }); posy(k, 12.5, T, 0.26, STONE, hex("#f7ead2"), 4, 1.7);
    });
    yield; spots(k, -3.4, 3.4, 4.45, -6.4, -1, 6, lamp, { power: 11, up: 0.55, tint: BRONZE });
    // ---- the desk: fluted, a top of pale stone, a line of brass at its foot
    yield; const Zf = -4.0, Zb = -5.2, top = 1.08; k.box("marble", 0, top - 0.055, (Zf + Zb) / 2 + 0.02, 7.16, 0.055, 1.28, { tint: STONE, lm: 24, bevel: 0.012, skip: "" }); k.box("oak", 0, 0.1, Zb + 0.6, 6.92, top - 0.155, 1.1, { tint: mul(OAK, 0.75), lm: 7, skip: "tb" }); k.box("brass", 0, 0, Zb + 0.6, 6.86, 0.1, 1.08, { tint: mul(BRASS, 0.8), lm: 5, skip: "tb" });
    yield; flutes(k, [-3.5, 0.1, Zf - 0.045], [7, 0, 0], [0, top - 0.155, 0], { mat: "oak", tint: mul(OAK, 1.12), pitch: 0.07, d: 0.035, lm: 13 }); for (const s of [-1, 1]) flutes(k, [s * 3.465, 0.1, s < 0 ? Zb + 0.02 : Zf - 0.02], [0, 0, s < 0 ? 1.16 : -1.16], [0, top - 0.155, 0], { mat: "oak", tint: mul(OAK, 1.12), pitch: 0.07, d: 0.035, lm: 12 });
    yield; const card = R.pic(0.21, 0.297, form("Hoja de registro", 4, { band: "#2c6e8c" }), 420), scr = R.pic(0.52, 0.3, program(3, { bar: "#2c6e8c", title: "Hotel Mar Azul" }), 340); yield; monitor(k, -0.78, top, -4.72, P + 0.25, { pic: scr }); yield; keys(k, -0.42, top, -4.98, P + 0.1); yield; monitor(k, 3.02, top, -4.75, P - 0.2, { pic: scr }); yield; keys(k, 2.62, top, -5.0, P); yield;
    const startTill = k.pieces.length;
    till(k, 0.95, top, -4.72, P); reader(R, startTill);
    yield; papers(k, 0.28, top, -4.42, 0.06, 4, { pic: card }); yield; pens(k, 0.55, top, -4.34, BRASS); yield; papers(k, 2.02, top, -4.45, -0.1, 3, { pic: card, seed: 3 }); yield; bell(k, 1.5, top, -4.28);
    yield; vase(k, -2.72, top, -4.6, 0.34, SEA, 1, "gloss"); yield; plumes(k, -2.72, top + 0.33, -4.6, 0.62, 13, hex("#dcc59a"), 3, { spread: 0.55 }); k.lathe("clay", -1.95, top, -4.5, [[0.06, 0], [0.13, 0.03], [0.17, 0.075], [0.16, 0.078], [0.07, 0.022], [0, 0.02]], 26, { tint: STONE, lm: 11 }); for (let i = 0; i < 7; i++) soft(k, "clay", -1.95 + Math.cos(i * 2.4) * 0.055 * Math.sqrt(i / 3), top + 0.024 + (i > 4 ? 0.024 : 0), -4.5 + Math.sin(i * 2.4) * 0.055 * Math.sqrt(i / 3), 0.055, 0.036, 0.045, { tint: [hex("#f1e2cc"), hex("#e3b79a"), hex("#d9d2c4")][i % 3], lm: 3, e: 0.9, seg: 10, rows: 6 });
    yield; for (const x of [-3.05, 3.05]) trap(R, x, 2.3, -4.6, { r: 0.33, h: 0.9, power: 11 });
    yield; suitcase(k, 2.75, -2.45, 0.35, SEA, { h: 0.6, pull: true }); yield; backpack(k, 3.42, -2.45, -0.5, hex("#8a6a4a")); R.solids.push([2.5, -2.65, 3.65, -2.25]);
    // ---- the wall to the right: the lifts in a field of pale stone, then a painting over the sofa
    yield; R.wall("right", () => {
      const A = 3.55, B = 9.45, T = 3.35; k.box("marble", (A + B) / 2, 0, 0.012, B - A, T, 0.024, { tint: hex("#e4d8c4"), lm: 12, skip: "bn" }); for (const x of [A, B]) k.box("oak", x, 0, 0.03, 0.07, T + 0.06, 0.06, { tint: OAK, lm: 6, bevel: 0.006, skip: "bn", rot: true }); k.box("oak", (A + B) / 2, T, 0.05, B - A + 0.07, 0.07, 0.1, { tint: OAK, lm: 8, bevel: 0.006, skip: "n" }); k.box("glow", (A + B) / 2, T - 0.012, 0.075, B - A - 0.2, 0.01, 0.016, { tint: [5, 3.8, 2.4], lm: 0.4, skip: "", noCast: true }); for (const x of [4.4, 5.6, 7.4, 8.6]) R.lamp([x, T - 0.06, 0.2], 4, [1, 0.8, 0.56]);
      const led = (t: string) => R.pic(0.22, 0.073, (g, a, b) => { g.fillStyle = "#0e0e10"; g.fillRect(0, 0, a, b); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `bold ${b * 0.94}px 'Colibri Tall', 'Arial Narrow', sans-serif`; g.fillText(t, a / 2, b * 0.55); }, 700, "led" + t); k.at(0, 0, 0.024, 0, () => { lift(R, 5, led("1 · PB"), { frame: STONE, tint: [0.60, 0.61, 0.62] }); lift(R, 8, led("3"), { frame: STONE, tint: [0.60, 0.61, 0.62], button: -1 }); sheetSign(R, 6.5, 3.0, 1.5, 0.27, sign("Elevators"), "#f3ead8", "#23394a", { rim: BRASS, px: 460, space: 0.06 }); vase(k, 6.5, 0, 0.32, 0.72, SEA, 0, "gloss"); plumes(k, 6.5, 0.7, 0.32, 0.85, 15, hex("#dcc59a"), 8, { spread: 0.36 }); });
      framed(k, 12.6, 2.35, 3.3, 1.75, R.pic(3.3, 1.75, evening, 300), OAK, { mount: 0.0, f: 0.035 }); sconce(k, 10.35, 2.2, lamp, { tint: STONE }); sconce(k, 14.85, 2.2, lamp, { tint: STONE }); socket(k, 9.95, 0.35);
    }); R.solids.push([10.55, -1.8, 11, -1.2]);
    // ---- the lounge by the pool
    yield; rug(k, -5.5, 3.0, 5, 4, { mat: "yute", ground: hex("#d2b68c"), border: hex("#2f5a70"), line: hex("#8a6a42"), stripes: [[0.08, hex("#a5855a")], [0.12, hex("#3f7488")], [0.88, hex("#3f7488")], [0.92, hex("#a5855a")]] }); yield; caneSofa(k, -7, 2, P / 2, 2.0, { wood: OAK, linen: LINEN, pillows: [SEA, CLAY, SAND] }); for (const [x, c] of [[-4.6, SEA], [-3.4, CLAY]] as [number, RGB][]) rattanChair(k, x, 4.75, P + (x + 4) * 0.12, { linen: LINEN, pillow: c }); yield; drumTable(k, -5, 2.4, 0.62, 0.38, { mat: "boards", tint: OAK, foot: "oak" });
    yield; cup(k, -5.32, 0.38, 2.2, STONE, { fill: COFFEE, turn: 1 }); yield; cup(k, -5.1, 0.38, 2.72, STONE, { fill: COFFEE, turn: 3 });
    // The drinks tray now stands where the books and posy used to be. Keep their light map slots.
    putAway(k, () => { for (let i = 0; i < 2; i++) k.at(-4.72, 0.381 + i * 0.022, 2.24, 0.3 + i * 0.4, () => { k.box("linen", 0, 0, 0, 0.24 - i * 0.03, 0.02, 0.3 - i * 0.05, { tint: i ? CLAY : SEA, lm: 5, skip: "" }); }); posy(k, -4.72, 0.424, 2.24, STONE, hex("#f0c98a"), 9, 1.2); });
    // (the long table under the arches to the pool, for whoever has work to do)
    yield; table(k, -10.15, 4.9, P / 2, 2.7, 0.66, OAK, { h: 0.75, legs: OAK }); for (const [z, i] of [[4.35, 0], [5.5, 1]]) caneChair(k, -9.05 - i * 0.12, z, -P / 2 + 0.06 - i * 0.16, { wood: OAK, pad: i ? SAGE : SAND }); yield; laptop(k, -9.98, 0.75, 4.35, P / 2, {}); yield; cup(k, -9.98, 0.75, 4.78, STONE, { fill: COFFEE, turn: 2 }); yield; book(k, labels("book")[2], -10.2, 0.75, 5.35, 0.03, 0.21, 0.15); k.box("paper", -10.05, 0.75, 5.62, 0.2, 0.012, 0.28, { tint: DEEP, lm: 5, skip: "b" }); yield; glass(k, -9.98, 0.75, 5.95, 0.034, 0.12, hex("#c63d4f")); yield; pot(k, -10.3, 3.8, 0.07, 0.12, CLAY, { y: 0.75 }); yield; aloe(k, -10.3, 0.86, 3.8, 0.2, 5); R.solids.push([-10.6, 3.5, -9.75, 6.3], [-9.4, 4.05, -8.75, 4.65], [-9.5, 5.2, -8.85, 5.8]);
    // (a second seat under the arches, and a table for a game of dominoes)
    yield; caneSofa(k, -10.2, -0.9, P / 2, 2.0, { wood: OAK, linen: LINEN, pillows: [SAGE, SEA, CLAY] }); yield; drumTable(k, -9.0, -0.9, 0.42, 0.4, { tint: STONE }); yield; glass(k, -9.1, 0.4, -0.7, 0.034, 0.12, hex("#e9b64a")); yield; pot(k, -8.86, -1.05, 0.07, 0.11, CLAY, { y: 0.4 }); yield; aloe(k, -8.86, 0.5, -1.05, 0.17, 8); R.solids.push([-10.7, -1.95, -9.7, 0.15], [-9.45, -1.35, -8.55, -0.45]);
    yield; cafeTable(k, 4.1, 5.6, 0.46, { top: "boards", tint: OAK, h: 0.75, iron: BRONZE }); for (const [x, r, c] of [[3.24, P / 2, SAND], [4.96, -P / 2, SAGE]] as [number, number, RGB][]) caneChair(k, x, 5.6, r + 0.05, { wood: OAK, pad: c }); yield; dominoes(R, 4.1, 0.75, 5.6); yield; glass(k, 4.02, 0.75, 5.9, 0.034, 0.12, hex("#c63d4f")); R.solids.push([3.7, 5.2, 4.5, 6.0], [2.98, 5.3, 3.5, 5.9], [4.7, 5.3, 5.22, 5.9]);
    // ---- the corner by the lifts
    yield; rug(k, 7.8, 3.2, 4.4, 3.6, { ground: hex("#c98a6c"), border: hex("#e6d9c0"), line: hex("#8a4a34") }); yield; caneSofa(k, 7.2, 4.6, P, 2.2, { wood: OAK, linen: LINEN, pillows: [SAGE, SEA, SAND] }); yield; caneSofa(k, 9.4, 2.4, -P / 2, 2.2, { wood: OAK, linen: LINEN, pillows: [CLAY, STONE, SEA] }); yield; drumTable(k, 7.4, 2.6, 0.6, 0.38, { tint: STONE }); yield; putAway(k, () => cup(k, 7.62, 0.38, 2.78, SAGE, { fill: COFFEE, turn: 0.4 })); /* the straw hat */ yield; glass(k, 7.7, 0.38, 2.34, 0.034, 0.12, hex("#c63d4f")); yield; vase(k, 7.2, 0.38, 2.5, 0.2, CLAY, 1); yield; plumes(k, 7.2, 0.57, 2.5, 0.34, 7, hex("#c9a56a"), 5); yield; floorLamp(k, 9.55, 4.35, lamp, { power: 9 }); for (const a of [0.4, 2.5, 4.6]) k.tube("brass", [[9.55, 1.42, 4.35], [9.55 + Math.cos(a) * 0.155, 1.57, 4.35 + Math.sin(a) * 0.155]], 0.0025, 4, { tint: BRASS, lm: 1 }); R.solids.push([9.35, 4.15, 9.75, 4.55]);
    // ---- the porter's cart
    yield; luggageCart(k, 5.1, -3.1, 0.28, (y) => { suitcase(k, -0.27, -0.06, 0.1, hex("#2f4a5e"), { h: 0.68, y }); suitcase(k, 0.24, 0.08, P / 2 - 0.1, hex("#8a5a34"), { h: 0.44, w: 0.5, d: 0.2, old: true, y }); suitcase(k, 0.22, -0.16, 0.05, CLAY, { h: 0.52, w: 0.36, d: 0.2, y }); k.at(0.24, y + 0.44, 0.08, 0.3, () => { k.lathe("tule", 0, 0.002, 0, [[0.17, 0], [0.165, 0.008], [0.09, 0.012], [0.085, 0.08], [0.05, 0.1], [0, 0.102]], 24, { tint: [1.05, 0.97, 0.82], lm: 9, rot: true }); k.lathe("linen", 0, 0.013, 0, [[0.0915, 0], [0.089, 0.022]], 22, { tint: DEEP, lm: 4 }); }); }, { carpet: SEA });
    // ---- by the arches to the sea: the hammock, a telescope, two chairs
    yield; hammock(k, [-10.98, 2.35, -4.3], [-8.2, 2.35, -7.98], { plates: [P / 2, 0], sag: 1.3, w: 1.25, tints: [hex("#efe4cf"), hex("#6f9fae"), hex("#efe4cf"), hex("#d9b98a"), hex("#efe4cf"), hex("#6f9fae"), hex("#efe4cf")] }); yield; telescope(k, -6.75, -7.0, P + 0.25); R.solids.push([-7.1, -7.4, -6.4, -6.65]);
    yield; rattanChair(k, 5.7, -6.45, 0.55, { linen: LINEN, pillow: SEA }); yield; rattanChair(k, 7.95, -6.45, -0.55, { linen: LINEN, pillow: SAND }); yield; drumTable(k, 6.85, -6.1, 0.34, 0.42, { mat: "boards", tint: OAK, foot: "oak" }); yield; cup(k, 6.76, 0.42, -6.02, STONE, { fill: COFFEE, turn: 2 }); k.box("paper", 6.98, 0.42, -6.2, 0.19, 0.012, 0.26, { tint: SAND, lm: 5, skip: "b" }); R.solids.push([5.25, -6.9, 6.15, -6.0], [7.5, -6.9, 8.4, -6.0], [6.5, -6.45, 7.2, -5.75]);
    // ---- by the door: cold hibiscus water for whoever arrives, and what one can see around here
    yield; R.wall("front", () => {
      const T = 0.86; for (const x of [7.8, 14.2]) { k.box("oak", x, T - 0.045, 0.24, 1.5, 0.045, 0.42, { tint: OAK, lm: 14, bevel: 0.006, skip: "" }); k.box("oak", x, 0.22, 0.24, 1.36, 0.03, 0.36, { tint: OAK, lm: 8, bevel: 0.004, skip: "" }); for (const s of [-1, 1]) for (const z of [0.07, 0.41]) k.box("oak", x + s * 0.68, 0, z, 0.045, T - 0.045, 0.045, { tint: OAK, lm: 4, skip: "tb" }); }
      vitrolero(k, 7.5, T, 0.24, hex("#a3122c"), { s: 1.15 }); vitrolero(k, 7.84, T, 0.22, hex("#e9dfb8"), { fruit: hex("#8fae4a"), s: 1.15 }); for (let i = 0; i < 8; i++) glass(k, 8.1 + (i % 4) * 0.082, T, 0.18 + Math.floor(i / 4) * 0.09, 0.034, 0.12); for (let i = 0; i < 5; i++) k.box("linen", 7.45, 0.25 + i * 0.045, 0.24, 0.42, 0.045, 0.28, { tint: [WHITE, LINEN, SAND, WHITE, hex("#8fb0b8")][i], lm: 4, bevel: 0.016, skip: "" }); k.lathe("tule", 8.1, 0.25, 0.24, [[0, 0], [0.14, 0], [0.17, 0.1], [0.16, 0.22], [0.15, 0.22], [0.15, 0.03], [0, 0.03]], 22, { tint: [1, 0.95, 0.85], lm: 7, rot: true });
      const D = ["Cenotes", "Ruinas", "Arrecife", "Snorkel", "Bicicletas", "Pesca"].map((t, i) => R.pic(0.105, 0.21, tour(t, ["#2f8f94", "#c98a4a", "#2c6e8c", "#3fa0a5", "#7a8f5a", "#1d4f6c"][i], i), 620)); leaflets(k, 14.2, 1.35, 1.3, 3, 6, [...D, ...D.slice(2), ...D.slice(0, 2), ...D.slice(4), ...D.slice(0, 4)], { wood: OAK }); posy(k, 13.75, T, 0.24, CLAY, hex("#f7ead2"), 7, 1.6); papers(k, 14.3, T, 0.24, 0.1, 5, { w: 0.24, h: 0.34 }); vase(k, 14.4, 0.25, 0.24, 0.42, STONE, 1);
      sconce(k, 7.8, 2.3, lamp, { tint: STONE }); sheetSign(R, 7.8, 1.72, 0.9, 0.17, "Agua fresca de bienvenida", "#f3ead8", "#23394a", { px: 620, rim: BRASS });
    }); R.solids.push([2.4, 7.5, 4.0, 8], [-4.0, 7.5, -2.4, 8]);
    yield; R.wall("left", () => sheetSign(R, 6.3, 1.7, 0.46, 0.17, "Alberca", "#f3ead8", "#23394a", { px: 620, rim: BRASS })); R.wall("back", () => sheetSign(R, 5.0, 1.7, 0.42, 0.17, "Terraza", "#f3ead8", "#23394a", { px: 620, rim: BRASS }));
    yield; yield* lived(R);
    // ---- lamps, fans, plants
    yield; for (const [x, y, z, r, q] of [[-6.0, 2.6, 2.1, 0.62, 14], [-4.3, 3.05, 3.6, 0.46, 9], [7.0, 2.6, 3.0, 0.62, 14], [8.7, 3.05, 4.0, 0.46, 9]]) trap(R, x, y, z, { r, h: r * 2.2, power: q, n: 26 }); yield; fan(R, -5.2, -0.8, { blades: OAK }); yield; fan(R, 6.6, -0.8, { blades: OAK }); yield; fan(R, 0, 1.2, { blades: OAK });
    yield; for (const [x, z, r, t] of [[-10, -6.5, 0.32, CLAY], [10, 6.5, 0.32, STONE], [3.95, -5.6, 0.25, CLAY], [10, -6.5, 0.34, STONE], [-10.3, 7.2, 0.3, STONE], [-10.35, 1.7, 0.26, CLAY]] as [number, number, number, RGB][]) pot(k, x, z, r, r * 1.55, t); yield; within(k, IN, () => { palm(k, 10, 0.44, 6.5, 2.3, 2); palm(k, 10, 0.47, -6.5, 2.5, 4); fern(k, -10, 0.44, -6.5, 0.5, 6); fig(k, -10.3, 0.42, 7.2, 2.2, 3, { leaf: 0.27 }); monstera(k, -10.35, 0.36, 1.7, 1.45, 5); fern(k, 3.95, 0.35, -5.6, 0.62, 4); }); R.solids.push([-10.65, 6.85, -9.95, 7.55], [-10.7, 1.4, -10, 2.0], [3.6, -5.95, 4.3, -5.25]);
    R.detail = phone => curves(k, phone);
  },
};
