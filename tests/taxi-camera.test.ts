import { beforeAll, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { TAXI_ROUTES } from "../src/content/taxi";
import { CameraRig } from "../src/game/camera";
import { approach, resetPose } from "../src/game/taxi/route";
import { taxiSightline } from "../src/game/taxi/sightline";
import { Game } from "../src/game/Game";
import { ModeRegistry, type GameMode } from "../src/game/kit/modes";
import { CUT, withCutout } from "../src/game/cutout";
import { angleDiff } from "../src/game/movement";
import { initTownCollision } from "../src/game/townCollisionCache";
import { carFootprint, carModelEntry } from "../src/game/world/carModels";
import { DROPOFF, OUTDOOR_NPCS, PARKED_CARS, ROADS, SIDEWALK, TAXI, TRAFFIC_CARS, TRAFFIC_LANES, taxiStandFrameAt } from "../src/game/world/layout";
import { buildTown } from "../src/game/world/town";
import { townCanvasDocument } from "../tools/town-canvas-stub";

const vinnie = OUTDOOR_NPCS.find((npc) => npc.npc === "vinnie")!;
const DT = 1 / 60;
const SCREENS = [[1280, 800], [390, 844], [844, 390]];
const prompt = { x: TAXI.x, z: TAXI.z + 2.4, rot: Math.PI };
// Rides.carExit tries 1.8 m to the driver's side and 0.3 m back first.
const stepOut = new THREE.Vector3(1.8, 0, -0.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), TAXI.rot);
const rideReturn = { x: TAXI.x + stepOut.x, z: TAXI.z + stepOut.z, rot: TAXI.rot };
const { height, length, width } = carModelEntry(TAXI.model).collisionBox;
const taxiPoint = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  .applyAxisAngle(new THREE.Vector3(0, 1, 0), TAXI.rot).add(new THREE.Vector3(TAXI.x, 0, TAXI.z));

describe("Gas & Go follow camera", () => {
  let field: ReturnType<typeof initTownCollision>["field"];
  let fader: ReturnType<typeof initTownCollision>["fader"];
  let canopy: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];
  let pavingBatches: THREE.Mesh[];
  let solidBatches: THREE.Mesh[];
  let brickWalk: THREE.Object3D;
  let town: ReturnType<typeof buildTown>;
  const overhead: THREE.Vector3[][] = [];
  const paintedText: string[] = [];
  const ray = new THREE.Raycaster();
  const sample = new THREE.Vector2();
  const sightline = new THREE.Line3(CUT.a.value, CUT.b.value);
  const closest = new THREE.Vector3();

  beforeAll(() => {
    const document = townCanvasDocument();
    const pen = document.createElement().getContext() as unknown as CanvasRenderingContext2D;
    pen.fillText = (text) => { paintedText.push(text); };
    vi.stubGlobal("document", document);
    try {
      town = buildTown();
      ({ field, fader } = initTownCollision(town, undefined, () => {}));
      withCutout(town.group);
      canopy = town.group.getObjectByName("gas-canopy-assembly")!.children as typeof canopy;
      brickWalk = town.group.getObjectByName("brick-walk")!;
      solidBatches = town.group.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.name.startsWith("town-solid-"));
      pavingBatches = solidBatches.filter((mesh) => !mesh.castShadow);
      // The terminal roof and both canopies' posts are baked into town-solid. Recover their actual triangles.
      const canopyParts = [
        new THREE.Box3(new THREE.Vector3(126, 5.2, -18), new THREE.Vector3(134, 5.6, 2)),
        ...[-17, -11, -5, 1].map((z) => new THREE.Box3(
          new THREE.Vector3(126.35, 0, z - 0.15), new THREE.Vector3(126.65, 5.4, z + 0.15),
        )),
        ...[104, 110, 116].map((x) => new THREE.Box3(
          new THREE.Vector3(x - 0.18, 0, 2.82), new THREE.Vector3(x + 0.18, 4.6, 3.18),
        )),
      ].map((box) => box.expandByScalar(0.01));
      town.group.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh || (object as THREE.InstancedMesh).isInstancedMesh) return;
        const { position } = mesh.geometry.attributes, index = mesh.geometry.index;
        for (let i = 0; i < (index?.count ?? position.count); i += 3) {
          const triangle = [0, 1, 2].map((offset) => new THREE.Vector3()
            .fromBufferAttribute(position, index ? index.getX(i + offset) : i + offset).applyMatrix4(mesh.matrixWorld));
          if (canopy.includes(mesh as typeof canopy[number]) || canopyParts.some((box) => triangle.every((v) => box.containsPoint(v)))) overhead.push(triangle);
        }
      });
    } finally {
      vi.unstubAllGlobals();
    }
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
        let heading = pose.rot;
        const subject = { position, heading: () => heading, ...box };
        const label = `${w}×${h} at ${pose.x}, ${pose.z}`;
        expect(rig.snapTaxi(subject, clear, index === 0), label).toBe(true);
        expect(rig.taxiSnapRays, label).toBeLessThanOrEqual(20);
        const firstEye = rig.cam.position.clone();
        if (index === 0) {
          expect(firstEye.x, label).toBeLessThan(TAXI.x + 5);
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
            expect(clear(rig.cam.position, point), `${label}; cab ${position.toArray()}; eye ${rig.cam.position.toArray()}; point ${point.toArray()}`).toBe(true);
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
          if (index === 0) heading = pose.rot - Math.min(0.3, frame * 0.008);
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

  it.each(SCREENS)("keeps the stand canopy clear of the upper %i×%i greeting", (w, h) => {
    const rig = new CameraRig(w / h);
    rig.resize(w, h, h === 390);
    const subject = { position: new THREE.Vector3(TAXI.x, 0, TAXI.z), heading: () => TAXI.rot, width, length, height };
    expect(rig.snapTaxi(subject, taxiSightline(town.group, town.parkedCars.group), true)).toBe(true);
    rig.applyViewShift(w, h, 0, w === 390 || h === 390 ? rig.taxiTouchShift(w, h, h - 158) : 0);
    rig.cam.updateMatrixWorld();
    const matrix = new THREE.Matrix4().multiplyMatrices(rig.cam.projectionMatrix, rig.cam.matrixWorldInverse);
    const terminalRoof = overhead.filter((triangle) => triangle.every(({ x, y }) => x >= 125.99 && y >= 5.19));
    expect(terminalRoof.length).toBeGreaterThan(0);
    expect(terminalRoof.filter((triangle) => entersUpperFrame(triangle, matrix))).toHaveLength(0);
  });

  it.each(SCREENS)("frames the hotel door behind the fare card in the first %i×%i return frame", (w, h) => {
    const door = town.doors.find(({ loc }) => loc === "hotel")!;
    const rig = new CameraRig(w / h);
    const clear = taxiSightline(town.group, town.parkedCars.group);
    rig.taxiHotelArrival(door);
    rig.applyViewShift(w, h, 0, h * (rig.stage?.shiftY ?? 0));
    rig.cam.updateMatrixWorld();
    const avatar = new THREE.Vector3(door.outX, 1.7, door.outZ);
    const entrance = new THREE.Vector3(door.x, 1.6, door.z + 0.3);
    for (const subject of [avatar, entrance]) {
      expect(clear(rig.cam.position, subject), subject.toArray().join()).toBe(true);
      const view = subject.project(rig.cam);
      expect(Math.max(Math.abs(view.x), Math.abs(view.y))).toBeLessThan(1);
      if (w < h) expect((1 - view.y) / 2).toBeLessThan(0.36);
      else expect((1 + view.x) / 2).toBeLessThan(0.57);
    }
    expect(rig.cam.position.z - door.outZ).toBeGreaterThan(5);
    expect(rig.cam.position.y).toBeGreaterThan(3);
  });

  it.each(SCREENS)("keeps both hotel bay end bars in the %i×%i approach", (w, h) => {
    const clear = taxiSightline(town.group, town.parkedCars.group);
    const rig = new CameraRig(w / h);
    rig.resize(w, h, h === 390);
    const stand = new THREE.Vector3(TAXI.x, 0, TAXI.z);
    const cab = { position: stand, heading: () => TAXI.rot, width, length, height };
    expect(rig.snapTaxi(cab, clear)).toBe(true);
    // The cab is already in the chase view after West Street, before the player coasts into the bay.
    rig["taxiShot"]!.elapsed = 1;
    cab.position.set(-79.25, 0, -11.55);
    rig.update(DT, TAXI.rot, true, true, true);
    rig.cam.fov = rig.fovFor(w, h, false);
    rig.cam.updateProjectionMatrix();
    rig.applyViewShift(w, h, 0, w === 390 || h === 390 ? rig.taxiTouchShift(w, h, h - 158) : 0);
    rig.cam.updateMatrixWorld();
    for (const end of [-90.81, -83.19]) {
      const bar = new THREE.Vector3(end, 0.048, -11.35);
      expect(clear(rig.cam.position, bar)).toBe(true);
      const view = bar.project(rig.cam);
      expect(Math.max(Math.abs(view.x), Math.abs(view.y))).toBeLessThan(1);
    }
  });

  it("keeps the outgoing crosswalk visible as the taxi camera eases around a turn", () => {
    const clear = taxiSightline(town.group, town.parkedCars.group);
    const route = TAXI_ROUTES[0];
    const turn = route.decisions[2].at;
    const outgoing = new THREE.Vector3(turn.x, 0.05, turn.z - 5);
    const dimensions = carModelEntry(TAXI.model).collisionBox;
    for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
      const rig = new CameraRig(w / h);
      const position = new THREE.Vector3(turn.x + 10, 0, turn.z);
      let heading = -Math.PI / 2;
      expect(rig.snapTaxi({ position, heading: () => heading, ...dimensions }, clear)).toBe(true);
      for (let i = 0; i < 120; i++) {
        position.x -= 0.06;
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

  function followCamera(w: number, h: number, start: THREE.Vector3, heading: number, running: boolean) {
    const rig = new CameraRig(w / h);
    const sideways = w > h && h <= 520;
    rig.resize(w, h, sideways);
    rig.space = {
      free: (a, b) => field.free(a, b),
      inside: (p) => field.solidAt(p.x, p.y, p.z, 0.15),
      overSolid: (x, z) => field.overSolid(x, z),
    };
    rig.target.copy(start);
    rig.yaw = rig.motion.dir = heading;
    rig.motion.next.copy(start);
    rig.cam.fov = rig.fovFor(w, h, running);
    rig.cam.updateProjectionMatrix();
    rig.applyViewShift(w, h, 0, sideways ? -h * 0.1 : h > w * 1.15 ? -h * 0.12 : 0);
    rig.snap();
    rig.applyPose();
    return rig;
  }

  function advance(rig: CameraRig, learner: THREE.Vector3, velocity: THREE.Vector3, heading: number) {
    const speed = velocity.length();
    rig.target.lerp(learner, DT * 10);
    rig.motion.next.copy(learner).addScaledVector(velocity, 0.3);
    rig.motion.dir = heading;
    rig.motion.speed = speed;
    rig.update(DT, heading, speed > 0.7, true, true, taxiStandFrameAt(learner.x, learner.z, rig.cam.aspect));
    const fov = rig.fovFor(rig.cam.aspect, 1, speed * speed > 30);
    rig.cam.fov = THREE.MathUtils.lerp(rig.cam.fov, fov, DT * 3);
    rig.cam.updateProjectionMatrix();
    const w = rig.cam.view?.fullWidth ?? 1280, h = rig.cam.view?.fullHeight ?? 800;
    applyViewShift(rig, w, h);
    rig.cam.updateMatrixWorld();
    CUT.a.value.copy(rig.cam.position);
    CUT.b.value.copy(learner).y = 1.35;
    CUT.r.value = 0.55;
    fader.update(DT, CUT.a.value, CUT.b.value);
  }

  function applyViewShift(rig: CameraRig, w: number, h: number) {
    const game: Game = Object.assign(Object.create(Game.prototype), { rig, screenW: w, screenH: h });
    game["applyWalkingViewShift"](w, h, false);
  }

  // Raycasting sees the unmodified geometry. The shader dithers only hits inside this tube.
  function insideCutout(point: THREE.Vector3) {
    const t = sightline.closestPointToPointParameter(point, true);
    sightline.at(t, closest);
    return t > 0.03 && t < 0.9 && closest.distanceTo(point) < CUT.r.value;
  }

  function canopyHits(cam: THREE.PerspectiveCamera, x: number, y: number) {
    ray.setFromCamera(sample.set(x, y), cam);
    return ray.intersectObjects(canopy, false).filter((hit) => hit.point.clone().project(cam).z >= -1);
  }

  function expectProjected(cam: THREE.PerspectiveCamera, subject: THREE.Vector3, name: string) {
    const projected = subject.clone().project(cam);
    expect(Math.max(Math.abs(projected.x), Math.abs(projected.y), Math.abs(projected.z)), name).toBeLessThan(1);
    return projected;
  }

  function expectInView(cam: THREE.PerspectiveCamera, subject: THREE.Vector3, name: string) {
    const projected = expectProjected(cam, subject, name);
    const distance = cam.position.distanceTo(subject);
    const hits = canopyHits(cam, projected.x, projected.y).filter((hit) => hit.distance < distance);
    expect(hits.every((hit) => insideCutout(hit.point)), name).toBe(true);
    return hits.length > 0;
  }

  function projectedBox(cam: THREE.PerspectiveCamera, corners: THREE.Vector3[], name: string) {
    return new THREE.Box2().setFromPoints(corners.map((point) => expectProjected(cam, point, name)));
  }

  function personCorners(position: THREE.Vector3) {
    const corners = [];
    for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) for (const y of [0, 1.95])
      corners.push(position.clone().add(new THREE.Vector3(x, y, z)));
    return corners;
  }

  function expectComposition(cam: THREE.PerspectiveCamera, learner: THREE.Vector3) {
    const corners = [];
    for (const x of [-width / 2, width / 2]) for (const z of [-length / 2, length / 2])
      for (const y of [0, height]) corners.push(taxiPoint(x, y, z));
    const taxi = projectedBox(cam, corners, "whole taxi");
    const size = taxi.getSize(new THREE.Vector2());
    if (Math.abs(cam.aspect - 1280 / 800) < 0.01) {
      const direction = cam.getWorldDirection(new THREE.Vector3());
      expect(Math.asin(-direction.y) * 180 / Math.PI, "desktop angle below horizontal").toBeLessThanOrEqual(40);
      expect(size.x / 2, "taxi's share of the desktop width").toBeGreaterThanOrEqual(0.22);
      expect(size.x / 2, "taxi's share of the desktop width").toBeLessThan(0.36);
    }
    let lowest = taxi.min.y;
    for (const [name, position] of [
      ["learner", learner],
      ["Vinnie", new THREE.Vector3(vinnie.x, 0, vinnie.z)],
    ] as const) {
      const person = projectedBox(cam, personCorners(position), name);
      const intersection = taxi.clone().intersect(person).getSize(new THREE.Vector2());
      expect(intersection.x * intersection.y / (size.x * size.y), name + " overlap with taxi").toBeLessThan(0.2);
      lowest = Math.min(lowest, person.min.y);
    }
    expect((lowest + 1) / 2, "empty ground below the subjects").toBeLessThan(0.28);
  }

  function entersUpperFrame(triangle: THREE.Vector3[], matrix: THREE.Matrix4) {
    let polygon = triangle.map((point) => new THREE.Vector4(point.x, point.y, point.z, 1).applyMatrix4(matrix));
    const planes = [
      (p: THREE.Vector4) => p.w + p.x, (p: THREE.Vector4) => p.w - p.x,
      (p: THREE.Vector4) => p.y, (p: THREE.Vector4) => p.w - p.y,
      (p: THREE.Vector4) => p.w + p.z, (p: THREE.Vector4) => p.w - p.z,
    ];
    // Clip in homogeneous coordinates so a roof extending behind the eye cannot produce a false screen overlap.
    for (const plane of planes) {
      const clipped: THREE.Vector4[] = [];
      for (let i = 0; i < polygon.length; i++) {
        const a = polygon[i], b = polygon[(i + 1) % polygon.length], da = plane(a), db = plane(b);
        if (da >= 0) clipped.push(a);
        if ((da < 0) !== (db < 0)) clipped.push(a.clone().lerp(b, da / (da - db)));
      }
      polygon = clipped;
    }
    return polygon.length >= 3;
  }

  function expectClearStand(cam: THREE.PerspectiveCamera, learner: THREE.Vector3) {
    expect(field.solidAt(cam.position.x, cam.position.y, cam.position.z, 0.15)).toBe(false);
    const chest = learner.clone().add(new THREE.Vector3(0, 1.35, 0));
    const subjects = {
      "taxi roof": taxiPoint(0, height, 0),
      "taxi centre": taxiPoint(0, height / 2, 0),
      "taxi front": taxiPoint(0, height / 2, length / 2),
      "taxi rear": taxiPoint(0, height / 2, -length / 2),
      "learner chest": chest,
      "Vinnie": new THREE.Vector3(vinnie.x, 1.65, vinnie.z),
    };
    for (const [name, point] of Object.entries(subjects)) {
      expectProjected(cam, point, name);
      const direction = point.clone().sub(cam.position);
      const distance = direction.length();
      ray.set(cam.position, direction.normalize());
      expect(ray.intersectObjects(canopy, false).filter((hit) => hit.distance < distance), name).toHaveLength(0);
      if (name.startsWith("taxi")) {
        const hits = ray.intersectObject(town.group, true).filter((hit) => hit.distance < distance - 0.01);
        expect(hits.map((hit) => ({ mesh: hit.object.name, at: hit.point.toArray() })), name + " through town").toHaveLength(0);
      }
    }
    for (const x of [-width / 2, width / 2]) for (const z of [-length / 2, length / 2]) {
      for (const y of [0, height]) expectProjected(cam, taxiPoint(x, y, z), "taxi bounding box");
    }
    for (const y of [0, 1.95]) expectProjected(cam, learner.clone().add(new THREE.Vector3(0, y, 0)), "learner");
    expectComposition(cam, learner);

    // Even the tube's outer radius must miss the roof, trim and sign.
    const tube = chest.clone().sub(cam.position);
    const tubeStart = cam.position.clone().addScaledVector(tube, 0.03);
    ray.set(tubeStart, tube.normalize());
    for (const mesh of canopy) {
      const bounds = new THREE.Box3().setFromObject(mesh).expandByScalar(CUT.r.value);
      const hit = ray.ray.intersectBox(bounds, closest);
      expect(hit && hit.distanceTo(tubeStart) < cam.position.distanceTo(chest) * 0.87, mesh.name).toBeFalsy();
    }
  }

  function hasVisibleRoof(cam: THREE.PerspectiveCamera) {
    const grid = [-0.85, -0.6, -0.3, 0, 0.3, 0.6, 0.85];
    return grid.some((x) => grid.some((y) => {
      const [hit] = canopyHits(cam, x, y);
      return hit && !insideCutout(hit.point) && (hit.object as typeof canopy[number]).material.opacity === 1;
    }));
  }

  it("keeps Harborview's trim, underside and collared posts inside the original canopy", () => {
    const roof = new THREE.Box3(), posts = new THREE.Box3();
    const palette = new Set([0x823d43, 0xead8b5, 0x50363a, 0xaa8153, 0x70584a, 0xbd9860]);
    const seen = new Set<number>(), p = new THREE.Vector3(), c = new THREE.Color();
    let vertices = 0;
    for (const mesh of solidBatches) {
      const { position, color } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i);
        if (Math.abs(p.x + 87) > 8 || Math.abs(p.z + 16) > 6) continue;
        const hex = c.setRGB(color.getX(i), color.getY(i), color.getZ(i)).getHex();
        if (!palette.has(hex)) continue;
        seen.add(hex);
        (hex === 0x70584a || hex === 0xbd9860 ? posts : roof).expandByPoint(p);
        vertices++;
      }
    }
    expect(seen).toEqual(palette);
    expect(roof.min.x).toBe(-91); expect(roof.max.x).toBe(-83);
    expect(roof.min.z).toBe(-18); expect(roof.max.z).toBe(-14);
    expect(roof.min.y).toBeCloseTo(3.225); expect(roof.max.y).toBeCloseTo(3.575);
    expect(posts.min.x).toBeCloseTo(-90.7 - Math.sin(Math.PI / 3) * 0.08);
    expect(posts.max.x).toBeCloseTo(-83.3 + Math.sin(Math.PI / 3) * 0.08);
    expect(posts.min.z).toBeCloseTo(-14.28); expect(posts.max.z).toBeCloseTo(-14.12);
    expect(posts.min.y).toBeCloseTo(0); expect(posts.max.y).toBeCloseTo(3.4);
    expect(vertices / 3).toBeLessThanOrEqual(60 + 120); // original slab and two six-sided posts
  });

  it("shares the hotel sign draw with the backed Harborview valance on the street-facing fascia", () => {
    const sign = town.group.getObjectByName("hotel-sign") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
    expect(sign).toBeInstanceOf(THREE.Mesh);
    expect(paintedText).toContain("Harborview");
    expect(paintedText).toContain("Harborview Hotel");
    expect(sign.geometry.type).toBe("PlaneGeometry");
    expect(sign.geometry.index!.count / 3).toBe(4);
    expect(sign.material.alphaTest).toBe(0.5);
    const canvas = sign.material.map!.image as HTMLCanvasElement;
    expect([canvas.width, canvas.height]).toEqual([768, 240]);
    const pos = sign.geometry.attributes.position, uv = sign.geometry.attributes.uv;
    const valance = new THREE.Box3();
    for (let i = 4; i < pos.count; i++) {
      const p = sign.localToWorld(new THREE.Vector3().fromBufferAttribute(pos, i));
      valance.expandByPoint(p);
      // The backed name hangs in front of the cream edge, with over 3 m of clearance below.
      expect(p.y).toBeGreaterThan(3.02); expect(p.y).toBeLessThan(3.575);
      expect(p.z).toBeCloseTo(-13.98, 3); // b40: the far-seen sign face clears its backing (flicker fix)
      expect(uv.getY(i)).toBeGreaterThanOrEqual(0); expect(uv.getY(i)).toBeLessThanOrEqual(1 / 3 + 1e-6);
    }
    expect(valance.max.y - valance.min.y).toBeCloseTo(0.54);
  });

  it.each([[1280, 800], [390, 844]])("sees the hotel fascia, cab and stop bay on route 1 at %i×%i", (w, h) => {
    const stop = TAXI_ROUTES[0].decisions.at(-1)!, via = stop.via!.at(-1)!;
    const cab = new THREE.Vector3(via.x, 0, via.z);
    const heading = Math.atan2(stop.at.x - via.x, stop.at.z - via.z);
    const rig = followCamera(w, h, cab, heading, false);
    rig.applyPose(); rig.cam.updateMatrixWorld();
    const targets = [
      cab.clone().setY(carModelEntry("taxi").collisionBox.height),
      new THREE.Vector3(stop.at.x, 0.04, stop.at.z),
      new THREE.Vector3(-85.5, 3.47, -14.02),
    ];
    for (const target of targets) {
      const ndc = target.clone().project(rig.cam);
      expect(Math.max(Math.abs(ndc.x), Math.abs(ndc.y), Math.abs(ndc.z))).toBeLessThan(1);
      const toward = target.clone().sub(rig.cam.position);
      const probe = new THREE.Raycaster(rig.cam.position, toward.clone().normalize(), rig.cam.near, toward.length() - 0.01);
      expect(probe.intersectObjects(solidBatches, false)).toHaveLength(0);
    }
    const fascia = targets[2];
    ray.set(rig.cam.position, fascia.clone().sub(rig.cam.position).normalize());
    const [hit] = ray.intersectObjects(solidBatches, false);
    expect(hit.point.distanceTo(fascia)).toBeLessThan(0.01);
  });

  it("contains both turned ends of the boarding inset on Main Street's brick sidewalk", () => {
    const main = ROADS.find((r) => r.name === "Main Street")!;
    const curb = main.z1 + main.w / 2;
    const middle = TAXI.z + 2.4;
    const down = new THREE.Vector3(0, -1, 0);
    const surface = (x: number, z: number) => {
      ray.set(new THREE.Vector3(x, 0.14, z), down);
      return ray.intersectObjects([brickWalk, ...pavingBatches], false)[0];
    };
    const color = (hit: THREE.Intersection) => {
      const attr = (hit.object as THREE.Mesh).geometry.getAttribute("color");
      const i = hit.face!.a;
      return new THREE.Color(attr.getX(i), attr.getY(i), attr.getZ(i)).getHexString();
    };
    for (const end of [-1, 1]) {
      const edgeX = TAXI.x + end * 2.25;
      expect(edgeX).toBeGreaterThan(main.x1);
      expect(edgeX).toBeLessThan(main.x2);
      for (const side of [-1, 1]) {
        const edgeZ = middle + side * 0.375;
        expect(edgeZ).toBeGreaterThan(curb);
        expect(edgeZ).toBeLessThan(curb + SIDEWALK);
        const x = edgeX - end * 0.01, z = edgeZ - side * 0.01;
        const stone = surface(x, z);
        expect(pavingBatches).toContain(stone.object);
        expect(color(stone)).toBe("52606a");
        expect(stone.point.y).toBeCloseTo(0.030, 3);
        expect(surface(edgeX + end * 0.01, z).object).toBe(brickWalk);
        expect(surface(x, edgeZ + side * 0.01).object).toBe(brickWalk);
      }
      expect(color(surface(edgeX - end * 0.33, middle + 0.26))).toBe("ecd6ab");
    }
    expect(color(surface(TAXI.x, middle - 0.33))).toBe("ecd6ab");
    expect(color(surface(TAXI.x + 0.3, middle))).toBe("bb7942");
  });

  it("renders the roof, fascia and sign with the shared sightline shader", () => {
    expect(canopy.map((mesh) => mesh.name)).toEqual(expect.arrayContaining(["gas-canopy", "gas-canopy-trim", "gas-canopy-sign"]));
    for (const mesh of canopy) {
      const { material } = mesh;
      expect(mesh.visible && mesh.parent?.visible && material.visible).toBe(true);
      const source = THREE.ShaderLib[material.type === "MeshBasicMaterial" ? "basic" : "lambert"];
      const shader = { ...source, uniforms: {} } as Parameters<THREE.Material["onBeforeCompile"]>[0];
      material.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
      expect(shader.uniforms.uCutA).toBe(CUT.a);
      expect(shader.uniforms.uCutB).toBe(CUT.b);
      expect(shader.uniforms.uCutR).toBe(CUT.r);
      expect(shader.fragmentShader).toContain("length(vCutW - (uCutA + ab * t)) < uCutR");
    }
  });

  describe.each(SCREENS)("%i×%i stand framing", (w, h) => {
    it.each([["prompt", prompt], ["map drop", DROPOFF["taxi-stand"]], ["ride return", rideReturn]] as const)(
      "frames the learner, Vinnie and the whole taxi at the %s with clear sightlines",
      (_, { x, z, rot }) => {
        const learner = new THREE.Vector3(x, 0, z);
        const rig = followCamera(w, h, learner, rot, false);
        const still = new THREE.Vector3();
        const initial = rig.cam.position.clone();
        advance(rig, learner, still, rot);
        const firstStep = initial.distanceTo(rig.cam.position);
        for (let frame = 1; frame < 36; frame++) advance(rig, learner, still, rot);
        expect(firstStep).toBeGreaterThan(0);
        expect(firstStep).toBeLessThan(initial.distanceTo(rig.cam.position) / 3);
        expectClearStand(rig.cam, learner);
      },
    );
  });

  it("eases around the learner when approaching from the opposite side", () => {
    const learner = new THREE.Vector3(prompt.x, 0, prompt.z);
    const [eyeX, , eyeZ] = taxiStandFrameAt(learner.x, learner.z, 1280 / 800)!.eye;
    const heading = Math.atan2(eyeX - learner.x, eyeZ - learner.z);
    const rig = followCamera(1280, 800, learner, heading, false);
    const still = new THREE.Vector3();
    for (let frame = 0; frame < 36; frame++) {
      advance(rig, learner, still, heading);
      expect(rig.cam.position.distanceTo(CUT.b.value)).toBeGreaterThan(6);
    }
    expectClearStand(rig.cam, learner);
  });

  it("holds the learner's drag after the manual aim timer expires", () => {
    const learner = new THREE.Vector3(prompt.x, 0, prompt.z);
    const rig = followCamera(1280, 800, learner, prompt.rot, false);
    const still = new THREE.Vector3();
    for (let frame = 0; frame < 60; frame++) advance(rig, learner, still, prompt.rot);
    const standYaw = rig.yaw;
    rig.drag(225, 0);
    const dragYaw = rig.yaw;
    for (let frame = 0; frame < 150; frame++) advance(rig, learner, still, prompt.rot);
    expect(Math.abs(angleDiff(dragYaw, standYaw))).toBeGreaterThan(1);
    expect(angleDiff(rig.yaw, dragYaw)).toBeCloseTo(0, 6);
    expect(rig.manuallyAiming).toBe(false);
    expect(rig.standView).toBeUndefined();
    expect(rig.fovFor(1280, 800, false)).toBe(55);
  });

  it("excludes pending launches, every ride phase, the score and restart, then resumes only on foot", () => {
    const learner = new THREE.Vector3(prompt.x, 0, prompt.z);
    const rig = followCamera(1280, 800, learner, prompt.rot, false);
    const modes = new ModeRegistry({ read: () => null, set: () => {} });
    let phase = "pending";
    modes.register({ id: "taxi", get active() { return phase !== "pending"; }, start: () => true } as GameMode);
    const game: Game = Object.assign(Object.create(Game.prototype), {
      rig, modes, zone: { id: "town" }, player: { root: { position: learner } },
      rides: { riding: null }, hop: { ground: 0 }, transitioning: false,
    });
    const frame = () => game["taxiStandFrame"]();
    const update = () => rig.update(DT, prompt.rot, false, true, true, frame());
    expect(frame()).toBeDefined();
    update();
    expect(rig.standView).toBeDefined();
    expect(modes.start("taxi")).toBe(true);
    expect(modes.active).toBeNull(); // Selected, but the launch fade has not boarded the learner yet.
    for (const step of ["pending", "opening", "drive", "wrong", "passed", "closing", "result", "pending", "opening", "drive"]) {
      phase = step;
      expect(frame(), step).toBeUndefined();
      update();
      expect(rig.standView, step).toBeUndefined();
      expect(rig.fovFor(1280, 800, false), step).toBe(55);
    }
    modes.left("taxi");
    // Returning to town during a fade, in a conversation or still in a car is not standing at the prompt.
    for (const state of [
      { transitioning: true }, { session: { active: true } }, { rides: { riding: {} } }, { zone: { id: "hotel" } },
    ]) {
      const blocked = Object.assign(Object.create(game), state) as Game;
      expect(blocked["taxiStandFrame"]()).toBeUndefined();
    }
    expect(frame()).toBeDefined();
    update();
    expect(rig.standView).toBeDefined();
  });

  it.each(SCREENS)("starts the same %i×%i taxi shot after standing, a score and a restart", (w, h) => {
    const learner = new THREE.Vector3(prompt.x, 0, prompt.z);
    const rig = followCamera(w, h, learner, prompt.rot, false);
    const fresh = followCamera(w, h, learner, prompt.rot, false);
    for (let frame = 0; frame < 120; frame++) advance(rig, learner, new THREE.Vector3(), prompt.rot);
    const position = new THREE.Vector3(TAXI.x, 0, TAXI.z);
    const subject = { position, heading: () => TAXI.rot, width, height, length };
    for (let pickup = 0; pickup < 2; pickup++) {
      if (pickup) {
        rig.mode = "stage";
        rig.stage = { pos: new THREE.Vector3(5, 7, 10), look: learner.clone(), rate: 6, fov: 62, shiftY: -0.1 };
        rig.stageSnap();
      }
      for (const camera of [rig, fresh]) {
        camera.snapTaxi(subject, () => true);
        applyViewShift(camera, w, h);
      }
      expect(rig.standView).toBeUndefined();
      expect(rig.cam.position.distanceTo(fresh.cam.position)).toBeLessThan(1e-9);
      expect(rig.cam.quaternion.angleTo(fresh.cam.quaternion)).toBeLessThan(1e-7);
      expect(rig.cam.fov).toBe(fresh.cam.fov);
      expect(rig.cam.view).toEqual(fresh.cam.view);
      expect(rig.pitch).toBe(fresh.pitch);
      expect(rig.dist).toBe(fresh.dist);
      expect(rig.manualTurn).toBe(fresh.manualTurn);
      for (let step = 0; step < 180; step++) {
        position.x -= 0.05;
        for (const camera of [rig, fresh]) {
          camera.target.copy(position);
          camera.motion.speed = 3;
          camera.motion.dir = TAXI.rot;
          camera.motion.next.copy(position).x -= 0.9;
          camera.update(DT, TAXI.rot, true, true, true);
        }
        expect(rig.standView).toBeUndefined();
        expect(rig.cam.position.distanceTo(fresh.cam.position)).toBeLessThan(1e-9);
      }
      position.set(TAXI.x, 0, TAXI.z);
    }
  });

  it("cuts straight to the clear stand view with reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    try {
      const learner = new THREE.Vector3(prompt.x, 0, prompt.z);
      const rig = followCamera(390, 844, learner, prompt.rot, false);
      advance(rig, learner, new THREE.Vector3(), prompt.rot);
      expectClearStand(rig.cam, learner);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it.each(SCREENS)("keeps the %i×%i eye clear of passing traffic and parked cars", (w, h) => {
    const [x, , z] = taxiStandFrameAt(prompt.x, prompt.z, w / h)!.eye;
    const traffic = TRAFFIC_CARS.map(({ model }) => carModelEntry(model).collisionBox);
    const halfLength = Math.max(...traffic.map(({ length }) => length)) / 2;
    const halfWidth = Math.max(...traffic.map(({ width }) => width)) / 2;
    const bands = TRAFFIC_LANES.map((lane) => ({
      minX: lane.from - halfLength, maxX: lane.to + halfLength,
      minZ: lane.z - halfWidth, maxZ: lane.z + halfWidth,
    }));
    for (const box of [...bands, ...PARKED_CARS.map(carFootprint)]) {
      const distance = Math.hypot(Math.max(box.minX - x, 0, x - box.maxX), Math.max(box.minZ - z, 0, z - box.maxZ));
      expect(distance, "camera clearance from a traffic band or parked car").toBeGreaterThan(0.5);
    }
  });

  it.each(SCREENS)("keeps both canopies and their posts out of the upper %i×%i view", (w, h) => {
    for (const { x, z, rot } of [prompt, DROPOFF["taxi-stand"], rideReturn]) {
      const learner = new THREE.Vector3(x, 0, z);
      const rig = followCamera(w, h, learner, rot, false);
      for (let frame = 0; frame < 120; frame++) advance(rig, learner, new THREE.Vector3(), rot);
      expect(overhead.length).toBeGreaterThan(50);
      const matrix = new THREE.Matrix4().multiplyMatrices(rig.cam.projectionMatrix, rig.cam.matrixWorldInverse);
      expect(overhead.filter((triangle) => entersUpperFrame(triangle, matrix))).toHaveLength(0);
      for (const subject of [CUT.b.value, taxiPoint(0, height / 2, 0)]) {
        const toSubject = subject.clone().sub(rig.cam.position);
        const check = new THREE.Raycaster(rig.cam.position, toSubject.clone().normalize(), rig.cam.near, toSubject.length() - 0.01);
        const hits = check.intersectObjects(pavingBatches, false);
        expect(hits.every((hit) => insideCutout(hit.point))).toBe(true);
      }
    }
  });

  it.each([[1280, 800], [390, 844]])("keeps the %i×%i follow view open from the pumps to Vinnie", (w, h) => {
    // Last stretch of the spawn-to-Vinnie route, including the two turns by the gas station.
    const route = [[98, -4.975], [116.5, 1.5], [119.5, 1.5], [123, -1.4]]
      .map(([x, z]) => new THREE.Vector3(x, 0, z));
    const learner = route[0].clone();
    const arrival = route.at(-1)!;
    const velocity = new THREE.Vector3();
    const desired = new THREE.Vector3();
    let heading = Math.atan2(route[1].x - learner.x, route[1].z - learner.z);
    const rig = followCamera(w, h, learner, heading, true);
    let waypoint = 1;
    let sawLocalCutout = false;
    for (let frame = 0; frame < 360; frame++) {
      if (waypoint < route.length && learner.distanceTo(route[waypoint]) < 0.35) waypoint++;
      const speed = learner.distanceTo(arrival) > 12 ? 7.4 : 4.4;
      if (waypoint < route.length) desired.subVectors(route[waypoint], learner).normalize().multiplyScalar(speed);
      else desired.set(0, 0, 0);
      velocity.lerp(desired, DT * 10);
      learner.addScaledVector(velocity, DT);
      if (velocity.length() > 0.3) heading = Math.atan2(velocity.x, velocity.z);
      advance(rig, learner, velocity, heading);
      if (velocity.length() > 0.15) {
        expect(rig.cam.position.distanceTo(CUT.b.value), `walking distance at x=${learner.x.toFixed(1)}`).toBeGreaterThan(6);
      }
      const clipped = expectInView(rig.cam, CUT.b.value, "learner's torso");
      if (clipped) sawLocalCutout ||= hasVisibleRoof(rig.cam);
      expectInView(rig.cam, learner.clone().setY(1.95), "learner's head");
      expectInView(rig.cam, learner.clone().setY(0.15), "learner's feet");
      if (learner.x >= 104 && learner.x <= 116) {
        const pathAhead = learner.clone().addScaledVector(velocity, 0.35).setY(0.1);
        expectInView(rig.cam, pathAhead, "walking surface ahead of the learner");
        expect(hasVisibleRoof(rig.cam), `roof beside the path at x=${learner.x.toFixed(1)}`).toBe(true);
      }
    }
    expect(learner.distanceTo(arrival)).toBeLessThan(0.4);
    expect(sawLocalCutout).toBe(true);
    expectClearStand(rig.cam, learner);
  });
});
