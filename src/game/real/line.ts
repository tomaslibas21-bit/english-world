// Files over a slow line. A request can hang without ever giving an error, so nobody may wait for one for ever; but on a slow line everything comes at once and
// takes minutes, and that is no reason to give up. So what counts is whether anything gets on at all: bytes of whichever file, a piece of whatever is being made (turns.ts). Only time
// in which the page is awake counts.
let heard = 0, last = -1e9;
/** Something has arrived, something is made. */
export const arrived = () => { heard++; last = performance.now(); };
/** Things are being fetched or made just now. */
export const working = () => performance.now() - last < 700;
/** Calls `over` once nothing at all has got on for `still` ms. Returns what ends the watch. */
export function standstill(over: () => void, still = 60000): () => void {
  let last = heard, quiet = 0; const t = setInterval(() => { if (heard !== last) { last = heard; quiet = 0; } else if ((quiet += 2500) >= still) { clearInterval(t); over(); } }, 2500);
  return () => clearInterval(t);
}
/** What to wait before the second and the third try: on a telephone a single request is lost now and then, and that must not cost anybody the whole look. */
export const AGAIN = [1500, 4000], rest = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** Like `fetch`, but whole, tried three times, and given up when the line has come to a standstill. */
export async function fetchFile(url: string, init?: RequestInit, still?: number): Promise<Response> {
  for (let i = 0; ; i++) {
    const stop = new AbortController(), end = standstill(() => stop.abort(), still);
    try {
      const got = await fetch(url, { ...init, signal: stop.signal }); arrived(); if (got.status >= 500 && AGAIN[i]) throw new Error(`${url} ${got.status}`); if (!got.ok || !got.body) return got;
      const parts: Uint8Array<ArrayBuffer>[] = [], from = got.body.getReader(); for (;;) { const { done, value } = await from.read(); if (done) break; arrived(); parts.push(value); }
      return new Response(new Blob(parts), { status: got.status });
    } catch (e) { if (!AGAIN[i] || stop.signal.aborted) throw e; } finally { end(); }
    await rest(AGAIN[i]);
  }
}
