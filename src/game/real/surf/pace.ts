// The surfers are made while one walks along the beach (their hair above all: seconds of work). So that the walk stays smooth, the work takes
// only a small share of each picture; when the lesson is waiting for them, nearly all of it.
export const pace = { hurry: false };
let since = 0;
/** Asked often: goes on at once until its share of a picture is used up, then waits for the next picture. */
export const breath = (): Promise<void> | null => {
  if (performance.now() - since < (pace.hurry ? 24 : 3)) return null;
  return new Promise<void>((ok) => {
    const next = () => { if (typeof document === "undefined" || document.hidden || typeof requestAnimationFrame === "undefined") setTimeout(go, 0); else requestAnimationFrame(() => setTimeout(go, 0)); };
    const go = () => { const now = performance.now(); if (!pace.hurry && now - since < 6) return next(); /* (somebody else has had this picture's share) */ since = now; ok(); }; next();
  });
};
/** Work that can stop at each `yield`, with its small share of each picture. */
export const steps = async <T>(w: Generator<void, T>): Promise<T> => { for (;;) { const b = breath(); if (b) await b; const q = w.next(); if (q.done) return q.value; } };
