import { expect, it } from "vitest";
import { Vector3 } from "three";
import { NavGrid } from "@/game/nav";
import { WORLD, ROADS } from "@/game/world/layout";
import { buildTownFixture } from "./town-fixture";

it("reaches the lighthouse shooting spot around Puerto Colibrí's real obstacles", () => {
  const { town, restore } = buildTownFixture();
  try {
    const nav = new NavGrid(WORLD.minX, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, town.colliders);
    for (const r of ROADS) {
      if (r.z1 === r.z2) nav.setCost(r.x1, r.z1 - r.w / 2, r.x2, r.z1 + r.w / 2, 5);
      else nav.setCost(r.x1 - r.w / 2, r.z1, r.x1 + r.w / 2, r.z2, 5);
    }
    const spot = town.photoSpots.find(({ id }) => id === "lighthouse")!;
    const p = new Vector3(spot.x - 10, 0, 4);
    const target = [spot.x - 12, spot.z + 21];
    const path = nav.path(p.x, p.z, target[0], target[1], true)!;
    expect(path).not.toBeNull();
    const end = path.at(-1)!;
    expect(Math.hypot(end[0] - target[0], end[1] - target[1])).toBeLessThan(1);
    let elapsed = 0;
    for (const [index, [x, z]] of path.entries()) {
      for (let i = 0; Math.hypot(x - p.x, z - p.z) >= .35 && i < 6000; i++) {
        const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
        const remaining = path.slice(index + 1).reduce((left, [bx, bz], i) => {
          const [ax, az] = path[index + i];
          return left + Math.hypot(bx - ax, bz - az);
        }, d);
        const speed = remaining > 12 ? 7.4 : 4.4;
        p.x += dx / d * speed / 60;
        p.z += dz / d * speed / 60;
        town.colliders.resolve(p, .38, true);
        elapsed += 1/60;
      }
      expect(Math.hypot(x - p.x, z - p.z), JSON.stringify({ x, z, at: p.toArray() })).toBeLessThan(.35);
    }
    expect(elapsed).toBeGreaterThan(16); // The old reviewer stopped pumping frames at 16 seconds.
    expect(elapsed).toBeLessThan(60);
    expect(Math.hypot(p.x - spot.x, p.z - spot.z)).toBeLessThan(28);
  } finally { restore(); }
}, 30_000);
