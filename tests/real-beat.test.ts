// When the look's next picture is due (src/game/real/pace.ts, `Beat`), and the short break a Mac's graphics chip gets.
import { describe, expect, it } from "vitest";
import { Beat } from "../src/game/real/pace";
import { resting } from "../src/game/real/turns";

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
      const b = new Beat(); b.rest = 126; b.half = half; const at = run(b, 90, hz), all = breaks(at); expect(at[0]).toBeGreaterThan(1120); /* (one to begin with) */ expect(at[0]).toBeLessThan(1180); expect(all.length).toBeGreaterThanOrEqual(4); expect(all.length).toBeLessThanOrEqual(5);
      let from = at[0]; for (const [d, t] of all) { expect(d).toBeGreaterThan(130); expect(d).toBeLessThan(185); expect(t + d - from).toBeLessThan(21500); from = t + d; }
    }
  });
  it("counts from when the chip is through with what it had, and lets nothing else be asked of it", () => {
    const b = new Beat(); b.rest = 126; let busy = 0, now = 0; b.through = () => { const till = now + busy; return () => now >= till; }; const at: number[] = []; let quietly = 0;
    for (let i = 1; i <= 60 * 50; i++) { now = 1000 + (i * 1000) / 60; busy = now > 30000 ? 60 : 0; if (b.due(now)) at.push(now); else if (resting()) quietly++; }
    const all = breaks(at); expect(all.length).toBe(2); expect(all[0][0]).toBeLessThan(155); expect(all[1][0]).toBeGreaterThan(190); expect(all[1][0]).toBeLessThan(225); expect(quietly).toBeGreaterThan(20); expect(resting()).toBe(false);
  });
  it("takes it earlier when nobody moves; a page that was busy for a moment is no break; after a longer absence it begins with one", () => {
    const b = new Beat(); b.rest = 126; const all = breaks(run(b, 40, 60, (s) => s > 15 && s < 16)); expect(all[0][1]).toBeGreaterThan(15900); expect(all[0][1]).toBeLessThan(16200);
    const c = new Beat(); c.rest = 126; const at: number[] = []; for (let i = 1; i <= 60 * 60; i++) { const t = 1000 + (i * 1000) / 60; if (i % 1100 > 1080 || (i > 2400 && i < 2500)) continue; /* (busy for a third of a second; then nobody looked for more than one) */ if (c.due(t)) at.push(t); }
    const own = breaks(at).filter(([, t]) => { const i = Math.round(((t - 1000) * 60) / 1000); return i % 1100 < 1075; }); expect(own.length).toBe(2); expect(own[1][0]).toBeGreaterThan(1750);
  });
  it("a long one sets a chip free that is held down, seldom", () => {
    const b = new Beat(); expect(b.relieve(5000)).toBe(false); /* (another machine) */ b.rest = 126; const at: number[] = []; let asked = 0; for (let i = 1; i <= 60 * 60; i++) { const t = 1000 + (i * 1000) / 60; if (i % 300 === 0 && b.relieve(t)) asked++; if (b.due(t)) at.push(t); }
    expect(asked).toBe(2); expect(breaks(at).filter(([d]) => d > 640 && d < 720).length).toBe(2);
  });
});
