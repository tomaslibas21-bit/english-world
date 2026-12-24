// What stops whoever walks through the town, and what stands between them and the camera.
import * as THREE from "three";
import type { Ground } from "../play";
import { BODIES } from "../taxi";
import { groundY } from "./ground";
import { LOTS } from "./plan";

export interface Walls { boxes: number[][]; rounds: number[][] }
/** `cars`: [x, z, turn, model] of what is parked; they can move. */
export function townGround(w: Walls, cars: () => { x: number; z: number; rot: number; model: string }[], people: () => { x: number; z: number; r: number }[] = () => []): Ground {
  const C = 6, grid = new Map<string, [number[][], number[][]]>(), cell = (x: number, z: number) => { const k = Math.floor(x / C) + "," + Math.floor(z / C); let g = grid.get(k); if (!g) grid.set(k, (g = [[], []])); return g; };
  for (const b of w.boxes) for (let x = Math.floor((b[0] - 1) / C); x <= Math.floor((b[2] + 1) / C); x++) for (let z = Math.floor((b[1] - 1) / C); z <= Math.floor((b[3] + 1) / C); z++) cell(x * C + 1, z * C + 1)[0].push(b); for (const c of w.rounds) for (let x = Math.floor((c[0] - c[2] - 1) / C); x <= Math.floor((c[0] + c[2] + 1) / C); x++) for (let z = Math.floor((c[1] - c[2] - 1) / C); z <= Math.floor((c[1] + c[2] + 1) / C); z++) cell(x * C + 1, z * C + 1)[1].push(c);
  const tall = LOTS.map((l) => [l.x - l.w / 2, l.z - l.d / 2, l.x + l.w / 2, l.z + l.d / 2, l.id === "pier" ? 5 : l.id === "visitor" ? 3.4 : l.id === "station" ? 6 : l.h]).concat([[47, -45.5, 57, -36.5, 8.6], [102, 1, 125, 12, 0.1]]);
  const out = (p: THREE.Vector3, cx: number, cz: number, q: number) => { const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d < q && d > 1e-4) { p.x = cx + (dx / d) * q; p.z = cz + (dz / d) * q; } };
  return {
    height: groundY,
    resolve(p, r) {
      for (let pass = 0; pass < 2; pass++) { const [bs, cs] = cell(p.x, p.z); for (const b of bs) { const nx = Math.max(b[0], Math.min(p.x, b[2])), nz = Math.max(b[1], Math.min(p.z, b[3])), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz); if (d >= r) continue; if (d > 1e-4) { p.x = nx + (dx / d) * r; p.z = nz + (dz / d) * r; } else { const e = [p.x - b[0], b[2] - p.x, p.z - b[1], b[3] - p.z], m = Math.min(...e); if (m === e[0]) p.x = b[0] - r; else if (m === e[1]) p.x = b[2] + r; else if (m === e[2]) p.z = b[1] - r; else p.z = b[3] + r; } } for (const c of cs) out(p, c[0], c[1], c[2] + r); }
      for (const c of cars()) { const b = BODIES[c.model === "taxi" ? "sedan" : c.model]; if (!b || Math.abs(p.x - c.x) > 4 || Math.abs(p.z - c.z) > 4) continue; const cs = Math.cos(c.rot), sn = Math.sin(c.rot), dx = p.x - c.x, dz = p.z - c.z, u = dx * cs - dz * sn, v = dx * sn + dz * cs, au = b.A + r - 0.05, av = b.B + r - 0.02; if (Math.abs(u) < au && Math.abs(v) < av) { let U = u, V = v; if (au - Math.abs(u) < av - Math.abs(v)) U = Math.sign(u) * au; else V = Math.sign(v) * av; p.x = c.x + U * cs + V * sn; p.z = c.z - U * sn + V * cs; } }
      for (const c of people()) out(p, c.x, c.z, c.r + r); p.x = Math.max(-111.2, Math.min(181, p.x)); p.z = Math.max(-86.4, Math.min(95, p.z));
    },
    free(a, b) {
      let t = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; for (const q of tall) { const m = 0.24; let t0 = 0, t1 = 1; for (const [o, d, lo, hi] of [[a.x, dx, q[0] - m, q[2] + m], [a.z, dz, q[1] - m, q[3] + m], [a.y, dy, -1, q[4] + 0.2]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { t0 = 2; break; } continue; } let u = (lo - o) / d, v = (hi - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } if (t0 <= t1 && t0 > 0 && t0 < t) t = t0; } return t;
    },
  };
}
