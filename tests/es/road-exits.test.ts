import { expect, it, vi } from "vitest";
import { Color, Vector3 } from "three";
import { ROAD_EDGES } from "../../src/content/road";
import { buildTown } from "../../src/game/world/town";
import { approachZ, CREST_DISTANCE, exitAsphalt, frameFor, makeExitGeometry } from "../../src/game/world/roadExit";
import { THROUGH_LANES, trafficPose } from "../../src/game/world/trafficRoad";
import { townCanvasDocument } from "../../tools/town-canvas-stub";

it("keeps the approaches, crests, and traffic bends clear of real town colliders", () => {
  vi.stubGlobal("document", townCanvasDocument());
  try {
    const { colliders, roadSigns } = buildTown();
    const check = (x: number, z: number, radius: number, label: string, admitted: boolean) => {
      const point = new Vector3(x, 0, z);
      colliders.resolve(point, radius, false, admitted, false, admitted);
      expect(Math.hypot(point.x - x, point.z - z), label).toBeLessThan(0.09);
    };
    for (const edge of ROAD_EDGES) {
      const dx = Math.sin(edge.outward), dz = Math.cos(edge.outward);
      expect(roadSigns.has(edge.id)).toBe(true);
      for (let d = -20; d < CREST_DISTANCE; d++) {
        const x = edge.x + d * dx;
        const z = d < 0 && edge.bend ? approachZ(edge, x) : edge.z + d * dz;
        check(x, z, 1.1, `${edge.id} at ${d} m`, d >= -1);
      }
    }
    for (const lane of THROUGH_LANES) {
      for (const edge of [lane.west, lane.east]) {
        const bend = edge.bend;
        if (!bend) continue;
        for (let x = Math.min(bend.from, bend.to); x <= Math.max(bend.from, bend.to); x++) {
          check(x, trafficPose(lane, x).z, 0.95, `${edge.id} traffic lane ${lane.z} at x=${x}`, true);
        }
      }
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each(ROAD_EDGES)("starts the $id strip level, at street width and in the town asphalt colour", (edge) => {
  const { strip, verge } = makeExitGeometry(edge);
  try {
    const positions = strip.getAttribute("position");
    const colors = strip.getAttribute("color");
    const left = new Vector3().fromBufferAttribute(positions, 0).applyMatrix4(frameFor(edge).toTown);
    const right = new Vector3().fromBufferAttribute(positions, 1).applyMatrix4(frameFor(edge).toTown);
    expect(left.y).toBeCloseTo(0);
    expect(right.y).toBeCloseTo(0);
    expect(left.distanceTo(right)).toBeCloseTo(edge.width);
    const asphalt = new Color(exitAsphalt());
    for (const vertex of [0, 1]) {
      expect(colors.getX(vertex)).toBeCloseTo(asphalt.r);
      expect(colors.getY(vertex)).toBeCloseTo(asphalt.g);
      expect(colors.getZ(vertex)).toBeCloseTo(asphalt.b);
    }
  } finally {
    strip.dispose();
    verge.dispose();
  }
});
