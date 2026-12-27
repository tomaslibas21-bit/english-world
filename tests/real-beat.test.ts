// When the look's next picture is due (src/game/real/pace.ts, `Beat`), and the short break a Mac's graphics chip gets.
import { describe, expect, it, vi } from "vitest";
import type { WebGLRenderer } from "three";
import { Beat, Pace } from "../src/game/real/pace";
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
  it("one taken while something was being made is followed by another after half the time", () => {
    const b = new Beat(); b.rest = 126; b.unsure = true; const all = breaks(run(b, 45)); expect(all.length).toBe(4); for (let i = 1; i < 4; i++) expect(all[i][1] - all[i - 1][1]).toBeLessThan(10700);
  });
  it("a Mac's chip that is held down gets its long break within three seconds, a hitch or two none", () => {
    vi.stubGlobal("navigator", { userAgent: "Macintosh; Intel Mac OS X", hardwareConcurrency: 10 }); vi.stubGlobal("location", { search: "" }); vi.stubGlobal("document", { hidden: false }); vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
    try {
      let slow = false; const gl = { getExtension: () => null, isContextLost: () => false, fenceSync: () => ({}), deleteSync: () => {}, flush: () => {}, TIMEOUT_EXPIRED: 1, clientWaitSync: () => (slow ? 1 : 2), RENDERER: 1, getParameter: () => "ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro)" }, r = { getContext: () => gl, getDrawingBufferSize: (v: { x: number; y: number }) => Object.assign(v, { x: 3456, y: 1840 }) } as unknown as WebGLRenderer;
      for (const making of [false, true]) {
        const b = new Beat(), p = new Pace(r, b), asked: number[] = [], long = b.relieve.bind(b); expect(b.rest).toBeGreaterThan(100); const px = p.px; b.relieve = (t) => { const ok = long(t); if (ok) asked.push(t); return ok; };
        let t = 1000; const go = (seconds: number, ms: (i: number) => number) => { for (let i = 0, end = t + seconds * 1000; t < end; i++) { t += ms(i); p.frame(t, true, false, 3, 1, making); } };
        slow = false; go(6, () => 16.7); go(1.2, (i) => (i % 9 ? 16.7 : 70)); go(4, () => 16.7); expect(asked).toEqual([]); /* (what is new comes and goes) */
        slow = true; const from = t; go(3.2, (i) => (i % 3 ? 16.7 : 33.3)); expect(asked.length).toBe(1); expect(asked[0] - from).toBeLessThan(3000); expect(p.px).toBe(px); /* (and not with fewer points) */
        slow = false; go(40, (i) => (i % 3 ? 16.7 : 33.3)); expect(asked.length).toBe(1); /* (another program keeps the Mac busy: no long break for that) */
      }
    } finally { vi.unstubAllGlobals(); }
  });
  it("is back at sixty a few seconds after another program was busy, and tries more and more seldom while it still is", () => {
    vi.stubGlobal("navigator", { userAgent: "Macintosh; Intel Mac OS X", hardwareConcurrency: 10 }); vi.stubGlobal("location", { search: "" }); vi.stubGlobal("document", { hidden: false }); vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
    try {
      const gl = { getExtension: () => null, isContextLost: () => false, fenceSync: () => ({}), deleteSync: () => {}, flush: () => {}, TIMEOUT_EXPIRED: 1, clientWaitSync: () => 2, RENDERER: 1, getParameter: () => "ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro)" }, r = { getContext: () => gl, getDrawingBufferSize: (v: { x: number; y: number }) => Object.assign(v, { x: 3456, y: 1840 }) } as unknown as WebGLRenderer;
      const b = new Beat(), p = new Pace(r, b), px = p.px; let t = 1000, tries = 0, was = false; const go = (seconds: number, bad: boolean) => { for (let i = 0, end = t + seconds * 1000; t < end; i++) { t += b.half ? 33.4 : bad ? (i % 2 ? 41 : 22) : 16.7; p.frame(t, true, false, 3, 1, false); if (was && !b.half) tries++; was = b.half; } };
      go(10, false); expect(b.half).toBe(false); go(90, true); expect(tries).toBeGreaterThan(1); expect(tries).toBeLessThan(6);
      const c = new Beat(), q = new Pace(r, c); let u = 1000, back = 0; const on = (seconds: number, bad: boolean) => { for (let i = 0, end = u + seconds * 1000; u < end; i++) { u += c.half ? 33.4 : bad ? (i % 2 ? 41 : 22) : 16.7; q.frame(u, true, false, 3, 1, false); if (!c.half && !back && !bad) back = u; } };
      on(5, false); back = 0; for (let k = 0; k < 40 && !c.half; k++) on(1, true); expect(c.half).toBe(true); const from = u; on(60, false); expect(back - from).toBeLessThan(6000); expect(c.half).toBe(false); expect(q.px).toBeLessThanOrEqual(px); /* (and with as many points as before within a minute) */
    } finally { vi.unstubAllGlobals(); }
  });
});
