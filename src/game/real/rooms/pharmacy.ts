// Farmacia del Puerto (pharmacy). Don Héctor's: his grandfather's botica of 1912, of which the green cabinet with its drawers and jars is left, and
// round it the chemist's of today: steel shelves, porcelain tiles, a fridge for medicines, trays with prescriptions. Under the old ceiling hangs one of white
// tiles with panels of light, the walls are painted white, new tiles lie where old ones broke. Shelves, counter, scales, chairs and the door to the doctor stand where the game has them (plans.json).
import { curves } from "./curves";
import type { Spot } from "../folk";
import { leaves } from "./boughs";
import { biro, code, cover, docket, label, lay, putAway, sale, screenBack, topOf } from "./mostrador";
import { rng } from "../kit";
import { roundShade, shade } from "./years";
import { print } from "./art";
import { BRASS, WHITE, framed, minisplit, pot, socket, spots } from "./furniture";
import { fern, fig, monstera, trailing, within } from "./greens";
import { SANS, SERIF, fit, plaque, sign } from "./letters";
import { coldcase } from "./machines";
import { door, entrance, wall, windowIn } from "./parts";
import { hex, mul, type RGB, type RoomSet, type RoomSpec, type V3 } from "./set";
import { albarelo, baskets, carousel, chest, cross, gondola, hanging, waitSeat } from "./store";
import { rod, soft, turned } from "./shapes";
import { bin, camera, cardReader, codeStand, crates, evacuation, exitSign, extinguisher, handCard, papers, receipts, register, rubberMat } from "./details";
import { PACKS, fallen, medFridge, nappies, pack, packRow, paperBag, recipeTray } from "./farmacia";
import { LED, keys, monitor, program, sheetSign, wallScreen } from "./office";
import { COOL, COOLGLOW, STEEL, gel, sensor } from "./service";
import { mineral, restShade } from "./clinic-things";
import { flatBoxes, lowShelf, openTray, shelfFlag, twoSteps } from "./pharmacy-things";

const PAINT: RGB = [0.83, 0.775, 0.68], LIME = hex("#f4efe2"), OAK: RGB = [0.76, 0.54, 0.33], GREEN = hex("#1b4b34"), DEEP = hex("#123424"), STONE = hex("#efe9dc"), SAGE = hex("#a9ba9a"), BRONZE = hex("#26312b"), CLAY = hex("#b9694a"), MINT = hex("#dbe6d6"), CREAM = hex("#f4ecdc");
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, calm: 0.8, t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  at("frank", 6.3, 4.1, -P / 2, "sit", { top: "#a7b596", bottom: "#6a5a48" }, { seat: 0.445 }), at("maggie", 6.3, 3.4, -P / 2, "sitTalk", { top: "#c98263", bottom: "#efe4d0" }, { seat: 0.445 }), at("pili", -4.5, 0.55, P, "hip", { top: "#d9a04a", bottom: "#4a5a50" }), at("luis", -3.7, 3.85, P - 0.1, "shift", { top: "#f2ead8", bottom: "#5f6a56" }),
  at("beto", -5.8, 4.9, -P / 2, "sit", { top: "#7f93a0", bottom: "#4a4038" }, { seat: 0.445, busy: { do: "listen", with: [-6.64, 4.9, 1.07] } }), at("lucy", 3.05, -2.2, P + 0.1, "shift", { top: "#0c4028", bottom: "#efe4d2" }, { hold: "phone" }), at("ana", 4.2, 0.5, -0.45, "shift", { top: "#ecc3b4", bottom: "#ecc3b4" }),
];
const { dolor, panza, piel, higiene, bebe, vida, cura } = PACKS;
/** The word over a shelf, beside it what one finds there; the paint has come off its lower edge here and there. */
const head = (t: string, sub = "") => (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = "#0c4028"; g.fillRect(0, 0, w, h); g.fillStyle = "#f4ecdc"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, w * (sub ? 0.27 : 0.5), h * 0.54, w * (sub ? 0.46 : 0.9), h * 0.6, SERIF, "700"); if (sub) { g.fillStyle = "#c9d8bd"; fit(g, sub, w * 0.75, h * 0.56, w * 0.42, h * 0.32, SANS, "700"); } const r = rng(t.length * 9 + 1); for (let i = 0; i < 34; i++) { const x = r() * w, a = h * (0.02 + r() * r() * 0.12); g.fillStyle = `rgba(214,214,200,${0.25 + r() * 0.5})`; g.beginPath(); g.ellipse(x, r() < 0.75 ? h : 0, a * (0.6 + r() * 2), a * 0.6, 0, 0, 7); g.fill(); } };
export const pharmacy: RoomSpec = {
  id: "pharmacy", face: "n", h: 4.4, views: { front: 15, left: 12, right: 14 }, people, day: 7, exposure: 6.1, outside: 3.65, deep: -0.2, polish: 0.36,
  palettes: { pasta: [hex("#9fb596"), hex("#e9ead9"), hex("#7f9c7e"), hex("#e6e4d4")] },
  *build(R) {
    const { k, w, d } = R, IN = [-w / 2, -d / 2, w / 2, d / 2], lamp = (p: V3, q: number) => R.lamp(p, q);
    // ---- the shell: a band of light over the shelves on the sunny side, a tall window to the palms, shop windows
    yield; const inn = entrance(R, { frame: [0.62, 0.64, 0.65], leaf: [0.7, 0.72, 0.73], h: 2.7, mat: hex("#4c5a55") }), shop = [{ x: 1.5, y: 0.9, w: 3.1, h: 2.35 }, { x: 9.4, y: 0.9, w: 3.7, h: 2.35 }], palms = { x: 3.95, y: 0.7, w: 2.0, h: 2.85, arch: 0.6 }, sun = { x: 3.4, y: 2.62, w: 5.4, h: 0.95 }, L = { mat: "pintura", tint: PAINT, skirt: { h: 0.12, tint: hex("#5d756c"), mat: "lacquer" } };
    yield; wall(R, "back", [], L); yield; wall(R, "left", [palms], L); yield; wall(R, "right", [sun], L); yield; wall(R, "front", [inn, ...shop], L); const win = { frame: [0.6, 0.62, 0.63] as RGB, sillTint: hex("#dfe2e0"), sillMat: "marble" }; for (const [i, q] of [...shop, inn].entries()) yield* leaves(R, "front", q, { seed: 61 + i, open: i < 2 ? 0.1 : 0.3, gaps: 0.75, out: 1.1 }); /* (trees in the street break the sun on the floor) */ for (const q of shop) windowIn(R, "front", q, { ...win, panes: [3, 2], sill: 0.12 }); yield; windowIn(R, "left", palms, { ...win, panes: [2, 3], sill: 0.16 }); yield; windowIn(R, "right", sun, { ...win, panes: [5, 1], sill: 0.1 });
    // (the office's `baldosa`, laid smaller: 34 cm)
    yield; { const Q = 1.76, A = w / 2, B = d / 2; k.grid("baldosa", [[[-A, 0, B], [A, 0, B]], [[-A, 0, -B], [A, 0, -B]]], { uvs: [0, 0, w * Q, 0, 0, d * Q, w * Q, d * Q], lm: 24, noCast: true, tint: [0.90, 0.83, 0.70] }); }
    yield; const Q = 4.28; yield; mineral(R, -7, -6, 7, 6, Q, { up: 0, power: 15, lit: [2, 6, 10, 14, 18].flatMap((j) => [2, 8, 14, 20].map((i) => [i, j])), air: [[5, 8], [18, 8], [5, 16], [18, 16]], fresh: [[11, 4]] }); for (const [x, z, q] of [[-2.9, 2.6, "smoke"], [2.9, -2.1, "smoke"]] as [number, number, "smoke" | "water"][]) sensor(k, x, Q, z, q); yield; camera(k, -1.8, Q, -2.4); yield; camera(k, 4.6, Q, 4.7);
    // (a band of green tiles set into the floor before the counter: here one waits)
    yield; k.rect("pic", [-1.5, 0.0035, -2.03], [5, 0, 0], [0, 0, -0.17], { lm: 10, noCast: true, pic: R.pic(5, 0.17, (g, a, b) => { g.fillStyle = "#2c6349"; g.fillRect(0, 0, a, b); g.fillStyle = "#eef2ea"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Espere aquí su turno", a * 0.5, b * 0.54, a * 0.3, b * 0.62, SANS, "800"); const q = rng(8); for (let i = 0; i < 420; i++) { const X = a * (0.5 + (q() + q() + q() - 1.5) * 0.62), Y = q() * b; g.strokeStyle = `rgba(206,208,196,${0.08 + q() * 0.5})`; g.lineWidth = b * (0.01 + q() * q() * 0.12); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + (q() - 0.5) * b * 1.6, Y + (q() - 0.5) * b * 0.5); g.stroke(); } }, 260) });
    // ---- the cabinet: drawers below, shelves above, an arch in the middle with the oldest jars
    yield; R.wall("back", () => {
      const X0 = 3.4, X1 = 11.35, D = 0.42, W = X1 - X0, H = 2.95, B = 0.98; k.box("lacquer", (X0 + X1) / 2, B, 0.02, W, H - B, 0.03, { tint: mul(DEEP, 0.9), lm: 9, skip: "bn" }); k.box("lacquer", (X0 + X1) / 2, 0.08, D / 2 + 0.01, W, B - 0.08, D, { tint: GREEN, lm: 8, skip: "bn" }); k.box("rubber", (X0 + X1) / 2, 0, D / 2 - 0.02, W - 0.06, 0.08, D - 0.06, { tint: [0.03, 0.03, 0.03], lm: 3, skip: "bnt" }); k.box("oak", (X0 + X1) / 2, B, D / 2 + 0.02, W + 0.03, 0.035, D + 0.04, { tint: OAK, lm: 14, bevel: 0.006, skip: "n" });
      const nx = 26, ny = 4, dw = (W - 0.06) / nx, dh = (B - 0.14) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const X = X0 + 0.03 + dw * (i + 0.5), y = 0.11 + dh * j, op = [22, 61, 75].includes(i * ny + j) ? 0.05 + (i % 3) * 0.03 : (i * 3 + j * 7) % 11 === 0 ? 0.006 : 0; /* (three were not pushed shut) */ k.box("lacquer", X, y + 0.006, D + 0.018 + op / 2, dw - 0.014, dh - 0.014, 0.018 + op, { tint: mul(GREEN, 0.96 + (i * 13 + j * 7) % 9 * 0.033), lm: 5, bevel: 0.004, skip: op ? "n" : "bn" });
        const face = k.pieces.length;
        k.box("paper", X, y + dh * 0.55, D + 0.0285 + op, 0.085, 0.036, 0.003, { tint: CREAM, lm: 3, skip: "n", pc: true });
        indexCard(R, i, j, face);
        soft(k, "brass", X, y + dh * 0.24, D + 0.036 + op, 0.024, 0.024, 0.022, { tint: BRASS, lm: 1, e: 1, seg: 6, rows: 4, pc: (i + j) % 2 === 1 }); }
      // uprights, and the boards between them: five bays, the middle one wider
      const cuts = [X0, X0 + 1.42, X0 + 2.84, 8.0 - 0.72, 8.0 + 0.72, X1 - 1.31, X1].sort((a, q) => a - q); for (const x of cuts) k.box("lacquer", Math.min(X1 - 0.02, Math.max(X0 + 0.02, x)), B + 0.035, D / 2 - 0.02, 0.045, H - B - 0.035, D - 0.05, { tint: GREEN, lm: 9, bevel: 0.004, skip: "bn" }); k.box("lacquer", (X0 + X1) / 2, H, D / 2 + 0.0, W + 0.04, 0.05, D + 0.02, { tint: GREEN, lm: 9, bevel: 0.008, skip: "n" }); k.extrude("lacquer", [X0 - 0.02, H + 0.05, 0], [X1 + 0.02, H + 0.05, 0], [[D + 0.01, 0], [D + 0.05, 0.03], [D + 0.05, 0.06], [D - 0.02, 0.075]], { tint: GREEN, lm: 6 });
      const Y = [1.38, 1.76, 2.14, 2.52], r = rng(9); for (let q = 0; q < cuts.length - 1; q++) { const a = cuts[q] + 0.03, e = cuts[q + 1] - 0.03, mid = Math.abs((a + e) / 2 - 8) < 0.1; for (const [j, y] of [B + 0.035, ...Y].entries()) { const hi = [...Y, H][j] - 0.03; if (mid && j > 0 && j < 4) continue; if (j) k.box("oak", (a + e) / 2, y - 0.022, D / 2 - 0.02, e - a + 0.01, 0.022, D - 0.06, { tint: OAK, lm: 11, bevel: 0.003, skip: "ewn" }); if (!mid || j === 4) { k.box("glow", (a + e) / 2, hi - 0.002, D - 0.07, e - a - 0.12, 0.006, 0.01, { tint: [4.6, 4.3, 3.7], lm: 0.3, skip: "", noCast: true }); for (const s of [-0.25, 0.25]) R.lamp([(a + e) / 2 + s * (e - a), hi - 0.035, D - 0.05], 1.7, [1, 0.92, 0.8]); } if (mid && j < 4) continue; if (j === 4 || (j === 3 && q % 3 === 1)) { const names = ["ÁRNICA", "TILA", "AZAHAR", "MANZANILLA", "ROMERO", "EUCALIPTO", "HINOJO", "SALVIA", "BOLDO", "MALVA"]; const n = 5; for (let i = 0; i < n; i++) albarelo(R, a + ((e - a) * (i + 0.5)) / n, y, 0.2, 0.3 - (i % 2) * 0.03, names[(q * 3 + i + j) % 10], {
          tint: [hex("#ebdab7"), hex("#3b6470"), hex("#efe8d7"), hex("#aa5b38"), hex("#426152")][(i + 2 * q + j) % 5], turn: (r() - 0.5) * 0.5 }); } else packRow(R, k, [dolor, vida, panza, cura, dolor][(q + j) % 5], a, e, y, D - 0.07, { seed: q * 7 + j + 3, high: hi - 0.02, full: 0.95 }); } }
      // the arch: big jars, a mortar, light from behind its edge
      { const cx = 8, y0 = B + 0.035, aw = 1.3, N = 18, ah = 1.42, S = ah - aw / 2; k.poly("plaster", [cx, y0, 0.04], [1, 0, 0], [0, 1, 0], [[-aw / 2, 0], [aw / 2, 0], ...Array.from({ length: N + 1 }, (_, i): [number, number] => [Math.cos((i / N) * P) * aw / 2, S + Math.sin((i / N) * P) * aw / 2])], [], { tint: hex("#d9b47c"), lm: 14 }); k.poly("lacquer", [cx, y0, D - 0.07], [1, 0, 0], [0, 1, 0], [[aw / 2, 0], [0.71, 0], [0.71, 1.465], [-0.71, 1.465], [-0.71, 0], [-aw / 2, 0], ...Array.from({ length: N + 1 }, (_, i): [number, number] => [-Math.cos((i / N) * P) * aw / 2, S + Math.sin((i / N) * P) * aw / 2])], [], { tint: GREEN, lm: 12 }); k.grid("lacquer", [0.04, D - 0.07].map((z) => [[-aw / 2, 0] as [number, number], ...Array.from({ length: N + 1 }, (_, i): [number, number] => [-Math.cos((i / N) * P) * aw / 2, S + Math.sin((i / N) * P) * aw / 2]), [aw / 2, 0] as [number, number]].map(([u, v]): V3 => [cx + u, y0 + v, z])), { tint: mul(GREEN, 1.1), lm: 9 }); k.tube("glow", Array.from({ length: N + 3 }, (_, i): V3 => { const t = Math.min(N, Math.max(0, i - 1)), u = i === 0 ? -aw / 2 : i === N + 2 ? aw / 2 : -Math.cos((t / N) * P) * aw / 2, v = i === 0 || i === N + 2 ? 0.02 : S + Math.sin((t / N) * P) * aw / 2; return [cx + u * 0.985, y0 + v * 0.985, 0.055]; }), 0.007, 5, { tint: [5, 4.1, 2.9], lm: 0.3, noCast: true }); for (const [x, y] of [[-0.5, 0.35], [0.5, 0.35], [-0.35, 1.1], [0.35, 1.1], [0, 1.28]]) R.lamp([cx + x, y0 + y, 0.13], 1.9, [1, 0.84, 0.64]);
        k.box("oak", cx, y0 + 0.62, 0.17, aw - 0.03, 0.022, 0.24, { tint: OAK, lm: 11, bevel: 0.003, skip: "n" }); albarelo(R, cx - 0.42, y0 + 0.642, 0.17, 0.3, "MANZANILLA", { turn: 0.15 }); albarelo(R, cx + 0.42, y0 + 0.642, 0.17, 0.3, "EUCALIPTO", { turn: -0.15 }); albarelo(R, cx, y0 + 0.642, 0.17, 0.4, "BOTICA 1912", { ink: "#8a3b2a" }); albarelo(R, cx - 0.4, y0, 0.2, 0.42, "ÁRNICA", {}); albarelo(R, cx + 0.42, y0, 0.2, 0.38, "AZAHAR", {}); k.lathe("marble", cx + 0.02, y0, 0.22, [[0.07, 0], [0.075, 0.02], [0.05, 0.04], [0.08, 0.08], [0.105, 0.17], [0.112, 0.175], [0.095, 0.17], [0.06, 0.09], [0, 0.07]], 24, { tint: STONE, lm: 14 }); turned(k, "marble", [cx + 0.04, y0 + 0.09, 0.22], [cx + 0.13, y0 + 0.3, 0.25], [[0.024, 0], [0.012, 0.25], [0.01, 0.8], [0.017, 0.95], [0, 1]], 12, { tint: STONE, lm: 6 }); }
      // names in gold on green, the cross, the way to the doctor
      k.box("lacquer", 7.4, 3.13, 0.03, 3.98, 0.46, 0.05, { tint: DEEP, lm: 8, bevel: 0.006, skip: "n" }); k.rect("pic", [5.44, 3.15, 0.0565], [3.92, 0, 0], [0, 0.42, 0], { lm: 12, noCast: true, pic: R.pic(3.92, 0.42, (g, a, q) => { const [t1, t2] = sign("PHARMACY · Prescriptions").split("·").map((s) => s.trim()); g.fillStyle = "#072e1b"; g.fillRect(0, 0, a, q); g.strokeStyle = "#d9b56a"; g.lineWidth = q * 0.02; g.strokeRect(q * 0.07, q * 0.07, a - q * 0.14, q * 0.86); g.fillStyle = "#ecca82"; g.textBaseline = "middle"; g.textAlign = "right"; const e = g as unknown as { letterSpacing: string }; if ("letterSpacing" in g) e.letterSpacing = `${q * 0.06}px`; g.font = `700 ${q * 0.56}px ${SERIF}`; g.fillText(t1, a * 0.505, q * 0.54); if ("letterSpacing" in g) e.letterSpacing = "0px"; g.textAlign = "left"; g.fillStyle = "#f4ecdc"; g.font = `700 ${q * 0.36}px ${SANS}`; g.fillText(t2 ?? "", a * 0.545, q * 0.55); g.fillStyle = "#d9b56a"; g.fillRect(a * 0.522, q * 0.25, q * 0.02, q * 0.5); }, 420) }); for (const x of [5.6, 7.4, 9.2]) R.lamp([x, 3.95, 0.5], 4);
      cross(k, 1.7, 3.2, 0.6); R.lamp([1.7, 3.2, 0.35], 3, [0.45, 1, 0.62], 0.2);
      framed(k, 12.55, 2.72, 1.9, 0.5, R.pic(1.9, 0.5, plaque("Consultorio médico →\nConsulta sin cita", "#0c4028", "#f7f0e0", { font: SANS, size: 0.46, sub: 0.23, border: "#d9b56a", worn: 0.2 }), 420), BRASS, { f: 0.012, mat: "brass" });
      framed(k, 12.95, 1.65, 0.6, 0.8, R.pic(0.6, 0.8, print(1, { calm: true }), 320), [0.6, 0.62, 0.63], { mount: 0.07, f: 0.018 }); });
    yield; medFridge(R, 4.78, -5.68, 0); R.solids.push([4.4, -6, 5.15, -5.3]);
    yield; R.solids.push([-3.65, -6, 4.4, -5.5]); k.box("lacquer", -4.6, 0, -5.8, 1.46, 2.05, 0.4, { tint: DEEP, lm: 7, bevel: 0.004, skip: "bn" }); yield; coldcase(k, -4.6, -5.3, 0, 1.46, 2.05, { tint: DEEP, light: true, kinds: ["bottle", "bottle", "can", "bottle"], head: R.pic(1.4, 0.17, plaque("Sueros · Agua", "#072e1b", "#f4ecdc", { font: SERIF, size: 0.72, border: null, worn: 0 }), 420) }); for (const y of [0.6, 1.2, 1.7]) R.lamp([-4.6, y, -5.05], 1.6, [0.9, 0.97, 1]);
    // ---- the counter: oak and white stone, a glass front with what one often asks for
    yield; { const cx = 1, cz = -3.8, W = 5, D = 1, top = 1.06, F = cz + D / 2; k.box("marble", cx, top - 0.05, cz, W + 0.04, 0.05, D + 0.04, { tint: STONE, lm: 22, bevel: 0.012, skip: "" }); k.box("oak", cx, 0.1, cz - 0.02, W - 0.04, top - 0.15, D - 0.1, { tint: mul(OAK, 0.8), lm: 8, skip: "tb" }); k.box("rubber", cx, 0, cz, W - 0.16, 0.1, D - 0.18, { tint: [0.03, 0.03, 0.03], lm: 4, skip: "tb" }); /* (its front: shoes and bags have been at it, most where one pays) */ k.rect("pic", [cx - W / 2 + 0.03, 0.1, F - 0.045], [W - 0.06, 0, 0], [0, top - 0.15, 0], { lm: 16, pic: R.pic(W - 0.06, top - 0.15, (g, a, b) => { g.fillStyle = "#eff1ef"; g.fillRect(0, 0, a, b); const q = rng(61), v = g.createLinearGradient(0, b * 0.72, 0, b); v.addColorStop(0, "rgba(120,112,96,0)"); v.addColorStop(1, "rgba(120,112,96,.12)"); g.fillStyle = v; g.fillRect(0, b * 0.72, a, b * 0.28); for (let i = 0; i < 70; i++) { const c = q() < 0.6 ? 0.42 : 0.74, x = a * (c + (q() + q() - 1) * 0.24), y = b * (1 - q() * q() * 0.42), l = b * (0.02 + q() * 0.09); g.strokeStyle = q() < 0.7 ? `rgba(58,54,50,${0.08 + q() * 0.34})` : `rgba(150,130,100,${0.15 + q() * 0.3})`; g.lineWidth = b * (0.003 + q() * 0.007); g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y - l * (q() - 0.4) * 0.5, x + l, y + (q() - 0.5) * l * 0.4); g.stroke(); } }, 220) }); for (let i = 1; i < 5; i++) k.box("rubber", cx - W / 2 + i, 0.1, F - 0.046, 0.006, top - 0.16, 0.004, { tint: [0.12, 0.13, 0.13], lm: 2, skip: "nbt" }); k.box("lacquer", cx, 0.62, F - 0.042, W - 0.03, 0.2, 0.012, { tint: GREEN, lm: 10, skip: "n", bevel: 0.003 }); for (const s of [-1, 1]) k.rect("lacquer", s < 0 ? [cx - W / 2 + 0.012, 0.1, cz - D / 2 + 0.05] : [cx + W / 2 - 0.012, 0.1, F - 0.045], [0, 0, s < 0 ? D - 0.095 : -(D - 0.095)], [0, top - 0.15, 0], { lm: 12, tint: [0.88, 0.9, 0.9] }); for (const y of [0.1, top - 0.068]) k.box("brushed", cx, y, F - 0.04, W - 0.03, 0.018, 0.016, { tint: STEEL, lm: 5, skip: "n" });
      // The old square patches covered the marble grain. Keep their place in the map.
      putAway(k, () => restShade(k, "marble", { x: cx, z: cz, w: W + 0.04, d: D + 0.04, y: top, b: 0.012, tint: STONE, lm: 22 }, [[-1.2, -3.98, 0.27, 0.2], [-0.88, -3.95, 0.27, 0.2], [-0.56, -3.98, 0.27, 0.2], [-0.15, -3.95, 0.2, 0.17], [0.2, -4.15, 0.42, 0.14], [2.35, -3.9, 0.36, 0.36], [2.78, -4.0, 0.14, 0.18], [2.0, -3.5, 0.09, 0.15], [0.36, -3.485, 0.3, 0.13], [3.22, -3.66, 0.3, 0.22], [1.0, -3.72, 0.21, 0.29], [-0.98, -3.6, 0.6, 0.12]]));
      // left: prescriptions (trays, a screen, bags to be called for); right: the till; before Don Héctor nothing high
      const TR = [hex("#3f7fb0"), hex("#c98a2e"), hex("#5a9a76")]; for (let i = 0; i < 3; i++) recipeTray(R, k, -1.2 + i * 0.32, top, -3.98 + (i % 2) * 0.03, 0.05 - i * 0.06, TR[i], i); monitor(k, -0.15, top, -3.95, P - 0.35, { w: 0.42, up: 0.09, pic: R.pic(0.42, 0.24, program(6, { title: "Recetas", bar: "#0c4028" }), 380) }); keys(k, 0.2, top, -4.15, P); for (const [i, n] of ["Sra. Canul", "Beto R.", "Inés C.", "Sr. Pech"].entries()) paperBag(R, k, -1.22 + i * 0.16, top, -3.62 + (i % 2) * 0.05, 0.1 - i * 0.12, n, { h: 0.17 + (i % 3) * 0.025 });
      const start = k.pieces.length;
      register(R, 2.35, top, -3.9, P, { lines: ["Venta 214", "1 × Antiácido|60", "1 × Suero oral|35", "2 × Curitas|90"] }); receipts(R, 2.75, top, -4.0, P); cardReader(k, 2.0, top, -3.5, 0.15);
      sale(R, start, 2.35, top, -3.9, "Venta 214", "$ 185.00", "Farmacia");
      codeStand(R, 2.62, top, -3.48, -0.15, "Pague aquí"); handCard(R, 2.95, top, -3.5, "Curitas\n$45 la caja", { w: 0.13, rot: -0.2 }); k.box("lacquer", 3.22, top, -3.66, 0.3, 0.02, 0.22, { tint: [0.8, 0.82, 0.83], lm: 6, bevel: 0.004 }); openTray(k, 0.36, top, -3.42, 0.3, hex("#e2b33c"));
      scissors(R, top);
      for (let i = 0; i < 6; i++) k.at(3.12 + (i % 3) * 0.1, top + 0.02, -3.71 + Math.floor(i / 3) * 0.1, 0.1 - (i % 3) * 0.1, () => pack(R, k, [cura[8], dolor[4], vida[5]][i % 3]));
      k.box("paper", 1.0, top, -3.72, 0.21, 0.004, 0.29, { tint: WHITE, lm: 8 });
      putAway(k, () => { turned(k, "lacquer", [1.12, top + 0.01, -3.62], [1.2, top + 0.012, -3.5], [[0.004, 0], [0.005, 0.9], [0.001, 1]], 7, { tint: DEEP, lm: 2 }); }); k.lathe("brass", 1.62, top, -3.5, [[0.04, 0], [0.042, 0.008], [0.036, 0.03], [0.012, 0.042], [0.006, 0.05], [0, 0.055]], 18, { tint: BRASS, lm: 6 }); for (let i = 0; i < 2; i++) k.at(0.62 - i * 0.1, top, -3.62 - i * 0.05, 0.2 - i * 0.5, () => pack(R, k, dolor[i])); rubberMat(k, 1, -4.85, 2.6, 0.7);
      order(R, top);
      hanging(R, -0.4, 2.23, -3.6, 0.95, 0.27, plaque(sign("Drop off"), "#0c4028", "#f7f0e0", { font: SANS, size: 0.8, border: null, worn: 0 })); hanging(R, 2.4, 2.23, -3.6, 0.95, 0.27, plaque(sign("Pick up"), "#0c4028", "#f7f0e0", { font: SANS, size: 0.8, border: null, worn: 0 })); }
    // ---- two shelves to walk round, one along the sunny wall
    yield; const WH: RGB = [0.88, 0.87, 0.84], lv = [0.14, 0.5, 0.85, 1.18], G = { wood: WH, mat: "lacquer", shelf: [0.62, 0.62, 0.6] as RGB, headTint: GREEN }; yield; gondola(R, -4.5, -0.5, 0, 3.96, 0.58, 1.86, { ...G, levels: lv, head: [head("Higiene y cuidado", "champú · jabón · pasta dental"), head("Piel y sol", "protector · crema · repelente")] }, (s, j, y, x0, x1, zf, hi) => packRow(R, k, s ? piel : higiene, x0, x1, y, zf, { seed: s * 5 + j + 11, high: hi, full: 1 })); yield; gondola(R, -4.5, 2.8, 0, 3.96, 0.58, 1.86, { ...G, levels: lv, head: [head("Vitaminas", "hierro · zinc · omega 3"), head("Bebés", "pañales · leche · biberón")] }, (s, j, y, x0, x1, zf, hi) => packRow(R, k, s ? bebe : [bebe, vida, vida, vida][j], x0, x1, y, zf, { seed: s * 5 + j + 23, high: hi, full: 1 }));
    yield; gondola(R, 5.9, 1, -P / 2, 3.96, 0.5, 2.1, { ...G, levels: [0.14, 0.52, 0.88, 1.24, 1.56], head: [head("Primeros auxilios · Dolor y gripe · Estómago"), null], one: true }, (s, j, y, x0, x1, zf, hi) => { const q = [cura, panza, dolor, cura, dolor][j]; packRow(R, k, q, x0, x1, y, zf, { seed: j + 41, high: hi, full: 1 }); }); k.at(5.9, 0, 1, P / 2, () => k.box("lacquer", 0, 0.02, 0.18, 3.9, 1.95, 0.12, { tint: mul(WH, 0.9), lm: 8, skip: "bn" }));
    // (flags on the shelves' edges, two trays torn open; by the window a low shelf with what one takes along)
    yield; for (const [x, z, y, u, t, c] of [[-5.6, -0.5, 1.18, 0, "Oferta", 0], [-3.4, -0.5, 0.85, 0, "2 × 1", 1], [-5.2, 2.8, 0.85, 0, "2 × 1", 1], [-3.2, 2.8, 1.18, 0, "Nuevo", 2], [-4.6, -0.5, 0.5, 1, "Oferta", 0], [-3.6, 2.8, 1.18, 1, "Oferta", 0]] as [number, number, number, number, string, number][]) k.at(x, 0, z, u * P, () => shelfFlag(R, 0, y, 0.262, t, ["#c23a34", "#f2c14e", "#2f7f6b"][c], c === 1 ? "#4a2a10" : "#ffffff"));
    yield; lowShelf(R, -2.95, 5.3, P, 1.36, { tint: [0.8, 0.82, 0.82], top: hex("#c98a3a"), band: (g, a, b) => { g.fillStyle = "#c98a3a"; g.fillRect(0, 0, a, b); g.fillStyle = "#fff6e2"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Temporada de gripa", a * 0.36, b * 0.54, a * 0.58, b * 0.62, SERIF, "700"); fit(g, "desde $24", a * 0.84, b * 0.54, a * 0.24, b * 0.56, SANS, "900"); } }, (s, j, y, x0, x1, zf, hi) => packRow(R, k, [[[higiene[7], cura[5], bebe[1], panza[5]], [dolor[0], cura[0], panza[3], dolor[6], dolor[2]]], [[bebe[1], higiene[7], cura[5]], [panza[0], panza[5], dolor[1], dolor[7]]]][s][j].filter(Boolean), x0, x1, y, zf, { seed: s * 3 + j + 81, high: hi, full: 1, deep: 1 }));
    // (in its bin on top: sweets for the throat, all in a heap, half sold, and some tea)
    yield; k.at(-2.95, 0, 5.3, P, () => {
      // Twelve boxes on the bottom. The last seven lie on boxes already there.
      const r = rng(33), above = [0, 2, 5, 7, 10, 5, 10];
      for (let i = 0; i < 19; i++) { const q = i < 12 ? i : above[i - 12], X = -0.55 + (q % 4) * 0.155, Z = -0.15 + Math.floor(q / 4) * 0.15; k.at(X + (r() - 0.5) * 0.009, 0.88 + (i < 12 ? 0 : i < 17 ? 0.05 : 0.1) + (i % 4) * 0.004, Z + (r() - 0.5) * 0.014, P / 2 + (r() - 0.5) * 0.22, () => fallen(R, k, dolor[4], mul([1, 1, 1], 0.92 + r() * 0.14), true)); }
      for (let i = 0; i < 7; i++) k.at(0.14 + (i % 4) * 0.135 + r() * 0.02, 0.88 + Math.floor(i / 4) * 0.075, -0.09 + (i % 2) * 0.13 + r() * 0.03, (r() - 0.5) * 0.5, () => pack(R, k, panza[5], mul([1, 1, 1], 0.94 + r() * 0.1), true));
    });
    // (behind the counter: steps to the upper jars; boxes pressed flat against the wall)
    yield; twoSteps(k, 3.05, -5.2, 0.2, mul(OAK, 0.82)); yield; flatBoxes(k, -6.98, -2.2, P / 2, 6); R.solids.push([-7, -2.75, -6.68, -1.65]);
    // (this morning's delivery, half put away)
    yield; { crates(k, -6.55, 1.15, P / 2, hex("#4f7f9a"), 2); k.at(-5.75, 0, 1.6, 0.35, () => { const c: RGB = [0.52, 0.36, 0.2]; for (const s of [-1, 1]) { k.box("painted", s * 0.2, 0, 0, 0.008, 0.26, 0.3, { tint: c, lm: 6, skip: "b" }); k.box("painted", 0, 0, s * 0.15, 0.4, 0.26, 0.008, { tint: c, lm: 6, skip: "b" }); k.grid("painted", [[[s * 0.2, 0.26, s * 0.15], [s * 0.2, 0.26, -s * 0.15]], [[s * 0.31, 0.2, s * 0.15], [s * 0.31, 0.2, -s * 0.15]]], { tint: mul(c, 1.1), lm: 6 }); k.grid("painted", [[[s * 0.31, 0.199, s * 0.15], [s * 0.31, 0.199, -s * 0.15]], [[s * 0.2, 0.259, s * 0.15], [s * 0.2, 0.259, -s * 0.15]]], { tint: c, lm: 3 }); } k.rect("painted", [-0.2, 0.02, 0.15], [0.4, 0, 0], [0, 0, -0.3], { tint: c, lm: 4 }); for (let i = 0; i < 6; i++) k.at(-0.12 + (i % 3) * 0.12, 0.02, 0.06 - Math.floor(i / 3) * 0.13, 0, () => pack(R, k, [vida[0], vida[1], piel[0]][i % 3])); }); R.solids.push([-6.8, 0.9, -5.45, 1.85]); }
    // the offer of the week on a pallet, and the chest with ice lollies that every chemist here has
    yield; { const X = -1.45, Z = 3.05; k.at(X, 0, Z, 0.13, () => { for (const x of [-0.42, 0, 0.42]) k.box("oak", x, 0, 0, 0.09, 0.085, 0.72, { tint: [0.6, 0.44, 0.27], lm: 6, skip: "b" }); for (let i = 0; i < 6; i++) k.box("oak", 0, 0.085, -0.31 + i * 0.124, 0.98, 0.018, 0.09, { tint: mul([0.66, 0.48, 0.3], 0.92 + (i % 3) * 0.07), lm: 7, skip: "b" });
      // Three packs across each long side leave one pack's width between the rows at each end.
      const r = rng(4), bags = nappies(R);
      const bag = (x: number, layer: number, z: number, i: number) => k.at(x, 0.103 + layer * 0.24, z, (r() - 0.5) * 0.034, () => pack(R, k, bags[i % 4], mul([1, 1, 1], 0.95 + r() * 0.08)));
      for (let y = 0; y < 4; y++) for (let f = 0; f < 4; f++) k.at(0, 0, 0, f * P / 2, () => {
        if (f % 2) { bag(0, y, 0.39, f + y); return; }
        for (let i = 0; i < 3; i++) {
          if (y === 3 && f === 2 && i === 1) continue;
          bag((i - 1) * 0.307, y, 0.236 + (r() - 0.5) * 0.006, f + i + (y < 2 ? 0 : 1) + (y === 3 && i === 1 ? 1 : 0));
        }
      });
      k.box("painted", 0, 0.103, 0, 0.62, 0.72, 0.31, { tint: hex("#d5e6ee"), lm: 10, skip: "b" });
      for (const turn of [0, P]) k.at(0, 0, 0, turn, () => { for (const i of [0, 1]) bag((i - 0.5) * 0.31, 3, 0.077, 2 * i + (turn ? 1 : 0)); });
    });
      k.at(X, 0, Z, 0.13, () => { k.tube("brushed", [[0.46, 0.08, -0.33], [0.46, 1.5, -0.33]], 0.011, 8, { tint: STEEL, lm: 3 }); k.tube("brushed", [[-0.2, 0.08, -0.33], [-0.2, 1.5, -0.33]], 0.011, 8, { tint: STEEL, lm: 3 }); k.box("lacquer", 0.13, 1.12, -0.33, 0.66, 0.36, 0.014, { tint: hex("#c0141a"), lm: 9, bevel: 0.003, skip: "" }); for (const s of [0, 1]) k.at(0.13, 0, -0.33, s * P, () => k.rect("pic", [-0.324, 1.125, 0.0075], [0.648, 0, 0], [0, 0.35, 0], { lm: 10, noCast: true, pic: R.pic(0.648, 0.35, (g, a, b) => { g.fillStyle = "#c0141a"; g.fillRect(0, 0, a, b); g.fillStyle = "#ffcf45"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "2 × $299", a / 2, b * 0.42, a * 0.86, b * 0.5, SANS, "900"); g.fillStyle = "#fff"; fit(g, "Pañales Osito Seco", a / 2, b * 0.8, a * 0.86, b * 0.18, SANS, "800"); }, 420, "offer") })); }); R.solids.push([X - 0.55, Z - 0.45, X + 0.55, Z + 0.45]); }
    yield; chest(R, 4.2, 5.45, P, 1.3, 0.7, 0.88, { glass: true, trim: hex("#2a7f9e"), front: (g, a, b) => { g.fillStyle = "#bfe6ea"; g.fillRect(0, 0, a, b); g.fillStyle = "#c23a5a"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Paletas de hielo", a / 2, b * 0.4, a * 0.8, b * 0.36, SANS, "900"); g.fillStyle = "#1f5c74"; fit(g, "mango · limón · jamaica", a / 2, b * 0.76, a * 0.7, b * 0.17, SANS, "800"); } }); R.solids.push([3.5, 5.05, 4.9, 5.85]);
    // ---- the glass case, its sign over it
    yield; { const x = 2.55, z = -0.4, W = 1.78, D = 0.72; k.box("lacquer", x, 0.08, z, W, 0.422, D, { tint: [0.86, 0.88, 0.88], lm: 9, bevel: 0.006 }); k.box("rubber", x, 0, z, W - 0.1, 0.08, D - 0.1, { tint: [0.03, 0.03, 0.03], lm: 3, skip: "tb" }); for (const s of [-1, 1]) for (const e of [-1, 1]) k.box("brushed", x + s * (W / 2 - 0.012), 0.5, z + e * (D / 2 - 0.012), 0.018, 0.52, 0.018, { tint: STEEL, lm: 2, skip: "tb" }); for (const e of [-1, 1]) { k.box("brushed", x, 1.0, z + e * (D / 2 - 0.012), W, 0.02, 0.018, { tint: STEEL, lm: 2, skip: "" }); k.box("brushed", x + e * (W / 2 - 0.012), 1.0, z, 0.018, 0.02, D - 0.03, { tint: STEEL, lm: 2, skip: "ns" }); k.rect("pane-clean", [x - (e * W) / 2 + e * 0.01, 0.5, z + e * (D / 2 - 0.006)], [e * (W - 0.02), 0, 0], [0, 0.5, 0], { noCast: true, lm: 0.4 }); k.rect("pane-clean", [x + e * (W / 2 - 0.006), 0.5, z + (e * D) / 2 - e * 0.01], [0, 0, -e * (D - 0.02)], [0, 0.5, 0], { noCast: true, lm: 0.4 }); } k.rect("pane-clean", [x - W / 2, 1.026, z + D / 2], [W, 0, 0], [0, 0, -D], { noCast: true, lm: 0.4 });
      // The glass rests in a channel on the four posts. Its top meets the bottles.
      const shelf = 0.778;
      k.rect("pane", [x - W / 2 + 0.025, shelf, z + D / 2 - 0.025], [W - 0.05, 0, 0], [0, 0, -D + 0.05], { noCast: true, lm: 0.4 });
      for (const e of [-1, 1]) {
        k.box("brushed", x, shelf - 0.016, z + e * (D / 2 - 0.018), W - 0.042, 0.016, 0.014, { tint: STEEL, lm: 2, skip: "ew" });
        k.box("brushed", x + e * (W / 2 - 0.018), shelf - 0.016, z, 0.014, 0.016, D - 0.05, { tint: STEEL, lm: 2, skip: "" });
      }
      k.box("glow", x, 0.996, z, W - 0.036, 0.008, 0.02, { tint: [4.6, 4.1, 3.3], lm: 0.3, skip: "", noCast: true }); for (const s of [-0.5, 0, 0.5]) R.lamp([x + s, 0.95, z], 1.2, [1, 0.88, 0.7]);
      for (const e of [0, 1]) k.at(x, 0, z, e * P, () => { packRow(R, k, [dolor, vida][e], -W / 2 + 0.05, W / 2 - 0.05, 0.502, D / 2 - 0.05, { seed: 51 + e, high: 0.74, around: true }); packRow(R, k, [piel, panza][e], -W / 2 + 0.05, W / 2 - 0.05, shelf, D / 2 - 0.05, { seed: 61 + e, deep: 1, high: 0.96, around: true }); });
      // (its word on a card that leans in the case's corner; on the glass what somebody put down, and fingers)
      k.at(1.98, 1.022, -0.52, 0.16, () => { k.box("lacquer", 0, 0, 0, 0.42, 0.2, 0.012, { tint: GREEN, lm: 6, bevel: 0.003, skip: "" }); k.rect("pic", [-0.205, 0.005, 0.0068], [0.41, 0, 0], [0, 0.19, 0], { lm: 9, noCast: true, pic: R.pic(0.41, 0.19, plaque("Genéricos\nAhorra en tus medicinas", "#0c4028", "#f7f0e0", { font: SERIF, size: 0.56, sub: 0.19, border: "#d9b56a", worn: 0.1 }), 520) }); k.box("lacquer", 0, 0, -0.05, 0.3, 0.012, 0.1, { tint: GREEN, lm: 3 }); }); }
    yield; hanging(R, 2.75, 2.72, -0.4, 1.5, 0.5, plaque("Genéricos\nAhorra en tus medicinas", "#0c4028", "#f7f0e0", { font: SERIF, size: 0.62, sub: 0.26, border: "#d9b56a", worn: 0 }), { px: 420 });
    // ---- vitamins on a round stand; sun lotion and glasses
    yield; carousel(k, 3.7, 1.5, { wood: [0.62, 0.62, 0.6] }, (j, y, r) => { const n = Math.round(r * 46), q = r - 0.04; for (let i = 0; i < n; i++) { const a = (i / n) * P * 2; k.at(Math.cos(a) * q, y, Math.sin(a) * q, P / 2 - a, () => { const g = Math.floor(i / 3), c = j % 2 ? vida[g % 3] : [vida[3], cura[0], vida[4], dolor[1], dolor[4]][(g + j) % 5]; if ((i * 7 + j * 5) % 13 === 0) return; for (let s = 0; s < (c[2] < 0.09 ? 2 + (i % 2) : 1); s++) k.at(0, s * c[2] * 0.952, 0, 0, () => pack(R, k, [c[0], c[1] * 0.9, c[2] * 0.95, c[3] * 0.9, ...c.slice(4)] as typeof c, mul([1, 1, 1], 0.95 + ((i * 5) % 7) * 0.012), c[0] === "box")); }); } }); R.lamp([3.7, 2.3, 1.5], 2);
    yield; { const x = -1.8, z = 1.2, W = 0.88, D = 0.44; for (const s of [-1, 1]) k.box("lacquer", x + s * (W / 2 - 0.014), 0, z, 0.028, 1.5, D, { tint: WH, lm: 9, bevel: 0.005, skip: "b" }); k.box("lacquer", x, 1.48, z, W + 0.02, 0.03, D + 0.02, { tint: hex("#e9a23a"), lm: 11, bevel: 0.005, skip: "" }); k.box("lacquer", x, 0.05, z - D / 2 + 0.02, W - 0.05, 1.42, 0.02, { tint: MINT, lm: 9, skip: "b" }); for (const [j, y] of [0.1, 0.44, 0.78, 1.12].entries()) { k.box("lacquer", x, y - 0.02, z + 0.01, W - 0.056, 0.02, D - 0.05, { tint: [0.9, 0.91, 0.91], lm: 11, skip: "ew" }); if (j < 3) k.at(x, 0, z, 0, () => packRow(R, k, [[piel[3], cura[4], piel[0], vida[0]], [cura[4], piel[7], piel[2], piel[5]], [vida[0], cura[4], piel[1], vida[2]]][j], -W / 2 + 0.04, W / 2 - 0.04, y, D / 2 - 0.03, { seed: 71 + j, high: y + 0.3, full: 1 })); else for (let i = 0; i < 5; i++) shades(x - 0.32 + i * 0.16, y + 0.03 + (j === 3 ? 0.05 : 0), z + 0.12, i + j); } k.rect("pic", [x - 0.4, 1.285, z - D / 2 + 0.0315], [0.8, 0, 0], [0, 0.16, 0], { lm: 9, noCast: true, pic: R.pic(0.8, 0.16, plaque("Protección solar", "#e9a23a", "#5a2410", { font: SANS, size: 0.66, border: null, worn: 0 }), 420) });  for (const s of [-0.28, 0, 0.28]) R.lamp([x + s, 1.4, z + 0.16], 0.8, COOL); k.box("glow", x, 1.455, z + 0.17, W - 0.12, 0.008, 0.012, { tint: COOLGLOW, lm: 0.3, skip: "", noCast: true });
      k.rect("pic", [x + 0.42, 0.07, z - D / 2 + 0.0085], [-0.84, 0, 0], [0, 1.38, 0], { lm: 12, noCast: true, pic: R.pic(0.84, 1.38, sunny, 330) }); }
    yield; function shades(x: number, y: number, z: number, i: number) { const t = [[0.05, 0.03, 0.02], [0.3, 0.12, 0.05], [0.04, 0.05, 0.05], [0.5, 0.36, 0.18]][i % 4] as RGB; k.at(x, y, z, 0, () => { for (const s of [-1, 1]) { const E = Array.from({ length: 15 }, (_, a): V3 => { const q = (a / 14) * P * 2; return [s * 0.034 + Math.cos(q) * 0.026, Math.sin(q) * 0.021, 0]; }); k.tube("lacquer", E, 0.0035, 5, { tint: t, lm: 2 }); k.poly("gloss", [s * 0.034, 0, 0.0005], [1, 0, 0], [0, 1, 0], E.slice(0, 14).map((p): [number, number] => [p[0] - s * 0.034, p[1]]), [], { tint: [0.03, 0.03, 0.035], lm: 3 }); rod(k, "lacquer", [[s * 0.06, 0.006, 0], [s * 0.066, 0.004, -0.02], [s * 0.066, 0.0, -0.1], [s * 0.066, -0.024, -0.13]], 0.0028, { tint: t, lm: 1, seg: 5, steps: 2 }); } k.tube("lacquer", [[-0.009, 0.005, 0], [0, 0.009, 0.002], [0.009, 0.005, 0]], 0.003, 5, { tint: t, lm: 1 }); k.box("oak", 0, -0.034, -0.09, 0.02, 0.012, 0.16, { tint: OAK, lm: 2 }); }); }
    // ---- blood pressure, the scales, baskets, chairs
    yield; { const x = -6.6, z = 4.9; k.at(x, 0, z, P / 2, () => { k.box("lacquer", 0, 0, -0.02, 0.66, 0.72, 0.54, { tint: WHITE, lm: 10, bevel: 0.025 }); k.box("lacquer", 0, 0.7, -0.17, 0.66, 0.62, 0.24, { tint: WHITE, lm: 10, bevel: 0.025, skip: "b" }); k.box("lacquer", 0, 0.72, 0.06, 0.62, 0.035, 0.36, { tint: GREEN, lm: 9, bevel: 0.01 }); k.box("lacquer", 0, 0.94, -0.045, 0.4, 0.26, 0.012, { tint: [0.03, 0.04, 0.04], lm: 6, bevel: 0.004, skip: "n" }); k.rect("pic-lit", [-0.18, 0.96, -0.0385], [0.36, 0, 0], [0, 0.22, 0], { tint: [1.5, 1.7, 1.6], lm: 0.3, noCast: true, pic: R.pic(0.36, 0.22, (g, a, q) => { g.fillStyle = "#123b34"; g.fillRect(0, 0, a, q); g.fillStyle = "#bff2dc"; g.font = `800 ${q * 0.4}px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("120 / 80", a / 2, q * 0.36); g.strokeStyle = "#66d9a8"; g.lineWidth = q * 0.035; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = (i % 20) / 20, v = t > 0.4 && t < 0.5 ? -0.22 : t >= 0.5 && t < 0.56 ? 0.1 : 0; g[i ? "lineTo" : "moveTo"]((a * i) / 40, q * (0.75 + v)); } g.stroke(); }, 500) }); turned(k, "gloss", [0.0, 0.86, 0.02], [0.0, 0.86, 0.24], [[0.075, 0], [0.095, 0.05], [0.095, 0.95], [0.075, 1]], 24, { tint: DEEP, lm: 7 }); turned(k, "rubber", [0.0, 0.86, 0.236], [0.0, 0.86, 0.05], [[0.07, 0], [0.066, 1]], 20, { tint: [0.02, 0.02, 0.02], lm: 3 }); k.box("lacquer", 0, 0.75, 0.13, 0.11, 0.03, 0.2, { tint: WHITE, lm: 3 }); soft(k, "gloss", 0.24, 0.755, 0.12, 0.05, 0.018, 0.05, { tint: hex("#c23a34"), lm: 3, e: 1, seg: 12, rows: 5 }); }); waitSeat(k, -5.8, 4.9, -P / 2, OAK); R.wall("left", () => { framed(k, 1.1, 1.95, 1.2, 0.3, R.pic(1.2, 0.3, plaque(sign("Blood Pressure"), "#0c4028", "#f7f0e0", { font: SANS, size: 0.6, border: null, worn: 0 }), 420), BRASS, { f: 0.012, mat: "brass" }); }); }
    yield; k.at(-4.4, 0, 5.3, P, () => { k.box("lacquer", 0, 0, 0.0, 0.42, 0.1, 0.5, { tint: GREEN, lm: 9, bevel: 0.02 }); k.box("rubber", 0, 0.1, 0.05, 0.32, 0.008, 0.34, { tint: [0.03, 0.03, 0.03], lm: 6 }); k.box("lacquer", 0, 0.08, -0.17, 0.13, 1.18, 0.1, { tint: GREEN, lm: 8, bevel: 0.02, skip: "b" }); turned(k, "lacquer", [0, 1.4, -0.24], [0, 1.4, -0.08], [[0, 0], [0.19, 0.02], [0.2, 0.15], [0.2, 0.85], [0.185, 1]], 32, { tint: GREEN, lm: 9 }); turned(k, "brass", [0, 1.4, -0.082], [0, 1.4, -0.07], [[0.19, 0], [0.186, 1], [0.172, 1]], 32, { tint: BRASS, lm: 4 }); k.poly("pic-gloss", [0, 1.4, -0.0795], [1, 0, 0], [0, 1, 0], Array.from({ length: 32 }, (_, i): [number, number] => [Math.cos((i / 32) * P * 2) * 0.172, Math.sin((i / 32) * P * 2) * 0.172]), [], { lm: 10, pic: R.pic(0.344, 0.344, (g, a) => { g.fillStyle = "#f7f1e0"; g.fillRect(0, 0, a, a); g.translate(a / 2, a / 2); g.fillStyle = "#26312b"; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 0; i <= 60; i++) { const t = -P * 1.25 + (i / 60) * P * 1.5; g.save(); g.rotate(t); g.fillRect(a * 0.4, -a * 0.004, a * (i % 5 ? 0.03 : 0.055), a * 0.008); g.restore(); if (i % 10 === 0) { g.font = `800 ${a * 0.075}px ${SANS}`; g.fillText(String(i * 2), Math.cos(t) * a * 0.31, Math.sin(t) * a * 0.31); } } g.fillStyle = "#c23a34"; g.save(); g.rotate(-P * 1.25); g.fillRect(-a * 0.06, -a * 0.009, a * 0.44, a * 0.018); g.restore(); g.beginPath(); g.arc(0, 0, a * 0.03, 0, 7); g.fill(); g.fillStyle = "#26312b"; g.font = `700 ${a * 0.06}px ${SERIF}`; g.fillText("kg", 0, a * 0.2); g.setTransform(1, 0, 0, 1, 0, 0); }, 620) }); k.box("brass", 0, 0.9, -0.115, 0.05, 0.05, 0.012, { tint: BRASS, lm: 3, bevel: 0.004 }); });
    yield; baskets(k, 2.6, 5.2, 0.05, 5, hex("#3f7a58"));
    // The lip of each basket rests on the one below it.
    yield; lay(k, topOf(k, 2.6, 0, 5.2), () => k.at(2.6, 0, 5.2, 0.05, () => {
      const tint = hex("#356e4d");
      k.box("lacquer", 0, 0, 0, 0.3956, 0.012, 0.258, { tint });
      const rim = (q: number, y: number) => [[1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]].map(([x, z]): V3 => [0.23 * q * x, y, 0.15 * q * z]);
      for (let j = 0; j < 4; j++) {
        const h = 0.242 + j * 0.075;
        k.grid("lacquer", [rim(1, h), rim(1.015, h + 0.045), rim(1.045, h + 0.045)], { tint });
      }
    }));
    yield; for (const z of [3.4, 4.1, 4.8]) waitSeat(k, 6.3, z, -P / 2, OAK);
    // ---- the door to the doctor, pictures, lamps, plants
    yield; door(R, "right", 2.1, 1.1, 2.3, [0.86, 0.88, 0.88], [0.6, 0.62, 0.63], { glazed: true }); R.wall("right", () => { minisplit(k, 0.95, 3.35); framed(k, 9.4, 1.75, 0.5, 0.66, R.pic(0.5, 0.66, print(4, { calm: true }), 320), OAK, { mount: 0.06, f: 0.018 }); framed(k, 10.2, 1.75, 0.5, 0.66, R.pic(0.5, 0.66, print(0, { calm: true }), 320), OAK, { mount: 0.06, f: 0.018 }); socket(k, 2.95, 1.25, "switch"); }); R.wall("left", () => { for (const [i, x] of [4.3, 4.95, 5.6].entries()) { pot(k, x, -0.02, 0.085, 0.14, [STONE, SAGE, CLAY][i], { y: 0.705 }); if (i === 1) fern(k, x, 0.83, -0.02, 0.3, 5); else trailing(k, x, 0.83, 0.0, 0.42, i + 4, { out: P / 2, vines: 6 }); } framed(k, 8.6, 1.95, 0.9, 1.15, R.pic(0.9, 1.15, herbs, 300), OAK, { mount: 0.08, f: 0.02 }); spots(k, 5.8, 11.2, 3.72, 1.2, -1, 4, (p) => R.lamp(p, 8, COOL), { up: 0.66, tint: [0.75, 0.76, 0.77] }); });
    yield; spots(k, -3.4, 4.2, 3.72, -4.35, -1, 6, (p) => R.lamp(p, 9, COOL), { up: 0.66, tint: [0.75, 0.76, 0.77] }); void COOLGLOW; void lamp; void SAGE;
    yield; R.wall("back", () => { extinguisher(R, 13.72); wallScreen(k, 1.7, 2.42, 0.9, 0.32, R.pic(0.9, 0.32, LED(["TURNO 48"], { ink: "#7ff0b4" }), 300)); }); R.wall("front", () => { exitSign(R, 7, 2.98, { w: 0.46 }); evacuation(R, 13.52, 1.95); }); yield; gel(R, -1.62, 1.05, 5.3, { post: true, rot: P }); R.solids.push([-1.8, 5.1, -1.45, 5.5]); yield; bin(R, 5.55, -2.6, -P / 2, "swing"); R.solids.push([5.3, -2.8, 5.8, -2.4]); R.wall("right", () => { papers(R, 2.6 - 0.95, 1.6, 3, 4, { notes: ["Consulta\n$60", "Consultas\ntodos los días", "Pase usted"] }); sheetSign(R, 2.1, 2.56, 1.0, 0.17, "Consultorio", "#0c4028", "#ffffff", { px: 380 }); });
    yield; pot(k, 6, 5.4, 0.27, 0.46, STONE); yield; within(k, IN, () => fig(k, 6, 0.41, 5.4, 2.0, 3, { leaf: 0.27 })); yield; pot(k, -6.35, -4.0, 0.27, 0.46, CLAY); yield; within(k, IN, () => monstera(k, -6.35, 0.41, -4.0, 1.5, 4)); R.solids.push([-6.62, -4.28, -6.08, -3.72]);
    R.detail = phone => curves(k, phone);
  },
};
/** The back of the stand with the sun lotion: a beach from above. */
function sunny(g: CanvasRenderingContext2D, w: number, h: number) { const r = rng(12), q = g.createLinearGradient(0, 0, w * 0.35, h); q.addColorStop(0, "#1f8fa8"); q.addColorStop(0.42, "#58c2c4"); q.addColorStop(0.5, "#e9f4ea"); q.addColorStop(0.53, "#f3dcae"); q.addColorStop(1, "#eccb92"); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { const x = w * (0.16 + (i % 3) * 0.33 + r() * 0.05), y = h * (0.66 + Math.floor(i / 3) * 0.17), c = ["#e2574c", "#f0b43c", "#2f7f8f", "#ffffff", "#d97a9a"][i], R = w * 0.1; g.fillStyle = "rgba(90,60,30,.28)"; g.beginPath(); g.ellipse(x + R * 0.35, y + R * 0.4, R, R * 0.9, 0, 0, 7); g.fill(); for (let j = 0; j < 8; j++) { g.fillStyle = j % 2 ? "#fff8ea" : c; g.beginPath(); g.moveTo(x, y); g.arc(x, y, R, (j / 8) * P * 2, ((j + 1) / 8) * P * 2); g.fill(); } g.fillStyle = c; g.fillRect(x + R * 1.15, y - R * 0.3, R * 0.55, R * 1.1); } g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Cuide su piel", w / 2, h * 0.12, w * 0.86, h * 0.09, SANS, "900"); fit(g, "Póngase protector cada 2 horas", w / 2, h * 0.21, w * 0.84, h * 0.04, SANS, "800"); g.fillStyle = "#e9a23a"; g.beginPath(); g.roundRect(w * 0.3, h * 0.27, w * 0.4, h * 0.075, h * 0.037); g.fill(); g.fillStyle = "#5a2410"; fit(g, "50+", w / 2, h * 0.31, w * 0.3, h * 0.055, SANS, "900"); }
/** Four healing plants of the peninsula, pressed on one sheet. */
function herbs(g: CanvasRenderingContext2D, w: number, h: number) { g.fillStyle = "#f3ead4"; g.fillRect(0, 0, w, h); const r = rng(3), N = ["Árnica", "Ruda", "Manzanilla", "Epazote"]; for (let i = 0; i < 4; i++) { const cx = w * (i % 2 ? 0.72 : 0.28), y0 = h * (i > 1 ? 0.88 : 0.41); g.strokeStyle = "#6f7f52"; g.lineWidth = w * 0.006; g.beginPath(); g.moveTo(cx, y0); g.quadraticCurveTo(cx + w * 0.02, y0 - h * 0.18, cx - w * 0.01, y0 - h * 0.32); g.stroke(); for (let j = 0; j < 9; j++) for (const s of [-1, 1]) { const t = 0.12 + j * 0.08, x = cx + Math.sin(t * 2) * w * 0.012, y = y0 - h * 0.32 * t, l = w * (0.13 - j * 0.008) * (0.8 + r() * 0.3); g.save(); g.translate(x, y); g.rotate(s > 0 ? -0.6 - r() * 0.2 : P + 0.6 + r() * 0.2); g.fillStyle = ["#7f8f5c", "#8a9c74", "#93a468", "#6f8450"][i]; g.beginPath(); g.ellipse(l / 2, 0, l / 2, l * [0.2, 0.1, 0.06, 0.15][i], 0, 0, 7); g.fill(); g.restore(); } if (i !== 3) for (let j = 0; j < (i === 2 ? 5 : 3); j++) { const x = cx + (j - 1) * w * 0.045, y = y0 - h * (0.33 + (j % 2) * 0.025); g.fillStyle = ["#d99a2e", "#d9c04a", "#fbf6e8", ""][i]; for (let q = 0; q < 10; q++) { g.beginPath(); g.ellipse(x + Math.cos(q * 0.628) * w * 0.022, y + Math.sin(q * 0.628) * w * 0.022, w * 0.014, w * 0.007, q * 0.628, 0, 7); g.fill(); } g.fillStyle = "#b5762a"; g.beginPath(); g.arc(x, y, w * 0.013, 0, 7); g.fill(); } g.fillStyle = "#5a4632"; g.textAlign = "center"; g.font = `italic 700 ${h * 0.034}px ${SERIF}`; g.fillText(N[i], cx, y0 + h * 0.045); } }

/** A brass frame around a cream index card. The faded ink follows the drawer order. */
function indexCard(R: RoomSet, i: number, j: number, face: number) {
  const k = R.k, front = k.pieces[face];
  const art = R.pic(0.085, 0.036, (g, w, h) => {
    g.scale(w / 112, h / 46);
    g.fillStyle = "#72532a"; g.fillRect(0, 0, 112, 46); g.fillStyle = "#cda563"; g.fillRect(0, 0, 112, 43);
    g.fillStyle = "#684e30"; g.fillRect(6, 5, 100, 36); g.fillStyle = ["#e0c995", "#f7e4ba", "#f8edd6"][(i * 3 + j * 7 + i % 4) % 3]; g.fillRect(8, 8, 96, 33);
    g.fillStyle = "#25332b"; g.font = "bold 22px serif"; g.textAlign = "center"; g.fillText(String.fromCharCode(65 + i) + " · " + (4 - j), 56, 32);
  }, 1160);
  cover(front, art, "pic-gloss");
  front.o.pc = false;
}

/** The order in progress, next to the clerk's own slip. */
function order(R: RoomSet, T: number) {
  const { k } = R, top = topOf(k, 1.33, T, -3.72), honey = hex("#713710");
  screenBack(R, -0.15, T, -3.95, P - 0.35, 0.42, 0.09);
  lay(k, top, () => {
    for (const [x, z, w, d] of [[1, -3.72, 0.21, 0.29], [1.331, -3.574, 0.106, 0.059], [0.36, -3.485, 0.3, 0.13], [2.35, -3.9, 0.41, 0.4], [-0.15, -3.95, 0.2, 0.17]]) shade(k, x, T, z, w, d, 0, 0.56, 0.018);
    roundShade(k, 1.34, T, -3.803, 0.024);
    roundShade(k, 1.62, T, -3.5, 0.042);
    label(k, R.pic(0.21, 0.29, docket("Pedido 214", "FARMACIA DEL PUERTO", ["Nombre", "Dirección", "Fecha", "Entrega", "Recibe", "Firma"], "048", "#145539"), 1500), 1, T + 0.0044, -3.72, 0.21, 0.29);
    biro(k, 1.179, T, -3.57, -1.02, DEEP);
    k.at(1.34, T, -3.803, 0.22, () => {
      const strip = R.pic(0.158, 0.062, (g, w, h) => {
        g.scale(w / 400, h / 156);
        g.fillStyle = "#f7edcf"; g.fillRect(0, 0, 400, 156);
        g.fillStyle = "#12523a"; g.fillRect(0, 10, 400, 10); g.fillRect(0, 119, 400, 37);
        g.fillStyle = "#f6e8bf"; g.font = "bold 18px serif"; g.textAlign = "center"; g.fillText("1912", 300, 144);
        g.fillStyle = "#164b39"; g.font = "bold 24px serif"; g.fillText("Botica", 300, 56);
        g.font = "bold 17px sans-serif"; g.fillText("DEL PUERTO", 300, 83); g.fillText("60 ml", 300, 107);
        code(g, 58, 42, 93, 46);
      }, 2020);
      k.lathe("gloss", 0, 0, 0, [[0.021, 0], [0.024, 0.003], [0.025, 0.009], [0.025, 0.072], [0.024, 0.079], [0.021, 0.084], [0.014, 0.089], [0.013, 0.098], [0, 0.098]], 32, { tint: honey });
      k.lathe("pic", 0, 0, 0, [[0.0253, 0.011], [0.0253, 0.072]], 32, { pic: strip });
      k.lathe("lacquer", 0, 0, 0, [[0.013, 0.09], [0.016, 0.09], [0.016, 0.094], [0.015, 0.0945], [0.016, 0.0955], [0.016, 0.109], [0.015, 0.111], [0, 0.111]], 26, { tint: CREAM });
      for (let j = 0; j < 32; j++) {
        const a = j * P / 16, x = Math.sin(a) * 0.016, z = Math.cos(a) * 0.016;
        k.tube("lacquer", [[x, 0.096, z], [x, 0.109, z]], 0.0007, 5, { tint: hex("#ccc8ae") });
      }
    });
    k.at(1.331, T, -3.574, -0.26, () => {
      k.box("brushed", 0, 0, 0, 0.105, 0.0016, 0.059, { tint: STEEL, bevel: 0.0007 });
      for (let j = 0; j < 10; j++) {
        const x = (j % 5 - 2) * 0.02, z = j < 5 ? -0.013 : 0.013;
        k.lathe("brushed", x, 0.0016, z, [[0.009, 0], [0.008, 0.0006], [0.007, 0.0004], [0, 0.0004]], 16, { tint: STEEL });
        if (j === 0 || j === 5) continue;
        k.lathe("paper", x, 0.002, z, [[0.0058, 0], [0.006, 0.002], [0.0054, 0.004], [0, 0.0045]], 18, { tint: CREAM });
        k.lathe("pane-vessel", x, 0.002, z, [[0.0074, 0], [0.007, 0.003], [0.0056, 0.0057], [0, 0.0068]], 18, { tint: WHITE, noCast: true });
      }
    });
    k.lathe("brass", 1.62, T, -3.5, [[0.006, 0.051], [0.013, 0.054], [0.013, 0.057], [0, 0.059]], 22, { tint: BRASS });
  });
}

/** A folded counter display. One carton is missing from the first row. */
function scissors(R: RoomSet, T: number) {
  const { k } = R, on = topOf(k, 0.36, T, -3.46);
  const front = R.pic(0.06, 0.12, (g, w, h) => {
    g.scale(w / 120, h / 240);
    const bg = g.createLinearGradient(0, 0, 120, 0);
    bg.addColorStop(0, "#c58d42"); bg.addColorStop(0.045, "#ffde7b"); bg.addColorStop(0.92, "#f5be4c"); bg.addColorStop(1, "#bb8025");
    g.fillStyle = bg; g.fillRect(0, 0, 120, 240);
    g.fillStyle = "#a22f24"; g.fillRect(0, 12, 120, 7); g.fillRect(0, 170, 120, 70);
    g.fillStyle = "#482d24"; g.font = "bold 30px serif"; g.textAlign = "center"; g.fillText("Tijeras", 60, 53);
    g.font = "bold 14px sans-serif"; g.fillText("punta roma", 60, 72);
    g.save(); g.translate(61, 124); g.rotate(0.5);
    for (const s of [-1, 1]) {
      g.lineWidth = 6; g.strokeStyle = "#a22f24"; g.beginPath(); g.arc(s * 14, 26, 10, 0, 7); g.stroke();
      g.lineCap = "round"; g.strokeStyle = "#4b3630"; g.beginPath(); g.moveTo(s * 9, 17); g.lineTo(s * -18, -39); g.stroke();
    }
    g.restore(); g.fillStyle = "#fff4d1"; g.font = "bold 16px sans-serif"; g.fillText("1 pieza", 60, 192);
  }, 2000);
  const end = R.pic(0.06, 0.03, (g, w, h) => {
    g.fillStyle = "#f4ce79"; g.fillRect(0, 0, w, h);
    code(g, 9, 7, w - 18, h / 2);
    g.fillStyle = "#5b3421"; g.font = "11px monospace"; g.fillText("LOTE 0624", 9, h - 5);
  }, 1650);
  for (let i = 0; i < 7; i++) if (i !== 3) k.at(0.24 + (i % 4) * 0.075, T + 0.004, -3.45 - Math.floor(i / 4) * 0.055, (i % 3 - 1) * 0.08, () => {
    const at = k.pieces.length;
    pack(R, k, cura[8]);
    cover(k.pieces[at], front, "pic-gloss");
    cover(k.pieces[at + 3], end);
    k.pieces[at + 3].o.tint = WHITE;
    lay(k, on, () => k.rect("paper", [0.03, 0, -0.015], [-0.06, 0, 0], [0, 0.12, 0], { tint: hex("#dba840") }));
  });
  lay(k, on, () => {
    k.box("paper", 0.36, T + 0.003, -3.485, 0.294, 0.001, 0.12, { tint: hex("#cd9c46") });
    k.box("paper", 0.36, T + 0.003, -3.549, 0.296, 0.074, 0.002, { tint: hex("#edc06a") });
    k.rect("pic", [0.214, T + 0.002, -3.4193], [0.292, 0, 0], [0, 0.024, 0], { pic: R.pic(0.292, 0.024, (g, w, h) => {
      g.fillStyle = "#a0301c"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#fff5c3"; g.textAlign = "center"; g.font = "bold 22px serif"; g.fillText("Tijeras   ·   punta roma", w * 0.5, h * 0.77);
    }, 1400) });
  });
}
