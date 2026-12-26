// Sweep the traffic hulls past one another around each turn, independent of their arrival times.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/bend_boxes.ts
import { streetPose } from "../../src/game/real/drive/traffic";
import { THROUGH_LANES as lanes } from "../../src/game/world/trafficRoad";
import { TRAFFIC_PLACEMENTS } from "../../src/game/world/layout";
import { SIZES } from "../../src/game/real/taxi";
const body = (i: number, x: number) => {
  const car = TRAFFIC_PLACEMENTS[i], lane = lanes[i % lanes.length], p = streetPose({ kind:car.kind, route:lane }, x), size = SIZES[car.model ?? car.kind] ?? SIZES.sedan;
  return { x, z:p.z, c:Math.cos(p.heading), s:Math.sin(p.heading), l:size.A, w:size.B };
};
for (const X of [-112, 95]) for (const [i,j] of [[0,1],[0,7],[6,1],[6,7],[4,5]]) {
  const positions = (n: number) => Array.from({length: X < 0 ? 240 : 480}, (_, k) => body(n,X+k/10));
  const A = positions(i), B = positions(j);
  let min = Infinity, at: number[] = [];
  for (const a of A) for (const b of B) {
    const x = b.x-a.x, z = b.z-a.z, c = Math.abs(a.c*b.c+a.s*b.s), s = Math.abs(a.s*b.c-a.c*b.s);
    const gap = Math.max(Math.abs(x*a.s+z*a.c) - a.l - b.l*c - b.w*s, Math.abs(x*a.c-z*a.s) - a.w - b.w*c - b.l*s,
      Math.abs(x*b.s+z*b.c) - b.l - a.l*c - a.w*s, Math.abs(x*b.c-z*b.s) - b.w - a.w*c - a.l*s);
    if (gap < min) { min = gap; at = [a.x,a.z,b.x,b.z]; }
  }
  console.log(i, j, min.toFixed(3), at.map(q => q.toFixed(2)));
  if (min < 0) process.exitCode = 1;
}
