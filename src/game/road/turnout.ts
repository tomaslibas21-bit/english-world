// The lift pulls off the shared roadbed. The authored path faces west in these coordinates.
import { Vector3 } from "three";
import { ROAD_EDITION, type RoadEdge } from "../../content/road";
import { ASPHALT_END, frameFor, roadHeight } from "../world/roadExit";

export function turnoutPoint(x: number, y: number, z: number, edge = ROAD_EDITION.edge) {
  return new Vector3(edge.mirrorTurnout ? z : -z, y, x - ASPHALT_END).applyMatrix4(frameFor(edge).toTown);
}

export const turnoutHeight = (x: number) => roadHeight(ASPHALT_END - x);
export const turnoutYaw = (heading: number, edge: RoadEdge = ROAD_EDITION.edge) =>
  (edge.mirrorTurnout ? Math.PI - heading : heading) + edge.outward + Math.PI / 2;
