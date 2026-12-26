// The open rental bay should show the cans on the back shelves even with house hiding on.
// Run npx tsx tools/real/check_garage.ts
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { behind, standing } from "../../src/game/real/squares";
import { bodies } from "../../src/game/real/town/plan";

standing(bodies());
for (const eye of [new Vector3(79.4, 1.65, -2), new Vector3(80.5, 1.65, -0.4)]) {
  for (const y of [1.065, 1.575]) for (let i = 0; i < 8; i++) {
    const x = 79 - i * .213;
    assert(!behind(eye, [x - .082, y, 2.765, x + .082, y + .272, 2.895]), `Hidden can at ${x}, ${y}`);
  }
  assert(behind(eye, [79, 1, 4, 79.2, 1.5, 4.2]), "The closed part should still hide things");
}
