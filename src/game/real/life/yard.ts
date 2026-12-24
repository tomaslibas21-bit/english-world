// What all the animals' habits share: chance that is the same each time, where the ground is free, going somewhere on foot.
import type { Now, LifeKit } from "./part";
import { townWays } from "../town/solid";
import type { Beast, Herd } from "./zoo";
import { NOISY, type Noisy } from "../sound/noisy";
import { near, turnTo } from "./legs";

export interface Habit { herd: Herd; /** what they do, whether seen or not */ live(n: Now): void; /** puts them into their pose; only those that are drawn or throw a shade */ pose(b: Beast, n: Now): void; /** how high the ground is under one of them */ floor(b: Beast): number; voice?: Voice }
export const chance = (seed: number) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export class Yard {
  private W = townWays(); constructor(readonly K: LifeKit) {}
  floor(x: number, z: number, or = 0.15) { return this.W.floor(x, z) ?? or; }
  /** how far the next wall or thing is (m) */
  room(x: number, z: number, y: number) { return this.W.floor(x, z) === null ? 0 : this.W.room(x, z, y, 0.2); }
  /** is somebody within `r`? */
  crowd(x: number, z: number, r: number) { for (const p of this.K.stage.people.at) if (Math.abs(p.x - x) < r && Math.abs(p.z - z) < r) return true; return false; }
  /** a free place near by, on the same level */
  free(x: number, z: number, r: number, dice: () => number, wide = 0): [number, number] { for (let i = 0; i < 60; i++) { const a = dice() * 6.283, d = Math.sqrt(dice()) * wide * Math.min(1, (i + 6) / 12) + i * (wide ? 0 : 0.05), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, y = this.floor(X, Z, -9); if (y > -1 && Math.abs(y - this.floor(x, z)) < 0.1 && this.room(X, Z, y) > r) return [X, Z]; } return [x, z]; }
}
/** Somebody on four legs on the way: `v` how fast just now, `turn` how quickly it turns. */
export class Walker {
  v = 0; way = 0; bend = 0; stuck = 0; constructor(readonly b: Beast, readonly Y: Yard, readonly wide: number) {}
  /** goes on towards x, z at `v` (m/s); true once it is there */
  to(x: number, z: number, v: number, dt: number, stop = 0.25): boolean {
    const b = this.b, dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), there = d < stop, w = there ? 0 : turnTo(b.h, Math.atan2(dx, dz)), want = there ? 0 : v * Math.max(0.25, Math.cos(Math.min(1.4, Math.abs(w)))) * Math.min(1, (d - stop) * 1.6 + 0.25); this.v = near(this.v, want, dt, 3.5); const t = Math.max(-2.8, Math.min(2.8, w * 3.2)) * (there ? 0 : 1); this.bend = near(this.bend, t, dt, 6); b.h += this.bend * dt; const s = this.v * dt; if (s < 1e-5) return there;
    let X = b.x + Math.sin(b.h) * s, Z = b.z + Math.cos(b.h) * s; const y = b.y; if (this.Y.room(X, Z, y) < this.wide) { /* (along what stands in the way) */ const o = [0.7, -0.7, 1.4, -1.4].find((a) => this.Y.room(b.x + Math.sin(b.h + a) * s * 3, b.z + Math.cos(b.h + a) * s * 3, y) >= this.wide); if (o === undefined) { this.stuck += dt; this.v *= 0.5; return there; } b.h += o * Math.min(1, dt * 6); X = b.x + Math.sin(b.h + o) * s; Z = b.z + Math.cos(b.h + o) * s; this.stuck += dt * 0.3; } else this.stuck = Math.max(0, this.stuck - dt); b.x = X; b.z = Z; this.way += s; b.y = near(b.y, this.Y.floor(X, Z, b.y), dt, 14); return there;
  }
  halt(dt: number) { this.v = near(this.v, 0, dt, 5); this.bend = near(this.bend, 0, dt, 6); this.way += this.v * dt; }
}
/** Lets one animal of a kind be heard now and then, from where it is: `rest` seconds of quiet between two calls. */
export class Voice {
  private n: Noisy = { x: 0, z: 0 }; private quiet = 0; constructor(private rest: number) { NOISY.add(this.n); }
  say(call: string, x: number, z: number, loud: number, now: number) { if (now < this.quiet) return; this.quiet = now + this.rest * (0.6 + Math.random() * 0.9); this.n.x = x; this.n.z = z; this.n.callLoud = loud; this.n.call = call; }
  dispose() { NOISY.delete(this.n); }
}
