import type { AdKind } from "../../content/ads/types";
import { BUILDINGS, BUS_STOP, STATION_BUS } from "../world/layout";
import { HARBOR_SURF } from "../world/surf";
import { sandY } from "../water";

type GroundPoint = readonly [x: number, z: number];

export interface AdSpot {
  id: string;
  kind: AdKind;
  position: readonly [x: number, y: number, z: number];
  /** Y rotation of the reading face, which points along +Z before rotation. */
  facing: number;
  size: readonly [width: number, height: number];
  near?: string;
  /** Interiors use the same local coordinates as their world builders. */
  zone?: string;
  stand?: boolean;
  floor?: number;
  distance?: number;
  eyeHeight?: number;
  /** A short walk along the pavement or an indoor aisle for the readability audit. */
  approach?: readonly [from: GroundPoint, to: GroundPoint];
  lightbox?: boolean;
  preferSong?: boolean;
  preferSurf?: boolean;
  signature?: "top" | "above-picture";
  viewYaw?: number;
  portraitReading?: { distance: number; eyeHeight: number; yaw?: number; maxAngle?: number };
  portraitWidth?: number;
  portraitCentered?: boolean;
}

function besideDoor(id: string, near: string, kind: AdKind, offset: number, size: AdSpot["size"],
  approach: NonNullable<AdSpot["approach"]>): AdSpot {
  const b = BUILDINGS.find((building) => building.loc === near || (near === "library" && building.id === "house3"))!;
  const west = b.face === "w";
  return {
    id, kind, near, size, approach, facing: west ? -Math.PI / 2 : Math.PI,
    position: [west ? b.x - b.w / 2 - 0.14 : b.x + offset, 1.75,
      west ? b.z + offset : b.z - b.d / 2 - 0.14],
  };
}

const surf = HARBOR_SURF.shack;
// (4.1 m off the shack: the stand is solid now, and the beach car trip at x = -96 must pass it; b41)
const surfX = surf.x + surf.w / 2 + 4.1, surfZ = surf.z - 0.5;

export const AD_SPOTS: readonly AdSpot[] = [
  // West bay of the shelter, inset in front of the glass and inside the roofline.
  { id: "oak-stop", kind: "bus-stop", position: [BUS_STOP.x - 0.92, 1.62, BUS_STOP.z + 0.65],
    facing: BUS_STOP.rot, size: [1.62, 1.86], near: "bus-stop", distance: 5.5, signature: "top", portraitWidth: 0.70,
    portraitReading: { distance: 5.6, eyeHeight: 2.25 }, portraitCentered: true, approach: [[-11.5, 42.1], [-12.0, 43.12]] },
  // Shifted along the park-side verge to clear the point where the pennants cross the print plane.
  { id: "main-street-billboard", kind: "billboard", position: [110.64, 4.22, -15.545],
    facing: 0.95, size: [7.9, 4.65], near: "airport", stand: true, distance: 25, eyeHeight: 2.85, viewYaw: -0.25,
    portraitReading: { distance: 25, eyeHeight: 2.85, yaw: 0.17 },
    approach: [[118, -2.35], [116, -2.35]] },
  // Walk around the west side of the coach into the aisle behind its rear panel.
  { id: "station-bus-back", kind: "bus-back", position: [STATION_BUS.x, 1.83, STATION_BUS.z - STATION_BUS.length / 2 - 0.12],
    facing: Math.PI, size: [1.60, 1.78], near: "station", zone: "station", distance: 2.55, eyeHeight: 2.26,
    signature: "above-picture", approach: [[9.15, -6.95], [10.65, -7.65]] },
  // The outer wall bay, beyond the porch and the east sash.
  { ...besideDoor("library-door", "library", "poster", 5.08, [1.56, 1.90], [[29.2, 46.1], [27.0, 46.45]]),
    signature: "above-picture" },
  // The end of the window row, past the patio tables.
  { id: "cafe-window", kind: "window", position: [-65.2, 1.91, 3],
    facing: -Math.PI / 2, size: [1.60, 1.72], near: "sunny-cup", signature: "above-picture",
    approach: [[-67.4, 1.45], [-67.4, 3.25]] },
  { id: "karaoke-booth", kind: "window", position: [7.82, 1.9, 0.25],
    facing: -Math.PI / 2, size: [2.00, 1.78], near: "sunny-cup", zone: "sunny-cup", preferSong: true, distance: 3.75,
    portraitReading: { distance: 3.75, eyeHeight: 2.45 },
    approach: [[4.55, 0.66], [6.25, 0.80]] },
  { id: "cinema-entrance", kind: "poster", position: [5.815, 1.77, -0.05],
    facing: -Math.PI / 2, size: [1.80, 1.72], near: "museum", zone: "museum", approach: [[0.7, 2.1], [2.2, 0.6]] },
  { id: "surf-school", kind: "poster", position: [surfX, sandY(surfX, surfZ) + 1.82, surfZ],
    facing: Math.PI, size: [2.60, 2.55], near: "harbor-surf", stand: true, floor: sandY(surfX, surfZ), preferSurf: true, signature: "top",
    portraitWidth: 0.89, portraitReading: { distance: 5.8, eyeHeight: 2.5 },
    approach: [[surfX + 1.0, -69.25], [surfX + 1.15, -68.85]] },
  { id: "hotel-lobby", kind: "window", position: [10.82, 1.85, 2.2],
    facing: -Math.PI / 2, size: [2.36, 1.90], near: "hotel", zone: "hotel", approach: [[4.25, 1.8], [7.0, 1.0]] },
  { ...besideDoor("airport-lightbox", "airport", "bus-stop", 5.7, [2.12, 2.12], [[129.5, -1.6], [131.3, -2.3]]),
    lightbox: true, signature: "above-picture" },
  { ...besideDoor("station-lightbox", "station", "bus-stop", -5.4, [2.08, 2.14], [[38.1, 43.7], [39.6, 45.5]]),
    lightbox: true },
  besideDoor("town-hall-door", "town-hall", "poster", -5.13, [1.59, 1.94], [[82.9, 45.2], [84.8, 46.0]]),
  { id: "beach-plane", kind: "plane", position: [0, 8, -101], facing: 0, size: [9.3, 2.95], near: "harbor-surf", distance: 35,
    eyeHeight: 3.3, approach: [[-65.5, -65.2], [-63, -66.55]] },
  { id: "maple-harbor-radio", kind: "radio", position: [0, 0, 0], facing: 0, size: [0, 0], near: "radio" },
];

export const PLANE_SPOT = AD_SPOTS.find((spot) => spot.kind === "plane")!;
export const RADIO_SPOT = AD_SPOTS.find((spot) => spot.kind === "radio")!;

export function adView(spot: AdSpot, distance = spot.distance ?? 5) {
  const [x, y, z] = spot.position;
  const yaw = spot.facing + (spot.viewYaw ?? 0);
  return { x: x + Math.sin(yaw) * distance, z: z + Math.cos(yaw) * distance,
    y: spot.eyeHeight ?? Math.max(2.4, y + 0.45), heading: yaw + Math.PI };
}
