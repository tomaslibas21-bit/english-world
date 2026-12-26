// Things added to the light station since the beach was baked. Build in a
// separate kit, then borrow light from the surface they lie on (Kit.loose).
import { Kit, rng, type Piece, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { JETTY } from "@/game/real/town/rocks";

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
