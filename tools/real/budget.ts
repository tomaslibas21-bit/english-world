// Three builders run side by side during a flight. Each piece costs exactly 1 ms. Check that they share a single turn per picture.
// npx tsx tools/real/budget.ts
import { before, bits, pace } from "../../src/game/real/turns";
let now = 100, done = 0;
const waiting: FrameRequestCallback[] = [], work: number[] = [];
Object.defineProperty(performance, "now", { value: () => now });
globalThis.requestAnimationFrame = (f) => waiting.push(f);
function* build() { for (let i = 0; i < 12; i++) { now++; yield; } done++; }
pace(3);
const jobs = [bits(build()), bits(build()), bits(build())];
work.push(now - 100);
for (let frame = 1; frame <= 50 && done < jobs.length; frame++) {
  now = 100 + 16 * frame; before();
  const start = now;
  for (const f of waiting.splice(0)) f(start);
  await new Promise(ok => setTimeout(ok, 5));
  work.push(now - start);
}
console.log("ms per picture", work, "finished", done);
if (done !== 3 || Math.max(...work) > 3 || work.reduce((a,b) => a+b, 0) !== 36) process.exitCode = 1;
else await Promise.all(jobs);
