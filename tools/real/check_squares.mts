// One hour of 60 Hz sight lines past Puerto Colibrí's houses. Compare the blocked bits with and without a change to squares.ts.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_squares.mts [number of seconds] [map.png]
import { createHash } from "node:crypto";
import { Vector3 } from "three";
import { bodies } from "../../src/game/real/town/plan";
import { behind, standing } from "../../src/game/real/squares";

const walls = bodies(), frames = +(process.argv[2] ?? 3600) * 60, hits = new Uint8Array(frames * walls.length / 6);
standing(walls);
const eye = new Vector3(), box = new Float32Array(6);
let n = 0, hidden = 0, candidates = 0;
const start = performance.now();
for (let frame = 0; frame < frames; frame++) {
  // At two metres a second along both pavements, turning round the blocks.
  const d = frame / 30 % 520;
  eye.set(Math.min(120, Math.max(-100, d <= 260 ? d - 100 : 380 - d)), 1.8, -4 + Math.max(0, Math.min(40, d - 220, 520 - d)));
  for (let i = 0; i < walls.length; i += 6) {
    const x = walls[i] - 1, z = walls[i + 2] - 1;
    box.set([x, 0, z, x + 1, 2, z + 1]);
    const yes = behind(eye, box);
    hits[n++] = +yes; hidden += +yes;
    const j = (i + frame * 6) % walls.length;
    if (Math.max(eye.x, x + 0.5) >= walls[j] && Math.min(eye.x, x + 0.5) <= walls[j + 3] &&
        Math.max(eye.z, z + 0.5) >= walls[j + 2] && Math.min(eye.z, z + 0.5) <= walls[j + 5]) candidates++;
  }
}
console.log(frames, "frames", n, "boxes", hidden, "hidden", (100 * candidates / Math.max(1, n)).toFixed(1), "% of sampled pairs overlap in plan",
  Math.round(performance.now() - start), "ms", createHash("sha256").update(hits).digest("hex"));

// Optional plan of what a walker on the avenue can see, testing half-metre boxes at quarter-metre intervals.
if (process.argv[3]) {
  const width = 640, height = 400, map = Buffer.alloc(width * height);
  eye.set(4, 1.8, -8);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const x = i / 4 - 76, z = j / 4 - 58;
    box.set([x, 0, z, x + 0.5, 2, z + 0.5]);
    map[j * width + i] = behind(eye, box) ? 48 : 240;
    for (let w = 0; w < walls.length; w += 6)
      if (x > walls[w] && z > walls[w + 2] && x < walls[w + 3] && z < walls[w + 5]) map[j * width + i] = 128;
  }
  await (await import("sharp")).default(map, { raw: { width, height, channels: 1 } }).png().toFile(process.argv[3]);
}
