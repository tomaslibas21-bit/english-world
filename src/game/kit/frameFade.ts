// The scene changes at full opacity. Both ramps and the hold advance with the game clock.
const RAMP = 0.3;
const HOLD = 0.12;

export class FrameFade {
  private fade: { time: number; ramp: number; end: number; swap?: () => void } | null = null;

  constructor(private opacity: (value: number) => void) {}

  get active() { return this.fade !== null; }

  start(swap: () => void, hold = HOLD, ramp = RAMP) {
    this.fade = { time: 0, ramp, end: 2 * ramp + hold, swap };
    this.opacity(0);
  }

  update(dt: number) {
    const fade = this.fade;
    if (!fade) return;
    fade.time += dt;
    if (fade.swap && fade.time >= fade.ramp) {
      this.opacity(1);
      const swap = fade.swap;
      fade.swap = undefined;
      swap();
      return;
    }
    if (fade.time >= fade.end) {
      this.clear();
      return;
    }
    this.opacity(Math.min(1, fade.time / fade.ramp, (fade.end - fade.time) / fade.ramp));
  }

  clear() {
    if (!this.fade) return;
    this.fade = null;
    this.opacity(0);
  }
}
