import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { center, height as roadHeight } from "./track";

const { clamp, smoothstep, degToRad } = MathUtils;

type ProjectedCar = { roof: Vector3; width: number; horizonY: number };

export type ChaseMotion = {
  pace: number; boost: number; lift: number; steer: number;
  punch: number; hit: number; reduced: boolean; slingshot?: number; landingRoll?: number;
};

export const SLINGSHOT_HOLD = 0.60;
export const SLINGSHOT_END = SLINGSHOT_HOLD + 0.32;

export function roadSlingshot(age: number) {
  return smoothstep(age, 0, 0.085) * (1 - smoothstep(age, SLINGSHOT_HOLD, SLINGSHOT_END));
}

export function roadBendYaw(distance: number, pace: number, boost: number) {
  const near = Math.atan2(center(distance) - center(distance - 9), 9);
  const far = Math.atan2(center(distance + 9) - center(distance), 9);
  return clamp((far - near) * (21 + 10 * pace + 8 * boost) * 0.048, -degToRad(6), degToRad(6));
}

export function projectedCar(camera: PerspectiveCamera, roof: Vector3, corners: readonly Vector3[],
  result: ProjectedCar = { roof: new Vector3(), width: 0, horizonY: 0 }) {
  const p = result.roof;
  let left = Infinity, right = -Infinity;
  for (const corner of corners) {
    p.copy(corner).project(camera);
    left = Math.min(left, p.x);
    right = Math.max(right, p.x);
  }
  const horizon = camera.getWorldDirection(p).setY(0).transformDirection(camera.matrixWorldInverse);
  const projection = camera.projectionMatrix.elements;
  result.horizonY = -projection[5] * horizon.y / horizon.z - projection[9];
  result.width = right - left;
  result.roof.copy(roof).project(camera);
  return result;
}

export class RoadChase {
  private followX = NaN;
  private followSpeed = 0;
  private target = new Vector3();
  private readonly sight = new Float64Array(16);
  private readonly eyeAxis = new Vector3();
  speedFovDelta = 0;
  shakeAmplitude = 0;
  shakeY = 0;

  update(cam: PerspectiveCamera, car: Vector3, distance: number, motion: ChaseMotion, time: number,
    dt: number, width: number, height: number, halfWidth: number, rear: number, roof: number, corners?: readonly Vector3[]) {
    const portrait = height > width * 1.15;
    const aspect = width / Math.max(1, height);
    const fovBase = Math.max(60, MathUtils.radToDeg(2 * Math.atan(Math.tan(degToRad(47 / 2)) / aspect)));
    const pace = clamp(motion.pace, 0, 1);
    const strength = motion.reduced ? 1 / 3 : 1;
    this.speedFovDelta = (8 * pace + 7 * motion.boost + 3 * smoothstep(motion.lift, 0.04, 0.55)) * strength;
    cam.aspect = aspect;
    cam.fov = fovBase + this.speedFovDelta;
    const vertical = Math.tan(degToRad(cam.fov / 2));

    // A critically damped spring following the lateral position without a lane snap.
    if (!Number.isFinite(this.followX) || dt === 0) this.followX = car.x - center(distance);
    else {
      const target = car.x - center(distance), displacement = this.followX - target;
      const change = this.followSpeed + 9.1 * displacement, decay = Math.exp(-9.1 * dt);
      this.followX = target + (displacement + change * dt) * decay;
      this.followSpeed = (this.followSpeed - 9.1 * change * dt) * decay;
    }
    const roadX = center(distance);
    const yaw = Math.atan2(center(distance + 22) - center(distance - 3) - this.followX * 0.30, 25);
    const dx = Math.sin(yaw), dz = -Math.cos(yaw);
    const bend = motion.reduced ? 0 : roadBendYaw(distance, pace, motion.boost);
    const slingshot = motion.reduced ? 0 : motion.slingshot ?? 0;
    const lookYaw = yaw + bend;
    const horizon = portrait ? 0.38 : 0.42;
    const bumper = portrait ? 0.74 : 0.70;
    const span = portrait ? 0.24 : 0.116;
    const depth = halfWidth / (span * aspect * vertical);
    const gap = 2 * (bumper - horizon) * vertical;
    // Fit the rear of the car and the horizon with a small off-axis lens shift. Portrait
    // needs a higher eye because it shows more road vertically at the same chassis width.
    const dolly = 0.7 * motion.boost * strength;
    const pitch = Math.atan2(gap * depth, 24 + rear);
    const cos = Math.cos(pitch), sin = Math.sin(pitch);
    const back = (depth + roof * sin) * (1 - gap * sin * cos) / cos + dolly;
    const eye = (back * gap * cos * cos) / (1 - gap * sin * cos);
    const roadY = roadHeight(distance);
    const eyeY = roadY + eye + motion.lift * 0.58 - 0.30 * slingshot;
    const setback = rear + back - 0.50 * slingshot;
    cam.position.set(roadX + this.followX - dx * setback, eyeY, car.z - dz * setback);
    cam.lookAt(this.target.set(cam.position.x + Math.sin(lookYaw) * cos, eyeY - sin, cam.position.z - Math.cos(lookYaw) * cos));
    const shift = 1 - 2 * horizon - Math.tan(pitch) / vertical;
    const shiftX = -Math.tan(bend) / (aspect * vertical) * 0.62;
    cam.setViewOffset(width, height, width * shiftX / 2, height * shift / 2, width, height);
    if (!motion.reduced) cam.rotateZ(degToRad(2 * clamp(motion.steer, -1, 1) + 1.5 * (motion.landingRoll ?? 0)));
    cam.updateMatrixWorld(true);
    if (corners) this.keepScale(cam, corners, span);

    const buzz = 0.035 * pace * pace;
    const punch = 0.073 * Math.sin(motion.punch * Math.PI * 2) * motion.punch;
    const thud = -0.091 * Math.sin(motion.hit * Math.PI) * motion.hit;
    this.shakeAmplitude = motion.reduced ? 0 : buzz + Math.abs(punch) + Math.abs(thud);
    this.shakeY = motion.reduced ? 0 : buzz * Math.sin(2 * Math.PI * 7 * time) + punch + thud;
  }

  private frameWidth(focal: number, shift: number) {
    let min = Infinity, max = -Infinity;
    for (let i = 0; i < this.sight.length; i += 2) {
      const x = this.sight[i] / (this.sight[i + 1] + shift);
      min = Math.min(min, x);
      max = Math.max(max, x);
    }
    return (max - min) * focal * 0.5;
  }

  private keepScale(camera: PerspectiveCamera, corners: readonly Vector3[], span: number) {
    const view = camera.matrixWorldInverse.elements;
    for (let i = 0; i < corners.length; i++) {
      const { x, y, z } = corners[i];
      this.sight[2 * i] = view[0] * x + view[4] * y + view[8] * z + view[12];
      this.sight[2 * i + 1] = -(view[2] * x + view[6] * y + view[10] * z + view[14]);
    }
    const focal = camera.projectionMatrix.elements[0];
    const actual = this.frameWidth(focal, 0);
    const target = clamp(actual, span * 0.965, span * 1.035);
    if (actual === target) return;
    // Judge the yawed hull, then nudge the eye along its view axis. The lens, horizon and lateral spring stay put.
    let offset = 0;
    for (let i = 0; i < 3; i++) {
      const width = this.frameWidth(focal, offset);
      const slope = (this.frameWidth(focal, offset + 0.1) - width) / 0.1;
      offset = clamp(offset + (target - width) / slope, -2, 2);
    }
    camera.position.addScaledVector(this.eyeAxis.setFromMatrixColumn(camera.matrixWorld, 2), offset);
    camera.updateMatrixWorld(true);
  }
}
