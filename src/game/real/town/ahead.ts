// The town's shapes, and those of what grows in it and of the country round it, are made beside the page (worker.ts), begun as soon as somebody is likely to walk there: behind the title page
// (ui/ahead.ts), or at the latest when the look starts. Where there are no workers, or one breaks, they are made on the page itself, only slower. (The title page loads this file: nothing large may come in with it.)
import { arrived } from "../line";
import type { Country } from "../far/shapes";
import type { Green } from "../green/shapes";
import type { Tier } from "../materials";
import type { Town } from "./shapes";

export interface Around { green: Green; far: Country }
interface Made { town: Town; around: Around }
interface Job { progress?: () => void; tier: Tier; w: Worker | null; made: Promise<Made[keyof Made] | null> }
const jobs = new Map<keyof Made, Job>(); let came = false;
function begin(what: keyof Made, tier: Tier): Job {
  const old = jobs.get(what); if (old?.tier === tier) return old; drop(what); const j: Job = { tier, w: null, made: Promise.resolve(null) }; jobs.set(what, j); if (typeof Worker === "undefined") return j;
  j.made = new Promise((ok) => {
    const end = (t: Made[keyof Made] | null) => { j.w?.terminate(); /* (all it needed while it worked goes with it) */ j.w = null; ok(t); }; try { j.w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }); } catch { return ok(null); }
    j.w.onmessage = (e: MessageEvent<Made[keyof Made] | "progress">) => {
      if (e.data === "progress") { arrived(); j.progress?.(); }
      else end(e.data);
    }; j.w.onerror = (e) => { console.warn("the town, beside the page", what, e.message); end(null); }; j.w.postMessage({ what, tier });
  }); return j;
}
const drop = (what: keyof Made) => { const j = jobs.get(what); j?.w?.terminate(); jobs.delete(what); };
/** Begins, if nobody has yet and the look hasn't come for them: both side by side, or one after the other where there are few cores (the page needs one, the shaders another). */
export function townAhead(tier: Tier) { if (came) return; const t = begin("town", tier); if ((navigator.hardwareConcurrency || 4) > 4) begin("around", tier); else void t.made.then(() => { if (!came && jobs.get("town") === t) begin("around", tier); }); }
/** Nobody comes for them after all (the mode without the town was chosen). */
export function forgetTown() { drop("town"); drop("around"); }
/** Whoever asks has them for good (the numbers leave the page once the graphics card has them, so the next time they are made anew), and the title page can't stop the worker any more. Null: there is none, or it says nothing for a minute. */
async function taken<W extends keyof Made>(what: W, tier: Tier): Promise<Made[W] | null> {
  came = true; const j = begin(what, tier); jobs.delete(what);
  // A slow worker still making progress is cheaper than starting again on the page.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const quiet = new Promise<null>((ok) => {
    j.progress = () => { clearTimeout(timer); timer = setTimeout(() => ok(null), 60000); };
    j.progress();
  });
  const t = await Promise.race([j.made, quiet]);
  clearTimeout(timer); j.progress = undefined;
  if (!t) j.w?.terminate(); return t as Made[W] | null;
}
export const townFor = async (tier: Tier): Promise<Town> => (await taken("town", tier)) ?? (await import("./shapes")).townShapes(tier, true);
/** (none: whoever puts them up makes what is needed) */
export const aroundFor = async (tier: Tier): Promise<Around | undefined> => (await taken("around", tier)) ?? undefined;
