import { MathUtils } from "three";
import { RETURN_SEAM } from "./crossing";
import { RETURN_SPEED } from "./entry";
import { BOOST_SPEED, CRUISE_SPEED, FAST_SPEED, LANE_WIDTH, SLOW_SPEED, laneAt, laneOffset } from "./course";
import type { GatePacer } from "../road/pacer";

const TURN_SECONDS = 1.5;
const RETURN_STEPS = 60;

type Point = { x: number; z: number };
type ReturnPath = { time: number; heading: number; shore: number; speed: number; path: Point[] };

export class SeaBoat {
  x = 0;
  distance = 0;
  speed: number;
  heading: number;
  lateral = 0;
  boost = 0;
  wobble = 0;
  age = 0;
  private target?: number;
  private returnPath?: ReturnPath;
  private slowHold = 0;
  private turn?: { time: number; heading: number; shore: number };

  constructor(readonly startX: number, readonly startZ: number, heading: number, speed: number) {
    this.heading = heading;
    this.speed = Math.max(SLOW_SPEED, speed);
  }

  get worldX() { return this.startX + this.x; }
  get worldZ() { return this.startZ - this.distance; }
  get lane() { return laneAt(this.x); }
  get turning() { return !!this.turn || !!this.returnPath; }
  get turnProgress() { return MathUtils.smoothstep(this.turn?.time ?? 0, 0, TURN_SECONDS); }

  steer(lane: number) {
    if (!this.turn && Number.isInteger(lane) && lane >= 0 && lane < 3) this.target = laneOffset(lane);
  }

  drive(dt: number, x: number, y: number, approach?: GatePacer) {
    this.age += dt;
    this.boost = Math.max(0, this.boost - dt);
    this.wobble = Math.max(0, this.wobble - dt);
    const throttle = Math.abs(y) > 0.15 ? y : 0;
    const desired = CRUISE_SPEED + throttle * (throttle < 0 ? CRUISE_SPEED - SLOW_SPEED : FAST_SPEED - CRUISE_SPEED)
      + BOOST_SPEED * Math.min(1, this.boost * 2);
    this.speed = approach
      ? Math.min(MathUtils.lerp(this.speed, approach.speed, 1 - Math.exp(-dt * 10)), approach.limit)
      : this.speed + MathUtils.clamp(desired - this.speed, -7 * dt, 5 * dt);
    this.distance += this.speed * dt;
    const oldX = this.x;
    if (Math.abs(x) > 0.16) {
      this.target = undefined;
      this.x = MathUtils.clamp(this.x + x * 14 * dt, -LANE_WIDTH, LANE_WIDTH);
    } else {
      this.target ??= laneOffset(this.lane);
      this.x += MathUtils.clamp((this.target - this.x) * 6, -14, 14) * dt;
    }
    this.lateral = dt > 0 ? (this.x - oldX) / dt : 0;
    const want = Math.PI + Math.atan2(-this.lateral, this.speed) * 0.46;
    const delta = Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading));
    this.heading += delta * (1 - Math.exp(-dt * 4));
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
      this.x = MathUtils.lerp(home.path[i].x, home.path[i + 1].x, at - i) - this.startX;
      this.distance = this.startZ - MathUtils.lerp(home.path[i].z, home.path[i + 1].z, at - i);
      const k = MathUtils.smoothstep(home.time, 0, RETURN_SEAM);
      this.heading = MathUtils.lerp(home.heading, home.shore, k);
      this.speed = MathUtils.lerp(home.speed, RETURN_SPEED, k);
      this.lateral = 0;
      return home.time >= RETURN_SEAM;
    }
    const turn = this.turn!;
    this.age += dt;
    turn.time += dt;
    this.heading = MathUtils.lerp(turn.heading, turn.shore, this.turnProgress);
    this.speed += (SLOW_SPEED - this.speed) * Math.min(1, dt * 4);
    this.x += Math.sin(this.heading) * this.speed * dt;
    this.distance -= Math.cos(this.heading) * this.speed * dt;
    this.lateral = 0;
    this.wobble = Math.max(0, this.wobble - dt);
    return turn.time >= TURN_SECONDS - 1e-8;
  }
}
