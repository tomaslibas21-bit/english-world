// Both ramps and the hold advance with the game clock. The swap happens at the crest.
const DEFAULT_FADE = { ramp: 0.3, peak: 1 };
type FadeProfile = { ramp: number; peak: number };

export class FrameFade {
  private fade: { time: number; end: number; profile: FadeProfile; swap?: () => void } | null = null;

  constructor(private opacity: (value: number) => void) {}

  get active() { return this.fade !== null; }

  start(swap: () => void, hold = 0.12, profile: FadeProfile | number = DEFAULT_FADE) {
    const fade = typeof profile === "number" ? { ramp: profile, peak: DEFAULT_FADE.peak } : profile;
    this.fade = { time: 0, end: 2 * fade.ramp + hold, profile: fade, swap };
    this.opacity(0);
  }

  update(dt: number) {
    const fade = this.fade;
    if (!fade) return;
    fade.time += dt;
    const { ramp, peak } = fade.profile;
    if (fade.swap && fade.time >= ramp) {
      this.opacity(peak);
      const swap = fade.swap;
      fade.swap = undefined;
      swap();
      return;
    }
    if (fade.time >= fade.end) {
      this.clear();
      return;
    }
    this.opacity(peak * Math.min(1, fade.time / ramp, (fade.end - fade.time) / ramp));
  }

  clear() {
    if (!this.fade) return;
    this.fade = null;
    this.opacity(0);
  }
}
