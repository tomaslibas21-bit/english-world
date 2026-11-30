// The passing cars (src/game/ambient.ts) never overlap each other, the parked cars or the taxi: the lanes keep clear
// of the curbside parking, and a car keeps its distance from the one ahead, also when the player stops the traffic.
import { ROAD_EDGES } from "../src/content/road";
import { leavingByRoad, walkEdge } from "../src/game/road/entry";
import { approachLaneZ, bendPoint, CREST_DISTANCE, exitCoordinates } from "../src/game/world/roadExit";
import { THROUGH_LANES, TRAFFIC_END, trafficHazeAt, trafficPose } from "../src/game/world/trafficRoad";
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { Ambient, TRAFFIC_RIDE_CLEARANCE } from "../src/game/ambient";
import { Ledges } from "../src/game/ledges";
import { Hop } from "../src/game/movement";
import { PARKED_CARS, TRAFFIC_CARS, TRAFFIC_LANES, ROADS, TAXI } from "../src/game/world/layout";
import { carFootprint, carModelEntry } from "../src/game/world/carModels";
import { RIDES } from "../src/game/world/rides";
import { CAR, Motion } from "../src/game/rides/drive";
import { TAXI_ROUTES } from "../src/content/taxi";
import { approach, approachDistance, checkDecision, listeningSpeed } from "../src/game/taxi/route";
import type { NavGrid } from "../src/game/nav";

type Box = ReturnType<typeof carFootprint>;
const overlap = (a: Box, b: Box) => Math.min(a.maxX, b.maxX) > Math.max(a.minX, b.minX) && Math.min(a.maxZ, b.maxZ) > Math.max(a.minZ, b.minZ);
const taxiBox = carModelEntry(TAXI.model).collisionBox;
const convertibles = RIDES.cars.map(({ x, z, rot }) => ({ x, z, heading: rot, hl: CAR.half, hw: CAR.wide }));
const rideBoxes = [
  ...convertibles,
  ...PARKED_CARS.filter((spot) => spot !== TAXI).map(({ model, x, z, rot }) => {
    const { width, length } = carModelEntry(model).collisionBox;
    return { x, z, heading: rot, hl: length / 2, hw: width / 2, modeCar: true };
  }),
];
const STILL = [
  ...PARKED_CARS.map(carFootprint),
  ...convertibles.map(({ x, z, heading, hl, hw }) => {
    const s = Math.abs(Math.sin(heading)), c = Math.abs(Math.cos(heading));
    const hx = s * hl + c * hw, hz = c * hl + s * hw;
    return { minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz };
  }),
];
const sizes = TRAFFIC_CARS.map(({ model }) => carModelEntry(model).collisionBox);
const hl = Math.max(...sizes.map((size) => size.length)) / 2, hw = Math.max(...sizes.map((size) => size.width)) / 2;

/** Walkers stay put (no paths): only the cars move. */
const nav = { nearestFree: () => -1, center: () => [0, 0], path: () => null } as unknown as NavGrid;

describe("traffic", () => {
  it("clears the committed van at Maple Street Apartments and lets held throttle earn the straight gate", () => {
    const amb = new Ambient(nav, [[0, 0]], "low");
    const van = amb.traffic.find((car) => car.lane === 39.2)!;
    const size = carModelEntry("van").collisionBox;
    Object.assign(van, { x: -69.55, speed: 0, hidden: 0, grow: 1, whole: true, half: { x: size.length / 2, z: size.width / 2 } });
    van.mesh.scale.setScalar(1);
    amb["cars"].splice(0, amb.traffic.length, van);
    amb["walkers"].length = 0;
    amb.riding = true;
    const cab = new Motion({ ...CAR, half: taxiBox.length / 2, wide: taxiBox.width / 2, town: 6.5, max: 6.5 }, "car");
    cab.set(-69.3, 42.38875, Math.PI);
    const player = new THREE.Vector3(cab.x, 0, cab.z);
    const box = { x: cab.x, z: cab.z, heading: cab.heading, hl: cab.spec.half, hw: cab.spec.wide, modeCar: true };
    amb.rideBoxes = [box];
    const route = TAXI_ROUTES[0], index = 3, path = approach(route, index);
    const dt = 0.05;
    const drive = (listen: number, priority: boolean) => {
      cab.forwardLimit = listeningSpeed(approachDistance(path, cab).remaining, 5, listen, dt);
      const { gap, speed } = amb.carAhead(cab.x, cab.z, cab.fx, cab.fz, 30, cab.spec.wide + 0.2);
      if (gap !== Infinity) cab.limit(Math.max(0, speed) + Math.sqrt(18 * Math.max(0, gap - cab.spec.half - 1)), 20, dt);
      cab.step(dt, { throttle: 1, steer: 0, brake: false });
      cab.settle((point, radius) => { amb.pushOutOfCars(point, radius); });
      Object.assign(box, { x: cab.x, z: cab.z, heading: cab.heading });
      amb.update(dt, player.set(cab.x, 0, cab.z), 0, false, cab, false, priority ? { halfWidth: cab.spec.wide } : undefined);
      return gap === Infinity;
    };
    for (let i = 0; i < 80; i++) drive(Math.max(0, 2 - i * dt), false);
    expect(cab.forwardLimit).toBe(3.4);
    expect(van.speed).toBe(0);
    expect(cab.z).toBeCloseTo(42.38875, 3);
    drive(0, true);
    expect(van.taxiYield).toBe("clearing");
    expect(van.speed).toBeGreaterThan(0);
    let clearAt = -1, crossedAt = -1;
    for (let i = 0; i < 120; i++) {
      if (drive(0, true) && clearAt < 0) clearAt = i;
      if (checkDecision(route, index, cab) === "followed") { crossedAt = i; break; }
    }
    expect(clearAt).toBeGreaterThanOrEqual(0);
    expect(crossedAt).toBeGreaterThan(clearAt);
    expect((crossedAt - clearAt) * dt).toBeLessThanOrEqual(3);
  });

  it("keeps following traffic behind the hotel approach until the cab finishes", () => {
    const amb = new Ambient(nav, [[0, 0]], "low");
    const car = amb.traffic.find(({ dir, lane }) => dir === -1 && lane === -9.5)!;
    Object.assign(car, { x: -46, speed: 6, hidden: 0, grow: 1, whole: true });
    const bay = { x: -87, z: -11.6 }, taxi = { x: -80, z: bay.z, heading: -Math.PI / 2 };
    const player = new THREE.Vector3(taxi.x, 0, taxi.z);
    amb.riding = true;
    amb["cars"].splice(0, amb.traffic.length, car);
    amb["walkers"].length = 0;
    for (let i = 0; i < 160; i++) amb.update(0.05, player, 0, false, taxi, false, { halfWidth: taxiBox.width / 2, bay });
    expect(car.taxiYield).toBe("bay");
    expect(car.x - car.half.x).toBeGreaterThanOrEqual(bay.x + 23 - 0.01);
    const queued = car.x;
    for (let i = 0; i < 60; i++) amb.update(0.05, player, 0, false, taxi, false, { halfWidth: taxiBox.width / 2 });
    expect(car.x).toBeLessThan(queued - 5);
  });

  it("each lane lies on its street, and lanes don't touch each other or anything parked", () => {
    for (const [i, parked] of STILL.entries()) {
      for (const other of STILL.slice(i + 1)) expect(overlap(parked, other)).toBe(false);
    }
    for (const l of TRAFFIC_LANES) {
      const road = ROADS.find((r) => r.z1 === r.z2 && Math.abs(l.z - r.z1) < r.w / 2);
      expect(road, `lane at z ${l.z}`).toBeTruthy();
      expect(Math.abs(l.z - road!.z1) + hw).toBeLessThanOrEqual(road!.w / 2);
      const band: Box = { minX: l.from - hl, maxX: l.to + hl, minZ: l.z - hw, maxZ: l.z + hw };
      for (const s of STILL) expect(overlap(band, s), `lane z ${l.z} runs into a car at ${(s.minX + s.maxX) / 2}, ${(s.minZ + s.maxZ) / 2}`).toBe(false);
      const margin = TRAFFIC_RIDE_CLEARANCE;
      const clearance = { minX: band.minX - margin, maxX: band.maxX + margin, minZ: band.minZ - margin, maxZ: band.maxZ + margin };
      for (const spot of PARKED_CARS) expect(overlap(clearance, carFootprint(spot)),
        `${spot.model} at (${spot.x}, ${spot.z}) leaves less than ${TRAFFIC_RIDE_CLEARANCE} m beside lane z ${l.z}`).toBe(false);
      for (const o of TRAFFIC_LANES) if (o !== l) expect(Math.abs(o.z - l.z)).toBeGreaterThan(hw * 2);
    }
  });

  it.each(["high", "low"] as const)("every car completes its lane in 5 minutes without a long stop (%s quality)", (quality) => {
    const amb = new Ambient(nav, [[0, 0]], quality);
    amb.rideBoxes = rideBoxes;
    const player = new THREE.Vector3(0, 0, -200), dt = 0.05;
    const samples = amb.traffic.map(() => ({ laps: 0, started: false, stopped: 0, longest: 0 }));
    for (let step = 0; step < 300 / dt; step++) {
      amb.update(dt, player);
      amb.traffic.forEach((car, i) => {
        const sample = samples[i];
        if (!car.mesh.visible) {
          if (sample.started) sample.laps++;
          sample.started = false;
        } else if (car.x === (car.dir > 0 ? car.from : car.to)) sample.started = true;
        sample.stopped = car.mesh.visible && car.speed < 0.05 ? sample.stopped + dt : 0;
        sample.longest = Math.max(sample.longest, sample.stopped);
      });
    }
    for (const [i, { laps, longest }] of samples.entries()) {
      expect(longest, `car ${i} visible stopped time (${amb.traffic[i].x}, ${amb.traffic[i].mesh.position.z})`).toBeLessThan(4);
      expect(laps, `car ${i} complete laps after respawning`).toBeGreaterThanOrEqual(2);
    }
  });

  for (const quality of ["high", "low"] as const) {
    it(`moving cars never overlap (${quality} quality, 10 minutes, the player stopping a lane now and then)`, () => {
      const amb = new Ambient(nav, [[0, 0]], quality);
      amb.rideBoxes = rideBoxes;
      const cars = amb.traffic;
      const eastbound = cars.find((c) => c.dir === 1 && c.lane === TRAFFIC_LANES[0].z)!;
      let reachedEnd = false;
      const player = new THREE.Vector3(0, 0, -200);
      let worst = Infinity;
      let overlapAt: { x: number; z: number } | undefined;
      for (let step = 0; step < 12000; step++) {
        // every 40 s the player stands in a different lane for 15 s
        const k = Math.floor(step / 800), inLane = step % 800 < 300;
        const lane = TRAFFIC_LANES[k % TRAFFIC_LANES.length];
        player.set(inLane ? -40 + (k % 5) * 30 : 0, 0, inLane ? lane.z : -200);
        amb.update(0.05, player);
        reachedEnd ||= eastbound.hidden > 0;
        const live = cars.filter((c) => c.hidden <= 0 && c.mesh.visible && c.mesh.scale.x > 0.05);
        for (const c of live) {
          const angle = c.mesh.rotation.y;
          const halfX = Math.abs(Math.sin(angle)) * c.half.x + Math.abs(Math.cos(angle)) * c.half.z;
          const halfZ = Math.abs(Math.cos(angle)) * c.half.x + Math.abs(Math.sin(angle)) * c.half.z;
          const z = c.mesh.position.z;
          const b = { minX: c.x - halfX, maxX: c.x + halfX, minZ: z - halfZ, maxZ: z + halfZ };
          if (!overlapAt && STILL.some((s) => overlap(b, s))) overlapAt = { x: c.x, z };
          for (const o of live) if (o !== c && o.lane === c.lane) worst = Math.min(worst, Math.hypot(o.x - c.x, o.mesh.position.z - c.mesh.position.z) - c.half.x - o.half.x);
        }
      }
      expect(overlapAt, "there is no moving car inside a parked car").toBeUndefined();
      expect(reachedEnd, "Main Street traffic can bypass the parked taxi and exit town").toBe(true);
      // bumper to bumper, cars in a lane always keep a gap
      expect(worst).toBeGreaterThan(0.5);
    });
  }

  it("a car that has stopped for the player is climbed like a parked one, waits while they are on it, and drives on", () => {
    const amb = new Ambient(nav, [[0, 0]], "high");
    const cars = amb.traffic;
    const car = cars.find((c) => c.dir === 1)!;
    const player = new THREE.Vector3(0, 0, -200);
    const run = (s: number) => { for (let i = 0; i < s / 0.05; i++) amb.update(0.05, player); };
    run(2);
    expect(car.speed).toBeGreaterThan(3);
    // the player stands in its lane: it stops short of them
    player.set(car.x + 9, 0, car.lane);
    run(6);
    expect(car.speed).toBeLessThan(0.02);
    expect(player.x - car.x).toBeGreaterThan(3);
    // now it has its hood, its roof and its trunk, and is no wall
    const pieces = amb.carPieces(player.x, player.z);
    const top = (dx: number) => Math.max(0, ...pieces.filter((q) => car.x + dx > q.minX && car.x + dx < q.maxX && car.lane > q.minZ && car.lane < q.maxZ).map((q) => q.top));
    expect(top(1.6)).toBeGreaterThan(0.84);  // the hood (it faces the way it drives)
    expect(top(1.6)).toBeLessThan(1);
    expect(top(-0.2)).toBeCloseTo(1.56, 1);  // the roof
    expect(top(-1.7)).toBeGreaterThan(0.88); // the trunk
    const at = new THREE.Vector3(car.x + 0.5, 0, car.lane);
    amb.resolvePlayer(at, 0.38);
    expect(at.z).toBe(car.lane);
    // up on its roof, out of its way: it waits, as long as they like
    const x0 = car.x;
    player.set(car.x - 0.2, 1.56, car.lane);
    run(12);
    expect(car.x).toBeCloseTo(x0, 2);
    expect(car.speed).toBe(0);
    // standing beside it (not on it, not ahead of it) it waits a few seconds, then drives on
    player.set(car.x, 0, car.lane + 1.6);
    run(2);
    expect(car.x).toBeCloseTo(x0, 2);
    run(6);
    expect(car.x).toBeGreaterThan(x0 + 3);
    // The pieces are only returned for nearby cars.
    player.set(0, 0, -200);
    run(1);
    expect(amb.carPieces(player.x, player.z).length).toBe(0);
  });

  it("lands on the current hood, rides along while jumping, and waits at the end of the lane", () => {
    const amb = new Ambient(nav, [[0, 0]], "low");
    const cars = (amb as any).cars;
    const car = cars.find((c: { dir: number }) => c.dir === 1);
    cars.splice(0, cars.length, car);
    const end = car.route.east.x;
    car.x = end - 28;
    car.mesh.position.x = car.x;
    const ledges = new Ledges();
    ledges.dynamic = (x, z) => amb.carPieces(x, z);
    const player = new THREE.Vector3(0, 0, -200);
    const dt = 1 / 60;
    amb.update(dt, player);
    const hop = new Hop();
    player.set(car.x + car.speed * 0.5 + 1.6, 0, car.mesh.position.z);
    expect(ledges.support(player.x, player.z, 1.1, true)).toBe(0);
    // The car moves into place under a descending jumper.
    const away = new THREE.Vector3(0, 0, -200);
    for (let i = 0; i < 30; i++) amb.update(dt, away);
    const hood = ledges.support(player.x, player.z, 1.1, true);
    expect(hood).toBeGreaterThan(0.8);
    expect(hood).toBeLessThan(1.1);
    hop.y = 1.1; hop.air = true; hop.vy = -5;
    while (hop.air) hop.update(dt, hood);
    player.y = hop.ground;
    const alongCar = () => (player.x - car.x) * Math.sin(car.mesh.rotation.y)
      + (player.z - car.mesh.position.z) * Math.cos(car.mesh.rotation.y);
    const offset = alongCar();
    amb.update(dt, player, hop.y);
    expect(car.rider).toBe(true);
    hop.update(0.13, hood);
    expect(hop.start()).toBe(true);
    for (let i = 0; i < 760; i++) {
      hop.update(dt, ledges.support(player.x, player.z, hop.y, hop.air));
      player.y = hop.ground;
      amb.update(dt, player, hop.y);
      expect(alongCar()).toBeCloseTo(offset);
    }
    expect(car.x).toBeCloseTo(end - 6);
    expect(car.speed).toBe(0);
    expect(car.hidden).toBe(0);
    player.set(0, 0, -200);
    amb.update(dt, player);
    expect(car.rider).toBe(false);
    expect(car.speed).toBeGreaterThan(0);
  });
});

describe("town road exits", () => {
  it.each(ROAD_EDGES)("admits walking and driving at $id and points the return inward", (exit) => {
    const { x, z, outward } = exit;
    const vx = Math.sin(outward), vz = Math.cos(outward);
    expect(walkEdge(x + vx * 0.2, z + vz * 0.2, vx, vz)?.exit).toBe(exit);
    expect(walkEdge(x, z, -vx, -vz)).toBeUndefined();
    const ride = { kind: "car", m: { x, z, heading: outward, speed: 6, spec: { wide: 1, half: 2 } } };
    expect(leavingByRoad(ride as unknown as Parameters<typeof leavingByRoad>[0])).toBe(true);
    expect(exitCoordinates(exit.return.x, exit.return.z, exit).s).toBeLessThan(-CREST_DISTANCE);
    expect(Math.cos(exit.return.rot - outward)).toBeCloseTo(-1);
  });

  it("leaves space for opposing sedans to pass inside the painted road through every bend", () => {
    const { width, length } = carModelEntry("sedan").collisionBox;
    const footprint = (lane: typeof THROUGH_LANES[number], x: number) => {
      const { z, heading } = trafficPose(lane, x);
      const f = new THREE.Vector2(Math.sin(heading), Math.cos(heading));
      const r = new THREE.Vector2(f.y, -f.x);
      const corners = [-1, 1].flatMap((end) => [-1, 1].map((side) => new THREE.Vector2(x, z)
        .addScaledVector(f, end * length / 2).addScaledVector(r, side * width / 2)));
      return { axes: [f, r], corners };
    };
    for (const edge of ROAD_EDGES.filter(({ bend }) => bend)) {
      const { from, to } = edge.bend!;
      const [out, back] = THROUGH_LANES.filter(({ street }) => street === edge.street);
      for (let x = Math.min(from, to) - 3; x <= Math.max(from, to) + 3; x += 0.25) {
        const a = footprint(out, x);
        for (const lane of [out, back]) {
          for (const p of footprint(lane, x).corners) {
            const half = edge.width / 2;
            expect(p.y, `${edge.id} shoulder at x=${x}`).toBeGreaterThanOrEqual(approachLaneZ(edge, p.x, -half));
            expect(p.y, `${edge.id} shoulder at x=${x}`).toBeLessThanOrEqual(approachLaneZ(edge, p.x, half));
          }
        }
        for (let dx = -length; dx <= length; dx += 0.25) {
          const b = footprint(back, x + dx);
          expect([...a.axes, ...b.axes].some((axis) => {
            const pa = a.corners.map((p) => p.dot(axis)), pb = b.corners.map((p) => p.dot(axis));
            return Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa);
          }), `${edge.id} opposing cars at x=${x} and x=${x + dx}`).toBe(true);
        }
        const left = new THREE.Vector2(...bendPoint(edge, x, -edge.width / 2));
        expect(left.distanceTo(new THREE.Vector2(...bendPoint(edge, x, edge.width / 2)))).toBeCloseTo(edge.width);
      }
    }
  });

  it("keeps both directions solid down long town streets and beside their exit signs", () => {
    for (const lane of THROUGH_LANES) {
      for (const [edge, direction] of [[lane.west, -1], [lane.east, 1]] as const) {
        for (const camera of [35, edge.x - direction * 4]) {
          for (const d of [-60, -15, 0, CREST_DISTANCE, CREST_DISTANCE + 20]) {
            const car = edge.x + direction * d;
            expect(trafficHazeAt(d - CREST_DISTANCE, Math.abs(camera - car))).toBe(0);
          }
        }
      }
    }
  });

  it("places every spawn and despawn beyond full haze from the town camera envelope", () => {
    for (const lane of THROUGH_LANES) {
      for (const [edge, x] of [[lane.west, lane.from], [lane.east, lane.to]] as const) {
        const pose = trafficPose(lane, x);
        expect(exitCoordinates(pose.x, pose.z, edge).s).toBeCloseTo(TRAFFIC_END);
        // The west envelope includes the cove and the cenote. Allow the 22 m follow arm,
        // above-ground positions and an 8 m vehicle bounding radius.
        const townCameraX = edge.outward < 0 ? -112 - 50 - 22 : 182 + 22;
        expect(trafficHazeAt(TRAFFIC_END - 8, Math.abs(townCameraX - pose.x) - 8)).toBe(1);
      }
    }
  });
});
