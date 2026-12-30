// Runs beside the page: works out the shapes of one of the cast (shapes.ts) and hands them over.
import type { Tier } from "../materials";
import { pack } from "./pass";
import { coarser } from "./coarse";
import { maple } from "./people";
import { shapesOf } from "./shapes";

const self2 = self as unknown as { document?: unknown; fonts?: FontFaceSet; postMessage(m: unknown, t?: Transferable[]): void; onmessage: ((e: MessageEvent<{ n: number; tier: Tier; /** for Maple Harbor */ en?: boolean; id: string; at: string; font: string; lists?: { p: Float32Array; x: Uint32Array; most: number[]; stiff?: Float32Array; keep?: Uint8Array } }>) => void) | null };
// (name tags and prints are drawn on a sheet: here on one that is on no page)
self2.document = { createElement: () => new OffscreenCanvas(1, 1) };
let font: Promise<unknown> | null = null;
const letters = (url: string) => (font ??= (async () => { const f = new FontFace("Nunito", `url(${url})`, { weight: "800" }); self2.fonts?.add(await f.load()); })().catch(() => 0)), still = () => Promise.resolve();
self2.onmessage = async ({ data: { n, tier, en, id, at, font: f, lists } }) => { try { if (en) maple(); if (lists) { const r = coarser(lists.p, lists.x, lists.most, lists.stiff, lists.keep).map((a) => new Uint32Array(a)); self2.postMessage({ n, r }, r.map((a) => a.buffer)); return; } await letters(f); const [r, move] = pack(await shapesOf(tier, id, at, still)); self2.postMessage({ n, r }, move); } catch (e) { self2.postMessage({ n, e: String((e as Error)?.stack ?? e).slice(0, 900) }); } };
