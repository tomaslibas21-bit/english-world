// Gimnasio Colibrí (gym). A boxing gym of the neighbourhood in what was a net store by the avenue: whitewashed walls, black steel, a hummingbird
// over the whole west wall (small, light, eighty beats a second: their idea of a boxer), the ring in the middle, and in light what Mónica says
// at every last lift: "¡Una más!". It has been used hard for thirty years: the oil paint round the walls is scuffed, tape holds the ropes, everything
// has been mended once. Colours: white, petrol, a red like the old gloves on their hooks. Water beside the changing rooms (s35).
import type { Spot } from "../folk";
import { hummer } from "./art";
import { biro, code, coffee, cover, label, lay, putAway, topOf } from "./mostrador";
import { rng } from "../kit";
import { bin, bolts, camera, clipboard, evacuation, exitSign, extinguisher, handCard, wallFan } from "./details";
import { bench, cup, framed, garrafon, minisplit, pot, shelf, socket, till } from "./furniture";
import { fig, kentia, monstera, snake, within } from "./greens";
import { SERIF, TALL, fit, painted, plaque, sign } from "./letters";
import { coldcase } from "./machines";
import { form, lockers, monitor, papers, pens, sheetSign } from "./office";
import { door, entrance, fan, floor, pendant, wall, windowIn } from "./parts";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec, type V3 } from "./set";
import { rod, soft } from "./shapes";
import { ball, barbell, bagFrame, benchPress, dumbbell, dumbbellRack, gloves, gymMat, kettlebell, plateTree, ring, steps, towelRolls, treadmill, wallBars } from "./sport";
import { hanging } from "./store";

const LIME = hex("#f4eee2"), OAK: RGB = [0.52, 0.33, 0.18], PETROL = hex("#1f6f7a"), DARK = hex("#123c44"), RED = hex("#c6382c"), BLACK: RGB = [0.03, 0.03, 0.034], STONE = hex("#ebe5d8"), SAND = hex("#d9c4a0"), DAY: RGB = [1, 0.92, 0.8];
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, seat: number | undefined, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, ...(seat === undefined ? {} : { seat }), t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  // two on the treadmills, looking out at the trees
  at("luis", -1.55, -4.75, P, "walkA", undefined, { top: "#e6e2d6", bottom: "#2b2f34" }, { mill: 1.35, y: 0.2, quiet: true }), at("sophie", -7.6, -4.75, P, "walkB", undefined, { top: "#c6503c", bottom: "#23363c", hair: "#2b1d16" }, { mill: 1.2, y: 0.2, quiet: true }),
  // two who catch their breath on the edge of the ring, one before the mirror, one at the water, one at the bags
  at("luis", -3.02, 2.72, 0.08, "sitTalk", 0.4, { top: "#1f6f7a", bottom: "#2b2f34", hair: "#3b2618" }), at("lucy", -2.1, 2.73, -0.06, "sitTalk", 0.4, { top: "#d2503a", bottom: "#23282c", hair: "#1f1a17" }), at("mark", 7.75, -1.4, P / 2, "hip", undefined, { top: "#8f9a96", bottom: "#23282c" }, { calm: 0.5 }), at("rene", 5.55, -5.95, P - 0.2, "drink", undefined, { top: "#e2d2a8", bottom: "#3a4048" }, { hold: "cup", calm: 0.6 }), at("mark", 1.85, -1.25, P + 0.15, "talkB", undefined, { top: "#e4e0d4", bottom: "#1f6f7a", hair: "#1f1a17", skin: "#8a5a3c" }, { calm: 0.4 }),
  // the front desk
  at("pili", 6.35, 3.3, 0, "wait", undefined, { top: "#1f6f7a", bottom: "#23282c", hair: "#2b1d16" }, { calm: 0.7 }),
];
/** The hummingbird over the whole wall, in broad fields of colour, its wings a blur of strokes. */
const bird = (len: number, high: number): Draw => function* (g, w, h) {
  const X = (v: number) => (v / len) * w, Y = (v: number) => h - (v / high) * h, s = w / len; g.fillStyle = "#f3efe6"; g.fillRect(0, 0, w, h); for (let i = 0; i < 4200; i++) { if (i % 350 === 349) yield; g.fillStyle = i % 2 ? "rgba(255,253,246,.06)" : "rgba(110,100,80,.025)"; g.beginPath(); g.ellipse((((i * 7919) % 9973) / 9973) * w, (((i * 6151) % 9949) / 9949) * h, 14 + ((i * 31) % 50), 4 + ((i * 17) % 13), i * 0.7, 0, 7); g.fill(); }
  const poly = (c: string, p: [number, number][]) => { g.fillStyle = c; g.beginPath(); for (const [a, b] of p) g.lineTo(X(a), Y(b)); g.fill(); }; /* (two broad brushes of a warmer white behind it) */ poly("#f1ece2", [[0, 0], [5.4, 0], [9.6, high], [2.2, high], [0, 3.0]]); poly("#eee7da", [[2.4, 0], [6.4, 0], [10.6, high], [6.6, high]]); g.fillStyle = "#e8cfa0"; g.beginPath(); g.arc(X(8.0), Y(2.6), 1.55 * s, 0, 7); g.fill();
  // the wings: feathers one behind the other, lighter towards the end of the stroke
  const F = (cx: number, cy: number, a0: number, a1: number, n: number, L: number, cs: string[]) => { for (let i = n - 1; i >= 0; i--) { const t = i / (n - 1), a = a0 + (a1 - a0) * t, l = L * (0.62 + 0.38 * Math.sin((0.25 + 0.75 * t) * P * 0.75)); g.save(); g.translate(X(cx), Y(cy)); g.rotate(-a); g.fillStyle = cs[i % cs.length]; g.globalAlpha = 0.93; g.beginPath(); g.moveTo(0, -0.05 * s); g.quadraticCurveTo(l * 0.55 * s, -0.2 * s, l * s, 0); g.quadraticCurveTo(l * 0.5 * s, 0.16 * s, 0, 0.05 * s); g.fill(); g.strokeStyle = "rgba(246,243,234,.55)"; g.lineWidth = 0.012 * s; g.beginPath(); g.moveTo(0.1 * s, 0); g.lineTo(l * 0.92 * s, 0); g.stroke(); g.restore(); } g.globalAlpha = 1; }; const bx = 7.7, by = 2.35;
  F(bx - 0.1, by + 0.3, 1.0, 2.0, 11, 2.35, ["#0f4a52", "#17616b", "#1f7a85"]); 
  // tail, body, throat, head
  for (const [a, l, c] of [[-2.55, 1.75, "#0f3a42"], [-2.38, 1.9, "#17616b"], [-2.2, 1.7, "#0f3a42"]] as [number, number, string][]) { g.save(); g.translate(X(bx - 0.75), Y(by - 0.5)); g.rotate(-a); g.fillStyle = c; g.beginPath(); g.moveTo(0, -0.1 * s); g.quadraticCurveTo(l * 0.7 * s, -0.17 * s, l * s, 0.02 * s); g.quadraticCurveTo(l * 0.6 * s, 0.14 * s, 0, 0.1 * s); g.fill(); g.restore(); }
  const blob = (c: string, p: [number, number][]) => { g.fillStyle = c; g.beginPath(); const q = (i: number) => p[(i + p.length) % p.length]; g.moveTo(X((q(0)[0] + q(-1)[0]) / 2), Y((q(0)[1] + q(-1)[1]) / 2)); for (let i = 0; i < p.length; i++) g.quadraticCurveTo(X(q(i)[0]), Y(q(i)[1]), X((q(i)[0] + q(i + 1)[0]) / 2), Y((q(i)[1] + q(i + 1)[1]) / 2)); g.fill(); };
  blob("#17616b", [[bx + 0.85, by + 1.02], [bx + 0.3, by + 0.75], [bx - 0.35, by + 0.35], [bx - 0.95, by - 0.55], [bx - 0.7, by - 0.75], [bx - 0.05, by - 0.5], [bx + 0.55, by + 0.05], [bx + 0.95, by + 0.62]]); blob("#efe6d2", [[bx + 0.82, by + 0.5], [bx + 0.45, by + 0.3], [bx - 0.1, by - 0.15], [bx - 0.6, by - 0.6], [bx - 0.25, by - 0.62], [bx + 0.35, by - 0.2], [bx + 0.75, by + 0.2]]); blob("#c6382c", [[bx + 0.98, by + 0.88], [bx + 0.6, by + 0.72], [bx + 0.42, by + 0.35], [bx + 0.72, by + 0.24], [bx + 0.98, by + 0.5]]); blob("#1f7a85", [[bx + 1.12, by + 1.2], [bx + 0.72, by + 1.24], [bx + 0.56, by + 0.92], [bx + 0.8, by + 0.72], [bx + 1.16, by + 0.8]]);
  for (let i = 0; i < 26; i++) { const t = i / 26, a = by + 0.4 + (i % 5) * 0.09, b = bx + 0.55 + ((i * 7) % 9) * 0.045; g.strokeStyle = i % 2 ? "rgba(255,170,120,.55)" : "rgba(120,20,16,.4)"; g.lineWidth = 0.018 * s; g.beginPath(); g.arc(X(b), Y(a), 0.05 * s, 0.4 + t, 2.4 + t); g.stroke(); } g.strokeStyle = "#1a2426"; g.lineCap = "round"; g.lineWidth = 0.055 * s; g.beginPath(); g.moveTo(X(bx + 1.1), Y(by + 0.97)); g.quadraticCurveTo(X(bx + 1.7), Y(by + 1.1), X(bx + 2.35), Y(by + 1.0)); g.stroke(); g.fillStyle = "#12181a"; g.beginPath(); g.arc(X(bx + 0.9), Y(by + 1.02), 0.065 * s, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(X(bx + 0.92), Y(by + 1.045), 0.02 * s, 0, 7); g.fill();
  F(bx - 0.05, by + 0.22, 1.45, 2.75, 13, 2.75, ["#1f7a85", "#2f96a0", "#17616b", "#5fb3b4"]);
  // (and what it is about: two red gloves, laced)
  for (const [q, a, z] of [[0.28, 0.02, 0.8], [0.62, 0.2, 0.9]] as [number, number, number][]) { g.save(); g.translate(X(bx + q), Y(by + a - 0.12)); g.rotate(0.5 + q * 0.3); g.scale(z, z); g.fillStyle = "#c6382c"; g.beginPath(); g.roundRect(-0.2 * s, -0.05 * s, 0.42 * s, 0.42 * s, 0.17 * s); g.fill(); g.fillStyle = "#a52a20"; g.beginPath(); g.roundRect(0.13 * s, 0.02 * s, 0.15 * s, 0.26 * s, 0.07 * s); g.fill(); g.fillStyle = "#f3ead8"; g.fillRect(-0.15 * s, -0.16 * s, 0.3 * s, 0.13 * s); g.strokeStyle = "rgba(255,220,200,.5)"; g.lineWidth = 0.02 * s; g.beginPath(); g.arc(-0.02 * s, 0.13 * s, 0.13 * s, 3.4, 4.8); g.stroke(); g.restore(); }
  const [a, b] = sign("Harbor Fitness").split(" "); g.fillStyle = "#123c44"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `${0.5 * s}px ${TALL}`; g.fillText(a.toUpperCase(), X(1.75), Y(3.72)); g.font = `${1.0 * s}px ${TALL}`; g.fillText((b ?? "").toUpperCase(), X(1.75), Y(2.72)); g.fillStyle = "#c6382c"; g.fillRect(X(1.78), Y(2.6), 1.0 * s, 0.065 * s);
};
/** Old bills of fights, invented; the wrestler with his mask among them. */
const bill = (n: number): Draw => (g, w, h) => { const [bg, ink, ac] = [["#efe0bd", "#1f2a2c", "#c6382c"], ["#d9a441", "#22201c", "#b3281f"], ["#e6dccb", "#17616b", "#c6382c"]][n % 3]; g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ac; if (n === 1) { const x = w / 2, y = h * 0.4, r = h * 0.24; g.fillStyle = "#1f4e7c"; g.beginPath(); g.ellipse(x, y, r * 0.8, r, 0, 0, 7); g.fill(); g.fillStyle = "#e9c34a"; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + r * 0.28, y - r * 0.5, x, y - r * 0.05); g.quadraticCurveTo(x - r * 0.28, y - r * 0.5, x, y - r); g.fill(); for (const s of [-1, 1]) { g.fillStyle = "#f6f1e4"; g.beginPath(); g.ellipse(x + s * r * 0.34, y - r * 0.02, r * 0.25, r * 0.16, s * 0.3, 0, 7); g.fill(); g.fillStyle = "#c08a62"; g.beginPath(); g.ellipse(x + s * r * 0.34, y - r * 0.02, r * 0.16, r * 0.09, s * 0.3, 0, 7); g.fill(); g.fillStyle = "#1a1512"; g.beginPath(); g.arc(x + s * r * 0.33, y - r * 0.02, r * 0.055, 0, 7); g.fill(); } g.fillStyle = "#f6f1e4"; g.beginPath(); g.ellipse(x, y + r * 0.52, r * 0.28, r * 0.16, 0, 0, 7); g.fill(); g.fillStyle = "#a06a48"; g.beginPath(); g.ellipse(x, y + r * 0.52, r * 0.19, r * 0.08, 0, 0, 7); g.fill(); g.fillStyle = ac; fit(g, "LUCHA LIBRE", w / 2, h * 0.09, w * 0.86, h * 0.1, TALL); g.fillStyle = ink; fit(g, "¡Sí se puede!", w / 2, h * 0.76, w * 0.84, h * 0.1, SERIF, "700"); fit(g, "Domingo · 18 h", w / 2, h * 0.89, w * 0.7, h * 0.055, TALL); } else { fit(g, n ? "GRAN NOCHE" : "FUNCIÓN DE", w / 2, h * 0.09, w * 0.8, h * 0.075, TALL); g.fillStyle = ink; fit(g, "BOX", w / 2, h * 0.225, w * 0.86, h * 0.2, TALL); for (const s of [-1, 1]) { const x = w * (0.5 + s * 0.22), y = h * 0.5, r = h * 0.085; g.fillStyle = s < 0 ? ink : ac; g.beginPath(); g.arc(x, y - r * 0.55, r * 0.5, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - r * 0.9, y + r * 1.5); g.quadraticCurveTo(x - r, y, x, y); g.quadraticCurveTo(x + r, y, x + r * 0.9, y + r * 1.5); g.fill(); g.beginPath(); g.arc(x - s * r * 1.05, y + r * 0.25, r * 0.42, 0, 7); g.fill(); g.beginPath(); g.arc(x - s * r * 0.75, y + r * 0.75, r * 0.4, 0, 7); g.fill(); } g.fillStyle = ink; fit(g, n ? "«La Garza» Canul" : "«Relámpago» Poot", w / 2, h * 0.7, w * 0.84, h * 0.062, SERIF, "700"); fit(g, "contra", w / 2, h * 0.76, w * 0.3, h * 0.035, SERIF, "700"); fit(g, n ? "«Kid» Cocom" : "«El Zurdo» May", w / 2, h * 0.82, w * 0.8, h * 0.062, SERIF, "700"); g.fillStyle = ac; fit(g, n ? "Sábado · 20 h · 10 asaltos" : "Viernes · 21 h · 8 asaltos", w / 2, h * 0.92, w * 0.84, h * 0.045, TALL); } for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? "rgba(255,250,230,.08)" : "rgba(70,45,20,.06)"; g.fillRect((((i * 7919) % 997) / 997) * w, (((i * 6151) % 991) / 991) * h, 1 + (i % 4), 1 + (i % 3)); } g.strokeStyle = "rgba(60,40,20,.12)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(w, h * 0.502); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.498, h); g.stroke(); };
/** The week's classes, on a black board. */
const week: Draw = (g, w, h) => { g.fillStyle = "#1c2425"; g.fillRect(0, 0, w, h); g.fillStyle = "#f3ead8"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "CLASES", w / 2, h * 0.1, w * 0.7, h * 0.11, TALL); g.fillStyle = "#c6382c"; g.fillRect(w * 0.4, h * 0.175, w * 0.2, h * 0.012); [["Lunes", "Box", "7 · 19 h"], ["Martes", "Bici fija", "8 · 18 h"], ["Miércoles", "Box", "7 · 19 h"], ["Jueves", "Baile", "19 h"], ["Viernes", "Bici fija", "8 · 18 h"], ["Sábado", "Box infantil", "10 h"]].forEach(([a, b, c], i) => { const y = h * (0.265 + i * 0.12); g.fillStyle = "#8fb8b8"; g.textAlign = "left"; fit(g, a, w * 0.07, y, w * 0.3, h * 0.062, "Nunito, Arial, sans-serif", "700"); g.fillStyle = "#f3ead8"; fit(g, b, w * 0.4, y, w * 0.32, h * 0.066, "Nunito, Arial, sans-serif", "800"); g.fillStyle = "#e2b45a"; g.textAlign = "right"; fit(g, c, w * 0.94, y, w * 0.24, h * 0.056, "Nunito, Arial, sans-serif", "700"); g.fillStyle = "rgba(243,234,216,.12)"; g.fillRect(w * 0.07, y + h * 0.055, w * 0.87, 1.5); }); };

export const gym: RoomSpec = {
  id: "gym", face: "n", h: 4.6, views: { front: 32, back: 45 }, trees: { back: 3.4 }, people, day: 11, exposure: 5.7, outside: 1.9,
  *build(R) {
    const { k, w, d, h } = R, IN = [-w / 2, -d / 2, w / 2, d / 2];
    // ---- the shell: windows of steel to the trees and to the avenue
    yield; const inn = entrance(R, { frame: BLACK, leaf: BLACK, h: 2.7, mat: hex("#23363a") }), L = { mat: "pintura", tint: LIME, skirt: { h: 0.12, tint: DARK } }, back = [{ x: 0.7, y: 0.85, w: 4.1, h: 2.5 }, { x: 5.2, y: 0.85, w: 4.1, h: 2.5 }], front = [{ x: 1.3, y: 0.85, w: 3.0, h: 2.5 }, { x: 5.1, y: 0.85, w: 3.0, h: 2.5 }, { x: 11.9, y: 0.85, w: 3.0, h: 2.5 }, { x: 15.7, y: 0.85, w: 3.0, h: 2.5 }];
    yield; const O = { ...L, dado: { h: 1.72, tint: hex("#33706f"), mat: "painted", lm: 12 } }; yield; wall(R, "back", back, O); yield; wall(R, "left", [], L); yield; wall(R, "right", [], O); yield; wall(R, "front", [inn, ...front], O); const win = { frame: BLACK, sillTint: STONE, sillMat: "marble", sill: 0.08 }; for (const q of back) windowIn(R, "back", q, { ...win, panes: [5, 3] }); for (const q of front) windowIn(R, "front", q, { ...win, panes: [4, 3] });
    yield; R.wall("left", (_, len) => k.rect("pic", [0.004, 0.12, 0.006], [len - 0.008, 0, 0], [0, h - 0.13, 0], { pic: R.pic(len, h - 0.13, bird(len, h - 0.13), 245), lm: 12 }));
    // (wood where one moves, rubber where things fall)
    yield; floor(R, "duela", { tint: [1.18, 1.42, 1.68], lm: 20 }); yield; yield* squares(R); for (const [x, z, a, b] of [[-9.97, -3.43, 10.44, 0.04], [0.43, 2.97, 0.04, 6.44], [0.43, 2.99, 9.54, 0.04]]) k.rect("brass", [x, 0.005, z], [a, 0, 0], [0, 0, -b], { lm: 6, noCast: true, tint: [0.6, 0.6, 0.58] });
    yield; yield* worn(R);
    yield; yield* roof(R);
    // ---- the back wall: what one can do here, what Mónica says, the way to the changing rooms, the water
    yield; door(R, "back", 17.6, 1.05, 2.2, PETROL, BLACK); R.wall("back", () => { k.rect("pic-lit", [1.05, 3.56, 0.006], [10.4, 0, 0], [0, 0.6, 0], { pic: R.pic(10.4, 0.6, faded("BOX  ·  PESAS  ·  CARDIO  ·  BAILE  ·  BICI FIJA"), 200), tint: [0.014, 0.048, 0.055], lm: 0.6, noCast: true }); const n = R.pic(2.6, 0.62, painted(sign("ONE MORE REP!"), "#ffffff", TALL), 330); k.box("lacquer", 11.6, 2.56, 0.02, 2.74, 0.74, 0.04, { tint: BLACK, lm: 7, bevel: 0.008, skip: "n" }); k.rect("pic-lit", [10.3, 2.62, 0.0415], [2.6, 0, 0], [0, 0.62, 0], { pic: n, tint: [1.5, 0.15, 0.05], lm: 0.5, noCast: true }); for (const x of [10.7, 11.6, 12.5]) R.lamp([x, 2.93, 0.2], 1.6, [1, 0.42, 0.26]);
      for (const [i, x] of [10.55, 11.6, 12.65].entries()) framed(k, x, 1.78 + (i % 2) * 0.05, 0.72, 1.02, R.pic(0.72, 1.02, bill(i), 420), BLACK, { f: 0.022, mat: "lacquer" }); sheetSign(R, 17.6, 2.62, 1.5, 0.3, sign("Locker Rooms"), "#f3ead8", "#123c44", { px: 420, font: TALL }); sheetSign(R, 15.0, 1.95, 0.62, 0.22, sign("Water"), "#1f6f7a", "#ffffff", { px: 520, font: TALL });
      // (a basin to fill one's bottle at, in steel)
      k.box("steel", 15.4, 0.0, 0.17, 0.26, 0.78, 0.24, { tint: [0.6, 0.62, 0.63], lm: 6, bevel: 0.01, skip: "bn" }); k.box("brushed", 15.4, 0.78, 0.2, 0.52, 0.2, 0.38, { tint: [0.8, 0.81, 0.82], lm: 8, bevel: 0.02, skip: "n" }); k.lathe("steel", 15.4, 0.981, 0.21, [[0.16, 0], [0.15, 0.004], [0.02, -0.004]], 20, { tint: [0.35, 0.36, 0.37], lm: 5, flip: true }); k.tube("chrome", [[15.55, 0.98, 0.12], [15.55, 1.16, 0.12], [15.55, 1.2, 0.17], [15.55, 1.17, 0.23]], 0.011, 8, { tint: [0.9, 0.9, 0.9], lm: 2 }); k.box("brushed", 15.4, 0.98, 0.012, 0.52, 0.42, 0.022, { tint: [0.8, 0.81, 0.82], lm: 7, skip: "bn" }); socket(k, 16.6, 1.25, "switch"); });
    yield; garrafon(k, 4.55, -6.6, 0, { stand: OAK, clear: true }); for (let i = 0; i < 4; i++) k.lathe("linen", 4.95, 0.9 + i * 0.012, -6.85, [[0.026, 0], [0.036, 0.08], [0.037, 0.082]], 12, { tint: STONE, lm: 1, pc: i > 0 && i < 3 }); k.box("oak", 4.95, 0.87, -6.86, 0.2, 0.025, 0.24, { tint: OAK, lm: 4, skip: "n" }); k.box("steel", 4.95, 0.7, -6.97, 0.02, 0.17, 0.03, { tint: BLACK, lm: 1, skip: "n" });
    // ---- machines and weights
    yield; const run = (speed: string, time: string) => R.pic(0.4, 0.18, (g, a, b) => { g.fillStyle = "#0f1a1c"; g.fillRect(0, 0, a, b); g.fillStyle = "#5fd0c4"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, speed, a * 0.27, b * 0.42, a * 0.4, b * 0.6, TALL); fit(g, time, a * 0.74, b * 0.42, a * 0.4, b * 0.5, TALL); g.fillStyle = "#8fa9a8"; fit(g, "km/h", a * 0.27, b * 0.83, a * 0.3, b * 0.2, "Nunito, Arial", "700"); fit(g, "tiempo", a * 0.74, b * 0.83, a * 0.3, b * 0.2, "Nunito, Arial", "700"); }, 420);
    // Two walkers at 1.2 and 1.35 m/s, the middle belt stopped.
    treadmill(k, -7.6, -4.9, 0, { screen: run("4.3", "24:10"), accent: PETROL });
    treadmill(k, -5.5, -4.9, 0, { screen: run("0.0", "00:00"), accent: PETROL });
    treadmill(k, -1.55, -4.9, 0, { screen: run("4.9", "08:37"), accent: PETROL }); k.box("wool", -5.17, 1.03, -5.42, 0.11, 0.09, 0.26, { tint: STONE, lm: 4, bevel: 0.02, skip: "" });
    yield; benchPress(k, 3.2, -3.6, 0, { pad: hex("#8a2a22"), discs: [] }); yield; plateTree(k, 4.65, -4.55, 0.25); R.solids.push([4.3, -4.9, 5.0, -4.2]); yield; barbell(k, 7.0, 0.024 + 0.225, -4.9, [[0.225, DARK], [0.17, BLACK]], { rot: 0.06 }); k.box("rubber", 7.0, 0.004, -4.9, 2.6, 0.02, 1.5, { tint: [0.05, 0.05, 0.055], lm: 8, bevel: 0.006 }); k.rect("boards", [6.35, 0.0245, -4.2], [1.3, 0, 0], [0, 0, -1.4], { tint: OAK, lm: 12, noCast: true }); R.solids.push([5.85, -5.2, 8.15, -4.6]);
    yield; for (let i = 0; i < 4; i++) kettlebell(k, 1.4 + i * 0.6, -6.5, 0.1 + i * 0.0165, [RED, PETROL, BLACK, BLACK][i], i * 0.5); yield; dumbbellRack(k, 8.95, -1.0, -P / 2, 3.6, { rows: 3 }); R.wall("right", () => { const x = 6.0; k.box("lacquer", x, 0.45, 0.008, 5.7, 2.5, 0.016, { tint: BLACK, lm: 5, skip: "n" }); for (let i = 0; i < 4; i++) k.rect("mirror", [x - 2.8 + i * 1.4 + 0.006, 0.5, 0.0175], [1.388, 0, 0], [0, 2.4, 0], { lm: 2 }); minisplit(k, 2.0, 3.4); });
    yield; bench(k, 7.1, 1.6, P / 2, 1.3, OAK, {}); k.at(7.1, 0.458, 1.35, 0.3, () => k.box("wool", 0, 0, 0, 0.3, 0.05, 0.36, { tint: PETROL, lm: 6, bevel: 0.02 })); R.solids.push([6.85, 0.95, 7.35, 2.25]);
    // ---- the ring and the bags
    yield; const cloth = R.pic(2.88, 0.24, painted(sign("Harbor Fitness").toUpperCase(), "#f3ead8", TALL), 300), seal: Draw = (g, a) => { g.clearRect(0, 0, a, a); g.strokeStyle = "rgba(31,111,122,.75)"; g.lineWidth = a * 0.016; g.beginPath(); g.arc(a / 2, a / 2, a * 0.46, 0, 7); g.stroke(); g.save(); g.translate(a * 0.47, a * 0.55); g.globalAlpha = 0.85; hummer(g, 0, 0, a / 240); g.restore(); }; yield; ring(k, -1.85, 0.9, 3.6, { apron: DARK, mat: hex("#b3b5a9"), cloth, give }); k.rect("pic", [-1.85 - 1.77, 0.4256, 0.9 + 1.77], [3.54, 0, 0], [0, 0, -3.54], { pic: R.pic(3.54, 3.54, canvas(seal), 210), lm: 12, noCast: true, tint: [1.3, 1.27, 1.25] }); yield; steps(k, -0.45, 2.98, 0, OAK); R.solids.push([-0.8, 2.7, -0.1, 3.2]);
    yield; bagFrame(k, 0, 2.6, -2.2, 2.65, [[0.32, RED], [0.68, hex("#2a2320")]]);
    // ---- the mat to stretch on, bars of wood on the wall, balls
    yield; gymMat(k, -6.4, 2.4, 3.6, 2.6, [0.036, 0.178, 0.198], { edge: DARK, seams: 3 }); yield; ball(k, -8.6, 0.7, 0.34, hex("#d9703f")); yield; ball(k, -8.9, 1.6, 0.28, hex("#7fb8b0")); k.at(0, 0, 0, 0, () => { R.wall("left", () => wallBars(k, 2.6, 3, OAK, { h: 2.3 })); }); R.solids.push([-9.98, 1.6, -9.75, 4.5]); for (let i = 0; i < 3; i++) { const z = 4.72 + i * 0.17; k.tube("leather", [[-9.6, 0.075, z], [-8.95, 0.075, z]], 0.075, 16, { tint: [PETROL, RED, SAND][i], lm: 7 }); for (const e of [-9.6, -8.95]) k.poly("leather", [e, 0.075, z], [0, 0, e < -9.3 ? 1 : -1], [0, 1, 0], Array.from({ length: 16 }, (_, j): [number, number] => [Math.cos((j / 16) * 2 * P) * 0.074, Math.sin((j / 16) * 2 * P) * 0.074]), [], { tint: mul([PETROL, RED, SAND][i], 0.6), lm: 5 }); } R.solids.push([-9.7, 4.6, -8.85, 5.2]);
    // ---- the front desk: petrol and wood, the name over it; gloves, boxes for one's things, cold drinks
    yield; const cx = 6.4, cz = 4.3, T = 1.08; k.box("marble", cx, T - 0.04, cz, 3.26, 0.04, 0.88, { tint: STONE, lm: 20, bevel: 0.008, skip: "" }); k.box("lacquer", cx, 0.1, cz - 0.01, 3.12, T - 0.14, 0.72, { tint: DARK, lm: 9, skip: "tb" }); k.box("rubber", cx, 0, cz, 3.0, 0.1, 0.62, { tint: BLACK, lm: 2, skip: "tb" }); for (let i = 0; i < 24; i++) k.box("oak", cx - 1.56 + 0.13 * (i + 0.5), 0.1, cz + 0.365, 0.1, T - 0.14, 0.03, { tint: mul(OAK, 0.92 + ((i * 7) % 5) * 0.04), lm: 6, bevel: 0.005, skip: "nb", rot: true, off: [i * 0.7, 0] }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box("oak", cx + s * 1.572, 0.1, cz - 0.29 + i * 0.145, 0.03, T - 0.14, 0.11, { tint: OAK, lm: 5, bevel: 0.005, skip: (s < 0 ? "e" : "w") + "b", rot: true, off: [i, 0.3] });
    yield; monitor(k, 5.55, T, 4.32, P + 0.15, { pic: R.pic(0.504, 0.282, attendance, 1220), glow: [0.41, 0.41, 0.41] });
    yield; const kiosk = k.pieces.length; yield; till(k, 6.75, T, 4.2, P);
    yield; const display = k.pieces.slice(kiosk).find(p => p.mat === "glow");
    yield; if (display) cover(display, R.pic(0.24, 0.16, attendance, 1330), "pic-lit");
    yield; papers(k, 6.15, T, 4.42, 0.05, 5, { pic: R.pic(0.21, 0.297, form("Inscripción", 5, { band: "#1f6f7a" }), 420) }); yield; pens(k, 6.38, T, 4.48, RED);
    yield; putAway(k, () => towelRolls(k, 7.6, T, 4.3, 4, STONE));
    yield; yield* checkIn(R, T);
    yield; putAway(k, () => cup(k, 5.12, T, 4.15, PETROL, { saucer: false, fill: [0.05, 0.022, 0.01], turn: 1 }));
    yield; coffee(R, 5.12, T, 4.15, 0.7, PETROL);
    yield; hanging(R, 6.4, 2.45, 4.35, 2.3, 0.46, plaque(sign("Harbor Fitness"), "#123c44", "#f3ead8", { font: TALL, border: null, size: 0.66, worn: 0.4 }), { frame: DARK, px: 420 });
    yield; R.wall("right", () => { for (let i = 0; i < 6; i++) gloves(k, 9.55 + i * 0.36, 2.05 - (i % 2) * 0.07, [RED, hex("#8a2a22"), PETROL, RED, BLACK, hex("#8a2a22")][i]); k.box("oak", 10.45, 2.0, 0.012, 2.3, 0.12, 0.022, { tint: OAK, lm: 6, bevel: 0.004, skip: "n" }); shelf(k, 10.45, 2.42, 2.2, 0.24, OAK, { iron: BLACK }); towelRolls(k, 9.75, 2.42, 0.14, 3, STONE); towelRolls(k, 10.3, 2.42, 0.14, 3, PETROL); for (let i = 0; i < 4; i++) k.lathe("gloss", 10.75 + i * 0.17, 2.42, 0.13, [[0, 0], [0.06, 0], [0.062, 0.01], [0.062, 0.17], [0.05, 0.19], [0.055, 0.2], [0.055, 0.225], [0, 0.226]], 18, { tint: [RED, BLACK, STONE, PETROL][i], lm: 3 }); lockers(k, 9.3, 0.12, 6, 3, 0.38, 0.4, { tint: PETROL, frame: DARK, d: 0.36 }); }); R.solids.push([9.55, 2.25, 10, 4.7]);
    yield; coldcase(k, 9.55, 5.75, -P / 2, 0.75, 1.9, { tint: BLACK, head: R.pic(0.69, 0.17, plaque("Bien fríos", "#123c44", "#f3ead8", { font: TALL, border: null, size: 0.66, worn: 0 }), 400) }); R.lamp([9.3, 1.5, 5.75], 1.6, [0.95, 0.97, 1]); R.lamp([9.3, 0.85, 5.75], 1.6, [0.95, 0.97, 1]); R.solids.push([9.2, 5.3, 10, 6.2]);
    yield; R.wall("front", () => { framed(k, 8.42 + 0.02, 1.95, 0.001 + 0.5, 0.9, R.pic(0.5, 0.9, week, 420), BLACK, { f: 0.02, mat: "lacquer" }); socket(k, 12.4 - 0.62, 1.25, "switch"); }); yield; bench(k, 3.0, 6.55, P, 1.7, OAK, {}); yield; bench(k, -3.4, 6.55, P, 1.9, OAK, {}); k.at(-3.9, 0.458, 6.55, 0.4, () => { k.box("linen", 0, 0, 0, 0.46, 0.24, 0.24, { tint: DARK, lm: 6, bevel: 0.06 }); }); R.solids.push([2.1, 6.3, 3.9, 6.95], [-4.4, 6.3, -2.4, 6.95]);
    yield; yield* corner(R); yield; yield* used(R); yield; yield* today(R);
    // ---- plants, fans, lamps
    yield; for (const [x, z, r, t] of [[-9.1, 6.1, 0.32, STONE], [9.4, -6.35, 0.26, STONE], [-9.45, -6.3, 0.27, PETROL], [-0.1, -6.45, 0.24, STONE]] as [number, number, number, RGB][]) pot(k, x, z, r, r * 1.5, t); yield; within(k, IN, () => { kentia(k, -9.1, 0.43, 6.1, 1.6, 3); fig(k, 9.4, 0.35, -6.35, 2.2, 4, { leaf: 0.24, tint: [0.1, 0.24, 0.07] }); monstera(k, -9.45, 0.36, -6.3, 1.4, 5); snake(k, -0.1, 0.32, -6.45, 0.95, 6); }); R.solids.push([9.05, -6.75, 9.8, -6.0], [-9.8, -6.7, -9.1, -5.95], [-0.4, -6.75, 0.2, -6.15]);
    yield; fan(R, 0.6, 4.4, { drop: 0.9, blades: BLACK }); yield; fan(R, 5.6, 0.6, { drop: 0.9, blades: BLACK }); for (const [x, z, q, big] of [[-6.62, -4.0, 20, 1.6], [-1.5, -4.0, 20, 1.6], [-2.9, 0.15, 34], [-0.8, 1.6, 34], [-6.5, 2.2, 24], [1.3, -2.4, 30], [4.0, -3.6, 24], [7.2, -2.2, 26], [4.1, 1.5, 24], [6.4, 4.1, 22], [-7.4, 5.3, 16]]) pendant(R, x, 3.42 + ((x * 7) % 0.13), z, "enamel", { size: big ?? 1.18, power: q * 1.35, color: DAY, tint: BLACK });
  },
};
/** The roof of the old net store: waved sheets, patched, rust at their laps, on beams that nobody measured twice; between them strips of clear plastic
 *  with some dead leaves on them, that let the day in. The almond tree behind the house hangs over it: what gets through its leaves lies in patches on wall, ring and floor. */
function* roof(R: RoomSet): Generator<void, void> {
  const { k, w, d, h } = R, n = Math.round(w), q = rng(29), pale = [2, 8, 12, 16], beams = [-8.6, -5.15, -1.95, 1.55, 4.9, 8.45], rails = [-5.7, -2.75, -0.05, 2.9, 5.6], H = { tint: [0.3, 0.3, 0.3] as RGB, lm: 0.05 };
  yield; [-0.5, ...pale, w + 0.5].slice(0, -1).forEach((_, i, A) => { const a = i ? pale[i - 1] + 1 : -0.5, b = i < A.length - 1 ? pale[i] : w + 0.5; k.rect("hood", [a - w / 2, h + 0.12, -d / 2 - 0.5], [b - a, 0, 0], [0, 0, d + 1], H); });
  // (clear sheets on a grid of flat iron; over a part of each the almond tree's leaves, as one sheet with gaps where the sun comes through)
  yield; for (const [n, i] of pale.entries()) { const x0 = i - w / 2, tree: [number, number] = [[-7.4, 3.4], [-7.4, 0.6], [2.4, 7.5], [-2.4, 1.4]][n] as [number, number], long = tree[1] - tree[0], holes: [number, number][][] = [], put: [number, number, number][] = [];
    for (let z = -d / 2; z < d / 2; z += 0.7) k.rect("hood", [x0, h + 0.14, z + 0.06], [1, 0, 0], [0, 0, -0.06], H); for (const u of [0.31, 0.64]) k.rect("hood", [x0 + u, h + 0.141, d / 2], [0.05, 0, 0], [0, 0, -d], H);
    for (let m = 0; m < 700 * Math.max(1, long / 5.1); m++) { const e = m < 60 ? 0.12 + q() * 0.2 : m < 200 ? 0.05 + q() * 0.08 : 0.02 + q() * 0.035, cx = e * 0.8 + q() * (1 - e * 1.6), cz = e + 0.02 + q() * (long - 2 * e - 0.04); if (put.some(([a, b, c]) => Math.hypot(a - cx, b - cz) < c + e + 0.008) || (m >= 200 && put.length > 60 * Math.max(1, long / 4.6))) continue; put.push([cx, cz, e]);
      const c = e > 0.1 ? 16 : e > 0.05 ? 9 : 6, t0 = q() * 6, sx = 0.75 + q() * 0.25; holes.push(Array.from({ length: c }, (_, j): [number, number] => { const a = -(j / c) * 6.283 + t0, l = e * (j % 2 ? 0.5 + 0.35 * q() : 0.8 + 0.2 * q()); return [Math.max(0.002, Math.min(0.998, cx + Math.cos(a) * l * sx)), cz + Math.sin(a) * l]; })); }
    k.poly("hood", [x0, h + 0.16, tree[1]], [1, 0, 0], [0, 0, -1], [[-0.06, 0], [1.06, 0], [1.06, long], [-0.06, long]], holes, H); }
  yield; const skin = (e: number): Draw => (g, a, b) => { const r = rng(61 + e), G = g.createLinearGradient(0, 0, a, 0); for (let i = 0; i <= 16; i++) G.addColorStop(i / 16, i % 2 ? "#f4f7f5" : "#d3dad8"); g.fillStyle = G; g.fillRect(0, 0, a, b); const Z = (z: number) => ((d / 2 - z) / d) * b;
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${84 + r() * 40},${78 + r() * 26},${40 + r() * 20},${0.01 + r() * 0.045})`; g.beginPath(); g.ellipse(r() * a, r() * b, a * (0.02 + r() * 0.12), b * (0.004 + r() * 0.05), 0, 0, 7); g.fill(); }
    for (const z of rails) { const y = Z(z), q2 = g.createLinearGradient(0, y - a * 0.5, 0, y + a * 0.35); q2.addColorStop(0, "rgba(70,60,34,0)"); q2.addColorStop(0.55, "rgba(74,70,56,.42)"); q2.addColorStop(1, "rgba(70,60,34,0)"); g.fillStyle = q2; g.fillRect(0, y - a * 0.5, a, a * 0.85); }
    for (let i = 0; i < 42; i++) { const y = Z(rails[i % 5]) + (r() - 0.4) * a * (i % 3 ? 0.5 : 3), s = a * (0.03 + r() * 0.055); g.save(); g.translate(r() * a, y); g.rotate(r() * 6.3); g.fillStyle = `rgba(${40 + r() * 40},${34 + r() * 26},14,${0.45 + r() * 0.45})`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.75, s, 0); g.quadraticCurveTo(0, s * 0.75, -s, 0); g.fill(); g.restore(); } g.fillStyle = "rgba(60,58,52,.55)"; for (const u of [0, 0.975]) g.fillRect(a * u, 0, a * 0.025, b); g.fillStyle = "rgba(90,96,98,.34)"; for (let z = -d / 2; z < d / 2; z += 2.1) g.fillRect(0, Z(z + 0.06), a, a * 0.05); /* (waved clear sheets: one sees where one ends over the next) */ };
  yield; const sky = [0, 1].map((e) => R.pic(1, d, skin(e), 110)), wave = 1 / 6;
  yield; for (let i = 0; i < n; i++) { const cut = [-d / 2, -1.6 + (i % 3) * 0.5 + q() * 0.2, d / 2], x = -w / 2 + i; if (pale.includes(i)) { const m = pale.indexOf(i), t = [0.44, 0.52, 0.42, 0.5][m]; k.rect("pic-lit", m % 2 ? [x + 1, h + 0.03, d / 2] : [x, h + 0.03, -d / 2], [m % 2 ? -1 : 1, 0, 0], [0, 0, m % 2 ? -d : d], { pic: sky[m % 2], tint: [t * 0.96, t, t * 1.02], lm: 0.5, noCast: true }); continue; }
    for (let c = 0; c < 2; c++) { const old = q(), t = (old > 0.85 ? 0.92 : 0.74 + q() * 0.12) * 1.9, tint: RGB = [t * 0.985, t, t * 1.0], y = h + c * 0.006, Z = [cut[c] - c * 0.14, cut[c + 1]], A: [number, number, number][] = []; for (let j = 0; j < 6; j++) for (const [u, v, s] of [[0, 0, 1], [0.25, 0.019, 0.84], [0.5, 0.038, 0.5], [0.75, 0.019, 0.7]]) A.push([x + (j + u) * wave, y + v, s]); A.push([x + 1, y, 1]); k.grid("lamina", Z.map((z) => A.map(([a, b]): V3 => [a, b, z])), { tint, lm: 6, noCast: true, shade: A.map((p) => p[2]) }); } }
  yield; for (const i of pale) for (const z of [-5.2, -3.4, -1.5, 0.4, 2.3, 4.2, 5.9]) R.lamp([-w / 2 + i + 0.5, h - 0.05, z], 6, [0.95, 0.97, 1], 0.4);
  yield; for (const x of beams) { for (const [y, a, b] of [[h - 0.02, 0.15, 0.02], [h - 0.28, 0.15, 0.02], [h - 0.26, 0.02, 0.24]]) k.box("steel", x, y, 0, a, b, d - 0.01, { tint: BLACK, lm: 5, skip: "ns" }); for (const z of rails) k.box("steel", x, h - 0.1, z, 0.2, 0.012, 0.16, { tint: BLACK, lm: 1, skip: "", pc: true }); } for (const z of rails) k.box("oak", 0, h - 0.085, z, w - 0.01, 0.085, 0.06, { tint: hex("#39383a"), lm: 4, skip: "ew", rot: true });
}
/** The floor where things fall: squares of rubber as they were bought over the years, laid by hand, dust in the joints. */
function* squares(R: RoomSet): Generator<void, void> {
  const k = R.k, q = rng(41), D: RGB = [0.075, 0.07, 0.064]; for (const [x0, z0, x1, z1] of [[-9.97, -6.97, 9.97, -3.45], [0.45, -3.45, 9.97, 2.95]]) k.rect("rubber", [x0, 0.0022, z1], [x1 - x0, 0, 0], [0, 0, -(z1 - z0)], { lm: 7, noCast: true, tint: D });
  yield; for (let z = -6.97; z < 2.9; z += 0.99) for (let x = z < -3.6 ? -9.97 : 0.45; x < 9.8; x += 0.996) { const wide = Math.min(0.984, 9.965 - x), deep = Math.min(0.978, 2.945 - z), old = q(), t = old > 0.9 ? 1.4 : old < 0.12 ? 0.7 : 0.88 + q() * 0.26, warm = 1 + (q() - 0.5) * 0.05, a = (q() - 0.5) * 0.007; if (wide < 0.2 || deep < 0.2) continue; k.at(x + wide / 2, 0.0045 + (q() > 0.9 ? 0.0025 : 0), z + deep / 2, a, () => k.rect("caucho", [-wide / 2, 0, deep / 2], [wide, 0, 0], [0, 0, -deep], { lm: 15, noCast: true, off: [Math.floor(q() * 9) * 0.37, q()], tint: [0.98 * t * warm, 0.98 * t, 0.97 * t] })); }
}
/** Letters that were painted on the wall when the gym opened: sun and wet rags have taken half of them. */
const faded = (text: string): Draw => (g, w, h) => { painted(text, "#ffffff", TALL)(g, w, h); const q = rng(9); g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 260; i++) { g.globalAlpha = 0.2 + q() * 0.5; g.beginPath(); g.ellipse(q() * w, q() * h, 1 + q() * q() * 16, 0.6 + q() * 4, q() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; };
/** The ring's cloth: the emblem nearly walked off, grey ways from corner to corner, old drops, heel marks, tape over a tear. */
const canvas = (seal: Draw): Draw => (g, w, h) => {
  const q = rng(23); g.fillStyle = "#aeb0a4"; g.fillRect(0, 0, w, h); const c = document.createElement("canvas"); c.width = c.height = Math.round(w * 0.46); seal(c.getContext("2d")!, c.width, c.height); g.globalAlpha = 0.72; g.drawImage(c, w * 0.27, h * 0.27); g.globalAlpha = 1;
  for (let i = 0; i < 240; i++) { const a = q() * 6.28, r = Math.sqrt(q()) * w * 0.42, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r, s = w * (0.02 + q() * 0.09), G = g.createRadialGradient(x, y, 0, x, y, s); G.addColorStop(0, `rgba(96,92,80,${0.03 + q() * 0.07})`); G.addColorStop(1, "rgba(96,92,80,0)"); g.fillStyle = G; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
  for (let i = 0; i < 150; i++) { g.strokeStyle = `rgba(40,42,44,${0.10 + q() * 0.22})`; g.lineWidth = w * (0.001 + q() * 0.004); const x = w * (0.08 + q() * 0.84), y = h * (0.08 + q() * 0.84), a = q() * 6.28, l = w * (0.01 + q() * 0.05); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.4, x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l); g.stroke(); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(120,52,40,${0.12 + q() * 0.2})`; g.beginPath(); g.ellipse(w * (0.15 + q() * 0.7), h * (0.15 + q() * 0.7), w * (0.002 + q() * 0.005), w * (0.002 + q() * 0.004), q() * 3, 0, 7); g.fill(); }
  g.save(); g.translate(w * 0.73, h * 0.79); g.rotate(0.5); g.fillStyle = "#aeb0aa"; g.fillRect(-w * 0.07, -w * 0.011, w * 0.14, w * 0.022); g.fillRect(-w * 0.05, w * 0.010, w * 0.11, w * 0.02); g.restore(); g.strokeStyle = "rgba(60,60,56,.25)"; g.lineWidth = w * 0.004; g.strokeRect(w * 0.004, h * 0.004, w * 0.992, h * 0.992);
};
/** Marks on walls and floor: some squares are newer, chips at their corners; streaks and heels on the paint, chalk by the bar, tape on the wood. */
function* worn(R: RoomSet): Generator<void, void> {
  const k = R.k, q = rng(17), D = { tint: [0.03, 0.03, 0.032] as RGB, lm: 1, noCast: true }; for (let i = 0; i < 16; i++) { const x = Math.floor(q() * 18) - 9, z = Math.floor(q() * 3) - 6, s = 0.02 + q() * 0.05; k.poly("rubber", [x + 0.46, 0.0074, z + 0.02], [1, 0, 0], [0, 0, -1], [[-s, 0], [0, -s * 0.8], [s * 0.7, 0], [0.2 * s, s]], [], { ...D, tint: [0.12, 0.12, 0.12] }); }
  yield; for (let i = 0; i < 10; i++) { const a = q() * 6.28, d = q() * 0.55, s = 0.05 + q() * 0.1; k.poly("plaster", [6.2 + Math.cos(a) * d, 0.0252, -4.95 + Math.sin(a) * d * 0.8], [1, 0, 0], [0, 0, -1], Array.from({ length: 9 }, (_, j): [number, number] => { const t = (j / 9) * 6.28, r = s * (0.6 + 0.4 * Math.sin(j * 2.3 + i)); return [Math.cos(t) * r, Math.sin(t) * r * 0.6]; }), [], { tint: [0.55, 0.56, 0.56], lm: 2, noCast: true }); }
  yield; const scuff = (kk: RoomSet["k"], a: number, b: number, n: number, holes: [number, number][]) => { for (let i = 0; i < n; i++) { const x = a + q() * (b - a), y = 0.2 + q() * q() * 0.9, l = 0.05 + q() * 0.28, g = (q() - 0.5) * 0.7; if (holes.some(([u, v]) => x > u - 0.3 && x < v + 0.3 && (y > 0.75 || u === 8.8 || u === 17))) continue; kk.poly("painted", [x, y, 0.0014 + (i % 4) * 0.004], [Math.cos(g), Math.sin(g), 0], [-Math.sin(g), Math.cos(g), 0], [[0, 0], [l * 0.6, -0.004 - q() * 0.006], [l, 0.001], [l * 0.5, 0.006]], [], { tint: q() > 0.4 ? hex("#1d3f46") : hex("#c9d2cc"), lm: 1, noCast: true }); } };
  yield; R.wall("back", () => scuff(k, 0.3, 19.7, 46, [[0.7, 4.8], [5.2, 9.3], [17, 18.2]])); R.wall("right", () => scuff(k, 0.3, 9, 14, [])); R.wall("front", () => scuff(k, 0.3, 19.7, 40, [[1.3, 4.3], [5.1, 8.1], [8.8, 11.2], [11.9, 14.9], [15.7, 18.7]]));
  yield; for (const [x, z, a, l] of [[-4.6, 4.9, 0.0, 1.6], [-7.0, 5.1, 0.03, 1.2], [1.6, 5.0, 1.55, 0.9]]) k.at(x, 0.003, z, a, () => k.rect("lacquer", [-l / 2, 0, 0.024], [l, 0, 0], [0, 0, -0.048], { tint: hex("#c9402f"), lm: 2, noCast: true }));
}
/** The ring's corner: a stool, a bucket with a sponge, a bottle; tape where the ropes have been mended; the bell and the clock for the rounds. */
function* corner(R: RoomSet): Generator<void, void> {
  const k = R.k; k.at(0.42, 0, 2.62, 0.4, () => { for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; rod(k, "steel", [[Math.cos(a) * 0.13, 0.46, Math.sin(a) * 0.13], [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2]], 0.011, { tint: [0.55, 0.55, 0.54], lm: 1 }); } k.lathe("leather", 0, 0.45, 0, [[0.15, 0], [0.165, 0.02], [0.15, 0.05], [0, 0.055]], 24, { tint: RED, lm: 5 }); for (const a of [0.3, 1.2]) k.box("lacquer", Math.cos(a) * 0.05, 0.505, Math.sin(a) * 0.05, 0.12, 0.002, 0.03, { tint: [0.6, 0.6, 0.58], lm: 1, skip: "b", noCast: true, rot: true }); });
  yield; k.at(0.38, 0, 2.12, 0, () => { k.lathe("lacquer", 0, 0, 0, [[0, 0.004], [0.1, 0], [0.105, 0.01], [0.13, 0.24], [0.138, 0.245], [0.134, 0.25], [0.125, 0.24], [0.1, 0.03], [0, 0.03]], 24, { tint: hex("#e6e2d6"), lm: 5 }); k.lathe("gloss", 0, 0.16, 0, [[0.115, 0], [0, 0.001]], 20, { tint: [0.35, 0.42, 0.44], lm: 2 }); soft(k, "wool", 0.03, 0.15, 0.02, 0.11, 0.05, 0.08, { tint: hex("#d9b64a"), lm: 2, e: 0.5, seg: 12, rows: 5 }); rod(k, "steel", [[-0.134, 0.23, 0], [-0.12, 0.1, 0.09], [0, 0.06, 0.14], [0.12, 0.1, 0.09], [0.134, 0.23, 0]], 0.004, { tint: [0.6, 0.6, 0.6], lm: 1 }); }); R.solids.push([0.2, 1.9, 0.68, 2.85]);
  // (a bell on a board, the round clock in red figures, over the bags' beam on the back wall)
  yield; R.wall("back", () => { k.box("lacquer", 14.05, 2.7, 0.03, 0.92, 0.42, 0.06, { tint: BLACK, lm: 5, bevel: 0.01, skip: "n" }); k.rect("pic-lit", [13.63, 2.74, 0.0608], [0.84, 0, 0], [0, 0.34, 0], { pic: R.pic(0.84, 0.34, (g, w, h) => { g.fillStyle = "#0b0a0a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff4a2e"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${h * 0.86}px ${TALL}`; g.fillText("3 · 2:47", w / 2, h * 0.54, w * 0.92); }, 420), tint: [1.3, 1.3, 1.3], lm: 0.4, noCast: true }); k.box("oak", 14.05, 2.18, 0.012, 0.34, 0.34, 0.024, { tint: hex("#6f4a30"), lm: 3, bevel: 0.006, skip: "n" }); k.at(14.05, 2.36, 0.03, 0, () => { k.grid("brass", [[0.115, 0.0], [0.112, 0.02], [0.085, 0.042], [0.03, 0.052], [0.002, 0.053]].map(([a, z]) => Array.from({ length: 25 }, (_, i): V3 => [Math.cos((i / 24) * 6.2832) * a, Math.sin((i / 24) * 6.2832) * a, z])), { tint: [0.75, 0.56, 0.3], lm: 4, flip: true }); k.lathe("steel", 0, -0.008, 0.055, [[0, 0], [0.014, 0.0], [0.014, 0.016], [0, 0.016]], 10, { tint: BLACK, lm: 1 }); }); k.tube("linen", [[14.05, 2.24, 0.05], [14.05, 1.95, 0.05]], 0.004, 5, { tint: SAND, lm: 1 }); });
}
/** Everything else that thirty years have brought: ropes on hooks, a lorry's tyre, leather balls, a small bag for speed, rules by hand, bags of those who train, a bucket for chalk. */
function* used(R: RoomSet): Generator<void, void> {
  const k = R.k, U: RGB = [0.045, 0.045, 0.047]; // the tyre, leaning on the wall by the changing rooms' corner
  yield; const c = Math.cos(0.2), s = Math.sin(0.2);
  // The shoulder rests on the rubber tiles, the upper sidewall against the mirror.
  k.at(10 - 0.0175 - (0.125 * c + 0.42 * s), 0.0045 + 0.48 * c + 0.1 * s, -3.55, 0, () => {
    const wheel = (a: number, r: number, u: number): V3 => { const y = Math.sin(a) * r; return [u * c + y * s, y * c - u * s, Math.cos(a) * r]; };
    const N = 40, W = [[0.27, -0.1], [0.42, -0.125], [0.48, -0.1], [0.5, 0], [0.48, 0.1], [0.42, 0.125], [0.27, 0.1], [0.25, 0]];
    k.grid("rubber", [...W, W[0]].map(([r, u]) => Array.from({ length: N + 1 }, (_, i) => wheel((i / N) * 2 * P, r, u))), { tint: U, lm: 9, flip: true });
    // Wrap the tread over the same crown, fading into the shoulders.
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 2 * P;
      k.grid("rubber", [-0.08, -0.05, 0.05, 0.08].map((t) => [-0.1, -0.075, 0, 0.075, 0.1].map((u) => {
        const edge = Math.abs(t) > 0.06 || Math.abs(u) > 0.08;
        return wheel(a + t + Math.abs(u) * 0.6, (edge ? 0.494 : 0.505) - Math.abs(u) * 0.2, u);
      })), { tint: mul(U, 0.7), lm: 1, pc: true });
    }
  }); R.solids.push([9.3, -4.1, 10, -3.0]);
  yield; R.wall("right", () => { for (const [i, x] of [1.0, 1.28, 1.56, 1.84].entries()) { k.tube("steel", [[x, 2.0, 0.002], [x, 1.99, 0.05], [x, 2.02, 0.06]], 0.005, 6, { tint: U, lm: 1 }); const t = [RED, U, hex("#d9b64a"), PETROL][i], y = 1.98; for (let j = 0; j < 3; j++) rod(k, "rubber", [[x - 0.004, y, 0.03 + j * 0.01], [x - 0.075 - j * 0.014, y - 0.32, 0.03 + j * 0.008], [x, y - 0.68 - j * 0.03 - (i % 2) * 0.06, 0.03 + j * 0.008], [x + 0.075 + j * 0.014, y - 0.32, 0.03 + j * 0.008], [x + 0.004, y, 0.03 + j * 0.01]], 0.0042, { tint: t, lm: 1, pc: j === 1, steps: 6, seg: 5 }); for (const q of [-1, 1]) k.tube("lacquer", [[x + q * 0.03, y - 0.05, 0.062], [x + q * 0.035, y - 0.19, 0.064]], 0.013, 8, { tint: i % 2 ? hex("#c79a6a") : U, lm: 1 }); } });
  // leather balls in a rack of pipes; the bag for speed under its board; a carton for lost things
  yield; R.wall("front", () => { extinguisher(R, 8.6); exitSign(R, 10, 3.0); evacuation(R, 11.55, 1.72); wallFan(k, 4.68, 3.1, { tint: U, r: 0.26 }); }); R.wall("back", () => { wallFan(k, 10.0, 3.2, { tint: U, r: 0.26 }); }); camera(k, 9.3, R.h - 0.02, 6.4);
  yield; k.at(9.62, 0, 1.45, -P / 2, () => { for (const s of [-1, 1]) for (const z of [-0.14, 0.14]) k.box("steel", s * 0.5, 0, z, 0.035, 0.95, 0.035, { tint: U, lm: 2 }); for (const y of [0.16, 0.52, 0.88]) for (const z of [-0.14, 0.14]) k.box("steel", 0, y, z, 1.0, 0.03, 0.03, { tint: U, lm: 2, skip: "ew" }); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { if (j === 2 && i === 1) continue; const r = 0.135 - j * 0.008; soft(k, "leather", -0.32 + i * 0.32, 0.165 + j * 0.36, 0, r * 2, r * 2, r * 2, { tint: [hex("#7a4326"), hex("#8f5a34"), U, hex("#6b3a22"), RED, hex("#8f5a34"), hex("#7a4326"), U, PETROL][j * 3 + i], lm: 5, e: 1, seg: 18, rows: 12 }); } }); R.solids.push([9.38, 0.9, 9.95, 2.0]);
  yield; k.at(2.35, 0, 3.35, 0, () => { k.tube("steel", [[0, 0.03, 0], [0, 2.05, 0]], 0.035, 14, { tint: U, lm: 3 }); k.box("steel", 0, 0, 0, 0.7, 0.03, 0.7, { tint: U, lm: 4, bevel: 0.004 }); bolts(k, [[-0.28, 0.03, -0.28], [0.28, 0.03, -0.28], [-0.28, 0.03, 0.28], [0.28, 0.03, 0.28]], 0.012); k.tube("steel", [[0, 1.90, 0], [0, 1.90, 0.42]], 0.028, 12, { tint: U, lm: 2 }); k.tube("steel", [[0, 1.55, 0.03], [0, 1.88, 0.34]], 0.016, 8, { tint: U, lm: 1 }); k.lathe("oak", 0, 1.80, 0.46, [[0, 0], [0.3, 0], [0.305, 0.02], [0.3, 0.045], [0, 0.045]], 40, { tint: hex("#b98a55"), lm: 5 }); k.tube("steel", [[0, 1.76, 0.46], [0, 1.80, 0.46]], 0.014, 12, { tint: [0.6, 0.6, 0.6], lm: 1 });
    // (a bag for speed: a drop of leather, 16 cm wide, its middle at the height of a face)
    k.lathe("leather", 0, 1.425, 0.46, [[0.001, 0], [0.022, 0.003], [0.044, 0.014], [0.062, 0.034], [0.074, 0.062], [0.08, 0.095], [0.078, 0.128], [0.068, 0.165], [0.05, 0.205], [0.032, 0.243], [0.02, 0.275], [0.013, 0.305], [0.011, 0.335]], 32, { tint: RED, lm: 6 }); }); R.solids.push([2.0, 3.0, 2.7, 4.05]); /* (nor does the camera stand behind it) */ R.tall.push([2.0, 3.0, 2.7, 4.12, 2.1]);
  // rules by hand, a list of who has paid, somebody's things on the benches, a chalk bucket, a bin
  yield; R.wall("back", () => { k.rect("pic", [18.55, 1.5, 0.006], [0.62, 0, 0], [0, 0.86, 0], { pic: R.pic(0.62, 0.86, rules, 420), lm: 7, noCast: true }); for (const [x, y] of [[18.6, 2.31], [19.12, 2.3], [18.6, 1.55], [19.12, 1.54]]) k.box("lacquer", x, y, 0.007, 0.07, 0.03, 0.001, { tint: hex("#d9d3c0"), lm: 1, skip: "n", noCast: true }); }); clipboard(R, 5.05, 1.085, 4.42, P - 0.2, { title: "Mensualidad" }); handCard(R, 7.05, 1.08, 4.52, "Toallas\nen recepción", { w: 0.15, h: 0.09 });
  yield; k.at(3.45, 0.458, 6.55, 0.2, () => { k.box("linen", 0, 0, 0, 0.5, 0.22, 0.25, { tint: U, lm: 5, bevel: 0.06 }); for (const s of [-1, 1]) k.tube("linen", [[-0.12, 0.2, s * 0.08], [-0.1, 0.3, s * 0.05], [0.1, 0.3, s * 0.05], [0.12, 0.2, s * 0.08]], 0.009, 6, { tint: RED, lm: 1 }); }); for (const [x, z, t] of [[2.6, 6.5, PETROL], [-2.75, 6.5, RED], [-0.5, 3.35, [0.75, 0.76, 0.78]]] as [number, number, RGB][]) k.lathe("gloss", x, x > -0.6 && x < 0 ? 0 : 0.458, z, [[0, 0], [0.034, 0], [0.036, 0.01], [0.036, 0.17], [0.022, 0.2], [0.022, 0.225], [0, 0.226]], 16, { tint: t, lm: 2 }); soft(k, "wool", -3.05, 0.458, 6.5, 0.36, 0.03, 0.3, { tint: STONE, lm: 4, e: 0.5, seg: 14, rows: 4 }); bin(R, 4.35, 6.62, P, "swing");
  yield; k.at(5.55, 0, -5.55, 0, () => { k.lathe("lacquer", 0, 0, 0, [[0, 0], [0.13, 0], [0.15, 0.32], [0.155, 0.33], [0.145, 0.32], [0.125, 0.05], [0, 0.05]], 22, { tint: hex("#d9d4c6"), lm: 5 }); soft(k, "plaster", 0, 0.24, 0, 0.27, 0.07, 0.27, { tint: [1, 1, 1], lm: 3, e: 1, seg: 14, rows: 5 }); }); R.solids.push([5.38, -5.72, 5.72, -5.38]);
}
/** A sheet of birch plywood: broad flames of the peeled trunk, its layers at the cut edges, screws, chalk and black soles, a hole to lift it by. */
const plywood = (a: number, b: number, grip: boolean): Draw => (g, w, h) => {
  const q = rng(Math.round(a * 100 + b * 7)), s = w / a; g.fillStyle = "#cda671"; g.fillRect(0, 0, w, h); const cy = h * (0.35 + q() * 0.3); for (let i = 0; i < 46; i++) { const d = (i / 46) ** 1.15 * h * 0.8, o = (q() - 0.5) * 8; for (const e of [-1, 1]) { g.strokeStyle = `rgba(${116 + q() * 30},${74 + q() * 20},${34 + q() * 14},${0.12 + q() * 0.24})`; g.lineWidth = s * (0.001 + q() * 0.0035); g.beginPath(); for (let x = -10; x <= w + 10; x += w / 24) { const u = x / w - 0.46; g.lineTo(x, cy + e * (d + h * 0.16 * u * u * (1 + i * 0.05)) + o + Math.sin(u * 9 + i * 0.13) * h * 0.012); } g.stroke(); } }
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(80,48,22,${0.05 + q() * 0.12})`; g.fillRect(q() * w, q() * h, s * (0.004 + q() * 0.02), Math.max(1, s * 0.0008)); } for (let i = 0; i < 34; i++) { g.strokeStyle = i % 3 ? `rgba(24,22,22,${0.06 + q() * 0.22})` : "rgba(255,252,244,.3)"; g.lineWidth = s * (0.002 + q() * 0.008); const x = q() * w, y = h * (1 - q() * q()), t = q() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * s * 0.06, y + Math.sin(t) * s * 0.02); g.stroke(); }
  const e = s * 0.018; for (const [x, y, ww, hh] of [[0, 0, e, h], [w - e, 0, e, h]]) { for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "#8a6238" : "#d8b684"; g.fillRect(x + (i * ww) / 7, y, ww / 7 + 0.5, hh); } } for (const x of [e * 0.5, w - e * 0.5]) for (let i = 0; i < 4; i++) { g.fillStyle = "#4a443c"; g.beginPath(); g.arc(x, h * (0.12 + i * 0.253), s * 0.0042, 0, 7); g.fill(); }
  if (!grip) return; g.fillStyle = "#1a120b"; g.beginPath(); g.roundRect(w / 2 - s * 0.065, h * 0.3 - s * 0.02, s * 0.13, s * 0.04, s * 0.02); g.fill(); g.strokeStyle = "#e3c596"; g.lineWidth = s * 0.004; g.beginPath(); g.arc(w / 2, h * 0.3 + s * 0.012, s * 0.052, 0.5, 2.64); g.stroke(); g.fillStyle = "rgba(24,26,28,.78)"; g.font = `${s * 0.12}px ${TALL}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(Math.round(b * 100)), w * 0.5, h * 0.68);
};
// Two people rest on the edge. The lowest rope gives most behind them.
function give(x: number, y: number) {
  const t = (x + 3.34) / 2.98;
  return Math.max(0, Math.min(10 * t, 1, (1 - t) / 0.6)) * (1.66 - y) * 0.18;
}
/** What this afternoon has left: hand wraps over a rope, a robe on a corner, boxes of plywood to jump on with somebody's things, weights that nobody has put back, chalk, a rope that lies as it fell. */
function* today(R: RoomSet): Generator<void, void> {
  const k = R.k, q = rng(77), T = 0.42, zf = 0.9 + 1.68, W = [RED, [0.05, 0.05, 0.055] as RGB, hex("#e8e0cc"), hex("#d9b64a"), RED];
  // hand wraps, washed, over the ring's upper ropes: each hangs in its own two lengths
  yield; W.forEach((t, i) => { const x = -3.05 + i * 0.27 + q() * 0.08, y = T + 0.4 + 0.84 - 0.02, a = 0.28 + q() * 0.42, b = 0.2 + q() * 0.4, e = (q() - 0.5) * 0.06; k.grid("linen", [[y - a, 0.03], [y - a * 0.5, 0.026], [y - 0.01, 0.022], [y + 0.02, 0.004], [y - 0.01, -0.022], [y - b * 0.6, -0.026], [y - b, -0.022]].map(([u, v], j) => [-0.026, 0.026].map((c): V3 => [x + c + e * Math.abs(j - 3) * 0.3, u, zf + v - give(x, u)])), { tint: t, lm: 5 }); k.grid("linen", [[y - b, -0.0225], [y - b * 0.6, -0.0265], [y - 0.01, -0.0225], [y + 0.0195, 0.0035], [y - 0.01, 0.0215], [y - a * 0.5, 0.0255], [y - a, 0.0295]].map(([u, v], j) => [-0.026, 0.026].map((c): V3 => [x + c + e * Math.abs(3 - j) * 0.3, u, zf + v - give(x, u)])), { tint: mul(t, 0.85), lm: 3, noCast: true }); });
  // (before the ring two sit on its edge and catch their breath, as on the photograph)
  yield; R.solids.push([-3.4, 2.7, -1.75, 3.4]);
  yield; for (const [x, z, a] of [[-1.62, 3.02, 0.5], [-1.47, 3.1, 0.15]] as [number, number, number][]) k.at(x, 0, z, a, () => { soft(k, "leather", 0, 0.016, 0.035, 0.092, 0.085, 0.25, { tint: [0.055, 0.055, 0.06], lm: 7, e: 0.8, ev: 0.7, seg: 18, rows: 8 }); soft(k, "leather", 0, 0.03, -0.045, 0.082, 0.19, 0.115, { tint: [0.055, 0.055, 0.06], lm: 7, e: 0.7, ev: 0.3, seg: 16, rows: 7 }); k.box("rubber", 0, 0.0, 0.03, 0.08, 0.018, 0.235, { tint: [0.4, 0.38, 0.34], lm: 3, bevel: 0.008, skip: "b" }); for (let i = 0; i < 5; i++) k.box("linen", 0, 0.092 + i * 0.022, 0.006 - i * 0.002, 0.04, 0.006, 0.006, { tint: [0.8, 0.78, 0.72], lm: 1, skip: "n", pc: true, noCast: true }); });
  // a pair of gloves over the red corner's post, tied together; a towel over the ropes beside it
  yield; for (const [s, dy] of [[-1, 0], [1, -0.07]]) { soft(k, "leather", -1.85 - 1.68 + s * 0.1, T + 1.0 + dy, zf + 0.09, 0.15, 0.26, 0.15, { tint: hex("#8f2a20"), lm: 5, e: 0.7, seg: 16, rows: 9 }); soft(k, "leather", -1.85 - 1.68 + s * 0.1 + s * 0.055, T + 1.13 + dy, zf + 0.12, 0.06, 0.12, 0.07, { tint: hex("#7a241b"), lm: 3, e: 0.8, seg: 10, rows: 6 }); k.lathe("leather", -1.85 - 1.68 + s * 0.1, T + 1.24 + dy, zf + 0.09, [[0.052, 0], [0.05, 0.075], [0.044, 0.078]], 14, { tint: hex("#e6dcc6"), lm: 2 }); k.tube("linen", [[-1.85 - 1.68 + s * 0.1, T + 1.3 + dy, zf + 0.09], [-1.85 - 1.68 + s * 0.05, T + 1.42, zf + 0.05], [-1.85 - 1.68, T + 1.44, zf]], 0.004, 5, { tint: hex("#e6dcc6"), lm: 1 }); }
  // plywood boxes to jump on, one on its side; on them a towel, a bottle, a phone, chalk hands
  yield; const ply = hex("#b98f5a"), plyPic = new Map<string, ReturnType<RoomSet["pic"]>>(), sheet = (a: number, b: number, grip: boolean) => { const id = [a, b, grip].join(); let p = plyPic.get(id); if (!p) { p = R.pic(a, b, plywood(a, b, grip), 330); plyPic.set(id, p); } return p; }, box3 = (x: number, y: number, z: number, r: number, a: number, h: number, b: number) => k.at(x, y, z, r, () => { const w = { lm: 9, bevel: 0 }; k.box("oak", 0, 0.001, 0, a - 0.002, h - 0.002, b - 0.002, { tint: mul(ply, 0.5), lm: 2, skip: "nsewtb".replace("b", y ? "b" : "") }); for (const s of [1, -1]) { k.rect("pic", [-s * a / 2, 0, s * b / 2], [s * a, 0, 0], [0, h, 0], { ...w, pic: sheet(a, h, true) }); k.rect("pic", [s * a / 2, 0, s * b / 2], [0, 0, -s * b], [0, h, 0], { ...w, pic: sheet(b, h, false) }); } k.rect("pic", [-a / 2, h, b / 2], [a, 0, 0], [0, 0, -b], { ...w, pic: sheet(a, b, false) }); });
  yield; box3(3.95, 0, 1.55, 0.32, 0.76, 0.51, 0.61); box3(4.62, 0, 0.72, -0.5, 0.61, 0.38, 0.5); R.solids.push([3.45, 1.1, 4.45, 2.0], [4.25, 0.38, 5.0, 1.08]);
  yield; k.at(3.95, 0.511, 1.55, 0.6, () => { soft(k, "wool", -0.1, 0, 0.05, 0.34, 0.05, 0.26, { tint: hex("#d8cfba"), lm: 4, e: 0.4, seg: 16, rows: 5 }); k.box("wool", 0.02, 0.03, 0.14, 0.2, 0.022, 0.16, { tint: hex("#cfc5ae"), lm: 3, bevel: 0.01 }); k.lathe("gloss", 0.24, 0, -0.08, [[0, 0], [0.036, 0], [0.038, 0.01], [0.038, 0.15], [0.03, 0.18], [0.016, 0.2], [0.016, 0.225], [0, 0.226]], 16, { tint: hex("#2f8f8a"), lm: 3 }); k.box("gloss", 0.12, 0, -0.16, 0.074, 0.009, 0.15, { tint: [0.03, 0.03, 0.035], lm: 2, bevel: 0.003 }); });
  // two dumbbells and a disc where somebody has let go of them; a kettlebell far from its row; cones; a skipping rope as it fell
  yield; k.at(5.55, 0, -0.55, 0.9, () => dumbbell(k, 0, 0.0045, 0, 0.062)); k.at(5.95, 0, -0.42, 1.35, () => dumbbell(k, 0, 0.0045, 0, 0.062)); kettlebell(k, 3.35, -0.35, 0.115, hex("#8f2a20"), 0.7); k.lathe("rubber", 5.35, 0.0045, -4.2, [[0, 0], [0.222, 0], [0.225, 0.008], [0.225, 0.045], [0.21, 0.052], [0.12, 0.04], [0.06, 0.05], [0.026, 0.05], [0.026, 0.02]], 34, { tint: BLACK, lm: 7 });
  yield; for (const [x, z, t] of [[2.35, 0.9, 1], [2.75, -0.7, 0.7]] as [number, number, number][]) k.lathe("lacquer", x, 0.0045, z, [[0.13, 0], [0.13, 0.006], [0.085, 0.012], [0.02, 0.21], [0.012, 0.212], [0.06, 0.012]], 18, { tint: mul(hex("#d9662f"), t), lm: 4 });
  yield; k.tube("rubber", Array.from({ length: 34 }, (_, i): V3 => { const u = i / 33, a = u * 9.4; return [5.7 + Math.cos(a) * (0.34 - u * 0.12) + u * 0.5, 0.0095, 2.35 + Math.sin(a * 0.9) * (0.2 + u * 0.12)]; }), 0.0045, 5, { tint: [0.035, 0.035, 0.04], lm: 1 }); for (const [x, z, a] of [[6.04, 2.36, 0.3], [6.02, 2.62, 2.1]]) k.tube("lacquer", [[x, 0.018, z], [x + Math.cos(a) * 0.15, 0.018, z + Math.sin(a) * 0.15]], 0.0135, 8, { tint: hex("#c79a6a"), lm: 1 });
  // chalk: hands on the boxes' edge, a cloud round the bar, white steps that lead away from it
  yield; const dust = (x: number, y: number, z: number, s: number, a: number) => k.poly("plaster", [x, y, z], [Math.cos(a), 0, Math.sin(a)], [Math.sin(a), 0, -Math.cos(a)], Array.from({ length: 10 }, (_, j): [number, number] => { const t = (j / 10) * 6.28, r = s * (0.55 + 0.45 * Math.sin(j * 2.1 + x * 9)); return [Math.cos(t) * r, Math.sin(t) * r * 0.55]; }), [], { tint: [0.46, 0.46, 0.45], lm: 2, noCast: true });
  yield; for (let i = 0; i < 9; i++) dust(5.75 - i * 0.24 + (i % 2) * 0.1, 0.0082 + i * 0.00012, -5.0 + i * 0.27 + (i % 2) * 0.17, 0.075 - i * 0.0055, 2.4); for (let i = 0; i < 5; i++) dust(5.3 + q() * 0.6, 0.0084 + i * 0.0002, -5.5 + q() * 0.6, 0.06 + q() * 0.07, q() * 6);
  // the thin red line over the oil paint, by hand
  yield; for (const [side, L] of [["back", [[0, 0.62], [4.86, 5.14], [9.36, 16.98], [18.24, 20]]], ["right", [[0, 14]]], ["front", [[0, 1.22], [4.38, 5.02], [8.18, 8.72], [11.28, 11.82], [14.98, 15.62], [18.78, 20]]]] as ["back" | "right" | "front", number[][]][]) R.wall(side, () => { for (const [a, b] of L) k.poly("painted", [0, 0, 0.0075], [1, 0, 0], [0, 1, 0], [[a, 1.705], [b, 1.709], [b, 1.741], [a, 1.735]], [], { tint: hex("#8f2f26"), lm: 3, noCast: true }); });
  // where water has run down under the cooler, and what it has done to the wall
  yield; R.wall("right", () => { const kk = R.k; for (const [x, w, l] of [[2.32, 0.07, 1.1], [2.44, 0.04, 0.7], [2.25, 0.03, 0.5]]) kk.poly("plaster", [x, 3.32, 0.0016], [1, 0, 0], [0, 1, 0], [[-w / 2, 0], [-w * 0.3, -l * 0.6], [0, -l], [w * 0.35, -l * 0.7], [w / 2, 0]], [], { tint: hex("#c9bd9c"), lm: 2, noCast: true }); });
}
/** The rules of the house, with a thick pen on a sheet of card. */
const rules: Draw = (g, w, h) => { g.fillStyle = "#efe6cf"; g.fillRect(0, 0, w, h); g.fillStyle = "#b3281f"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${h * 0.085}px 'Colibri Hand', cursive`; g.fillText("REGLAS DE LA CASA", w / 2, h * 0.09, w * 0.88); g.textAlign = "left"; g.fillStyle = "#22201c"; g.font = `${h * 0.062}px 'Colibri Hand', cursive`; ["1. Se saluda al llegar.", "2. Toalla siempre.", "3. Las pesas vuelven", "    a su lugar. ¡TODAS!", "4. Aquí nadie pelea", "    enojado.", "5. El agua es de todos.", "6. Una más. Siempre."].forEach((t, i) => g.fillText(t, w * 0.07, h * (0.22 + i * 0.094), w * 0.88)); g.strokeStyle = "#b3281f"; g.lineWidth = h * 0.006; g.beginPath(); g.moveTo(w * 0.07, h * 0.545); g.lineTo(w * 0.76, h * 0.54); g.stroke(); for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? "rgba(255,250,230,.1)" : "rgba(80,60,30,.05)"; g.fillRect((((i * 7919) % 997) / 997) * w, (((i * 6151) % 991) / 991) * h, 4, 2); } };

// The class board over the ring and the little desk screen give the same times.
const attendance: Draw = (g, w, h) => {
  g.scale(w / 600, h / 338);
  g.fillStyle = "#102a30"; g.fillRect(0, 0, 600, 338);
  g.fillStyle = "#f4edd8"; g.font = "bold 28px sans-serif"; g.fillText("Gimnasio Colibrí", 25, 45);
  g.fillStyle = "#84d7c6"; g.font = "bold 18px sans-serif"; g.fillText("ASISTENCIA", 450, 43);
  g.fillStyle = "#28515a"; g.fillRect(18, 68, 564, 97);
  g.fillStyle = "#f9cf76"; g.beginPath(); g.arc(67, 116, 28, 0, 7); g.fill();
  g.strokeStyle = "#243730"; g.lineWidth = 6; g.beginPath(); g.moveTo(53, 117); g.lineTo(63, 127); g.lineTo(81, 106); g.stroke();
  g.fillStyle = "#ffffff"; g.font = "bold 25px sans-serif"; g.fillText("Entrada registrada", 118, 112);
  g.fillStyle = "#adccc9"; g.font = "18px sans-serif"; g.fillText("Pase mensual    /    0274", 119, 142);
  g.fillStyle = "#d4e4df"; g.font = "bold 17px sans-serif"; g.fillText("PRÓXIMAS CLASES", 25, 200);
  ["Bici fija", "Box", "Box"].forEach((a, i) => {
    const x = 25 + i * 190;
    g.fillStyle = i ? "#27454d" : "#b0422d"; g.fillRect(x, 214, 168, 96);
    g.fillStyle = "#fff8e4"; g.font = "bold 22px sans-serif"; g.fillText(a, x + 12, 251);
    g.font = "17px sans-serif"; g.fillText(["Mar.  ·  18 h", "Mié.  ·  07 h", "Mié.  ·  19 h"][i], x + 12, 287);
  });
};

function* checkIn(R: RoomSet, T: number): Generator<void, void> {
  const { k } = R, top = topOf(k, 5.55, T, 4.32);
  yield; lay(k, top, () => {
    k.at(5.55, T, 4.32, P + 0.15, () => {
      k.box("rubber", 0, 0, 0.199, 0.35, 0.012, 0.124, { bevel: 0.005, tint: BLACK });
      const keys = R.pic(0.344, 0.116, (g, w, h) => {
        g.fillStyle = "#202124"; g.fillRect(0, 0, w, h);
        g.font = "bold 11px sans-serif";
        for (let j = 0; j < 5; j++) for (let i = 0; i < 15; i++) {
          if (j === 4 && i > 3 && i < 10) continue;
          const x = w * (0.008 + i * 0.066), y = h * (0.02 + j * 0.195);
          g.fillStyle = i === 0 && !j ? "#be493b" : "#49494b";
          g.fillRect(x, y, w * (j === 4 && i === 3 ? 0.456 : 0.06), h * 0.17);
          g.fillStyle = "#d7d3c7"; g.fillText(["1234567890-+", " QWERTYUIOP", " ASDFGHJKLÑ", " ZXCVBNM", ""][j][i] ?? "", x + 4, y + 13);
        }
      }, 1330);
      label(k, keys, 0, 0.0124, 0.199, 0.344, 0.116);
      soft(k, "lacquer", 0.24, 0, 0.196, 0.062, 0.032, 0.1, { tint: BLACK, e: 0.7, seg: 18, rows: 8 });
      k.tube("rubber", [0.2365, 0.237, 0.243, 0.2435].map(x => [x, 0.028, 0.175]), a => a === 0 || a === 1 ? 0 : 0.0075, 16, { tint: hex("#242323") });
      k.box("glow", 0.235, 0.124, -0.0055, 0.004, 0.002, 0.001, { tint: [0.02, 0.56, 0.25] });
      k.at(-0.385, 0, 0.18, 0.24, () => {
        const card = R.pic(0.09, 0.057, (g, w, h) => {
          g.fillStyle = "#f3eee1"; g.fillRect(0, 0, w, h); g.fillStyle = "#20595c"; g.fillRect(0, 0, w, h * 0.51);
          g.fillStyle = "white"; g.font = "bold 16px sans-serif"; g.fillText("Gimnasio Colibrí", 8, 28);
          code(g, 9, h * 0.58, w * 0.53, h * 0.3); g.fillText("0274", w * 0.68, h * 0.82);
        }, 1900);
        k.box("lacquer", 0, 0, 0, 0.09, 0.0015, 0.057, { tint: STONE, bevel: 0.0007 });
        label(k, card, 0, 0.0019, 0, 0.089, 0.056, true);
      });
    });
    biro(k, 6.215, T, 4.184, 0.24, PETROL);
    towels(R, T);
  });
}

/** Soft cotton with a stitched band and an uneven turn at the end of each roll. */
function towels(R: RoomSet, T: number) {
  const k = R.k, r = rng(748);
  const cloth = R.pic(0.036, 0.018, (g, w, h) => {
    g.fillStyle = "#e9e2c9"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#0f545e"; g.font = "bold 17px sans-serif"; g.textAlign = "center"; g.fillText("COLIBRÍ", w / 2, h * 0.66);
    for (let i = 3; i < w; i += 5) { g.fillRect(i, 2, 3, 1); g.fillRect(i, h - 4, 3, 1); }
  }, 2440);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j; i++) {
    const X = 7.6 + (i - 1.5 + j / 2) * 0.09, Y = T + 0.045 + j * 0.0779, Z = 4.27 + r() * 0.065;
    const c = mul((i + j * 2) % 4 === 1 ? hex("#92b8b2") : hex("#fff2db"), 0.84 + 0.18 * r());
    const n = 28, phase = r() * 6.28, sizes = [0.94, 1, 1, 0.99, 1, 1, 1, 0.99, 1, 1, 0.94];
    const loop = (z: number, radius: number) => Array.from({ length: n + 1 }, (_, m): V3 => {
      const a = 2 * P * m / n, d = radius * 0.045 * (1 + 0.009 * Math.sin(3 * a + phase) + 0.005 * Math.sin(7 * a + phase + 12 * z));
      return [X + d * Math.cos(a), Y + d * Math.sin(a), Z + z + Math.sin(3 * a + phase) * 0.0015 * radius];
    });
    const rows = [-0.16, -0.154, -0.139, -0.135, -0.13, -0.123, 0.13, 0.135, 0.139, 0.154, 0.16].map((z, m) => loop(z, sizes[m]));
    for (const [a, b, band] of [[0, 2, 0], [2, 3, 1], [3, 4, 0], [4, 5, 1], [5, 7, 0], [7, 8, 1], [8, 10, 0]]) {
      k.grid("linen", rows.slice(a, b + 1), { tint: band ? mul(PETROL, 1.5) : c });
      const p = k.pieces[k.pieces.length - 1];
      p.uv = p.uv.map(v => v * 3);
    }
    // The hem turns out on a few of the outside rolls.
    if (i === 0 && j !== 1) {
      const strip = [14, 13, 12].map(i => [-0.119, -0.083].map(z => loop(z, 1.014)[i]));
      k.grid("pic", strip, { pic: cloth });
    }
    for (const s of [-1, 1]) {
      // The spiral is a fold in the end itself. Each turn darkens its neighbour.
      const cols: number[] = [];
      const end = Array.from({ length: 19 }, (_, j) => {
        const radius = (1 - j / 18) * 0.94;
        return loop(s * 0.16, radius).map(([x, y, z], i): V3 => {
          const a = i * P * 2 / n;
          const u = Math.max(0, Math.cos(phase + j * 0.98 + a + 0.4 * Math.sin(3 * a + phase) + 0.2 * Math.cos(5 * a))), fold = u * u * Math.min(j, 1, (18 - j) / 2);
          const light = (1.03 - 0.39 * fold) * Math.min(1, 0.42 + radius * 2.8);
          cols.push(light, light, light);
          return [x, y, z + s * ((0.0027 + 0.0012 * Math.sin(a * 3 + phase) * radius) * Math.min(j, 1) - 0.0023 * fold - 0.004 * Math.max(0, 1 - radius * 12))];
        });
      });
      k.grid("linen", end, { flip: s < 0, tint: c, cols });
      const p = k.pieces[k.pieces.length - 1];
      p.uv = p.uv.map(v => v * 2.5);
    }
  }
}
