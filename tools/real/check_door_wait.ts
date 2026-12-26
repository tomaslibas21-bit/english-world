// A learner on a very slow phone must still get the game's own room after twenty seconds.
// npx tsx tools/real/check_door_wait.ts
import assert from "node:assert/strict";
import { Pause } from "../../src/game/real/ui/pause";

const pause = new Pause({} as HTMLElement, "");
let now = 0, removed = 0;
Object.assign(globalThis, { performance: { now: () => now }, window: { setTimeout: (f: () => void) => f() }, requestAnimationFrame: () => {} });
Object.assign(pause, { show: () => ({ classList: { remove() {} }, remove: () => removed++ }) });
for (const step of [1000, 20]) {
  for (let t = 0; t <= 30000; t += step) {
    pause.turn();
    assert.equal(pause.wait("dans-house"), t < 20000);
    now += step;
  }
  pause.turn();
  assert.ok(pause.wait("bank"));
  pause.turn(); // a picture without waiting
  now += 30000;
  pause.turn();
  assert.ok(pause.wait("bank"));
}
assert.equal(removed, 2);
console.log("Door wait ok at 1 and 50 frames a second");
