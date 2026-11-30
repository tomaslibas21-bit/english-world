import { Object3D, Vector3, type PerspectiveCamera } from "three";
import { fitStageArea, stageHeadBounds } from "../kit/stageArea";
import { poseCallerCard } from "./dealPose";
import { BETOS_STAND, CALLER_CARD } from "./location";

export const BETO_STAGE_YAW = -2.1;
export const BETO_DEAL_Z = BETOS_STAND.z - 0.08;
export const TONA_STAGE_YAW = -2.9;
// The active caller lifts the card clear of the box; the town’s parked display stays at its authored home.
export const HOLDER_AT = new Vector3(CALLER_CARD.x, CALLER_CARD.y + 0.23, CALLER_CARD.z);

// Retain the round-1 camera fitting envelope; only the live hand/card pose moves closer.
const holderBounds = (() => {
  const holder = new Object3D();
  const poses = [
    { lift: 0, turn: 1, hidden: false }, { lift: 1, turn: 0, hidden: false },
    { lift: 1, turn: 0, hidden: true }, { lift: 0.5, turn: 0.5, hidden: true },
  ];
  return poses.flatMap((pose) => {
    const facing = poseCallerCard(holder, HOLDER_AT, BETO_STAGE_YAW, pose.hidden, pose, false);
    const corners = [-0.195, 0.195].flatMap((x) => [-0.25, 0.25].map((y) => holder.localToWorld(new Vector3(x, y, 0))));
    const fingers = holder.localToWorld(new Vector3(-0.184*facing,-0.25,0.048*facing));
    return [...corners, fingers.setY(fingers.y - 0.055)];
  });
})();

export function loteriaShot(score = false) {
  if (score) return { pos: new Vector3(18.65, 2.13, -30.7), look: new Vector3(23.6, 1.76, -28.95), rate: 3, fov: 47 };
  // From the caller's end of the tables, with the kiosco beyond him.
  return { pos: new Vector3(22.75, 1.7, -31.5), look: new Vector3(24.45, 1.54, -29.45), rate: 5, fov: 50 };
}

export function loteriaHeadBounds(at: Vector3) {
  return stageHeadBounds(at).flatMap((p) => [-0.25, 0.25].map((z) => p.clone().add(new Vector3(0, 0, z))));
}

export function frameLoteria(camera: PerspectiveCamera, width: number, height: number,
  area: Pick<DOMRectReadOnly, "left" | "top" | "width" | "height">, beto: Vector3, tona: Vector3, score: boolean) {
  const { x, z } = BETOS_STAND;
  // Leave some room on Beto's left so the two heads don't define the centre of the shot.
  const points = [
    ...loteriaHeadBounds(beto), ...loteriaHeadBounds(tona),
    new Vector3(x, beto.y, z - (score ? 2.58 : 0.94)),
    ...holderBounds,
  ];
  if (score) {
    // The lower edge of the caller's table and the string of bulbs above it.
    points.push(new Vector3(x, 0.8, z + 0.67), new Vector3(x, 2.8, -29.4));
  } else if (area.width > 400) {
    // Keep the waist in the wide shot. The phone strip can crop closer to the face.
    points.push(beto.clone().setY(0.87));
  }
  fitStageArea(camera, width, height, area, points);
}
