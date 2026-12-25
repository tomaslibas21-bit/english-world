// Files over a slow line. A request can hang without ever giving an error, so nobody may wait for one for ever; but on a slow line everything comes at once and
// takes minutes, and that is no reason to give up. So what counts is whether anything gets on at all: bytes of whichever file, a piece of whatever is being made (turns.ts). Only time
// in which the page is awake counts.
let heard = 0;
/** Something has arrived, something is made. */
export const arrived = () => { heard++; };
/** Calls `over` once nothing at all has got on for `still` ms. Returns what ends the watch. */
export function standstill(over: () => void, still = 60000): () => void {
  let last = heard, quiet = 0; const t = setInterval(() => { if (heard !== last) { last = heard; quiet = 0; } else if ((quiet += 2500) >= still) { clearInterval(t); over(); } }, 2500);
  return () => clearInterval(t);
}
/** Like `fetch`, but given up when the line has come to a standstill. */
export async function fetchFile(url: string, init?: RequestInit, still?: number): Promise<Response> {
  const stop = new AbortController(), end = standstill(() => stop.abort(), still);
  try {
    const got = await fetch(url, { ...init, signal: stop.signal }); arrived(); if (!got.ok || !got.body) { end(); return got; }
    return new Response(got.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(b, to) { arrived(); to.enqueue(b); }, flush: end })), { status: got.status, headers: got.headers });
  } catch (e) { end(); throw e; }
}
