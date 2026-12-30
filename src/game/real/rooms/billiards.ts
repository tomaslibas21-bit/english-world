// Cantina La Buchaca (pool-hall): Don Memo's cantina, its billiard table in the middle under three green lamps. Teal tiles, warm lime, dark
// parota, a back bar full of bottles, dominoes along the wall, the jukebox, and the two machines by the door. The plan is the game's; the
// table is exactly as wide, long and high as the game's own (billiards/physics.ts), whose balls and cue lie on it.
import { FELT } from "../games/felt";
import { paintCabinetArt } from "../../arcade/art";
import { CABINETS, CABINET_Z, type Cabinet } from "../../arcade/cabinets";
import { HALF_LENGTH, HALF_WIDTH, POCKETS } from "../../billiards/physics";
import { FELT_Y } from "../../billiards/table";
import type { Spot } from "../folk";
import { MORE } from "../materials";
import { rng, type Kit, type V3 } from "../kit";
import { leafShape } from "./art";
import { candle, longneck } from "./eat";
import { banquette, basket, BRASS, framed, glass, IRON, napkins, ruralChair, socket, stool, WHITE, WOODS } from "./furniture";
import { lay, topOf } from "./mostrador";
import { curves, roundRing } from "./curves";
import { fresco, lime } from "./frescos";
import { onTop, roundShade } from "./years";
import { label, labels } from "./goods";
import { monstera, palm, snake, within } from "./greens";
import { fit, inner, painted, SCRIPT, SERIF, TALL } from "./letters";
import { ceiling, entrance, fan, floor, wall, windowIn } from "./parts";
import { fruit } from "./produce";
import { hex, mul, type Draw, type Hole, type RGB, type RoomSet, type RoomSpec } from "./set";
import { bin, broom, calendar, cardReader, cloth, crates as sodas, extinguisher, fuseBox, handCard, papers, register, rubberMat, sandMat, slatBlind, tipJar, wallFan } from "./details";
import { chalk, chips, gallery, hooks, mend } from "./house";
import { coldcase } from "./machines";
import { round, soft, turned } from "./shapes";
import { bunting } from "./shapes2";

/** lime paint that thirty years of evenings have turned the colour of tobacco */
const LIME = hex("#dcbf92"), TEAL = hex("#1f6e66"), WOOD = hex("#7a4a2a"), DARK = hex("#4a2b1b"), CLARET = hex("#8e2f2a"), CORAL = hex("#c8462f"), OCHRE = hex("#dba03c"), CREAM = hex("#f1e6cf"), BLACK = hex("#22201e"), GREEN = hex("#1d5b45");
type P2 = [number, number];
const H2 = Math.PI / 2;

// ---- what hangs on the walls, painted
const poster = (bg: string, ink: string, top: string, big: string, low: string, art: (g: CanvasRenderingContext2D, w: number, h: number) => void): Draw => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); art(g, w, h); g.strokeStyle = ink; g.lineWidth = w * 0.012; g.strokeRect(w * 0.045, w * 0.045, w * 0.91, h - w * 0.09); g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, top, w / 2, h * 0.1, w * 0.76, h * 0.055, SERIF, "700"); fit(g, big, w / 2, h * 0.77, w * 0.82, h * 0.14, TALL); fit(g, low, w / 2, h * 0.895, w * 0.76, h * 0.05, SERIF, "600"); };
const ball = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, n: string) => { const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); q.addColorStop(0, "#ffffff"); q.addColorStop(0.18, c); q.addColorStop(1, c); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = "rgba(20,10,0,.18)"; g.beginPath(); g.arc(x, y, r, 0.2, 2.5); g.arc(x - r * 0.2, y - r * 0.25, r * 0.98, 2.3, 0.4, true); g.fill(); g.fillStyle = "#fbf5e4"; g.beginPath(); g.arc(x, y, r * 0.42, 0, 7); g.fill(); g.fillStyle = "#22201e"; g.font = `800 ${r * 0.5}px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, x, y + r * 0.03); };
const TOURNEY = poster("#e9d3a0", "#5a1f1b", "GRAN TORNEO", "BILLAR", "todos los jueves · 8 de la noche", (g, w, h) => { g.save(); g.translate(w / 2, h * 0.42); for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); g.fillStyle = i % 2 ? "#d98a3a" : "#e9d3a0"; g.beginPath(); g.moveTo(0, 0); g.lineTo(-w * 0.06, -h * 0.29); g.lineTo(w * 0.06, -h * 0.29); g.fill(); } g.restore(); ball(g, w * 0.33, h * 0.46, w * 0.15, "#c8462f", "3"); ball(g, w * 0.67, h * 0.46, w * 0.15, "#1f6e66", "6"); ball(g, w * 0.5, h * 0.32, w * 0.16, "#22201e", "8"); });
const DANCE = poster("#1f5d5a", "#f3dfb4", "SÁBADO DE BAILE", "DANZÓN", "con la Orquesta del Muelle", (g, w, h) => { g.fillStyle = "#dba03c"; g.beginPath(); g.arc(w * 0.5, h * 0.4, w * 0.3, 0, 7); g.fill(); g.strokeStyle = "#8e2f2a"; g.lineCap = "round"; g.lineWidth = w * 0.035; g.beginPath(); g.moveTo(w * 0.24, h * 0.44); g.lineTo(w * 0.66, h * 0.36); g.stroke(); g.fillStyle = "#c8462f"; g.beginPath(); g.moveTo(w * 0.62, h * 0.355); g.quadraticCurveTo(w * 0.74, h * 0.34, w * 0.82, h * 0.27); g.lineTo(w * 0.86, h * 0.42); g.quadraticCurveTo(w * 0.75, h * 0.375, w * 0.63, h * 0.385); g.fill(); g.lineWidth = w * 0.022; g.beginPath(); g.ellipse(w * 0.45, h * 0.415, w * 0.11, h * 0.045, -0.2, 0, 7); g.stroke(); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(w * (0.4 + i * 0.05), h * 0.4); g.lineTo(w * (0.39 + i * 0.05), h * 0.35); g.stroke(); } });
const BONES = poster("#b14330", "#fff2cc", "TARDES DE", "DOMINÓ", "parejas · los domingos", (g, w, h) => {
  g.save(); g.translate(w * 0.53, h * 0.415); g.rotate(-0.41);
  for (const [x, y, a, b] of [[-0.18, 0, 5, 5], [0.12, -0.02, 4, 3]]) {
    g.save(); g.translate(x * w, y * h); g.fillStyle = "#642d29"; g.fillRect(-w * 0.105, -w * 0.225, w * 0.245, w * 0.495);
    g.fillStyle = "#f4e3b4"; g.fillRect(-w * 0.12, -w * 0.24, w * 0.24, w * 0.48);
    g.fillStyle = "#183733"; g.fillRect(-w * 0.1, 0, w * 0.2, w * 0.008);
    for (const [i, n] of [a, b].entries()) for (const [u, v] of [[-1, -1], [1, 1], [0, 0], [1, -1], [-1, 1]].filter(([u]) => u || n % 2).slice(0, n)) {
      g.beginPath(); g.arc(u * w * 0.062, (v * 0.062 + (i ? 0.12 : -0.12)) * w, w * 0.026, 0, 7); g.fill();
    }
    g.restore();
  }
  g.restore();
});
const PORT = poster("#f8dda1", "#172f48", "PUERTO COLIBRÍ", "REGATA", "salida en el muelle", (g, w, h) => {
  g.fillStyle = "#eb6c3e"; g.beginPath(); g.arc(w * 0.65, h * 0.34, w * 0.19, 0, 7); g.fill();
  for (const [i, c] of ["#368e92", "#1a5969", "#16344e"].entries()) {
    g.fillStyle = c; g.beginPath(); g.moveTo(0.06 * w, h * 0.65);
    for (let j = 0; j <= 18; j++) g.lineTo(w * (0.06 + 0.88 * j / 18), h * (0.46 + 0.056 * i + 0.019 * Math.sin(j * 0.72 + i)));
    g.lineTo(w * 0.94, h * 0.65); g.fill();
  }
  g.fillStyle = "#fff7e2"; g.beginPath(); g.moveTo(w * 0.47, h * 0.16); g.lineTo(w * 0.455, h * 0.51); g.lineTo(w * 0.19, h * 0.51); g.fill();
  g.fillStyle = "#bc392a"; g.beginPath(); g.moveTo(w * 0.49, h * 0.23); g.lineTo(w * 0.74, h * 0.51); g.lineTo(w * 0.49, h * 0.51); g.fill();
});
const AGAVE = poster("#f0dfc0", "#1f4f44", "DE LA CASA", "MEZCAL", "derecho y con naranja", (g, w, h) => { g.fillStyle = "#c8462f"; g.beginPath(); g.arc(w * 0.5, h * 0.36, w * 0.24, 0, 7); g.fill(); g.fillStyle = "#d9a05a"; g.fillRect(w * 0.06, h * 0.56, w * 0.88, h * 0.09); for (let i = -6; i <= 6; i++) leafShape(g, w * 0.5, h * 0.6, h * (0.34 - Math.abs(i) * 0.012), -Math.PI / 2 + i * 0.235, 0.085, i % 2 ? "#2f7a68" : "#4d9a80", "rgba(255,255,255,.4)"); });
const DART: Draw = (g, w) => { const c = w / 2; g.fillStyle = "#26221f"; g.fillRect(0, 0, w, w); const N = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]; for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + (i - 0.5) * 0.31416, b = a + 0.31416; for (const [r, q] of [[0.375, i % 2 ? "#2c7a52" : "#b7352c"], [0.352, i % 2 ? "#efe2c2" : "#1f1c1a"], [0.236, i % 2 ? "#2c7a52" : "#b7352c"], [0.214, i % 2 ? "#efe2c2" : "#1f1c1a"]] as [number, string][]) { g.fillStyle = q; g.beginPath(); g.moveTo(c, c); g.arc(c, c, r * w, a, b); g.fill(); } g.strokeStyle = "rgba(200,200,200,.7)"; g.lineWidth = w * 0.002; g.beginPath(); g.moveTo(c + Math.cos(a) * w * 0.035, c + Math.sin(a) * w * 0.035); g.lineTo(c + Math.cos(a) * w * 0.378, c + Math.sin(a) * w * 0.378); g.stroke(); g.fillStyle = "#e9e2d2"; g.font = `700 ${w * 0.052}px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(N[i]), c + Math.cos(a + 0.157) * w * 0.43, c + Math.sin(a + 0.157) * w * 0.43); } for (const [r, q] of [[0.036, "#2c7a52"], [0.016, "#b7352c"]] as [number, string][]) { g.fillStyle = q; g.beginPath(); g.arc(c, c, r * w, 0, 7); g.fill(); } };
const print = (id: Cabinet): Draw => (g, w, h) => { const [a, b] = id === "road" ? [72, 205] : [90, 207]; g.save(); g.scale(w / (b - a), h / 134); g.translate(-a, -1); paintCabinetArt(g, id); g.restore(); };
const marquee = (id: Cabinet): Draw => (g, w, h) => { const road = id === "road", q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, road ? "#ffe9a1" : "#d6ffe5"); q.addColorStop(1, road ? "#f6ac62" : "#82d9be"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = road ? "#a74535" : "#267879"; g.lineWidth = h * 0.03; g.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86); g.fillStyle = road ? "#692f27" : "#124744"; g.textAlign = "center"; g.textBaseline = "middle"; const L = road ? ["Carretera", "del Desierto"] : [CABINETS[id].title]; L.forEach((t, i) => fit(g, t, w / 2, h * (road ? 0.31 + i * 0.4 : 0.53), w * 0.72, h * (road ? 0.42 : 0.62), "Georgia, serif", "italic bold")); for (const x of [0.075, 0.925]) { g.save(); g.translate(w * x, h / 2); g.rotate(Math.PI / 4); g.fillRect(-h * 0.07, -h * 0.07, h * 0.14, h * 0.14); g.restore(); } };

export const billiards: RoomSpec = {
  id: "pool-hall", face: "s", h: 5.35, size: 1536, day: 3.4, polish: 0.48, palettes: { pasta: [hex("#84493c"), hex("#a98352"), hex("#536a5b"), hex("#bdae92")] }, views: { front: 24, left: 14, right: 14 }, park: { left: 7 },
  *build(R) {
    const { k } = R;
    yield; const inn = entrance(R, { w: 2.2, h: 2.6, frame: DARK, leaf: TEAL, mat: CLARET }), front: Hole[] = [{ x: 1.15, y: 0.85, w: 2.1, h: 2.5 }, { x: 7.75, y: 0.85, w: 2.1, h: 2.5 }], left: Hole[] = [{ x: 2.7, y: 1.5, w: 1.5, h: 2.0 }, { x: 5.8, y: 1.5, w: 1.5, h: 2.0 }], right: Hole[] = [{ x: 2.2, y: 3.55, w: 1.9, h: 1.0 }, { x: 6.5, y: 3.55, w: 1.9, h: 1.0 }], L = { tint: LIME, lm: 14, dado: { h: 1.32, tint: TEAL, mat: "zellige", lm: 14, rail: WOOD }, skirt: { h: 0.14, tint: DARK }, crown: WOOD };
    yield; wall(R, "back", [], L); yield; wall(R, "front", [inn, ...front], L); yield; wall(R, "left", left, L); yield; wall(R, "right", right, L); for (const [s, H] of [["front", front], ["left", left], ["right", right]] as const) for (const q of H) windowIn(R, s, q, { frame: WOOD, panes: [q.w > 2 ? 3 : 2, q.h > 1.5 ? 3 : 2], sill: 0.09, sillTint: WOOD });
    yield; floor(R, "barro", { tint: [0.60, 0.47, 0.42] }); k.rect("pasta", [-2.3, 0.004, 2.55], [4.6, 0, 0], [0, 0, -5.1], { lm: 24, noCast: true, uvs: [0, 0, 6.8, 0, 0, 7.6, 6.8, 7.6] }); /* (tiles of 13.5 cm: 34 by 38 of them) */ for (const [x, z, a, b] of [[0, 2.57, 4.72, 0.05], [0, -2.57, 4.72, 0.05], [-2.33, 0, 0.05, 5.1], [2.33, 0, 0.05, 5.1]]) k.box("brass", x, 0.003, z, a, 0.003, b, { tint: [0.75, 0.56, 0.32], lm: 6, noCast: true });
    yield; ceiling(R, { mat: "boards", tint: hex("#5c3516"), lm: 10, beams: { gap: 1.1, w: 0.14, h: 0.2, tint: hex("#4a240f") } });
    // ---- slats half down in the windows: the afternoon comes in as stripes
    yield; for (const [s, H, u] of [["front", front, 0.42], ["left", left, 0.3]] as const) for (const [i, q] of H.entries()) R.wall(s, () => slatBlind(k, q.x + q.w / 2, q.y + q.h - 0.02, q.w - 0.06, q.h - 0.06, { tint: hex("#9a6b42"), z: -0.09, tilt: 0.5, up: u + i * 0.13 }));
    yield; yield* used(R);
    yield; yield* table(R); yield; yield* bar(R); yield; yield* cueWall(R); yield; yield* lounge(R); yield; yield* jukebox(R); yield; yield* machines(R); yield; yield* corner(R);
    // ---- paper flags, only where nobody needs to look through them at the table
    yield; for (const [z, y, f] of [[-3.3, 4.55, 0], [0.55, 4.75, 3], [3.6, 4.55, 5]]) bunting(R, [-5.47, y, z], [5.47, y, z], 0.42, 24, f);
    yield; fan(R, 2.7, -1.9, { drop: 1.0, blades: WOOD });
    yield; within(k, [-5.5, -5, 5.5, 5], () => { for (const [x, z, t] of [[5.12, 4.55, CREAM], [-0.35, -4.55, hex("#b9714a")]] as [number, number, RGB][]) { k.lathe("clay", x, 0, z, [[0.2, 0], [0.29, 0.05], [0.34, 0.26], [0.29, 0.44], [0.31, 0.48], [0.27, 0.47], [0.25, 0.42]], 26, { tint: t, lm: 10 }); round(k, "soil", x, 0.4, z, 0.25, 0.02, { lm: 6 }); R.solids.push([x - 0.3, z - 0.3, x + 0.3, z + 0.3]); } palm(k, 5.12, 0.41, 4.55, 2.0, 4); monstera(k, -0.35, 0.41, -4.55, 1.5, 6); });
  },
  people: folk(),
};

/** What thirty years have left, and what Don Memo needs every evening. */
function* used(R: RoomSet): Generator<void, void> {
  const { k } = R, T = 1.08, UNDER = hex("#efe0bf");
  // behind the bar: a mat, a cold cabinet that hums, crates; on it the till, a cloth, coins for the machines
  yield; rubberMat(k, -2.9, -4.78, 3.2, 0.26); register(R, -4.52, T, -3.98, Math.PI - 0.1, { tint: [0.5, 0.42, 0.3], lines: ["Barra", "3 × Cerveza|135", "1 × Mezcal|90", "2 × Botana|60"] }); tipJar(R, -3.32, T, -4.36, "Para la rocola"); cloth(k, -2.7, T, -4.32, 0.5, hex("#b9c2b0")); cardReader(k, -2.05, T, -4.3, 0.2);
  yield; coldcase(k, 2.55, -4.66, 0, 0.72, 1.72, { tint: hex("#7d2a24") }); R.solids.push([2.15, -5, 2.95, -4.3]); sodas(k, 1.72, -4.74, 0.05, hex("#b3261c"), 2, { full: true, glass: [0.1, 0.02, 0.01] }); R.solids.push([1.45, -5, 1.98, -4.5]);
  // the back wall: last Thursday's scores in chalk, a calendar from the tortilla shop, papers
  yield; R.wall("back", () => { const w = 0.98, h = 0.74, x = 5.3, y = 2.18; k.box("oak", x, y - h / 2 - 0.03, 0.016, w + 0.07, h + 0.07, 0.03, { tint: DARK, lm: 5, bevel: 0.006, skip: "n" }); k.rect("pic", [x - w / 2, y - h / 2, 0.0318], [w, 0, 0], [0, h, 0], { lm: 12, noCast: true, pic: R.pic(w, h, chalk("Torneo del jueves", ["Beto 5 · Ramiro 3", "Toña 5 · Chucho 4", "Final: Beto y Toña", "Premio: $1,500"]), 480) }); for (const u of [-0.3, 0.12]) k.box("lacquer", x + u, y - h / 2 - 0.018, 0.04, 0.06, 0.012, 0.014, { tint: [WHITE, CORAL][u < 0 ? 0 : 1], lm: 0.5 }); k.box("oak", x, y - h / 2 - 0.03, 0.045, w, 0.012, 0.05, { tint: DARK, lm: 2 }); chips(k, 4.6, 10.7, 1.42, 14, UNDER, 4, 0.12); for (let i = 0; i < 9; i++) k.box("steel", 4.75 + i * 0.66 + (i % 3) * 0.11, 2.95 + (i % 4) * 0.13, 0.0, 0.006, 0.006, 0.012, { tint: IRON, lm: 0.4, noCast: true }); });
  // the left wall: who has played here since 1974
  yield; R.wall("left", () => { gallery(R, 7.92, 2.3, [[-0.32, 0.18, 0.3, 0.22, 5], [0.05, 0.16, 0.22, 0.3, 1], [0.36, 0.1, 0.26, 0.34, 3], [-0.3, -0.12, 0.24, 0.3, 0], [0.04, -0.17, 0.3, 0.22, 7], [0.4, -0.24, 0.2, 0.15, 8]], 4); hooks(k, 9.35, 1.95, 4, { wood: DARK, apron: hex("#2f4a44") }); calendar(R, 4.45, 2.2, { from: "Cervecería del Puerto" }); wallFan(k, 5.0, 3.55, { tint: hex("#8f8a7c") }); chips(k, 0.3, 9.6, 1.42, 16, UNDER, 7, 0.1); });
  // the right wall: holes round the dartboard, chalk hands by the cues, the house's rules
  yield; R.wall("right", () => { const q = rng(23); for (let i = 0; i < 34; i++) { const a = q() * 6.28, d = 0.35 + q() * q() * 0.3, x = 5.02 + Math.cos(a) * d, y = 1.73 + Math.sin(a) * d * 0.9; if (y < 1.4) continue; k.box("rubber", x, y, 0.0004, 0.005, 0.005, 0.0012, { tint: [0.05, 0.035, 0.02], lm: 0.3, noCast: true }); if (i % 4 === 0) mend(k, x + 0.01, y, 0.022 + q() * 0.02, 0.02 + q() * 0.02, UNDER, i + 3); } for (const [x, y] of [[2.35, 1.75], [2.28, 1.95], [2.4, 2.12]]) mend(k, x, y, 0.12, 0.1, hex("#a9c0cc"), Math.round(y * 30), { raise: 0.001 }); handCard(R, 3.95, 2.35, 0.004, "No sentarse\nen la mesa", { w: 0.2, h: 0.15, hang: true }); papers(R, 1.05, 1.95, 3, 9, { notes: ["Se busca\npareja para\ndominó", "Clases de\nbillar\n$80 hora", "Tacos perdidos:\npreguntar"] }); fuseBox(k, 0.4, 1.75, { top: 3.3 }); chips(k, 0.3, 9.4, 1.42, 16, UNDER, 9, 0.1); extinguisher(R, 6.62, { y: 0.62 }); });
  yield; R.wall("front", () => { broom(k, 0.62, { pan: true }); }); sandMat(k, 0, 4.4, 1.8, 0.7, hex("#5b3f28")); bin(R, 5.15, 0.9, -Math.PI / 2, "swing", hex("#4a4238")); R.solids.push([4.9, 0.65, 5.45, 1.15]);
  // rings that glasses have left on the marble, and one on the bar
  yield; for (const [x, z, y] of [[-4.55, -1.6, 0.7462], [-4.3, -1.9, 0.7462], [-4.35, 1.62, 0.7462], [-4.52, 1.95, 0.7462], [-3.35, -3.9, T + 0.0005], [-2.42, -3.84, T + 0.0005]]) k.grid("lacquer", [0.0, 0.0022].map((d) => Array.from({ length: 23 }, (_, i): V3 => { const a = (i / 22) * 5.2 + x; return [x + Math.cos(a) * (0.034 + d), y, z + Math.sin(a) * (0.034 + d)]; })), { tint: hex("#8a7356"), lm: 0.6, noCast: true, pc: true });
}

/** The table's cloth: wool, brushed towards the far end, darker where the nap lies the other way; paler tracks where the balls run and at the spot of the triangle, a little chalk. */
MORE.felt = { surf: "plain", special: "in", rough: 1.7, env: 0.14, more: { key: "felt:", edit: (sh) => { sh.uniforms.uFelt = FELT; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uFelt;"); }, alb: `{ vec2 p = vW.xz; float n = .65 * mn(p * vec2(17., 4.)) + .35 * mn(p * vec2(219., 91.)), r = length(p * vec2(1.62, 1.)), pool = 1. - smoothstep(.18, 1.02, r); alb *= (.42 + .62 * n) * (1. + .85 * uFelt + 1.24 * pool); alb += uFelt * vec3(.016, .019, .016) / max(vColor.rgb, vec3(.012)); float ck = smoothstep(.59, .93, mn(p * 43.)) * (1. - smoothstep(.02, .34, length(p - vec2(.15, .55)))); float wear = 1. - smoothstep(.004, .036, min(length(p - vec2(0., -.495)), abs(abs(p.x) - .465))); alb += vec3(.13, .28, .52) * ck + .18 * wear; /* (seen flat, the fluff on the cloth catches the light: paler and warmer, its threads show) */ vec3 ev = cameraPosition - vW; float ed = length(ev), fl = 1. - abs(ev.y) / ed, tw = mn(p * vec2(510., 152.)); alb *= mix(vec3(1.), vec3(1.55, 1.16, 1.02) * (1. + .55 * fl * fl), smoothstep(.25, .75, fl)); /* (nearly level with it, as at the shot, wool shows a pale bloom: measured on the photograph) */ alb = alb * mix(1., 1.1, uFelt * smoothstep(.45, .80, fl)) + uFelt * vec3(.040, .046, .036) * smoothstep(.45, .85, fl) / max(vColor.rgb, vec3(.012)); alb *= 1. + (tw - .5) * .62 * (1. - smoothstep(.8, 3.2, ed)); }` } };
/** The table: cloth with six real pockets, cushions, rails of parota with its diamonds, turned legs, and the lamp above it. */
function* table(R: RoomSet): Generator<void, void> {
  const k = R.k, Y = FELT_Y, A = HALF_WIDTH, B = HALF_LENGTH, OX = A + 0.115, OZ = B + 0.115, r = 0.066, C = { tint: hex("#175239"), lm: 26 }, arc = (cx: number, cz: number, rad: number, a0: number, a1: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]; }), H = Math.PI / 2;
  yield; const felt: P2[] = [...arc(A, B, r, H * 3, H * 2, 12), ...arc(-A, B, r, H * 4, H * 3, 12), ...arc(-A, 0, r, H, -H, 18), ...arc(-A, -B, r, H, 0, 12), ...arc(A, -B, r, H * 2, H, 12), ...arc(A, 0, r, H * 3, H, 18)]; k.poly("felt", [0, Y, 0], [1, 0, 0], [0, 0, -1], felt, [], { ...C, noCast: true });
  yield; for (const s of [-1, 1]) { k.box("felt", 0, Y - 0.02, s * (B + 0.012), A * 2 - 0.13, 0.0195, 0.026, { ...C, lm: 3, noCast: true }); for (const t of [-1, 1]) k.box("felt", s * (A + 0.012), Y - 0.02, (t * B) / 2, 0.026, 0.0195, B - 0.135, { ...C, lm: 3, noCast: true }); }
  // cushions: from the nose up and back to the rail; at each pocket the nose turns outwards in a small curve and runs on as the pocket's jaw
  yield; const sec: P2[] = [[0.012, 0], [0.002, 0.018], [0, 0.026], [0.003, 0.036], [0.018, 0.0425], [0.042, 0.0445]], cushion = (cx: number, cz: number, ox: number, oz: number, half: number, e0: number, e1: number, a0: number, a1: number) => { const rx = -oz, rz = ox, W = (l: number, o: number, h: number): V3 => [cx + ox * o + rx * l, Y + h, cz + oz * o + rz * l]; k.grid("felt", sec.map(([o, h]) => [W(-(half - e0 - 0.016), o, h), W(half - e1 - 0.016, o, h)]), { ...C, lm: 14 });
    for (const s of [-1, 1]) { const e = s < 0 ? e0 : e1, turn = s < 0 ? a0 : a1, l0 = half - e - 0.016, r1 = 0.02, path: [number, number, number][] = []; for (let i = 0; i <= 5; i++) { const a = (turn * i) / 5; path.push([l0 + Math.sin(a) * r1, (1 - Math.cos(a)) * r1, a]); } const [pl, po] = path[5], run = Math.max(0.004, (0.052 - po) / Math.sin(turn)); for (const q of [0.5, 1]) path.push([pl + Math.cos(turn) * run * q, po + Math.sin(turn) * run * q, turn]);
      // (what lies behind the nose turns with it, thinner the further it goes, so that it stays under the rail)
      const rows = sec.map(([o, h]) => path.map(([l, u, a], i): V3 => { const t = Math.min(1, i / 5), d = o * (1 - 0.72 * t); return W(s * (l - Math.sin(a) * d), u + Math.cos(a) * d, h); })); rows.push(path.map(([l, u, a], i): V3 => { const t = Math.min(1, i / 5), d = 0.042 * (1 - 0.72 * t); return W(s * (l - Math.sin(a) * d), Math.max(0.047, u + Math.cos(a) * d + 0.002), 0.0449); })); k.grid("felt", rows, { ...C, lm: 12, flip: s < 0 }); } };
  // (the corners' jaws open at 38 degrees, the side pockets' at 60, their mouths 11.7 and 12.3 cm wide)
  yield; for (const s of [-1, 1]) { cushion(0, s * B, 0, s, A, 0.083, 0.083, 0.68, 0.68); for (const t of [-1, 1]) { const side = t * s > 0, a = 0.062, b = 0.083; cushion(s * A, (t * B) / 2, s, 0, B / 2, side ? a : b, side ? b : a, side ? 1.05 : 0.68, side ? 0.68 : 1.05); } }
  // the rail: one ring of wood, its inner edge running round the pockets
  yield; const q = 0.07, d = Math.sqrt(q * q - 0.0016), t = Math.atan2(d, 0.04), ring: P2[] = [...arc(A, 0, q, -t, t, 6), ...arc(A, B, q, -t, H + t, 12), ...arc(-A, B, q, H - t, Math.PI + t, 12), ...arc(-A, 0, q, Math.PI - t, Math.PI + t, 6), ...arc(-A, -B, q, Math.PI - t, Math.PI * 1.5 + t, 12), ...arc(A, -B, q, -H - t, t, 12)];
  // (its corners are round, and so is the edge all along: a hand slides over it)
  yield; const W = { tint: hex("#64381c"), lm: 14 }, IN = 0.022, X = OX - IN, Z = OZ - IN, turn = (x: number, z: number, c: number, n = 7): P2[] => [...arc(x - c, -z + c, c, -H, 0, n), ...arc(x - c, z - c, c, 0, H, n), ...arc(-x + c, z - c, c, H, H * 2, n), ...arc(-x + c, -z + c, c, H * 2, H * 3, n)]; k.poly("oak", [0, Y + 0.0455, 0], [1, 0, 0], [0, 0, -1], turn(X, Z, 0.036), [ring], { ...W, rot: true });
  yield; /* (a band round the table through these [how far in, height], from below upwards; each long side and each corner a piece of its own) */ const band = (rows: P2[], tint: RGB, mat = "oak") => { const n = 7, L = rows.map(([i, y]) => turn(OX - i, OZ - i, 0.058 - i, n).map(([x, z]): V3 => [x, y, -z])); for (let c = 0; c < 4; c++) { const a = c * (n + 1); k.grid(mat, L.map((l) => l.slice(a, a + n + 1)), { tint, lm: 9, ...(mat === "oak" ? { rot: false } : {}) }); k.grid(mat, L.map((l) => [l[a + n], l[(a + n + 1) % l.length]]), { tint, lm: 9, ...(mat === "oak" ? { rot: false } : {}) }); } };
  yield; band([[0.02, Y - 0.062], [0.007, Y - 0.056], [0, Y - 0.046], [0, Y + 0.0235], [IN * 0.076, Y + 0.0319], [IN * 0.293, Y + 0.0391], [IN * 0.617, Y + 0.0438], [IN, Y + 0.0455]], W.tint); band([[0.02, Y - 0.075], [0.02, Y - 0.062]], [0.75, 0.56, 0.32], "brass"); band([[0.035, Y - 0.25], [0.02, Y - 0.075]], hex("#4d301c")); k.rect("oak", [-OX + 0.035, Y - 0.25, -OZ + 0.035], [OX * 2 - 0.07, 0, 0], [0, 0, OZ * 2 - 0.07], { tint: DARK, lm: 3 });
  yield; for (const c of Object.values(POCKETS)) { k.lathe("leather", c.x, Y - 0.13, c.z, [[0, 0], [0.055, 0.004], [r + 0.002, 0.05], [r + 0.003, 0.13]], 30, { tint: [0.028, 0.023, 0.02], lm: 5, flip: true, noCast: true }); const m = c.z === 0 ? 1 : 0, dir = Math.atan2(m ? 0 : Math.sign(c.z), Math.sign(c.x)), w = m ? t : H / 2 + t; k.tube("leather", arc(c.x, c.z, q - 0.001, dir - w, dir + w, 12).map(([x, z]): V3 => [x, Y + 0.0465, z]), 0.0065, 7, { tint: [0.09, 0.06, 0.045], lm: 3 }); { const A2 = arc(c.x, c.z, q + 0.0005, dir - w - 0.05, dir + w + 0.05, 12); k.grid("leather", [Y - 0.03, Y + 0.046].map((h): V3[] => A2.map(([x, z]): V3 => [x, h, z])), { tint: [0.026, 0.021, 0.018], lm: 3, noCast: true }); } }
  yield; for (const s of [-1, 1]) { for (const i of [1, 2, 3]) { const x = (-A + (A * 2 * i) / 4) * 1; k.at(x, Y + 0.0459, s * (OZ - 0.036), Math.PI / 4, () => k.rect("lacquer", [-0.006, 0, 0.006], [0.012, 0, 0], [0, 0, -0.012], { tint: CREAM, lm: 0.4, noCast: true })); } for (const i of [1, 2, 3, 5, 6, 7]) k.at(s * (OX - 0.036), Y + 0.0459, -B + (B * 2 * i) / 8, Math.PI / 4, () => k.rect("lacquer", [-0.006, 0, 0.006], [0.012, 0, 0], [0, 0, -0.012], { tint: CREAM, lm: 0.4, noCast: true })); }
  yield; for (const s of [-1, 1]) for (const e of [-1, 1]) { k.box("oak", s * 0.43, Y - 0.32, e * 0.73, 0.17, 0.075, 0.17, { tint: W.tint, lm: 5, bevel: 0.01, skip: "" }); k.lathe("oak", s * 0.43, 0.02, e * 0.73, [[0.045, 0], [0.062, 0.02], [0.05, 0.05], [0.038, 0.09], [0.05, 0.17], [0.075, 0.3], [0.08, 0.38], [0.055, 0.44], [0.07, 0.47], [0.075, 0.5]], 20, { tint: W.tint, lm: 9 }); k.lathe("brass", s * 0.43, 0, e * 0.73, [[0.05, 0], [0.056, 0.008], [0.05, 0.03]], 16, { tint: [0.75, 0.56, 0.32], lm: 3 }); }
  yield; for (const [x, z, c] of [[OX - 0.03, 0.42, hex("#4f9ec4")], [-OX + 0.03, -0.3, hex("#4f9ec4")]] as [number, number, RGB][]) { k.box("lacquer", x, Y + 0.046, z, 0.026, 0.018, 0.026, { tint: c, lm: 2, bevel: 0.002 }); k.rect("lacquer", [x - 0.008, Y + 0.0642, z + 0.008], [0.016, 0, 0], [0, 0, -0.016], { tint: mul(c, 0.35), lm: 1, noCast: true }); }
  // Keep the near lip above the sightline to the far rail in the tall view of a game.
  yield; const G: RGB = [0.8, 0.6, 0.34], LZ = -0.12, y = 2.36; for (const s of [-1, 1]) { k.tube("brass", [[s * 0.42, y + 0.3, LZ], [s * 0.42, R.h - 0.005, LZ]], 0.008, 8, { tint: G, lm: 1 }); k.lathe("brass", s * 0.42, R.h - 0.03, LZ, [[0.012, 0], [0.05, 0.022], [0.05, 0.03]], 14, { tint: G, lm: 1 }); } k.tube("brass", [[-0.72, y + 0.3, LZ], [0.72, y + 0.3, LZ]], 0.016, 10, { tint: G, lm: 3 }); for (const s of [-1, 1]) soft(k, "brass", s * 0.735, y + 0.275, LZ, 0.05, 0.05, 0.05, { tint: G, lm: 1, e: 1, seg: 12, rows: 8 });
  yield; for (const x of [-0.43, 0, 0.43]) { k.tube("brass", [[x, y + 0.16, LZ], [x, y + 0.29, LZ]], 0.012, 8, { tint: G, lm: 1 }); const P: P2[] = [[0.205, 0], [0.208, 0.01], [0.16, 0.08], [0.07, 0.15], [0.032, 0.165], [0.03, 0.185]]; k.lathe("gloss", x, y, LZ, P, 30, { tint: GREEN, lm: 8 }); k.lathe("lacquer", x, y, LZ, P.slice(0, 5).reverse().map(([p, h]) => [p - 0.005, h - 0.003]), 30, { tint: [0.96, 0.93, 0.84], lm: 7 }); soft(k, "glow", x, y + 0.045, LZ, 0.075, 0.085, 0.075, { tint: [7, 5.4, 3.4], lm: 0.4, e: 1, seg: 12, rows: 8, noCast: true }); R.lamp([x, y + 0.085, LZ], x === 0 ? 49 : 31, [1, 0.88, 0.69], 0.067); }
}
/** The label, liquor and glass all turn together. The print covers just the front half. */
function barBottle(k: Kit, id: number, x: number, y: number, z: number, r: number, h: number, turn: number, open = false) {
  const juice = hex(["#c26817", "#55200a", "#8d102f", "#9d4709", "#87acaf", "#a61d0b", "#557620", "#b06a1f"][id]);
  const top = hex(["#fbe6bb", "#a26a34", "#b22920", "#3b2619", "#348a8e", "#8d2418", "#f7e6bf", "#1a2228"][id]);
  const n = open ? 24 : 12, neck = id % 2 ? 0.39 : 0.34, shoulder = id === 7 ? 0.59 : 0.54;
  const clear = { tint: hex(id === 6 ? "#769764" : id === 4 ? "#b3e2e8" : "#cfa25e"), lm: 0.5, noCast: true };
  k.at(x, y, z, turn, () => {
    const shape = (a: number[][]): [number, number][] => a.map(([u, v]) => [u * r, v * h]);
    k.lathe("pane-vessel", 0, 0, 0, shape([[0.82, 0], [1, 0.024], [1, shoulder], [0.92, shoulder + 0.056], [neck + 0.08, 0.74], [neck, 0.79], [neck, 0.961], [neck + 0.06, 0.969], [neck + 0.06, 0.99], [neck, 1], [neck - 0.09, 1], [neck - 0.09, 0.95]]), n, clear);
    const level = open ? 0.19 : shoulder + 0.1;
    const fluid = [[0.86, 0.014, 0.34], [0.94, 0.049, 0.7], [0.94, Math.min(shoulder, level), 0.95]];
    if (!open) fluid.push([0.85, shoulder + 0.056, 1.35], [0.62, level, 1.84]);
    fluid.push([0, level, 0.69]);
    k.lathe("gloss", 0, 0, 0, shape(fluid), n, { tint: juice, lm: 5, cols: fluid.flatMap(([, , s]) => Array(3 * (n + 1)).fill(s)) });
    k.grid("goods-gloss", [0.09, shoulder - 0.042].map(t => Array.from({ length: 1 + n / 2 }, (_, j): V3 => {
      const a = -Math.PI * (1 + 2 * j / n);
      return [Math.cos(a) * (r + 0.0009), t * h, Math.sin(a) * (r + 0.0009)];
    })), { lm: 7, pic: label(labels("bottle")[id], 0, 0.02, 0.5, 0.98) });
    k.lathe("brass", 0, 0, 0, shape([[neck + 0.014, 0.834], [neck + 0.014, 0.862]]), n, { tint: BRASS, lm: 2 });
    if (!open) k.lathe("lacquer", 0, 0, 0, shape([[0, 0.91], [neck + 0.085, 0.91], [neck + 0.085, 1], [neck + 0.055, 1.01], [0, 1.01]]), n, { tint: top, lm: 3 });
    else roundShade(k, 0, 0, 0, 0.03, 0.79);
  });
}

function drinks(k: Kit, T: number) {
  barBottle(k, 6, -3.18, T, -3.86, 0.034, 0.257, -0.28, true);
  barBottle(k, 3, -1.72, T, -3.88, 0.032, 0.241, -0.95, true);
  fresco(k, -2.86, T, -3.84, hex("#d6881c"), 0.53);
  fresco(k, -1.98, T, -3.83, hex("#eec575"), 0.18, false);
  for (const [x, z] of [[-2.925, -3.893], [-3.1, -3.79], [-3.92, -4.13]]) onTop(k, "ring", x, T, z, 0.14, 0.136, x, 0.63);
  k.at(-3.645, T, -3.83, -0.18, () => {
    k.box("oak", 0, 0, 0, 0.265, 0.017, 0.144, { tint: WOODS.honey, lm: 9, bevel: 0.006 });
    for (const [x, z] of [[-0.09, 0.011], [-0.037, 0.024], [-0.022, -0.026]]) lime(k, x, 0.017, z, x * 14);
    k.at(0.06, 0.017, 0, 0.74, () => {
      k.box("oak", 0, 0, 0.035, 0.018, 0.012, 0.08, { tint: DARK, lm: 5, bevel: 0.004 });
      k.grid("chrome", [[0, 0.008], [-0.051, 0.009], [-0.092, 0]].map(([v, w]) => [[-w, 0.003, v], [0.003, 0.006, v], [0.01, 0.006, v]]), { lm: 3 });
    });
  });
  // Leave the drawer clear of the clean tumblers.
  for (let i = 0; i < 7; i++) fresco(k, -4.194 + 0.092 * (i % 4) + (i > 3 ? 0.048 : 0), T, -4.137 - Math.floor(i / 4) * 0.09, CREAM, 0);
}

/** The bar in the back left corner (x -4.96 to -1.14, z -4.62 to -3.68), its stools and its wall of bottles. */
function* bar(R: RoomSet): Generator<void, void> {
  const k = R.k, x = -3.05, z = -4.15, T = 1.08, r = rng(19); k.box("talavera", x, 0.12, z, 3.74, T - 0.18, 0.86, { lm: 13, skip: "tb" }); k.box("oak", x, 0, z, 3.7, 0.12, 0.8, { tint: DARK, lm: 3 }); for (let i = 0; i < 4; i++) k.box("oak", x - 1.85 + i * 1.2333, 0.1, z + 0.435, 0.09, T - 0.16, 0.03, { tint: WOOD, lm: 4, bevel: 0.006 }); k.box("oak", x, T - 0.06, z + 0.01, 3.82, 0.06, 0.94, { tint: WOODS.parota, lm: 20, bevel: 0.014, skip: "" }); k.tube("brass", [[x - 1.86, 0.2, z + 0.56], [x + 1.86, 0.2, z + 0.56]], 0.018, 9, { tint: [0.8, 0.6, 0.34], lm: 4 }); for (let i = 0; i < 4; i++) k.tube("brass", [[x - 1.7 + i * 1.133, 0.2, z + 0.56], [x - 1.7 + i * 1.133, 0.2, z + 0.42]], 0.012, 7, { tint: [0.8, 0.6, 0.34], lm: 1 });
  yield; for (const s of [-4.25, -3.05, -1.85]) stool(k, s, -3.05, 0.74, WOOD, { seat: "leather", seatTint: CLARET, r: 0.18 });
  // on it: what people drink and nibble, limes, straws, the radio
  yield; const first = k.pieces.length;
  yield; drinks(k, T);
  yield; for (const [X, c] of [[-2.5, hex("#c98a4a")], [-4.1, hex("#e0b45a")]] as [number, RGB][]) { k.lathe("clay", X, T, -3.88, [[0.035, 0], [0.04, 0.008], [0.075, 0.045], [0.072, 0.047], [0.04, 0.016], [0, 0.014]], 20, { tint: hex("#b9603a"), lm: 5 }); 
    k.lathe("pan", X, T, -3.88, [[0.036, 0.016], [0.059, 0.036], [0.034, 0.041], [0, 0.043]], 20, { tint: mul(c, 0.46), lm: 5 });
    for (let i = 0; i < 41; i++) {
      const d = 0.052 * Math.sqrt(i / 41), a = i * 2.4 + r() * 0.08;
      k.at(X + d * Math.cos(a), T + 0.04 - 0.115 * d, -3.88 + d * Math.sin(a), a + r() * 2, () => {
        soft(k, "pan", 0, 0, 0, 0.016, 0.011, 0.01, { tint: mul(c, 0.55 + r() * 0.55), lm: 1, e: 1, seg: 7, rows: 4 });
      });
    }
  }
  yield; napkins(k, -2.28, T, -3.98, 0.2);
  yield; basket(k, -3.6, T, -4.1, 0.14, 0.06);
  // A second layer nestled in the gaps.
  yield; for (const [n, rad, y, offset] of [[9, 0.089, 0.013, 0], [3, 0.035, 0.009, 0.35], [6, 0.061, 0.057, 0.34], [1, 0, 0.056, 0]]) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + offset;
      k.at(-3.6 + rad * Math.cos(a), T + y, -4.1 + rad * Math.sin(a), -a, () => {
        soft(k, "fruta", 0, 0, 0, 0.059, 0.057, 0.058, { tint: hex(["#819c26", "#729625", "#648222", "#90a938"][i % 4]), e: 1, seg: 14, rows: 8, lm: 6 });
        soft(k, "leafy", 0.009, 0.054, 0, 0.006, 0.003, 0.006, { tint: hex("#5b5321"), e: 1, seg: 6, rows: 3, lm: 1 });
      });
    }
  }
  yield; const food = k.pieces.slice(first);
  yield; R.detail = function* (phone) {
    for (const p of food) {
      if (p.mat === "fruta" && p.wide === 15) {
        if (phone) p.o.cols = new Array(p.pos.length).fill(1);
        else roundRing(k, p);
      }
      if (!phone && p.mat === "pan" && p.wide === 8) roundRing(k, p);
    }
    yield* curves(k, phone);
  };
  // The shakers stand in the darkest part of the bar. A bright seam and a cap
  // separate the shoulder from the brushed cup below it.
  yield; for (let i = 0; i < 5; i++) k.lathe("brushed", -4.7 + i * 0.1, T, -4.405, [[0.028, 0], [0.036, 0.1], [0.03, 0.12], [0.014, 0.15], [0, 0.152]], 14, { tint: [0.38, 0.36, 0.34], lm: 1, pc: i % 2 === 1 });
  yield; lay(k, topOf(k, -4.51, T, -4.405), () => {
    for (let i = 0; i < 5; i++) {
      const o = { pc: i % 2 === 1, tint: hex("#c6beae") }, x = -4.7 + i * 0.1;
      k.lathe("chrome", x, T, -4.405, [[0.03568, 0.096], [0.037, 0.097], [0.037, 0.101], [0.0354, 0.102]], 14, o);
      k.lathe("chrome", x, T, -4.405, [[1 / 60, 0.145], [0.018, 0.146], [0.018, 0.164], [0.016, 0.166], [0, 0.166]], 14, o);
    }
  });
  // the radio (a small wooden set with a cloth front)
  yield; k.at(-1.42, T, -4.32, -0.25, () => { k.box("oak", 0, 0.008, 0, 0.36, 0.21, 0.15, { tint: hex("#8a4f2b"), lm: 6, bevel: 0.022, skip: "" }); k.rect("weave", [-0.155, 0.04, 0.0755], [0.17, 0, 0], [0, 0.145, 0], { tint: [0.8, 0.68, 0.46], lm: 3 }); k.rect("lacquer", [0.03, 0.115, 0.0755], [0.125, 0, 0], [0, 0.065, 0], { tint: CREAM, lm: 2 }); k.rect("lacquer", [0.075, 0.118, 0.0762], [0.003, 0, 0], [0, 0.06, 0], { tint: CORAL, lm: 0.3, noCast: true }); for (const X of [0.055, 0.13]) turned(k, "brass", [X, 0.07, 0.075], [X, 0.07, 0.093], [[0.018, 0], [0.018, 0.9], [0.01, 1]], 14, { tint: BRASS, lm: 1 }); });
  // the wall behind: a cabinet of dark wood with a mirror, four shelves of bottles
  yield; R.wall("back", () => { const a = 0.62, b = 4.32, m = (a + b) / 2, D = 0.24; k.box("oak", m, 1.2, D / 2, b - a, 0.07, D + 0.03, { tint: WOOD, lm: 9, bevel: 0.008, skip: "n" }); k.rect("mirror", [a + 0.06, 1.27, 0.012], [b - a - 0.12, 0, 0], [0, 1.5, 0], { tint: [0.75, 0.72, 0.66], lm: 7 }); for (const X of [a + 0.04, m - 0.62, m + 0.62, b - 0.04]) k.box("oak", X, 1.27, D / 2, 0.07, 1.52, D, { tint: WOOD, lm: 4, bevel: 0.008, skip: "nb" }); for (const y of [1.77, 2.27]) for (const [p, q] of [[a + 0.075, m - 0.655], [m - 0.585, m + 0.585], [m + 0.655, b - 0.075]]) { k.box("oak", (p + q) / 2, y - 0.028, D / 2 - 0.01, q - p, 0.028, D - 0.03, { tint: WOOD, lm: 6, bevel: 0.004, skip: "ne" }); k.box("glow", (p + q) / 2, y - 0.038, D - 0.045, q - p - 0.05, 0.008, 0.012, { tint: [4.2, 3, 1.7], lm: 0.3, skip: "t", noCast: true }); }
    k.box("oak", m, 2.79, D / 2 + 0.03, b - a + 0.1, 0.09, D + 0.06, { tint: WOOD, lm: 7, bevel: 0.014, skip: "n" }); k.box("oak", m, 2.88, D / 2 + 0.05, b - a + 0.18, 0.04, D + 0.1, { tint: WOOD, lm: 7, bevel: 0.01, skip: "n" }); k.box("glow", m, 2.778, D - 0.03, b - a - 0.2, 0.008, 0.012, { tint: [4.2, 3, 1.7], lm: 0.3, skip: "t", noCast: true }); for (const y of [1.75, 2.23, 2.75]) for (const X of [a + 0.6, m, b - 0.6]) R.lamp([X, y - 0.03, D + 0.02], 2.2, [1, 0.8, 0.55], 0.25);
    for (const y of [1.27, 1.77, 2.27]) for (const [p, q] of [[a + 0.075, m - 0.655], [m - 0.585, m + 0.585], [m + 0.655, b - 0.075]]) {
      let X = p + 0.02;
      while (X < q - 0.11) {
        const g = 1 + Math.floor(r() * 4), id = Math.floor(r() * 8), rad = 0.035 + r() * 0.011, h = 0.27 + r() * 0.13;
        for (let j = 0; j < g && X + rad * 2 < q - 0.01; j++) {
          barBottle(k, id, X + rad, y, 0.094 + r() * 0.065, rad, h, (r() - 0.52) * 1.42);
          X += rad * 2 + 0.011 + r() * 0.012;
        }
        X += 0.012 + r() * 0.041;
      }
    }
    // the name on the wall, painted, with its two lamps
    k.rect("pic-lit", [m - 2.26, 3.2, 0.002], [3.7, 0, 0], [0, 0.82, 0], { pic: inner(R.pic(3.7, 0.82, painted("LA BUCHACA", "#8e2f2a", TALL), 300)), lm: 0.5, noCast: true, tint: [0.16, 0.15, 0.12] });
    for (const X of [m - 0.95, m + 0.95]) { k.tube("brass", [[X, 4.2, 0.0], [X, 4.26, 0.25], [X, 4.17, 0.46]], 0.009, 7, { tint: [0.8, 0.6, 0.34], lm: 1 }); k.lathe("gloss", X, 4.06, 0.46, [[0.11, 0], [0.113, 0.008], [0.05, 0.09], [0.0, 0.11]], 18, { tint: GREEN, lm: 3 }); k.lathe("glow", X, 4.073, 0.46, [[0.07, 0], [0.001, 0.004]], 14, { tint: [6, 4.6, 2.9], lm: 0.4, flip: true, noCast: true }); R.lamp([X, 4.02, 0.47], 9, [1, 0.86, 0.64]); }
    // the rest of this wall: the house's rule and three posters
    k.rect("pic-lit", [7.15, 3.33, 0.002], [3.58, 0, 0], [0, 0.61, 0], { pic: inner(R.pic(4.6, 0.72, painted("Se canta bola y buchaca", "#1f5d5a", SCRIPT), 260)), lm: 0.5, noCast: true, tint: [0.16, 0.15, 0.12] }); for (const [X, w, h, d] of [[6.75, 0.72, 1.02, TOURNEY], [8.15, 0.78, 1.1, AGAVE], [9.55, 0.72, 1.02, DANCE]] as [number, number, number, Draw][]) framed(k, X, 2.25, w, h, R.pic(w, h, d, 420), DARK, { f: 0.04 }); for (const X of [6.75, 8.15, 9.55]) { k.tube("brass", [[X, 2.93, 0.0], [X, 2.99, 0.12], [X, 2.95, 0.25]], 0.007, 6, { tint: [0.8, 0.6, 0.34], lm: 0.6 }); k.tube("brass", [[X - 0.13, 2.94, 0.255], [X + 0.13, 2.94, 0.255]], 0.02, 9, { tint: [0.8, 0.6, 0.34], lm: 1 }); R.lamp([X, 2.9, 0.29], 3.4, [1, 0.88, 0.7], 0.1); } });
}
/** The right wall: the cues in their rack, the slate for points, the dartboard. */
function* cueWall(R: RoomSet): Generator<void, void> {
  const k = R.k; R.wall("right", () => { const x = 3.17, cue = (X: number, y0: number, s: number) => { k.tube("oak", [[X, y0, 0.1], [X, y0 + 0.46, 0.098]], 0.0145, 8, { tint: [hex("#542b23"), hex("#22201e"), hex("#7a2e25")][s % 3], lm: 2 }); k.tube("oak", [[X, y0 + 0.46, 0.098], [X, y0 + 1.42, 0.094]], (t) => 0.0135 - t * 0.0072, 8, { tint: hex("#dcb883"), lm: 2 }); k.tube("lacquer", [[X, y0 + 1.42, 0.094], [X, y0 + 1.446, 0.094]], 0.0066, 7, { tint: CREAM, lm: 0.4 }); };
    // Back above the tile cap, foot screwed to the tile. The shafts sit in front of the rail inside the brass loops.
    k.box("oak", x, 1.36, 0.018, 1.24, 1.12, 0.036, { tint: WOOD, lm: 8, bevel: 0.008, skip: "n" });
    k.box("oak", x, 0.86, 0.078, 1.2, 0.05, 0.156, { tint: WOOD, lm: 5, bevel: 0.008, skip: "n" });
    k.box("oak", x, 2.04, 0.058, 1.2, 0.04, 0.046, { tint: WOOD, lm: 4, bevel: 0.008, skip: "n" });
    for (let i = 0; i < 8; i++) {
      if (i === 5) continue;
      const X = x - 0.49 + i * 0.14;
      cue(X, 0.91, i);
      k.tube("brass", [[X - 0.025, 2.06, 0.079], [X, 2.06, 0.127], [X + 0.025, 2.06, 0.079]], 0.004, 5, { tint: BRASS, lm: 0.4 });
    }
    // the triangle on its peg
    { const y = 1.78, s = 0.165, P: V3[] = [[4.25 - s, y, 0.045], [4.25, y + s * 1.72, 0.045], [4.25 + s, y, 0.045]]; for (let i = 0; i < 3; i++) k.tube("oak", [P[i], P[(i + 1) % 3]], 0.0125, 8, { tint: hex("#8a4f2b"), lm: 2 }); k.tube("brass", [[4.25, y + s * 1.72 - 0.02, 0], [4.25, y + s * 1.72 - 0.02, 0.07]], 0.006, 6, { tint: BRASS, lm: 0.4 }); }
    // points on two wires, as in every billiard hall: red and ivory beads
    { const y = 3.02; for (const [j, c] of [CORAL, CREAM].entries()) { k.tube("steel", [[1.6, y + j * 0.13, 0.09], [4.7, y + j * 0.13, 0.09]], 0.004, 5, { tint: [0.6, 0.6, 0.6], lm: 1 }); for (let i = 0; i < 25; i++) soft(k, "gloss", 1.68 + i * 0.052 + (i > [8, 13][j] ? 1.58 : 0), y - 0.02 + j * 0.13, 0.09, 0.045, 0.04, 0.04, { tint: i % 5 === 4 ? OCHRE : c, lm: 0.7, e: 1, seg: 8, rows: 6, pc: i % 2 === 1 }); } for (const X of [1.58, 4.72]) k.box("oak", X, y - 0.09, 0.055, 0.05, 0.31, 0.11, { tint: WOOD, lm: 2, bevel: 0.008, skip: "n" }); }
    const dx = 5.02, dy = 1.73; k.box("oak", dx, dy - 0.34, 0.03, 0.68, 0.68, 0.06, { tint: hex("#c69a63"), lm: 6, bevel: 0.01, skip: "n" }); turned(k, "lacquer", [dx, dy, 0.06], [dx, dy, 0.1], [[0.2255, 0], [0.2255, 1]], 40, { tint: BLACK, lm: 2 }); { const pic = inner(R.pic(0.7, 0.7, DART, 420)); k.rect("pic", [dx - 0.159, dy - 0.159, 0.1015], [0.318, 0, 0], [0, 0.318, 0], { pic: [pic[0] + (pic[2] - pic[0]) * 0.153, pic[1] + (pic[3] - pic[1]) * 0.153, pic[2] - (pic[2] - pic[0]) * 0.153, pic[3] - (pic[3] - pic[1]) * 0.153], lm: 9, noCast: true }); dartRing(k, dx, dy, pic); } for (const [X, Y, c] of [[0.05, 0.11, CORAL], [-0.13, 0.02, TEAL], [0.02, -0.07, OCHRE]] as [number, number, RGB][]) { const p: V3 = [dx + X, dy + Y, 0.102], e: V3 = [dx + X + 0.01, dy + Y + 0.03, 0.225]; k.tube("steel", [p, [p[0] + 0.004, p[1] + 0.011, 0.145]], 0.0022, 5, { tint: [0.7, 0.7, 0.7], lm: 0.3 }); k.tube("brass", [[p[0] + 0.004, p[1] + 0.011, 0.145], [p[0] + 0.0075, p[1] + 0.021, 0.187]], 0.0042, 6, { tint: BRASS, lm: 0.4 }); k.tube("lacquer", [[p[0] + 0.0075, p[1] + 0.021, 0.187], e], 0.002, 5, { tint: BLACK, lm: 0.3 }); for (const s of [0, 1]) { const u: V3 = s ? [0.017, 0, 0] : [0, 0.017, 0]; for (const f of [false, true]) k.grid("lacquer", [[[e[0] - u[0], e[1] - u[1], e[2] - 0.02], [e[0] + u[0], e[1] + u[1], e[2] - 0.02]], [[e[0] - u[0], e[1] - u[1], e[2] + 0.012], [e[0] + u[0], e[1] + u[1], e[2] + 0.012]]], { tint: c, lm: 0.4, flip: f, noCast: true }); } }
    for (const X of [x, dx]) { k.tube("brass", [[X, 2.8, 0.0], [X, 2.88, 0.2], [X, 2.82, 0.36]], 0.008, 7, { tint: BRASS, lm: 0.7 }); k.lathe("gloss", X, 2.73, 0.36, [[0.09, 0], [0.093, 0.007], [0.04, 0.075], [0, 0.09]], 16, { tint: GREEN, lm: 3 }); k.lathe("glow", X, 2.742, 0.36, [[0.06, 0], [0.001, 0.003]], 12, { tint: [6, 4.6, 2.9], lm: 0.4, flip: true, noCast: true }); R.lamp([X, 2.7, 0.37], 7, [1, 0.86, 0.64]); }
    k.rect("pic-lit", [6.35, 2.5, 0.002], [2.3, 0, 0], [0, 0.62, 0], { pic: inner(R.pic(2.3, 0.62, painted("BILLAR", "#8e2f2a", TALL), 300)), lm: 0.5, noCast: true, tint: [0.16, 0.15, 0.12] }); });
}
/** The outer ring of the dartboard: its picture as a round disc. */
function dartRing(k: Kit, x: number, y: number, p: [number, number, number, number]) { const n = 40; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, c = (t: number): P2 => { const m = Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))); return [(Math.cos(t) * 0.159) / m, (Math.sin(t) * 0.159) / m]; }; const q0 = c(a), q1 = c(b), o0: P2 = [Math.cos(a) * 0.2255, Math.sin(a) * 0.2255], o1: P2 = [Math.cos(b) * 0.2255, Math.sin(b) * 0.2255], uv = ([X, Y]: P2): P2 => [p[0] + (p[2] - p[0]) * (0.5 + X / 0.458), p[1] + (p[3] - p[1]) * (0.5 + Y / 0.458)]; k.grid("pic", [[[x + q1[0], y + q1[1], 0.1015], [x + q0[0], y + q0[1], 0.1015]], [[x + o1[0], y + o1[1], 0.1015], [x + o0[0], y + o0[1], 0.1015]]], { lm: 1, noCast: true, tint: [1, 1, 1] }); const P = k.pieces[k.pieces.length - 1], L = [q1, q0, o1, o0].map(uv); P.uv = L.flat(); } }
/** Along the left wall: a bench, three small tables with dominoes and beer, chairs. */
function* lounge(R: RoomSet): Generator<void, void> {
  const k = R.k, r = rng(41); R.wall("left", () => { banquette(k, 2.3, 7.7, { d: 0.55, base: hex("#e6d3ac"), linen: CLARET, pillows: [OCHRE, TEAL, CREAM, CORAL], back: true }); for (const x of [5.0]) { framed(k, x, 2.3, 0.5, 0.66, R.pic(0.5, 0.66, BONES, 300), DARK, { f: 0.03 }); } framed(k, 1.15, 2.55, 0.86, 1.2, R.pic(0.86, 1.2, PORT, 420), DARK, { f: 0.045 }); for (const [x, y] of [[5.0, 2.78], [1.15, 3.28]]) { k.tube("brass", [[x, y, 0], [x, y + 0.06, 0.1], [x, y + 0.02, 0.2]], 0.006, 6, { tint: BRASS, lm: 0.5 }); k.tube("brass", [[x - 0.1, y + 0.01, 0.205], [x + 0.1, y + 0.01, 0.205]], 0.017, 8, { tint: BRASS, lm: 0.8 }); R.lamp([x, y - 0.03, 0.24], 3, [1, 0.88, 0.7], 0.1); } socket(k, 1.9, 1.5, "switch"); }); R.solids.push([-5.5, -2.7, -4.9, 2.7]);
  yield; for (const z of [-1.75, 0, 1.75]) { round(k, "marble", -4.42, 0.715, z, 0.33, 0.03, { tint: hex("#efe6d6"), lm: 18, seg: 36 }); k.lathe("steel", -4.42, 0, z, [[0.2, 0], [0.2, 0.012], [0.04, 0.03], [0.022, 0.07], [0.022, 0.67], [0.09, 0.7], [0.09, 0.715]], 20, { tint: IRON, lm: 5 }); R.solids.push([-4.72, z - 0.3, -4.12, z + 0.3]); ruralChair(k, -3.72, z, -H2, z === 0 ? TEAL : OCHRE); R.solids.push([-3.94, z - 0.22, -3.5, z + 0.22]); }
  // dominoes: a line that turns, and the players' own standing up
  yield; { const T = 0.746, cz = 0, L: [number, number, number][] = []; let x = -4.62, z = cz - 0.12; for (let i = 0; i < 6; i++) { L.push([x, z, 0]); x += 0.052; } x -= 0.02; for (let i = 0; i < 4; i++) { z += 0.052; L.push([x, z, Math.PI / 2]); } for (const [X, Z, t] of L) k.at(X, T, Z, t, () => { k.box("gloss", 0, 0, 0, 0.049, 0.009, 0.0245, { tint: CREAM, lm: 0.8, bevel: 0.002 }); k.rect("lacquer", [-0.0006, 0.0092, 0.011], [0.0012, 0, 0], [0, 0, -0.022], { tint: BLACK, lm: 0.1, noCast: true }); for (const s of [-1, 1]) for (let j = 0; j < 1 + Math.floor(r() * 4); j++) k.rect("lacquer", [s * 0.0125 + ((j % 2) - 0.5) * 0.009 - 0.0016, 0.0092, (Math.floor(j / 2) - 0.5) * 0.009 + 0.0016], [0.0032, 0, 0], [0, 0, -0.0032], { tint: BLACK, lm: 0.1, noCast: true, pc: true }); }); for (const [X, s] of [[-4.66, 1], [-4.17, -1]]) for (let i = 0; i < 5; i++) k.at(X + s * 0.0, T, cz - 0.06 + i * 0.028, s > 0 ? Math.PI / 2 : -Math.PI / 2, () => k.box("gloss", 0, 0, 0, 0.0245, 0.049, 0.009, { tint: CREAM, lm: 0.6, bevel: 0.002 })); longneck(k, -4.36, T, 0.22); longneck(k, -4.5, T, -0.25); }
  yield; for (const z of [-1.75, 1.75]) { candle(k, -4.42, 0.746, z + 0.02, OCHRE, 1); glass(k, -4.55, 0.746, z - 0.14, 0.032, 0.11, hex("#d9a441")); longneck(k, -4.28, 0.746, z + 0.16); napkins(k, -4.5, 0.746, z + 0.18, 0.4); }
}
/** The jukebox in the front left corner: a wooden body with a round top, arches of coloured light, a grille. */
function* jukebox(R: RoomSet): Generator<void, void> {
  const k = R.k; k.at(-5.12, 0, 3.85, Math.PI / 2, () => { const w = 0.45, y0 = 1.0, arch = (r: number, y: number, z: number, n = 24): V3[] => [[-r, 0.12, z], ...Array.from({ length: n + 1 }, (_, i): V3 => { const a = Math.PI - (i / n) * Math.PI; return [Math.cos(a) * r, y + Math.sin(a) * r, z]; }), [r, 0.12, z]], face = (r: number, z: number, mat: string, tint: RGB, y1 = 0.12, o = {}) => { const P = arch(r, y0, 0).map(([a, b]): P2 => [a, Math.max(y1, b)]); k.poly(mat, [0, 0, z], [1, 0, 0], [0, 1, 0], P, [], { tint, lm: 9, ...o }); };
    const F = arch(w, y0, 0.26), K = arch(w, y0, -0.3); k.grid("oak", [K, F], { tint: hex("#7c4526"), lm: 7, flip: true }); face(w, 0.26, "oak", hex("#7c4526")); k.box("oak", 0, 0, -0.02, 0.96, 0.12, 0.6, { tint: DARK, lm: 5, bevel: 0.012 });
    for (const [r, c] of [[0.405, [4.6, 1.3, 0.5]], [0.355, [4.4, 3.0, 0.7]], [0.305, [0.7, 3.2, 2.4]]] as [number, RGB][]) k.tube("glow", arch(r, y0, 0.274).map(([a, b, c2]): V3 => [a, Math.max(0.62, b), c2]).filter((p, i, L) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 0.004), 0.013, 8, { tint: c, lm: 0.4, noCast: true }); for (const r of [0.43, 0.38, 0.33, 0.28]) k.tube("chrome", arch(r, y0, 0.268).map(([a, b, c]): V3 => [a, Math.max(0.6, b), c]).filter((p, i, L) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 0.004), 0.006, 6, { tint: [0.85, 0.85, 0.84], lm: 0.8 });
    { const P = arch(0.265, y0, 0).map(([a, b]): P2 => [a, Math.max(0.72, b)]); k.poly("glow", [0, 0, 0.268], [1, 0, 0], [0, 1, 0], P, [], { tint: [0.62, 0.36, 0.13], lm: 0.6, noCast: true }); } turned(k, "gloss", [0, 1.02, 0.269], [0, 1.02, 0.276], [[0.17, 0], [0.17, 0.8], [0.0, 1]], 34, { tint: BLACK, lm: 3 }); turned(k, "lacquer", [0, 1.02, 0.2765], [0, 1.02, 0.279], [[0.06, 0], [0.06, 0.8], [0, 1]], 24, { tint: CORAL, lm: 1 }); k.box("chrome", 0, 0.575, 0.27, 0.78, 0.11, 0.03, { tint: [0.85, 0.85, 0.84], lm: 3, bevel: 0.008, skip: "n" }); for (let i = 0; i < 12; i++) k.box("lacquer", -0.33 + i * 0.06, 0.605, 0.288, 0.04, 0.045, 0.012, { tint: [CREAM, CORAL, CREAM, TEAL][i % 4], lm: 0.4, bevel: 0.003 }); k.box("weave", 0, 0.17, 0.262, 0.74, 0.37, 0.01, { tint: [0.8, 0.62, 0.36], lm: 5, skip: "n" }); for (let i = 0; i < 9; i++) k.box("chrome", -0.34 + i * 0.085, 0.16, 0.274, 0.01, 0.39, 0.012, { tint: [0.85, 0.85, 0.84], lm: 0.8, skip: "n" }); R.lamp([0, 1.1, 0.5], 5, [1, 0.62, 0.34], 0.35); }); R.solids.push([-5.5, 3.35, -4.8, 4.35]);
}
/** The two machines by the door, where the game has them; the learner stands a metre before them. */
function* machines(R: RoomSet): Generator<void, void> {
  const k = R.k; for (const [w, d, y, c] of [[2.4, 1.95, 0.004, CLARET], [2.26, 1.81, 0.0055, CREAM], [2.2, 1.75, 0.007, TEAL]] as [number, number, number, RGB][]) k.box("wool", 3.7, 0.001, CABINET_Z + 0.35, w, y + 0.006, d, { tint: c, lm: 8, skip: "b" });
  yield; /* (once the game's own are there these are put away: games/arcade.ts) */ k.with({ part: "arcade" }, () => { for (const id of ["road", "billiards"] as Cabinet[]) { const C = CABINETS[id], road = id === "road", wood = road ? hex("#a8672f") : hex("#93452f"), en = road ? hex("#7d4623") : hex("#1f5f5a"), glow: RGB = road ? [1, 0.66, 0.34] : [0.45, 0.95, 0.74]; k.at(C.x, 0.012, CABINET_Z, C.yaw, () => {
    const prof: P2[] = [[-0.37, 0.05], [0.33, 0.05], [0.33, 0.9], [0.415, 0.965], [0.415, 1.05], [0.35, 1.13], [0.07, 1.98], [0.33, 2.08], [0.29, 2.42], [-0.37, 2.42]], W = 0.38; for (const s of [-1, 1]) { k.poly("oak", [s * W, 0, 0], [0, 0, -s], [0, 1, 0], prof.map(([a, b]): P2 => [-s * a, b]), [], { tint: wood, lm: 9, rot: true }); k.poly("oak", [s * (W - 0.022), 0, 0], [0, 0, s], [0, 1, 0], prof.map(([a, b]): P2 => [s * a, b]), [], { tint: mul(wood, 0.8), lm: 3 }); k.grid("lacquer", [...prof, prof[0]].map(([a, b]): V3[] => [[s * W - (s > 0 ? 0.022 : 0), b, a], [s * W + (s > 0 ? 0 : 0.022), b, a]]), { tint: BLACK, lm: 1.5 }); }
    const f = W - 0.022; k.rect("lacquer", [-f, 0.05, 0.315], [f * 2, 0, 0], [0, 0.88, 0], { tint: en, lm: 8 }); k.rect("oak", [f, 0.05, -0.36], [-f * 2, 0, 0], [0, 2.36, 0], { tint: mul(wood, 0.92), lm: 7, rot: true }); k.rect("oak", [-f, 2.41, 0.28], [f * 2, 0, 0], [0, 0, -0.64], { tint: wood, lm: 4 }); for (let i = 0; i < 6; i++) k.box("lacquer", 0, 1.86 + i * 0.045, -0.364, 0.4, 0.016, 0.008, { tint: BLACK, lm: 0.5, skip: "s" }); k.box("rubber", 0, 0, -0.02, f * 2, 0.06, 0.6, { tint: [0.03, 0.03, 0.03], lm: 1 });
    // the deck with what one steers with
    k.rect("lacquer", [-f, 0.955, 0.4], [f * 2, 0, 0], [0, 0.08, 0], { tint: en, lm: 3 }); k.grid("lacquer", [[[-f, 1.035, 0.4], [f, 1.035, 0.4]], [[-f, 1.1, 0.33], [f, 1.1, 0.33]], [[-f, 1.12, 0.31], [f, 1.12, 0.31]]], { tint: mul(en, 1.15), lm: 5 }); k.rect("lacquer", [-f, 0.93, 0.315], [f * 2, 0, 0], [0, 0.03, 0.085], { tint: BLACK, lm: 2 }); if (road) { const c: V3 = [0, 1.15, 0.41], n = 26, Q = Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * Math.PI * 2; return [c[0] + Math.cos(a) * 0.125, c[1] + Math.sin(a) * 0.112, c[2] - Math.sin(a) * 0.055]; }); k.tube("rubber", Q, 0.0145, 9, { tint: [0.05, 0.05, 0.05], lm: 3 }); for (const a of [0.2, Math.PI - 0.2, -H2]) k.tube("chrome", [c, [c[0] + Math.cos(a) * 0.12, c[1] + Math.sin(a) * 0.107, c[2] - Math.sin(a) * 0.053]], 0.0075, 6, { tint: [0.8, 0.8, 0.8], lm: 0.6 }); k.tube("steel", [[0, 1.07, 0.35], c], 0.02, 8, { tint: IRON, lm: 1 }); soft(k, "lacquer", 0, 1.13, 0.413, 0.055, 0.045, 0.03, { tint: CORAL, lm: 1, e: 1, seg: 12, rows: 6 }); } else { for (const [x, c] of [[-0.12, CREAM], [0.12, CORAL], [0.2, OCHRE]] as [number, RGB][]) turned(k, "gloss", [x, 1.064, 0.368], [x, 1.092, 0.382], [[0.026, 0], [0.026, 0.6], [0.02, 1], [0, 1.01]], 16, { tint: c, lm: 1 }); k.tube("chrome", [[-0.22, 1.065, 0.365], [-0.215, 1.16, 0.37]], 0.006, 7, { tint: [0.8, 0.8, 0.8], lm: 0.5 }); soft(k, "gloss", -0.215, 1.15, 0.37, 0.042, 0.042, 0.042, { tint: CORAL, lm: 1, e: 1, seg: 12, rows: 8 }); }
    // the screen (the glass leans back), the grille over it, the lit name
    k.rect("rubber", [-f, 1.12, 0.31], [f * 2, 0, 0], [0, 0.86, -0.285], { tint: [0.03, 0.03, 0.03], lm: 4 }); k.rect("pic-lit", [-0.315, 1.17, 0.297], [0.63, 0, 0], [0, 0.755, -0.25], { pic: inner(R.pic(0.63, 0.795, print(id), 480)), tint: [0.8, 0.78, 0.74], lm: 0.5, noCast: true }); k.rect("lacquer", [-f, 1.98, 0.03], [f * 2, 0, 0], [0, 0.085, 0.275], { tint: BLACK, lm: 2, flip: false }); for (let i = 0; i < 6; i++) k.rect("steel", [-0.3 + i * 0.105, 2.0, 0.088], [0.07, 0, 0], [0, 0.05, 0.16], { tint: [0.3, 0.3, 0.3], lm: 0.4, noCast: true }); k.rect("pic-lit", [-f, 2.085, 0.322], [f * 2, 0, 0], [0, 0.32, -0.036], { pic: inner(R.pic(f * 2, 0.322, marquee(id), 460)), tint: [1.5, 1.46, 1.36], lm: 0.5, noCast: true }); k.box("brushed", 0, 2.4, 0.282, f * 2, 0.016, 0.02, { tint: [0.7, 0.7, 0.7], lm: 1, skip: "" }); k.box("brushed", 0, 2.068, 0.318, f * 2, 0.016, 0.02, { tint: [0.7, 0.7, 0.7], lm: 1, skip: "" });
    // the door for the coins
    k.box("steel", 0.1, 0.42, 0.318, 0.26, 0.34, 0.014, { tint: [0.24, 0.24, 0.25], lm: 3, bevel: 0.004, skip: "n" }); for (const x of [0.04, 0.16]) { k.box("chrome", x, 0.6, 0.326, 0.06, 0.09, 0.012, { tint: [0.7, 0.7, 0.7], lm: 0.6, bevel: 0.003, skip: "n" }); k.rect("glow", [x - 0.012, 0.625, 0.3325], [0.024, 0, 0], [0, 0.04, 0], { tint: [2.8, 0.5, 0.25], lm: 0.2, noCast: true }); k.box("lacquer", x, 0.47, 0.326, 0.05, 0.06, 0.008, { tint: [0.03, 0.03, 0.03], lm: 0.4, skip: "n" }); } k.rect("lacquer", [-f + 0.03, 0.2, 0.3155], [f * 2 - 0.06, 0, 0], [0, 0.05, 0], { tint: road ? OCHRE : CREAM, lm: 1, noCast: true }); k.rect("lacquer", [-f + 0.03, 0.27, 0.3155], [f * 2 - 0.06, 0, 0], [0, 0.02, 0], { tint: CORAL, lm: 1, noCast: true });
    R.lamp([0, 1.55, 0.62], 4, glow, 0.3); }); } });
}
/** The back right corner: a barrel to stand at, two high stools. */
function* corner(R: RoomSet): Generator<void, void> {
  const k = R.k, x = 4.25, z = -3.7; k.lathe("oak", x, 0, z, [[0.25, 0], [0.27, 0.02], [0.32, 0.3], [0.33, 0.48], [0.31, 0.7], [0.265, 0.95], [0.25, 0.96]], 26, { tint: hex("#8f5a34"), lm: 11, rot: true }); for (const [y, r] of [[0.1, 0.289], [0.3, 0.323], [0.66, 0.318], [0.86, 0.286]]) k.lathe("steel", x, y, z, [[r + 0.001, 0], [r + 0.004, 0.0], [r + 0.004, 0.035], [r, 0.036]], 26, { tint: IRON, lm: 1.5 }); round(k, "oak", x, 0.96, z, 0.4, 0.04, { tint: WOODS.parota, lm: 16, seg: 40 }); R.solids.push([x - 0.36, z - 0.36, x + 0.36, z + 0.36]); for (const [a, b] of [[3.5, -3.95], [4.55, -2.95]]) { stool(k, a, b, 0.74, WOOD, { seat: "leather", seatTint: CLARET, r: 0.18 }); R.solids.push([a - 0.2, b - 0.2, a + 0.2, b + 0.2]); }
  yield; longneck(k, x - 0.2, 1.0, z - 0.04); longneck(k, x + 0.08, 1.0, z + 0.2); glass(k, x + 0.16, 1.0, z - 0.12, 0.024, 0.06, hex("#e9dcc0")); candle(k, x - 0.02, 1.0, z - 0.02, CORAL); { k.lathe("clay", x - 0.02, 1.0, z - 0.24, [[0.04, 0], [0.045, 0.008], [0.08, 0.04], [0.077, 0.042], [0.045, 0.014], [0, 0.012]], 18, { tint: TEAL, lm: 3 }); for (let i = 0; i < 7; i++) fruit(k, "lime", x - 0.02 + Math.cos(i * 2.4) * 0.035, 1.022 + (i > 4 ? 0.03 : 0), z - 0.24 + Math.sin(i * 2.4) * 0.035, i, 0.8, i); }
  // a crate of empties and a plant by the bar's end
  yield; k.at(0.62, 0, -4.62, 0.06, () => { k.box("lacquer", 0, 0, 0, 0.4, 0.26, 0.3, { tint: CORAL, lm: 5, bevel: 0.012 }); for (let i = 0; i < 6; i++) longneck(k, -0.12 + (i % 3) * 0.12, 0.1, -0.06 + Math.floor(i / 3) * 0.12); }); k.lathe("clay", 1.25, 0, -4.68, [[0.13, 0], [0.18, 0.03], [0.2, 0.2], [0.18, 0.3], [0.16, 0.29], [0.15, 0.26]], 20, { tint: hex("#b9714a"), lm: 5 }); round(k, "soil", 1.25, 0.245, -4.68, 0.155, 0.015, { lm: 3 }); snake(k, 1.25, 0.25, -4.68, 0.8, 5);
}
/** Who is here tonight. */
function folk(): Spot[] {
  const g = (who: string, x: number, z: number, rot: number, move: string, o: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, t: Math.abs(x * 2.7 + z * 1.9), ...o });
  return [g("chema", -3.05, -2.98, Math.PI, "sitTalk", { busy: { do: "talk" }, seat: 0.7, wear: { top: "#efe6d2", bottom: "#4a3a30" } }), g("ana", -1.85, -2.98, Math.PI - 0.35, "sit", { busy: { do: "drink", thing: "glass" }, seat: 0.7, wear: { top: "#c8553d", bottom: "#35506e" } }), g("mark", -0.55, -3.08, -1.48, "hip", { busy: { do: "drink", thing: "glass", tint: "#d9a43a" }, wear: { top: "#f1ead8", bottom: "#2f3a40" } }),
    g("beto", -5.0, 0, H2, "sit", { busy: { do: "drink" }, seat: 0.42, wear: { top: "#3f7f83", bottom: "#4a3a30" } }), g("rene", -3.78, 0, -H2, "sitTalk", { busy: { do: "talk" }, seat: 0.42, wear: { top: "#e6b04a", bottom: "#2f4656" } }), g("sophie", -5.0, 1.75, H2, "sitTalk", { busy: { do: "talk" }, seat: 0.42, wear: { top: "#f2ead8", bottom: "#7a3a4a" } }), g("gael", -3.78, 1.75, -H2, "sit", { busy: { do: "round" }, seat: 0.42, wear: { top: "#4a6d94", bottom: "#3a3530" } }),
    g("maggie", 3.5, -3.9, 1.35, "sit", { busy: { do: "drink", thing: "glass", tint: "#e0b04a" }, seat: 0.7, wear: { top: "#7d9a6a", bottom: "#efe4d2" } }), g("luis", 4.55, -3.0, Math.PI + 0.35, "sitTalk", { busy: { do: "talk" }, seat: 0.7, wear: { top: "#e9e2cf", bottom: "#35506e" } }), g("ines", 3.35, 0.05, H2, "wait", { busy: { do: "cue" }, wear: { top: "#d98a9a", bottom: "#2f4656" } })];
}
