// Getting out: try the next door if the landing is occupied, or will be by the time the learner gets there.
import type { TrafficCar } from "../../ambient";
import { trafficPose } from "../../world/trafficRoad";
import type { Feet } from "../feet";
import { WIDE, STEP } from "../play";
import { SIZES } from "../taxi";
import { groundY } from "../town/ground";

export function canStepOut(feet: Feet, traffic: readonly TrafficCar[], x: number, z: number, seconds: number): boolean {
  if (feet.here(x, z)) {
    const g = feet.ground!, f = g.floor!(x, z);
    if (f === null || Math.abs(f - groundY(x, z)) > STEP || g.room!(x, z, f, STEP) < WIDE) return false;
  }
  for (const p of feet.people()) if (Math.hypot(p.x - x, p.z - z) < p.r + WIDE + 0.1) return false;
  for (const p of feet.cars()) {
    const b = SIZES[p.model], dx = x - p.x, dz = z - p.z, c = Math.cos(p.rot), s = Math.sin(p.rot);
    if (b && Math.abs(dx * c - dz * s) < b.A + WIDE && Math.abs(dx * s + dz * c) < b.B + WIDE) return false;
  }
  // The driver still counts as seated during the hop. Allow for acceleration (3 m/s²)
  // until they land, then braking (9 m/s²). Follow the lane around bends.
  for (const car of traffic) {
    if (car.hidden > 0) continue;
    const d = (x - car.x) * car.dir, end = car.half.x + WIDE, speed = Math.min(car.max, car.speed + 3 * seconds);
    if (d < -end || d > end + speed * seconds + speed * speed / 18) continue;
    const lane = trafficPose(car.route, x);
    if (Math.abs((z - lane.z) * Math.sin(lane.heading)) < car.half.z + WIDE + 0.15) return false;
  }
  return true;
}
