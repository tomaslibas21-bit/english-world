import type { AdSpot } from "@/game/ads/spots";
import { BUILDINGS, BUS_STOP } from "@/game/world/layout";
import { THEME } from "@/game/world/theme";
import { HOTEL_POOL } from "@/game/world/pool";
import { sandY } from "@/game/water";

export { adView } from "@/game/ads/spots";

const north = Math.PI, west = -Math.PI / 2, east = Math.PI / 2;
const bus = THEME.busTerminal!.buses[0];
const pool = HOTEL_POOL;
const surf = THEME.surfShack!;
const beachX = surf.x - 7.2, beachZ = -64.85;

/** Painted bays on blank side walls, clear of doors and shopfront trim. */
function wall(near: string, facing: number, approach: NonNullable<AdSpot["approach"]>): AdSpot {
  const b = BUILDINGS.find(({ loc }) => loc === near)!;
  return { id: near + "-wall", kind: "wall", near, facing, size: [3.6, 2.15], distance: 5.5, approach,
    position: facing === west ? [b.x - b.w / 2 - 0.05, 1.77, b.z] : [b.x, 1.77, b.z + b.d / 2 + 0.05] };
}

export const AD_SPOTS: readonly AdSpot[] = [
  { id: "ceiba-stop", kind: "bus-stop", position: [BUS_STOP.x - 0.92, 1.62, BUS_STOP.z + 0.65],
    facing: north, size: [1.48, 1.73], near: "bus-stop", distance: 6, approach: [[-9.3, 43.1], [-10.92, 43.1]] },
  { id: "terminal-lightbox", kind: "bus-stop", position: [29.6, 1.9, 48.80], facing: north,
    size: [1.95, 1.95], lightbox: true, near: "station", distance: 5.5, approach: [[28.5, 46.4], [29.6, 46.4]] },
  { id: "desert-road-billboard", kind: "billboard", position: [8, 4.15, 90.1], facing: north + 0.26,
    size: [8.7, 4.5], stand: true, near: "car-rental", distance: 22, eyeHeight: 3, approach: [[7.6, 83], [7.6, 87.8]] },
  { id: "terminal-coach-back", kind: "bus-back", position: [bus.x - 5.88, 2.12, 41.42], facing: west,
    size: [1.94, 1.84], near: "station", distance: 4.8, approach: [[20.8, 40.5], [22.4, 41.5]] },
  { id: "library-door", kind: "poster", position: [17.05, 1.83, 48.78], facing: north, size: [1.46, 1.85],
    near: "library", distance: 4.8, approach: [[15.1, 46.1], [17.05, 46.1]] },
  { id: "karaoke-booth", kind: "window", position: [7.78, 1.9, 0.55], facing: west, size: [1.9, 1.62],
    near: "sunny-cup", zone: "sunny-cup", preferSong: true, distance: 4.1, approach: [[2.4, 3.55], [3.6, 3.05]] },
  { id: "cinema-entrance", kind: "poster", position: [-7.75, 1.92, 4.85], facing: 0, size: [1.9, 1.8],
    near: "museum", zone: "museum", distance: 4.3, approach: [[-6.5, 7.4], [-7.7, 7.4]] },
  { id: "la-ola", kind: "poster", position: [beachX, sandY(beachX, beachZ) + 1.4, beachZ], facing: 0,
    size: [1.85, 1.62], stand: true, floor: sandY(beachX, beachZ), near: "surf-palapa",
    distance: 4.5, approach: [[beachX - 1.4, -63.45], [beachX, -63.45]] },
  { id: "mar-azul-pool", kind: "poster", position: [pool.x + 3.5, 1.57, pool.z + 7.3], facing: 0,
    size: [2, 1.82], stand: true, near: "hotel", distance: 4.6, approach: [[-102.5, -20], [-102.5, -22.6]] },
  { id: "cenote-hut", kind: "poster", position: [-121.1, 1.53, -3.45], facing: east, size: [1.85, 1.75],
    stand: true, near: "cenote-tour", distance: 5, approach: [[-116.5, -3.45], [-118.7, -3.45]] },
  { id: "mercado-poster", kind: "poster", position: [-58.3, 1.83, -45.78], facing: north, size: [1.7, 1.85],
    near: "market", distance: 4.8, approach: [[-59.8, -48.3], [-58.3, -48.3]] },
  wall("trattoria", 0, [[-43.2, 17.5], [-41, 17.2]]),
  wall("pool-hall", west, [[-23.8, 25.2], [-22.2, 24.55]]),
  { id: "perifoneo-truck", kind: "truck", position: [0, 0, 0], facing: 0, size: [0, 0], near: "market" },
  { id: "radio-puerto-colibri", kind: "radio", position: [0, 0, 0], facing: 0, size: [0, 0], near: "radio" },
];
