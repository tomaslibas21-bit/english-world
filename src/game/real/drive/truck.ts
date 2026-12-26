// The loudspeaker pickup. TownAds alone decides when it comes, where it drives and when it calls.
import type { Tier } from "../materials";
import { rack } from "./rack";
import type { Car } from "./garage";

export type TruckPose = Readonly<{ x: number; z: number; h: number; calling: boolean }>;

export class Truck {
  rack?: ReturnType<typeof rack>;
  pose: TruckPose | null = null;
  speed = 0;
  fade = 0;
  private at = 0;

  step(dt: number, now: TruckPose | null, time = this.at + dt) {
    // The street does not draw indoors. A truck that left while we were inside has already faded away.
    const last = this.pose, elapsed = Math.max(dt, time - this.at);
    this.at = time;
    if (now) {
      const d = last ? Math.hypot(now.x - last.x, now.z - last.z) : 0;
      // Measure the way actually made, even when the game's clock and the camera's disagree.
      this.speed = dt > 0 && d < 2 ? d / dt : 0;
      this.pose = now;
      this.fade = Math.min(1, this.fade + dt / 0.65);
    } else {
      this.speed = 0;
      this.fade = Math.max(0, this.fade - elapsed / 0.55);
      if (!this.fade) this.pose = null;
    }
  }

  dress(c: Car, tier: Tier) {
    // A resprayed door, sun and dust. This owner carries fruit, with no board on the roof.
    c.own?.(0.33, 0.61, 0.92);
    c.band?.(0.94, "#ffe4af");
    this.rack = rack(tier, c.body);
  }
}
