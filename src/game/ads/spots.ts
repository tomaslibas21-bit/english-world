import type { AdKind } from "../../content/ads/types";

type GroundPoint = readonly [x: number, z: number];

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
}

export const AD_SPOTS: readonly AdSpot[] = [];

export function adView(spot: AdSpot, distance = spot.distance ?? 5) {
  const [x, y, z] = spot.position;
  return { x: x + Math.sin(spot.facing) * distance, z: z + Math.cos(spot.facing) * distance,
    y: spot.eyeHeight ?? Math.max(2.4, y + 0.45), heading: spot.facing + Math.PI };
}
