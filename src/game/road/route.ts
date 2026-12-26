import * as THREE from "three";
import { colourMerge } from "../world/util";
import { point, ROAD_HALF } from "./track";

export const ROAD_CHECKPOINTS = [50, 100] as const;
export const FINISH_COAST = 1.2;

export function roadLandmarkDistance(position: number, clearAfter: number, speed: number, secondsToCheckpoint?: number) {
  const ahead = secondsToCheckpoint === undefined ? 32 : Math.max(23, secondsToCheckpoint * speed);
  return Math.max(position + ahead, clearAfter + 21);
}

export class RoadLandmark {
  readonly mesh: THREE.Mesh;
  passed = false;

  constructor(readonly distance: number, readonly kind: "checkpoint" | "finish", material: THREE.Material) {
    const parts: [THREE.BufferGeometry, string][] = [];
    const box = (w: number, h: number, d: number, x: number, y: number, paint: string, tilt = 0) =>
      parts.push([new THREE.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, 0), paint]);
    const edge = ROAD_HALF + 0.47, top = 5.7, finish = kind === "finish";
    const frame = finish ? "#373943" : "#edd5a6";
    for (const side of [-1, 1]) {
      box(0.21, top, 0.28, side * edge, top / 2, frame);
      box(0.47, 0.66, 0.55, side * edge, 0.33, "#7b574b");
      if (!finish) {
        const tilt = side * 0.23;
        box(1.34, 0.14, 0.22, side * (edge - 0.63), top - 0.12, frame, tilt);
        box(0.11, 0.93, 0.13, side * (edge - 0.65), top + 0.43, frame);
        box(0.66, 0.35, 0.09, side * (edge - 0.30), top + 0.67, side < 0 ? "#d86d48" : "#48a898", tilt);
      }
    }
    box(2 * edge, 0.16, 0.28, 0, top, frame);
    if (finish) {
      const columns = 24, square = 2 * edge / columns;
      for (let col = 0; col < columns; col++) for (let row = 0; row < 2; row++) {
        box(square, square, 0.29, (col + 0.5) * square - edge, top + row * square,
          (col + row) % 2 === 0 ? "#fff1d4" : "#282a33");
      }
    }
    this.mesh = new THREE.Mesh(colourMerge(parts), material);
    this.mesh.name = `road-${kind}`;
    point(distance, 0, 0, this.mesh.position);
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}
