import { Vector3, type PerspectiveCamera } from "three";
import type { PhotoSpot, PhotoThingId } from "../../content/townQuests";
import { EDITION } from "../../edition";
import type { PhotoFrame } from "./finder";

type Point = [number, number, number];
type Size = { x: number; z: number; bottom: number; top: number };
export type PhotoComposition = { partial: boolean; paths: string[]; outlineOnly?: boolean };

// Extents around the photo anchors, following the town's authored models.
export const SUBJECT_BOUNDS: Partial<Record<PhotoThingId, Size>> = {
  kiosco: { x: 4.75, z: 4.75, bottom: -3.6, top: 4.3 },
  colectivo: { x: 2.6, z: 1.2, bottom: -1.35, top: 1 },
  palapa: { x: 2.4, z: 2.4, bottom: -2.5, top: 1.1 },
  lancha: { x: 2.8, z: 2.8, bottom: -0.6, top: 0.9 },
  palm: { x: 2, z: 2, bottom: -3.8, top: 2 },
  temple: { x: 6.7, z: 7, bottom: -9, top: 0.65 },
  mailbox: { x: 0.4, z: 0.35, bottom: -1.15, top: 0.59 },
  lighthouse: { x: 3, z: 3, bottom: -10, top: 11 },
  food_truck: { x: 1.7, z: 3.3, bottom: -1.9, top: 1.7 },
  fountain: { x: 4, z: 4, bottom: -1.65, top: 2 },
  boat: { x: 2, z: 4, bottom: -1.2, top: 4 },
  bus_stop: { x: 2, z: 1, bottom: -1.7, top: 1.1 },
  gazebo: { x: 3.6, z: 3.6, bottom: -2.4, top: 2.6 },
  umbrella: { x: 1.6, z: 1.6, bottom: -2.2, top: 0.7 },
  maple: { x: 2.4, z: 2.4, bottom: -3.2, top: 2.4 },
};

export function box(size: Size, x = 0, z = 0): Point[] {
  return [-size.x, size.x].flatMap((dx) =>
    [size.bottom, size.top].flatMap((y) => [-size.z, size.z].map((dz): Point => [x + dx, y, z + dz])));
}

function bandstandParts(size: Size, { roofY, radius, foot, footRadius, offset }: {
  roofY: number; radius: number; foot: number; footRadius: number; offset: number;
}): Point[][] {
  const roof: Point[] = [[0, size.top, 0]];
  const base: Point[] = [];
  const parts: Point[][] = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + offset, x = Math.cos(a), z = Math.sin(a);
    roof.push([x * size.x, roofY, z * size.z]);
    base.push([x * footRadius, size.bottom, z * footRadius], [x * footRadius, foot, z * footRadius]);
    parts.push(box({ x: 0.14, z: 0.14, bottom: foot, top: roofY }, x * radius, z * radius));
  }
  return [roof, ...parts, base];
}
export const GAZEBO_PARTS = bandstandParts(SUBJECT_BOUNDS.gazebo!, { roofY: 0.8, radius: 2.7, foot: -2, footRadius: 3, offset: 0 });
export const KIOSCO_PARTS = bandstandParts(SUBJECT_BOUNDS.kiosco!, { roofY: 1.1, radius: 3.75, foot: -2.6, footRadius: 4.45, offset: Math.PI / 8 });

function mailboxParts(): Point[][] {
  // The post-office mailbox's rounded body and two legs, relative to its 1.15 m photo anchor.
  const body: Point[] = [];
  for (const z of [-0.35, 0.35]) {
    body.push([-0.4, -0.91, z], [0.4, -0.91, z]);
    for (let i = 0; i <= 12; i++) {
      const a = i * Math.PI / 12;
      body.push([Math.cos(a) * 0.4, 0.19 + Math.sin(a) * 0.4, z]);
    }
  }
  return [body, ...[-0.29, 0.29].map((x) => box({ x: 0.065, z: 0.34, bottom: -1.15, top: -0.88 }, x))];
}
export const MAILBOX_PARTS = EDITION.id === "es" ? [
  box({ x: 0.31, z: 0.25, bottom: -0.40, top: 0.35 }),
  box({ x: 0.30, z: 0.24, bottom: 0.35, top: 0.49 }),
  box({ x: 0.10, z: 0.10, bottom: -1.15, top: -0.40 }),
] : mailboxParts();

/** Preserve the player's aim while moving a fitting mailbox clear of the phone crop's edges. */
export function fitPhoneMailbox(
  camera: PerspectiveCamera, frame: PhotoFrame, spot: PhotoSpot, width: number, height: number,
) {
  camera.updateMatrixWorld();
  const point = new Vector3();
  let top = Infinity, bottom = -Infinity;
  for (const [x, y, z] of MAILBOX_PARTS.flat()) {
    point.set(spot.x + x, spot.y + y, spot.z + z).project(camera);
    if (point.z <= -1 || point.z >= 1) return;
    const v = (1 - point.y) / 2;
    top = Math.min(top, v);
    bottom = Math.max(bottom, v);
  }
  const margin = frame.height * 0.04;
  if (bottom - top > frame.height - margin * 2) return;
  const shift = Math.max(bottom - (frame.y + frame.height - margin), Math.min(0, top - (frame.y + margin)));
  if (Math.abs(shift * height) < 0.5) return;
  const view = camera.view;
  if (view?.enabled) {
    camera.setViewOffset(view.fullWidth, view.fullHeight, view.offsetX, view.offsetY + shift * view.height, view.width, view.height);
  } else camera.setViewOffset(width, height, 0, shift * height, width, height);
}

type ScreenPoint = { x: number; y: number };
function turn(a: ScreenPoint, b: ScreenPoint, c: ScreenPoint) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/** The silhouette of each projected part, without internal mesh diagonals. */
function hull(points: ScreenPoint[]) {
  const sorted = points.sort((a, b) => a.x - b.x || a.y - b.y);
  const lower: ScreenPoint[] = [], upper: ScreenPoint[] = [];
  for (const point of sorted) {
    while (lower.length > 1 && turn(lower.at(-2)!, lower.at(-1)!, point) <= 0) lower.pop();
    lower.push(point);
  }
  for (const point of sorted.toReversed()) {
    while (upper.length > 1 && turn(upper.at(-2)!, upper.at(-1)!, point) <= 0) upper.pop();
    upper.push(point);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export function photoComposition(
  camera: PerspectiveCamera, frame: PhotoFrame, spot: PhotoSpot, wasPartial = false,
): PhotoComposition | null {
  const size = SUBJECT_BOUNDS[spot.id];
  if (!size) return null;
  camera.updateMatrixWorld();
  const point = new Vector3();
  const project = ([x, y, z]: Point): ScreenPoint[] => {
    point.set(spot.x + x, spot.y + y, spot.z + z).applyMatrix4(camera.matrixWorldInverse);
    if (point.z >= -camera.near) return [];
    point.applyMatrix4(camera.projectionMatrix);
    return [{ x: ((point.x + 1) / 2 - frame.x) / frame.width,
      y: ((1 - point.y) / 2 - frame.y) / frame.height }];
  };
  const bounds = box(size).flatMap(project);
  const margin = wasPartial ? -0.02 : 0.03;
  const outlineOnly = spot.id === "mailbox";
  const partial = !outlineOnly && (bounds.length < 8 || bounds.some(({ x, y }) =>
    x < -margin || x > 1 + margin || y < -margin || y > 1 + margin));
  if (!partial && !outlineOnly) return { partial: false, paths: [] };
  const parts = outlineOnly ? MAILBOX_PARTS : spot.id === "gazebo" ? GAZEBO_PARTS : spot.id === "kiosco" ? KIOSCO_PARTS : [box(size)];
  const paths = parts.map((part) => hull(part.flatMap(project))).filter((part) => part.length >= 3)
    .map((part) => part.map(({ x, y }, i) => `${i ? "L" : "M"}${(x * 100).toFixed(2)},${(y * 100).toFixed(2)}`).join(" ") + " Z");
  return { partial, paths, outlineOnly };
}
