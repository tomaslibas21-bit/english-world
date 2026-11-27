import { BoxGeometry, Euler, Group, Matrix4, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, Raycaster, Vector3, Color, Texture, TextureLoader } from "three";
import { describe, expect, it, vi } from "vitest";
import { projectedCar, roadBendYaw, RoadChase, roadSlingshot, type ChaseMotion } from "../src/game/road/chase";
import { CHOOSE_WINDOW, CueClock, GatePacer, roadCruise } from "../src/game/road/pacer";
import { RoadCar, roadStick } from "../src/game/road/steering";
import { Track, course, laneAt, laneOffset, point, roadSceneryPerKm, PIECE_LENGTH, ROAD_HALF } from "../src/game/road/track";
import { roadTier, type RoadTier } from "../src/game/road/tier";
import { roadLandmarkDistance } from "../src/game/road/route";
import { RoadView } from "../src/game/road/view";
import { boardFaces, boardId, roadCardDock, ROAD_CARD_CLEARANCE } from "../src/game/kit/boardFaces";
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
        attitude.set(0, course(car.s) + car.yaw, car.yaw * 0.29);
        world.forEach((p, i) => p.copy(local[i]).applyEuler(attitude).add(origin));
        const moving = { ...motion, pace: atArch ? 1 : 0.1, boost, steer: -car.yaw / 0.30, slingshot: roadSlingshot(1.3 - car.boost) };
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
    expect(chase.shakeAmplitude).toBeCloseTo(0.035);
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

  it("responds to the stick and crosses a lane in at most 0.6 seconds", () => {
    const track = new Track(), car = new RoadCar(), dt = 1 / 120;
    let time = 0;
    expect(roadStick(0.11)).toBe(0);
    expect(roadStick(0.25)).toBeLessThan(0.1);
    while (car.x < 4 && time < 1) {
      car.drive({ dt, time, x: 1, brake: false, y: 0, blocked: false }, time, track);
      time += dt;
      if (Math.abs(time - 0.1) < dt / 2) expect(Math.abs(car.yaw)).toBeGreaterThan(0.1);
    }
    process.stdout.write(`4 m lane change: ${time.toFixed(3)} s\n`);
    expect(time).toBeLessThanOrEqual(0.6);
    const tap = new RoadCar();
    let tapTime = Infinity, farthest = 0;
    for (let elapsed = 0; elapsed < 1.6; elapsed += dt) {
      tap.drive({ dt, time: elapsed, x: 0, brake: false, y: 0, blocked: false }, elapsed, track, 4);
      if (tap.x >= 3.7) tapTime = Math.min(tapTime, elapsed + dt);
      farthest = Math.max(farthest, tap.x);
    }
    expect(tapTime).toBeLessThanOrEqual(0.6);
    expect(farthest).toBeLessThan(4 * 1.06);
    process.stdout.write(`Card steering reaches within 30 cm in ${tapTime.toFixed(3)} s\n`);
    let squeeze = 0;
    for (let elapsed = 0; elapsed < 0.2; elapsed += dt) {
      car.drive({ dt, time: time + elapsed, x: -1, brake: false, y: 0, blocked: false }, time + elapsed, track);
      squeeze = Math.max(squeeze, car.suspension);
    }
    expect(squeeze).toBeGreaterThan(0.98);
    expect(car.suspension).toBeCloseTo(0);
    track.dispose();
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

  it("finishes the sideways card collapse before the face reaches its clearance", () => {
    expect(roadCardDock(58, false)).toBe(0);
    expect(roadCardDock(28, false)).toBeGreaterThan(0);
    expect(roadCardDock(ROAD_CARD_CLEARANCE + 8, false)).toBe(1);
    expect(roadCardDock(28, true)).toBe(0);
    expect(roadCardDock(ROAD_CARD_CLEARANCE + 8, true)).toBe(1);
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
