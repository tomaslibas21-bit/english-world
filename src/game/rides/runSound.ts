export const RUN_SOUNDS = {
  car: "road/road-engine-loop.mp3",
  wind: "road/road-wind-loop.mp3",
  arch: "road/gate-whoosh.mp3",
  boost: "road/boost-ignite.mp3",
  right: "road/right-chime.mp3",
  wrong: "road/wrong-thunk.mp3",
  checkpoint: "road/checkpoint-rise.mp3",
  finish: "road/finish-fanfare.mp3",
  music: "road/road-music-loop.mp3",
  boat: "sea/boat-motor-loop.mp3",
  water: "sea/water-lap-loop.mp3",
  gull1: "sea/seabirds-gull-1.mp3",
  gull2: "sea/seabirds-gull-2.mp3",
} as const;

export type RunSound = keyof typeof RUN_SOUNDS;
export type RideGame = "road" | "sea";
export const RIDE_SOUNDS: Record<RideGame, readonly RunSound[]> = {
  road: ["car", "wind", "arch", "boost", "right", "wrong", "checkpoint", "finish", "music"],
  sea: ["boat", "water", "gull1", "gull2", "arch", "right", "wrong"],
};

const DUCK_RAMP = 0.12;
const DUCK_HOLD = 0.3;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const dbGain = (db: number) => 10 ** (db / 20);
export const roadChimeRate = (streak: number) => 2 ** (Math.max(0, Math.min(8, Math.floor(streak))) / 12);

/** Track the ramp in dB so a second cue can interrupt recovery without a jump in gain. */
export class RideDucking {
  private listening = false;
  private attackAt = -Infinity;
  private from = 0;
  private releaseAt = -Infinity;

  cue(playing: boolean, at: number) {
    if (playing === this.listening) return false;
    this.listening = playing;
    if (playing) {
      this.from = this.amount(at);
      this.attackAt = at;
      this.releaseAt = Infinity;
    } else this.releaseAt = at + DUCK_HOLD;
    return true;
  }

  /** Keep the attack and release on a new audio clock when the ride output is rebuilt. */
  rebase(previousTime: number, nextTime: number) {
    const shift = nextTime - previousTime;
    this.attackAt += shift;
    this.releaseAt += shift;
  }

  private amount(at: number) {
    if (at >= this.releaseAt) return 1 - clamp01((at - this.releaseAt) / DUCK_RAMP);
    return this.from + (1 - this.from) * clamp01((at - this.attackAt) / DUCK_RAMP);
  }

  schedule(param: AudioParam, db: number, at: number) {
    const quiet = dbGain(db);
    param.cancelScheduledValues(at);
    param.setValueAtTime(dbGain(db * this.amount(at)), at);
    if (this.attackAt + DUCK_RAMP > at && this.amount(at) < 1) {
      param.exponentialRampToValueAtTime(quiet, this.attackAt + DUCK_RAMP);
    }
    if (Number.isFinite(this.releaseAt) && this.releaseAt + DUCK_RAMP > at) {
      if (this.releaseAt > at) param.setValueAtTime(quiet, this.releaseAt);
      param.exponentialRampToValueAtTime(1, this.releaseAt + DUCK_RAMP);
    }
  }
}
