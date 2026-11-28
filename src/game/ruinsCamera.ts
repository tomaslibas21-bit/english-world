import { Vector3 } from "three";
import { smoothstep } from "./movement";

const APPROACH = 2;
const REVEAL_SECONDS = 0.8;

export interface Summit {
  x: number;
  topZ: number;
  height: number;
  onLanding: boolean;
  wide: boolean;
}

type CameraSpace = {
  free(from: Vector3, to: Vector3): number;
  inside(point: Vector3): boolean;
};

/** A clear three-quarter view, established on the treads before the sea comes into view. */
export class RuinsSummitView {
  readonly position = new Vector3();
  readonly look = new Vector3();
  private readonly feet = new Vector3();
  private readonly door = new Vector3();
  private offset = 0;
  private reveal = 0;
  private released = false;
  weight = 0;

  release() {
    if (this.weight > 0) this.released = true;
    this.weight = 0;
  }

  update(dt: number, walker: Vector3, summit: Summit | undefined, space: CameraSpace | undefined, manual: boolean) {
    const remaining = summit ? walker.z - summit.topZ : Infinity;
    if (!summit || (!summit.onLanding && remaining >= APPROACH)) {
      this.released = false;
      this.offset = this.reveal = this.weight = 0;
      return;
    }
    if (manual) this.released = true;
    if (this.released) {
      this.weight = 0;
      return;
    }

    const back = summit.wide ? 8.6 : 7.9;
    const side = summit.wide ? 5.6 : 4.1;
    if (!this.offset) {
      // Check the final tread as well as the approach so the side stays fixed through the landing.
      this.feet.set(walker.x, summit.height + 0.35, summit.topZ);
      this.door.set(summit.x, summit.height + 0.95, summit.topZ - 1.18);
      this.offset = [side, -side, side * 0.65, -side * 0.65].find((offset) => {
        this.position.set(walker.x + offset, summit.height + 3.4, summit.topZ + back);
        return !space || (!space.inside(this.position) && space.free(this.feet, this.position) > 0.97
          && space.free(this.door, this.position) > 0.97);
      }) ?? side;
    }
    this.weight = 1 - smoothstep(0.42, APPROACH, remaining);
    this.reveal = summit.wide && summit.onLanding ? Math.min(REVEAL_SECONDS, this.reveal + dt)
      : Math.max(0, this.reveal - dt);
    const sea = smoothstep(0, REVEAL_SECONDS, this.reveal);
    this.position.set(walker.x + this.offset, walker.y + 3.4 + 0.45 * sea, walker.z + back + 0.65 * sea);
    // Keep the learner's feet above the touch joystick on the upright screen.
    const eyeLine = summit.wide ? 1.27 : 0.87;
    const sideLead = summit.wide ? 0.42 + 2.35 * sea : 0.14;
    this.look.set(summit.x + Math.sign(this.offset) * sideLead,
      walker.y + eyeLine + 0.12 * sea, walker.z - 1.6 - 0.42 * sea);
  }
}
