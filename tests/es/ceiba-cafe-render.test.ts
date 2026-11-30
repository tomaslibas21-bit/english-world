import * as THREE from "three";
import { expect, it, vi } from "vitest";
import { CounterProps } from "../../src/game/barista/props";
import { getInterior } from "../../src/game/world/interiors";
import { cafeBatch, pastryParts } from "../../src/game/world/cafePastries";
import { THEME } from "../../src/game/world/theme";
import { talkRoomAnchors } from "../../src/game/world/talkNatural";

function renderSize(root: THREE.Object3D) {
  let meshes = 0, triangles = 0;
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const geometry = object.geometry;
    const instances = object instanceof THREE.InstancedMesh ? object.count : 1;
    meshes++;
    triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3 * instances;
  });
  return { meshes, triangles };
}

it("keeps Café La Ceiba daylight and the counter within the blocks render budget", () => {
  const noop = () => {};
  class Canvas {
    width = 0;
    height = 0;
    text: { value: string; left: number; right: number; y: number; top: number; bottom: number; color: string; size: number }[] = [];
    context = new Proxy({
      font: "", fillStyle: "", textAlign: "",
      measureText(s: string) {
        const size = Number(/([\d.]+)px/.exec(this.font)?.[1] ?? 12);
        return { width: Array.from(s).length * size * 0.58, actualBoundingBoxAscent: size * 0.76, actualBoundingBoxDescent: size * 0.2 };
      },
      fillText: (value: string, x: number, y: number, maxWidth = Infinity): void => {
        const bounds = this.context.measureText(value);
        const width = Math.min(maxWidth, bounds.width);
        const align = this.context.textAlign;
        const left = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
        this.text.push({ value, left, right: left + width, y, top: y - bounds.actualBoundingBoxAscent, bottom: y + bounds.actualBoundingBoxDescent, color: this.context.fillStyle,
          size: Number(/([\d.]+)px/.exec(this.context.font)?.[1] ?? 12) });
      },
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
    }, { get: (target, key) => Reflect.get(target, key) ?? noop });
    getContext() { return this.context; }
  }
  const canvases: Canvas[] = [];
  vi.stubGlobal("HTMLCanvasElement", Canvas);
  vi.stubGlobal("document", { createElement: () => {
    const canvas = new Canvas();
    canvases.push(canvas);
    return canvas;
  } });

  try {
    const cafe = getInterior("sunny-cup")!;
    const { group } = cafe;
    const anchors = talkRoomAnchors(cafe.id, group);
    expect(anchors.menu?.toArray()).toEqual([-3.6, 2.75, -5.8]);
    expect(anchors.handoff?.toArray()).toEqual([-2, 1.08, -3.2]);
    expect(cafe.npcs.find(({ npc }) => npc === "mia")).toMatchObject({ x: -0.15, z: -4.2, ax: -0.15, az: -2.05 });
    const eye = new THREE.Vector3(0, 1.6, cafe.exit.z);
    for (const [key, height, cx, cy, w, h] of [
      ["SUNNY CUP · DRINKS", 750, -2.35, 3.15, 4, 3.2],
      ["FOOD", 640, 1.45, 2.75, 2.85, 2],
    ] as const) {
      const [title, ...rows] = THEME.boards[key];
      const map = canvases.find((canvas) => canvas.text[0]?.value === title)!;
      expect([map.width, map.height]).toEqual([1024, height]);
      expect(map.text[0]).toMatchObject({ color: "#FFD277", left: 56, y: 90 });
      expect(map.text.slice(1).map((run) => run.value)).toEqual(rows.flatMap((row) => row.split("|").filter(Boolean)));
      expect(map.text.at(-1)!.y).toBeCloseTo(height - 14 - 28);
      for (const [item, price] of rows.map((row) => row.split("|"))) {
        const name = map.text.find((run) => run.value === item);
        const cost = map.text.find((run) => run.value === price && (!name || run.y === name.y))!;
        expect(cost.color).toBe("#FFF3DC");
        expect(cost.right).toBe(968);
        expect(cost.y + 8).toBeLessThan(height - 14);
        if (item) {
          expect(cost.size).toBeGreaterThan(38);
          expect(name!.color).toBe(cost.color);
          expect(name!.left).toBe(56);
          expect(name!.right + 28).toBeLessThanOrEqual(cost.left);
        } else {
          const firstPrice = map.text.find((run) => run.right === cost.right && run.y > cost.y)!;
          expect(cost.size).toBe(42);
          expect(cost.top).toBeGreaterThan(map.text[0].bottom);
          expect(cost.bottom).toBeLessThan(firstPrice.top);
        }
      }
      const heading = map.text[0], lastItem = map.text.at(-2)!, lastPrice = map.text.at(-1)!;
      for (const [x, y] of [
        [heading.left + 5, heading.y], [(heading.left + heading.right) / 2, heading.y], [heading.right - 5, heading.y],
        [lastItem.left + 5, lastItem.y], [lastPrice.right - 5, lastPrice.y],
      ]) {
        const point = new THREE.Vector3(cx + (x / map.width - 0.5) * w, cy + (0.5 - y / height) * h, -5.79);
        const ray = new THREE.Raycaster(eye, point.clone().sub(eye).normalize(), 0, eye.distanceTo(point) + 0.001);
        expect(ray.intersectObject(group, true)[0]?.object.name, `${key} at ${point.toArray()}`).toBe("room-panels");
      }
    }
    const shades = group.getObjectByName("lamp-shade") as THREE.Mesh;
    const shade = shades.geometry.attributes.position;
    const hasTip = (x: number) => Array.from({ length: shade.count }, (_, i) => i).some(i =>
      Math.abs(shade.getX(i) - x) < 0.001 && Math.abs(shade.getY(i) - 3.75) < 0.001 && Math.abs(shade.getZ(i) + 1.5) < 0.001);
    expect(hasTip(-4.15)).toBe(true);
    expect(hasTip(-2.35)).toBe(false);
    expect(cafe.background).toBe("#bad4d2");
    expect(group.getObjectByName("room-panels")).toBeInstanceOf(THREE.Mesh);
    const room = renderSize(group);
    expect(room.meshes).toBeLessThanOrEqual(16);
    expect(room.triangles).toBeLessThanOrEqual(10430);

    const outside = group.getObjectByName("outside") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
    expect(outside).toBeInstanceOf(THREE.Mesh);
    const street = renderSize(outside);
    expect(street.meshes).toBe(1);
    expect(street.triangles).toBeLessThanOrEqual(96);
    expect(outside.castShadow).toBe(false);
    expect(outside.geometry.groups).toHaveLength(0);
    expect(outside.material).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(outside.material).toMatchObject({ side: THREE.FrontSide, transparent: false, vertexColors: true, map: null });
    const positions = outside.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      if (positions.getY(i) <= 0.1) continue;
      expect(Math.abs(positions.getX(i))).toBeLessThanOrEqual(20);
      expect(positions.getZ(i)).toBeGreaterThanOrEqual(24.62);
      expect(positions.getZ(i)).toBeLessThanOrEqual(24.66);
    }

    const cast = group.getObjectByName("room-cast") as THREE.Mesh;
    expect(cast).toBeInstanceOf(THREE.Mesh);
    const castSize = renderSize(cast);
    expect(castSize.triangles).toBeLessThanOrEqual(976);
    expect(cafe.colliders.boxes).toContainEqual(expect.objectContaining({
      minX: -2 - 7 / 2, maxX: -2 + 7 / 2, minZ: -3.2 - 1.1 / 2, maxZ: -3.2 + 1.1 / 2, tag: "counter",
    }));
    group.updateMatrixWorld(true);
    const hitFace = (mesh: THREE.Mesh, origin: [number, number, number], direction: [number, number, number], color: string) => {
      const [hit] = new THREE.Raycaster(new THREE.Vector3(...origin), new THREE.Vector3(...direction)).intersectObject(mesh, false);
      expect(hit, `surface at ${origin} facing the ray`).toBeDefined();
      const actual = new THREE.Color().fromBufferAttribute(mesh.geometry.attributes.color, hit.face!.a);
      expect("#" + actual.getHexString()).toBe(color);
      return hit;
    };
    for (const [x, color] of [[-12, "#dcab93"], [-4, "#e3c995"], [8, "#a4c2b7"]] as const) {
      const front = hitFace(outside, [x, 2.2, 6], [0, 0, 1], color);
      expect(front.point.z).toBeCloseTo(24.65);
      expect(front.face!.normal.z).toBeCloseTo(-1);
    }
    for (const [z, color] of [[-3.76, "#486c87"], [-3.69, "#f0ddba"], [-3, "#d8b693"]] as const) {
      expect(hitFace(cast, [-2, 2, z], [0, -1, 0], color).point.y).toBeCloseTo(1.08, 5);
    }
    expect(hitFace(cast, [-2, 1.04, -4.5], [0, 0, 1], "#e9d3b0").point.z).toBeCloseTo(-3.81, 5);
    expect(hitFace(cast, [-2, 1.04, -2], [0, 0, -1], "#e9d3b0").point.z).toBeCloseTo(-2.59, 5);
    expect(hitFace(cast, [-2, 0.5, -4.5], [0, 0, 1], "#945e45").point.z).toBeCloseTo(-3.75, 5);
    expect(hitFace(cast, [-2, 0.5, -2], [0, 0, -1], "#945e45").point.z).toBeCloseTo(-2.65, 5);

    for (const rich of [false, true]) {
      const counter = new CounterProps(rich).root;
      const service = renderSize(counter);
      expect(service.meshes).toBeLessThanOrEqual(32);
      expect(service.triangles).toBeLessThanOrEqual(2822);
      const food = counter.getObjectByName("barista-case-pastries") as THREE.Mesh;
      const glass = counter.getObjectByName("barista-case-glass") as THREE.Mesh;
      expect(food.material).toMatchObject({ vertexColors: true, transparent: false });
      expect(glass.material).toMatchObject({ transparent: true, depthWrite: false, forceSinglePass: true });
      expect(renderSize(food).meshes + renderSize(glass).meshes).toBe(2);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

it("makes the dona a ring and scores five curved grooves into each concha cap", () => {
  const donut = cafeBatch(pastryParts("donut", "serving"), "dona");
  donut.updateMatrixWorld();
  const down = new THREE.Vector3(0, -1, 0);
  expect(new THREE.Raycaster(new THREE.Vector3(0, 0.3, 0), down).intersectObject(donut)).toHaveLength(0);
  expect(new THREE.Raycaster(new THREE.Vector3(0.074, 0.3, 0), down).intersectObject(donut).length).toBeGreaterThan(0);
  for (const sugar of ["#f6e7c1", "#7a4a2a", "#f2b8c6"]) {
    const [, [cap, tint], ...grooves] = pastryParts("concha", "serving", sugar);
    expect(tint).toBe(sugar);
    cap.computeBoundingBox();
    expect(cap.boundingBox!.max.y).toBeGreaterThan(0.1);
    expect(grooves).toHaveLength(5);
    for (const [groove] of grooves) {
      groove.computeBoundingBox();
      const size = groove.boundingBox!.getSize(new THREE.Vector3());
      expect(size.x).toBeGreaterThan(0.02);
      expect(size.y).toBeGreaterThan(0.02);
      expect(size.z).toBeGreaterThan(0.12);
    }
  }
});
