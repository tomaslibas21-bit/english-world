import { expect, test } from "vitest";
import { Gait } from "../src/game/movement";
import { Swing } from "../src/game/real/play";

/** Seconds until somebody who faces a wall has turned round and walks away from it. `every`: whether the limit is set with every step, as the picture does. */
const away = (every: boolean) => {
  const g = new Gait(), swing = new Swing(), dt = 1 / 60; g.sync(0, 4.4);
  swing.set(g, dt); // (the last picture in the street, walking straight in at a door)
  for (let t = 0; t < 3; t += dt) { const v = g.step(dt, Math.PI, 4.4); if (every) swing.set(g, dt); if (v.vz < -2) return t; }
  return 3;
};

test("a turn in a room is as quick as one in the street", () => {
  expect(away(true)).toBeLessThan(0.75);
  expect(away(false)).toBeGreaterThan(1.2); // (what it was like while the street's last limit stayed)
});
