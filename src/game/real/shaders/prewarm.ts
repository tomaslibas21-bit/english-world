// Whoever comes for the first time waits longest for the graphics card: some 350 small programs that the town is drawn with have to be translated for it, ten to
// thirty seconds of a first start. So while somebody writes their name on the title page they are made already, beside the page (make.ts); the start then asks for
// the same ones and gets them at once. While somebody types, taps or scrolls, it holds still. It goes on while the town is being built, until its first picture
// is drawn (`settle`). A list that is out of date only costs time.
import type { Job, Say } from "./make";

let end = () => {}, begun = false;
/** The town's own pictures need the card now. */
export const settle = () => end();
/** There will be no town after all (or later). */
export const forget = () => { end(); begun = false; };
/** Begins (once): the list of the computer's or the phone's look in `at`; `smooth`: the game's own canvas has smoothed edges. */
export function prewarm(at: string, phone: boolean, smooth: boolean) {
  if (begun) return; begun = true; const job: Job = { url: new URL(`${at}shaders${phone ? "-s" : ""}.bin`, location.href).href, many: 8, smooth };
  const say: Say = { over: false, quiet: false }, told = (r: [number, number] | null) => { stop(); w?.terminate(); w = null; if (r) (window as unknown as { __prewarmed?: number[] }).__prewarmed = r; }; /* (for tools/real/shaders.mjs) */ let w: Worker | null = null, calm = 0;
  const here = () => { void import("./make").then((m) => (say.over ? null : m.make(document.createElement("canvas"), job, say))).then(told, () => told(null)); }, tell = () => w?.postMessage({ ...say });
  const wait = () => { clearTimeout(calm); calm = window.setTimeout(() => { say.quiet = false; tell(); }, 320); if (!say.quiet) { say.quiet = true; tell(); } }, used = ["keydown", "pointerdown", "input", "touchmove", "scroll", "wheel"] as const, stop = () => { clearTimeout(calm); for (const e of used) document.removeEventListener(e, wait, true); }; for (const e of used) document.addEventListener(e, wait, { capture: true, passive: true });
  try { // (where a worker has no canvas to draw on, the same on the page)
    w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }); w.onmessage = (e: MessageEvent<[number, number] | null>) => { if (e.data || say.over) told(e.data); else { w?.terminate(); w = null; here(); } }; w.onerror = () => { w?.terminate(); w = null; if (!say.over) here(); }; w.postMessage(job);
  } catch { w = null; here(); }
  end = () => { end = () => {}; say.over = true; stop(); tell(); };
}
