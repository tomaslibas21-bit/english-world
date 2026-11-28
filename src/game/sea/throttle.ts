import { MathUtils } from "three";

/** Presentation envelope. The boat still receives the original input and the original pacer. */
export class SeaThrottleFeel {
  load = 0;

  step(input: number, dt: number) {
    const target = input > 0.15 ? MathUtils.clamp((input - 0.15) / 0.85, 0, 1) : 0;
    this.load = MathUtils.lerp(this.load, target, 1 - Math.exp(-dt / (target > this.load ? 0.14 : 0.23)));
    if (target === 0 && this.load < 0.002) this.load = 0;
  }
}

export const seaThrottleFov = (load: number, reduced: boolean) => load * (reduced ? 1 : 3);
export const seaThrottlePitch = (speed: number, max: number, load: number) =>
  34 + 26 * MathUtils.clamp(speed / max, 0, 1) + 9 * load;
