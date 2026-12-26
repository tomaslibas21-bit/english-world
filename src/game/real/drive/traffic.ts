// At either end of the street, see somebody ahead even around the bend.
// At the west exit the bus can be going almost due north for a whole bus length.
import type { TrafficCar } from "../../ambient";
import { trafficPose } from "../../world/trafficRoad";

// The western approach winds between the trees by the pharmacy. At the other
// end of town only the 9.4 m bus needs extra room as its tail swings out.
export function streetPose(car: Pick<TrafficCar, "kind" | "route">, x: number) {
  const lane = car.route, west = x < 0, bus = car.kind === "bus";
  if (west ? !lane.west.bend?.radius || x <= -115 || x >= -85 : !bus || x <= 110 || x >= 149) return trafficPose(lane, x);
  const ramp = (t: number) => t >= 1 ? 1 : t <= 0 ? 0 : t * t * (3 - 2 * t);
  const at = (u: number) => {
    const shift = !west ? 1.05 * ramp((u - 110) / 14) * ramp((149 - u) / 14)
      : bus ? 1.2 * ramp((u + 108) / 7) * ramp((-85 - u) / 9)
      : (lane.dir < 0 ? -1.62 : 0.42) * ramp((u + 115) / 9) * ramp((-90 - u) / 8);
    return trafficPose({ ...lane, z: lane.z + shift }, u);
  };
  const p = at(x);
  p.heading = Math.atan2(lane.dir * 0.3, lane.dir * (at(x + 0.15).z - at(x - 0.15).z));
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
