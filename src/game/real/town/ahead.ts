// The town's shapes are made beside the page (worker.ts), begun as soon as somebody is likely to walk there: behind the title page (ui/ahead.ts), or at the latest when the look starts. Where there
// are no workers, or one breaks, they are made on the page itself, only slower. (The title page loads this file: nothing large may come in with it.)
import type { Tier } from "../materials";
import type { Town } from "./shapes";

let made: Promise<Town | null> | null = null, whose: Tier | null = null, worker: Worker | null = null, came = false;
/** Begins, if nobody has yet and the look hasn't come for them. */
export function townAhead(tier: Tier) { if (!came) begin(tier); }
function begin(tier: Tier) {
  if (made && whose === tier) return; forgetTown(); whose = tier;
  made = new Promise((ok) => {
    if (typeof Worker === "undefined") return ok(null); let w: Worker; const end = (t: Town | null) => { w.terminate(); /* (all it needed while it worked goes with it) */ if (worker === w) worker = null; ok(t); };
    try { w = worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }); } catch { return ok(null); }
    w.onmessage = (e: MessageEvent<Town>) => end(e.data); w.onerror = (e) => { console.warn("the town, beside the page", e.message); end(null); }; w.postMessage(tier);
  });
}
/** Nobody comes for it after all (the mode without the town was chosen). */
export function forgetTown() { worker?.terminate(); worker = null; made = null; }
/** The shapes: whoever asks has them for good (the numbers leave the page once the graphics card has them, so the next time they are made anew). */
export async function townFor(tier: Tier): Promise<Town> {
  came = true; begin(tier); const p = made!, w = worker; made = worker = null; /* (from here on it is the look's: the title page can't stop it any more) */
  const t = await Promise.race([p, new Promise<null>((ok) => setTimeout(() => ok(null), 60000))]); /* (a browser that stops a worker without a word) */
  if (t) return t; w?.terminate(); return (await import("./shapes")).townShapes(tier, true);
}
