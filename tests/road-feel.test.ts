import { BoxGeometry, Euler, Group, Matrix4, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, Raycaster, Vector3, Vector4, Color, Texture, TextureLoader } from "three";
import { describe, expect, it, vi } from "vitest";
import { projectedCar, roadBendYaw, RoadChase, roadSlingshot, type ChaseMotion } from "../src/game/road/chase";
import { CHOOSE_WINDOW, CueClock, GatePacer, roadCruise } from "../src/game/road/pacer";
import { ROAD_STEER_YAW, RoadCar, roadStick } from "../src/game/road/steering";
import { Track, course, laneAt, laneOffset, point, roadSceneryPerKm, PIECE_LENGTH, RAMP_LENGTH, RAMP_RISE, ROAD_HALF, type Feature } from "../src/game/road/track";
import { roadTier, type RoadTier } from "../src/game/road/tier";
import { roadLandmarkDistance } from "../src/game/road/route";
import { RoadView } from "../src/game/road/view";
import { boardFaces, boardId, faceHeight, FACE_SIZES, FACE_WIDTH, roadCardDock, ROAD_CARD_CLEARANCE } from "../src/game/kit/boardFaces";
import { Gate } from "../src/game/road/gates";
import { roadMissAnchor, roadPointsAnchor } from "../src/game/road/store";
import { OpenSky } from "../src/game/kit/openSky";
import { ROAD_LOOK } from "../src/game/road/look";
import { RoadWind, ROAD_TRAIL_MAX, ROAD_WIND_MAX, roadWindCount } from "../src/game/road/wind";
import { CAR_MODELS } from "../src/game/world/carModels";
import { convertibleGeometry } from "../src/game/rides/shapes";

const { width, height, length } = CAR_MODELS.sedan.collisionBox;
const motion: ChaseMotion = { pace: 0, boost: 0, lift: 0, steer: 0, punch: 0, hit: 0, reduced: false };
const corners = [-width / 2, width / 2].flatMap((x) => [0, height].flatMap((y) => [-length / 2, length / 2]
  .map((z) => new Vector3(x, y, z))));
const up = new Vector3(0, 1, 0);

function framing(chase: RoadChase, cam: PerspectiveCamera, w: number, h: number, s: number, movement = motion) {
  const car = point(s);
  chase.update(cam, car, s, movement, 1, 1 / 60, w, h, width / 2, length / 2, height);
  const world = corners.map((p) => p.clone().applyAxisAngle(up, course(s)).add(car));
  const { width: span, horizonY } = projectedCar(cam, car, world);
  const bumper = Math.max(...world.map((p) => (1 - p.project(cam).y) / 2));
  return [bumper, span / 2, (1 - horizonY) / 2];
}

describe("desert chase", () => {
  it.each([
    [1280, 800, "rich", 1 / 60], [1280, 800, "rich", 1 / 20],
    [390, 844, "lite", 1 / 60], [390, 844, "lite", 1 / 20],
    [844, 390, "lite", 1 / 60], [844, 390, "lite", 1 / 20],
  ] as const)("registers every road overlay to the rendered camera on %i×%i %s at dt %s", (w, h, tier, dt) => {
    vi.stubGlobal("HTMLButtonElement", class {});
    const mesh = new Mesh(new BoxGeometry(width, height, length).translate(0, height / 2, 0), new MeshBasicMaterial());
    mesh.geometry.computeBoundingBox();
    const roof = mesh.geometry.boundingBox!.max.y;
    const view = new RoadView(mesh, { width, length }, CAR_MODELS.sedan);
    const gate = new Gate(150, { right: 1 } as ConstructorParameters<typeof Gate>[1], view.gateMaterial);
    const track = new Track(), car = new RoadCar(), labels = boardFaces.road;
    const points = { style: {} } as HTMLElement, miss = { style: {} } as HTMLElement;
    const oldPoints = roadPointsAnchor.node, oldMiss = roadMissAnchor.node;
    roadPointsAnchor.node = points;
    roadMissAnchor.node = miss;
    const cardWidth = Math.min(240, (w - 36) / 3);
    const nodes = [0, 1, 2].map((lane) => {
      const board = { style: { width: `${FACE_WIDTH}px`, height: `${faceHeight("road")}px` } } as HTMLElement;
      const card = { style: { width: `${cardWidth}px`, height: "60px" } } as HTMLElement;
      labels.register(gate.id, lane, board);
      labels.register(gate.id, lane, card, "card");
      labels.setCardRect(gate.id, lane, { left: (w - 3 * cardWidth - 12) / 2 + lane * (cardWidth + 6), top: 80, width: cardWidth, height: 60 });
      return { board, card };
    });
    const rendered = new PerspectiveCamera(), fading = new PerspectiveCamera();
    const present = vi.spyOn(gate, "present");
    const originalPresent = Gate.prototype.present;
    present.mockImplementation((camera, speed) => { fading.copy(camera); originalPresent.call(gate, camera, speed); });
    const renderer = { render: (scene: Object3D, camera: PerspectiveCamera) => {
      scene.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      rendered.copy(camera);
    } };
    const probes = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]];
    let previous = new Map<string, { error: Vector3; before?: Vector3 }>();
    let maxError = 0, maxSecondDifference = 0, registered = 0;
    const cssPoint = (node: HTMLElement, x: number, y: number) => {
      if (node.style.transform.startsWith("matrix3d")) {
        const matrix = new Matrix4().fromArray(node.style.transform.slice(9, -1).split(",").map(Number));
        const p = new Vector4(x, y, 0, 1).applyMatrix4(matrix);
        return new Vector3(p.x / p.w, p.y / p.w, 0);
      }
      const translate = node.style.transform.match(/translate3d\(([-\d.]+)px,([-\d.]+)px,0\)/)!;
      const scale = node.style.transform.match(/scale\(([-\d.]+),([-\d.]+)\)/);
      return new Vector3(Number(translate[1]) + x * (scale ? Number(scale[1]) : 1),
        Number(translate[2]) + y * (scale ? Number(scale[2]) : 1), 0);
    };
    car.s = 90;
    car.speed = roadCruise(150);
    view.scene.add(gate.mesh);
    view.setTier(tier);
    view.startDrive(car, 0);
    view.celebrate(0, gate.distance, 1);
    try {
      for (let frame = 0; frame < Math.ceil(2 / dt); frame++) {
        const time = frame * dt, x = time < 0.14 ? 1 : time > 0.55 && time < 1.5 ? -1 : 0;
        car.drive({ dt, time, x, y: 0, brake: false, blocked: false }, 150, track);
        if (frame === 7) car.boost = 0.4;
        if (frame === 20) { car.hit = true; view.markMiss(time, 0); }
        view.pose(car, undefined, time, dt, 0, roadCruise(150));
        view.render(renderer, w, h, gate);
        // A header resize can be delivered after the WebGL draw.
        if (frame === 8) nodes.forEach((_, lane) => labels.setCardRect(gate.id, lane,
          { left: (w - 3 * cardWidth - 12) / 2 + lane * (cardWidth + 6), top: 109, width: cardWidth, height: 60 }));
        const registration = labels.debug();
        expect(registration.view).toEqual(rendered.matrixWorldInverse.toArray());
        expect(registration.projection).toEqual(rendered.projectionMatrix.toArray());
        expect(fading.matrixWorldInverse.elements).toEqual(rendered.matrixWorldInverse.elements);
        expect(fading.projectionMatrix.elements).toEqual(rendered.projectionMatrix.elements);
        const current = new Map<string, { error: Vector3; before?: Vector3 }>();
        for (const board of registration.boards) for (const kind of ["board", "card"] as const) {
          const node = nodes[board.lane][kind];
          if (node.style.visibility !== "visible" || Number(node.style.opacity) <= 0) continue;
          const world = new Matrix4().fromArray(board.world), rect = board.cardDraw ?? board.card;
          for (const [index, [u, v]] of probes.entries()) {
            const expected = kind === "board"
              ? new Vector3((u - 0.5) * FACE_SIZES.road[0], (0.5 - v) * FACE_SIZES.road[1], FACE_SIZES.road[2])
                .applyMatrix4(world).project(rendered)
              : new Vector3();
            if (kind === "board") expected.set((1 + expected.x) * w / 2, (1 - expected.y) * h / 2, 0);
            else expected.set(rect!.left + u * rect!.width, rect!.top + v * rect!.height, 0);
            const measured = cssPoint(node, u * Number.parseFloat(node.style.width), v * Number.parseFloat(node.style.height));
            const error = measured.sub(expected), key = `${board.lane}:${kind}:${index}`, last = previous.get(key);
            maxError = Math.max(maxError, error.length());
            if (last?.before) maxSecondDifference = Math.max(maxSecondDifference,
              error.clone().addScaledVector(last.error, -2).add(last.before).length());
            current.set(key, { error, before: last?.error });
            registered++;
          }
        }
        previous = current;
        if (time < 0.43 && points.style.transform) {
          const expected = point(car.s, car.x, car.height + roof + 0.18).project(rendered);
          expect(cssPoint(points, 0, 0).distanceTo(new Vector3((1 + expected.x) * w / 2, (1 - expected.y) * h / 2, 0))).toBeLessThan(1e-6);
        }
        if (miss.style.visibility === "visible") {
          const expected = point(car.s + 7, laneOffset(0), 0.76).project(rendered);
          expect(cssPoint(miss, 0, 0).distanceTo(new Vector3(Math.max(22, Math.min(w - 22, (1 + expected.x) * w / 2)),
            Math.max(h * 0.38, Math.min(h * 0.64, (1 - expected.y) * h / 2)), 0))).toBeLessThan(1e-6);
        }
      }
      expect(registered).toBeGreaterThan(100);
      expect(maxError).toBeLessThan(1e-6);
      expect(maxSecondDifference).toBeLessThan(1e-6);
      process.stdout.write(`${w}×${h} ${(dt * 1000).toFixed(1)} ms overlay registration: error ${maxError.toExponential(2)} px, second difference ${maxSecondDifference.toExponential(2)} px\n`);
    } finally {
      nodes.forEach((_, lane) => { labels.register(gate.id, lane, null); labels.register(gate.id, lane, null, "card"); });
      present.mockRestore();
      roadPointsAnchor.node = oldPoints;
      roadMissAnchor.node = oldMiss;
      gate.dispose();
      track.dispose();
      view.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
      vi.unstubAllGlobals();
    }
  });

  it.each([[390, 844], [390, 664], [844, 390], [1280, 800]])("holds ±10%% for the steered convertible on %i×%i", (w, h) => {
    const geometry = convertibleGeometry("#f4c23a");
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    const local = [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new Vector3(x, y, z))));
    const world = local.map((p) => p.clone()), origin = new Vector3(), attitude = new Euler(0, 0, 0, "YXZ");
    const durations = [0, 1, 2], dt = 1 / 60;
    let worst = 0, uncorrected = 0;
    for (const lane of durations) {
      const fitted = new RoadChase(), original = new RoadChase();
      const camera = new PerspectiveCamera(), oldCamera = new PerspectiveCamera(), track = new Track(), car = new RoadCar();
      const approach = new GatePacer(2.2, 21, new CueClock(0.6));
      car.speed = 15.5;
      let baseline = 0, oldBaseline = 0;
      for (let frame = 1; frame <= 295; frame++) {
        const t = frame * dt, atArch = car.s + 2.2 >= approach.distance;
        if (atArch && car.boost === 0) car.boost = 1.3;
        approach.step(dt, car.s + 2.2);
        car.drive({ dt, time: t, x: 0, y: 1, brake: false, blocked: false }, atArch ? 149 : t, track,
          t > 0.35 ? laneOffset(lane) : undefined, atArch ? undefined : approach);
        const boost = car.boost > 0 ? Math.min(1, (1.3 - car.boost) / 0.18) : 0;
        point(car.s, car.x, car.height, origin);
        attitude.set(0, course(car.s) + car.yaw, car.lean);
        world.forEach((p, i) => p.copy(local[i]).applyEuler(attitude).add(origin));
        const moving = { ...motion, pace: atArch ? 1 : 0.1, boost, steer: -car.yaw / ROAD_STEER_YAW, slingshot: roadSlingshot(1.3 - car.boost) };
        fitted.update(camera, origin, car.s, moving, t, dt, w, h, (max.x - min.x) / 2, -min.z, max.y, world);
        original.update(oldCamera, origin, car.s, moving, t, dt, w, h, (max.x - min.x) / 2, -min.z, max.y);
        const span = projectedCar(camera, origin, world).width;
        const oldSpan = projectedCar(oldCamera, origin, world).width;
        if (frame === 120) { baseline = span; oldBaseline = oldSpan; }
        if (baseline) {
          worst = Math.max(worst, Math.abs(span / baseline - 1));
          uncorrected = Math.max(uncorrected, Math.abs(oldSpan / oldBaseline - 1));
        }
      }
      track.dispose();
    }
    geometry.dispose();
    process.stdout.write(`${w}×${h} steered convertible width change: ${(uncorrected * 100).toFixed(1)}% → ${(worst * 100).toFixed(1)}% max\n`);
    expect(worst).toBeLessThanOrEqual(0.10);
  });

  // Both tiers use the same chase solver.
  it.each([
    [390, 844, "lite"], [390, 664, "lite"], [844, 390, "lite"],
    [1280, 800, "lite"], [1280, 800, "rich"],
  ] as const)("frames the car and horizon at %i×%i in %s", (w, h, tier) => {
    const chase = new RoadChase(), camera = new PerspectiveCamera();
    const portrait = w < h;
    const [bumper, span, horizon] = framing(chase, camera, w, h, 0);
    process.stdout.write(`${w}×${h} ${tier}: bumper ${(bumper * 100).toFixed(1)}%, width ${(span * 100).toFixed(1)}%, horizon ${(horizon * 100).toFixed(1)}%\n`);
    expect(bumper).toBeGreaterThanOrEqual(portrait ? 0.72 : 0.68);
    expect(bumper).toBeLessThanOrEqual(portrait ? 0.76 : 0.72);
    expect(span).toBeGreaterThanOrEqual(portrait ? 0.225 : 0.11);
    expect(span).toBeLessThanOrEqual(portrait ? 0.255 : 0.12);
    expect(horizon).toBeCloseTo(portrait ? 0.38 : 0.42, 2);
    const spans = Array.from({ length: 140 }, (_, i) => framing(chase, camera, w, h, 190 + i, { ...motion, pace: 0.7 })[1]);
    expect(Math.max(...spans) / span).toBeLessThanOrEqual(1.1);
    expect(Math.min(...spans) / span).toBeGreaterThanOrEqual(0.9);
  });

  it("breathes with the pace and suppresses the motion extras", () => {
    const chase = new RoadChase(), camera = new PerspectiveCamera();
    framing(chase, camera, 1280, 800, 0);
    expect(camera.fov).toBe(60);
    framing(chase, camera, 1280, 800, 0, { ...motion, pace: 1 });
    expect(camera.fov).toBe(68);
    expect(chase.shakeAmplitude).toBe(0);
    expect(chase.shakeY).toBe(0);
    framing(chase, camera, 1280, 800, 0, { ...motion, pace: 1, boost: 1, lift: 1, punch: 0.3, hit: 0.5, steer: 1 });
    expect(camera.fov).toBe(78);
    expect(chase.shakeAmplitude).toBeGreaterThan(0.035);
    framing(chase, camera, 1280, 800, 0, { ...motion, pace: 1, boost: 1, lift: 1, punch: 0.3, hit: 0.5, steer: 1, reduced: true });
    expect(camera.fov).toBeCloseTo(66);
    process.stdout.write(`Landscape FOV: 60° start, 68° top pace, 75° boosted, 78° boosted in the air (66° reduced)\n`);
    expect(chase.shakeAmplitude).toBe(0);
    expect(chase.shakeY).toBe(0);
    expect(new Vector3().setFromMatrixColumn(camera.matrixWorld, 0).y).toBeCloseTo(0);
  });

  it.each([
    ["lite", 390, 844, 3.3], ["rich", 1280, 800, 1.7],
  ] as const)("bounds steering camera acceleration on %s %i×%i", (tier, w, h, screenLimit) => {
    const mesh = new Mesh(convertibleGeometry("#f4c23a"), new MeshBasicMaterial());
    const view = new RoadView(mesh, { width, length }, CAR_MODELS.sedan);
    const track = new Track(), car = new RoadCar(), dt = 1 / 60;
    const renderer = { render: () => {} };
    const events = [
      { frame: 0, x: 0 }, { frame: 60, x: -1 }, { frame: 68, x: 0 },
      { frame: 110, x: 1 }, { frame: 143, x: 0 },
      { frame: 190, x: -1 }, { frame: 202, x: 1 }, { frame: 214, x: 0 },
      { frame: 260, x: -1 }, { frame: 320, x: 0 },
      { frame: 365, x: 1 }, { frame: 371, x: 0 }, { frame: 377, x: 1 }, { frame: 384, x: 0 },
      { frame: 425, lane: 0 }, { frame: 440, lane: 2 }, { frame: 470, lane: 1 },
    ];
    const samples: { height: number; screenX: number; steering: boolean }[] = [];
    car.s = 180;
    car.speed = roadCruise(150);
    view.setTier(tier);
    view.startDrive(car, 0);
    let x = 0, maxRoll = 0, maxWidthError = 0;
    try {
      for (let frame = 0; frame < 660; frame++) {
        const time = frame * dt;
        const event = events.find((event) => event.frame === frame);
        if (event?.x !== undefined) x = event.x;
        const target = event?.lane === undefined ? undefined : laneOffset(event.lane);
        car.drive({ dt, time, x, y: 0, brake: false, blocked: false }, 150, track, target);
        view.pose(car, undefined, time, dt, 0, roadCruise(150));
        view.render(renderer, w, h, undefined);
        samples.push({ height: view.camera.position.y, screenX: point(car.s, car.x).project(view.camera).x,
          steering: Math.abs(car.slide) > 0.05 });
        const matrix = view.camera.matrixWorld.elements;
        maxRoll = Math.max(maxRoll, Math.abs(Math.atan2(matrix[1], matrix[5]) * 180 / Math.PI));
        maxWidthError = Math.max(maxWidthError, Math.abs(view.carFraming().width / (w < h ? 0.24 : 0.116) - 1));
        expect(view.shakeAmplitude).toBe(0);
        expect(car.wobble).toBe(0);
        expect(car.boost).toBe(0);
      }
      let heightSquared = 0, screenSquared = 0, flips = 0, count = 0;
      for (let i = 2; i < samples.length; i++) {
        if (!samples[i].steering) continue;
        const a = samples[i - 2], b = samples[i - 1], c = samples[i];
        heightSquared += ((c.height - 2 * b.height + a.height) / dt ** 2) ** 2;
        screenSquared += ((c.screenX - 2 * b.screenX + a.screenX) / dt ** 2) ** 2;
        if ((c.height - b.height) * (b.height - a.height) < 0) flips++;
        count++;
      }
      const heightRms = Math.sqrt(heightSquared / count), screenRms = Math.sqrt(screenSquared / count);
      const flipsPerSecond = flips / (count * dt);
      process.stdout.write(`${tier} ${w}×${h} steering trace: height accel RMS ${heightRms.toFixed(3)}, height flips ${flipsPerSecond.toFixed(3)}/s, screen x accel RMS ${screenRms.toFixed(3)}, width error ${(maxWidthError * 100).toFixed(2)}%, roll ${maxRoll.toFixed(3)}°\n`);
      expect(heightRms).toBeLessThanOrEqual(8);
      expect(flipsPerSecond).toBeLessThanOrEqual(1);
      expect(screenRms).toBeLessThanOrEqual(screenLimit);
      expect(maxRoll).toBeLessThanOrEqual(0.8);
      expect(maxWidthError).toBeLessThanOrEqual(0.10);
    } finally {
      track.dispose();
      view.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  });

  it.each([
    ["lite", 390, 844], ["lite", 844, 390], ["rich", 800, 1280], ["rich", 1280, 800],
  ] as const)("keeps the %s chase steady while steering at full pace on %i×%i", (tier, w, h) => {
    const mesh = new Mesh(convertibleGeometry("#f4c23a"), new MeshBasicMaterial());
    const view = new RoadView(mesh, { width, length }, CAR_MODELS.sedan);
    const track = new Track(), car = new RoadCar(), dt = 1 / 60;
    const renderer = { render: () => {} };
    const chase = new RoadChase(), camera = new PerspectiveCamera();
    const span = h > w * 1.15 ? 0.24 : 0.116;
    car.speed = roadCruise(150);
    view.setTier(tier);
    view.startDrive(car, 0);
    let previous = 0, maxRoll = 0, maxWidthError = 0, maxWidthStep = 0;
    try {
      for (let frame = 0; frame < 120; frame++) {
        const time = frame * dt;
        const x = frame < 10 ? 0 : frame < 19 ? 1 : frame < 26 ? 0 : frame < 86 ? -1 : 0;
        car.drive({ dt, time, x, y: 0, brake: false, blocked: false }, 150, track);
        view.pose(car, undefined, time, dt, 0, roadCruise(150));
        view.render(renderer, w, h, undefined);
        chase.update(camera, point(car.s, car.x), car.s, { ...motion, pace: 1, steer: -car.yaw / ROAD_STEER_YAW },
          time, dt, w, h, width / 2, length / 2, height);
        expect(chase.shakeY).toBe(0);
        expect(view.shakeAmplitude).toBe(0);
        expect(view.speedFovDelta).toBe(8);
        const matrix = view.camera.matrixWorld.elements;
        const roll = Math.abs(Math.atan2(matrix[1], matrix[5]) * 180 / Math.PI);
        maxRoll = Math.max(maxRoll, roll);
        const fitted = view.carFraming().width;
        maxWidthError = Math.max(maxWidthError, Math.abs(fitted / span - 1));
        if (previous) maxWidthStep = Math.max(maxWidthStep, Math.abs(fitted / previous - 1));
        // Allow the hull to turn before the scale spring catches up, then require the settled band again.
        if (frame > 100 && Math.abs(car.slide) < 0.05) expect(Math.abs(fitted / span - 1)).toBeLessThanOrEqual(0.035001);
        previous = fitted;
      }
      expect(maxRoll).toBeGreaterThan(0.4);
      expect(maxRoll).toBeLessThanOrEqual(0.8);
      process.stdout.write(`${tier} ${w}×${h}, peak steering roll: ${maxRoll.toFixed(3)}°, width error ${(maxWidthError * 100).toFixed(2)}%, width step ${(maxWidthStep * 100).toFixed(2)}%\n`);
      expect(maxWidthError).toBeLessThanOrEqual(0.10);
      expect(maxWidthStep).toBeLessThan(0.025);
    } finally {
      track.dispose();
      view.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  });

  it.each([[390, 844], [844, 390], [1280, 800]])("keeps boost and bend framing within 10%% at %i×%i", (w, h) => {
    const chase = new RoadChase(), camera = new PerspectiveCamera();
    const baseline = framing(chase, camera, w, h, 0)[1];
    const boost = { ...motion, pace: 1, boost: 1, slingshot: 1, landingRoll: 1 };
    const spans = Array.from({ length: 160 }, (_, i) => framing(chase, camera, w, h, 195 + i * 2.5, boost)[1] / baseline);
    const near = point(280);
    const update = (movement: ChaseMotion) => chase.update(camera, near, 280, movement, 0, 0, w, h, width / 2, length / 2, height);
    update({ ...boost, slingshot: 0 });
    const before = camera.position.clone();
    update(boost);
    expect(camera.position.y - before.y).toBeCloseTo(-0.30);
    expect(Math.hypot(camera.position.x - before.x, camera.position.z - before.z)).toBeCloseTo(0.50);
    update({ ...boost, reduced: true, slingshot: 0, landingRoll: 0 });
    const reduced = camera.matrixWorld.clone();
    update({ ...boost, reduced: true });
    expect(camera.matrixWorld.elements).toEqual(reduced.elements);
    expect(roadSlingshot(0)).toBe(0);
    expect(roadSlingshot(0.60)).toBe(1);
    expect(roadSlingshot(0.74)).toBeGreaterThan(0);
    expect(roadSlingshot(1)).toBe(0);
    expect(Math.abs(roadBendYaw(280, 1, 1))).toBeLessThanOrEqual(Math.PI / 30);
    process.stdout.write(`${w}×${h} boost/bend width: ${(Math.min(...spans) * 100).toFixed(1)}–${(Math.max(...spans) * 100).toFixed(1)}% of start\n`);
    expect(Math.min(...spans)).toBeGreaterThanOrEqual(0.90);
    expect(Math.max(...spans)).toBeLessThanOrEqual(1.10);
  });

  it("shows the full chase on the first driving draw after the briefing", () => {
    const mesh = new Mesh(new BoxGeometry(width, height, length).translate(0, height / 2, 0), new MeshBasicMaterial());
    const inherited = new PerspectiveCamera(54, 390 / 844, 0.18, 960);
    inherited.position.set(0, 4.2, 14);
    inherited.lookAt(0, 1, -10);
    const view = new RoadView(mesh, { width, length }, CAR_MODELS.sedan);
    const renderer = { render: (scene: Object3D) => scene.updateMatrixWorld(true) };
    view.depart(mesh, new Group(), inherited, 390, 844);
    view.render(renderer, 390, 844, undefined);
    expect(view.camera.fov).toBe(54);
    view.startDrive(new RoadCar(), 0);
    view.render(renderer, 390, 844, undefined);
    expect(view.carFraming()).toMatchObject({ width: expect.closeTo(0.24, 2), horizon: expect.closeTo(0.38, 2) });
    process.stdout.write("Road opening camera settles on the first driving draw\n");
    view.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  });

  it("keeps a full decision window and scores at the front bumper", () => {
    const track = new Track(), car = new RoadCar(), dt = 1 / 120, cue = new CueClock(1.35);
    const front = length / 2;
    const pacer = new GatePacer(car.s + front, roadCruise(0), cue);
    for (let frame = 0; frame < 600; frame++) {
      pacer.step(dt, car.s + front);
      car.drive({ dt, time: frame * dt, x: 0, brake: false, y: 0, blocked: false }, 0, track, undefined, pacer);
      if (pacer.crossed(car.s + front)) break;
    }
    expect(pacer.crossed(car.s + front)).toBe(true);
    expect(pacer.crossed(car.s)).toBe(false);
    expect(cue.elapsed - cue.end!).toBeGreaterThanOrEqual(CHOOSE_WINDOW - 1e-9);
    expect(Math.abs(car.s + front - pacer.distance)).toBeLessThan(0.001);
    track.dispose();
  });

  it("leaves time to steer during a fast first cue, even when the browser audio stub ends at once", () => {
    const track = new Track(), dt = 1 / 60;
    const pass = (tapAt: number) => {
      const car = new RoadCar();
      car.speed = 15.5;
      const cue = new CueClock(0.36, { status: "ended", currentTime: 0, stop() {} });
      const pacer = new GatePacer(2.2, 21, cue);
      for (let t = dt; t < 5; t += dt) {
        pacer.step(dt, car.s + 2.2);
        car.drive({ dt, time: t, x: 0, y: 0, brake: false, blocked: false }, t, track, t >= tapAt ? laneOffset(2) : undefined, pacer);
        if (pacer.crossed(car.s + 2.2)) return { lane: laneAt(car.x), window: cue.elapsed - cue.end! };
      }
      throw new Error("First gate never reached");
    };
    const early = pass(1.45), late = pass(3.03);
    track.dispose();
    expect(early.lane).toBe(2);
    expect(late.lane).toBe(1);
    expect(early.window).toBeGreaterThanOrEqual(CHOOSE_WINDOW);
    expect(late.window).toBe(early.window);
    process.stdout.write(`Fast first gate: ${early.window.toFixed(3)} s window, tap at 1.45 s reaches lane ${early.lane}, tap at 3.03 s reaches lane ${late.lane}\n`);
  });

  it.each([
    ["stalled", 0], ["stalled", 4], ["stalled", ROAD_HALF - 0.55],
    ["unavailable", 0], ["unavailable", 4], ["unavailable", ROAD_HALF - 0.55],
  ] as const)("keeps the 50 ms crest sightline window smooth with a %s first cue from x=%s", (failure, initialX) => {
    const track = new Track(), car = new RoadCar(), dt = 0.05;
    const front = CAR_MODELS.van.collisionBox.length / 2;
    car.x = initialX;
    car.speed = 15.5;
    let time = 0;
    const cue = new CueClock(0.5, {
      get status() { return failure === "unavailable" && time >= 1.5 ? "unavailable" : "loading"; },
      currentTime: 0, stop() {},
    });
    const pacer = new GatePacer(car.s + front, Math.max(car.speed, roadCruise(0)), cue);
    let target: number | undefined = laneOffset(2);
    let previous = Infinity, maxDrop = 0, first: number | undefined, last: number | undefined, frames = 0;
    try {
      for (let frame = 0; frame < 160; frame++) {
        time += dt;
        // Match updateRun after choosing words at the crest, releasing the stick and tapping lane 2.
        pacer.step(dt, car.s + front);
        car.drive({ dt, time, x: 0, y: 0, brake: false, blocked: false }, time, track, target, pacer);
        target = undefined;
        const remaining = (pacer.distance - car.s - front) / car.speed;
        if (remaining >= 0.75 && remaining <= 2.5) maxDrop = Math.max(maxDrop, previous - remaining);
        if (remaining <= 2.2 && remaining >= 0.8) {
          first ??= remaining;
          last = remaining;
          frames++;
          expect(laneAt(car.x)).toBe(2);
        }
        previous = remaining;
        if (pacer.crossed(car.s + front)) break;
      }
      expect(first).toBeGreaterThanOrEqual(2.1);
      expect(last).toBeLessThanOrEqual(0.9);
      expect(frames).toBeGreaterThanOrEqual(24);
      expect(maxDrop).toBeLessThanOrEqual(0.075);
      expect(pacer.crossed(car.s + front)).toBe(true);
      expect(cue.elapsed - cue.end!).toBeGreaterThanOrEqual(CHOOSE_WINDOW - 1e-8);
      process.stdout.write(`${failure} crest x=${initialX}: sightline ${first?.toFixed(3)}–${last?.toFixed(3)} s over ${frames} frames, largest remaining drop ${maxDrop.toFixed(3)} s\n`);
    } finally { track.dispose(); }
  });
});

const steerDt = 1 / 60;
function steeringTrace(car: RoadCar, input: (time: number) => { x?: number; target?: number; brake?: boolean },
  dt = steerDt, approach?: GatePacer) {
  const track = new Track();
  try {
    return Array.from({ length: Math.ceil(2.1 / dt) }, (_, frame) => {
      const time = frame * dt;
      const { x = 0, target, brake = false } = input(time);
      car.drive({ dt, time, x, brake, y: 0, blocked: false }, time, track, target, approach);
      const { x: lateral, slide, yaw, suspension, drifting, boosted, hit } = car;
      return { time: (frame + 1) * dt, lateral, slide, yaw, suspension, drifting, boosted, hit };
    });
  } finally { track.dispose(); }
}

describe("lane glide", () => {
  it.each([20, 30, 60])("catches and launches off a feedback ramp from the adjacent lane at %i fps", (fps) => {
    const track = new Track(), car = new RoadCar(), dt = 1 / fps;
    const ramp: Feature = { kind: "ramp", s: 15.9, x: laneOffset(1), hit: false, phase: 0 };
    track.prepare(0);
    track.pieces.get(0)!.features.push(ramp);
    car.x = laneOffset(2);
    car.speed = 30;
    let catchTime: number | undefined, arrival: number | undefined, maxHeight = 0, contactX = Infinity;
    let atThirty = Infinity;
    try {
      for (let frame = 0; frame < fps; frame++) {
        const s0 = car.s, time = frame * dt;
        // Cruise at 30 m/s so the real ramp contact window stays the same at every frame rate.
        car.drive({ dt, time, x: 0, y: 0, brake: false, blocked: false }, 135, track,
          frame === 0 ? laneOffset(1) : undefined);
        if (car.x <= 1.52) catchTime ??= (frame + 1) * dt;
        if (car.x <= 0.3) arrival ??= (frame + 1) * dt;
        if (Math.abs((frame + 1) * dt - 0.3) < 1e-9) atThirty = car.x;
        if (s0 <= ramp.s - RAMP_LENGTH / 2 && car.s > ramp.s - RAMP_LENGTH / 2) contactX = car.x;
        expect(car.x).toBeGreaterThanOrEqual(-1e-9);
        expect(car.x).toBeLessThanOrEqual(laneOffset(2));
        expect(Math.abs(car.yaw)).toBeLessThanOrEqual(0.15);
        maxHeight = Math.max(maxHeight, car.height);
      }
      expect(catchTime).toBeDefined();
      expect(catchTime).toBeLessThanOrEqual(0.34);
      expect(atThirty).toBeLessThan(1.35);
      expect(contactX).toBeLessThan(1.52);
      expect(ramp.hit).toBe(true);
      expect(maxHeight).toBeGreaterThan(RAMP_RISE + 0.1);
      process.stdout.write(`${fps} fps ramp: catch zone ${catchTime?.toFixed(3)} s, 30 cm ${arrival?.toFixed(3)} s, x at 0.30 s ${atThirty.toFixed(3)} m, launch height ${maxHeight.toFixed(3)} m\n`);
    } finally { track.dispose(); }
  });

  it("commits a 0.14 s tap to the next lane and glides there without backtracking", () => {
    const dt = 0.01;
    const trace = steeringTrace(new RoadCar(), (time) => ({ x: time < 0.14 ? -1 : 0 }), dt);
    expect(trace.find(({ lateral }) => lateral <= -3.7)?.time).toBeLessThanOrEqual(0.6);
    expect(trace.at(-1)?.lateral).toBeCloseTo(laneOffset(0), 5);
    for (const [index, { lateral, yaw }] of trace.entries()) {
      expect(lateral).toBeLessThanOrEqual((trace[index - 1]?.lateral ?? 0) + 1e-9);
      expect(lateral).toBeGreaterThanOrEqual(-4.05);
      expect(yaw).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it.each([
    [20, -1], [30, -1], [60, -1], [20, -0.5], [30, -0.5], [60, -0.5],
  ])("holds through two lanes with continuous heading at %i fps and stick %s", (fps, stick) => {
    const car = new RoadCar();
    car.x = laneOffset(2);
    const trace = steeringTrace(car, (time) => ({ x: time < 1 ? stick : 0 }), 1 / fps);
    expect(laneAt(trace[fps - 1].lateral)).toBe(0);
    expect(trace.at(-1)?.lateral).toBeCloseTo(laneOffset(0), 5);
    expect(trace.every(({ lateral, slide }) => lateral >= -4 - 1e-9 && lateral <= 4 && slide <= 1e-9)).toBe(true);
    const peakYaw = Math.max(...trace.map(({ yaw }) => Math.abs(yaw)));
    // Judge the span between the outer-lane midpoints, after accelerating and before the final approach.
    const middle = trace.filter(({ lateral }) => Math.abs(lateral) <= 2);
    expect(middle.length).toBeGreaterThan(0);
    const minYaw = Math.min(...middle.map(({ yaw }) => Math.abs(yaw)));
    expect(minYaw / peakYaw).toBeGreaterThanOrEqual(0.75);

    const tapCar = new RoadCar();
    tapCar.x = laneOffset(2);
    const tap = steeringTrace(tapCar, (time) => ({ x: time < 0.14 ? stick : 0 }), 1 / fps);
    expect(tap.at(-1)?.lateral).toBeCloseTo(laneOffset(1), 5);
    expect(tap.every(({ lateral }) => lateral >= -1e-9 && lateral <= 4)).toBe(true);
    const cruise = Math.max(...tap.map(({ slide }) => Math.abs(slide)));
    const minSpeed = Math.min(...middle.map(({ slide }) => Math.abs(slide)));
    expect(minSpeed).toBeGreaterThanOrEqual(cruise * 0.75);
    process.stdout.write(`${fps} fps stick ${stick}: middle heading ${(minYaw / peakYaw * 100).toFixed(1)}% of peak, minimum middle speed ${minSpeed.toFixed(2)} m/s, tap ends at ${tapCar.x.toFixed(3)} m\n`);
  });

  it("filters a noisy stick and recognises a second push after release", () => {
    expect(roadStick(0.11)).toBe(0);
    expect(roadStick(0.25)).toBeLessThan(0.1);
    const car = new RoadCar();
    car.x = laneOffset(0);
    const trace = steeringTrace(car, (time) => ({ x: time < 0.2 ? 0.5 + 0.3 * Math.cos(Math.PI * time / steerDt)
      : time < 0.85 ? -0.25 : time < 0.9 ? 0.36 : 0 }));
    expect(trace[50].lateral).toBeCloseTo(laneOffset(1), 2);
    expect(trace.at(-1)?.lateral).toBeCloseTo(laneOffset(2), 5);
    expect(trace.every(({ slide }) => slide >= -1e-9)).toBe(true);
  });

  it.each([20, 30, 60])("links two quick taps in the same direction at %i fps", (fps) => {
    const car = new RoadCar();
    car.x = laneOffset(0);
    const trace = steeringTrace(car, (time) => ({ x: time < 0.08 || time >= 0.12 && time < 0.2 ? 1 : 0 }), 1 / fps);
    expect(trace.every(({ slide }) => slide >= -1e-9)).toBe(true);
    expect(trace.at(-1)?.lateral).toBeCloseTo(laneOffset(2), 5);
  });

  it("returns to the prior lane on an opposite tap while carrying its momentum", () => {
    const trace = steeringTrace(new RoadCar(), (time) => ({ x: time < 0.22 ? 1 : time < 0.36 ? -1 : 0 }));
    expect(trace[14].slide).toBeGreaterThan(0);
    expect(trace.some(({ slide }) => slide < -1)).toBe(true);
    expect(trace.every(({ lateral }) => lateral >= -0.05 && lateral <= 4.05)).toBe(true);
    expect(trace.at(-1)?.lateral).toBeCloseTo(laneOffset(1), 5);
  });

  it.each(["key", "card", "reverse", "edge", "approach"] as const)("limits velocity and acceleration changes for %s steering", (input) => {
    const approach = input === "approach" ? new GatePacer(0, 21, new CueClock(1)) : undefined;
    const limit = input === "edge" ? ROAD_HALF - 0.55 : laneOffset(2);
    const trace = steeringTrace(new RoadCar(), (time) => ({
      x: input === "key" ? 1 : input === "reverse" ? time < 0.22 ? 1 : -1 : 0,
      target: input === "card" ? laneOffset(2) : input === "edge" || input === "approach" ? ROAD_HALF : undefined,
    }), steerDt, approach);
    let lastSpeed = 0, lastAccel = 0, maxAccel = 0, maxYaw = 0;
    for (const { slide, yaw, suspension, lateral, hit } of trace) {
      const deltaV = slide - lastSpeed, accel = deltaV / steerDt;
      expect(Math.abs(deltaV)).toBeLessThanOrEqual(1.34);
      expect(Math.abs(accel - lastAccel)).toBeLessThanOrEqual(63);
      expect(Math.abs(yaw)).toBeLessThanOrEqual(0.15);
      expect(yaw * slide).toBeLessThanOrEqual(0);
      expect(suspension).toBe(0);
      expect(hit).toBe(false);
      expect(Math.abs(lateral)).toBeLessThanOrEqual(limit + 0.05);
      lastSpeed = slide;
      lastAccel = accel;
      maxAccel = Math.max(maxAccel, Math.abs(accel));
      maxYaw = Math.max(maxYaw, Math.abs(yaw));
    }
    const final = trace.at(-1)!;
    expect(final.lateral).toBeCloseTo(input === "reverse" ? -limit : limit, 5);
    expect(final.slide).toBeCloseTo(0, 5);
    if (input === "key" || input === "card") {
      const arrival = trace.find(({ lateral }) => lateral >= 3.7)?.time;
      expect(arrival).toBeLessThanOrEqual(0.42);
      expect(Math.abs(trace[5].yaw)).toBeLessThan(0.10);
      expect(maxYaw * 180 / Math.PI).toBeGreaterThan(5);
      process.stdout.write(`${input}: 30 cm in ${arrival?.toFixed(3)} s, peak yaw ${(maxYaw * 180 / Math.PI).toFixed(2)}°, peak lateral acceleration ${maxAccel.toFixed(2)} m/s²\n`);
    }
  });

  it("still earns a drift boost on brake release", () => {
    const trace = steeringTrace(new RoadCar(), (time) => ({ x: 1, brake: time < 0.75 }));
    expect(trace[44].drifting).toBe(true);
    expect(trace[45]).toMatchObject({ drifting: false, boosted: true });
    const maxYaw = Math.max(...trace.map(({ yaw }) => Math.abs(yaw)));
    expect(maxYaw).toBeLessThanOrEqual(0.15);
    process.stdout.write(`Drift peak yaw ${(maxYaw * 180 / Math.PI).toFixed(2)}°\n`);
  });
});

describe("desert presentation tiers", () => {
  it("requests the painted skies on opt-in and keeps a missing image procedural on the same dome", () => {
    vi.stubGlobal("document", { createElementNS: vi.fn() });
    const texture = new Texture<HTMLImageElement>();
    const loaders: ((data: Texture<HTMLImageElement>) => void)[] = [];
    const load = vi.spyOn(TextureLoader.prototype, "load").mockImplementation((_url, complete) => {
      loaders.push(complete!);
      return texture;
    });
    const sky = new OpenSky(700, ROAD_LOOK.sky, ROAD_LOOK.sunAzimuth), dome = sky.mesh;
    try {
      sky.blend(0.5);
      expect(load).not.toHaveBeenCalled();
      sky.loadPainted(false);
      expect(load.mock.calls.map(([url]) => url.split("/").at(-1))).toEqual(["sky-noon.webp", "sky-sunset.webp"]);
      const uniforms = dome.material.uniforms;
      expect(uniforms.paintedReady.value.toArray()).toEqual([0, 0]);
      loaders[0](texture);
      sky.update(0.4, new Vector3());
      expect(uniforms.paintedReady.value.toArray()).toEqual([1, 0]);
      expect(uniforms.paintedNoon.value).toBe(texture);
      expect(uniforms.paintedDay.value).toBe(0.5);
      expect(uniforms.paintedSunset.value).toBeNull();
      expect(sky.mesh).toBe(dome);
      expect(dome.children).toHaveLength(0);
    } finally {
      sky.dispose();
      load.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it.each([
    ["390×844 phone", false, false, "high", 6, false, "lite"],
    ["844×390 phone", false, false, "high", 6, false, "lite"],
    ["1024×768 tablet", false, true, "high", 8, false, "lite"],
    ["1280×800 computer", true, true, "high", 8, false, "rich"],
    ["1280×800 computer (reduced motion)", true, true, "high", 8, true, "rich"],
    ["1280×800 computer (low quality)", true, true, "low", 8, false, "lite"],
    ["1280×800 computer (2 cores)", true, true, "high", 2, false, "lite"],
  ] as const)("%s chooses the presentation tier", (_name, finePointer, wide, quality, cores, reducedMotion, expected) => {
    expect(roadTier({ finePointer, wide, quality, cores, reducedMotion })).toBe(expected);
  });

  it("limits the wind and tapered trails in the existing batch", () => {
    const wind = new RoadWind(), camera = new PerspectiveCamera(85, 390 / 844), car = new Object3D();
    const matrix = new Matrix4(), scale = new Vector3();
    wind.update(camera, car, 260, 1, 1, "rich", 1, false, false, new Color("white"), 1, 2.2, false);
    expect(wind.mesh.count).toBe(72);
    for (let i = 0; i < wind.mesh.count; i++) {
      wind.mesh.getMatrixAt(i, matrix);
      scale.setFromMatrixScale(matrix);
      expect(scale.y).toBeLessThanOrEqual((i < wind.count ? ROAD_WIND_MAX : ROAD_TRAIL_MAX) + 1e-5);
    }
    wind.dispose();
  });

  it.each(["lite", "rich"] as const)("shows a quiet road-surface cue from the first hurry frames on %s", (tier) => {
    const wind = new RoadWind(), camera = new PerspectiveCamera(), car = new Object3D(), matrix = new Matrix4();
    const track = new Track(), vehicle = new RoadCar(), dt = 1 / 60;
    const gate = new GatePacer(0, 21, new CueClock(1));
    gate.hurry();
    try {
      for (let frame = 0; frame < 6; frame++) {
        gate.step(dt, vehicle.s);
        vehicle.drive({ dt, time: frame * dt, x: 0, y: 0, brake: false, blocked: false }, 0, track, undefined, gate);
        wind.update(camera, car, vehicle.s, 0, 0, tier, 0, false, false, new Color("white"), 1, 2.2, false, vehicle.hurryFeel);
        expect(wind.surfaceCount).toBe(6);
        let visible = 0;
        const ink = wind.mesh.geometry.getAttribute("ink");
        for (let i = 0; i < wind.surfaceCount; i++) {
          wind.mesh.getMatrixAt(i, matrix);
          const position = new Vector3().setFromMatrixPosition(matrix);
          expect(position.y).toBeCloseTo(point(-position.z).y + 0.025, 5);
          expect(-position.z).toBeGreaterThan(vehicle.s + 2.9);
          expect(ink.getW(i)).toBeLessThanOrEqual(0.2);
          if (ink.getW(i) > 0.01) visible++;
        }
        expect(visible).toBeGreaterThanOrEqual(3);
      }
      wind.update(camera, car, vehicle.s, 0, 0, tier, 0, false, false, new Color("white"), 1, 2.2, true, vehicle.hurryFeel);
      expect(wind.surfaceCount).toBe(0);
    } finally { wind.dispose(); track.dispose(); }
  });

  it("raises phone contrast on nearby surface streaks during the first hurry beat", () => {
    const wind = new RoadWind(), phone = new PerspectiveCamera(60, 390 / 844), wide = new PerspectiveCamera(60, 1.6);
    const car = new Object3D(), matrix = new Matrix4();
    const draw = (camera: PerspectiveCamera, hurry: number) => {
      wind.update(camera, car, 0.35, 0, 0, "lite", 0, false, false, new Color("white"), 1, 2.2, false, hurry);
      const ink = wind.mesh.geometry.getAttribute("ink");
      return Array.from({ length: wind.surfaceCount }, (_, i) => {
        wind.mesh.getMatrixAt(i, matrix);
        return { ahead: -new Vector3().setFromMatrixPosition(matrix).z - 0.35, alpha: ink.getW(i) };
      });
    };
    try {
      for (const hurry of [0.002, 0.02, 0.08]) {
        const original = draw(wide, hurry), boosted = draw(phone, hurry);
        expect(boosted).toHaveLength(6);
        for (const [i, streak] of boosted.entries()) {
          expect(streak.ahead).toBe(original[i].ahead);
          expect(streak.alpha).toBeLessThanOrEqual(0.3);
          if (streak.ahead < 9) expect(streak.alpha).toBeGreaterThan(2 * original[i].alpha);
          if (streak.ahead > 18) expect(streak.alpha).toBe(original[i].alpha);
        }
      }
      expect(draw(phone, 1)).toEqual(draw(wide, 1));
    } finally { wind.dispose(); }
  });

  it("finishes the sideways card collapse before the face reaches its clearance", () => {
    expect(roadCardDock(58, false)).toBe(0);
    expect(roadCardDock(28, false)).toBeGreaterThan(0);
    expect(roadCardDock(ROAD_CARD_CLEARANCE + 8, false)).toBe(1);
    expect(roadCardDock(28, true)).toBe(0);
    expect(roadCardDock(ROAD_CARD_CLEARANCE + 8, true)).toBe(1);
  });

  it("keeps card registration exact when a layout measurement arrives between frames", () => {
    vi.stubGlobal("HTMLButtonElement", class {});
    const labels = boardFaces.road, id = boardId();
    const camera = new PerspectiveCamera(60, 1280 / 800);
    camera.updateMatrixWorld(true);
    const card = { style: {} } as HTMLElement;
    const rect = { left: 100, top: 80, width: 240, height: 68 };
    const faces = [{ lane: 0, world: new Matrix4().makeTranslation(0, 0, -24), opacity: 1 }];
    labels.register(id, 0, card, "card");
    labels.setCardRect(id, 0, rect);
    try {
      labels.draw(camera, 1280, 800, id, faces);
      const serial = labels.serial;
      labels.setCardRect(id, 0, { ...rect, top: rect.top + 29 });
      expect(labels.serial).toBe(serial);
      const measured = card.style.transform.match(/translate3d\(([-\d.]+)px,([-\d.]+)px,0\)/)!;
      const board = labels.debug().boards[0];
      const drawn = board.cardDraw ?? board.card;
      // Layout measurements can arrive after rendering. Registration describes the displayed card.
      expect(drawn?.top).toBe(Number(measured[2]));
      labels.draw(camera, 1280, 800, id, faces);
      expect(card.style.transform).toContain("109px");
    } finally {
      labels.register(id, 0, null, "card");
      vi.unstubAllGlobals();
    }
  });

  it.each([[1 / 60, false], [1 / 20, false], [1 / 60, true], [1 / 20, true]] as const)(
    "keeps short-road cards readable during mounting and layout refresh at dt %s, reduced %s", (dt, reduced) => {
      class Button { style: Record<string, string> = {}; disabled = false; }
      vi.stubGlobal("HTMLButtonElement", Button);
      const labels = boardFaces.road, id = boardId(), w = 844, h = 390;
      const camera = new PerspectiveCamera(60, w / h);
      const faces = [-4, 0, 4].map((x, lane) => ({ lane, world: new Matrix4().makeTranslation(x, 8, -24), opacity: 1 }));
      const nodes = faces.map(() => ({ board: new Button(), card: new Button() }));
      const rect = (lane: number, top = 80) => ({ left: 116 + lane * 206, top, width: 200, height: 44 });
      camera.updateMatrixWorld(true);
      // The briefing camera sees boards above the card row, before the driving controls mount.
      labels.draw(camera, w, h, id, faces, true, reduced, 0);
      try {
        nodes.forEach(({ board }, lane) => {
          labels.register(id, lane, board as unknown as HTMLElement);
          labels.setFontSize(id, lane, "board", 32);
          labels.setCardRect(id, lane, rect(lane));
        });
        nodes.forEach(({ card }, lane) => {
          labels.register(id, lane, card as unknown as HTMLElement, "card");
          labels.setFontSize(id, lane, "card", 25);
        });
        const expectReadable = () => {
          expect(labels.debug().boards.every(({ dock }) => dock === 0)).toBe(true);
          for (const { card } of nodes) {
            expect(card.style.visibility).toBe("visible");
            expect(card.style.opacity).toBe("1");
            expect(card.style.pointerEvents).toBe("auto");
            expect(card.disabled).toBe(false);
          }
        };
        expectReadable();
        camera.position.y = 8;
        camera.lookAt(0, 8, -24);
        camera.updateMatrixWorld(true);
        for (let frame = 1; frame <= 3; frame++) {
          labels.draw(camera, w, h, id, faces, true, reduced, frame * dt);
          expectReadable();
        }
        const serial = labels.serial;
        nodes.forEach((_, lane) => labels.setCardRect(id, lane, rect(lane, 109)));
        expect(labels.serial).toBe(serial);
        expectReadable();
        expect(labels.debug().boards.every(({ cardDraw }) => cardDraw?.top === 109)).toBe(true);
        // The rendered approach still folds the cards when the physical boards reach the row.
        faces.forEach(({ world }, lane) => world.makeTranslation((lane - 1) * 4, 14, -24));
        labels.draw(camera, w, h, id, faces, true, reduced, 4 * dt);
        expect(labels.debug().boards.every(({ dock }) => dock === 1)).toBe(true);
        expect(nodes.every(({ card }) => card.style.visibility === "hidden" && card.disabled)).toBe(true);
      } finally {
        nodes.forEach((_, lane) => { labels.register(id, lane, null); labels.register(id, lane, null, "card"); });
        vi.unstubAllGlobals();
      }
    });

  it("fades portrait cards after all three words stay readable and restores them on clipping", () => {
    vi.stubGlobal("HTMLButtonElement", class {});
    const camera = new PerspectiveCamera(60, 390 / 844), labels = boardFaces.road, id = boardId();
    camera.updateMatrixWorld(true);
    const faces = [-4, 0, 4].map((x, lane) => ({ lane, world: new Matrix4().makeTranslation(x, 0, -24), opacity: 1 }));
    const nodes = faces.map(({ lane }) => {
      const board = { style: {} } as HTMLElement, card = { style: {} } as HTMLElement;
      labels.register(id, lane, board);
      labels.register(id, lane, card, "card");
      labels.setFontSize(id, lane, "board", 36);
      labels.setFontSize(id, lane, "card", 22);
      labels.setCardRect(id, lane, { left: lane * 130, top: 80, width: 120, height: 50 });
      return { board, card };
    });
    const draw = (t: number) => labels.draw(camera, 390, 844, id, faces, true, false, t);
    try {
      for (let i = 0; i <= 25; i++) draw(i / 100);
      expect(nodes.map(({ card }) => card.style.opacity)).toEqual(["1", "1", "1"]);
      for (let i = 26; i <= 34; i++) draw(i / 100);
      for (const { card } of nodes) expect(Number(card.style.opacity)).toBeCloseTo(0.5);
      for (let i = 35; i <= 44; i++) draw(i / 100);
      expect(nodes.map(({ card }) => card.style.opacity)).toEqual(["0", "0", "0"]);
      expect(nodes.every(({ board }) => board.style.pointerEvents === "auto")).toBe(true);
      faces[2].world.makeTranslation(5.3, 0, -24);
      draw(0.45);
      expect(nodes.map(({ card }) => card.style.opacity)).toEqual(["1", "1", "1"]);
      faces[2].world.makeTranslation(4, 0, -24);
      labels.setFontSize(id, 2, "board", 12);
      for (let i = 46; i <= 100; i++) draw(i / 100);
      expect(labels.debug().boards[2].card).toEqual({ left: 260, top: 80, width: 120, height: 50 });
      expect(nodes.map(({ card }) => card.style.opacity)).toEqual(["1", "1", "1"]);
    } finally {
      faces.forEach(({ lane }) => { labels.register(id, lane, null); labels.register(id, lane, null, "card"); });
      vi.unstubAllGlobals();
    }
  });

  it("uses the richer batch population without changing the game's envelopes", () => {
    const counts = (tier: RoadTier) => [roadWindCount(0, 0, tier, false), roadWindCount(1, 0, tier, false),
      roadWindCount(1, 1, tier, false), roadWindCount(1, 1, tier, true)];
    expect(counts("lite")).toEqual([0, 14, 36, 0]);
    expect(counts("rich")).toEqual([0, 28, 70, 0]);
    expect(roadSceneryPerKm("lite")).toBe(156.25);
    expect(roadSceneryPerKm("rich")).toBe(406.25);
    process.stdout.write(`Wind (start / top / boost / reduced): lite ${counts("lite").join(" / ")}, rich ${counts("rich").join(" / ")}\n`);
    process.stdout.write(`Flats scenery (cacti, rocks and poles per km): lite ${roadSceneryPerKm("lite")}, rich ${roadSceneryPerKm("rich")}\n`);
  });
});


it("places landmarks beyond game features, with close canyon walls in the existing track batch", () => {
  const track = new Track(), start = 20 * PIECE_LENGTH;
  track.stream(start);
  const plain = track.pieces.get(21)!.mesh.geometry.attributes.position.count;
  track.scheduleFeedback(start + 40, 0, start - 120);
  expect(roadLandmarkDistance(start, track.clearAfter, 25, 1)).toBeGreaterThan(track.clearAfter + 20);
  expect(roadLandmarkDistance(start, 0, 25, 4)).toBe(start + 100);
  expect(roadLandmarkDistance(start, 0, 25)).toBe(start + 32);
  track.setCanyon(start, start + 150);
  const canyon = track.pieces.get(21)!.mesh;
  expect(track.pieces.size).toBe(6);
  expect(canyon.geometry.attributes.position.count).toBeGreaterThan(plain);
  for (const side of [-1, 1]) {
    const ray = new Raycaster(point(start + 82, 0, 6), new Vector3(side, 0, 0), 0, ROAD_HALF + 16);
    const wall = ray.intersectObject(canyon)[0];
    expect(wall.distance).toBeGreaterThan(ROAD_HALF + 6);
    expect(wall.distance).toBeLessThan(ROAD_HALF + 14);
  }
  track.dispose();
});
