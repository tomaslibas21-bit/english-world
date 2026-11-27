import * as THREE from "three";
import { ROAD_EDITION } from "../../content/road";
import { farMaterial, lightFar } from "../kit/farShapes";
import type { SeaLook } from "../kit/openSea";
import type { OpenSky, SkyLook } from "../kit/openSky";
import { colourMerge, rand } from "../world/util";

// How the open water looks in each town: the sky from afternoon to sunset (the run's timer is the time of day), the
// water's colours, and what stands on the horizon — islands, sea stacks, sails, a freighter far out.

type Part = [THREE.BufferGeometry, THREE.ColorRepresentation];
export type SeaView = {
  sky: SkyLook[]; sunAzimuth: number; water: SeaLook;
  crest: { zenith: string; mid: string; horizon: string; sun: string; halo: string; sunPower: number; fill: number };
  island: { sand: string; green: [string, string]; rock: string; trees: "pine" | "palm" };
  sails: string[];
  /** The town seen from the sea: its walls, its roofs, the land behind it. */
  coast: { walls: string[]; roofs: string[]; land: string; hills: string };
};
/** Where the shore lies, measured from the point the run starts at (x to the right, z toward the land). */
export type Coast = { x0: number; x1: number; z: number; lighthouse?: { x: number; z: number } };

// Maple Harbor: a clear, cool New England afternoon that turns gold.
const MAPLE_HARBOR: SeaView = {
  sky: [
    { zenith: "#386fa9", mid: "#87b8cb", horizon: "#d7e5e7", sun: "#fffbe9", halo: "#a38e72", elevation: 13,
      ridgeFar: "#9fb6cf", ridgeNear: "#86a2bd", streak: "#ffffff", streaks: 0.32, cloud: "#ffffff",
      light: "#fff0d2", lightPower: 2.3, fillSky: "#e8f1f6", fillGround: "#8fb2c4", fill: 1.35 },
    { zenith: "#4b709c", mid: "#d8ad86", horizon: "#f3d2aa", sun: "#fff0bd", halo: "#dba16f", elevation: 8,
      ridgeFar: "#a892b4", ridgeNear: "#93799e", streak: "#ffdcb8", streaks: 0.75, cloud: "#ffe6cf",
      light: "#ffd6a0", lightPower: 2.1, fillSky: "#e6dfe6", fillGround: "#a99aa8", fill: 1.3 },
    { zenith: "#474c80", mid: "#cf897b", horizon: "#edb192", sun: "#ffd894", halo: "#d17f63", elevation: 4,
      ridgeFar: "#8a6aa0", ridgeNear: "#735888", streak: "#ffb08e", streaks: 0.9, cloud: "#ffc7b2",
      light: "#ffbe8c", lightPower: 1.9, fillSky: "#d5c9e6", fillGround: "#a58aa0", fill: 1.26 },
  ],
  crest: { zenith: "#0f4fc2", mid: "#549ce5", horizon: "#f4dfbd", sun: "#ffe4b6", halo: "#edc28a", sunPower: 2.65, fill: 1.42 },
  sunAzimuth: 0.26,
  water: { deep: "#155968", bright: "#458e96", foam: "#e9eee3" },
  island: { sand: "#cdb892", green: ["#3f6f52", "#a8552f"], rock: "#7f7a78", trees: "pine" },
  sails: ["#ffffff", "#f6e9cf", "#e8553f"],
  coast: { walls: ["#f3ead8", "#e8d9bd", "#d9c9a8"], roofs: ["#994d3b", "#824638", "#ab6048"], land: "#c9b48a", hills: "#a29987" },
};

// Puerto Colibrí: Caribbean turquoise under a tall blue sky, then pink and violet.
const PUERTO_COLIBRI: SeaView = {
  sky: [
    { zenith: "#055fc4", mid: "#23ace0", horizon: "#c9eef0", sun: "#fffbe9", halo: "#c9bd92", elevation: 13,
      ridgeFar: "#9cc3cf", ridgeNear: "#7fb0b8", streak: "#ffffff", streaks: 0.3, cloud: "#ffffff",
      light: "#fff1cf", lightPower: 2.35, fillSky: "#e3f4f3", fillGround: "#7fc3c4", fill: 1.35 },
    { zenith: "#2247b6", mid: "#f78a8e", horizon: "#ffb866", sun: "#fff0bd", halo: "#ff9558", elevation: 8,
      ridgeFar: "#a583b8", ridgeNear: "#8e6aa6", streak: "#ffc9b8", streaks: 0.75, cloud: "#ffe0d5",
      light: "#ffd09a", lightPower: 2.1, fillSky: "#e7d9e6", fillGround: "#a894b0", fill: 1.3 },
    { zenith: "#2b2788", mid: "#e04a90", horizon: "#ff8a4c", sun: "#ffd28c", halo: "#ff634a", elevation: 4,
      ridgeFar: "#7b5aa6", ridgeNear: "#664690", streak: "#ff9fa0", streaks: 0.9, cloud: "#ffb7c0",
      light: "#ffb68e", lightPower: 1.9, fillSky: "#d3c1e8", fillGround: "#9f80ac", fill: 1.26 },
  ],
  crest: { zenith: "#055fc4", mid: "#39b3df", horizon: "#ffe1bf", sun: "#ffdfad", halo: "#f4bd92", sunPower: 2.70, fill: 1.42 },
  sunAzimuth: -0.26,
  water: { deep: "#045f93", bright: "#17b2c2", foam: "#f6fffb" },
  island: { sand: "#f0dcae", green: ["#3f9a62", "#6fb85e"], rock: "#8d8478", trees: "palm" },
  sails: ["#ffffff", "#ffd45c", "#ff6f61"],
  coast: { walls: ["#f6a35c", "#ee6f86", "#5fc0b8", "#f6dc7a", "#fbf3e2"], roofs: ["#b5533c", "#c9683f", "#8f4a3a"], land: "#ecd9a8", hills: "#4f9a5e" },
};

export const SEA_VIEW: SeaView = (ROAD_EDITION.id as string) === "puerto-colibri" ? PUERTO_COLIBRI : MAPLE_HARBOR;

const at = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z);

function tree(kind: "pine" | "palm", r: () => number, x: number, y: number, z: number, size: number, green: string): Part[] {
  if (kind === "pine") return [
    [at(new THREE.CylinderGeometry(0.16 * size, 0.2 * size, 1.2 * size, 5), x, y + 0.6 * size, z), "#6b4a38"],
    [at(new THREE.ConeGeometry(1.25 * size, 2.6 * size, 6), x, y + 2.2 * size, z), green],
    [at(new THREE.ConeGeometry(0.9 * size, 2.1 * size, 6), x, y + 3.6 * size, z), green],
  ];
  const lean = (r() - 0.5) * 0.5, top = 4.2 * size;
  const parts: Part[] = [[at(new THREE.CylinderGeometry(0.12 * size, 0.2 * size, top, 5).rotateZ(lean), x - Math.sin(lean) * top / 2, y + top / 2, z), "#8f7354"]];
  const hx = x - Math.sin(lean) * top, hy = y + Math.cos(lean) * top;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + r();
    const frond = new THREE.ConeGeometry(0.42 * size, 2.5 * size, 3).rotateZ(Math.PI / 2 + 0.45).translate(1.1 * size, -0.25 * size, 0).rotateY(a);
    parts.push([at(frond, hx, hy, z), green]);
  }
  return parts;
}

export const SEA_ISLANDS = [
  [210, -64, 13, 6], [430, 82, 20, 9], [640, -150, 34, 16], [820, 58, 11, 5], [980, 190, 42, 20],
  [1180, -92, 22, 10], [1420, 120, 18, 8], [1500, -260, 60, 26], [1760, -70, 15, 7],
  [1900, 240, 52, 22], [2300, 30, 70, 30],
] as const;
export const SEA_STACKS = [[120, 38, 2.2], [330, -40, 3], [545, 36, 2.6], [760, -44, 3.4],
  [1090, 46, 3], [1330, -38, 2.4], [1640, 42, 3.2]] as const;

const SHORE_SIDES = 14;
const UP = new THREE.Vector3(0, 1, 0);
function shoreProfile(r: () => number) {
  return Array.from({ length: SHORE_SIDES }, (_, i) => {
    const a = i / SHORE_SIDES * Math.PI * 2, shape = 0.9 + r() * 0.18;
    return [Math.cos(a) * shape, Math.sin(a) * shape] as const;
  });
}

function shoreLayer(profile: readonly (readonly [number, number])[], start: number, end: number, low: number, high: number, from = 0, to = SHORE_SIDES) {
  const vertices: number[] = [];
  for (let i = from; i < to; i++) {
    const [x, z] = profile[i], [u, v] = profile[(i + 1) % SHORE_SIDES];
    vertices.push(x * start, low, z * start, x * end, high, z * end, u * start, low, v * start,
      u * start, low, v * start, x * end, high, z * end, u * end, high, v * end);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  return g;
}

function breakers(profile: ReturnType<typeof shoreProfile>, radius: number, shape: (g: THREE.BufferGeometry, y: number) => THREE.BufferGeometry): Part[] {
  const pieces: Part[] = [[shape(shoreLayer(profile, radius * 1.15, radius * 0.97, 0.18, 0.22), 0), "#add5c8"]];
  for (let i = 0; i < SHORE_SIDES; i++) {
    const rim = radius * (i % 3 === 0 ? 1.08 : 1.125);
    pieces.push([shape(shoreLayer(profile, rim, radius * 1.015, 0.29, 0.27, i, i + 1), 0),
      i % 4 === 0 ? "#e2efdf" : "#f3f5e7"]);
  }
  return pieces;
}

function island(view: SeaView, r: () => number, x: number, z: number, radius: number, height: number, light = false): Part[] {
  const { sand, green, rock, trees } = view.island;
  const stretch = 1.2 + r() * 0.7, spin = r() * Math.PI;
  const shape = (g: THREE.BufferGeometry, y: number) => at(g.scale(1, 1, stretch).rotateY(spin), x, y, z);
  const profile = shoreProfile(r);
  const layer = (radius0: number, radius1: number, y0: number, y1: number, paint: THREE.ColorRepresentation): Part =>
    [shape(shoreLayer(profile, radius * radius0, radius * radius1, y0, y1), 0), paint];
  const mineral = new THREE.Color(rock);
  const parts: Part[] = [
    ...breakers(profile, radius, shape),
    layer(1.09, 0.88, -0.36, 0.82, sand),
    layer(0.88, 0.82, 0.82, 1.04, "#a18f79"),
    layer(0.82, 0.76, 1.04, height * 0.27, mineral.clone().multiplyScalar(0.83)),
    layer(0.76, 0.74, height * 0.27, height * 0.31, "#b2a190"),
    layer(0.74, 0.62, height * 0.31, height * 0.54, rock),
    layer(0.62, 0.59, height * 0.54, height * 0.59, mineral.clone().multiplyScalar(0.84)),
    layer(0.59, 0.40, height * 0.59, height * 0.92, green[0]),
    layer(0.40, 0, height * 0.92, 0.8 + height, green[0]),
  ];
  for (let i = 0; i < Math.max(4, Math.round(radius / 3.4)); i++) {
    const a = r() * Math.PI * 2, d = radius * (0.12 + r() * 0.45);
    const up = height * (d < radius * 0.4 ? 0.91 : 0.60) - 0.25;
    const plant = new THREE.Vector3(Math.sin(a) * d, up, Math.cos(a) * d * stretch).applyAxisAngle(UP, spin);
    parts.push(...tree(trees, r, x + plant.x, plant.y, z + plant.z, 0.63 + r() * 0.64, green[trees === "pine" && i % 5 === 0 ? 1 : 0]));
  }
  for (let i = 0; i < 6; i++) {
    const a = r() * Math.PI * 2, d = radius * (0.8 + r() * 0.035), scale = 0.48 + r() * 0.55;
    const tuft = new THREE.ConeGeometry(scale * 0.52, scale, 3).rotateZ(0.18).translate(Math.cos(a) * d, 0, Math.sin(a) * d);
    parts.push([shape(tuft, 1.12), i % 2 ? "#658164" : "#869167"]);
  }
  if (light) {
    const y = 0.8 + height;
    parts.push([at(new THREE.CylinderGeometry(0.75, 1.15, 7, 8), x, y + 3.5, z), "#fbf6ea"],
      [at(new THREE.CylinderGeometry(0.96, 1.02, 1.5, 8), x, y + 3.4, z), "#d6453c"],
      [at(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 6), x, y + 7.5, z), "#ffe9a8"],
      [at(new THREE.ConeGeometry(0.95, 1.1, 8), x, y + 8.6, z), "#3d4a57"]);
  }
  return parts;
}

function sailboat(x: number, z: number, heading: number, size: number, sail: string, jib: string): Part[] {
  const place = (g: THREE.BufferGeometry, color: string): Part => [at(g.scale(size, size, size).rotateY(heading), x, -0.25, z), color];
  const tri = (pts: number[][]) => {
    const g = new THREE.BufferGeometry().setFromPoints([...pts, pts[0], pts[2], pts[1]].map(([px, py, pz]) => new THREE.Vector3(px, py, pz)));
    g.computeVertexNormals();
    return g;
  };
  return [
    place(new THREE.CylinderGeometry(1.15, 0.7, 1.1, 6).scale(1, 1, 3.4).translate(0, 0.45, 0), "#f4efe6"),
    place(new THREE.BoxGeometry(1.5, 0.22, 6.4).translate(0, 1.02, 0), "#2f6f8f"),
    place(new THREE.CylinderGeometry(0.07, 0.09, 10, 5).translate(0, 6, 0.6), "#6b5a4c"),
    place(tri([[0, 1.9, 0.45], [0, 10.6, 0.5], [0, 1.9, -3.9]]), sail),
    place(tri([[0, 1.6, 0.85], [0, 9.2, 0.7], [0, 1.4, 3.6]]), jib),
  ];
}

function freighter(x: number, z: number, heading: number): Part[] {
  const place = (g: THREE.BufferGeometry, color: string): Part => [at(g.rotateY(heading), x, -0.25, z), color];
  const parts: Part[] = [
    place(new THREE.BoxGeometry(11, 5, 78).translate(0, 2.2, 0), "#32465a"),
    place(new THREE.BoxGeometry(11.2, 1.2, 78.2).translate(0, 0.4, 0), "#b6453a"),
    place(new THREE.BoxGeometry(9, 9, 9).translate(0, 9, -30), "#f1ece2"),
    place(new THREE.CylinderGeometry(1.5, 1.7, 5, 8).translate(0, 15.5, -32), "#d6453c"),
  ];
  const stack = ["#d98b3a", "#3f8f8a", "#c9c2b4", "#b6453a", "#4c6f9c"];
  for (let i = 0; i < 6; i++) parts.push(place(new THREE.BoxGeometry(9.4, 3 + (i * 7 % 3) * 2.2, 8.6).translate(0, 6.2 + (i * 7 % 3) * 1.1, -18 + i * 9.6), stack[i % stack.length]));
  return parts;
}

function shoreMaple(x: number, z: number, size: number, crown: string): Part[] {
  return [
    [at(new THREE.BoxGeometry(size, size * 3.6, size), x, 1 + size * 1.8, z), "#796455"],
    [at(new THREE.IcosahedronGeometry(size * 2.5).scale(1.24, 1, 1), x, size * 5, z), crown],
  ];
}

function mapleWharf(mid: number, wide: number, z: number, land: string): Part[] {
  const x = mid - wide * 0.16, half = wide * 0.095;
  // Trace two coves beside the wharf. Extrude the whole bank so its waterline is continuous.
  const left = mid - wide / 2 - 1600, right = mid + wide / 2 + 1600;
  const bank = new THREE.Shape();
  bank.moveTo(left, 5);
  for (const [along, depth] of [[-2, -5], [-1.6, 9], [-1.1, 9], [-0.8, 1], [0.7, 1], [1.12, 14], [1.7, 14], [2, -5]]) {
    bank.lineTo(x + along * half, -depth);
  }
  bank.lineTo(right, 5); bank.lineTo(right, -65); bank.lineTo(left, -65); bank.closePath();
  const bankGeo = new THREE.ExtrudeGeometry(bank, { depth: 2.4, bevelEnabled: false }).rotateX(-Math.PI / 2);
  const parts: Part[] = [
    [at(bankGeo, 0, -1.6, z), land],
    [at(new THREE.BoxGeometry(2 * half, 1.5, 13), x, 3.45, z - 4.5), "#556272"],
  ];
  for (const along of [-0.92, 0, 0.92]) {
    parts.push([at(new THREE.BoxGeometry(2.8, 4, 11), x + along * half, 0.7, z - 4.5), "#495361"]);
  }
  parts.push(...shoreMaple(x - half * 0.83, z + 53, 2.65, "#be7941"),
    ...shoreMaple(x + half * 0.23, z + 63, 3.1, "#c99552"),
    ...shoreMaple(x + half * 1.05, z + 48, 2.4, "#be7941"));
  return parts;
}

/** The town from the sea: a strip of shore, low hills, a row of houses and trees, a church or a lighthouse. */
function coast(view: SeaView, r: () => number, { x0, x1, z, lighthouse }: Coast): Part[] {
  const { walls, roofs, land, hills } = view.coast, { green, trees } = view.island;
  const mid = (x0 + x1) / 2, wide = x1 - x0;
  const maple = trees === "pine";
  const parts: Part[] = maple ? mapleWharf(mid, wide, z, land)
    : [[at(new THREE.BoxGeometry(wide + 3200, 2.4, 70), mid, -0.4, z + 30), land]];
  parts.push([at(new THREE.BoxGeometry(wide + 3400, 5, 160), mid, 0.6, z + 140), maple ? "#898f7e" : green[0]]);
  for (let i = 0; i < 7; i++) {
    const x = mid + (i - 3) * (wide + 500) / 6 + (r() - 0.5) * 60, radius = 70 + r() * 80;
    parts.push([at(new THREE.CylinderGeometry(radius * 0.35, radius, 16 + r() * 26, 7).scale(1.6, 1, 1), x, 9, z + 150 + r() * 60), i % 2 ? hills : maple ? "#afa391" : green[1]]);
  }
  let foregroundShed = false;
  for (let x = x0 + 6; x < x1 - 6;) {
    const w = 7 + r() * 9, tall = 4.5 + r() * 6.5, deep = 8 + r() * 6, back = z + 18 + r() * 30;
    if (r() < 0.78) {
      const wall = walls[Math.floor(r() * walls.length)], roof = roofs[Math.floor(r() * roofs.length)];
      const body = new THREE.BoxGeometry(w, tall, deep);
      if (maple) {
        const forward: boolean = !foregroundShed && x + w / 2 >= mid - wide * 0.16;
        const depth = forward ? z + 10 : back;
        foregroundShed ||= forward;
        // Turn the ridge slightly to show both a gable end and the seaward slope.
        const pitch = new THREE.Shape();
        pitch.moveTo(-w / 2 - 0.5, 0); pitch.lineTo(0, w * 0.48); pitch.lineTo(w / 2 + 0.5, 0); pitch.closePath();
        const gable = new THREE.ExtrudeGeometry(pitch, { depth: deep + 1, bevelEnabled: false }).translate(0, 0, -(deep + 1) / 2);
        const angle = (tall - 7) * 0.09;
        parts.push([at(body.rotateY(angle), x + w / 2, 1 + tall / 2, depth), wall],
          [at(gable.rotateY(angle), x + w / 2, tall + 1, depth), roof]);
        if (forward) {
          // Large, seaward-facing openings survive the long approach across the bay.
          const opening = (width: number, height: number, u: number, y: number, color: string) => {
            const panel = new THREE.PlaneGeometry(width, height).rotateY(Math.PI)
              .translate(u, y, -deep / 2 - 0.04).rotateY(angle);
            parts.push([at(panel, x + w / 2, 1, depth), color]);
          };
          opening(w * 0.30, tall * 0.68, -w * 0.15, tall * 0.34, "#405258");
          opening(w * 0.19, tall * 0.25, w * 0.25, tall * 0.51, "#647f87");
          opening(w * 0.22, tall * 0.045, w * 0.25, tall * 0.35, "#bcac8e");
        }
      } else {
        parts.push([at(body, x + w / 2, 1 + tall / 2, back), wall],
          [at(new THREE.BoxGeometry(w + 0.8, 0.9, deep + 0.8), x + w / 2, 1.4 + tall, back), roof]);
      }
    } else if (maple) {
      const size = 1.8 + r() * 1.2, crown = r() < 0.5 ? "#be7941" : "#c99552";
      parts.push(...shoreMaple(x + w / 2, back, size, crown));
    } else parts.push(...tree(trees, r, x + w / 2, 1, back, 1.8 + r() * 1.2, green[Math.floor(r() * 2)]));
    x += w + 1.5 + r() * 7;
  }
  // one tall landmark in the middle of town
  const tower = mid + wide * 0.12;
  parts.push([at(new THREE.BoxGeometry(6, 19, 6), tower, 10.5, z + 44), walls[0]],
    [at(new THREE.ConeGeometry(4.8, 7, 4).rotateY(Math.PI / 4), tower, 23.5, z + 44), roofs[1]]);
  if (lighthouse) {
    const { x, z: lz } = lighthouse;
    parts.push([at(new THREE.CylinderGeometry(15, 19, 3.4, 9), x, 0.6, lz), view.island.rock],
      [at(new THREE.CylinderGeometry(1.5, 2.3, 15, 8), x, 9.8, lz), "#fbf6ea"],
      [at(new THREE.CylinderGeometry(1.95, 2.05, 3.2, 8), x, 9, lz), "#d6453c"],
      [at(new THREE.CylinderGeometry(1.3, 1.3, 2.2, 6), x, 18.4, lz), "#ffe9a8"],
      [at(new THREE.ConeGeometry(2, 2.2, 8), x, 20.6, lz), "#3d4a57"]);
  }
  return parts;
}

/** Everything on the horizon as one mesh, laid out from the point where the run starts and heads out along -z:
 *  near stacks and islets to pass close by, bigger islands farther off on both sides, sails between them and a
 *  freighter on the skyline; behind, the town's shore for the moment you turn back. Add it at the start point. */
export function seaHorizon(sky: OpenSky, shore?: Coast, view = SEA_VIEW, rich = false) {
  const r = rand(view.island.trees === "palm" ? 3301 : 8123);
  const parts: Part[] = [];
  const { rock } = view.island;
  const islands = rich ? [...SEA_ISLANDS, [370, -210, 25, 13], [680, 220, 36, 16],
    [1060, -245, 38, 22], [1310, 260, 33, 20], [1590, -164, 28, 15], [2050, -330, 51, 24]] : SEA_ISLANDS;
  islands.forEach(([out, side, radius, height], i) => parts.push(...island(view, r, side, -out, radius, height, i === 2 || i === 8)));
  const stacks = rich ? [...SEA_STACKS, [260, 132, 3.2], [680, -103, 3.8], [860, 108, 4.5],
    [1250, 176, 5.1], [1590, -121, 3.6], [1830, 127, 4.3]] : SEA_STACKS;
  for (const [out, side, size] of stacks) {
    const profile = shoreProfile(r);
    const shape = (g: THREE.BufferGeometry, y: number) => g.scale(1, 1, 0.9).translate(side, y, -out);
    const stone = new THREE.Color(rock);
    parts.push(...breakers(profile, size, shape),
      [shape(shoreLayer(profile, size, size * 0.83, -0.22, size * 0.45), 0), stone.clone().multiplyScalar(0.76)],
      [shape(shoreLayer(profile, size * 0.83, size * 0.77, size * 0.45, size * 0.57), 0), "#aaa08f"],
      [shape(shoreLayer(profile, size * 0.77, size * 0.53, size * 0.57, size * 1.47), 0), rock],
      [shape(shoreLayer(profile, size * 0.53, 0, size * 1.47, size * 1.55), 0), stone.clone().lerp(new THREE.Color("#c9b6a5"), 0.27)]);
  }
  const [main, cream, bold] = view.sails;
  const boats: [number, number, number, number, string, string][] = [
    [300, 120, 1.9, 1.1, main, cream], [520, -95, 2.4, 2.2, cream, bold], [900, -60, 2.1, 0.8, main, bold],
    [1050, 110, 2.6, 2.6, bold, main], [1500, 70, 2.2, 1.4, main, cream], [1700, -150, 2.8, 2.0, cream, main],
  ];
  for (const [out, side, heading, size, sail, jib] of boats) parts.push(...sailboat(side, -out, heading, size, sail, jib));
  parts.push(...freighter(-420, -1250, 1.35), ...freighter(520, -2100, -1.2));
  // Preserve the original harbour layout even as the offshore scenery changes density.
  if (shore) parts.push(...coast(view, rand(view.island.trees === "pine" ? 0x13414629 : 0xa5615673), shore));
  const material = farMaterial(260, 2300, 0.86);
  const mesh = new THREE.Mesh(colourMerge(parts), material);
  mesh.frustumCulled = false;
  mesh.name = "sea-horizon";
  lightFar(material, sky.haze, sky.light);
  return mesh;
}
