// The passing cars (src/game/ambient.ts) never overlap each other, the parked cars or the taxi: the lanes keep clear
// of the curbside parking, and a car keeps its distance from the one ahead, also when the player stops the traffic.
import { ROAD_EDGES } from "../src/content/road";
import { leavingByRoad, walkEdge } from "../src/game/road/entry";
import { approachLaneZ, bendPoint, CREST_DISTANCE, exitCoordinates } from "../src/game/world/roadExit";
import { THROUGH_LANES, TRAFFIC_END, trafficHazeAt, trafficPose } from "../src/game/world/trafficRoad";
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { Ambient, TRAFFIC_RIDE_CLEARANCE } from "../src/game/ambient";
import { EDITION } from "../src/edition";
import { Ledges } from "../src/game/ledges";
import { reactionTestSpot } from "../src/game/life/townReactions";
import { Hop } from "../src/game/movement";
import { PARKED_CARS, TRAFFIC_LANES, ROADS, TAXI } from "../src/game/world/layout";
import { carFootprint, carModelEntry } from "../src/game/world/carModels";
import { RIDES } from "../src/game/world/rides";
import { CAR } from "../src/game/rides/drive";
import type { NavGrid } from "../src/game/nav";
import { Colliders } from "../src/game/world/util";

type Box = ReturnType<typeof carFootprint>;
const overlap = (a: Box, b: Box) => Math.min(a.maxX, b.maxX) > Math.max(a.minX, b.minX) && Math.min(a.maxZ, b.maxZ) > Math.max(a.minZ, b.minZ);
const STILL = PARKED_CARS.map(carFootprint);
const taxiBox = carModelEntry(TAXI.model).collisionBox;
const rideBoxes = [
  ...RIDES.cars.map(({ x, z, rot }) => ({ x, z, heading: rot, hl: CAR.half, hw: CAR.wide })),
  ...PARKED_CARS.map(({ x, z, rot, model }) => {
    const box = carModelEntry(model).collisionBox;
    return { x, z, heading: rot, hl: box.length / 2, hw: box.width / 2, modeCar: true };
  }),
  { x: TAXI.x, z: TAXI.z, heading: TAXI.rot, hl: taxiBox.length / 2, hw: taxiBox.width / 2, modeCar: EDITION.id === "es" },
];

/** Walkers stay put (no paths): only the cars move. */
const nav = { nearestFree: () => -1, center: () => [0, 0], path: () => null } as unknown as NavGrid;

describe("traffic", () => {
  it("each lane lies on its street, and lanes don't touch each other or anything parked", () => {
    for (const [i, parked] of STILL.entries()) {
      for (const other of STILL.slice(i + 1)) expect(overlap(parked, other)).toBe(false);
    }
    const cars = new Ambient(nav, [[0, 0]], "high").traffic;
    for (const { lane, half } of cars) {
      const { from, to } = TRAFFIC_LANES.find(({ z }) => z === lane)!;
      const road = ROADS.find((r) => r.z1 === r.z2 && Math.abs(lane - r.z1) < r.w / 2);
      expect(road, `lane at z ${lane}`).toBeTruthy();
      expect(Math.abs(lane - road!.z1) + half.z).toBeLessThanOrEqual(road!.w / 2);
      const band: Box = { minX: from - half.x, maxX: to + half.x, minZ: lane - half.z, maxZ: lane + half.z };
      for (const s of STILL) expect(overlap(band, s), `lane z ${lane} runs into a car at ${(s.minX + s.maxX) / 2}, ${(s.minZ + s.maxZ) / 2}`).toBe(false);
      for (const other of cars) if (other.lane !== lane) expect(Math.abs(other.lane - lane)).toBeGreaterThan(half.z + other.half.z);
    }
  });

  it.skipIf(EDITION.id !== "es")("leaves 15 cm between each parked box and the swept traffic lane", () => {
    const { traffic } = new Ambient(nav, [[0, 0]], "high");
    for (const { lane, half } of traffic) {
      const { from, to } = TRAFFIC_LANES.find(({ z }) => z === lane)!;
      const margin = TRAFFIC_RIDE_CLEARANCE;
      const clearance = { minX: from - half.x - margin, maxX: to + half.x + margin, minZ: lane - half.z - margin, maxZ: lane + half.z + margin };
      for (const spot of PARKED_CARS) expect(overlap(clearance, carFootprint(spot)),
        `${spot.model} at (${spot.x}, ${spot.z}) leaves less than ${margin} m beside lane z ${lane}`).toBe(false);
    }
  });

  it.each(["high", "low"] as const)("every car completes its lane in five minutes without a long stop (%s quality)", (quality) => {
    const amb = new Ambient(nav, [[0, 0]], quality);
    amb.rideBoxes = rideBoxes;
    const player = new THREE.Vector3(0, 0, -200), dt = 0.05;
    const samples = amb.traffic.map(() => ({ laps: 0, started: false, stopped: 0, longest: 0 }));
    for (let step = 0; step < 300 / dt; step++) {
      amb.update(dt, player);
      for (const { index, mesh, speed, x, dir, from, to } of amb.traffic) {
        const sample = samples[index];
        if (!mesh.visible) {
          if (sample.started) sample.laps++;
          sample.started = false;
        } else if (x === (dir > 0 ? from : to)) sample.started = true;
        sample.stopped = mesh.visible && speed < 0.05 ? sample.stopped + dt : 0;
        sample.longest = Math.max(sample.longest, sample.stopped);
      }
    }
    for (const [i, { laps, longest }] of samples.entries()) {
      expect(longest, `car ${i} visible stopped time (${amb.traffic[i].x}, ${amb.traffic[i].mesh.position.z})`).toBeLessThan(4);
      expect(laps, `car ${i} complete laps after respawning`).toBeGreaterThanOrEqual(2);
    }
    console.log(EDITION.id, quality, "traffic laps", samples.map(({ laps }) => laps), "longest visible stop (s)", Math.max(...samples.map(({ longest }) => longest)));
  });

  for (const quality of ["high", "low"] as const) {
    it(`moving cars finish their lanes without overlapping (${quality} quality, the player stopping traffic now and then)`, () => {
      const amb = new Ambient(nav, [[0, 0]], quality);
      amb.rideBoxes = rideBoxes;
      const cars = amb.traffic;
      const player = new THREE.Vector3(0, 0, -200);
      let worst = Infinity;
      let overlapAt: { x: number; z: number } | undefined;
      const trips = cars.map(() => 0);
      const wasHidden = cars.map((car) => car.hidden > 0);
      for (let step = 0; step < 12000; step++) {
        // every 40 s the player stands in a different lane for 15 s
        const k = Math.floor(step / 800), inLane = step % 800 < 300;
        const lane = TRAFFIC_LANES[k % TRAFFIC_LANES.length];
        player.set(inLane ? -40 + (k % 5) * 30 : 0, 0, inLane ? lane.z : -200);
        amb.update(0.05, player);
        for (const car of cars) {
          if (car.hidden > 0 && !wasHidden[car.index]) trips[car.index]++;
          wasHidden[car.index] = car.hidden > 0;
        }
        const live = cars.filter((c) => c.hidden <= 0 && c.mesh.visible && c.mesh.scale.x > 0.05);
        for (const c of live) {
          const angle = c.mesh.rotation.y;
          const halfX = Math.abs(Math.sin(angle)) * c.half.x + Math.abs(Math.cos(angle)) * c.half.z;
          const halfZ = Math.abs(Math.cos(angle)) * c.half.x + Math.abs(Math.sin(angle)) * c.half.z;
          const z = c.mesh.position.z;
          const b = { minX: c.x - halfX, maxX: c.x + halfX, minZ: z - halfZ, maxZ: z + halfZ };
          if (!overlapAt && STILL.some((s) => overlap(b, s))) overlapAt = { x: c.x, z };
          for (const o of live) if (o !== c && o.lane === c.lane) worst = Math.min(worst, Math.hypot(o.x - c.x, o.mesh.position.z - z) - c.half.x - o.half.x);
        }
      }
      expect(overlapAt, "there is no moving car inside a parked car").toBeUndefined();
      for (const car of cars) {
        // The first trip can start partway down the lane, past a parked car.
        expect(trips[car.index], `${car.kind} ${car.index} completes lane z ${car.lane} with curbside parking`).toBeGreaterThan(1);
      }
      // bumper to bumper, cars in a lane always keep a gap
      expect(worst).toBeGreaterThan(0.5);
    });
  }

  it("can set up a honk encounter with a respawned car", () => {
    const amb = new Ambient(nav, [[0, 0]], "low");
    const car = amb.traffic[0];
    car.hidden = 0.01;
    const player = new THREE.Vector3(0, 0, -200);
    const step = () => amb.update(0.05, player);
    for (let i = 0; i < 1_300 && (car.hidden > 0 || car.x < -75); i++) step();

    const spot = reactionTestSpot(amb, new Colliders(), new THREE.Vector3(car.x, 0, car.lane), "honk");
    expect(spot?.carIndex).toBe(car.index);
    player.set(spot!.x, 0, spot!.z);
    for (let i = 0; i < 60; i++) step();
    expect(car.brakingForPlayer).toBe(true);
  });

  it("a car that has stopped for the player is climbed like a parked one, waits while they are on it, and drives on", () => {
    const amb = new Ambient(nav, [[0, 0]], "high");
    const cars = amb.traffic;
    const car = cars.find((c) => c.model === "sedan")!;
    const player = new THREE.Vector3(0, 0, -200);
    const run = (s: number) => { for (let i = 0; i < s / 0.05; i++) amb.update(0.05, player); };
    run(2);
    expect(car.speed).toBeGreaterThan(3);
    // the player stands in its lane: it stops short of them
    player.set(car.x + car.dir * 9, 0, car.lane);
    run(6);
    expect(car.speed).toBeLessThan(0.02);
    expect((player.x - car.x) * car.dir).toBeGreaterThan(3);
    // now it has its hood, its roof and its trunk, and is no wall
    const pieces = amb.carPieces(player.x, player.z);
    const top = (dx: number) => {
      const x = car.x + car.dir * dx;
      return Math.max(0, ...pieces.filter((q) => x > q.minX && x < q.maxX && car.lane > q.minZ && car.lane < q.maxZ).map((q) => q.top));
    };
    expect(top(1.6)).toBeGreaterThan(0.84);  // the hood (it faces the way it drives)
    expect(top(1.6)).toBeLessThan(1);
    expect(top(-0.2)).toBeCloseTo(1.56, 1);  // the roof
    expect(top(-1.7)).toBeGreaterThan(0.88); // the trunk
    const at = new THREE.Vector3(car.x + 0.5, 0, car.lane);
    amb.resolvePlayer(at, 0.38);
    expect(at.z).toBe(car.lane);
    // up on its roof, out of its way: it waits, as long as they like
    const x0 = car.x;
    player.set(car.x - 0.2 * car.dir, 1.56, car.lane);
    run(12);
    expect(car.x).toBeCloseTo(x0, 2);
    expect(car.speed).toBe(0);
    // standing beside it (not on it, not ahead of it) it waits a few seconds, then drives on
    player.set(car.x, 0, car.lane + 1.6);
    run(2);
    expect(car.x).toBeCloseTo(x0, 2);
    run(6);
    expect((car.x - x0) * car.dir).toBeGreaterThan(3);
    // The pieces are only returned for nearby cars.
    player.set(0, 0, -200);
    run(1);
    expect(amb.carPieces(player.x, player.z).length).toBe(0);
  });

  it("lands on the current hood, rides along while jumping, and waits at the end of the lane", () => {
    const amb = new Ambient(nav, [[0, 0]], "low");
    const cars = (amb as any).cars;
    // (a car of a model: Puerto Colibrí's bus and colectivo are too tall to land on, and may be the only ones going +x)
    const car = cars.find((c: { dir: number; model?: string }) => c.dir === 1 && c.model) ?? cars.find((c: { model?: string }) => c.model);
    const d = car.dir, end = d > 0 ? car.route.east.x : car.route.west.x;
    cars.splice(0, cars.length, car);
    car.x = end - 28 * d;
    car.mesh.position.x = car.x;
    const ledges = new Ledges();
    ledges.dynamic = (x, z) => amb.carPieces(x, z);
    const player = new THREE.Vector3(0, 0, -200);
    const dt = 1 / 60;
    amb.update(dt, player);
    const hop = new Hop();
    player.set(car.x + d * (car.speed * 0.5 + 1.6), 0, car.mesh.position.z);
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
    amb.update(dt, player, undefined, hop.y);
    expect(car.rider).toBe(true);
    hop.update(0.13, hood);
    expect(hop.start()).toBe(true);
    for (let i = 0; i < 760; i++) {
      hop.update(dt, ledges.support(player.x, player.z, hop.y, hop.air));
      player.y = hop.ground;
      amb.update(dt, player, undefined, hop.y);
      expect(alongCar()).toBeCloseTo(offset);
    }
    expect(car.x).toBeCloseTo(end - 6 * d);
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
