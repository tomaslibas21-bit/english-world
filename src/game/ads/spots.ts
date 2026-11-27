import type { AdKind } from "../../content/ads/types";
import { BUILDINGS, BUS_STOP } from "../world/layout";
import { HARBOR_SURF } from "../world/surf";
import { sandY } from "../water";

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
  distance?: number;
}

function besideDoor(id: string, near: string, kind: AdKind, offset: number, size: AdSpot["size"]): AdSpot {
  const b = BUILDINGS.find((building) => building.loc === near || (near === "library" && building.id === "house3"))!;
  const west = b.face === "w", north = b.face === "n";
  return {
    id, kind, near, size, facing: west ? -Math.PI / 2 : north ? Math.PI : 0,
    position: [west ? b.x - b.w / 2 - 0.14 : b.x + offset, 1.75,
      west ? b.z + offset : b.z + (north ? -1 : 1) * (b.d / 2 + 0.14)],
  };
}

const surf = HARBOR_SURF.shack;
const surfX = surf.x + surf.w / 2 + 1.2, surfZ = surf.z - 0.5;

export const AD_SPOTS: readonly AdSpot[] = [
  { id: "oak-stop", kind: "bus-stop", position: [BUS_STOP.x + 2.9, 1.56, BUS_STOP.z + 0.5],
    facing: BUS_STOP.rot, size: [2.2, 2.02], near: "bus-stop", stand: true, distance: 7 },
  { id: "main-street-billboard", kind: "billboard", position: [118, 3.8, -0.65],
    facing: Math.PI * 0.87, size: [9.5, 4.8], near: "airport", stand: true, distance: 25 },
  { id: "station-bus-back", kind: "bus-back", position: [11.4, 1.2, -6.12],
    facing: Math.PI, size: [2.55, 0.87], near: "station", zone: "station", distance: 2.5 },
  besideDoor("library-door", "library", "poster", -2.55, [1.9, 1.55]),
  besideDoor("cafe-window", "sunny-cup", "window", -3.85, [1.95, 1.55]),
  { id: "karaoke-booth", kind: "window", position: [7.82, 1.9, 0.25],
    facing: -Math.PI / 2, size: [1.8, 1.55], near: "sunny-cup", zone: "sunny-cup" },
  { id: "cinema-entrance", kind: "poster", position: [5.66, 1.77, -0.25],
    facing: -Math.PI / 2, size: [1.6, 1.48], near: "museum", zone: "museum" },
  { id: "surf-school", kind: "poster", position: [surfX, sandY(surfX, surfZ) + 1.36, surfZ],
    facing: Math.PI, size: [1.9, 1.5], near: "harbor-surf", stand: true },
  { id: "hotel-lobby", kind: "window", position: [10.82, 1.85, 2.2],
    facing: -Math.PI / 2, size: [2, 1.65], near: "hotel", zone: "hotel" },
  besideDoor("airport-lightbox", "airport", "bus-stop", 5.7, [2.4, 1.95]),
  besideDoor("station-lightbox", "station", "bus-stop", -5.4, [2.4, 1.95]),
  besideDoor("town-hall-door", "town-hall", "poster", 2.55, [1.9, 1.55]),
  { id: "beach-plane", kind: "plane", position: [0, 7.4, -96], facing: 0, size: [13.5, 3.2], near: "harbor-surf", distance: 35 },
  { id: "maple-harbor-radio", kind: "radio", position: [0, 0, 0], facing: 0, size: [0, 0], near: "radio" },
];

export const PLANE_SPOT = AD_SPOTS.find((spot) => spot.kind === "plane")!;
export const RADIO_SPOT = AD_SPOTS.find((spot) => spot.kind === "radio")!;

/** Physical test positions include the street-side and end-of-pass views. */
export function adView(spot: AdSpot, distance = spot.distance ?? 5) {
  const [x, y, z] = spot.position;
  return { x: x + Math.sin(spot.facing) * distance, z: z + Math.cos(spot.facing) * distance,
    y, heading: spot.facing + Math.PI };
}
