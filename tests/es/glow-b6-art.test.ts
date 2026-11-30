import * as THREE from "three";
import { afterEach, expect, it, vi } from "vitest";
import { TABLE_X as BILLIARDS_X, TABLE_Z as BILLIARDS_Z } from "../../src/game/billiards/table";
import { buildCave } from "../../src/game/cave/Cave";
import * as cavePlan from "../../src/game/cave/plan";
import { R as CENOTE_RADIUS } from "../../src/game/cave/groundsPlan";
import { CALLER_CARD, LOTERIA_APPROACH, TABLES, TABLE_Z } from "../../src/game/loteria/location";
import { loteriaTables } from "../../src/game/loteria/scene";
import { FLOORS, POOLS, floorY } from "../../src/game/water";
import { getInterior } from "../../src/game/world/interiors";
import { WORLD } from "../../src/game/world/layout";
import { cenote, cenoteWalk, type Part, type SignAtlas } from "../../src/game/world/mexican";
import { THEME } from "../../src/game/world/theme";
import { Colliders } from "../../src/game/world/util";

class Canvas {
  width = 0;
  height = 0;
  fills: { x: number; y: number; w: number; h: number; color: string }[] = [];
  rims: number[] = [];
  paints: string[] = [];
  context: CanvasRenderingContext2D;
  constructor() {
    const noop = () => {};
    const gradient = () => ({ addColorStop: noop });
    const context = {
      font: "", fillStyle: "", lineWidth: 1,
      measureText(text: string) { return { width: text.length * 10 }; },
      createLinearGradient: gradient, createRadialGradient: gradient,
      fillRect: (x: number, y: number, w: number, h: number): void => {
        this.fills.push({ x, y, w, h, color: String(this.context.fillStyle) });
      },
      strokeRect: (): void => { this.rims.push(this.context.lineWidth); },
      fill: (): void => { this.paints.push(String(this.context.fillStyle)); },
    };
    this.context = new Proxy(context, { get: (target, key) => Reflect.get(target, key) ?? noop }) as unknown as CanvasRenderingContext2D;
  }
  getContext() { return this.context; }
}

function canvasDocument() {
  vi.stubGlobal("HTMLCanvasElement", Canvas);
  vi.stubGlobal("document", { createElement: () => new Canvas() });
}

afterEach(() => { vi.unstubAllGlobals(); });
const triangles = (geometry: THREE.BufferGeometry) => (geometry.index?.count ?? geometry.attributes.position.count) / 3;
const luminance = (c: THREE.Color) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
const vertexColor = (hit: THREE.Intersection) => {
  const colors = (hit.object as THREE.Mesh).geometry.attributes.color;
  return new THREE.Color().fromBufferAttribute(colors, hit.face!.a);
};

it("fits the hut's thatch courses inside the old hip and leaves Inés's approach dry and clear", () => {
  const parts: Part[] = [], atlas = { add: vi.fn() } as unknown as SignAtlas;
  const spot = THEME.cenote!, hx = spot.x + CENOTE_RADIUS + 4.8, hz = spot.z + 4.6;
  const floors = FLOORS.slice(), pools = POOLS.slice();
  const material = new THREE.MeshBasicMaterial();
  try {
    cenote(parts, atlas, spot);
    const roof = parts.filter(([, color]) => ["#765c3b", "#a5814d", "#987344"].includes(String(color)));
    const trim = parts.filter(([, color]) => String(color).toLowerCase() === "#e5d3ab");
    const original = new THREE.ConeGeometry(2.7, 1.6, 4).rotateY(Math.PI / 4).scale(1.15, 1, 1).translate(hx, 3.35, hz);
    original.computeBoundingBox();
    const bounds = new THREE.Box3(), point = new THREE.Vector3();
    for (const [geometry] of roof) {
      const position = geometry.attributes.position;
      for (let i = 0; i < position.count; i++) bounds.expandByPoint(point.fromBufferAttribute(position, i));
    }
    expect(bounds.min.distanceTo(original.boundingBox!.min)).toBeLessThan(0.0001);
    expect(bounds.max.distanceTo(original.boundingBox!.max)).toBeLessThan(0.0001);
    expect(roof.reduce((sum, [g]) => sum + triangles(g), 0) - triangles(original)
      + trim.reduce((sum, [g]) => sum + triangles(g), 0)).toBeLessThanOrEqual(80);
    original.dispose();
    const meshes = roof.map(([g, color]) => Object.assign(new THREE.Mesh(g, material), { name: String(color) }));
    for (const [y, color] of [[2.60, "#765c3b"], [2.86, "#a5814d"], [3.14, "#765c3b"], [3.40, "#987344"], [3.68, "#765c3b"], [3.95, "#a5814d"]] as const) {
      const [hit] = new THREE.Raycaster(new THREE.Vector3(hx + 4, y, hz), new THREE.Vector3(-1, 0, 0)).intersectObjects(meshes);
      expect(hit.object.name).toBe(color);
      expect(hit.face!.normal.y).toBeGreaterThan(0.5);
    }
    const panels = trim.map(([g]) => new THREE.Mesh(g, material));
    for (const y of [0.14, 0.94]) {
      const [hit] = new THREE.Raycaster(new THREE.Vector3(hx + 3, y, hz), new THREE.Vector3(-1, 0, 0)).intersectObjects(panels);
      expect(hit.point.x).toBeCloseTo(hx + 1.702);
    }
    const vests = parts.filter(([, color]) => ["#E66C32", "#E4AE38", "#EE8248", "#F4C55C", "#414846"].includes(String(color)));
    expect(vests.reduce((sum, [g]) => sum + triangles(g), 0) - 24).toBe(56);
    for (const [offset, ink, y] of [[-1.13, "#E66C32", 2.08], [0.88, "#E4AE38", 1.79]] as const) {
      const body = vests.find(([, color]) => color === ink)![0];
      const vest = new THREE.Mesh(body, material);
      const [hit] = new THREE.Raycaster(new THREE.Vector3(hx + 3, y, hz + offset), new THREE.Vector3(-1, 0, 0)).intersectObject(vest);
      expect(hit.face!.normal.x).toBeGreaterThan(0.9);
    }
    const orange = vests.find(([, color]) => color === "#E66C32")![0];
    orange.computeBoundingBox();
    expect(orange.boundingBox!.max.y).toBeCloseTo(2.38);
    const hanger = vests.find(([g, color]) => {
      g.computeBoundingBox();
      return color === "#414846" && g.boundingBox!.max.y > 2.5;
    })![0];
    expect(hanger.boundingBox!.max.y).toBeCloseTo(2.55);
    expect(hanger.boundingBox!.min.y).toBeCloseTo(2.23);
    const post = parts.find(([g, color]) => g instanceof THREE.CylinderGeometry && color === "#8a6a4a"
      && g.parameters.height === 2.6 && (g.computeBoundingBox(), g.boundingBox!.min.x > hx + 1.2 && g.boundingBox!.max.z < hz))![0];
    const eye = new THREE.Vector3(-117.7, 1.68, 0.15), postMesh = new THREE.Mesh(post, material);
    const axis = new THREE.Vector3(0, 1, 0), hook = new THREE.Vector3(hx + 0.72, 2.08, hz - 1.13);
    for (const [u, v] of [[-0.12, 0.27], [0.12, 0.27], [-0.18, -0.17], [0.18, -0.17]]) {
      const line = new THREE.Vector3(u, v, 0.125).applyAxisAngle(axis, Math.PI / 2 + 0.13).add(hook).sub(eye);
      expect(new THREE.Raycaster(eye, line.clone().normalize(), 0, line.length()).intersectObject(postMesh)).toHaveLength(0);
    }
    const colliders = new Colliders();
    cenoteWalk(colliders, spot.x, spot.z, WORLD.minX);
    expect(colliders.blocked(spot.guide!.ax, spot.guide!.az, 0.38)).toBe(false);
    expect(floorY(spot.guide!.ax, spot.guide!.az)).toBe(0);
    expect(atlas.add).toHaveBeenCalledWith(expect.stringContaining("cenote:"), expect.anything(), expect.anything(), expect.anything(),
      expect.anything(), expect.anything(), expect.anything(), expect.anything(), expect.anything(), expect.anything(), false, undefined);
  } finally {
    for (const [geometry] of parts) geometry.dispose();
    material.dispose();
    FLOORS.splice(0, FLOORS.length, ...floors); POOLS.splice(0, POOLS.length, ...pools);
  }
});

it("keeps La Buchaca's fired-clay joints narrow and low contrast on the existing room floor", () => {
  canvasDocument();
  const room = getInterior("pool-hall")!;
  const floor = room.group.children[0] as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>;
  const map = floor.material.map!, canvas = map.image as Canvas;
  expect([canvas.width, canvas.height]).toEqual([512, 512]);
  expect(map.repeat.toArray()).toEqual([11 / 4, 10 / 4]);
  expect(triangles(floor.geometry)).toBe(2);
  expect(floor.position.y).toBe(0);
  const grout = canvas.fills.find(({ w, h, color }) => w === 512 && h === 512 && color === "#9b765c")!;
  expect(grout).toBeDefined();
  const tiles = canvas.fills.filter(({ w, h }) => w > 50 && w < 64 && w === h);
  expect(tiles).toHaveLength(64);
  const jointLight = luminance(new THREE.Color(grout.color));
  for (const tile of tiles) {
    expect(64 - tile.w).toBeLessThanOrEqual(2);
    const clayLight = luminance(new THREE.Color(tile.color));
    expect((Math.max(clayLight, jointLight) + 0.05) / (Math.min(clayLight, jointLight) + 0.05)).toBeLessThan(1.6);
  }
  expect(canvas.rims.every((width) => width <= 1)).toBe(true);
  expect(canvas.paints.every((color) => Number(/,([\d.]+)\)$/.exec(color)![1]) <= 0.05)).toBe(true);
  expect(room.colliders.boxes).toContainEqual(expect.objectContaining({
    minX: -BILLIARDS_X, maxX: BILLIARDS_X, minZ: -BILLIARDS_Z, maxZ: BILLIARDS_Z,
  }));
});

it("weaves the three lotería cloths into the existing set while all paper boards and beans remain exposed", () => {
  const col = new Colliders(), group = loteriaTables(col);
  group.updateMatrixWorld(true);
  const mesh = group.children[0] as THREE.Mesh;
  expect(group.children).toHaveLength(4);
  expect(mesh.geometry.groups).toHaveLength(0);
  expect(triangles(mesh.geometry)).toBeLessThanOrEqual(2422 + 80 + 110 + 5 * 4);
  const paperAt = (x: number, z: number) => new THREE.Raycaster(new THREE.Vector3(x, 1.2, z), new THREE.Vector3(0, -1, 0)).intersectObject(mesh)[0];
  for (const x of [21.55, 22.75, 25.1, 26.2, 27.15]) {
    const paper = paperAt(x, TABLE_Z + 0.26);
    expect(vertexColor(paper).getHex()).toBe(0xfff0c8);
    expect(paper.point.y).toBeCloseTo(1.0446, 3);
    const near = paperAt(x, TABLE_Z + 0.45), far = paperAt(x, TABLE_Z + 0.07);
    expect(far.point.y - near.point.y).toBeCloseTo(0.114, 3);
    const [lip] = new THREE.Raycaster(new THREE.Vector3(x, 0.98, TABLE_Z + 0.51), new THREE.Vector3(0, 0, -1)).intersectObject(mesh);
    expect(lip.point.z).toBeCloseTo(TABLE_Z + 0.46);
    const beans = paperAt(x + 0.12, TABLE_Z + 0.390);
    expect([0x603329, 0x754331]).toContain(vertexColor(beans).getHex());
    expect(beans.point.y).toBeGreaterThan(1);
    for (const [dx, dz, ink] of [[-0.11, 0.169, 0xb94e3d], [0.11, 0.169, 0x267d78], [0.037, 0.205, 0x267d78],
      [0.077, 0.171, 0x267d78], [-0.11, 0.35, 0xcf933d]]) {
      expect(vertexColor(paperAt(x + dx, TABLE_Z + dz)).getHex()).toBe(ink);
    }
  }
  for (const x of TABLES) {
    expect(vertexColor(paperAt(x + 0.3, TABLE_Z - 0.455)).getHex()).toBe(0xe6cfa2);
    const [apron] = new THREE.Raycaster(new THREE.Vector3(x, 0.843, TABLE_Z + 0.8), new THREE.Vector3(0, 0, -1)).intersectObject(mesh);
    expect(vertexColor(apron).getHex()).toBe(0xe6cfa2);
    expect(apron.point.z).toBeCloseTo(TABLE_Z + 0.53);
    expect(col.blocked(x, TABLE_Z, 0.38)).toBe(true);
  }
  expect(col.boxes).toHaveLength(8);
  expect(col.circles).toHaveLength(4);
  expect(col.blocked(LOTERIA_APPROACH.x, LOTERIA_APPROACH.z, 0.38)).toBe(false);
  const holder = group.getObjectByName("loteria-card-holder") as THREE.Mesh;
  expect(holder.position.toArray()).toEqual([CALLER_CARD.x, CALLER_CARD.y, CALLER_CARD.z]);
  expect(triangles(holder.geometry)).toBe(106);
});

it("lights the worn sacbé beneath Kin's approach through the existing water-hall mesh", async () => {
  canvasDocument();
  const cave = buildCave();
  await Promise.resolve(); // finish the existing tree-flower paint microtask
  try {
    const stone = cave.group.getObjectByName("cave-agua") as THREE.Mesh;
    expect(cave.group.children.filter(({ name }) => cavePlan.CHAMBERS.some((c) => name === `cave-${c.id}`))).toHaveLength(5);
    expect(cave.group.getObjectsByProperty("isLight", true)).toHaveLength(0);
    const { position } = stone.geometry.attributes;
    const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    let slabTriangles = 0;
    for (let i = 0; i < position.count; i += 3) {
      a.fromBufferAttribute(position, i); b.fromBufferAttribute(position, i + 1); c.fromBufferAttribute(position, i + 2);
      if (![a, b, c].every((v) => Math.abs(v.y - 0.012) < 0.00001 && v.z >= -14 && v.z <= 3.2)) continue;
      slabTriangles++;
      expect(b.clone().sub(a).cross(c.clone().sub(a)).y).toBeGreaterThan(0);
      for (const v of [a, b, c]) {
        expect(cavePlan.walkable(v.x, v.z, 0.1)).toBe(true);
        expect(cavePlan.floorY(v.x, v.z)).toBe(0);
      }
    }
    expect(slabTriangles).toBeGreaterThanOrEqual(32);
    expect(slabTriangles).toBeLessThanOrEqual(64);
    for (const [x, z] of [[0, 0], [0, -4.3], [-0.15, -10], [-0.3, -13.2], [1.2, -0.7]]) {
      const hits = new THREE.Raycaster(p.set(x, 0.3, z), new THREE.Vector3(0, -1, 0)).intersectObject(stone);
      const wear = hits.find((hit) => Math.abs(hit.point.y - 0.012) < 0.00001)!;
      const ground = hits.find((hit) => Math.abs(hit.point.y) < 0.00001)!;
      expect(wear).toBeDefined(); expect(ground).toBeDefined();
      expect(luminance(vertexColor(wear))).toBeGreaterThan(luminance(vertexColor(ground)) * 1.1);
    }
    expect(cave.colliders.blocked(1.2, -0.7, 0.38)).toBe(false);
  } finally {
    cave.group.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
        o.geometry.dispose();
        for (const material of Array.isArray(o.material) ? o.material : [o.material]) material.dispose();
      }
    });
  }
});

it("weaves two flat-crowned roots into the existing river chamber geometry", async () => {
  canvasDocument();
  const cave = buildCave();
  await Promise.resolve();
  try {
    const rock = cave.group.getObjectByName("cave-rio") as THREE.Mesh;
    const { x0, x1, z0, z1 } = cavePlan.BRIDGE, middle = (x0 + x1) / 2;
    const { position: p, color } = rock.geometry.attributes;
    const onRootLevel = (y: number) => [0.146, 0.104, 0.012, -0.030, 0.035, -0.007].some((h) => Math.abs(h - y) < 1e-5);
    let triangles = 0;
    const crown = new THREE.Box3(), crownColors: number[][] = [];
    for (let i = 0; i < p.count; i += 3) {
      const face = [i, i + 1, i + 2];
      if (face.every(j => Math.abs(Math.abs(p.getX(j) - middle) - 0.47) < 0.15
        && p.getZ(j) >= z0 - 1e-5 && p.getZ(j) <= z1 + 0.07001 && onRootLevel(p.getY(j)))) triangles++;
      if (face.every(j => Math.abs(p.getX(j) - (middle + 0.47)) < 0.046
        && Math.abs(p.getZ(j) - z1) <= 0.07001 && Math.abs(p.getY(j) - 0.146) < 1e-5)) {
        for (const j of face) crown.expandByPoint(new THREE.Vector3().fromBufferAttribute(p, j));
        crownColors.push([color.getX(i), color.getY(i), color.getZ(i)]);
      }
    }
    expect(triangles).toBe(192 + 96);
    expect(crown.getSize(new THREE.Vector3()).toArray()).toEqual([expect.closeTo(0.09), 0, expect.closeTo(0.14)]);
    expect(crownColors).toHaveLength(2);
    expect(crownColors[0]).toEqual(crownColors[1]);
    expect(Array.isArray(rock.material)).toBe(false);
    expect(cavePlan.floorY(middle, (z0 + z1) / 2)).toBe(0);
  } finally {
    cave.group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        for (const material of Array.isArray(o.material) ? o.material : [o.material]) material.dispose();
      }
    });
  }
});
