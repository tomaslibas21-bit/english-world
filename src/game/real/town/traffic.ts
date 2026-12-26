import { cabYellow } from "../maple/s3-livery";
// A little traffic: cars that drive along Main Street and the harbor road, out by the curves in the north-east and
// back, wait for whoever stands in their way, and slow down for the speed bumps.
import type { RGB } from "@/game/real/kit";
import { rng } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import type { Car, Cars } from "@/game/real/taxi";
import { edge, type P2 } from "@/game/real/town/ground";
import { ROADS, along, rise } from "@/game/real/far/plan";
import { BENDS } from "@/game/real/town/plan";

const E = -190, OUT = 236;
/** Round a corner: from `a` over `b` to `c`, `r` metres before and after it. */
const corner = (a: P2, b: P2, c: P2, r: number): P2[] => { const u = (p: P2): P2 => { const l = Math.hypot(p[0] - b[0], p[1] - b[1]); return [b[0] + ((p[0] - b[0]) * r) / l, b[1] + ((p[1] - b[1]) * r) / l]; }, p = u(a), q = u(c); return Array.from({ length: 9 }, (_, i): P2 => { const t = i / 8, k = 1 - t; return [k * k * p[0] + 2 * k * t * b[0] + t * t * q[0], k * k * p[1] + 2 * k * t * b[1] + t * t * q[1]]; }); };
/** Out in the west the streets end at the meadow (west/): the cars come and go by `far`, one of the two southern streets, and along the street at x = -70. */
const lane = (z: number, far: number, x: number, bend: number, d: number, r: number): P2[] => country(inTown(z, far, x, bend, d, r), far, bend);
const inTown = (z: number, far: number, x: number, bend: number, d: number, r: number): P2[] => { const b = edge(BENDS[bend].p, d); const e = far > 60 ? E : -144; return [[e, far], ...corner([e, far], [x, far], [x, z], r), ...corner([x, far], [x, z], [40, z], r), [40, z], ...b.slice(0, -1), [182, b[b.length - 1][1]], [OUT, b[b.length - 1][1]]]; };
/** Beyond the town they drive on, over the roads of far/, until houses and haze hide them. */
const road = (id: string, o: number, x0: number, x1: number): P2[] => along(ROADS.find((q) => q.id === id)!.p, 9).map((q): P2 => [q.x - q.dz * o, q.z + q.dx * o]).filter(([x]) => x > x0 && x < x1);
const country = (p: P2[], far: number, bend: number): P2[] => { const end = p[p.length - 1], north = far > 60, o = far - (north ? 76 : 38); return [...road("poniente", -o, -380, north ? -279 : -147).reverse(), ...(north ? road("norte", -o, -276, -192).reverse() : []), ...p, ...road(bend ? "costera" : "carretera", end[1] - (bend ? -67.5 : -39), OUT + 2, 440)]; };
/** The lanes, each as the way it is driven (right-hand traffic). */
export const LANES: P2[][] = [lane(-5.95, 40.1, -69.15, 0, -2.05, 5), lane(-10.0, 35.9, -71.9, 0, 2.0, 5.5).reverse(), lane(-53.3, 78, -69.15, 1, -1.7, 5), lane(-56.4, 74, -71.9, 1, 1.4, 5.5).reverse()];
const DRIVERS: [string, string, number, number, number][] = [["taxi", cabYellow, 0, 60, 7.4], ["hatchback", "#c9442f", 1, 190, 7.8], ["suv", "#e8e4da", 0, 250, 7.2], ["pickup", "#2f6b8f", 1, 40, 6.9], ["van", "#efece2", 2, 120, 7.0], ["sedan", "#8f9aa3", 3, 210, 7.6], ["hatchback", "#e0a526", 3, 60, 7.3], ["taxi", cabYellow, 2, 300, 7.5]];
export const drivers = (tier: "pc" | "phone"): Car[] => (tier === "pc" ? DRIVERS : DRIVERS.slice(0, 5)).map(([model, c]) => ({ model, x: -300, z: 0, rot: 0, color: hex(c) as RGB }));
export class Traffic {
  private L = LANES.map((p) => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return s; }); private s: number[]; private v: number[]; readonly at: { x: number; z: number; rot: number; model: string; v: number }[]; private wait: number[]; private r = rng(3);
  /** bicycles, scooters and the like (life/wheels.ts): the cars keep clear of them */ readonly light: { x: number; z: number; rot: number; model: string; v: number }[] = [];
  /** `first`: the first driver's place in the cars' list */
  constructor(private cars: Cars, private first: number, private n: number) { this.s = DRIVERS.slice(0, n).map((d) => d[3]); this.v = DRIVERS.slice(0, n).map((d) => d[4]); this.wait = DRIVERS.map(() => 0); this.at = DRIVERS.slice(0, n).map((d) => ({ x: -300, z: 0, rot: 0, model: d[0], v: 0 })); this.update(0, []); }
  private on(l: number, s: number): [number, number, number] { const p = LANES[l], q = this.L[l]; let i = 1; while (i < q.length - 1 && q[i] < s) i++; const t = Math.min(1, Math.max(0, (s - q[i - 1]) / (q[i] - q[i - 1]))), a = p[i - 1], b = p[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(-(b[1] - a[1]), b[0] - a[0])]; }
  /** `who`: people on foot, to stop for */
  update(dt: number, who: { x: number; z: number }[]) {
    for (let i = 0; i < this.n; i++) { const [, , l, , v0] = DRIVERS[i], q = this.at[i], len = this.L[l][this.L[l].length - 1]; if (this.wait[i] > 0) { this.wait[i] -= dt; continue; } let want = v0 * (q.x > 188 || q.x < -160 ? 2.1 : 1); const ux = Math.cos(q.rot), uz = -Math.sin(q.rot), block = (x: number, z: number, half: number, wide: number, far = 16) => { const dx = x - q.x, dz = z - q.z, f = dx * ux + dz * uz, d = Math.abs(dx * uz - dz * ux); if (f > 0 && d < wide && f < far) want = Math.min(want, Math.max(0, (f - half - 3.4) * 1.1)); }; for (const p of who) block(p.x, p.z, 0.4, 1.7); for (const p of this.light) block(p.x, p.z, 1.2, 1.3, 38); for (let j = 0; j < this.n; j++) if (j !== i && (DRIVERS[j][2] === l || Math.cos(this.at[j].rot - q.rot) > 0.5)) block(this.at[j].x, this.at[j].z, 2.3, 1.4);
      // (across Main Street they wait until nobody comes along it)
      if (l > 1 && Math.abs(q.x + 70.5) < 3 && (q.z + 8) * uz < -6.5 && (q.z + 8) * uz > -10.5 && this.at.some((o, j) => DRIVERS[j][2] < 2 && Math.abs(o.z + 8) < 4 && Math.abs(o.x + 70) < 24)) want = 0;
      if (l < 2) for (const t of [12, 46]) if (Math.abs(q.x - t) < 6) want = Math.min(want, 2.4); if (q.x > 102 && q.x < 134) want = Math.min(want, 5.4); this.v[i] += Math.max(-7 * dt, Math.min(2.1 * dt, want - this.v[i])); this.s[i] += this.v[i] * dt; if (this.s[i] > len) { this.s[i] = 0; this.wait[i] = 2 + this.r() * 14; }
      const a = this.on(l, this.s[i]), b = this.on(l, this.s[i] + 2.6); q.x = a[0]; q.z = a[1]; const last = q.rot, slower = this.v[i] < q.v - 0.02 || (want < 0.1 && this.v[i] < 0.3); q.v = this.v[i]; const rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); q.rot = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) > 0.1 ? rot : a[2]; this.cars.set(this.first + i, q.x, q.z, q.rot, q.x > 182 || q.x < (q.z < 60 ? -146 : -190) ? rise(q.x, q.z) + 0.008 : undefined);
      const yaw = dt > 0 ? Math.atan2(Math.sin(q.rot - last), Math.cos(q.rot - last)) / dt : 0;
      const steer = Math.max(-1, Math.min(1, Math.atan2(2.6 * yaw, Math.max(2, q.v)) / 0.56));
      this.cars.drive(this.first + i, dt, { v: q.v, steer, brake: slower, blink: Math.abs(steer) > 0.42 ? (steer > 0 ? 1 : -1) : 0 });
    }
  }
}
