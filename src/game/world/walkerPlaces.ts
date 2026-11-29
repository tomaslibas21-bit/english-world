import { caveWays } from "../cave/groundsPlan";
import { NavGrid } from "../nav";
import { TOWN_WEST } from "../townCollision";
import { ROADS, WORLD } from "./layout";
import type { Colliders } from "./util";
import type { Town } from "./town";

/** Destinations shared by ambient walkers. Doors are approached from the street. */
export function townWalkerPlaces(doors: Town["doors"]): [number, number][] {
  const places: [number, number][] = doors.filter((door) => door.loc !== "airport").map(({ outX, outZ }) => [outX, outZ]);
  places.push([22, -20], [40, -46], [16, -36], [-12, -62], [30, -63], [-30, -61],
    [96, -30], [-6, 46], [62, 44], [-42, 44], [118, 2]);
  return places;
}

export function townWalkingNav(colliders: Colliders) {
  const nav = new NavGrid(WORLD.minX - TOWN_WEST, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, colliders);
  // pedestrians prefer sidewalks: roads cost more, crosswalks are cheap
  for (const r of ROADS) {
    const h = r.z1 === r.z2;
    if (h) nav.setCost(r.x1, r.z1 - r.w / 2, r.x2, r.z1 + r.w / 2, 5);
    else nav.setCost(r.x1 - r.w / 2, r.z1, r.x1 + r.w / 2, r.z2, 5);
  }
  const vs = ROADS.filter((r) => r.x1 === r.x2), hs = ROADS.filter((r) => r.z1 === r.z2);
  for (const v of vs) for (const h of hs) {
    nav.setCost(v.x1 - v.w / 2, h.z1 - h.w / 2 - 1.8, v.x1 + v.w / 2, h.z1 - h.w / 2 + 0.2, 1.2);
    nav.setCost(v.x1 - v.w / 2, h.z1 + h.w / 2 - 0.2, v.x1 + v.w / 2, h.z1 + h.w / 2 + 1.8, 1.2);
    nav.setCost(v.x1 - v.w / 2 - 1.8, h.z1 - h.w / 2, v.x1 - v.w / 2 + 0.2, h.z1 + h.w / 2, 1.2);
    nav.setCost(v.x1 + v.w / 2 - 0.2, h.z1 - h.w / 2, v.x1 + v.w / 2 + 1.8, h.z1 + h.w / 2, 1.2);
  }
  for (const cx of [-50, 22, 100]) nav.setCost(cx - 1.5, -13, cx + 1.5, -3, 1.2);
  // (a walk by a tap goes round the sinkhole among the roots, cave/grounds.ts, unless it is where the tap was)
  for (const w of caveWays()) if (w.drop) nav.setCost(w.x - 2, w.z - 2, w.x + 2, w.z + 2, 40);
  return nav;
}
