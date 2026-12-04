export const CHOOSE_WINDOW = 3;
export const FIRST_GATE_SECONDS = 7;
export const EARLY_GATE_PHRASES = true;
const PREVIEW_FADE = 0.18;
const PREVIEW_READING = 2;
const CATCH_UP = 1.12;
const STALL_SECONDS = 1.5;
const RIGHT_BEAT = 1;
const WRONG_PAUSE = 0.5;

export const DRIVE_SECONDS = 150;
export const ROAD_BOOST_SECONDS = 1.3;
export const HURRY_TO_GATE = 1.25;
export const HURRY_RAMP = 0.65;
export const HURRY_RECOVERY = 0.9;
export const ROAD_HURRY_SPEED = 68;
export const SEA_HURRY_SPEED = 46;
export const HURRY_ACCEL = 110;
export const HURRY_JERK = 600;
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
  readonly managedLoad?: boolean;
  stop(): void;
};

/** A clock in simulation seconds. Reading and failed clips use the estimate, active clips use their actual end. */
export class CueClock {
  elapsed = 0;
  end?: number;
  private movedAt = 0;
  private position = 0;
  private forecast: number;
  playbackFailed = false;

  readonly estimate: number;
  private readers = new Set<() => void>();

  // Readers use the same playback/fallback decision as the gate deadline.
  subscribe = (reader: () => void) => {
    this.readers.add(reader);
    return () => { this.readers.delete(reader); };
  };
  get readingTime() {
    if (this.end !== undefined) return Infinity;
    if (!this.playback) return this.elapsed;
    return this.playback.status === "loading" ? -1 : this.position;
  }

  constructor(estimate: number, private playback?: Playback) {
    this.estimate = playback?.duration ?? estimate;
    this.forecast = this.estimate;
  }

  get endsIn() { return this.end === undefined ? Math.max(0, this.forecast - this.elapsed) : 0; }
  get canChoose() { return !this.playback || this.playback.status !== "loading"; }

  step(dt: number) {
    this.elapsed += dt;
    if (this.end !== undefined) return;
    const clip = this.playback;
    if (clip?.status === "ended") {
      this.end = this.elapsed;
    } else if (!clip || clip.status === "unavailable") {
      if (clip) {
        this.playbackFailed = true;
        this.playback = undefined;
        this.forecast = clip.managedLoad ? this.elapsed : Math.max(this.forecast, this.elapsed);
      }
      if (this.elapsed >= this.forecast) this.end = this.forecast;
    } else {
      // The gate loader has its own deadline. Measure the playback stall only once it has a source.
      if (clip.managedLoad && clip.status === "loading") {
        this.movedAt = this.elapsed;
        this.forecast = this.elapsed + this.estimate;
      }
      if (clip.currentTime > this.position + 0.001) {
        this.position = clip.currentTime;
        this.movedAt = this.elapsed;
      }
      if (clip.duration !== undefined) this.forecast = this.movedAt + Math.max(0, clip.duration - this.position);
      if (this.elapsed - this.movedAt >= STALL_SECONDS) {
        this.playbackFailed = true;
        this.playback = undefined;
        clip.stop();
        // A late failure cannot consume an answer window before the cue is declared finished.
        this.forecast = Math.max(this.elapsed, clip.duration ?? this.estimate);
        if (this.elapsed >= this.forecast) this.end = this.forecast;
      }
    }
    this.readers.forEach((read) => read());
  }
}

/** Drawing starts the fade and acknowledges the first fully readable frame. Only ride steps spend that time. */
export class GatePreview {
  private age = 0;
  private readableFor = 0;
  private settled = false;
  private readableAtLastStep = false;
  private fadeStartedAt?: number;

  constructor(readonly startCue: () => CueClock, private readonly keepOpeningFade = false) {}

  present(legible: boolean, reduced: boolean, now: number) {
    if (legible) this.fadeStartedAt ??= now;
    if (this.fadeStartedAt === undefined) return 0;
    let elapsed = now - this.fadeStartedAt;
    // Cold road entry and retry can still stall after shader warmup. Keep a visible
    // intermediate frame in that case. Later gates always keep their original deadline.
    if (this.keepOpeningFade && !reduced && this.age === 0 && elapsed >= PREVIEW_FADE) {
      elapsed = PREVIEW_FADE / 2;
      this.fadeStartedAt = now - elapsed;
    }
    this.age = reduced ? PREVIEW_FADE : Math.max(this.age, elapsed);
    const progress = this.age >= PREVIEW_FADE - 1e-8 ? 1 : this.age / PREVIEW_FADE;
    this.settled = legible && progress === 1;
    return Math.max(0.06, 1 - (1 - progress) ** 3);
  }

  step(dt: number) {
    if (dt <= 0) return;
    // The first step after a settled draw spans work done before that frame could paint.
    if (this.settled && this.readableAtLastStep) this.readableFor += dt;
    this.readableAtLastStep = this.settled;
  }

  get ready() { return this.readableFor >= PREVIEW_READING - 1e-8; }
  get remaining() {
    return Math.max(0, PREVIEW_READING - this.readableFor) + Math.max(0, PREVIEW_FADE - this.age);
  }
}

export class GatePacer {
  readonly distance: number;
  speed = 0;
  limit = Infinity;
  replay?: CueClock;
  hurrying = false;
  private accelerator = false;
  private heldSeconds = 0;
  private elapsed = 0;
  private cueStarted: boolean;
  private eligible = false;

  constructor(position: number, readonly pace: number, public cue: CueClock, private readonly lead = 0,
    readonly preview?: GatePreview) {
    this.cueStarted = !preview;
    const reading = preview && lead === 0 ? preview.remaining : 0;
    this.distance = position + pace * Math.max(lead, reading + cue.estimate + CHOOSE_WINDOW);
  }

  get hasCue() { return this.cueStarted; }
  get canChoose() { return this.cueStarted && (!this.preview || this.cue.canChoose); }

  setAccelerator(held: boolean) {
    this.accelerator = held;
    if (!held) {
      this.heldSeconds = 0;
      this.hurrying = false;
    }
  }

  hurry() {
    if (!this.canChoose) return;
    this.setAccelerator(true);
    this.hurrying = true;
  }

  speedBonus(crossingSpeed: number) {
    return this.hurrying && crossingSpeed > this.pace * CATCH_UP;
  }

  repeat(cue: CueClock) {
    // Once the question has needed text, keep it visible through further replay attempts.
    cue.playbackFailed = this.cue.playbackFailed || (this.replay?.playbackFailed ?? false);
    this.replay = cue;
    return cue;
  }

  step(dt: number, position: number, allowCue = true, previewDt = dt) {
    if (dt <= 0) return;
    this.elapsed += dt;
    if (this.accelerator && (!this.preview || (this.eligible && this.canChoose))) {
      this.heldSeconds += dt;
      if (this.heldSeconds >= 0.12) this.hurrying = true;
    }
    this.preview?.step(previewDt);
    if (this.cueStarted) this.cue.step(dt);
    else if (allowCue && this.preview?.ready) {
      this.cue = this.preview.startCue();
      this.cueStarted = true;
    }
    this.eligible = this.canChoose;
    this.replay?.step(dt);
    const cueLeft = this.cue.end === undefined ? this.cue.endsIn + CHOOSE_WINDOW
      : this.cue.end + CHOOSE_WINDOW - this.cue.elapsed;
    const previewLeft = this.cueStarted ? 0 : Math.max(dt, this.preview?.remaining ?? 0);
    const lookAhead = Math.max(0, cueLeft + previewLeft, this.lead - this.elapsed);
    const left = Math.max(0, this.distance - position);
    // Aim at the deadline. The vehicle eases toward this speed, with a hard ceiling as a last line of defense.
    this.speed = Math.min(this.pace * CATCH_UP, left / Math.max(dt, lookAhead + dt));
    this.limit = Math.min(this.pace * CATCH_UP, left / (lookAhead + dt));
  }

  crossed(position: number) {
    return position >= this.distance - 1e-6 && (this.hurrying ||
      (this.cue.end !== undefined && this.elapsed + 1e-8 >= this.lead &&
        this.cue.elapsed + 1e-8 >= this.cue.end + CHOOSE_WINDOW));
  }

  debug(position: number, speed: number) {
    return { cueEndsIn: this.cue.endsIn, gateIn: speed > 0 ? (this.distance - position) / speed : Infinity, window: CHOOSE_WINDOW };
  }
}

/** Cubic velocity with a matched initial acceleration, zero final acceleration and exact distance. */
class SpeedRamp {
  private readonly quadratic: number;
  private readonly cubic: number;

  constructor(readonly from: number, readonly to: number, readonly initialAccel: number, readonly duration: number) {
    const change = to - from, slope = initialAccel * duration;
    this.quadratic = 3 * change - 2 * slope;
    this.cubic = slope - 2 * change;
  }

  speed(time: number) {
    if (time >= this.duration) return this.to;
    const t = time / this.duration;
    return this.from + t * (this.initialAccel * this.duration + t * (this.quadratic + t * this.cubic));
  }

  accel(time: number) {
    if (time >= this.duration) return 0;
    const t = time / this.duration;
    return this.initialAccel + t * (2 * this.quadratic + 3 * t * this.cubic) / this.duration;
  }

  get peakAccel() {
    const t = Math.max(0, Math.min(1, -this.quadratic / (3 * this.cubic) || 0));
    return Math.max(Math.abs(this.initialAccel), Math.abs(this.accel(t * this.duration)));
  }

  get peakJerk() {
    return Math.max(Math.abs(2 * this.quadratic), Math.abs(2 * this.quadratic + 6 * this.cubic)) / this.duration ** 2;
  }

  distance(time: number) {
    const t = Math.min(1, time / this.duration), elapsed = t * this.duration;
    return elapsed * (this.from + t * (this.initialAccel * this.duration / 2 + t * (this.quadratic / 3 + t * this.cubic / 4)))
      + (time - elapsed) * this.to;
  }
}

function limitedSpeedRamp(from: number, to: number, accel: number, duration: number) {
  let ramp = new SpeedRamp(from, to, accel, duration);
  while (ramp.peakAccel > Math.max(HURRY_ACCEL, Math.abs(accel)) + 1e-6 || ramp.peakJerk > HURRY_JERK) {
    duration *= 1.05;
    ramp = new SpeedRamp(from, to, accel, duration);
  }
  return ramp;
}

function hurryLeg(left: number, speed: number, accel: number, maxSpeed: number) {
  const peak = Math.min(maxSpeed, Math.max(speed,
    (left - speed * HURRY_RAMP / 2 - accel * HURRY_RAMP ** 2 / 12) / (HURRY_TO_GATE - HURRY_RAMP / 2)));
  const ramp = limitedSpeedRamp(speed, peak, accel, HURRY_RAMP);
  // A close gate can fall inside the ramp. Preserve its exact crossing time and acceleration.
  let low = 0, high = ramp.duration + Math.max(0, left - ramp.distance(ramp.duration)) / peak;
  for (let i = 0; i < 45; i++) {
    const mid = (low + high) / 2;
    if (ramp.distance(mid) < left) low = mid;
    else high = mid;
  }
  return { ramp, age: 0, end: high, recovery: false };
}

export class HurryDrive {
  private leg?: { ramp: SpeedRamp; age: number; end: number; recovery: boolean };
  private strength = 0;
  feel = 0;
  get active() { return this.leg !== undefined; }
  constructor(private readonly kind: "road" | "sea" = "sea") {}

  step(dt: number, left: number | undefined, speed: number, accel: number, cruise: number, held = true) {
    if (this.leg && !this.leg.recovery && !held) {
      const ramp = limitedSpeedRamp(speed, cruise, accel, HURRY_RECOVERY);
      this.leg = { ramp, age: 0, end: ramp.duration, recovery: true };
    }
    if (!this.leg) {
      if (left === undefined || left <= 1e-6 || dt <= 0) return;
      const maxSpeed = this.kind === "road" ? ROAD_HURRY_SPEED : SEA_HURRY_SPEED;
      this.leg = hurryLeg(left, speed, accel, maxSpeed);
      this.strength = Math.min(1, Math.max(0, (this.leg.ramp.to - speed) / (cruise * 1.8)));
    }
    const leg = this.leg;
    let crossAt: number | undefined, crossingSpeed: number | undefined;
    let distance = 0;
    if (!leg.recovery && leg.age + dt >= leg.end - 1e-9) {
      crossAt = Math.max(0, Math.min(dt, leg.end - leg.age));
      distance = leg.ramp.distance(leg.end) - leg.ramp.distance(leg.age);
      const speed = crossingSpeed = leg.ramp.speed(leg.end), accel = leg.ramp.accel(leg.end);
      const ramp = limitedSpeedRamp(speed, cruise, accel, HURRY_RECOVERY);
      this.leg = { ramp, age: 0, end: ramp.duration, recovery: true };
    }
    const motion = this.leg;
    const age = motion.age + dt - (crossAt ?? 0);
    distance += motion.ramp.distance(age) - motion.ramp.distance(motion.age);
    motion.age = age;
    const progress = Math.min(1, age / motion.ramp.duration);
    const eased = progress * progress * (3 - 2 * progress);
    this.feel = this.strength * (motion.recovery ? 1 - eased : eased);
    if (motion.recovery && age >= motion.end) this.leg = undefined;
    return { speed: motion.ramp.speed(age), accel: motion.ramp.accel(age), distance, crossAt, crossingSpeed };
  }
}

export class GateFeedback {
  elapsed = 0;
  cue?: CueClock;
  private endedAt?: number;
  private start?: () => CueClock;

  constructor(private correct: boolean, start?: () => CueClock, private delay = 0, private rest = correct ? 0 : WRONG_PAUSE) {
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
      Math.max(this.correct ? RIGHT_BEAT : 0, this.endedAt + this.rest);
  }
}

// Short cues yield more gates within the same run time.
export function estimatedGatesLeft(seconds: number, phrase: boolean, index: number) {
  const cue = phrase ? 2.6 : index >= 7 ? 2.8 : 1.15;
  return Math.max(1, Math.ceil(seconds / (cue + CHOOSE_WINDOW + 1.3)));
}
