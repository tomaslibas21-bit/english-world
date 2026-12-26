// Things added to the light station since the beach was baked. Build in a
// separate kit, then borrow light from the surface they lie on (Kit.loose).
import { Kit, rng, type Piece, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { JETTY } from "@/game/real/town/rocks";
import { PAINT, sign } from "./house";
import { floats } from "./s2-pier";

const tau = 2 * Math.PI;
const hemp = hex("#c8b187");

function attach(k: Kit, extra: Kit, on: Piece, u: number, v: number) {
  for (const p of extra.pieces) {
    for (let i = 0; i < p.st.length; i += 2) {
      p.st[i] = u;
      p.st[i + 1] = v;
    }
    k.loose.push({ p, on });
  }
}

// The heads of the spikes and the checks running in from the end grain.
// The top face of a plank runs from south to north.
export function weatherBoard(k: Kit, top: Piece, i: number) {
  const r = rng(1037 + i), q = new Kit();
  const [left, y, south] = top.pos;
  for (const end of [0, top.h]) {
    const s = end ? -1 : 1;
    const x = left + .035 + r() * .065;
    const z = south - end;
    q.poly("drift", [x, y + .001, z], [1, 0, 0], [0, 0, -s],
      [[-.004, 0], [.002, .085], [0, .14 + r() * .35], [.009, .09], [.006, 0]], [],
      { tint: [.25, .22, .18], flip: s < 0, fine: true, noCast: true });
    for (const d of [.03, top.w - .03]) {
      const px = left + d + (r() - .5) * .013;
      const pz = z - s * (.19 + r() * .034);
      q.poly("steel", [px, y + .002, pz], [1, 0, 0], [0, 0, -1],
        Array.from({ length: 6 }, (_, j) => [.009 * Math.cos(j * tau / 6), .009 * Math.sin(j * tau / 6)]),
        [], { tint: hex("#594734"), fine: true, noCast: true });
    }
  }
  for (const p of q.pieces) {
    for (let j = 0; j < p.pos.length / 3; j++) {
      p.st[j * 2] = (p.pos[j * 3] - left) / top.w;
      p.st[j * 2 + 1] = (south - p.pos[j * 3 + 2]) / top.h;
    }
    k.loose.push({ p, on: top });
  }
}

// Bladderwrack hangs in dark ribbons below a broken collar of barnacles.
export function tideMark(k: Kit, post: Piece, x: number, z: number, lean: number) {
  const r = rng(Math.round(x * 31 - z * 101)), q = new Kit();
  const shell = hex("#dfd5ba");
  for (let j = 0; j < 7; j++) {
    q.at(x + lean * .5, .033 + .068 * r(), z, j * tau / 7 + r() * .3, () => {
      for (let i = 0; i < 6; i++) {
        const a = (r() - .5) * .085, h = r() * .074, w = .012 + r() * .016;
        q.tube("hammered", [[a, h, .126], [a, h + .004, .149], [a, h + .009, .149 + w * .6]],
          t => w * (1 - t * .61), 5, { tint: mul(shell, .48 + r() * .6), fine: true, pc: i > 2, noCast: true });
      }
      for (let i = 0; i < 4; i++) {
        const a = (i - 1.5) * .019, h = .16 + r() * .21, w = .009 + r() * .014;
        const row = (t: number, b: number, f: number): V3[] =>
          [-1, 1].map(s => [a * (1 + t) + s * f * w, .025 - t * h, b + s * .006]);
        q.grid("buntingCloth", [row(1, .187, .26), row(.61, .184, .8), row(.28, .205, 1), row(0, .128, .41)],
          { tint: hex(i % 2 ? "#525521" : "#72652c"), fine: true, noCast: true, pc: i > 1 });
      }
    });
  }
  attach(k, q, post, .5, .1);
}

// A soft rope fender on the outside of the landing, clear of the ladder.
// Alternate the direction of the strands over the old coir core.
export function fender(k: Kit, post: Piece, z: number) {
  const q = new Kit(), [x, , , , y] = JETTY;
  q.at(x - .128, y, z, 0, () => {
    q.tube("cloth", [[.205, .23, .102], [.08, .104, .04], [0, -.048, 0], [0, -.16, 0]],
      .023, 7, { tint: hemp });
    q.lathe("cloth", 0, -.64, 0, [[0, 0], [.076, .02], [.113, .094], [.113, .44], [.069, .51], [0, .53]],
      12, { tint: mul(hemp, .56) });
    for (let i = 0; i < 12; i++) {
      const s = i % 2 ? -1 : 1;
      const path = Array.from({ length: 13 }, (_, j): V3 => {
        const a = i * tau / 12 + s * j * tau / 32;
        const radius = (j === 0 || j === 12 ? .058 : .114) + .008 * s * Math.cos(j * Math.PI);
        return [radius * Math.cos(a), -.62 + j * .04, radius * Math.sin(a)];
      });
      q.tube("cloth", path, .018, 5, { tint: mul(hemp, .94 + .12 * s), fine: true });
    }
    for (const h of [-.607, -.142]) {
      q.lathe("cloth", 0, h, 0, [[.068, -.024], [.091, -.015], [.092, .019], [.066, .027]], 12,
        { tint: hex("#a38557") });
    }
  });
  attach(k, q, post, .75, .41);
}

// The windows keep their panes, glazing bars and light rectangles. Look
// through clear glass into shallow bays. Their splayed sides also close off
// the view at grazing angles, where a flat picture would give the game away.
export function lightWindows(k: Kit, walls: Piece[]) {
  let index = 0;
  for (const pane of walls) {
    if (pane.mat !== "glass" || pane.h < 1) continue; // leave the transom alone
    pane.mat = "pane";
    const q = new Kit(), w = pane.w, h = pane.h, side = index % 2 ? -1 : 1;
    const x = (pane.pos[0] + pane.pos[3]) / 2, z = (pane.pos[2] + pane.pos[5]) / 2;
    q.with({ noCast: true }, () => q.at(x, pane.pos[1], z, Math.atan2(pane.nor[0], pane.nor[2]), () => {
      const wall = hex(index % 2 ? "#716558" : "#597170");
      q.rect("trim", [-.88, -.5, -.91], [1.76, 0, 0], [0, h + .85, 0], { tint: wall });
      for (const s of [-1, 1]) {
        q.grid("trim", [-.5, h + .35].map(y => [[s * w / 2, y, .001], [s * .88, y, -.91]]),
          { tint: mul(wall, .72), flip: s > 0 });
      }
      for (const y of [-.5, h + .35]) {
        q.rect("wood", [-.88, y, 0], [1.76, 0, 0], [0, 0, -.91], { tint: [.42, .38, .32], flip: y > 0 });
      }
      // Gathered linen, with a binding a little below half height.
      for (const s of [-1, 1]) {
        const fold = (y: number, width: number, dz = 0): V3[] =>
          Array.from({ length: 13 }, (_, j) => [
            s * (w / 2 + .02 - j / 12 * width),
            y * h,
            -.098 + (.021 * Math.cos(j * Math.PI / 2) + .008 * Math.sin(j)) * width / .24 + dz,
          ]);
        const tie = .115 + .017 * s * side;
        q.grid("cloth", [fold(-.04, .23), fold(.42, tie), fold(.69, .18), fold(1.04, .28 + .03 * s * side)],
          { tint: hex("#e8d6b3"), flip: s > 0, shade: Array.from({ length: 13 }, (_, j) => .73 + .24 * Math.cos(j * Math.PI / 2)) });
        q.grid("cloth", [fold(.408, tie + .006, .006), fold(.439, tie + .005, .006)],
          { tint: hex("#885142"), flip: s > 0 });
      }
      // The reading shelf, logbooks and a brass lamp with a flared shade.
      q.box("wood", 0, .068, -.56, 1.15, .059, .45, { tint: [.48, .34, .24], skip: "" });
      for (let i = 0; i < 3; i++) {
        q.box("cloth", side * (-.213 + .022 * i), .127 + i * .06, -.513, .31 - i * .027, .059, .242,
          { tint: hex(["#834839", "#c79c61", "#32434b"][i]), fine: true });
      }
      if (index < 3) {
        const a = side * .112;
        q.lathe("lampBrass", a, .127, -.512, [[.13, 0], [.12, .042], [.042, .076], [.026, .35], [.064, .39]], 10,
          { tint: hex("#c18c4f") });
        q.lathe("milk", a, .48, -.512, [[0, 0], [.176, .01], [.102, .253], [0, .254]], 12,
          { tint: [1, .63, .28] });
        for (const [y, rad] of [[.49, .177], [.725, .106]]) {
          q.lathe("lampBrass", a, y, -.512, [[rad, 0], [rad, .014]], 12, { tint: hex("#ab7341") });
        }
      }
    }));
    attach(k, q, pane, .5, .52);
    index++;
  }
}

// The hoops sit proud of the curved oak staves. A copper downspout
// empties inside the open rim, above the dark water.
function rainBarrel(k: Kit) {
  const iron = hex("#393e3a"), copper = hex("#678878"), r = rng(103);
  for (let i = 0; i < 16; i++) {
    const row = (y: number, radius: number): V3[] => [i, i + .969].map(j =>
      [radius * Math.sin(j * tau / 16), y, radius * Math.cos(j * tau / 16)]);
    k.grid("drift", [row(0, .292), row(.41, .338), row(.876 + .013 * r(), .287), row(.88, .264), row(.73, .263)],
      { rot: true, tint: mul([.76, .59, .43], .7 + r() * .5), off: [r(), r()] });
  }
  k.lathe("gloss", 0, .738, 0, [[.28, 0], [0, 0]], 16, { tint: hex("#263c40") });
  for (const [h, rad] of [[.06, .308], [.29, .333], [.56, .331], [.773, .309]]) {
    k.lathe("steel", 0, h, 0, [[rad - .014, 0], [rad, .005], [rad, .044], [rad - .014, .048]], 16, { tint: iron });
  }
  k.tube("lampBrass", [[0, 3.19, -.195], [0, 3.02, -.195], [0, 2.84, -.401],
    [0, 1.324, -.401], [0, 1.084, -.107], [0, .99, -.107]], .045, 9, { tint: copper });
  for (const y of [1.43, 2.65]) {
    k.lathe("steel", 0, y, -.401, [[.052, 0], [.052, .034]], 9, { tint: iron });
    k.box("steel", 0, y, -.449, .18, .034, .032, { tint: iron });
  }
}

// A diamond-mesh net draped between two hooks. Both runs of twine
// share the sag of the headline and the belly where the wet net folds.
function dryingNet(k: Kit) {
  const cord = hex("#465347");
  const point = (u: number, v: number): V3 => [
    (u - .5) * (1.36 - .24 * v),
    2.38 - .16 * Math.sin(Math.PI * u) - v * (1.29 + .09 * Math.sin(9 * u)),
    .103 + v * (.12 + .068 * Math.cos(13 * u)),
  ];
  for (const u of [0, 1]) k.tube("steel", [[(u - .5) * 1.36, 2.38, 0], point(u, 0)], .017, 5);
  for (const v of [0, 1]) {
    k.tube("cloth", Array.from({ length: 13 }, (_, j) => point(j / 12, v)), .014, 5, { tint: hemp });
  }
  for (let i = 0; i < 7; i++) {
    const [x, y, z] = point(i / 6, 0);
    k.lathe("drift", x, y - .056, z, [[0, 0], [.04, .01], [.039, .1], [0, .112]], 7,
      { tint: [.99, .64, .29] });
  }
  for (const s of [1, -1]) for (let i = -9; i < 10; i++) {
    const line: V3[] = [];
    for (let j = Math.max(0, -i); j <= Math.min(10, 10 - i); j++) {
      const t = (i + j) / 10;
      line.push(point(s > 0 ? t : 1 - t, j / 10));
    }
    k.tube("cloth", line, .006, 3, { tint: cord, fine: true, noCast: true });
  }
}

export function station(k: Kit, walls: Piece[], x: number, y: number, z: number, w: number, d: number) {
  lightWindows(k, walls);
  const boards = walls.filter(p => p.mat === "clapboard");
  const front = boards.find(p => p.nor[2] > .99), west = boards.find(p => p.nor[0] < -.99);
  const rear = boards.find(p => p.nor[2] < -.99);
  if (front) {
    const q = new Kit();
    q.at(x, y, z, 0, () => {
      sign(q, .46, 2.65, 2.66, .406, "Harbor Light · 1871", PAINT.navy, PAINT.cream, .129);
      floats(q, 1.84, 1.82, 0, 3);
    });
    attach(k, q, front, .76, .68);
  }
  if (west) {
    const q = new Kit();
    q.at(x - w / 2 - .46, y, z - .62, -Math.PI / 2, () => rainBarrel(q));
    attach(k, q, west, .85, .27);
  }
  if (rear) {
    const q = new Kit();
    q.at(x, y, z - d, Math.PI, () => dryingNet(q));
    attach(k, q, rear, .5, .47);
  }
}
