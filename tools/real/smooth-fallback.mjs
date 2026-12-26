// The same town in one go and in the page fallback. Check each transferred byte and whether the page could still answer a timer.
// VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/smooth-fallback.mjs
import assert from "node:assert/strict";
import { townShapes, memory } from "../../src/game/real/town/shapes.ts";
import { townFor } from "../../src/game/real/town/ahead.ts";
try {
  assert.equal(typeof Worker, "undefined");
  let ticks = 0, last = performance.now(), worst = 0;
  const tick = () => { const t = performance.now(); worst = Math.max(worst,t-last); last = t; ticks++; };
  const timer = setInterval(tick, 1);
  const a = performance.now(), whole = townShapes("pc",true), b = performance.now();
  assert.equal(ticks,0);
  last = b;
  const page = await townFor("pc");
  clearInterval(timer); assert.ok(ticks > 1); tick();
  console.log("one go ms",Math.round(b-a),"timers",ticks-1,"longest gap ms",Math.round(worst));
  const A = memory(whole), B = memory(page);
  assert.equal(A.length,B.length);
  for (let i = 0; i < A.length; i++) assert.ok(Buffer.from(A[i]).equals(Buffer.from(B[i])), "buffer " + i);
  assert.deepEqual(whole.stat,page.stat);
  assert.deepEqual(whole.sight,page.sight);
  assert.deepEqual(whole.lumps.map(o => o.name),page.lumps.map(o => o.name));
  console.log(whole.lumps.length,"meshes,",A.length,"identical buffers");
  process.exit(0); // turns' MessageChannel stays open for more work
} catch (e) { console.error(String(e).slice(0,400)); process.exit(1); }
