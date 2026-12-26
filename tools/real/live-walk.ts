/* Run at the repo root, after installing esbuild as in live-README.md.
   The two virtual asset URLs and Vite's art imports are unused here. Build the actual town field in memory.
node_modules/.bin/esbuild tools/real/live-walk.ts \
   --bundle \
   --banner:js='import.meta.glob=()=>({});' \
   --alias:virtual:town-collision-url=./README.md \
   --alias:virtual:fleet-pack-url=./README.md \
   --loader:.md=text \
   --loader:.woff2=dataurl \
   --platform=node \
   --format=esm \
   --define:import.meta.env='{"VITE_BOOK_REVIEW":"1","VITE_BOOK_PROFILE":"em-lt","VITE_RADIO_FILES":"/__files/em-lt","BASE_URL":"/"}' \
   --define:__PLAYABLE_SCENE_IDS__=[] \
   --define:__AD_PICTURE_VERSION__='"local"' \
   --outfile=/tmp/live-walk.mjs && \
 node /tmp/live-walk.mjs
   Pass --seams or --routes to the final node command to run only that part.
*/
// The production controller and collision order, without rendering, like tests/door-walk.test.ts.
// Include the optional library, and keep moving traffic and passers-by out of the measurements.

import { Group, Vector3 } from "three";
import { Game } from "../../src/game/Game";
import { audio } from "../../src/game/audio";
import { coach } from "../../src/game/coach";
import { CameraRig } from "../../src/game/camera";
import { createCharacter } from "../../src/game/characters";
import { Gait, Steer } from "../../src/game/movement";
import { NavGrid } from "../../src/game/nav";
import { Rides, type RideHost } from "../../src/game/rides/Rides";
import { buildTownField, buildTownLedges } from "../../src/game/townCollision";
import { AIRPORT_EXIT, OUTDOOR_NPCS, DROPOFF } from "../../src/game/world/layout";
import { townWalkingNav } from "../../src/game/world/walkerPlaces";
import { CaveGuide } from "../../src/game/cave/guide";
import { Feet } from "../../src/game/real/feet";
import { townGround } from "../../src/game/real/town/solid";
import { parkedCars } from "../../src/game/real/drive/fleet";
import { townsfolk } from "../../src/game/real/town/people";
import { HOME } from "../../src/game/real/pair";
import { JETTY } from "../../src/game/real/town/rocks";
import { COVE_DOORS } from "../../src/game/world/slateCovePlan";
import { RIDES } from "../../src/game/world/rides";
import { buildTown } from "../../src/game/world/town";
import { floorY, SHORE } from "../../src/game/water";
import { townCanvasDocument } from "../town-canvas-stub";

const noop = () => {};
let town: ReturnType<typeof buildTown>;
let nav: NavGrid;
let ledges: ReturnType<typeof buildTownLedges>;
let rides: Rides;
let ambient: RideHost["ambient"];
let player: RideHost["player"];
const parked = parkedCars();
const feet = new Feet();
function prepare() {
  Object.assign(globalThis, { document: townCanvasDocument() });
  Object.assign(audio, { step: noop, land: noop, wash: noop, splash: noop });
  Object.assign(coach, { stroll: noop, cue: noop });
  town = buildTown();
  ledges = buildTownLedges(town, buildTownField(town));
  nav = townWalkingNav(town.colliders);
  feet.out = feet.life = true;
  feet.parked = () => parked;
  const locals = townsfolk(false, townGround(feet.parked).resolve)
    .filter(s => !s.way).map(({ x, z }) => ({ x, z, r: 0.28 }));
  locals.push({ x: HOME.x, z: HOME.z, r: 0.3 });
  feet.people = () => locals;
  feet.ground = townGround(feet.parked, feet.people);

  player = createCharacter({ skin: "#d8a989", hair: { style: "short", color: "#492a19" }, top: "#283d69", bottom: "#444444" });
  // Moving traffic and walkers are absent. Static scenery, all parked rides, their climbing surfaces,
  // and the production foot collision order remain active.
  ambient = { rideBoxes: [], carPieces: () => [], checkBump: noop, resolvePlayer: noop, resolvePeople: noop,
    carAt: () => false } as unknown as RideHost["ambient"];
  rides = new Rides({ cam: new CameraRig(1).cam, colliders: town.colliders, nav, ambient, player, quality: "low",
    people: () => OUTDOOR_NPCS, say: noop, thud: noop, stuck: noop, aground: noop, waiting: noop, freed: noop,
    rescue: noop, splash: noop, fan: noop, outdoors: () => true }, RIDES, town.group.children.filter((o) => o.userData.boat));
  for (const [i, entry] of town.parkedCars.fleet.cars.entries())
    rides.createModeCar({ ...entry.spot, id: `parked-${i}` }, entry.root, () => town.parkedCars.fleet.take(entry));
  ledges.dynamic = (x, z) => [...ambient.carPieces(x, z), ...rides.townCarPieces(x, z)];
  town.colliders.circles.push(...OUTDOOR_NPCS.map(({ x, z, npc }) => ({ x, z, r: 0.45, npc })));
  feet.roads(nav, town.doors);
}

type Pair = [number, number];
const starts: Pair[] = [[0, -8], [-89, -55], [-70, 38], [70, 76], [130, -8], [0, 76],
  [70, -55], [22, -20], [-30, -61], [-116, -59]];

function walker([x, z]: Pair) {
  const arrived: string[] = [];
  const game: Game = Object.assign(Object.create(Game.prototype), {
    town, nav, ledges, ambient, rides,
    zone: { id: "town", group: town.group, nav, colliders: town.colliders },
    player: { height: 1.75, root: new Group(), setAnim: noop, update: noop },
    rig: new CameraRig(1280 / 800), pointer: { down: false }, modes: { active: null }, npcs: [],
    splashes: { update: noop, burst: noop }, dust: { update: noop, puff: noop }, pigeons: { update: noop },
    keys: new Set(), joy: { x: 0, y: 0 }, steer: new Steer(), gait: new Gait(), hop: feet.hop,
    vel: new Vector3(), moveVel: new Vector3(), tmpV: new Vector3(), walkWant: new Vector3(), walkFrom: new Vector3(),
    wading: { depth: 0 }, swimK: 0, diveK: 0, diveT: 0, swimming: false, swimTip: true,
    gaitOn: false, jogT: 0, jogDir: null, heading: 0, lastHeading: 0, lastSpeed: 0,
    pushDoorT: 0, stepOut: 0, stepDist: 0.6, stepN: null, washT: 0, t: 0,
    caveHinted: new Set(), applyHop: noop, coveArt: { ready: true }, underfoot: () => "pavement",
    cinematic: { feet: (p: Vector3) => feet.here(p.x, p.z) ? feet : null },
    caveGuide: new CaveGuide(), reactions: { swim: noop, landing: noop }, keepsake: { clear: noop },
    openCave: (id: string) => arrived.push(id),
    enterDoor: (id: string) => { arrived.push(id); },
  });
  const p = game["player"].root.position;
  p.set(x, floorY(x, z), z);
  feet.hop.land(p.y);
  feet.stand(1 / 60, x, z, 0, true);
  return { game, p, arrived };
}

function walk(start: Pair, id: string) {
  const { game, p, arrived } = walker(start);
  const door = town.doors.find(d => d.loc === id), cave = game["caveGuide"];
  const target = door ? { x: door.outX, z: door.outZ }
    : id === "lighthouse" ? rides.boatApproach(...start)
    : cave.select(id) ? cave.target(p) : DROPOFF[id];
  if (!target) throw Error("No target for " + id);
  const { x, z } = target;
  if (door) game.guideToPlace(id, undefined, undefined, true);
  else if (id === "gruta") game.walkTo(x, z, { kind: "cave-entry", id: "cleft", guided: true });
  else game.walkTo(x, z, { kind: "point", guided: true });
  const path = game["autoPath"]?.slice() ?? [];
  const direct = Math.hypot(start[0] - x, start[1] - z);
  let length = 0, worst = 0, frame = 0, clearance = Infinity;
  let tight: Pair | undefined;
  for (; frame < 60 * (20 + direct) && game["autoPath"]?.length && !arrived.length; frame++) {
    const a = p.x, b = p.z;
    game["t"] = frame / 60;
    game["updatePlayer"](1 / 60, false);
    const step = Math.hypot(p.x - a, p.z - b);
    length += step;
    worst = Math.max(worst, step);
    const { floor } = feet.stand(1 / 60, p.x, p.z, game["heading"], false);
    if (feet.here(p.x, p.z)) {
      const room = feet.ground!.room!(p.x, p.z, floor);
      if (room < clearance) { clearance = room; tight = [p.x, p.z]; }
    }
  }
  const miss = Math.hypot(p.x - x, p.z - z);
  const reached = id === "gruta" ? arrived[0] === "cleft" : miss < 0.6 && (door ? arrived[0] === id : !arrived.length);
  const ok = path.length > 0 && reached && clearance >= 0.28;
  console.log(ok ? "ok" : "FAIL", start.join(","), id, "m", length.toFixed(2), direct.toFixed(2),
    "ratio", (length / direct).toFixed(3), "s", (frame / 60).toFixed(2), "step", worst.toFixed(3),
    "miss", miss.toFixed(2), "clear", clearance.toFixed(3), clearance < 0.23 ? tight?.join(",") : "", ok ? "" : JSON.stringify({ at: p.toArray(), x, z, next: game["autoPath"]?.[0], path }));
  return ok;
}

function routes() {
  const ids = [...town.doors.map(d => d.loc), ...Object.keys(DROPOFF), "gruta", "old-stone-ring", "lighthouse"];
  const failures: string[] = [];
  for (const start of starts) for (const id of ids) {
    if (!walk(start, id)) failures.push(start.join(",") + " to " + id);
  }
  console.log(starts.length * ids.length, "walks,", failures.length, "failed");
  if (failures.length) process.exitCode = 1;
}


// Walk with W held. Measure the rendered foot height and displacement over and above
// player velocity, not the normal 7.3 cm/frame walk. Check both ways from rest.
function crossing(name: string, start: Pair, end: Pair, door?: string) {
  const { game, p, arrived } = walker(start);
  const x = end[0] - p.x, z = end[1] - p.z, d = Math.hypot(x, z), dir = Math.atan2(x, z);
  game["rig"].yaw = game["heading"] = dir;
  game["keys"].add("w");
  let y = feet.stand(1 / 60, p.x, p.z, dir, true).y;
  let progress = 0, rise = 0, push = 0, where = "";
  for (let frame = 1; frame <= 60 * (2 + d) && progress < d - 0.05 && !arrived.length; frame++) {
    const a = p.x, b = p.z;
    game["t"] = frame / 60;
    game["updatePlayer"](1 / 60, false);
    const h = feet.stand(1 / 60, p.x, p.z, dir, false).y;
    // Distance from the segment allowed by the input, so a sideways shove also counts.
    const v = game["vel"], dx = p.x - a, dz = p.z - b;
    const dt = Math.max(0, Math.min(1 / 60, (v.x * dx + v.z * dz) / (v.lengthSq() || 1)));
    const dy = Math.abs(h - y), extra = Math.hypot(dx - v.x * dt, dz - v.z * dt);
    if (Math.max(dy, extra) > Math.max(rise, push)) where = [a, b, y, p.x, p.z, h].map(v => v.toFixed(3)).join(",");
    rise = Math.max(rise, dy);
    push = Math.max(push, extra);
    progress = ((p.x - start[0]) * x + (p.z - start[1]) * z) / d;
    y = h;
  }
  const ok = (door ? arrived[0] === door : progress >= d - 0.05) && Math.max(push, rise) <= 0.05;
  console.log(ok ? "seam" : "CHECK", name, "dy", rise.toFixed(4), "extra", push.toFixed(4),
    "to", p.x.toFixed(2), p.z.toFixed(2), ok ? "" : where);
  if (!ok) process.exitCode = 1;
}

function seams() {
  const both = (name: string, a: Pair, b: Pair) => {
    crossing(name + "+", a, b);
    crossing(name + "-", b, a);
  };
  // The surf sign occupies the far side of the northern end of the gap. Cross the seam to its near side.
  for (const z of [-55, -63]) both("west" + z, [-111, z], [-108, z]);
  for (let z = -61.5; z <= -56.5; z += 0.5) {
    both("west" + z, [-111, z], [-109.2, z]);
    if (z >= -61 && z <= -57) both("gap" + z, [-114, z], [z <= -60 ? -109.2 : -108, z]);
  }
  for (const x of [-90, -70, -50, -12, 0, 20, 40, 60, 80, 100, 120]) both("beach" + x, [x, -71], [x, -80]);
  // Check the wading handoff every metre on open sand. The pier has its own deck,
  // and a probe started inside a hull measures ejection, not walking. Report those
  // lanes separately using the game's own collision with all anchored boats.
  for (let x = -105; x <= 125; x++) {
    if (x > -42 && x < -18) continue;
    const occupied = [0.7, 0, -0.7].some(offset => {
      const z = SHORE.limit + offset, p = new Vector3(x, floorY(x, z), z);
      rides.resolvePlayer(p, 0.38, false);
      return Math.hypot(p.x - x, p.z - z) > 1e-5;
    });
    if (occupied) { console.log("occupied by boat", x); continue; }
    both("wade" + x, [x, SHORE.limit + 0.7], [x, SHORE.limit - 0.7]);
  }
  both("museum-forecourt", [-26, -15.3], [-26, -13.8]);
  both("pier", [-30, -64], [-30, -71.8]);
  const mid = (JETTY[1] + JETTY[3]) / 2;
  both("jetty", [JETTY[0] + 1, mid], [JETTY[2] + 1, mid]);
  for (const door of town.doors) {
    const { loc, x, z, rot, outX, outZ } = door;
    crossing("in-" + loc, [outX, outZ], [x, z], loc);
    const X = outX + Math.sin(rot), Z = outZ + Math.cos(rot);
    const out: Pair = loc === "airport" ? [AIRPORT_EXIT.x, AIRPORT_EXIT.z] : town.walkableAt(X, Z) ? [X, Z] : [outX, outZ];
    crossing("out-" + loc, [x + 0.9 * Math.sin(rot), z + 0.9 * Math.cos(rot)], out);
    crossing("away-" + loc, out, [out[0] + Math.sin(rot), out[1] + Math.cos(rot)]);
  }
  for (const d of Object.values(COVE_DOORS)) {
    crossing("in-" + d.id, [d.out.x, d.out.z], [d.x, d.z], d.id);
    crossing("out-" + d.id, [d.x + 1.7 * d.dx, d.z + 1.7 * d.dz], [d.out.x, d.out.z]);
  }
}

prepare();
if (!process.argv.includes("--routes")) seams();
if (!process.argv.includes("--seams")) routes();
