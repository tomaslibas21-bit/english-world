// Maple Harbor Town Hall. The public counter is the one box in passportRoom.
import { HARBOR as C, brassSconce, milkPendant, sash } from "../maple/in-parts";
import { coastMap } from "../maple/in-art";
import { radiator } from "../maple/in-furniture";
import { agenda, colors, cork, flyer, openBook, passport, photograph, registerPage, request, schoolDial, survey, townSeal } from "../maple/r-town-hall";
import { framed, pot, table } from "./furniture";
import { snake } from "./greens";
import { plaque, SERIF } from "./letters";
import { coffers, papers, pens } from "./office";
import { ceiling, floor, line, THICK, wall } from "./parts";
import { hex, type Draw, type RoomSet, type RoomSpec, type V3 } from "./set";
import { turned } from "./shapes";
import { dish } from "./shapes2";
import { onFloor, roundShade, shade } from "./years";

const OAK = hex("#926341"), TRIM = hex("#603e29"), GREEN = hex("#386052");
const TOP = .96, Z = -1.3, PI = Math.PI;

export const townHall: RoomSpec = {
  id: "town-hall", face: "n", h: 4.1, views: { front: 20, back: 26, left: 18, right: 18 },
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
        yield; R.wall(side, k => {
          const x = q.x + q.w / 2;
          // Both sashes bear on the meeting rail.
          k.box("lacquer", x, q.y + q.h / 2 - .013, -.196, q.w, .016, .106,
            { tint: C.cream, lm: 8, skip: "" });
          if (side === "back") {
            const sections = 15, end = sections * .073 / 2;
            radiator(k, x, 0, sections);
            // Hexagonal plugs at the exposed ends of both pipes.
            for (const a of [x - end, x + end + .043]) for (const y of [.137, .685]) {
              turned(k, "brass", [a - .015, y, .145], [a + .015, y, .145],
                [[0, 0], [.037, 0], [.042, .16], [.042, .84], [.037, 1], [0, 1]], 6, { tint: C.brass, lm: 5 });
            }
            const u = x < R.w / 2 ? x - .26 : x + .19;
            pot(k, u, .015, .118, .186, hex("#a75738"), { y: q.y + .005 });
            snake(k, u, q.y + .168, .015, u < R.w / 2 ? .49 : .43, Math.round(u * 7), { tint: hex("#5c7139") });
          }
        });
      }
      R.wall(side, (k, length) => {
        line(k, length, 1.08, holes, [[0, 0], [.05, .01], [.064, .028], [.062, .046], [0, .046]], "oak", OAK);
        line(k, length, R.h - .18, [], [[0, -.12], [.024, -.11], [.031, -.063], [.095, -.026], [.1, 0]], "oak", TRIM);
      });
    }
    yield; floor(R, "floorboards", { tint: hex("#856445") });
    onFloor(k, "path", 0, 1.21, 4.08, 2.35, PI / 2 + .014, 1);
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
    yield; displays(R);
    yield; bulletin(R);
    yield; records(R);
  },
};

function displays(R: RoomSet) {
  const { k } = R;
  R.wall("left", () => {
    framed(k, 2.45, 2.18, 2.46, 1.61, R.pic(2.46, 1.61, survey, 607), TRIM, { f: .055, mount: .057, gloss: true });
    for (const x of [.66, 4.22]) brassSconce(R, x, 2.36, .86);
  });
  R.wall("front", () => {
    coastMap(R, 1.04, 1.93, 1.28);
    for (const [i, x] of [7.56, 8.36].entries()) {
      framed(k, x, 1.93, .61, .49, R.pic(.61, .49, photograph(i === 0), 850), TRIM, { f: .026, mount: .047, gloss: true });
    }
    framed(k, 4.5, 2.98, .46, .18, R.pic(.46, .18, plaque("EXIT", "#f7edd1", "#962f26", { size: .75, worn: 0 }), 550), TRIM, { f: .016 });
  });
  R.wall("right", () => {
    // The oak case and the opening for the brass pendulum under the octagonal head.
    const x = 6.215, y = 2.51;
    const wood = { tint: TRIM, lm: 9, bevel: .009, skip: "n" };
    k.box("oak", x, 1.54, .058, .462, .944, .116, wood);
    k.box("oak", x, 1.52, .072, .539, .056, .161, wood);
    k.box("oak", x, 1.48, .069, .484, .041, .135, wood);
    k.box("lacquer", x, 1.604, .115, .37, .702, .009, { tint: hex("#231f1a"), lm: 8 });
    k.box("brass", x, 1.826, .13, .021, .44, .016, { tint: C.brass, lm: 5, skip: "" });
    dish(k, "brass", x, 1.82, .12, [[.127, 0], [.127, .02], [.113, .032], [.097, .035], [.06, .048], [0, .051]],
      32, { tint: C.brass, lm: 9, flip: true });
    k.rect("pane-clean", [x - .189, 1.596, .178], [.378, 0, 0], [0, .62, 0], { noCast: true, lm: .5 });
    for (const s of [-1, 1]) k.box("oak", x + s * .208, 1.575, .145, .053, .682, .079, wood);
    k.box("oak", x, 1.567, .145, .46, .048, .079, wood);
    const rim = (r: number, z: number) => Array.from({ length: 9 }, (_, i): V3 => {
      const a = i * PI / 4 + PI / 8;
      return [x + r * Math.cos(a), y + r * Math.sin(a), z];
    });
    k.grid("oak", [rim(.432, 0), rim(.432, .148), rim(.412, .164), rim(.41, .18), rim(.391, .197), rim(.31, .197)],
      { tint: C.walnut, lm: 11 });
    dish(k, "brass", x, y, .19, [[.332, 0], [.328, .016], [.313, .021], [.305, .008]], 48,
      { tint: C.brass, lm: 7, flip: true });
    k.poly("pic-gloss", [x, y, .201], [1, 0, 0], [0, 1, 0], Array.from({ length: 48 }, (_, i) =>
      [.31 * Math.cos(i * PI / 24), .31 * Math.sin(i * PI / 24)]), [], { pic: R.pic(.62, .62, schoolDial, 620), lm: 12 });
  });
}

// A cut and tacked sheet curls a little at the free lower corners.
function bulletin(R: RoomSet) {
  R.wall("right", k => {
    const x = 4.19;
    framed(k, x, 2.016, 2.48, 1.33, R.pic(2.48, 1.33, cork, 305), TRIM, { f: .054 });
    const sign = plaque("PUBLIC NOTICES", "#1a4136", "#f7de99", { font: SERIF, size: .67, worn: .08 });
    framed(k, x, 2.91, 2.488, .25, R.pic(2.488, .25, sign, 320), TRIM, { f: .05 });
    const pin = (u: number, y: number, w: number, h: number, tilt: number, draw: Draw) => {
      const row = (v: number) => [-.5, -.43, 0, .4, .5].map((a): V3 => [
        x + u + a * w - v * tilt, y + v * h + a * tilt, .023 + (v > -.4 ? 0 : (v + .4) ** 2 * a ** 2 * 8),
      ]);
      const sheet = [-.5, -.46, -.39, .5].map(row);
      k.grid("pic", sheet, { pic: R.pic(w, h, draw, 720), lm: 15 });
      k.grid("plaster", sheet, { tint: C.cream, lm: 5, flip: true, noCast: true });
      for (const s of [-1, 1]) {
        dish(k, "lacquer", x + u + s * (w / 2 - .042) - tilt * .45, y + h / 2 - .046 + s * tilt * .44, .012,
          [[.006, 0], [.006, .015], [.015, .02], [.012, .032], [0, .036]], 10, { tint: C.madder, lm: 4, flip: true });
      }
    };
    pin(0, 2.02, .86, 1.14, 0, agenda);
    pin(-.826, 2.185, .585, .765, -.035, flyer(true));
    pin(.83, 2.185, .576, .754, .044, flyer(false));
    pin(-.824, 1.594, .54, .222, .009, plaque("Library books\nDonations welcome", "#d9e3cb", "#223831", { size: .4 }));
    pin(.823, 1.6, .535, .236, -.015, plaque("Volunteers\nWelcome", "#f7deab", "#432721", { size: .45 }));
  });
}

function records(R: RoomSet) {
  const { k } = R;
  table(k, 4.02, .93, -PI / 2, 2.24, .76, OAK, { h: .79, turned: true, legs: TRIM });
  R.solids.push([3.64, -.19, 4.4, 2.05]);
  k.at(4.02, .79, .93, -PI / 2, () => {
    shade(k, 0, 0, .05, .72, .465);
    k.at(0, 0, .05, -.062, () => openBook(R, [registerPage(false), registerPage(true)], .022, 880), .63);
    k.at(-.83, 0, -.152, 0, () => lamp(R), .84);
    shade(k, -.696, 0, .137, .227, .304);
    papers(k, -.696, 0, .137, .118, 7, { pic: R.pic(.21, .29, agenda, 1400), h: .29 });
    pens(k, -.47, 0, -.19, C.fir, 2);
    // Cloth boards and bands of gilt across the spines.
    shade(k, .779, 0, -.142, .435, .33);
    for (const [j, title] of ["Vital Records", "Town Meeting Minutes", "Building Permits"].entries()) {
      k.at(.779, j * .061, -.142, (j - 1) * .043, () => {
        const cloth = [C.madder, C.navy, C.fir][j];
        k.box("plaster", 0, .006, -.004, .41, .049, .288, { tint: C.cream, lm: 5 });
        for (const y of [0, .055]) k.box("leather", 0, y, 0, .43, .006, .31, { tint: cloth, lm: 6, bevel: .002, skip: "" });
        k.box("leather", 0, 0, .15, .434, .061, .016, { tint: cloth, lm: 7, bevel: .006, skip: "" });
        for (const x of [-.189, -.17, .17, .189]) k.box("brass", x, .002, .154, .006, .057, .013, { tint: C.brass, lm: 4 });
        k.rect("pic", [-.153, .01, .16], [.306, 0, 0], [0, .041, 0], { lm: 6,
          pic: R.pic(.306, .041, plaque(title, "#392722", "#f4d885", { font: SERIF, size: .64, worn: 0 }), 1500) });
      });
    }
    papers(k, .69, 0, .19, -.061, 9, { pic: R.pic(.233, .29, request, 1100), w: .233, h: .29 });
  });
}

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
    // Measure across the unfolded cloth. Keep the shading registered to the
    // same pleats on both tiers, even at the narrow top.
    const flat = { at: Array.from({ length: 37 }, (_, i) => i / 36), w: 1.22 };
    const folds: number[] = [];
    const rows = Array.from({ length: 17 }, (_, i) => flat.at.map((u): V3 => {
      const v = 1 - i / 16, fold = Math.sin(20 * u + side * (.4 + v * 1.2) + .46 * Math.sin(v * 7));
      folds.push(fold);
      const offset = (u - .5) * (.265 + .466 * Math.sin(v * 1.53)) + side * .03 * Math.sin(4 * v);
      return [offset, 2.891 - v * (2.31 + .11 * (u - .5) + .034 * fold), .091 + (.009 + .081 * v) * fold + .092 * v];
    }));
    const pic = R.pic(.76, 1.7, colors(side > 0), 492);
    k.grid("pic", rows, { pic, flat, lm: 14, shade: folds.map(f => 1 - .1 * (1 - f) ** 2) });
    k.grid("pic", rows, { pic, flat, lm: 8, shade: folds.map(f => 1 - .1 * (1 + f) ** 2), flip: true, noCast: true });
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
    k.box("oak", R.w / 2, h - .003, 0, w + .23, .114, .12, oak);
    k.box("oak", R.w / 2, h + .112, 0, w + .3, .032, .16, oak);
    for (const s of [-1, 1]) {
      const jamb = R.w / 2 + s * (w / 2 + .052);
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
      k.box("oak", x, .346, 0, .061, .062, .42, wood);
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
