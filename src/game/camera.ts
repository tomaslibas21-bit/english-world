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
import type { DepthMode } from "./depth";
import { reducedMotion } from "./quality";
import { angleDiff, smoothstep, springStep } from "./movement";
import { PHONE_CAMERA_YAW_RATE } from "./rides/phoneDriveAssist";
import { GatewayView, type Gateway } from "./gatewayView";
import { RuinsSummitView, type Summit } from "./ruinsCamera";

interface RoomFrame {
  look: readonly [number, number, number];
  pitch: number;
  distance: number;
  /** Half of the room width to keep visible, including its near furniture. */
  halfWidth: number;
  /** Optional vertical fit when a shorter viewport uses a narrower field of view. */
  halfHeight?: number;
}

export interface InteriorView extends RoomFrame {
  portrait?: RoomFrame & { wideAtX?: readonly [number, number] };
  display?: RoomFrame & { approach: { x: number; z: number }; span: number; portrait?: RoomFrame };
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
/** Standing still, the yaws tried round from the camera's own (rad): the nearer ways first, to straight in front last
 *  (a doorway with someone in it right behind, as at Tienda El Faro's door). */
const STAND_TRIES = [0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.7, -2.7, Math.PI];

const { clamp, degToRad, radToDeg } = THREE.MathUtils;
const verticalFov = (halfHorizontal: number, aspect: number) => radToDeg(2 * Math.atan(Math.tan(degToRad(halfHorizontal)) / aspect));
const wideFollowFov = (aspect: number) => aspect > 1.9 ? clamp(verticalFov(40, aspect), 38, 55) : 55;

const JOLT_TIME = 0.42;
const STONE_SHOT_SECONDS = 0.25;
type TaxiArm = { yaw: number; back: number; up: number };
const TAXI_CHASE: TaxiArm = { yaw: 0, back: 12, up: 4.7 };
const TAXI_RETRY: TaxiArm = { yaw: degToRad(20), back: 10.8, up: 3.7 };
// Set the eye on the road side of the terminal's posts before the greeting appears.
const TAXI_ROADSIDE: TaxiArm = { yaw: degToRad(80), back: 21, up: 5.2 };
const TAXI_BANK_PHONE: TaxiArm = { yaw: degToRad(55), back: 16, up: 4.5 };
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

const FOLLOW_RETURN_SECONDS = 0.4;

/** Move round the learner's shoulder, retaining clearance even when the shots are on opposite sides. */
function followReturnPosition(from: THREE.Vector3, to: THREE.Vector3, actor: THREE.Vector3, t: number, out: THREE.Vector3) {
  const ax = from.x - actor.x, az = from.z - actor.z;
  const bx = to.x - actor.x, bz = to.z - actor.z;
  const start = Math.atan2(ax, az), end = Math.atan2(bx, bz);
  const turn = angleDiff(end, start), yaw = start + turn * t;
  const radius = THREE.MathUtils.lerp(Math.hypot(ax, az), Math.hypot(bx, bz), t);
  return out.set(actor.x + Math.sin(yaw) * radius,
    THREE.MathUtils.lerp(from.y, to.y, t) + Math.sin(t * Math.PI) * (0.2 + 0.42 * Math.abs(turn) / Math.PI),
    actor.z + Math.cos(yaw) * radius);
}

type FollowHandoff = {
  pos: THREE.Vector3; look: THREE.Vector3; actor: THREE.Vector3;
  fov: number; near: number; x: number; y: number; age: number;
};

export class CameraRig {
  cam: THREE.PerspectiveCamera;
  mode: CamMode = "follow";
  yaw = Math.PI;            // camera behind the player looking north by default
  pitch = FOLLOW.pitch;
  dist = FOLLOW.dist;
  /** The lean the follow camera goes back to once the player walks on (the town's by default; a place like the
   *  grotto, with a roof worth seeing, sets its own). */
  homePitch = FOLLOW.pitch;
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
  get hasTaxiShot() { return this.mode === "follow" && this.taxiShot !== null; }
  private manualT = 0;
  private stoneShot?: { pos: THREE.Vector3; look: THREE.Vector3; from: THREE.Vector3; fromLook: THREE.Vector3; elapsed: number; fov?: number };
  get stoneShotSettled() { return this.stoneShot?.elapsed === STONE_SHOT_SECONDS; }
  get stoneFov() { return this.stoneShot?.fov; }

  frameStone({ pos, look, fov }: { pos: THREE.Vector3; look: THREE.Vector3; fov?: number }, immediate = false) {
    this.stoneShot = { pos, look, fov, from: this.curPos.clone(), fromLook: this.curLook.clone(), elapsed: immediate ? STONE_SHOT_SECONDS : 0 };
  }

  clearStoneShot() {
    if (!this.stoneShot) return;
    this.stoneShot = undefined;
    this.blendT = reducedMotion() ? 0 : 0.65;
  }
  interiorView?: InteriorView;
  libraryChairFocus?: { x: number; z: number; approach: { x: number; z: number } };
  libraryEntrance?: { outX: number; outZ: number; rot: number };
  private entranceBlend = 0;
  private entranceDistance = 0;
  interiorBounds: { w: number; d: number; counter?: boolean; frontMark?: { x: number; markZ: number }; cabinetCorner?: boolean } = { w: 16, d: 12 };
  talk: { pos: THREE.Vector3; look: THREE.Vector3 } | null = null;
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
  /** After a change of mode (the end of a conversation) or a door: how long the camera still glides to its place (s). */
  private blendT = 0;
  private followHandoff?: FollowHandoff;
  private readonly handoffFrom = new THREE.Vector3();
  private readonly handoffPos = new THREE.Vector3();
  private readonly handoffLook = new THREE.Vector3();
  summit?: Summit;
  private readonly summitView = new RuinsSummitView();
  gateway?: Gateway;
  private readonly gatewayView = new GatewayView();
  private readonly reducedMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  get manualFollow() { return this.dragging || this.manualT > 0; }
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
    this.cam = new THREE.PerspectiveCamera(50, aspect, 0.1, 900);
  }

  /** Park an indoor view while a temporary activity borrows the camera. */
  parkView() {
    const saved = {
      mode: this.mode, lastMode: this.lastMode, stage: this.stage, talk: this.talk,
      yaw: this.yaw, pitch: this.pitch, dist: this.dist, blendT: this.blendT,
      target: this.target.clone(), position: this.curPos.clone(), look: this.curLook.clone(),
      fov: this.cam.fov, zoom: this.cam.zoom, near: this.cam.near, far: this.cam.far,
      shortenedRoomFar: this.shortenedRoomFar, shift: { ...this.viewShift },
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
      this.cam.near = saved.near;
      this.cam.far = saved.far;
      this.shortenedRoomFar = saved.shortenedRoomFar;
      this.cam.view = saved.view ? { ...saved.view } : null;
      this.viewShift = { ...saved.shift };
      this.cam.updateProjectionMatrix();
      this.applyPose();
    };
  }

  resize(w: number, h: number, sidewaysPhone: boolean) {
    const aspect = w / h;
    this.entranceDistance = 0;
    if ((w < h && w <= 600) || sidewaysPhone) {
      // Fit the 8.25 m fascia with 16 CSS px on each side at the resting follow lens.
      const tan = Math.tan(degToRad((aspect < 0.87 ? 50 : wideFollowFov(aspect)) / 2));
      const reach = 4.125 / (tan * aspect * Math.max(0.5, 1 - 32 / w));
      this.entranceDistance = Math.max(11, reach + 1);
    }
    this.lastKey = "";
    this.cam.aspect = aspect;
    this.cam.updateProjectionMatrix();
    // Keep the player about as tall as with the narrowest sideways lens, even on shorter, less wide phones.
    this.followScale = sidewaysPhone ? Math.tan(degToRad(19)) / Math.tan(degToRad(wideFollowFov(aspect) / 2)) : 1;
  }

  drag(dx: number, dy: number) {
    this.clearTaxiShot(true);
    const leavingSummit = this.summitView.weight > 0;
    this.releaseSummitView();
    this.yaw -= dx * 0.005;
    this.manualTurn -= dx * 0.005;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.003, 0.12, 1.2);
    if (leavingSummit) {
      const up = this.v1.set(0, 1, 0);
      for (const point of [this.curPos, this.curLook]) {
        point.sub(this.target).applyAxisAngle(up, -dx * 0.005).add(this.target);
      }
      this.curPos.y += dy * 0.009;
      this.applyPose();
    }
    if (this.followHandoff) {
      const { pos, look, actor } = this.followHandoff;
      const yaw = -dx * 0.005, cos = Math.cos(yaw), sin = Math.sin(yaw);
      for (const point of [pos, look]) {
        const x = point.x - actor.x, z = point.z - actor.z;
        point.x = actor.x + x * cos + z * sin;
        point.z = actor.z + z * cos - x * sin;
      }
      pos.y += dy * 0.009;
    }
    this.manualT = 1.4;
    this.yawVel = 0;
  }
  private releaseSummitView() {
    if (!this.summitView.weight) return;
    // Mouse, touch and controller look start from the camera the learner was just using.
    this.summitView.release();
    const arm = this.v1.copy(this.curPos).sub(this.chest);
    const dist = arm.length();
    if (dist > 0.9) {
      this.yaw = Math.atan2(-arm.x, -arm.z);
      this.pitch = this.armP = this.wantP = Math.asin(arm.y / dist);
      this.armL = this.wantL = dist;
      this.armPv = this.armLv = 0;
      this.blendT = Math.max(this.blendT, 0.24);
    }
    this.slideYaw = this.standYaw = null;
    this.lastKey = "";
  }

  zoom(delta: number) {
    if (this.summitView.weight) this.manualT = 1.4;
    this.releaseSummitView();
    this.clearTaxiShot(true);
    this.dist = THREE.MathUtils.clamp(this.dist * (1 + delta * 0.001), 5, 22);
  }
  snap() {
    this.followHandoff = undefined;
    this.gatewayView.update(0, this.target, undefined, false);
    this.summitView.update(0, this.target, undefined, undefined, false);
    if (this.mode === "follow") {
      this.entranceBlend = this.entranceWeight();
      if (this.entranceBlend) this.yaw += angleDiff(this.libraryEntrance!.rot + Math.PI, this.yaw) * this.entranceBlend;
      this.ahead.set(0, 0, 0);
      this.curPos.copy(this.placeFollow(0, true));
      this.curLook.copy(this.look);
    } else {
      this.curPos.copy(this.desiredPos());
      this.curLook.copy(this.mode === "interior" ? this.interiorAim : this.desiredLook());
    }
    this.blendT = 0;
    this.lastMode = this.mode;
    if (this.mode === "talk") this.restoreRoomFar();
    else if (this.mode === "interior" || this.shortenedRoomFar) this.updateDepth();
  }

  get presentedLook() { return this.curLook; }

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

  /** Apply an already validated, eased pose and the exact lens used to measure it. */
  presentTalk(w: number, h: number, x: number, y: number, fov: number, near: number) {
    const cam = this.cam, view = cam.view;
    const lensChanged = cam.fov !== fov || cam.near !== near;
    cam.fov = fov;
    cam.near = near;
    if (!view?.enabled || view.fullWidth !== w || view.fullHeight !== h || view.width !== w || view.height !== h
      || view.offsetX !== x || view.offsetY !== y || cam.aspect !== w / h) {
      cam.setViewOffset(w, h, x, y, w, h);
    } else if (lensChanged) cam.updateProjectionMatrix();
    this.snap();
    cam.position.copy(this.curPos);
    cam.lookAt(this.curLook);
    cam.updateMatrixWorld();
  }

  /** Pick a view under the pickup/retry fade, with at most five positions and four rays each. */
  snapTaxi(subject: TaxiSubject, clear: Sightline, pickup = false, bankRetry = false) {
    const points = this.taxiSightPoints(subject);
    const candidate = new THREE.Vector3();
    const heading = subject.heading();
    this.taxiSnapRays = 0;
    const mobileBank = bankRetry && (this.cam.aspect < 0.87 || this.cam.aspect > 1.9);
    const first = pickup ? TAXI_ROADSIDE : mobileBank ? TAXI_BANK_PHONE : TAXI_RETRY;
    const candidates = [first, TAXI_CHASE, ...TAXI_ALTERNATES];
    const frame = pickup && clear.clearPickup ? new THREE.PerspectiveCamera(55, this.cam.aspect, this.cam.near, this.cam.far) : undefined;
    const look = this.taxiLook(subject.position, heading, new THREE.Vector3());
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
    this.taxiLook(p, course, this.curLook);
    this.chest.copy(p).y += 1.35;
    this.taxiFov = this.taxiFrameFov(subject, subject.heading(), this.curPos, this.curLook);
  }

  private taxiLook(p: THREE.Vector3, course: number, out: THREE.Vector3) {
    return out.set(p.x + Math.sin(course) * 3.2, p.y + 1.45, p.z + Math.cos(course) * 3.2);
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
      const next = reducedMotion() ? blendSeconds : Math.min(blendSeconds, shot.elapsed + dt);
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

  /** Apply the rig's restored pose without advancing the simulation. */
  applyPose() {
    this.cam.position.copy(this.curPos);
    const overTable = this.mode === "interior" && this.cam.aspect < 0.87
      && this.interiorView?.display?.portrait && this.curPos.z <= this.curLook.z;
    // Keep the far edge at the top when the portrait display camera passes vertical.
    if (overTable) this.cam.up.set(0, 0, -1);
    this.cam.lookAt(this.curLook);
    if (overTable) this.cam.up.set(0, 1, 0);
  }

  /** Resume follow from the camera already presented at a scene handoff. */
  seedFollow() {
    this.curPos.copy(this.cam.position);
    this.curLook.set(0, 0, -1).applyQuaternion(this.cam.quaternion).add(this.curPos);
  }

  /** Save the last rendered pose and asymmetric lens before the conversation releases them. */
  captureFollowHandoff(actor: THREE.Vector3) {
    this.seedFollow();
    const { cam } = this;
    const view = cam.view?.enabled ? cam.view : null;
    const look = this.curLook.clone().sub(this.curPos).multiplyScalar(Math.max(1, cam.position.distanceTo(actor))).add(this.curPos);
    this.followHandoff = {
      pos: cam.position.clone(), look, actor: actor.clone(), fov: cam.fov, near: cam.near,
      x: view ? view.offsetX / view.fullWidth : 0, y: view ? view.offsetY / view.fullHeight : 0, age: 0,
    };
  }

  restoreFollowHandoff(w: number, h: number) {
    const from = this.followHandoff;
    if (!from) return;
    this.blendT = 0;
    this.lastMode = "follow";
    this.cam.fov = from.fov;
    this.cam.near = from.near;
    this.cam.setViewOffset(w, h, from.x * w, from.y * h, w, h);
  }

  /** Apply after the walking rig has resolved its follow arm and lens for this frame. */
  presentFollowHandoff(dt: number, actor: THREE.Vector3, w: number, h: number, followFov: number) {
    const from = this.followHandoff;
    if (!from) return;
    if (this.mode !== "follow" || this.taxiShot || this.stoneShot) {
      this.followHandoff = undefined;
      return;
    }
    from.age = Math.min(FOLLOW_RETURN_SECONDS, from.age + dt);
    const k = smoothstep(0, FOLLOW_RETURN_SECONDS, from.age);
    const { cam, space } = this;
    const view = cam.view?.enabled ? cam.view : null;
    const lerp = THREE.MathUtils.lerp;
    cam.fov = lerp(from.fov, followFov, k);
    if (k === 1) {
      this.followHandoff = undefined;
      cam.updateProjectionMatrix();
      return;
    }
    const pos = followReturnPosition(this.handoffFrom.subVectors(actor, from.actor).add(from.pos), cam.position, actor, k, this.handoffPos);
    const look = this.handoffLook.subVectors(actor, from.actor).add(from.look).lerp(this.curLook, k);
    // When the orbit meets masonry, keep the raised path if it clears, otherwise shorten the arm along the sightline.
    if (space && (space.inside(pos) || space.free(this.chest, pos) < 0.999)) {
      pos.y += 0.55 * Math.sin(k * Math.PI);
      if (space.inside(pos) || space.free(this.chest, pos) < 0.999) {
        const fraction = space.free(this.chest, pos);
        if (pos.distanceTo(this.chest) * fraction >= 0.95) pos.lerp(this.chest, 1 - fraction);
        else pos.copy(cam.position);
      }
    }
    cam.position.copy(pos);
    cam.lookAt(look);
    cam.near = lerp(from.near, cam.near, k);
    cam.setViewOffset(w, h, lerp(from.x * w, view?.offsetX ?? 0, k), lerp(from.y * h, view?.offsetY ?? 0, k), w, h);
    cam.updateMatrixWorld();
  }

  /** In "stage" mode: there at once (the first frame, after a fade). */
  stageSnap() {
    if (!this.stage) return;
    this.curPos.copy(this.stage.pos);
    this.curLook.copy(this.stage.look);
    if (this.shortenedRoomFar) this.updateDepth();
    if (this.stage.fov !== undefined) {
      this.cam.fov = this.stage.fov;
      this.cam.updateProjectionMatrix();
    }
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

  // Open up the portrait view as the learner enters the front half of the cantina.
  cabinetCornerFrame() {
    if (!this.interiorBounds.cabinetCorner) return 0;
    return smoothstep(0, 2.8, this.target.z) * (1 - smoothstep(0.68, 0.87, this.cam.aspect));
  }

  private displayWeight() {
    const display = this.interiorView?.display;
    if (!display || this.libraryChairFocus) { this.displayNear = false; return 0; }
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
  private interiorLook() {
    if (this.interiorView) {
      const look = this.interiorAim.set(...this.interiorView.look);
      if (this.libraryChairFocus) {
        const { x, z, approach } = this.libraryChairFocus;
        look.lerp(this.v1.set((x + approach.x) / 2, 1.15, (z + approach.z) / 2), 0.55);
      }
      return look;
    }
    if (this.interiorBounds.counter) {
      // Frame the work surface from the doorway, then track visitors into either aisle.
      return this.interiorAim.set(this.target.x * .78, 1.08, -.98 + this.target.z * .19);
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
    return this.interiorAim.set(THREE.MathUtils.lerp(tx, center, corner), 1.2, tz);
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
        return this.interiorPosition.copy(this.interiorLook()).add(this.v1.set(upright ? 1.18 : 1.45, upright ? 2.52 : 1.93, upright ? 4.34 : 3.68));
      }
      const view = this.interiorView;
      const portrait = this.cam.aspect < 0.87;
      const upright = portrait && !this.libraryChairFocus ? view?.portrait : undefined;
      const wideAtX = upright?.wideAtX;
      const roomWeight = wideAtX ? 1 - smoothstep(wideAtX[0], wideAtX[1], this.target.x) : 1;
      const display = portrait ? view?.display?.portrait ?? view?.display : view?.display;
      const tangent = Math.tan(degToRad(this.fovFor(this.cam.aspect, 1, false) / 2));
      const horizontal = tangent * this.cam.aspect;
      let d = view ? Math.max(view.distance, view.halfWidth / horizontal)
        : Math.max(9, Math.min(15, this.interiorBounds.w * 0.55 + 4));
      let pitch = view?.pitch ?? 0.78;
      const L = this.interiorLook();
      if (upright && roomWeight) {
        d = THREE.MathUtils.lerp(d, Math.max(upright.distance, upright.halfWidth / horizontal), roomWeight);
        pitch = THREE.MathUtils.lerp(pitch, upright.pitch, roomWeight);
        L.lerp(this.v1.set(...upright.look), roomWeight);
      }
      const weight = this.displayWeight();
      if (display && weight) {
        const fit = Math.max(display.distance, display.halfWidth / horizontal, (display.halfHeight ?? 0) / tangent);
        d = THREE.MathUtils.lerp(d, fit, weight);
        pitch = THREE.MathUtils.lerp(pitch, display.pitch, weight);
        if (weight === 1) L.set(...display.look);
        else L.lerp(this.v1.set(...display.look), weight);
      } else if (!view) {
        const corner = this.cabinetCornerFrame();
        d += corner * (4.8 - clamp(this.target.x, 0, 4.2) * 0.72);
        pitch -= 0.15 * corner;
      }
      if (view && this.libraryChairFocus) d *= 0.82;
      return this.interiorPosition.set(L.x, L.y + Math.sin(pitch) * d, L.z + Math.cos(pitch) * d);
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
    let pitch = this.pitch + (this.portraitHelm ? this.helmFrame.pitch : 0);
    let dist = this.dist * this.followScale + (this.portraitHelm ? this.helmFrame.dist : 0);
    if (this.entranceBlend) {
      dist = THREE.MathUtils.lerp(dist, this.entranceDistance, this.entranceBlend);
      pitch = THREE.MathUtils.lerp(pitch, 0.22, this.entranceBlend);
    }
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
  private placeFollow(dt: number, snap: boolean, recover = false) {
    const t = this.target, a = this.ahead;
    this.chest.set(t.x, t.y + 1.35, t.z);
    this.look.set(t.x + a.x, t.y + 1.45, t.z + a.z);
    if (this.entranceBlend && this.libraryEntrance) {
      const door = this.libraryEntrance;
      this.look.lerp(this.v1.set(door.outX, 0.5, door.outZ), this.entranceBlend);
    }
    // (the same question as last frame, standing still with the camera settled: the same answer)
    const m = this.motion, moving = Math.abs(this.yawVel) > 0.15 || m.speed > 0.8;
    const key = moving || snap ? "" : [t.x, t.z, this.yaw, this.pitch, this.dist * this.followScale, +this.portraitHelm, this.entranceBlend].map((v) => v.toFixed(3)).join();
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
      // Fade the boost as the short arm recovers, using the lesser of current and predicted clearance.
      const recovery = recover && this.armL < 4 && !urgent && bestL >= this.wantL
        ? smoothstep(4, 5, bestL) * (1 - smoothstep(3, 4, this.armL)) : 0;
      this.wantP = ease(this.wantP, bestP, this.dragging ? 30 : 12, dt);
      this.wantL = ease(this.wantL, bestL, bestL < this.wantL ? (urgent ? 40 : 18) : 8 + 4 * recovery, dt);
      [this.armP, this.armPv] = springStep(this.armP, this.armPv, this.wantP, this.dragging ? 16 : this.wantP > this.armP ? 7 : 3.5, dt);
      [this.armL, this.armLv] = springStep(this.armL, this.armLv, this.wantL, this.wantL < this.armL ? (urgent ? 17 : 12) : 3.2 + 2.5 * recovery, dt);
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

  private entranceWeight() {
    const door = this.libraryEntrance;
    if (!door || !this.entranceDistance || this.dragging || this.manualT > 0) return 0;
    return 1 - smoothstep(2.6, 4, Math.hypot(this.target.x - door.outX, this.target.z - door.outZ));
  }

  /** The conversation uses 50° throughout. Very wide screens keep roughly the desktop's horizontal view, while
   *  upright phones keep the taller framing of the town and the rooms. */
  fovFor(w: number, h: number, running: boolean) {
    if (this.mode === "talk") return 50;
    const aspect = w / Math.max(1, h);
    if (this.mode === "stage") return this.stage?.fov ?? stageFov(aspect);
    if (this.mode === "interior") {
      if (aspect > 1.9) return clamp(verticalFov(36, aspect), 36, 50);
      return aspect < 0.87 ? clamp(verticalFov(15, aspect), 50, 66) : 50;
    }
    if (this.hasTaxiShot) return this.taxiFov;
    if (aspect < 0.87) return running ? 54 : 50;
    return wideFollowFov(aspect) + (running ? 3 : 0);
  }

  get clearAutomaticFollow() {
    return this.mode === "follow" && !this.dragging && this.manualT <= 0 && this.slideYaw === null && !this.taxiShot
      && !this.gatewayView.weight && !this.summitView.weight && !this.entranceBlend;
  }

  update(dt: number, playerHeading: number, moving: boolean, forwardish: boolean, follow: boolean, recover = false, touchRide = false) {
    void playerHeading; void moving; void forwardish;
    const { hurry, wait } = this;
    this.hurry = this.wait = false;
    this.manualT -= dt;
    this.entranceBlend = this.mode === "follow" && this.libraryEntrance && this.entranceDistance
      ? ease(this.entranceBlend, this.entranceWeight(), 8, dt) : 0;
    if (this.entranceBlend < 0.001) this.entranceBlend = 0;
    if (this.mode !== this.lastMode) { this.blendT = this.mode === "follow" ? 0.8 : 0; this.lastMode = this.mode; }
    this.blendT = Math.max(0, this.blendT - dt);
    const m = this.motion;
    const summit = this.mode === "follow" ? this.summit : undefined;
    this.summitView.update(dt, this.target, summit, this.space ?? undefined, this.manualFollow);
    const summitWeight = this.summitView.weight;
    this.gatewayView.update(dt, this.target, this.mode === "follow" && follow && !this.manualFollow && !summitWeight && !this.reducedMotion?.matches
      ? this.gateway : undefined, Math.sin(m.dir) < -0.35 && m.speed > 0.35);
    const gatewayWeight = this.gatewayView.weight;
    if (this.taxiShot && (this.mode !== "follow" || this.dragging)) this.clearTaxiShot(true);
    const taxiShot = this.taxiShot;
    if (taxiShot) this.updateTaxiShot(dt);
    else if (this.mode === "follow") {
      // (on the move: the time since they set off, or since they last turned sharply: the swing waits a moment)
      const on = m.speed > 0.8 || this.portraitHelm;
      const turning = dt > 0 && Math.abs(angleDiff(m.dir, this.lastDir)) / dt > 3.5;
      this.lastDir = m.dir;
      this.movingT = on && !turning ? this.movingT + dt : 0;
      // (straight back is either way round: the swing keeps the side the player turned)
      let gap = angleDiff(m.dir, this.yaw);
      if (m.speed > 0.05 && Math.abs(gap) < 2.9) this.gapSign = gap >= 0 ? 1 : -1;
      const swinging = !summitWeight && follow && on && !wait && this.manualT <= 0 && !this.dragging;
      // boxed in (a stall, a wall or a car right behind them and nothing clear above it): the camera slides round,
      // the nearer way, to where there is room, as it swings (looked for five times a second)
      // Standing still, a short arm (under 4 m: a stall's tarp, a doorway, a canopy) or one craned up over the head
      // counts as boxed in too: the camera goes round to the nearest side with a proper view (an arm of 6 m or more at
      // about the usual lean) and keeps that aim until it gets there, rather than stopping as soon as it has 2.5 m.
      this.slideT -= dt;
      if (on || this.dragging || this.manualT > 0) this.standYaw = null;
      if (summitWeight || gatewayWeight) this.slideYaw = this.standYaw = null;
      if (!summitWeight && !gatewayWeight && this.slideT <= 0 && !this.dragging && this.manualT <= 0 && this.space) {
        this.slideT = 0.2;
        const t = this.target, base = swinging ? m.dir : this.yaw;
        this.chest.set(t.x, t.y + 1.35, t.z);
        this.slideYaw = null;
        if (!on) {
          if (this.standYaw !== null && Math.abs(angleDiff(this.standYaw, this.yaw)) < 0.06) this.standYaw = null;
          if (this.standYaw === null) {
            const b = this.bestArm(this.yaw);
            if (b.l < 4 || b.p > FOLLOW.pitch + 0.4) {
              for (const o of STAND_TRIES) {
                const c = this.bestArm(this.yaw + o);
                if (c.l >= 6 && c.p <= FOLLOW.pitch + 0.25) { this.standYaw = angleDiff(this.yaw + o, 0); break; }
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
      if (swinging || this.slideYaw !== null || this.entranceBlend) {
        // after a moment on the move, swing in behind where they are heading, eased (or round to where there is room)
        if (this.slideYaw !== null) gap = angleDiff(this.slideYaw, this.yaw);
        else if (Math.abs(gap) >= 2.9) gap = this.gapSign * Math.abs(gap);
        const w = this.slideYaw !== null ? 1 : hurry ? smoothstep(0, 0.3, this.movingT) : smoothstep(0.15, 0.85, this.movingT);
        let turn = gap * w;
        if (this.entranceBlend) {
          const facing = angleDiff(this.libraryEntrance!.rot + Math.PI, this.yaw);
          turn = THREE.MathUtils.lerp(turn, facing, this.entranceBlend);
        }
        const assisted = touchRide && swinging && this.clearAutomaticFollow;
        const [step, v] = springStep(0, this.yawVel, turn, assisted ? PHONE_CAMERA_YAW_RATE : hurry ? 4.6 : 3.3, dt);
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
    } else {
      this.yawVel = 0;
      this.ahead.set(0, 0, 0);
    }
    const stone = this.stoneShot;
    if (stone) {
      stone.elapsed = reducedMotion() ? STONE_SHOT_SECONDS : Math.min(STONE_SHOT_SECONDS, stone.elapsed + dt);
      const k = smoothstep(0, STONE_SHOT_SECONDS, stone.elapsed);
      this.curPos.lerpVectors(stone.from, stone.pos, k);
      this.curLook.lerpVectors(stone.fromLook, stone.look, k);
      if (this.space?.inside(this.curPos)) {
        stone.elapsed = STONE_SHOT_SECONDS;
        this.curPos.copy(stone.pos);
        this.curLook.copy(stone.look);
      }
    } else if (!taxiShot && this.mode === "follow") {
      if (summitWeight === 1) this.chest.copy(this.target).y += 1.35;
      const pos = summitWeight === 1 ? this.v2.copy(this.summitView.position)
        : this.placeFollow(dt, false, !gatewayWeight && recover && follow && m.speed > 0.8 && !this.dragging && this.manualT <= 0 && !this.hold && !this.blendT && !!this.space);
      if (summitWeight) {
        pos.lerp(this.summitView.position, summitWeight);
        this.look.lerp(this.summitView.look, summitWeight);
      }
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
      const look = this.mode === "interior" ? this.interiorAim : this.desiredLook();
      const snapDisplay = this.mode === "interior" && this.interiorView?.display && !this.libraryChairFocus && this.reducedMotion?.matches;
      if (snapDisplay) {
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

  /** Ordinary rooms have room for a deeper near plane. Fitted displays, conversations and
   * authored stone shots retain their lens; follow retains its collision-shortened arm budget. */
  updateDepth(position = this.curPos, look = this.curLook) {
    const room = this.depthMode === "near" && this.mode === "interior" && !this.interiorView
      && !this.interiorBounds.counter && !this.interiorBounds.cabinetCorner && !this.stoneShot;
    let near = 0.1;
    if (this.mode === "follow" && !this.stoneShot) {
      near = THREE.MathUtils.clamp((position.distanceTo(this.chest) - 0.6) * 0.5, 0.1, 0.5);
    } else if (room) {
      const arm = Math.min(position.distanceTo(look), position.distanceTo(this.target));
      near = THREE.MathUtils.clamp((arm - 0.6) * 0.5, 0.1, 0.35);
    }
    const far = room ? Math.max(100, Math.hypot(this.interiorBounds.w + 24, this.interiorBounds.d + 38) + 30)
      : this.shortenedRoomFar ? 900 : this.cam.far;
    this.shortenedRoomFar = room;
    const nearChanged = near === 0.1 ? this.cam.near !== near : Math.abs(this.cam.near - near) > 0.02;
    if (nearChanged || this.cam.far !== far) {
      this.cam.near = near;
      this.cam.far = far;
      this.cam.updateProjectionMatrix();
    }
  }

  private restoreRoomFar() {
    if (!this.shortenedRoomFar) return;
    this.shortenedRoomFar = false;
    this.cam.far = 900;
    // presentTalk just installed its validated near plane; keep that exact value.
    this.cam.updateProjectionMatrix();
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
