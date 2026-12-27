// Whose turn it is. What is made while pictures cover everything only pauses so that a tap is heard. But while the first flight is shown, the airport is still
// being made behind it, and while somebody fills in the title page the town is: then all such work together gets a few milliseconds after each picture and waits for
// the next one. And while the flight's own pictures are got ready, unseen, or while somebody types, it stands still.
import { arrived } from "./line";

/** The same limit as Game.runFrame, including the first picture after a suspended tab. */
export const frameSeconds = (ms: number) => Math.min(0.05, Math.max(0, ms / 1000));
let share: number | null = null, held = false, since = 0, served = -1; const waiting: (() => void)[] = [];
/** So many milliseconds of such work after each picture, because something is on the screen that must not stutter; null: nothing is, everything may go at full speed. */
export const pace = (ms: number | null) => { if (share === null && ms !== null) since = performance.now(); share = ms; };
export const paced = () => share !== null;
/** The flight is on the screen (or isn't any more, or is covered); told with every picture. All such work together gets 3 ms at sixty a second; a machine that draws fewer gets more for each (up to 12), or it would never be through before the landing. */
export const filming = (on: boolean) => { flying = on; const now = performance.now(); every = on && share !== null ? every + (Math.min(100, now - seen) - every) * 0.1 : 16; seen = now; pace(on ? Math.min(12, Math.max(3, (every - 4) / 4)) : null); };
let seen = 0, every = 16, flying = false;
/** What has just been asked of the card takes the card long, not the page (it makes its own code for a new program when that first draws: some milliseconds, up to a third of a second, and nothing is shown meanwhile). Where pictures are being shown, the work after it waits for another one: thirty such things sent off within 3 ms of the page's time held up a single picture by 180 ms. (A machine that draws fewer pictures gets more of them for each, fifty a second or so, or it would never be through before the landing.) */
export const heavy = () => { if (!flying && performance.now() - drawn >= 250) return; if (++asked >= Math.max(1, Math.round((flying ? every : gap) / 20))) { asked = 0; full = true; } };
let full = false, asked = 0, gap = 16; const picture = () => new Promise<void>((ok) => { const go = () => { clearTimeout(late); ok(); }, late = setTimeout(go, 100); requestAnimationFrame(() => setTimeout(go, 0)); });
/** Nothing else for a while. */
export const hold = (on: boolean) => { held = on; if (!on) for (const go of waiting.splice(0)) go(); };
export const holding = () => held;
/** The graphics chip has its short break (pace.ts, `Beat`): nothing at all is asked of it meanwhile, or it doesn't count as one. (It ends by itself, should nobody say so: a tab that is left in the middle of it.) */
export const quiet = (on: boolean) => { clearTimeout(ends); if (on) ends = setTimeout(() => quiet(false), 1500); if (rests === on) return; rests = on; if (!on) for (const go of idle.splice(0)) go(); };
export const resting = () => rests;
let rests = false, ends: ReturnType<typeof setTimeout> | undefined; const idle: (() => void)[] = [], free = async () => { while (held || rests) await new Promise<void>((ok) => (held ? waiting : idle).push(ok)); };
/** A pause for whoever is first in line. (A timer takes at least 4 ms once a few follow one another, a whole start has hundreds: so most of them are as short as a message to oneself, and a real rest comes every 40 ms.) */
export const moment = () => new Promise<void>((ok) => { const now = performance.now(); if (now - rested > 40 || typeof MessageChannel === "undefined") { rested = now; setTimeout(ok, 0); return; } if (!line) { line = new MessageChannel(); line.port1.onmessage = () => next.shift()?.(); } next.push(ok); line.port2.postMessage(0); });
let rested = 0, line: MessageChannel | null = null; const next: (() => void)[] = [];
/** Lets the page breathe between two pieces of work: a picture can be drawn, a tap can be heard. */
export const breath = async (): Promise<void> => {
  if (held || rests) await free(); if (share === null) return moment(); if (performance.now() - since < share) return;
  // Every waiter for one picture gets the same timestamp. A slow first job must
  // not let the next timer start a whole new slice in that very same picture.
  await new Promise<void>((ok) => {
    const next = () => { if (share !== null) requestAnimationFrame((t) => setTimeout(() => go(t), 0)); else setTimeout(ok, 0); };
    const go = (t: number) => {
      if (share !== null) {
        if (t <= served) { if (performance.now() - since >= share) return next(); }
        else { served = t; since = performance.now(); }
      }
      ok();
    };
    next();
  });
  if (held || rests) await free();
};
/** Work that can stop at each `yield`: in one go … */
export function atOnce<T>(w: Generator<void, T>): T { for (;;) { const q = w.next(); full = false; if (q.done) return q.value; } }
/** Nobody wants any more what is being made. */
export class Unwanted extends Error {}
/** … or bit by bit, so that nobody sees it. (`off`: is it still wanted?) */
export async function bits<T>(w: Generator<void, T>, off?: () => boolean): Promise<T> {
  let from = performance.now();
  // While the learner moves about, let a picture interrupt building a room at
  // the door every 3 ms. Under cover the old, longer pieces are fine.
  const slice = from - drawn < 250 ? 3 : 10;
  for (;;) {
    if (off?.()) { w.return(undefined as T); throw new Unwanted(); }
    const now = performance.now();
    if (held || rests || (share === null ? now - from >= slice : now - since >= share)) {
      await breath(); arrived(); from = performance.now();
      if (off?.()) { w.return(undefined as T); throw new Unwanted(); }
    }
    const q = w.next(); if (full) { full = false; if (!q.done) { await picture(); from = performance.now(); } } if (q.done) return q.value;
  }
}
/** Work on the canvas that is on the screen: some of it right before each picture, which then covers it (`before`, called by whoever draws). Where no picture comes for a while, it goes on without. */
const turns: { w: Generator<void, void>; off?: () => boolean; ok: () => void; no: (e: unknown) => void }[] = []; let drawn = -Infinity; const some = () => { if (!turns.length || held) return; const from = performance.now(); do { const q = turns[0]; try { if (q.off?.()) { q.w.return(); throw new Unwanted(); } if (q.w.next().done) { turns.shift(); q.ok(); } } catch (e) { turns.shift(); q.no(e); } } while (turns.length && performance.now() - from < (share ?? 8)); since = served = from; /* (that was this picture's share: everything else waits for the next) */ };
export const before = () => { const now = performance.now(); if (now - drawn < 250) gap += (now - drawn - gap) * 0.1; drawn = now; some(); };
export const pictures = (w: Generator<void, void>, off?: () => boolean) => new Promise<void>((ok, no) => { const q = { w, off, ok, no }, watch = () => { if (!turns.includes(q)) return; const alone = performance.now() - drawn > 250; if (alone) some(); if (turns.includes(q)) setTimeout(watch, alone && !held ? 0 : 60); }; turns.push(q); watch(); });
/** Something of the start is done: a mark on the page's own clock, so that a measurement can say where the time went (tools/real/flight.mjs). */
export const mark = (what: string) => { performance.mark?.(`look: ${what}`); };
