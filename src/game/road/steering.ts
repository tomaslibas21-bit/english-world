import { MathUtils } from "three";
import type { ModeFrame } from "../kit/modes";
import type { Pose } from "./ghost";
import { LaneSteering, roadStick } from "./laneGlide";
import { center, laneAt, laneOffset, RAMP_LENGTH, RAMP_RISE, ROAD_HALF, type Feature, type Track } from "./track";
import { HurryDrive, ROAD_BOOST_SECONDS, roadCruise, roadDesiredSpeed, type GatePacer } from "./pacer";

const { clamp, lerp } = MathUtils;
const ease = (dt: number, strength: number) => 1 - Math.exp(-dt * strength);
const GRAVITY = 17;
const TAKEOFF_SPEED = 4.55;
const LANE_YAW_GAIN = 0.10;
export const ROAD_STEER_YAW = 0.15;
export { roadStick };

export class RoadCar {
  s = 0;
  private readonly glide = new LaneSteering(laneAt, laneOffset);
  private readonly hurry = new HurryDrive("road");
  speed = 21;
  acceleration = 0;
  crossingLane?: number;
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
  private driftYaw = 0;
  private vertical = 0;

  private ramp?: Feature;

  private readonly motion = { changed: false, drifting: false, pace: 0, groundDistance: 0 };

  get pose(): Pose { return this.readPose([0, 0, 0, 0]); }
  get x() { return this.glide.x; }
  set x(value) { this.glide.place(value); }
  get slide() { return this.glide.velocity; }
  set slide(value) { this.glide.velocity = value; }
  get lean() { return -0.00035 * this.glide.acceleration; }
  crossingSpeed = 0;
  get hurryFeel() { return this.hurry.feel; }
  get hurrying() { return this.hurry.active; }

  nudge(direction: number) { this.glide.nudge(direction); }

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
    if (!this.hurry.active) this.speed *= 0.8;
    this.hit = true;
  }

  drive({ dt, x, y, brake }: ModeFrame, time: number, track: Track, target?: number, approach?: GatePacer, coast = false, bumper = 0) {
    const s0 = this.s, x0 = this.x, hadBoost = this.boost > 0;
    this.landed = this.hit = false;
    const steer = coast ? 0 : roadStick(x);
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
    const hurry = this.hurry.step(dt, approach?.hurrying ? approach.distance - this.s - bumper : undefined, this.speed, this.acceleration, cruise,
      !approach || approach.hurrying || !approach.hasCue);
    this.crossingSpeed = hurry?.crossingSpeed ?? 0;
    if (hurry && (!approach || approach.hurrying || this.s + hurry.distance < approach.distance - bumper)) {
      this.speed = hurry.speed;
      this.acceleration = hurry.accel;
      this.s += hurry.distance;
    } else {
      const speed = Math.min(lerp(this.speed, approach?.speed ?? want, ease(dt, approach ? 10 : this.boost > 0 ? 15 : 4.5)), approach?.limit ?? Infinity);
      if (dt > 0) this.acceleration = (speed - this.speed) / dt;
      this.speed = speed;
      this.s += speed * dt;
    }
    this.crossingLane = this.glide.drive(dt, steer, approach ? laneOffset(2) : ROAD_HALF - 0.55, hurry?.crossAt, target);
    this.driftYaw = lerp(this.driftYaw, drifting ? 1 : 0, ease(dt, 12));
    this.yaw = -ROAD_STEER_YAW * Math.tanh(this.slide * (LANE_YAW_GAIN + 0.055 * this.driftYaw));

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
