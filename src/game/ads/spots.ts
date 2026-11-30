import type { AdKind } from "../../content/ads/types";

type GroundPoint = readonly [x: number, z: number];
type ReadingEye = { distance?: number; eyeHeight?: number; maxAngle?: number };

export interface AdSpot {
  id: string;
  kind: AdKind;
  position: readonly [x: number, y: number, z: number];
  /** Y rotation of the reading face, which starts facing +Z. */
  facing: number;
  size: readonly [width: number, height: number];
  near?: string;
  zone?: string;
  stand?: boolean;
  floor?: number;
  distance?: number;
  eyeHeight?: number;
  approach?: readonly [from: GroundPoint, to: GroundPoint];
  lightbox?: boolean;
  preferSong?: boolean;
  preferSurf?: boolean;
  signature?: "top" | "above-picture";
  wallPaint?: { ink: string; shadow: string };
  /** Angle of the normal approach camera relative to the reading face. */
  viewYaw?: number;
  /** A closer authored eye for the portrait reading view, measured from the print. */
  portraitReading?: ReadingEye;
  portraitWidth?: number;
  portraitCentered?: boolean;
  desktopReading?: ReadingEye & { height: number };
  readingTextWidth?: number;
}

export const AD_SPOTS: readonly AdSpot[] = [];

export function adView(spot: AdSpot, distance = spot.distance ?? 5) {
  const [x, y, z] = spot.position;
  const yaw = spot.facing + (spot.viewYaw ?? 0);
  return { x: x + Math.sin(yaw) * distance, z: z + Math.cos(yaw) * distance,
    y: spot.eyeHeight ?? Math.max(2.4, y + 0.45), heading: yaw + Math.PI };
}
