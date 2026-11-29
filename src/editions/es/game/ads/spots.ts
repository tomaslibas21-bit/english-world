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
    facing: 0, size: [3.28, 1.30], near: "trattoria", distance: 6.9, eyeHeight: 2.75, viewYaw: 0.24,
    portraitReading: { distance: 4.8, eyeHeight: 3.15 }, portraitWidth: 0.89,
    wallPaint: { ink: "#fff6db", shadow: "#45251c" },
    approach: [[-43.9, 17.8], [-43.0, 16.5]] },
  // East elevation, above the sash heads and below the parapet. The west side has the tree in its path.
  { id: "pool-hall-wall", kind: "wall", position: [cantina.x + cantina.w / 2 + 0.008, 3.54, cantina.z - 0.2],
    facing: east, size: [3.20, 1.32], near: "pool-hall", distance: 7.0, eyeHeight: 2.75, viewYaw: -0.22,
    portraitReading: { distance: 4.6, eyeHeight: 3.15 }, portraitWidth: 0.88,
    wallPaint: { ink: "#fff6db", shadow: "#45251c" },
    approach: [[-4.7, 20.3], [-6.90, 22.0]] },
  { id: "ceiba-stop", kind: "bus-stop", position: [BUS_STOP.x - 0.92, 1.62, BUS_STOP.z + 0.65],
    facing: north, size: [1.62, 1.80], near: "bus-stop", distance: 6, signature: "top", portraitWidth: 0.70,
    portraitCentered: true,
    approach: [[-13.7, 41.4], [-11.95, 42.25]] },
  // The solid strip at the end of the terminal elevation stops before the first sash.
  { id: "terminal-lightbox", kind: "bus-stop", position: [29.035, 2.13, 48.86], facing: north,
    size: [1.44, 1.78], lightbox: true, near: "station", distance: 5.5, signature: "above-picture", portraitWidth: 0.73,
    desktopReading: { height: 0.65, eyeHeight: 2.55, maxAngle: 10 }, readingTextWidth: 0.94,
    approach: [[26.4, 45.35], [27.97, 46.5]] },
  { id: "desert-road-billboard", kind: "billboard", position: [8, 4.15, 90.1], facing: north + 0.26,
    size: [8.7, 4.5], stand: true, near: "car-rental", distance: 22, eyeHeight: 3, portraitWidth: 0.88,
    approach: [[7.6, 83], [6.25, 88.2]] },
  // Flat decal between the coach's rear lamp clusters, above the bumper.
  { id: "terminal-coach-back", kind: "bus-back", position: [bus.x - 5.858, 2.18, 41.42], facing: west,
    size: [1.86, 1.62], near: "station", distance: 5.7, signature: "above-picture", viewYaw: -0.09,
    approach: [[21.2, 39.55], [22.85, 39.94]] },
  { id: "library-door", kind: "poster", position: [17.05, 1.83, 48.78], facing: north, size: [1.58, 2.02],
    near: "library", distance: 5.25, signature: "above-picture",
    portraitReading: { distance: 4.6, eyeHeight: 2.12, maxAngle: 10 }, portraitWidth: 0.70, portraitCentered: true,
    approach: [[14.55, 45.7], [17.9, 46.7]] },
  { id: "karaoke-booth", kind: "window", position: [7.78, 1.9, 0.55], facing: west, size: [2.08, 1.82],
    near: "sunny-cup", zone: "sunny-cup", preferSong: true, distance: 3.65, viewYaw: -0.05,
    // Between the platform and the chair at the north table.
    approach: [[4.65, 0.6], [5.42, 0.83]] },
  // West wall's foyer bay between the bag-check shelves and the room's south corner.
  { id: "cinema-entrance", kind: "poster", position: [-12.96, 2.03, 9.18], facing: east, size: [1.56, 2],
    near: "museum", zone: "museum", distance: 4.6, approach: [[-8.45, 8.76], [-10.55, 8.18]] },
  { id: "la-ola", kind: "billboard", position: [beachX, sandY(beachX, beachZ) + 1.78, beachZ], facing: -0.48,
    size: [2.6, 2.5], stand: true, floor: sandY(beachX, beachZ), near: "surf-palapa", preferSurf: true, signature: "top",
    distance: 5.2, viewYaw: 0.13, portraitWidth: 0.84, approach: [[beachX - 2.8, -62.18], [beachX - 1.9, -63.2]] },
  // Outside the south wall's west wing, facing the street and away from the bathing steps.
  { id: "mar-azul-pool", kind: "poster", position: [pool.x - 2.85, 1.83, pool.z + pool.deck.south + 0.40], facing: 0,
    size: [2.6, 2.55], stand: true, near: "hotel", distance: 5.18, viewYaw: -0.10, portraitWidth: 0.85,
    portraitReading: { distance: 5.2, eyeHeight: 3.05 }, portraitCentered: true,
    approach: [[-110.1, -20], [-110.1, -22.05]] },
  { id: "cenote-hut", kind: "poster", position: [-122.1, 1.84, -8.8], facing: east - 0.23, size: [2.6, 2.55],
    stand: true, near: "cenote-tour", distance: 5.1, portraitWidth: 0.84,
    desktopReading: { height: 0.64 }, readingTextWidth: 0.94,
    approach: [[-116.25, -5.15], [-119.6, -7.25]] },
  // The west corner bay is 1.725 m wide from the corner to the end of the projecting sill.
  { id: "mercado-poster", kind: "poster", position: [-61.55, 1.86, -44.64], facing: west, size: [1.53, 2.04],
    near: "market", distance: 5.35, viewYaw: -0.21,
    approach: [[-65.4, -43.3], [-63.55, -45.95]] },
  { id: "perifoneo-truck", kind: "truck", position: [0, 0, 0], facing: 0, size: [0, 0], near: "market" },
  { id: "radio-puerto-colibri", kind: "radio", position: [0, 0, 0], facing: 0, size: [0, 0], near: "radio" },
];
