// At either end of the street, see somebody ahead even around the bend.
// At the west exit the bus can be going almost due north for a whole bus length.
import type { TrafficCar } from "../../ambient";
import { trafficPose } from "../../world/trafficRoad";

// A 9.4 m bus swings its ends into the opposite lane on the tight right turns.
// Start moving towards the kerb on the approach and straighten at the other end.
export function streetPose(car: Pick<TrafficCar, "kind" | "route">, x: number) {
  const lane = car.route;
  const west = x < 0;
  if (car.kind !== "bus" || lane.dir < 0 || (west ? !lane.west.bend?.radius || x <= -114 || x >= -85 : x <= 110 || x >= 149)) {
    return trafficPose(lane, x);
  }
  const ramp = (t: number) => t >= 1 ? 1 : t <= 0 ? 0 : t * t * (3 - 2 * t);
  const at = (u: number) => {
    const shift = west ? 1.2 * ramp((u + 114) / 13) * ramp((-85 - u) / 9)
      : 1.05 * ramp((u - 110) / 14) * ramp((149 - u) / 14);
    return trafficPose({ ...lane, z: lane.z + shift }, u);
  };
  const p = at(x);
  p.heading = Math.atan2(0.3, at(x + 0.15).z - at(x - 0.15).z);
  return p;
}

export function bendGap(car: TrafficCar, x: number, z: number) {
  const edge = car.x < 0 ? car.route.west : car.route.east, turn = edge.bend;
  if (!turn || car.x < Math.min(turn.from, turn.to) - 15 || car.x > Math.max(turn.from, turn.to) + 15) return;
  const dx = x - car.x, dz = z - car.mesh.position.z;
  if (Math.abs(dx) > 15 || Math.abs(dz) > 15) return Infinity;
  const h = car.mesh.rotation.y, s = Math.sin(h), c = Math.cos(h);
  if (dx * s + dz * c <= 0) return Infinity;
  const d = Math.hypot(dx, dz) - car.front;
  if (d > 11) return Infinity;
  const lane = streetPose(car, x);
  // A point a metre to the side of a steep lane can be many metres away in z.
  const side = Math.abs((z - lane.z) * Math.sin(lane.heading));
  return side < car.half.z + 0.6 || Math.abs(dx * c - dz * s) < car.half.z + 0.4 ? Math.max(0, d) : Infinity;
}
