// A worker taking ninety seconds, and a worker that stopped. Only the latter should make the page start over.
// node --import tsx tools/real/slow-town.mjs
import { mock } from "node:test";
import assert from "node:assert/strict";
import { aroundFor } from "../../src/game/real/town/ahead.ts";
let worker;
globalThis.Worker = class {
  constructor() { worker = this; }
  postMessage() {}
  terminate() { this.stopped = true; }
};
mock.timers.enable({ apis: ["setTimeout"] });
const advance = async ms => { mock.timers.tick(ms); await new Promise(ok => setImmediate(ok)); };
try {
  const slow = aroundFor("pc");
  await advance(45000);
  worker.onmessage({ data: "progress" });
  await advance(45000);
  assert.ok(!worker.stopped);
  const shapes = { green: {}, far: {} };
  worker.onmessage({ data: shapes });
  assert.equal(await slow, shapes);
  assert.ok(worker.stopped);
  const stuck = aroundFor("phone");
  await advance(30000);
  worker.onmessage({ data: "progress" });
  await advance(59999);
  assert.ok(!worker.stopped);
  await advance(1);
  assert.equal(await stuck, undefined);
  assert.ok(worker.stopped);
  console.log("Kept 90 s of work, stopped after 60 s of silence");
} finally { mock.timers.reset(); }
