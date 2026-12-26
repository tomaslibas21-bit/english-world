// Oficina de Correos (post-office). Gloria's post office on the plaza, a state building of 1956: a flat plaster ceiling with its crack and its stain, one deep
// beam on two round columns, slabs of stone, blue oil paint up to the height of the door, long enamel lamps with two tubes, little bronze doors of the boxes
// for rent. The counter with its pink tiles, the stamp machine and the cables came later. It is the week before the holidays: parcels everywhere, a cage half
// loaded, somebody still packing by the door, notices of three years on the board, and under the ceiling a flight of folded paper planes on its way out.
import { windowLeaves } from "./bends";
import { stands } from "./grime";
import type { Spot } from "../folk";
import { biro, code, coffee, sale, label as postage, lay, putAway, screenBack, topOf } from "./mostrador";
import { rng } from "../kit";
import { shade } from "./years";
import { BRASS, IRON, WHITE, bench, cup, framed, garrafon, minisplit, pot, sconce, table } from "./furniture";
import { aloe, fern, kentia, monstera, snake, trailing, within } from "./greens";
import { SANS, SERIF, fit, painted, plaque, sign } from "./letters";
import { belts, cashpoint, chainPen, clock, cubbies, flagMx, form, leaflets, letterPile, monitor, notice, paperPlane, papers, parcel, pens, raised, sheetSign, trays, trolley } from "./office";
import { bough, leaves } from "./boughs";
import { card, card2, coast } from "./prints";
import { ceiling, entrance, fan, floor, pendant, wall, windowIn } from "./parts";
import { bin, calendar, camera, cardReader, codeStand, cable, deskThings, duct, evacuation, exitSign, extinguisher, fuseBox, handCard, papers as notes, receipts, register, rubberMat, sandMat, wallFan } from "./details";
import { chips, family, radio } from "./house";
import { bicycle } from "./home";
import { gel } from "./service";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec, type V3 } from "./set";
import { board, soft } from "./shapes";
import { column, crack, drips, leaflet, lettersIn, noticeBoard, postBoxes, sent, shelfful, stain, tubeLamp, worn, writingShelf } from "./postal";

const LIME = hex("#f5eee1"), SAGE = hex("#7d8f63"), DEEPB = hex("#3b4a34"), OAK: RGB = [0.34, 0.205, 0.115], PINK = hex("#b33469"), PK = "#b33469", GREEN = hex("#8fa845"), GR = "#8fa845", STONE = hex("#e4dccb"), BRONZE = hex("#2b2723"), CARD: RGB[] = [[0.52, 0.35, 0.2], [0.44, 0.29, 0.16], [0.6, 0.43, 0.26], [0.49, 0.32, 0.18]];
const TILE = hex("#982c58"), LINO = hex("#b9ae98"), SHELF: RGB = [0.19, 0.115, 0.068], P = Math.PI, INK: RGB = [0.085, 0.003, 0.016];
const people: Spot[] = [
  // (the game's two)
  { who: "rene", x: -1.8, z: -1.6, rot: P, move: "wait", t: 3, wear: { top: "#ead9b6", bottom: "#3f5f80" } }, { who: "pili", x: -6.3, z: -1.5, rot: -P / 2, move: "wait", t: 1, wear: { top: "#e8efe6", bottom: "#8a5a44" } },
  // the colleague who hands out parcels, and whoever has come for one
  { who: "mark", x: 2.25, z: -4.45, rot: 0, move: "talkA", t: 2, wear: { top: "#5f7f9c", bottom: "#2f3a44", hair: "#2b1d16", skin: "#b57c52" } }, { who: "maggie", x: 2.3, z: -2.25, rot: P, move: "talkB", t: 5, wear: { top: "#6f93a8", bottom: "#efe8d8", hair: "#b9b4ac" } },
  { who: "luis", x: -4.1, z: -1.42, rot: 0.05, move: "wait", t: 6, wear: { top: "#d7a24a", bottom: "#3c4a5a" } }, { who: "ana", x: 5.66, z: -1.2, rot: P / 2, move: "shift", hold: "phone", t: 2, wear: { top: "#a9c493", bottom: "#a9c493" } },
  // the queue: a parcel by their feet; one packs at the table by the door, one fills in a form at the wall
  { who: "sophie", x: -0.98, z: 1.72, rot: P - 0.35, move: "shift", hold: "phone", t: 4, wear: { top: "#d9604c", bottom: "#f3ece0" } }, { who: "chema", x: -1.95, z: 1.45, rot: P + 0.1, move: "wait", t: 7, busy: { do: "look", thing: "letter" }, wear: { top: "#f1eee6", bottom: "#4b3829" } },
  { who: "ines", x: 6.2, z: 1.9, rot: P / 2, move: "wait", t: 6, busy: { do: "write" }, wear: { top: "#8c4a5a", bottom: "#d9cfba" } },
  { who: "tona", x: -6.32, z: 3.0, rot: P / 2, move: "sitTalk", seat: 0.43, t: 1, wear: {} }, { who: "frank", x: -6.32, z: 3.75, rot: P / 2, move: "sitTalk", seat: 0.43, t: 4, wear: { top: "#eee5d2", bottom: "#6b6455" } },
];

export const post: RoomSpec = {
  id: "post-office", face: "n", h: 4.4, views: { front: 24, back: 30 }, people, day: 7, exposure: 4.4, outside: 1.6, polish: 0.24, deep: 0.1,
  *build(R) {
    const { k, w, d } = R, inn = entrance(R, { frame: BRONZE, leaf: OAK, h: 2.7, mat: hex("#4b5142") });
    // ---- the shell: blue oil paint as high as the door over lime; behind the counter a wide window on the garden
    yield; const garden = { x: 10.5, y: 1.0, w: 3.0, h: 2.35 }, street = [{ x: 0.85, y: 0.8, w: 3.4, h: 2.3 }, { x: 9.75, y: 0.8, w: 3.4, h: 2.3 }], LINE = 1.3;
    yield; const L = { mat: "pintura", tint: LIME, skirt: { h: 0.15, tint: DEEPB, mat: "lacquer" }, dado: { h: LINE, tint: SAGE, mat: "pintura" } }; yield; wall(R, "back", [garden], L); yield; wall(R, "left", [], L); yield; wall(R, "right", [], L); yield; wall(R, "front", [inn, ...street], L);
    yield; const paintLine = (len: number, gaps: [number, number][]) => { let x = 0; for (const [a, b] of [...gaps, [len, len] as [number, number]]) { if (a - x > 0.02) k.rect("painted", [x, LINE - 0.018, 0.0024], [a - x, 0, 0], [0, 0.034, 0], { tint: DEEPB, lm: 5, noCast: true }); x = b; } };
    yield; const cut = (h: { x: number; w: number }): [number, number] => [h.x - 0.05, h.x + h.w + 0.05]; R.wall("back", (_, l) => paintLine(l, [cut(garden)])); for (const s of ["left", "right"] as const) R.wall(s, (_, l) => paintLine(l, [])); R.wall("front", (_, l) => paintLine(l, [cut(street[0]), [inn.x - 0.12, inn.x + inn.w + 0.12], cut(street[1])]));
    yield; for (const [s, a, b] of [["left", 0.3, 5.1], ["left", 9.1, 10.8], ["right", 0.4, 3.2], ["right", 4.9, 10.2]] as ["left" | "right", number, number][]) R.wall(s, () => { chips(k, a, b, 0.62, Math.round((b - a) * 3), hex("#d9d6ca"), Math.round(a * 7) + 2, 0.42); });
    yield; windowIn(R, "back", garden, { frame: BRONZE, panes: [3, 2], sill: 0.16, sillTint: OAK }); for (const q of street) windowIn(R, "front", q, { frame: BRONZE, panes: [3, 2], sill: 0.16, sillTint: OAK });
    // (almond trees before the street's windows and the door: no hard sheets of sun on the floor, only what gets through the leaves; one in the yard)
    yield; bough(R, "back", garden, { seed: 4, from: "lr", much: 0.16, bright: 0.32 }); for (const [i, q] of [...street, inn].entries()) yield* leaves(R, "front", q, { seed: 21 + i, open: 0.4, gaps: 0.7, out: 1.1 });
    // ---- small cement tiles, sixty years of soles have polished them; two thin red lines before the counter say where one waits
    yield; floor(R, "loseta", { tint: [0.7, 0.655, 0.575] }); for (const [z, t] of [[-1.62, 0.028], [-1.5, 0.05]]) k.rect("painted", [-w / 2 + 0.3, 0.0026, z], [w - 0.6, 0, 0], [0, 0, -t], { tint: hex("#8f2c4a"), lm: 4, noCast: true }); k.rect("concreto", [2.6, 0.0032, 2.9], [0.6, 0, 0], [0, 0, -0.4], { tint: hex("#a8a298"), lm: 12, noCast: true }); yield; sandMat(k, 0, 4.0, 1.7, 0.8, [0.36, 0.27, 0.17]);
    // ---- the ceiling: boards on beams hewn by hand, whitewashed every spring since 1956
    yield; ceiling(R, { mat: "enjalbegado", tint: [1.08, 1.04, 0.97], lm: 10 }); { const q = rng(56), n = 8; for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5 + (q() - 0.5) * 0.12)) / n, a = 0.115 + q() * 0.02, H = 0.29 + q() * 0.03, t = 0.9 + q() * 0.07, N = 24, W: number[] = Array.from({ length: (N + 1) * 4 }, () => (q() - 0.5) * 0.014), Z = (j: number) => -d / 2 + (d * j) / N, e = 0.022, P5 = (j: number): V3[] => { const [u, v, m] = [W[j * 4], W[j * 4 + 1], W[j * 4 + 2]], y = R.h - H + v; return [[x - a + u, R.h, Z(j)], [x - a + u, y + e, Z(j)], [x - a + u + e, y, Z(j)], [x + a + m - e, y, Z(j)], [x + a + m, y + e, Z(j)], [x + a + m, R.h, Z(j)]]; };
      const E = Array.from({ length: N + 1 }, (_, j) => P5(j)); for (let f = 0; f < 5; f++) k.grid("encalado", E.map((e) => [e[f], e[f + 1]]), { tint: [t * 1.12, t * 1.08, t * 1.0], lm: f % 2 ? 5 : 11 }); } } // (each face by itself: the edges stay edges)
    // ---- behind the counter: shelves for parcels, pigeonholes for letters, the name over them
    yield; const lab = R.pic(0.15, 0.1, label, 600, "label"), r = rng(31); R.wall("back", () => {
      cubbies(k, 0.55, 0.08, 8, 4, 0.66, 0.58, 0.44, { wood: SHELF, back: [0.17, 0.105, 0.062] }, (i, j, x, y, z, a, b) => shelfful(R, i, j, x, y, z, a, b, 0.44, lab));
      cubbies(k, 5.92, 1.06, 12, 6, 0.32, 0.227, 0.3, { wood: OAK, back: [0.26, 0.165, 0.1], t: 0.016 }, (i, j, x, y, z, a, b) => lettersIn(k, i * 13 + j * 5 + 2, x, y, z, a, b));
      // (whose letters: a card under each hole; and what is on which shelf)
      const WAYS = ["Juárez 1–40", "Juárez 41–90", "Calle Ceiba", "Calle 5", "Malecón", "Plaza", "Las Palmas", "Mercado", "El Faro", "Hoteles", "Cooperativa", "Tulum", "Mérida", "Cancún", "Devolver"]; for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) { const t = WAYS[(i * 6 + j) % 15], q = (i * 5 + j * 11) % 13; if (q === 4) continue; k.rect("pic", [5.928 + (i + 0.5) * 0.32 - 0.062 + (q % 3) * 0.004, 1.0585 + j * 0.227 - 0.0045, 0.3006], [0.124, 0, 0], [0, 0.0245, 0], { lm: 2, noCast: true, pic: R.pic(0.124, 0.0245, (g, A, B) => { g.fillStyle = q % 4 ? "#f4efe0" : "#e9dcb8"; g.fillRect(0, 0, A, B); g.fillStyle = "#2a2a30"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, A / 2, B * 0.55, A * 0.9, B * 0.84, SANS, "700"); }, 620, "way" + t + (q % 4 ? "" : "o")) }); }
      k.box("oak", 7.84, 0.08, 0.235, 3.86, 0.98, 0.45, { tint: mul(OAK, 0.92), lm: 7, skip: "bn" }); for (let i = 0; i < 6; i++) { k.box("oak", 5.93 + (i + 0.5) * 0.64, 0.14, 0.468, 0.625, 0.86, 0.02, { tint: mul(OAK, 0.92 + (i % 3) * 0.06), lm: 7, bevel: 0.004, skip: "n", rot: true, off: [i * 0.6, i * 0.3] }); k.box("brass", 5.93 + (i + 0.5) * 0.64 + (i % 2 ? -0.26 : 0.26), 0.62, 0.484, 0.012, 0.16, 0.014, { tint: BRASS, lm: 1, skip: "" }); } k.box("rubber", 5.17, 0, 0.2, 9.24, 0.08, 0.36, { tint: [0.04, 0.04, 0.04], lm: 4, skip: "bnt" });
      for (const [i, t] of ["Zona A", "Zona B", "Mundo", "Frágil"].entries()) handCard(R, 1.21 + i * 1.32, 2.43, 0.45, t, { w: 0.2, h: 0.075, hang: true, bg: ["#f6efdc", "#efe3c2", "#dfe9b8", "#f3c9c0"][i] });
      calendar(R, 13.72, 2.32, { from: "Ferretería La Tuerca", w: 0.27 }); fuseBox(k, 10.13, 1.55, { top: R.h, tint: [0.6, 0.62, 0.56] }); duct(k, [[10.13, 2.9], [10.13, 4.18], [0.3, 4.18]], { w: 0.03 }); wallFan(k, 13.74, 3.05, {}); notes(R, 13.75, 1.62, 3, 4, { notes: ["Ruta 3:\ncambió la hora", "Llamar a\nAduana", "Cumple de\nGloria: 9"] });
      const [a, b] = sign("UNITED STATES POSTAL SERVICE").split("\n"), [big, town] = a.split(" · "); raised(R, 2.7, 3.33, 2.95, 0.56, big, INK, { font: SANS, wt: "900", space: 0.05, deep: 0.045, px: 320 }); for (const [x, y, a, h, t, c, q] of [[4.35, 3.3, 3.1, 0.42, town, INK, "900"], [4.35, 3.04, 3.1, 0.36, b, [0.034, 0.058, 0.007], "900"]] as [number, number, number, number, string, RGB, string][]) k.rect("pic-lit", [x, y, t === town ? 0.01 : 0.004], [a, 0, 0], [0, h, 0], { lm: 0.4, noCast: true, tint: c, pic: R.pic(a, h, painted(t, "#ffffff", SANS, q), 420) });
      k.box("glow", 5.2, 2.49, 0.06, 9.0, 0.012, 0.03, { tint: [4.4, 3.9, 3], lm: 0.4, skip: "", noCast: true }); for (let i = 0; i < 8; i++) R.lamp([1.2 + i * 1.14, 2.62, 0.16], 2.6, [1, 0.88, 0.7]); for (const x of [1.4, 3.2, 5.0, 6.8, 8.8]) R.lamp([x, 1.55, 0.86], 3.6, [1, 0.94, 0.84], 0.35); clock(R, 12, 3.86, 0.24, { rim: PINK, mat: "lacquer" });
    });
    // Tops of the two sets of cubbies, including their caps. The pot profile starts 12 mm above its origin.
    const parcelsTop = 0.08 + 4 * 0.58 + 0.024 + 0.027, lettersTop = 1.06 + 6 * 0.227 + 0.016 + 0.027;
    for (const [x, y, z, s] of [[-6.2, parcelsTop, -5.15, 3], [1.2, lettersTop, -5.285, 14]]) { pot(k, x, z, 0.075, 0.12, STONE, { y: y - 0.012, saucer: false }); trailing(k, x, y + 0.09, z + 0.045, 0.5, s, { out: P / 2, vines: 6 }); }
    for (const [x, a, b, c, q] of [[-4.9, 0.5, 0.24, 0.3, 0.1], [-4.35, 0.34, 0.3, 0.28, -0.12], [-2.3, 0.6, 0.18, 0.3, 0.04], [2.52, 0.4, 0.2, 0.24, -0.06]]) sent(R, a > 0.55 ? "wrapped" : "box", x, x > 0 ? lettersTop : parcelsTop, x > 0 ? -5.34 : -5.29, a, b, c, q, Math.round(a * 50), lab);
    yield; yield* counter(R, lab); yield; parcel(k, -2.9, 0, -5.02 + 0.42, 0.5, 0.36, 0.44, 0.1, { tint: CARD[2], label: lab }); yield; sent(R, "wrapped", -2.86, 0.361, -4.6, 0.38, 0.24, 0.34, -0.15, 9, lab); yield; flagMx(k, -5.5, -4.55, 0.35); yield; mailbag(R, 4.2, -4.7, 0.1, "MUNDO", GR); yield; mailbag(R, 4.92, -4.75, -0.08, "NACIONAL", PK); R.solids.push([3.95, -5.1, 5.65, -4.1]); yield; bicycle(k, 6.6, -2.85, -P / 2, hex("#8c3f5c"), { lean: 0.13, basket: true }); yield; saddlebags(k, 6.66, -2.85); R.solids.push([6.2, -3.8, 7, -1.9]); yield; rubberMat(k, 0, -4.5, 2.4, 0.66);
    // ---- the hall: the queue, the table to write at, the cart, the letter box
    yield; belts(k, [-2.38, -0.62, 1.1].map((x, i) => [x, 0.6 + (i === 1 ? 0.03 : 0)]), { sag: 0.049, belt: [0.62, 0.02, 0.19], tint: [0.035, 0.036, 0.04] });

    yield; table(k, -4, -0.6, 0, 1.3, 0.74, OAK, { h: 1.02, legs: BRONZE, legMat: "steel" }); k.rect("painted", [-4.58, 1.0212, -0.3], [1.16, 0, 0], [0, 0, -0.6], { tint: LINO, lm: 16, noCast: true }); const env = R.pic(0.22, 0.12, envelope, 520, "env"); for (let i = 0; i < 3; i++) { papers(k, -4.36 + i * 0.27, 1.0218, -0.66, [0.24, -0.1, 0.35][i], 3 + i, { w: 0.22, h: 0.12, pic: env, seed: i + 2 }); } papers(k, -4.05, 1.0218, -0.42, 0.26, 1, { w: 0.15, h: 0.105, pic: R.pic(0.15, 0.105, card, 640) }); yield; pens(k, -3.55, 1.0218, -0.78, PINK, 3); yield; chainPen(k, -4.52, 1.0218, -0.45, -0.5); k.lathe("gloss", -3.62, 1.0218, -0.45, [[0, 0], [0.045, 0], [0.05, 0.018], [0.044, 0.02], [0, 0.014]], 18, { tint: GREEN, lm: 4 }); yield; soft(k, "linen", -3.79, 1.0218, -0.72, 0.05, 0.03, 0.045, { tint: [0.9, 0.9, 0.86], lm: 2, e: 0.9, seg: 9, rows: 5 });
    yield; trolley(k, -4.3, 3, 0, { grip: PINK });
    // Folded steel below the wooden bed and a rubber bumper just clear of the wheels.
    const apron = { tint: hex("#3a3835"), lm: 5, skip: "t" };
    k.box("steel", -4.3, 0.068, 3, 0.84, 0.097, 0.62, apron);
    for (const s of [-1, 1]) {
      k.box("steel", -4.3, 0.061, 3 + s * 0.339, 0.84, 0.104, 0.019, apron);
      k.box("steel", -4.3 + s * 0.603, 0.113, 3, 0.019, 0.052, 0.665, apron);
      k.box("rubber", -4.3, 0.117, 3 + s * 0.339, 1.23, 0.027, 0.032, { ...apron, skip: "" });
    }
    for (const x of [-4.8, -3.8]) for (const z of [2.72, 3.28]) {
      k.box("brushed", x, 0.053, z, 0.026, 0.067, 0.06, { tint: [0.43, 0.41, 0.39], lm: 2, skip: "t" });
      stands(k, x, 0, z, 0.07, 0.04, 0, 0.052, 1.4);
    }
    stands(k, -4.3, 0, 3, 1.15, 0.65, 0, 0.12, 1.75);
    for (const [t, x, y, z, a, b, c, q, n] of [["box", -4.52, 0.2, 2.9, 0.5, 0.36, 0.5, 0.04, 0], ["box", -3.98, 0.2, 3.08, 0.46, 0.3, 0.42, -0.07, 1], ["wrapped", -4.5, 0.561, 2.93, 0.38, 0.26, 0.36, -0.12, 2], ["shoebox", -3.98, 0.501, 3.04, 0.36, 0.14, 0.24, 0.16, 3], ["mailer", -4.46, 0.823, 2.92, 0.3, 0.05, 0.24, 0.4, 5]] as [Parameters<typeof sent>[1], number, number, number, number, number, number, number, number][]) sent(R, t, x, y, z, a, b, c, q, n, lab); yield; buzon(R, 3.3, 4.4, 0.25);
    yield; wireCart(R, 3.12, 1.5, -0.12, () => { sent(R, "box", -0.207, 0.486, 0.035, 0.46, 0.24, 0.3, 0.1, 16, lab); sent(R, "wrapped", 0.245, 0.486, -0.02, 0.34, 0.2, 0.3, -0.16, 21, lab); sent(R, "wrapped", -0.156, 0.728, 0.04, 0.36, 0.13, 0.26, 0.24, 9, lab); sent(R, "mailer", 0.25, 0.688, 0.01, 0.3, 0.05, 0.22, 0.35, 5, lab); }); R.solids.push([2.6, 1.12, 3.64, 1.9]);
    // ---- the east wall (left as one comes in): the boxes for rent, the map over the bench
    yield; R.wall("left", () => {
      postBoxes(R, 5.32, 0.62, 3.6, { tint: hex("#a67f3f"), frame: hex("#4a3b24"), brass: BRASS, newer: hex("#94733c"), open: 57 }); framed(k, 9.95, 2.0, 0.56, 0.42, R.pic(0.56, 0.42, family(1), 420), hex("#5a3b26"), { f: 0.024, mount: 0.05 }); notes(R, 9.95, 1.5, 3, 9, { notes: ["Apartado 118\nvence en enero", "Se busca\ngato gris", "Clases de\ninglés"] }); sheetSign(R, 7.1, 3.05, 1.45, 0.18, "Apartados postales", "#ece6d8", "#3f5f70", { font: SANS, px: 420 });
      const m = [3.9, 1.77]; framed(k, 2.55, 2.12, m[0], m[1], R.pic(m[0], m[1], world, 320), OAK, { f: 0.028 }); for (const x of [0.3, 4.8]) sconce(k, x, 3.15, (p, q) => R.lamp(p, q), { tint: STONE, power: 4 });
    }); yield; bench(k, -6.42, 3.4, P / 2, 1.8, OAK, { back: true }); yield; sent(R, "wrapped", -6.4, 0.45, 4.12, 0.26, 0.16, 0.2, 0.3, 22, lab);
    // ---- the west wall: the stamp machine, the board with notices, a place to write, leaflets
    yield; cashpoint(R, 6.66, -1.2, -P / 2, { tint: PINK, screen: R.pic(0.46, 0.36, stamps, 560), head: R.pic(0.76, 0.22, plaque(sign("STAMPS"), "#481127", "#fff4df", { border: null, size: 0.72, worn: 0 }), 420) });
    yield; R.wall("right", () => {
      framed(k, 2.55, 2.0, 0.85, 1.12, R.pic(0.85, 1.12, stampSheet, 460), BRONZE, { f: 0.016, mat: "lacquer" }); minisplit(k, 1.0, 3.5); drips(k, 1.2, 3.46, 0.6, 6, LIME, 3); notice3(R, 5.95, 1.72);
      framed(k, 7.6, 2.02, 0.72, 1.06, R.pic(0.72, 1.06, notice("Para enviar\nun paquete", ["1 · Dirección completa", "2 · Remitente", "3 · Declaración de aduana", "4 · ¿Algo frágil o líquido?", "5 · Guarde su guía"], { band: PK, foot: "Paquetería nacional e internacional" }), 480), BRONZE, { f: 0.016, mat: "lacquer" }); framed(k, 8.68, 1.98, 0.6, 0.79, R.pic(0.6, 0.79, postcard, 520), BRONZE, { f: 0.014, mat: "lacquer" });
      const F = [["Declaración de aduana", 6, PK], ["Aviso de cambio de domicilio", 3, "#3f5f70"], ["Certificado", 9, "#6f7f3a"], ["Declaración de aduana", 6, PK]] as [string, number, string][]; writingShelf(k, 7.4, 1.04, 1.3, OAK, IRON, F.map(([t, s, c]) => R.pic(0.21, 0.297, form(t, s, { band: c }), 420, "form" + t)));
      const lf = ([["Nacional", PK], ["Mundo", GR], ["Aduana", "#2f6f79"], ["Timbres", "#d58a2a"]] as [string, string][]).map(([t, c]) => R.pic(0.105, 0.22, (g, a, b) => { g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, a, b); g.fillStyle = c; g.fillRect(0, 0, a, b * 0.45); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, a / 2, b * 0.2, a * 0.84, b * 0.12, SANS, "800"); g.fillStyle = "rgba(40,45,55,.45)"; for (let j = 0; j < 7; j++) g.fillRect(a * 0.12, b * (0.52 + j * 0.06), a * (0.5 + ((j * 3) % 4) * 0.08), b * 0.018); }, 700)); leaflets(k, 9.6, 0.95, 0.72, 3, 4, lf, { wood: OAK }); sheetSign(R, 9.6, 2.24, 0.6, 0.14, "Tarifas", "#ece6d8", "#3f5f70", { font: SANS, px: 460 }); duct(k, [[4.3, 0.15], [4.3, 1.24], [4.3, 4.0]], { w: 0.026 });
    }); R.solids.push([6.58, 1.22, 7, 2.58]);
    yield; R.wall("front", () => { framed(k, 4.52, 1.5, 0.36, 0.48, R.pic(0.36, 0.48, notice("Horario", ["Lunes a viernes|8–16 h", "Sábado|9–13 h", "Domingo|Cerrado"], { band: PK }), 520), BRONZE, { f: 0.012, mat: "lacquer" }); exitSign(R, 7, 2.96, { w: 0.44 }); extinguisher(R, 9.48); evacuation(R, 4.52, 2.1); });
    yield; garrafon(k, 6.55, 3.3, -P / 2, { stand: hex("#8f9a8e") }); R.solids.push([6.3, 3.05, 6.8, 3.55]); yield; bin(R, 6.5, 0.35, -P / 2, "sorted"); R.solids.push([6.2, -0.2, 6.8, 0.9]); yield; gel(R, -1.75, 1.05, 4.95, { post: true, rot: P }); R.solids.push([-1.95, 4.75, -1.55, 5.15]); yield; camera(k, 0, R.h, 0.2); yield; camera(k, 3.0, R.h, 4.65);
    // ---- the flight of paper planes, lamps, plants
    yield; for (let i = 0; i < 17; i++) { const t = i / 16, x = -2.4 + t * 3.2 + Math.sin(i * 2.4) * (0.85 - 0.25 * t), z = -1.3 + t * 5.0 + Math.cos(i * 1.7) * 0.42, y = 3.02 + 0.5 * Math.sin(t * 2.6 + 0.2) + 0.2 * Math.sin(i * 2.1); paperPlane(k, x, y, z, 0.45 - t * 0.5 + 0.3 * Math.sin(i * 1.3), 0.22 - t * 0.35 + 0.14 * Math.sin(i), 0.38 + 0.14 * ((i * 7) % 3) / 2, { bank: 0.4 * Math.sin(i * 1.9), tint: i % 9 === 4 ? hex("#cf3d74") : i % 9 === 7 ? hex("#a9c84a") : [1.3, 1.27, 1.2] }); k.tube("linen", [[x, y + 0.005, z], [x, R.h - 0.01, z]], 0.0009, 3, { tint: [0.7, 0.69, 0.66], lm: 0.5, noCast: true }); }
    yield; for (const x of [-3.25, -1.08, 1.1, 3.3]) pendant(R, x, 2.6, -3.45, "enamel", { size: 0.9, tint: PINK, power: 10, color: [1, 0.86, 0.66] }); for (const [x, z, q, dead] of [[-3.6, 1.7, 0, 0], [3.6, 1.7, 0, 0], [-5.9, -1.0, P / 2, 0], [5.9, 1.6, P / 2, 0]] as [number, number, number, number][]) tubeLamp(R, x, 3.55, z, 1.5, { rot: q, power: 24, dead: !!dead, tint: hex("#e9e6de") }); for (const x of [-4.4, -1.5, 1.6, 4.4]) R.lamp([x, 3.9, -4.1], 20, [1, 0.94, 0.85], 0.35);
    yield; fan(R, 0, 1.3, { blades: [0.5, 0.53, 0.5], size: 1.15 }); yield; fan(R, 5.5, -1.7, { blades: [0.42, 0.44, 0.43], size: 1.2, drop: 0.6 });
    yield; const IN = [-w / 2, -d / 2, w / 2, d / 2]; yield; pot(k, 6.4, 4.85, 0.29, 0.48, STONE); yield; within(k, IN, () => monstera(k, 6.4, 0.42, 4.85, 1.6, 4)); yield; pot(k, 5.85, -4.55, 0.33, 0.56, hex("#c24a5c")); yield; within(k, IN, () => { kentia(k, 5.85, 0.5, -4.55, 2.15, 5); kentia(k, 5.9, 0.5, -4.5, 1.5, 8); }); R.solids.push([6.05, 4.5, 6.75, 5.2], [5.5, -4.9, 6.2, -4.2]); yield; pot(k, -6.5, 1.55, 0.19, 0.34, hex("#b4684a")); yield; snake(k, -6.5, 0.3, 1.55, 0.95, 9); R.solids.push([-6.75, 1.3, -6.25, 1.8]); for (const [i, x] of [4.0, 5.6, -4.1, -5.5].entries()) { pot(k, x, 5.36, 0.07, 0.11, [PINK, STONE, hex("#b4684a"), STONE][i], { y: 0.805 }); if (i % 2) aloe(k, x, 0.905, 5.36, 0.18, i + 3); else fern(k, x, 0.905, 5.36, 0.2, i + 6); }
    windowLeaves(R);
  },
};

/** The board by the stamp machine: this year's hours over last year's, a lost cat, lessons, a room to let. */
function notice3(R: Parameters<RoomSpec["build"]>[0], x: number, y: number) {
  const cat: Draw = (g, w, h) => { g.fillStyle = "#cfd3cc"; g.fillRect(0, 0, w, h); g.fillStyle = "#6d6f73"; g.beginPath(); g.ellipse(w * 0.5, h * 0.72, w * 0.24, h * 0.3, 0, 0, 7); g.arc(w * 0.5, h * 0.42, h * 0.22, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w * 0.5 + s * h * 0.21, h * 0.36); g.lineTo(w * 0.5 + s * h * 0.2, h * 0.08); g.lineTo(w * 0.5 + s * h * 0.05, h * 0.24); g.fill(); } g.fillStyle = "#e6c84a"; for (const s of [-1, 1]) { g.beginPath(); g.arc(w * 0.5 + s * h * 0.085, h * 0.42, h * 0.035, 0, 7); g.fill(); } };
  noticeBoard(R, x, y, 1.46, 0.96, OAK, [
    [-0.52, 0.16, 0.21, 0.297, leaflet("Envíos", ["Empaque bien", "sus artículos", "Seguro completo|+$50"], { band: "#8a7a52", age: 1 })], [-0.45, 0.13, 0.21, 0.297, leaflet("Tarifas 2026", ["Estampilla|$15", "Normal 800 g|$380", "Exprés 800 g|$690", "Normal 2.4 kg|$640", "Exprés 2.4 kg|$890"], { band: "#6f7f3a", age: 0.5 })], [0.5, -0.12, 0.3, 0.42, leaflet("Mida bien\nsu paquete", ["Hasta 30 kg", "Hasta 1.05 m", "Sin líquidos", "Sin baterías"], { band: "#3f5f70", age: 0.6 })],
    [-0.16, 0.2, 0.21, 0.297, leaflet("Horario de\nfin de año", ["24 dic.|8–12 h", "25 dic.|Cerrado", "31 dic.|8–12 h", "1 ene.|Cerrado"], { band: PK })], [-0.5, -0.25, 0.21, 0.28, leaflet("SE BUSCA", ["Se llama Nube", "Avise aquí", "¡Gracias!"], { hand: true, pic: cat, bg: "#fdf6cf" })], [-0.2, -0.22, 0.24, 0.3, leaflet("Clases de inglés", ["Martes y jueves", "Primera clase gratis"], { strips: "Inglés · M y J", bg: "#dcebf2" })], [0.16, 0.24, 0.2, 0.15, leaflet("Se renta cuarto", ["cerca del mercado", "Informes aquí"], { hand: true, bg: "#f7e3da" })],
    [0.13, -0.05, 0.23, 0.32, leaflet("Código postal", ["Centro|77780", "Malecón|77781", "Las Palmas|77782", "El Faro|77784"], { band: "#a8742c", age: 0.35 })], [0.42, 0.27, 0.16, 0.12, leaflet("¿Perdió algo?", ["Pregunte a Gloria"], { hand: true, bg: "#fff3a8" })], [0.62, 0.3, 0.12, 0.17, leaflet("Vendo bici", ["roja, $1,200", "Beto"], { hand: true, age: 0.7 })], [0.14, -0.36, 0.17, 0.13, leaflet("Buzón", ["Recolección", "12 h y 17 h"], { bg: "#e7efd0", age: 0.3 })],
    [-0.33, -0.02, 0.13, 0.13, leaflet("Llaves", ["encontradas", "aquí"], { hand: true, bg: "#cfe6ee" })], [0.32, 0.06, 0.15, 0.2, leaflet("Yoga en\nla playa", ["Sáb. 7:00", "Gratis"], { bg: "#e6efd8", band: "#4f8f78" })], [-0.62, -0.06, 0.12, 0.09, leaflet("Vendo mesa", ["$400"], { hand: true, age: 0.5 })], [0.61, -0.36, 0.14, 0.2, leaflet("Kermés", ["2 de febrero", "Plaza"], { bg: "#f3c9a8", age: 0.6 })],
  ]);
}
/** The counter: a frame of oak with pink glazed tiles set back in it, a foot rail of brass; its top of oak with dark linoleum let in to write on, worn pale at the edge. */
function* counter(R: Parameters<RoomSpec["build"]>[0], lab: [number, number, number, number]): Generator<void, void> {
  const { k } = R, cz = -3.4, W = 7, D = 1.1, F = cz + D / 2, T = 1.08, B0 = cz - D / 2, wood = mul(OAK, 0.92); k.box("oak", 0, 0.1, cz - 0.05, W - 0.14, T - 0.145, D - 0.24, { tint: mul(OAK, 0.8), lm: 7, skip: "tb" }); k.box("rubber", 0, 0, cz - 0.04, W - 0.14, 0.1, D - 0.2, { tint: [0.03, 0.028, 0.026], lm: 4, skip: "bt" });
  yield; k.box("oak", 0, T - 0.045, F + 0.005, W + 0.12, 0.045, 0.13, { tint: OAK, lm: 22, bevel: 0.012, skip: "" }); k.box("oak", 0, T - 0.045, B0 + 0.02, W + 0.12, 0.045, 0.14, { tint: OAK, lm: 18, bevel: 0.008, skip: "" }); for (const s of [-1, 1]) k.box("oak", s * (W / 2 - 0.02), T - 0.045, cz + 0.015, 0.16, 0.045, D - 0.13, { tint: OAK, lm: 18, bevel: 0.006, skip: "", rot: true }); k.box("painted", 0, T - 0.04, cz + 0.015, W - 0.19, 0.0385, D - 0.125, { tint: LINO, lm: 20, skip: "bnsew" });
  // (rubbed pale where forearms and parcels lie)
  yield; worn(k, "oak", -W / 2 - 0.04, W / 2 + 0.04, T, F + 0.058, 0.118, OAK, { by: 0.55, seed: 3, lm: 22 }); worn(k, "oak", -W / 2 - 0.04, W / 2 + 0.04, T, B0 + 0.082, 0.12, OAK, { by: 0.35, seed: 8, lm: 16 });
  // (glazed tiles right round, one by one from the kiln in Dzityá; under the top a strip of the post's red and white, chipped)
  yield; k.box("azulejito", 0, 0.1, cz - 0.02, W - 0.05, T - 0.19, D - 0.12, { tint: TILE, lm: 18, skip: "tb" }); const strip = R.pic(1.75, 0.045, (g, a, b) => { g.fillStyle = "#f1e9da"; g.fillRect(0, 0, a, b); g.fillStyle = "#b8265c"; const m = 28; for (let i = 0; i < m; i++) { g.beginPath(); g.moveTo((i * a) / m, b); g.lineTo(((i + 0.5) * a) / m, b); g.lineTo(((i + 0.78) * a) / m, 0); g.lineTo(((i + 0.28) * a) / m, 0); g.fill(); } const q = rng(3); for (let i = 0; i < 60; i++) { g.fillStyle = i % 3 ? "rgba(90,70,50,.18)" : "#a88a62"; g.fillRect(q() * a, q() > 0.5 ? 0 : b * 0.7, 2 + q() * 9, b * (0.1 + q() * 0.25)); } }, 480, "strip");
  yield; k.box("oak", 0, T - 0.092, cz - 0.012, W + 0.02, 0.048, D - 0.035, { tint: wood, lm: 6, skip: "tb" }); for (let i = 0; i < 4; i++) k.rect("pic", [-W / 2 + i * 1.75, T - 0.0905, F - 0.0285], [1.75, 0, 0], [0, 0.0445, 0], { pic: strip, lm: 10, noCast: true });
  // two small plates that say what each end is for, hung from the ceiling
  yield; for (const [x, t] of [[-2.25, "Envíos · Timbres"], [2.25, "Entrega de paquetes"]] as [number, string][]) { sheetSign(R, x, 2.38, 1.42, 0.215, t, PK, "#ffffff", { z: -2.98, font: SANS, px: 520, size: 0.58 }); k.box("lacquer", x, 2.2725, -2.986, 1.42, 0.215, 0.012, { tint: PINK, lm: 4, skip: "s" }); for (const s of [-0.6, 0.6]) k.tube("steel", [[x + s, 2.48, -2.978], [x + s, R.h, -2.978]], 0.003, 5, { tint: IRON, lm: 1 }); }
  yield; const start = k.pieces.length;
  yield; register(R, -1.3, T, -3.55, P + 0.08, { lines: ["Correos", "2 × Timbre|30", "1 × Sobre|8", "1 × Certificado|45"] }); receipts(R, -0.92, T, -3.7, P - 0.15); cardReader(k, -0.98, T, -3.12, 0.2);
  yield; sale(R, start, -1.3, T - 0.0015, -3.55, "PC 318", "$ 83.00", "Correos", 0.08);
  yield; codeStand(R, 0.62, T, -3.0, -0.12, "Rastree"); handCard(R, -0.56, T, -2.98, "El correo sale\na las 17 h", { w: 0.15, rot: 0.14 }); radio(k, -3.25, T, -3.72, P + 0.4, hex("#7a8f86")); tapeGun(k, 1.68, T, -3.62, 0.5); cable(k, [2.62, T + 0.02, -3.43], [2.9, T - 0.3, -3.96], 0.05); monitor(k, 1.3, T, -3.55, P + 0.25, { w: 0.44, up: 0.1 }); letterPile(k, -2.62, T, -3.05, 0.26, 4, 7); sent(R, "wrapped", -1.96, T, -3.14, 0.34, 0.2, 0.26, 0.24, 1, lab); sent(R, "mailer", -1.98, T + 0.202, -3.15, 0.24, 0.035, 0.18, 0.5, 5, lab);
  // rubber stamps on their pads, a tray with forms, the sheet of stamps somebody is choosing from
  yield; for (const [x, z, a, c] of [[0.92, -3.1, 0.1, PINK], [1.06, -3.14, -0.25, hex("#7a2f22")]] as [number, number, number, RGB][]) k.at(x, T, z, a, () => { k.box("lacquer", 0, 0, 0, 0.11, 0.022, 0.08, { tint: IRON, lm: 3, bevel: 0.006 }); k.box("oak", 0, 0.022, 0, 0.05, 0.03, 0.05, { tint: OAK, lm: 2, bevel: 0.004 }); k.lathe("lacquer", 0, 0.052, 0, [[0.011, 0], [0.01, 0.03], [0.02, 0.05], [0.021, 0.07], [0, 0.08]], 14, { tint: c, lm: 2 }); });
  yield; const F6 = R.pic(0.21, 0.297, form("Declaración de aduana", 6, { band: PK }), 420, "formDeclaración de aduana"); papers(k, 0.4, T, -3.5, P + 0.18, 4, { pic: F6, seed: 5 }); papers(k, 0.16, T, -3.06, 0.32, 1, { pic: F6, seed: 8 });
  yield; putAway(k, () => { k.tube("lacquer", [[0.24, T + 0.0075, -3.0], [0.34, T + 0.0075, -3.09]], 0.0042, 7, { tint: DEEPB, lm: 1 }); });
  yield; outgoing(R, T - 0.0015); trays(k, -2.28, T, -3.62, P + 0.05, 2, BRONZE); papers(k, -2.28, T + 0.088, -3.62, P + 0.1, 5, { pic: F6 }); deskThings(k, 0.72, T, -3.78, P, ["pens", "stapler"], DEEPB);
  yield; papers(k, -1.55, T, -3.0, -0.2, 2, { w: 0.2, h: 0.15, seed: 3, pic: R.pic(0.2, 0.15, (g, a, b) => { g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, a, b); const Q = [card, coast, card2]; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { if (j === 0 && i > 2) { g.fillStyle = "#e9e2d0"; g.fillRect(a * (0.045 + i * 0.185), b * (0.06 + j * 0.305), a * 0.16, b * 0.27); continue; } g.save(); g.translate(a * (0.045 + i * 0.185), b * (0.06 + j * 0.305)); g.beginPath(); g.rect(0, 0, a * 0.16, b * 0.27); g.clip(); Q[(i + j) % 3](g, a * 0.16, b * 0.27); g.restore(); } }, 700, "sheetlet") });
  // the scales, with somebody's box on them
  yield; k.box("lacquer", 2.2, T, -3.3, 0.5, 0.06, 0.42, { tint: [0.78, 0.78, 0.76], lm: 7, bevel: 0.012 }); k.box("brushed", 2.2, T + 0.06, -3.3, 0.46, 0.014, 0.38, { tint: [0.7, 0.7, 0.7], lm: 8, bevel: 0.005 }); sent(R, "box", 2.2, T + 0.074, -3.3, 0.38, 0.25, 0.29, 0.08, 7, lab); board(k, "lacquer", [[2.62, T, -3.42], [2.62, T + 0.24, -3.42]], [1, 0, 0], 0.04, 0.02, { tint: [0.6, 0.6, 0.6], lm: 2 }); k.box("lacquer", 2.62, T + 0.22, -3.41, 0.24, 0.1, 0.03, { tint: IRON, lm: 4, bevel: 0.006, skip: "" }); for (const s of [1, -1]) k.rect("pic-lit", [2.62 - s * 0.1, T + 0.235, -3.41 + s * 0.0156], [s * 0.2, 0, 0], [0, 0.07, 0], { pic: R.pic(0.2, 0.07, (g, a, b) => { g.fillStyle = "#101512"; g.fillRect(0, 0, a, b); g.fillStyle = "#c6f56a"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "2.400 kg", a / 2, b * 0.54, a * 0.86, b * 0.7, "monospace", "700"); }, 700, "kilo"), lm: 0.4, noCast: true });
  // postcards in a turning stand
  yield; k.lathe("steel", 3.15, T, -3.2, [[0.09, 0], [0.09, 0.01], [0.012, 0.02], [0.009, 0.5], [0.014, 0.51], [0, 0.52]], 18, { tint: IRON, lm: 3 }); const V = [card, coast, card2].map((q, i) => R.pic(0.15, 0.105, q, 640, "pc" + i)); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.at(3.15, T + 0.08 + j * 0.145, -3.2, (i * P) / 2 + 0.4, () => { k.grid("pic", [[[-0.075, 0, 0.066], [0.075, 0, 0.066]], [[-0.075, 0.104, 0.05], [0.075, 0.104, 0.05]]], { pic: V[(i + j) % 3], lm: 6 }); k.grid("linen", [[[0.075, 0, 0.065], [-0.075, 0, 0.065]], [[0.075, 0.104, 0.049], [-0.075, 0.104, 0.049]]], { tint: WHITE, lm: 3 }); k.box("steel", 0, -0.004, 0.062, 0.15, 0.004, 0.012, { tint: IRON, lm: 1, skip: "" }); });
  yield; pot(k, -3.2, -3.1, 0.075, 0.12, STONE, { y: T }); aloe(k, -3.2, T + 0.11, -3.1, 0.2, 7); putAway(k, () => cup(k, -0.62, T, -3.62, WHITE, { fill: [0.05, 0.022, 0.01], turn: 2 }));
  yield; coffee(R, -0.62, T - 0.0015, -3.62, 2.74, WHITE, true);
  yield; soft(k, "lacquer", -0.3, T, -3.72, 0.14, 0.07, 0.07, { tint: PINK, lm: 4, e: 0.5 });
}
/** A bag of canvas for the post on its frame with wheels, letters up to its rim, a word on it. */
function mailbag(R: Parameters<RoomSpec["build"]>[0], x: number, z: number, rot: number, word: string, ink: string) { const { k } = R, S = { tint: [0.55, 0.57, 0.56] as RGB, lm: 3 }, w = 0.62, d = 0.48, h = 0.86, C: RGB = hex("#cfc3a4"); k.at(x, 0, z, rot, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) { k.tube("steel", [[a * w / 2, 0.06, b * d / 2], [a * w / 2, h, b * d / 2]], 0.012, 7, S); soft(k, "rubber", a * w / 2, 0, b * d / 2, 0.035, 0.07, 0.07, { tint: [0.04, 0.04, 0.04], lm: 1, e: 1, seg: 9, rows: 6 }); } for (const y of [0.1, h]) { for (const b of [-1, 1]) k.tube("steel", [[-w / 2, y, b * d / 2], [w / 2, y, b * d / 2]], 0.011, 7, S); for (const a of [-1, 1]) k.tube("steel", [[a * w / 2, y, -d / 2], [a * w / 2, y, d / 2]], 0.011, 7, S); }
  const e = (a: number, n: number) => Math.sign(a) * Math.abs(a) ** n, ring = (s: number, y: number, bump: number): V3[] => Array.from({ length: 29 }, (_, i) => { const t = -(i / 28) * P * 2, q = 1 + bump * Math.sin(i * 1.9) + bump * 0.6 * Math.sin(i * 3.7 + y * 9); return [e(Math.cos(t), 0.4) * (w / 2) * s * q, y, e(Math.sin(t), 0.4) * (d / 2) * s * q]; }); k.grid("weave", [ring(0.6, 0.14, 0.02), ring(0.86, 0.16, 0.03), ring(0.95, 0.32, 0.035), ring(0.92, 0.55, 0.03), ring(0.95, 0.78, 0.015), ring(1.03, h + 0.01, 0)], { tint: C, lm: 9 }); k.grid("weave", [ring(1.1, h - 0.12, 0.014), ring(1.095, h + 0.002, 0.004), ring(1.05, h + 0.016, 0), ring(0.985, h + 0.016, 0)], { tint: mul(C, 1.06), lm: 8 }); k.grid("weave", [ring(0.98, h + 0.008, 0), ring(0.93, h - 0.2, 0.01)], { tint: mul(C, 0.8), lm: 5 });
  const r = rng(word.length * 7), T: RGB[] = [[0.9, 0.88, 0.82], [0.86, 0.78, 0.6], [0.8, 0.86, 0.9], [0.62, 0.44, 0.27], [0.92, 0.86, 0.84]]; k.poly("painted", [0, h - 0.17, 0], [1, 0, 0], [0, 0, -1], ring(0.93, 0, 0).slice(0, 28).map(([a, , b]): [number, number] => [a, -b]).reverse(), [], { tint: [0.5, 0.46, 0.38], lm: 4 }); for (let i = 0; i < 26; i++) { const X = (r() - 0.5) * w * 0.44, Z = (r() - 0.5) * d * 0.3, y = h - 0.16 + i * 0.0052, a = r() * 3, n = r() * 0.5 - 0.25; k.at(X, y, Z, a, () => { const W = 0.07 + r() * 0.035, D = 0.045 + r() * 0.035, c = T[Math.floor(r() * 5)]; k.grid("linen", [[[-W, 0, D], [W, n * W, D]], [[-W, 0.004, -D], [W, n * W + 0.004, -D]]], { tint: c, lm: 5 }); }); }
  k.rect("pic", [-0.17, 0.42, d / 2 + 0.022], [0.34, 0, 0], [0, 0.13, 0], { lm: 9, noCast: true, pic: R.pic(0.34, 0.13, (g, a, b) => { g.clearRect(0, 0, a, b); g.fillStyle = "#cfc3a4"; g.fillRect(0, 0, a, b); g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, word, a / 2, b * 0.55, a * 0.9, b * 0.78, SANS, "900"); }, 420, "bag" + word) }); }); }
/** The postman's bags over the back wheel (the bicycle stands along x at x, z), letters looking out. */
function saddlebags(k: Parameters<typeof table>[0], x: number, z: number) { k.at(x, 0, z, -P / 2, () => { for (const s of [-1, 1]) k.at(-0.5, 0.42, s * 0.13, s > 0 ? 0 : P, () => { soft(k, "leather", 0, 0, 0, 0.36, 0.3, 0.13, { tint: hex("#7a4a2a"), lm: 7, e: 0.3, ev: 0.35, seg: 18, rows: 7 }); k.grid("leather", [[0.31, -0.03], [0.32, 0.05], [0.24, 0.078], [0.12, 0.08]].map(([y, q]) => [-0.18, 0, 0.18].map((X): V3 => [X, y, q])).reverse(), { tint: hex("#8a5632"), lm: 6 }); for (const X of [-0.1, 0.1]) k.box("brass", X, 0.12, 0.081, 0.025, 0.03, 0.006, { tint: BRASS, lm: 1, skip: "n" }); }); }); }
/** The thing one tapes boxes with. */
function tapeGun(k: Parameters<typeof table>[0], x: number, y: number, z: number, rot: number) { k.at(x, y, z, rot, () => { k.tube("lacquer", [[-0.025, 0.055, 0], [0.025, 0.055, 0]], 0.052, 18, { tint: [0.7, 0.52, 0.3], lm: 3 }); for (const s of [-1, 1]) { k.box("lacquer", s * 0.03, 0.004, 0.04, 0.005, 0.1, 0.13, { tint: PINK, lm: 2, bevel: 0.002, skip: "" }); } board(k, "lacquer", [[0, 0.09, -0.03], [0, 0.07, -0.09], [0, 0.03, -0.13]], [1, 0, 0], 0.03, 0.022, { tint: PINK, lm: 3 }); k.box("steel", 0, 0.004, 0.11, 0.055, 0.03, 0.004, { tint: IRON, lm: 1, skip: "" }); }); }
/** The table where one packs: boxes, a roll of brown paper, tape and string; flat boxes stand under it. */
function packing(R: Parameters<RoomSpec["build"]>[0], X: number, Z: number, lab: [number, number, number, number], turn = 0) { const { k } = R, x = 0, z = 0; R.solids.push([X - 0.42, Z - 0.68, X + 0.42, Z + 0.68]); k.at(X, 0, Z, turn, () => { table(k, x, z, P / 2, 1.3, 0.76, OAK, { h: 0.9, legs: BRONZE, legMat: "steel" }); k.box("oak", x, 0.2, z, 0.66, 0.03, 1.18, { tint: OAK, lm: 8, bevel: 0.005, skip: "" }); for (let i = 0; i < 9; i++) k.box("plaster", x - 0.27 + i * 0.026, 0.23, z - 0.3, 0.012, 0.42 + (i % 3) * 0.05, 0.62, { tint: CARD[i % 4], lm: 3 }); for (let i = 0; i < 4; i++) k.lathe("plaster", x - 0.15 + (i % 2) * 0.13, 0.23, z + 0.42 + (i >> 1) * 0.12, [[0, 0], [0.045, 0], [0.045, 0.46 + i * 0.03], [0.02, 0.46 + i * 0.03], [0.02, 0.4]], 14, { tint: CARD[(i + 2) % 4], lm: 4 });
  // the open box: four walls and its flaps, paper inside
  k.at(x - 0.02, 0.9, z + 0.08, 0.12, () => { const a = 0.44, b = 0.34, h = 0.26, q = { tint: CARD[2], lm: 7 }; k.box("plaster", 0, 0, 0, a, 0.006, b, q); for (const s of [-1, 1]) { k.box("plaster", s * (a / 2 - 0.002), 0, 0, 0.004, h, b, { ...q, skip: "b" }); k.box("plaster", 0, 0, s * (b / 2 - 0.002), a, h, 0.004, { ...q, skip: "b" }); board(k, "plaster", [[s * (a / 2), h, 0], [s * (a / 2 + 0.09), h + 0.05, 0], [s * (a / 2 + 0.15), h + 0.035, 0]], [0, 0, 1], b, 0.004, q); board(k, "plaster", [[0, h, s * (b / 2)], [0, h + 0.03, s * (b / 2 + 0.1)], [0, h - 0.01, s * (b / 2 + 0.16)]], [1, 0, 0], a, 0.004, q); } soft(k, "linen", 0, 0.1, 0, a * 0.94, 0.15, b * 0.92, { tint: hex("#efe3cf"), lm: 7, e: 0.5, ev: 0.6, seg: 22, rows: 7, at: (p, u, v) => [p[0], p[1] + 0.014 * Math.sin(u * 31 + v * 17), p[2]] }); k.lathe("clay", 0.08, 0.17, 0.02, [[0, 0], [0.05, 0], [0.06, 0.07], [0.045, 0.11], [0.05, 0.13]], 14, { tint: hex("#2f6f79"), lm: 5 }); });
  k.at(x + 0.02, 0.9, z + 0.56, P + 0.05, () => { k.tube("plaster", [[-0.3, 0.05, 0], [0.3, 0.05, 0]], 0.05, 16, { tint: CARD[1], lm: 7 }); for (const s of [-1, 1]) { k.box("steel", s * 0.33, 0, 0, 0.02, 0.1, 0.09, { tint: IRON, lm: 2, skip: "" }); } k.grid("plaster", [[[-0.3, 0.004, 0.05], [0.3, 0.004, 0.05]], [[-0.3, 0.004, 0.2], [0.3, 0.004, 0.2]]].reverse() as V3[][], { tint: CARD[1], lm: 6 }); }); for (const [a, b, c] of [[0.3, -0.12, PINK], [-0.31, -0.2, [0.62, 0.46, 0.26]]] as [number, number, RGB][]) { k.lathe("lacquer", x + a, 0.9, z + b, [[0.028, 0], [0.05, 0], [0.05, 0.045], [0.028, 0.045], [0.028, 0]], 20, { tint: c, lm: 3 }); } sent(R, "wrapped", x + 0.24, 0.9, z - 0.38, 0.22, 0.14, 0.18, -0.2, 10, lab);
  // scissors, a marker, scraps of paper
  for (const s of [-1, 1]) { k.box("steel", x - 0.29 + s * 0.008, 0.9012, z - 0.42, 0.012, 0.003, 0.11, { tint: [0.7, 0.71, 0.72], lm: 1, skip: "" }); k.tube("lacquer", Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * P * 2; return [x - 0.29 + s * 0.02 + Math.cos(a) * 0.016, 0.905, z - 0.343 + Math.sin(a) * 0.024]; }), 0.0042, 6, { tint: DEEPB, lm: 1 }); } k.tube("lacquer", [[x + 0.3, 0.908, z + 0.34], [x + 0.27, 0.908, z + 0.46]], 0.0075, 8, { tint: [0.08, 0.08, 0.09], lm: 1 }); for (const [a, b, q] of [[-0.32, 0.1, 0.5], [0.32, 0.12, 1.4], [-0.31, 0.36, 2.2]]) k.at(x + a, 0.9012, z + b, q, () => k.grid("plaster", [[[-0.04, 0.0006, 0.02], [0.035, 0.004, 0.025]], [[-0.03, 0.005, -0.02], [0.045, 0.0008, -0.015]]], { tint: CARD[1], lm: 3 })); }); }
/** The letter box: pink with a green round top, on its foot. */
function buzon(R: Parameters<RoomSpec["build"]>[0], x: number, z: number, rot: number) { const { k } = R; k.at(x, 0, z, rot, () => { k.box("lacquer", 0, 0, 0, 0.44, 0.03, 0.4, { tint: IRON, lm: 4, bevel: 0.008 }); k.box("lacquer", 0, 0.03, 0, 0.16, 0.5, 0.16, { tint: IRON, lm: 5, bevel: 0.01 }); k.box("lacquer", 0, 0.52, 0, 0.56, 0.62, 0.48, { tint: PINK, lm: 11, bevel: 0.02, skip: "t" }); const n = 14, A = (r: number, z0: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = P - (i / n) * P; return [Math.cos(a) * r, 1.13 + Math.sin(a) * r * 0.62, z0]; }); k.grid("lacquer", [A(0.3, 0.262), A(0.3, -0.262)], { tint: GREEN, lm: 11 }); for (const s of [-1, 1]) { k.poly("lacquer", [0, 0, s * 0.262], [s, 0, 0], [0, 1, 0], A(0.3, 0).map(([a, b]): [number, number] => [a * s, b]).sort((a, b) => a[0] - b[0]).reverse(), [], { tint: GREEN, lm: 8 }); } k.box("lacquer", 0, 1.105, 0, 0.6, 0.03, 0.525, { tint: GREEN, lm: 7, bevel: 0.006, skip: "t" }); k.box("rubber", 0, 0.985, 0.243, 0.4, 0.045, 0.02, { tint: [0.02, 0.02, 0.02], lm: 3, skip: "n" }); k.box("lacquer", 0, 1.03, 0.262, 0.44, 0.014, 0.05, { tint: mul(PINK, 0.8), lm: 3, bevel: 0.005, skip: "" }); k.rect("pic", [-0.2, 0.64, 0.2415], [0.4, 0, 0], [0, 0.26, 0], { pic: R.pic(0.4, 0.26, (g, a, b) => { g.fillStyle = "#fbf6ea"; g.fillRect(0, 0, a, b); g.fillStyle = PK; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "BUZÓN", a / 2, b * 0.36, a * 0.8, b * 0.42, SANS, "900"); fit(g, "Recolección 12 h y 17 h", a / 2, b * 0.76, a * 0.82, b * 0.15, SANS, "700"); }, 480), lm: 8, noCast: true }); }); }
// ---------------------------------------------------------------------------------------------- its pictures
const label: Draw = (g, w, h) => { g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, w, h); g.fillStyle = PK; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = "#26262a"; for (let i = 0; i < 4; i++) g.fillRect(w * 0.06, h * (0.3 + i * 0.1), w * [0.5, 0.62, 0.42, 0.3][i], h * 0.045); const r = rng(8); for (let x = w * 0.08; x < w * 0.9; ) { const a = w * (0.008 + r() * 0.02); g.fillRect(x, h * 0.74, a, h * 0.2); x += a + w * (0.008 + r() * 0.016); } };
const envelope: Draw = (g, w, h) => { g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, w, h); const n = 22; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? PK : GR; for (const y of [0, h * 0.93]) g.fillRect((w * i) / n, y, (w / n) * 0.6, h * 0.07); } g.strokeStyle = "rgba(60,60,70,.55)"; g.lineWidth = Math.max(1, h * 0.012); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(w * 0.4, h * (0.5 + i * 0.13)); g.lineTo(w * 0.85, h * (0.5 + i * 0.13)); g.stroke(); } g.fillStyle = "#d58a2a"; g.fillRect(w * 0.82, h * 0.14, w * 0.11, h * 0.25); };
const stamps: Draw = (g, w, h) => { g.fillStyle = "#481127"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff4df"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "¿Cuántos timbres?", w / 2, h * 0.14, w * 0.84, h * 0.12, SANS, "800"); [card, coast, card2].forEach((q, i) => { g.save(); g.translate(w * (0.09 + i * 0.29), h * 0.28); g.fillStyle = "#fff"; g.fillRect(0, 0, w * 0.24, h * 0.32); g.save(); g.translate(w * 0.015, h * 0.02); g.beginPath(); g.rect(0, 0, w * 0.21, h * 0.24); g.clip(); q(g, w * 0.21, h * 0.24); g.restore(); g.fillStyle = "#333"; fit(g, "$15", w * 0.12, h * 0.29, w * 0.2, h * 0.05, SANS, "800"); g.restore(); }); for (const [i, t] of ["1", "2", "5", "10"].entries()) { g.fillStyle = i === 1 ? PK : "#e7ddcb"; g.beginPath(); g.roundRect(w * (0.09 + i * 0.212), h * 0.7, w * 0.18, h * 0.2, h * 0.04); g.fill(); g.fillStyle = i === 1 ? "#fff" : "#4a4038"; fit(g, t, w * (0.18 + i * 0.212), h * 0.81, w * 0.14, h * 0.13, SANS, "800"); } };
/** The poster with stamps, and the one with a postcard: the game's own words. */
const stampSheet: Draw = (g, w, h) => { g.fillStyle = PK; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, sign("STAMPS"), w / 2, h * 0.1, w * 0.8, h * 0.1, SANS, "900"); fit(g, sign("sold here"), w / 2, h * 0.18, w * 0.6, h * 0.05, SANS, "700"); const Q = [card, coast, card2]; for (let i = 0; i < 6; i++) { const x = w * (0.1 + (i % 3) * 0.275), y = h * (0.25 + Math.floor(i / 3) * 0.31), a = w * 0.25, b = h * 0.27; g.fillStyle = "#fffaf0"; g.fillRect(x, y, a, b); g.fillStyle = PK; for (let j = 0; j < 9; j++) for (const [X, Y] of [[x + (a * (j + 0.5)) / 9, y], [x + (a * (j + 0.5)) / 9, y + b], [x, y + (b * (j + 0.5)) / 9], [x + a, y + (b * (j + 0.5)) / 9]]) { g.beginPath(); g.arc(X, Y, a * 0.03, 0, 7); g.fill(); } g.save(); g.translate(x + a * 0.1, y + b * 0.09); g.beginPath(); g.rect(0, 0, a * 0.8, b * 0.64); g.clip(); Q[i % 3](g, a * 0.8, b * 0.64); g.restore(); g.fillStyle = "#3a3028"; fit(g, sign("USA"), x + a * 0.36, y + b * 0.85, a * 0.5, b * 0.11, SANS, "800"); fit(g, "$15", x + a * 0.8, y + b * 0.85, a * 0.24, b * 0.11, SANS, "800"); } g.fillStyle = "#e6f0b8"; fit(g, sign("Forever"), w / 2, h * 0.93, w * 0.8, h * 0.06, SANS, "800"); };
const postcard: Draw = (g, w, h) => { g.fillStyle = "#fdf5e4"; g.fillRect(0, 0, w, h); g.save(); g.translate(w * 0.08, h * 0.06); g.beginPath(); g.rect(0, 0, w * 0.84, h * 0.56); g.clip(); card(g, w * 0.84, h * 0.56); g.restore(); g.fillStyle = PK; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, sign("Send a"), w / 2, h * 0.73, w * 0.8, h * 0.11, SERIF, "700"); fit(g, sign("postcard!"), w / 2, h * 0.86, w * 0.8, h * 0.13, SERIF, "700"); };
/** Where the mail goes: the land as dots (from Natural Earth, public domain), lines from here to the countries people send to. */
const LAND = "000ba781ff0000084fff8c00|7f7bda60fe001e02fffffffc|3ffffc39f0407effbfffffff|7ffffa30c000effffffffffe|fbfff0604001ebffffffff30|007ff8780008cffffffff040|003ffefc0014bfffffffe0c0|001ffffe0007fffffffff000|000ffff20007fffffffff000|000ffff80007bdefffffe800|000fffe0001e586fffff8000|000fff80001c17e7fffc8000|0007ff80000380fffffe9000|0003ff00001f81fffffe4000|0003f900001fffeffffe0000|0000e180003ffeeffffe0000|00006000007ffefcfffc0000|00006400007fff7c3de00000|00003c00007fff7830e00000|00000600007fffa030700000|00000200007fffd030300000|000001f8003ffff000010000|0000007e001dffe000440000|000000ff0000ffc0008c0000|000000ff8000ff80004e0000|000000ffe0007f8000263800|000000fff0007f8000000c80|000000fff0007f8000020240|0000007fe0007f8000006800|0000003fe0007fb00000e800|0000001fe0007f200001fc00|0000001fe0003e200007fe00|0000001f80003e200007fe00|0000003f80003e000007ff00|0000003f00001c000007ff00|0000003e0000100000041e00|0000003c0000000000000e04|000000380000000000000000".split("|");
const world: Draw = (g, w, h) => {
  g.fillStyle = "#a3c2c6"; g.fillRect(0, 0, w, h); const mx = w * 0.05, my = h * 0.16, s = Math.min((w * 0.9) / 96, (h * 0.8) / LAND.length), at = (lon: number, lat: number): [number, number] => { const L = lon < -168 ? lon + 360 : lon; return [mx + ((L + 168) / 352) * 96 * s, my + ((74 - lat) / 128) * 42 * s]; };
  LAND.forEach((row, j) => { [...row].forEach((c, q) => { const v = parseInt(c, 16); for (let b = 0; b < 4; b++) if (v & (8 >> b)) { const i = q * 4 + b; g.fillStyle = (i * 7 + j * 3) % 5 ? "#e9ddba" : "#d9c793"; g.beginPath(); g.arc(mx + (i + 0.5) * s, my + (j + 0.5) * s, s * 0.39, 0, 7); g.fill(); } }); });
  const [hx, hy] = at(-87.4, 20.4); g.lineCap = "round"; for (const [t, lon, lat, dx, dy, lift] of [["Estados Unidos", -98, 39, 0, -0.03, 0.05], ["Canadá", -106, 56, 0, -0.035, 0.1], ["Irlanda", -8, 53.3, -0.045, -0.02, 0.2], ["Inglaterra", -1, 52, 0.05, -0.05, 0.2], ["Alemania", 10, 51, 0.055, 0.012, 0.17], ["España", -4, 40, -0.02, 0.045, 0.1], ["Argentina", -64, -34, 0.055, 0.03, -0.08], ["Australia", 134, -25, 0, 0.05, 0.16], ["Nueva Zelanda", 172, -41, -0.02, 0.032, 0.1]] as [string, number, number, number, number, number][]) { const [x, y] = at(lon, lat), cx = (x + hx) / 2, cy = Math.min(y, hy) - h * lift; g.strokeStyle = PK; g.lineWidth = h * 0.008; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(cx, lift < 0 ? (y + hy) / 2 : cy, x, y); g.stroke(); g.fillStyle = PK; g.beginPath(); g.arc(x, y, h * 0.012, 0, 7); g.fill(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${h * 0.034}px ${SANS}`; g.lineWidth = h * 0.012; g.strokeStyle = "#a3c2c6"; g.strokeText(t, x + w * dx, y + h * dy); g.fillStyle = "#4a3a34"; g.fillText(t, x + w * dx, y + h * dy); } g.fillStyle = PK; g.beginPath(); g.arc(hx, hy, h * 0.024, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(hx, hy, h * 0.01, 0, 7); g.fill(); g.textAlign = "right"; g.font = `900 ${h * 0.036}px ${SANS}`; g.strokeStyle = "#a3c2c6"; g.lineWidth = h * 0.012; g.strokeText("Puerto Colibrí", hx - w * 0.012, hy + h * 0.045); g.fillStyle = PK; g.fillText("Puerto Colibrí", hx - w * 0.012, hy + h * 0.045);
  g.textAlign = "left"; fit(g, "Del Caribe al mundo", w * 0.05, h * 0.085, w * 0.5, h * 0.085, SERIF, "700");
  // (folded once, hung in the sun since)
  for (const f of [0.25, 0.5, 0.75]) { const q = g.createLinearGradient(w * f - w * 0.006, 0, w * f + w * 0.006, 0); q.addColorStop(0, "rgba(60,50,30,0)"); q.addColorStop(0.45, "rgba(60,50,30,.22)"); q.addColorStop(0.55, "rgba(255,250,235,.4)"); q.addColorStop(1, "rgba(255,250,235,0)"); g.fillStyle = q; g.fillRect(w * f - w * 0.006, 0, w * 0.012, h); } const q = g.createLinearGradient(0, h * 0.496, 0, h * 0.506); q.addColorStop(0, "rgba(60,50,30,0)"); q.addColorStop(0.5, "rgba(60,50,30,.24)"); q.addColorStop(1, "rgba(255,250,235,.3)"); g.fillStyle = q; g.fillRect(0, h * 0.496, w, h * 0.01); const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, "rgba(246,226,176,.26)"); v.addColorStop(1, "rgba(246,226,176,.06)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
};
/** The wire cart the parcels of the day come in on: a basket of thick wire on four wheels, 0.95 by 0.62, a canvas cloth hung over one side; `load` in its own frame, the basket's floor at 0.3. */
function wireCart(R: Parameters<RoomSpec["build"]>[0], x: number, z: number, rot: number, load: () => void) { const { k } = R, W = 0.95, D = 0.62, y0 = 0.28, y1 = 0.86, S = { tint: [0.2, 0.19, 0.175] as RGB, lm: 2 }, r = rng(12); k.at(x, 0, z, rot, () => {
  const wire = (a: V3, b: V3, t = 0.0042) => k.tube("steel", [a, b], t, 5, S), g = (v: number) => 1 + ((v - y0) / (y1 - y0)) * 0.09, U = Array.from({ length: 11 }, (_, i) => -W / 2 + (W * i) / 10), V = Array.from({ length: 8 }, (_, i) => -D / 2 + (D * i) / 7);
  for (const s of [-1, 1]) { for (const u of U) wire([u, y0, (s * D) / 2], [u * g(y1), y1, (s * D * g(y1)) / 2]); for (const v of V) wire([(s * W) / 2, y0, v], [(s * W * g(y1)) / 2, y1, v * g(y1)]); } for (const u of U) wire([u, y0, -D / 2], [u, y0, D / 2]);
  for (const [i, y] of [y0, 0.42, 0.56, 0.7, y1].entries()) { const q = g(y), t = i === 4 ? 0.0095 : i ? 0.0042 : 0.007, a = (W * q) / 2, b = (D * q) / 2; for (const s of [-1, 1]) { wire([-a, y, s * b], [a, y, s * b], t); wire([s * a, y, -b], [s * a, y, b], t); } }
  k.box("steel", 0, 0.17, 0, W - 0.06, 0.03, D - 0.08, { ...S, lm: 3, bevel: 0.004, skip: "" }); for (const a of [-1, 1]) for (const b of [-1, 1]) { const X = a * (W / 2 - 0.09), Z = b * (D / 2 - 0.08); k.tube("steel", [[X, 0.19, Z], [X, y0, Z]], 0.012, 7, S); k.lathe("steel", X, 0.12, Z, [[0.03, 0], [0.032, 0.05]], 12, S); for (const q of [-1, 1]) k.box("steel", X + q * 0.024, 0.05, Z + 0.02, 0.005, 0.09, 0.045, { ...S, lm: 1, skip: "" }); k.grid("rubber", [-0.019, -0.016, 0.016, 0.019].map((e, j) => Array.from({ length: 17 }, (_, i): V3 => { const t = (i / 16) * P * 2, R1 = j % 3 ? 0.066 : 0.055; return [X + e, 0.066 + Math.sin(t) * R1, Z + 0.03 + Math.cos(t) * R1]; })), { tint: [0.035, 0.034, 0.033], lm: 3 }); for (const q of [-1, 1]) k.poly("lacquer", [X + q * 0.0192, 0.066, Z + 0.03], [0, 0, -q], [0, 1, 0], Array.from({ length: 14 }, (_, i): [number, number] => [Math.cos((i / 14) * P * 2) * 0.056, Math.sin((i / 14) * P * 2) * 0.056]), [], { tint: [0.32, 0.31, 0.29], lm: 1 }); }
  // (canvas over the rim, long folds, its hem not straight)
  const b = (D * g(y1)) / 2, cols = 26, X = (i: number) => -0.44 + (0.62 * i) / cols, hem = Array.from({ length: cols + 1 }, () => r() * 0.02), S2: [number, number][] = [[0.52, b - 0.09], [0.72, b - 0.05], [y1 - 0.01, b - 0.022], [y1 + 0.014, b], [y1 - 0.02, b + 0.026], [0.68, b + 0.022], [0.5, b + 0.014], [0.36, b + 0.018]]; for (const f of [false, true]) k.grid("painted", S2.map(([y, zz], j) => Array.from({ length: cols + 1 }, (_, i): V3 => { const n = Math.max(0, (j - 3) / 4), w = (0.011 * Math.sin(i * 1.05 + j * 0.25) + 0.006 * Math.sin(i * 2.3 + 1)) * n; return [X(i) + 0.01 * Math.sin(j + i * 0.3) * n, y + (j === 7 ? hem[i] - 0.03 * Math.sin(i * 0.24) : 0), zz + w + (f ? (j > 3 ? -0.003 : 0.003) : 0)]; })), { tint: hex("#ddd2bb"), lm: 9, flip: !f });
  k.box("plaster", 0, y0 + 0.006, 0, W - 0.03, 0.2, D - 0.03, { tint: CARD[3], lm: 6, skip: "b" }); load(); }); }

/** A parcel wrapped by hand and the letter Gloria has just cancelled. */
function outgoing(R: RoomSet, T: number) {
  const { k } = R, top = topOf(k, 0, T, -3.39), twine = hex("#e3cd95");
  screenBack(R, 1.3, T, -3.55, P + 0.25, 0.44, 0.1);
  const postmark = (g: CanvasRenderingContext2D, x: number, y: number) => {
    g.save(); g.translate(x, y); g.rotate(-0.15); g.globalAlpha = 0.76;
    g.strokeStyle = g.fillStyle = "#293643"; g.lineWidth = 2;
    for (const r of [25, 33]) { g.beginPath(); g.arc(0, 0, r, 0.1, 6.24); g.stroke(); }
    g.textAlign = "center"; g.font = "bold 9px sans-serif"; g.fillText("CORREOS", 0, -6);
    g.font = "bold 12px monospace"; g.fillText("23 NOV", 0, 10);
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      for (let j = 0; j < 56; j++) g.lineTo(j + 36, 7 * i - 11 + 3 * Math.sin(j * 0.23));
      g.stroke();
    }
    g.restore();
  };
  lay(k, top, () => {
    k.at(-0.397, T, -3.38, -0.105, () => {
      const w = 0.336, d = 0.238, h = 0.123;
      shade(k, 0, 0, 0, w, d, 0, 0.67, 0.028);
      k.box("paper", 0, 0, 0, w, h, d, { tint: hex("#b28554"), bevel: 0.004 });
      // Two triangular folds meet under the seam on the near end.
      const kraft = R.pic(0.328, 0.115, (g, a, b) => {
        const f = rng(319);
        g.scale(a / 656, b / 230);
        const fold = g.createLinearGradient(0, 0, 0, 230);
        for (const [stop, c] of [[0, "#e1b076"], [0.415, "#a06539"], [0.45, "#73421c"], [0.457, "#efc184"], [0.49, "#bf8b58"], [0.97, "#ad7a4e"], [1, "#8d5f30"]] as const) fold.addColorStop(stop, c);
        g.fillStyle = fold; g.fillRect(0, 0, 656, 230);
        for (const x of [0, 656]) {
          g.save(); g.translate(x, 0); if (x) g.scale(-1, 1);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(140, 105); g.lineTo(0, 230); g.closePath();
          g.fillStyle = "#995f33"; g.fill(); g.strokeStyle = "#674119"; g.lineWidth = 2; g.stroke();
          g.translate(0, 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(136, 101);
          g.strokeStyle = "#f4c98d"; g.stroke(); g.restore();
        }
        for (let j = 0; j < 6200; j++) {
          g.fillStyle = f() < 0.5 ? "#61311835" : "#ffd79c5a";
          g.fillRect(f() * 656, f() * 230, 0.6 + f() * 3, 0.7 + f());
        }
        for (let j = 0; j < 22; j++) {
          const x = f() * 656, y = f() * 230;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9, y + 6); g.lineTo(x + 37, y + 10);
          g.strokeStyle = "#5b2f1826"; g.stroke(); g.translate(0, 1.5); g.strokeStyle = "#ffdc9a41"; g.stroke(); g.translate(0, -1.5);
        }
      }, 1580);
      k.rect("pic", [-0.164, 0.004, 0.1195], [0.328, 0, 0], [0, 0.115, 0], { pic: kraft });
      k.rect("lacquer", [-0.026, 0.025, 0.1204], [0.052, 0, 0], [0, 0.094, 0], { tint: hex("#c49b62") });
      const send = R.pic(0.081, 0.049, (g, a, b) => {
        g.fillStyle = "#ece0bf"; g.fillRect(0, 0, a, b); g.fillStyle = "#494235";
        g.font = "bold 17px sans-serif"; g.fillText("PC  318", 11, 24);
        code(g, 9, 33, a - 18, b * 0.45);
      }, 1430);
      k.rect("pic", [-0.148, 0.033, 0.1204], [0.081, 0, 0], [0, 0.049, 0], { pic: send });
      const waybill = R.pic(0.167, 0.104, (g, a, b) => {
        g.scale(a / 300, b / 180); g.fillStyle = "#f8edd2"; g.fillRect(0, 0, 300, 180);
        g.fillStyle = PK; g.fillRect(0, 0, 300, 35);
        g.fillStyle = "#fff"; g.font = "bold 24px sans-serif"; g.fillText("Correos", 10, 26);
        g.font = "bold 15px sans-serif"; g.fillText("CERTIFICADO", 180, 24);
        g.fillStyle = "#43382d"; g.font = "bold 27px sans-serif"; g.fillText("Mérida", 12, 72);
        g.font = "18px monospace"; g.fillText("YUC.  /  97000", 12, 95); code(g, 14, 110, 211, 38, 6);
        g.font = "bold 14px monospace"; g.fillText("PC  318   0618", 14, 166); postmark(g, 239, 95);
      }, 1710);
      postage(k, waybill, -0.037, h + 0.0004, -0.022, 0.167, 0.104);
      k.rect("pic", [0.083, 0.071, 0.1204], [0.07, 0, 0], [0, 0.04, 0], { pic: R.pic(0.07, 0.04, (g, a, b) => {
        g.fillStyle = "#a43729"; g.fillRect(0, 0, a, b); g.fillStyle = "white"; g.font = "bold 20px sans-serif"; g.fillText("FRÁGIL", 8, 39);
      }, 1520) });
      k.tube("linen", [[0.065, 0.001, 0.122], [0.065, 0.119, 0.122], [0.065, 0.125, 0.115], [0.065, 0.125, -0.115], [0.065, 0.119, -0.121], [0.065, 0.001, -0.121]], 0.002, 8, { tint: twine });
      k.tube("linen", [[-0.17, 0.001, 0.053], [-0.17, 0.12, 0.053], [-0.163, 0.125, 0.053], [0.058, 0.125, 0.053], [0.065, 0.1287, 0.053], [0.074, 0.125, 0.053], [0.163, 0.125, 0.053], [0.17, 0.12, 0.053], [0.17, 0.001, 0.053]], 0.002, 8, { tint: twine });
      for (const s of [-1, 1]) k.tube("linen", [[0.065, 0.129, 0.053], [0.085, 0.14, 0.053 + s * 0.016], [0.1, 0.14, 0.053 + s * 0.022], [0.104, 0.134, 0.053 + s * 0.014], [0.093, 0.131, 0.053 + s * 0.007], [0.064, 0.13, 0.053], [0.038, 0.126, 0.053 + s * 0.023], [0.03, 0.125, 0.053 + s * 0.025]], 0.0017, 8, { tint: twine });
    });
    k.at(-0.159, T, -3.076, -0.13, () => {
      shade(k, 0, 0, 0, 0.228, 0.123, 0, 0.39, 0.012);
      const air = R.pic(0.228, 0.123, (g, a, b) => {
        g.scale(a / 440, b / 235); g.fillStyle = "#fff5db"; g.fillRect(0, 0, 440, 235);
        for (let i = 0; i < 22; i++) {
          g.fillStyle = i % 2 ? "#c44f4f" : "#25536c";
          for (const y of [0, 226]) { g.beginPath(); g.moveTo(i * 20, y); g.lineTo(i * 20 + 14, y); g.lineTo(i * 20 + 8, y + 9); g.lineTo(i * 20 - 6, y + 9); g.fill(); }
        }
        g.fillStyle = "#2a465d"; g.font = "bold 16px sans-serif"; g.fillText("POR AVIÓN", 18, 38);
        g.font = "italic 25px serif"; g.fillText("Casa de la Cultura", 132, 133);
        g.fillText("Oaxaca, Oax.", 132, 169);
        g.save(); g.translate(353, 22); coast(g, 73, 62); g.restore(); postmark(g, 323, 68);
      }, 1920);
      k.box("paper", 0, 0, 0, 0.228, 0.002, 0.123, { tint: hex("#d1bea8") });
      // The stamp corner turns up a little.
      k.grid("pic", [0.0615, 0.034, -0.035, -0.0615].map(z => [-0.114, -0.088, 0.071, 0.094, 0.114].map((x): V3 => [
        x, 0.0024 + Math.max(0, x - z * 0.5 - 0.113) ** 2 * 4.7, z,
      ])), { pic: air });
    });
    biro(k, 0.365, T, -3.058, 1.17);
  });
}
