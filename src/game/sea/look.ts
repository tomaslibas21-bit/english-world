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
    { zenith: "#0f4fc2", mid: "#3d94ea", horizon: "#cfe6f0", sun: "#fffbe9", halo: "#c9b792", elevation: 13,
      ridgeFar: "#9fb6cf", ridgeNear: "#86a2bd", streak: "#ffffff", streaks: 0.32, cloud: "#ffffff",
      light: "#fff0d2", lightPower: 2.3, fillSky: "#e8f1f6", fillGround: "#8fb2c4", fill: 1.35 },
    { zenith: "#1e50bb", mid: "#eeb486", horizon: "#ffd595", sun: "#fff0bd", halo: "#ffa65a", elevation: 8,
      ridgeFar: "#a892b4", ridgeNear: "#93799e", streak: "#ffdcb8", streaks: 0.75, cloud: "#ffe6cf",
      light: "#ffd6a0", lightPower: 2.1, fillSky: "#e6dfe6", fillGround: "#a99aa8", fill: 1.3 },
    { zenith: "#28389a", mid: "#ec7f6c", horizon: "#ffa55e", sun: "#ffd894", halo: "#ff7440", elevation: 4,
      ridgeFar: "#8a6aa0", ridgeNear: "#735888", streak: "#ffb08e", streaks: 0.9, cloud: "#ffc7b2",
      light: "#ffbe8c", lightPower: 1.9, fillSky: "#d5c9e6", fillGround: "#a58aa0", fill: 1.26 },
  ],
  crest: { zenith: "#0f4fc2", mid: "#549ce5", horizon: "#f4dfbd", sun: "#ffe4b6", halo: "#edc28a", sunPower: 2.65, fill: 1.42 },
  sunAzimuth: 0.26,
  water: { deep: "#0a5a94", bright: "#2b9fca", foam: "#f4fbf8" },
  island: { sand: "#cdb892", green: ["#3f6f52", "#a8552f"], rock: "#7f7a78", trees: "pine" },
  sails: ["#ffffff", "#f6e9cf", "#e8553f"],
  coast: { walls: ["#f3ead8", "#b9523f", "#d9c9a8", "#8fa7b4", "#e7d3a1"], roofs: ["#5b4a44", "#7b3f35", "#3f4d57"], land: "#c9b48a", hills: "#b0683a" },
};

// Puerto Colibrí: Caribbean turquoise under a tall blue sky, then pink and violet.
const PUERTO_COLIBRI: SeaView = {
  sky: [
    { zenith: "#055fc4", mid: "#23ace0", horizon: "#cbe5e4", sun: "#fffbe9", halo: "#9b9479", elevation: 13,
      ridgeFar: "#9cc3cf", ridgeNear: "#7fb0b8", streak: "#ffffff", streaks: 0.23, cloud: "#ffffff",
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
  water: { deep: "#07677e", bright: "#219eaa", foam: "#f1faf3" },
  island: { sand: "#f0dcae", green: ["#3f9a62", "#6fb85e"], rock: "#8d8478", trees: "palm" },
  sails: ["#ffffff", "#ffd45c", "#ff6f61"],
  coast: { walls: ["#f0cb9f", "#eabda0", "#e9d8b6", "#cbd7c2", "#f3dec1"], roofs: ["#bc8665", "#aa684e", "#c29370"], land: "#d6bb87", hills: "#96ad9f" },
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
const CARIBBEAN_SAND = "#f7edd8";
const CARIBBEAN_LIMESTONE = "#ccc8b4";
const UP = new THREE.Vector3(0, 1, 0);
function shoreProfile(r: () => number) {
  return Array.from({ length: SHORE_SIDES }, (_, i) => {
    const a = i / SHORE_SIDES * Math.PI * 2, shape = 0.9 + r() * 0.18;
    return [Math.cos(a) * shape, Math.sin(a) * shape] as const;
  });
}

function shoreLayer(profile: readonly (readonly [number, number])[], start: number, end: number, low: number, high: number, from = 0, to = SHORE_SIDES, inset = 0) {
  const vertices: number[] = [];
  for (let i = from; i < to; i++) {
    const [x0, z0] = profile[i], [x1, z1] = profile[(i + 1) % SHORE_SIDES];
    const x = THREE.MathUtils.lerp(x0, x1, inset), z = THREE.MathUtils.lerp(z0, z1, inset);
    const u = THREE.MathUtils.lerp(x1, x0, inset), v = THREE.MathUtils.lerp(z1, z0, inset);
    vertices.push(x * start, low, z * start, x * end, high, z * end, u * start, low, v * start,
      u * start, low, v * start, x * end, high, z * end, u * end, high, v * end);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  return g;
}

function breakers(profile: ReturnType<typeof shoreProfile>, radius: number, shape: (g: THREE.BufferGeometry, y: number) => THREE.BufferGeometry, caribbean: boolean): Part[] {
  const pieces: Part[] = [[shape(shoreLayer(profile, radius * (caribbean ? 1.19 : 1.15), radius * 0.97, 0.18, 0.22), 0),
    caribbean ? "#66cfc1" : "#add5c8"]];
  for (let i = 0; i < SHORE_SIDES; i++) {
    const rim = radius * (i % 3 === 0 ? 1.08 : 1.125);
    pieces.push([shape(shoreLayer(profile, rim, radius * 1.015, 0.29, 0.27, i, i + 1, caribbean ? 0.11 : 0), 0),
      caribbean ? "#f2fff5" : i % 4 === 0 ? "#e2efdf" : "#f3f5e7"]);
  }
  return pieces;
}

function seaGrape(x: number, y: number, z: number, size: number, green: string): Part[] {
  return [
    [new THREE.CylinderGeometry(0.12, 0.22, 1.4, 5).scale(size, size, size).translate(x, y + 0.55 * size, z), "#9b8061"],
    [new THREE.IcosahedronGeometry(size, 0).scale(1.55, 0.75, 1.15).translate(x, y + 1.4 * size, z), green],
    [new THREE.IcosahedronGeometry(size, 0).scale(0.92, 0.63, 1.0).translate(x + size * 0.75, y + size, z + size * 0.44), "#548e54"],
  ];
}

function island(view: SeaView, r: () => number, x: number, z: number, radius: number, height: number, light = false): Part[] {
  const { sand, green, rock, trees } = view.island;
  const caribbean = trees === "palm";
  const stone = caribbean ? CARIBBEAN_LIMESTONE : rock;
  const stretch = 1.2 + r() * 0.7, spin = r() * Math.PI;
  const shape = (g: THREE.BufferGeometry, y: number) => at(g.scale(1, 1, stretch).rotateY(spin), x, y, z);
  const profile = shoreProfile(r);
  const layer = (radius0: number, radius1: number, y0: number, y1: number, paint: THREE.ColorRepresentation): Part =>
    [shape(shoreLayer(profile, radius * radius0, radius * radius1, y0, y1), 0), paint];
  const mineral = new THREE.Color(stone);
  const parts: Part[] = [
    ...breakers(profile, radius, shape, caribbean),
    layer(1.09, 0.88, -0.36, 0.82, caribbean ? CARIBBEAN_SAND : sand),
    layer(0.88, 0.82, 0.82, 1.04, caribbean ? "#ded4bb" : "#a18f79"),
    layer(0.82, 0.76, 1.04, height * 0.27, mineral.clone().multiplyScalar(0.83)),
    layer(0.76, 0.74, height * 0.27, height * 0.31, caribbean ? "#e7dfca" : "#b2a190"),
    layer(0.74, 0.62, height * 0.31, height * 0.54, stone),
    layer(0.62, 0.59, height * 0.54, height * 0.59, mineral.clone().multiplyScalar(0.84)),
    layer(0.59, 0.40, height * 0.59, height * 0.92, green[0]),
    layer(0.40, 0, height * 0.92, 0.8 + height, green[0]),
  ];
  for (let i = 0; i < Math.max(4, Math.round(radius / 3.4)); i++) {
    const a = r() * Math.PI * 2, d = radius * (0.12 + r() * 0.45);
    let up = height * (d < radius * 0.4 ? 0.91 : 0.60) - 0.25;
    if (caribbean) {
      // Follow the upper limestone slopes so low sea grape canopies sit above the terrain.
      const sector = (1.25 - a / (Math.PI * 2)) % 1 * SHORE_SIDES;
      const edge = Math.floor(sector);
      const rim = THREE.MathUtils.lerp(Math.hypot(...profile[edge]), Math.hypot(...profile[(edge + 1) % SHORE_SIDES]), sector - edge);
      const radial = d / (radius * rim);
      up = (radial < 0.4
        ? THREE.MathUtils.lerp(height + 0.8, height * 0.92, radial / 0.4)
        : THREE.MathUtils.lerp(height * 0.92, height * 0.59, (radial - 0.4) / 0.19)) - 0.23;
    }
    const plant = new THREE.Vector3(Math.sin(a) * d, up, Math.cos(a) * d * stretch).applyAxisAngle(UP, spin);
    const size = 0.63 + r() * 0.64;
    if (caribbean && i % 3 === 1) parts.push(...seaGrape(x + plant.x, plant.y, z + plant.z, size, green[1]));
    else parts.push(...tree(trees, r, x + plant.x, plant.y, z + plant.z, size, green[!caribbean && i % 5 === 0 ? 1 : 0]));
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

/** One sloping sandbank, with a deep inlet between the two seeded palapa groups. */
function sandLip(x0: number, x1: number, z: number) {
  const edge = [[x0 - 1600, -5], ...[
    [0.04, -5], [0.12, -8], [0.17, 12], [0.21, 14],
    // Broad water between the palapas. The shoulders keep both flanking palms on sand.
    [0.245, -7], [0.263, 36], [0.282, 42], [0.30, 18], [0.32, -6],
    [0.35, 7], [0.39, 9], [0.44, -6], [0.54, -5],
  ].map(([fraction, depth]) => [x0 + fraction * (x1 - x0), depth]), [x1 + 1600, -5]];
  const g = new THREE.PlaneGeometry(1, 1, edge.length - 1, 2);
  const p = g.attributes.position;
  edge.forEach(([x, depth], i) => {
    p.setXYZ(i, x, -1.6, z + depth);
    p.setXYZ(edge.length + i, x, 1.15, z + depth + 4);
    p.setXYZ(2 * edge.length + i, x, 0.8, z + 65);
  });
  g.computeVertexNormals();
  return g;
}

/** A low thatched hip over a stucco wall, with a broad eave visible against the sand. */
function shorePalapa(w: number, d: number, x: number, y: number, z: number): Part[] {
  const halfW = w / 2 + 2.2, halfD = d / 2 + 1.4, ridge = halfW * 0.42, rise = halfW * 0.47;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([
    -halfW, 0, -halfD, halfW, 0, -halfD, halfW, 0, halfD, -halfW, 0, halfD,
    -ridge, rise, 0, ridge, rise, 0,
  ], 3));
  g.setIndex([0, 4, 5, 0, 5, 1, 1, 5, 2, 2, 5, 4, 2, 4, 3, 3, 4, 0]);
  const thatch = g.toNonIndexed();
  thatch.computeVertexNormals();
  return [
    [at(new THREE.BoxGeometry(2 * halfW, 0.60, 2 * halfD), x, y + 0.30, z), "#785d40"],
    [at(thatch, x, y + 0.60, z), "#987246"],
  ];
}

/** The town from the sea: a strip of shore, low hills, a row of houses and trees, a church or a lighthouse. */
function coast(view: SeaView, r: () => number, { x0, x1, z, lighthouse }: Coast): Part[] {
  const { walls, roofs, land, hills } = view.coast, { green, trees } = view.island;
  const mid = (x0 + x1) / 2, wide = x1 - x0;
  const palms = trees === "palm";
  const parts: Part[] = [
    [palms ? sandLip(x0, x1, z) : at(new THREE.BoxGeometry(wide + 3200, 2.4, 70), mid, -0.4, z + 30), land],
    [at(new THREE.BoxGeometry(wide + 3400, 5, 160), mid, 0.6, z + 140), palms ? "#91a88e" : green[0]],
  ];
  for (let i = 0; i < 7; i++) {
    const x = mid + (i - 3) * (wide + 500) / 6 + (r() - 0.5) * 60, radius = 70 + r() * 80;
    parts.push([at(new THREE.CylinderGeometry(radius * 0.35, radius, 16 + r() * 26, 7).scale(1.6, 1, 1), x, 9, z + 150 + r() * 60), i % 2 ? hills : palms ? "#a5b8a5" : green[1]]);
  }
  let palapas = 0;
  for (let x = x0 + 6; x < x1 - 6;) {
    const w = 7 + r() * 9, tall = 4.5 + r() * 6.5, deep = 8 + r() * 6, back = z + 18 + r() * 30;
    if (r() < 0.78) {
      parts.push([at(new THREE.BoxGeometry(w, tall, deep), x + w / 2, 1 + tall / 2, back), walls[Math.floor(r() * walls.length)]]);
      const roof = roofs[Math.floor(r() * roofs.length)];
      if (palms && palapas < 2) {
        parts.push(...shorePalapa(w, deep, x + w / 2, 1 + tall, back));
        palapas++;
      } else {
        parts.push([at(new THREE.BoxGeometry(w + 0.8, 0.9, deep + 0.8), x + w / 2, 1.4 + tall, back), roof]);
      }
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
  const caribbean = view.island.trees === "palm";
  const r = rand(caribbean ? 3301 : 8123);
  const parts: Part[] = [];
  const rock = caribbean ? CARIBBEAN_LIMESTONE : view.island.rock;
  const islands = rich ? [...SEA_ISLANDS, [370, -210, 25, 13], [680, 220, 36, 16],
    [1060, -245, 38, 22], [1310, 260, 33, 20], [1590, -164, 28, 15], [2050, -330, 51, 24]] : SEA_ISLANDS;
  islands.forEach(([out, side, radius, height], i) => parts.push(...island(view, r, side, -out, radius, height, i === 2 || i === 8)));
  const stacks = rich ? [...SEA_STACKS, [260, 132, 3.2], [680, -103, 3.8], [860, 108, 4.5],
    [1250, 176, 5.1], [1590, -121, 3.6], [1830, 127, 4.3]] : SEA_STACKS;
  for (const [out, side, size] of stacks) {
    const profile = shoreProfile(r);
    const shape = (g: THREE.BufferGeometry, y: number) => g.scale(1, 1, 0.9).translate(side, y, -out);
    const stone = new THREE.Color(rock);
    parts.push(...breakers(profile, size, shape, caribbean));
    if (caribbean) parts.push([shape(shoreLayer(profile, size * 1.06, size, -0.20, 0.37), 0), CARIBBEAN_SAND]);
    parts.push(
      [shape(shoreLayer(profile, size, size * 0.83, caribbean ? 0.37 : -0.22, size * 0.45), 0), stone.clone().multiplyScalar(0.76)],
      [shape(shoreLayer(profile, size * 0.83, size * 0.77, size * 0.45, size * 0.57), 0), caribbean ? "#e7dfca" : "#aaa08f"],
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
