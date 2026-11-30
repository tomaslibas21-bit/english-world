import * as THREE from "three";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { GYM_SOUTH_MARKS, GYM_SOUTH_PORTRAIT } from "../../src/game/world/gymMat";
import { getInterior, type Interior } from "../../src/game/world/interiors";
import { THEME } from "../../src/game/world/theme";
import { townCanvasDocument } from "../../tools/town-canvas-stub";

const produceText: { text: string; color: string | CanvasGradient | CanvasPattern; size: number[] }[] = [];
beforeAll(() => {
  const doc = townCanvasDocument();
  class Canvas {
    width = 0;
    height = 0;
    context = doc.createElement().getContext() as unknown as CanvasRenderingContext2D;
    constructor() {
      this.context.fillText = text => {
        if (text === "Frutas y Verduras" || text === "Doña Licha") {
          produceText.push({ text, color: this.context.fillStyle, size: [this.width, this.height] });
        }
      };
    }
    getContext() { return this.context; }
  }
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

// Baseline geometry and the latest triangle allowance for each treated room.
const budgets = [
  ["airport", 11, 3, 23974, 0, 0x397568],
  ["clinic", 11, 2, 10280, 0, 0x93aaa5, "room-cast"],
  ["station", 12, 2, 11226, 136, 0x4c5754],
  ["apartments", 8, 2, 8058, 48, 0xd5b78f],
  ["gym", 11, 1, 10876, 24, 0xa8d3be],
  ["market", 7, 2, 27370, 0, 0xa87548],
  ["hotel", 12, 2, 11820, 4, 0x70503b],
  ["pharmacy", 10, 2, 10436, 96, 0x66877b],
  ["the-pier", 12, 2, 14106, 24, 0x477f89],
  ["threads", 10, 2, 14218, 0, 0x6c5482],
  ["car-rental", 9, 2, 6484, 96, 0xd7ab48],
  ["trattoria", 8, 1, 12784, 32, 0x997453],
  ["dans-house", 10, 2, 9602, 40, 0x447a72],
  ["police", 10, 2, 6606, 48, 0x344951],
  ["post-office", 8, 2, 6698, 0, 0x814158],
  ["salon", 14, 2, 6510, 80, 0xb8d6d3],
  ["office", 15, 2, 19190, 48, 0x405155],
] as const;

it.each(budgets)("%s keeps its art in the existing draw and triangle budget", (id, draws, shadows, before, allowance, color, batch?) => {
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
  expect(faces(room, [color], batch).triangles).toBeGreaterThan(0);
});

function panelBoundsAt(room: Interior, z: number) {
  const bounds = new THREE.Box3(), point = new THREE.Vector3();
  room.group.traverse(o => {
    if (!(o instanceof THREE.Mesh) || o.name !== "room-panels") return;
    const positions = o.geometry.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      if (Math.abs(positions.getZ(i) - z) < 0.0001) bounds.expandByPoint(point.fromBufferAttribute(positions, i));
    }
  });
  return bounds;
}

it("clears the customs heading and green lane above the airport wayfinding panel", () => {
  const room = getInterior("airport")!;
  const panel = panelBoundsAt(room, 1.91), center = panel.getCenter(new THREE.Vector3());
  expect(center.toArray()).toEqual([expect.closeTo(-2), expect.closeTo(5.1), expect.closeTo(1.91)]);
  expect(panel.getSize(new THREE.Vector3()).toArray()).toEqual([expect.closeTo(3.4), 1, 0]);
  const eye = new THREE.Vector3(0, 2.7, 12.1);
  for (const target of [new THREE.Vector3(-2, 5.4, center.z), new THREE.Vector3(-3.5, 4.8, center.z), new THREE.Vector3(-2.1, 4.8, center.z)]) {
    const line = target.clone().sub(eye);
    const [hit] = new THREE.Raycaster(eye, line.normalize()).intersectObject(room.group, true);
    expect(hit.point.distanceTo(target)).toBeLessThan(1e-4);
  }
  const tint = new THREE.Color(), batches = new Set<THREE.Mesh>();
  for (const x of [-3.5, -0.5]) {
    const cord: number[] = [];
    room.group.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      const { position: p, color } = o.geometry.attributes;
      if (!color) return;
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(p.getX(i) - x) < 0.02 && Math.abs(p.getZ(i) - 1.9) < 0.02
          && tint.fromBufferAttribute(color, i).getHex() === 0x3a3d42) {
          cord.push(p.getY(i));
          batches.add(o);
        }
      }
    });
    expect(Math.min(...cord)).toBeCloseTo(panel.max.y);
    expect(Math.max(...cord)).toBeCloseTo(THEME.roomWallH!);
  }
  expect(batches.size).toBe(1);
});

it("centers the airport fork panel above the low rosettes", () => {
  const room = getInterior("airport")!;
  const { bounds } = faces(room, [0x397568, 0x719a79]);
  expect(bounds.max.y).toBeLessThan(1.05);
  expect(bounds.min.y).toBeGreaterThan(0.55);
  expect(bounds.min.x).toBeGreaterThan(0.6 - 1.05);
  expect(bounds.max.x).toBeLessThan(0.6 + 1.05);
  expect(bounds.min.z).toBeGreaterThan(7.4 - 1.05);
  expect(bounds.max.z).toBeLessThan(7.4 + 1.05);
  expect(room.colliders.circles.find(({ x, z }) => x === 0.6 && z === 7.4)?.r).toBeCloseTo(1.15);
  const panel = panelBoundsAt(room, 6.21);
  expect(panel.getCenter(new THREE.Vector3()).x).toBeCloseTo(0.25);
  expect(panel.getSize(new THREE.Vector3()).x).toBeCloseTo(4.25);
  const eye = new THREE.Vector3(0, 1.6, room.exit.z);
  for (const x of [-1.60, 0.25, 2.10]) {
    const sight = new THREE.Vector3(x, 2.6, 6.21).sub(eye);
    const ray = new THREE.Raycaster(eye, sight.clone().normalize(), 0, sight.length() + 0.02);
    expect(ray.intersectObject(room.group, true)[0]?.object.name).toBe("room-panels");
  }
});

it("gives the clinic step separate contrast within the existing fixture batch", () => {
  const room = getInterior("clinic")!;
  const step = faces(room, [0x93aaa5], "room-cast");
  expect(step.triangles).toBe(12);
  const size = step.bounds.getSize(new THREE.Vector3());
  expect(size.x).toBeCloseTo(0.50);
  expect(size.y).toBeCloseTo(0.22);
  expect(size.z).toBeCloseTo(0.34);
  expect(step.bounds.min.y).toBeCloseTo(0);
  expect(faces(room, [0xbacac6], "room-cast").triangles).toBe(24);
});

it("paints both lines of the market label on the stall's front panel", () => {
  const room = getInterior("market")!;
  expect(produceText).toEqual(["Frutas y Verduras", "Doña Licha"].map(text => ({ text, color: "#FFF7E6", size: [512, 128] })));
  const panel = panelBoundsAt(room, 2.31), center = panel.getCenter(new THREE.Vector3()), size = panel.getSize(new THREE.Vector3());
  expect(center.x).toBeCloseTo(-0.95);
  expect(center.y).toBeCloseTo(0.60);
  expect(size.x).toBeCloseTo(1.65);
  expect(size.y).toBeCloseTo(0.58);
  const eye = new THREE.Vector3(0, 1.6, room.exit.z);
  const ray = new THREE.Raycaster(eye, center.sub(eye).normalize());
  expect(ray.intersectObject(room.group, true)[0]?.object.name).toBe("room-panels");
});

it("ends the Correos belts and collider at the east post, leaving an open passage", () => {
  const room = getInterior("post-office")!;
  const belts = faces(room, [0x814158]), feet = faces(room, [0x596f69]);
  expect(belts.triangles).toBe(16);
  expect(belts.bounds.min.x).toBeCloseTo(-2.4);
  expect(belts.bounds.max.x).toBeCloseTo(1.12);
  expect(belts.bounds.max.y - belts.bounds.min.y).toBeCloseTo(0.05);
  const queue = room.colliders.boxes.find(({ minZ, maxZ }) => minZ === 0.6 - 0.15 && maxZ === 0.6 + 0.15);
  expect(queue?.minX).toBeCloseTo(-2.5);
  expect(queue?.maxX).toBeCloseTo(feet.bounds.max.x);
  expect(room.colliders.blocked(0.6, 0.6, 0.30)).toBe(true);
  expect(room.colliders.blocked(1.65, 0.6, 0.30)).toBe(false);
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
  for (const role of ["player", "trainer"] as const) {
    const { x, z } = GYM_SOUTH_MARKS[role];
    const portraitX = GYM_SOUTH_PORTRAIT[role].x;
    const markX = (x + portraitX) / 2;
    for (const [rayX, rayZ, hex] of [[x, z, 0x1f7f8c], [portraitX, z, 0x1f7f8c], [markX + 0.38, z + 0.58, 0xa8d3be]]) {
      const ray = new THREE.Raycaster(new THREE.Vector3(rayX, 0.1, rayZ), new THREE.Vector3(0, -1, 0));
      const [hit] = ray.intersectObject(mesh);
      expect(new THREE.Color().fromBufferAttribute(mesh.geometry.getAttribute("color"), hit.face!.a).getHex()).toBe(hex);
    }
  }
});

it("hangs Brotecito's turquoise star deeper between the displays in its existing batch", () => {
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
  expect(within(-1.6, 3.95, -2.6)).toBeGreaterThan(100);
  expect(within(-3, 3.25, 0)).toBe(0);
  let meshes = 0, triangles = 0;
  room.group.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    meshes++;
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  expect(meshes).toBeLessThanOrEqual(43);
  expect(triangles).toBeLessThanOrEqual(15594);
});

it("moves the pendant's cord and cone together out of the star's sightline", () => {
  const room = getInterior("sproutly")!;
  const shades: THREE.Mesh[] = [];
  room.group.traverse(o => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshLambertMaterial && o.material.color.getHex() === 0xf2c14e) shades.push(o);
  });
  expect(shades).toHaveLength(1);
  const [shade] = shades, p = shade.geometry.getAttribute("position"), point = new THREE.Vector3();
  const cone = new THREE.Box3();
  for (let i = 0; i < p.count; i++) {
    point.fromBufferAttribute(p, i);
    if (Math.abs(point.z + 1) < 0.31) cone.expandByPoint(point);
  }
  expect(cone.getCenter(point).toArray()).toEqual([expect.closeTo(0.2), expect.closeTo(3.5), expect.closeTo(-1)]);
  const { mesh } = faces(room, [0x333333]);
  const cord = mesh.geometry.getAttribute("position"), color = mesh.geometry.getAttribute("color"), tint = new THREE.Color();
  const ends = new Set<number>();
  for (let i = 0; i < cord.count; i++) {
    if (Math.abs(cord.getX(i) - 0.2) < 0.02 && Math.abs(cord.getZ(i) + 1) < 0.02
      && tint.fromBufferAttribute(color, i).getHex() === 0x333333) ends.add(cord.getY(i));
  }
  expect([...ends].sort()).toEqual([expect.closeTo(3.5), expect.closeTo(4.2)]);
  const eye = new THREE.Vector3(0, 2.7, 7.1);
  for (const x of [-1.85, -1.6, -1.35]) {
    const line = new THREE.Vector3(x, 3.7, -2.6).sub(eye);
    expect(new THREE.Raycaster(eye, line.clone().normalize(), 0, line.length()).intersectObject(shade)).toHaveLength(0);
  }
});

it("wraps each Hilos band over the rail while keeping the ivory edge and lower stripe", () => {
  const room = getInterior("threads")!;
  const colors = [0x274e78, 0xa63656, 0x6c5482], { mesh } = faces(room, colors);
  const attr = mesh.geometry.getAttribute("color"), tint = new THREE.Color();
  const colorAt = (from: THREE.Vector3, toward: THREE.Vector3) => {
    const [hit] = new THREE.Raycaster(from, toward).intersectObject(mesh);
    return tint.fromBufferAttribute(attr, hit.face!.a).getHex();
  };
  for (let i = 0; i < 7; i++) {
    const x = 0.05 + i * 0.32, hem = 0.72 + (i % 4) * 0.036, color = colors[i % colors.length];
    expect(colorAt(new THREE.Vector3(x, 1.9, 3.4), new THREE.Vector3(0, -1, 0))).toBe(color);
    expect(colorAt(new THREE.Vector3(x, 1.9, 3.346), new THREE.Vector3(0, -1, 0))).toBe(0xf2e6d0);
    expect(colorAt(new THREE.Vector3(x, 1.56, 3.65), new THREE.Vector3(0, 0, -1))).toBe(color);
    expect(colorAt(new THREE.Vector3(x, hem + 0.158, 3.65), new THREE.Vector3(0, 0, -1))).toBe(color);
  }
});
