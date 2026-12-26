// Try getting out beside every parked car, then on a grid of clear car positions.
// VITE_EDITION=es node tools/real/wheels_check.mjs car_exits
import * as THREE from "three";
import { townCanvasDocument } from "../town-canvas-stub";
import { EDITION } from "../../src/edition";
import { buildTown } from "../../src/game/world/town";
import { RIDES } from "../../src/game/world/rides";
import { OUTDOOR_NPCS, TAXI } from "../../src/game/world/layout";
import { HOPS, Rides, type RideHost } from "../../src/game/rides/Rides";
import { canStepOut } from "../../src/game/real/drive/landing";
import { Feet } from "../../src/game/real/feet";
import { POOL } from "../../src/game/real/town/lists";
import { BASIN } from "../../src/game/real/town/pit";
import { THROUGH_LANES } from "../../src/game/world/trafficRoad";
import type { TrafficCar } from "../../src/game/ambient";
import { townGround, townWays } from "../../src/game/real/town/solid";
import { groundY } from "../../src/game/real/town/ground";
Object.assign(globalThis, { document: townCanvasDocument() });
const town = buildTown({ movableParking: true, finalParking: true });
const host = { nav: { idx: () => -1, cell: 1 }, colliders: town.colliders, ambient: { rideBoxes: [], pushOutOfCars() {}, gapToBox: () => Infinity }, quality: "low", people: () => OUTDOOR_NPCS } as unknown as RideHost;
const rides = new Rides(host, RIDES, []);
const cars = RIDES.cars.map(q => rides.find(q.id)!);
for (const [i, entry] of town.parkedCars.fleet.cars.entries())
  cars.push(rides.createModeCar({ ...entry.spot, id: "parked-" + i }, entry.root, () => {}));
cars.push(rides.createModeCar({ ...TAXI, id: "taxi" }, new THREE.Group()));
// In play the town builder registers this cut-out before the learner can drive.
POOL.push(BASIN);
HOPS.open = 1.5; HOPS.closed = 1.15;
const W = townWays(), feet = new Feet(), traffic: TrafficCar[] = [];
feet.out = true; feet.ground = townGround();
const clear = (x: number, z: number, t: number) => canStepOut(feet, traffic, x, z, t);
const park = cars[0], first = rides.carExit(park)!.clone();
const route = THROUGH_LANES[1];
traffic.push({ route, x: first.x + 10, speed: 7, max: 8, dir: route.dir, half: { x: 2.2, z: 0.9 }, hidden: 0 } as TrafficCar);
rides.canStepOut = clear;
function alternate(what: string) {
  const p = rides.carExit(park);
  if (!p || p.distanceTo(first) < 0.6) throw Error(what + " at the door");
  console.log(what, first.toArray(), "->", p.toArray());
}
alternate("passing car");
traffic.length = 0;
feet.people = () => [{ x: first.x, z: first.z, r: 0.3 }];
alternate("person");
feet.people = () => [];
feet.cars = () => [{ x: first.x, z: first.z, rot: 0, model: "bicycle" }];
alternate("cyclist");
feet.cars = () => [];
let before = 0, after = 0, none = 0, tried = 0, trapped = 0;
const bad = ({ x, z }: THREE.Vector3) => {
  const f = W.floor(x, z);
  return feet.here(x, z) && (f === null || Math.abs(f - groundY(x, z)) > 0.3 || W.room(x, z, f, 0.3) < 0.3);
};
for (const [i, r] of cars.entries()) {
  const home = rides.carExit(r);
  if (!home || bad(home)) throw Error("home " + r.id);
  const { x, z, heading } = r.m;
  const stride = process.env.FULL ? 3 : 10;
  for (let X = -106 + i % stride; X < 178; X += stride) for (let Z = -70; Z < 92; Z += stride) for (let j = 0; j < 8; j++) {
    const h = j * Math.PI / 4;
    if (!rides["fits"](r, X, Z, h, 0)) continue;
    tried++; r.m.set(X, Z, h);
    rides.canStepOut = undefined;
    const a = rides.carExit(r)?.clone();
    if (a && bad(a) && ++before <= 3) console.log(r.id, X, Z, h, "blocked", a.toArray());
    rides.canStepOut = clear;
    const b = rides.carExit(r);
    if (!b) {
      none++;
      if (!rides["clearSpot"](r) && !rides["streetSpot"](r)) trapped++;
    } else if (bad(b)) after++;
  }
  r.m.set(x, z, heading);
}
console.log(EDITION.id, { homes: cars.length, tried, before, after, none, trapped });
if (after || trapped) process.exitCode = 1;
