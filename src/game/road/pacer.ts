export const CHOOSE_WINDOW = 3;
const CATCH_UP = 1.12;
const STALL_SECONDS = 1.5;
const RIGHT_BEAT = 1;
const WRONG_PAUSE = 0.5;

export const DRIVE_SECONDS = 150;
export const ROAD_BOOST_SECONDS = 1.3;
export const roadCruise = (elapsed: number) => 21 + 10 * Math.min(1, elapsed / DRIVE_SECONDS);
export const roadDesiredSpeed = (cruise: number, throttle: number, brake: boolean, wobble: number, boosted: boolean) =>
  cruise * (1 + throttle * 0.075 - (brake ? 0.11 : 0) - wobble * 0.18) + (boosted ? 8 : 0);
export const readingCue = (sentence: string) => Math.min(4.5, 0.9 + 0.28 * sentence.trim().split(/\s+/).length);
export const wordCue = (text: string, duration: number | null, slow: boolean) => {
  const stretch = slow ? 0.82 : 1;
  return duration === null ? Math.min(3, (0.9 + 0.07 * text.length) / stretch) : duration / stretch;
};
export const phraseCue = (text: string) => 0.5 + 0.075 * text.length;

type Playback = {
  readonly status: "loading" | "playing" | "ended" | "unavailable";
  readonly currentTime: number;
  readonly duration?: number;
  stop(): void;
};

/** A clock in simulation seconds. Reading and failed clips use the estimate, active clips use their actual end. */
export class CueClock {
  elapsed = 0;
  end?: number;
  private movedAt = 0;
  private position = 0;
  private forecast: number;

  readonly estimate: number;

  constructor(estimate: number, private playback?: Playback) {
    this.estimate = playback?.duration ?? estimate;
    this.forecast = this.estimate;
  }

  get endsIn() { return this.end === undefined ? Math.max(0, this.forecast - this.elapsed) : 0; }

  step(dt: number) {
    this.elapsed += dt;
    if (this.end !== undefined) return;
    const clip = this.playback;
    if (clip?.status === "ended") {
      this.end = this.elapsed;
    } else if (!clip || clip.status === "unavailable") {
      if (clip) {
        this.playback = undefined;
        this.forecast = Math.max(this.forecast, this.elapsed);
      }
      if (this.elapsed >= this.forecast) this.end = this.forecast;
    } else {
      if (clip.currentTime > this.position + 0.001) {
        this.position = clip.currentTime;
        this.movedAt = this.elapsed;
      }
      if (clip.duration !== undefined) this.forecast = this.movedAt + Math.max(0, clip.duration - this.position);
      if (this.elapsed - this.movedAt >= STALL_SECONDS) {
        this.playback = undefined;
        clip.stop();
        // A late failure cannot consume an answer window before the cue is declared finished.
        this.forecast = Math.max(this.elapsed, clip.duration ?? this.estimate);
        if (this.elapsed >= this.forecast) this.end = this.forecast;
      }
    }
  }
}

export class GatePacer {
  readonly distance: number;
  speed = 0;
  limit = Infinity;

  constructor(position: number, readonly pace: number, readonly cue: CueClock) {
    this.distance = position + pace * (cue.estimate + CHOOSE_WINDOW);
  }

  step(dt: number, position: number) {
    if (dt <= 0) return;
    this.cue.step(dt);
    const lookAhead = this.cue.end === undefined ? this.cue.endsIn + CHOOSE_WINDOW
      : Math.max(0, this.cue.end + CHOOSE_WINDOW - this.cue.elapsed);
    const left = Math.max(0, this.distance - position);
    // Aim at the deadline. The vehicle eases toward this speed, with a hard ceiling as a last line of defense.
    this.speed = Math.min(this.pace * CATCH_UP, left / Math.max(dt, lookAhead + dt));
    this.limit = Math.min(this.pace * CATCH_UP, left / (lookAhead + dt));
  }

  crossed(position: number) {
    return this.cue.end !== undefined && this.cue.elapsed + 1e-8 >= this.cue.end + CHOOSE_WINDOW
      && position >= this.distance - 1e-6;
  }

  debug(position: number, speed: number) {
    return { cueEndsIn: this.cue.endsIn, gateIn: speed > 0 ? (this.distance - position) / speed : Infinity, window: CHOOSE_WINDOW };
  }
}

export class GateFeedback {
  elapsed = 0;
  private cue?: CueClock;
  private endedAt?: number;
  private start?: () => CueClock;

  constructor(private correct: boolean, start?: () => CueClock, private delay = 0) {
    this.start = start;
    if (!start) this.endedAt = 0;
    else if (delay === 0) this.step(0);
  }

  step(dt: number) {
    this.elapsed += dt;
    if (this.start && this.elapsed >= this.delay) {
      this.cue = this.start();
      this.start = undefined;
      return false;
    }
    this.cue?.step(dt);
    if (this.cue?.end !== undefined) this.endedAt ??= this.elapsed;
    return this.endedAt !== undefined && this.elapsed + 1e-8 >=
      (this.correct ? Math.max(RIGHT_BEAT, this.endedAt) : this.endedAt + WRONG_PAUSE);
  }
}

// Short cues yield more gates within the same run time.
export function estimatedGatesLeft(seconds: number, phrase: boolean, index: number) {
  const cue = phrase ? 2.6 : index >= 7 ? 2.8 : 1.15;
  return Math.max(1, Math.ceil(seconds / (cue + CHOOSE_WINDOW + 1.3)));
}
