import { Vector3, type Camera } from "three";
import type { PhotoSpot } from "../../content/townQuests";

export const PHOTO_FILE_MS = 400;
export const PHOTO_FLASH_MS = 100;
export const PHOTO_EMPTY_MS = 150;

/** Fractions of the canvas, measured from its upper-left corner. */
export type PhotoFrame = { x: number; y: number; width: number; height: number };

export function photoFrame(width: number, height: number): PhotoFrame {
  const w = Math.min(width, height * 4 / 3) * 0.72;
  const h = w * 3 / 4;
  return { x: (1 - w / width) / 2, y: (1 - h / height) / 2, width: w / width, height: h / height };
}

export function photoPixels(frame: PhotoFrame, width: number, height: number): PhotoFrame {
  return { x: frame.x * width, y: frame.y * height, width: frame.width * width, height: frame.height * height };
}

export function framedSubject(
  camera: Camera, frame: PhotoFrame, player: { x: number; z: number }, spots: readonly PhotoSpot[],
  range: (spot: PhotoSpot) => number, point = new Vector3(),
) {
  camera.updateMatrixWorld();
  let best: PhotoSpot | undefined, center = Infinity, distance = Infinity;
  for (const spot of spots) {
    const d = Math.hypot(spot.x - player.x, spot.z - player.z);
    if (d > range(spot)) continue;
    point.set(spot.x, spot.y, spot.z).project(camera);
    const u = ((1 + point.x) / 2 - frame.x) / frame.width;
    const v = ((1 - point.y) / 2 - frame.y) / frame.height;
    if (!(point.z > -1 && point.z < 1 && u >= 0 && u <= 1 && v >= 0 && v <= 1)) continue;
    const offset = ((u - 0.5) * 4 / 3) ** 2 + (v - 0.5) ** 2;
    if (offset > center || (offset === center && d >= distance) || spot.visible?.() === false) continue;
    best = spot;
    center = offset;
    distance = d;
  }
  return best?.id ?? null;
}
