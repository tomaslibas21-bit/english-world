import { Box3, type Object3D } from "three";
import { Ledges, type Piece } from "./ledges";
import { OcclusionField } from "./occlusion";
import { WORLD } from "./world/layout";
import type { Town } from "./world/town";

export const TOWN_FIELD_BOUNDS = {
  minX: WORLD.minX - 24, maxX: WORLD.maxX + 24, minZ: WORLD.minZ - 24, maxZ: WORLD.maxZ + 24,
};

function skipsLedges(town: Town, o: Object3D) {
  return o.userData.v !== undefined || !!o.userData.gull || !!o.userData.boat || o === town.parkedCars.group;
}

export function townCameraSkip(town: Town) {
  return (o: Object3D) => skipsLedges(town, o) || !!o.userData.thin;
}

export function buildTownField(town: Town) {
  const field = OcclusionField.fromObject(town.group, TOWN_FIELD_BOUNDS, { skip: townCameraSkip(town) });
  field.fillFootprints(town.colliders.boxes, town.colliders.circles);
  return field;
}

/** (`steps`: the last part of it in slices, too, for whoever reads ahead) */
export function buildTownLedges(town: Town, _field: Pick<OcclusionField, "overSolid">, slice?: (next: () => void) => void, steps = false) {
  return Ledges.build(town.group, town.colliders, {
    // The road ramps have their own driving surface. Distant hills and the preview
    // are scenery, including their portions beyond the walkable cove.
    skip: (o) => skipsLedges(town, o) || o === town.exitHills || o.name === "desert-road-crest",
    thin: (o) => !!(o.userData.thin || o.userData.roofOnly),
    steps,
  }, slice);
}

/** Rides move their own hulls. Scenery hulls precede the pieces added by the sliced build. */
export function sceneryBoatPieces(town: Town) {
  const hull = new Box3(), pieces: Piece[] = [];
  for (const o of town.group.children) if (o.userData.boat && !o.userData.rideBoat) {
    hull.setFromObject(o);
    pieces.push({ minX: hull.min.x, maxX: hull.max.x, minZ: hull.min.z, maxZ: hull.max.z, top: Infinity });
  }
  return pieces;
}
