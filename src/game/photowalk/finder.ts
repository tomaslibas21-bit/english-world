import { Vector3, type Camera } from "three";
import { PHOTO_GUIDANCE, PHOTO_TARGET_NAMES } from "../../content/photo-walk-lines";
import type { PhotoSpot, PhotoThingId } from "../../content/townQuests";

export const PHOTO_FILE_MS = 400;
export const PHOTO_FLASH_MS = 100;
export const PHOTO_EMPTY_MS = 150;
export const PHOTO_HINT_MS = 600;
export const PHOTO_RANGE_MARGIN = 0.8;
export const PHOTO_AIM_INSET = 0.06;
export const photoPhoneFrameTop = (height: number) => Math.max(254, height * 0.3);

export type Framing = "far" | "aim" | "blocked" | "ready";
export type PhotoHint = Framing | "seated" | "outside" | "unavailable" | "swimming" | "waiting" | "finish";

export function photoTarget(id: PhotoThingId | null) {
  return id ? PHOTO_TARGET_NAMES[id as keyof typeof PHOTO_TARGET_NAMES] : undefined;
}

export function photoHintLine(hint: PhotoHint | null, id: PhotoThingId | null, partial = false) {
  if (!hint) return null;
  const target = photoTarget(id);
  if (hint === "aim" || hint === "seated") {
    if (!target) return null;
    return hint === "aim" ? PHOTO_GUIDANCE.aim(target.aim) : PHOTO_GUIDANCE.seated(target.at);
  }
  return hint === "ready" && partial && target ? PHOTO_GUIDANCE.partial(target.at) : PHOTO_GUIDANCE[hint];
}

/** Fractions of the canvas, measured from its upper-left corner. */
export type PhotoFrame = { x: number; y: number; width: number; height: number };
export type PhotoCardBounds = { left: number; right: number; top: number; bottom: number };

export function photoFrame(width: number, height: number, card?: PhotoCardBounds | null, controlsTop = height): PhotoFrame {
  const baseWidth = Math.min(width, height * 4 / 3) * 0.72;
  const gap = 16;
  let left = (width - baseWidth) / 2, top = (height - baseWidth * 3 / 4) / 2;
  let availableWidth = baseWidth, availableHeight = baseWidth * 3 / 4;
  if (card) {
    if (width > height) {
      const right = left + baseWidth;
      left = Math.max(left, card.right + gap);
      availableWidth = Math.max(gap, right - left);
    } else {
      top = Math.max(photoPhoneFrameTop(height), card.bottom + gap);
      availableHeight = Math.max(gap, controlsTop - gap - top);
    }
  }
  const w = Math.min(baseWidth, availableWidth, availableHeight * 4 / 3), h = w * 3 / 4;
  if (card && width <= height) {
    left = (width - w) / 2;
  }
  return { x: left / width, y: top / height, width: w / width, height: h / height };
}

export function photoPixels(frame: PhotoFrame, width: number, height: number): PhotoFrame {
  return { x: frame.x * width, y: frame.y * height, width: frame.width * width, height: frame.height * height };
}

export function framedSubject(
  camera: Camera, frame: PhotoFrame, spot: PhotoSpot, distance: number, range: number,
  previous: Framing | null, visible: (camera: Vector3, spot: PhotoSpot) => boolean, point = new Vector3(),
): Framing {
  const inRange = previous !== null && previous !== "far";
  if (distance > range + (inRange ? PHOTO_RANGE_MARGIN : 0)) return "far";
  camera.updateMatrixWorld();
  // Each spot marks the subject's center. A close-up is valid even when the edges are cropped.
  point.set(spot.x, spot.y, spot.z).project(camera);
  const u = ((1 + point.x) / 2 - frame.x) / frame.width;
  const v = ((1 - point.y) / 2 - frame.y) / frame.height;
  const inset = previous === "ready" || previous === "blocked" ? 0 : PHOTO_AIM_INSET;
  if (!(point.z > -1 && point.z < 1 && u >= inset && u <= 1 - inset && v >= inset && v <= 1 - inset)) return "aim";
  return visible(camera.position, spot) ? "ready" : "blocked";
}

const SUBJECT_RADIUS: Partial<Record<PhotoSpot["id"], number>> = {
  // The kiosco includes the 4.75 m eaves and the south steps, plus the camera field's half-metre cells.
  kiosco: 5.5, colectivo: 3, pinata: 1.5, palapa: 2.5, elotes: 1.4, lancha: 3, palm: 1.5, papel: 1, temple: 7,
  lighthouse: 5, food_truck: 3.4, fountain: 4, boat: 4, bus_stop: 3, gazebo: 3.8, umbrella: 2.2, maple: 2,
};

/** Check town geometry along the sightline, stopping at the subject's own footprint. */
export function photoSightline(from: Vector3, spot: PhotoSpot, solidAt: (x: number, y: number, z: number) => boolean) {
  const dx = spot.x - from.x, dy = spot.y - from.y, dz = spot.z - from.z;
  const length = Math.hypot(dx, dy, dz);
  const end = length - (SUBJECT_RADIUS[spot.id] ?? 0.75);
  for (let at = 0.5; at < end; at += 0.5) {
    const t = at / length;
    if (solidAt(from.x + t * dx, from.y + t * dy, from.z + t * dz)) return false;
  }
  return true;
}

/** Find a place on the walking grid with room to aim at the subject. Prefer the side the player is on. */
export function photoGuidePoint(
  p: { x: number; z: number }, spot: PhotoSpot, range: number,
  walkable: (x: number, z: number) => boolean, visible: (camera: Vector3, spot: PhotoSpot) => boolean,
) {
  const from = Math.atan2(p.x - spot.x, p.z - spot.z);
  const eye = new Vector3();
  const radius = SUBJECT_RADIUS[spot.id] ?? 0.75;
  for (const dist of [Math.max(5, radius + 3), range * 0.7, range * 0.88]) {
    for (const offset of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const rot = from + offset * Math.PI / 4;
      const x = spot.x + Math.sin(rot) * dist, z = spot.z + Math.cos(rot) * dist;
      if (walkable(x, z) && visible(eye.set(x, 1.8, z), spot)) return { x, z, rot: rot + Math.PI };
    }
  }
  return null;
}
