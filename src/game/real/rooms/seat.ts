// A chair in a room. The game keeps the walking spot. Only the picture takes the
// last few steps, draws out the chair and sits, or does the same in reverse.
import * as THREE from "three";
import { NavGrid } from "../../nav";
import { Colliders } from "../../world/util";
import type { RoomStage } from "./room";
import type { Clear } from "../talkcam";
import type { Hero } from "../hero";

export type Chair = [number, number, number, number];
type Point = { x: number; z: number };
type Place = Pick<RoomStage, "plan" | "block" | "group"> & { set: { solids: number[][]; tall: number[][] } };
const walk = 1.38, lower = 0.85, settle = 1.07, across = 0.97;
/** At a table the chair doesn't glide in under somebody who already sits on it. They bend their knees, take hold of both its arms, and
 * just off the seat draw it in under them with short steps; then they let themselves down (s after they stand before it). */
const DRAW = { low: 0.8, near: 0.8, from: 0.66, to: 1.72, rest: 0.34, end: 2.06 };
const unit = (q: number) => Math.min(1, Math.max(0, q));
const ease = (q: number) => { const t = unit(q); return t * t * (3 - 2 * t); };
/** Two pulls, one going over into the other. */
const pulls = (v: number) => 0.5 * ease(v) + 0.25 * (ease(v * 2) + ease(v * 2 - 1));
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Keep only the end of a long way. Never join its ends with a straight line. */
function trim(path: THREE.Vector3[], left: number) {
  for (let i = path.length - 1; i > 0; i--) {
    const d = path[i].distanceTo(path[i - 1]);
    if (left < d) { path[i - 1].lerp(path[i], 1 - left / d); path.splice(0, i - 1); return true; }
    left -= d;
  }
  return false;
}

export class Seat {
  readonly path: THREE.Vector3[];
  readonly cut: boolean;
  readonly side: number;
  readonly total: number;
  private approach: number;
  private pull: number;
  private slide: number;
  private aside = 0;
  private cross: number;
  private parts: THREE.Object3D[];
  private forward: THREE.Vector3;
  private right: THREE.Vector3;
  private origin: THREE.Vector3;
  private start: number;
  private last = new THREE.Vector3();
  private heading: number;
  private outward = false;
  private gripped = false;
  time = 0;
  speed = 0;
  spin = 0;

  private at(x: number, z: number, out = new THREE.Vector3()) {
    return out.copy(this.origin).addScaledVector(this.right, x).addScaledVector(this.forward, z);
  }

  constructor(room: Place, readonly chair: Chair, from: Point, facing: number, people: Point[], readonly reading = false) {
    const [x, z, a] = chair, P = room.plan;
    this.origin = new THREE.Vector3(x, 0, z);
    this.forward = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    this.right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    this.parts = room.group.children.filter(o => o.name.endsWith("#seat-" + x));
    // The top as built, including its rim. The gap must fit the step in
    // front of the cushion and the forward lean on the way down.
    let gap = 0.18;
    while (gap < 1 && room.block.top(x + this.forward.x * gap, z + this.forward.z * gap) === null) gap += 0.025;
    // The rail must pass the hand before the turn, even at a table
    // with more knee room. A shorter pull catches the fingers on exit.
    this.pull = reading ? 0 : Math.max(0.76, 0.99 - gap);
    // Leave room for forearms resting on thighs at the edge of a deep top.
    this.slide = reading ? 0 : this.pull - Math.max(0, 0.33 - gap);

    const col = new Colliders();
    // Glass leaves have their posts in tall, even when the game's
    // floor plan omits them. Draw the chair away from a nearby post.
    const posts = room.set.tall.filter(b => b[4] > 0.6 && !(b[5] > 0.5));
    if (!reading) for (const side of [-1, 1]) {
      const rail = this.at(side * 0.28, -0.4);
      if (posts.some(([l, f, r, k]) => Math.hypot(Math.max(0, l - rail.x, rail.x - r), Math.max(0, f - rail.z, rail.z - k)) < 0.1))
        this.aside = -side * 0.18;
    }
    for (const b of [...P.boxes, ...room.set.solids, ...posts]) {
      const [l, f, r, k] = b as number[];
      col.addBox((l + r) / 2, (f + k) / 2, r - l, k - f);
    }
    for (const [u, v, r] of P.rounds) if (!reading || u !== x || v !== z) col.addCircle(u, v, r);
    // The date chair is drawn only by the cinematic room.
    if (!reading) col.addCircle(x, z, 0.28);
    for (const p of people) if (p.x < 1e3) col.addCircle(p.x, p.z, 0.31);
    const nav = new NavGrid(x - 3.5, z - 3.5, x + 3.5, z + 3.5, 0.05, col, 0.31);
    const routes = (reading ? [0] : this.aside ? [Math.sign(this.aside)] : [-1, 1]).map(side => {
      let goal = reading ? this.at(0, 1.29) : this.at(side * 0.67, -0.19);
      // A pot behind the office chair can leave only the forward half of the side open.
      if (!reading && !nav.free(nav.idx(goal.x, goal.z))) goal = this.at(side * 0.71, -0.07);
      const clear = nav.free(nav.idx(goal.x, goal.z));
      const way = clear && nav.free(nav.idx(from.x, from.z)) ? nav.path(from.x, from.z, goal.x, goal.z) : null;
      const path = way?.map(([u, v]) => new THREE.Vector3(u, 0, v)) ?? [goal];
      if (!way && clear && !reading) {
        const back = goal.clone().addScaledVector(this.forward, -0.48);
        if (nav.free(nav.idx(back.x, back.z)) && nav.lineFree(back.x, back.z, goal.x, goal.z)) path.unshift(back);
      }
      const length = path.reduce((s, p, i) => s + (i ? p.distanceTo(path[i - 1]) : 0), 0);
      return { side, path, length, cut: !way, cost: way ? length : (clear ? 20 : 100) + Math.hypot(goal.x - from.x, goal.z - from.z) };
    });
    const best = routes.sort((a, b) => a.cost - b.cost)[0];
    this.path = best.path;
    this.side = best.side;
    const stride = this.at(this.pull * this.aside, 0.4 - this.pull).distanceTo(this.path[this.path.length - 1]);
    this.cross = Math.max(0.69, stride * 0.95);
    const left = (2.43 - settle - across) * walk;
    this.cut = best.cut || trim(this.path, left);
    this.approach = Math.min(left, best.length) / walk;
    this.total = this.approach + across + (reading ? settle : DRAW.end);
    this.last.copy(this.path[0]);
    const ahead = this.walkTo(0.2, new THREE.Vector3()).sub(this.last);
    this.heading = this.start = !this.cut ? facing : ahead.length() > 0.02 ? Math.atan2(ahead.x, ahead.z) : this.toward;
  }

  private walkTo(d: number, out: THREE.Vector3) {
    const p = this.path;
    for (let i = 1; i < p.length; i++) {
      const l = p[i].distanceTo(p[i - 1]);
      if (l > d) return out.copy(p[i - 1]).lerp(p[i], d / l);
      d -= l;
    }
    return out.copy(p[p.length - 1]);
  }

  private get toward() { return this.chair[2] + (this.reading ? Math.PI : -this.side * 1.65); }

  /** One clock also drives the sit in hero-move. Turning back halfway is safe. */
  step(h: Hero, dt: number, inwards: boolean) {
    // After reading, the way ahead is already open. Walk out facing
    // the aisle, as the game does on returning the walking controls.
    if (this.reading && this.time === this.total) this.outward = !inwards;
    this.time = Math.max(0, Math.min(this.total, this.time + (inwards ? dt : -dt)));
    const t = this.time - this.approach, s = this.side, a = this.chair[2], p = h.root.position;
    const u0 = t - across, v = unit((u0 - DRAW.from) / (DRAW.to - DRAW.from));
    const down = this.reading ? unit(u0 / lower) : DRAW.low * Math.sin(Math.PI / 2 * unit(u0 / DRAW.near)) + (1 - DRAW.low) * ease((u0 - DRAW.to + 0.04) / DRAW.rest);
    const slide = this.reading ? ease((u0 - 0.62) / (settle - 0.62)) : pulls(v);
    const out = this.pull * ease((t - 0.11) / 0.45) - this.slide * slide;
    // Leave space for the outer elbow, too, as the body turns and
    // settles back. The two feet come across with the cushion.
    const offset = out * this.aside * (1 + ease((t - 0.63) / 0.53));
    // Face the rail over the last step. Following each corner of the
    // path with the shoulders can whip them round in a single frame.
    const delta = turn(this.toward, this.start);
    const duration = Math.max(this.approach + (this.reading ? 0.14 : 0.36), Math.abs(delta) * 0.24);
    let f = this.toward + delta * (1 - ease(this.time / duration));
    if (t <= 0) this.walkTo(this.time * walk, p);
    else if (this.reading) {
      this.at(0, 1.29 - 0.59 * ease(t / 0.61) - 0.2 * slide, p);
      f -= Math.PI * ease((t - 0.16) / 0.78);
    } else {
      const u = ease(1 + (t - 0.95) / this.cross);
      this.at(offset, 0.4 - this.pull + this.slide * slide, p).lerp(this.path[this.path.length - 1], 1 - u);
      f += s * 1.65 * ease((t - 0.48) / 0.49);
    }
    if (this.outward) f = a;
    this.speed = t >= across ? 0 : this.last.distanceTo(p) / Math.max(dt, 0.001);
    this.spin = turn(this.heading, f) / Math.max(dt, 0.001);
    this.heading = h.root.rotation.y = f;
    this.last.copy(p);
    for (const o of this.parts) { o.position.copy(this.forward).multiplyScalar(-out).addScaledVector(this.right, offset); o.updateMatrix(); }
    h.air = null;
    h.pose = down > 0 ? "sit" : null;
    // The cane seat's height is the board, with a 45 mm pad above it.
    // On the deep cushion, match the two readers' hip heights as the
    // thighs settle. The woman's sit offset in Mover is 8 mm lower.
    const man = h.who === "man";
    h.seat = this.chair[3] + (this.reading ? (man ? 0 : 0.008) : man ? 0.029 : 0.044);
    // Step across the open space one foot at a time. Both heels must clear
    // the front legs before the chair can join the table.
    const feet = [1, -1].map(g => {
      if (this.reading) {
        const u = ease((t - (g > 0 ? 0.19 : 0.43)) / 0.45), angle = f - a;
        const x = g * 0.126 * Math.cos(angle);
        const z = 1.29 - 0.59 * ease(t / 0.61) - g * 0.123 * Math.sin(angle) - slide * (0.075 + g * 0.035);
        return this.at(x, z).setY(0.062 * Math.sin(Math.PI * u));
      }
      // Let a crossing chair leg pass the toe before lifting that foot.
      const first = g !== s, start = first ? (this.aside ? 0.345 : 0.28) : 0.55;
      const u = ease((t - start) / 0.42);
      const x = s * (first ? (this.aside ? 0.64 : 0.59) : 0.75) * (1 - u) + g * 0.112 * u;
      const around = first ? 0.11 * Math.sin(Math.PI * u) : 0;
      // Drawing the chair in, each foot takes two short steps, one after the other.
      const w = [0, 0.5].map(q => ease((v - q - (first ? 0 : 0.21)) / 0.29)), up = 0.03 * w.reduce((a, q) => a + Math.sin(Math.PI * q), 0);
      const z = (-0.19 + g * s * 0.105) * (1 - u) + (0.44 - this.pull + g * 0.035) * u + this.slide * (w[0] + w[1]) / 2 + around;
      return this.at(x + offset * u, z).setY(0.074 * Math.sin(Math.PI * u) + up);
    });
    // The longer forward swing needs an earlier lift on approach.
    // Once the right hand has pulled, let go before stepping away.
    // Change timing only at the ends of the reach, even if interrupted.
    if (t >= 0.17) this.gripped = true;
    if (t <= -0.14) this.gripped = false;
    const lead = s < 0 || (h.who === "man" && !this.gripped) ? 0.14 : 0;
    h.move.chair = { down, feet, plant: this.reading ? ease((t - 0.14) / 0.2) : ease(t / 0.24), side: s, hold: this.reading ? 0 : ease((t + lead) / (0.17 + lead)) * (1 - ease((t - 0.46) / 0.23)),
      rail: this.at(s * 0.272 + offset, 0.075 - out).setY(this.chair[3] + 0.255),
      grip: this.reading ? 0 : ease((u0 - 0.1) / 0.44) * (1 - ease((u0 - DRAW.to) / DRAW.rest)),
      // (a door beside the chair: the hand on that side stays in the lap)
      ends: [1, -1].map(g => g * this.aside < 0 ? null : this.at(g * 0.272 + offset, 0.075 - out).setY(this.chair[3] + 0.255)) };
  }

  private eye = new THREE.Vector3();
  /** Stay on the free side for the whole turn. Cut between set-ups instead of
   * flying from the walking camera through the learner or across a guest. */
  view(cam: THREE.PerspectiveCamera, h: Hero, aspect: number, clear: Clear) {
    const target = h.root.position.clone().addScaledVector(this.forward, -0.4 * (h.move.chair?.down ?? 0));
    target.y = 1.0 - 0.21 * (h.move.chair?.down ?? 0);
    const eye = this.eye, side = this.side || (this.chair[2] < -1.5 ? -1 : 1);
    const chest = target.clone().setY(Math.max(1.05, h.head.y - 0.25));
    if (eye.y === 0 || !clear(chest, eye)) {
      for (const sign of [side, -side]) {
        for (const [x, z] of this.aside ? [[0.98, 1.43], [0.94, 1.24]] : [[2.55, -0.86], [2.4, -0.36], [2.1, 0.26], [1.8, -0.6]]) {
          this.at(sign * x, this.reading ? 1.6 : z, eye).y = this.aside ? 1.58 : 1.82;
          if (clear(chest, eye) && clear(h.head, eye)) break;
          eye.y = 0;
        }
        if (eye.y) break;
      }
      if (!eye.y) this.at(0, this.reading ? 2.4 : -1.05, eye).y = 2.35;
    }
    cam.position.copy(eye);
    cam.lookAt(target);
    cam.fov = 360 / Math.PI * Math.atan(Math.max(1.16, 0.64 / aspect) * (this.aside ? 1.14 : 1) / eye.distanceTo(target));
  }

  release(h: Hero) {
    for (const o of this.parts) { o.position.setScalar(0); o.updateMatrix(); }
    h.pose = null;
    h.move.leaveChair();
  }
}
