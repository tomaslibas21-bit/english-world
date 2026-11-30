import { ROAD_CONES } from "../src/content/road";
import { readFileSync, readdirSync } from "node:fs";
import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Ambient } from "../src/game/ambient";
import { Ledges } from "../src/game/ledges";
import type { NavGrid } from "../src/game/nav";
import { CAR_MODELS, carFootprint, carLedges, carModelEntry, isCarModelLoaded, loadCarModel, loadedCarModelCount, type CarModelName } from "../src/game/world/carModels";
import { CarVisuals } from "../src/game/world/carVisuals";
import { BUILDINGS, OUTDOOR_NPCS, PARKED_CARS, TAXI, TRAFFIC_CARS } from "../src/game/world/layout";
import { THEME } from "../src/game/world/theme";
import { makeParkedCars } from "../src/game/world/town";

const assets = new URL("../public/models/cars/", import.meta.url);
const names = Object.keys(CAR_MODELS) as CarModelName[];

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("car models", () => {
  it("ships the registered models, shares the palette, and matches the loaded meshes to the collision metadata", async () => {
    expect(readdirSync(assets).filter((name) => name.endsWith(".glb")).sort()).toEqual([...names.map((name) => carModelEntry(name).file), ...ROAD_CONES].sort());
    expect(readdirSync(new URL("Textures/", assets))).toEqual(["colormap.png"]);

    vi.stubGlobal("self", globalThis);
    vi.stubGlobal("ProgressEvent", Event);
    const fetchFile = vi.fn(async (url: string) => {
      const file = new URL(url, "http://localhost").pathname.split("/").at(-1)!;
      return new Response(readFileSync(new URL(file, assets)));
    });
    vi.stubGlobal("fetch", fetchFile);
    const palette = new THREE.Texture<HTMLImageElement>();
    const loadPalette = vi.spyOn(THREE.TextureLoader.prototype, "load").mockImplementation((url, onLoad) => {
      expect(url).toMatch(/\/models\/cars\/Textures\/colormap\.png$/);
      queueMicrotask(() => onLoad?.(palette));
      return palette;
    });

    expect(isCarModelLoaded("taxi")).toBe(false);
    const taxi = loadCarModel("taxi");
    expect(loadCarModel("taxi")).toBe(taxi);
    const models = await Promise.all(names.map(loadCarModel));
    expect(isCarModelLoaded("taxi")).toBe(true);
    expect(await loadCarModel("taxi")).toBe(await taxi);
    expect(loadedCarModelCount()).toBe(names.length);
    expect(fetchFile).toHaveBeenCalledTimes(names.length);
    expect(loadPalette).toHaveBeenCalledTimes(1);

    const material = (models[0].createInstance().getObjectByName("body") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>).material;
    expect(material.map).toBe(palette);
    models.forEach((model, i) => {
      const entry = carModelEntry(names[i]);
      const group = model.createInstance();
      const { min, max } = new THREE.Box3().setFromObject(group);
      const { width, length, height } = entry.collisionBox;
      expect(model.entry).toBe(entry);
      expect(width).toBeGreaterThan(1.75);
      expect(width).toBeLessThan(2.3);
      expect(length).toBeGreaterThan(3.8);
      expect(length).toBeLessThan(5.6);
      expect(height).toBeGreaterThan(1.4);
      expect(height).toBeLessThan(2.8);
      expect(min.x).toBeCloseTo(-width / 2, 5);
      expect(max.x).toBeCloseTo(width / 2, 5);
      expect(min.y).toBeCloseTo(0, 5);
      expect(max.y).toBeCloseTo(height, 5);
      expect(min.z).toBeCloseTo(-length / 2, 5);
      expect(max.z).toBeCloseTo(length / 2, 5);
      for (const name of entry.wheelNodes) expect(group.getObjectByName(name)).toBeInstanceOf(THREE.Mesh);
      group.traverse((obj) => { if (obj instanceof THREE.Mesh) expect(obj.material).toBe(material); });
      const pieces = carLedges(names[i], 0, 0, 0);
      expect(Math.max(...pieces.map((piece) => piece.top))).toBeCloseTo(max.y, 5);
      expect(pieces[0]).toMatchObject(carFootprint({ model: names[i], x: 0, z: 0, rot: 0 }));
    });
    const sedan = models[names.indexOf("sedan")];
    const original = sedan.createInstance().getObjectByName("body") as THREE.Mesh;
    const blue = sedan.createInstance("#4a7bb7").getObjectByName("body") as THREE.Mesh;
    expect(blue.material).toBe(original.material);
    expect(blue.geometry).not.toBe(original.geometry);
    const colors = Array.from(blue.geometry.getAttribute("color").array);
    expect(colors.some((value) => value < 1)).toBe(true);
    expect(colors.some((value) => value === 1)).toBe(true);
    const instanced = sedan.createInstance(undefined, true).getObjectByName("body") as THREE.Mesh;
    const paintWeights = Array.from(instanced.geometry.getAttribute("carPaint").array);
    const shade = paintWeights.findIndex((weight) => weight === 1);
    const trim = paintWeights.findIndex((weight) => Math.abs(weight - 0.56) < 1e-5);
    const paint = new THREE.Color("#4a7bb7");
    expect(colors[shade * 3 + 2]).toBeCloseTo(paint.b * paintWeights[shade]);
    expect(colors[trim * 3 + 2]).toBeCloseTo(instanced.geometry.getAttribute("color").getZ(trim) + 0.56 * paint.b);

    if (THEME.taxi) {
      const { body, trim } = THEME.taxi;
      const cab = await taxi;
      const originalBody = cab.createInstance().getObjectByName("body") as THREE.Mesh;
      const localBody = cab.createInstance({ body, trim }).getObjectByName("body") as THREE.Mesh;
      const originalUv = originalBody.geometry.getAttribute("uv"), localColors = localBody.geometry.getAttribute("color");
      const roof = new THREE.Color(body), doors = new THREE.Color(trim);
      const painted = { white: 0, green: 0 };
      const lights = new Set<number>(), pos = originalBody.geometry.getAttribute("position");
      for (let i = 0; i < originalUv.count; i++) {
        const y = originalUv.getY(i);
        if (THEME.mexican && pos.getY(i) >= 1.149 && Math.floor(originalUv.getX(i) * 16) === 13 && y >= 0.5 && y < 0.5625) {
          lights.add(new THREE.Color().fromBufferAttribute(localColors, i).getHex());
          continue;
        }
        if (Math.floor(originalUv.getX(i) * 16) !== 9 || y < 0.25 || y >= 0.5) {
          expect(localColors.getX(i)).toBe(1);
          continue;
        }
        const green = Math.floor(y * 16) === 6;
        const color = green ? doors : roof;
        const shade = 1 - (y - 0.25) * 1.35;
        expect(localColors.getX(i)).toBeCloseTo(color.r * shade);
        expect(localColors.getY(i)).toBeCloseTo(color.g * shade);
        expect(localColors.getZ(i)).toBeCloseTo(color.b * shade);
        painted[green ? "green" : "white"]++;
      }
      expect(painted.green).toBeGreaterThan(0);
      expect(painted.white).toBeGreaterThan(0);
      if (THEME.mexican) {
        expect(lights).toEqual(new Set([0xfff3ce, 0x16563f]));
        expect(localBody.geometry.index?.count).toBe(originalBody.geometry.index?.count);
      }
      expect(localBody.material).toBe(material);
    }

    const parking = makeParkedCars();
    const stand = parking.taxi;
    const fallback = stand?.fallback;
    const rides = new THREE.Group();
    if (stand) rides.add(stand.root);
    const nav = { nearestFree: () => -1 } as unknown as NavGrid;
    const ambient = new Ambient(nav, [[0, 0]], "low");
    const replace = vi.fn();
    const visuals = new CarVisuals(parking, ambient, replace);
    try {
      const modelCount = THEME.traffic.length ? 2 : 4;
      await visuals.initialize(Promise.resolve(new Map(names.map((name, index) => [name, models[index]]))));
      expect(visuals.stats()).toEqual({ trafficModels: modelCount, parkedModels: PARKED_CARS.length, taxi: true });
      expect(parking.group.children).toHaveLength(2);
      expect(replace).toHaveBeenCalledTimes(PARKED_CARS.length + modelCount);
      if (stand) {
        expect(stand.instance?.parent).toBe(stand.root);
        expect(fallback?.parent).toBeNull();
        expect(stand.root.parent).toBe(rides);
        expect(stand.instance?.getObjectByName("wheel-front-left")).toBeDefined();
      }
      const batches = ambient.group.children.filter((mesh) => mesh.name.startsWith("traffic-")) as THREE.InstancedMesh[];
      expect(batches).toHaveLength(6);
      for (const car of ambient.traffic) expect(car.mesh.parent).toBe(car.model ? null : ambient.group);
      expect(batches.every((mesh) => mesh.isInstancedMesh
        && (mesh.material as THREE.MeshLambertMaterial).map === material.map)).toBe(true);
      expect(new Set(batches.map(({ material: shaded }) => shaded)).size).toBe(1);
      expect(batches.every((mesh) => mesh.count > 0)).toBe(true);
      const paintedCar = ambient.traffic.find((car) => car.kind === "car")!;
      const instancePaint = new THREE.Color(), bodyBatch = paintedCar.batchBody as THREE.InstancedMesh;
      bodyBatch.getColorAt(0, instancePaint);
      expect(instancePaint.getHexString()).toBe(paintedCar.color.slice(1));
      const taxiBatch = batches.find((mesh) => mesh.name === "traffic-taxi");
      if (taxiBatch) expect(taxiBatch.instanceColor).toBeNull();
      const wheels = batches.find((mesh) => mesh.name === "traffic-wheels")!;
      const initial = wheels.instanceMatrix.array.slice(0, 16);
      visuals.update(0.05);
      const rotated = wheels.instanceMatrix.array.slice(0, 16);
      expect(rotated.slice(0, 12)).not.toEqual(initial.slice(0, 12));
      expect(rotated.slice(12)).toEqual(initial.slice(12));
    } finally {
      visuals.dispose();
      parking.fleet.dispose();
    }
    if (stand) expect(stand.instance?.parent).toBeNull();

    const sharedTraffic = new Ambient(nav, [[0, 0]], "high");
    const [first, second] = sharedTraffic.traffic.filter(({ kind }) => kind === "car");
    second.model = first.model;
    const sharedParking = makeParkedCars();
    const sharedVisuals = new CarVisuals(sharedParking, sharedTraffic);
    try {
      await sharedVisuals.initialize(Promise.resolve(new Map(names.map((name, index) => [name, models[index]]))));
      const batch = first.batchBody as THREE.InstancedMesh;
      const paintAt = (slot: number) => {
        const color = new THREE.Color();
        batch.getColorAt(slot, color);
        return `#${color.getHexString()}`;
      };
      expect(second.batchBody).toBe(batch);
      expect([paintAt(0), paintAt(1)]).toEqual([first.color, second.color]);
      first.mesh.visible = false;
      sharedVisuals.update(0);
      expect(paintAt(0)).toBe(second.color);
      first.mesh.visible = true;
      sharedVisuals.update(0);
      expect([paintAt(0), paintAt(1)]).toEqual([first.color, second.color]);
    } finally {
      sharedVisuals.dispose();
      sharedParking.fleet.dispose();
    }
  });

  it("uses the same footprint to stop a walker and lets a jump land at the rotated sedan's roof height", () => {
    const sedan = PARKED_CARS[0], box = carFootprint(sedan);
    const ledges = new Ledges();
    const pieces = carLedges(sedan.model, sedan.x, sedan.z, sedan.rot);
    for (const piece of pieces) ledges.add(piece);
    const feet = { x: box.maxX + 0.1, z: sedan.z };
    ledges.resolve(feet, 0.38, 0, false);
    expect(feet.x).toBeCloseTo(box.maxX + 0.38);
    expect(ledges.support(sedan.x + 1.6, sedan.z, 1.1, true)).toBeCloseTo(0.9);
    expect(ledges.support(sedan.x - 0.2, sedan.z, 1.8, true)).toBeCloseTo(1.56);
  });
});

describe("town parking", () => {
  it("keeps parked cars separated, with service vehicles by the places they serve", () => {
    const used = new Set([...PARKED_CARS, ...TRAFFIC_CARS].map(({ model }) => model));
    expect(used).toEqual(new Set(names.filter((name) => name !== (THEME.taxi ? "firetruck" : "hatchback"))));
    const parked = PARKED_CARS.map(carFootprint);
    for (const [i, a] of parked.entries()) {
      for (const b of parked.slice(i + 1)) {
        expect(a.maxX <= b.minX || b.maxX <= a.minX || a.maxZ <= b.minZ || b.maxZ <= a.minZ).toBe(true);
      }
    }
    const carNear = (model: CarModelName, building: string, reach: number) => {
      const { x, z } = PARKED_CARS.find((car) => car.model === model)!;
      const b = BUILDINGS.find(({ id }) => id === building)!;
      expect(Math.hypot(x - b.x, z - b.z)).toBeLessThan(reach);
    };
    carNear("police", "police", 18);
    carNear("ambulance", "clinic", 14);
    carNear("delivery", THEME.taxi ? "market" : "threads", 16);
    const driver = OUTDOOR_NPCS.find(({ npc }) => npc === "vinnie")!;
    const taxis = PARKED_CARS.filter(({ model }) => model === "taxi");
    expect(taxis).toHaveLength(1 + THEME.taxis.length);
    expect(taxis[0]).toBe(TAXI);
    for (const taxi of taxis) {
      expect(taxi.color).toBe(TAXI.color);
      expect(taxi.trim).toBe(TAXI.trim);
    }
    expect(Math.hypot(TAXI.x - driver.x, TAXI.z - driver.z)).toBeLessThan(5);
    expect(parked.every(({ minX, maxX, minZ, maxZ }) =>
      OUTDOOR_NPCS.every(({ x, z, ax = x, az = z }) => [
        [x, z], [ax, az],
      ].every(([px, pz]) => px < minX - 0.38 || px > maxX + 0.38 || pz < minZ - 0.38 || pz > maxZ + 0.38)))).toBe(true);
  });
});
