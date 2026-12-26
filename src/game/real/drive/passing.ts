// Through traffic keeps clear of the loudspeaker truck. Its drivers ease across a little beside the truck and leave
// a gap for it to turn through. Only the drawn cars do this. The game's lane positions stay untouched.
import { MathUtils } from "three";
import type { TruckPose } from "./truck";

const { clamp, smoothstep } = MathUtils;
export class Passing {
  private cross = false;
  private first = false;
  private shift = 0;
  private fresh = true;
  x: number;
  z: number;
  v: number;
  constructor(x: number, z: number, speed: number) { this.x = x; this.z = z; this.v = speed; }

  step(dt: number, p: TruckPose | null, x: number, z: number, dir: number, speed: number, half: number) {
    // Make room for the mirrors too. On narrow Oak both lanes move towards the north kerb.
    const beside = p ? 1 - smoothstep(Math.hypot(this.x - p.x, z - p.z), 10, 23) : 0;
    const shift = beside * (z > 0 ? -0.5 : dir < 0 ? 0.41 : 0);
    this.shift = this.fresh ? shift : this.shift + clamp(shift - this.shift, -dt, dt);
    this.z = z + this.shift;
    if (dt <= 0) return;
    // At a junction the 4 m bend sweeps from the outside lane to four metres inside it. The pickup extends a
    // further half width outside and half length inside. Centre the reserved gap 2.5 m towards the inside.
    const west = p && p.x < -35, cx = west ? -72.1 : 2.1, mid = cx + (west ? 2.5 : -2.5);
    const dx = p ? p.x - cx : 100, dz = p ? p.z - this.z : 100;
    const left = Math.max(Math.abs(dx) - 4.1, Math.abs(dz) - 3.9);
    const closing = p && dx * Math.sin(p.h) + dz * Math.cos(p.h) < 0;
    const near = left <= 0 || (left < 10 && !!closing);
    const u = (this.x - mid) * dir, stop = half + 4.15;
    const error = (x - this.x) * dir, target = speed + clamp((error - speed * dt) * 1.2, -speed, 4);
    let v = this.v + clamp(target - this.v, -dt * 7, dt * 4);
    if (near) {
      // Decide just once which driver gets there first. Whoever waits rolls up to the line and brakes.
      const seconds = Math.max(dt, left / 5.2);
      // Even at the first sight of the truck, a driver past the line clears the crossing when there is time.
      if (!this.cross) this.first = u + seconds * this.v > 0 || (u > -stop && (!this.fresh || left >= 6));
      // A round can start mid-bend, away from the learner. Put a car already there on the nearer side of the gap.
      if (this.fresh && left < 6 && Math.abs(u) < stop) {
        this.x = mid + dir * (this.first ? stop : -stop);
        this.v = this.first ? speed : 0;
        this.cross = true; this.fresh = false;
        return;
      }
      if (this.first) v = Math.max(v, (stop - u) / seconds);
      else v = Math.min(v, Math.sqrt(14 * Math.max(0, -stop - u)), (-stop - u) / dt);
    } else if (Math.abs(error - speed * dt) < 0.015 && Math.abs(v - speed) < 0.1) v = error / dt;
    this.fresh = false; this.cross = near;
    this.x += dir * v * dt;
    this.v = Math.max(0, v);
  }
}
