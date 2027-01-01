import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { Group, Vector3 } from "three";
import { Game } from "../../src/game/Game";
import { audio } from "../../src/game/audio";
import { coach } from "../../src/game/coach";
import { CameraRig } from "../../src/game/camera";
import { createCharacter } from "../../src/game/characters";
import { Gait, Hop, Steer } from "../../src/game/movement";
import { NavGrid } from "../../src/game/nav";
import { Rides, type RideHost } from "../../src/game/rides/Rides";
import { buildTownField, buildTownLedges, townLedgeDynamics, TOWN_WEST } from "../../src/game/townCollision";
import { AIRPORT_EXIT, OUTDOOR_NPCS, ROADS, WORLD } from "../../src/game/world/layout";
import { RIDES } from "../../src/game/world/rides";
import { buildTown, type Door } from "../../src/game/world/town";
import { DECKS, FLOORS, POOLS, floorY } from "../../src/game/water";
import { townCanvasDocument } from "../../tools/town-canvas-stub";

vi.mock("../../src/content/library", async (load) => ({
  ...await load<typeof import("../../src/content/library")>(), LIBRARY_ENABLED: true,
}));

const noop = () => {};
let town: ReturnType<typeof buildTown>;
let nav: NavGrid;
let ledges: ReturnType<typeof buildTownLedges>;
let rides: Rides;
let ambient: RideHost["ambient"];
let player: RideHost["player"];
const savedWater = { decks: DECKS.slice(), floors: FLOORS.slice(), pools: POOLS.slice() };

beforeAll(() => {
  vi.stubGlobal("document", townCanvasDocument());
  vi.spyOn(audio, "step").mockImplementation(noop);
  vi.spyOn(audio, "land").mockImplementation(noop);
  vi.spyOn(coach, "stroll").mockImplementation(noop);
  town = buildTown({ movableParking: true, finalParking: true });
  ledges = buildTownLedges(town, buildTownField(town));
  nav = new NavGrid(WORLD.minX - TOWN_WEST, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, town.colliders);
  // Match Game.initialize's sidewalk and crossing costs.
  for (const road of ROADS) {
    if (road.z1 === road.z2) nav.setCost(road.x1, road.z1 - road.w / 2, road.x2, road.z1 + road.w / 2, 5);
    else nav.setCost(road.x1 - road.w / 2, road.z1, road.x1 + road.w / 2, road.z2, 5);
  }
  for (const v of ROADS.filter((r) => r.x1 === r.x2)) for (const h of ROADS.filter((r) => r.z1 === r.z2)) {
    nav.setCost(v.x1 - v.w / 2, h.z1 - h.w / 2 - 1.8, v.x1 + v.w / 2, h.z1 - h.w / 2 + 0.2, 1.2);
    nav.setCost(v.x1 - v.w / 2, h.z1 + h.w / 2 - 0.2, v.x1 + v.w / 2, h.z1 + h.w / 2 + 1.8, 1.2);
    nav.setCost(v.x1 - v.w / 2 - 1.8, h.z1 - h.w / 2, v.x1 - v.w / 2 + 0.2, h.z1 + h.w / 2, 1.2);
    nav.setCost(v.x1 + v.w / 2 - 0.2, h.z1 - h.w / 2, v.x1 + v.w / 2 + 1.8, h.z1 + h.w / 2, 1.2);
  }
  for (const x of [-50, 22, 100]) nav.setCost(x - 1.5, -13, x + 1.5, -3, 1.2);
  player = createCharacter({ skin: "#d8a989", hair: { style: "short", color: "#492a19" }, top: "#283d69", bottom: "#444444" });
  // Moving traffic and walkers are absent. Static scenery, all parked rides, their climbing surfaces,
  // and the production foot collision order remain active.
  ambient = { walkerRoots: [], rideBoxes: [], carPieces: () => [], checkBump: noop, resolvePlayer: noop, resolvePeople: noop,
    carInWay: () => false } as unknown as RideHost["ambient"];
  rides = new Rides({ cam: new CameraRig(1).cam, colliders: town.colliders, nav, ambient, player, quality: "low",
    people: () => OUTDOOR_NPCS, say: noop, thud: noop, stuck: noop, aground: noop, waiting: noop, freed: noop,
    rescue: noop, splash: noop, fan: noop, outdoors: () => true }, RIDES, town.group.children.filter((o) => o.userData.boat));
  for (const [i, entry] of town.parkedCars.fleet.cars.entries())
    rides.createModeCar({ ...entry.spot, id: `parked-${i}` }, entry.root, () => town.parkedCars.fleet.take(entry));
  ledges.dynamic = townLedgeDynamics(ambient, rides);
  town.colliders.circles.push(...OUTDOOR_NPCS.map(({ x, z, npc }) => ({ x, z, r: 0.45, npc })));
}, 20000);

afterAll(() => {
  rides?.disposeParkingKeys();
  rides?.disposeCrashes();
  town?.parkedCars.fleet.dispose();
  player?.dispose?.();
  DECKS.splice(0, DECKS.length, ...savedWater.decks);
  FLOORS.splice(0, FLOORS.length, ...savedWater.floors);
  POOLS.splice(0, POOLS.length, ...savedWater.pools);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function walk(start: { x: number; z: number }, destination: Door, fps: number) {
  const arrived: string[] = [];
  const game: Game = Object.assign(Object.create(Game.prototype), {
    town, nav, ledges, ambient, rides,
    zone: { id: "town", group: town.group, nav, colliders: town.colliders },
    player: { root: new Group(), setAnim: noop, update: noop },
    rig: new CameraRig(1280 / 800), pointer: { down: false }, modes: { active: null }, npcs: [], staff: [], extras: [],
    splashes: { update: noop }, dust: { update: noop, puff: noop }, pigeons: { update: noop },
    keys: new Set(), joy: { x: 0, y: 0 }, steer: new Steer(), gait: new Gait(), hop: new Hop(),
    vel: new Vector3(), moveVel: new Vector3(), tmpV: new Vector3(),
    wading: { depth: 0 }, swimK: 0, diveK: 0, diveT: 0, swimming: false,
    gaitOn: false, jogT: 0, jogDir: null, heading: 0, lastHeading: 0, lastSpeed: 0,
    stepOut: 0, stepDist: 0.6, stepN: null, washT: 0, t: 0,
    caveHinted: new Set(), applyHop: noop, underfoot: () => "pavement",
    enterDoor: (id: string) => { arrived.push(id); },
  });
  const p = game["player"].root.position;
  p.set(start.x, floorY(start.x, start.z), start.z);
  game["hop"].land(p.y);
  game.walkTo(destination.outX, destination.outZ, { kind: "door", id: destination.loc, guided: true });
  const path = game["autoPath"]?.map((point) => [...point]);
  let length = 0, previous = [p.x, p.z];
  for (const point of path ?? []) {
    length += Math.hypot(point[0] - previous[0], point[1] - previous[1]);
    previous = point;
  }
  const budget = 8 + length / 2;
  let frame = 0;
  for (; frame < fps * budget && game["autoPath"]?.length && !arrived.length; frame++) {
    game["t"] = frame / fps;
    game["updatePlayer"](1 / fps, false);
  }
  return { arrived, distance: Math.hypot(p.x - destination.outX, p.z - destination.outZ),
    position: p.toArray(), path, seconds: frame / fps, budget };
}

it("walks between each building and its two nearest and two farthest doors at 30 and 60 fps", () => {
  const failed: unknown[] = [];
  let pairs = 0;
  for (const from of town.doors) {
    const ordered = town.doors.filter((door) => door !== from).sort((a, b) =>
      Math.hypot(a.outX - from.outX, a.outZ - from.outZ) - Math.hypot(b.outX - from.outX, b.outZ - from.outZ));
    for (const to of new Set([...ordered.slice(0, 2), ...ordered.slice(-2)])) for (const fps of [30, 60]) {
      pairs++;
      const start = from.loc === "airport" ? AIRPORT_EXIT : { x: from.outX, z: from.outZ };
      const result = walk(start, to, fps);
      if (result.arrived[0] !== to.loc || result.distance > 0.6) failed.push({ from: from.loc, to: to.loc, fps, ...result });
    }
  }
  console.log(`Door walk audit: ${town.doors.length} doors, ${pairs} walks, ${failed.length} failures`);
  expect(failed).toEqual([]);
}, 30000);

it("walks from the hotel exit position reported by the browser to Farmacia del Puerto", () => {
  const pharmacy = town.doors.find((door) => door.loc === "pharmacy")!;
  expect(town.parkedCars.placements).toContainEqual(expect.objectContaining({ model: "van", x: -88, z: -11.8 }));
  const probe = new Vector3(-87, 0, -13.1);
  expect(town.walkableAt(probe.x, probe.z)).toBe(true);
  rides.resolvePlayer(probe, 0.38, false);
  expect(probe.z).toBeCloseTo(-13.185);
  for (const fps of [30, 60]) {
    const result = walk({ x: -87, z: -13.2 }, pharmacy, fps);
    expect(result, JSON.stringify(result)).toMatchObject({ arrived: ["pharmacy"] });
    expect(result.distance).toBeLessThan(0.35);
  }
});
