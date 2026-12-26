// Renta de Autos Colibrí (car-rental): this was his uncle's workshop; Andrés has kept it. Shallow brick vaults between steel beams, walls with the green
// gloss paint of a garage up to the shoulder, sage cement tiles, the tool board where it always hung, tyres, a jack, old number plates; new are the
// counter of thick old wood, the card reader, the guides that charge. The strong idea is the car that stands there, in its painted bay before a wall
// whose coast road it seems to come from. Counter, chairs, equipales, leaflets, water and palms stand where the game has them (plans.json).
import { curves } from "./curves";
import type { Spot } from "../folk";
import { photo, type Photo } from "./photos";
import { rng } from "../kit";
import { bloom, brush, hummer, leafShape } from "./art";
import { beachCar } from "./beachcar";
import { BRASS, WHITE, cup, glass, drumTable, equipal, framed, garrafon, laptop, minisplit, posy, pot, socket, spots, stool } from "./furniture";
import { calendar, cardReader, clipboard, codeStand, deskThings, duct, exitSign, extinguisher, handCard, papers, powerStrip, receipts, register, slatBlind } from "./details";
import { cone, jack, plates, toolBoard, toolChest, tyres, vaultAt, vaults } from "./garage";
import { aloe, palm, snake, trailing, within } from "./greens";
import { HAND, SANS, SCRIPT, SERIF, TALL, fit, inner, menu, painted, sign } from "./letters";
import { gooseneck } from "./machines";
import { phone } from "./office";
import { entrance, fan, floor, pendant, wall, windowIn } from "./parts";
import { hex, mul, type Draw, type RGB, type RoomSpec, type V3 } from "./set";
import { label, lay, putAway, sale, topOf } from "./mostrador";
import { rod, soft, turned } from "./shapes";
import { carousel, rack } from "./store";
import { suitcase } from "./travel";
import { whiteboard } from "./work";
import { chips } from "./house";
import { onFloor, onTop, onWall, overhead, roundShade, shade, underCold } from "./years";

const LIME = hex("#f5eee1"), OAK: RGB = [0.62, 0.41, 0.23], GREEN = hex("#134f3d"), CLAY = hex("#b9694a"), STONE = hex("#efe7d8"), SAND = hex("#dcc8a4"), LINEN = hex("#eadfca"), BRONZE = hex("#27302c"), GOLD = hex("#d9a04a"), LEATHER = hex("#a96b3f"), OLD: RGB = [0.36, 0.22, 0.13], BEAM = hex("#2f4a40"), GLOSS = hex("#18533d");
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, calm: 0.8, t: (x * 7 + z * 3 + 50) % 9, wear, ...more }), look = (x: number, z: number, a: number, b: number) => Math.atan2(a - x, b - z);
const WHEEL: [number, number][] = [[0, 0], [0.017, 0], [0.019, 0.15], [0.019, 0.85], [0.017, 1], [0, 1]], HUB: [number, number][] = [[0, 0], [0.009, 0], [0.009, 1], [0, 1]];
const T: [number, number] = [-3.3, 0.5], SEATS: [number, number][] = [[-4.4, -0.2], [-2.2, -0.2], [-4.4, 1.3], [-2.2, 1.3]];
const people: Spot[] = [
  at("pili", -4.36, -0.18, look(-4.4, -0.2, ...T), "sitTalk", { top: "#d9a04a", bottom: "#efe4d2" }, { seat: 0.425 }), at("chema", -2.24, 1.27, look(-2.2, 1.3, ...T), "sitTalk", { top: "#f0e8d8", bottom: "#4a5a50" }, { seat: 0.425 }), at("ana", 0.85, -1.73, P, "sit", { top: "#c98263", bottom: "#efe4d0" }, { seat: 0.70 }), at("luis", 3.72, -1.5, P / 2 + 0.1, "hip", { top: "#efe6d4", bottom: "#3a4048" }), at("sophie", 3.66, -0.5, P / 2 + 0.25, "talkA", { top: "#7f93a0", bottom: "#efe4d2" }), at("mark", 1.72, 0.95, look(1.72, 0.95, 2.8, 0.3), "wait", { top: "#1f5a4c", bottom: "#d8cbb2" }),
];
/** The wall behind the car: a late sun over the sea, hills, agaves and palms, and the road that comes down to the floor at `rx` (metres from the left). */
const road = (len: number, high: number, rx: number): Draw => (g, w, h) => { const m = w / len, r = rng(21), X = (x: number) => x * m, Y = (y: number) => h - y * m, blob = (c: string, p: [number, number][]) => { g.fillStyle = c; g.beginPath(); g.moveTo(X(p[0][0]), Y(p[0][1])); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(X(p[i][0]), Y(p[i][1]), X((p[i][0] + p[i + 1][0]) / 2), Y((p[i][1] + p[i + 1][1]) / 2)); g.lineTo(X(p[p.length - 1][0]), Y(p[p.length - 1][1])); g.lineTo(X(len + 1), Y(-1)); g.lineTo(X(-1), Y(-1)); g.fill(); };
  const s = g.createLinearGradient(0, 0, 0, h * 0.75); s.addColorStop(0, "#f4efe2"); s.addColorStop(1, "#f1e3c6"); g.fillStyle = s; g.fillRect(0, 0, w, h); for (const [q, c] of [[1.45, "#f2e3bf"], [1.18, "#f1d79f"], [0.92, "#e6ad5c"]] as [number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(X(6.7), Y(1.95), X(q), 0, 7); g.fill(); }
  g.fillStyle = "#4d8a8c"; g.fillRect(X(3), Y(1.98), w, X(1.6)); blob("#e2bd78", [[-1, 2.0], [0.5, 2.7], [2.2, 2.2], [3.4, 2.55], [4.6, 2.1], [5.3, 1.75], [6.0, 1.2], [7, 0.9], [12, 0.8]]); g.strokeStyle = "rgba(255,246,228,.55)"; g.lineWidth = X(0.014); for (let i = 0; i < 26; i++) { const x = 5.7 + r() * 4.2, y = 1.3 + r() * 0.6; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + 0.15 + r() * 0.3), Y(y)); g.stroke(); } g.fillStyle = "rgba(255,226,180,.55)"; for (let i = 0; i < 9; i++) g.fillRect(X(6.7 - 0.45 + i * 0.03), Y(1.92 - i * 0.07), X(0.9 - i * 0.06), X(0.022));
  blob("#b3c3a2", [[-1, 1.7], [1.2, 2.1], [3.2, 1.75], [4.8, 1.5], [6.2, 1.1], [8, 1.25], [12, 0.95]]); blob("#7fa07c", [[-1, 1.15], [1.5, 1.45], [4, 1.2], [6.4, 0.75], [8.5, 0.85], [12, 0.55]]);
  // the road, wide in front, thin where it goes round the hill
  const mid: [number, number, number][] = [[rx, -0.1, 1.25], [rx - 0.1, 0.35, 0.95], [rx - 0.75, 0.75, 0.62], [rx - 0.6, 1.05, 0.42], [rx + 0.35, 1.28, 0.28], [rx + 0.2, 1.46, 0.18], [rx - 0.65, 1.6, 0.115], [rx - 1.15, 1.72, 0.07]], N = 90, pt = (t: number, k: number): number => { const q = t * (mid.length - 1), i = Math.min(mid.length - 2, Math.floor(q)), f = q - i, p = (j: number) => mid[Math.max(0, Math.min(mid.length - 1, j))][k]; return 0.5 * (2 * p(i) + (p(i + 1) - p(i - 1)) * f + (2 * p(i - 1) - 5 * p(i) + 4 * p(i + 1) - p(i + 2)) * f * f + (3 * p(i) - p(i - 1) - 3 * p(i + 1) + p(i + 2)) * f ** 3); }, band = (k0: number, k1: number, c: string) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= N; i++) g[i ? "lineTo" : "moveTo"](X(pt(i / N, 0) + pt(i / N, 2) * k0), Y(pt(i / N, 1))); for (let i = N; i >= 0; i--) g.lineTo(X(pt(i / N, 0) + pt(i / N, 2) * k1), Y(pt(i / N, 1))); g.fill(); }; band(-1.12, 1.12, "#e9d6b4"); band(-1, 1, "#6a625c"); g.fillStyle = "#f6e6c4"; for (let i = 0; i < 26; i++) { const a = i / 26, b = a + 0.018; g.beginPath(); for (const [t, k] of [[a, -0.045], [a, 0.045], [b, 0.045], [b, -0.045]]) g.lineTo(X(pt(t, 0) + pt(t, 2) * k), Y(pt(t, 1))); g.fill(); }
  const agave = (x: number, y: number, q: number, c: string) => { for (let j = -4; j <= 4; j++) leafShape(g, X(x), Y(y), X(q) * (1 - Math.abs(j) * 0.06), -P / 2 + j * 0.3, 0.11, c, "rgba(246,230,200,.35)"); }, coco = (x: number, y: number, q: number) => { g.strokeStyle = "#7a5a44"; g.lineCap = "round"; g.lineWidth = X(0.07 * q); g.beginPath(); g.moveTo(X(x), Y(y)); g.quadraticCurveTo(X(x + 0.1 * q), Y(y + 1.0 * q), X(x + 0.32 * q), Y(y + 1.75 * q)); g.stroke(); for (let j = 0; j < 9; j++) { const a = -P * 0.02 - (j / 8) * P * 0.96, bend = Math.cos(a); g.strokeStyle = j % 2 ? "#3f7a45" : "#5c9a55"; g.lineWidth = X(0.035 * q); g.beginPath(); const x0 = x + 0.32 * q, y0 = y + 1.75 * q; for (let t = 0; t <= 10; t++) { const u = t / 10; g[t ? "lineTo" : "moveTo"](X(x0 + bend * 0.85 * q * u), Y(y0 + (-Math.sin(a) * 0.55 * u - u * u * 0.55) * q)); } g.stroke(); for (let t = 2; t <= 10; t++) { const u = t / 10, px = x0 + bend * 0.85 * q * u, py = y0 + (-Math.sin(a) * 0.55 * u - u * u * 0.55) * q; for (const s of [-1, 1]) { g.lineWidth = X(0.018 * q); g.beginPath(); g.moveTo(X(px), Y(py)); g.lineTo(X(px + s * 0.05 * q + bend * 0.08 * q), Y(py - 0.17 * q * (1.1 - u * 0.5))); g.stroke(); } } } };
  coco(8.35, 0.75, 1.25); coco(9.05, 0.55, 1.0); coco(0.75, 1.15, 1.05); for (const [x, y, q, c] of [[0.5, 0.05, 1.05, "#5f7a5a"], [1.5, 0.0, 0.8, "#7f9a78"], [2.4, 0.1, 0.55, "#5f7a5a"], [6.9, 0.0, 0.85, "#5f7a5a"], [7.7, 0.0, 0.62, "#b9694a"], [9.4, 0.0, 1.0, "#6f8a68"], [2.0, 0.75, 0.3, "#6a8458"], [7.4, 0.62, 0.3, "#6a8458"]] as [number, number, number, string][]) agave(x, y, q, c); for (const [x, y, q] of [[1.05, 0.62, 0.075], [1.95, 0.42, 0.06], [7.2, 0.5, 0.07], [8.9, 0.42, 0.075], [9.75, 0.72, 0.06]]) bloom(g, X(x), Y(y), X(q), "#c2553c", "#f0c25a", 6, x); hummer(g, X(4.9), Y(3.05), m / 120, false, ["#1f5a4c", "#3f8a78", "#b9694a", "#f5eee1", "#174438"]); brush(g, w, h, 9, 0.9); };
/** The coast between the rental's town and the lagoon, where one may go for a day. */
const map: Draw = (g, w, h) => { g.fillStyle = "#e6ddc6"; g.fillRect(0, 0, w, h); const r = rng(12); g.fillStyle = "#86b4b0"; g.beginPath(); g.moveTo(0, h * 0.2); g.bezierCurveTo(w * 0.2, h * 0.3, w * 0.35, h * 0.12, w * 0.52, h * 0.22); g.bezierCurveTo(w * 0.7, h * 0.32, w * 0.82, h * 0.18, w, h * 0.27); g.lineTo(w, 0); g.lineTo(0, 0); g.fill(); g.strokeStyle = "#f7efdc"; g.lineWidth = h * 0.012; g.stroke(); g.strokeStyle = "rgba(247,239,220,.6)"; g.lineWidth = h * 0.004; for (let i = 0; i < 9; i++) { const x = r() * w * 0.9, y = h * (0.03 + r() * 0.13); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * 0.02, y - h * 0.01, x + w * 0.04, y); g.stroke(); }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const x = w * (0.29 + i * 0.05), y = h * (0.35 + j * 0.085); g.fillStyle = (i * 3 + j * 5) % 7 === 0 ? "#a9bb94" : ["#f3ead4", "#eadfc6", "#efe3c9"][(i + j) % 3]; g.fillRect(x, y, w * 0.043, h * 0.07); } for (let i = 0; i < 70; i++) { const x = r() < 0.5 ? r() * w * 0.24 : w * (0.78 + r() * 0.22), y = h * (0.38 + r() * 0.58); g.fillStyle = ["#a9bb94", "#93a97e", "#bccaa8"][i % 3]; g.beginPath(); g.arc(x, y, h * (0.012 + r() * 0.018), 0, 7); g.fill(); } g.lineCap = "round"; for (const [c, q] of [["#fbf5e6", 0.032], ["#c2613c", 0.018]] as [string, number][]) { g.strokeStyle = c; g.lineWidth = h * q; g.beginPath(); g.moveTo(-5, h * 0.82); g.bezierCurveTo(w * 0.2, h * 0.76, w * 0.3, h * 0.84, w * 0.5, h * 0.82); g.bezierCurveTo(w * 0.72, h * 0.8, w * 0.8, h * 0.9, w + 5, h * 0.8); g.stroke(); g.beginPath(); g.moveTo(w * 0.52, h * 0.82); g.lineTo(w * 0.525, h * 0.33); g.stroke(); }
  g.fillStyle = "#c2613c"; g.beginPath(); g.arc(w * 0.665, h * 0.52, h * 0.035, 0, 7); g.moveTo(w * 0.665 - h * 0.03, h * 0.535); g.lineTo(w * 0.665, h * 0.6); g.lineTo(w * 0.665 + h * 0.03, h * 0.535); g.fill(); g.fillStyle = "#fbf5e6"; g.beginPath(); g.arc(w * 0.665, h * 0.52, h * 0.013, 0, 7); g.fill(); g.textBaseline = "middle"; for (const [x, y, t, a] of [[0.13, 0.7, "Cenotes", "center"], [0.87, 0.72, "Laguna", "center"], [0.12, 0.44, "Las ruinas", "center"], [0.89, 0.45, "Aeropuerto", "center"]] as [number, number, string, CanvasTextAlign][]) { g.textAlign = a; g.font = `800 ${h * 0.05}px ${SANS}`; const q = g.measureText(t).width; g.fillStyle = "#fbf5e6"; g.beginPath(); g.roundRect(w * x - q / 2 - h * 0.02, h * y - h * 0.036, q + h * 0.04, h * 0.072, h * 0.02); g.fill(); g.fillStyle = "#27302c"; g.fillText(t, w * x, h * y + h * 0.003); } g.fillStyle = "#1f5a4c"; g.textAlign = "left"; g.font = `700 ${h * 0.1}px ${SERIF}`; g.fillText("Puerto Colibrí", w * 0.045, h * 0.93); g.fillStyle = "#f7efdc"; g.font = `italic 700 ${h * 0.06}px ${SERIF}`; g.textAlign = "center"; g.fillText("Mar Caribe", w * 0.72, h * 0.1); };
/** The travel poster: the temple on its cliff over the turquoise sea. */
const RUINS = photo(0, { up: 0.35, aged: 0.6 }), riviera: Draw = (g, w, h) => { RUINS(g, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "rgba(20,50,70,.45)"; g.shadowBlur = h * 0.012; g.fillStyle = "#fdf3d8"; fit(g, "Riviera Maya", w / 2, h * 0.115, w * 0.86, h * 0.13, SCRIPT); g.shadowBlur = 0; g.fillStyle = "#1f5a4c"; g.fillRect(0, h * 0.93, w, h * 0.07); g.fillStyle = "#f6ead0"; fit(g, "SOL · SELVA · MAR", w / 2, h * 0.966, w * 0.7, h * 0.034, SANS, "800"); };
export const rental: RoomSpec = {
  id: "car-rental", face: "n", h: 4.2, views: { front: 16, back: 13, left: 14 }, park: { back: 8 }, people, day: 8, exposure: 4.5, outside: 1.6, deep: 0.4, polish: 0.75,
  *build(R) {
    const { k, w, d } = R, IN = [-w / 2, -d / 2, w / 2, d / 2], lamp = (p: V3, q: number) => R.lamp(p, q);
    yield; const under = (x: number, y: number, z: number, kind: "enamel", o: Parameters<typeof pendant>[5]) => {
      pendant(Object.create(R, { h: { value: vaultAt(R, 10, x) } }), x, y, z, kind, o);
      const s = o?.size ?? 1, t = 0.045 * s + 0.084;
      k.lathe("gloss", x, y, z, [[0.013, t], [0.024, t], [0.021, t + 0.009], [0.018, 0.12 * s], [0.019, 0.123 * s], [0.049 * s, 0.144 * s]], 18, { tint: STONE, lm: 4 });
    };
    // ---- the shell: a wide window to the yard where the cars wait
    yield; const inn = entrance(R, { frame: OAK, leaf: OAK, h: 2.7, mat: hex("#5f7a68") }), shop = [{ x: 0.5, y: 0.5, w: 4.1, h: 2.75 }, { x: 9.4, y: 0.5, w: 4.1, h: 2.75 }], yard = { x: 9.75, y: 0.75, w: 3.7, h: 2.55 }, side = { x: 0.95, y: 0.75, w: 1.9, h: 2.75, arch: 0.6 }, L = { tint: [0.9, 0.88, 0.82] as RGB, mat: "plaster", dado: { h: 1.3, mat: "lacquer", tint: GLOSS, lm: 11, rail: BEAM }, skirt: { h: 0.12, tint: mul(BEAM, 0.7), mat: "lacquer" } };
    yield; wall(R, "back", [yard], L); yield; wall(R, "left", [side], L); yield; wall(R, "right", [], L); yield; wall(R, "front", [inn, ...shop], L); const win = { frame: BRONZE, sillTint: OLD }; for (const q of shop) windowIn(R, "front", q, { ...win, panes: [3, 2], sill: 0.12 }); yield; windowIn(R, "back", yard, { ...win, panes: [4, 2], sill: 0.14 }); yield; windowIn(R, "left", side, { ...win, panes: [2, 3], sill: 0.16 });
    yield; floor(R, "mosaico", { tint: hex("#969a8f") }); years(); yield; vaults(R, 10, { steel: BEAM }); R.wall("back", () => slatBlind(k, yard.x + yard.w / 2, yard.y + yard.h - 0.03, yard.w - 0.12, yard.h - 0.06, { up: 0.66, z: -0.12 })); for (const q of shop) R.wall("front", () => slatBlind(k, q.x + q.w / 2, q.y + q.h - 0.03, q.w - 0.12, q.h - 0.06, { up: 0.78, z: -0.12 }));
    // ---- the wall behind Andrés: green, the bird in brass light, the name, keys on their board; left the prices for a day
    yield; R.wall("back", () => {
      k.box("oak", 7, 1.36, 0.03, 3.3, 0.78, 0.045, { tint: mul(OAK, 0.8), lm: 12, bevel: 0.006, skip: "n" }); for (let i = 0; i < 16; i++) { const x = 5.6 + i * 0.187, row = i % 2, y = 1.93 - row * 0.26; rod(k, "brass", [[x, y, 0.05], [x, y - 0.004, 0.085], [x, y + 0.014, 0.09]], 0.004, { tint: BRASS, lm: 1, seg: 6, steps: 2 }); if (i % 5 === 3) continue; key(x, y, i); } k.rect("pic", [5.42, 1.4, 0.0535], [3.16, 0, 0], [0, 0.12, 0], { lm: 9, noCast: true, pic: R.pic(3.16, 0.12, (g, a, b) => { g.fillStyle = "#e9d2a8"; g.fillRect(0, 0, a, b); g.fillStyle = "#3a2c22"; g.textBaseline = "middle"; g.textAlign = "center"; g.font = `800 ${b * 0.6}px ${SANS}`; for (let i = 0; i < 16; i++) g.fillText(String(i + 1), a * (0.057 + i * 0.0592), b * 0.52); }, 330) });
      const nm = sign("Harbor Car Rental · Keys"); k.box("lacquer", 7, 2.42, 0.03, 4.9, 1.02, 0.045, { tint: GREEN, lm: 9, bevel: 0.01, skip: "n" }); k.rect("pic", [4.58, 2.45, 0.0535], [4.84, 0, 0], [0, 0.96, 0], { lm: 12, noCast: true, pic: R.pic(4.84, 0.96, (g, a, b) => { g.fillStyle = "#0f5a3f"; g.fillRect(0, 0, a, b); g.strokeStyle = "#e9d2a0"; g.lineWidth = b * 0.018; g.strokeRect(b * 0.05, b * 0.05, a - b * 0.1, b * 0.9); g.fillStyle = "#f6ead0"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, nm, a * 0.565, b * 0.42, a * 0.74, b * 0.5, SCRIPT); fit(g, "AUTOS  ·  CAMIONETAS  ·  SEGURO INCLUIDO  ·  GPS  ·  SILLAS PARA NIÑO", a * 0.565, b * 0.8, a * 0.74, b * 0.12, SANS, "800"); hummer(g, a * 0.1, b * 0.56, b / 190, false, ["#7fc0a8", "#f6ead0", "#d9694a", "#f6ead0", "#e0a83e"]); const r = rng(9); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,70,40,${0.08 + r() * 0.2})`; g.beginPath(); g.arc(r() < 0.7 ? (r() < 0.5 ? r() * a * 0.03 : a - r() * a * 0.03) : r() * a, r() < 0.6 ? b * (0.95 + r() * 0.05) : r() * b, b * (0.004 + r() * 0.014), 0, 7); g.fill(); } brush(g, a, b, 4, 0.8); }, 420) });
      for (const x of [5.2, 7, 8.8]) { gooseneck(k, x, 3.62, BEAM, { out: 0.55 }); R.lamp([x, 3.46, 0.55], 4.5, [1, 0.82, 0.6]); }
      // (what goes out today, what comes back; the contracts; his calendar)
      whiteboard(k, 4.05, 1.98, 0.72, 0.95, R.pic(0.72, 0.95, (g, a, b) => { g.fillStyle = "#f3f4f0"; g.fillRect(0, 0, a, b); g.textBaseline = "alphabetic"; g.fillStyle = "#1f3f7a"; g.font = `${b * 0.085}px ${HAND}`; g.fillText("Hoy salen", a * 0.07, b * 0.11); g.fillStyle = "#a8322a"; g.fillText("Regresan", a * 0.07, b * 0.6); g.fillStyle = "#26302c"; g.font = `${b * 0.062}px ${HAND}`; [["9:00  Compacto  · 4", 0.2], ["10:30  SUV · Fam. Uc", 0.285], ["12:00  Económico · 7", 0.37], ["16:00  Minivan ¡Silla!", 0.455], ["11:00  Mediano · 11", 0.69], ["17:00  Compacto · 2", 0.775], ["lavar el 6", 0.9]].forEach(([t, y]) => g.fillText(t as string, a * 0.07, b * (y as number))); g.strokeStyle = "#26302c"; g.lineWidth = b * 0.006; g.beginPath(); g.moveTo(a * 0.05, b * 0.183); g.lineTo(a * 0.72, b * 0.178); g.stroke(); g.fillStyle = "rgba(60,80,120,.08)"; g.fillRect(a * 0.5, b * 0.8, a * 0.4, b * 0.14); }, 460)); for (let i = 0; i < 3; i++) clipboard(R, 8.98 + (i % 2) * 0.0, 1.55 - 0, 0.012 + i * 0.012, 0.03 * (i - 1), { hang: true, title: "Contratos" });
      framed(k, 2.75, 2.12, 1.62, 1.5, R.pic(1.62, 1.5, menu("Tarifas por día", ["Económico|$650", "Compacto|$750", "Mediano|$950", "SUV|$1,400", "Minivan|$1,800", "Seguro incluido"], { bg: "#1b3d34", accent: "#e6c088", seed: 6 }), 380), OAK, { f: 0.022 }); R.lamp([2.75, 3.3, 0.6], 5); });
    yield; function number(i: number) {
      return R.pic(0.048, 0.045, (g, w, h) => {
        g.fillStyle = "#f3e4bf"; g.fillRect(-2, -2, w + 4, h + 4);
        g.fillStyle = "#1a3529"; g.textAlign = "center"; g.textBaseline = "middle";
        fit(g, String(i + 1), w / 2, h / 2, w * 0.91, h * 0.81, TALL, "700");
      }, 1600, "tag" + i);
    }
    yield; function key(x: number, y: number, i: number) {
      // Keep the ring on the peg. The tag is 37 by 66 mm.
      k.at(x, y + 0.008 * 0.65, 0.074, Math.sin(i * 5) * 0.18, () => {
        const metal = { tint: WHITE, lm: 2 };
        k.tube("chrome", Array.from({ length: 25 }, (_, j): V3 => [0.023 * Math.cos(j * P / 12), 0.023 * Math.sin(j * P / 12) - 0.031, 0]), 0.0024, 6, metal);
        const teeth = Array.from({ length: 12 }, (_, j): V3 => [-0.027 - (j % 2 ? 0.0035 : 0), -0.148 + 0.0044 * j, 0.0032]);
        k.grid("chrome", [teeth, teeth.map(([, v, z]): V3 => [-0.013, v, z])], { ...metal, flip: true });
        k.grid("brushed", [teeth.map(([u, v]): V3 => [u, v, 0.0001]), teeth], metal);
        soft(k, "rubber", -0.019, -0.102, 0, 0.035, 0.061, 0.018, { tint: BRONZE, lm: 5, seg: 12, rows: 8, e: 0.33 });
        for (const z of [-0.037, 0.037]) {
          k.tube("brass", [[z * 0.5, -0.079, 0], [z * 0.44, -0.04, -0.006], [z * 0.44, -0.033, 0.004], [z * 0.5, -0.079, 0.005]], 0.0026, 6, { tint: BRASS, lm: 2 });
        }
        k.box("leather", 0.027, -0.15, 0, 0.057, 0.102, 0.011, { tint: [GLOSS, CLAY, GOLD, BEAM][i % 4], lm: 6, skip: "n" });
        k.rect("pic", [0.005, -0.129, 0.0063], [0.044, 0, 0], [0, 0.041, 0], { pic: number(i), lm: 5 });
        soft(k, "brass", 0.021, -0.065, 0.005, 0.009, 0.009, 0.003, { ...metal, tint: BRASS, seg: 8, rows: 4, e: 1 });
      }, 0.65);
    }
    yield; function rentalForm(x: number, y: number, z: number, turn: number) {
      k.at(x, y, z, turn, () => {
        k.box("paper", 0, 0, 0, 0.205, 0.003, 0.285, { tint: STONE, skip: "tb", lm: 8 });
        k.rect("pic", [-0.1025, 0.003, 0.1425], [0.205, 0, 0], [0, 0, -0.285], { lm: 10, pic: R.pic(0.205, 0.285, (g, w, h) => {
          g.scale(w / 246, h / 342);
          g.fillStyle = "#f8f2e3"; g.fillRect(-2, -2, 250, 346);
          g.fillStyle = "#235245"; g.fillRect(-2, -2, 250, 45);
          g.fillStyle = "#ffebbe"; g.textBaseline = "middle";
          fit(g, "Contrato 218", 16, 22, 185, 26, TALL);
          hummer(g, 205, 21, 0.25, false, ["#dfa83c", "#e7b64f", "#fff4cd", "#f7e9b0", "#ffc360"]);
          g.fillStyle = "#242f30"; fit(g, "Compacto", 16, 65, 98, 16, SANS, "700");
          fit(g, "Seguro incluido", 130, 65, 98, 13, SANS);
          const r = rng(531);
          for (let j = 0; j < 12; j++) {
            const b = 82 + 14 * j;
            g.fillStyle = j % 3 ? "#848373" : "#254435";
            g.fillRect(15, b, 216, 1);
            for (let i = 0; i < 10; i++) g.fillRect(16 + i * 19, b + 4, 6 + r() * 12, 2.5);
          }
          g.fillStyle = "#24382c"; g.fillRect(15, 311, 100, 1); g.fillRect(137, 311, 94, 1);
          g.strokeStyle = "#2c437c"; g.lineWidth = 2; g.beginPath();
          for (let j = 0; j < 84; j++) g.lineTo(145 + j + 4 * Math.cos(0.72 * j), 306 - 28 * r() * Math.exp(-j / 26));
          g.stroke(); g.strokeStyle = "#b76044"; g.strokeRect(17, 266, 76, 26);
          g.fillStyle = "#b76044"; fit(g, "Reserva", 23, 279, 63, 18, TALL, "700");
        }, 1550, "rental-form") });
      });
    }
    yield; function handover(T: number) {
      const metal = { tint: WHITE, lm: 3 };
      k.at(-0.604, T, -2.554, -0.162, () => {
        k.box("leather", 0, 0, 0, 0.272, 0.011, 0.187, { tint: LEATHER, bevel: 0.005, lm: 10 });
        k.grid("leather", [[0.134, 0.092, 0.005], [0.135, 0.093, 0.021], [0.13, 0.088, 0.022], [0.124, 0.082, 0.011]].map(([u, v, h]) =>
          [[-u, h, v], [u, h, v], [u, h, -v], [-u, h, -v], [-u, h, v]]), { tint: mul(LEATHER, 0.77), lm: 6 });
        // The key for the empty fourth hook.
        k.at(-0.033, 0.011, 0, 0.51, () => {
          k.box("rubber", -0.005, 0, 0, 0.072, 0.016, 0.041, { tint: BRONZE, lm: 6, bevel: 0.007 });
          for (let j = 0; j < 3; j++) k.box("lacquer", (j - 1) * 0.016, 0.016, 0, 0.012, 0.002, 0.026, { tint: j ? hex("#494c47") : hex("#b54123"), lm: 3, bevel: 0.0007 });
          k.box("chrome", -0.065, 0.005, 0, 0.05, 0.004, 0.011, metal);
          for (let j = 0; j < 6; j++) k.box("brushed", -0.048 - j * 0.007, 0.005, 0.006, 0.004, 0.004, j % 3 === 1 ? 0.007 : 0.004, metal);
          k.tube("chrome", Array.from({ length: 25 }, (_, i): V3 => {
            const a = i * P / 12;
            return [0.049 + 0.02 * Math.cos(a), 0.0065 - Math.cos(a) * 0.003, 0.02 * Math.sin(a)];
          }), 0.0022, 6, metal);
        });
        k.at(0.063, 0.011, -0.006, -0.19, () => {
          k.box("leather", 0, 0, 0, 0.061, 0.006, 0.103, { tint: BEAM, lm: 6, bevel: 0.002 });
          k.rect("pic", [-0.024, 0.0067, 0.036], [0.048, 0, 0], [0, 0, -0.045], { pic: number(3), lm: 6 });
          k.lathe("brass", -0.019, 0.006, -0.025, [[0.006, 0], [0.006, 0.002], [0.003, 0.002], [0.003, 0]], 14, { tint: BRASS, lm: 3 });
        });
        putAway(k, () => k.tube("brass", [[0.049, 0.006, -0.034], [0.045, 0.01, -0.034], [0.029, 0.01, -0.03], [0.025, 0.006, -0.029], [0.029, 0.002, -0.029], [0.035, 0.003, -0.03]], 0.0016, 6, { tint: BRASS, lm: 2 }));
        // The small link was buried in the leather. It turns up through the eye.
        lay(k, topOf(k, 0, 0.011, 0), () => {
          rod(k, "brass", [[0.049, 0.017, -0.034], [0.048, 0.023, -0.034], [0.03, 0.022, -0.031], [0.024, 0.018, -0.03], [0.024, 0.013, -0.03], [0.031, 0.013, -0.031], [0.036, 0.018, -0.032]], 0.0012, { tint: BRASS, seg: 8, steps: 4 });
          k.at(-0.033, 0.011, 0, 0.51, () => {
            for (const i of [0, 1]) label(k, R.pic(0.01, 0.022, (g, w, h) => {
              g.scale(w / 40, h / 88);
              g.fillStyle = "#414344"; g.fillRect(0, 0, 40, 88);
              g.lineWidth = 3; g.strokeStyle = g.fillStyle = "#eee7d9";
              g.beginPath(); g.arc(20, 42, 8, P, 0); g.stroke();
              g.fillRect(10, 41 + i * 4, 20, 13);
              g.fillStyle = "#4b504c"; g.fillRect(18, 45 + i * 4, 4, 7);
            }, 3250), i * 0.016, 0.0184, 0, 0.01, 0.022);
          });
        });
        shade(k, 0, 0, 0, 0.268, 0.184, 0, 0.72);
      });
      k.at(-0.265, T, -2.595, -0.18, () => {
        k.box("leather", 0, 0, 0, 0.231, 0.009, 0.318, { tint: BEAM, lm: 10, bevel: 0.004 });
        rentalForm(0, 0.009, 0.005, 0.022);
        k.box("brushed", 0, 0.012, -0.144, 0.092, 0.005, 0.016, { ...metal, bevel: 0.002 });
        k.tube("chrome", [[-0.037, 0.017, -0.141], [-0.037, 0.016, -0.117], [0.037, 0.016, -0.117], [0.037, 0.017, -0.141]], 0.002, 6, metal);
        shade(k, 0, 0, 0, 0.23, 0.318, 0, 0.7);
      });
      k.at(-0.073, T + 0.006, -2.536, -0.31, () => {
        turned(k, "lacquer", [0, 0, -0.072], [0, 0, 0.055], [[0, 0], [0.006, 0], [0.006, 0.89], [0.005, 1]], 12, { tint: GREEN, lm: 5 });
        turned(k, "brushed", [0, 0, 0.055], [0, 0, 0.071], [[0.005, 0], [0.001, 1]], 12, metal);
        k.tube("chrome", [[0, 0.005, -0.06], [0, 0.009, -0.06], [0, 0.008, -0.023]], 0.0015, 6, metal);
      });
    }
    yield; function gps(i: number, T: number) {
      k.at(-0.98 + i * 0.219, T, -3.015 + Math.sin(i * 3.8) * 0.046, 0.45 - 0.14 * i, () => {
        k.lathe("rubber", 0, 0, 0, [[0.049, 0], [0.05, 0.007], [0.041, 0.013], [0.014, 0.019], [0.012, 0.065]], 20, { tint: BRONZE, lm: 6 });
        const face = (z: number, u: number, v: number) => [-v, v].map(b => [-u, u].map((x): V3 => [x, 0.089 + b * 0.94 + z * 0.34, z * 0.94 - b * 0.34]));
        const edge = (z: number, x: number, y: number) => {
          const [[a, b], [c, d]] = face(z, x, y);
          return [a, b, d, c, a];
        };
        k.grid("rubber", face(-0.014, 0.078, 0.048), { tint: BRONZE, lm: 5, flip: true });
        k.grid("lacquer", [edge(-0.014, 0.078, 0.048), edge(-0.007, 0.084, 0.054), edge(0.008, 0.084, 0.054), edge(0.011, 0.081, 0.051), edge(0.011, 0.074, 0.044)], { tint: BRONZE, lm: 6 });
        k.grid("pic-lit", face(0.011, 0.074, 0.044), { tint: [0.27, 0.29, 0.27], noCast: true, lm: 1, pic: R.pic(0.148, 0.088, (g, w, h) => {
          g.scale(w / 148, h / 88);
          g.fillStyle = "#e3d4b8"; g.fillRect(-2, -2, 152, 92);
          g.save(); g.translate(72, 44); g.rotate(0.52 - i * 0.47);
          g.fillStyle = "#82a960"; g.fillRect(-40, -44, 21, 14); g.fillRect(8, 24, 28, 17);
          g.fillStyle = "#48bfd3"; g.fillRect(46, -100, 80, 200);
          g.fillStyle = "#fffdf1";
          for (let j = -95; j <= 43; j += 13) g.fillRect(j, -90, 2, 180);
          for (let j = -85; j <= 90; j += 15) g.fillRect(-100, j, 145, 2);
          g.strokeStyle = "#2e56aa"; g.lineWidth = 6; g.beginPath(); g.moveTo(-24, 90); g.lineTo(-24, -10); g.lineTo(24, -10); g.lineTo(24, -100); g.stroke();
          g.fillStyle = "#bb2b13"; g.beginPath(); g.arc(-24, 7, 7, 0, P * 2); g.fill(); g.restore();
          g.fillStyle = "#15433b"; g.fillRect(-2, -2, 152, 16);
          g.fillStyle = "#ffffff"; g.fillRect(5, 5, 37, 3); g.fillRect(121, 5, 19, 3);
        }, 1240) });
        roundShade(k, 0, 0, 0, 0.049, 0.7);
      });
    }

    // ---- the counter
    yield; { const cz = -2.89, W = 5, D = 0.82, top = 1.05, F = cz + D / 2, B = cz - D / 2, t = (i: number) => mul(OAK, 0.94 + ((i * 7) % 5) * 0.03); k.box("oak", 0, top - 0.065, -2.8, W + 0.04, 0.065, 1.04, { tint: OLD, lm: 22, bevel: 0.01, skip: "" }); k.box("oak", 0, 0.09, cz, W - 0.16, top - 0.155, D - 0.16, { tint: mul(OLD, 0.7), lm: 7, skip: "tb" }); k.box("rubber", 0, 0, cz, W - 0.2, 0.09, D - 0.2, { tint: [0.03, 0.03, 0.03], lm: 4, skip: "tb" });
      // (its front: boards from old crates between angle irons, some still with a stencil)
      for (let j = 0; j < 6; j++) { const y = 0.1 + j * 0.147, hh = 0.14; for (const [q, n] of [["f", 4], ["r", 1], ["l", 1]] as [string, number][]) for (let i = 0; i < n; i++) { const c = mul([[0.52, 0.34, 0.2], [0.42, 0.27, 0.16], [0.6, 0.41, 0.25], [0.36, 0.44, 0.38]][(j * 3 + i * 5 + (q === "r" ? 2 : 0)) % 4] as RGB, 0.95 + ((i + j) % 3) * 0.05), O = { tint: c, lm: 8, bevel: 0.003, off: [i * 0.7 + j * 0.3, j * 0.9] as [number, number] }; if (q === "f") k.box("oak", -W / 2 + 0.05 + ((W - 0.1) * (i + 0.5)) / n, y, F - 0.065, (W - 0.1) / n - 0.006, hh, 0.024, { ...O, skip: "n" }); else k.at((q === "r" ? 1 : -1) * (W / 2 - 0.059), y + 0.004, cz - 0.006, (q === "r" ? 1 : -1) * P / 2, () => k.box("oak", 0, 0, 0, D - 0.1, hh, 0.024, { ...O, skip: "n" })); } } for (const x of [-W / 2 + 0.05, -1.23, 0, 1.23, W / 2 - 0.05]) { k.box("steel", x, 0.085, F - 0.05, 0.05, top - 0.15, 0.012, { tint: BEAM, lm: 3, bevel: 0.002, skip: "n" }); for (const y of [0.2, 0.55, 0.9]) k.box("steel", x, y, F - 0.043, 0.014, 0.014, 0.006, { tint: [0.6, 0.6, 0.6], lm: 0.6, bevel: 0.003, skip: "n" }); } k.rect("pic-lit", [1.45, 0.42, F - 0.0522], [0.75, 0, 0], [0, 0.2, 0], { lm: 0.4, noCast: true, tint: [0.2, 0.2, 0.2], pic: inner(R.pic(0.75, 0.2, painted("RECEPCIÓN", "#3a2618", TALL), 450), 0.0005) });
      laptop(k, 1.2, top, -2.95, P, {});
      const start = k.pieces.length;
      register(R, 1.95, top, -2.88, P, { tint: BRONZE, lines: ["Contrato 218", "3 × Compacto|2,250", "Conductor extra|0"] }); cardReader(k, 1.6, top, -2.5, 0.15);
      sale(R, start, 1.95, top, -2.88, "Contrato 218", "$ 2,250", "Renta");
      receipts(R, 2.28, top, -2.7, P - 0.2, { tint: BRONZE }); codeStand(R, 0.1, top, -2.48, 0.1, "Reserva", { bg: "#fff1d2" }); deskThings(k, 0.72, top, -2.62, 0.3, ["pens", "stamp"], GREEN); phone(k, 0.62, top, -3.05, P + 0.2, hex("#d9cdb2")); for (let i = 0; i < 3; i++) gps(i, top); powerStrip(k, -0.2, -3.45, 0, [[0.3, 0.2]]); handCard(R, -1.02, top, -2.42, "Licencia y\ntarjeta, por favor", { w: 0.2, h: 0.11, rot: -0.1 }); for (let i = 0; i < 2; i++) { k.box("leather", -1.4 + i * 0.31, top, -2.62 + i * 0.03, 0.23, 0.012, 0.31, { tint: [GREEN, CLAY][i], lm: 8, bevel: 0.004 }); rentalForm(-1.4 + i * 0.31, top + 0.012, -2.62 + i * 0.03, i ? 0.034 : -0.017); }
      handover(top);
      lay(k, topOf(k, 0.5, top, -2.5), () => {
        k.lathe("brass", 0.5, top, -2.5, [[0.005, 0.051], [0.004, 0.058], [0.015, 0.06], [0.016, 0.063], [0.013, 0.065], [0, 0.066]], 24, { tint: BRASS });
        k.at(0.62, top, -3.05, P + 0.2, () => {
          for (let i = 0; i < 13; i++) k.rect("rubber", [i * 0.009 - 0.019, 0.035, -0.0906], [-0.004, 0, 0], [0, 0.025, 0], { tint: BRONZE });
          k.box("rubber", -0.061, 0.014, -0.096, 0.026, 0.014, 0.012, { tint: BRONZE, bevel: 0.002 });
          rod(k, "rubber", [[-0.061, 0.021, -0.102], [-0.061, 0.017, -0.123], [-0.049, 0.006, -0.137], [-0.022, 0.003, -0.14], [0.012, 0.003, -0.134]], 0.0026, { tint: BRONZE, steps: 4, seg: 8 });
          k.lathe("rubber", 0.012, 0, -0.134, [[0.014, 0], [0.011, 0.004], [0, 0.004]], 16, { tint: BRONZE });
        });
      });
      posy(k, -2.05, top, -2.8, CLAY, GOLD, 5, 1.8); k.lathe("brass", 0.5, top, -2.5, [[0.04, 0], [0.042, 0.008], [0.036, 0.03], [0.012, 0.042], [0.006, 0.05], [0, 0.055]], 18, { tint: BRASS, lm: 6 });  for (const x of [-0.85, 0.85]) stool(k, x, -1.75, 0.74, mul(OAK, 0.8), { seat: "leather", seatTint: GREEN, r: 0.18 }); for (const [x, y, z] of [[-2.05, 2.35, -2.75], [2.1, 2.35, -2.75]]) under(x, y, z, "enamel", { size: 1.5, power: 9, tint: GREEN, inner: [0.46, 0.44, 0.40] }); }
    // ---- the living room: equipales round a low table on a palm mat
    yield; k.rect("petate", [-4.45, 0.006, 1.6], [2.3, 0, 0], [0, 0, -2.2], { lm: 18, tint: [1.0, 0.88, 0.68], noCast: true }); for (const [x, z] of SEATS) equipal(k, x, z, look(x, z, ...T), { leather: LEATHER }); yield; drumTable(k, T[0], T[1], 0.44, 0.42, { mat: "boards", tint: OAK, foot: "oak" }); yield; posy(k, -3.42, 0.42, 0.62, STONE, CLAY, 9, 1.5); yield; cup(k, -3.6, 0.42, 0.32, STONE, { fill: [0.05, 0.022, 0.01], turn: 1 }); yield; cup(k, -3.02, 0.42, 0.7, hex("#a7b596"), { fill: [0.62, 0.38, 0.2], turn: 3 }); k.at(-3.2, 0.42, 0.28, 0.4, () => { k.box("paper", 0, 0, 0, 0.42, 0.004, 0.28, { tint: WHITE, lm: 8 }); k.rect("pic", [-0.205, 0.0045, 0.135], [0.41, 0, 0], [0, 0, -0.27], { pic: R.pic(0.41, 0.27, map, 480), lm: 12, noCast: true }); });
    // (water with lime, where they have been sitting for a while; a list of what to see; what stands there touches the table)
    yield; glass(k, -3.46, 0.42, 0.24, 0.032, 0.12, [0.72, 0.8, 0.62]); yield; glass(k, -3.12, 0.42, 0.86, 0.032, 0.12, [0.72, 0.8, 0.62]); for (const [x, z] of [[-3.46, 0.24], [-3.12, 0.86], [-3.6, 0.32], [-3.02, 0.7], [-3.42, 0.62]]) roundShade(k, x, 0.4205, z, 0.045, 0.6); yield; onTop(k, "ring", -3.62, 0.4203, 0.78, 0.26, 0.26, 1, 0.8); yield; shade(k, -3.2, 0.4203, 0.28, 0.42, 0.28, 0.4, 0.5, 0.02);
    yield; toyCar(-1.75, 1.05, -2.42, 0.5);
    /** The first car of the house, as a toy: its paint knocked off at the corners. */
    yield; function toyCar(x: number, y: number, z: number, rot: number) { const c = hex("#c2452e"); roundShade(k, x, y + 0.0004, z, 0.085, 0.75); k.at(x, y, z, rot, () => { soft(k, "gloss", 0, 0.014, 0, 0.21, 0.052, 0.09, { tint: c, lm: 6, e: 0.6, ev: 0.5, seg: 26, rows: 8 }); soft(k, "gloss", -0.012, 0.055, 0, 0.112, 0.046, 0.078, { tint: c, lm: 5, e: 0.55, ev: 0.6, seg: 24, rows: 7 }); for (const s of [-1, 1]) { k.box("gloss", -0.012, 0.067, s * 0.0372, 0.072, 0.02, 0.003, { tint: [0.03, 0.04, 0.045], lm: 1, bevel: 0.001 }); for (const q of [-0.066, 0.064]) { turned(k, "rubber", [q, 0.019, s * 0.034], [q, 0.019, s * 0.046], WHEEL, 16, { tint: [0.03, 0.03, 0.03], lm: 1 }); turned(k, "steel", [q, 0.019, s * 0.044], [q, 0.019, s * 0.0475], HUB, 12, { tint: [0.75, 0.75, 0.74], lm: 1 }); } soft(k, "glow", 0.103, 0.034, s * 0.027, 0.006, 0.012, 0.012, { tint: [0.7, 0.66, 0.5], lm: 1, e: 1, seg: 8, rows: 5, noCast: true }); } k.box("steel", 0.106, 0.018, 0, 0.005, 0.009, 0.08, { tint: [0.7, 0.7, 0.7], lm: 1, bevel: 0.002 }); }); }
    /** A garage for thirty years: oil that no soap gets out, tyres that turned here, what the chairs and the trolley jack knocked off the green paint. */
    yield; function years() {
      onFloor(k, "oil", 3.3, 2.4, 1.1, 0.9, 0.4, 0.9); onFloor(k, "oil", -5.6, -2.7, 1.3, 1.1, 1.2, 1); onFloor(k, "stain", -5.2, 3.2, 1.1, 0.9, 0.7, 0.9); onFloor(k, "wheels", 0.6, 2.2, 3.4, 1.7, 0.72, 0.9); onFloor(k, "wheels", 3.3, 3.4, 3.2, 1.5, -0.2, 0.8); onFloor(k, "path", 0, 2.6, 4.4, 1.6, P / 2, 0.9); onFloor(k, "path", 0, -1.55, 4.6, 1.1, 0, 0.9); onFloor(k, "scuffs", -0.85, -1.6, 1.1, 0.9, 0.4, 0.8); onFloor(k, "scuffs", 0.85, -1.6, 1.1, 0.9, 1.9, 0.8); onFloor(k, "cracks", -1.3, 3.1, 1.3, 1.3, 0.3, 0.7);
      R.wall("back", () => { chips(k, 0.4, 4.2, 0.55, 26, [0.72, 0.7, 0.62], 4, 0.3); chips(k, 9.8, 13.6, 0.4, 16, [0.72, 0.7, 0.62], 8, 0.25); onWall(k, "hands", 4.25, 1.15, 0.7, 0.5, 0.7); onWall(k, "crack", 4.6, 3.35, 1.1, 0.4, 0.7); }); R.wall("left", () => { chips(k, 5.6, 9.6, 0.6, 24, [0.72, 0.7, 0.62], 11, 0.28); onWall(k, "runs", 6.9, 3.3, 0.6, 1.2, 0.5); onWall(k, "hands", 9.55, 1.2, 0.4, 0.7, 0.6); }); R.wall("front", (_, len) => { for (const s of [-1, 1]) onWall(k, "hands", len / 2 + s * 1.42, 1.14, 0.36, 0.7, 0.8); }); R.wall("right", () => underCold(k, 9.1, 3.2, 3));
      onTop(k, "hands", -0.4, 1.0503, -2.55, 3.6, 0.42, 0, 0.8); onTop(k, "ring", 1.2, 1.0504, -2.5, 0.3, 0.3, 2, 0.8); void overhead;
    }
    // ---- the car on its stage, the painted road behind it
    yield; { const X = 5.3, Z = -0.72, W = 2.1, D = 4.0; k.rect("concreto", [X - 1.25, 0.003, Z + 2.25], [2.5, 0, 0], [0, 0, -4.5], { lm: 20, noCast: true, tint: [0.82, 0.82, 0.8] }); const li = { tint: [0.84, 0.82, 0.74] as RGB, lm: 8, noCast: true }; for (const s of [-1, 1]) k.rect("lacquer", [X + s * 1.12 - 0.05, 0.0045, Z + 2.2], [0.1, 0, 0], [0, 0, -4.4], li); k.rect("lacquer", [X - 1.07, 0.0045, Z - 2.1], [2.14, 0, 0], [0, 0, -0.1], li); k.rect("pic-lit", [X - 0.62, 0.0048, Z + 2.18], [0.62, 0, 0], [0, 0, -0.42], { lm: 0.4, noCast: true, tint: [0.32, 0.31, 0.28], pic: inner(R.pic(0.62, 0.42, painted("01", "#ffffff", TALL), 300)) });
      // (the tray for the oil that still drips, wedges at a wheel, cones)
      k.box("steel", X + 0.05, 0.004, Z - 0.95, 0.62, 0.03, 0.44, { tint: [0.3, 0.31, 0.32], lm: 4, bevel: 0.006, skip: "" }); cone(k, X - 1.42, Z + 2.0, 0.46); cone(k, X - 1.42, Z - 1.98, 0.46); R.solids.push([X - 1.58, Z + 1.85, X - 1.26, Z + 2.15], [X - 1.58, Z - 2.13, X - 1.26, Z - 1.83]); beachCar(R, X, 0.004, Z, 0.06, { paint: hex("#bf4f36"), plate: "RAC · 01" }); R.solids.push([X - W / 2, Z - D / 2, X + W / 2, Z + D / 2]); }
    yield; R.wall("right", (_, len) => { k.rect("pic", [0.004, 0.1, 0.006], [len - 0.008, 0, 0], [0, 4.1, 0], { pic: R.pic(len, 4.1, road(len, 4.1, 4.6), 235), lm: 14 }); spots(k, 1.2, 8.8, 3.92, 1.5, -1, 7, lamp, { power: 11, up: 0.27 }); minisplit(k, 9.1, 3.25); });
    // ---- leaflets, brochures, seats for children, water
    // Fold the pairs of printed faces over a common ridge. Both feet rest on the shelf.
    yield; carousel(k, 2.8, 0.3, { wood: mul(OLD, 1.5), boards: [[0.36, 0.42], [0.72, 0.37], [1.06, 0.31]] }, (j, y, r) => {
      const n = Math.round(r * 15), q = r - 0.085;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * P * 2;
        k.at(Math.cos(a) * q, y, Math.sin(a) * q, P / 2 - a, () => {
          for (const s of [-1, 1]) k.grid("pic", [
            [[-0.05 * s, 0, s * 0.04], [0.05 * s, 0, s * 0.04]],
            [[-0.05 * s, 0.21, 0], [0.05 * s, 0.21, 0]]
          ], { pic: leaflet((i + j * 2) % 5), lm: 7 });
        });
      }
    });
    yield; soft(k, "brass", 2.8, 1.55, 0.3, 0.05, 0.05, 0.05, { tint: BRASS, lm: 2, e: 1, seg: 10, rows: 6 });
    yield; function leaflet(i: number) { const [t, a, b] = [["Cenotes", "#2f7a80", "#bfe0d6"], ["Ruinas", "#a8623c", "#f0d6a8"], ["Laguna", "#3f8f92", "#f3e3c0"], ["Selva", "#3f6a48", "#cfdcae"], ["Playas", "#d08a4a", "#fbecc8"]][i]; const p = photo([1, 0, 2, 4, 3][i] as Photo, { aged: 0.15 }); return R.pic(0.1, 0.21, (g, w1, h1) => { p(g, w1, h1); g.fillStyle = a; g.fillRect(0, h1 * 0.06, w1, h1 * 0.24); g.fillRect(0, h1 * 0.93, w1, h1 * 0.07); void b; g.fillStyle = "#fff7e6"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, w1 / 2, h1 * 0.18, w1 * 0.86, h1 * 0.13, SERIF, "700"); }, 900, "leaflet" + i); }
    yield; rack(k, 2.6, 4.3, P, 0.72, 1.32, 0.32, 3, { wood: BEAM, mat: "lacquer" }, (j, y, z, x0, x1) => { for (let i = 0; i < 4; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / 4; k.grid("pic", [[[x - 0.07, y + 0.004, z + 0.012], [x + 0.07, y + 0.004, z + 0.012]], [[x - 0.07, y + 0.29, z - 0.05], [x + 0.07, y + 0.29, z - 0.05]]], { pic: leaflet((i * 2 + j) % 5), lm: 8 }); k.grid("lacquer", [[[x + 0.07, y + 0.004, z + 0.002], [x - 0.07, y + 0.004, z + 0.002]], [[x + 0.07, y + 0.29, z - 0.06], [x - 0.07, y + 0.29, z - 0.06]]], { tint: STONE, lm: 3 }); } });
    yield; { const X = 4.35, Z = 4.52; k.box("oak", X, 0.36, Z, 1.7, 0.05, 0.5, { tint: OAK, lm: 14, bevel: 0.008, skip: "" }); for (const s of [-1, 1]) k.box("oak", X + s * 0.72, 0, Z, 0.05, 0.36, 0.44, { tint: mul(OAK, 0.86), lm: 6, bevel: 0.006 }); R.solids.push([X - 0.86, Z - 0.28, X + 0.86, 5]); childSeat(X - 0.42, 0.41, Z + 0.02, P + 0.2, GREEN); childSeat(X + 0.4, 0.41, Z + 0.02, P - 0.25, CLAY); }
    yield; function childSeat(x: number, y: number, z: number, rot: number, tint: RGB) { k.at(x, y, z, rot, () => { soft(k, "lacquer", 0, 0, 0.0, 0.42, 0.13, 0.42, { tint: [0.06, 0.06, 0.065], lm: 7, e: 0.4, seg: 24, rows: 6 }); soft(k, "weave", 0, 0.1, 0.06, 0.33, 0.1, 0.34, { tint, lm: 10, e: 0.35, seg: 22, rows: 7 }); soft(k, "lacquer", 0, 0.08, -0.17, 0.4, 0.62, 0.13, { tint: [0.06, 0.06, 0.065], lm: 7, e: 0.4, ev: 0.35, seg: 24, rows: 8 }); soft(k, "weave", 0, 0.16, -0.1, 0.3, 0.36, 0.1, { tint, lm: 9, e: 0.35, seg: 22, rows: 7 }); soft(k, "weave", 0, 0.52, -0.1, 0.27, 0.17, 0.1, { tint: mul(tint, 0.8), lm: 8, e: 0.45, seg: 20, rows: 6 }); for (const s of [-1, 1]) { soft(k, "weave", s * 0.185, 0.14, 0.03, 0.075, 0.15, 0.32, { tint: mul(tint, 0.85), lm: 8, e: 0.5, seg: 18, rows: 6 }); soft(k, "weave", s * 0.165, 0.46, -0.05, 0.075, 0.22, 0.19, { tint: mul(tint, 0.85), lm: 8, e: 0.5, seg: 18, rows: 6 }); k.tube("linen", [[s * 0.06, 0.5, -0.048], [s * 0.05, 0.36, -0.042], [s * 0.018, 0.24, 0.03]], 0.011, 6, { tint: [0.05, 0.05, 0.05], lm: 3 }); } k.box("lacquer", 0, 0.2, 0.05, 0.05, 0.05, 0.02, { tint: hex("#a8322a"), lm: 2, bevel: 0.006, skip: "" }); }); }
    yield; garrafon(k, -6.2, -4.2, 0.15, { stand: OAK, clear: true });
    // ---- the wall with the map, the poster, plants, lamps
    yield; R.wall("left", () => { framed(k, 5.4, 2.05, 2.4, 1.6, R.pic(2.4, 1.6, map, 330), OAK, { f: 0.028, mount: 0.0 }); framed(k, 8.35, 1.95, 1.05, 1.5, R.pic(1.05, 1.5, riviera, 360), OAK, { mount: 0.07, f: 0.02 }); socket(k, 7.1, 0.35); spots(k, 3.9, 9.3, 3.92, 1.25, -1, 5, lamp, { power: 9, up: 0.27 }); for (const [i, x] of [1.35, 1.9, 2.45].entries()) { pot(k, x, -0.02, 0.085, 0.14, [STONE, CLAY, SAND][i], { y: 0.755 }); if (i === 1) aloe(k, x, 0.875, -0.02, 0.24, 5); else trailing(k, x, 0.88, 0, 0.42, i + 14, { out: P / 2, vines: 6 }); } });
    yield; pot(k, 5.8, 3.6, 0.31, 0.52, STONE); yield; within(k, IN, () => palm(k, 5.8, 0.47, 3.6, 2.1, 7)); yield; pot(k, -2.9, -4.2, 0.27, 0.46, CLAY); yield; within(k, IN, () => snake(k, -2.9, 0.41, -4.2, 1.05, 8)); yield; pot(k, -6.45, 4.4, 0.28, 0.48, STONE); yield; within(k, IN, () => palm(k, -6.45, 0.43, 4.4, 1.9, 3)); R.solids.push([-6.75, 4.1, -6.15, 4.7]);
    yield; under(-3.3, 2.3, 0.5, "enamel", { size: 2.1, power: 15, tint: GREEN, inner: [0.46, 0.44, 0.40] }); under(0.2, 2.75, 1.9, "enamel", { size: 1.8, power: 12, tint: GREEN, inner: [0.46, 0.44, 0.40] });
    yield; suitcase(k, -1.5, 0, 1.75, 0.5, { tint: hex("#2f6f78"), pull: 0.35 }); yield; suitcase(k, -1.32, 0, 1.32, 0.25, { tint: SAND, w: 0.36, h: 0.5 }); R.solids.push([-1.75, 1.15, -1.1, 1.95]);
    // ---- the corner that is still a workshop
    yield; toolChest(k, -5.0, -4.7, 0); yield; jack(k, -6.45, -2.55, P / 2 + 0.25); yield; tyres(k, -6.55, -1.55, 4); yield; tyres(k, -6.5, -3.3, 2); R.solids.push([-5.4, -4.95, -4.6, -4.45], [-6.9, -1.9, -6.2, -1.2], [-6.95, -3.65, -6.15, -2.2]); k.lathe("clay", -4.86, 0.866, -4.7, [[0.036, 0], [0.04, 0.09], [0.036, 0.092], [0.033, 0.02]], 14, { tint: SAND, lm: 3 }); yield; soft(k, "weave", -5.12, 0.866, -4.66, 0.24, 0.035, 0.18, { tint: hex("#a8432e"), lm: 6, e: 0.8, seg: 18, rows: 5, at: (p, u) => [p[0], p[1] + 0.01 * Math.sin(u * 25), p[2]] });
    yield; R.wall("back", () => { toolBoard(k, 1.2, 1.95, 1.2, 0.82); plates(R, [[0.5, 3.05, "YAX 417", "#e9e4d2", "#1f4f3f"], [0.92, 2.78, "MAR 08", "#d9a92e", "#26221c"], [1.32, 3.08, "SOL 223", "#dfe6e2", "#8a2f26"], [1.7, 2.8, "PTO 91", "#2f6f78", "#f3ead2"], [0.52, 2.72, "LUZ 5", "#8a2f26", "#f3ead2"], [2.05, 3.3, "SAL 640", "#e9e4d2", "#26221c"], [1.72, 3.34, "K 1178", "#b9b4a2", "#26302c"]]); duct(k, [[4.52, 1.3], [4.52, 3.9]]); extinguisher(R, 9.5); }); R.wall("front", () => { exitSign(R, 7, 3.02, { w: 0.42 }); }); R.wall("left", () => { calendar(R, 9.42, 1.95, { from: "Llantera El Tope", w: 0.28 }); papers(R, 7.2, 1.9, 4, 7, { w: 0.3, notes: ["Llanta de\nrefacción: SUV", "Seguro:\nllamar 9 h", "Aceite\n12,000 km", "Llaves del 4\n¿Dónde?"] }); });
    yield; fan(R, 0, -0.4, { blades: OLD, drop: 0.7 });
    R.detail = phone => curves(k, phone);
  },
};
