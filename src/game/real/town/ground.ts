// The ground of the whole town: streets, kerbs, pavements, lawns, the square's paving, the sand; and how high it is.
import { base, isWest } from "@/game/real/west/plan";
import { Kit, rng, type RGB, type V3 } from "@/game/real/kit";
import { COLORS as C, hex, mul } from "@/game/real/street";
import { ADOQUIN, BENDS, EW, NS, STEPS, SURF_FLOOR, WALL_Z } from "@/game/real/town/plan";
import { ISLE_Y, JETTY, onIsle } from "@/game/real/town/rocks";
import { RAMPS } from "@/game/real/town/lists";
export { RAMPS } from "@/game/real/town/lists";

export type P2 = [number, number];
export type Zone = "east" | "centre" | "west" | "south" | "beach";
export const ZONES: Zone[] = ["east", "centre", "west", "south", "beach"];
export const zoneOf = (x: number, z: number): Zone => (z < -59.5 ? "beach" : z > 33.5 ? "south" : x > 70 ? "east" : x > 0 ? "centre" : "west");
export type Kits = Record<Zone, Kit>;
export const ROAD_Y = 0.02, WALK_Y = 0.152, SW = 3.2;

const left = (a: P2, b: P2): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
/** The outline moved `d` to its left (inwards). */
export function inset(p: P2[], d: number): P2[] {
  const n = p.length; return p.map((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], l0 = left(a, q), l1 = left(q, b), m: P2 = [l0[0] + l1[0], l0[1] + l1[1]], k = d / Math.max(0.3, (m[0] * l1[0] + m[1] * l1[1])); return [q[0] + m[0] * k, q[1] + m[1] * k]; });
}
/** A bend's edge: its middle line moved to the left by `d`. */
export const edge = (p: P2[], d: number): P2[] => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = left(a, b); return [q[0] + l[0] * d, q[1] + l[1] * d]; });
const B0 = BENDS[0].p, B1 = BENDS[1].p, mainN = edge(B0, 5), mainS = edge(B0, -5).filter(([, z]) => z < -13), harbS = edge(B1, -4.5), harbN = edge(B1, 4.5);
// (where the bend's south side leaves the taxis' forecourt)
{ const a = edge(B0, -5), i = a.findIndex(([, z]) => z < -13), t = (-13 - a[i - 1][1]) / (a[i][1] - a[i - 1][1]); mainS.unshift([a[i - 1][0] + (a[i][0] - a[i - 1][0]) * t, -13]); }

/** Harbor Road's bend round the hotel: its edge by the house (the road is narrower at the corner, so that kerb and pavement pass between them) and the one by the point; both begin at the straight street and end at the town's edge. */
const B2 = BENDS[2].p, TIGHT: Record<number, number> = { 10: 4.25, 11: 3.7, 12: 3.4, 13: 3.4, 14: 3.55, 15: 3.9, 16: 4.25 }, by = (d: (i: number) => number): P2[] => B2.map((q, i) => { const a = i ? B2[i - 1] : ([q[0] + 1, q[1]] as P2), b = B2[Math.min(B2.length - 1, i + 1)], l = i ? left(a, b) : ([0, 1] as P2), k = d(i); return [q[0] + l[0] * k, q[1] + l[1] * k]; });
const innS = by((i) => TIGHT[i] ?? 4.5), pointN = by(() => -4.5);
/** The point's pavement and lawn: how far they reach (the same places again, further from the road's middle). */
const POINT_IN = by(() => -6.1), INN_IN: P2[] = [[-94, -47.3], [-94.9, -46.8], [-95.6, -45.6], [-96.1, -44.2], [-96.5, -42.05], [-98, -42], [-98, -35.3], ...by(() => 6.1).slice(16)];

const FARX0 = -190, FARX1 = 236;
interface Block { id: string; p: P2[]; /** pavement along each side (index of the side's first point) */ walk: (i: number, a: P2, b: P2) => number; pave: string; in: string; /** sides whose pavement is laid by hand, in one piece */ bare?: (i: number) => boolean }
const box = (x0: number, z0: number, x1: number, z1: number): P2[] => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
/** The blocks between the streets (the block lies to the left of its outline). */
export const BLOCKS: Block[] = [
  { id: "hotel", p: [[-112, -13], [-74, -13], [-74, -50.5], ...innS], walk: (i, a) => (a[0] < -111.9 && i ? 0 : i < 3 ? SW : 1.6), pave: "paving", in: "grass", bare: (i) => i > 2 },
  { id: "point", p: [...[...pointN].reverse(), [-112, -59.5]], walk: (i) => (i < B2.length - 1 ? 1.6 : 0), pave: "paving", in: "grass", bare: () => true },
  { id: "museum", p: box(-66, -50.5, -4.5, -13), walk: () => SW, pave: "paving", in: "grass" },
  { id: "zocalo", p: box(4.5, -50.5, 66, -13), walk: () => SW, pave: "paving", in: "plaza" },
  { id: "park", p: [[74, -13], ...mainN.map((q): P2 => [q[0], q[1]]).filter(([x]) => x <= 150), [150, mainN[mainN.length - 1][1]], [150, -63], ...[...harbS].reverse().filter(([x]) => x < 150 && x > 115.5), [74, -50.5]], walk: (_i, a, b) => (a[0] > 149 && b[0] > 149 ? 0 : a[1] === -50.5 && b[1] === -50.5 ? SW : a[0] > 101 || b[0] > 116 ? 1.6 : SW), pave: "paving", in: "grass", bare: (i) => i > 0 && i < 5 },
  { id: "pharmacy", p: [[-112, 33.5], [-74, 33.5], [-74, -3], [-112, -3]], walk: (i) => (i === 3 ? 0 : SW), pave: "paving", in: "grass" },
  { id: "cafe", p: box(-66, -3, -4.5, 33.5), walk: () => SW, pave: "paving", in: "grass" },
  { id: "bank", p: box(4.5, -3, 66, 33.5), walk: () => SW, pave: "paving", in: "grass" },
  { id: "airport", p: [[74, 33.5], [182, 33.5], [182, -34], ...[...mainS].reverse().filter(([x]) => x < 150), [131.4, -13], [131.4, -3], [74, -3]], walk: (_i, a, b) => (a[0] > 181 && b[0] > 181 ? 0 : a[1] < -12.9 && b[1] < -12.9 && a[0] > 116 ? 1.6 : SW), pave: "paving", in: "grass", bare: (i) => i === 13 || i === 14 },
  { id: "palmas", p: [[-112, 72], [-74, 72], [-74, 42.5], [-112, 42.5]], walk: (i) => (i === 3 ? 0 : SW), pave: "concrete", in: "grass" },
  { id: "homes", p: box(-66, 42.5, -4.5, 72), walk: () => SW, pave: "concrete", in: "grass" },
  { id: "station", p: box(4.5, 42.5, 66, 72), walk: () => SW, pave: "concrete", in: "grass" },
  { id: "cedar", p: [[74, 72], [126, 72], [182, 72], [182, 42.5], [74, 42.5]], walk: (i) => (i === 2 || i === 1 ? 0 : SW), pave: "concrete", in: "grass" },
];

/** Every block's kerb as built: its sides with a pavement, the corners at the crossings rounded. The block lies to the left of each line. */
export const kerbLines = (): P2[][] => BLOCKS.map((b) => { const n = b.p.length, w = b.p.map((q, i) => b.walk(i, q, b.p[(i + 1) % n])), dir = b.p.map((q, i): P2 => { const e = b.p[(i + 1) % n], l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1; return [(e[0] - q[0]) / l, (e[1] - q[1]) / l]; }), runs: P2[][] = []; let run: P2[] = [];
  for (let i = 0; i <= n; i++) { const k = i % n, a = dir[(k + n - 1) % n], c = dir[k], q = b.p[k], round = a[0] * c[1] - a[1] * c[0] < -0.9 && w[k] && w[(k + n - 1) % n]; if (round) { const o: P2 = [q[0] - a[0] * 2.4 + c[0] * 2.4, q[1] - a[1] * 2.4 + c[1] * 2.4]; for (let j = 0; j <= 6; j++) { const s = (j / 6) * Math.PI / 2, u = Math.cos(s), v = Math.sin(s); run.push([o[0] - c[0] * 2.4 * u + a[0] * 2.4 * v, o[1] - c[1] * 2.4 * u + a[1] * 2.4 * v]); } if (i === 0) run = run.slice(-1); } else run.push([q[0], q[1]]); if (i < n && !w[k]) { if (run.length > 1) runs.push(run); run = []; } }
  if (run.length > 1) runs.push(run); return runs; }).flat();

/** the surfaces a kit lays flat, in the town's own metres (so neighbouring pieces' patterns meet) */
const flat = (K: Kits, mat: string, x0: number, z0: number, x1: number, z1: number, y: number, lm: number, tint?: RGB, step = 24) => {
  const nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + ((x1 - x0) * i) / nx, b = x0 + ((x1 - x0) * (i + 1)) / nx, c = z0 + ((z1 - z0) * j) / nz, d = z0 + ((z1 - z0) * (j + 1)) / nz; K[zoneOf((a + b) / 2, (c + d) / 2)].rect(mat, [a, y, d], [b - a, 0, 0], [0, 0, c - d], { lm, off: [a, -d], noCast: true, tint }); }
};
/** a flat patch with any outline */
/** The slabs by the taxi stand and the petrol station: greyer and older than those in the centre (after their photograph). */
const EAST: RGB = [0.79, 0.83, 0.89];
export const patch = (k: Kit, mat: string, p: P2[], y: number, lm: number, tint?: RGB, holes: P2[][] = []) => { const x0 = p[0][0], z0 = p[0][1]; k.poly(mat, [x0, y, z0], [1, 0, 0], [0, 0, -1], p.map(([x, z]): P2 => [x - x0, z0 - z]), holes.map((h) => h.map(([x, z]): P2 => [x - x0, z0 - z])), { lm, off: [x0, -z0], noCast: true, tint }); };
const KERB: [number, number][] = [[0.0, 0], [0.012, 0.125], [-0.018, 0.15], [-0.16, 0.152]];
export const YEL: RGB = mul(C.yellow, 1.25), PALE: RGB = [1.02, 1, 0.96];

/** The existing grass pass finds this from above. Its blades stop at a bed or paving. */
export function lawn(K:Kits,x0:number,z0:number,x1:number,z1:number) {
  flat(K,"grass",x0,z0,x1,z1,WALK_Y-.012,3.5,undefined,20);
}
/** Straight run, from a to b with the pavement to the left. */
export function kerb(k:Kit,a:P2,b:P2) {
  k.extrude("granite",[a[0],0,a[1]],[b[0],0,b[1]],KERB,{tint:PALE,lm:6});
}
/** Paint on the road: a strip from `a` to `b`, `w` wide. */
export function stripe(K: Kits, a: P2, b: P2, w: number, c: RGB, y = ROAD_Y) { const l = left(a, b), h = w / 2, k = K[zoneOf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)]; k.grid("mark", [[[a[0] - l[0] * h, y + 0.005, a[1] - l[1] * h], [b[0] - l[0] * h, y + 0.005, b[1] - l[1] * h]], [[a[0] + l[0] * h, y + 0.005, a[1] + l[1] * h], [b[0] + l[0] * h, y + 0.005, b[1] + l[1] * h]]], { tint: c, lm: 0.8, noCast: true, off: [a[0], a[1]] }); }
const WHITE: RGB = [0.86, 0.85, 0.81], LINE: RGB = [0.78, 0.5, 0.09];

/** The lowered corners (RAMPS): how far down (m), where the slope begins (from the arc's middle). */
const RAMP = { low: 0.118, r: 1.05 };
/** Corners that stay as they are: something stands on them (x, z of the arc's middle). */
const STAY: P2[] = [[76.4, -15.4], [6.9, -0.6], [6.9, 31.1], [63.6, 31.1], [6.9, -15.4], [-76.4, 31.1], [-6.9, -15.4], [-6.9, 31.1], [6.9, 69.6]];
const rampY = (x: number, z: number): number => { for (const q of RAMPS) { const dx = x - q.x, dz = z - q.z; if (dx > 2.4 || dx < -2.4 || dz > 2.4 || dz < -2.4) continue; const d = Math.hypot(dx, dz), u = dx * q.a[0] + dz * q.a[1], v = dx * q.b[0] + dz * q.b[1]; if (d < RAMP.r || d > 2.4 || u < 0 || v < 0) continue; const t = Math.atan2(v, u) / (Math.PI / 2); return WALK_Y - RAMP.low * Math.min(1, Math.min(t, 1 - t) * 6) * Math.min(1, (d - RAMP.r) / (2.24 - RAMP.r)); } return WALK_Y; };

export function buildGround(K: Kits) {
  RAMPS.length = 0;
  // ---- streets: asphalt, or paving bricks round the square
  const brick = (x: number, z: number) => ADOQUIN.some(([a, b, c, d]) => x > a && x < c && z > b && z < d), lmAt = (x: number, z: number) => (x > -114 && x < 140 && z > -62 && z < 84 ? 7 : 1);
  const lay = (x0: number, z0: number, x1: number, z1: number, up = 0) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, b = brick(cx, cz); flat(K, b ? "paving" : "asphalt", x0, z0, x1, z1, ROAD_Y + up, lmAt(cx, cz), b ? [.74,.76,.79] : [0.98, 0.97, 0.96], 24); };
  const cuts = (from: number, to: number, at: number[]) => [from, ...at.filter((v) => v > from && v < to), to];
  for (const [z, w, x0, x1] of EW) { const a = x0 < -100 ? FARX0 : x0, b = z === -8 ? 101 : z === -55 ? 116 : x1 > 170 ? FARX1 : x1, c = cuts(a, b, [-74, -66, -4.5, 4.5, 66, 74]); for (let i = 1; i < c.length; i++) lay(c[i - 1], z - w / 2, c[i], z + w / 2, c[i] === 116 ? 0.003 : 0); }
  for (const [x, w, z0, z1] of NS) { const c = cuts(z0, z1 > 90 ? 130 : z1, [-13, -3, 33.5, 42.5, 72, 80]); for (let i = 1; i < c.length; i++) { const m = (c[i - 1] + c[i]) / 2; if (EW.some(([z, q]) => Math.abs(m - z) < q / 2)) continue; lay(x - w / 2, c[i - 1], x + w / 2, c[i]); } }
  // the taxis' forecourt has a crown to it, as before; the bend leaves it to the north-east
  const road = (x0: number, x1: number, lm: number) => K.east.grid("asphalt", ([[-13, 0.02], [-10.5, 0.045], [-8, 0.055], [-5.5, 0.045], [-3, 0.02]] as const).map(([z, y]) => [[x0, x0 === 101 ? ROAD_Y : y, z], [x1, y, z]] as V3[]).reverse(), { lm, off: [x0, 3], noCast: true }); // (rising from the street's level at its start)
  road(108, 131.4, 24); road(101, 108, 14);
  const strip = (k: Kit, N: P2[], S: P2[], lm: number, tint: RGB = [0.98, 0.97, 0.96]) => { for (let i = 1; i < N.length; i++) { const L = [S[i - 1], S[i], N[i], N[i - 1]]; k.grid("asphalt", [[[L[0][0], ROAD_Y, L[0][1]], [L[1][0], ROAD_Y, L[1][1]]], [[L[3][0], ROAD_Y, L[3][1]], [L[2][0], ROAD_Y, L[2][1]]]], { lm, off: [i * 2.7, i * 1.3], noCast: true, tint }); } };
  { // (cut along z -13, where the forecourt begins)
    const N = mainN, S = edge(B0, -5), poly: P2[] = [[101, -13], mainS[0], ...mainS.slice(1).filter(([x]) => x < 134), ...N.filter(([x]) => x < 134).reverse().filter(([, z]) => z < -13.01)]; patch(K.east, "asphalt", poly, ROAD_Y, 5, [0.98, 0.97, 0.96]); const n = N.length, far = (p: P2[]): P2[] => [p[n - 2], [182, p[n - 1][1]], [FARX1, p[n - 1][1]]]; strip(K.east, far(N), far(S), 1.4); void S;
  }
  const coast: RGB = [.46, .56, .68];
  { const N = harbN, S = harbS, n = N.length, poly: P2[] = [...S.slice(0, n - 1), ...N.slice(0, n - 1).reverse()]; patch(K.beach, "asphalt", poly, ROAD_Y, 4, coast); const far = (p: P2[]): P2[] => [p[n - 2], [182, p[n - 1][1]], [FARX1, p[n - 1][1]]]; strip(K.beach, far(N), far(S), 1.4, coast); }
  patch(K.west, "asphalt", [...innS, ...[...pointN].reverse()], ROAD_Y, 6, [0.98, 0.97, 0.96]); // (Harbor Road round the hotel)
  // ---- the blocks: kerb, pavement, what lies inside
  for (const b of BLOCKS) {
    const n = b.p.length, w = b.p.map((q, i) => b.walk(i, q, b.p[(i + 1) % n])), turn = b.p.map((q, i) => { const a = b.p[(i + n - 1) % n], c = b.p[(i + 1) % n], l0 = left(a, q), l1 = left(q, c); return l0[0] * l1[1] - l0[1] * l1[0]; });
    // (each side moved in by its own pavement)
    const inn = b.p.map((q, i): P2 => { const a = b.p[(i + n - 1) % n], c = b.p[(i + 1) % n], l0 = left(a, q), l1 = left(q, c), d0 = w[(i + n - 1) % n], d1 = w[i], cr = l0[0] * l1[1] - l0[1] * l1[0]; if (Math.abs(cr) < 0.02) return [q[0] + l1[0] * Math.max(d0, d1), q[1] + l1[1] * Math.max(d0, d1)]; const x = (d0 * l1[1] - d1 * l0[1]) / cr, z = (d1 * l0[0] - d0 * l1[0]) / cr; return [q[0] + x, q[1] + z]; });
    const R = 2.4, cut = b.p.map((_, i) => (turn[i] < -0.9 && w[i] && w[(i + n - 1) % n] ? R : 0)), into = (i: number) => turn[i] > 0.9, own = inset(b.p, 0.16); // rounded at the crossings, square where the outline turns inwards
    // (where a bend meets a straight side at a sharp corner, the pavement there is one piece)
    const off = (i: number, j: number): P2 => { const l = left(b.p[i], b.p[i + 1]); return [b.p[j][0] + l[0] * 0.16, b.p[j][1] + l[1] * 0.16]; };
    if (b.id === "park") { patch(K.east, b.pave, [off(0, 1), own[2], own[3], own[4], off(5, 5), inn[5], [102.75, -16.1], inn[1]], WALK_Y, 9); patch(K.east, b.pave, [inn[n - 1], inn[n - 2], [116.4, -47.28], [77.2, -47.28]], WALK_Y, 7); }
    if (b.id === "hotel") { patch(K.west, b.pave, [...by((i) => (TIGHT[i] ?? 4.5) + 0.16), ...[...INN_IN].reverse()], WALK_Y, 9); patch(K.west, "grass", [[-112, -16.2], [-77.2, -16.2], [-77.2, -47.3], ...INN_IN], WALK_Y - 0.012, 3.5); }
    if (b.id === "point") { const back = POINT_IN.filter(([, z]) => z > -59.65), P0: P2 = [-100.03, -59.66]; patch(K.west, b.pave, [...by(() => -4.66), ...[...back].reverse(), P0], WALK_Y, 9); patch(K.west, "grass", [[-112, -59.66], P0, ...back], WALK_Y - 0.012, 5); }
    if (b.id === "airport") { const [c, d] = [inn[12], inn[13]], t = (-16.2 - d[1]) / (c[1] - d[1]); patch(K.east, b.pave, [off(12, 13), own[14], own[15], inn[15], [d[0] + (c[0] - d[0]) * t, -16.2], d], WALK_Y, 24, EAST); }
    for (let i = 0; i < n; i++) {
      const p = b.p[i], q = b.p[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!w[i]) continue; const d: P2 = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], l = left(p, q), s0 = cut[i], s1 = L - cut[(i + 1) % n], m = Math.max(1, Math.round((s1 - s0) / 12)), at = (s: number, o = 0): P2 => [p[0] + d[0] * s + l[0] * o, p[1] + d[1] * s + l[1] * o];
      for (let j = 0; j < m; j++) {
        const a = s0 + ((s1 - s0) * j) / m, c = s0 + ((s1 - s0) * (j + 1)) / m, A = at(a), D = at(c), k = K[zoneOf((A[0] + D[0]) / 2 + l[0], (A[1] + D[1]) / 2 + l[1])], near = (j === 0 && cut[i]) || (j === m - 1 && cut[(i + 1) % n]); const forecourt = A[0] > 108 && A[1] > -13.1 && A[1] < -2.9;
        const E = j === m - 1 && into((i + 1) % n) ? at(L + 0.16) : D; kerb(k,A,E); if (b.bare?.(i)) continue;
        // the pavement: mitred where the outline turns
        const ends = (s: number, first: boolean): P2 => { if (first && j === 0) return inn[i]; if (!first && j === m - 1 && !(b.id === "hotel" && i === 2)) return inn[(i + 1) % n]; return at(s, w[i]); }; // (where the bend begins it is cut straight across)
        const I0 = ends(a, true), I1 = ends(c, false), O0 = j === 0 && into(i) ? own[i] : at(a, 0.16), O1 = j === m - 1 && into((i + 1) % n) ? own[(i + 1) % n] : at(c, 0.16), stand = A[0] > 103 && A[0] < 134 && A[1] > -13.5 && A[1] < 0; patch(k, b.pave, [O0, O1, I1, I0], WALK_Y, stand ? 26 : A[0] > 180 ? 1 : 9, b.id === "airport" ? EAST : undefined);
      }
      // the rounded corner at this side's end
      const r = cut[(i + 1) % n]; if (r) { const e = b.p[(i + 2) % n], c0 = at(s1), dd = left(q, e), ctr: P2 = [c0[0] + l[0] * r, c0[1] + l[1] * r], a0 = Math.atan2(c0[1] - ctr[1], c0[0] - ctr[0]), arc = (rad: number) => Array.from({ length: 7 }, (_, j): P2 => { const t = a0 - (j / 6) * Math.PI / 2; return [ctr[0] + Math.cos(t) * rad, ctr[1] + Math.sin(t) * rad]; }), K0 = arc(r), k = K[zoneOf(ctr[0], ctr[1])]; const ramp = !STAY.some(([x, z]) => Math.abs(x - ctr[0]) < 1.5 && Math.abs(z - ctr[1]) < 1.5), dip = (j: number) => (ramp && j > 0 && j < 6 ? -RAMP.low : 0); if (ramp) RAMPS.push({ x: ctr[0], z: ctr[1], a: [-l[0], -l[1]], b: [-dd[0], -dd[1]] }); for (let j = 0; j < 6; j++) k.extrude("granite", [K0[j][0], dip(j), K0[j][1]], [K0[j + 1][0], dip(j + 1), K0[j + 1][1]], KERB, { tint: PALE, lm: 6 }); const I = inn[(i + 1) % n], O = arc(r - 0.16);
        // (the corner comes down to the road: whoever pushes a pram or sits in a wheelchair gets over the crossing)
        if (ramp) { const In = arc(RAMP.r); k.grid("concrete", [O.map((q, j): V3 => [q[0], WALK_Y + (j === 0 || j === 6 ? -0.004 : dip(j)), q[1]]), In.map((q): V3 => [q[0], WALK_Y, q[1]])], { lm: 9, noCast: true, tint: [0.97, 0.93, 0.86] }); patch(k, b.pave, [O[0], ...In, O[6], I], WALK_Y, 9, b.id === "airport" ? EAST : undefined); } else patch(k, b.pave, [...O, I], WALK_Y, 9, b.id === "airport" ? EAST : undefined); const V = b.p[(i + 1) % n], end = arc(r)[6], both = brick(c0[0] - l[0] * 0.5, c0[1] - l[1] * 0.5) && brick(end[0] - dd[0] * 0.5, end[1] - dd[1] * 0.5); patch(k, both ? "adoquin" : "asphalt", [c0, V, ...[...K0].reverse().slice(0, 6)], ROAD_Y - 0.002, 7); }
    }
    // inside
    if (b.id === "zocalo") { patch(K.centre, "plaza", box(7.7, -47.3, 49.4, -16.2), WALK_Y, 10); flat(K, "pavers", 49.4, -47.3, 62.8, -16.2, WALK_Y, 9); continue; }
    if (["airport", "park", "cedar", "hotel", "point"].includes(b.id)) continue;
    const X0 = Math.min(...inn.map((q) => q[0])), X1 = Math.max(...inn.map((q) => q[0])), Z0 = Math.min(...inn.map((q) => q[1])), Z1 = Math.max(...inn.map((q) => q[1])); lawn(K, X0, Z0, X1, Z1);
  }
  // the park and the lawns out east
  patch(K.east, "grass", parkLawn(), WALK_Y - 0.012, 4);
  flat(K, "grass", 150, -63, FARX1, -44, 0.1, 0.5, undefined, 40); flat(K, "grass", 77.2, 0.2, 103, 30.3, WALK_Y - 0.012, 4); flat(K, "grass", 103, 12.6, 126, 30.3, WALK_Y - 0.012, 4); flat(K, "grass", 126, 13.9, 182, 30.3, WALK_Y - 0.012, 2, undefined, 28); flat(K, "grass", 134, -32.42, 170.2, -29.7, WALK_Y - 0.012, 2); flat(K, "grass", 170.2, -34, 182, 13.9, WALK_Y - 0.012, 1); flat(K, "grass", 182, -34, FARX1, 33.5, 0.1, 0.5, undefined, 40);
  flat(K, "grass", 77.2, 45.7, 126, 68.8, WALK_Y - 0.012, 3); flat(K, "grass", 126, 45.7, FARX1, 72, 0.1, 0.8, undefined, 40); flat(K, "grass", 126, 72, FARX1, 80, 0.1, 0.5, undefined, 40);
  // the airport's forecourt and the green triangle by the bend
  { const k = K.east; k.rect("pavers", [125.6, 0.151, 14.4], [8.4, 0, 0], [0, 0, -14.2], { lm: 22, off: [125.6, -14.4], noCast: true });
    patch(k, "grass", [[126, -16.2], [126, -27.6], ...edge(B0, -6.6).filter(([x, z]) => z < -16.4 && z > -27.6 && x < 126).reverse(), [118.4, -16.2]], WALK_Y - 0.01, 9); patch(k, "pavers", [[126, -16.2], [134, -16.2], [134, -32.4], ...edge(B0, -6.6).filter(([x, z]) => z < -27.6 && x < 134 && x > 125.5).reverse(), [126, -27.6]], 0.146, 9);
    // the filling station's ground
    k.rect("concrete", [103, 0.143, 12.6], [22.6, 0, 0], [0, 0, -12.4], { lm: 9, noCast: true, tint: [0.55, 0.54, 0.515], off: [3, 5] }); }
  // round the town: meadow up to the trees
  const M: RGB = [0.95, 0.98, 0.9]; flat(K, "grass", FARX0, -50.5, -112, -13, 0.1, 0.6, M, 40); flat(K, "grass", FARX0, -3, -112, 33.5, 0.1, 0.6, M, 40); flat(K, "grass", FARX0, 42.5, -112, 72, 0.1, 0.6, M, 40); flat(K, "grass", FARX0, 80, -4.5, 130, 0.1, 0.6, M, 50); flat(K, "grass", 4.5, 80, FARX1, 130, 0.1, 0.6, M, 50); flat(K, "grass", FARX0, -59.5, -112, -50.5, 0.0, 0.5, M, 40); flat(K, "grass", FARX0, WALL_Z - 0.3, -112, -59.5, 0.035, 0.5, M, 40);
  // ---- the malecón, the sand and the shore
  flat(K, "pavers", -112, WALL_Z + 0.14, 115, -59.66, WALK_Y, 9, undefined, 20); for (let x = -94; x < 115; x += 11) K.beach.extrude("concrete", [x, 0, -59.5], [Math.min(115, x + 11), 0, -59.5], KERB, { tint: PALE, lm: 5 });
  { const q: P2[] = [[115, -59.5], ...harbN.filter(([x, z]) => x > 115 && z > WALL_Z), [123.86, WALL_Z]], i = edge(q, 0.16); for (let j = 1; j < q.length; j++) K.beach.extrude("concrete", [q[j - 1][0], 0, q[j - 1][1]], [q[j][0], 0, q[j][1]], KERB, { tint: PALE, lm: 5 }); patch(K.beach, "pavers", [[115, WALL_Z + 0.14], [i[i.length - 1][0] - 0.12, WALL_Z + 0.14], ...i.slice(1, -1).reverse(), [115, -59.66]], WALK_Y, 6); }
  for (let x = -190; x <= 116; x += 18) { const rows: V3[][] = ([[x === 116 ? -72.6 : WALL_Z, x === 116 ? -0.198 : 0.03], [-68.5, 0.0], [-70.6, -0.05], [-72.4, -0.18], [-75, -0.42], [-80, -0.95]] as const).filter(([z], i) => i === 0 || z < (x === 116 ? -72.6 : WALL_Z)).map(([z, y]) => [[x, y, z], [x + 18, y, z]] as V3[]); K.beach.grid("sand", rows, { lm: x > -114 ? 6 : 0.6, off: [x, 64], noCast: true }); }
  // The narrow shoulder drops to the wash at z -72.4. Shallow spits
  // between the stones come clear of the water as each wave recedes.
  for (let x = 134; x < 182; x += 18) {
    const xs = Array.from({length: 1 + Math.min(18, 182 - x) / 3}, (_, i) => x + i * 3);
    if (x === 134) xs.splice(1, 0, 135);
    const rows: V3[][] = [
      xs.map(u => [u, .016, u === 134 ? -71.77 : -71.98]),
      xs.map(u => [u, u === 134 ? -.18 : -.15 + .034 * Math.sin(u * 1.4) + .014 * Math.cos(u * .51), -72.4]),
      xs.map(u => [u, -.198, -72.6]),
      xs.map(u => [u, -.42, -75]),
      xs.map(u => [u, -.95, -80]),
    ];
    K.beach.grid("sand", rows, {lm: .6, off: [x, 64], noCast: true});
  }
  { const at = (z: number): number => { const i = harbN.findIndex((q) => q[1] <= z), [a, b] = [harbN[i - 1], harbN[i]]; return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]); }; K.beach.grid("sand", ([[WALL_Z + 0.1, 0.03], [-67.4, 0.015], [-68.5, 0], [-70.6, -0.05], [-71.15, -0.09], [-71.77, -0.14]] as const).map(([z, y]) => [[116, y, z], z === -71.77 ? [134, .016, z] : [at(z) + .05, .012, z]] as V3[]).concat([[[116, -.18, -72.4], [134, -.18, -72.4]], [[116, -.198, -72.6], [134, -.198, -72.6]]] as V3[][]), { lm: 4, off: [116, 64], noCast: true }); }
  { let x = -97.2; const ends = (x0: number, x1: number) => { for (const [X, s] of [[x0, -1], [x1, 1]]) K.beach.rect("concrete", [X, -0.1, WALL_Z + s * 0.17], [0, 0, -s * 0.34], [0, 0.54, 0], { tint: hex("#fff4de"), lm: 5 }); }, seg = (x0: number, x1: number) => { ends(x0, x1); for (let a = x0; a < x1 - 0.1; a += 12) { const b = Math.min(x1, a + 12); K.beach.extrude("concrete", [a, 0, WALL_Z], [b, 0, WALL_Z], [[0.17, 0.152], [0.17, 0.44]], { tint: hex("#fff4de"), lm: 5 }); K.beach.extrude("concrete", [b, 0, WALL_Z], [a, 0, WALL_Z], [[0.17, -0.1], [0.17, 0.44]], { tint: hex("#fff4de"), lm: 5 }); K.beach.box("stone", (a + b) / 2, 0.44, WALL_Z, b - a, 0.09, 0.46, { lm: 5, bevel: 0.02, skip: "" }); } }; for (const [a, b] of STEPS) { if (a - x > 0.1) seg(x, a); x = b; K.beach.extrude("concrete", [b, 0, WALL_Z + 0.14], [a, 0, WALL_Z + 0.14], [[0, -0.1], [0, 0.152]], { tint: hex("#fff4de"), lm: 4 }); if (b - a < 4) K.beach.at((a + b) / 2, -0.12, WALL_Z + 0.14, Math.PI, () => { let z = 0, y = 0.21; const w = b - a, c = 0.012, side: P2[] = [[0, 0], [0, y]]; for (const [d, h] of [[0.44, 0.21], [0.34, 0.135]]) { const low = h === 0.21 ? 0.135 : 0, off: P2 = [a + h, h * 7]; K.beach.rect("stone", [-w / 2, h, z + d - c], [w, 0, 0], [0, 0, c - d], { lm: 6, off }); K.beach.grid("stone", [[[-w / 2, h - c, z + d], [w / 2, h - c, z + d]], [[-w / 2, h, z + d - c], [w / 2, h, z + d - c]]], { lm: 3, off }); K.beach.rect("stone", [-w / 2, low, z + d], [w, 0, 0], [0, h - c - low, 0], { lm: 6, off }); side.push([c - z - d, h], [-z - d, h - c], [-z - d, low]); z += d; y = low; } K.beach.poly("stone", [w / 2, 0, 0], [0, 0, -1], [0, 1, 0], side, [], { lm: 5 }); K.beach.poly("stone", [-w / 2, 0, 0], [0, 0, 1], [0, 1, 0], side.map(([u, v]): P2 => [-u, v]).reverse(), [], { lm: 5 }); }); /* (two low steps down to the sand, right from the pavement's edge) */ } seg(x, 124); for (const [a, b] of [[-32.6, -27.4], [-112, SURF_FLOOR.x0], [SURF_FLOOR.x1, -97.2]]) { K.beach.rect("pavers", [a, WALK_Y, WALL_Z + 0.14], [b - a, 0, 0], [0, 0, -0.2], { lm: 5, off: [a, -WALL_Z - 0.14], noCast: true }); K.beach.extrude("concrete", [b, 0, WALL_Z - 0.06], [a, 0, WALL_Z - 0.06], [[0, -0.1], [0, 0.152]], { tint: hex("#fff4de"), lm: 4 }); } }
  // ---- where three streets end at the sea: iron posts along the promenade's edge, so that nobody drives on; wedges at the kerb where cars go up to the pumps and to the car hire's yard
  for (const [x, w] of [[0, 9], [-70, 8], [70, 8]]) { const n = Math.round(w / 1.6); for (let i = 0; i <= n; i++) K.beach.lathe("steel", x - w / 2 + (i * w) / n, WALK_Y, -60.05, [[0.085, 0], [0.085, 0.05], [0.055, 0.09], [0.05, 0.62], [0.066, 0.65], [0.066, 0.69], [0.045, 0.72], [0.062, 0.78], [0.05, 0.84], [0, 0.865]], 12, { tint: [0.055, 0.06, 0.06], lm: 5 }); }
  { const wedge = (k: Kit, a: P2, b: P2) => { const l = left(a, b), P = (q: P2, o: number, y: number): V3 => [q[0] - l[0] * o, y, q[1] - l[1] * o], d: P2 = [l[1] * -0.28, l[0] * 0.28], A: P2 = [a[0] + d[0], a[1] + d[1]], B: P2 = [b[0] - d[0], b[1] - d[1]]; k.grid("concrete", [[P(a, 0.52, 0.022), P(b, 0.52, 0.022)], [P(A, 0.47, 0.036), P(B, 0.47, 0.036)], [P(A, 0.012, 0.142), P(B, 0.012, 0.142)]], { lm: 8, noCast: true, tint: [0.88, 0.86, 0.82] }); for (const [q, Q, f] of [[a, A, false], [b, B, true]] as [P2, P2, boolean][]) k.grid("concrete", [[P(q, 0.52, 0.022), P(q, 0.0, 0.022)], [P(Q, 0.47, 0.036), P(Q, 0.012, 0.142)]], { lm: 6, noCast: true, tint: [0.88, 0.86, 0.82], flip: f }); };
    wedge(K.east, [109.2, -3], [104.4, -3]); wedge(K.east, [74, 15.6], [74, 20.4]); }
  paint(K);
}
const parkLawn = (): P2[] => { const N = edge(B0, 6.6).filter(([x, z]) => x > 101 && z < -16.2 && x < 150), S = edge(B1, -6.1).filter(([x]) => x > 115.5 && x < 150); return [[77.2, -16.1], [Math.max(101, N[0][0] - 1.4), -16.1], ...N, [150, -45.6], [150, -61.4], ...S.reverse(), [115.9, -49.1], [115.9, -47.3], [77.2, -47.3]]; };

/** Zebra crossings, middle lines, the give-way lines. */
export function crosswalk(K: Kits,x: number, z: number, along: "x" | "z", w: number, len = 2.6) { const n = Math.floor(w / 1.0); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.0; if (along === "x") stripe(K, [x - len / 2, z + o], [x + len / 2, z + o], 0.5, WHITE); else stripe(K, [x + o, z - len / 2], [x + o, z + len / 2], 0.5, WHITE); } };
function paint(K: Kits) {
  for (const [z, w] of EW) for (const [x, q] of NS) { if (x !== 0 && z === 76 && x > 0) void 0; for (const s of [-1, 1]) { const X = x + s * (q / 2 + 1.9); if (!(z === -8 && x === 70 && s > 0)) crosswalk(K,X, z, "x", w - 0.8); else crosswalk(K,X, z, "x", w - 0.8); const Z = z + s * (w / 2 + 1.9); if (z === -55 && s < 0) continue; if (z === 76 && s > 0 && x !== 0) continue; crosswalk(K,x, Z, "z", q - 0.8); } }
  crosswalk(K,100.2, -8, "x", 9.2);
  const dash = (a: P2, b: P2) => { if (ADOQUIN.some(([p, q, r, t]) => (a[0] + b[0]) / 2 > p && (a[0] + b[0]) / 2 < r && (a[1] + b[1]) / 2 > q && (a[1] + b[1]) / 2 < t)) return; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 6); for (let i = 0; i < n; i++) { const t = (i * 6 + 1.5) / L, u = (i * 6 + 4.3) / L; stripe(K, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], 0.14, LINE); } };
  for (const [z, , x0, x1] of EW) { const c = [x0, -79, -61, -9.5, 9.5, 61, 79, z === -8 ? 98 : z === -55 ? 114 : x1]; for (let i = 0; i + 1 < c.length; i += 2) dash([c[i], z], [c[i + 1], z]); }
  for (const [x, , z0, z1] of NS) { const c = [-46, -17.5, 1.5, 29, 47, 67.5, 84.5, z1]; for (let i = 0; i + 1 < c.length; i += 2) if (c[i + 1] - c[i] > 6 && c[i] >= z0 && c[i + 1] <= z1 + 0.1) dash([x, c[i]], [x, c[i + 1]]); }
  const along = (p: P2[], from: number) => { let s = 0; for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (l > 12) { dash(p[i - 1], [Math.min(200, p[i][0]), p[i][1]]); continue; } s += l; if (s > from && Math.floor(s / 3) % 2) stripe(K, p[i - 1], p[i], 0.14, LINE, p === B0 && p[i - 1][1] > -13.2 ? ROAD_Y - 0.6 : ROAD_Y); } }; /* (the bend's line begins outside the avenue: its first piece lies under the road, so that every other piece keeps its place in the light's picture) */ along(B0, 7); along(B1, 3); along(B2, 1);
  void rng;
}

const near = (p: P2[], x: number, z: number) => { let d = 1e9; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1))); d = Math.min(d, Math.hypot(x - a - (c - a) * u, z - b - (e - b) * u)); } return d; };
const ROUND: P2[] = [...innS, ...[...pointN].reverse()], within = (p: P2[], x: number, z: number) => { let inn = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inn = !inn; } return inn; };
/** Is it roadway here? */
export function onRoad(x: number, z: number): boolean {
  if (x < -94 && x > -112 && z < -30 && z > -59.5) return within(ROUND, x, z); if (x <= -112 && x > -190 && Math.abs(z + 35) < 4.5) return true;
  if (z > -13 && z < -3 && x > -112 && x < 131.4) return true; if (x > 100 && near(B0, x, z) < 5) return true; if (x > 114 && near(B1, x, z) < 4.5) return true;
  if (EW.some(([c, w, a, b]) => Math.abs(z - c) < w / 2 && x > (c === -55 ? a : a - 80) && x < (c === -8 ? 101 : c === -55 ? 115 : b + 40))) return true; return NS.some(([c, w, a, b]) => Math.abs(x - c) < w / 2 && z > a - 1 && z < b + 30);
}
/** The lighthouse island and its jetty (rocks.ts). */
const isle = (x: number, z: number): number | null => (z > -80 || x < JETTY[0] || x > 119.5 ? null : x < JETTY[2] && z > JETTY[1] && z < JETTY[3] ? JETTY[4] : onIsle(x, z) ? ISLE_Y : null);
/** The ground's height, for feet and camera. */
export function groundY(x: number, z: number): number {
  const on = isle(x, z); if (on !== null) return on;
  if (x < -112 && isWest(x, z)) return base(x, z); // (the meadow, the cenote, the ruins: west/)
  const kd = Math.hypot(x - 30, z + 30); if (kd < 4.3) return 1.15; if (Math.abs(x - 30) < 1.6 && z > -25.9 && z < -23.8) return 1.15 - (z + 25.9) * 0.475; // the kiosco and its steps
  if (x > SURF_FLOOR.x0 && x < SURF_FLOOR.x1 && z > SURF_FLOOR.z0 && z < SURF_FLOOR.z1) return SURF_FLOOR.y; // (the surf school's floor)
  if (z < WALL_Z) { if (x > -40.6 && x < -19.4 && z < -68.5) return z < -71.6 && (x < -31.6 || x > -28.4) && z > -74 ? 0.2 : 0.32; if (x > -31.5 && x < -28.5) return 0.3; return z > -68.5 ? 0.03 + (z - WALL_Z) * 0.014 : z > -70.6 ? (z + 68.5) * 0.024 : z > -72.4 ? -0.05 + (z + 70.6) * 0.072 : -0.18 + (z + 72.4) * 0.09; } if (x > -31.5 && x < -28.5 && z < -64) return 0.3;
  return onRoad(x, z) ? ROAD_Y : rampY(x, z);
}
