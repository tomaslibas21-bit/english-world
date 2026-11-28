import { POOL_CIRCLE, POOL_KIDS, type PoolKid } from "../world/pool";

export type Receiver = PoolKid | "learner";
export type BallHeight = "normal" | "high" | "fast";
export interface Flight {
  from: Receiver;
  to: Receiver;
  height: BallHeight;
  seconds: number;
  mine: boolean;
}

export const POOL_SECONDS = 90;
export const POOL_DROPS = 3;
export const SPLASH_SECONDS = 0.35;
export const CONTACT_SECONDS = 0.08;
const BUFFER_SECONDS = 0.10;
const RESERVE_SECONDS = 1.8;
export const DIRECTION_LEAD = 0.9;
export const DIRECTION_LOOKBACK = 0.25;
export const DIRECTION_PULSE = 0.25;

export function nextFlight(from: Receiver, random: () => number, learnerPlays: boolean, forceLearner = false): Flight {
  const kids = POOL_KIDS.filter((kid) => kid !== from);
  const to = learnerPlays && from !== "learner" && (forceLearner || random() < 2 / 3)
    ? "learner" : kids[Math.min(kids.length - 1, Math.floor(random() * kids.length))];
  const variant = random();
  const height = learnerPlays && to === "learner" && variant < 0.2 ? "fast" : variant > 0.75 ? "high" : "normal";
  const seconds = learnerPlays ? height === "fast" ? 2.1 : height === "high" ? 2.95 : 2.55 : 3.1;
  return { from, to, height, seconds, mine: to !== "learner" && random() < 0.32 };
}

export function hitWindow(flight: Flight, touch: boolean) {
  const width = flight.height === "fast" ? (touch ? 0.5 : 0.4) : touch ? 0.75 : 0.6;
  return { start: flight.seconds - width, end: flight.seconds };
}

export function directionCueAt(flight: Flight, touch: boolean) {
  // Budget for the longer calls at slow-voice speed and for a late frame.
  return Math.min(0.62, hitWindow(flight, touch).start - BUFFER_SECONDS - DIRECTION_LEAD - 0.16);
}

/** Drag eases the horizontal motion as the ball finishes its arc. */
export function flightPosition(flight: Flight, seconds: number) {
  const t = Math.max(0, Math.min(1, seconds / flight.seconds));
  const travel = 1 - (1 - t) ** 1.48;
  const apex = flight.height === "high" ? 1.55 : flight.height === "fast" ? 0.95 : 1.2;
  const arc = 1 - (1 - t) ** 1.75;
  return { travel, lift: 4 * apex * arc * (1 - arc) };
}

type Point = { x: number; z: number };
export type Direction = "left" | "right" | "forward" | "back";
const aims = { left: [-1, 0], right: [1, 0], forward: [0, 1], back: [0, -1] } as const;
const directions = Object.keys(aims) as Direction[];
const side = 1.32, fore = 0.86, aft = 0.90;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
// The axes follow the stage camera, so looking or reaching toward the ball never reverses the stick.
const right = { x: 0.8745, z: -0.485 };
const forward = { x: right.z, z: -right.x };
const dot = (x: number, z: number, axis: Point) => x * axis.x + z * axis.z;
const home = POOL_CIRCLE.learner;

export function courtPoint(p: Point, x: number, y: number): Point {
  const dx = p.x - home.x, dz = p.z - home.z;
  const u = clamp(dot(dx, dz, right) + x, -side, side);
  const v = clamp(dot(dx, dz, forward) + y, -aft, fore);
  return { x: home.x + right.x * u + forward.x * v, z: home.z + right.z * u + forward.z * v };
}

export function catchPoint(p: Point, pick: number, previous?: Direction) {
  const order = directions.slice(pick).concat(directions.slice(0, pick));
  const options = order.map((direction) => {
    const [x, y] = aims[direction];
    const point = courtPoint(p, x * 1.02, y * 1.02);
    return { direction, point, distance: Math.hypot(point.x - p.x, point.z - p.z) };
  });
  return options.find(({ direction, distance }) => direction !== previous && distance >= 0.80)
    ?? options.reduce((best, option) => option.distance > best.distance ? option : best);
}

export function followedDirection(from: Point, to: Point, direction: Direction) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const [x, y] = aims[direction];
  const along = x * dot(dx, dz, right) + y * dot(dx, dz, forward);
  const across = y * dot(dx, dz, right) - x * dot(dx, dz, forward);
  return along >= 0.33 && along >= Math.abs(across);
}

type Hit = { kind: "hit"; by: Receiver; record: boolean };
type Swing = { kind: "swing" };
export type PoolEvent = Hit | Swing | { kind: "drop"; late: boolean } | { kind: "serve" } | { kind: "end" };
export type PoolPress = Swing | { kind: "wrong" | "early" | "late" | "ignored" | "buffered" | "outside" };

export class PoolRound {
  phase: "rally" | "contact" | "fall" | "reset" | "ended" = "rally";
  flight: Flight;
  elapsed = 0;
  phaseTime = 0;
  contactTime = 0;
  streak = 0;
  best = 0;
  learnerHits = 0;
  directions = 0;
  directionCalls = 0;
  drops = 0;
  private late = false;
  private buffered = false;
  private bufferedInReach = false;
  private kidPasses = 0;
  private announcedRecord = false;

  constructor(private touch: boolean, private savedBest: number, private random = Math.random) {
    this.flight = this.serve();
  }

  private serve(): Flight {
    const kid = POOL_KIDS[Math.min(POOL_KIDS.length - 1, Math.floor(this.random() * POOL_KIDS.length))];
    this.kidPasses = 0;
    return { from: kid, to: "learner", height: "normal", seconds: 2.55, mine: false };
  }

  get window() { return hitWindow(this.flight, this.touch); }
  get bufferOpensAt() { return this.window.start - BUFFER_SECONDS; }
  get directionCueAt() { return directionCueAt(this.flight, this.touch); }

  private get incoming() { return this.phase === "rally" && this.flight.to === "learner"; }

  get canHit() {
    const { start, end } = this.window;
    return this.incoming && this.phaseTime >= start && this.phaseTime <= end;
  }

  private get canBuffer() {
    return this.incoming && this.phaseTime >= this.bufferOpensAt && this.phaseTime < this.window.start;
  }

  catchCallable(inRange: boolean) { return inRange && (this.canBuffer || this.canHit); }
  get awaitingContact() { return this.phase === "contact" || this.bufferedInReach; }

  press(inRange: boolean): PoolPress {
    if (this.phase === "fall") {
      this.late = true;
      return { kind: "late" };
    }
    if (this.phase !== "rally") return { kind: "ignored" };
    if (this.flight.to !== "learner") return { kind: "wrong" };
    if (this.canHit) return inRange ? this.swing() : { kind: "outside" };
    if (this.canBuffer) {
      this.buffered = true;
      this.bufferedInReach ||= inRange;
      return { kind: "buffered" };
    }
    return { kind: "early" };
  }

  clearBuffer() { this.buffered = this.bufferedInReach = false; }

  private swing(): Swing {
    this.clearBuffer();
    this.phase = "contact";
    this.contactTime = 0;
    return { kind: "swing" };
  }

  private hit(by: Receiver): Hit {
    this.streak++;
    this.best = Math.max(this.best, this.streak);
    if (by === "learner") this.learnerHits++;
    const record = !this.announcedRecord && this.streak >= 5 && this.streak > this.savedBest;
    if (record) this.announcedRecord = true;
    const maxKidPasses = this.learnerHits <= 3 ? 1 : 2;
    this.flight = nextFlight(by, this.random, true, this.kidPasses >= maxKidPasses);
    if (this.learnerHits === 1 && this.streak === 1) this.flight.mine = false;
    this.kidPasses = by !== "learner" && this.flight.to !== "learner" ? this.kidPasses + 1 : 0;
    this.phase = "rally";
    this.phaseTime = 0;
    return { kind: "hit", by, record };
  }

  update(dt: number, inRange = false): PoolEvent | null {
    if (this.phase === "ended") return null;
    this.elapsed = Math.min(POOL_SECONDS, this.elapsed + dt);
    if (this.elapsed >= POOL_SECONDS) {
      this.clearBuffer();
      this.phase = "ended";
      return { kind: "end" };
    }
    if (this.phase === "contact") {
      this.contactTime += dt;
      if (this.contactTime + 1e-9 < CONTACT_SECONDS) return null;
      const contact = this.hit("learner");
      this.phaseTime = Math.max(0, this.contactTime - CONTACT_SECONDS);
      return contact;
    }
    this.phaseTime += dt;
    switch (this.phase) {
      case "rally": {
        const { start, end } = this.window;
        if (this.buffered && this.phaseTime >= start) {
          this.clearBuffer();
          if (inRange && this.phaseTime <= end) {
            const remainder = this.phaseTime - start;
            this.phaseTime = start;
            const swing = this.swing();
            this.contactTime = remainder;
            return swing;
          }
        }
        if (this.flight.to !== "learner") return this.phaseTime >= end ? this.hit(this.flight.to) : null;
        if (this.phaseTime <= end) return null;
        this.phase = "fall";
        this.phaseTime -= end;
        this.late = false;
        return null;
      }
      case "fall":
        if (this.phaseTime < SPLASH_SECONDS) return null;
        this.drops++;
        this.streak = 0;
        this.phase = this.drops >= POOL_DROPS ? "ended" : "reset";
        this.phaseTime = 0;
        return { kind: "drop", late: this.late };
      case "reset":
        if (this.phaseTime < RESERVE_SECONDS) return null;
        this.flight = this.serve();
        this.phase = "rally";
        this.phaseTime = 0;
        return { kind: "serve" };
    }
  }
}
