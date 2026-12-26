import { afterEach, expect, it } from "vitest";
import { LIGHTHOUSE_ISLAND, SHORE_ROCKS, clearIslandCoast } from "../src/game/world/island";

const island = LIGHTHOUSE_ISLAND!, swim = (x: number, z: number, reach: number) => { SHORE_ROCKS.reach = reach; const p = { x, z }; clearIslandCoast(island, p, 0.45); return p; };
afterEach(() => { SHORE_ROCKS.reach = 0; });

it("leaves the island's edge where the game has it, unless a look says otherwise", () => { expect(SHORE_ROCKS.reach).toBe(0); });

it("keeps a swimmer off the larger rocks of the realistic look", () => {
  // the south, the north and the east shore
  for (const [x, z] of [[104, -80.9], [102, -98.4], [119.1, -88]]) {
    const own = swim(x, z, 0), look = swim(x, z, 3);
    expect(Math.hypot(look.x - own.x, look.z - own.z)).toBeCloseTo(3, 1);
  }
});

it("still lets one swim up to the jetty's outer end, where one climbs out, and boats lie at their berth", () => {
  const { jetty, berth } = island;
  for (const [x, z] of [[jetty.x0 + 1, jetty.z1 + 0.45], [jetty.x0 + 3, jetty.z1 + 0.45], [jetty.x0 + 1, jetty.z0 - 0.45], [jetty.x0 - 0.45, (jetty.z0 + jetty.z1) / 2], [berth.x + 2.9, berth.z]]) expect(swim(x, z, 3)).toEqual({ x, z });
});
