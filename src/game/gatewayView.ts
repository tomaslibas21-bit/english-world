import { Vector3 } from "three";
import { smoothstep } from "./movement";

export interface Gateway {
  x: number;
  z: number;
  halfWidth: number;
}

const BACK = 2.5;
const RELEASE = 0.35;

/** Hold the lens low and to one side as its arm crosses the gateway. */
export class GatewayView {
  readonly position = new Vector3();
  readonly look = new Vector3();
  weight = 0;
  private remaining = 0;

  update(dt: number, walker: Vector3, gate: Gateway | undefined, westward: boolean) {
    if (!gate) {
      this.weight = this.remaining = 0;
      return;
    }

    const fromGate = walker.x - gate.x;
    const inPassage = fromGate >= -BACK - 0.85 && fromGate < 5.5
      && Math.abs(walker.z - gate.z) < gate.halfWidth + 0.3;
    if (inPassage && (westward || this.remaining > 0)) {
      this.weight = 1 - smoothstep(2.2, 5.5, fromGate);
      this.remaining = this.weight * RELEASE;
    } else {
      this.remaining = Math.max(0, this.remaining - dt);
      this.weight = smoothstep(0, RELEASE, this.remaining);
    }

    const cameraX = walker.x + BACK;
    const shoulder = Math.min(0.88, gate.halfWidth * 0.88)
      + 0.75 * smoothstep(0.8, 2.1, gate.x - cameraX);
    this.position.set(cameraX, walker.y + 2.22, gate.z + shoulder);
    this.look.set(walker.x - 2.8, walker.y + 0.58, walker.z + 0.18);
  }
}
