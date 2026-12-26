// Try to run into a stationary cyclist or pedestrian in a straight line, then back away.
// VITE_EDITION=es node tools/real/wheels_check.mjs drive_stop (also en)
import { Group } from "three";
import { townCanvasDocument } from "../town-canvas-stub";
import { TAXI_CAR } from "../../src/content/taxi";
import { Rides, type RideHost } from "../../src/game/rides/Rides";
import { RIDES } from "../../src/game/world/rides";
import { buildTown } from "../../src/game/world/town";
import { withBikes } from "../../src/game/real/drive/landing";
import { SIZES } from "../../src/game/real/taxi";
Object.assign(globalThis, { document: townCanvasDocument() });
const town = buildTown({ movableParking: true, finalParking: true });
const people: {x: number; z: number}[] = [];
const ambient = { rideBoxes: [], pushOutOfCars() {}, gapToBox: () => Infinity, personAhead: () => Infinity,
  carAhead: () => ({gap:Infinity, speed:0}), startle() {} };
const host = { ambient, nav: { idx: () => -1, cell:1 }, colliders: town.colliders, quality:"low", people: () => people,
  thud() {}, outdoors: () => true, allowsCrashes: () => false, allowsHints: () => false, freed() {}, stuck() {}, waiting() {} } as unknown as RideHost;
const rides = new Rides(host, RIDES, []);
const car = rides.createModeCar(TAXI_CAR, new Group());
rides.riding = car;
const m = car.m;
for (const hz of [20, 60]) for (const model of ["bicycle", "trike", "scooter", "person"]) {
  const x = 26, z = -51.2;
  people.length = 0;
  if (model === "person") people.push({ x, z });
  const bikes = model === "person" ? [] : [{ x, z, rot:0, model }];
  rides.withRiders = (people) => withBikes(people, bikes);
  m.set(x-10,z,Math.PI/2);
  let min = Infinity;
  for (let i=0; i<hz*2.6; i++) {
    rides["driveCar"](car, 1/hz, { throttle:1, steer:0, brake:false });
    min = Math.min(min, Math.abs(x-m.x) - m.spec.half - (SIZES[model]?.A ?? 0.3));
  }
  const stop = m.x;
  for (let i=0; i<hz; i++) rides["driveCar"](car, 1/hz, { throttle:-1, steer:0, brake:false });
  console.log(hz, model, { min, stop, backed: stop-m.x });
  if (min < -0.01 || min > 3 || stop-m.x < 0.2) process.exitCode = 1;
}
