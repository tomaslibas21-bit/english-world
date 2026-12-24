// The cast's shapes, worked out beside the page: `ahead` starts them as soon as somebody may be needed (one comes near a door, the game begins), `shapesFor` waits
// for one. Where there are no workers, or one breaks, the same is done on the page itself, only slower.
import * as THREE from "three";
import bold from "@fontsource/nunito/files/nunito-latin-800-normal.woff2?url";
import type { Tier } from "../materials";
import { shapesOf, type Shapes } from "./shapes";
import { unpack, type Packed } from "./pass";

interface Hand { w: Worker; busy: number; last: number }
const hands: Hand[] = [], made = new Map<string, Promise<Shapes>>(), waits = new Map<number, { ok: (s: Packed) => void; no: (e: unknown) => void; h: Hand }>(), line: (() => void)[] = []; let next = 1, broken = typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined", clock = 0;
const base = () => new URL(`${import.meta.env.BASE_URL}real/cast/`, location.href).href;
/** How many at once: they take memory while they work, and the page needs a core of its own. */
const most = (tier: Tier) => Math.max(1, Math.min(tier === "pc" ? 3 : 2, (navigator.hardwareConcurrency || 4) - 2));
function hire(): Hand {
  const w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }), h: Hand = { w, busy: 0, last: performance.now() };
  w.onmessage = (e: MessageEvent<{ n: number; r?: Packed; e?: string }>) => { const q = waits.get(e.data.n); waits.delete(e.data.n); h.busy = 0; h.last = performance.now(); if (e.data.r) q?.ok(e.data.r); else q?.no(new Error(e.data.e)); line.shift()?.(); };
  w.onerror = (e) => { broken = true; for (const [n, q] of waits) if (q.h === h) { waits.delete(n); q.no(e); } fire(h); while (line.length) line.shift()!(); };
  hands.push(h); clock ||= window.setInterval(() => { for (const q of [...hands]) if (!q.busy && performance.now() - q.last > 25000) fire(q); }, 5000); return h;
}
/** (nobody needed for a while: what they know of the nets and cloths goes with them) */
function fire(h: Hand) { h.w.terminate(); const i = hands.indexOf(h); if (i >= 0) hands.splice(i, 1); if (!hands.length) { clearInterval(clock); clock = 0; } }
async function work(tier: Tier, id: string): Promise<Shapes> {
  if (!broken) try {
    while (!broken && !hands.some((h) => !h.busy) && hands.length >= most(tier)) await new Promise<void>((ok) => line.push(ok));
    if (!broken) { const h = hands.find((q) => !q.busy) ?? hire(), n = (h.busy = next++); return unpack(await new Promise<Packed>((ok, no) => { waits.set(n, { ok, no, h }); h.w.postMessage({ n, tier, id, at: base(), font: new URL(bold, location.href).href }); })); }
  } catch (e) { console.warn("cast, beside the page", id, e); }
  return shapesOf(tier, id, base());
}
const key = (tier: Tier, id: string) => `${tier} ${id}`;
/** Somebody may be needed soon. */
export function ahead(tier: Tier, ids: string[]) { for (const id of ids) { const k = key(tier, id); if (made.has(k)) continue; const p = work(tier, id); made.set(k, p); p.catch(() => made.delete(k)); } }
/** Their shapes, for one figure: they are its own from now on. */
export function shapesFor(tier: Tier, id: string): Promise<Shapes> { ahead(tier, [id]); const k = key(tier, id), p = made.get(k)!; made.delete(k); return p; }
/** Those nobody came for (one has walked past the door) don't stay for good. */
export function forget(tier: Tier, ids: string[]) { for (const id of ids) made.delete(key(tier, id)); }
void THREE;
