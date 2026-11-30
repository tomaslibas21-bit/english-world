import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { center, height as roadHeight } from "./track";

const { clamp, smoothstep, degToRad } = MathUtils;
const FOLLOW_RATE = 80;
const SCALE_RATE = 20;
const ROLL_RATE = 8;
const WIDTH_BAND = 0.015;

type ProjectedCar = { roof: Vector3; width: number; horizonY: number };

export class ChaseSpring {
  private value = NaN;
  private speed = 0;

  update(target: number, dt: number, rate: number) {
    if (!Number.isFinite(this.value) || dt === 0) {
      this.value = target;
      this.speed = 0;
    } else {
      const displacement = this.value - target;
      const change = this.speed + rate * displacement, decay = Math.exp(-rate * dt);
      this.value = target + (displacement + change * dt) * decay;
      this.speed = (this.speed - rate * change * dt) * decay;
    }
    return this.value;
  }
}

export type ChaseMotion = {
  pace: number; boost: number; lift: number; steer: number;
  punch: number; hit: number; reduced: boolean; hurry?: number; slingshot?: number; landingRoll?: number;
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
  private readonly lateral = new ChaseSpring();
  private readonly bank = new ChaseSpring();
  private readonly scale = new ChaseSpring();
  private target = new Vector3();
  private readonly sight = new Float64Array(16);
  private readonly eyeAxis = new Vector3();
  speedFovDelta = 0;
  shakeAmplitude = 0;
  shakeY = 0;

  update(cam: PerspectiveCamera, car: Vector3, distance: number, motion: ChaseMotion, _time: number,
    dt: number, width: number, height: number, halfWidth: number, rear: number, roof: number, corners?: readonly Vector3[]) {
    const portrait = height > width * 1.15;
    const aspect = width / Math.max(1, height);
    const fovBase = Math.max(60, MathUtils.radToDeg(2 * Math.atan(Math.tan(degToRad(47 / 2)) / aspect)));
    const pace = clamp(motion.pace, 0, 1);
    const strength = motion.reduced ? 1 / 3 : 1;
    const rush = Math.max(7 * motion.boost, 9 * (motion.hurry ?? 0));
    this.speedFovDelta = (8 * pace + rush + 3 * smoothstep(motion.lift, 0.04, 0.55)) * strength;
    cam.aspect = aspect;
    cam.fov = fovBase + this.speedFovDelta;
    const vertical = Math.tan(degToRad(cam.fov / 2));

    // Keep the car near its screen position as the lane glide accelerates.
    const followX = this.lateral.update(car.x - center(distance), dt, FOLLOW_RATE);
    const roadX = center(distance);
    const yaw = Math.atan2(center(distance + 22) - center(distance - 3), 25);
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
    cam.position.set(roadX + followX - dx * setback, eyeY, car.z - dz * setback);
    cam.lookAt(this.target.set(cam.position.x + Math.sin(lookYaw) * cos, eyeY - sin, cam.position.z - Math.cos(lookYaw) * cos));
    const shift = 1 - 2 * horizon - Math.tan(pitch) / vertical;
    const shiftX = -Math.tan(bend) / (aspect * vertical) * 0.62;
    cam.setViewOffset(width, height, width * shiftX / 2, height * shift / 2, width, height);
    const bank = this.bank.update(clamp(motion.steer, -1, 1), dt, ROLL_RATE);
    if (!motion.reduced) cam.rotateZ(degToRad(0.8 * bank + 1.5 * (motion.landingRoll ?? 0)));
    cam.updateMatrixWorld(true);
    if (corners) this.keepScale(cam, corners, span, dt);

    const punch = 0.073 * Math.sin(motion.punch * Math.PI * 2) * motion.punch;
    const thud = -0.091 * Math.sin(motion.hit * Math.PI) * motion.hit;
    this.shakeAmplitude = motion.reduced ? 0 : Math.abs(punch) + Math.abs(thud);
    this.shakeY = motion.reduced ? 0 : punch + thud;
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

  private keepScale(camera: PerspectiveCamera, corners: readonly Vector3[], span: number, dt: number) {
    const view = camera.matrixWorldInverse.elements;
    for (let i = 0; i < corners.length; i++) {
      const { x, y, z } = corners[i];
      this.sight[2 * i] = view[0] * x + view[4] * y + view[8] * z + view[12];
      this.sight[2 * i + 1] = -(view[2] * x + view[6] * y + view[10] * z + view[14]);
    }
    const focal = camera.projectionMatrix.elements[0];
    const actual = this.frameWidth(focal, 0);
    // Let the hull turn while the camera eases towards its normal width band.
    const band = span * WIDTH_BAND;
    const target = span + band * Math.tanh((actual - span) / band);
    let offset = 0;
    for (let i = 0; i < 3; i++) {
      const width = this.frameWidth(focal, offset);
      const slope = (this.frameWidth(focal, offset + 0.1) - width) / 0.1;
      offset = clamp(offset + (target - width) / slope, -2, 2);
    }
    const dolly = this.scale.update(offset, dt, SCALE_RATE);
    // Adjust depth horizontally so the yawed hull cannot pump the camera up and down.
    this.eyeAxis.setFromMatrixColumn(camera.matrixWorld, 2).setY(0);
    this.eyeAxis.multiplyScalar(1 / this.eyeAxis.lengthSq());
    camera.position.addScaledVector(this.eyeAxis, dolly);
    camera.updateMatrixWorld(true);
  }
}
