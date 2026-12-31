// The cast's shapes, worked out beside the page: `ahead` starts them as soon as somebody may be needed (one comes near a door, the game begins), `shapesFor` waits
// for one. Where there are no workers, or one breaks, the same is done on the page itself, only slower.
import * as THREE from "three";
import bold from "@fontsource/nunito/files/nunito-latin-800-normal.woff2?url";
import { EDITION } from "../../../edition";
import type { Tier } from "../materials";
import { onceList } from "../thrift";
import { Lists, bends, lightShade, together } from "./coarse";
import { shapesOf, type Shapes } from "./shapes";
import { unpack, type Packed } from "./pass";

interface Hand { w: Worker; busy: number; last: number }
const hands: Hand[] = [], made = new Map<string, Promise<Shapes>>(), waits = new Map<number, { ok: (s: never) => void; no: (e: unknown) => void; h: Hand }>(), line: (() => void)[] = []; let next = 1, broken = typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined", clock = 0;
const base = () => new URL(`${import.meta.env.BASE_URL}real/cast/`, location.href).href;
/** How many at once: they take memory while they work, and the page needs a core of its own. */
const most = (tier: Tier) => Math.max(1, Math.min(tier === "pc" ? 3 : 2, (navigator.hardwareConcurrency || 4) - 2));
function hire(): Hand {
  const w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }), h: Hand = { w, busy: 0, last: performance.now() };
  w.onmessage = (e: MessageEvent<{ n: number; r?: never; e?: string }>) => { const q = waits.get(e.data.n); waits.delete(e.data.n); h.busy = 0; h.last = performance.now(); if (e.data.r) q?.ok(e.data.r); else q?.no(new Error(e.data.e)); line.shift()?.(); };
  w.onerror = (e) => { broken = true; for (const [n, q] of waits) if (q.h === h) { waits.delete(n); q.no(e); } fire(h); while (line.length) line.shift()!(); };
  hands.push(h); clock ||= window.setInterval(() => { for (const q of [...hands]) if (!q.busy && performance.now() - q.last > 25000) fire(q); }, 5000); return h;
}
/** (nobody needed for a while: what they know of the nets and cloths goes with them) */
function fire(h: Hand) { h.w.terminate(); const i = hands.indexOf(h); if (i >= 0) hands.splice(i, 1); if (!hands.length) { clearInterval(clock); clock = 0; } }
async function ask<T>(tier: Tier, what: object): Promise<T | null> {
  while (!broken && !hands.some((h) => !h.busy) && hands.length >= most(tier)) await new Promise<void>((ok) => line.push(ok));
  if (broken) return null; const h = hands.find((q) => !q.busy) ?? hire(), n = (h.busy = next++); return new Promise<T>((ok, no) => { waits.set(n, { ok, no, h }); h.w.postMessage({ n, tier, en: EDITION.id === "en", ...what }); });
}
async function work(tier: Tier, id: string): Promise<Shapes> {
  if (!broken) try { const r = await ask<Packed>(tier, { id, at: base(), font: new URL(bold, location.href).href }); if (r) return unpack(r); } catch (e) { console.warn("cast, beside the page", id, e); }
  return shapesOf(tier, id, base());
}
const key = (tier: Tier, id: string) => `${tier} ${id}`;
/** Somebody may be needed soon. */
export function ahead(tier: Tier, ids: string[]) { for (const id of ids) { const k = key(tier, id); if (made.has(k)) continue; const p = work(tier, id); made.set(k, p); p.catch(() => made.delete(k)); } }
/** Their shapes, for one figure: they are its own from now on. */
export function shapesFor(tier: Tier, id: string): Promise<Shapes> { ahead(tier, [id]); const k = key(tier, id), p = made.get(k)!; made.delete(k); return p; }
/** Those nobody came for (one has walked past the door) don't stay for good. */
export function forget(tier: Tier, ids: string[]) { for (const id of ids) made.delete(key(tier, id)); }
/** For one shape: its coarser lists alone, each no longer than the one before it (null: they could not be made). */
export const thinner = (tier: Tier, g: THREE.BufferGeometry, ...most: number[]): Promise<Uint32Array[] | null> => ask<Uint32Array[]>(tier, { lists: { p: Float32Array.from(g.getAttribute("position").array), x: Uint32Array.from(g.index!.array), most, stiff: bends(g) } }).catch(() => null);
/** Gives these shapes coarser lists of triangles (coarse.ts) for their shade and for further off, when there is time for it. `most`: as in `lists`; `userData.keep` of a shape: see coarse.ts. */
export function lighter(tier: Tier, root: THREE.Object3D, ...most: number[]): Lists {
  const l: THREE.BufferGeometry[] = [], hair = new Set<THREE.BufferGeometry>(); root.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.full || l.includes(m.geometry)) return; l.push(m.geometry); lightShade(m); if (/hair/.test(m.name)) hair.add(m.geometry); }); const L = new Lists(l); for (const g of l) if (g.index && g.index.count >= 900) { const p = Float32Array.from(g.getAttribute("position").array), full = g.index.array as Uint32Array /* (the shape may have let go of it when the answer comes) */, x = Uint32Array.from(full), keep = g.userData.keep as Uint8Array | undefined; delete g.userData.keep; void ask<Uint32Array[]>(tier, { lists: { p, x, most: hair.has(g) ? most.map((e) => e * 3) : most, stiff: hair.has(g) ? undefined : bends(g), keep } }).then((r) => { if (r) { const light = !g.index!.array.length; together(g, [full, ...r]); if (light) onceList(g); /* (whoever had let go of its numbers does so again) */ L.fresh(); } }, () => 0); } return L;
}
