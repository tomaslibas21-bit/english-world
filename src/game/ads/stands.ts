import type { Colliders } from "../world/util";
import { AD_SPOTS } from "./spots";

const FRAME_WIDTH = 0.14;
const FOOTPRINT_DEPTH = 0.25;

export const AD_STANDS = AD_SPOTS.filter((spot) => spot.stand).map((spot) => ({
  id: spot.id,
  zone: spot.zone ?? "town",
  x: spot.position[0],
  z: spot.position[2],
  facing: spot.facing,
  width: spot.size[0] + FRAME_WIDTH,
  depth: FOOTPRINT_DEPTH,
}));

export function addAdStandColliders(colliders: Colliders, zone = "town") {
  for (const stand of AD_STANDS) {
    if (stand.zone !== zone) continue;
    colliders.addOrientedBox(stand.x, stand.z, stand.facing, stand.depth / 2, stand.width / 2);
  }
}
