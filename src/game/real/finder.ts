// The photo walk's camera (src/game/photowalk/): near what they are to take a picture of, and once they stand still, one looks with the learner's own
// eyes instead of over their back, so that nobody stands in the picture. The first look goes to the thing by itself, into the middle of the
// finder's frame; from there a hand turns it as always. With the first step one is behind them again.
import * as THREE from "three";
import type { PhotoSpot } from "../../content/townQuests";
import { useTownQuests } from "../photowalk/store";
import { GAZEBO_PARTS, MAILBOX_PARTS, box } from "../photowalk/subjects";
import { VISITOR_BENCH } from "../world/layout";
import type { Hero } from "./hero";
import { HERON } from "./maple/s9-square";
import { smallPlace } from "./maple/s9-small";
import { turnTo } from "./play";

/** What the game's finder is after: where it is, and the middle of the frame on the screen (parts of the picture, from above left). */
export interface Aim { id: string; x: number; y: number; z: number; cx: number; cy: number }
/** Where this look has the things to photograph, if not where the game has them (the letter box stands by the wall, the piñatas hang below their sign). */
const PLACES: Record<string, Partial<Record<"x" | "y" | "z", number>>> = {
  mailbox: { x: 22, y: 0.8, z: -0.75 },
  gazebo: { x: 30, y: 3.6, z: -30 },
  fountain: HERON,
  food_truck: { x: 33.5, y: 1.57, z: -17.118 },
  bus_stop: { x: -10, y: 1.55, z: 44.75 },
  pinata: { y: 1.5 },
};
export function photoThings(spots: PhotoSpot[]) {
  const old = spots.map((s) => [s, Object.getOwnPropertyDescriptors(s)] as const), mailbox = MAILBOX_PARTS.slice(), gazebo = GAZEBO_PARTS.slice();
  for (const s of spots) { const p = PLACES[s.id] ?? smallPlace(s); if (p) for (const [k, v] of Object.entries(p)) Object.defineProperty(s, k, { value: v, writable: true, configurable: true }); }
  // The rolled hood and body above the four short feet (maple/street.ts).
  MAILBOX_PARTS.splice(0, MAILBOX_PARTS.length, box({ x: 0.29, z: 0.28, bottom: -0.65, top: 0.24 }), box({ x: 0.28, z: 0.18, bottom: 0.24, top: 0.49 }));
  // (the bandstand: its roof with the drum on top, and its platform; the columns between them only made a tangle of lines)
  const ring = (r: number, ...ys: number[]) => ys.flatMap((y) => Array.from({ length: 8 }, (_, i): [number, number, number] => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [Math.cos(a) * r, y - 3.6, Math.sin(a) * r]; }));
  GAZEBO_PARTS.splice(0, GAZEBO_PARTS.length, [...ring(4.98, 4.09, 4.36), ...ring(1.3, 6.61)], [...ring(1.84, 7.05), ...ring(0.12, 8.1)], ring(4.42, 0.15, 1.15));
  return () => { for (const [s, d] of old) Object.defineProperties(s, d); MAILBOX_PARTS.splice(0, MAILBOX_PARTS.length, ...mailbox); GAZEBO_PARTS.splice(0, GAZEBO_PARTS.length, ...gazebo); };
}
const CALM = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, q = new THREE.Quaternion(), to = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, "YXZ");

/** What is broad (m): on a phone held upright they step to its wide lens, so that all of it fits. */
const BROAD: Record<string, number> = { gazebo: 14, fountain: 5.2 };
/** How far that lens opens, up and down (degrees): a phone's own reaches about 105; the bandstand is seen from so near that it takes all of it. */
const WIDEST: Record<string, number> = { gazebo: 108 };

// Game.interact parks the root at the exact centre of the east seat. The
// cinematic sit pose instead measures from the feet, 40 cm ahead of the hips.
// Leave the game root alone so leaveBench can restore the approach point.
export function visitorSeat(hero: Hero, player: THREE.Object3D) {
  const { x, z } = player.position;
  if (x !== VISITOR_BENCH.x + 0.45 || z !== VISITOR_BENCH.z || player.rotation.y !== 0) return;
  hero.pose = "sit";
  hero.root.position.set(x, 0.152, z + 0.4);
  hero.root.rotation.y = 0;
  hero.move.wall = hero.move.front = null;
}

export class Finder {
  private wide = 0;
  private k = 0; private t = 0; private still = 0; private off = { yaw: 0, pitch: 0 }; private id = ""; private last: Aim | null = null; private lost = 0;
  /** Whether one looks with the learner's eyes now (their figure is left out then). */
  get in() { return this.k > 0.62; }
  /** What their hands do: the phone in the hand on the way to the thing, up before the face once they stand (null: nothing). */
  hands(aim: Aim | null): "phone" | "snap" | null { return !aim ? null : this.still > 0.08 || this.k > 0 ? "snap" : "phone"; }
  /** After the walking camera has been placed. `head`: their eyes, `rig`: which way it looks (its pitch as given to it), `v`: how fast they go. */
  update(dt: number, cam: THREE.PerspectiveCamera, head: THREE.Vector3, rig: { yaw: number; pitch: number }, v: number, aim: Aim | null, fresh: boolean) {
    if (aim) { this.last = aim; this.lost = 0; } else { this.lost += dt; if (this.k > 0 && this.last && v < 0.12 && (this.lost < 1 || useTownQuests.getState().screen === "quiz")) aim = this.last; } /* (from the shutter on, and while they are asked what is in the picture, they go on looking at it) */
    this.still = v > 0.12 || !aim ? 0 : this.still + dt; const on = this.still > 0.42; if (fresh) this.k = 0; const was = this.k; this.k = Math.max(0, Math.min(1, this.k + (on ? dt / 0.7 : -dt / 0.4))); if (this.k <= 0) return;
    if (aim && on && (was <= 0 || aim.id !== this.id)) this.wide = cam.aspect < 1 && BROAD[aim.id] ? Math.min(WIDEST[aim.id] ?? 94, Math.max(cam.fov, (360 / Math.PI) * Math.atan(BROAD[aim.id] / 1.44 / Math.hypot(aim.x - head.x, aim.z - head.z) / cam.aspect))) : cam.fov;
    const tan = Math.tan((Math.max(cam.fov, this.wide) * Math.PI) / 360); if (aim && on && (was <= 0 || aim.id !== this.id)) { // (where the thing is, seen from here, if they look roughly that way)
      this.id = aim.id; const dx = aim.x - head.x, dy = aim.y - head.y, dz = aim.z - head.z, yaw = turnTo(rig.yaw, Math.atan2(dx, dz)), up = Math.atan2(dy, Math.hypot(dx, dz)), near = Math.abs(yaw) < 0.9; this.off = near ? { yaw: yaw + Math.atan((aim.cx - 0.5) * 2 * tan * cam.aspect), pitch: Math.max(-0.5, Math.min(0.75, up)) + rig.pitch + Math.atan((aim.cy - 0.5) * 2 * tan) } : { yaw: 0, pitch: 0.1 }; }
    this.t += dt; const s = this.k * this.k * (3 - 2 * this.k), hold = CALM ? 0 : 0.0022, /* (a phone held up in two hands is never quite still) */ yaw = rig.yaw + this.off.yaw + hold * (Math.sin(this.t * 1.1) + 0.6 * Math.sin(this.t * 2.7 + 1)), pitch = Math.max(-1.1, Math.min(1.1, this.off.pitch - rig.pitch + hold * (0.8 * Math.sin(this.t * 1.5 + 2) + 0.5 * Math.sin(this.t * 3.1)))); to.copy(head); to.x += Math.sin(yaw) * 0.09; to.z += Math.cos(yaw) * 0.09; q.setFromEuler(e.set(pitch, yaw + Math.PI, 0)); cam.position.lerp(to, s); cam.quaternion.slerp(q, s); if (this.wide > cam.fov) { cam.fov += (this.wide - cam.fov) * s; cam.updateProjectionMatrix(); }
  }
}
