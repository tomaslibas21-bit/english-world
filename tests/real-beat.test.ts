// When the look's next picture is due (src/game/real/pace.ts, `Beat`), and what a computer does that can't keep up (`Pace`).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WebGLRenderer } from "three";
import { Beat, PACE, POINTS, Pace } from "../src/game/real/pace";

/** Goes through `seconds` of a screen with `hz` pictures a second: when each of ours came. */
function run(b: Beat, seconds: number, hz = 60): number[] {
  const at: number[] = []; for (let i = 1; i <= seconds * hz; i++) { const t = 1000 + (i * 1000) / hz; if (b.due(t)) at.push(t); } return at;
}
const gaps = (at: number[]) => at.slice(1).map((t, i) => t - at[i]);

describe("the beat of the look's pictures", () => {
  it("is sixty a second, also on a screen that shows twice as many, and never leaves one out", () => {
    for (const hz of [60, 120]) { const at = run(new Beat(), 90, hz); expect(at.length).toBeGreaterThan(90 * 60 - 12); expect(Math.max(...gaps(at).slice(12))).toBeLessThan(18); }
  });
  it("slower, but evenly: forty where the screen shows a hundred and twenty, else thirty", () => {
    const every = (slow: 1 | 2, hz: number) => { const b = new Beat(); run(b, 1, hz); b.slow = slow; const g = gaps(run(b, 20, hz)).slice(12); expect(Math.max(...g) - Math.min(...g)).toBeLessThan(0.1); return Math.round(1000 / g[0]); };
    expect(every(1, 120)).toBe(40); expect(every(2, 120)).toBe(30); expect(every(1, 60)).toBe(30); expect(every(2, 60)).toBe(30);
  });
  it("learns that it is on another screen now", () => {
    const b = new Beat(); run(b, 2, 120); expect(b.gap).toBeCloseTo(8.3, 1); run(b, 8, 60); expect(b.gap).toBeCloseTo(16.7, 1); run(b, 2, 144); expect(b.gap).toBeCloseTo(6.9, 1);
  });
});

describe("a computer that can't keep up", () => {
  let store: string | null = null;
  beforeEach(() => { store = null; vi.stubGlobal("navigator", { userAgent: "Macintosh; Intel Mac OS X", hardwareConcurrency: 10 }); vi.stubGlobal("location", { search: "" }); vi.stubGlobal("document", { hidden: false }); vi.stubGlobal("window", { devicePixelRatio: 2 }); vi.stubGlobal("localStorage", { getItem: () => store, setItem: (_: string, v: string) => { store = v; } }); });
  afterEach(() => vi.unstubAllGlobals());
  const card = (name: string, css = [1728, 920]) => { const gl = { getExtension: () => null, RENDERER: 1, getParameter: () => name }; return { getContext: () => gl, getSize: (v: { x: number; y: number }) => Object.assign(v, { x: css[0], y: css[1] }), getDrawingBufferSize: (v: { x: number; y: number }) => Object.assign(v, { x: 2806, y: 1496 }) } as unknown as WebGLRenderer; };
  /** `cost`: how long the card needs for a picture just now (ms) */
  const machine = (hz = 60, cost: (p: Pace) => number) => {
    const b = new Beat(), p = new Pace(card("ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro)"), b), m = { b, p, t: 1000, late: 0, n: 0, cost, go(seconds: number) { const step = 1000 / hz, end = m.t + seconds * 1000; m.late = m.n = 0; let ready = m.t, last = m.t; while (m.t < end) { m.t += step; if (m.t < ready || !b.due(m.t)) continue; m.n++; if (m.t - last > b.ms * 1.3) m.late++; last = m.t; ready = m.t + Math.max(0, m.cost(p) - b.ms * 0.1); p.frame(m.t, true, false, 3, 1, false); } return m; } }; return m;
  };
  const points = (p: Pace) => POINTS[p.px];

  it("draws thirty a second, evenly, with a clear picture, within a few seconds, instead of an ever coarser one", () => {
    const m = machine(60, () => 24); m.go(8); expect(m.b.slow).toBe(2); m.go(40); expect(m.late / m.n).toBeLessThan(0.02); expect(points(m.p)).toBeGreaterThanOrEqual(2.3); expect(m.p.name).not.toBe("light");
  });
  it("forty on a screen that shows a hundred and twenty, if it can", () => {
    const m = machine(120, () => 5); m.go(2); m.cost = () => 20; m.go(12); expect(m.b.slow).toBe(1); m.go(30); expect(m.late / m.n).toBeLessThan(0.02); expect(1000 / m.b.ms).toBeCloseTo(40, 0);
  });
  it("only gives up points and fineness when even thirty are too many", () => {
    const m = machine(60, (p) => 16 + 11 * points(p)); m.go(60); expect(m.b.slow).toBe(2); expect(points(m.p)).toBeLessThan(2.3); m.go(20); expect(m.late / m.n).toBeLessThan(0.1);
  });
  it("keeps sixty where that goes, with at least as many points as are worth it", () => {
    const m = machine(60, (p) => 4 + 4 * points(p)); m.go(120); expect(m.b.slow).toBe(0); expect(points(m.p)).toBeGreaterThanOrEqual(1.55); m.go(20); expect(m.late / m.n).toBeLessThan(0.05);
  });
  it("tries sixty again after a minute, and more and more seldom while it is still too much", () => {
    const m = machine(60, () => 24), at: number[] = []; let was: number = 0; for (let s = 0; s < 1500; s++) { m.go(1); if (was === 2 && m.b.slow === 0) at.push(s); was = m.b.slow; } expect(at.length).toBeGreaterThanOrEqual(2); expect(at.length).toBeLessThanOrEqual(4); expect(at[0]).toBeGreaterThan(55); expect(at[1] - at[0]).toBeGreaterThan(170);
    m.cost = () => 9; let back = 0; for (let s = 0; s < 1900 && !back; s++) { m.go(1); if (m.b.slow === 0) back = s; } expect(back).toBeGreaterThan(0); m.go(300); expect(m.b.slow).toBe(0);
  });
  it("begins the next time at the beat it came to", () => {
    machine(60, () => 24).go(20); const m = machine(60, () => 24); expect(m.b.slow).toBe(2); m.go(20); expect(m.late / m.n).toBeLessThan(0.02);
  });
  it("a hitch or two are no reason", () => {
    const m = machine(60, () => 9); m.go(10); for (let k = 0; k < 8; k++) { m.cost = () => 90; m.go(0.1); m.cost = () => 9; m.go(5); } expect(m.b.slow).toBe(0); expect(points(m.p)).toBeGreaterThanOrEqual(1.55);
  });
  it("the page itself has no more points than such a card can join well", () => {
    const p = new Pace(card("ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro)", [2383, 1271]), new Beat()); vi.stubGlobal("window", { devicePixelRatio: 1.45 }); expect((p.ratio * 2383 * p.ratio * 1271) / 1e6).toBeCloseTo(4.2, 1);
    const q = new Pace(card("NVIDIA GeForce RTX 4080", [1920, 1080]), new Beat()); vi.stubGlobal("window", { devicePixelRatio: 1 }); expect(q.ratio).toBe(1); expect(PACE.scale).toBeGreaterThan(0);
  });
});
