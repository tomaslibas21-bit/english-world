// Whoever comes for the first time waits longest for the graphics card: some 320 small programs that the town is drawn with have to be translated for it, ten to
// thirty seconds of a first start, and some 250 more in the first minutes there. So while somebody writes their name on the title page they are made already,
// beside the page (make.ts); the start then asks for the same ones and gets them at once. While somebody types, taps or scrolls, it holds still. It goes on while
// the town is being built, until its first picture is drawn (`settle`); after that one at a time, as long as nobody can see it (`trickle`). A list that is out
// of date only costs time.
import type { Job, Say } from "./make";

let end = () => {}, begun = false, ask: (() => void) | null = null, open = false, seen = false, hits = 0, last = 0, mean = 17;
let hold = () => {}, enough = () => {}, ready: Promise<void> = Promise.resolve();
/** Settles as soon as all is made that the town and the airport are drawn with (or nothing more will be): from then on nothing takes the card long, and the first visit's film isn't held up by what goes on behind it. */
export const needed = () => ready;
/** The town's own pictures need the card now. */
export const settle = () => hold();
/** There will be no town after all (or later). */
export const forget = () => { end(); begun = false; };
/** Every picture of the town, `gap` ms after the one before it: what is left goes on, one now and then; where that can be seen (some browsers draw and translate in the same place), it ends. */
export function trickle(gap: number) {
  if (!ask) return; const now = performance.now(); if (gap < 200) mean += (gap - mean) * 0.05;
  if (open) { if (!seen && gap > Math.max(42, mean * 2.1)) { seen = true; if (++hits > 2) end(); } } else if (now - last > 260 && gap < mean * 1.4) { open = true; seen = false; ask(); }
}
/** Begins (once): the list of the computer's or the phone's look in `at`; `smooth`: the game's own canvas has smoothed edges. */
export function prewarm(at: string, phone: boolean, smooth: boolean) {
  if (begun) return; begun = true; ready = new Promise((ok) => (enough = ok)); const job: Job = { url: new URL(`${at}shaders${phone ? "-s" : ""}.bin`, location.href).href, many: 8, smooth };
  const say: Say = { over: false, quiet: false, one: null }; let w: Worker | null = null, calm = 0; const told = (r: [number, number] | null) => { if (say.over) return; enough(); stop(); hold = () => {}; ask = null; w?.terminate(); w = null; if (r) note(r); }, note = (r: number[]) => { (window as unknown as { __prewarmed?: number[] }).__prewarmed = r; }; /* (for tools/real/shaders.mjs) */
  const another = (made: number, of: number, need: number) => { note([made, of, need]); if (made >= need) enough(); if (say.one !== null) { say.one = 0; open = false; last = performance.now(); } }, here = () => { void import("./make").then((m) => (say.over ? null : m.make(document.createElement("canvas"), job, say, another))).then(told, () => told(null)); }, tell = () => w?.postMessage({ ...say });
  const wait = () => { clearTimeout(calm); calm = window.setTimeout(() => { say.quiet = false; tell(); }, 320); if (!say.quiet) { say.quiet = true; tell(); } }, used = ["keydown", "pointerdown", "input", "touchmove", "scroll", "wheel"] as const, stop = () => { clearTimeout(calm); for (const e of used) document.removeEventListener(e, wait, true); }; for (const e of used) document.addEventListener(e, wait, { capture: true, passive: true });
  try { // (where a worker has no canvas to draw on, the same on the page)
    w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }); w.onmessage = (e: MessageEvent<[number, number] | { made: number; of: number; need: number } | null>) => { const r = e.data; if (r && "made" in r) another(r.made, r.of, r.need); else if (r || say.over) told(r); else { w?.terminate(); w = null; here(); } }; w.onerror = () => { w?.terminate(); w = null; if (!say.over) here(); }; w.postMessage(job);
  } catch { w = null; here(); }
  end = () => { end = () => {}; enough(); hold = () => {}; ask = null; say.over = true; stop(); w?.terminate(); w = null; };
  hold = () => { hold = () => {}; stop(); say.quiet = false; say.one = 0; tell(); hits = 0; open = false; last = performance.now() + 1500; ask = () => { say.one = 1; tell(); }; };
}
