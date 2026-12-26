// One numerical hour of the actual street movement, collisions, camera and house tests at 60 Hz. No GPU or animated actors.
// VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/walk_profile.mjs [--view] [--pc] [--seconds=3600]
import { Session } from "node:inspector/promises";
import { PerspectiveCamera } from "three";
import { PLACES } from "./town_shots.mjs";
import { Follow, Walk } from "../../src/game/real/play.ts";
import { townGround } from "../../src/game/real/town/solid.ts";
import { bodies } from "../../src/game/real/town/plan.ts";
import { standing, hidden } from "../../src/game/real/squares.ts";
import { View } from "../../src/game/real/view.ts";
let view = null;
if (process.argv.includes("--view")) {
  console.log("Building the camera collision mesh");
  try { view = new View(Object.values((await import("../../src/game/real/town/build.ts")).buildTown())); }
  catch (e) { console.error("No camera mesh, using the street height field", e); }
}
const follow = new Follow(), crowd = [], cars = [], ground = townGround(() => cars, () => crowd, () => view);
const me = new Walk(ground, follow), cam = new PerspectiveCamera(), walls = bodies(), places = Object.values(PLACES);
const aspect = process.argv.includes("--pc") ? 16 / 9 : 430 / 932;
const frames = 60 * +(process.argv.find(a => a.startsWith("--seconds="))?.slice(10) ?? 3600);
standing(walls);
let metres = 0, gone = 0;
function walk() {
  for (let frame = 0; frame < frames; frame++) {
    if (frame && frame % 43200 === 0) console.log(frame, "steps");
    // Six-second legs in the directions of the standard street views.
    if (frame % 360 === 0) {
      const [a, b] = places[frame / 360 % places.length];
      me.put(a[0], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]));
      follow.snap();
    }
    const x = me.at.x, z = me.at.z;
    me.step(1/60, 0, 1, false);
    metres += Math.hypot(me.at.x - x, me.at.z - z);
    follow.update(1/60, cam, me.at, 1.72, me.heading, me.speed, aspect, ground.free, 0, ground.aside);
    cam.updateMatrixWorld(true);
    for (let i = 0; i < walls.length; i += 6)
      if (hidden(cam.position, walls[i] - 0.5, 1, walls[i+2] - 0.5, 0.5, 1)) gone++;
  }
}
console.log("Start", frames, "frames", view?.size ?? 0, "wall triangles");
const session = new Session();
session.connect();
await session.post("Profiler.enable");
await session.post("Profiler.setSamplingInterval", { interval: 2000 });
await session.post("HeapProfiler.startSampling", { samplingInterval: 131072, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
await session.post("Profiler.start");
const start = performance.now();
walk();
const ms = performance.now() - start;
const {profile: cpu} = await session.post("Profiler.stop"), {profile: heap} = await session.post("HeapProfiler.stopSampling");
session.disconnect();
console.log(frames, "frames", Math.round(metres), "m", gone, "hidden", Math.round(ms), "ms", "walls", !!view);
const time = new Map(), allocated = new Map(), nodes = new Map(cpu.nodes.map(n => [n.id, n.callFrame]));
function add(map, f, amount) {
  const name = (f.functionName || "anonymous") + " " + f.url.split("/").pop().split("?")[0] + ":" + (f.lineNumber + 1);
  map.set(name, (map.get(name) || 0) + amount);
}
cpu.samples.forEach((v, i) => add(time, nodes.get(v), cpu.timeDeltas[i] / 1000));
function collect(node) { if (node.selfSize) add(allocated, node.callFrame, node.selfSize); node.children.forEach(collect); }
collect(heap.head);
for (const [map, unit] of [[time, "ms"], [allocated, "bytes"]]) {
  const total = [...map.values()].reduce((a,b) => a+b, 0);
  console.log(unit, Math.round(total));
  for (const [f, amount] of [...map].sort((a,b) => b[1]-a[1]).slice(0, 22)) console.log(f, (100*amount/total).toFixed(2), (amount/frames).toFixed(3));
}
