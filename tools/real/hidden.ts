// Check which squares, people and plants are hidden by houses while the camera moves. Also time the same queries.
// npx tsx tools/real/hidden.ts [previous squares module, relative to this file, for comparison]
import * as THREE from "three";
import { bodies } from "../../src/game/real/town/plan";
import * as current from "../../src/game/real/squares";
const old: typeof current | null = process.argv[2] ? await import(process.argv[2]) : null;
const houses = bodies(), eye = new THREE.Vector3();
const boxes = new Float32Array(512 * 6);
let seed = 41;
const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
for (let b = 0; b < boxes.length; b += 6) {
  const x = rand() * 260 - 110, y = rand() * 8, z = rand() * 145 - 75, r = b % 12 ? 0.9 : 6;
  boxes.set([x-r, y-1, z-r, x+r, y+1, z+r], b);
}
const seen = new Uint8Array(512 * 300);
function run(q: typeof current, check: boolean) {
  q.standing(houses); let n = 0, hidden = 0;
  const start = performance.now();
  for (let i = 0; i < 300; i++) {
    if (i < 130) eye.set(130 - i, 1.8, -8);
    else if (i < 260) eye.set(i - 190, 2, -55);
    else eye.set(houses[(i % 20) * 6], i - 260, houses[(i % 20) * 6 + 2]);
    for (let b = 0; b < boxes.length; b += 6) {
      const v = Number(q.behind(eye, boxes, b));
      if (check && v !== seen[n]) throw Error("changed at " + n);
      seen[n++] = v; hidden += v;
    }
  }
  console.log(q === current ? "current" : "old", n, hidden, (performance.now() - start).toFixed(1), "ms");
}
for (let i = 0; i < 5; i++) { if (old) run(old, false); run(current, i > 0 || !!old); }
