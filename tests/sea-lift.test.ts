import { Matrix4, PerspectiveCamera, Vector3 } from "three";
import { expect, it } from "vitest";
import { boardFaces } from "../src/game/kit/boardFaces";
import { CHOOSE_WINDOW, CueClock, GatePacer } from "../src/game/road/pacer";
import { SeaBirds, seaBirdClearsGate, seaBirdCount } from "../src/game/sea/birds";
import { SeaBoat } from "../src/game/sea/boat";
import { SeaThrottleFeel, seaThrottleFov, seaThrottlePitch } from "../src/game/sea/throttle";
import { SeaWake } from "../src/game/sea/wake";

it.each([["lite", 6], ["rich", 12]] as const)("keeps %s seabirds in one %i-instance batch and clears active gates", (tier, count) => {
  const birds = new SeaBirds(tier), camera = new PerspectiveCamera(55, 390 / 844);
  const boat = new Vector3(), gate = new Vector3(0, 0, -115);
  const matrix = new Matrix4(), position = new Vector3(), scale = new Vector3();
  birds.begin(0, 0);
  expect(seaBirdCount(tier)).toBe(count);
  expect(seaBirdClearsGate(0, 8.9, gate.z + 6, gate.x, gate.z)).toBe(false);
  expect(seaBirdClearsGate(0, 9.5, gate.z + 6, gate.x, gate.z)).toBe(true);
  expect(seaBirdClearsGate(38, 3, gate.z + 6, gate.x, gate.z)).toBe(true);
  let perched = 0;
  for (let t = 0; t < 20; t += 0.1) {
    boat.z = -t * 12;
    gate.z = boat.z - 35;
    camera.position.set(0, 5, boat.z + 12);
    camera.lookAt(0, 2, boat.z - 20);
    camera.updateMatrixWorld(true);
    birds.present(camera, boat, t, 1, false, gate);
    expect(birds.mesh.count).toBe(count);
    for (let i = 0; i < birds.mesh.count; i++) {
      birds.mesh.getMatrixAt(i, matrix);
      if (!scale.setFromMatrixScale(matrix).x) continue;
      position.setFromMatrixPosition(matrix);
      expect(seaBirdClearsGate(position.x, position.y, position.z, gate.x, gate.z)).toBe(true);
      if (position.y < 9.5) perched++;
    }
  }
  expect(perched).toBeGreaterThan(0);
  birds.dispose();
});

it("hides a passing seabird whose screen position would cover a word face", () => {
  const birds = new SeaBirds("lite"), boat = new Vector3(), camera = new PerspectiveCamera(60, 1.6);
  const matrix = new Matrix4(), position = new Vector3(), scale = new Vector3();
  birds.begin(0, 0);
  birds.present(camera, boat, 3, 1, false);
  birds.mesh.getMatrixAt(3, matrix);
  position.setFromMatrixPosition(matrix);
  camera.position.set(0, 5, 12);
  camera.lookAt(position);
  camera.updateMatrixWorld(true);
  const face = new Matrix4().makeTranslation(position.x, position.y, position.z - 0.25);
  birds.present(camera, boat, 3, 1, false, new Vector3(0, 0, position.z), [{ lane: 1, opacity: 1, world: face }]);
  birds.mesh.getMatrixAt(3, matrix);
  expect(scale.setFromMatrixScale(matrix).x).toBe(0);
  birds.dispose();
});

it("keeps seabirds clear of cards even before their word faces have appeared", () => {
  const birds = new SeaBirds("lite"), boat = new Vector3(), camera = new PerspectiveCamera(60, 1.6);
  const matrix = new Matrix4(), position = new Vector3(), scale = new Vector3();
  const gate = 1200;
  birds.begin(0, 0);
  birds.present(camera, boat, 3, 1, false);
  birds.mesh.getMatrixAt(3, matrix);
  position.setFromMatrixPosition(matrix);
  camera.position.set(0, 5, 12);
  camera.lookAt(position);
  camera.updateMatrixWorld(true);
  boardFaces.sea.register(gate, 1, {} as HTMLElement, "card");
  boardFaces.sea.setCardRect(gate, 1, { left: 380, top: 230, width: 40, height: 40 });
  try {
    birds.present(camera, boat, 3, 1, false, new Vector3(0, 0, position.z), [], gate, 800, 500);
    birds.mesh.getMatrixAt(3, matrix);
    expect(scale.setFromMatrixScale(matrix).x).toBe(0);
  } finally {
    boardFaces.sea.register(gate, 1, null, "card");
    birds.dispose();
  }
});

it("adds lens, pitch and wake under the pacer with zero change to speed or crossing time", () => {
  const plain = new SeaBoat(0, 0, Math.PI, 12), forward = new SeaBoat(0, 0, Math.PI, 12);
  const neutral = new GatePacer(0, 12, new CueClock(1.1)), paced = new GatePacer(0, 12, new CueClock(1.1));
  const feel = new SeaThrottleFeel(), quietWake = new SeaWake(), fullWake = new SeaWake();
  const dt = 1 / 60;
  let crossed = false;
  let time = 0;
  for (; time < 6 && !crossed; time += dt) {
    feel.step(1, dt);
    plain.boost = forward.boost = 1.2;
    neutral.step(dt, plain.distance);
    paced.step(dt, forward.distance);
    plain.drive(dt, 0, 0, neutral);
    forward.drive(dt, 0, 1, paced);
    quietWake.update(time, 0, plain.worldZ, 1, 0, 1, plain.speed);
    fullWake.update(time, 0, forward.worldZ, 1, 0, 1, forward.speed, 1, feel.load);
    expect(forward.speed).toBe(plain.speed);
    expect(forward.distance).toBe(plain.distance);
    expect(forward.worldX).toBe(plain.worldX);
    expect(forward.worldZ).toBe(plain.worldZ);
    crossed = paced.crossed(forward.distance);
    expect(crossed).toBe(neutral.crossed(plain.distance));
  }
  expect(crossed).toBe(true);
  expect(time).toBeCloseTo(4.1, 6);
  expect(paced.cue.elapsed - paced.cue.end!).toBeGreaterThanOrEqual(CHOOSE_WINDOW - 1e-8);
  expect(seaThrottleFov(feel.load, false)).toBeCloseTo(3);
  expect(seaThrottleFov(feel.load, true)).toBeCloseTo(1);
  expect(seaThrottlePitch(12, 12, feel.load) - seaThrottlePitch(12, 12, 0)).toBeCloseTo(9);
  expect(fullWake.mesh.geometry.drawRange.count).toBeGreaterThan(quietWake.mesh.geometry.drawRange.count);
  process.stdout.write(`Sea lift: 6/12 seabirds, +3°/+1° FOV, +9 Hz pitch, crossing at ${time.toFixed(3)} s with identical boat speed\n`);
  quietWake.dispose();
  fullWake.dispose();
});
