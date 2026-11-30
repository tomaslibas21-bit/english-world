import { Color, Frustum, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { beforeAll, expect, it, vi } from "vitest";
import { collisionRanges } from "../src/game/collisionGeometry";
import { BUILDINGS, GAS_FORECOURT, OUTDOOR_NPCS, STALLS } from "../src/game/world/layout";
import { FALL } from "../src/game/world/maple";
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
  ["museum frieze lower band", "#978d79", front("museum", 6.99, 7.16), "town-solid-", 2],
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
  ["Sophie’s cake at the gate-facing end", "#ecd3a4", [-56.4, -55.6, 65, 67, 1.076, 1.228], "town-solid-", 18],
  ["Center Street refuge top", "#c7bda7", [-4.57, -1.5, -1.75, -0.51, 0.011, 0.013], "markings", 6],
  ["Center Street refuge border", "#938a79", [-4.57, -1.5, -1.75, -0.51, 0.011, 0.013], "markings", 14],
  ["flower market coral blooms", "#e87473", counter("flowers"), "town-solid-", 120],
  ["aircraft leading edge", "#849ba6", [173, 179, 31.8, 52.2, 2.07, 2.56], "town-solid-", 32],
  ["aircraft underside", "#758b96", [173, 179, 31.8, 52.2, 2.07, 2.56], "town-solid-", 32],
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
const lettering = new Map<unknown, { words: string; x: number; y: number; width?: number; font: string }[]>();
const groundRects: { canvas: unknown; color: string; rect: number[] }[] = [];
const gradientFills = new Map<unknown, number>();

beforeAll(() => {
  const stub = townCanvasDocument();
  vi.stubGlobal("document", {
    createElement: () => {
      const canvas = stub.createElement();
      const original = canvas.getContext();
      const colors = new Set<string>();
      paint.set(canvas, colors);
      const text: { words: string; x: number; y: number; width?: number; font: string }[] = [];
      lettering.set(canvas, text);
      canvas.getContext = () => new Proxy(original, {
        get(target, key) {
          if (key === "fill" || key === "fillRect" || key === "stroke" || key === "fillText") {
            return (...args: unknown[]) => {
              const style = Reflect.get(target, key === "stroke" ? "strokeStyle" : "fillStyle");
              const color = String(style);
              colors.add(color);
              if (key === "fillText") {
                const [words, x, y, width] = args as [string, number, number, number | undefined];
                text.push({ words, x, y, width, font: String(Reflect.get(target, "font")) });
              }
              if (key === "fillRect") {
                if (typeof style === "object") gradientFills.set(canvas, (gradientFills.get(canvas) ?? 0) + 1);
                if (["#ddd4ba", "#988e7d", "#5b5d56", "#968b78", "#cbbfa8"].includes(color))
                  groundRects.push({ canvas, color, rect: args as number[] });
              }
            };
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
  // The 10 m sign clears its backing at x = 126 by 40 mm.
  expect(sign.position.distanceTo(new Vector3(125.96, 6.15, -8))).toBeLessThan(0.0001);
  expect(triangles(sign)).toBe(2);
  expect(collisionRanges(sign.geometry)).toEqual([[6, 12]]);
  expect(paint.get((sign.material as MeshBasicMaterial).map!.image)).toEqual(new Set(["#f4f6f8", "#244d72"]));
});

it.each([[1280, 800], [390, 844]])("omits the back-facing terminal fascia at the taxi curb at %i × %i", (w, h) => {
  const sign = town.group.getObjectByName("terminal-fascia") as Mesh;
  const aspect = w / h;
  const fov = aspect >= 1 ? 48 : 2 * Math.atan(Math.tan(Math.PI * 48 / 360) / aspect) * 180 / Math.PI;
  const camera = new PerspectiveCamera(fov, aspect, 0.1, 900);
  const aim = (x: number, y: number, z: number, tx: number, ty: number, tz: number) => {
    camera.position.set(x, y, z);
    camera.lookAt(tx, ty, tz);
    camera.updateMatrixWorld(true);
    return new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  };
  const taxi = aim(126.4, 5, 5.3, 121.6, 1, -3.7);
  expect(taxi.intersectsObject(sign)).toBe(true); // The default bound includes the old sampling plane.
  expect(sign.intersectsFrustum(taxi)).toBe(false);
  expect(sign.intersectsFrustum(aim(116, 1.7, -8, 126, 6.15, -8))).toBe(true);
});

it.each([
  ["lawns, park grass and asphalt", ["#8fc66a", "#9bd070", "#5b6067"]],
  ["West Street", ["#c4baa4", "#685843"]],
  ["East Street", ["#ddd4ba", "#988e7d"]],
  ["Cedar Lane", ["#968b78", "#cbbfa8"]],
  ["park pond", ["#55989c", "#8ab9ae", "#ad9e79"]],
])("paints %s on the existing ground canvas", (_name, colors) => {
  const canvas = paint.get(town.groundCanvas)!;
  for (const color of colors) expect(canvas.has(color)).toBe(true);
});

it("uses the live asphalt and brick colours on their existing textures", () => {
  expect(gradientFills.get(town.groundCanvas)).toBe(1);
  const walk = town.group.getObjectByName("brick-walk") as Mesh<Mesh["geometry"], MeshLambertMaterial>;
  expect(paint.get(walk.material.map!.image)).toEqual(
    new Set(["#a89684", "#b9664c", "#ad5c45", "#c27458", "#b56a52", "#a65843", "#c07a5f"]),
  );
});

it.each([
  ["police badge", "#c3a25a", 58, 4.8, -18.8],
  ["station clock", "#682f32", 45, 7.4, 48.88],
  ["clinic panel", "#344c57", 95, 0.75, 29.39],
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
  expect(meshes.length).toBeLessThanOrEqual(197);
  expect(meshes.filter((mesh) => mesh.castShadow)).toHaveLength(52);
  const preview = town.group.getObjectByName("desert-road-crest") as Mesh;
  const primary = collisionRanges(preview.geometry).reduce((n, [a, b]) => n + (b - a) / 3, 0);
  const continuations = triangles(preview) - primary;
  expect(continuations).toBeLessThanOrEqual(10_000);
  expect(meshes.reduce((n, mesh) => n + triangles(mesh), 0) - continuations).toBeLessThanOrEqual(180060);
  const crown = town.group.getObjectByName("maple-crowns");
  expect(crown).toBeInstanceOf(InstancedMesh);
  expect(triangles(crown as Mesh)).toBe(200);
  const maples = crown as InstancedMesh;
  expect(maples.geometry.hasAttribute("color")).toBe(false);
  const palette = new Set<string>(), color = new Color();
  for (let i = 0; i < maples.count; i++) {
    maples.getColorAt(i, color);
    palette.add(color.getHexString());
  }
  expect(palette).toEqual(new Set(FALL.map((hex) => hex.slice(1))));
  expect(town.colliders.circles.some(({ x, z }) => x === 68 && z === -46)).toBe(true);
});

const paintedSign = (mesh: Mesh) => (mesh.material as MeshBasicMaterial).map!.image;

it("keeps the gas fascia seated at the canopy top with its wording in the upper two-thirds", () => {
  const sign = town.group.getObjectByName("gas-canopy-sign") as Mesh;
  expect(sign.parent?.name).toBe("gas-canopy-assembly");
  expect(triangles(sign)).toBe(2);
  const p = sign.geometry.getAttribute("position");
  expect(Math.min(...[0, 1, 2, 3].map(i => sign.position.y + p.getY(i)))).toBeCloseTo(5.3);
  expect(Math.max(...[0, 1, 2, 3].map(i => sign.position.y + p.getY(i)))).toBeCloseTo(6.25);
  expect(paint.get(paintedSign(sign))?.has("#ad392e")).toBe(true);
  expect(lettering.get(paintedSign(sign))?.at(-1)).toMatchObject({ words: "Gas & Go", x: 384, y: 35 });
});

it("uses two uncompressed welcome lines on the clinic board", () => {
  const panel = meshes.find(m => m.material instanceof MeshBasicMaterial && m.position.distanceTo(new Vector3(95, 0.75, 29.39)) < 0.01)!;
  expect(triangles(panel)).toBe(2);
  expect(paintedSign(panel)).toMatchObject({ width: 384, height: 284 });
  expect(lettering.get(paintedSign(panel))).toEqual([
    { words: "Family Clinic", x: 102, y: 51, width: 265, font: "800 44px Nunito, Arial" },
    { words: "Walk-ins", x: 192, y: 136, width: undefined, font: "800 76px Nunito, Arial" },
    { words: "welcome", x: 192, y: 221, width: undefined, font: "800 76px Nunito, Arial" },
  ]);
});

it("paints three countable bay ends and two continuous Cedar Lane tracks", () => {
  const ground = groundRects.filter(row => row.canvas === town.groundCanvas);
  const bayEnds = ground.filter(({ color, rect }) => color === "#ddd4ba" && Math.abs(rect[2] - 0.9 * 6) < 1e-4);
  expect(bayEnds).toHaveLength(3);
  const margin = ground.find(row => row.color === "#5b5d56")!.rect;
  for (const { rect } of bayEnds) {
    expect(rect[3] / 6).toBeCloseTo(0.4);
    expect(rect[1]).toBeGreaterThan(margin[1]);
    expect(rect[1] + rect[3]).toBeLessThan(margin[1] + margin[3]);
  }
  const apron = ground.find(row => row.color === "#988e7d")!;
  expect(apron.rect[2] / 6).toBeCloseTo(0.65);
  const strips = ground.filter(row => row.color === "#968b78").map(row => row.rect);
  expect(strips).toHaveLength(2);
  for (const strip of strips) expect(strip[2] / 6).toBeCloseTo(0.48);
  expect((strips[1][0] - strips[0][0] - strips[0][2]) / 6).toBeCloseTo(1.08);
  expect(strips[0][1]).toBeCloseTo(strips[1][1]);
});

function colorAt(x: number, y: number, z: number, dx: number, dy: number, dz: number, far = 2) {
  const hit = new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz), 0, far)
    .intersectObjects(meshes, false)[0];
  expect(hit).toBeDefined();
  return "#" + new Color().fromBufferAttribute((hit!.object as Mesh).geometry.getAttribute("color"), hit!.face!.a).getHexString();
}

it("presents a continuous teal rental base at the old accent height", () => {
  for (const x of [76.1, 84, 91.9]) expect(colorAt(x, 0.427, 13, 0, 0, -1)).toBe("#286d60");
  expect(colorAt(75, 0.427, 11.5, 1, 0, 0)).toBe("#286d60");
});

it("keeps the flower vendor's face clear from both inspection approaches", () => {
  const seller = OUTDOOR_NPCS.find(npc => npc.npc === "mrs_lee")!;
  const bouquet = new Set([0xd98a91, 0xe7b75d, 0xe87473, 0x526c4a]);
  const color = new Color();
  for (const eye of [new Vector3(7.5, 1.75, -36.8), new Vector3(12.55, 2.3, -36.9)]) {
    for (const dx of [-0.12, 0, 0.12]) for (const y of [1.42, 1.57]) {
      const toFace = new Vector3(seller.x + dx, y, seller.z).sub(eye);
      const ray = new Raycaster(eye, toFace.clone().normalize(), 0, toFace.length() - 0.01);
      const flowers = ray.intersectObjects(meshes, false).filter(({ object, face }) => {
        const colors = (object as Mesh).geometry.getAttribute("color");
        return colors && face && bouquet.has(color.fromBufferAttribute(colors, face.a).getHex());
      });
      expect(flowers.map(hit => hit.point.toArray())).toEqual([]);
    }
  }
});

it("seats two separate cream diamonds in the visible shoulder of each long loaf", () => {
  const eye = new Vector3(47.6, 2.2, -29.5), crumb = new Color("#f0d5a5");
  const centers: Vector3[] = [];
  for (const mesh of meshes) {
    if (!mesh.name.startsWith("town-solid-")) continue;
    const { position, color } = mesh.geometry.attributes;
    if (!color) continue;
    for (let i = 0; i < triangles(mesh) * 3; i += 3) {
      if (position.getX(i) < 45.7 || position.getX(i) > 48 || position.getZ(i) < -37 || position.getZ(i) > -35
        || Math.abs(color.getX(i) - crumb.r) > 1e-5 || Math.abs(color.getY(i) - crumb.g) > 1e-5
        || Math.abs(color.getZ(i) - crumb.b) > 1e-5) continue;
      centers.push(new Vector3().fromBufferAttribute(position, i)
        .add(new Vector3().fromBufferAttribute(position, i + 1)).add(new Vector3().fromBufferAttribute(position, i + 2))
        .multiplyScalar(1 / 3).applyMatrix4(mesh.matrixWorld));
    }
  }
  expect(centers).toHaveLength(12);
  for (const center of centers) {
    const hit = new Raycaster(eye, center.clone().sub(eye).normalize(), 0, 10).intersectObjects(meshes, false)[0];
    expect(hit?.point.distanceTo(center)).toBeLessThan(0.001);
  }
});

it("wraps the cream icing down the side of the party cake", () => {
  expect(colorAt(-55.4, 1.15, 66.11, -1, 0, 0)).toBe("#ecd3a4");
  expect(colorAt(-55.4, 1.0, 66.11, -1, 0, 0)).toBe("#bd845d");
  expect(colorAt(-55.66, 1.4, 66.11, 0, -1, 0)).toBe("#51453e");
});

it("joins each Brightline jamb to the head with an edge-to-edge transom", () => {
  for (const x of [50.975, 53.025]) {
    expect(colorAt(x, 2.90, 0, 0, 0, 1)).toBe("#d9ccae");
    expect(colorAt(x, 2.95, 0, 0, 0, 1)).toBe("#d9ccae");
  }
  for (const x of [51.12, 52.88]) expect(colorAt(x, 2.88, 0, 0, 0, 1)).toBe("#91b1bd");
});

it("keeps a train door stripe level with the belt and leaves a dark jamb on either side", () => {
  const end = (z: number, y = 1.10) => colorAt(21.5, y, z, 1, 0, 0);
  for (const side of [-1, 1]) {
    expect(end(86 + side * 0.39)).toBe("#5a3432");
    expect(end(86 + side * 0.7)).toBe("#f4f1ea");
  }
  expect(end(86)).toBe("#f4f1ea");
  expect(end(86, 0.89)).toBe("#343c40");
  const below = new Raycaster(new Vector3(21.5, 0.50, 87.25), new Vector3(1, 0, 0), 0, 2);
  expect(below.intersectObjects(meshes, false)).toHaveLength(0);
});

it("keeps the refuge nose between the crossing bars in the existing markings pass", () => {
  expect(colorAt(-2, 0.045, -1.69, 0, -1, 0, 0.049)).toBe("#938a79");
  expect(colorAt(-2, 0.045, -1.6, 0, -1, 0, 0.049)).toBe("#c7bda7");
  for (const x of [-2.233, -1.726]) {
    const hits = new Raycaster(new Vector3(x, 0.05, -1.68), new Vector3(0, -1, 0), 0, 0.049)
      .intersectObject(town.group.getObjectByName("markings")!);
    expect(hits).toHaveLength(0);
  }
});

it("fills all twelve Main Street spans with flags in the live five-colour cycle", () => {
  const mesh = town.group.getObjectByName("bunting") as Mesh;
  const { position, sway, color } = mesh.geometry.attributes;
  const palette = ["c8392f", "f6ecd9", "e8833a", "2f6b4f", "f2b440"];
  const lengths: number[] = [];
  let nextSpan = true, flags = 0;
  for (let i = 2; i < position.count; i += 3) {
    if (sway.getX(i) === 0) {
      nextSpan = true;
      continue;
    }
    if (nextSpan) lengths.push(0);
    else expect(Math.hypot(position.getX(i) - position.getX(i - 3), position.getZ(i) - position.getZ(i - 3))).toBeCloseTo(0.66, 4);
    nextSpan = false;
    lengths[lengths.length - 1]++;
    expect(new Color().fromBufferAttribute(color, i).getHexString()).toBe(palette[flags++ % palette.length]);
  }
  expect(lengths).toHaveLength(12);
  expect(Math.min(...lengths)).toBeGreaterThanOrEqual(22);
  expect(triangles(mesh)).toBeLessThanOrEqual(713);
});

it("keeps the post office lettering clear of the restored bunting from the phone approach", () => {
  const mesh = town.group.getObjectByName("bunting")!;
  const plaque = meshes.find((m) => (m.material as MeshBasicMaterial).map?.name === "U.S. Post Office")!;
  const eye = new Vector3(33.3, 2.65, -12.05);
  for (const x of [-3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.3]) {
    for (const y of [-0.35, 0, 0.35]) {
      const delta = plaque.localToWorld(new Vector3(x, y, 0)).sub(eye);
      const ray = new Raycaster(eye, delta.clone().normalize(), 0, delta.length());
      expect(ray.intersectObject(mesh)).toHaveLength(0);
    }
  }
});

it("moves the pier maple's trunk and crown with its circular footprint", () => {
  const trunk = town.group.getObjectByName("maple-trunks") as InstancedMesh;
  const crown = town.group.getObjectByName("maple-crowns") as InstancedMesh;
  const pose = new Matrix4(), origin = new Vector3(), poses: number[] = [];
  for (let i = 0; i < trunk.count; i++) {
    trunk.getMatrixAt(i, pose);
    origin.setFromMatrixPosition(pose);
    if (Math.abs(origin.z + 61.8) < 0.001 && origin.x > -40 && origin.x < -33) {
      poses.push(origin.x);
      const leaf = new Matrix4();
      crown.getMatrixAt(i, leaf);
      expect(leaf).toEqual(pose);
    }
  }
  expect(poses).toHaveLength(1);
  expect(poses[0]).toBeCloseTo(-34.65369, 4);
  expect(town.colliders.circles.some(c => Math.abs(c.x - poses[0]) < 0.001 && c.z === -61.8 && c.r === 0.2975)).toBe(true);
});

it("opens a wedge through the two facing crown lobes", () => {
  const crown = town.group.getObjectByName("maple-crowns") as InstancedMesh;
  const local = new Mesh(crown.geometry, new MeshBasicMaterial());
  const hits = (x: number, y: number) => new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1))
    .intersectObject(local).length;
  for (const y of [3.02, 3.13, 3.24]) for (const x of [0.39, 0.53, 0.60])
    expect(hits(x, y)).toBe(0);
  expect(hits(0.88, 3.02)).toBeGreaterThan(0);
  expect(hits(0.14, 3.25)).toBeGreaterThan(0);
  local.material.dispose();
});

it("leaves 0.45 m of cream below the seaward cupola vent", () => {
  const bounds = [9.84 + 0.2, 9.84 + 0.53, 9.84 + 0.69];
  for (const [i, y] of bounds.entries()) {
    expect(colorAt(-30, y, -82, 0, 0, 1)).toBe(i === 0 ? "#e1d6bc" : "#55747c");
  }
});
