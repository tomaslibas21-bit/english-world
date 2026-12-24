import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import type { Shot } from "../talkShot";
import { EDITION } from "../../edition";
import { CEIBA_PASTRY_TRAY, CUP_AT, CUP_SERVED } from "./props";

export const COUNTER_SEAT = new Vector3(-1.12, 0, -1.95);
export const MIA_ASIDE = new Vector3(2.32, 0, -1.06);
export const MIA_INTRO = new Vector3(1.61, 0, -4.12);

/** Another counter's own shots of the same places (real/games/marks.ts); empty: the ones below. */
export const COUNTER_VIEW: { welcome?: () => Shot; work?: () => Shot; edges?: (compact: boolean) => CounterFrame } = {};

/** See both sides of the counter from the open aisle at its east end. */
export function welcomeShot(): Shot {
  if (COUNTER_VIEW.welcome) return COUNTER_VIEW.welcome();
  return { pos: new Vector3(3.56, 2.48, -0.48), look: new Vector3(-0.56, 1.13, -2.92) };
}

/** Just ahead of the learner's shoulder, over the staff side of the counter. */
export function counterShot(player: Vector3, playerHeight: number): Shot {
  if (COUNTER_VIEW.work) return COUNTER_VIEW.work();
  const pos = player.clone().add(new Vector3(-0.41, playerHeight + 0.08, 0.46));
  const look = COUNTER_SEAT.clone();
  look.y = pos.y - Math.tan(26 * Math.PI / 180) * Math.hypot(pos.x - look.x, pos.z - look.z);
  return { pos, look };
}

interface CounterFrame { face: Vector3; edges: Vector3[]; faceAnchor?: number; faceAcross?: number; /** where the face is to be, from the left (another counter's own shot) */ across?: number }
export interface CounterLens { zoom: number; offsetX: number; offsetY: number }

function headEdges(at: Vector3, height: number) {
  return [-0.24, 0.24].flatMap((x) => [0.82, 1.07].map((y) => new Vector3(at.x + x, height * y, at.z)));
}

function servingEdges(at: Vector3, pastry: boolean) {
  return [
    ...[-0.18, 0.18].flatMap((x) => [-0.18, 0.18].map((z) => new Vector3(x, 0, z).add(at))),
    at.clone().add(new Vector3(0.21, 0.48, 0.13)),
    ...(pastry ? [-0.21, 0.21].map((z) => at.clone().add(new Vector3(-0.58, 0, z))) : []),
  ];
}

export function counterDetails(customerHeight: number, miaHeight: number, close = false, pastry = true): CounterFrame {
  if (COUNTER_VIEW.edges) return COUNTER_VIEW.edges(close);
  const display = CEIBA_PASTRY_TRAY;
  const counterEdge = EDITION.id === "es" ? [-0.5, 0.5].flatMap((side) =>
    [-0.5, 0.5].map((depth) => new Vector3(display.x + side * display.width, display.y, display.z + depth * display.depth))) : [];
  return {
    face: COUNTER_SEAT.clone().setY(customerHeight * 0.91),
    faceAnchor: 0.34,
    faceAcross: 0.62,
    edges: [
      ...headEdges(COUNTER_SEAT, customerHeight),
      ...counterEdge,
      ...(close ? [] : headEdges(MIA_ASIDE, miaHeight)),
      ...servingEdges(CUP_AT, pastry),
      ...servingEdges(CUP_SERVED, pastry),
    ],
  };
}

export function welcomeDetails(customerHeight: number, mentorHeight: number, learner: Vector3, learnerHeight: number): CounterFrame {
  const head = (at: Vector3, height: number) => [-0.32, 0.32].flatMap((z) =>
    [-0.24, 0.24].flatMap((x) => [0.82, 1.09].map((y) => new Vector3(at.x + x, height * y, at.z + z))));
  return {
    face: new Vector3(-0.7, 1.55, -2.82),
    edges: [
      ...head(MIA_INTRO, mentorHeight),
      ...head(learner, learnerHeight),
      ...head(COUNTER_SEAT, customerHeight),
      new Vector3(-1.55, 1.08, -2.65),
      new Vector3(0.8, 1.08, -3.75),
    ],
  };
}

export function scoreDetails(height: number, at = COUNTER_SEAT): CounterFrame {
  return {
    face: at.clone().setY(height * 0.91),
    edges: [...headEdges(at, height), at.clone().setY(1.08)],
    faceAnchor: 0.26,
  };
}

/** Anchor the face and keep the action above the controls on the same camera axis. */
export function fitCounterView(camera: PerspectiveCamera, width: number, height: number, freeBottom: number,
  details: CounterFrame, trayCrop = 0): CounterLens {
  camera.zoom = 1;
  camera.aspect = width / height;
  camera.clearViewOffset();
  camera.updateMatrixWorld();

  const face = details.face.clone().project(camera);
  const projected = new Vector3();
  let left = 1, right = 1, top = 1, bottom = 1;
  for (const point of details.edges) {
    projected.copy(point).project(camera);
    const x = (projected.x - face.x) * width / 2;
    const y = (face.y - projected.y) * height / 2;
    left = Math.max(left, -x);
    right = Math.max(right, x);
    top = Math.max(top, -y);
    bottom = Math.max(bottom, y);
  }

  // On a sideways phone, the header controls sit at opposite edges of the counter shot.
  const sideways = trayCrop > 0 && width > height;
  const header = sideways ? (details.faceAcross ? 15 : 32) : Math.min(57, freeBottom * 0.27);
  const floor = Math.max(header + 2, freeBottom - 12);
  const margin = MathUtils.lerp(18, 10, trayCrop);
  const centeredGroup = margin + (width - 2 * margin) * left / (left + right);
  const preferredX = details.across ? width * details.across : details.faceAcross && width > height && height <= 520 ? width * details.faceAcross
    : MathUtils.lerp(width * (width <= 600 ? 0.59 : 0.48), centeredGroup, trayCrop);
  const preferredY = header + (floor - header) * (details.faceAnchor ?? 0.42);
  const zoom = Math.min(1.85, (width - margin * 2) / (left + right), (floor - header) / (top + bottom));
  const x = MathUtils.clamp(preferredX, margin + left * zoom, Math.max(margin + left * zoom, width - margin - right * zoom));
  const y = MathUtils.clamp(preferredY, header + top * zoom, Math.max(header + top * zoom, floor - bottom * zoom));
  const offsetX = (1 + face.x * zoom) * width / 2 - x;
  const offsetY = (1 - face.y * zoom) * height / 2 - y;
  camera.zoom = zoom;
  camera.setViewOffset(width, height, offsetX, offsetY, width, height);
  return { zoom, offsetX, offsetY };
}
