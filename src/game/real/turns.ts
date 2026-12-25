// Whose turn it is. What is made while pictures cover everything only pauses so that a tap is heard. But while the first flight is shown, the airport is still
// being made behind it: then all such work together gets a few milliseconds after each picture and waits for the next one. And while the flight's own pictures are
// got ready, unseen, it stands still.
let film = false, held = false, since = 0; const waiting: (() => void)[] = [], SHARE = 4;
/** The flight is on the screen (or isn't any more, or is covered: then everything may go at full speed). */
export const filming = (on: boolean) => { film = on; };
/** Nothing else for a while. */
export const hold = (on: boolean) => { held = on; if (!on) for (const go of waiting.splice(0)) go(); };
/** A pause for whoever is first in line. (A timer takes at least 4 ms once a few follow one another, a whole start has hundreds: so most of them are as short as a message to oneself, and a real rest comes every 40 ms.) */
export const moment = () => new Promise<void>((ok) => { const now = performance.now(); if (now - rested > 40 || typeof MessageChannel === "undefined") { rested = now; setTimeout(ok, 0); return; } if (!line) { line = new MessageChannel(); line.port1.onmessage = () => next.shift()?.(); } next.push(ok); line.port2.postMessage(0); });
let rested = 0, line: MessageChannel | null = null; const next: (() => void)[] = [];
/** Lets the page breathe between two pieces of work: a picture can be drawn, a tap can be heard. */
export const breath = async (): Promise<void> => {
  while (held) await new Promise<void>((ok) => waiting.push(ok)); if (!film) return moment(); if (performance.now() - since < SHARE) return;
  await new Promise<void>((ok) => { const next = () => { if (film) requestAnimationFrame(() => setTimeout(go, 0)); else setTimeout(go, 0); }, go = () => { const now = performance.now(); if (film && now - since < SHARE) return next(); /* (somebody else has had this picture's share) */ since = now; ok(); }; next(); });
};
/** Work that can stop at each `yield`: in one go … */
export function atOnce<T>(w: Generator<void, T>): T { for (;;) { const q = w.next(); if (q.done) return q.value; } }
/** … or bit by bit, so that nobody sees it. */
export async function bits<T>(w: Generator<void, T>): Promise<T> { let from = performance.now(); for (;;) { const q = w.next(); if (q.done) return q.value; if (performance.now() - from > (film ? SHARE : 10)) { await breath(); from = performance.now(); } } }
