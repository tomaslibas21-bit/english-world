// What the town's builder writes down on its way, all in one place: where signs hang, flags blow, water stands, climbers climb. The houses fill these lists while they are built (build.ts);
// signs.ts, plants.ts, streets.ts, life/ and others read them. The shapes are made beside the page (worker.ts), where these lists are filled too: so they are sent along (`written`) and
// written down once more on the page (`write`). A new list belongs in here and into LISTS: `node tools/real/check_ahead.mjs` says so when somebody has forgotten.
import type { V3 } from "../kit";
import { leafSuns } from "../leafsun";
import type { P2 } from "./ground";
import type { Sign } from "./parts";

/** Painted boards (signs.ts draws them all on one sheet). */
export const SIGNS: Sign[] = [];
/** Flags on their poles: how wide they are away from the pole and how high along it, their stripes from the pole outwards. */
export const FLAGS: { tip: V3; foot: V3; w: number; h: number; c: string[] }[] = [];
/** Bulbs on a cable from `a` to `b`, `sag` metres deep in the middle, `n` of them: life/air-ropes.ts draws them, for they swing (the still ones only keep their place in the light map). */
export const STRINGS: { a: V3; b: V3; sag: number; n: number; s: number }[] = [];
/** Where something moves by itself (life/airs.ts draws it): what, where, which way it faces, how large. */
export const AIRS: { is: "chimney" | "grill" | "pot" | "plate" | "flue" | "fan" | "cross" | "barber"; p: V3; rot: number; s: number }[] = [];
/** Every pane of glass (glass.ts, decals.ts): the middle of its lower edge, which way it faces, its size, how many bars it has across and up, whether it is a shop's. */
export const PANES: { p: V3; rot: number; w: number; h: number; mx: number; my: number; /** how far up the bars go (an arch has none in its bow) */ top: number; shop: boolean }[] = [];
/** The lowered corners of the pavements: the middle of the corner's arc, the ways out to its two streets (ground.ts). */
export const RAMPS: { x: number; z: number; a: P2; b: P2 }[] = [];
/** Where flowers spill: x, y, z, half width, turn. */
export const BLOOMS: [number, number, number, number, number][] = [];
/** The pegs that hold the washing: x, y, z, turn (life/air-cloth.ts draws them). */
export const PEGS: [number, number, number, number][] = [];
/** Bougainvillea climbing a wall: foot, turn. */
export const CLIMBERS: [number, number, number, number][] = [];
/** The concrete round each house, as laid: x0, z0, x1, z1 (streets.ts grows the lawn's edge over it). */
export const APRONS: [number, number, number, number][] = [];
/** Where cut flowers stand in buckets: x, y, z, colour (plants.ts fills them). */
export const BUCKETS: [number, number, number, number][] = [];
/** Cut-paper bunting along a string, `sag` metres deep in the middle (without a number: as deep as such a long one hangs). */
export const PAPEL: { a: V3; b: V3; sag?: number }[] = [];
/** The pond's edge. */
export const POND: V3[] = [];
/** Pots a plant is put into: x, z, size. */
export const TOWN_POTS: [number, number, number][] = [];
/** Swimming-pool water (x0, z0, x1, z1). */
export const POOL: [number, number, number, number][] = [];
/** What years do to walls and pavements (patina.ts): the corners of its thin sheets, five numbers' lists side by side. */
export const YEARS = { p: [] as number[], q: [] as number[], s: [] as number[], k: [] as number[], t: [] as number[] };
/** The sea's small waves, and how far the water is from the lighthouse's rock, as a picture of N by N points (ripples.ts makes it, water.ts lays it on the sea). */
export const RIPPLES: { d: Uint8Array | null } = { d: null };

/** All that is sent along. */
const LISTS: Record<string, unknown[]> = { SIGNS, FLAGS, STRINGS, AIRS, PANES, RAMPS, BLOOMS, PEGS, CLIMBERS, APRONS, BUCKETS, PAPEL, POND, TOWN_POTS, POOL, ...YEARS };
/** Nothing is written down yet (the page can build the town twice). */
export const blank = () => { for (const l of Object.values(LISTS)) l.length = 0; RIPPLES.d = null; };
export interface Written { lists: Record<string, unknown[] | Float64Array>; suns: number[][]; ripples: Uint8Array | null }
/** What stands in the lists now, ready to be sent (long lists of numbers as one piece of memory). Copies: where the town is built on the page itself, `write` empties these very lists first. */
export const written = (): Written => ({ lists: Object.fromEntries(Object.entries(LISTS).map(([k, l]) => [k, typeof l[0] === "number" ? Float64Array.from(l as number[]) : l.slice()])), suns: leafSuns(), ripples: RIPPLES.d });
/** Writes it down here as if the town had been built here. */
export function write(w: Written) { blank(); for (const [k, l] of Object.entries(LISTS)) for (const v of w.lists[k]) l.push(v); leafSuns(w.suns); RIPPLES.d = w.ripples; }
