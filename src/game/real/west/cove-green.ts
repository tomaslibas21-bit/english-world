// Slate Cove. Loose things made before shaded() so even a leaf under a crag gets its share of the shade.
import * as THREE from "three";
import { RING_STAIRS as S } from "../../world/slateCovePlan";
import { type Kit, type V3, rng } from "../kit";
import { MORE } from "../more";
import { hex, mul } from "../street";

const Y = 0.1;
const cedar = hex("#ad8156"), grey = hex("#978370"), iron = hex("#494437");

// The first three steps have replacement timber treads. The rail follows the actual rise,
// out at the east stringer, so there's no new step in the game's walking surface.
function stair(k: Kit) {
  const d = (S.foot - S.top) / S.treads, rise = S.rise / S.treads;
  k.at(S.x, Y, S.foot, 0, () => {
    for (let i = 0; i < 3; i++) {
      const h = (i + 1) * rise, z = -i * d;
      k.box("wood", 0, h - .047, z - d / 2 + .033, 3.32, .066, d + .043,
        { tint: mul(cedar, [1.12, .91, 1][i]), bevel: .009 });
      for (const x of [-1.34, 0, 1.34]) for (const a of [.035, .226]) {
        k.lathe("steel", x, h + .019, z - a, [[.014, 0], [.011, .004], [0, .005]], 6, { tint: iron, noCast: true });
      }
    }
    const x = S.half - .135;
    for (let i = 0; i <= 4; i++) {
      const t = 4.5 * i, z = -t * d;
      k.box("wood", x, t * rise - .07, z, .105, 1.092, .105, { bevel: .009, tint: grey });
      k.box("steel", x, t * rise + .20, z, .117, .083, .117, { tint: iron });
      k.box("steel", x + .091, t * rise + .209, z, .09, .065, .065, { tint: iron });
    }
    const at = (t: number): V3 => [x, 1.062 + rise * t, -d * t];
    k.tube("wood", [at(-.68), at(-.65), at(18.65), at(18.68)], t => t === 0 || t === 1 ? .001 : .061, 10,
      { tint: mul(cedar, 1.23), rot: true });
  });
}

// A pair of trestles, salt-grey feet, rubbed seat and round coach bolts.
function seat(k: Kit) {
  k.at(-117.5, Y, -45.5, -3 * Math.PI / 4, () => {
    for (const side of [-.68, .68]) {
      for (const z of [-.18, .18]) k.box("wood", side, -.05, z, .097, .416, .1, { tint: grey, bevel: .008 });
      k.box("wood", side, .326, 0, .11, .083, .525, { tint: grey, bevel: .007, skip: "" });
      k.tube("steel", [[side, .34, -.19], [side, .412, -.273], [side, .91, -.377]], .041, 6, { tint: iron });
    }
    k.box("wood", 0, .218, -.18, 1.31, .092, .064, { tint: mul(grey, .72), skip: "" });
    for (let i = 0; i < 4; i++) {
      const z = .183 - i * .122;
      k.box("wood", 0, .406, z, 1.83, .052, .111, { tint: mul(cedar, .98 + i * .073), bevel: .007, skip: "" });
      for (const x of [-.68, .68]) k.lathe("steel", x, .458, z, [[.013, 0], [.01, .005], [0, .006]], 6, { tint: iron, noCast: true });
    }
    for (let i = 0; i < 3; i++) {
      const z = -.252 - i * .029, y = .538 + i * .136;
      k.box("wood", 0, y, z, 1.82, .12, .041, { tint: mul(cedar, 1.14 - i * .11), bevel: .008, skip: "" });
      for (const x of [-.68, .68]) k.tube("steel", [[x,y+.06,z+.02], [x,y+.06,z+.026], [x,y+.06,z+.029]],
        t => t === 1 ? .001 : .014, 7, { tint: iron, noCast: true });
    }
  });
}

MORE.coveNotice = { surf: "plain", bump: 0, env: .15, more: { key: "coveNotice" } };

function notice(k: Kit) {
  k.at(-118.55, Y, -50.08, 1.04, () => {
    k.box("wood", 0, -.052, 0, .105, 1.31, .102, { tint: grey, bevel: .009 });
    k.box("wood", 0, .83, .072, .98, .397, .057, { tint: grey, bevel: .012, skip: "" });
    k.rect("coveNotice", [-.47, .848, .102], [.94, 0, 0], [0, .36, 0], { pic: [0, 0, 1, 1], noCast: true });
  });
}

// Printed here, since the town's sign sheet is already finished when the cove is fetched.
export function* paintCove(mats: (name: string) => THREE.Material) {
  if (typeof document === "undefined") return;
  const c = document.createElement("canvas");
  c.width = 752; c.height = 288;
  const g = c.getContext("2d")!, r = rng(527);
  g.fillStyle = "#183d36"; g.fillRect(0, 0, 752, 288);
  g.fillStyle = g.strokeStyle = "#fff1cd"; g.lineWidth = 5;
  g.beginPath(); g.roundRect(15, 15, 722, 258, 22); g.stroke();
  g.font = "bold 84px Georgia, serif"; g.textAlign = "center";
  g.fillText("Please do not", 376, 120, 647);
  g.fillText("climb the stones", 376, 219, 665);
  for (const x of [36, 716]) {
    g.fillStyle = "#131f1b"; g.beginPath(); g.arc(x, 146, 10, 0, 6.29); g.fill();
    g.fillStyle = "#a7977b"; g.beginPath(); g.arc(x, 142, 8, 0, 6.29); g.fill();
  }
  g.fillStyle = "#dfd6b523";
  for (let i = 0; i < 460; i++) g.fillRect(r()*752, r()*288, 1+r()*16, r()*2);
  const m = mats("coveNotice") as THREE.MeshStandardMaterial, map = new THREE.CanvasTexture(c);
  map.anisotropy = 4;
  m.map = map;
  m.addEventListener("dispose", () => map.dispose());
  yield;
}

export function* coveGreen(k: Kit, phone: boolean) {
  stair(k);
  yield;
  seat(k); notice(k);
  yield;
}
