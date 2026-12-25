// Look for one-way drops. Walk each connected floor, join them by jumps and falls, then traverse those links both ways.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/flood.ts [town|rooms]   (also en)
import { Vector3 } from "three";
import { EDITION } from "../../src/edition";
import { AIRPORT_EXIT } from "../../src/game/world/layout";
import { townWays } from "../../src/game/real/town/solid";
import { standing } from "../../src/game/real/life/wheel-ways";
import { SIZES } from "../../src/game/real/taxi";
import { HIGHEST } from "../../src/game/real/climb";
import { STEP, WIDE } from "../../src/game/real/play";
import { rooms } from "./walk_rooms";

const only = process.argv[2], wall = 9999;
console.log(EDITION.town);
function flood(id: string, w: number, h: number, x0: number, z0: number, c: number, start: { x: number; z: number },
    sample: (x: number, z: number, i: number, floor: Int16Array, over: Int16Array) => void) {
  // Heights in cm. 'over' is how high the feet must go to pass this cell, even where one cannot land.
  const town = id === "town", n = w * h, floor = new Int16Array(n).fill(wall), over = floor.slice(), part = new Int32Array(n);
  const x = (i: number) => x0 + (i % w + 0.5) * c, z = (i: number) => z0 + (Math.floor(i / w) + 0.5) * c;
  const pos = (i: number) => [x(i).toFixed(2), z(i).toFixed(2), floor[i] / 100].join(",");
  let root = -1, near = Infinity;
  for (let i = 0; i < n; i++) {
    sample(x(i), z(i), i, floor, over);
    if (floor[i] === wall) continue;
    const d = (x(i) - start.x) ** 2 + (z(i) - start.z) ** 2;
    if (d < near) { near = d; root = i; }
  }
  if (root < 0 || near > 0.16) throw Error(id + " blocked spawn " + pos(root));
  const size = [0], first = [0], stack: number[] = [], edges: number[] = [];
  const dirs = [-1, 1, -w, w, w + 1, w - 1, -w + 1, -w - 1];
  for (let i = 0; i < n; i++) if (!part[i] && floor[i] !== wall) {
    const k = size.length; first.push(i); size.push(0); part[i] = k; stack.push(i);
    while (stack.length) {
      const a = stack.pop()!, y = floor[a]; size[k]++; let edge = false;
      for (const d of dirs) {
        const b = a + d; if (b < 0 || b >= n || Math.abs(b % w - a % w) > 1 || part[b] === k) continue;
        if (Math.abs(floor[b] - y) > (town ? 30 : 7)) { if (over[b] !== wall) edge = true; continue; }
        if (!part[b]) { part[b] = k; stack.push(b); }
      }
      if (edge) edges.push(a);
    }
  }
  const ways = size.map(() => new Set<number>()), back = size.map(() => new Set<number>());
  // Generous range, no flips. Indoors LifeHop uses plain ground, so no assisted climb.
  const gain = town ? Math.round(HIGHEST * 100) : 62;
  for (const i of edges) for (const d of dirs) {
    const a = part[i], y = floor[i], step = c * (Math.abs(d) === 1 || Math.abs(d) === w ? 1 : Math.SQRT2);
    let high = y;
    for (let k = 1; k * step <= (town ? 5.3 : 3.2); k++) {
      const j = i + k * d; if (j < 0 || j >= n || Math.abs(j % w - i % w) > k) break;
      high = Math.max(high, over[j]); if (high > y + gain) break;
      const b = part[j]; if (!b || b === a || (high > y + 62 && high > floor[j] + 7)) continue;
      ways[a].add(b); back[b].add(a);
    }
  }
  function visit(next: Set<number>[]) {
    const reached = new Set([part[root]]);
    for (const a of reached) for (const b of next[a]) reached.add(b);
    return reached;
  }
  const out = visit(ways), home = visit(back), traps = [...out].filter((i) => !home.has(i));
  console.log(id, size[part[root]], "on foot,", [...out].reduce((s, i) => s + size[i], 0) - size[part[root]], "by jump,", traps.length, "one-way");
  for (const k of traps) console.log("  check", pos(first[k]), size[k], "cells from", [...back[k]].map((i) => pos(first[i])).slice(0, 3));
  if (traps.length) process.exitCode = 1;
  return { floor, part, out, x, z };
}

if (only !== "rooms") {
  const W = townWays(), m = W.m, cars = standing().map((p) => ({ ...p, ...SIZES[p.model], u: Math.cos(p.rot), v: Math.sin(p.rot) }));
  const rows = Array.from({ length: 200 }, (_, j) => cars.filter((p) => Math.abs(p.z - (j - 90)) < 7));
  flood("town", m.w * 2, m.h * 2, m.x0, m.z0, 0.1, AIRPORT_EXIT, (x, z, i, floor, over) => {
    const y = W.floor(x, z); if (y === null) return;
    for (const p of rows[Math.floor(z) + 90]) {
      const a = x - p.x, b = z - p.z;
      if (Math.abs(a * p.u - b * p.v) < p.A + WIDE - 0.05 && Math.abs(a * p.v + b * p.u) < p.B + WIDE - 0.02) return;
    }
    const h = Math.round(y * 100);
    if (W.room(x, z, y, STEP) >= WIDE - 0.002) floor[i] = over[i] = h;
    else if (W.room(x, z, y + HIGHEST, 0.12) >= WIDE - 0.03) over[i] = h;
  });
}
if (only !== "town") for await (const { id, plan: P, col, ledges: L } of rooms()) {
  const v = new Vector3(), r = 0.38;
  flood(id, P.w * 20, P.d * 20, -P.w / 2, -P.d / 2, 0.05, P.spawn, (x, z, i, floor, over) => {
    v.set(x, 0, z); col.resolve(v, r, true); if (Math.abs(v.x - x) + Math.abs(v.z - z) > 1e-5) return;
    const y = L.support(x, z, 2.6, true);
    for (const h of [y, y + 0.62, y + 1.24]) {
      v.set(x, 0, z); L.resolve(v, r, h, false); if (Math.abs(v.x - x) + Math.abs(v.z - z) > 1e-5) continue;
      over[i] = Math.round(100 * h); if (h === y) floor[i] = over[i]; break;
    }
  });
}
