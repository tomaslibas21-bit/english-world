// Time the market's front row and compare the actual phone meshes on a plate (an overhead projection with depth shading).
// VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/fruit_times.mjs OUT.png
import { createHash } from "node:crypto";
import sharp from "sharp";
import { RoomSet } from "../../src/game/real/rooms/set.ts";
import { harvest } from "../../src/game/real/rooms/cosecha.ts";

const R = new RoomSet({ id: "market" }, 22, 16), work = [], times = [];
function step(f) {
  const t = performance.now(), result = f();
  times.push(performance.now() - t);
  return result;
}
function finish(f) {
  const it = step(f);
  if (!it?.next) return it;
  for (;;) { const r = step(() => it.next()); if (r.done) return r.value; }
}
for (const [i, name] of ["avocado", "tomato", "lime", "onion", "potato", "mango"].entries())
  work.push(finish(() => harvest(R, name, -4.76 + 0.8 * i, 1.065, 2.02)));
console.log("build", times.length, "steps, ms", Math.round(times.reduce((a, b) => a + b)), "max", Math.round(Math.max(...times)));
R.k.pack(1536);
times.length = 0;
for (const f of work) finish(() => f(true));
console.log("detail", times.length, "steps, ms", Math.round(times.reduce((a, b) => a + b)), "max", Math.round(Math.max(...times)));
console.log(R.k.pieces.length, createHash("sha256").update(JSON.stringify(R.k.pieces)).digest("hex"));
if (process.argv[2]) {
  const width = 864, height = 346, data = Buffer.alloc(width * height);
  for (const { pos, idx } of R.k.pieces) {
    const points = [];
    for (let i = 0; i < pos.length; i += 3) {
      const row = +(pos[i] > -2.76);
      points.push([(pos[i] + 5.16 - row * 2.4) * 360, (pos[i + 2] - 1.78 + 0.48 * row) * 360, (pos[i + 1] - 0.87) * 520]);
    }
    for (let i = 0; i < idx.length; i += 3) {
      const [x, y, z] = points[idx[i]], [a, b, c] = points[idx[i+1]], [d, e, f] = points[idx[i+2]];
      const det = (a-x)*(e-y) - (b-y)*(d-x);
      if (!det) continue;
      for (let v = Math.max(0, Math.ceil(Math.min(y,b,e))); v <= Math.min(height - 1, Math.max(y,b,e)); v++)
        for (let u = Math.max(0, Math.ceil(Math.min(x,a,d))); u <= Math.min(width - 1, Math.max(x,a,d)); u++) {
          const s = ((u-x)*(e-y) - (v-y)*(d-x)) / det, t = ((v-y)*(a-x) - (u-x)*(b-y)) / det;
          if (s >= 0 && t >= 0 && s+t <= 1) data[v*width+u] = Math.min(255, Math.max(data[v*width+u], z + s*(c-z) + t*(f-z)));
        }
    }
  }
  await sharp(data, {raw: {width,height,channels:1}}).png().toFile(process.argv[2]);
}
