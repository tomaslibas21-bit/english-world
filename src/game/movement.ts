// Walking that feels right, kept apart from the scene so it can be tested: the direction pressed, as the camera shows
// it, is where the character turns (quickly, eased) and walks; the camera's own swing in behind the player doesn't
// drag that direction along; starts and stops ease in and out; and a small hop.
//
// Angles are headings on the ground as Game uses them: 0 = towards +Z, π/2 = towards +X (atan2(x, z)). A screen
// direction is 0 = up the screen (away from the camera), +π/2 = to the right.

const TAU = Math.PI * 2;

/** The shortest turn from `b` to `a` (radians, −π…π). */
export function angleDiff(a: number, b: number) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  else if (d <= -Math.PI) d += TAU;
  return d;
}

/** The heading of screen direction `s` for a camera facing `yaw` (the camera's forward is up the screen). */
export const worldFromScreen = (yaw: number, s: number) => yaw - s;

/** One step of a critically damped spring from `x` (moving at `v`) towards `to`: no overshoot, eased at both ends,
 *  exact for any step `dt` (the loop's steps reach 50 ms). `w`: how quickly (1/s; about 4.7/w s to get 95 % there). */
export function springStep(x: number, v: number, to: number, w: number, dt: number): [number, number] {
  const x0 = x - to, e = Math.exp(-w * dt), c = v + w * x0;
  return [to + (x0 + c * dt) * e, (v - w * c * dt) * e];
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface SteerResult {
  /** The heading to walk towards, or null when nothing is pressed. */
  dir: number | null;
  /** How far the stick is pushed (0–1; 1 for keys). */
  mag: number;
}

/** The keys or the phone's stick turned into a heading. A press means that direction as the camera shows it at that
 *  moment. While the same keys stay down the heading stays put in the world, so the camera can swing in behind the
 *  player without dragging it along (no running in circles); a turn of the camera by the player's own drag turns it
 *  with the camera (steering with the mouse or a second finger). Once the camera has come round behind a player walking
 *  back towards it, the back key (or the stick held down) means "on": the side keys then turn left and right as the
 *  screen shows them. On the stick, a gentle pull back towards the screen's own directions (`settle`), so that holding
 *  it a little to one side curves the walk that way, as players expect. */
export class Steer {
  private world: number | null = null;
  private code = -1;
  private fold = false;
  private off = 0;
  private lastYaw = 0;
  private lastY = 0;
  private carried = false;
  /** How quickly (1/s) a stick held off to one side comes back to meaning the screen's direction. */
  constructor(public settle = 0.45, private foldBack = true) {}

  get held() { return this.world !== null; }

  reset() { this.world = null; this.code = -1; this.fold = false; this.off = 0; this.carried = false; }

  /** @param x right (−1…1) and `y` up the screen (−1…1): the keys, or the stick
   *  @param stick true for the phone's stick (analogue), false for keys
   *  @param camYaw where the camera faces now
   *  @param manualTurn how much the player's own drag turned the camera since the last call (the rest of the camera's
   *         turning is its own swing, which the heading ignores)
   *  @param screenAngle a caller's steering angle override, with the original stick magnitude */
  update(x: number, y: number, stick: boolean, camYaw: number, manualTurn: number, dt: number, screenAngle?: number): SteerResult {
    const mag = Math.min(1, Math.hypot(x, y));
    const swing = angleDiff(camYaw, this.lastYaw) - manualTurn;
    this.lastYaw = camYaw;
    if (mag < (stick ? 0.12 : 0.5)) { this.lastY = 0; this.reset(); return { dir: null, mag: 0 }; }
    this.lastY = y;
    const s = screenAngle ?? Math.atan2(x, y);
    if (!stick) {
      const code = (Math.sign(x) + 1) * 3 + (Math.sign(y) + 1);
      if (this.world === null || code !== this.code) {
        if (y >= 0) this.fold = false;
        const sk = this.fold && y < 0 ? Math.atan2(x, -y) : s;
        this.world = worldFromScreen(camYaw, sk);
        this.code = code;
      } else this.world += manualTurn;
      this.carried = false;
      // the camera has come round behind a player walking back towards it: the back key now means "on"
      if (y < 0 && !this.fold && Math.abs(angleDiff(this.world, camYaw)) < Math.PI / 2) this.fold = true;
      this.code = code;
      return { dir: angleDiff(this.world, 0), mag: 1 };
    }
    // the stick: heading = the screen direction as the camera shows it, plus an offset that keeps the heading put
    // through the camera's own swing (and fades, `settle`)
    let sk = this.fold ? mirror(s) : s;
    if (this.world === null) { this.off = 0; this.fold = false; sk = s; }
    else if (this.carried) this.off = angleDiff(this.world - worldFromScreen(camYaw, sk), 0);
    else this.off -= swing;
    this.carried = false;
    if (this.foldBack && !this.fold && Math.abs(s) > 1.75 && this.world !== null && Math.abs(angleDiff(this.world, camYaw)) < Math.PI / 2) {
      // the camera has come round behind a player walking back towards it: from now on the stick's lower half mirrors
      // its upper half (held down means "on"), the heading unchanged
      this.fold = true;
      const m = mirror(s);
      this.off = angleDiff(this.off + m - s, 0);
      sk = m;
    }
    this.off *= Math.exp(-this.settle * dt);
    this.world = worldFromScreen(camYaw, sk) + this.off;
    return { dir: angleDiff(this.world, 0), mag };
  }

  /** The player came through a door (a new place, a new camera) with the same keys or the stick still held: they keep
   *  going the way they now face (out into the street, into the room), and the back key held towards the camera indoors
   *  means "on" outside. */
  carry(heading: number, camYaw: number) {
    if (this.world === null) return;
    this.world = heading;
    this.lastYaw = camYaw;
    this.fold = this.lastY < 0 && Math.abs(angleDiff(heading, camYaw)) < Math.PI / 2;
    this.carried = true;
  }
}

/** The stick's lower half folded onto its upper half (down = up, the sides stay). */
function mirror(s: number) {
  return Math.abs(s) > Math.PI / 2 ? Math.sign(s) * (Math.PI - Math.abs(s)) : s;
}

/** The character's walk: which way they face (turning quickly, eased) and how fast they go along it (easing in and
 *  out). A big turn slows them first, as a person turns round, instead of sliding backwards. */
export class Gait {
  facing = 0;
  turnVel = 0;
  speed = 0;
  private speedVel = 0;
  /** How quickly they turn and change speed (see springStep). */
  turnRate = 15;
  startRate = 9;
  stopRate = 14;
  /** The fastest turn (rad/s). */
  maxTurn = 13;
  /** 0 to 1: how much longer the way to a stop is from a run (the realistic look only: feet that brake need the room). */
  soft = 0;
  /** While they slow to a stop: how quickly (as `stopRate`), else 0. */
  braking = 0;
  /** How far they still have to turn (rad, for the realistic look: feet that plan a turn). */
  left = 0;

  /** Takes over from another kind of walking (the old one, kept for walking to a clicked spot). */
  sync(facing: number, speed: number) {
    this.facing = facing; this.speed = speed; this.turnVel = 0; this.speedVel = 0; this.braking = 0;
  }

  /** Towards heading `dir` (null: slowing to a stop where they face) at `speed` m/s. */
  step(dt: number, dir: number | null, speed: number) {
    let target = 0;
    this.left = dir === null ? 0 : angleDiff(dir, this.facing);
    if (dir !== null) {
      const d = this.left;
      const [f, v] = springStep(0, this.turnVel, d, this.turnRate, dt);
      this.turnVel = Math.max(-this.maxTurn, Math.min(this.maxTurn, v));
      this.facing = angleDiff(this.facing + Math.max(-this.maxTurn * dt, Math.min(this.maxTurn * dt, f)), 0);
      // facing away from where they want to go: slow down, turn, then off again
      const rest = Math.abs(angleDiff(dir, this.facing));
      target = speed * smoothstep(Math.PI * 0.62, Math.PI * 0.12, rest);
    } else {
      const [, v] = springStep(0, this.turnVel, 0, this.turnRate, dt);
      this.turnVel = v;
    }
    if (dir !== null) this.braking = 0;
    else if (!this.braking) this.braking = this.stopRate - 4 * this.soft * smoothstep(4.6, 7.4, this.speed);
    const rate = target > this.speed ? this.startRate : this.braking || this.stopRate;
    [this.speed, this.speedVel] = springStep(this.speed, this.speedVel, target, rate, dt);
    if (this.speed < 0.02 && target === 0) { this.speed = 0; this.speedVel = 0; }
    return { vx: Math.sin(this.facing) * this.speed, vz: Math.cos(this.facing) * this.speed };
  }
}

/** A downhill step stays on the terrain when the floor changes continuously along the move. */
export function followsTerrain(
  floor: (x: number, z: number) => number,
  from: { x: number; z: number },
  to: { x: number; z: number },
  previous: number,
  ground: number,
) {
  const distance = Math.hypot(to.x - from.x, to.z - from.z);
  if (Math.abs(floor(from.x, from.z) - previous) > 0.001 || previous - ground > distance + 0.001) return false;
  const steps = Math.max(1, Math.ceil(distance / 0.04));
  let height = previous;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const next = i === steps ? ground : floor(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t);
    if (Math.abs(height - next) > distance / steps + 0.001) return false;
    height = next;
  }
  return true;
}

/** A jump: up about a metre and down again in a little over half a second, a squash on landing. `y` is how high the
 *  feet are; `ground` what they stand on or are over (0: the street; a bench's seat, a car's hood: ledges.ts; below 0
 *  in the shallows). A jump lands on whatever is under it when it comes down, and walking off an edge is a fall.
 *  Three presses, three steps (the owner, 16 Nov): one is the jump; a second in the air is a flip, once head over
 *  heels and a third of a metre higher; a third is the high jump: a moment's gathering, then up a metre and a half
 *  more, twice head over heels. So what can be reached is the jump's own arithmetic: anything up to about a metre with
 *  a plain jump (a bench, a car's hood or trunk, a low wall), about 1.35 m with the flip (a mailbox), and about 2.8 m
 *  with all three (a car’s roof from the street, or a low shelter roof). */
export class Hop {
  static readonly WALK_DROP = 0.13;
  static readonly V0 = 7;
  /** The flip's own speed up (the second press) and the high jump's (the third), whatever they were doing: rising, at
   *  the top, or falling. On the way up what is left of the jump so far is kept, so quick presses go as high as
   *  well-timed ones. */
  static readonly V_FLIP = 4;
  static readonly V_HIGH = 8.4;
  static readonly G = 24;
  /** The highest a jump goes above where it started (m); what the flip and the high jump add from where they are
   *  taken; and the most the three together reach. */
  static readonly PEAK = (Hop.V0 * Hop.V0) / (2 * Hop.G);
  static readonly FLIP_LIFT = (Hop.V_FLIP * Hop.V_FLIP) / (2 * Hop.G);
  static readonly HIGH_LIFT = (Hop.V_HIGH * Hop.V_HIGH) / (2 * Hop.G);
  static readonly TOP = Hop.PEAK + Hop.FLIP_LIFT + Hop.HIGH_LIFT;
  /** How long the flip's one somersault takes (s), and the high jump's two (s: done a moment after its top, so one
   *  lands on a roof on one's feet); and how long they gather themselves before the high jump (s, hanging where they
   *  are). */
  static readonly FLIP_ONE = 0.42;
  static readonly FLIP_TIME = 0.52;
  static readonly WIND = 0.07;
  y = 0;
  ground = 0;
  vy = 0;
  air = false;
  /** The landing's squash (0–1) and how it springs back. */
  squash = 0;
  private squashVel = 0;
  private wait = 0;
  /** The somersaults: how far through they are (0–1; 0 when there are none), from which angle to which (radians) and
   *  in how long; whether this jump has had its flip (the second press) and its high jump (the third); and the
   *  gathering before the high jump (s left). */
  flipT = 0;
  flipped = false;
  doubled = false;
  private wind = 0;
  private from = 0;
  private to = 0;
  private turnTime = Hop.FLIP_ONE;

  /** Starts a jump (false while in the air or just landed). */
  start(): boolean {
    if (this.air || this.wait > 0) return false;
    this.air = true;
    this.vy = Hop.V0;
    this.squash = -0.35; // a stretch on take-off
    this.squashVel = 0;
    this.flipped = this.doubled = false;
    return true;
  }

  /** The next press in the air (false on the ground and after the third). The second press of a jump is the flip: at
   *  once a little more lift, once head over heels (`flipped`). The third is the high jump: they gather themselves for
   *  a moment, then go up again, much higher, twice head over heels in all (`doubled`). Falling off an edge counts as
   *  being in the air. */
  flip(): boolean {
    if (!this.air || this.doubled) return false;
    if (!this.flipped) {
      this.flipped = true;
      this.vy = Math.hypot(Hop.V_FLIP, Math.max(0, this.vy));
      this.turn(Math.PI * 2, Hop.FLIP_ONE);
      this.squash = -0.3;
      this.squashVel = 0;
      return true;
    }
    this.doubled = true;
    this.wind = Hop.WIND;
    this.squash = 0.4; // gathered up
    this.squashVel = 0;
    return true;
  }

  /** Turning on from where they are to `to` (a whole number of turns: upright again) in `time` s. */
  private turn(to: number, time: number) { this.from = this.spin; this.to = to; this.turnTime = time; this.flipT = 1e-4; }

  /** Standing at once on what is under them (a conversation starts, a door, a ride). */
  land(ground = 0) { this.y = this.ground = ground; this.vy = 0; this.air = false; this.squash = 0; this.squashVel = 0; this.wait = 0; this.flipT = 0; this.flipped = this.doubled = false; this.wind = 0; }

  /** The highest the feet reach during this frame, including an apex between two samples. */
  clearance(dt: number) {
    if (!this.air || this.wind > 0 || this.vy <= 0) return this.y;
    const riseTime = Math.min(dt, this.vy / Hop.G);
    return this.y + riseTime * (this.vy - 0.5 * Hop.G * riseTime);
  }

  /** `ground`: how high what is under them stands now. Returns how hard they just landed (0: they didn't). */
  update(dt: number, ground = 0, continuousFloor = false): number {
    let landed = 0;
    const was = this.ground;
    this.ground = ground;
    this.wait = Math.max(0, this.wait - dt);
    if (!this.air) {
      // a step down is a fall; the sand sloping away and a slope's small steps (a windshield, a hood) are followed
      // down, and a small step up (onto a terrace's boards from the sand) is taken in a moment, not in one frame
      if (!continuousFloor && ground < Math.min(this.y, was) - Hop.WALK_DROP) { this.air = true; this.vy = 0; this.flipped = this.doubled = false; }
      else if (ground < this.y) this.y = Math.max(ground, this.y - Math.max(4 * dt, (this.y - ground) * Math.min(1, dt * 30)));
      else this.y = ground > this.y ? Math.min(ground, this.y + Math.max(0.6 * dt, (ground - this.y) * Math.min(1, dt * 18))) : ground;
    }
    if (this.air && this.wind > 0) {
      // gathering for the high jump: they hang where they are, then off (the rest of this step is the jump's)
      this.wind -= dt;
      // (pressed on the way up, what was left of the jump and the flip is not lost: three quick presses go as high
      // as three well-timed ones; the flip's turn, wherever it had got to, goes on into the two)
      if (this.wind <= 0) { this.wind = 0; this.vy = Math.hypot(Hop.V_HIGH, Math.max(0, this.vy)); this.turn(Math.PI * 4, Hop.FLIP_TIME); this.squash = -0.5; this.squashVel = 0; }
    } else if (this.air) {
      // (the fall's own arithmetic, so a jump goes as high on a slow phone's long frames as on a fast one's short ones)
      this.y += this.vy * dt - 0.5 * Hop.G * dt * dt;
      this.vy -= Hop.G * dt;
      if (this.y <= ground && this.vy <= 0) {
        landed = Math.min(1, -this.vy / Hop.V0);
        this.y = ground; this.vy = 0; this.air = false; this.wait = 0.12;
        this.squash = 0.55 * landed;
        this.squashVel = 0;
      }
    }
    // the somersaults turn on at their own pace, and are over a moment after a landing that came early
    if (this.flipT > 0) {
      this.flipT += (dt / this.turnTime) * (this.air ? 1 : 2.5);
      if (this.flipT >= 1) this.flipT = 0;
    }
    [this.squash, this.squashVel] = springStep(this.squash, this.squashVel, 0, this.air ? 9 : 16, dt);
    if (Math.abs(this.squash) < 1e-3 && Math.abs(this.squashVel) < 1e-2) { this.squash = 0; this.squashVel = 0; }
    return landed;
  }

  /** How high the feet are above what is under them. */
  get lift() { return Math.max(0, this.y - this.ground); }

  /** How far the legs tuck (0–1): up in the middle of the jump, tight while gathering and through the somersaults. */
  get tuck() {
    const hop = this.air ? Math.min(1, this.lift / (Hop.PEAK * 0.6)) : 0;
    if (this.wind > 0) return 1;
    // (tight until they open out for the landing, over the last third of the turning)
    return this.flipT > 0 ? Math.max(hop, 1 - smoothstep(0.66, 1, this.flipT)) : hop;
  }

  /** How far round the somersaults are (radians: 0…2π for the flip, on to 4π with the high jump, eased at both ends;
   *  0: none, or done). */
  get spin() {
    const t = Math.min(1, this.flipT);
    return this.flipT > 0 ? this.from + (this.to - this.from) * (t * t * (3 - 2 * t)) : 0;
  }
}

export interface BlockingPerson {
  x: number;
  z: number;
  r?: number;
}

/** Steers a desired unit step `(wx, wz)` from `(px, pz)` past any person standing in the way, choosing the freer side
 *  when `canStep` is given, and reports `blocked: true` while someone stands in the walking corridor ahead. */
export function avoidPeopleInWay(
  px: number,
  pz: number,
  wx: number,
  wz: number,
  people: Iterable<BlockingPerson>,
  canStep?: (x: number, z: number) => boolean,
): { x: number; z: number; blocked: boolean } {
  let nearest = Infinity;
  let blocker: { along: number; lat: number } | null = null;
  for (const person of people) {
    const dx = person.x - px, dz = person.z - pz;
    const along = dx * wx + dz * wz;
    const reachLat = 0.38 + (person.r ?? 0.32) + 0.12;
    if (along <= -0.15 || along > 1.45) continue;
    const lat = dx * wz - dz * wx;
    if (Math.abs(lat) >= reachLat) continue;
    if (along < nearest) {
      nearest = along;
      blocker = { along, lat };
    }
  }
  if (!blocker) return { x: wx, z: wz, blocked: false };
  const preferred = blocker.lat >= 0 ? -1 : 1;
  let side = preferred;
  if (canStep) {
    const probe = 0.65;
    const okPref = canStep(px + (wx * 0.35 + wz * preferred * 0.9) * probe, pz + (wz * 0.35 - wx * preferred * 0.9) * probe);
    if (!okPref && canStep(px + (wx * 0.35 - wz * preferred * 0.9) * probe, pz + (wz * 0.35 + wx * preferred * 0.9) * probe)) {
      side = -preferred;
    }
  }
  const urgency = Math.min(1, Math.max(0.35, 1 - Math.max(0, blocker.along - 0.25) / 1.2));
  const fwd = blocker.along < 0.68 ? 0.25 : 0.65;
  const latPush = 0.95 * urgency * side;
  const sx = wx * fwd + wz * latPush;
  const sz = wz * fwd - wx * latPush;
  const len = Math.hypot(sx, sz) || 1;
  return { x: sx / len, z: sz / len, blocked: true };
}
