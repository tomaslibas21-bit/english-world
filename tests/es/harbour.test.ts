import { describe, expect, it } from "vitest";
import { harbour } from "../../src/game/real/sea/harbour";
import type { TownBoat } from "../../src/game/world/boatRide";
import { RIDES } from "../../src/game/world/rides";
import { makeLanchas } from "../../src/game/world/town";

// (the realistic look makes the bay's boats behind the title page, before the game is there: real/about.ts)
describe("the bay's boats made ahead", () => {
  it("are the game's, in its order and colours", () => {
    const town = makeLanchas().map((o) => o.userData.rideBoat as TownBoat);
    expect(harbour()).toEqual([...RIDES.boats.map(({ id }) => ({ id })), ...town.map(({ id, tint }) => ({ id, townBoat: { tint } }))]);
    expect(town.length).toBeGreaterThan(0);
  });
});
