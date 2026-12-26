// What a kind of plant is given as (plants.ts, west/green.ts), and its shapes ready for the graphics card. A shape is given as the way to make it, not made: so
// whoever asks for shapes that are there already, made beside the page (town/worker.ts), loses no time, and a new kind needs nothing new.
import type { V3 } from "../kit";
import { packed, type Geo, type Shape } from "./shape";

export interface Place { p: V3; yaw: number; s: number | V3; /** how far its top stands off to the side for each metre of height */ lean?: [number, number]; /** brightness and warmth of its own */ tint?: [number, number]; /** whitewashed up to (m) */ paint?: number; /** 0 to 1: changes to simpler versions nearer (what stands outside the town) */ near?: number }
export interface Version { leaf?: Shape; wood?: Shape }
/** something, or the way to make it */
export type Later<T> = T | (() => T);
/** `lods`: from near to far, `reach`: up to how far each is used (m); beyond, its picture (`picture`: what is photographed; left out: the last version stays).
 *  `solid`: what stands for it in the whole town's shade and in the light's making. */
export interface Sort { lods: Later<Version>[]; reach: number[]; places: Place[]; picture?: Later<Version>; big?: boolean; bark?: string; solid?: Later<Shape>; cast?: boolean; shade?: number | Later<Version> }

export interface Pair { leaf: Geo | null; wood: Geo | null }
/** `wide`: how far the photographed one reaches from its middle (m) */
export interface Grown { lods: Pair[]; picture: (Pair & { wide: number }) | null; solid: Geo | null; shade: Pair | null }
const now = <T,>(q: Later<T>): T => (typeof q === "function" ? (q as () => T)() : q), pair = (v: Version): Pair => ({ leaf: v.leaf?.i.length ? packed(v.leaf) : null, wood: v.wood?.i.length ? packed(v.wood) : null });
/** Makes the shapes of a kind. */
export function grown(o: Sort): Grown {
  let picture: Grown["picture"] = null; if (o.picture) { const q = pair(now(o.picture)); let wide = 0; for (const g of [q.leaf, q.wood]) if (g) for (let i = 0; i < g.p.length; i += 3) wide = Math.max(wide, Math.hypot(g.p[i], g.p[i + 2])); picture = { ...q, wide }; }
  return { lods: o.lods.map((v) => pair(now(v))), picture, solid: o.solid ? packed(now(o.solid)) : null, shade: o.cast === false || o.shade === undefined || typeof o.shade === "number" ? null : pair(now(o.shade)) };
}
