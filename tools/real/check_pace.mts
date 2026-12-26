// Does the choice of quality (src/game/real/pace.ts) settle, on machines that are slow, quick or in between, and does the beat stay even? npx tsx tools/real/check_pace.mts
import assert from "node:assert/strict";
const store: Record<string, string> = {}; Object.assign(globalThis, { localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } }, location: { search: "" }, document: { hidden: false }, window: { devicePixelRatio: 2 } });
Object.defineProperty(globalThis, "navigator", { value: { deviceMemory: 8, hardwareConcurrency: 8 }, configurable: true });
const P = await import("../../src/game/real/pace");
for (const c of ["ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)", "ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)", "ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)", "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11)", "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU Direct3D11)", "ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)", "SwiftShader"]) console.log(c.slice(0, 60).padEnd(62), P.guess(c, 8, 8).join(" "));
let now = 0; performance.now = () => now; Date.now = () => 1.7e12 + now;
/** A machine: `fixed` ms of the card for every picture and `each` for a million points, `page` ms of the page's own thread; a screen with `hz` pictures a second. Pictures appear at the screen's steps, two may be under way at once. */
const machine = (card: string, fixed: number, each: number, page: number | ((name: string) => number), hz = 120, seen = [3024, 1610]) => {
  const gl = { getExtension: () => null, getParameter: () => card, RENDERER: 1 }, beat = new P.Beat(), pace = new P.Pace({ getContext: () => gl, getDrawingBufferSize: (v: { set(x: number, y: number): unknown }) => v.set(seen[0], seen[1]) } as never, beat); let free = 0, card1 = now, due = 0; const step = 1000 / hz, L = { drawn: 0, late: 0, last: now };
  return { pace, beat, /** `made`: every fifth of a second something is made that holds the page up for so many ms */ run(sec: number, calm = true, load = 1, made = 0) { const end = now + sec * 1000; let next = now + 200; L.drawn = L.late = 0; while (now < end) { now += step; if (made && now > next) { free = Math.max(free, now + made); next = now + 200; } if (now < free) { due ||= now; continue; } /* (the page is still busy) */ if (card1 > now + step) continue; /* (the card is a picture behind: the browser waits) */ if (!beat.due(now)) { due = 0; continue; } const wait = due ? now - due : 0; due = 0; const own = typeof page === "number" ? page : page(pace.name); free = now + own; const all = (seen[0] * seen[1]) / 1e6, k = P.PACE.scale ** 2 * all; card1 = Math.max(card1, now + own * 0.6) + (fixed + each * k) * load; L.drawn++; if (now - L.last > beat.ms * 1.3) L.late++; L.last = now; pace.frame(now, calm, false, own, wait, made > 0); } return `${(L.drawn / sec).toFixed(0).padStart(3)} a second, late ${((100 * L.late) / Math.max(1, L.drawn)).toFixed(0)} %, ${pace.name} ${P.POINTS[pace.px]} million points${beat.half ? ", every second time" : ""}`; } };
};
const show = (t: string, m: ReturnType<typeof machine>, ...parts: [number, boolean?, number?, number?][]) => { console.log(t); for (const [s, c, l, d] of parts) console.log("   ", String(s).padStart(4), "s:", m.run(s, c, l, d)); return m; };
for (const k in store) delete store[k];
const a = show("his laptop (6 ms + 2.4 for a million points)", machine("ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro)", 6, 2.4, 12), [3], [10], [60], [10, true, 1.35], [30], [200]); assert.equal(a.pace.name, "full"); assert.ok(P.POINTS[a.pace.px] >= 1.9 && P.POINTS[a.pace.px] <= 2.3);
for (const k in store) delete store[k];
const h = show("his laptop while a town is being made (the page held up for 45 ms, five times a second)", machine("ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro)", 6, 2.4, 9), [3], [20, true, 1, 45], [30]); assert.equal(h.pace.name, "full"); assert.ok(P.POINTS[h.pace.px] >= 1.9, "it keeps its points");
for (const k in store) delete store[k];
const b = show("a small laptop (9 ms + 7 for a million)", machine("Intel(R) UHD Graphics 620", 7, 6, 9, 60, [1920, 1080]), [3], [20], [120]); assert.ok(b.pace.px >= 6);
for (const k in store) delete store[k];
const c = show("a strong one", machine("NVIDIA GeForce RTX 4080", 1.5, 0.6, 6, 144, [2560, 1440]), [3], [60], [300]); assert.equal(c.pace.name, "full"); assert.equal(P.PACE.scale, 1);
for (const k in store) delete store[k];
const d = show("the page's own thread is the slow part (20 ms at full, 15 at middle)", machine("Apple M1", 3, 1.5, (n) => (n === "full" ? 20 : n === "middle" ? 15.5 : 11), 60), [20], [60]); assert.notEqual(d.pace.name, "full");
for (const k in store) delete store[k];
const e = show("far too slow", machine("Intel HD Graphics 3000", 26, 20, 12, 60, [1366, 768]), [30], [30]); assert.ok(e.beat.half, "half the beat, but evenly");
for (const k in store) delete store[k];
const g = show("a browser that saves the battery and shows thirty, whatever one does", machine("Apple M2 Pro", 5, 2, 8, 30), [30], [200]); assert.ok(g.beat.half && P.POINTS[g.pace.px] > 1.5);
const f = machine("Apple M2 Pro", 6, 2.4, 12); f.run(5); const was = f.pace.px; f.pace.choose("light"); assert.equal(f.pace.name, "light"); f.run(200); assert.equal(f.pace.name, "light", "their own choice stays"); f.pace.choose(null); f.run(3); void was; console.log("all as it should be");
