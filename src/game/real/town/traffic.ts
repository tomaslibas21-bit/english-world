// A little traffic: cars that drive along avenida Juárez and avenida del Puerto, out by the curves in the north-east and
// back, wait for whoever stands in their way, and slow down for the topes.
import type { RGB } from "../kit";
import { rng } from "../kit";
import { hex } from "../street";
import type { Car, Cars } from "../taxi";
import { edge, type P2 } from "./ground";
import { BENDS } from "./plan";

const E = -190, OUT = 236, lane = (z: number, bend: number, d: number): P2[] => { const b = edge(BENDS[bend].p, d); return [[E, z], [-60, z], [40, z], ...b.slice(0, -1), [182, b[b.length - 1][1]], [OUT, b[b.length - 1][1]]]; };
/** The lanes, each as the way it is driven (right-hand traffic). */
const LANES: P2[][] = [lane(-5.95, 0, -2.05), lane(-10.0, 0, 2.0).reverse(), lane(-53.3, 1, -1.7), lane(-56.4, 1, 1.4).reverse()];
const DRIVERS: [string, string, number, number, number][] = [["taxi", "#ffffff", 0, 60, 7.4], ["hatchback", "#c9442f", 1, 190, 7.8], ["suv", "#e8e4da", 0, 250, 7.2], ["pickup", "#2f6b8f", 1, 40, 6.9], ["van", "#efece2", 2, 120, 7.0], ["sedan", "#8f9aa3", 3, 210, 7.6], ["hatchback", "#e0a526", 3, 60, 7.3], ["taxi", "#ffffff", 2, 300, 7.5]];
export const drivers = (tier: "pc" | "phone"): Car[] => (tier === "pc" ? DRIVERS : DRIVERS.slice(0, 5)).map(([model, c]) => ({ model, x: -300, z: 0, rot: 0, color: hex(c) as RGB }));
export class Traffic {
  private L = LANES.map((p) => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return s; }); private s: number[]; private v: number[]; readonly at: { x: number; z: number; rot: number; model: string; v: number }[]; private wait: number[]; private r = rng(3);
  /** `first`: the first driver's place in the cars' list */
  constructor(private cars: Cars, private first: number, private n: number) { this.s = DRIVERS.slice(0, n).map((d) => d[3]); this.v = DRIVERS.slice(0, n).map((d) => d[4]); this.wait = DRIVERS.map(() => 0); this.at = DRIVERS.slice(0, n).map((d) => ({ x: -300, z: 0, rot: 0, model: d[0], v: 0 })); this.update(0, []); }
  private on(l: number, s: number): [number, number, number] { const p = LANES[l], q = this.L[l]; let i = 1; while (i < q.length - 1 && q[i] < s) i++; const t = Math.min(1, Math.max(0, (s - q[i - 1]) / (q[i] - q[i - 1]))), a = p[i - 1], b = p[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(-(b[1] - a[1]), b[0] - a[0])]; }
  /** `who`: people on foot, to stop for */
  update(dt: number, who: { x: number; z: number }[]) {
    for (let i = 0; i < this.n; i++) { const [, , l, , v0] = DRIVERS[i], q = this.at[i], len = this.L[l][this.L[l].length - 1]; if (this.wait[i] > 0) { this.wait[i] -= dt; continue; } let want = v0; const ux = Math.cos(q.rot), uz = -Math.sin(q.rot), block = (x: number, z: number, half: number, wide: number) => { const dx = x - q.x, dz = z - q.z, f = dx * ux + dz * uz, d = Math.abs(dx * uz - dz * ux); if (f > 0 && d < wide && f < 16) want = Math.min(want, Math.max(0, (f - half - 3.4) * 1.1)); }; for (const p of who) block(p.x, p.z, 0.4, 1.7); for (let j = 0; j < this.n; j++) if (j !== i && DRIVERS[j][2] === l) block(this.at[j].x, this.at[j].z, 2.3, 1.4);
      if (l < 2) for (const t of [12, 46]) if (Math.abs(q.x - t) < 6) want = Math.min(want, 2.4); if (q.x > 102 && q.x < 134) want = Math.min(want, 5.4); this.v[i] += Math.max(-7 * dt, Math.min(2.1 * dt, want - this.v[i])); this.s[i] += this.v[i] * dt; if (this.s[i] > len) { this.s[i] = 0; this.wait[i] = 2 + this.r() * 14; }
      const a = this.on(l, this.s[i]), b = this.on(l, this.s[i] + 2.6); q.x = a[0]; q.z = a[1]; q.v = this.v[i]; const rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); q.rot = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) > 0.1 ? rot : a[2]; this.cars.set(this.first + i, q.x, q.z, q.rot); }
  }
}
