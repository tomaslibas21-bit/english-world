import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { center, height as roadHeight } from "./track";

const { clamp, lerp, smoothstep, degToRad } = MathUtils;

type ProjectedCar = { roof: Vector3; width: number; horizonY: number };

export type ChaseMotion = {
  pace: number; boost: number; lift: number; steer: number;
  punch: number; hit: number; reduced: boolean;
};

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
  openingRoadRoom = false;
  private readonly localCorners = Array.from({ length: 8 }, () => new Vector3());
  private readonly inverse = new Quaternion();
  private readonly live: ProjectedCar = { roof: new Vector3(), width: 0, horizonY: 0 };

  speedFovDelta = 0;
  shakeAmplitude = 0;
  shakeY = 0;

  settle(camera: PerspectiveCamera, start: PerspectiveCamera, inherited: ProjectedCar, roof: Vector3,
    corners: readonly Vector3[], mix: number, width: number, height: number, startFov: number) {
    const live = projectedCar(camera, roof, corners, this.live);
    // Scale the inherited registration around its principal point when reducing its speed lens.
    const scale = startFov === start.fov ? 1 : Math.tan(degToRad(start.fov / 2)) / Math.tan(degToRad(startFov / 2));
    const startProjection = start.projectionMatrix.elements;
    const shiftX = startProjection[8], shiftY = startProjection[9];
    const targetX = lerp((inherited.roof.x + shiftX) * scale - shiftX, live.roof.x, mix);
    const targetY = lerp((inherited.roof.y + shiftY) * scale - shiftY, live.roof.y, mix);
    const portrait = height > width * 1.15;
    // A turning car can look narrower before the chase lines up with the first gate.
    // Carry the inherited size further in portrait, where that swing takes up more of the picture.
    // The wider opening shot for a tall body has a stable width, so it can ease out sooner.
    const widthMix = portrait && this.openingRoadRoom ? 1 - (1 - mix) ** 14 : mix ** (portrait ? 16 : 6);
    const targetWidth = lerp(inherited.width * scale, live.width, widthMix);
    const horizonY = lerp((inherited.horizonY + shiftY) * scale - shiftY, live.horizonY, mix);
    camera.quaternion.slerp(start.quaternion, 1 - mix);
    camera.fov = lerp(startFov, camera.fov, mix);
    camera.near = lerp(start.near, camera.near, mix);
    camera.far = lerp(start.far, camera.far, mix);
    const liveView = camera.view, startView = start.view;
    const liveX = liveView?.enabled ? liveView.offsetX / liveView.fullWidth : 0;
    const liveY = liveView?.enabled ? liveView.offsetY / liveView.fullHeight : 0;
    const startX = startView?.enabled ? startView.offsetX / startView.fullWidth : 0;
    const startY = startView?.enabled ? startView.offsetY / startView.fullHeight : 0;
    camera.setViewOffset(width, height, width * lerp(startX, liveX, mix), height * lerp(startY, liveY, mix), width, height);

    const projection = camera.projectionMatrix.elements;
    const screenRight = projection[0], screenUp = projection[5];
    const horizontal = this.target.set(0, 0, -1).applyQuaternion(camera.quaternion)
      .setY(0).applyQuaternion(this.inverse.copy(camera.quaternion).invert());
    camera.rotateX(Math.atan2(horizontal.y, -horizontal.z) - Math.atan((horizonY + projection[9]) / screenUp));
    const inverse = this.inverse.copy(camera.quaternion).invert();
    const roofX = targetX + projection[8], roofY = targetY + projection[9];

    // At depth d, the roof's screen position fixes its x and y in camera space.
    // Only depth is left to solve, using all eight corners for the chassis width.
    let near = 0;
    for (let i = 0; i < corners.length; i++) {
      const local = this.localCorners[i].copy(corners[i]).sub(roof).applyQuaternion(inverse);
      near = Math.max(near, local.z);
      // Express each projected corner relative to the screen position of the roof.
      local.x = local.x * screenRight + roofX * local.z;
    }
    const depth = this.fitDepth(corners.length, near + camera.near, camera.far * 0.5, targetWidth);
    this.target.set(roofX * depth / screenRight, roofY * depth / screenUp, -depth).applyQuaternion(camera.quaternion);
    camera.position.copy(roof).sub(this.target);
    camera.updateMatrixWorld(true);
  }

  private fitDepth(count: number, near: number, far: number, span: number) {
    for (let step = 0; step < 22; step++) {
      const depth = (near + far) / 2;
      let left = Infinity, right = -Infinity;
      for (let i = 0; i < count; i++) {
        const corner = this.localCorners[i];
        const x = corner.x / (depth - corner.z);
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
      if (right - left > span) near = depth;
      else far = depth;
    }
    return far;
  }

  update(cam: PerspectiveCamera, car: Vector3, distance: number, motion: ChaseMotion, time: number,
    dt: number, width: number, height: number, halfWidth: number, rear: number, roof: number) {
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
    const eyeY = roadY + eye + motion.lift * 0.58;
    cam.position.set(roadX + this.followX - dx * (rear + back), eyeY, car.z - dz * (rear + back));
    cam.lookAt(this.target.set(cam.position.x + dx * cos, eyeY - sin, cam.position.z + dz * cos));
    const shift = 1 - 2 * horizon - Math.tan(pitch) / vertical;
    cam.setViewOffset(width, height, 0, height * shift / 2, width, height);
    if (!motion.reduced) cam.rotateZ(degToRad(2) * clamp(motion.steer, -1, 1));
    cam.updateMatrixWorld(true);

    const buzz = 0.035 * pace * pace;
    const punch = 0.073 * Math.sin(motion.punch * Math.PI * 2) * motion.punch;
    const thud = -0.091 * Math.sin(motion.hit * Math.PI) * motion.hit;
    this.shakeAmplitude = motion.reduced ? 0 : buzz + Math.abs(punch) + Math.abs(thud);
    this.shakeY = motion.reduced ? 0 : buzz * Math.sin(2 * Math.PI * 7 * time) + punch + thud;
  }
}
