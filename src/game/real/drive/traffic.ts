// At either end of the street, see somebody ahead even around the bend.
// At the west exit the bus can be going almost due north for a whole bus length.
import type { TrafficCar } from "../../ambient";
import { trafficPose } from "../../world/trafficRoad";

export function bendGap(car: TrafficCar, x: number, z: number) {
  const edge = car.x < 0 ? car.route.west : car.route.east, turn = edge.bend;
  if (!turn || car.x < Math.min(turn.from, turn.to) - 15 || car.x > Math.max(turn.from, turn.to) + 15) return;
  const dx = x - car.x, dz = z - car.mesh.position.z;
  if (Math.abs(dx) > 15 || Math.abs(dz) > 15) return Infinity;
  const h = car.mesh.rotation.y, s = Math.sin(h), c = Math.cos(h);
  if (dx * s + dz * c <= 0) return Infinity;
  const d = Math.hypot(dx, dz) - car.front;
  if (d > 11) return Infinity;
  const lane = trafficPose(car.route, x);
  // A point a metre to the side of a steep lane can be many metres away in z.
  const side = Math.abs((z - lane.z) * Math.sin(lane.heading));
  return side < car.half.z + 0.6 || Math.abs(dx * c - dz * s) < car.half.z + 0.4 ? Math.max(0, d) : Infinity;
}
