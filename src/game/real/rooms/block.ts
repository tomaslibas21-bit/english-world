// What stands in the way of the camera in a talk: everything in the room between knee and lintel, as small cubes, round each place
// where somebody is talked to. Made once from the room's shapes, before they go to the graphics card; asked for free afterwards.
import type * as THREE from "three";
import type { Kit } from "../kit";

const S = 0.05, Y0 = 0.7, Y1 = 2.5, NEAR = 3.4, SKIP = /^(pane|pane-clean|hood|glow|mark)$|^view-/;
export class Block {
  private n: number; private m: number; private h = Math.ceil((Y1 - Y0) / S); private a: Uint8Array;
  constructor(private w: number, private d: number) { this.n = Math.ceil(w / S); this.m = Math.ceil(d / S); this.a = new Uint8Array(((this.n * this.m * this.h) >> 3) + 1); }
  /** What stands in the way (bit by bit: turns.ts). `at`: where they stand who are talked to. */
  *fill(pieces: Kit["pieces"], at: { x: number; z: number }[]): Generator<void, void> {
    if (!at.length) return; const v = [0, 0, 0], o = [0, 0, 0], b = [0, 0, 0]; let done = 0;
    for (const p of pieces) {
      if ((done += p.idx.length) > 3000) { done = 0; yield; } if (p.o.gone || SKIP.test(p.mat)) continue; const P = p.pos; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
      if (y1 < Y0 || y0 > Y1 || !at.some((q) => q.x > x0 - NEAR && q.x < x1 + NEAR && q.z > z0 - NEAR && q.z < z1 + NEAR)) continue; if (p.mat === "pane-vessel" && Math.min(x1 - x0, z1 - z0) < 0.02 && Math.max(x1 - x0, z1 - z0) > 0.5) continue; /* (a flat, wide sheet of that glass is a window: one looks through it. Bottles and jars of it are in the way, as before) */
      for (let i = 0; i < p.idx.length; i += 3) { let e = 0; const A = p.idx[i] * 3, B = p.idx[i + 1] * 3, C = p.idx[i + 2] * 3; for (let k = 0; k < 3; k++) { o[k] = P[A + k]; v[k] = P[B + k] - o[k]; b[k] = P[C + k] - o[k]; } if (Math.max(o[1], o[1] + v[1], o[1] + b[1]) < Y0 || Math.min(o[1], o[1] + v[1], o[1] + b[1]) > Y1) continue; e = Math.max(Math.hypot(v[0], v[1], v[2]), Math.hypot(b[0], b[1], b[2]), Math.hypot(v[0] - b[0], v[1] - b[1], v[2] - b[2])); const N = Math.min(600, Math.ceil(e / (S * 0.8))); const g = 1 / Math.max(1, N), X = o[0] + this.w / 2, Y = o[1] - Y0, Z = o[2] + this.d / 2; /* (written out: a room has a million of these) */ for (let s = 0; s <= N; s++) for (let t = 0; t <= N - s; t++) { const i = Math.floor((X + (v[0] * s + b[0] * t) * g) / S), k = Math.floor((Y + (v[1] * s + b[1] * t) * g) / S), j = Math.floor((Z + (v[2] * s + b[2] * t) * g) / S); if (i < 0 || j < 0 || k < 0 || i >= this.n || j >= this.m || k >= this.h) continue; const c = (k * this.m + j) * this.n + i; this.a[c >> 3] |= 1 << (c & 7); } }
    }
  }
  private at(x: number, y: number, z: number) { const i = Math.floor((x + this.w / 2) / S), j = Math.floor((z + this.d / 2) / S), k = Math.floor((y - Y0) / S); return i < 0 || j < 0 || k < 0 || i >= this.n || j >= this.m || k >= this.h ? -1 : (k * this.m + j) * this.n + i; }
  full(x: number, y: number, z: number) { const c = this.at(x, y, z); return c >= 0 && (this.a[c >> 3] & (1 << (c & 7))) !== 0; }
  /** How high the table or counter is there (m), or null. */
  top(x: number, z: number): number | null { for (let y = 1.24; y > Y0; y -= S) if (this.full(x, y, z)) return y > 1.2 ? null : Math.floor((y - Y0) / S) * S + S + Y0; return null; }
  /** Is the way open from a face to the camera, a hand's breadth all round? (`skip`: so near to the face nothing counts, m) */
  clear(f: THREE.Vector3, e: THREE.Vector3, skip = 0.22): boolean {
    const dx = e.x - f.x, dy = e.y - f.y, dz = e.z - f.z, l = Math.hypot(dx, dy, dz), n = Math.ceil(l / 0.04), h = Math.hypot(dx, dz) || 1, rx = -dz / h, rz = dx / h; if (Math.abs(e.x) > this.w / 2 - 0.15 || Math.abs(e.z) > this.d / 2 - 0.15) return false;
    for (const [r, u] of [[0, 0], [0.10, 0], [-0.10, 0], [0, 0.10], [0, -0.10]]) for (let i = 0; i <= n; i++) { const t = i / n; if (t * l < skip) continue; if (this.full(f.x + dx * t + rx * r, f.y + dy * t + u, f.z + dz * t + rz * r)) return false; } return true;
  }
}
/** Does somebody at (x, z), `tall` metres high, stand between face and camera, or right before the lens? */
export function between(f: THREE.Vector3, e: THREE.Vector3, x: number, z: number, tall: number): boolean {
  const dx = e.x - f.x, dz = e.z - f.z, l2 = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - f.x) * dx + (z - f.z) * dz) / l2)); if (t * Math.sqrt(l2) < 0.3) return false; return Math.hypot(f.x + dx * t - x, f.z + dz * t - z) < (t > 0.98 ? 0.55 : 0.34) && f.y + (e.y - f.y) * t < tall;
}
