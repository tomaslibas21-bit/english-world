import { ROAD_CONES } from "../src/content/road";
import { readdirSync } from "node:fs";
import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Ambient } from "../src/game/ambient";
import { Ledges } from "../src/game/ledges";
import type { NavGrid } from "../src/game/nav";
import { CAR_MODELS, carFootprint, carLedges, carModelEntry, isCarModelLoaded, loadCarModel, loadedCarModelCount, type CarModelName } from "../src/game/world/carModels";
import { CarVisuals } from "../src/game/world/carVisuals";
import { BUILDINGS, OUTDOOR_NPCS, PARKED_CARS, TAXI, TRAFFIC_CARS } from "../src/game/world/layout";

import { makeParkedCars } from "../src/game/world/town";
import { prepareExteriorCars } from "../src/game/exteriorAssets";
import { carAssets as assets, stubCarAssets } from "./fixtures/car-assets";
const names = Object.keys(CAR_MODELS) as CarModelName[];

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("car models", () => {
  it("ships only used models, shares the palette, and matches the loaded meshes to the collision metadata", async () => {
    expect(new Set([...PARKED_CARS, ...TRAFFIC_CARS].map(({ model }) => model))).toEqual(new Set(names));
    expect(readdirSync(assets).filter((name) => name.endsWith(".glb")).sort()).toEqual([...names.map((name) => carModelEntry(name).file), ...ROAD_CONES].sort());
    expect(readdirSync(new URL("Textures/", assets))).toEqual(["colormap.png"]);

    const { fetchFile, loadPalette, palette } = stubCarAssets();

    expect(isCarModelLoaded("taxi")).toBe(false);
    const taxi = loadCarModel("taxi");
    expect(loadCarModel("taxi")).toBe(taxi);
    const prepared = prepareExteriorCars();
    expect(prepareExteriorCars()).toBe(prepared);
    const models = await Promise.all(names.map(loadCarModel));
    const all = await prepared;
    for (const [i, name] of names.entries()) expect(all.get(name)).toBe(models[i]);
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
    const everyday = new Map([...PARKED_CARS, ...TRAFFIC_CARS].filter(({ model }) => carModelEntry(model).paintColumn !== undefined)
      .map((spot) => [spot.model, spot]));
    for (const { model, color } of everyday.values()) {
      const kit = all.get(model)!;
      const masked = (kit.createInstance(undefined, true).getObjectByName("body") as THREE.Mesh).geometry;
      const painted = (kit.createInstance(color).getObjectByName("body") as THREE.Mesh).geometry;
      const weights = masked.getAttribute("carPaint"), base = masked.getAttribute("color"), output = painted.getAttribute("color");
      const paint = new THREE.Color(color);
      const weightValues = Array.from(weights.array);
      const expectedWeights = [0, Math.fround(0.56), 1];
      expect(new Set(weightValues)).toEqual(new Set(expectedWeights));
      for (const weight of expectedWeights) {
        const index = weightValues.indexOf(weight);
        expect(output.getX(index)).toBeCloseTo(base.getX(index) + weight * paint.r, 6);
        expect(output.getY(index)).toBeCloseTo(base.getY(index) + weight * paint.g, 6);
        expect(output.getZ(index)).toBeCloseTo(base.getZ(index) + weight * paint.b, 6);
      }
    }
    const service = all.get("ambulance")!;
    const ambulance = (paint?: string) => (service.createInstance(paint).getObjectByName("body") as THREE.Mesh).geometry;
    expect(ambulance("#ff8822")).toBe(ambulance());

    const parking = makeParkedCars();
    const nav = { nearestFree: () => -1 } as unknown as NavGrid;
    const ambient = new Ambient(nav, [[0, 0]], "high", [], undefined, true);
    const visuals = new CarVisuals(parking, ambient);
    try {
      await visuals.initialize(prepared);
      expect(visuals.stats()).toEqual({ trafficModels: 8, parkedModels: PARKED_CARS.length, taxi: true });
      expect(parking.group.children).toHaveLength(3);
      expect(parking.taxi?.instance?.parent).toBe(parking.taxi?.root);
      expect(parking.fleet.cars.every(({ visual }) => visual?.material === material)).toBe(true);
      const batches = ambient.group.children.filter((mesh) => mesh.name.startsWith("traffic-")) as THREE.InstancedMesh[];
      expect(batches).toHaveLength(6);
      expect(batches.every((mesh) => mesh.isInstancedMesh
        && (mesh.material as THREE.MeshLambertMaterial).map === material.map)).toBe(true);
      expect(new Set(batches.map(({ material: shaded }) => shaded)).size).toBe(1);
      expect(batches.every((mesh) => mesh.count > 0)).toBe(true);
      expect(new Set(ambient.traffic.map(({ color }) => color)).size).toBe(8);
      const sedans = ambient.traffic.filter(({ model }) => model === "sedan");
      const sedanBatch = sedans[0].batchBody as THREE.InstancedMesh;
      const instancePaint = new THREE.Color();
      sedanBatch.getColorAt(0, instancePaint);
      expect(instancePaint.getStyle()).toBe(new THREE.Color(sedans[0].color).getStyle());
      sedans[0].mesh.visible = false;
      visuals.update(0);
      expect(sedanBatch.count).toBe(1);
      sedanBatch.getColorAt(0, instancePaint);
      expect(instancePaint.getStyle()).toBe(new THREE.Color(sedans[1].color).getStyle());
      sedans[0].mesh.visible = true;
      visuals.update(0);
      const wheels = batches.find((mesh) => mesh.name === "traffic-wheels")!;
      const initial = wheels.instanceMatrix.array.slice(0, 16);
      visuals.update(0.05);
      const rotated = wheels.instanceMatrix.array.slice(0, 16);
      expect(rotated.slice(0, 12)).not.toEqual(initial.slice(0, 12));
      expect(rotated.slice(12)).toEqual(initial.slice(12));
    } finally {
      visuals.dispose();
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

describe("Maple Harbor parking", () => {
  it("keeps parked cars separated, with service vehicles by the places they serve", () => {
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
    carNear("delivery", "threads", 14);
    const driver = OUTDOOR_NPCS.find(({ npc }) => npc === "vinnie")!;
    expect(PARKED_CARS.filter(({ model }) => model === "taxi")).toEqual([TAXI]);
    expect(Math.hypot(TAXI.x - driver.x, TAXI.z - driver.z)).toBeLessThan(5);
    expect(parked.every(({ minX, maxX, minZ, maxZ }) =>
      OUTDOOR_NPCS.every(({ x, z, ax = x, az = z }) => [
        [x, z], [ax, az],
      ].every(([px, pz]) => px < minX - 0.38 || px > maxX + 0.38 || pz < minZ - 0.38 || pz > maxZ + 0.38)))).toBe(true);
  });
});
