import { MathUtils } from "three";
import { RETURN_SEAM } from "./crossing";
import { RETURN_SPEED } from "./entry";
import { BOOST_SPEED, CRUISE_SPEED, FAST_SPEED, SLOW_SPEED, laneAt, laneOffset } from "./course";
import { LaneSteering, roadStick } from "../road/laneGlide";
import { HurryDrive, type GatePacer } from "../road/pacer";

const TURN_SECONDS = 1.5;
const RETURN_STEPS = 60;
const STEER_HEADING = MathUtils.degToRad(7);
const STEER_BANK = MathUtils.degToRad(6);

type Point = { x: number; z: number };
type ReturnPath = { time: number; heading: number; shore: number; speed: number; path: Point[] };

export class SeaBoat {
  distance = 0;
  speed: number;
  acceleration = 0;
  crossingLane?: number;
  heading: number;
  bank = 0;
  boost = 0;
  wobble = 0;
  age = 0;
  private readonly glide = new LaneSteering(laneAt, laneOffset, 24);
  private readonly hurry = new HurryDrive();
  private readonly headingBase: number;
  private headingOffset: number;
  private steeringYaw = 0;
  private returnPath?: ReturnPath;
  private slowHold = 0;
  private turn?: { time: number; heading: number; shore: number };

  constructor(readonly startX: number, readonly startZ: number, heading: number, speed: number) {
    this.heading = heading;
    this.headingOffset = Math.atan2(Math.sin(heading - Math.PI), Math.cos(heading - Math.PI));
    this.headingBase = heading - this.headingOffset;
    this.speed = Math.max(SLOW_SPEED, speed);
  }

  get x() { return this.glide.x; }
  set x(value) { this.glide.place(value); }
  get lateral() { return this.glide.velocity; }
  get lateralAcceleration() { return this.glide.acceleration; }
  get worldX() { return this.startX + this.x; }
  get worldZ() { return this.startZ - this.distance; }
  get lane() { return laneAt(this.x); }
  crossingSpeed = 0;
  get hurryFeel() { return this.hurry.feel; }
  get hurrying() { return this.hurry.active; }
  get turning() { return !!this.turn || !!this.returnPath; }
  get turnProgress() { return MathUtils.smoothstep(this.turn?.time ?? 0, 0, TURN_SECONDS); }

  steer(lane: number) {
    if (this.turning || !Number.isInteger(lane) || lane < 0 || lane >= 3) return;
    this.glide.pick(laneOffset(lane));
  }

  nudge(direction: number) {
    if (!this.turning) this.glide.nudge(direction);
  }

  drive(dt: number, x: number, y: number, approach?: GatePacer) {
    this.age += dt;
    this.boost = Math.max(0, this.boost - dt);
    this.wobble = Math.max(0, this.wobble - dt);
    const throttle = Math.abs(y) > 0.15 ? y : 0;
    const desired = CRUISE_SPEED + throttle * (throttle < 0 ? CRUISE_SPEED - SLOW_SPEED : FAST_SPEED - CRUISE_SPEED)
      + BOOST_SPEED * Math.min(1, this.boost * 2);
    const hurry = this.hurry.step(dt, approach?.hurrying ? approach.distance - this.distance : undefined, this.speed, this.acceleration, CRUISE_SPEED,
      !approach || approach.hurrying || !approach.hasCue);
    this.crossingSpeed = hurry?.crossingSpeed ?? 0;
    if (hurry && (!approach || approach.hurrying || this.distance + hurry.distance < approach.distance)) {
      this.speed = hurry.speed;
      this.acceleration = hurry.accel;
      this.distance += hurry.distance;
    } else {
      const speed = approach
        ? Math.min(MathUtils.lerp(this.speed, approach.speed, 1 - Math.exp(-dt * 10)), approach.limit)
        : this.speed + MathUtils.clamp(desired - this.speed, -7 * dt, 5 * dt);
      if (dt > 0) this.acceleration = (speed - this.speed) / dt;
      this.speed = speed;
      this.distance += speed * dt;
    }
    this.crossingLane = this.glide.drive(dt, roadStick(x), Infinity, hurry?.crossAt);
    this.headingOffset *= Math.exp(-dt * 4);
    const lead = this.lateralAcceleration * this.glide.turnDirection > 0 ? this.lateralAcceleration * 0.07 : 0;
    const yaw = -STEER_HEADING * Math.tanh((this.lateral + lead) / 12);
    this.steeringYaw += (yaw - this.steeringYaw) * (1 - Math.exp(-dt * 35));
    this.heading = this.headingBase + this.headingOffset + this.steeringYaw;
    // Load into the turn without leaning the other way as the glide brakes.
    const load = Math.tanh(this.lateralAcceleration * Math.sign(this.lateral) / 80);
    this.bank = -STEER_BANK * Math.tanh(this.lateral / 14) * (1 + 0.2 * load);
    this.slowHold = y < -0.85 && (approach || this.speed <= SLOW_SPEED + 0.15) ? this.slowHold + dt : 0;
    return this.slowHold >= 1.2;
  }

  turnAround() {
    const shore = Math.round(this.heading / (Math.PI * 2)) * Math.PI * 2;
    this.turn ??= { time: 0, heading: this.heading, shore };
  }

  commitReturn() {
    const heading = this.heading, speed = this.speed;
    const shore = this.turn && this.turn.time >= TURN_SECONDS - 1e-8
      ? heading : Math.round(heading / (Math.PI * 2)) * Math.PI * 2;
    const path = [{ x: this.worldX, z: this.worldZ }];
    const step = RETURN_SEAM / RETURN_STEPS;
    const velocity = (i: number) => {
      const k = MathUtils.smoothstep(i, 0, RETURN_STEPS);
      const angle = MathUtils.lerp(heading, shore, k), pace = MathUtils.lerp(speed, RETURN_SPEED, k);
      return { x: Math.sin(angle) * pace, z: Math.cos(angle) * pace };
    };
    let prev = velocity(0);
    for (let i = 1; i <= RETURN_STEPS; i++) {
      const next = velocity(i), point = path[i - 1];
      path.push({ x: point.x + (prev.x + next.x) * step / 2, z: point.z + (prev.z + next.z) * step / 2 });
      prev = next;
    }
    this.returnPath = { time: 0, heading, shore, speed, path };
    return path[RETURN_STEPS];
  }

  advanceTurn(dt: number) {
    const home = this.returnPath;
    if (home) {
      home.time = home.time + dt >= RETURN_SEAM - 1e-8 ? RETURN_SEAM : home.time + dt;
      const at = home.time / RETURN_SEAM * RETURN_STEPS;
      const i = Math.min(Math.floor(at), RETURN_STEPS - 1);
      this.glide.x = MathUtils.lerp(home.path[i].x, home.path[i + 1].x, at - i) - this.startX;
      this.distance = this.startZ - MathUtils.lerp(home.path[i].z, home.path[i + 1].z, at - i);
      const k = MathUtils.smoothstep(home.time, 0, RETURN_SEAM);
      this.heading = MathUtils.lerp(home.heading, home.shore, k);
      this.speed = MathUtils.lerp(home.speed, RETURN_SPEED, k);
      this.glide.velocity = 0;
      this.bank *= Math.exp(-dt * 8);
      return home.time >= RETURN_SEAM;
    }
    const turn = this.turn!;
    this.age += dt;
    turn.time += dt;
    this.heading = MathUtils.lerp(turn.heading, turn.shore, this.turnProgress);
    this.speed += (SLOW_SPEED - this.speed) * Math.min(1, dt * 4);
    this.glide.x += Math.sin(this.heading) * this.speed * dt;
    this.distance -= Math.cos(this.heading) * this.speed * dt;
    this.glide.velocity = 0;
    this.bank *= Math.exp(-dt * 8);
    this.wobble = Math.max(0, this.wobble - dt);
    return turn.time >= TURN_SECONDS - 1e-8;
  }
}
