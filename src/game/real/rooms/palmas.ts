// Departamentos Las Palmas (apartments). On the left the landing of the first floor, which is Doña Lupita's garden as much as everybody's way: her
// door is 1C. On the right 1B, for rent: Don Ernesto has just had it painted and put in the kitchen; the sofa waits under a sheet, the contract and the
// keys lie on a painter's table (s81: a stove, a fridge and cupboards, but no furniture). White, eucalyptus green, a floor of patterned cement tiles.
import type { Spot } from "../folk";
import { print } from "./art";
import { hood } from "./eat";
import { BRASS, WOODS, basket, bench, caneChair, cup, framed, garrafon, glass, jarrito, minisplit, pot, sconce, socket } from "./furniture";
import { aloe, cactus, fern, fig, monstera, palm, snake, trailing, within } from "./greens";
import { rng } from "../kit";
import { radio } from "./house";
import { arcade, bicycle, cabinets, carton, catAsleep, cloth as sheet, draped, fridge, hob, louvred, paintTin, wallCabinets } from "./home";
import { bin, cable, camera, cloth, deskThings, fuseBox, handCard, pipe, spray, vent } from "./details";
import { SERIF, sign } from "./letters";
import { sink } from "./machines";
import { MORE } from "../materials";
import { form, lockers, papers, pens, sheetSign } from "./office";
import { ceiling, curtain, curtainRod, door, entrance, fan, leaf, pendant, strip, wall, windowIn } from "./parts";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec, type V3 } from "./set";
import { cover } from "./mostrador";
import { curves } from "./curves";
import { grime, grimeOn, stands } from "./grime";
import { board, rod, soft } from "./shapes";
import { trap, vase } from "./stay";

/** Cotton that was folded, sat on and thrown over things: sharp little creases that run into one another, light on the side towards the windows, dark behind; close by one sees the threads. (Its large folds are shapes.) */
const CREASED = (deep: string, stain: string) => `{ vec2 a = vec2(vW.x + vW.y * .72, vW.z + vW.y * .58); a += vec2(mn(a * 1.3), mn(a * 1.1 + 7.)) * .10; float h[3]; for (int i = 0; i < 3; i++) { vec2 p = a + (i == 1 ? vec2(.012, 0.) : i == 2 ? vec2(0., .012) : vec2(0.)); h[i] = 0.; for (int j = 0; j < 5; j++) { float t = float(j) * 1.13 + .35, f = 1. + .35 * float(j); vec2 d = vec2(cos(t), sin(t)), q = vec2(dot(p, d) * 1.5 * f, dot(p, vec2(-d.y, d.x)) * 6.5 * f) + float(j) * 5.3; float n = 1. - abs(2. * mn(q) - 1.); h[i] += pow(n, 5.) * smoothstep(.35, .8, mn(q * .43 + 3.)) / f; } }
  float s = (h[0] - h[1]) * .75 + (h[0] - h[2]) * .55; alb *= clamp(1. + s * ${deep}, .62, 1.22); alb *= .93 + .12 * mn(a * 1.7 + 4.); float w = max(fwidth(a.x), fwidth(a.y)), nr = 1. - smoothstep(.0006, .003, w); alb *= 1. + (sin(a.x * 2600.) * sin(a.y * 2600.)) * .07 * nr; ${stain} }`;
MORE.lona = { surf: "plain", special: "in", rough: 1.7, env: 0.16, more: { key: "lona:", alb: CREASED(".95", "alb = mix(alb, alb * vec3(.80, .72, .60), smoothstep(.55, .8, mn(a * 3.3 + 2.)) * .45);") } };
MORE.sabana = { surf: "plain", special: "in", rough: 1.6, env: 0.2, more: { key: "sabana:", alb: CREASED(".55", "") } };
const LIME = hex("#fbf8f1"), FRESH = hex("#faf6ec"), OAK: RGB = [0.72, 0.5, 0.3], EUCA = hex("#8aa58f"), DEEP = hex("#2f5c48"), STONE = hex("#ece5d6"), CLAY = hex("#b9694a"), SAND = hex("#d9c4a0"), COFFEE: RGB = [0.05, 0.022, 0.01];
const DAY: RGB = [1, 0.86, 0.68];
const AGED: RGB = [0.42, 0.26, 0.135], DADO = hex("#687f67"), WHITE: RGB = [1.08, 1.07, 1.03], CARD = hex("#a9804f");
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  // two more who are looking at 1B; a neighbour on her way out; the painter with a word for whoever comes
  at("sophie", 2.05, -5.55, P - 0.5, "hip", { top: "#d9a27a", bottom: "#efe6d6", hair: "#2b1d16" }, { calm: 0.7 }), at("gael", 4.3, -5.45, -P / 2 - 0.3, "talkA", { top: "#e6e2d4", bottom: "#4f6470", hair: "#3b2618" }, { calm: 0.7 }), at("ines", -7.7, 3.3, P / 2 + 0.5, "shift", { top: "#c9704c" }, { hold: "phone", calm: 0.6 }), at("rene", 7.75, 4.9, -P / 2 - 0.5, "hip", { top: "#dcd8cc", bottom: "#8a8578" }, { calm: 0.7 }),
];
/** The number of a door on a glazed tile. */
const tile = (t: string): Draw => (g, w, h) => { g.fillStyle = "#f6f1e4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1f4e7c"; g.lineWidth = h * 0.035; g.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88); g.fillStyle = "#1f4e7c"; for (const [x, y] of [[0.16, 0.16], [0.84, 0.16], [0.16, 0.84], [0.84, 0.84]]) { for (let i = 0; i < 4; i++) { g.save(); g.translate(w * x, h * y); g.rotate((i * P) / 2 + P / 4); g.beginPath(); g.ellipse(0, -h * 0.045, h * 0.018, h * 0.042, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = "#d9a441"; g.beginPath(); g.arc(w * x, h * y, h * 0.018, 0, 7); g.fill(); g.fillStyle = "#1f4e7c"; } g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 ${h * 0.52}px 'EB Garamond', Georgia, serif`; g.fillText(t, w / 2, h * 0.54); };
// A broad felt pen. The little skips in the ink follow the grain of the box.
const marker = (t: string): Draw => (g, w, h) => {
  const q = rng(t.length * 51), ink: Record<string, string> = {
    C: "M39 22 Q36 9 23 14 C9 18 -4 75 29 62 L37 55", o: "M22 35 C5 30 0 67 18 62 C33 60 34 31 16 34",
    c: "M26 39 Q20 25 9 40 C-1 57 9 71 27 55", i: "M13 34 L9 61 M15 20 L15 18",
    n: "M7 35 L5 62 C10 33 32 19 26 52 Q24 66 31 60", a: "M29 36 C12 26 -3 59 12 62 Q23 65 29 36 Q25 61 33 61",
    L: "M20 11 Q9 48 7 63 L39 59", b: "M20 10 Q7 53 7 62 C17 21 45 34 29 53 Q19 65 9 58",
    r: "M9 33 L7 62 Q12 34 27 34", s: "M29 36 C16 27 0 42 17 47 Q39 54 16 62 L5 59",
  };
  g.fillStyle = "#b88a5b"; g.fillRect(0, 0, w, h);
  g.save(); g.scale(w / 245, h / 86); g.translate(11, 6); g.rotate(-0.035);
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#2d271f";
  for (const c of t) {
    g.save(); g.rotate(q() * 0.13 - 0.06); g.lineWidth = 5.2 + q(); g.stroke(new Path2D(ink[c])); g.restore();
    g.translate(c === "i" ? 22 : c === c.toUpperCase() ? 44 : 34, q() * 4 - 1);
  }
  g.restore(); g.fillStyle = "#c59c6d55";
  for (let i = 0; i < 140; i++) g.fillRect(q() * w, q() * h, 1, 1 + q() * 5);
};

export const apartments: RoomSpec = {
  id: "apartments", face: "n", h: 3.6, views: { front: 30, left: 24, back: 45, right: 45 }, park: { back: 7, left: 7, right: 12 }, people, day: 13, exposure: 5.9, outside: 2.5, deep: -0.35, polish: 0.24,
  palettes: { pasta: [hex("#75897c"), hex("#b8765a"), hex("#c2b08f"), hex("#ccc3b1")], pastaflor: [hex("#3d6455"), hex("#c9a873"), hex("#8aa58f"), hex("#ede4d0")] },
  *build(R) {
    const { k, w, d, h } = R, lamp = (p: V3, q: number) => R.lamp(p, q * 1.3, DAY), IN = [-w / 2, -d / 2, w / 2, d / 2];
    // ---- the shell
    yield; const inn = entrance(R, { frame: DEEP, leaf: DEEP, h: 2.5, mat: hex("#8a6a4a") }), L = { tint: LIME, mat: "pintura", skirt: { h: 0.1, tint: DEEP } }, back = [{ x: 11.3, y: 1.12, w: 3.2, h: 1.65 }, { x: 16.35, y: 1.12, w: 1.55, h: 1.65 }, { x: 7.98, y: 0.94, w: 1.73, h: 1.82 }], left = [{ x: 2.2, y: 0.85, w: 1.7, h: 2.0 }, { x: 9.6, y: 0.85, w: 1.7, h: 2.0 }], right = [{ x: 1.7, y: 0.05, w: 2.1, h: 2.6 }, { x: 11.35, y: 0.85, w: 1.7, h: 2.0 }], front = [{ x: 1.2, y: 0.75, w: 1.9, h: 2.1 }, { x: 4.5, y: 0.75, w: 1.9, h: 2.1 }, { x: 14.9, y: 0.75, w: 1.9, h: 2.1 }];
    yield; wall(R, "back", back, L); yield; wall(R, "left", left, L); yield; wall(R, "right", right, L); yield; wall(R, "front", [inn, ...front], L); const win = { frame: DEEP, sillTint: OAK, sill: 0.14 }; yield; windowIn(R, "back", back[0], { ...win, panes: [4, 2] }); yield; windowIn(R, "back", back[1], { ...win, panes: [2, 2] }); yield; windowIn(R, "back", back[2], { ...win, panes: [2, 2], sill: 0.22, shutters: EUCA }); for (const q of left) windowIn(R, "left", q, { ...win, panes: [2, 2], shutters: EUCA }); yield; windowIn(R, "right", right[0], { frame: DEEP, panes: [2, 3] }); yield; windowIn(R, "right", right[1], { ...win, panes: [2, 2], shutters: EUCA }); for (const q of front) windowIn(R, "front", q, { ...win, panes: [2, 2] });
    yield; k.rect("pasta", [-10, 0, 7], [7, 0, 0], [0, 0, -14], { lm: 22, noCast: true });
    k.rect("pasta", [-3, 0, 7], [13, 0, 0], [0, 0, -10], { lm: 22, noCast: true });
    k.rect("barro", [-3, 0, -3], [13, 0, 0], [0, 0, -4], { lm: 22, noCast: true });
    for (const x of [-2.05, 1.95, 5.95]) {
      k.rect("ceramic", [x, 0.004, -2.86], [3.3, 0, 0], [0, 0, -0.28], { tint: DEEP, lm: 16 });
      for (const z of [-2.88, -3.1]) k.rect("brass", [x, 0.005, z], [3.3, 0, 0], [0, 0, -0.012], { tint: BRASS, lm: 3 });
    }
    yield; ceiling(R, { tint: hex("#f4efe2"), lm: 10 }); yield; yield* overhead(R);
    yield; for (const [x, z, a, b] of [[-2.8, 6.98, 12.78, 0.3], [-2.8, -6.68, 12.78, 0.3], [9.68, 6.68, 0.3, 13.36], [-2.8, 1.5, 0.3, 8.18], [-9.98, 6.98, 6.78, 0.3], [-9.98, -6.68, 6.78, 0.3], [-9.98, 6.68, 0.3, 13.36], [-3.5, 1.5, 0.3, 8.18], [-2.8, 6.68, 0.3, 2.98], [-3.5, 6.68, 0.3, 2.98], [6.13, 6.68, 0.3, 3.7], [6.13, 2.0, 0.3, 2.2], [6.43, -0.2, 3.25, 0.3]]) k.rect("ceramic", [x, 0.004, z], [a, 0, 0], [0, 0, -b], { lm: 12, noCast: true, tint: hex("#9fb3a0") });
    // ---- the wall between the landing and 1B, with a beam that runs on to the front wall
    yield; const X = 0.2, Z0 = -7, run = 8.5, W0 = 2.22, gap: [number, number][] = [[0.016, 0], [0.016, 0.088], [0.006, 0.1], [0, 0.1]]; k.at(-3 + X, 0, 7, P / 2, () => { strip(k, "pintura", 14, 0, h, [{ x: 14 - run - W0, y: 0, w: W0, h: 2.62 }], { tint: LIME, lm: 13 }); for (const [a, b] of [[0, 14 - run - W0], [14 - run, 14]]) k.extrude("lacquer", [a, 0, 0], [b, 0, 0], gap, { tint: DEEP, lm: 5 }); }); k.at(-3 - X, 0, Z0, -P / 2, () => { strip(k, "pintura", 14, 0, h, [{ x: run, y: 0, w: W0, h: 2.62 }], { tint: LIME, lm: 13 }); for (const [a, b] of [[0, run], [run + W0, 14]]) k.extrude("lacquer", [a, 0, 0], [b, 0, 0], gap, { tint: DEEP, lm: 5 }); });
    yield; k.rect("pintura", [-3.2, 0, 1.5], [0.4, 0, 0], [0, 2.62, 0], { tint: LIME, lm: 10 }); k.rect("pintura", [-2.8, 0, 3.72], [-0.4, 0, 0], [0, 2.62, 0], { tint: LIME, lm: 10 }); k.rect("pintura", [-3.2, 2.62, 1.5], [0.4, 0, 0], [0, 0, W0], { tint: LIME, lm: 10 }); R.tall.push([-3.2, -7, -2.8, 1.5]); yield; yield* doorway(R); yield; yield* bedroom(R);
    // (the band of glazed tiles along the landing's walls)
    yield; const Q = (p: V3, u: V3) => k.rect("esmalte", p, u, [0, 1.0, 0], { tint: mul(DADO, 0.55), lm: 13 }); k.at(-3.2, 0, -7, -P / 2, () => { Q([0, 0.1, 0.008], [run, 0, 0]); k.box("oak", run / 2, 1.1, 0.02, run, 0.035, 0.04, { tint: OAK, lm: 6, skip: "newb" }); }); R.wall("back", () => { for (const [a, b] of [[0, 2.35], [3.65, 6.8]]) { Q([a, 0.1, 0.008], [b - a, 0, 0]); k.box("oak", (a + b) / 2, 1.1, 0.02, b - a, 0.035, 0.04, { tint: OAK, lm: 6, skip: "nb" }); } }); R.wall("left", (_, len) => { for (const [a, b, c] of [[0, 2.2, 1], [2.2, 3.9, 0.75], [3.9, 9.6, 1], [9.6, 11.3, 0.75], [11.3, len, 1]]) { k.rect("esmalte", [a, 0.1, 0.008], [b - a, 0, 0], [0, c - 0.0, 0], { tint: mul(DADO, 0.55), lm: 13 }); if (c === 1) k.box("oak", (a + b) / 2, 1.1, 0.02, b - a, 0.035, 0.04, { tint: OAK, lm: 6, skip: "nb" }); } });
    yield; yield* landing(R, lamp); yield; yield* flat(R, lamp);
    // ---- plants on their places, lamps, fans
    yield; for (const [x, z, r, t] of [[-9.2, 5.5, 0.28, CLAY], [-8.75, -6.25, 0.26, STONE], [-9.1, -1.8, 0.3, CLAY], [-2.35, 5.95, 0.24, STONE], [9.2, 5.75, 0.29, CLAY]] as [number, number, number, RGB][]) pot(k, x, z, r, r * 1.5, t); yield; within(k, IN, () => { fig(k, -9.2, 0.38, 5.5, 2.1, 3, { leaf: 0.22 }); monstera(k, -8.75, 0.35, -6.25, 1.25, 4); palm(k, -9.1, 0.41, -1.8, 1.9, 5); snake(k, -2.35, 0.32, 5.95, 0.95, 6); palm(k, 9.2, 0.4, 5.75, 1.7, 7); }); yield; fan(R, 4.4, 0.4, { blades: mul(OAK, 0.72), drop: 0.55 });
    R.detail = phone => curves(k, phone);
  },
};
/** Doña Lupita's landing. */
function* landing(R: RoomSet, lamp: (p: V3, q: number) => void): Generator<void, void> {
  const k = R.k; door(R, "back", 3, 1.0, 2.15, DEEP, DEEP); R.wall("back", () => { k.box("gloss", 3, 2.42, 0.01, 0.34, 0.28, 0.02, { tint: STONE, lm: 6, bevel: 0.005, skip: "n" }); k.rect("pic-gloss", [2.835, 2.425, 0.0205], [0.33, 0, 0], [0, 0.27, 0], { pic: R.pic(0.33, 0.27, tile(sign("2C")), 620), lm: 9, noCast: true }); sheetSign(R, 3, 3.0, 2.0, 0.24, sign("Hallway · 2nd floor"), "#f3ead6", "#3d6455", { px: 420, rim: BRASS }); sconce(k, 1.7, 2.1, lamp, { tint: STONE, power: 7 }); sconce(k, 4.3, 2.1, lamp, { tint: STONE, power: 7 }); k.box("brass", 3.75, 1.24, 0.028, 0.05, 0.09, 0.016, { tint: BRASS, lm: 2, bevel: 0.004, skip: "n" });
    // (a wreath of dried flowers on her door)
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 2 * P; soft(k, "leafy", 3 + Math.cos(a) * 0.13, 1.6 + Math.sin(a) * 0.13 - 0.02, 0.052, 0.045 + (i % 3) * 0.012, 0.04 + (i % 2) * 0.012, 0.03, { tint: [hex("#8a9a5a"), hex("#c9704c"), hex("#d9b26a"), hex("#7a8f62")][i % 4], lm: 2, e: 0.9, seg: 8, rows: 5 }); } });
  yield; k.box("wool", -7, 0.004, -6.35, 0.95, 0.016, 0.55, { tint: hex("#8a6a4a"), lm: 14, bevel: 0.005 }); k.rect("pic", [-7.34, 0.0212, -6.24], [0.68, 0, 0], [0, 0, -0.22], { pic: R.pic(0.68, 0.22, (g, w, h) => { g.fillStyle = "#a5835e"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a2c1e"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 ${h * 0.6}px ${SERIF}`; g.fillText("Bienvenidos", w / 2, h * 0.54); }, 420), lm: 8, noCast: true });
  // her bench with the cat, her flowers round it, a watering can
  yield; bench(k, -9.35, 1.15, P / 2, 1.5, OAK, { back: true }); catAsleep(k, -9.35, 0.458, 0.9, 0.7); k.at(-9.42, 0.46, 1.6, 0.2, () => soft(k, "wool", 0, 0, 0, 0.38, 0.34, 0.13, { tint: CLAY, lm: 9, e: 0.5, ev: 0.5, seg: 22, rows: 9, at: (p) => [p[0], p[1], p[2]] })); R.solids.push([-9.75, 0.35, -9.0, 1.95]);
  yield; const G: [number, number, number, number, RGB, number][] = [[-9.55, 2.35, 0.17, 0.26, STONE, 0], [-9.5, 2.85, 0.13, 0.2, CLAY, 1], [-9.62, 3.95, 0.16, 0.24, CLAY, 2], [-9.55, 4.45, 0.19, 0.3, EUCA, 0], [-9.55, -0.15, 0.15, 0.22, STONE, 3], [-9.55, -0.62, 0.19, 0.28, CLAY, 2], [-9.62, -2.95, 0.17, 0.27, EUCA, 1], [-9.55, -5.5, 0.18, 0.28, CLAY, 3], [-5.9, -6.62, 0.17, 0.27, CLAY, 2], [-5.45, -6.6, 0.14, 0.22, EUCA, 1], [-4.95, -6.62, 0.19, 0.32, STONE, 0]]; within(k, [-10, -7, -3.2, 7], () => { for (const [i, [x, z, r, h, t, q]] of G.entries()) { pot(k, x, z, r, h, t); if (q === 0) fern(k, x, h * 0.88, z, 0.42, i + 2); else if (q === 1) aloe(k, x, h * 0.88, z, 0.34, i + 3); else if (q === 2) flowers(R, x, h * 0.86, z, 0.36, [hex("#d9527a"), hex("#e9b23a"), hex("#c9442f"), hex("#efe6da")][i % 4], i); else cactus(k, x, h * 0.88, z, 0.5, i + 1); } });
  yield; k.lathe("lacquer", -8.95, 0, 2.6, [[0, 0], [0.1, 0], [0.105, 0.02], [0.095, 0.2], [0.09, 0.205], [0.088, 0.02]], 20, { tint: DEEP, lm: 7 }); rod(k, "lacquer", [[-8.85, 0.05, 2.6], [-8.72, 0.16, 2.6], [-8.66, 0.27, 2.6]], 0.012, { tint: DEEP, lm: 2, seg: 8 }); rod(k, "lacquer", [[-9.04, 0.18, 2.6], [-9.14, 0.24, 2.6], [-9.1, 0.08, 2.6], [-9.05, 0.05, 2.6]], 0.007, { tint: DEEP, lm: 1 }); R.solids.push([-9.98, 2.1, -9.2, 4.7], [-9.98, -0.9, -9.3, 0.1], [-6.1, -7, -4.7, -6.4]);
  // the letter boxes and a bicycle along the wall
  yield; k.at(-3.2, 0, -7, -P / 2, () => { lockers(k, 1.5, 1.25, 4, 2, 0.34, 0.26, { tint: EUCA, frame: DEEP, d: 0.23, mail: true, number: (i) => R.pic(0.272, 0.156, (g, w, h) => {
    // One enamel plate per door, with the slot above the number and a brass lock to its right.
    g.fillStyle = "#795333"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#d4b481"; g.fillRect(1, 1, w - 2, h - 2);
    g.fillStyle = "#302a23"; g.fillRect(w * 0.055, h * 0.105, w * 0.89, h * 0.16);
    g.fillStyle = "#f3ead6"; g.fillRect(w * 0.1, h * 0.37, w * 0.64, h * 0.53);
    g.fillStyle = "#243a32"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${h * 0.46}px Nunito, Arial`;
    g.fillText(["PB", "1A", "1B", "1C", "2A", "2B", "2C", "3A"][i], w * 0.42, h * 0.655);
    g.beginPath(); g.arc(w * 0.875, h * 0.633, h * 0.084, 0, P * 2); g.fill();
    g.fillStyle = "#c69b52"; g.beginPath(); g.arc(w * 0.875, h * 0.633, h * 0.068, 0, P * 2); g.fill();
    g.fillStyle = "#36291e"; g.fillRect(w * 0.869, h * 0.59, w * 0.012, h * 0.086);
  }, 520, "box" + i) }); for (let i = 0; i < 3; i++) framed(k, 3.75 + i * 0.62, 1.85 + (i % 2) * 0.12, 0.36, 0.48, R.pic(0.36, 0.48, print([2, 4, 1][i], { calm: true }), 340), OAK, { mount: 0.04, f: 0.016 }); k.box("gloss", 7.98, 1.62, 0.01, 0.3, 0.24, 0.02, { tint: STONE, lm: 6, bevel: 0.005, skip: "n" }); k.rect("pic-gloss", [7.835, 1.625, 0.0205], [0.29, 0, 0], [0, 0.23, 0], { pic: R.pic(0.29, 0.23, tile("1B"), 620), lm: 9, noCast: true }); socket(k, 7.4, 1.25, "switch"); sconce(k, 6.6, 2.15, lamp, { tint: STONE, power: 7 }); });
  yield; bicycle(k, -3.62, -2.6, -P / 2, hex("#c9583f"), { lean: -0.06 }); R.solids.push([-3.95, -3.5, -3.2, -1.7]); trap(R, -6.6, 2.35, 2.4, { r: 0.4, h: 0.8, power: 24, n: 20 }); trap(R, -6.6, 2.35, -3.2, { r: 0.4, h: 0.8, power: 24, n: 20 });
  // (pots that hang before the windows)
  yield; for (const [x, z, s] of [[-9.55, 5.05, 4], [-9.55, -3.8, 9]]) { const y = 2.35; k.lathe("clay", x, y, z, [[0, 0], [0.09, 0.01], [0.13, 0.08], [0.12, 0.15]], 18, { tint: s === 4 ? STONE : CLAY, lm: 8 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.tube("linen", [[x + Math.cos(a) * 0.12, y + 0.14, z + Math.sin(a) * 0.12], [x, y + 0.6, z], [x, R.h - 0.004, z]], 0.0035, 5, { tint: SAND, lm: 1 }); } trailing(k, x, y + 0.13, z, 0.7, s, { out: 0, vines: 9 }); }
}
/** A pot plant in flower: leaves in a cushion, blossoms over them. */
function flowers(R: RoomSet, x: number, y: number, z: number, s: number, c: RGB, seed: number) { const k = R.k; for (let i = 0; i < 16; i++) { const a = i * 2.4 + seed, q = Math.sqrt((i + 1) / 16), X = x + Math.cos(a) * q * s * 0.42, Z = z + Math.sin(a) * q * s * 0.42, Y = y + s * (0.42 - 0.24 * q * q); k.tube("leafy", [[x + Math.cos(a) * 0.02, y - 0.02, z + Math.sin(a) * 0.02], [X, Y, Z]], 0.0025, 4, { tint: [0.13, 0.26, 0.07], lm: 1 }); for (let j = 0; j < 3; j++) { const b = a + (j - 1) * 0.9, l = s * 0.2; k.grid("leafy", [[[X, Y - 0.01, Z], [X, Y - 0.01, Z]], [[X + Math.cos(b - 0.35) * l * 0.6, Y + 0.012, Z + Math.sin(b - 0.35) * l * 0.6], [X + Math.cos(b + 0.35) * l * 0.6, Y + 0.012, Z + Math.sin(b + 0.35) * l * 0.6]], [[X + Math.cos(b) * l, Y - 0.015, Z + Math.sin(b) * l], [X + Math.cos(b) * l, Y - 0.015, Z + Math.sin(b) * l]]], { tint: mul([0.14, 0.32, 0.08], 0.8 + ((i + j) % 3) * 0.2), lm: 3 }); } if (i % 3 !== 1) for (let j = 0; j < 5; j++) { const b = (j / 5) * 2 * P + i, l = 0.03; k.grid("leafy", [[[X, Y + 0.035, Z], [X, Y + 0.035, Z]], [[X + Math.cos(b - 0.5) * l, Y + 0.046, Z + Math.sin(b - 0.5) * l], [X + Math.cos(b + 0.5) * l, Y + 0.046, Z + Math.sin(b + 0.5) * l]]], { tint: mul(c, 0.85 + (i % 3) * 0.12), lm: 2, noCast: true }); } } }
/** 1B: a kitchen that nobody has cooked in yet, cupboards in the wall, a door to the balcony. */
function* flat(R: RoomSet, lamp: (p: V3, q: number) => void): Generator<void, void> {
  const k = R.k; k.at(-2.79, 0, 1.44, P / 2, () => k.at(0, 0.01, 0.03, 0, () => leaf(k, 0.95, 2.1, DEEP, false))); k.at(-2.79, 0, 1.44, P / 2, () => { for (const y of [0.25, 1.05, 1.85]) k.box("brass", -0.004, y, 0.03, 0.02, 0.1, 0.03, { tint: BRASS, lm: 1, skip: "" }); sconce(k, 3.0, 2.0, lamp, { tint: STONE, off: true }); sconce(k, 6.2, 2.0, lamp, { tint: STONE, off: true }); socket(k, 1.3, 1.25, "switch"); socket(k, 4.6, 0.35); });
  // two rooms in one: three arches between where one sits and where one cooks; a counter to eat at, and a bench of masonry under the street's windows
  yield; const H = [[0.75, 3.3], [4.75, 3.3], [8.75, 3.3]].map(([x, w]) => ({ x, w, h: 2.85, arch: 1.15 })); arcade(k, -2.8, 9.99, -3.0, R.h, H, { tint: LIME, skirt: DEEP, mat: "pintura" }); for (const [a, b] of [[-2.8, -2.05], [1.25, 1.95], [5.25, 5.95], [9.25, 10]]) { R.solids.push([a, -3.17, b, -2.83]); R.tall.push([a, -3.15, b, -2.85]); }
  yield; k.box("lacquer", 3.6, 0.09, -4.76, 2.2, 0.77, 0.48, { tint: DADO, lm: 12, bevel: 0.004, skip: "tb" }); k.box("lacquer", 3.6, 0, -4.78, 2.12, 0.09, 0.42, { tint: mul(DEEP, 0.7), lm: 5, skip: "tb" }); k.box("oak", 3.6, 0.86, -4.7, 2.5, 0.05, 0.78, { tint: OAK, lm: 20, bevel: 0.01, skip: "" }); for (let i = 0; i < 4; i++) { const X = 2.5 + (i + 0.5) * 0.55; for (const s of [-1, 1]) k.box("lacquer", X + s * 0.236, 0.105, -4.51, 0.065, 0.74, 0.022, { tint: DADO, lm: 5, bevel: 0.003, skip: "n" }); for (const y of [0.105, 0.775]) k.box("lacquer", X, y, -4.51, 0.407, 0.07, 0.022, { tint: DADO, lm: 5, bevel: 0.003, skip: "nwe" }); } R.solids.push([2.35, -5.1, 4.85, -4.3]); k.lathe("clay", 3.2, 0.91, -4.72, [[0.06, 0], [0.14, 0.03], [0.18, 0.08], [0.17, 0.084], [0.07, 0.024], [0, 0.022]], 26, { tint: STONE, lm: 11 }); for (let i = 0; i < 5; i++) soft(k, "gloss", 3.2 + Math.cos(i * 1.3) * 0.07, 0.935 + (i === 4 ? 0.04 : 0), -4.72 + Math.sin(i * 1.3) * 0.07, 0.074, 0.066, 0.07, { tint: [hex("#8fae4a"), hex("#a9bd52"), hex("#e2b13a")][i % 3], lm: 3, e: 1, seg: 14, rows: 8 }); papers(k, 4.22, 0.91, -4.62, 0.22, 2, { seed: 6, pic: R.pic(0.21, 0.297, rent, 620) }); deskThings(k, 4.5, 0.91, -4.55, 0.4, ["keys"]); handCard(R, 2.75, 0.91, -4.5, "Agua y mantenimiento\nincluidos", { w: 0.15, h: 0.1, rot: 0.15 });
  yield; spray(k, 4.35, 0.92, -6.75, 0.4); cloth(k, 4.75, 0.92, -6.5, 0.2, hex("#e4ddca"), { stripe: hex("#8aa58f"), s: 0.8 }); bin(R, 7.55, -6.62, 0, "pedal", hex("#c9c6bd")); k.box("wool", 9.25, 0.002, -4.25, 0.62, 0.014, 1.1, { tint: hex("#8a7a60"), lm: 12, bevel: 0.005 });
  yield; R.wall("front", () => { k.box("plaster", 5.25, 0, 0.24, 3.3, 0.43, 0.48, { tint: LIME, lm: 12, bevel: 0.03, skip: "nb" }); k.box("oak", 5.22, 0.43, 0.25, 3.34, 0.04, 0.52, { tint: OAK, lm: 16, bevel: 0.008, skip: "" }); for (const [i, x] of [3.95, 4.5, 6.4].entries()) soft(k, i === 1 ? "wool" : "weave", x, 0.47, 0.2, 0.42, 0.38, 0.14, { tint: [EUCA, SAND, CLAY][i], lm: 9, e: 0.5, ev: 0.5, seg: 22, rows: 9, at: (p) => [p[0], p[1], p[2] - (p[1] - 0.47) * 0.35] }); }); R.solids.push([3.0, 6.4, 6.43, 7]);
  // the kitchen
  yield; R.wall("back", () => { k.rect("zellige", [12.98, 0.88, 0.006], [4.04, 0, 0], [0, 0.24, 0], { tint: WHITE, lm: 15 }); k.rect("zellige", [14.5, 1.12, 0.006], [1.85, 0, 0], [0, 0.75, 0], { tint: WHITE, lm: 15 }); hood(k, 15.45, 1.85, 0.95, 0.5, R.h - 0.004, { tint: LIME, rim: OAK }); minisplit(k, 10.6, 2.85);
    // (sockets over the worktop, a shut-off for the gas, cupboards over the fridge)
    for (const X of [13.2, 14.75, 16.45]) socket(k, X, 1.02); k.rect("zellige", [16.35, 0.88, 0.0055], [1.7, 0, 0], [0, 0.24, 0], { tint: WHITE, lm: 13 }); wallCabinets(k, 18.0, 2.1, 2, 0.6, 0.75, { front: EUCA, body: mul(EUCA, 0.7), d: 0.4 }); pipe(k, [[19.55, 0], [19.55, 1.3], [19.2, 1.3]], { tint: hex("#d9a441") }); k.box("brass", 19.55, 0.95, 0.04, 0.03, 0.05, 0.03, { tint: BRASS, lm: 1, skip: "" }); k.box("steel", 19.6, 0.95, 0.06, 0.09, 0.014, 0.008, { tint: hex("#b9372a"), lm: 1, skip: "" });
    traces(R); });
  yield; cabinets(k, 5, -6.67, 0, [[0.6, "door"], [0.8, "door"], [0.75, "drawers"], [0.6, "oven"], [0.6, "open"], [0.65, "drawers"]], { h: 0.92, d: 0.64, front: EUCA, top: STONE, body: mul(EUCA, 0.7) }); sink(k, 3.98, 0.92, -6.62, 0, 0.62); hob(k, 5.45, 0.92, -6.66, 0); fridge(k, 8.6, -6.52, 0, { w: 0.78, h: 1.92, d: 0.72, tint: [0.8, 0.82, 0.8], mat: "gloss" }); garrafon(k, 2.45, -6.5, 0, { stand: OAK }); for (let i = 0; i < 3; i++) jarrito(k, 6.4 + i * 0.13, 0.92, -6.75 + (i % 2) * 0.06, { turn: i }); vase(k, 6.85, 0.92, -6.7, 0.24, CLAY, 2); basket(k, 6.05, 0.11, -6.62, 0.2, 0.2); glass(k, 4.55, 0.92, -6.7, 0.034, 0.12); glass(k, 4.63, 0.92, -6.62, 0.034, 0.12); pot(k, 3.1, -6.82, 0.075, 0.12, CLAY, { y: 0.92 }); fern(k, 3.1, 1.03, -6.8, 0.22, 5);
  // the sign in the window, as one hangs it out
  yield; k.at(3.0, 0, -6.93, 0, () => { for (const s of [-1, 1]) k.tube("linen", [[s * 0.6, 2.36, 0.02], [s * 0.55, 2.79, -0.04]], 0.004, 5, { tint: SAND, lm: 1 }); sheetSign(R, 0, 2.18, 1.5, 0.36, sign("FOR RENT · 2B"), "#b9573a", "#fbf3e2", { z: 0.01, px: 420, size: 0.62 }); });
  // the wall with the balcony, the bedroom's door and the cupboards
  yield; door(R, "right", 5.6, 0.92, 2.12, EUCA, DEEP); R.wall("right", () => { louvred(k, 7.0, 5, 0.66, 2.3, EUCA, { frame: DEEP }); sconce(k, 4.45, 2.1, lamp, { tint: STONE, off: true }); socket(k, 6.45, 1.25, "switch"); }); R.solids.push([9.55, 0, 10, 3.4]);
  // a rug that was left, rolled up; the painter's chair
  yield; k.at(-2.5, 0, -0.9, P / 2, () => { k.tube("wool", [[-1.25, 0.1, 0], [1.25, 0.1, 0]], 0.1, 18, { tint: hex("#a4583f"), lm: 10 }); for (const s of [-1, 1]) { k.tube("linen", [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i): V3 => [s * 0.7, 0.1 + Math.sin((i / 8) * 2 * P) * 0.104, Math.cos((i / 8) * 2 * P) * 0.104]), 0.006, 5, { tint: SAND, lm: 1 }); for (let i = 0; i < 9; i++) k.tube("linen", [[s * 1.25, 0.04 + (i % 3) * 0.06, -0.07 + i * 0.017], [s * (1.31 + (i % 2) * 0.02), 0.02 + (i % 3) * 0.045, -0.075 + i * 0.019]], 0.004, 4, { tint: SAND, lm: 1, pc: true }); } }); R.solids.push([-2.79, -2.2, -2.35, 0.4]); caneChair(k, 6.0, -0.75, -P / 2 - 0.5, { seat: 0.46, wood: AGED }); R.solids.push([5.75, -1.0, 6.25, -0.5]);
  // the sofa under its sheet; a painter's table with what one signs; boxes; the last of the painting
  yield; draped(k, 5, 1.85, P - 0.07, 2.2, [0.86, 0.845, 0.81], "sabana"); R.solids.push([3.85, 1.3, 6.15, 2.45]); const T = 0.76; k.box("oak", 5, T - 0.03, -1.2, 1.25, 0.03, 0.72, { tint: mul(AGED, 1.6), lm: 18, bevel: 0.004, skip: "" }); for (const s of [-1, 1]) { const X = 5 + s * 0.42; k.box("oak", X, T - 0.09, -1.2, 0.06, 0.06, 0.66, { tint: mul(AGED, 0.95), lm: 5, bevel: 0.003, skip: "" }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.tube("oak", [[X + a * 0.13, 0, -1.2 + b * 0.31], [X + a * 0.02, T - 0.085, -1.2 + b * 0.27]], 0.017, 6, { tint: mul(AGED, 0.95), lm: 4 }); for (const b of [-1, 1]) k.box("oak", X, 0.3, -1.2 + b * 0.293, 0.19, 0.045, 0.018, { tint: mul(AGED, 0.95), lm: 3, skip: "" }); }
  yield; papers(k, 4.86, T, -1.16, 0.08, 4, { pic: R.pic(0.21, 0.297, form("Contrato de arrendamiento", 7, { band: "#3d6455" }), 460) }); papers(k, 5.14, T, -1.22, -0.12, 2, { pic: R.pic(0.21, 0.297, form("Recibo de luz", 4, { band: "#c9a24a" }), 460), seed: 4 }); pens(k, 5.48, T, -1.42, CLAY, 3); cup(k, 4.5, T, -1.3, EUCA, { fill: COFFEE, turn: 1 }); for (let i = 0; i < 3; i++) { const a = 0.5 + i * 0.5; k.box("brass", 5.42 + Math.cos(a) * 0.035, T + i * 0.004, -1.06 + Math.sin(a) * 0.035, 0.055, 0.004, 0.012, { tint: mul(BRASS, 0.9 + i * 0.1), lm: 2, skip: "b" }); } k.tube("brass", Array.from({ length: 13 }, (_, i): V3 => [5.4 + Math.cos((i / 12) * 2 * P) * 0.018, T + 0.004, -1.06 + Math.sin((i / 12) * 2 * P) * 0.018]), 0.0022, 5, { tint: BRASS, lm: 1 }); soft(k, "wool", 5.36, T, -1.0, 0.045, 0.02, 0.045, { tint: DEEP, lm: 2, e: 0.9, seg: 10, rows: 5 });
  yield; carton(k, 1, 0, 4.5, 0.1, 0.62, 0.46, 0.46, { pic: R.pic(0.42, 0.156, marker("Cocina"), 420), mat: "plain", tint: CARD }); carton(k, 1.03, 0.462, 4.47, 0.36, 0.46, 0.32, 0.36, { mat: "plain", tint: CARD, open: true, pic: R.pic(0.313, 0.109, marker("Libros"), 420) }); carton(k, 1.62, 0, 4.62, -0.35, 0.42, 0.36, 0.42, { mat: "plain", tint: CARD }); R.solids.push([1.35, 4.35, 1.95, 4.95]);
  yield; painter(R);
  yield; k.tube("rubber", [[1.4, R.h - 0.04, -0.4], [1.4, 2.65, -0.4]], 0.005, 6, { tint: [0.05, 0.04, 0.03], lm: 2 });
  k.lathe("brass", 1.4, 2.59, -0.4, [[0.021, 0], [0.023, 0.009], [0.019, 0.044], [0.009, 0.055], [0.009, 0.068]], 10, { tint: BRASS, lm: 2 });
  k.lathe("glow", 1.4, 2.5, -0.4, [[0, 0], [0.023, 0.008], [0.034, 0.027], [0.033, 0.049], [0.015, 0.076], [0.014, 0.09]], 14, { tint: [12, 8, 4], noCast: true, lm: 1 });
  R.lamp([1.4, 2.53, -0.4], 20, [1, 0.79, 0.58], 0.08);
  pendant(R, 3.05, 2.12, -4.7, "bell", { size: 0.62, off: true }); pendant(R, 4.15, 2.12, -4.7, "bell", { size: 0.62, off: true }); pendant(R, 8.2, 2.4, -1.5, "bell", { size: 0.7, off: true });
}
/** The ceiling: beams only over the landing; in 1B it was closed with plaster long ago, with a rose where the good lamp hung. It has a crack from wall to wall, a stain from the neighbour's bath, a hole one sees the reeds in. */
function* overhead(R: RoomSet): Generator<void, void> {
  const { k, h } = R, q = rng(12); for (const [i, x] of [-9.3, -8.42, -7.36, -6.5, -5.44, -4.52, -3.66].entries()) k.box("oak", x, h - 0.17, 0, 0.12, 0.17, 13.98, { tint: mul(hex("#9c7d5c"), 0.86 + ((i * 5) % 7) * 0.035), lm: 8, skip: "nst", rot: true, off: [i * 0.7, 0] });
  yield; const C: RGB = hex("#f1ebdc"), X = 1.4, Z = -0.4; k.lathe("plaster", X, h - 0.052, Z, [[0.0, 0.0], [0.07, 0.0], [0.09, 0.012], [0.1, 0.03], [0.2, 0.026], [0.22, 0.012], [0.25, 0.012], [0.27, 0.03], [0.36, 0.034], [0.38, 0.022], [0.41, 0.022], [0.43, 0.05]].map(([r, y]): [number, number] => [Math.max(0.0005, r), y]), 30, { tint: C, lm: 12, flip: false, noCast: true }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * P; soft(k, "plaster", X + Math.cos(a) * 0.155, h - 0.05, Z + Math.sin(a) * 0.155, 0.055, 0.03, 0.055, { tint: C, lm: 4, e: 0.9, seg: 7, rows: 4, noCast: true }); }
  // a moulding all round the room one sits in
  yield; const M: [number, number][] = [[0.11, 0], [0.11, -0.018], [0.075, -0.035], [0.05, -0.075], [0.018, -0.1], [0.018, -0.12], [0, -0.12]], O: [number, number][] = [[-2.8, -2.84], [-2.8, 6.99], [6.43, 6.99], [6.43, -0.2], [9.99, -0.2], [9.99, -2.84], [-2.8, -2.84]]; for (let i = 0; i + 1 < O.length; i++) k.extrude("plaster", [O[i][0], h, O[i][1]], [O[i + 1][0], h, O[i + 1][1]], M, { tint: C, lm: 6, noCast: true });
  // the crack: thin, forked, darker where it has opened
  yield; const line = (p: [number, number][], w: number) => { for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: V3 = [(b[0] - a[0]) / l, 0, (b[1] - a[1]) / l]; k.rect("rubber", [a[0] - u[2] * w * 0.5, h - 0.0022, a[1] + u[0] * w * 0.5], [u[0] * l, 0, u[2] * l], [u[2] * w, 0, -u[0] * w], { tint: [0.2, 0.17, 0.13], lm: 1, noCast: true, flip: true }); } }, walk = (x: number, z: number, a: number, n: number, s: number): [number, number][] => { const o: [number, number][] = [[x, z]]; for (let i = 0; i < n; i++) { a += (q() - 0.5) * 0.9; x += Math.cos(a) * s * (0.6 + q()); z += Math.sin(a) * s * (0.6 + q()); a += (0.35 - a) * 0.3; o.push([x, z]); } return o; }; const c = walk(-2.7, 0.7, 0.35, 34, 0.2); line(c, 0.006); line(walk(c[12][0], c[12][1], -0.7, 9, 0.12), 0.004); line(walk(c[21][0], c[21][1], 1.2, 7, 0.13), 0.0035);
  // (the stain's rings lie beside each other, not on top of each other: covered plaster would get no light and its edges would turn black)
  yield; { const S: [number, string][] = [[0.62, "#f4efe2"], [0.56, "#e9e0c9"], [0.52, "#f6f2e8"], [0.3, "#ece4d0"], [0.27, "#f7f4ea"]], E = (i: number) => Array.from({ length: 36 }, (_, j): [number, number] => { const a = (j / 36) * 2 * P, e = S[i][0] * (0.8 + 0.12 * Math.sin(a * 2 + 1) + 0.1 * Math.sin(a * 5 + i * 0.12) + 0.05 * Math.sin(a * 9)); return [Math.cos(a) * e * 1.25, Math.sin(a) * e]; }); for (const [i, [, t]] of S.entries()) k.poly("plaster", [4.7, h - 0.004, 0.9], [1, 0, 0], [0, 0, 1], E(i), S[i + 1] ? [E(i + 1)] : [], { tint: hex(t), lm: 7, noCast: true }); }
  yield; { const N = 24, E = (r: number): [number, number][] => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * P, e = r * (0.8 + 0.16 * Math.sin(a * 3 + 2) + 0.12 * Math.sin(a * 7)); return [Math.cos(a) * e * 1.2, Math.sin(a) * e]; }); k.poly("plaster", [-1.5, h - 0.0014, 3.6], [1, 0, 0], [0, 0, 1], E(0.33), [], { tint: hex("#b8a78a"), lm: 5, noCast: true }); k.poly("rubber", [-1.5, h - 0.002, 3.6], [1, 0, 0], [0, 0, 1], E(0.27), [], { tint: [0.16, 0.12, 0.085], lm: 4, noCast: true }); for (let i = 0; i < 13; i++) { const u = -0.27 + i * 0.045, l = Math.sqrt(Math.max(0, 0.25 * 0.25 - (u / 1.2) ** 2)) * 0.78; k.tube("oak", [[-1.5 + u, h - 0.009, 3.6 - l], [-1.5 + u + 0.008, h - 0.009, 3.6 + l]], 0.0085, 6, { tint: mul([0.62, 0.48, 0.28], 0.8 + q() * 0.4), lm: 2, noCast: true }); } }
}
/** The steps have rubber shoes and a folding stay on each side. */
function steps(k: RoomSet["k"]) {
  const wood = { tint: AGED, lm: 7 }, metal = { tint: hex("#63635b"), lm: 3 };
  const rail = (s: number, b: number, y: number): V3 => [s * (0.238 - 0.035 * y), y, b * (0.39 - 0.212 * y)];
  for (const s of [-1, 1]) {
    for (const b of [-1, 1]) {
      board(k, "oak", [rail(s, b, 0.025), rail(s, b, 1.728)], [0, 0, 1], b < 0 ? 0.033 : 0.045, 0.019, wood);
      const [x,,z] = rail(s, b, 0.018);
      k.box("rubber", x, 0, z, 0.033, 0.044, 0.06, { tint: [0.026, 0.022, 0.019], lm: 2, skip: "b" });
      stands(k, x, 0, z, 0.035, 0.061, 0, 0.031, 1.5);
    }
    const X = s * 0.191;
    k.box("brushed", X, 1.649, 0, 0.009, 0.08, 0.117, { ...metal, skip: "" });
    for (const b of [-1, 1]) {
      board(k, "brushed", [[s * 0.221, 0.742, b * 0.233], [s * 0.221, 0.721, 0]], [0, 1, 0], 0.023, 0.006, metal);
      for (const [x, y, z] of [[X, 1.686, b * 0.033], [s * 0.221, 0.743, b * 0.228]])
        k.tube("brass", [[x - 0.007 * s, y, z], [x + 0.009 * s, y, z]], 0.009, 7, { tint: BRASS, lm: 2 });
    }
    k.box("brushed", 0.223 * s, 0.706, 0, 0.013, 0.034, 0.058, { ...metal, skip: "" });
  }
  for (let i = 1; i <= 5; i++) {
    const y = i * 0.28, [x,,z] = rail(1, 1, y);
    k.box("oak", 0, y - 0.019, z, x * 2, 0.019, 0.081, { ...wood, skip: "" });
    grimeOn(k, "chips", 0, y, z, x * 2, 0.079, { seed: i, n: 0.42 });
  }
  for (const y of [0.43, 1.24]) {
    const [x,,z] = rail(1, -1, y); k.box("oak", 0, y, z, x * 2, 0.038, 0.014, { ...wood, skip: "" });
  }
  k.box("oak", 0, 1.728, 0, 0.4, 0.022, 0.156, { ...wood, bevel: 0.003, skip: "" });
  grimeOn(k, "chips", 0, 1.75, 0, 0.38, 0.155, { n: 0.65 });
  k.lathe("plain", -0.084, 1.75, 0, [[0.051, 0], [0.051, 0.032], [0.037, 0.032], [0.037, 0]], 16, { tint: hex("#5998bb"), lm: 4 });
  k.grid("plain", [[[-0.049, 1.782, 0.036], [-0.074, 1.782, 0.05]], [[-0.032, 1.753, 0.075], [-0.063, 1.753, 0.079]], [[-0.03, 1.717, 0.083], [-0.062, 1.719, 0.084]]], { tint: hex("#5998bb"), lm: 2 });
}
/** Two coats on the label, and the colour mixed at the shop. */
function paintLabel(green: boolean): Draw {
  return (g, w, h) => {
    const paper = green ? "#96b39a" : "#f1e7ce", ink = green ? "#183e34" : "#3e505e";
    g.fillStyle = paper; g.fillRect(0, 0, w, h);
    g.fillStyle = ink; g.fillRect(0, h * 0.79, w, h * 0.21); g.fillRect(0, 0, w, h * 0.055);
    for (const x of [w * 0.25, w * 0.75]) {
      g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "bold italic " + h * 0.35 + "px Georgia"; g.fillText("Ribera", x, h * 0.32, w * 0.24);
      g.font = "bold " + h * 0.137 + "px Arial"; g.fillText("VINÍLICA  ·  MATE", x, h * 0.62, w * 0.21);
      g.fillStyle = "#fff8dc"; g.font = "bold " + h * 0.13 + "px Arial";
      g.fillText(green ? "Eucalipto" : "Hueso", x, h * 0.9);
      g.fillStyle = ink;
      for (let j = 0; j < 5; j++) g.fillRect(x - w * 0.31, h * (0.17 + j * 0.1), w * (0.083 - j * 0.004), 1.8);
    }
  };
}
function painter(R: RoomSet) {
  const k = R.k, X = 36, Z = 26, tint = hex("#5894ac");
  // A ridge runs in from the loose edge. The weight of the tins and feet irons the centre flat.
  const cols: number[] = [];
  const rows = Array.from({ length: Z + 1 }, (_, j) => Array.from({ length: X + 1 }, (_, i): V3 => {
    const u = i / X, v = j / Z, e = Math.min(u, 1 - u, v, 1 - v), rim = Math.max(0, 1 - e / 0.17);
    const x = 0.08 + u * 2.71 + rim * (0.13 * Math.sin(v * 12) + 0.046 * Math.sin(v * 35));
    const z = 1.58 - v * 2.35 + rim * (0.097 * Math.sin(17 * u + 2) + 0.049 * Math.cos(u * 29));
    const loose = Math.min(1, Math.max(0, x - 2.01, 0.3 - x, z - 1.28, -0.48 - z) * 5);
    const fold = Math.pow(0.5 + 0.5 * Math.sin(x * 29 + z * 14 + Math.cos(z * 6)), 3);
    const hem = Math.sin(Math.min(1, e * 10) * P) * (0.5 + 0.5 * Math.sin(v * 18 + u * 25));
    const y = 0.006 + loose * (0.012 + fold * 0.045 + 0.062 * hem) + 0.008 * Math.cos(u * 31) * loose;
    const c = 1 + loose * (fold * 0.28 - 0.24) + 0.1 * Math.sin(u * 12 + v * 31);
    cols.push(c, c, c); return [x, y, z];
  }));
  k.grid("lona", rows, { tint: hex("#cfbfa7"), lm: 26, cols, noCast: true });
  for (const [x,z,r] of [[0.68, 0.96, 0.34], [0.98, 0.46, 0.42], [1.73, 1.02, 0.36], [0.45, 0.65, 0.2]])
    grimeOn(k, "chips", x, 0.006, z, r, r, { n: 0.56, tint: x > 1 ? [0.32, 0.68, 0.57] : [1.75, 1.81, 1.95], seed: x });
  k.at(1.62, 0.006, 0.12, 0.42, () => steps(k)); R.solids.push([1.2, -0.45, 2.05, 0.7]);
  for (const [x, z, s] of [[0.82, 0.72, 1], [0.52, 0.35, 1], [0.8, 0.22, 0.8]]) {
    const start = k.pieces.length;
    paintTin(k, x, z, z > 0.5 ? hex("#efe9d8") : EUCA, { open: z > 0.5, y: 0.006, s });
    const label = k.pieces.slice(start).find(p => p.mat === "lacquer")!;
    cover(label, R.pic(0.54, 0.105, paintLabel(z < 0.5), 930, z < 0.5 ? "green" : "white"));
    label.o.tint = WHITE;
    stands(k, x, 0.006, z, 0.14 * s, 0.14 * s, 0, 0.051, 1.8);
  }
  R.solids.push([0.4, 0.1, 0.98, 0.9]);
  k.at(1.25, 0.006, 0.98, 0.57, () => {
    const pan = { tint: hex("#455662"), lm: 5 };
    stands(k, 0, 0, 0, 0.31, 0.4, 0, 0.042, 0.8);
    k.box("lacquer", 0, 0, 0, 0.32, 0.014, 0.41, { ...pan, skip: "b" });
    for (const s of [-1, 1]) {
      k.box("lacquer", s * 0.156, 0.014, 0, 0.008, 0.05, 0.41, { ...pan, skip: "b" });
      k.box("lacquer", 0, 0.014, s * 0.198, 0.309, 0.05, 0.012, { ...pan, skip: "b" });
    }
    k.rect("gloss", [-0.152, 0.033, 0.192], [0.304, 0, 0], [0, 0, -0.182], { tint: hex("#f2ebd5"), lm: 5 });
    k.rect("lacquer", [-0.151, 0.032, 0.018], [0.302, 0, 0], [0, 0.026, -0.21], pan);
    for (let i = 0; i < 7; i++) k.box("lacquer", 0, 0.031 + i * 0.0034, 0.001 - i * 0.027, 0.27, 0.008, 0.008, { ...pan, skip: "b" });
    k.tube("lona", [[-0.112, 0.085, -0.081], [0.112, 0.085, -0.081]], 0.036, 12, { tint: hex("#f2e8cc"), lm: 5 });
    for (const s of [-1, 1]) k.poly("plain", [0.112 * s, 0.085, -0.081], [0, 1, 0], [0, 0, s],
      Array.from({ length: 12 }, (_, i): [number, number] => [0.036 * Math.cos(i * P / 6), 0.036 * Math.sin(i * P / 6)]), [], { tint: hex("#cbbea0"), lm: 2 });
    k.tube("steel", [[0.112, 0.085, -0.081], [0.142, 0.085, -0.081], [0.142, 0.093, 0.07], [0, 0.088, 0.12]], 0.004, 5, { tint: [0.7, 0.7, 0.7], lm: 1 });
    k.tube("lacquer", [[0, 0.088, 0.12], [0, 0.074, 0.289]], 0.017, 10, { tint: CLAY, lm: 2 });
    k.poly("rubber", [0, 0.074, 0.29], [1, 0, 0], [0, 1, 0],
      Array.from({ length: 10 }, (_, i): [number, number] => [0.017 * Math.cos(i * P / 5), 0.017 * Math.sin(i * P / 5)]), [], { tint: mul(CLAY, 0.67), lm: 2 });
  });
  radio(k, 2.35, 0.026, 0.95, -0.4, hex("#93231a"));
  k.at(1.25, 0, -2.85, 0, () => {
    for (let i = 0; i < 4; i++) {
      const h = [2.05, 1.9, 1.98, 1.86][i];
      grime(k, "chips", i * 0.16, 0.1, 0.22, h, { z: 0.0015, n: 1.55, tint: [1.16, 1.19, 1.22], seed: i });
      grime(k, "chips", i * 0.17, h + 0.046, 0.18, 0.09, { z: 0.0017, seed: i });
    }
    k.rect("plain", [0.002, 0.101, 0.002], [0.696, 0, 0], [0, 0.031, 0], { tint, lm: 4, noCast: true });
    socket(k, 0.355, 0.34);
  });
  k.at(-2.8, 0, 1.44, P / 2, () => {
    pale(k, 1.04, 1.36, 0.78, 1.06, [[0.2, 0.96], [0.8, 0.96]]);
    pale(k, 3.28, 1.2, 0.72, 0.5, [[0.12, 0.9], [0.88, 0.9]]);
    for (let i = 0; i < 3; i++) {
      const x = 1.33 + i * 0.225, y = 0.68 + Math.sin(i * 5) * 0.068;
      const t: RGB = [[0.56, 0.78, 0.62], [0.38, 0.67, 0.58], [0.75, 0.84, 0.67]][i] as RGB;
      grime(k, "chips", x, y, 0.214, 0.42, { z: 0.001, n: 1.34, tint: t, seed: i });
      for (const a of [-0.042, 0.38]) grime(k, "chips", x, y + a, 0.22, 0.081, { tint: t, n: 0.68, z: 0.0015, seed: i });
    }
    patch(k, 2.2, 0.75, 0.12, 5); hole(k, [[2, 1.72], [2.4, 1.5]]);
  });
  k.at(-2.8, 1.86, -0.78, P / 2, () => {
    k.box("brass", 0, 0.012, 0.009, 0.047, 0.096, 0.018, { tint: BRASS, lm: 2, skip: "n" });
    rod(k, "brass", [[0, 0.015, 0.016], [0, 0.039, 0.047], [0, 0.051, 0.087], [0, 0.074, 0.102]], 0.008, { tint: BRASS, lm: 2 });
    k.tube("steel", [[-0.029, 0.026, 0.073], [-0.031, 0.053, 0.073], [-0.016, 0.069, 0.073], [0, 0.056, 0.073], [0.022, 0.062, 0.073], [0.028, 0.039, 0.073], [0, 0.001, 0.073], [0, -0.039, 0.073]], 0.0032, 6, { tint: [0.54, 0.55, 0.56], lm: 2 });
    rod(k, "oak", [[-0.21, -0.14, 0.038], [-0.1, -0.075, 0.055], [0, -0.035, 0.073], [0.1, -0.075, 0.089], [0.21, -0.14, 0.108]], 0.011, { tint: OAK, lm: 2 });
    k.tube("oak", [[-0.2, -0.137, 0.04], [0.2, -0.137, 0.105]], 0.005, 6, { tint: OAK, lm: 1 });
  });
  // (and an old chest of drawers against the wall by the door, with a question on it)
  k.at(-2.52, 0, 5.25, P / 2 - 0.04, () => { cabinets(k, 0, 0, 0, [[0.52, "drawers"], [0.52, "drawers"]], { h: 0.86, d: 0.44, front: hex("#8a5a3a"), mat: "oak", top: hex("#7a4c30"), topMat: "oak", body: hex("#5f3b26") }); k.tube("weave", [[-0.6, 0.91, -0.02], [0.62, 0.91, 0.05]], 0.05, 12, { tint: hex("#cdbf9f"), lm: 7 }); k.box("oak", 0.2, 0.86, -0.19, 0.62, 0.84, 0.03, { tint: hex("#7a4c30"), lm: 6, bevel: 0.006, skip: "" }); k.rect("mirror", [-0.06, 0.91, -0.174], [0.52, 0, 0], [0, 0.74, 0], { lm: 2 }); }); handCard(R, -2.36, 0.865, 5.62, "¿Se queda?", { w: 0.16, h: 0.1, rot: P / 2 + 0.2 }); R.solids.push([-2.8, 4.65, -2.26, 5.85]);
  k.at(2.35, 0, 5.05, 0.4, () => { k.lathe("steel", 0, 0, 0, [[0, 0], [0.13, 0], [0.13, 0.014], [0.02, 0.022], [0, 0.022]], 24, { tint: [0.06, 0.06, 0.062], lm: 4 }); k.tube("steel", [[0, 0.02, 0], [0.01, 0.8, 0], [0.0, 1.42, 0]], 0.0095, 8, { tint: [0.06, 0.06, 0.062], lm: 3 }); k.lathe("brass", 0, 1.42, 0, [[0.016, 0], [0.02, 0.05], [0.017, 0.055]], 12, { tint: BRASS, lm: 1 }); soft(k, "gloss", 0, 1.47, 0, 0.06, 0.09, 0.06, { tint: [0.9, 0.89, 0.86], lm: 1, e: 1, seg: 12, rows: 8 }); }); R.solids.push([2.17, 4.87, 2.53, 5.23]);
}
/** What one asks for the flat. */
const rent: Draw = (g, w, h) => { g.fillStyle = "#fbf8ef"; g.fillRect(0, 0, w, h); g.fillStyle = "#b9573a"; g.fillRect(0, 0, w, h * 0.13); g.fillStyle = "#fbf3e2"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${h * 0.07}px Nunito, Arial`; g.fillText("SE RENTA · 1B", w / 2, h * 0.07); g.fillStyle = "#2a2622"; g.textAlign = "left"; g.font = `${h * 0.05}px 'Colibri Hand', cursive`; for (const [i, t] of ["$14,000 al mes", "1 recámara, 1 baño", "cocina nueva", "incluye agua y mantenimiento", "depósito: un mes", "Don Ernesto, PB"].entries()) { g.fillText(t, w * 0.1, h * (0.23 + i * 0.115), w * 0.84); g.strokeStyle = "rgba(60,80,110,0.25)"; g.lineWidth = h * 0.003; g.beginPath(); g.moveTo(w * 0.08, h * (0.265 + i * 0.115)); g.lineTo(w * 0.92, h * (0.265 + i * 0.115)); g.stroke(); } };
/** Where somebody lived before: paler places on the wall where furniture and pictures were, their screw holes, a mended patch. In the wall's frame. */
function pale(k: RoomSet["k"], x: number, y: number, w: number, h: number, holes: [number, number][] = [[0.5, 0.94]], tint: RGB = FRESH) {
  grime(k, "pale", x, y, w, h, { z: 0.0014, seed: x, tint: tint === FRESH ? [1.12, 1.11, 1.08] : [0.87, 0.97, 0.83] });
  hole(k, holes.map(([u, v]) => [x + u * w, y + v * h]));
}
const hole = (k: RoomSet["k"], at: number[][]) => { for (const [x, y] of at) k.poly("rubber", [x, y, 0.0026], [1, 0, 0], [0, 1, 0], Array.from({ length: 7 }, (_, i): [number, number] => [Math.cos((i / 7) * 2 * P) * 0.0045, Math.sin((i / 7) * 2 * P) * 0.0045]), [], { tint: [0.03, 0.03, 0.03], lm: 1, noCast: true }); };
const patch = (k: RoomSet["k"], x: number, y: number, r: number, seed = 1) => grime(k, "rub", x - r, y - r, r * 2, r * 2, { seed, z: 0.0015 });
/** Little pencil marks by the kitchen window. */
function traces(R: RoomSet) {
  const k = R.k;
  socket(k, 8.44, 0.36); socket(k, 8.55, 0.36);
  for (const [i, y] of [0.83, 0.97, 1.09, 1.18, 1.32].entries()) {
    k.rect("plain", [7.54, y, 0.0014], [0.045 + 0.01 * i, 0.006 * Math.cos(i), 0], [0, 0.003, 0], { tint: AGED, lm: 1, noCast: true });
  }
  pot(k, 8.22, 0.11, 0.096, 0.15, CLAY, { y: 0.925 }); aloe(k, 8.22, 1.055, 0.11, 0.25, 33);
  for (let i = 0; i < 5; i++) k.box("ceramic", 9.42 + 0.012 * Math.sin(i), 0.925 + i * 0.012, 0.10, 0.18, 0.012, 0.18, { tint: i % 2 ? STONE : EUCA, lm: 4, skip: "b" });
  pale(k, 9.95, 1.55, 0.34, 0.34, [[0.5, 0.9]]); patch(k, 10.55, 1.35, 0.13, 2); vent(k, 10.75, 0.42, 0.3, 0.18); }
/** The way in from the landing: an old door with two leaves, both open; the wall goes on behind it to the street. */
function* doorway(R: RoomSet): Generator<void, void> {
  const k = R.k, a = 3.72, b = 7; k.at(-2.8, 0, b, P / 2, () => { fuseBox(k, 0.75, 1.55, { tint: hex("#d8d5cb") }); pale(k, 1.35, 1.25, 0.62, 0.82, [[0.5, 0.93]]); });
  yield; k.at(-3.2, 0, a, -P / 2, () => { k.rect("esmalte", [0, 0.1, 0.008], [b - a, 0, 0], [0, 1.0, 0], { tint: mul(DADO, 0.55), lm: 13 }); k.box("oak", (b - a) / 2, 1.1, 0.02, b - a, 0.035, 0.04, { tint: OAK, lm: 6, skip: "newb" }); });
  yield; R.tall.push([-3.2, a, -2.8, b]); R.solids.push([-3.2, a, -2.8, b]);
  // (its frame of wood, a lintel, the second leaf against the wall)
  yield; for (const X of [-2.785, -3.215]) { for (const z of [1.44, a + 0.06]) k.box("lacquer", X, 0, z, 0.03, 2.62, 0.12, { tint: DEEP, lm: 7, bevel: 0.006, skip: "b" }); k.box("lacquer", X, 2.6, (1.5 + a) / 2, 0.034, 0.14, a - 1.5 + 0.24, { tint: DEEP, lm: 7, bevel: 0.006, skip: "" }); } k.box("oak", -3, 0.0, (1.5 + a) / 2, 0.44, 0.012, a - 1.5, { tint: [0.36, 0.2, 0.11], lm: 9, bevel: 0.004, skip: "b" });
  yield; k.at(-2.74, 0.01, a + 0.12, -P / 2, () => leaf(k, 0.95, 2.1, DEEP, false));
}
/** The bedroom: a wall as thick as a brick with its plaster, a way through it; inside the painting is not finished. The way to the bath runs behind it. */
function* bedroom(R: RoomSet): Generator<void, void> {
  const k = R.k, X = 6.43, T = 0.14, Z = -0.2, L = 7 - Z, D = { x: 3.2, y: 0, w: 0.9, h: 2.12 }, q = { tint: LIME, lm: 13 }, S: [number, number][] = [[0.016, 0], [0.016, 0.088], [0.006, 0.1], [0, 0.1]], N = 10 - X;
  yield; const foot = (len: number, at?: { x: number; w: number }) => { for (const [a, b] of at ? [[0, at.x - 0.08], [at.x + at.w + 0.08, len]] : [[0, len]]) k.extrude("lacquer", [a, 0, 0], [b, 0, 0], S, { tint: DEEP, lm: 5 }); }, frame = (x: number) => { for (const u of [x - 0.04, x + D.w + 0.04]) k.box("lacquer", u, 0, 0.01, 0.08, D.h + 0.08, 0.02, { tint: DEEP, lm: 7, bevel: 0.005, skip: "nb" }); k.box("lacquer", x + D.w / 2, D.h, 0.012, D.w + 0.16, 0.08, 0.024, { tint: DEEP, lm: 7, bevel: 0.005, skip: "n" }); };
  // the living room's side: where a big picture, a shelf and a television were
  yield; k.at(X, 0, Z, -P / 2, () => { strip(k, "plaster", L, 0, R.h, [D], q); foot(L, D); frame(D.x); socket(k, D.x + D.w + 0.28, 1.2, "switch"); socket(k, 1.9, 0.35); socket(k, 1.75, 0.35, "data"); socket(k, 5.6, 0.35); pale(k, 0.75, 1.3, 1.5, 0.86, [[0.15, 0.62], [0.85, 0.62], [0.15, 0.4], [0.85, 0.4]]); pale(k, 4.75, 1.35, 0.5, 0.66); pale(k, 5.45, 1.45, 0.38, 0.5); patch(k, 2.75, 1.0, 0.16, 4); patch(k, 5.95, 2.2, 0.1, 1); hole(k, [[5.95, 1.7], [6.1, 1.7], [2.55, 2.0], [2.62, 1.98]]); });
  yield; k.tube("lacquer", [[X - 0.05, 0.002, Z + 0.1], [X - 0.05, R.h - 0.002, Z + 0.1]], 0.036, 12, { tint: [0.035, 0.035, 0.037], lm: 5 }); for (const y of [0.5, 1.9, 3.2]) k.box("steel", X - 0.045, y, Z + 0.1, 0.092, 0.035, 0.092, { tint: [0.05, 0.05, 0.052], lm: 2, bevel: 0.004, skip: "" });
  // the bedroom's side: eucalyptus green goes up as far as the roller has got
  yield; k.at(X + T, 0, 7, P / 2, () => { const E = { ...D, x: L - D.x - D.w }; strip(k, "pintura", L, 0, R.h, [E], { ...q, tint: FRESH }); foot(L, E); frame(E.x); socket(k, E.x - 0.3, 1.2, "switch"); });
  yield; k.rect("lacquer", [X, 0, Z + D.x], [T, 0, 0], [0, D.h, 0], { tint: DEEP, lm: 9 }); k.rect("lacquer", [X + T, 0, Z + D.x + D.w], [-T, 0, 0], [0, D.h, 0], { tint: DEEP, lm: 9 }); k.rect("lacquer", [X, D.h, Z + D.x], [T, 0, 0], [0, 0, D.w], { tint: DEEP, lm: 9 }); k.box("oak", X + T / 2, 0, Z + D.x + D.w / 2, T + 0.02, 0.01, D.w, { tint: mul(OAK, 0.8), lm: 8, skip: "b" });
  yield; k.at(X + T + 0.03, 0.01, Z + D.x + D.w - 0.02, -0.12, () => leaf(k, D.w - 0.05, D.h - 0.03, EUCA, false));
  // the wall across, between the bedroom and the way to the bath
  yield; k.at(X, 0, Z + T, 0, () => { strip(k, "pintura", N, 0, R.h, [], { ...q, tint: FRESH }); foot(N); const W = 0.3, f = (i: number) => 1.95 + 0.42 * Math.sin(i * 1.9) * Math.sin(i * 0.7 + 1); k.poly("plaster", [0.02, 0.1, 0.002], [1, 0, 0], [0, 1, 0], [[0, 0], [2.95, 0], [2.95, f(9)], ...Array.from({ length: 9 }, (_, j): [number, number][] => { const i = 8 - j; return [[(i + 1) * W + 0.25 * W, f(i)], [i * W + 0.25 * W, f(i) + 0.02]]; }).flat(), [0, f(0)]].map(([a, b]) => [Math.min(a, 2.95), b]) as [number, number][], [], { tint: hex("#b9c8b6"), lm: 10, noCast: true }); });
  yield; k.at(10, 0, Z, P, () => { strip(k, "plaster", N, 0, R.h, [], q); foot(N); pale(k, 1.35, 1.15, 0.55, 0.95, [[0.5, 0.95]]); hole(k, [[2.4, 1.75], [2.4, 1.6]]); });
  yield; k.rect("plaster", [X, 0, Z], [0, 0, T], [0, R.h, 0], q);
  yield; for (const b of [[X, Z, X + T, Z + D.x], [X, Z + D.x + D.w, X + T, 7], [X, Z, 10, Z + T]]) { R.solids.push(b); R.tall.push(b); }
  // a mattress that has just come, still in its cover, on edge against the wall; a bulb on its cord
  yield; k.at(8.2, 0, 0.16, 0, () => { soft(k, "linen", 0, 0.012, 0, 1.9, 1.36, 0.2, { tint: hex("#e9e6de"), lm: 13, e: 0.18, ev: 0.3, seg: 34, rows: 12 }); for (const y of [0.35, 1.0]) k.box("lacquer", 0, y, 0, 1.92, 0.03, 0.225, { tint: hex("#7d9aa8"), lm: 3, bevel: 0.004, skip: "" }); }); R.solids.push([7.2, -0.06, 9.2, 0.32]); pendant(R, 8.2, 2.5, 3.0, "bell", { size: 0.7, off: true });
}
