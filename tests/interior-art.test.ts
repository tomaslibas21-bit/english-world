import { Box2, Box3, Color, Mesh, MeshLambertMaterial, Raycaster, Vector2, Vector3, type Object3D, type Vector3Tuple } from "three";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { CameraRig } from "../src/game/camera";
import { DINNER_PROPS } from "../src/game/gofish/framing";
import { GYM_MAT, GYM_STAGE } from "../src/game/world/gym";
import { getInterior } from "../src/game/world/interiors";
import { townCanvasDocument } from "../tools/town-canvas-stub";

beforeAll(() => vi.stubGlobal("document", townCanvasDocument()));
afterAll(() => vi.unstubAllGlobals());

const interior = (id: string) => {
  const room = getInterior(id)!;
  room.group.updateMatrixWorld(true);
  return room;
};

function meshes(root: Object3D) {
  const result: Mesh[] = [];
  root.traverse(object => { if (object instanceof Mesh) result.push(object); });
  return result;
}

const triangles = (mesh: Mesh) => (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3;

function bakedTriangles(root: Object3D, region: Box3) {
  const point = new Vector3();
  let count = 0;
  for (const mesh of meshes(root)) {
    const { color, position } = mesh.geometry.attributes;
    if (!color) continue;
    for (let i = 0; i < position.count; i += 3) {
      if ([i, i + 1, i + 2].every(j => region.containsPoint(point.fromBufferAttribute(position, j).applyMatrix4(mesh.matrixWorld)))) count++;
    }
  }
  return count;
}

function hit(root: Object3D, origin: Vector3Tuple, direction: Vector3Tuple, far = 1) {
  return new Raycaster(new Vector3(...origin), new Vector3(...direction).normalize(), 0, far)
    .intersectObject(root, true)[0];
}

function surface(root: Object3D, origin: Vector3Tuple, direction: Vector3Tuple, far = 1) {
  const result = hit(root, origin, direction, far);
  const mesh = result?.object as Mesh | undefined;
  const colors = mesh?.geometry.attributes.color;
  return colors ? "#" + new Color().fromBufferAttribute(colors, result!.face!.a).getHexString() : undefined;
}

// Original room inventory and the sum of the allowances for its views.
it.each([
  ["station",     12, 2, 2, 2770, 294, "#485358"],
  ["airport",     16, 2, 2, 5625, 104, "#536d80"],
  ["the-pier",     6, 1, 1, 2240, 130, "#eee4cf"],
  ["market",      16, 1, 2, 10370, 124, "#406b65"],
  ["threads",      8, 2, 1, 4580, 212, "#e8ddc8"],
  ["hotel",        9, 1, 1, 1742,  72, "#936e50"],
  ["sunny-cup",   11, 2, 2, 1970,  88, "#b6c9c1"],
  ["car-rental",  10, 2, 1, 1810, 112, "#326457"],
  ["apartments",   9, 2, 1, 1274, 124, "#74523e"],
  ["trattoria",    9, 1, 1, 2742,  64, "#684634"],
  ["gas-station",  9, 3, 2, 2446, 112, "#637782"],
  ["museum",      34, 2, 1, 2822,  64, "#978e7b"],
  ["pharmacy",    10, 2, 1, 4158, 104, "#b97944"],
  ["clinic",      11, 1, 2, 1042,  56, "#859ba3"],
  ["dans-house",  11, 2, 1, 2164,  58, "#d99b57"],
  ["salon",       11, 2, 1, 2134,  72, "#d8e4e1"],
  ["office",      16, 2, 2, 3934,  60, "#b5bfc0"],
  ["police",      10, 2, 2, 2124,  44, "#667985"],
  ["gym",          9, 1, 1, 3484,  74, "#69aaa2"],
] as const)("keeps %s within its existing batches and triangle allowance", (id, draws, casters, transparent, base, allowance, finish) => {
  const list = meshes(interior(id).group);
  expect(list).toHaveLength(draws);
  expect(list.filter(mesh => mesh.castShadow)).toHaveLength(casters);
  expect(list.filter(mesh => !Array.isArray(mesh.material) && mesh.material.transparent)).toHaveLength(transparent);
  expect(list.every(mesh => !Array.isArray(mesh.material))).toBe(true);
  expect(list.reduce((total, mesh) => total + triangles(mesh), 0)).toBeLessThanOrEqual(base + allowance);
  const [r, g, b] = new Color(finish).toArray().map(Math.fround);
  const batch = list.filter(mesh => {
    const color = mesh.geometry.attributes.color;
    if (color) for (let i = 0; i < color.count; i += 3) {
      if (color.getX(i) === r && color.getY(i) === g && color.getZ(i) === b) return true;
    }
    return false;
  });
  expect(batch).toHaveLength(1);
  expect(batch[0].material).toBeInstanceOf(MeshLambertMaterial);
  expect(batch[0].material).toMatchObject({ vertexColors: true, transparent: false });
});

it("keeps the station bus profile inside its bay, with air under the skirt between the wheels", () => {
  const { group } = interior("station");
  const bounds = new Box3(new Vector3(9.845, 0, -6.001), new Vector3(12.951, 3.101, -0.999));
  expect(bakedTriangles(group, bounds)).toBeLessThanOrEqual(36 + 144);
  for (const z of [-5.25, -2.96]) {
    expect(surface(group, [9.75, 0.402, z], [1, 0, 0])).toBe("#a6afb5");
    expect(surface(group, [9.75, 0.402, z + 0.24], [1, 0, 0])).toBe("#293039");
  }
  expect(hit(group, [9.75, 0.24, -4.2], [1, 0, 0])).toBeUndefined();
  expect(surface(group, [11.4, 2.2, -0.8], [0, 0, -1])).toBe("#9ccbe6");
});

it("opens the airport divider above the dado while keeping both desk sightlines and the full collider", () => {
  const { group, colliders, spawn } = interior("airport");
  const header = meshes(group).find(mesh => Math.abs(mesh.position.z - 6.21) < 0.001)!;
  const bounds = new Box3().setFromObject(header);
  expect(bounds.min.y).toBeCloseTo(2.9);
  expect(bounds.max.x - bounds.min.x).toBeCloseTo(3.4);
  expect(colliders.boxes).toContainEqual({ minX: 0.8, maxX: 1.2, minZ: 0, maxZ: 6, tag: undefined });
  expect(surface(group, [0, 0.55, 3], [1, 0, 0])).toBe("#31527a");
  expect(hit(group, [0, 1.6, 3], [1, 0, 0], 2)).toBeUndefined();
  const door = new Vector3(spawn.x, 1.63, spawn.z);
  for (const x of [-4, 6]) {
    const delta = new Vector3(x, 1.13, -7.63).sub(door);
    expect(hit(group, door.toArray(), delta.toArray(), delta.length())).toBeUndefined();
  }
});

it("keeps the two passport panes and their gap behind the jambs", () => {
  const { group } = interior("airport");
  const glass = group.getObjectByName("booth-glass") as Mesh;
  expect(triangles(glass)).toBe(24);
  expect(surface(group, [-17.075, 1.7, -6.5], [0, 0, -1])).toBe("#536d80");
  expect(surface(group, [-14.925, 1.7, -6.5], [0, 0, -1])).toBe("#aebfc4");
  expect(surface(group, [-16, 1.12, -6.5], [0, 0, -1])).toBe("#253643");
  expect(hit(group, [-14, 1.7, -6.4], [0, 0, -1])).toBeUndefined();
});

it("keeps the harbor sail in the middle pane and the steel worktop below the pots", () => {
  const { group } = interior("the-pier");
  expect(surface(group, [1.21, 1.49, -6.65], [0, 0, -1])).toBe("#eee4cf");
  expect(surface(group, [-1.6, 0.93, -6.65], [0, 0, -1])).toBe("#668d98");
  expect(surface(group, [8.5, 1.5, -1.35], [0, -1, 0])).toBe("#515c61");
  expect(surface(group, [7.85, 0.97, 0.70], [1, 0, 0])).toBe("#89979c");
});

it.each([[390, 844], [1280, 800]])("separates the three market aisle panels at the entrance at %i × %i", (width, height) => {
  const room = interior("market");
  const rig = new CameraRig(width / height);
  rig.mode = "interior";
  rig.interiorBounds = { w: room.w, d: room.d };
  rig.target.set(room.spawn.x, 0, room.spawn.z);
  rig.snap();
  rig.applyPose();
  rig.cam.fov = rig.fovFor(width, height, false);
  rig.cam.updateProjectionMatrix();
  rig.cam.updateMatrixWorld();
  const panels = [-1.79, -4.59, -7.07].map(z => {
    const mesh = meshes(room.group).find(m => Math.abs(m.position.z - z) < 0.001)!;
    const position = mesh.geometry.attributes.position;
    const bounds = new Box2();
    for (let i = 0; i < position.count; i++) {
      const point = new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).project(rig.cam);
      bounds.expandByPoint(new Vector2(point.x, point.y));
    }
    expect(new Box2(new Vector2(-1, -1), new Vector2(1, 1)).containsBox(bounds)).toBe(true);
    return bounds;
  });
  expect(panels[0].intersectsBox(panels[1])).toBe(false);
  expect(panels[1].intersectsBox(panels[2])).toBe(false);
});

it("keeps the 2B panel visible from Rita's original approach", () => {
  const { group, npcs } = interior("apartments");
  expect(npcs.find(n => n.npc === "rita")).toMatchObject({ x: -4.4, z: 0.9, ax: -4.2, az: 3.1 });
  expect(npcs.find(n => n.npc === "patel")).toMatchObject({ x: -1.2, z: 2.4 });
  expect(surface(group, [-4.2, 1.45, 3.1], [1.074, -0.19, -0.5], 1.3)).toBe("#74523e");
});

it("puts the lasagna and all five cheese patches in the one dinner mesh", () => {
  const { group } = interior("dans-house");
  const dinner = meshes(group.getObjectByName(DINNER_PROPS)!);
  expect(dinner).toHaveLength(1);
  expect(triangles(dinner[0])).toBeLessThanOrEqual(416 + 58);
  const { color } = dinner[0].geometry.attributes;
  const [r, g, b] = new Color("#d99b57").toArray().map(Math.fround);
  const vertices = Array.from({ length: color.count }, (_, i) => i);
  expect(vertices.filter(i => color.getX(i) === r && color.getY(i) === g && color.getZ(i) === b)).toHaveLength(30);
});

it("splits the one gym mat at the midpoint of the two poses along x", () => {
  const { group } = interior("gym");
  const y = 0.12, down: Vector3Tuple = [0, -1, 0];
  const z = (GYM_STAGE.player.z + GYM_STAGE.trainer.z) / 2;
  for (const x of [GYM_MAT.x - 1.2, GYM_MAT.x, GYM_MAT.x + 1.2]) {
    expect(surface(group, [x, y, z], down, 0.11)).toBe("#69aaa2");
  }
  expect(surface(group, [GYM_STAGE.player.x, y, GYM_STAGE.player.z], down)).toBe("#348a8a");
  expect(surface(group, [GYM_STAGE.trainer.x, y, GYM_STAGE.trainer.z], down)).toBe("#287c83");
  expect(hit(group, [GYM_MAT.x + GYM_MAT.width / 2 + 0.01, y, z], down, 0.11)).toBeUndefined();
});
