// What the learner can walk on in the town, what stops them, and what stands between them and the camera. The floor and the
// walls are the town's own shapes (ways.ts); cars and people move, so they are asked for each time.
import * as THREE from "three";
import type { Ground } from "../play";
import { SIZES } from "../taxi";
import type { View } from "../view";
import { groundY } from "./ground";
import { Ways } from "./ways";
import map from "./ways.json";

let ways: Ways | null = null;
/** The town's map (unpacked once). */
export const townWays = () => (ways ??= new Ways(map));
/** The same, bit by bit, before anybody asks for it (about.ts). */
export function* townMap(): Generator<void, void> { if (!ways) { const W = yield* Ways.made(map); ways ??= W; } }
type Car = { x: number; z: number; rot: number; model: string };
/** `cars`: what is parked and what drives by; `people`: whoever stands or walks about; `view`: what the camera must not go through. */
export function townGround(cars: () => Car[] = () => [], people: () => { x: number; z: number; r: number }[] = () => [], view: () => View | null = () => null): Ground {
  const W = townWays(), out = { x: 0, z: 0 }, low = new THREE.Vector3();
  /** out of the walls and off what stands higher than a step; false: there is no way out here */
  const walls = (p: THREE.Vector3, r: number, step: number, most: number) => {
    for (let i = 0; i < 4 && most > 1e-4; i++) { const d = W.room(p.x, p.z, p.y, step, out); if (d >= r - 0.002) return true; const g = Math.hypot(out.x, out.z); if (g < 0.15) return false; const s = Math.min(most, (r - d) / Math.max(0.6, g)) / g; p.x += out.x * s; p.z += out.z * s; most -= s * g; }
    return W.room(p.x, p.z, p.y, step) >= r - 0.03;
  };
  const round = (p: THREE.Vector3, cx: number, cz: number, q: number) => { const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d < q && d > 1e-4) { p.x = cx + (dx / d) * q; p.z = cz + (dz / d) * q; } };
  const things = (p: THREE.Vector3, r: number) => {
    for (const c of cars()) { const b = SIZES[c.model]; if (!b || Math.abs(p.x - c.x) > b.A + 2 || Math.abs(p.z - c.z) > b.A + 2 || p.y > b.roof) continue; const cs = Math.cos(c.rot), sn = Math.sin(c.rot), dx = p.x - c.x, dz = p.z - c.z, u = dx * cs - dz * sn, v = dx * sn + dz * cs, au = b.A + r - 0.05, av = b.B + r - 0.02; if (Math.abs(u) < au && Math.abs(v) < av) { let U = u, V = v; if (au - Math.abs(u) < av - Math.abs(v)) U = Math.sign(u) * au; else V = Math.sign(v) * av; p.x = c.x + U * cs + V * sn; p.z = c.z - U * sn + V * cs; } }
    for (const c of people()) if (Math.abs(p.x - c.x) < 1 && Math.abs(p.z - c.z) < 1) round(p, c.x, c.z, c.r + r);
  };
  /** goes on by (dx, dz) and slides along what is in the way: in short steps, so nobody gets through a rail however fast they run or however slow the device is */
  const go = (p: THREE.Vector3, dx: number, dz: number, r: number, step: number, most: number) => {
    // An open 20 cm cell can still have a missing 5 cm corner (e.g. at the edge of a heap).
    // If we step there, height() would put us on the street *inside* the heap.
    const supported = () => W.floor(p.x, p.z) !== null;
    const stride = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(stride / 0.06));
    for (let i = 0; i < n; i++) {
      const x = p.x, z = p.z, was = W.room(x, z, p.y, step); p.x += dx / n; p.z += dz / n;
      things(p, r);
      // A passer-by squeezing past a wall can push all the way to its far side.
      // Keep that correction within the step we actually check against the walls.
      let left = most / n;
      if (p.x !== x + dx / n || p.z !== z + dz / n) {
        const d = Math.hypot(p.x - x, p.z - z), limit = Math.min(0.05, (stride + most) / n);
        left -= Math.max(0, Math.min(d, limit) - stride / n);
        if (d > limit) { p.x = x + (p.x - x) * limit / d; p.z = z + (p.z - z) * limit / d; }
        if (W.floor(x, p.z) === null || W.floor(p.x, z) === null) { p.x = x; p.z = z; continue; }
      }
      if (walls(p, r, step, left) && supported()) continue; const now = W.room(p.x, p.z, p.y, step); if (now >= was - 1e-3 && now > 0.02 && supported()) continue;
      // (no way out that way: along x or along z alone, else they stay where they were)
      p.x = x + dx / n; p.z = z; if (W.room(p.x, p.z, p.y, step) >= Math.min(was, r) - 1e-3 && supported()) continue; p.x = x; p.z = z + dz / n; if (W.room(p.x, p.z, p.y, step) >= Math.min(was, r) - 1e-3 && supported()) continue; p.x = x; p.z = z;
    }
  };
  const G: Ground = {
    height(x, z, y = 0.3) { const f = W.floor(x, z); return f === null || f > y + 0.31 ? groundY(x, z) : f; },
    floor(x, z) { return W.floor(x, z); },
    resolve(p, r) {
      // The pavement map samples every 20 cm. Allow half the diagonal for a wheel
      // or post between samples. A point right inside a bench has no slope
      // to follow. Look for its nearest clear edge before pushing it out.
      const y = p.y, gap = r + 0.14;
      p.y = Math.max(y, 0.16);
      if (!walls(p, gap, 0.22, 9)) {
        const x = p.x, z = p.z;
        let best = W.room(x, z, p.y, 0.22);
        for (let d = 0.15; best < gap - 0.02 && d < 1.6; d += 0.15) {
          for (let i = 0; i < 16; i++) {
            const a = i * Math.PI / 8, X = x + d * Math.cos(a), Z = z + d * Math.sin(a);
            const q = W.room(X, Z, p.y, 0.22);
            if (q > best) { p.x = X; p.z = Z; best = q; }
          }
        }
      }
      things(p, r); walls(p, gap, 0.22, 9); p.y = y;
    },
    room(x, z, y, step = 0.3, o) { return W.room(x, z, y, step, o); },
    move(p, dx, dz, r, step, most) {
      const x0 = p.x, z0 = p.z, d = Math.hypot(dx, dz); go(p, dx, dz, r, step, most); if (d < 1e-5 || Math.hypot(p.x - x0, p.z - z0) > d * 0.4) return;
      // (straight against something small, a post or somebody who stands there: round it, on the side where it goes on)
      const X = dx / d, Z = dz / d, y = p.y, open = (s: number) => {
        let feet = y;
        for (const k of [0.05, 0.25, 0.45, 0.65, 0.85, 0.95]) {
          const a = x0 - Z * s + X * k, b = z0 + X * s + Z * k, f = W.floor(a, b);
          if (f === null || f > feet + step + 0.01 || W.room(a, b, f, step) < r - 0.02) return false;
          feet = f; low.set(a, f, b); things(low, r);
          if (Math.hypot(low.x - a, low.z - b) > 0.02) return false;
        }
        return true;
      };
      W.room(x0, z0, y, step, out); const side = out.z * X - out.x * Z < 0 ? -1 : 1; for (const o of [0.5, 0.7]) for (const s of [side, -side]) if (open(s * o)) { go(p, -Z * s * d * 0.8, X * s * d * 0.8, r, step, most); return; }
    },
    near(p, r) { // the nearest open spot, for whoever is put down somewhere
      const free = (x: number, z: number) => { const f = W.floor(x, z); return f !== null && Math.abs(f - groundY(x, z)) < 0.35 && W.room(x, z, f, 0.3) >= r; }; /* (not up on a bench) */ if (free(p.x, p.z)) return; for (let s = 0.15; s < 6; s += 0.15) for (let i = 0, n = Math.ceil(s * 12); i < n; i++) { const a = (i / n) * 6.2832, x = p.x + Math.cos(a) * s, z = p.z + Math.sin(a) * s; if (free(x, z)) { p.x = x; p.z = z; return; } }
    },
    aside(a, p, now, o) { const v = view(); if (v) v.aside(a, p, now, o); else o.x = o.z = 0; },
    face: (a, b) => view()?.face(a, b) ?? null,
    free(a, b) {
      let t = view()?.free(a, b) ?? 1;
      // (cars: a box as high as their roof; and never into the ground)
      for (const c of cars()) { const q = SIZES[c.model]; if (!q || Math.abs(a.x - c.x) > q.A + 7 || Math.abs(a.z - c.z) > q.A + 7) continue; const cs = Math.cos(c.rot), sn = Math.sin(c.rot), to = (p: THREE.Vector3) => { const dx = p.x - c.x, dz = p.z - c.z; return [dx * cs - dz * sn, p.y, dx * sn + dz * cs]; }, A = to(a), B = to(b); let t0 = 0, t1 = 1; for (const [i, lo, hi] of [[0, -q.A - 0.15, q.A + 0.15], [1, -1, q.roof + 0.15], [2, -q.B - 0.15, q.B + 0.15]]) { const o = A[i], d = B[i] - o; if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { t0 = 2; break; } continue; } let u = (lo - o) / d, v = (hi - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } if (t0 <= t1 && t0 > 0 && t0 < t) t = t0; }
      for (let s = 1; s <= 8; s++) { const k = s / 8; if (k > t) break; low.lerpVectors(a, b, k); if (low.y < (W.floor(low.x, low.z) ?? 0.15) + 0.16) { t = Math.max(0, k - 0.125); break; } } return Math.max(0, t);
    },
  };
  return G;
}
