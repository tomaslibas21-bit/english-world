// The photo walk's scattered subjects. Keep them out of the packed town and use one
// model per kind. Coordinates are in the town's frame, including the pavement height.
import * as THREE from "three";
import type { PhotoSpot } from "../../../content/townQuests";
import { Kit, type V3 } from "../kit";
import { materials, type Look } from "../materials";
import { hex } from "../street";
import { groundY, WALK_Y } from "../town/ground";
import { hydrant } from "../town/props";
import { pumpkin } from "./garden";
import { trees } from "./planting";

type Place = [x: number, y: number, z: number, scale?: number, turn?: number];

// The north-south roads cut through the old marks. At Oak and Bridge the
// nearest free kerbs already have hydrants (town/props.ts). Keep the lowered
// corners clear and add the missing east-side hydrant on Wharf Street.
const plugs: Place[] = [[-62.6, WALK_Y, -2.3, 1, Math.PI]];
const hydrants: Place[] = [...plugs, [-7.2, WALK_Y, -2.3], [44, WALK_Y, -14.2], [-78, WALK_Y, 43], [62.6, WALK_Y, 43.2]];
const shades: Place[] = [[-60, 0, -68], [39.75, 0, -67], [69.5, 0, -68]];
const gourds: Place[] = [], pots: Place[] = [];
// Two on a shop step. Some of the old steps are under the shop wall or a barrel now.
for (const [x, z, y = WALK_Y] of [
  [-54.15, -15.44, 0.25], [-89.05, -0.04], [-59.65, -0.78], [-42.35, -0.84],
  [-24.95, -0.04], [-10.75, -0.04], [30.95, 0.06], [84.95, 0.06], [113.65, 11.55, 0.14],
  [-29.1, -72.65, 0.3], [-54.35, -46.72], [-16.85, 48.58], [-14.15, 29.12],
]) {
  const side = x < 0 && y !== 0.25 ? -1 : 1;
  gourds.push([x, y, z, 1.38], [x + 0.41 * side, y, z, 1]);
  pots.push([x - 0.43 * side, y, z]);
}
// Three on Oak Avenue, stems pointing different ways.
for (const [x, z, side] of [[-56.4, 44.8, -1], [-27.6, 44.8, 1], [19.6, 46.3, -1], [87.6, 46.3, -1], [105.6, 46.3, -1]]) {
  gourds.push([x, WALK_Y, z, 1.55], [x + side * 0.42, WALK_Y, z - 0.1, 1], [x - side * 0.4, WALK_Y, z - 0.25, 1.18]);
  pots.push([x - side * 0.47, WALK_Y, z + 0.18]);
}
// The first harvest display already has a pile of pumpkins. Across the aisle
// from it the honey stall has room behind its trestles for a second pile.
for (const [x, z] of [[11.65,-41.45],[16.4,-41.5],[23.65,-42.45],[28.4,-42.5],[35.65,-41.45],[40.4,-41.5],[43.65,-35.45],[48.4,-35.5],
  [31.3,-44.1],[32.75,-44.05],[32,-44.1],[31.65,-44.48],[32.4,-44.47],[32.2,-43.67],
  [12.2,-27.25],[12.62,-27.15],[13,-26.9]]) gourds.push([x, WALK_Y, z, 1.12 + 0.32 * (x % 1)]);

function nearest(x: number, z: number, places: Place[]) {
  const d = (p: Place) => Math.hypot(p[0] - x, p[2] - z);
  return places.reduce((a, b) => d(a) < d(b) ? a : b);
}

/** Match the old camera marks to these stands, including those already in the bake. */
export function smallPlace({ id, x, z }: PhotoSpot) {
  if (id === "maple") {
    // Some wells now hold oaks, birches or pines. Read the planting plan
    // after all districts have registered their trees.
    const maples = trees.filter(t => t[2] === "maple");
    const distance = (t: typeof maples[number]) => Math.hypot(t[0] - x, t[1] - z);
    const [X, Z, , scale] = maples.reduce((a, b) => distance(a) < distance(b) ? a : b);
    return { x: X, y: 3.2 * scale, z: Z };
  }
  if (id === "hydrant") {
    const [X, y, Z] = nearest(x, z, hydrants);
    return { x: X, y: y + 0.39, z: Z };
  }
  if (id === "umbrella") {
    const [X, , Z] = nearest(x, z, [...shades, [-80, 0, -69.2]]);
    return { x: X, y: 2.2, z: Z };
  }
  if (id === "pumpkin") {
    if (Math.abs(x - 20) < 1.6 && z < -42) return { x: 20, y: 0.41, z: -42.28 };
    const [X, y, Z, scale = 1] = nearest(x, z, gourds);
    return { x: X, y: y + scale * 0.115, z: Z };
  }
}

// Eight gores of striped sailcloth, the scalloped valance turned over the ribs.
function parasol(k: Kit) {
  const oak = hex("#a87d4b"), cream = hex("#fff2db"), red = hex("#aa3931");
  k.lathe("wood", 0, 0, 0, [[0.033, -0.1], [0.033, 2.64], [0.06, 2.65], [0.049, 2.705], [0, 2.735]], 10, { tint: oak });
  for (let i = 0; i < 8; i++) {
    const row = (r: number, fall = 0): V3[] => Array.from({ length: 5 }, (_, j) => {
      const a = (i + j / 4) * Math.PI / 4, dip = Math.sin(j * Math.PI / 4), d = r * (1.45 - 0.056 * dip);
      return [Math.cos(a) * d, 2.64 - r * (0.32 + r * 0.28 + 0.06 * dip) - fall * (0.6 + 0.4 * dip), Math.sin(a) * d];
    });
    k.grid("buntingCloth", [row(0.02), row(0.43), row(0.84), row(1), row(1, 0.14)], { tint: i % 2 ? red : cream });
    k.grid("buntingCloth", [row(1, 0.14), row(1, 0.17)], { tint: cream });
    const rib = [0, 0.43, 0.84, 1].map((r) => row(r)[0]);
    k.tube("wood", rib, 0.015, 5, { tint: oak });
    k.tube("wood", [[0, 1.94, 0], rib[1]], 0.012, 4, { tint: oak });
  }
}

function asters(k: Kit) {
  k.lathe("trim", 0, 0, 0, [[0.114, 0], [0.159, 0.192], [0.178, 0.196], [0.178, 0.242], [0.142, 0.242], [0, 0.23]], 14, { tint: hex("#a25338") });
  k.lathe("trim", 0, 0, 0, [[0.125, 0.23], [0.181, 0.295], [0.127, 0.368], [0, 0.39]], 12, { tint: hex("#415227") });
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 20) * 0.19, x = r * Math.cos(a), z = r * Math.sin(a), y = 0.417 - r * r * 2.7;
    const ring = (radius: number, h: number): V3[] => Array.from({ length: 17 }, (_, j) => {
      const d = radius * (j % 2 ? 0.61 : 1);
      return [x + d * Math.cos(j * Math.PI / 8), y + h, z - d * Math.sin(j * Math.PI / 8)];
    });
    k.grid("trim", [ring(0.011, -0.051), ring(0.051, 0.013), ring(0.014, 0)], { tint: hex(i % 3 ? "#ad71b8" : "#efd6f5") });
    k.lathe("trim", x, y, z, [[0.014, -0.005], [0, 0.013]], 6, { tint: hex("#f7b441") });
  }
}

export function photoSmall(look: Look) {
  const group = new THREE.Group(), phone = look.tier === "phone";
  const mat = materials({ ...look, lightMap: null, open: true });
  const instances = (name: string, sites: Place[], shape: (k: Kit) => void, reach: number) => {
    const k = new Kit();
    shape(k);
    const model = k.build(mat, 2048, 0, phone, phone);
    // Keep the sphere of each batch local so that the street detail pass can
    // put away a whole block of small things when we cross town.
    const blocks = new Map<number, Place[]>();
    for (const p of sites) {
      const key = Math.floor(p[0] / 32) + 32 * Math.floor(p[2] / 32);
      if (!blocks.has(key)) blocks.set(key, []);
      blocks.get(key)!.push(p);
    }
    for (const block of blocks.values()) for (const m of model.children as THREE.Mesh[]) {
      const mesh = new THREE.InstancedMesh(m.geometry, m.material, block.length);
      block.forEach(([x, y, z, scale = 1, turn = x * 7], i) => {
        const matrix = new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(scale, scale, scale));
        mesh.setMatrixAt(i, matrix.setPosition(x, y, z));
      });
      mesh.name = "real-photo-" + name;
      mesh.userData.near = reach;
      mesh.castShadow = m.castShadow;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
  };
  instances("hydrant", plugs, (k) => k.at(0, -WALK_Y, 0, 0, () => hydrant(k, 0, 0)), 30);
  instances("umbrella", shades.map(([x, , z]) => [x, groundY(x, z), z]), parasol, 260); // (as far as one sees the beach: they stood there all at once)
  instances("pumpkin", gourds, (k) => pumpkin(k, 0, 0, 1, 0), 24);
  instances("asters", pots, asters, 18);
  // Town materials normally receive vertices in town coordinates. Include the
  // instance transform when sampling the light field and the moving shadows.
  const seen = new Set<THREE.Material>();
  for (const m of group.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
    const material = m.material;
    if (seen.has(material)) continue;
    seen.add(material);
    const compile = material.onBeforeCompile;
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      shader.vertexShader = shader.vertexShader.replace("vW = (modelMatrix * vec4(transformed", "vW = (modelMatrix * instanceMatrix * vec4(transformed");
    };
  }
  return group;
}
