import { Color, InstancedMesh, Mesh, MeshBasicMaterial, Vector3 } from "three";
import { beforeAll, expect, it, vi } from "vitest";
import { collisionRanges } from "../src/game/collisionGeometry";
import { BUILDINGS, GAS_FORECOURT, STALLS } from "../src/game/world/layout";
import { buildTown } from "../src/game/world/town";
import { townCanvasDocument } from "../tools/town-canvas-stub";

const front = (id: string, minY = 0, maxY = Infinity) => {
  const { x, z, w, d } = BUILDINGS.find((b) => b.id === id)!;
  return [x - w / 2 - 4, x + w / 2 + 4, z - d / 2 - 5, z + d / 2 + 5, minY, maxY];
};
const { x: gasX, z: gasZ } = GAS_FORECOURT!;
const counter = (goods: string) => {
  const { x, z } = STALLS.find((s) => s.goods === goods)!;
  return [x - 2, x + 2, z - 0.81, z + 0.81, 0.82, 1.62];
};
const checks = [
  ["airport doors", "#aacdde", [133.85, 133.9, -10, -6, 0, 2.5], "town-solid-", 4],
  ["Threads jacket", "#e9c46a", [-21, -18, 0.03, 0.48, 1.32, 1.92], "shop-windows", 300],
  ["salon mirror", "#dfdaca", front("salon"), "town-solid-", 12],
  ["Gas & Go pumps", "#eee7d7", [gasX - 9, gasX + 5, gasZ - 1, gasZ + 1, 1, 1.71], "town-solid-", 24],
  ["Brightline transom", "#91b1bd", front("office"), "town-solid-", 2],
  ["Center Street stone return", "#797f74", [5, 6, 0.34, 3.1, 0, 0.5], "town-solid-", 2],
  ["West Street curb", "#e1d8c5", [-74.07, -70.94, -48.61, -43.49, -0.00001, 0.08], "town-solid-", 12],
  ["East Street rental return", "#286d60", [75.8, 92.2, 9.9, 12.7, 0, 0.5], "town-solid-", 6],
  ["Harbor Bank entablature", "#d8ccb2", front("bank", 5.06, 5.43), "town-solid-", 12],
  ["post office flag", "#293f66", front("post", 7.9, 8.9), "town-solid-", 4],
  ["hotel flag standoffs", "#9c7650", front("hotel"), "town-solid-", 24],
  ["museum column shoes", "#b7ad97", front("museum", 0.5, 1), "town-solid-", 96],
  ["trattoria cheese", "#e4b84f", front("trattoria"), "shop-windows", 56],
  ["pharmacy cartons", "#408477", front("pharmacy"), "shop-windows", 96],
  ["rental model turntables", "#45665e", front("rental"), "shop-windows", 192],
  ["Dan's attic window", "#784736", front("dan", 3.9, 4.5), "town-solid-", 12],
  ["passenger train wheels", "#485155", [22, 82, 84, 88, 0, 0.65], "town-solid-", 256],
  ["apartment slab undersides", "#aa977d", front("apartments"), "town-solid-", 30],
  ["station canopy brackets", "#633c36", front("station"), "town-solid-", 8],
  ["park pond reeds", "#777e47", [103, 112, -40, -38.75, 0, 0.84], "town-solid-", 16],
  ["gym dumbbells", "#305960", front("gym"), "shop-windows", 192],
  ["Corner Pocket cue", "#406c58", front("pool-hall", 0.9, 2.25), "town-solid-", 1],
  ["market flower bunches", "#d98a91", counter("flowers"), "town-solid-", 800],
  ["Sophie’s cake", "#ecd3a4", [-59, -56, 65, 67, 1.1, 1.15], "town-solid-", 6],
  ["aircraft landing gear", "#2f3a40", [165, 188, 38, 46, -0.000001, 1.1], "town-solid-", 72],
  ["taxi pickup north collar", "#ecd6ab", [126.34, 126.66, -5.16, -4.84, 0.64, 0.78], "town-solid-", 16],
  ["taxi pickup south collar", "#ecd6ab", [126.34, 126.66, 0.84, 1.16, 0.64, 0.78], "town-solid-", 16],
  ["Harbor Surf kickboard", "#235955", [-107, -97, -71, -61, -0.3, 1.5], "town-solid-", 2],
  ["Farm Veggies carrots", "#df7846", counter("veg"), "town-solid-", 96],
  ["Fresh Fruit pears", "#e4b74e", counter("fruit"), "town-solid-", 288],
  ["Bakery loaf cuts", "#f0d5a5", counter("bread"), "town-solid-", 12],
  ["lobster rolls", "#c65a48", [12.6, 13, -30, -29, 1.55, 1.8], "town-solid-", 4],
  ["Pier Restaurant seaward windows", "#7197a0", [-36, -24, -86.05, -86.01, 4, 5.5], "town-solid-", 6],
  ["harbor skyline cupola", "#426c70", [-31.2, -28.8, -81, -79, 10.5, 11.5], "town-solid-", 20],
] as const;

let town: ReturnType<typeof buildTown>, meshes: Mesh[];
const colorKey = (r: number, g: number, b: number) => [r, g, b].map(Math.fround).join("/");
const paint = new Map<unknown, Set<string>>();

beforeAll(() => {
  const stub = townCanvasDocument();
  vi.stubGlobal("document", {
    createElement: () => {
      const canvas = stub.createElement();
      const original = canvas.getContext();
      const colors = new Set<string>();
      paint.set(canvas, colors);
      canvas.getContext = () => new Proxy(original, {
        get(target, key) {
          if (key === "fill" || key === "fillRect" || key === "stroke" || key === "fillText") {
            return () => colors.add(String(Reflect.get(target, key === "stroke" ? "strokeStyle" : "fillStyle")));
          }
          return Reflect.get(target, key);
        },
      });
      return canvas;
    },
  });
  try { town = buildTown(); }
  finally { vi.unstubAllGlobals(); }
  town.group.updateMatrixWorld(true);
  meshes = [];
  town.group.traverse((object) => { if (object instanceof Mesh) meshes.push(object); });
});

function triangles(mesh: Mesh) {
  const g = mesh.geometry;
  return Math.min(g.drawRange.count, g.index?.count ?? g.getAttribute("position").count) / 3;
}

it.each(checks)("%s is in one material batch", (_place, hex, area, batch, limit) => {
  const color = new Color(hex), key = colorKey(color.r, color.g, color.b);
  const [x0, x1, z0, z1, y0, y1] = area, matches = new Set<Mesh>();
  let count = 0;
  const v = new Vector3();
  for (const mesh of meshes) {
    if (!mesh.name.startsWith(batch)) continue;
    const g = mesh.geometry, p = g.getAttribute("position"), c = g.getAttribute("color");
    if (!c) continue;
    for (let i = 0, len = triangles(mesh) * 3; i < len; i += 3) {
      const a = g.index?.getX(i) ?? i;
      v.fromBufferAttribute(p, a).applyMatrix4(mesh.matrixWorld);
      if (v.x < x0 || v.x > x1 || v.z < z0 || v.z > z1 || v.y < y0 || v.y > y1) continue;
      if (colorKey(c.getX(a), c.getY(a), c.getZ(a)) !== key) continue;
      matches.add(mesh); count++;
    }
  }
  expect(matches.size).toBe(1);
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThanOrEqual(limit);
  const [mesh] = matches;
  expect(mesh.material).toMatchObject({ vertexColors: true, transparent: false, map: null });
  expect(mesh.geometry.groups).toHaveLength(0);
});

it("places the airport fascia at the canopy edge using the existing sign pass", () => {
  const sign = town.group.getObjectByName("terminal-fascia") as Mesh;
  expect(sign.material).toBeInstanceOf(MeshBasicMaterial);
  expect(sign.position.distanceTo(new Vector3(125.998, 6.15, -8))).toBeLessThan(0.0001);
  expect(triangles(sign)).toBe(2);
  expect(collisionRanges(sign.geometry)).toEqual([[6, 12]]);
  expect(paint.get((sign.material as MeshBasicMaterial).map!.image)).toEqual(new Set(["#f4f6f8", "#244d72"]));
});

it.each([
  ["Center Street", ["#c7bda7", "#938a79"]],
  ["West Street", ["#c4baa4", "#685843"]],
  ["East Street", ["#ddd4ba", "#a69e8b"]],
  ["Cedar Lane", ["#b7ac97", "#c9bea7"]],
  ["park pond", ["#55989c", "#8ab9ae", "#ad9e79"]],
])("paints %s on the existing ground canvas", (_name, colors) => {
  const canvas = paint.get(town.groundCanvas)!;
  for (const color of colors) expect(canvas.has(color)).toBe(true);
});

it.each([
  ["police badge", "#c3a25a", 58, 4.8, -18.8],
  ["station clock", "#682f32", 45, 7.4, 48.88],
  ["clinic panel", "#344c57", 95, 0.64, 29.39],
  ["gym hours", "#245e65", -20.7, 1.75, 48.88],
])("keeps %s on one existing canvas and a single material", (_name, color, x, y, z) => {
  const signs = meshes.filter((m) => m.material instanceof MeshBasicMaterial && m.position.distanceTo(new Vector3(x, y, z)) < 0.01);
  expect(signs).toHaveLength(1);
  expect(paint.get((signs[0].material as MeshBasicMaterial).map!.image)?.has(color)).toBe(true);
});

it("opens both pier rails and keeps the weathered deck in two retained draws", () => {
  const rail = town.group.getObjectByName("pier-rail") as Mesh;
  const deck = town.group.getObjectByName("pier") as Mesh;
  expect(triangles(rail) - 24).toBe(168);
  expect(triangles(deck) - 24).toBe(76);
  for (const mesh of [rail, deck]) {
    expect(mesh.castShadow).toBe(true);
    expect(mesh.geometry.groups).toHaveLength(0);
    expect(Array.isArray(mesh.material)).toBe(false);
    expect(collisionRanges(mesh.geometry).reduce((n, [a, b]) => n + b - a, 0)).toBe(72);
  }
  rail.geometry.computeBoundingBox();
  expect(rail.geometry.boundingBox!.max.y).toBeCloseTo(1.3);
});

it("preserves the town draw and shadow budget and a single instanced maple crown", () => {
  expect(meshes).toHaveLength(197);
  expect(meshes.filter((mesh) => mesh.castShadow)).toHaveLength(52);
  expect(meshes.reduce((n, mesh) => n + triangles(mesh), 0)).toBeLessThanOrEqual(180060);
  const crown = town.group.getObjectByName("maple-crowns");
  expect(crown).toBeInstanceOf(InstancedMesh);
  expect(triangles(crown as Mesh)).toBe(200);
  expect(town.colliders.circles.some(({ x, z }) => x === 68 && z === -46)).toBe(true);
});
