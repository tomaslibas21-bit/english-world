// The photo walk follows Maple Harbor's own streets. Moving boats keep their live positions.
import type { PhotoSpot } from "@/content/townQuests";
import { box, GAZEBO_PARTS, MAILBOX_PARTS, SUBJECT_BOUNDS } from "@/game/photowalk/subjects";
import { trees } from "./maple/planting";
export { Finder, type Aim } from "@/game/real/finder";

export function photoThings(spots: PhotoSpot[]) {
  const old = spots.slice(), outline = MAILBOX_PARTS.slice();
  // Only replace subjects the game actually offers.
  const at = (id: PhotoSpot["id"], y: number, places: number[][]) => {
    if (!old.some(s => s.id === id)) return;
    for (let i = spots.length - 1; i >= 0; i--) if (spots[i].id === id) spots.splice(i, 1);
    for (const [x, z] of places) spots.push({ id, x, y, z });
  };
  // town/props.ts, maple/s1-truck.ts, maple/s4-station.ts and town/square.ts
  at("mailbox", 0.79, [[22, -0.75]]);
  at("food_truck", 1.55, [[33.5, -17.118]]);
  at("hydrant", 0.6, [[-76.6, -2.3], [-7.2, -2.3], [44, -14.2], [61.6, -14.14], [-78, 43], [62.6, 43.2]]);
  at("bus_stop", 1.7, [[-10, 44.75]]);
  at("gazebo", 3.6, [[30, -30]]);
  // The pharmacy door (maple/main.ts), beside the café and by the rental shop.
  at("pumpkin", 0.28, [[-80.87, -0.44], [-65.47, 11.109], [91.084, -0.307]]);
  at("umbrella", 2.2, [[-90, -69], [-80, -69.2], [-64, -68.9], [-55, -69.1], [-6, -69], [3, -69.2], [31, -69], [42, -69.2], [52, -68.9], [76, -69], [90, -69.2], [100, -69]]);
  at("maple", 3.4, trees.filter(t => t[2] === "maple" && t[4] !== "green").map(([x, z]) => [x, z]));

  // The rounded blue box and its feet, rotated with the MAIL plate (maple/street.ts).
  const a = -Math.PI * 0.93, c = Math.cos(a), s = Math.sin(a);
  const rotate = ([x, y, z]: [number, number, number]): [number, number, number] => [x * c + z * s, y - 0.638, z * c - x * s];
  const body = [-0.29, 0.29].flatMap(x => [
    rotate([x, 0.224, -0.277]), rotate([x, 0.224, 0.277]),
    ...Array.from({ length: 13 }, (_, i) => rotate([x, 0.874 + 0.278 * Math.sin(i * Math.PI / 12), 0.278 * Math.cos(i * Math.PI / 12)])),
  ]);
  MAILBOX_PARTS.splice(0, MAILBOX_PARTS.length, body, ...[-0.237, 0.237].flatMap(x =>
    [-0.189, 0.189].map(z => box({ x: 0.031, z: 0.033, bottom: 0, top: 0.23 }, x, z).map(rotate))));
  // The truck is parked across the square. The octagon is taller than the old gazebo.
  const truck = SUBJECT_BOUNDS.food_truck, gazebo = SUBJECT_BOUNDS.gazebo, parts = GAZEBO_PARTS.slice();
  SUBJECT_BOUNDS.food_truck = { x: 2.4, z: 1.6, bottom: -1.4, top: 1.6 };
  SUBJECT_BOUNDS.gazebo = { x: 4.65, z: 4.65, bottom: -3.45, top: 4.5 };
  const ring = (r: number, y: number) => Array.from({ length: 8 }, (_, i): [number, number, number] => {
    const a = (i + 0.5) * Math.PI / 4;
    return [r * Math.cos(a), y - 3.6, r * Math.sin(a)];
  });
  GAZEBO_PARTS.splice(0, GAZEBO_PARTS.length, [...ring(4.42, 0.15), ...ring(4.42, 1.15)],
    [...ring(4.98, 4.36), ...ring(1.3, 6.61)], [...ring(1.84, 7.23), ...ring(0.12, 8.08)]);
  return () => {
    spots.splice(0, spots.length, ...old); MAILBOX_PARTS.splice(0, MAILBOX_PARTS.length, ...outline);
    GAZEBO_PARTS.splice(0, GAZEBO_PARTS.length, ...parts);
    SUBJECT_BOUNDS.food_truck = truck; SUBJECT_BOUNDS.gazebo = gazebo;
  };
}
