import * as THREE from "three";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { GYM_STAGE } from "../../src/game/world/gym";
import { getInterior, type Interior } from "../../src/game/world/interiors";
import { townCanvasDocument } from "../../tools/town-canvas-stub";

beforeAll(() => {
  const doc = townCanvasDocument();
  class Canvas { width = 0; height = 0; getContext = doc.createElement().getContext; }
  vi.stubGlobal("HTMLCanvasElement", Canvas);
  vi.stubGlobal("document", { createElement: () => new Canvas() });
});
afterAll(() => vi.unstubAllGlobals());

function faces(room: Interior, palette: number[], batch = "room-still") {
  const mesh = room.group.getObjectByName(batch) as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  expect(mesh.castShadow).toBe(batch === "room-cast");
  expect(mesh.material.vertexColors).toBe(true);
  expect(mesh.geometry.groups).toHaveLength(0);
  const p = mesh.geometry.getAttribute("position"), colors = mesh.geometry.getAttribute("color");
  const tint = new THREE.Color(), pt = new THREE.Vector3(), bounds = new THREE.Box3();
  let triangles = 0;
  for (let i = 0; i < p.count; i += 3) {
    if (!palette.includes(tint.fromBufferAttribute(colors, i).getHex())) continue;
    for (let j = 0; j < 3; j++) bounds.expandByPoint(pt.fromBufferAttribute(p, i + j));
    triangles++;
  }
  return { triangles, bounds, mesh };
}

// Geometry counts before the art pass, with the ceiling for each room and a color from its revised prop.
const budgets = [
  ["airport", 11, 3, 24290, 0, 0x397568],
  ["station", 12, 2, 11226, 136, 0x4c5754],
  ["apartments", 8, 2, 8058, 48, 0xd5b78f],
  ["gym", 11, 1, 10876, 24, 0xa8d3be],
  ["market", 7, 2, 27312, 64, 0xa87548],
  ["hotel", 12, 2, 11820, 4, 0x70503b],
  ["pharmacy", 10, 2, 10436, 96, 0x66877b],
  ["the-pier", 12, 2, 14106, 24, 0x477f89],
  ["threads", 10, 2, 14302, 0, 0x6c5482],
  ["car-rental", 9, 2, 6484, 96, 0xd7ab48],
  ["trattoria", 8, 1, 12784, 32, 0x997453],
  ["dans-house", 10, 2, 9602, 40, 0x447a72],
  ["police", 10, 2, 6606, 48, 0x344951],
  ["post-office", 8, 2, 6652, 48, 0x814158],
  ["salon", 14, 2, 6510, 80, 0xb8d6d3],
  ["office", 15, 2, 19190, 48, 0x405155],
] as const;

it.each(budgets)("%s keeps its art in the existing draw and triangle budget", (id, draws, shadows, before, allowance, color) => {
  const room = getInterior(id)!;
  let actualDraws = 0, actualShadows = 0, triangles = 0;
  room.group.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    const calls = Array.isArray(o.material) ? o.geometry.groups.length : 1;
    const instances = o instanceof THREE.InstancedMesh ? o.count : 1;
    actualDraws += calls;
    if (o.castShadow) actualShadows += calls;
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * instances;
  });
  expect(actualDraws).toBeLessThanOrEqual(draws);
  expect(actualShadows).toBeLessThanOrEqual(shadows);
  expect(triangles).toBeLessThanOrEqual(before + allowance);
  expect(faces(room, [color]).triangles).toBeGreaterThan(0);
});

it("keeps the airport rosettes below the sign and inside the round planter", () => {
  const room = getInterior("airport")!;
  const { bounds } = faces(room, [0x397568, 0x719a79]);
  expect(bounds.max.y).toBeLessThan(1.05);
  expect(bounds.min.y).toBeGreaterThan(0.55);
  expect(bounds.min.x).toBeGreaterThan(0.6 - 1.05);
  expect(bounds.max.x).toBeLessThan(0.6 + 1.05);
  expect(bounds.min.z).toBeGreaterThan(7.4 - 1.05);
  expect(bounds.max.z).toBeLessThan(7.4 + 1.05);
  expect(room.colliders.circles.find(({ x, z }) => x === 0.6 && z === 7.4)?.r).toBeCloseTo(1.15);
  const eye = new THREE.Vector3(0, 1.6, room.exit.z);
  for (const x of [-0.8, 1, 2.8]) {
    const sight = new THREE.Vector3(x, 2.6, 6.21).sub(eye);
    const ray = new THREE.Raycaster(eye, sight.clone().normalize(), 0, sight.length() + 0.02);
    expect(ray.intersectObject(room.group, true)[0]?.object.name).toBe("room-panels");
  }
});

it("keeps the route 7 boarding details on the indoor bus's front door", () => {
  const room = getInterior("station")!;
  const pane = faces(room, [0x769ba7, 0x253d43, 0xe8b957, 0x2d3e46]);
  expect(pane.triangles).toBeLessThanOrEqual(16);
  expect(pane.triangles).toBeGreaterThanOrEqual(10);
  expect(pane.bounds.min.x).toBeCloseTo(10.21);
  expect(pane.bounds.max.x).toBeCloseTo(10.21);
  expect(pane.bounds.min.z).toBeGreaterThan(-0.2);
  expect(pane.bounds.max.z).toBeLessThan(0.8);
  expect(room.npcs).toContainEqual({ npc: "denise", x: 9, z: -1.2, rot: -Math.PI / 2 });
  const benches = faces(room, [0x4c5754, 0x513d31]);
  expect(benches.bounds.min.y).toBeCloseTo(0);
  expect(benches.triangles).toBeLessThanOrEqual(120);
});

it("marks both Spanish gym stations with open centers", () => {
  const room = getInterior("gym")!;
  const { mesh, triangles } = faces(room, [0xa8d3be]);
  expect(triangles).toBe(16);
  for (const { x, z } of [GYM_STAGE.player, GYM_STAGE.trainer]) {
    for (const [dx, dz, hex] of [[0, 0, 0x1f7f8c], [0.38, 0.58, 0xa8d3be]]) {
      const ray = new THREE.Raycaster(new THREE.Vector3(x + dx, 0.1, z + dz), new THREE.Vector3(0, -1, 0));
      const [hit] = ray.intersectObject(mesh);
      expect(new THREE.Color().fromBufferAttribute(mesh.geometry.getAttribute("color"), hit.face!.a).getHex()).toBe(hex);
    }
  }
});

it("moves Brotecito's turquoise star into the lounge in its existing batch", () => {
  const room = getInterior("sproutly")!;
  const { mesh } = faces(room, [0x00a6a6], "room-cast");
  const p = mesh.geometry.getAttribute("position"), color = mesh.geometry.getAttribute("color");
  const tint = new THREE.Color(), point = new THREE.Vector3();
  const within = (x: number, y: number, z: number) => {
    const center = new THREE.Vector3(x, y, z);
    let count = 0;
    for (let i = 0; i < p.count; i++) if (point.fromBufferAttribute(p, i).distanceToSquared(center) < 0.37 ** 2
      && tint.fromBufferAttribute(color, i).getHex() === 0x00a6a6) count++;
    return count;
  };
  expect(within(-3, 3.25, 0)).toBeGreaterThan(100);
  expect(within(0.8, 2.75, 1.8)).toBe(0);
  let meshes = 0, triangles = 0;
  room.group.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    meshes++;
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  expect(meshes).toBeLessThanOrEqual(43);
  expect(triangles).toBeLessThanOrEqual(15594);
});
