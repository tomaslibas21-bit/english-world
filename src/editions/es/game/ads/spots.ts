import type { AdSpot } from "@/game/ads/spots";
import { BUILDINGS, BUS_STOP } from "@/game/world/layout";
import { THEME } from "@/game/world/theme";
import { HOTEL_POOL } from "@/game/world/pool";
import { sandY } from "@/game/water";

export { adView } from "@/game/ads/spots";

const north = Math.PI, west = -Math.PI / 2, east = Math.PI / 2;
const bus = THEME.busTerminal!.buses[0];
const pool = HOTEL_POOL;
const beachX = THEME.surfShack!.x - 7.2, beachZ = -64.85;
const lucia = BUILDINGS.find(({ loc }) => loc === "trattoria")!;
const cantina = BUILDINGS.find(({ loc }) => loc === "pool-hall")!;

export const AD_SPOTS: readonly AdSpot[] = [
  // In the blank stucco course between the rear window rows, 2.8–4.3 m above the patio.
  { id: "trattoria-wall", kind: "wall", position: [lucia.x - 0.6, 3.51, lucia.z + lucia.d / 2 + 0.008],
    facing: 0, size: [2.34, 1.30], near: "trattoria", distance: 6.9, eyeHeight: 2.75, viewYaw: 0.24,
    approach: [[-43.9, 17.8], [-43.0, 16.5]] },
  // East elevation, above the sash heads and below the parapet. The west side has the tree in its path.
  { id: "pool-hall-wall", kind: "wall", position: [cantina.x + cantina.w / 2 + 0.008, 3.54, cantina.z - 0.2],
    facing: east, size: [2.34, 1.32], near: "pool-hall", distance: 7.0, eyeHeight: 2.75, viewYaw: -0.22,
    wallPaint: { ink: "#fff0ce", shadow: "#693b2f" },
    approach: [[-4.7, 20.3], [-6.05, 21.5]] },
  { id: "ceiba-stop", kind: "bus-stop", position: [BUS_STOP.x - 0.92, 1.62, BUS_STOP.z + 0.65],
    facing: north, size: [1.48, 1.73], near: "bus-stop", distance: 6, signature: "top",
    approach: [[-13.7, 41.4], [-12.75, 42.6]] },
  // The solid strip at the end of the terminal elevation stops before the first sash.
  { id: "terminal-lightbox", kind: "bus-stop", position: [29.035, 2.13, 48.86], facing: north,
    size: [1.36, 1.70], lightbox: true, near: "station", distance: 5.5, signature: "above-picture",
    approach: [[26.4, 45.35], [27.12, 46.5]] },
  { id: "desert-road-billboard", kind: "billboard", position: [8, 4.15, 90.1], facing: north + 0.26,
    size: [8.7, 4.5], stand: true, near: "car-rental", distance: 22, eyeHeight: 3,
    approach: [[7.6, 83], [6.25, 88.2]] },
  // Flat decal between the coach's rear lamp clusters, above the bumper.
  { id: "terminal-coach-back", kind: "bus-back", position: [bus.x - 5.858, 2.18, 41.42], facing: west,
    size: [1.86, 1.62], near: "station", distance: 5.7, signature: "above-picture", viewYaw: -0.09,
    approach: [[21.2, 39.55], [22.85, 39.94]] },
  { id: "library-door", kind: "poster", position: [17.05, 1.83, 48.78], facing: north, size: [1.46, 1.85],
    near: "library", distance: 5.25, signature: "above-picture",
    approach: [[14.55, 45.7], [15.6, 46.9]] },
  { id: "karaoke-booth", kind: "window", position: [7.78, 1.9, 0.55], facing: west, size: [1.9, 1.62],
    near: "sunny-cup", zone: "sunny-cup", preferSong: true, distance: 5.05, viewYaw: -0.26,
    // Between the platform and the chair at the north table.
    approach: [[4.65, 0.6], [5.42, 0.83]] },
  // West wall's foyer bay between the bag-check shelves and the room's south corner.
  { id: "cinema-entrance", kind: "poster", position: [-12.96, 2.03, 9.18], facing: east, size: [1.32, 1.70],
    near: "museum", zone: "museum", distance: 4.6, approach: [[-8.45, 8.76], [-10.35, 8.18]] },
  { id: "la-ola", kind: "billboard", position: [beachX, sandY(beachX, beachZ) + 1.47, beachZ], facing: -0.48,
    size: [1.82, 1.61], stand: true, floor: sandY(beachX, beachZ), near: "surf-palapa", preferSurf: true, signature: "top",
    distance: 5.2, viewYaw: 0.13, approach: [[beachX - 2.8, -62.18], [beachX - 1.9, -63.2]] },
  // Outside the south wall's west wing, facing the street and away from the bathing steps.
  { id: "mar-azul-pool", kind: "poster", position: [pool.x - 3.35, 1.34, pool.z + pool.deck.south + 0.23], facing: 0,
    size: [1.83, 1.62], stand: true, near: "hotel", distance: 5.18, viewYaw: -0.10,
    approach: [[-110.85, -20], [-110.85, -22.05]] },
  { id: "cenote-hut", kind: "poster", position: [-121.1, 1.57, -3.45], facing: east + 0.38, size: [1.8, 1.72],
    stand: true, near: "cenote-tour", distance: 5.1,
    approach: [[-116.25, -5.15], [-119.25, -5.75]] },
  // The west wall's first blank bay beside the outdoor produce.
  { id: "mercado-poster", kind: "poster", position: [-61.55, 1.86, -44.56], facing: west, size: [1.46, 1.8],
    near: "market", distance: 5.35, viewYaw: -0.21,
    approach: [[-65.4, -43.3], [-63.55, -45.95]] },
  { id: "perifoneo-truck", kind: "truck", position: [0, 0, 0], facing: 0, size: [0, 0], near: "market" },
  { id: "radio-puerto-colibri", kind: "radio", position: [0, 0, 0], facing: 0, size: [0, 0], near: "radio" },
];
