// Floor heights, clearances and push directions in Puerto Colibrí. Compare hashes and projected plans before and after a change to Ways.
// VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_ways.mjs /tmp/ways.png
import { createHash } from "node:crypto";
import { Session } from "node:inspector/promises";
import sharp from "sharp";
import { townWays } from "../../src/game/real/town/solid.ts";

const ways = townWays(), m = ways.m, width = 400, height = 300;
const vector = { x: 0, z: 0 }, a = new Float64Array(4 * width * height), pixels = Buffer.alloc(a.length / 4);
function plan() {
  let i = 0;
  for (let j = 0; j < height; j++) for (let k = 0; k < width; k++, i++) {
    // Include the outer border, irregular fine cells and the step limit.
    const x = m.x0 - 1 + (k + 0.41) * (m.w * 0.2 + 2) / width;
    const z = m.z0 - 1 + (j + 0.37) * (m.h * 0.2 + 2) / height;
    const y = ways.floor(x, z), d = ways.room(x, z, y ?? 0, i % 2 ? 0.3 : 0.22, vector);
    a[i*4] = y ?? -999; a[i*4+1] = d; a[i*4+2] = vector.x; a[i*4+3] = vector.z;
    pixels[i] = y === null ? 0 : Math.min(255, 40 + Math.round(400 * d));
  }
}
plan();
const s = new Session();
s.connect();
await s.post("HeapProfiler.startSampling", { samplingInterval: 32768, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
const start = performance.now();
plan();
const dt = performance.now() - start;
const { profile } = await s.post("HeapProfiler.stopSampling");
s.disconnect();
const bytes = {};
function collect({ selfSize, callFrame: f, children }) {
  if (f.url.includes("ways.ts") && selfSize) bytes[f.functionName] = (bytes[f.functionName] ?? 0) + selfSize;
  children.forEach(collect);
}
collect(profile.head);
console.log(width * height, "points", Math.round(dt), "ms", bytes, createHash("sha256").update(new Uint8Array(a.buffer)).digest("hex"));
if (process.argv[2]) await sharp(pixels, { raw: {width, height, channels: 1} }).png().toFile(process.argv[2]);
