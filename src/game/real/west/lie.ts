// How high something lies at a place: asked of the shapes themselves (plants in the joints, iguanas on their stones, people on the lawn).
import type { Kit } from "../kit";
export interface Lie { (x: number, z: number, most?: number): number; /** forgets the shapes (nobody asks any more) */ done(): void }
/** `most`: only what lies no higher than this. -99 where there is nothing. */
export function lying(k: Kit): Lie {
  const G = 2, C = new Map<number, [Kit["pieces"][number], number, number, number, number][]>(), key = (i: number, j: number) => i * 1000 + j;
  for (const p of k.pieces) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < p.pos.length; i += 3) { a = Math.min(a, p.pos[i]); b = Math.max(b, p.pos[i]); c = Math.min(c, p.pos[i + 2]); d = Math.max(d, p.pos[i + 2]); } if (b - a < 0.02 || d - c < 0.02) continue; for (let i = Math.floor(a / G); i <= Math.floor(b / G); i++) for (let j = Math.floor(c / G); j <= Math.floor(d / G); j++) { const q = key(i, j); (C.get(q) ?? C.set(q, []).get(q)!).push([p, a, b, c, d]); } }
  const at = (x: number, z: number, most = 99) => { let y = -99; for (const [p, x0, x1, z0, z1] of C.get(key(Math.floor(x / G), Math.floor(z / G))) ?? []) { if (x < x0 || x > x1 || z < z0 || z > z1) continue; const P = p.pos; for (let i = 0; i < p.idx.length; i += 3) { const a = p.idx[i] * 3, b = p.idx[i + 1] * 3, c = p.idx[i + 2] * 3, X = x - P[a], Z = z - P[a + 2], ux = P[b] - P[a], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vz = P[c + 2] - P[a + 2], d = ux * vz - uz * vx; if (Math.abs(d) < 1e-9) continue; const s = (X * vz - Z * vx) / d, t = (Z * ux - X * uz) / d; if (s < 0 || t < 0 || s + t > 1) continue; const h = P[a + 1] + (P[b + 1] - P[a + 1]) * s + (P[c + 1] - P[a + 1]) * t; if (h <= most) y = Math.max(y, h); } } return y; };
  return Object.assign(at, { done: () => C.clear() });
}
