import { MathUtils } from "three";

const DEAD_ZONE = 0.12;
const LANE_ACCEL = 80;
const LANE_RESPONSE = 30;
const LANE_SPEED = 18;
const CONTINUE_DISTANCE = 2;

export const roadStick = (x: number) => Math.sign(x) * (MathUtils.clamp((Math.abs(x) - DEAD_ZONE) / (1 - DEAD_ZONE), 0, 1) ** 1.35);
const STICK_ENGAGE = roadStick(0.35);
const STICK_RELEASE = roadStick(0.20);

export const laneDirection = (stick: number, previous: number) =>
  Math.abs(stick) >= STICK_ENGAGE ? Math.sign(stick) : stick * previous >= STICK_RELEASE ? previous : 0;

export class LaneGlide {
  x = 0;
  velocity = 0;
  acceleration = 0;
  private target?: number;
  private pushAccel = 0;
  private pushTime = 0;
  private cruiseTime = 0;
  private brakeTime = 0;

  constructor(private readonly response = LANE_RESPONSE) {}

  get guideX() { return this.x + this.velocity / this.response; }

  step(dt: number, goal: number) {
    const guideX = this.guideX;
    if (goal !== this.target) {
      this.target = goal;
      // The guide leads by one response time of velocity. Retarget from its stopping point.
      const distance = goal - guideX;
      const speed = this.velocity + this.acceleration / this.response;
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
    const blend = -Math.expm1(-this.response * dt);
    const tail = (this.acceleration - accel) / this.response;
    this.x += this.velocity * dt + accel * dt * dt / 2 + tail * (dt - blend / this.response);
    this.velocity += accel * dt + tail * blend;
    this.acceleration += (accel - this.acceleration) * blend;
  }
}

export class LaneSteering extends LaneGlide {
  private goal?: number;
  private direction = 0;
  private picked = false;

  constructor(private laneAt: (x: number) => number, private laneOffset: (lane: number) => number, response = LANE_RESPONSE) { super(response); }

  get turnDirection() { return Math.sign((this.goal ?? this.x) - this.x); }

  place(x: number) {
    this.x = x;
    this.goal = this.laneOffset(this.laneAt(x));
  }

  pick(goal: number) {
    this.goal = goal;
    this.picked = true;
  }

  nudge(direction: number) {
    const lane = this.laneAt(this.goal ?? this.x);
    this.goal = this.laneOffset(MathUtils.clamp(lane + direction, 0, 2));
    this.picked = false;
    // A key or button can deliver its press before the frame sees the held input.
    this.direction = direction;
  }

  drive(dt: number, stick: number, limit = Infinity, crossAt?: number, target?: number) {
    const direction = laneDirection(stick, this.direction);
    this.goal ??= this.laneOffset(this.laneAt(this.x));
    if (direction !== this.direction) this.picked = false;
    const continuing = this.velocity * direction > 0 && Math.abs(this.guideX - this.goal) <= CONTINUE_DISTANCE;
    if (direction && !this.picked && (direction !== this.direction || continuing)) this.nudge(direction);
    else if (!direction && target !== undefined) this.pick(target);
    this.direction = direction;
    const goal = MathUtils.clamp(this.goal, -limit, limit);
    this.step(crossAt ?? dt, goal);
    if (crossAt === undefined) return;
    const lane = this.laneAt(this.x);
    this.step(dt - crossAt, goal);
    return lane;
  }
}
