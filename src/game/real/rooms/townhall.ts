// Maple Harbor Town Hall. The public counter is the one box in passportRoom.
import { HARBOR as C, brassSconce, milkPendant, sash } from "../maple/in-parts";
import { colors, passport, townSeal } from "../maple/r-town-hall";
import { table } from "./furniture";
import { coffers } from "./office";
import { ceiling, floor, line, THICK, wall } from "./parts";
import { hex, type RoomSet, type RoomSpec, type V3 } from "./set";
import { turned } from "./shapes";
import { dish } from "./shapes2";
import { onFloor, roundShade, shade } from "./years";

const OAK = hex("#926341"), TRIM = hex("#603e29"), GREEN = hex("#386052");
const TOP = .96, Z = -1.3, PI = Math.PI;

export const townHall: RoomSpec = {
  id: "town-hall", face: "n", h: 3.95, views: { front: 20, back: 26, left: 18, right: 18 },
  day: 9, exposure: 4.12, deep: -.08, outside: 1.35, polish: .76,
  *build(R) {
    const { k } = R;
    const door = porch(R);
    const finish = {
      tint: hex("#e2d4b8"), dado: { h: 1.08, mat: "beadboard", tint: GREEN, rail: C.fir },
      skirt: { h: .15, mat: "oak", tint: TRIM },
    };
    for (const side of ["front", "back", "left", "right"] as const) {
      const centers = side === "front" ? [] : side === "back" ? [1.68, 7.32] : [side === "left" ? 5.34 : 1.66];
      const windows = centers.map(x => ({ x: x - .72, y: 1.23, w: 1.44, h: 2.04 }));
      const holes = side === "front" ? [door] : windows;
      yield; wall(R, side, holes, finish);
      for (const q of windows) {
        sash(R, side, q, { pairs: 1, casing: TRIM, tint: C.cream, sill: .12 });
        R.wall(side, k => {
          // Both sashes bear on the meeting rail.
          k.box("lacquer", q.x + q.w / 2, q.y + q.h / 2 - .013, -.196, q.w, .016, .106,
            { tint: C.cream, lm: 8, skip: "" });
        });
      }
      R.wall(side, (k, length) => {
        line(k, length, 1.08, holes, [[0, 0], [.05, .01], [.064, .028], [.062, .046], [0, .046]], "oak", OAK);
        line(k, length, 3.77, [], [[0, -.12], [.024, -.11], [.031, -.063], [.095, -.026], [.1, 0]], "oak", TRIM);
      });
    }
    yield; floor(R, "floorboards", { tint: hex("#856445") });
    onFloor(k, "path", 0, 1.21, 2.35, 4.02, .014, .88);
    onFloor(k, "scuffs", -.17, -.08, 1.66, 1.02, .16, .83);
    yield; ceiling(R, { mat: "pressedTin", tint: C.chalk });
    coffers(R, 3, 3, { tint: C.cream, w: .2, h: .18 });
    for (const x of [-3, 3]) milkPendant(R, x, 2.92, 0, 1.02, 10);
    milkPendant(R, 0, 2.98, 0, 1.16, 13);
    R.wall("front", () => { for (const x of [1.04, 7.96]) brassSconce(R, x, 2.74); });
    yield; counter(R);
    yield; k.at(0, TOP + .009, Z, 0, () => passport(R));
    yield; medallion(R);
    for (const side of [-1, 1]) {
      yield; standard(R, side);
    }
    yield; bench(R);
    yield; table(k, 4.02, .93, -PI / 2, 2.24, .76, OAK, { h: .79, turned: true, legs: TRIM });
    R.solids.push([3.64, -.19, 4.4, 2.05]);
  },
};

function medallion(R: RoomSet) {
  R.wall("back", (k, length) => {
    const x = length / 2, y = 2.37, r = .716;
    const gilt = { tint: C.brass, lm: 9, flip: true };
    dish(k, "oak", x, y, 0, [[.8, 0], [.821, .018], [.821, .037], [.787, .062],
      [.788, .08], [.77, .098], [.71, .1]], 72, { ...gilt, tint: TRIM });
    dish(k, "brass", x, y, 0, [[.8, .048], [.803, .057], [.789, .071], [.782, .072]], 72, gilt);
    dish(k, "brass", x, y, 0, [[.753, .095], [.75, .114], [.733, .12], [.716, .114], [.713, .097]], 72, gilt);
    k.poly("pic", [x, y, .102], [1, 0, 0], [0, 1, 0], Array.from({ length: 72 }, (_, i) =>
      [r * Math.cos(i * PI / 36), r * Math.sin(i * PI / 36)]), [], { pic: R.pic(r * 2, r * 2, townSeal, 700), lm: 19 });
  });
}

// Each flag is fastened to a short crosspiece. The pleats open up towards the hem.
function standard(R: RoomSet, side: number) {
  const { k } = R, x = side * 1.48, z = -3.08;
  const brass = { tint: C.brass, lm: 6 };
  k.at(x, 0, z, -side * .19, () => {
    roundShade(k, 0, 0, 0, .23);
    k.lathe("oak", 0, 0, 0, [[.222, 0], [.226, .035], [.205, .047], [.198, .07], [.086, .083], [0, .083]],
      32, { tint: TRIM, lm: 9 });
    k.lathe("brass", 0, .08, 0, [[.096, 0], [.092, .019], [.054, .028], [.032, .086],
      [.03, .15], [.037, .157], [.028, .17], [.016, .17]], 24, brass);
    k.lathe("oak", 0, .24, 0, [[.02, 0], [.017, 2.64]], 16, { tint: OAK, lm: 6, rot: true });
    k.lathe("brass", 0, 2.85, 0, [[.022, 0], [.027, .077], [.042, .084], [.033, .1],
      [.024, .106], [.046, .124], [.061, .159], [.054, .19], [.035, .211], [0, .222]], 24, brass);
    k.tube("brass", [[0, 2.89, 0], [0, 2.89, .091]], .01, 8, brass);
    turned(k, "brass", [-.166, 2.89, .091], [.166, 2.89, .091],
      [[0, 0], [.02, .041], [.012, .08], [.012, .92], [.02, .959], [0, 1]], 12, brass);
    const rows = Array.from({ length: 25 }, (_, i) => Array.from({ length: 49 }, (_, j): V3 => {
      const u = j / 48, v = 1 - i / 24, fold = Math.sin(20 * u + side * (.4 + v * 1.2) + .46 * Math.sin(v * 7));
      const offset = (u - .5) * (.265 + .466 * Math.sin(v * 1.53)) + side * .03 * Math.sin(4 * v);
      return [offset, 2.891 - v * (2.31 + .11 * (u - .5) + .034 * fold), .091 + (.009 + .081 * v) * fold + .092 * v];
    }));
    const pic = R.pic(.76, 1.7, colors(side > 0), 492);
    k.grid("pic", rows, { pic, lm: 14 });
    k.grid("pic", rows, { pic, lm: 8, flip: true, noCast: true });
  });
  R.solids.push([x - .325, z - .19, x + .325, z + .265]);
}

// The counter is free-standing. The same fielded panels return round the ends.
function counter(R: RoomSet) {
  const { k } = R;
  shade(k, 0, 0, Z, 2.25, 1.01, 0, .88, .17);
  k.at(0, 0, Z, 0, () => {
    const trim = { tint: TRIM, lm: 11, bevel: .006, skip: "" };
    k.box("oak", 0, 0, 0, 2.15, .12, .92, { ...trim, skip: "b" });
    k.box("oak", 0, .105, 0, 2.31, .06, 1.05, trim);
    k.box("oak", 0, .16, 0, 2.24, .68, .98, { tint: C.walnut, lm: 14, skip: "bt" });
    for (let i = 0; i < 4; i++) k.at(0, 0, 0, i * PI / 2, () => {
      const n = i % 2 ? 1 : 3, z = n === 1 ? 1.12 : .49, spacing = n === 1 ? .88 : .71;
      for (let j = 0; j < n; j++) {
        const x = (j - (n - 1) / 2) * spacing;
        k.box("oak", x, .214, z + .009, spacing - .062, .568, .026, { ...trim, skip: "n" });
        k.box("oak", x, .231, z + .02, spacing - .096, .534, .023, {
          tint: OAK, rot: true, off: [j * .46, .22 * i], bevel: .011, lm: 16, skip: "n",
        });
      }
    });
    k.box("oak", 0, .832, 0, 2.31, .068, 1.055, trim);
    k.box("oak", 0, .872, 0, 2.4, TOP - .872, 1.14, { ...trim, tint: OAK, lm: 22, bevel: .014 });
    k.box("brass", 0, .896, 0, 2.403, .009, 1.143, { tint: C.brass, lm: 5, skip: "tb" });
    k.box("leather", 0, TOP, 0, 2.16, .009, .98, { tint: C.fir, lm: 22, bevel: .004 });
  });
  k.at(-.88, TOP + .009, Z - .16, 0, () => lamp(R));
}

// Spun brass with an opal bowl inside a green glass shade.
function lamp(R: RoomSet) {
  const { k } = R, brass = { tint: C.brass, lm: 8 };
  roundShade(k, 0, 0, 0, .123);
  k.lathe("brass", 0, 0, 0, [
    [.108, 0], [.111, .009], [.106, .016], [.093, .018], [.09, .024], [.055, .034],
    [.041, .048], [.036, .064], [.024, .077], [.014, .124], [.014, .23], [.025, .24],
    [.026, .252], [.021, .264], [.019, .3], [0, .3],
  ], 32, brass);
  k.lathe("milk", 0, .292, 0, [[0, 0], [.075, .004], [.139, .016], [.165, .032], [0, .052]], 32,
    { tint: [.42, .34, .23], lm: .5, noCast: true });
  k.lathe("gloss", 0, .318, 0, [[0, .004], [.168, 0], [.169, .01], [.156, .035], [.134, .066],
    [.108, .085], [.072, .101], [.04, .107], [0, .107]], 40, { tint: hex("#0c5236"), lm: 12 });
  k.lathe("brass", 0, .312, 0, [[.155, 0], [.172, .002], [.173, .012], [.167, .018], [.161, .018]], 40, brass);
  k.lathe("brass", 0, .42, 0, [[.051, 0], [.047, .01], [.021, .017], [.012, .026],
    [.019, .042], [.014, .053], [0, .058]], 20, brass);
  k.tube("brass", [[.095, .164, .037], [.095, .314, .037]], .0025, 6, brass);
  k.lathe("brass", .095, .144, .037, [[0, 0], [.008, .004], [.009, .014], [0, .027]], 12, brass);
  R.lamp([0, .26, .028], 3.2, [1, .84, .57], .068);
}

// The open pair face the covered porch. A brass kick plate protects the lower rail.
function porch(R: RoomSet) {
  const w = 2.4, h = 2.61, x = (R.w - w) / 2;
  const oak = { tint: TRIM, lm: 11, bevel: .005, skip: "" };
  const brass = { tint: C.brass, lm: 6 };
  R.wall("front", k => {
    k.rect("view-front", [x, 0, -THICK], [w, 0, 0], [0, h, 0], { noCast: true, lm: .5 });
    R.glass.push({ side: "front", p: k.place([x, 0, -THICK]).p, u: [w, 0, 0], v: [0, h, 0] });
    k.box("stone", R.w / 2, -.02, -.14, w, .026, .36, { lm: 15, bevel: .004 });
    k.box("brass", R.w / 2, .006, .018, w, .008, .042, { ...brass, bevel: .002 });
    k.box("oak", R.w / 2, h, 0, w + .23, .114, .12, oak);
    k.box("oak", R.w / 2, h + .112, 0, w + .3, .032, .16, oak);
    for (const s of [-1, 1]) {
      const jamb = R.w / 2 + s * (w / 2 + .055);
      k.box("oak", jamb, 0, -.07, .11, h, .26, { ...oak, rot: true });
      for (const y of [.22, 1.16, 2.26]) k.lathe("brass", jamb + s * .06, y, .065,
        [[0, 0], [.018, .008], [.018, .14], [0, .147]], 10, brass);
      k.at(jamb + s * .06, .012, .078, s > 0 ? -.08 : PI + .08, () => {
        const W = w / 2 - .026;
        k.box("oak", W / 2, 0, 0, W, 2.56, .055, { ...oak, tint: C.walnut, rot: true });
        for (const X of [.345, W - .345]) for (const [y, a] of [[.23, .685], [1.046, 1.394]]) {
          k.box("oak", X, y, 0, .407, a, .082, { ...oak, rot: true });
          k.box("oak", X, y + .026, 0, .354, a - .052, .1, { ...oak, rot: true, tint: OAK, bevel: .008 });
        }
        k.box("brass", W / 2, .029, s * .029, W - .054, .154, .005, { ...brass, skip: "" });
        k.box("brass", W - .077, .9, s * .031, .08, .256, .01, { ...brass, skip: "", bevel: .004 });
        dish(k, "brass", W - .077, 1.067, s * .035, [[.033, 0], [.02, .012], [.017, .035],
          [.038, .054], [.038, .068], [.028, .077], [0, .082]].map(([r, a]) => [r, a * s]), 18,
          { ...brass, flip: s > 0 });
      });
    }
  });
  R.k.box("wool", 0, .001, R.d / 2 - .55, 1.86, .016, .84, { tint: C.fir, lm: 15, bevel: .006 });
  return { x, y: 0, w, h };
}

// A waiting bench with a spindle back and broad arms, facing the registers.
function bench(R: RoomSet) {
  const { k } = R;
  const wood = { tint: OAK, lm: 10, bevel: .008, skip: "" };
  k.at(-4.11, 0, .9, PI / 2, () => {
    shade(k, 0, 0, 0, 2.82, .53, 0, .6, .12);
    for (const x of [-1.34, 0, 1.34]) {
      for (const z of [-.19, .19]) k.box("oak", x, 0, z, .065, .42, .065, { ...wood, tint: TRIM, skip: "b" });
      k.box("oak", x, .346, 0, .065, .062, .42, wood);
      k.box("oak", x, .41, -.225, .065, .56, .066, wood);
      if (x) {
        k.box("oak", x, .45, .17, .058, .2, .056, wood);
        k.box("oak", x, .65, .025, .09, .04, .47, wood);
      }
    }
    for (const z of [-.193, .193]) k.box("oak", 0, .34, z, 2.66, .067, .046, wood);
    for (const z of [-.126, .034, .194]) k.box("oak", 0, .407, z, 2.8, .044, .155, { ...wood, off: [z, z] });
    for (let i = -10; i <= 10; i++) if (i) {
      const x = i * .122;
      turned(k, "oak", [x, .48, -.225], [x, .81, -.225],
        [[.015, 0], [.022, .14], [.012, .35], [.018, .78], [.014, 1]], 10, { tint: OAK, lm: 5 });
    }
    for (const y of [.435, .803]) k.box("oak", 0, y, -.225, 2.77, y < .5 ? .055 : .144, .05, wood);
  });
  R.solids.push([-4.39, -.5, -3.84, 2.3]);
}
