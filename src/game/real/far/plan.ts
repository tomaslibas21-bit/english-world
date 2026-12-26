// What lies beyond the town, as a plan: the roads that go on, the streets and plots of the outer neighbourhoods, the
// airfield, the hotels along the bay, the lagoon, how high the land is, and what is already taken, so no tree grows in a
// road. x = east, z = south, metres, like the town's own plan (town/plan.ts). Nothing here can be walked on: the town
// ends at x -112 and 182 and at z 96.
import { rng } from "../kit";
import { atOnce } from "../turns";

export type P2 = [number, number];
/** The land shown here: outside the town's own ground (`IN`), inside `OUT`. */
export const IN = { x0: -190, x1: 182, z0: -72.6, z1: 98 }, OUT = { x0: -760, x1: 800, z0: -400, z1: 700 };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, hill = (x: number, z: number, cx: number, cz: number, rx: number, rz: number, h: number) => h * Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
const line = (p: P2[], x: number) => { let i = 1; while (i < p.length - 1 && p[i][0] < x) i++; const [a, b] = [p[i - 1], p[i]], t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))), k = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * (t * 0.5 + k * 0.5); };
/** Where the water begins: the bay closes in on both sides. */
const COAST: P2[] = [[-760, -268], [-660, -262], [-560, -214], [-440, -132], [-350, -84], [-270, -70], [-190, -72.4], [170, -72.6], [182, -74.2], [236, -74.6], [262, -84], [282, -106], [304, -129], [330, -140], [360, -150], [440, -182], [540, -228], [640, -280], [720, -316], [800, -334]];
export const shoreAt = (x: number) => line(COAST, x);
/** The lagoon behind the western beach. */
export const LAGOON = { x: -402, z: -10, rx: 88, rz: 44 };
const lagoon = (x: number, z: number) => Math.hypot((x - LAGOON.x) / LAGOON.rx, (z - LAGOON.z) / LAGOON.rz) + 0.09 * Math.sin(x * 0.07) + 0.07 * Math.sin(z * 0.11 + x * 0.03);
/** How high the land lies. */
export function H(x: number, z: number): number {
  const s = shoreAt(x) , up = z - s; let y = 0.08;
  y += hill(x, z, 8, 322, 105, 78, 23) * ss(168, 214, z) + hill(x, z, -190, 430, 170, 110, 22) * ss(200, 300, z) + hill(x, z, 270, 420, 190, 120, 17) * ss(230, 320, z) + hill(x, z, 640, 260, 220, 150, 20) * ss(420, 520, x) + hill(x, z, -640, 180, 190, 160, 24) * ss(-430, -520, x) + hill(x, z, -640, -190, 130, 60, 13) * ss(-520, -590, x) + hill(x, z, 700, -190, 120, 60, 9) * ss(560, 640, x);
  const far = Math.max(IN.x0 - x, x - IN.x1, z - IN.z1, 0); y += ss(60, 260, far) * (0.7 * Math.sin(x * 0.021 + z * 0.008) + 0.6 * Math.sin(z * 0.026 - x * 0.011)) * (z > -30 || x < 0 ? 1 : 0.3) * flatness(x, z);
  const l = lagoon(x, z); if (l < 1.25) y = Math.min(y, -0.9 + ss(0.8, 1.22, l) * 1.6);
  if (up < 34 && (x > 181 || x < -190)) { /* (at first the coast road runs right by the water, then a beach begins) */ const k = x < 0 ? 1 : ss(236, 300, x), b = up < 0 ? up * 0.09 : (ss(0, 26, up) * 1.1 + up * 0.012) * k + ss(0, 2.4, up) * 0.2; /* (above the water from the line of foam on: the open sea lay over the first five metres of sand) */ y = up < 0 ? b - 0.12 : Math.min(y + 0.9 * k, b - 0.12) + ss(20, 34, up) * Math.max(0, y - b + 0.12); }
  return y;
}
/** 0 on the airfield, 1 elsewhere. */
const flatness = (x: number, z: number) => 1 - ss(170, 200, x) * (1 - ss(880, 900, x)) * ss(-46, -34, z) * (1 - ss(34, 46, z));

export interface Road { id: string; p: P2[]; w: number; /** how wide the pavements are (0: earth at its sides) */ walk: number; /** poles with wires on this side (1: to the right as one goes, -1, 0: none) */ wires: number; /** paved with: asphalt, or a track of packed earth */ earth?: boolean; dash?: boolean }
/** The town's own streets go on (first five), then the streets of the neighbourhoods. */
export const ROADS: Road[] = [
  { id: "costera", p: [[182, -67.5], [214, -67.5], [226, -66.7], [238, -64.3], [252, -60.6], [266, -59.1], [282, -60.2], [304, -62.5], [350, -71], [400, -92], [460, -122], [550, -162], [640, -204], [760, -246]], w: 9, walk: 0, wires: 1, dash: true },
  { id: "carretera", p: [[182, -39], [214, -39], [226, -38.2], [238, -35.8], [252, -32.1], [266, -30.6], [282, -31.7], [304, -34], [340, -36.4], [420, -39], [560, -30], [700, 0], [800, 22]], w: 10, walk: 0, wires: -1, dash: true },
  { id: "oriente", p: [[182, 38], [214, 38], [226, 38.8], [238, 41.2], [252, 44.9], [266, 46.4], [282, 45.3], [304, 43], [340, 40.6], [420, 44], [520, 62], [700, 104], [800, 122]], w: 9, walk: 3.2, wires: -1, dash: true },
  { id: "sur", p: [[0, 98], [0, 186], [-2, 214], [-12, 236], [-30, 252], [-58, 264], [-88, 280]], w: 9, walk: 2.2, wires: -1, dash: true },
  { id: "poniente", p: [[-143.6, 38], [-153, 37.6], [-164, 35.6], [-176, 32.4], [-186, 30.2], [-196, 29.7], [-206, 30.2], [-222, 31.7], [-242, 33.9], [-262, 36], [-300, 43], [-352, 66], [-430, 84], [-560, 92], [-700, 84]], w: 9, walk: 0, wires: -1, dash: true },
  { id: "norte", p: [[-190, 76], [-222, 75], [-248, 66], [-270, 50], [-277, 46]], w: 8, walk: 0, wires: 0 },
  { id: "juarez", p: [[-184, 17.8], [-190, 16.9], [-197, 16.7], [-206, 17.2], [-222, 18.7], [-242, 20.9], [-262, 22.3], [-276, 25], [-290, 32], [-303, 44]], w: 9.4, walk: 0, wires: 0, dash: true }, { id: "puerto", p: [[-184, -58.2], [-190, -59.1], [-197, -59.3], [-206, -58.8], [-222, -57.3], [-242, -55.1], [-262, -53.8], [-300, -58], [-350, -74], [-440, -118], [-560, -198], [-660, -244]], w: 8.6, walk: 0, wires: 0, dash: true },
  { id: "cedro", p: [[126, 76], [184, 76], [262, 76], [326, 78]], w: 8, walk: 2.2, wires: 1 },
  { id: "e2", p: [[196, 118], [330, 118]], w: 6.5, walk: 1.6, wires: 1 }, { id: "e3", p: [[198, 158], [318, 158]], w: 6, walk: 1.2, wires: 1, earth: true },
  { id: "n1", p: [[215, 45], [215, 176]], w: 7, walk: 1.6, wires: -1 }, { id: "n2", p: [[262, 53], [262, 178]], w: 6.5, walk: 1.6, wires: 0 }, { id: "n3", p: [[310, 48], [310, 160]], w: 6.5, walk: 1.4, wires: -1 },
  { id: "s1", p: [[-92, 134], [-50, 134], [0, 134], [52, 134], [98, 134]], w: 6.5, walk: 1.6, wires: 1 }, { id: "s2", p: [[-100, 174], [0, 174], [104, 174]], w: 6.5, walk: 1.4, wires: 1 }, { id: "s3", p: [[-84, 212], [-2, 210], [92, 214]], w: 5.5, walk: 1, wires: 1 }, { id: "s4", p: [[-30, 252], [30, 246], [84, 252]], w: 5, walk: 0.9, wires: 0, earth: true },
  { id: "v1", p: [[-48, 134], [-48, 214]], w: 6, walk: 1.4, wires: 0 }, { id: "v2", p: [[50, 134], [50, 214], [44, 250]], w: 6, walk: 1.4, wires: -1 }, { id: "v3", p: [[96, 134], [96, 212]], w: 5.5, walk: 1.2, wires: 0, earth: true },
];
/** How high a road lies: where the town's street ends as low as that, a hand over the land further on. (cedro runs on over the town's meadow first, level with it.) */
export const rise = (x: number, z: number) => (x > 120 && x < IN.x1 && z > 70 ? 0.02 + 0.08 * Math.min(1, (x - 126) / 7) : H(x, z) - 0.06 + (x >= IN.x1 && z > 70 && z < 82 && x < 200 ? 0.08 : 0) + 0.16 * Math.min(1, Math.max(0, (z > 24 && z < 60 ? -143.6 : IN.x0) - x, x - IN.x1, z - IN.z1) / 14) ** 0.7);
/** Where the land is left out, for a road that begins as low as the town's streets lies there (x0, z0, x1, z1). */
export const LOW: [number, number, number, number][] = [[-157, 33.4, -140, 42.6], [-190.5, 11.8, -180, 23.8], [-190.5, -63.4, -180, -54], [-6.6, 90, 6.6, 116], [170, 30.4, 200, 45.6], [170, -44, 200, -34], [170, -72, 200, -63], [-206, 72, -180, 80], [170, 70, 200, 82], /* the hotel's pool */ [-109, -37, -103, -27]];
/** Cars that stand along the first streets out there: model, colour, x, z, the way they point. */
export const STANDING: [string, string, number, number, number][] = [["pickup", "#8f9aa3", 3.4, 112, -Math.PI / 2], ["hatchback", "#c9442f", -3.4, 126, Math.PI / 2], ["sedan", "#2f4f7f", 3.4, 148, -Math.PI / 2], ["van", "#efece2", 203, 41.4, 0], ["hatchback", "#e0a526", 222, 41.8, 0], ["pickup", "#5f8f3a", 196, 78.8, 0], ["sedan", "#7a2f2a", 236, 73.2, Math.PI], ["suv", "#d9d4c6", 218, 58, -Math.PI / 2]];
/** The airfield: apron and runway (x0, z0, x1, z1). */
export const APRON = [188, -25, 246, 24], RUNWAY = [266, -17, 780, 7];

/** A plot with a house on it: where, how it is turned (its front looks along `rot`: 0 = south, a quarter = east), how wide and deep. */
export interface Plot { x: number; z: number; rot: number; w: number; d: number; kind: "house" | "nah" | "shop" | "site" | "shed"; /** 2: seen from close by, 1: from the town, 0: far off */ q: number; seed: number }
/** Large things: hotels (floors), and what else stands out. */
export interface Hotel { x: number; z: number; rot: number; w: number; d: number; n: number; form: number; c: string }
export const HOTELS: Hotel[] = [
  { x: 318, z: -92, rot: 2.75, w: 46, d: 15, n: 5, form: 1, c: "#f0e6d2" }, { x: 392, z: -112, rot: 2.72, w: 58, d: 16, n: 8, form: 0, c: "#efe9dc" }, { x: 470, z: -150, rot: 2.65, w: 52, d: 16, n: 12, form: 2, c: "#e9dcc3" }, { x: 548, z: -186, rot: 2.65, w: 66, d: 17, n: 10, form: 1, c: "#f3efe6" }, { x: 632, z: -232, rot: 2.68, w: 56, d: 17, n: 15, form: 0, c: "#e2d6c4" }, { x: 712, z: -268, rot: 2.8, w: 70, d: 18, n: 9, form: 2, c: "#f1e7d8" },
  { x: 430, z: -76, rot: -0.35, w: 36, d: 14, n: 6, form: 0, c: "#e8c79a" }, { x: 590, z: -140, rot: -0.4, w: 40, d: 15, n: 7, form: 1, c: "#e6d9c6" },
];
export const CHURCH = { x: 2, z: 300, rot: Math.PI }, MAST: [number, number, number] = [-98, 318, 58], TANK: P2 = [288, 98], TOWER: P2 = [203, -31.5 + 60];

// ---- what is taken: a net of 2 m squares
const G = 2, NX = Math.ceil((OUT.x1 - OUT.x0) / G), NZ = Math.ceil((OUT.z1 - OUT.z0) / G);
let net: Uint8Array | null = null, plots: Plot[] = [];
export const FREE = 0, ROAD = 1, PLOT = 2, FIELD = 3, WATER = 4, MILPA = 5, LAWN = 6;
const cell = (x: number, z: number) => { const i = Math.floor((x - OUT.x0) / G), j = Math.floor((z - OUT.z0) / G); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
const put = (x: number, z: number, v: number) => { const c = cell(x, z); if (c >= 0 && (!net![c] || v === ROAD)) net![c] = v; };
const area = (x: number, z: number, rot: number, w: number, d: number, f: (x: number, z: number) => void) => { const C = Math.cos(rot), S = Math.sin(rot); for (let a = -w / 2; a <= w / 2 + 0.01; a += Math.min(1.4, w / 2)) for (let b = -d / 2; b <= d / 2 + 0.01; b += Math.min(1.4, d / 2)) f(x + C * a + S * b, z - S * a + C * b); };
/** Fields of maize: x, z, width, depth, turn. */
export const MILPAS: [number, number, number, number, number][] = [[-236, 92, 34, 24, 0.1], [-318, 96, 48, 34, -0.2], [-236, -14, 40, 26, 0.12], [372, 74, 52, 40, 0.12], [420, 98, 40, 34, 0.1], [388, 128, 60, 34, 0.05], [148, 196, 44, 32, 0.2], [-150, 204, 40, 30, -0.25]];
/** Points along a road, `step` metres apart, with the way it goes there. */
export function along(p: P2[], step: number): { x: number; z: number; dx: number; dz: number; s: number }[] {
  // (its corners rounded: twice cut)
  let q = p; if (p.length > 2) for (let k = 0; k < 2; k++) { const o: P2[] = [q[0]]; for (let i = 0; i < q.length - 1; i++) { const [a, b] = [q[i], q[i + 1]]; if (i > 0) o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]); if (i < q.length - 2) o.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(q[q.length - 1]); q = o; }
  const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const T = L[L.length - 1], n = Math.max(1, Math.round(T / step)), out = []; let i = 1;
  for (let k = 0; k <= n; k++) { const s = (T * k) / n; while (i < q.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), a = q[i - 1], b = q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, s }); } return out;
}
/** How far it is from where one can walk. */
export const away = (x: number, z: number) => Math.hypot(Math.max(0, -112 - x, x - 182), Math.max(0, z - 96, -86 - z));
function* make(): Generator<void, void> {
  net = new Uint8Array(NX * NZ); plots = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { if (!i && j % 16 === 15) yield; const x = OUT.x0 + (i + 0.5) * G, z = OUT.z0 + (j + 0.5) * G; if (z < shoreAt(x) + 5 || lagoon(x, z) < 1.02) net[j * NX + i] = WATER; }
  yield; for (const r of ROADS) for (const q of along(r.p, 2)) for (let o = -r.w / 2 - r.walk - 0.9; o <= r.w / 2 + r.walk + 0.9; o += 1) put(q.x - q.dz * o, q.z + q.dx * o, ROAD);
  area((APRON[0] + APRON[2]) / 2 - 2, 2, 0, APRON[2] - APRON[0] + 14, 54, (x, z) => put(x, z, FIELD)); area(520, -1, 0, 560, 46, (x, z) => put(x, z, FIELD));
  for (const h of HOTELS) area(h.x, h.z, h.rot, h.w + 12, h.d + 14, (x, z) => put(x, z, LAWN));
  area(CHURCH.x, CHURCH.z, 0, 34, 44, (x, z) => put(x, z, LAWN)); area(MAST[0], MAST[1], 0, 14, 14, (x, z) => put(x, z, LAWN)); area(TANK[0], TANK[1], 0, 12, 12, (x, z) => put(x, z, PLOT));
  // the plots, along the streets
  yield; const r = rng(2026), fits = (x: number, z: number, rot: number, w: number, d: number) => { let ok = true; area(x, z, rot, w, d, (a, b) => { const c = cell(a, b); if (c < 0 || net![c] || (a < IN.x1 + 2 && a > IN.x0 && b < IN.z1 + 0.6)) ok = false; }); return ok; };
  const row = (id: string, from: number, to: number, o: { back?: number; gap?: number; kinds?: Plot["kind"][]; sides?: number[]; miss?: number }) => {
    const road = ROADS.find((q) => q.id === id)!, A = along(road.p, 1); for (const side of o.sides ?? [1, -1]) for (let s = from; s < to; ) {
      const w = 7.5 + r() * 5, d = 7.5 + r() * 4.5, q = A[Math.min(A.length - 1, Math.round(s + w / 2))]; if (!q || s + w > to) break; const off = road.w / 2 + road.walk + (o.back ?? 0.6 + (r() < 0.45 ? 2.8 * r() : 0)) + d / 2 + 0.95, x = q.x - q.dz * off * side, z = q.z + q.dx * off * side, rot = Math.atan2(q.dz * side, -q.dx * side); // (its front to the road)
      if (r() > (o.miss ?? 0.08) && fits(x, z, rot, w, d + 0.6)) { const far = away(x, z), kind = (o.kinds ?? ["house", "house", "house", "house", "house", "shop", "house", "site"])[Math.floor(r() * (o.kinds?.length ?? 8))]; area(x, z, rot, w + 0.6, d + 2, (a, b) => put(a, b, PLOT)); plots.push({ x, z, rot, w, d, kind, q: far < 46 ? 2 : far < 170 ? 1 : 0, seed: Math.floor(r() * 1e6) }); s += w + (r() < 0.55 ? 0.05 : 0.8 + r() * 2.6) + (o.gap ?? 0) * r(); } else s += 3; }
  };
  yield; row("oriente", 1, 150, { sides: [1] }); row("cedro", 60, 200, {}); row("sur", 1, 150, {}); row("n1", 3, 128, {}); row("n2", 1, 123, {}); row("n3", 3, 112, {}); row("e2", 1, 134, {}); row("e3", 1, 118, { miss: 0.2 }); row("s1", 1, 190, {}); row("s2", 1, 204, {}); row("s3", 1, 176, {}); row("s4", 1, 116, { miss: 0.15 }); row("v1", 1, 78, {}); row("v2", 1, 116, {}); row("v3", 1, 76, { miss: 0.2 });
  // (a row that looks at the town over the meadow)
  for (const [x0, x1] of [[-60, -6], [6, 60]]) for (let x = x0; x < x1; ) { const w = 8 + r() * 4.5, d = 8 + r() * 3; if (x + w > x1 + 2) break; const cx = x + w / 2, cz = 100.2 + r() * 1.6 + d / 2; if (fits(cx, cz, Math.PI, w, d)) { area(cx, cz, 0, w + 0.6, d + 2, (a, b) => put(a, b, PLOT)); plots.push({ x: cx, z: cz, rot: Math.PI, w, d, kind: r() < 0.2 ? "shop" : "house", q: 2, seed: Math.floor(r() * 1e6) }); x += w + (r() < 0.5 ? 0.05 : 1 + r() * 3); } else x += 2; }
  // the village on the way west, and what lies along the highway and the coast road
  yield; row("poniente", 60, 230, { back: 5, gap: 12, kinds: ["nah", "nah", "house", "nah", "house"], miss: 0.2 }); row("carretera", 60, 330, { sides: [-1], back: 7, gap: 16, kinds: ["shed", "shop", "house", "shed", "site"], miss: 0.25 }); row("costera", 22, 120, { sides: [1], back: 7, gap: 12, kinds: ["nah", "nah", "house"], miss: 0.2 }); row("oriente", 152, 420, { back: 4, gap: 22, miss: 0.35 });
  for (const [x, z, w, d, a] of MILPAS) area(x, z, a, w, d, (p, q) => put(p, q, MILPA));
}
/** The plan bit by bit, for whoever comes first; whoever asks for a place before it is ready gets the rest of it at once. */
let work: Generator<void, void> | null = null, ready = false;
export function* planned(): Generator<void, void> { work ??= make(); while (!ready && !work.next().done) yield; ready = true; }
export const PLOTS = (): Plot[] => { if (!ready) atOnce(planned()); return plots; };
/** What a place is used for: `FREE` where trees may grow. */
export function use(x: number, z: number): number { if (!ready) atOnce(planned()); const c = cell(x, z); return c < 0 ? FREE : net![c]; }
/** Nothing else within `m` metres. */
export const clear = (x: number, z: number, m = 2.5) => !use(x, z) && !use(x + m, z) && !use(x - m, z) && !use(x, z + m) && !use(x, z - m);
