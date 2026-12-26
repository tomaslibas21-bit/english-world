// Take the game's loudspeaker truck through one lap. Check the look's pickup against trees, cars and the four traffic lanes.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/truck.ts
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { PerifoneoTruck, perifoneoRoute } from "../../src/game/ads/truck";
import { TRAFFIC_LANES, TRAFFIC_PLACEMENTS } from "../../src/game/world/layout";
import { Truck } from "../../src/game/real/drive/truck";
import { parkedCars } from "../../src/game/real/drive/fleet";
import { PALMS, TREES } from "../../src/game/real/green/where";
import { LAMPS } from "../../src/game/real/town/plan";

function size(model: string) {
  const b = gunzipSync(readFileSync("public/real/cars/" + model + ".bin"));
  const [hl, hw] = JSON.parse(b.toString("utf8", 4, 4 + b.readUInt32LE())).info.size;
  return { hl: Number(hl), hw: Number(hw) };
}
type Box = { x: number; z: number; h: number; hl: number; hw: number };
function gap(a: Box, b: Box) {
  const dx = a.x - b.x, dz = a.z - b.z;
  const along = (h: number) => Math.abs(dx * Math.sin(h) + dz * Math.cos(h));
  const half = (o: Box, h: number) => Math.abs(o.hl * Math.cos(o.h - h)) + Math.abs(o.hw * Math.sin(o.h - h));
  return Math.max(...[a.h, b.h, a.h + Math.PI / 2, b.h + Math.PI / 2].map(h => along(h) - half(a, h) - half(b, h)));
}
const parked = parkedCars().map(c => ({ ...c, ...size(c.model), h: c.rot + Math.PI / 2 }));
const trunks = [...PALMS, ...TREES, ...LAMPS].map(([x, z]) => ({ x, z, h: 0, hl: 0.35, hw: 0.35 }));
const moving = TRAFFIC_PLACEMENTS.map(({ model, kind }, i) => {
  const lane = TRAFFIC_LANES[i % TRAFFIC_LANES.length];
  return { ...size(model ?? kind), x: 0, z: lane.z, h: lane.dir * Math.PI / 2 };
});
const source = new PerifoneoTruck(), pickup = size("pickup"), nearest = new Map<string, number>();
const check = (name: string, a: Box, b: Box) => nearest.set(name, Math.min(nearest.get(name) ?? Infinity, gap(a, b)));
source.start(0);
const truck = new Truck();
let t = 0, distance = 0;
for (; source.update(t, true); t += 1 / 100) {
  const { x, z } = source.mesh.position, h = source.mesh.rotation.y, a = { x, z, h, ...pickup };
  truck.step(0.01, { x, z, h, calling: false });
  if (truck.pose?.x !== x || truck.pose.z !== z || truck.pose.h !== h || truck.fade <= 0) throw Error("lost the truck");
  distance += truck.speed * 0.01;
  for (const b of parked) if (Math.hypot(b.x - x, b.z - z) < 10) check(b.model + " " + b.x + "," + b.z, a, b);
  for (const b of trunks) if (Math.hypot(b.x - x, b.z - z) < 8) check("tree or post", a, b);
  moving.forEach((b, i) => {
    if (Math.abs(b.z - z) > 5) return;
    b.x = x;
    check("lane " + i + " at " + b.z, a, b);
  });
}
source.dispose();
if (Math.abs(distance - perifoneoRoute().getLength()) > 0.06 || truck.fade !== 1) throw Error("wheel travel");
truck.step(0.1, null);
if (!(truck.fade > 0 && truck.fade < 1)) throw Error("vanished in one step");
for (let i = 0; i < 10; i++) truck.step(0.05, null);
if (truck.pose) throw Error("stayed after the end");
console.log(perifoneoRoute().getLength().toFixed(2), "m in", t.toFixed(2), "s");
for (const [k, d] of nearest) {
  console.log(k, d.toFixed(3));
  if (!k.startsWith("lane ") && d < 0.1) throw Error("not enough room by " + k);
}
