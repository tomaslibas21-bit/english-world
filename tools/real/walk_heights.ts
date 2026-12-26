// Compare street support with vertical intersections of the original triangles, every 2.5 cm.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/walk_heights.ts
import { shapes } from "./walkmap";
import { townWays } from "../../src/game/real/town/solid";
import { RAMPS } from "../../src/game/real/town/lists";

const W = townWays(), { tri: t, soft } = shapes();
const bins = new Map<number, number[]>(), key = (x: number, z: number) => Math.floor(x) * 1000 + Math.floor(z);
for (let i = 0; i < t.length; i += 9) {
  if (soft[i / 9] || Math.min(t[i + 1], t[i + 4], t[i + 7]) > 1.6) continue;
  const lo = (a: number) => Math.floor(Math.min(t[a], t[a + 3], t[a + 6])), hi = (a: number) => Math.max(t[a], t[a + 3], t[a + 6]);
  for (let x = lo(i); x <= hi(i); x++) for (let z = lo(i + 2); z <= hi(i + 2); z++) {
    const k = key(x, z);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k)!.push(i);
  }
}

// On these lines the highest solid surface under 1.6 m is the one the feet should touch.
function height(x: number, z: number) {
  let y = -Infinity;
  for (const i of bins.get(key(x, z)) ?? []) {
    const ax = t[i + 3] - t[i], az = t[i + 5] - t[i + 2], bx = t[i + 6] - t[i], bz = t[i + 8] - t[i + 2];
    const dx = x - t[i], dz = z - t[i + 2], det = ax * bz - az * bx;
    if (Math.abs(det) < 1e-6) continue;
    const a = (dx * bz - dz * bx) / det, b = (dz * ax - dx * az) / det;
    if (a < 0 || b < 0 || a + b > 1) continue;
    const h = t[i + 1] + a * (t[i + 4] - t[i + 1]) + b * (t[i + 7] - t[i + 1]);
    if (h < 1.6) y = Math.max(h, y);
  }
  return y;
}

function line(name: string, x: number, z: number, X: number, Z: number) {
  let n = 0, off = 0, far = 0, worst = 0, where = "";
  const len = Math.hypot(X - x, Z - z);
  for (let d = 0.0123; d < len; d += 0.025) {
    const a = x + (X - x) * d / len, b = z + (Z - z) * d / len, f = W.floor(a, b);
    if (f === null || W.room(a, b, f, 0.3) < 0.26) continue;
    const h = height(a, b), e = Math.abs(f - h);
    n++;
    if (e <= 0.03) continue;
    off++;
    if (e > worst) { worst = e; where = [a, b, f, h].map(q => q.toFixed(3)).join(", "); }
    if ([height(a - 0.03, b), height(a + 0.03, b), height(a, b - 0.03), height(a, b + 0.03)].every(q => Math.abs(q - f) > 0.03)) far++;
  }
  console.log(name, n, "samples", off, "over 3 cm,", far, "away from an edge", where);
}
line("bandstand", 30, -23.6, 30, -32);
line("bank", 13, -2.2, 13, 0.4);
line("museum", -26, -16.4, -26, -18.6);
line("church", 44.2, -40.6, 46.7, -40.9);
line("hotel", -87, -15.6, -87, -19.8);
line("pier", -30, -63, -30, -83);
for (const x of [60, -12]) line("beach", x, -64, x, -80);
line("kerb", 0, -8, 0, 1);
line("gravel", 126, 51, 126, 56.5);
line("west", -102, -8, -109.4, -8);
for (const { x, z, a, b } of RAMPS) line("ramp", x, z, x + (a[0] + b[0]) * 2, z + (a[1] + b[1]) * 2);
