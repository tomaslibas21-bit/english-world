// Does the choice of quality (src/game/real/pace.ts) settle, on machines that are slow, quick or in between? npx tsx tools/real/check_pace.mts
import assert from "node:assert/strict";
const store: Record<string,string> = {}; Object.assign(globalThis, { localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } }, location: { search: "" }, document: { hidden: false }, window: { devicePixelRatio: 1 } });
Object.defineProperty(globalThis, "navigator", { value: { deviceMemory: 8, hardwareConcurrency: 8 }, configurable: true });
const P = await import("../../src/game/real/pace");
for (const c of ["ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)", "ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)", "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A8) Direct3D11", "ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11", "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504)", "ANGLE (NVIDIA, NVIDIA GeForce GTX 1650", "ANGLE (Intel, Intel(R) HD Graphics 5500", "ANGLE (Intel Inc., ANGLE Metal Renderer: Intel(R) Iris(TM) Plus Graphics 640", "ANGLE (AMD, AMD Radeon RX 580", "Intel(R) HD Graphics", "Mesa Intel(R) UHD Graphics 620 (KBL GT2)", "ANGLE (AMD, AMD Radeon 780M Graphics", "AMD Radeon(TM) R5 Graphics", "Apple GPU", ""]) console.log(P.STEPS[P.guess(c, 8, 8)].name.padEnd(8), c.slice(0, 70));
let now = 0, last = -1; performance.now = () => now;
const gl = { getExtension: () => null, getParameter: () => "Intel(R) Iris(R) Xe", RENDERER: 1 }, S = new P.Pace({ getContext: () => gl } as never);
const run = (fps: (at: number) => number, sec: number, calm = true) => { const end = now + sec * 1000; while (now < end) { now += 1000 / fps(S.at); S.frame(now, calm); if (S.at !== last) { last = S.at; console.log(`${(now / 1000).toFixed(0)} s: ${P.PACE.name} ${S.at} ratio ${S.ratio}`); } } };
console.log("a slow machine (full 25, middle 35, light 50)"); run((a) => [70, 65, 50, 35, 25][a], 200);
console.log("becomes quick: 60 at light, 50 at middle"); run((a) => [60, 60, 60, 50, 30][a], 400);
console.log("60 at middle, 30 at full"); run((a) => [60, 60, 60, 60, 30][a], 900); console.log(store);
console.log("in a talk nothing"); run(() => 20, 60, false); console.log(S.at);

// Interrupted samples must not add up to a change. At 20 and 62.5 fps each sample has whole frames.
const reset = () => { for (const k in store) delete store[k]; return new P.Pace({ getContext: () => gl } as never); };
const tick = (s: typeof S, ms: number, frames: number, calm = true) => { while (frames--) s.frame(now += ms, calm); };
const expect = (s: typeof S, at: number, why: string) => {
  if (s.at !== at) { console.error(why, "wanted", at, "got", s.at); process.exitCode = 1; }
};
const a = reset();
tick(a, 50, 165); // 4 full slow seconds after settling
Object.assign(document, { hidden: true });
tick(a, 50, 20);
Object.assign(document, { hidden: false });
tick(a, 50, 25);
expect(a, 3, "a hidden tab breaks the slow run");
const b = reset();
tick(b, 50, 190);
expect(b, 2, "sustained load lowers the step");
tick(b, 16, 950); // 11 fast seconds
tick(b, 50, 200, false);
tick(b, 16, 205);
expect(b, 2, "a talk breaks the fast run");
tick(b, 16, 720);
expect(b, 3, "sustained recovery raises it again");
const c = reset();
tick(c, 50, 163);
tick(c, 16, 400);
expect(c, 3, "a short interruption on a fast machine");
c.choose("full");
tick(c, 50, 600);
expect(c, 4, "manual choice survives a slow interval");

// A background tab splits two short spells of load. Switching back to Automatic starts a new trial.
S.choose("middle"); S.choose(null); run(() => 30, 8.3);
Object.assign(document, { hidden: true }); run(() => 30, 3); Object.assign(document, { hidden: false });
run(() => 30, 1.5); assert.equal(S.at, 3, "a hidden tab breaks the run of slow pictures");
S.choose("middle"); S.choose(null); run(() => 60, 67); assert.equal(S.at, 4);
S.choose("middle"); S.choose(null); run(() => 30, 10); assert.equal(S.at, 2);
run(() => 60, 40); assert.equal(S.at, 3, "the old trial of full must not prevent a return to middle");
