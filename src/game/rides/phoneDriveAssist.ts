// Independent switches for the town's touch joystick, shared by both vehicles.
export const PHONE_DRIVE_STEER = true;
export const PHONE_DRIVE_RECENTER = true;
export const PHONE_DRIVE_CAMERA = true;
export const PHONE_BOAT_COAST = true;

export const PHONE_BOAT_COAST_DRAG = 0.65;
export const PHONE_BOAT_COAST_DECEL = 1.6;

export const PHONE_CAMERA_COURSE_RATE = 10;
export const PHONE_CAMERA_YAW_RATE = 6;

export const PHONE_RECENTER_RATE = { car: 14, boat: 10 } as const;

const CAR_STEER_START = 0.10;
const CAR_STEER_FULL = 0.80;
const CAR_STEER_CURVE = 1.3;
const BOAT_STRAIGHT_ANGLE = 7 * Math.PI / 180;
const SIDE_ANGLE = Math.PI / 2;

export function phoneCarSteer(x: number) {
  const magnitude = Math.abs(x);
  if (magnitude <= CAR_STEER_START) return 0;
  const turn = Math.min(1, (magnitude - CAR_STEER_START) / (CAR_STEER_FULL - CAR_STEER_START));
  return Math.sign(x) * turn ** CAR_STEER_CURVE;
}

export function phoneHelmAngle(x: number, y: number) {
  const angle = Math.atan2(x, y), magnitude = Math.abs(angle);
  if (magnitude >= SIDE_ANGLE) return angle;
  if (magnitude <= BOAT_STRAIGHT_ANGLE) return 0;
  const turn = magnitude - BOAT_STRAIGHT_ANGLE;
  return Math.sign(angle) * turn * SIDE_ANGLE / (SIDE_ANGLE - BOAT_STRAIGHT_ANGLE);
}
