import { beforeAll, expect, it, vi } from "vitest";
import * as THREE from "three";
import { approach, resetPose } from "../../src/game/taxi/route";
import { taxiSightline } from "../../src/game/taxi/sightline";
import { CameraRig } from "../../src/game/camera";
import { PropFader } from "../../src/game/fade";
import { OcclusionField } from "../../src/game/occlusion";
import { TAXI_ROUTES } from "../../src/content/taxi";
import { carFootprint, carModelEntry } from "../../src/game/world/carModels";
import { BUILDINGS, PARKED_CARS, ROADS, SIDEWALK, TAXI, taxiBoardingInlay, WORLD } from "../../src/game/world/layout";
import { buildTown } from "../../src/game/world/town";
import { townCanvasDocument } from "../../tools/town-canvas-stub";

it("keeps both turned ends and all three diamonds on the boardable cab's sidewalk", () => {
  const main = ROADS.find(road => road.name === "Main Street")!, curb = main.z1 + main.w / 2;
  const other = PARKED_CARS.find(car => car.model === "taxi" && car !== TAXI)!;
  const besideOther = carFootprint(other);
  const [stone, sawcut, ...diamonds] = taxiBoardingInlay();
  const xs = stone.outline.map(([x]) => x), zs = stone.outline.map(([, z]) => z);
  expect([Math.min(...xs), Math.max(...xs)]).toEqual([TAXI.x - 2.25, TAXI.x + 2.25]);
  expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(0.75);
  expect(diamonds.map(d => d.color)).toEqual(Array(3).fill("#276a50"));
  // At six ground texels per metre, the end returns and each diamond need a full texel across their short axis.
  expect(sawcut.outline[1][0] - sawcut.outline[0][0]).toBeGreaterThanOrEqual(1 / 6);
  for (const { outline } of diamonds) {
    const depths = outline.map(([, z]) => z);
    expect((Math.max(...depths) - Math.min(...depths)) * 6).toBeGreaterThanOrEqual(3 - 1e-6);
  }
  for (const { outline } of [stone, sawcut, ...diamonds]) for (const [x, z] of outline) {
    expect(z).toBeGreaterThan(curb + 0.13); // clear of the raised kerb
    expect(z).toBeLessThan(curb + SIDEWALK);
    expect(x).toBeGreaterThan(besideOther.maxX);
    expect(x).toBeLessThan(main.x2);
  }
});

let town: ReturnType<typeof buildTown>;
beforeAll(() => {
  vi.stubGlobal("document", townCanvasDocument());
  try {
    town = buildTown();
    town.group.updateMatrixWorld(true);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("keeps the gas canopy out of the walking camera at the taxi prompt", () => {
  const { group, colliders, parkedCars } = town;
  const skip = (o: THREE.Object3D) => o.userData.v !== undefined || !!o.userData.gull || !!o.userData.boat || !!o.userData.thin || o === parkedCars.taxi?.root;
  const field = OcclusionField.fromObject(group, {
    minX: WORLD.minX - 24, maxX: WORLD.maxX + 24, minZ: WORLD.minZ - 24, maxZ: WORLD.maxZ + 24,
  }, { skip });
  field.fillFootprints(colliders.boxes, colliders.circles);
  expect(field.solidAt(120.75, 4.6, 4)).toBe(true);

  const canopy = group.getObjectByName("gas-canopy-assembly")!;
  const fader = new PropFader(group, skip);
  const materials = canopy.children.map((obj) => (obj as THREE.Mesh).material as THREE.Material);
  for (const material of materials) expect(material.alphaHash).toBe(true);
  const ray = new THREE.Raycaster();
  const sample = new THREE.Vector2();
  const samples = [-0.9, -0.75, -0.5, 0, 0.5, 0.75, 0.9];
  let foregroundHits = 0;
  const visibleMeshes: THREE.Mesh[] = [], standMeshes = new Set<THREE.Object3D>();
  group.traverseVisible(o => { if ((o as THREE.Mesh).isMesh) visibleMeshes.push(o as THREE.Mesh); });
  parkedCars.taxi!.root.traverse(o => standMeshes.add(o));
  for (const [w, h] of [[1280, 800], [390, 844], [390, 664], [844, 390]]) {
    const rig = new CameraRig(w / h);
    rig.space = { free: (a, b) => field.free(a, b), inside: (p) => field.solidAt(p.x, p.y, p.z, 0.15), overSolid: (x, z) => field.overSolid(x, z) };
    rig.target.set(TAXI.x, 0, -2.4);
    rig.yaw = rig.motion.dir = Math.PI;
    rig.motion.next.copy(rig.target);
    rig.cam.fov = rig.fovFor(w, h, false);
    rig.cam.updateProjectionMatrix();
    const followShift = w < h ? 0.12 : h <= 520 ? 0.1 : 0;
    rig.applyViewShift(w, h, 0, -h * followShift);
    rig.snap();
    const chest = rig.target.clone().setY(1.35);
    const taxi = new THREE.Vector3(TAXI.x, 0.9, TAXI.z);
    for (let frame = 0; frame < 100; frame++) {
      rig.update(0.05, Math.PI, false, true, true);
      rig.cam.updateMatrixWorld();
      fader.update(0.05, rig.cam.position, chest);
      const projected = taxi.clone().project(rig.cam);
      expect(Math.max(Math.abs(projected.x), Math.abs(projected.y), Math.abs(projected.z))).toBeLessThan(1);
      const taxiDepth = rig.cam.position.distanceTo(taxi);
      for (const x of samples) {
        for (const y of samples) {
          ray.setFromCamera(sample.set(x, y), rig.cam);
          const hit = ray.intersectObjects(canopy.children, false)[0];
          if (hit && hit.distance < taxiDepth) {
            foregroundHits++;
            const material = (hit.object as THREE.Mesh).material as THREE.Material;
            expect(material.opacity, `canopy cuts the ${w}×${h} view on frame ${frame}`).toBe(0);
          }
        }
      }
    }
    // Cast through the settled shot after the foreground fade, up to each subject's actual depth.
    for (const point of [chest, taxi]) {
      const ndc = point.clone().project(rig.cam);
      expect(Math.max(Math.abs(ndc.x), Math.abs(ndc.y), Math.abs(ndc.z))).toBeLessThan(1);
      const direction = point.clone().sub(rig.cam.position);
      const sight = new THREE.Raycaster(rig.cam.position, direction.clone().normalize(), rig.cam.near, direction.length());
      const first = sight.intersectObjects(visibleMeshes, false).find(hit => {
        const m = (hit.object as THREE.Mesh).material;
        const material = Array.isArray(m) ? m[hit.face?.materialIndex ?? 0] : m;
        return material.visible && material.opacity > 0.01;
      });
      if (point === taxi) expect(standMeshes.has(first?.object ?? group), `cab sightline at ${w}×${h}`).toBe(true);
      else expect(first?.object.name, `learner sightline at ${w}×${h}`).toBeUndefined();
    }
    fader.update(0.05, rig.cam.position, chest, false);
    for (const material of materials) expect(material.opacity).toBe(1);
  }
  expect(foregroundHits).toBeGreaterThan(0);
  const roofBounds = new THREE.Box3().setFromObject(canopy);
  fader.update(0.05, new THREE.Vector3(TAXI.x, 5, roofBounds.max.z + 6.5), new THREE.Vector3());
  for (const material of materials) expect(material.opacity).toBeCloseTo(0.5);
  fader.update(0.05, new THREE.Vector3(TAXI.x, 7, 20), new THREE.Vector3());
  for (const material of materials) expect(material.opacity).toBe(1);
});

it("keeps Mar Azul’s fascia, tile corners and posts in their original camera-thin batch and bounds", () => {
  const roof = new THREE.Box3(), posts = new THREE.Box3(), seen = new Set<number>();
  const colors = [0x1f6f8b, 0xb56538, 0xf1dfbc, 0x665444, 0xb08a57, 0xc8a86a];
  const p = new THREE.Vector3(), color = new THREE.Color();
  const batches = new Set<THREE.Mesh>();
  let vertices = 0;
  for (const obj of town.group.children) {
    if (!(obj instanceof THREE.Mesh) || !obj.name.startsWith("town-thinCast-")) continue;
    const attrs = obj.geometry.attributes;
    for (let i = 0; i < attrs.position.count; i++) {
      p.fromBufferAttribute(attrs.position, i);
      if (Math.abs(p.x + 87) > 8 || Math.abs(p.z + 16) > 6) continue;
      const hex = color.fromBufferAttribute(attrs.color, i).getHex();
      if (!colors.includes(hex)) continue;
      (hex === 0xc8a86a ? posts : roof).expandByPoint(p);
      seen.add(hex); batches.add(obj); vertices++;
    }
  }
  expect(seen).toEqual(new Set(colors));
  expect(batches.size).toBe(1);
  const [batch] = batches;
  expect(batch.userData.thin && batch.castShadow).toBe(true);
  for (const [actual, original] of [
    [roof.min, [-91, 3.225, -18]], [roof.max, [-83, 3.575, -14]],
    [posts.min, [-90.7 - 0.08 * Math.sin(Math.PI / 3), 0, -14.28]],
    [posts.max, [-83.3 + 0.08 * Math.sin(Math.PI / 3), 3.4, -14.12]],
  ] as const) {
    expect(actual.distanceTo(new THREE.Vector3().fromArray(original))).toBeLessThan(0.0001);
  }
  expect(vertices / 3).toBeLessThanOrEqual(60 + 120);
});

it.each([[1280, 800], [390, 844]])("keeps the route-1 cab and bay clear and shows the door finish at %i×%i", (w, h) => {
  const { decisions } = TAXI_ROUTES[0], stop = decisions.at(-1)!.at, turn = decisions.at(-2)!.at;
  const heading = Math.atan2(stop.x - turn.x, stop.z - turn.z);
  const cab = new THREE.Vector3(turn.x + Math.sin(heading) * 8, 0, turn.z + Math.cos(heading) * 8);
  const rig = new CameraRig(w / h);
  rig.target.copy(cab); rig.motion.next.copy(cab); rig.yaw = rig.motion.dir = heading;
  rig.cam.fov = rig.fovFor(w, h, true);
  rig.applyViewShift(w, h, 0, w < h ? -h * 0.12 : 0);
  rig.snap(); rig.applyPose(); rig.cam.updateProjectionMatrix(); rig.cam.updateMatrixWorld();
  const painted: THREE.Mesh[] = [];
  town.group.traverseVisible((o) => { if (o instanceof THREE.Mesh) painted.push(o); });
  const visible = (camera: THREE.PerspectiveCamera, target: THREE.Vector3) => {
    const q = target.clone().project(camera);
    expect(Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z))).toBeLessThan(1);
    const delta = target.clone().sub(camera.position);
    const sight = new THREE.Raycaster(camera.position, delta.clone().normalize(), camera.near, delta.length() - 0.01);
    expect(sight.intersectObjects(painted, false)[0]?.object.name).toBeUndefined();
  };
  visible(rig.cam, cab.clone().setY(carModelEntry("taxi").collisionBox.height));
  visible(rig.cam, new THREE.Vector3(stop.x, 0.06, stop.z));
  const fascia = new THREE.Vector3(-87, 3.48, -14.02);
  if (w > h) visible(rig.cam, fascia);
  const door = town.doors.find((d) => d.loc === "hotel")!;
  const lens = new THREE.PerspectiveCamera(68, w / h, 0.1, 900);
  lens.position.set(stop.x + 3.75, 2.08, stop.z + 1.75);
  lens.lookAt(door.x + 1.2, 2.95, door.z); lens.updateMatrixWorld();
  visible(lens, fascia);
  const corner = new THREE.Vector3(-83.12, 3.48, -14.02);
  visible(lens, corner);
  const ray = new THREE.Raycaster(lens.position, corner.clone().sub(lens.position).normalize());
  const [hit] = ray.intersectObjects(painted, false);
  expect(hit.distance).toBeCloseTo(lens.position.distanceTo(corner), 3);
  expect(hit.object.userData.thin).toBe(true);
  const colors = (hit.object as THREE.Mesh).geometry.attributes.color;
  expect(new THREE.Color().fromBufferAttribute(colors, hit.face!.a).getHex()).toBe(0xb56538);
});

it("holds clear pickup and retry compositions while the cab sets off", () => {
  const clear = taxiSightline(town.group, town.parkedCars.group);
  const box = carModelEntry(TAXI.model).collisionBox;
  const route = TAXI_ROUTES[0];
  const poses = [route.start, ...TAXI_ROUTES.flatMap((route) =>
    route.decisions.map((_, index) => resetPose(approach(route, index))))];
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    const touch = w === 390 || h === 390;
    for (const [index, pose] of poses.entries()) {
      const rig = new CameraRig(w / h);
      rig.resize(w, h, touch && w > h);
      const position = new THREE.Vector3(pose.x, 0, pose.z);
      const heading = pose.rot;
      const subject = { position, heading: () => heading, ...box };
      const label = `${w}×${h} at ${pose.x}, ${pose.z}`;
      expect(rig.snapTaxi(subject, clear, index === 0), label).toBe(true);
      expect(rig.taxiSnapRays, label).toBeLessThanOrEqual(20);
      const firstEye = rig.cam.position.clone();
      if (index === 0) {
        expect(firstEye.x, label).toBeLessThan(TAXI.x + 4.4);
        expect(firstEye.z, label).toBeLessThan(position.z - 1);
      }
      rig.update(1 / 60, heading, false, true, true);
      expect(rig.cam.position.distanceTo(firstEye), label).toBeLessThan(0.001);
      const checkFrame = () => {
        rig.cam.fov = rig.fovFor(w, h, false);
        rig.cam.updateProjectionMatrix();
        rig.applyViewShift(w, h, 0, touch ? rig.taxiTouchShift(w, h, h - 158) : 0);
        rig.cam.updateMatrixWorld();
        if (index === 0) expect(clear.clearPickup(rig.cam, subject), label).toBe(true);
        for (const point of rig["taxiSightPoints"](subject)) {
          expect(clear(rig.cam.position, point), label).toBe(true);
          const { x, y } = point.project(rig.cam);
          expect(Math.max(Math.abs(x), Math.abs(y)), label).toBeLessThan(1);
        }
        const bounds = new THREE.Box2();
        for (const x of [-box.width / 2, box.width / 2]) for (const z of [-box.length / 2, box.length / 2]) {
          for (const y of [0, box.height]) {
            const point = new THREE.Vector3(x * Math.cos(heading) + z * Math.sin(heading), y,
              z * Math.cos(heading) - x * Math.sin(heading)).add(position).project(rig.cam);
            bounds.expandByPoint(new THREE.Vector2((1 + point.x) * w / 2, (1 - point.y) * h / 2));
          }
        }
        const fraction = (bounds.max.x - bounds.min.x) / w;
        expect(fraction, label).toBeGreaterThanOrEqual(w < h ? 0.23 : 0.11);
        expect(fraction, label).toBeLessThanOrEqual(w < h ? 0.27 : 0.14);
        if (touch) expect(bounds.max.y, label).toBeLessThanOrEqual(h - 174 + 0.01);
      };
      checkFrame();
      if (index > 1) continue;
      for (let frame = 0; frame < (index === 0 ? 180 : 60); frame++) {
        position.x += Math.sin(heading) * 0.035;
        position.z += Math.cos(heading) * 0.035;
        rig.update(1 / 60, heading, true, true, true);
        if (frame % 15 === 14) checkFrame();
      }
    }
  }
}, 30000);

it("keeps the fade's previous camera when all five taxi poses are blocked", () => {
  const rig = new CameraRig(390 / 844);
  const pose = { position: new THREE.Vector3(), heading: () => 0, width: 2, length: 5, height: 2 };
  const eye = rig.cam.position.clone();
  expect(rig.snapTaxi(pose, () => false)).toBe(false);
  expect(rig.taxiSnapRays).toBe(20);
  expect(rig.cam.position.equals(eye)).toBe(true);
});

it("rejects a stand composition that clears all four sample rays", () => {
  const clear = taxiSightline(town.group, town.parkedCars.group);
  const { x, z, rot } = TAXI_ROUTES[0].start;
  const subject = { position: new THREE.Vector3(x, 0, z), heading: () => rot, ...carModelEntry(TAXI.model).collisionBox };
  const rig = new CameraRig(1280 / 800);
  expect(rig.snapTaxi(subject, clear)).toBe(true);
  expect(rig["taxiSightPoints"](subject).every((point) => clear(rig.cam.position, point))).toBe(true);
  expect(clear.clearPickup(rig.cam, subject)).toBe(false);
  expect(rig.snapTaxi(subject, clear, true)).toBe(true);
  expect(rig.taxiSnapRays).toBeLessThanOrEqual(20);
  expect(clear.clearPickup(rig.cam, subject)).toBe(true);
});

it("keeps the outgoing crosswalk visible as the taxi camera eases around a turn", () => {
  const clear = taxiSightline(town.group, town.parkedCars.group);
  const route = TAXI_ROUTES[0];
  const turn = route.decisions[1].at;
  const outgoing = new THREE.Vector3(turn.x - 5, 0.05, turn.z);
  const dimensions = carModelEntry(TAXI.model).collisionBox;
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    const rig = new CameraRig(w / h);
    const position = new THREE.Vector3(turn.x, 0, turn.z - 10);
    let heading = 0;
    expect(rig.snapTaxi({ position, heading: () => heading, ...dimensions }, clear)).toBe(true);
    for (let i = 0; i < 120; i++) {
      position.z += 0.06;
      rig.update(1 / 60, heading, true, true, true);
    }
    for (let i = 0; i < 12; i++) {
      heading -= 0.036;
      position.x += 0.055 * Math.sin(heading);
      position.z += 0.055 * Math.cos(heading);
      rig.update(1 / 60, heading, true, true, true);
      rig.cam.fov = rig.fovFor(w, h, false);
      rig.cam.updateProjectionMatrix();
      if (w === 390 || h === 390) rig.applyViewShift(w, h, 0, rig.taxiTouchShift(w, h, h - 158));
      rig.cam.updateMatrixWorld();
      const { x, y } = outgoing.clone().project(rig.cam);
      expect(Math.max(Math.abs(x), Math.abs(y)), `${w}×${h}, frame ${i}: ${x}, ${y}`).toBeLessThan(1);
    }
  }
});

it("frames the bank sign above the road as Don Rigo's bank cue opens", () => {
  const clear = taxiSightline(town.group, town.parkedCars.group);
  const { start } = TAXI_ROUTES[0];
  const bank = BUILDINGS.find(({ id }) => id === "bank")!;
  const sign = new THREE.Vector3(bank.x, 5.6, bank.z - bank.d / 2 - 1.14);
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    const rig = new CameraRig(w / h);
    const position = new THREE.Vector3(60, 0, start.z);
    const subject = { position, heading: () => start.rot, ...carModelEntry(TAXI.model).collisionBox };
    expect(rig.snapTaxi(subject, clear)).toBe(true);
    for (let i = 0; i < 100; i++) {
      position.x -= 0.1;
      rig.update(1 / 60, start.rot, true, true, true);
    }
    rig.cam.fov = rig.fovFor(w, h, false);
    rig.cam.updateProjectionMatrix();
    if (w === 390 || h === 390) rig.applyViewShift(w, h, 0, rig.taxiTouchShift(w, h, h - 158));
    rig.cam.updateMatrixWorld();
    const { x, y } = sign.clone().project(rig.cam);
    expect(Math.max(Math.abs(x), Math.abs(y)), `${w}×${h}, ${x}, ${y}, eye=${rig.cam.position.toArray()}, lens=${rig.cam.fov}, shift=${rig.cam.view?.offsetY}`).toBeLessThan(1);
    expect(clear(rig.cam.position, sign), `${w}×${h} bank sign`).toBe(true);
    if (h === 390) expect((1 + x) * w / 2).toBeGreaterThanOrEqual(w * 0.34 + 12);
  }
});


it.each([[390, 844], [844, 390], [1280, 800]])("frames Banco del Puerto below the instruction at %i×%i", (w, h) => {
  const clear = taxiSightline(town.group, town.parkedCars.group);
  const bank = town.doors.find(({ loc }) => loc === "bank")!;
  const pose = resetPose(approach(TAXI_ROUTES[0], 0));
  const subject = { position: new THREE.Vector3(pose.x, 0, pose.z), heading: () => pose.rot, ...carModelEntry(TAXI.model).collisionBox };
  const rig = new CameraRig(w / h);
  rig.resize(w, h, h === 390);
  expect(rig.snapTaxi(subject, clear, false, true)).toBe(true);
  rig.applyViewShift(w, h, 0, w === 390 || h === 390 ? rig.taxiTouchShift(w, h, h - 158) : 0);
  rig.cam.updateMatrixWorld();
  const sign = new THREE.Vector3(bank.x, 5.6, bank.z - 1.15);
  const point = sign.clone().project(rig.cam);
  expect(clear(rig.cam.position, sign)).toBe(true);
  expect(Math.abs(point.x)).toBeLessThan(0.85);
  expect((1 - point.y) * h / 2).toBeGreaterThan(h === 390 ? 103 : 210);
});
