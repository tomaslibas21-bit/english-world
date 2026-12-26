// When the look's next picture is due (src/game/real/pace.ts, `Beat`), and the short break a Mac's graphics chip gets.
import { describe, expect, it } from "vitest";
import { Beat } from "../src/game/real/pace";

/** Goes through `seconds` of a screen with `hz` pictures a second: when each of ours came. */
function run(b: Beat, seconds: number, hz = 60, still: (s: number) => boolean = () => false): number[] {
  const at: number[] = []; for (let i = 1; i <= seconds * hz; i++) { const t = 1000 + (i * 1000) / hz; b.still = still(t / 1000 - 1); if (b.due(t)) at.push(t); } return at;
}
const breaks = (at: number[]) => at.slice(1).map((t, i) => [t - at[i], at[i]] as const).filter(([d]) => d > 60);

describe("the beat of the look's pictures", () => {
  it("is sixty a second, also on a screen that shows twice as many", () => {
    for (const hz of [60, 120]) { const at = run(new Beat(), 30, hz); expect(at.length).toBeGreaterThan(30 * 60 - 12); expect(breaks(at)).toEqual([]); }
  });
  it("leaves a Mac's graphics chip a break of more than a tenth of a second before 23 seconds are over", () => {
    for (const hz of [60, 120]) for (const half of [false, true]) {
      const b = new Beat(); b.rest = 140; b.half = half; const at = run(b, 90, hz), all = breaks(at); expect(all.length).toBeGreaterThanOrEqual(4); expect(all.length).toBeLessThanOrEqual(5);
      let from = at[0]; for (const [d, t] of all) { expect(d).toBeGreaterThan(136); expect(d).toBeLessThan(168); expect(t + d - from).toBeLessThan(21500); from = t + d; }
    }
  });
  it("takes it earlier when nobody moves, and not at all where there was one anyway", () => {
    const b = new Beat(); b.rest = 140; const all = breaks(run(b, 40, 60, (s) => s > 15 && s < 16)); expect(all[0][1]).toBeGreaterThan(15900); expect(all[0][1]).toBeLessThan(16200);
    const c = new Beat(); c.rest = 140; const at: number[] = []; for (let i = 1; i <= 60 * 60; i++) { const t = 1000 + (i * 1000) / 60; if (i % 1100 > 1090) continue; /* (the page was busy for a sixth of a second) */ if (c.due(t)) at.push(t); }
    for (const [, t] of breaks(at)) expect(Math.round(((t - 1000) * 60) / 1000) % 1100).toBeGreaterThan(1085);
  });
});
