import { expect, it, vi } from "vitest";
import { Color, Vector3 } from "three";
import { ROAD_EDGES, ROAD_EDITION } from "../src/content/road";
import { groundPalette } from "../src/game/world/styled";
import { buildTown } from "../src/game/world/town";
import { approachZ, ASPHALT_END, CREST_DISTANCE, EXIT_DASH_GAP, EXIT_DASH_LENGTH, exitAsphalt, frameFor, makeExitGeometry, markTownSurface, SECONDARY_SHOULDER, TOWN_SURFACE_BLEND } from "../src/game/world/roadExit";
import { THROUGH_LANES, trafficPose } from "../src/game/world/trafficRoad";
import { townCanvasDocument } from "../tools/town-canvas-stub";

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
    // The parked plane used to leave the centre clear but block the outer lane.
    const oak = ROAD_EDGES.find(({ id }) => id === "oak-east")!;
    for (let x = 165; x <= oak.x; x++) check(x, oak.z + 2.25, 1.1, "Oak Avenue by the airport", false);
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
    if (edge !== ROAD_EDITION.edge) {
      verge.computeBoundingBox();
      expect(verge.boundingBox!.max.x).toBeCloseTo(SECONDARY_SHOULDER);
      expect(verge.boundingBox!.min.x).toBeCloseTo(-SECONDARY_SHOULDER);
    }
    const weights = markTownSurface(strip, edge).getAttribute("townSurfaceWeight");
    expect(weights.getX(0)).toBe(1);
    expect(weights.getX(1)).toBe(1);
    const paint = new Color(groundPalette().centerLine);
    let firstDash = Infinity, lastDashPoint = -Infinity;
    for (let i = 0; i < positions.count; i++) {
      const s = -positions.getZ(i);
      if (s >= TOWN_SURFACE_BLEND.end) expect(weights.getX(i)).toBe(0);
      // Yellow paint starts after the first half-gap, at the same width and length as the town's dashes.
      if (Math.abs(positions.getX(i)) < 0.1 && s < ASPHALT_END + 4
          && Math.abs(colors.getX(i) - paint.r) < 0.00001) {
        firstDash = Math.min(firstDash, s);
        lastDashPoint = Math.max(lastDashPoint, s);
      }
    }
    expect(firstDash).toBeCloseTo(ASPHALT_END + EXIT_DASH_GAP / 2);
    expect(lastDashPoint - firstDash).toBeCloseTo(EXIT_DASH_LENGTH);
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
