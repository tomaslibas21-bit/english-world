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
const LANE_ACCEL = 80;
const LANE_RESPONSE = 30;
const LANE_SPEED = 18;
const LANE_YAW_GAIN = 0.10;
const CONTINUE_DISTANCE = 2;
export const ROAD_STEER_YAW = 0.15;
export const roadStick = (x: number) => Math.sign(x) * (clamp((Math.abs(x) - DEAD_ZONE) / (1 - DEAD_ZONE), 0, 1) ** 1.35);
const STICK_ENGAGE = roadStick(0.35);
const STICK_RELEASE = roadStick(0.20);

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
  private lateralAccel = 0;
  private driftYaw = 0;
  private vertical = 0;

  private ramp?: Feature;
  private stickDirection = 0;
  private laneTarget?: number;
  private glideTarget?: number;
  private pushAccel = 0;
  private pushTime = 0;
  private cruiseTime = 0;
  private brakeTime = 0;

  private readonly motion = { changed: false, drifting: false, pace: 0, groundDistance: 0 };

  get pose(): Pose { return this.readPose([0, 0, 0, 0]); }
  get lean() { return -0.00035 * this.lateralAccel; }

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

  private steer(dt: number, stick: number, target: number | undefined, limit: number) {
    const direction = Math.abs(stick) >= STICK_ENGAGE ? Math.sign(stick)
      : stick * this.stickDirection >= STICK_RELEASE ? this.stickDirection : 0;
    this.laneTarget ??= laneOffset(laneAt(this.x));
    const guideX = this.x + this.slide / LANE_RESPONSE;
    // Continue at the guide's midpoint before braking. A reversal must start moving the new way first.
    const continuing = this.slide * direction > 0 && Math.abs(guideX - this.laneTarget) <= CONTINUE_DISTANCE;
    if (direction && (direction !== this.stickDirection || continuing)) {
      this.laneTarget = laneOffset(clamp(laneAt(this.laneTarget) + direction, 0, 2));
    } else if (!direction && target !== undefined) this.laneTarget = target;
    this.stickDirection = direction;
    const goal = clamp(this.laneTarget, -limit, limit);
    if (goal !== this.glideTarget) {
      this.glideTarget = goal;
      // The guide leads the car by one response time of velocity. Retarget from the guide's stopping point.
      const distance = goal - guideX;
      const speed = this.slide + this.lateralAccel / LANE_RESPONSE;
      const stoppingDistance = speed * Math.abs(speed) / (2 * LANE_ACCEL);
      const side = Math.sign(distance - stoppingDistance) || Math.sign(speed) || 1;
      const peak = Math.min(Math.sqrt(Math.max(0, side * LANE_ACCEL * distance + speed * speed / 2)),
        Math.max(LANE_SPEED, side * speed));
      this.pushAccel = side * LANE_ACCEL;
      this.pushTime = Math.max(0, (peak - side * speed) / LANE_ACCEL);
      // Longer glides cruise through the middle instead of accelerating to a second, higher peak.
      const endDistance = side * (peak * peak - speed * speed / 2) / LANE_ACCEL;
      this.cruiseTime = peak > 0 ? Math.max(0, (distance - endDistance) / (side * peak)) : 0;
      this.brakeTime = peak / LANE_ACCEL;
    }
    const push = Math.min(dt, this.pushTime);
    const cruise = Math.min(dt - push, this.cruiseTime);
    const brake = Math.min(dt - push - cruise, this.brakeTime);
    this.pushTime -= push;
    this.cruiseTime -= cruise;
    this.brakeTime -= brake;
    this.glide(push, this.pushAccel);
    this.glide(cruise, 0);
    this.glide(brake, -this.pushAccel);
    this.glide(dt - push - cruise - brake, 0);
  }

  private glide(dt: number, accel: number) {
    if (dt <= 0) return;
    // Integrate the acceleration filter through each phase, even when a frame spans a phase change.
    const blend = -Math.expm1(-LANE_RESPONSE * dt);
    const tail = (this.lateralAccel - accel) / LANE_RESPONSE;
    this.x += this.slide * dt + accel * dt * dt / 2 + tail * (dt - blend / LANE_RESPONSE);
    this.slide += accel * dt + tail * blend;
    this.lateralAccel += (accel - this.lateralAccel) * blend;
  }

  drive({ dt, x, y, brake }: ModeFrame, time: number, track: Track, target?: number, approach?: GatePacer, coast = false) {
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
    this.speed = Math.min(lerp(this.speed, approach?.speed ?? want, ease(dt, approach ? 10 : this.boost > 0 ? 15 : 4.5)), approach?.limit ?? Infinity);
    this.s += this.speed * dt;
    this.steer(dt, steer, target, approach ? laneOffset(2) : ROAD_HALF - 0.55);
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
