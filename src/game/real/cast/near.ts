// The nearest point of a body and its clothes: hair lies on it, collars and badges are put on it, and what hangs over
// something takes the light from it.
import type { N3 } from "./net";

const key = (x: number, y: number, z: number) => (x + 128) * 1048576 + (y + 64) * 1024 + (z + 128);
export class Near {
  private cell = new Map<number, number[]>(); private P = new Float32Array(6144); private N = new Float32Array(6144); /** whose point, and which of theirs */ private S = new Uint8Array(2048); private I = new Uint32Array(2048); private n = 0; private sets = 0; get count() { return this.n; }
  /** `C`: the size of its boxes (m); near the distance that is asked for most. */
  constructor(private C = 0.016) {}
  private room() { if (this.n < this.S.length) return; const g = <T extends Float32Array | Uint8Array | Uint32Array>(a: T): T => { const b = new (a.constructor as new (n: number) => T)(a.length * 2); b.set(a as never); return b; }; this.P = g(this.P); this.N = g(this.N); this.S = g(this.S); this.I = g(this.I); }
  /** Adds points `p` with their directions `n`; `only`: which of them. */
  add(p: ArrayLike<number>, n: ArrayLike<number>, only?: (i: number) => boolean) { const s = this.sets++; for (let i = 0; i < p.length / 3; i++) { if (only && !only(i)) continue; this.room(); const C = this.C, j = this.n++, k = key(Math.floor(p[i * 3] / C), Math.floor(p[i * 3 + 1] / C), Math.floor(p[i * 3 + 2] / C)); for (let q = 0; q < 3; q++) { this.P[j * 3 + q] = p[i * 3 + q]; this.N[j * 3 + q] = n[i * 3 + q]; } this.S[j] = s; this.I[j] = i; const c = this.cell.get(k); if (c) c.push(j); else this.cell.set(k, [j]); } return this; }
  /** The surface nearest to `q` within `reach` metres: its point, its direction, how far over it `q` is (below 0: inside). */
  at(q: ArrayLike<number>, reach = 0.06): { p: N3; n: N3; d: number; s: number; i: number } | null {
    const C = this.C, P = this.P, q0 = q[0], q1 = q[1], q2 = q[2], x = Math.floor(q0 / C), y = Math.floor(q1 / C), z = Math.floor(q2 / C), R = Math.ceil(reach / C); let best = reach * reach, b = -1;
    for (let r = 0; r <= R; r++) { if (b >= 0 && (r - 1) * C > Math.sqrt(best)) break; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const side = i === -r || i === r || j === -r || j === r; for (let k = -r; k <= r; k += side || !r ? 1 : 2 * r) { const c = this.cell.get(key(x + i, y + j, z + k)); if (c) for (let m = 0; m < c.length; m++) { const v = c[m] * 3, dx = P[v] - q0, dy = P[v + 1] - q1, dz = P[v + 2] - q2, d = dx * dx + dy * dy + dz * dz; if (d < best) { best = d; b = c[m]; } } } } }
    if (b < 0) return null; const p: N3 = [this.P[b * 3], this.P[b * 3 + 1], this.P[b * 3 + 2]], n: N3 = [this.N[b * 3], this.N[b * 3 + 1], this.N[b * 3 + 2]]; return { p, n, d: (q[0] - p[0]) * n[0] + (q[1] - p[1]) * n[1] + (q[2] - p[2]) * n[2], s: this.S[b], i: this.I[b] };
  }
  /** How much of what is in front of a point covers it, near things most. */
  over(x: number, y: number, z: number, nx: number, ny: number, nz: number, reach: number): number { const C = this.C, R = Math.ceil(reach / C), P = this.P, r2 = reach * reach, i0 = Math.floor(x / C), j0 = Math.floor(y / C), k0 = Math.floor(z / C); let s = 0; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) { const c = this.cell.get(key(i0 + i, j0 + j, k0 + k)); if (c) for (let m = 0; m < c.length; m++) { const v = c[m] * 3, a = P[v] - x, b = P[v + 1] - y, e = P[v + 2] - z, d2 = a * a + b * b + e * e; if (d2 > r2) continue; const d = Math.sqrt(d2) + 1e-5, f = (a * nx + b * ny + e * nz) / d; if (f > 0.05) s += f * (1 - d / reach); } } return s; }
}
/** Takes light from points that something close covers (hair over a forehead, a collar over a shirt): how much of `ao` is left. */
export function shadeUnder(cover: Near, p: ArrayLike<number>, n: ArrayLike<number>, ao: { getX(i: number): number; setX(i: number, v: number): unknown; count: number }, reach: number, k: number, least = 0.25) {
  for (let i = 0; i < ao.count; i++) { const s = cover.over(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], n[i * 3], n[i * 3 + 1], n[i * 3 + 2], reach); if (s > 0) ao.setX(i, ao.getX(i) * Math.max(least, 1 - (1 - Math.exp(-s * k)) * (1 - least))); }
}
