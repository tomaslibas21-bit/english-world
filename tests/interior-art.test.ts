import { Box2, Box3, Color, Frustum, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, Raycaster, Vector2, Vector3, type Object3D, type Vector3Tuple } from "three";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { CameraRig } from "../src/game/camera";
import { DINING_SEATS, DINNER_PROPS, diningShot } from "../src/game/gofish/framing";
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
  ["sunny-cup",   11, 2, 2, 1970, 104, "#b6c9c1"],
  ["car-rental",  10, 2, 1, 1810, 112, "#326457"],
  ["apartments",   9, 2, 1, 1274, 140, "#74523e"],
  ["trattoria",    9, 1, 1, 2742,  64, "#684634"],
  ["gas-station",  9, 3, 2, 2446, 112, "#637782"],
  ["museum",      34, 2, 1, 2822,  64, "#978e7b"],
  ["pharmacy",    10, 2, 1, 4158, 104, "#b97944"],
  ["clinic",      11, 1, 2, 1042,  56, "#859ba3"],
  ["dans-house",  11, 2, 1, 2164,  58 + 110, "#d99b57"],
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

it("keeps the forward hub ahead of the station bus entry, within the bus bay's triangle budget", () => {
  const { group, npcs } = interior("station");
  expect(npcs.find(npc => npc.npc === "denise")).toEqual({ npc: "denise", x: 9, z: -2.15, rot: -Math.PI / 2 });
  const bounds = new Box3(new Vector3(9.845, 0, -6.001), new Vector3(12.951, 3.101, -0.999));
  // The rear bumper contributes two triangles inside these bounds.
  expect(bakedTriangles(group, bounds)).toBeLessThanOrEqual(154);
  for (const z of [-5.25, -1.58]) {
    expect(surface(group, [9.75, 0.402, z], [1, 0, 0])).toBe("#a6afb5");
    expect(surface(group, [9.75, 0.402, z + 0.24], [1, 0, 0])).toBe("#293039");
  }
  expect(hit(group, [9.75, 0.24, -4.2], [1, 0, 0])).toBeUndefined();
  expect(surface(group, [9.75, 0.4, -2.85], [1, 0, 0])).toBe("#a6afb5");
  expect(surface(group, [9.75, 1.6, -2.85], [1, 0, 0])).toBe("#293039");
  for (const z of [-5.53, -4.71, -3.89]) expect(surface(group, [9.75, 2.2, z], [1, 0, 0])).toBe("#9ccbe6");
  expect(surface(group, [11.4, 2.2, -0.8], [0, 0, -1])).toBe("#9ccbe6");
});

it("keeps Walter's ticket-window opening 0.65 m wide in the single glass batch", () => {
  const { group } = interior("station");
  const glass = group.getObjectByName("ticket-glass") as Mesh;
  expect(triangles(glass)).toBe(24);
  const bounds = new Box3().setFromObject(glass);
  expect(bounds.min.x).toBeCloseTo(-8.9);
  expect(bounds.max.x).toBeCloseTo(-3.1);
  for (const x of [-6.324, -6, -5.676]) expect(hit(glass, [x, 1.72, -4.85], [0, 0, -1])).toBeUndefined();
  for (const x of [-6.326, -5.674]) expect(hit(glass, [x, 1.72, -4.85], [0, 0, -1])).toBeDefined();
});

it.each([
  ["airport", [-14, 1.7, -1.8], [-14, 1.8, -8.3], 390, 844, 7],
  ["airport", [-14, 1.7, -1.8], [-14, 1.8, -8.3], 1280, 800, 8],
  ["station", [0, 2.7, 8.1], [0, 1.15, -4.5], 1280, 800, 9],
] satisfies [string, Vector3Tuple, Vector3Tuple, number, number, number][])(
  "culls the street behind the fixed %s camera at %j toward %j (%i × %i)", (id, eye, look, w, h, roomDraws) => {
    const room = interior(id);
    const camera = new PerspectiveCamera(50, w / h, 0.1, 900);
    const frustum = new Frustum();
    const aim = (position: Vector3Tuple, target: Vector3Tuple) => {
      camera.position.set(...position);
      camera.lookAt(new Vector3(...target));
      camera.updateMatrixWorld(true);
      frustum.setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    };
    aim(eye, look);
    const outside = room.group.getObjectByName("outside") as Mesh;
    outside.geometry.computeBoundingSphere();
    expect(frustum.intersectsSphere(outside.geometry.boundingSphere!)).toBe(true);
    expect(outside.intersectsFrustum(frustum)).toBe(false);
    expect(meshes(room.group).filter(mesh => mesh.visible && mesh.intersectsFrustum(frustum))).toHaveLength(roomDraws);
    aim([0, 2, room.d / 2 - 1], [0, 0, room.d / 2 + 3]);
    expect(outside.intersectsFrustum(frustum)).toBe(true);
  },
);

it("opens the airport divider above the dado while keeping both desk sightlines and the full collider", () => {
  const { group, colliders, spawn } = interior("airport");
  const header = meshes(group).find(mesh => Math.abs(mesh.position.z - 6.21) < 0.001)!;
  const bounds = new Box3().setFromObject(header);
  expect(bounds.min.y).toBeCloseTo(2.9);
  expect(bounds.max.x - bounds.min.x).toBeCloseTo(3.4);
  expect(colliders.boxes).toContainEqual(expect.objectContaining({ minX: 0.8, maxX: 1.2, minZ: 0, maxZ: 6, tag: undefined }));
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
  const pane = new Box3().setFromObject(glass);
  expect(pane.min.x).toBeGreaterThan(-17.09); // Outside face of the left jamb is at -17.1.
  expect(pane.max.y).toBeLessThan(2.19); // Top of the rail is at 2.2.
  expect(surface(group, [-17.075, 1.7, -6.5], [0, 0, -1])).toBe("#536d80");
  expect(surface(group, [-14.925, 1.7, -6.5], [0, 0, -1])).toBe("#aebfc4");
  expect(surface(group, [-16, 1.12, -6.5], [0, 0, -1])).toBe("#253643");
  expect(hit(group, [-14, 1.7, -6.4], [0, 0, -1])).toBeUndefined();
});

it("keeps the harbor sail in the middle pane and the steel worktop below the pots", () => {
  const { group } = interior("the-pier");
  expect(surface(group, [1.21, 1.12, -6.65], [0, 0, -1])).toBe("#eee4cf");
  expect(surface(group, [-1.6, 0.62, -6.65], [0, 0, -1])).toBe("#668d98");
  expect(surface(group, [-0.85, 0.80, -6.65], [0, 0, -1])).toBe("#bc9064");
  for (const x of [-1.2, 0.55]) expect(surface(group, [x, 0.85, -6.65], [0, 0, -1])).toBe("#9bbfc4");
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
  const panels = ["Aisle 3 · Rice · Pasta", "Aisle 4 · Coffee · Tea", "Aisle 7 · Dairy · Eggs"].map((label, index) => {
    const mesh = meshes(room.group).find(m => m.material instanceof MeshBasicMaterial && m.material.map?.name === label)!;
    if (index === 1) {
      const map = (mesh.material as MeshBasicMaterial).map!;
      expect(mesh.position.toArray()).toEqual([-0.35, 2.4, -4.59]);
      expect(map.repeat.y).toBeCloseTo(2 / 3);
      expect(map.offset.y).toBeCloseTo(1 / 6);
      expect(new Box3().setFromObject(mesh).getSize(new Vector3()).y / map.repeat.y).toBeCloseTo(0.75);
    }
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
  expect(panels[2].min.x - panels[1].max.x).toBeGreaterThan(panels[2].getSize(new Vector2()).x / 20);
});

it("joins the 2B return and oak base to the casing, with the panel visible from Rita's approach", () => {
  const { group, npcs } = interior("apartments");
  expect(npcs.find(n => n.npc === "rita")).toMatchObject({ x: -4.4, z: 0.9, ax: -4.2, az: 3.1 });
  expect(npcs.find(n => n.npc === "patel")).toMatchObject({ x: -1.2, z: 2.4 });
  expect(surface(group, [-4, 1.55, 1.75], [1, 0, 0])).toBe("#e6dccd");
  expect(surface(group, [-4, 0.06, 1.75], [1, 0, 0])).toBe("#937052");
  const plaster = hit(group, [-4, 1.55, 1.99], [1, 0, 0])!;
  const jamb = hit(group, [-4, 1.55, 2.01], [1, 0, 0])!;
  expect(plaster.point.x).toBeCloseTo(jamb.point.x, 4);
  expect(surface(group, [-4.2, 1.45, 3.1], [1.074, -0.19, -0.5], 1.3)).toBe("#74523e");
});

it("bakes the recut Brightline display and the three bars into the opaque batch", () => {
  const { group } = interior("office");
  const screen = new Box3(new Vector3(-8.026, 2.059, -7.941), new Vector3(-5.974, 2.821, -7.854));
  expect(bakedTriangles(group, screen)).toBe(20);
  for (const [x, y] of [[-7.41, 2.34], [-7, 2.42], [-6.59, 2.5]]) {
    expect(surface(group, [x, y, -7.1], [0, 0, -1])).toBe("#a8c1c4");
  }
  expect(surface(group, [-7, 2.15, -7.1], [0, 0, -1])).toBe("#607789");
  expect(surface(group, [-7, 2.81, -7.1], [0, 0, -1])).toBe("#34495e");
});

it("puts the Sunny Cup head, outlet and tray cup into a single brewing silhouette", () => {
  const counter = interior("sunny-cup").group.getObjectByName("sunny-cup-counter-props")!;
  for (const [y, color] of [[1.68, "#b6c9c1"], [1.6, "#26564e"], [1.21, "#fff3d6"]] as const) {
    expect(surface(counter, [-3.14, y, -2.95], [0, 0, -1])).toBe(color);
  }
  expect(hit(counter, [-3.14, 1.39, -2.95], [0, 0, -1], 0.4)).toBeUndefined();
  expect(hit(counter, [-3.54, 1.21, -2.95], [0, 0, -1], 0.4)).toBeUndefined();
});

it("opens alternating jacket and skirt profiles toward the entrance on both west racks", () => {
  const { group } = interior("threads");
  for (const z of [-1, 2.5]) for (const [x, yaw] of [[-5, -0.43], [-4.67, -0.27]]) {
    const result = hit(group, [x, 1.35, z + 0.2], [0, 0, -1], 0.3)!;
    expect(result.face?.normal.x).toBeCloseTo(Math.sin(yaw));
    expect(result.face?.normal.z).toBeCloseTo(Math.cos(yaw));
  }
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

it("opens all four walnut chair backs onto the rug and recesses the blue-grey window behind its trim", () => {
  const { group } = interior("dans-house");
  const up = new Vector3(0, 1, 0);
  for (const { x, z, rot } of Object.values(DINING_SEATS)) {
    const yaw = rot + Math.PI;
    const through = new Vector3(0, 0, -1).applyAxisAngle(up, yaw).toArray();
    const from = (dx: number, y: number) => new Vector3(dx, y, 0.30).applyAxisAngle(up, yaw).add(new Vector3(x, 0, z)).toArray();
    expect(hit(group, from(0, 0.7), through, 0.18)).toBeUndefined();
    expect(surface(group, from(0, 0.94), through, 0.18)).toBe("#6b4a3a");
    for (const dx of [-0.18, 0.18]) expect(surface(group, from(dx, 0.7), through, 0.18)).toBe("#6b4a3a");
  }
  // The Go Fish camera now faces the learner's chair. Sample the rug along the table's open side.
  const eye = diningShot().pos.setX(3.05);
  const rug = new Vector3(3.05, 0.02, -1.5);
  expect(surface(group, eye.toArray(), rug.sub(eye).toArray(), 4)).toBe("#8a4b3a");
  const face = (x: number, y: number) => surface(group, [x, y, -5.7], [0, 0, -1]);
  expect(face(1.6, 2.35)).toBe("#a4b9b8");
  for (const side of [-1, 1]) expect(face(1.6 + side * 0.715, 2.35)).toBe("#826348");
  expect(face(1.6, 2.965)).toBe("#826348");
  expect(face(1.6 + 0.81, 1.7)).toBe("#826348");
  expect(meshes(group).reduce((total, mesh) => total + Math.min(triangles(mesh), mesh.geometry.drawRange.count / 3), 0))
    .toBe(2220 + 62);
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

it("gives each gym bell a vaultable collider and leaves an opening in every taller handle", () => {
  const { group, colliders } = interior("gym");
  const z = -3.70;
  const bells = colliders.circles.filter(({ tag }) => tag === "kettlebell");
  expect(bells).toHaveLength(4);
  for (let k = 0; k < 4; k++) {
    const x = 0.20 + k * 0.6, radius = 0.12 + k * 0.025;
    const height = 2 * radius + 0.03 + 1.5 * (radius * 0.6 + 0.025);
    expect(bells[k].x).toBeCloseTo(x);
    expect(bells[k].z).toBeCloseTo(z);
    expect(bells[k].r).toBeCloseTo(radius);
    expect(bells[k].vault).toBeCloseTo(height);
    const peak = hit(group, [x, 0.8, z], [0, -1, 0])!;
    expect(peak.point.y).toBeCloseTo(height);
    expect(hit(group, [x, 2 * radius + 0.08, z + 0.3], [0, 0, -1], 0.6)).toBeUndefined();
  }
});

it("gives the pharmacy cartons a contrasting dispensary backing", () => {
  const { group } = interior("pharmacy");
  expect(surface(group, [3.42, 2.26, -4.9], [0, 0, -1])).toBe("#96aaa0");
});
