import { MathUtils } from "three";
import type { ModeFrame } from "../kit/modes";
import type { Pose } from "./ghost";
import { center, laneAt, laneOffset, RAMP_LENGTH, RAMP_RISE, ROAD_HALF, type Feature, type Track } from "./track";
import { ROAD_BOOST_SECONDS, roadCruise, roadDesiredSpeed, type GatePacer } from "./pacer";

const { clamp, lerp } = MathUtils;
const ease = (dt: number, strength: number) => 1 - Math.exp(-dt * strength);
const GRAVITY = 17;
const TAKEOFF_SPEED = 4.55;
const DEAD_ZONE = 0.12;
export const roadStick = (x: number) => Math.sign(x) * (clamp((Math.abs(x) - DEAD_ZONE) / (1 - DEAD_ZONE), 0, 1) ** 1.35);

export class RoadCar {
  s = 0;
  x = 0;
  speed = 21;
  slide = 0;
  yaw = 0;
  drift = 0;
  boost = 0;
  wobble = 0;
  height = 0;
  landed = false;
  hit = false;
  boosted = false;
  braking = false;
  drifting = false;
  suspension = 0;
  private reversal = 0;
  private reversalSide = 0;
  private vertical = 0;

  private ramp?: Feature;
  private settling?: number;

  private readonly motion = { changed: false, drifting: false, pace: 0, groundDistance: 0 };

  get pose(): Pose { return this.readPose([0, 0, 0, 0]); }

  readPose(out: Pose) {
    out[0] = this.s;
    out[1] = this.x;
    out[2] = this.height;
    out[3] = this.yaw;
    return out;
  }

  stumble(force = false) {
    if (!force && this.wobble > 0.52) return;
    this.wobble = 0.8;
    this.speed *= 0.8;
    this.hit = true;
  }

  drive({ dt, x, y, brake }: ModeFrame, time: number, track: Track, target?: number, approach?: GatePacer, coast = false) {
    const s0 = this.s, x0 = this.x, hadBoost = this.boost > 0;
    this.landed = this.hit = false;
    const steer = coast ? 0 : roadStick(x);
    if (steer) this.settling = undefined;
    else if (target !== undefined) this.settling = target;
    this.braking = brake && !coast;
    const drifting = this.drifting = this.braking && Math.abs(steer) > 0.13 && this.speed > 10;
    this.boost = Math.max(0, this.boost - dt);
    if (drifting) this.drift += dt;
    else if (!brake) {
      if (this.drift > 0.62) this.boost = ROAD_BOOST_SECONDS;
      this.drift = 0;
    }
    this.wobble = Math.max(0, this.wobble - dt);
    const cruise = roadCruise(time);
    const want = coast ? cruise * 0.48 : roadDesiredSpeed(cruise, y, brake, this.wobble, this.boost > 0);
    this.speed = Math.min(lerp(this.speed, approach?.speed ?? want, ease(dt, approach ? 10 : this.boost > 0 ? 15 : 4.5)), approach?.limit ?? Infinity);
    this.s += this.speed * dt;
    const goal = steer ? this.x : this.settling ??= laneOffset(laneAt(this.x));
    const remaining = goal - this.x;
    const sideSpeed = steer ? steer * (drifting ? 9 : 10) : clamp(remaining * 4.65, -10, 10);
    const direction = Math.sign(sideSpeed);
    if (direction !== 0 && direction !== this.reversalSide && Math.abs(sideSpeed) > 2 && this.slide * direction < -2 && this.height < 0.04) {
      this.reversal = 0.16;
      this.reversalSide = direction;
    }
    this.reversal = Math.max(0, this.reversal - dt);
    this.suspension = -this.reversalSide * Math.sin(Math.PI * this.reversal / 0.16);
    if (!this.reversal && direction) this.reversalSide = direction;
    this.slide = lerp(this.slide, sideSpeed, ease(dt, drifting ? 3.8 : 1 / 0.07));
    this.yaw = lerp(this.yaw, -0.030 * this.slide * (drifting ? 1.8 : 1), ease(dt, 23));
    const planned = this.x + this.slide * dt;
    const limit = approach ? Math.max(laneOffset(2), Math.abs(this.x)) : ROAD_HALF - 0.55;
    this.x = clamp(planned, -limit, limit);
    if (Math.abs(planned) > limit) {
      if (!approach && Math.abs(this.slide) > 3.8) this.stumble();
      this.slide = 0;
    }

    if (!this.ramp && (this.height > 0 || this.vertical !== 0)) {
      this.height += this.vertical * dt;
      this.vertical -= GRAVITY * dt;
      if (this.height <= 0) {
        this.height = 0;
        this.vertical = 0;
        this.landed = true;
      }
    }
    let changed = false;
    for (const { features } of track.pieces.values()) for (const feature of features) {
      const contact = feature.kind === "ramp" ? feature.s - RAMP_LENGTH / 2 : feature.s;
      if (feature.hit || contact < s0 || contact >= this.s) continue;
      const crossing = Math.abs(this.x - feature.x);
      if (crossing > (feature.kind === "boost" || feature.kind === "ramp" ? 1.52 : 1.25) || this.height > 0.72) continue;
      feature.hit = changed = true;
      if (feature.kind === "boost") this.boost = ROAD_BOOST_SECONDS;
      else if (feature.kind === "ramp") this.ramp = feature;
      else this.stumble();
    }
    if (this.ramp) {
      const lip = this.ramp.s + RAMP_LENGTH / 2;
      this.height = RAMP_RISE * clamp(1 + (this.s - lip) / RAMP_LENGTH, 0, 1);
      if (this.s >= lip) {
        const airTime = (this.s - lip) / this.speed;
        this.height += (TAKEOFF_SPEED - GRAVITY * airTime / 2) * airTime;
        this.vertical = TAKEOFF_SPEED - GRAVITY * airTime;
        this.ramp = undefined;
      }
    }
    const groundDistance = Math.hypot(this.s - s0, center(this.s) + this.x - center(s0) - x0);
    this.boosted = !hadBoost && this.boost > 0;
    this.motion.changed = changed;
    this.motion.drifting = drifting;
    this.motion.pace = this.speed / (cruise + 3);
    this.motion.groundDistance = groundDistance;
    return this.motion;
  }
}
