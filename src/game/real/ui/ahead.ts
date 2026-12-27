// While somebody fills in the title page's form, what the town needs first comes down already, quietly: the game's code, then the town's own files,
// the people in the street, the airport. So the wait after "Start" is shorter by as long as they took to write their name. Only for the 3D town, only once they have begun to use the page
// (or have been here before), never where the browser says it should save data. Whatever isn't there at "Start" comes then, as before.
// The town's shapes are made beside the page meanwhile (town/ahead.ts), from the moment the title page stands still: they cost seconds, but nothing to download except their code.
// And as soon as the game's code is there, the town is put up behind the page, on the canvas the game will be played on, then Don Rigo and the learner (early.ts).
import { useStore } from "../../../state/store";
import { fetchFile } from "../line";
import { forgetTown, townAhead } from "../town/ahead";

const idle = (f: () => void) => (typeof window.requestIdleCallback === "function" ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 400));
export function ahead(at: string, coarse: boolean): () => void {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return () => {}; let begun = false, over = false; const st = () => useStore.getState(), s = coarse ? "-s" : "";
  /* (who they will be: what is chosen in the form, or was the last time) */ const who = () => { const P = [...document.querySelectorAll('[aria-labelledby="ts-gender"] [role="radio"]')], g = P.length ? ["m", "f"][P.findIndex((b) => b.getAttribute("aria-checked") === "true")] : st().progress.profile?.gender; return g ? (g === "f" ? "woman" : "man") : null; };
  let look: typeof import("../cinematic") | null = null; const early = () => { if (!over && st().settings.play === "town") look?.early(st().settings.quality === "high", who()); }, chosen = () => { if (look) setTimeout(early, 0); }; document.addEventListener("click", chosen);
  /** What takes longest on a first visit: the graphics card's own code for all the programs (0.4 MB to fetch, then some twenty seconds beside the page). */
  let listed = false; const list = () => { if (listed || over || st().settings.play !== "town") return; listed = true; void import("../shaders/prewarm").then((m) => { if (st().settings.play === "town") m.prewarm(at, coarse, coarse && st().settings.quality === "high"); }, () => {}); };
  const begin = () => {
    if (begun || over || st().settings.play !== "town") return; begun = true; stop(); list();
    idle(() => { void Promise.all([import("../../Game"), import("../cinematic")]).then(([, m]) => { look = m; early(); idle(files); }, () => {}); }); // (a failure is met again, and told, when one starts)
  };
  /** Once the town stands (it fetches its own): the people in the street; once those are through, too, the airport with everybody in it, who are begun beside the page. Three at a time, behind everything else the browser has to do. Whoever starts earlier gets the airport while they fly there. */
  const files = async () => {
    const get = (left: string[]) => { const one = async () => { for (let f = left.shift(); f && !over && st().settings.play === "town"; f = left.shift()) await fetchFile(at + f, { priority: "low" } as RequestInit).then((r) => r.arrayBuffer()).catch(() => 0); }; return Promise.all([one(), one(), one()]); };
    await look!.stands(); await get(["folk-far.bin", "folk.bin", `folk-skin${s}.webp`, `folk-marks${s}.webp`, `life${s}.bin`]); await look!.whole(); await get([`rooms/airport${s}.webp`, "rooms/airport-f.webp", `rooms/airport-front${s}.webp`, "cast/cast.bin", `cast/skin${s}.webp`]); if (!over && st().settings.play === "town") look!.expectTalkers(coarse ? "phone" : "pc", "airport");
  };
  const used = ["pointerdown", "keydown"] as const, stop = () => { for (const e of used) document.removeEventListener(e, begin); }; for (const e of used) document.addEventListener(e, begin); if (st().progress.profile) setTimeout(begin, 1500);
  const build = () => { if (!over && st().settings.play === "town") townAhead(coarse ? "phone" : "pc"); }, off = useStore.subscribe((q, p) => { if (q.settings.play === p.settings.play) return; begin(); if (q.settings.play === "town") { idle(build); early(); } else { look?.letGo(); forgetTown(); begun = false; if (listed) { listed = false; void import("../shaders/prewarm").then((m) => m.forget(), () => {}); } } }); idle(build); if (!coarse) idle(list); /* (a computer has the power for it, and does it while one is still reading) */
  return () => { over = true; stop(); off(); document.removeEventListener("click", chosen); if (st().settings.play !== "town") look?.letGo(); if (listed && st().settings.play !== "town") void import("../shaders/prewarm").then((m) => m.forget(), () => {}); };
}
