// Take the game's loudspeaker truck through one lap. Check the look's pickup against trees, cars and the four traffic lanes.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/truck.ts
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { PerifoneoTruck, perifoneoRoute } from "../../src/game/ads/truck";
import { DROPOFF, TRAFFIC_LANES, TRAFFIC_PLACEMENTS } from "../../src/game/world/layout";
import { Passing } from "../../src/game/real/drive/passing";
import { ground } from "../../src/game/real/drive/stance";
import { Truck } from "../../src/game/real/drive/truck";
import { parkedCars } from "../../src/game/real/drive/fleet";
import { trunks } from "../../src/game/real/green/trunks";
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
const oak = parked.find(c => c.x === -42 && c.model === "hatchback")!;
const drop = gap(oak, { ...DROPOFF["sophies-house"], h: 0, hl: 0, hw: 0 });
console.log("Ximena’s drop-off", drop.toFixed(3));
if (drop < 0.3) throw Error("not enough room to step out of the taxi");
for (const axle of [-1.2, 1.2]) for (const side of [-0.716, 0.716])
  if (Math.abs(ground(oak.x + axle, oak.z + side) - oak.y!) > 0.01) throw Error("wheel off the kerb");

const posts = [...trunks(), ...LAMPS.map(([x, z]) => [x, z, 0.35])].map(([x, z, r]) => ({ x, z, h: 0, hl: r, hw: r }));
const moving = TRAFFIC_PLACEMENTS.map(({ model, kind }, i) => {
  const lane = TRAFFIC_LANES[i % TRAFFIC_LANES.length];
  return { ...size(model ?? kind), x: 0, z: lane.z, h: lane.dir * Math.PI / 2, dir: lane.dir };
});
const source = new PerifoneoTruck(), pickup = size("pickup"), nearest = new Map<string, number>();
const check = (name: string, a: Box, b: Box) => nearest.set(name, Math.min(nearest.get(name) ?? Infinity, gap(a, b)));
source.start(0);
const round: Box[] = [];
const truck = new Truck();
let t = 0, distance = 0;
for (; source.update(t, true); t += 1 / 100) {
  const { x, z } = source.mesh.position, h = source.mesh.rotation.y, a = { x, z, h, ...pickup };
  truck.step(0.01, { x, z, h, calling: false });
  if (truck.pose?.x !== x || truck.pose.z !== z || truck.pose.h !== h || truck.fade <= 0) throw Error("lost the truck");
  distance += truck.speed * 0.01;
  for (const b of parked) if (Math.hypot(b.x - x, b.z - z) < 10) check(b.model + " " + b.x + "," + b.z, a, b);
  for (const b of posts) if (Math.hypot(b.x - x, b.z - z) < 8) check("tree or post", a, b);
  if (Math.round(t * 100) % 5 === 0) round.push(a);
}
source.dispose();
if (Math.abs(distance - perifoneoRoute().getLength()) > 0.06 || truck.fade !== 1) throw Error("wheel travel");
truck.step(0.1, null);
if (!(truck.fade > 0 && truck.fade < 1)) throw Error("vanished in one step");
for (let i = 0; i < 10; i++) truck.step(0.05, null);
if (truck.pose) throw Error("stayed after the end");
// A room interrupts both the call and the street view. Do not spend the fade on returning to the street.
for (let i = 0; i < 20; i++) truck.step(0.05, { ...round[i], calling: false }, 60 + i * 0.05);
truck.step(1 / 60, null, 71);
if (truck.pose || truck.fade) throw Error("came back after a visit indoors");
console.log(perifoneoRoute().getLength().toFixed(2), "m in", t.toFixed(2), "s");
for (const [k, d] of nearest) {
  console.log(k, d.toFixed(3));
  if (d < 0.1) throw Error("not enough room by " + k);
}

// Begin on Center with someone waiting in the junction. There is time for them to drive on, without reversing.
const waiting = new Passing(-1.4, -6.5, 0);
waiting.step(0.05, { x: 2.1, z: 5.4, h: Math.PI, calling: false }, -1.4, -6.5, 1, 0, 2.25);
if (waiting.x < -1.4 || waiting.x > -0.8) throw Error("jumped at the start of the round");

// Slide the start of each lane's journey past a whole lap, including a stationary vehicle.
for (const b of moving) {
  if (b.z < -20) continue;
  let min = Infinity, raw = Infinity, max = 0, back = 0, where = "";
  for (const speed of [0, 5, 9.5]) for (let start = -90; start <= 20 + 48 * speed; start += 2) {
    const x0 = b.dir > 0 ? 20 - start - 90 : start;
    const pass = new Passing(x0, b.z, speed);
    for (let i = 0; i < round.length; i++) {
      const a = round[i], x = x0 + b.dir * speed * i / 20, last = pass.x;
      pass.step(0.05, { ...a, calling: false }, x, b.z, b.dir, speed, b.hl);
      if (i > 0) { max = Math.max(max, pass.v); back = Math.min(back, (pass.x - last) * b.dir); }
      if (Math.abs(a.z - b.z) > 6 || (Math.abs(a.x - x) > 10 && Math.abs(a.x - pass.x) > 10)) continue;
      raw = Math.min(raw, gap(a, { ...b, x }));
      const d = gap(a, { ...b, x: pass.x, z: pass.z });
      if (d < min) { min = d; where = JSON.stringify([i, x, pass.x, pass.z, a.x, a.z, a.h]); }
    }
  }
  console.log("lane", b.z, raw.toFixed(2), "to", min.toFixed(3), "peak", max.toFixed(2), "back", back.toFixed(3), where);
  if (min < 0.08 || max > 18 || back < -0.02) process.exitCode = 1;
}
