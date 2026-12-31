// Camera rig: the follow camera outdoors, a fixed "dollhouse" angle indoors, and a conversation framing shot.
//
// Outdoors the camera stands back and above the player on an arm from their chest, looking a little ahead of where they
// are going; after a moment on the move it swings in behind them (eased, the way they turned), so walking back towards
// the camera turns the view round instead of showing the player's face all the way. Nothing solid comes between it and
// the player (`space`: the town's own geometry, occlusion.ts): where a wall or a roof would, the arm leans up (a
// wall behind them: the view looks down over their head into the street) or stays low (under a roof), whichever line is
// longest clear, and shortens to what is clear; with nothing clear behind them for a few metres (just out of a door,
// under an awning's edge) it goes up over their head. Leaning and shortening are eased (in quickly, out slowly), and the
// arm is never longer than what is clear along it, so the camera never passes through anything even for a frame. Drag
// to look round (it eases back behind the player once they walk on), the wheel to zoom. Through a door the camera
// starts close and settles out, so stepping out shows the street ahead.
import * as THREE from "three";
import { angleDiff, smoothstep, springStep } from "./movement";
import { PHONE_CAMERA_YAW_RATE } from "./rides/phoneDriveAssist";
import { GatewayView, type Gateway } from "./gatewayView";
import type { DepthMode } from "./depth";

interface RoomFrame {
  look: readonly [number, number, number];
  pitch: number;
  distance: number;
  /** Half of the room width to keep visible, including its near furniture. */
  halfWidth: number;
}

export interface InteriorView extends RoomFrame {
  display?: RoomFrame & { approach: { x: number; z: number }; span: number; portrait?: RoomFrame };
  /** A closer upright view can follow the reader across a wide room. Other rooms keep their authored framing. */
  portrait?: { halfWidth: number; trackX: number; distance?: number };
}

export type CamMode = "follow" | "interior" | "talk" | "stage";
/** The lens of a staged shot (the surf lesson, a mini-game's score): taller on an upright phone, the walking lens
 *  elsewhere (`wideFollowFov`, below). */
export const stageFov = (aspect: number): number => aspect < 0.87 ? 62 : wideFollowFov(aspect);

/** The follow camera's lean (radians above level, from the player's chest) and distance (m) by default (before 5 Nov
 *  2026: 0.42 from a point 1.3 m up, 10 m). */
export const FOLLOW = { pitch: 0.47, dist: 11.5 };

const ease = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));
/** The arms tried when the usual one is blocked: as it is, leaning further up, and lower (under an awning) (radians). */
const RAISES = [0, 0.08, 0.16, 0.24, 0.32, 0.4, 0.48, 0.56, -0.12, -0.24];
/** Up over the player's head when nothing behind them is clear for this far (m): the arm's lean and its length. */
const CRANE = { below: 3, pitch: 1.22, len: 6 };
/** Indoors on an upright phone: how much further into the room the camera looks (m; interiorLook). */
const ROOM_BACK = 3;
const WORLD_FAR = 900;
/** Standing still, the yaws tried round from the camera's own (rad): the nearer ways first, to straight in front last
 *  (a doorway with someone in it right behind, as at Tienda El Faro's door). */
const STAND_TRIES = [0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.7, -2.7, Math.PI];

const { clamp, degToRad, radToDeg } = THREE.MathUtils;
const verticalFov = (halfHorizontal: number, aspect: number) => radToDeg(2 * Math.atan(Math.tan(degToRad(halfHorizontal)) / aspect));
const wideFollowFov = (aspect: number) => aspect > 1.9 ? clamp(verticalFov(40, aspect), 38, 55) : 55;

const JOLT_TIME = 0.42;
const STONE_SHOT_SECONDS = 0.26;
type TaxiArm = { yaw: number; back: number; up: number };
const TAXI_CHASE: TaxiArm = { yaw: 0, back: 12, up: 4.7 };
const TAXI_RETRY: TaxiArm = { yaw: degToRad(20), back: 10.8, up: 3.7 };
// Set the eye on the road side of the terminal's posts before the greeting appears.
const TAXI_ROADSIDE: TaxiArm = { yaw: degToRad(20), back: 4.6, up: 3.3 };
const TAXI_PICKUP_LOOK = 4.6;
const TAXI_ALTERNATES: readonly TaxiArm[] = [
  { yaw: degToRad(35), back: 9, up: 4.5 },
  { yaw: degToRad(-45), back: 8, up: 4.5 },
  { yaw: 0, back: 6, up: 8 },
];
const TAXI_HOLD_METRES = 6;
const TAXI_BLEND_SECONDS = 0.4;
const TAXI_PICKUP_BLEND_SECONDS = 1.15;

export type TaxiSubject = {
  position: THREE.Vector3;
  heading(): number;
  width: number;
  length: number;
  height: number;
};
type Sightline = ((from: THREE.Vector3, to: THREE.Vector3) => boolean) & {
  clearPickup?(camera: THREE.PerspectiveCamera, subject: TaxiSubject): boolean;
};
type StandFrame = { eye: readonly [number, number, number]; look: readonly [number, number, number]; fov?: number; shiftY?: number };

export class CameraRig {
  gateway?: Gateway;
  private readonly gatewayView = new GatewayView();
  cam: THREE.PerspectiveCamera;
  mode: CamMode = "follow";
  yaw = Math.PI;            // camera behind the player looking north by default
  pitch = FOLLOW.pitch;
  homePitch = FOLLOW.pitch;
  dist = FOLLOW.dist;
  target = new THREE.Vector3();
  private curPos = new THREE.Vector3();
  private curLook = new THREE.Vector3();
  private walkingFov?: number;
  private readonly readingEye = new THREE.Vector3();
  private taxiShot: {
    subject: TaxiSubject;
    clear: Sightline;
    arm: TaxiArm;
    heading: number;
    distance: number;
    elapsed: number;
    nextCheck: number;
    last: THREE.Vector3;
    pickup: boolean;
  } | null = null;
  taxiSnapRays = 0;
  private taxiFov = 55;
  private taxiArm = { ...TAXI_CHASE };
  private taxiRight = new THREE.Vector3();
  private taxiForward = new THREE.Vector3();
  private manualT = 0;
  private stoneShot?: {
    pos: THREE.Vector3; look: THREE.Vector3; from: THREE.Vector3; fromLook: THREE.Vector3; elapsed: number; fov?: number;
  };
  get stoneFov() { return this.stoneShot?.fov; }

  frameStone({ pos, look, fov }: { pos: THREE.Vector3; look: THREE.Vector3; fov?: number }, immediate = false) {
    this.stoneShot = { pos, look, fov, from: this.curPos.clone(), fromLook: this.curLook.clone(), elapsed: immediate ? STONE_SHOT_SECONDS : 0 };
  }

  clearStoneShot() {
    if (!this.stoneShot) return;
    this.stoneShot = undefined;
    this.blendT = this.reducedMotion?.matches ? 0 : 0.65;
  }
  interiorBounds: { w: number; d: number; counter?: boolean; frontMark?: { x: number; markZ: number }; cabinetCorner?: boolean } = { w: 16, d: 12 };
  interiorView?: InteriorView;
  talk: { pos: THREE.Vector3; look: THREE.Vector3; fov?: number } | null = null;
  /** "stage": the camera goes where it is put, eased (the surf lesson: src/game/surf/): where it stands, what it looks
   *  at, and how fast it gets there (1/s). */
  stage: { pos: THREE.Vector3; look: THREE.Vector3; rate: number; fov?: number; shiftY?: number } | null = null;
  /** What the follow camera keeps clear of (Game: the town's OcclusionField; nothing indoors): how far along a line
   *  one gets before something solid (0–1), whether a spot is inside something, whether it is over something one can't
   *  walk into (a building, a gazebo, a stall, a car: the camera stands over open ground). */
  space: { free(a: THREE.Vector3, b: THREE.Vector3): number; inside(p: THREE.Vector3): boolean; overSolid(x: number, z: number): boolean } | null = null;
  viewShift = { x: 0, y: 0 };
  /** Where the player is heading (radians, Game's headings), how fast (m/s) and where they will be in a moment (out of
   *  walls); Game sets it every frame. */
  motion = { dir: 0, speed: 0, next: new THREE.Vector3() };
  /** How far the player's own drags have turned the camera since Game last took it (its steering turns with them). */
  manualTurn = 0;
  /** A finger or the mouse is dragging the view. */
  dragging = false;
  /** Set for one frame at a time (the realistic look's rooms): the lens has hardly any room, so it comes round behind
   *  the player at once; or the player walks straight towards it and will soon be at the wall or the door behind it, so
   *  it stays where it is and they come up to it. */
  hurry = false;
  wait = false;
  /** The player is in the air (a jump): the arm stays as it is until they are down. Jumping up through a shelter's
   *  roof must not bring the camera in on them for the moment the roof is in between (the cut-out shows them). */
  hold = false;
  /** At a boat's helm on a phone held upright (Game sets it): the arm a little higher and longer and the look a little
   *  ahead of the bow (`helmFrame`): a little lower and further back than at the wheel, so the boat sits above the stick
   *  and the buttons with the horizon in sight (chosen from screenshots at 390×844 and 390×664, 22 Nov 2026). */
  portraitHelm = false;
  helmFrame = { pitch: -0.1, dist: 3, ahead: 1 };
  private yawVel = 0;
  private movingT = 0;
  private lastDir = 0;
  private gapSign = 1;
  private ahead = new THREE.Vector3();
  /** The arm as it is (eased like springs, no kinks): its lean and its length, and how fast they change. */
  private armP = FOLLOW.pitch;
  private armL = FOLLOW.dist;
  private armPv = 0;
  private armLv = 0;
  private wantP = FOLLOW.pitch;
  private wantL = FOLLOW.dist;
  /** The yaw the arms are tried at (the camera's own, or where its swing is taking it). */
  private evalYaw = Math.PI;
  /** How far into something solid the camera's spot went last frame (m; 0: not). */
  private intrude = 0;
  private lastKey = "";
  private lastBest: { p: number; l: number } | null = null;
  /** Boxed in: the yaw with room that the camera slides round to (null: none), and when to look again (s). */
  private slideYaw: number | null = null;
  private slideT = 0;
  /** Standing still and boxed in: the yaw with a proper view the camera is on its way to, kept until it gets there. */
  private standYaw: number | null = null;
  private standFrameActive?: StandFrame;
  private standFrameDismissed = false;
  private readonly reducedMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  /** After a change of mode (the end of a conversation) or a door: how long the camera still glides to its place (s). */
  private blendT = 0;
  private lastMode: CamMode = "follow";
  followScale = 1;
  private chest = new THREE.Vector3();
  private feet = new THREE.Vector3();
  private look = new THREE.Vector3();
  private interiorAim = new THREE.Vector3();
  private interiorPosition = new THREE.Vector3();
  private displayNear = false;
  private v1 = new THREE.Vector3();
  private v2 = new THREE.Vector3();

  private shortenedRoomFar = false;

  constructor(aspect: number, private readonly depthMode: DepthMode = "near") {
    this.cam = new THREE.PerspectiveCamera(50, aspect, 0.1, WORLD_FAR);
  }

  /** Park an indoor view while a temporary activity borrows the camera. */
  parkView() {
    const saved = {
      mode: this.mode, lastMode: this.lastMode, stage: this.stage, talk: this.talk,
      yaw: this.yaw, pitch: this.pitch, dist: this.dist, blendT: this.blendT,
      target: this.target.clone(), position: this.curPos.clone(), look: this.curLook.clone(),
      fov: this.cam.fov, zoom: this.cam.zoom, shift: { ...this.viewShift },
      view: this.cam.view ? { ...this.cam.view } : null,
    };
    return () => {
      Object.assign(this, {
        mode: saved.mode, lastMode: saved.lastMode, stage: saved.stage, talk: saved.talk,
        yaw: saved.yaw, pitch: saved.pitch, dist: saved.dist, blendT: saved.blendT,
      });
      this.target.copy(saved.target);
      this.curPos.copy(saved.position);
      this.curLook.copy(saved.look);
      this.cam.fov = saved.fov;
      this.cam.zoom = saved.zoom;
      this.cam.view = saved.view ? { ...saved.view } : null;
      this.viewShift = { ...saved.shift };
      this.cam.updateProjectionMatrix();
      this.applyPose();
    };
  }

  resize(w: number, h: number, sidewaysPhone: boolean) {
    const aspect = w / h;
    this.cam.aspect = aspect;
    this.cam.updateProjectionMatrix();
    // Keep the player about as tall as with the narrowest sideways lens, even on shorter, less wide phones.
    this.followScale = sidewaysPhone ? Math.tan(degToRad(19)) / Math.tan(degToRad(wideFollowFov(aspect) / 2)) : 1;
  }

  drag(dx: number, dy: number) {
    this.clearTaxiShot(true);
    this.yaw -= dx * 0.005;
    this.manualTurn -= dx * 0.005;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.003, 0.12, 1.2);
    this.manualT = 1.4;
    this.yawVel = 0;
  }
  zoom(delta: number) {
    this.clearTaxiShot(true);
    this.dist = THREE.MathUtils.clamp(this.dist * (1 + delta * 0.001), 5, 22);
  }
  get manuallyAiming() { return this.dragging || this.manualT > 0; }
  get presentedLook(): THREE.Vector3 { return this.curLook; }

  restoreWalkingLens() {
    if (this.walkingFov === undefined) return;
    this.cam.fov = this.walkingFov;
    this.walkingFov = undefined;
    this.cam.updateProjectionMatrix();
  }

  /** Lay the reading shot over the live walking pose, so walking and steering keep their own camera state. */
  presentReadingView(shot: THREE.PerspectiveCamera, weight: number, w: number, h: number) {
    const { cam } = this;
    const view = cam.view?.enabled ? cam.view : null;
    const lerp = THREE.MathUtils.lerp;
    const eye = this.readingEye.copy(cam.position).lerp(shot.position, weight);
    if (this.space?.inside(eye)) {
      // Keep the orbit out of masonry even when the walking arm and reading eye are on opposite sides of a corner.
      const from = weight < 0.5 ? cam.position : shot.position;
      eye.lerp(from, 0.5);
      if (this.space.inside(eye)) eye.copy(from);
    }
    this.walkingFov = cam.fov;
    cam.position.copy(eye);
    cam.quaternion.slerp(shot.quaternion, weight);
    cam.fov = lerp(cam.fov, shot.fov, weight);
    cam.near = lerp(cam.near, shot.near, weight);
    const x = lerp(view ? view.offsetX / view.fullWidth : 0, shot.view!.offsetX / shot.view!.fullWidth, weight);
    const y = lerp(view ? view.offsetY / view.fullHeight : 0, shot.view!.offsetY / shot.view!.fullHeight, weight);
    cam.setViewOffset(w, h, x * w, y * h, w, h);
    cam.updateMatrixWorld();
  }
  get standView() { return this.mode === "follow" && !this.taxiShot ? this.standFrameActive : undefined; }
  get taxiView() { return this.mode === "follow" && !!this.taxiShot; }

  /** Snap to the target. An authored yaw cancels any unfinished turn from the previous view. */
  snap(yaw?: number) {
    this.gatewayView.update(0, this.target, undefined, false);
    if (this.standFrameActive || this.standFrameDismissed) this.slideYaw = this.standYaw = null;
    this.standFrameActive = undefined;
    this.standFrameDismissed = false;
    if (yaw !== undefined) {
      this.yaw = yaw;
      this.yawVel = 0;
      this.slideYaw = this.standYaw = null;
    }
    if (this.mode === "talk") this.joltT = JOLT_TIME;
    if (this.mode === "follow") {
      this.ahead.set(0, 0, 0);
      this.curPos.copy(this.placeFollow(0, true));
      this.curLook.copy(this.look);
    } else {
      this.curPos.copy(this.desiredPos());
      this.curLook.copy(this.mode === "interior"
        ? this.interiorView ? this.interiorAim : this.interiorLook()
        : this.desiredLook());
    }
    this.blendT = 0;
    this.lastMode = this.mode;
    if (this.mode === "interior" || this.shortenedRoomFar) this.updateDepth();
  }

  /** Put the camera at the rig's current pose without advancing the simulation. */
  applyPose() {
    this.cam.position.copy(this.curPos);
    const overTable = this.mode === "interior" && this.cam.aspect < 0.87
      && this.interiorView?.display?.portrait && this.curPos.z <= this.curLook.z;
    // Keep the far edge of the table at the top as the portrait arm passes vertical.
    if (overTable) this.cam.up.set(0, 0, -1);
    this.cam.lookAt(this.curLook);
    if (overTable) this.cam.up.set(0, 1, 0);
  }

  /** Resume follow from the camera already presented at a scene handoff. */
  seedFollow() {
    this.curPos.copy(this.cam.position);
    this.curLook.set(0, 0, -1).applyQuaternion(this.cam.quaternion).add(this.curPos);
  }

  /** Pick a view under the pickup/retry fade, with at most five positions and four rays each. */
  snapTaxi(subject: TaxiSubject, clear: Sightline, pickup = false) {
    const points = this.taxiSightPoints(subject);
    const candidate = new THREE.Vector3();
    const heading = subject.heading();
    this.taxiSnapRays = 0;
    const candidates = [pickup ? TAXI_ROADSIDE : TAXI_RETRY, TAXI_CHASE, ...TAXI_ALTERNATES];
    const frame = pickup && clear.clearPickup ? new THREE.PerspectiveCamera(55, this.cam.aspect, this.cam.near, this.cam.far) : undefined;
    const look = this.taxiLook(subject.position, heading, new THREE.Vector3(), pickup ? TAXI_PICKUP_LOOK : undefined);
    const arm = candidates.find((arm) => {
      this.taxiPosition(subject.position, heading, arm, candidate);
      let visible = 0;
      for (const point of points) {
        this.taxiSnapRays++;
        if (clear(candidate, point)) visible++;
      }
      if (visible !== points.length) return false;
      if (!frame) return true;
      frame.position.copy(candidate);
      frame.lookAt(look);
      frame.fov = this.taxiFrameFov(subject, heading, candidate, look);
      frame.updateProjectionMatrix();
      frame.updateMatrixWorld();
      return clear.clearPickup!(frame, subject);
    });
    if (!arm) return false;

    this.standFrameActive = undefined;
    this.standFrameDismissed = false;
    this.mode = this.lastMode = "follow";
    this.blendT = this.manualT = this.yawVel = 0;
    this.slideYaw = this.standYaw = null;
    this.taxiShot = { subject, clear, arm, heading, distance: 0, elapsed: 0, nextCheck: 0, last: subject.position.clone(), pickup };
    this.placeTaxiShot(this.taxiShot);
    this.joltT = JOLT_TIME;
    this.cam.fov = this.fovFor(this.cam.aspect, 1, false);
    this.cam.updateProjectionMatrix();
    this.cam.position.copy(this.curPos);
    this.cam.lookAt(this.curLook);
    this.cam.updateMatrixWorld();
    return true;
  }

  clearTaxiShot(blend = false) {
    if (!this.taxiShot) return;
    this.taxiShot = null;
    this.lastKey = "";
    this.blendT = blend ? TAXI_BLEND_SECONDS : 0;
  }

  private taxiSightPoints({ position: p, heading, width, height, length }: TaxiSubject) {
    const h = heading(), forwardX = Math.sin(h), forwardZ = Math.cos(h);
    const rear = -length * 0.5, side = width * 0.5;
    return [
      new THREE.Vector3(p.x, p.y + height, p.z),
      new THREE.Vector3(p.x + forwardX * rear + forwardZ * side, p.y + height * 0.5, p.z + forwardZ * rear - forwardX * side),
      new THREE.Vector3(p.x + forwardX * rear - forwardZ * side, p.y + height * 0.5, p.z + forwardZ * rear + forwardX * side),
      new THREE.Vector3(p.x + forwardX * 6, p.y + 0.2, p.z + forwardZ * 6),
    ];
  }

  private taxiPosition(position: THREE.Vector3, heading: number, arm: TaxiArm, out: THREE.Vector3) {
    const yaw = heading + arm.yaw;
    // The short landscape frame needs a flatter sightline to fit the street above the thumbs.
    const up = this.cam.aspect > 1.9 ? arm.up * 0.73 : arm.up;
    return out.set(position.x - Math.sin(yaw) * arm.back, position.y + up, position.z - Math.cos(yaw) * arm.back);
  }

  private mixTaxiArm(arm: TaxiArm, blend: number) {
    const mix = THREE.MathUtils.lerp;
    this.taxiArm.yaw = mix(arm.yaw, TAXI_CHASE.yaw, blend);
    this.taxiArm.back = mix(arm.back, TAXI_CHASE.back, blend);
    this.taxiArm.up = mix(arm.up, TAXI_CHASE.up, blend);
    return this.taxiArm;
  }

  private placeTaxiShot({ subject, heading, arm, elapsed, pickup }: NonNullable<CameraRig["taxiShot"]>) {
    const p = subject.position;
    const blend = smoothstep(0, pickup ? TAXI_PICKUP_BLEND_SECONDS : TAXI_BLEND_SECONDS, elapsed);
    const frame = this.mixTaxiArm(arm, blend);
    this.yaw = heading + frame.yaw;
    this.taxiPosition(p, heading, frame, this.curPos);
    // Aim into the street as the cab turns, while its trailing camera arm eases around behind it.
    const course = heading + 0.85 * angleDiff(subject.heading(), heading);
    this.taxiLook(p, course, this.curLook, pickup ? THREE.MathUtils.lerp(TAXI_PICKUP_LOOK, 3.2, blend) : undefined);
    this.chest.copy(p).y += 1.35;
    this.taxiFov = this.taxiFrameFov(subject, subject.heading(), this.curPos, this.curLook);
  }

  private taxiLook(p: THREE.Vector3, course: number, out: THREE.Vector3, ahead = 3.2) {
    return out.set(p.x + Math.sin(course) * ahead, p.y + 1.45, p.z + Math.cos(course) * ahead);
  }

  private taxiFrameFov(subject: TaxiSubject, heading: number, pos: THREE.Vector3, look: THREE.Vector3) {
    // Match the cab's screen width as the arm moves under the fade and out from the stand.
    const p = subject.position;
    const forward = this.taxiForward.subVectors(look, pos).normalize();
    const right = this.taxiRight.set(-forward.z, 0, forward.x).normalize();
    const fx = Math.sin(heading), fz = Math.cos(heading);
    let left = Infinity, rightEdge = -Infinity;
    for (const along of [-subject.length / 2, subject.length / 2]) {
      for (const across of [-subject.width / 2, subject.width / 2]) {
        for (const y of [0, subject.height]) {
          const corner = this.v2.set(p.x + along * fx + across * fz, p.y + y, p.z + along * fz - across * fx)
            .sub(pos);
          const x = corner.dot(right) / corner.dot(forward);
          left = Math.min(left, x);
          rightEdge = Math.max(rightEdge, x);
        }
      }
    }
    const width = this.cam.aspect < 0.87 ? 0.25 : this.cam.aspect > 1.9 ? 0.115 : 0.125;
    return radToDeg(2 * Math.atan((rightEdge - left) / (2 * this.cam.aspect * width)));
  }

  private updateTaxiShot(dt: number) {
    const shot = this.taxiShot!;
    const { subject, clear, arm, last, pickup } = shot;
    shot.distance += Math.hypot(subject.position.x - last.x, subject.position.z - last.z);
    last.copy(subject.position);
    shot.nextCheck -= dt;
    const blendSeconds = pickup ? TAXI_PICKUP_BLEND_SECONDS : TAXI_BLEND_SECONDS;
    const holdMetres = pickup ? 10 : TAXI_HOLD_METRES;
    // While departing, a small steering correction should not swing the eye back into the stand.
    if (!pickup || shot.distance >= holdMetres) {
      shot.heading += angleDiff(subject.heading(), shot.heading) * (1 - Math.exp(-dt / 0.2));
    }
    if (arm !== TAXI_CHASE && shot.elapsed < blendSeconds && shot.distance >= holdMetres && shot.nextCheck <= 0) {
      const points = this.taxiSightPoints(subject);
      const clearAt = (frame: TaxiArm) => {
        const from = this.taxiPosition(subject.position, shot.heading, frame, this.v1);
        return points.every((point) => clear(from, point));
      };
      const next = this.reducedMotion?.matches ? blendSeconds : Math.min(blendSeconds, shot.elapsed + dt);
      if ((shot.elapsed > 0 || clearAt(TAXI_CHASE)) && clearAt(this.mixTaxiArm(arm, smoothstep(0, blendSeconds, next)))) {
        shot.elapsed = next;
      } else {
        shot.nextCheck = 0.2;
      }
    }
    this.placeTaxiShot(shot);
  }

  /** Reserve the touch control row using the lowest projected bumper corner. */
  taxiTouchShift(w: number, h: number, controlTop: number) {
    const { position, heading, length, width } = this.taxiShot!.subject;
    const yaw = heading(), fx = Math.sin(yaw), fz = Math.cos(yaw);
    const cam = this.cam, priorShift = cam.view?.enabled ? cam.view.offsetY : 0;
    cam.updateMatrixWorld();
    let bottom = 0;
    for (const along of [-length / 2, length / 2]) for (const across of [-width / 2, width / 2]) {
      const point = this.v2.set(position.x + along * fx + across * fz, position.y,
        position.z + along * fz - across * fx).project(cam);
      bottom = Math.max(bottom, (1 - point.y) * h / 2 + priorShift);
    }
    const framing = w < h ? -h * 0.018 : h * 0.035;
    return Math.max(framing, bottom - (controlTop - 16));
  }

  /** In "stage" mode: there at once (the first frame, after a fade). */
  stageSnap() {
    if (!this.stage) return;
    this.curPos.copy(this.stage.pos);
    this.curLook.copy(this.stage.look);
    if (this.stage.fov !== undefined) {
      this.cam.fov = this.stage.fov;
      this.cam.updateProjectionMatrix();
    }
  }

  /** Look over the learner's shoulder toward the hotel entrance while the fare is on screen. */
  taxiHotelArrival(door: { x: number; z: number; outX: number; outZ: number; rot: number }) {
    const upright = this.cam.aspect < 0.87;
    const outward = new THREE.Vector3(Math.sin(door.rot), 0, Math.cos(door.rot));
    const right = new THREE.Vector3(outward.z, 0, -outward.x);
    const pos = new THREE.Vector3(door.outX, 4.25, door.outZ)
      .addScaledVector(outward, 7.2).addScaledVector(right, 2.35);
    const look = new THREE.Vector3(door.x, 1.3, door.z).addScaledVector(right, upright ? 0.55 : 4.5);
    this.stage = { pos, look, fov: stageFov(this.cam.aspect), rate: 4, shiftY: upright ? 0.22 : 0 };
    this.mode = "stage";
    this.stageSnap();
    this.applyPose();
    this.cam.updateMatrixWorld();
  }

  /** Coming through a door, after snap(): outdoors the camera starts up over the player's head (as far as is clear),
   *  looking out where they face, and settles down and back behind them as they walk out; indoors it starts a little
   *  nearer the room and settles out. */
  arrive() {
    if (this.mode === "follow") {
      this.armP = this.wantP = CRANE.pitch;
      this.armL = this.wantL = Math.max(1.2, this.armLen(CRANE.pitch, 4.5));
      this.armPv = this.armLv = 0;
      this.curPos.copy(this.dirAt(this.armP, this.v1).multiplyScalar(this.armL).add(this.chest));
      this.ahead.set(Math.sin(this.yaw) * 1.5, 0, Math.cos(this.yaw) * 1.5);
      this.look.set(this.target.x + this.ahead.x, this.target.y + 1.45, this.target.z + this.ahead.z);
      this.curLook.copy(this.look);
      this.blendT = 0;
    } else if (this.mode === "interior" && !this.interiorView && !this.interiorBounds.counter) {
      this.curPos.lerp(this.curLook, 0.22);
      this.blendT = 0.9;
    }
  }

  // Open up the portrait view as the learner enters the front half of The Corner Pocket.
  cabinetCornerFrame() {
    if (!this.interiorBounds.cabinetCorner) return 0;
    return smoothstep(0, 2.8, this.target.z) * (1 - smoothstep(0.68, 0.87, this.cam.aspect));
  }

  private displayWeight() {
    const display = this.interiorView?.display;
    if (!display) { this.displayNear = false; return 0; }
    const dx = Math.max(0, Math.abs(this.target.x - display.approach.x) - display.span / 2);
    const dz = Math.max(0, this.target.z - display.approach.z);
    const distance = Math.hypot(dx, dz);
    // A completed walking route can stop within 0.35 m of the mark.
    const arrival = 0.35;
    if (this.reducedMotion?.matches) {
      this.displayNear = distance <= (this.displayNear ? 0.52 : arrival);
      return Number(this.displayNear);
    }
    this.displayNear = false;
    return 1 - smoothstep(arrival, 2, distance);
  }

  /** Indoors the view stays centred inside the room (never on the dark area beyond the open front). */
  private interiorLook(weight = 0, display?: RoomFrame) {
    if (this.interiorView) {
      const view = this.interiorView, look = this.interiorAim.set(...view.look);
      if (this.cam.aspect < 0.87 && view.portrait) look.x = THREE.MathUtils.clamp(this.target.x, -view.portrait.trackX, view.portrait.trackX);
      if (display && weight === 1) look.set(...display.look);
      else if (display && weight) look.lerp(this.v1.set(...display.look), weight);
      return look;
    }
    if (this.interiorBounds.counter) {
      // Frame the work surface from the doorway, then track visitors into either aisle.
      return new THREE.Vector3(this.target.x * .78, 1.08, -.98 + this.target.z * .19);
    }
    const halfW = this.interiorBounds.w / 2 - 3, halfD = this.interiorBounds.d / 2;
    const tx = THREE.MathUtils.clamp(this.target.x, -Math.max(0, halfW), Math.max(0, halfW));
    // on a phone held upright the lens is tall (fovFor): the look ROOM_BACK m further into the room than the player, so
    // once they step in the bottom of the view is the room, not the doormat and the street outside the door; at the door
    // itself (the same limit as before) they stay well above the bottom edge
    // At a front-wall listening mark, keep the handset above the portrait interaction prompt.
    const mark = this.interiorBounds.frontMark;
    const near = mark && this.cam.aspect < 0.87
      ? 1 - THREE.MathUtils.smoothstep(Math.hypot(tx - mark.x, this.target.z - mark.markZ), 1.35, 3.5) : 0;
    const back = this.cam.aspect < 0.87 ? ROOM_BACK * (1 - near) : 0;
    const lo = -halfD + 3, hi = Math.max(lo, halfD - 3.5 + near * 1.5);
    const tz = THREE.MathUtils.clamp(this.target.z - 0.5 - back, lo, hi);
    const corner = this.cabinetCornerFrame();
    const center = 1.78 + clamp(this.target.x, 0, 4.2) * 0.30;
    return new THREE.Vector3(THREE.MathUtils.lerp(tx, center, corner), 1.2, tz);
  }

  private desiredLook() {
    if (this.mode === "talk" && this.talk) return this.talk.look;
    return new THREE.Vector3(this.target.x, this.target.y + 1.3, this.target.z);
  }
  private desiredPos() {
    if (this.mode === "talk" && this.talk) return this.talk.pos;
    if (this.mode === "interior") {
      if (this.interiorBounds.counter) {
        const upright = this.cam.aspect < .87;
        return this.interiorLook().add(this.v1.set(upright ? 1.18 : 1.45, upright ? 2.52 : 1.93, upright ? 4.34 : 3.68));
      }
      const view = this.interiorView;
      const tangent = Math.tan(degToRad(this.fovFor(this.cam.aspect, 1, false) / 2));
      const portrait = this.cam.aspect < 0.87 ? view?.portrait : undefined;
      const horizontal = tangent * this.cam.aspect;
      let reach = view ? Math.max(portrait?.distance ?? view.distance, (portrait?.halfWidth ?? view.halfWidth) / horizontal)
        : Math.max(9, Math.min(15, this.interiorBounds.w * 0.55 + 4));
      const corner = this.cabinetCornerFrame();
      reach += corner * (4.8 - clamp(this.target.x, 0, 4.2) * 0.72);
      let pitch = view?.pitch ?? (0.78 - 0.15 * corner);
      const display = (this.cam.aspect < 0.87 ? view?.display?.portrait : undefined) ?? view?.display;
      const weight = this.displayWeight();
      if (display && weight) {
        reach = THREE.MathUtils.lerp(reach, Math.max(display.distance, display.halfWidth / horizontal), weight);
        pitch = THREE.MathUtils.lerp(pitch, display.pitch, weight);
      }
      const L = this.interiorLook(weight, display);
      return this.interiorPosition.set(L.x, L.y + Math.sin(pitch) * reach, L.z + Math.cos(pitch) * reach);
    }
    const h = Math.sin(this.pitch) * this.dist, r = Math.cos(this.pitch) * this.dist;
    return new THREE.Vector3(this.target.x - Math.sin(this.yaw) * r, this.target.y + 1.3 + h, this.target.z - Math.cos(this.yaw) * r);
  }

  /** The arm's direction from the chest, leaning `p` up, behind the player (opposite where the camera faces, or would
   *  face at `yaw`). */
  private dirAt(p: number, out: THREE.Vector3, yaw = this.evalYaw) {
    const c = Math.cos(p);
    return out.set(-Math.sin(yaw) * c, Math.sin(p), -Math.cos(yaw) * c);
  }
  /** How much of an arm of length `len` leaning `p` is clear from the chest out (m). */
  private freeLen(p: number, len: number) {
    if (!this.space) return len;
    return this.space.free(this.chest, this.dirAt(p, this.v1).multiplyScalar(len).add(this.chest)) * len;
  }
  /** How long the arm leaning `p` can be: clear from the chest out, the camera over open ground (not over a roof, a
   *  gazebo, a stall) and the player's feet in sight from it too (so nothing below the camera, a roof's edge, hides
   *  them); shortened in steps until all three hold (m, at least 0.9). */
  private armLen(p: number, len: number) {
    const fl = this.freeLen(p, len);
    if (!this.space) return fl;
    const t = this.target, d = this.dirAt(p, this.v2);
    this.feet.set(t.x, t.y + 0.25, t.z);
    for (const k of [1, 0.9, 0.8, 0.7, 0.6, 0.51, 0.43, 0.36, 0.3, 0.25]) {
      const L = fl * k;
      if (L < 0.9) break;
      const cam = this.v1.copy(d).multiplyScalar(L).add(this.chest);
      if (this.space.overSolid(cam.x, cam.z)) continue;
      if (this.space.free(this.feet, cam) >= 0.999) return L;
    }
    return Math.min(fl, 0.9);
  }

  /** The best arm with the camera facing `yaw`: the one that goes furthest clear, up to about 7 m (further adds
   *  little), in favour of the lower ones (a lower view a little nearer beats a bird's-eye one over a roof); up over the
   *  head only if no arm is clear for 3 m. */
  private bestArm(yaw: number) {
    this.evalYaw = yaw;
    const pitch = this.pitch + (this.portraitHelm ? this.helmFrame.pitch : 0);
    const dist = this.dist * this.followScale + (this.portraitHelm ? this.helmFrame.dist : 0);
    let bestP = Math.min(1.3, pitch), bestL = dist, score = -1;
    for (const r of RAISES) {
      const p = THREE.MathUtils.clamp(pitch + r, 0.12, 1.3), fl = this.armLen(p, dist), sc = Math.min(fl, 7) * (1 - (r > 0 ? 0.9 : 1.4) * Math.abs(r));
      if (sc > score + 1e-6) { score = sc; bestP = p; bestL = fl; }
      if (fl >= dist * 0.999) break;
    }
    if (bestL < CRANE.below) {
      const fl = this.armLen(CRANE.pitch, CRANE.len);
      if (fl > bestL + 1) { bestP = CRANE.pitch; bestL = fl; }
    }
    return { p: bestP, l: bestL };
  }

  /** Where the follow camera stands now (see the top of the file); `snap`: no easing (a new place). Sets `look`. */
  private placeFollow(dt: number, snap: boolean) {
    const t = this.target, a = this.ahead;
    this.chest.set(t.x, t.y + 1.35, t.z);
    this.look.set(t.x + a.x, t.y + 1.45, t.z + a.z);
    // (the same question as last frame, standing still with the camera settled: the same answer)
    const m = this.motion, moving = Math.abs(this.yawVel) > 0.15 || m.speed > 0.8;
    const key = moving || snap ? "" : [t.x, t.z, this.yaw, this.pitch, this.dist * this.followScale, +this.portraitHelm].map((v) => v.toFixed(3)).join();
    let best: { p: number; l: number };
    if (this.lastBest && ((key && key === this.lastKey) || (this.hold && !snap))) best = { ...this.lastBest };
    else {
      best = this.bestArm(this.yaw);
      // no longer than will be clear a moment on, the swing and the walk carried on: the arm starts coming in before
      // something comes between, not after
      if (moving) {
        const tx = t.x, tz = t.z;
        t.set(m.next.x, t.y, m.next.z);
        this.chest.set(t.x, t.y + 1.35, t.z);
        best.l = Math.min(best.l, this.bestArm(this.yaw + this.yawVel * 0.3).l);
        t.set(tx, t.y, tz);
        this.chest.set(t.x, t.y + 1.35, t.z);
      }
      this.lastKey = key;
      this.lastBest = { ...best };
    }
    this.evalYaw = this.yaw;
    const bestP = best.p, bestL = best.l;
    if (snap) { this.armP = this.wantP = bestP; this.armL = this.wantL = bestL; this.armPv = 0; this.armLv = 0; }
    else {
      // (what the arm wants, smoothed a little first, so even a sudden change starts gently; at once if the arm as it
      // is now would be in the way)
      const urgent = (bestL < this.armL - 0.5 && this.freeLen(this.armP, this.armL) < this.armL - 0.3) || this.intrude > 0;
      this.wantP = ease(this.wantP, bestP, this.dragging ? 30 : 12, dt);
      this.wantL = ease(this.wantL, bestL, bestL < this.wantL ? (urgent ? 40 : 18) : 8, dt);
      [this.armP, this.armPv] = springStep(this.armP, this.armPv, this.wantP, this.dragging ? 16 : this.wantP > this.armP ? 7 : 3.5, dt);
      [this.armL, this.armLv] = springStep(this.armL, this.armLv, this.wantL, this.wantL < this.armL ? (urgent ? 17 : 12) : 3.2, dt);
    }
    // never inside anything for long: if the camera's own spot is in something solid (a column it grazed), the arm
    // comes in to what is clear along it within a few frames (in under a hand's breadth it can't be seen: the near
    // plane); at once if it is deeper in
    const pos = this.dirAt(this.armP, new THREE.Vector3()).multiplyScalar(this.armL).add(this.chest);
    this.intrude = 0;
    if (!this.hold && this.space?.inside(pos)) {
      const clear = this.freeLen(this.armP, this.armL);
      this.intrude = this.armL - clear;
      this.wantL = Math.min(this.wantL, clear);
      if (this.intrude > 0.45) {
        this.armL = clear + 0.45;
        this.armLv = Math.min(0, this.armLv);
        pos.copy(this.dirAt(this.armP, this.v1)).multiplyScalar(this.armL).add(this.chest);
      }
    }
    if (this.armL < 0.9) { this.armL = 0.9; this.armLv = Math.max(0, this.armLv); pos.copy(this.dirAt(this.armP, this.v1)).multiplyScalar(0.9).add(this.chest); }
    return pos;
  }

  /** A talk uses its fitted lens. In town, very wide screens keep roughly the desktop's horizontal view and
   *  upright phones keep the taller framing. */
  fovFor(w: number, h: number, running: boolean) {
    if (this.mode === "talk") return this.talk?.fov ?? 50;
    const aspect = w / Math.max(1, h);
    if (this.mode === "stage") return this.stage?.fov ?? stageFov(aspect);
    if (this.mode === "interior") {
      if (aspect > 1.9) return clamp(verticalFov(36, aspect), 36, 50);
      return aspect < 0.87 ? clamp(verticalFov(15, aspect), 50, 66) : 50;
    }
    if (this.standView?.fov !== undefined) return this.standView.fov;
    if (this.taxiShot) return this.taxiFov;
    if (aspect < 0.87) return running ? 54 : 50;
    return wideFollowFov(aspect) + (running ? 3 : 0);
  }

  private frameStand(frame: StandFrame, dt: number) {
    const mix = this.reducedMotion?.matches ? 1 : 1 - Math.exp(-8 * dt);
    this.chest.copy(this.target).y += 1.35;
    const arm = this.v1.subVectors(this.curPos, this.chest);
    const goal = this.v2.fromArray(frame.eye).sub(this.chest);
    const fromYaw = Math.atan2(-arm.x, -arm.z), toYaw = Math.atan2(-goal.x, -goal.z);
    // Swing around the learner so an approach from the opposite side keeps them at a usable distance.
    this.yaw = this.evalYaw = angleDiff(fromYaw + angleDiff(toYaw, fromYaw) * mix, 0);
    const flat = THREE.MathUtils.lerp(Math.hypot(arm.x, arm.z), Math.hypot(goal.x, goal.z), mix);
    const rise = THREE.MathUtils.lerp(arm.y, goal.y, mix);
    this.curPos.set(-Math.sin(this.yaw) * flat, rise, -Math.cos(this.yaw) * flat).add(this.chest);
    this.curLook.lerp(this.v1.fromArray(frame.look), mix);

    // Start the ordinary arm from the view already on screen when walking or dragging resumes.
    this.armP = this.wantP = Math.atan2(rise, flat);
    this.armL = Math.hypot(flat, rise);
    if (this.space?.inside(this.curPos)) {
      this.armL = this.freeLen(this.armP, this.armL);
      this.curPos.copy(this.dirAt(this.armP, this.v1).multiplyScalar(this.armL).add(this.chest));
    }
    this.wantL = this.armL;
    this.ahead.subVectors(this.curLook, this.target).y = 0;
    this.armPv = this.armLv = this.yawVel = this.movingT = 0;
    this.lastDir = this.motion.dir;
    this.slideYaw = this.standYaw = null;
    this.lastKey = "";
    this.blendT = 0;
  }

  get clearAutomaticFollow() {
    return this.mode === "follow" && !this.dragging && this.manualT <= 0 && this.slideYaw === null && !this.taxiShot
      && !this.gatewayView.weight;
  }

  update(dt: number, playerHeading: number, moving: boolean, forwardish: boolean, follow: boolean, standFrame?: StandFrame, touchRide = false) {
    void playerHeading; void moving; void forwardish;
    const { hurry, wait } = this;
    this.hurry = this.wait = false;
    this.manualT -= dt;
    if (this.mode !== this.lastMode) { this.blendT = this.mode === "follow" ? 0.8 : 0; this.lastMode = this.mode; }
    this.blendT = Math.max(0, this.blendT - dt);
    const m = this.motion;
    this.gatewayView.update(dt, this.target, this.mode === "follow" && follow && !this.manuallyAiming && !this.reducedMotion?.matches
      ? this.gateway : undefined, Math.sin(m.dir) < -0.35 && m.speed > 0.35);
    const gatewayWeight = this.gatewayView.weight;
    if (this.taxiShot && (this.mode !== "follow" || this.dragging)) this.clearTaxiShot(true);
    const taxiShot = this.taxiShot;
    const atStand = !!standFrame && this.mode === "follow" && !taxiShot;
    if (!atStand || m.speed > 0.8) this.standFrameDismissed = false;
    else if (this.manuallyAiming) {
      this.standFrameDismissed = true;
      this.slideYaw = this.standYaw = null;
    }
    const framingStand = atStand && m.speed <= 0.15 && !this.hold && !this.standFrameDismissed;
    if (this.standFrameActive && !framingStand && atStand && !this.manuallyAiming && !this.reducedMotion?.matches) this.blendT = 0.6;
    this.standFrameActive = framingStand ? {
      ...standFrame,
      shiftY: standFrame.shiftY === undefined || this.reducedMotion?.matches ? standFrame.shiftY : ease(
        (this.cam.view?.offsetY ?? 0) / (this.cam.view?.fullHeight || 1), standFrame.shiftY, 8, dt,
      ),
    } : undefined;
    if (taxiShot) this.updateTaxiShot(dt);
    else if (this.mode === "follow" && !framingStand) {
      // (on the move: the time since they set off, or since they last turned sharply: the swing waits a moment)
      const on = m.speed > 0.8 || this.portraitHelm;
      const turning = dt > 0 && Math.abs(angleDiff(m.dir, this.lastDir)) / dt > 3.5;
      this.lastDir = m.dir;
      this.movingT = on && !turning ? this.movingT + dt : 0;
      // (straight back is either way round: the swing keeps the side the player turned)
      let gap = angleDiff(m.dir, this.yaw);
      if (m.speed > 0.05 && Math.abs(gap) < 2.9) this.gapSign = gap >= 0 ? 1 : -1;
      const swinging = follow && on && !wait && this.manualT <= 0 && !this.dragging;
      // boxed in (a stall, a wall or a car right behind them and nothing clear above it): the camera slides round,
      // the nearer way, to where there is room, as it swings (looked for five times a second)
      // Standing still, a short arm (under 4 m: a stall's tarp, a doorway, a canopy) or one craned up over the head
      // counts as boxed in too: the camera goes round to the nearest side with a proper view (an arm of 6 m or more at
      // about the usual lean) and keeps that aim until it gets there, rather than stopping as soon as it has 2.5 m.
      this.slideT -= dt;
      if (on || this.dragging || this.manualT > 0) this.standYaw = null;
      if (gatewayWeight) this.slideYaw = this.standYaw = null;
      if (!gatewayWeight && this.slideT <= 0 && !this.dragging && this.manualT <= 0 && this.space && !this.standFrameDismissed) {
        this.slideT = 0.2;
        const t = this.target, base = swinging ? m.dir : this.yaw;
        this.chest.set(t.x, t.y + 1.35, t.z);
        this.slideYaw = null;
        if (!on) {
          if (this.standYaw !== null && Math.abs(angleDiff(this.standYaw, this.yaw)) < 0.06) this.standYaw = null;
          if (this.standYaw === null) {
            const b = this.bestArm(this.yaw);
            if (b.l < 4 || b.p > this.homePitch + 0.4) {
              for (const o of STAND_TRIES) {
                const c = this.bestArm(this.yaw + o);
                if (c.l >= 6 && c.p <= this.homePitch + 0.25) { this.standYaw = angleDiff(this.yaw + o, 0); break; }
              }
            }
          }
          this.slideYaw = this.standYaw;
        }
        if (this.slideYaw === null && this.bestArm(base).l < 2.5) {
          for (const o of [0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) if (this.bestArm(base + o).l >= 4) { this.slideYaw = angleDiff(base + o, 0); break; }
        }
        this.evalYaw = this.yaw;
      }
      if (swinging || this.slideYaw !== null) {
        // after a moment on the move, swing in behind where they are heading, eased (or round to where there is room)
        if (this.slideYaw !== null) gap = angleDiff(this.slideYaw, this.yaw);
        else if (Math.abs(gap) >= 2.9) gap = this.gapSign * Math.abs(gap);
        const w = this.slideYaw !== null ? 1 : hurry ? smoothstep(0, 0.3, this.movingT) : smoothstep(0.15, 0.85, this.movingT);
        const assisted = touchRide && swinging && this.clearAutomaticFollow;
        const [step, v] = springStep(0, this.yawVel, gap * w, assisted ? PHONE_CAMERA_YAW_RATE : hurry ? 4.6 : 3.3, dt);
        const yawLimit = hurry ? 3.6 : 2.3;
        this.yawVel = THREE.MathUtils.clamp(v, -yawLimit, yawLimit);
        const swing = assisted ? THREE.MathUtils.clamp(step, -yawLimit * dt, yawLimit * dt) : step;
        this.yaw = angleDiff(this.yaw + swing, 0);
        // and back to the usual lean, if a drag changed it
        if (swinging) this.pitch = ease(this.pitch, this.homePitch, 1.1, dt);
      } else {
        this.yawVel *= Math.exp(-8 * dt);
        this.yaw = angleDiff(this.yaw + this.yawVel * dt, 0);
      }
      // a look a little ahead of where they are going (more at a run), eased
      const k = this.portraitHelm ? this.helmFrame.ahead : smoothstep(0.6, 7.4, m.speed) * 2.4;
      this.ahead.x = ease(this.ahead.x, Math.sin(m.dir) * k, 1.6, dt);
      this.ahead.z = ease(this.ahead.z, Math.cos(m.dir) * k, 1.6, dt);
    } else if (!framingStand) {
      this.yawVel = 0;
      this.ahead.set(0, 0, 0);
    }
    const stone = this.stoneShot;
    if (stone) {
      stone.elapsed = this.reducedMotion?.matches ? STONE_SHOT_SECONDS : Math.min(STONE_SHOT_SECONDS, stone.elapsed + dt);
      const k = smoothstep(0, STONE_SHOT_SECONDS, stone.elapsed);
      this.curPos.lerpVectors(stone.from, stone.pos, k);
      this.curLook.lerpVectors(stone.fromLook, stone.look, k);
      if (this.space?.inside(this.curPos)) {
        stone.elapsed = STONE_SHOT_SECONDS;
        this.curPos.copy(stone.pos);
        this.curLook.copy(stone.look);
      }
    } else if (framingStand) this.frameStand(standFrame, dt);
    else if (!taxiShot && this.mode === "follow") {
      const pos = this.placeFollow(dt, false);
      if (gatewayWeight) {
        pos.lerp(this.gatewayView.position, gatewayWeight);
        this.look.lerp(this.gatewayView.look, gatewayWeight);
      }
      if (this.blendT > 0) {
        // gliding over from a conversation's shot: eased, never through anything
        const k = 1 - Math.exp(-6 * dt);
        this.curPos.lerp(pos, k);
        this.curLook.lerp(this.look, k);
        if (this.space?.inside(this.curPos)) {
          const f = this.space.free(this.chest, this.curPos);
          this.curPos.sub(this.chest).multiplyScalar(Math.max(f, 0.3)).add(this.chest);
        }
      } else {
        this.curPos.copy(pos);
        this.curLook.copy(this.look);
      }
    } else if (!taxiShot && this.mode === "stage" && this.stage) {
      const k = 1 - Math.exp(-this.stage.rate * dt);
      this.curPos.lerp(this.stage.pos, k);
      this.curLook.lerp(this.stage.look, k);
    } else if (!taxiShot) {
      const k = this.mode === "talk" ? 3.5 : this.blendT > 0 ? 4 : 7;
      const pos = this.desiredPos();
      const look = this.mode === "interior"
        ? this.interiorView ? this.interiorAim : this.interiorLook()
        : this.desiredLook();
      if (this.mode === "interior" && this.interiorView?.display && this.reducedMotion?.matches) {
        this.curLook.copy(look);
        this.curPos.copy(pos);
      } else {
        const mix = Math.min(1, dt * k);
        this.curLook.lerp(look, mix);
        this.curPos.lerp(pos, mix);
      }
    }
    this.updateDepth();
    this.applyPose();
    if (this.joltT < JOLT_TIME) {
      // (a crash: the picture takes a short knock and settles; it never moves what the camera follows)
      this.joltT += dt;
      const fade = Math.max(0, 1 - this.joltT / JOLT_TIME) ** 2 * this.joltK;
      this.cam.position.y += Math.cos(this.joltT * 47) * 0.12 * fade;
      this.cam.rotateZ(Math.sin(this.joltT * 56) * 0.028 * fade);
      this.cam.rotateY(Math.sin(this.joltT * 41) * 0.012 * fade);
    }
  }

  /** Follow already budgets near depth against the collision-shortened arm. Ordinary dollhouse rooms
   * have more clearance than the fitted display and talk shots, which keep their original lens. */
  updateDepth(position = this.curPos, look = this.curLook) {
    const room = this.depthMode === "near" && this.mode === "interior" && !this.interiorView
      && !this.interiorBounds.counter && !this.interiorBounds.cabinetCorner && !this.stoneShot;
    let near = 0.1;
    if (this.mode === "follow" && !this.stoneShot) {
      near = clamp((position.distanceTo(this.chest) - 0.6) * 0.5, 0.1, 0.5);
    } else if (room) {
      const arm = Math.min(position.distanceTo(look), position.distanceTo(this.target));
      near = clamp((arm - 0.6) * 0.5, 0.1, 0.35);
    }

    const far = room ? Math.max(100, Math.hypot(this.interiorBounds.w + 24, this.interiorBounds.d + 38) + 30)
      : this.shortenedRoomFar ? WORLD_FAR : this.cam.far;
    this.shortenedRoomFar = room;
    const nearChanged = near === 0.1 ? this.cam.near !== near : Math.abs(this.cam.near - near) > 0.02;
    if (nearChanged || this.cam.far !== far) {
      this.cam.near = near;
      this.cam.far = far;
      this.cam.updateProjectionMatrix();
    }
  }

  private joltK = 0;
  private joltT = JOLT_TIME;
  /** A crash knocks the picture for a moment (`k` 0–1: how hard). Not for people who asked for less motion. */
  jolt(k: number) {
    if (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    this.joltK = THREE.MathUtils.clamp(k, 0.2, 1);
    this.joltT = 0;
  }

  /** Shift the rendered image so the subject sits left of the conversation panel (or above it on phones). */
  applyViewShift(w: number, h: number, shiftX: number, shiftY: number) {
    if (Math.abs(shiftX) < 1 && Math.abs(shiftY) < 1) {
      if (this.cam.view) { this.cam.view = null; this.cam.updateProjectionMatrix(); }
      return;
    }
    this.cam.setViewOffset(w, h, shiftX, shiftY, w, h);
  }
}
