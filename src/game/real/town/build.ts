// All the town's shapes, as pieces with a place in the light map: ground, buildings and what stands in the streets. Pure arithmetic: it runs beside the page (worker.ts), on the page where that isn't
// possible, and in the tools without any page.
import { Kit } from "../kit";
import { IN as FAR_IN } from "../far/plan";
import { PALMS, onSand } from "../green/where";
import { buildAirport } from "../street";
import { buildBuildings } from "./buildings";
import { buildCentre } from "./centre";
import { buildEdge } from "./edge";
import { ZONES, buildGround, zoneOf, type Kits } from "./ground";
import { blank } from "./lists";
import { buildProps } from "./props";
import { buildWest } from "./west";

/** The earth at the palms' feet (the trees themselves are no part of the town's light: green/look.ts lights them). */
function trunks(K: Kits) { for (const [x, z] of PALMS) if (!onSand(z)) K[zoneOf(x, z)].lathe("soil", x, 0.156, z, [[0.62, 0], [0.4, 0.03], [0, 0.05]], 12, { lm: 5, noCast: true }); }
/** The whole town as pieces, each part in a kit of its own; on its way the lists of lists.ts are filled. */
export function buildTown(): Kits {
  blank(); // (it can be built twice)
  const K = Object.fromEntries(ZONES.map((z) => { const k = new Kit(); k.edge = 0.3; return [z, k]; })) as Kits; buildGround(K); buildAirport(K.east); buildBuildings(K); buildProps(K); buildCentre(K.centre); buildWest(K.west); buildEdge(K.south); trunks(K); return K;
}
/** West of the town's edge lies the way to the cenote and the ruins (west/), with ground of its own: the streets and the
 *  meadow that ran on there are cut off at the edge. (After `pack`: the light maps stay as they are.) */
const EDGE = -112;
export function openWest(K: Kits) {
  for (const z of ["west", "beach"] as const) for (const p of K[z].pieces) {
    const n = p.pos.length / 3; if (n !== 4 || !/^(asphalt|grass|concrete|mark)$/.test(p.mat)) continue; let x0 = 1e9, x1 = -1e9, c = 0; for (let i = 0; i < 4; i++) { x0 = Math.min(x0, p.pos[i * 3]); x1 = Math.max(x1, p.pos[i * 3]); c += p.pos[i * 3 + 2] / 4; }
    if (x0 > EDGE - 0.01 || c < -88 || c > 33) continue; if (x1 < EDGE + 0.01) { p.o = { ...p.o, gone: true }; continue; }
    const k = (EDGE - x0) / (x1 - x0); for (let i = 0; i < 4; i++) if (p.pos[i * 3] < EDGE) { const j = i ^ 1, q = Math.abs(p.pos[j * 3 + 2] - p.pos[i * 3 + 2]) < 0.01 ? j : i ^ 2; p.pos[i * 3] = EDGE; for (const a of [p.uv, p.st]) for (const e of [0, 1]) a[i * 2 + e] += (a[q * 2 + e] - a[i * 2 + e]) * k; }
  }
}
/** The town's flat pieces that ran on east and south end where the country beyond begins (far/), with ground, roads and shore of its own. (After `pack`, too.) */
/** (calle Hidalgo bends away from here on: far/plan.ts) */
const WEST38 = -143;
export function openFar(K: Kits) {
  for (const z of ZONES) for (const p of K[z].pieces) {
    const n = p.pos.length / 3; if (n !== 4 && !(p.mat === "sand" && p.pos[0] > FAR_IN.x1 - 20) || p.o.gone || !/^(asphalt|grass|concrete|mark|sand)$/.test(p.mat)) continue; if (p.mat === "grass" && p.pos.every((v, i) => (i % 3 === 0 ? v > 125.9 : i % 3 === 2 ? v > 71.9 && v < 80.1 : true))) { p.o = { ...p.o, gone: true }; continue; } /* (here the southern street goes on) */ if (z === "west" && /asphalt|mark/.test(p.mat) && p.pos[2] > 33 && p.pos.every((v, i) => i % 3 !== 0 || v < -112)) { let hi = -1e9; for (let i = 0; i < n; i++) hi = Math.max(hi, p.pos[i * 3]); if (hi < WEST38) { p.o = { ...p.o, gone: true }; continue; } } for (const [c, e] of [[0, FAR_IN.x1], [2, FAR_IN.z1]] as const) {
      let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, p.pos[i * 3 + c]); hi = Math.max(hi, p.pos[i * 3 + c]); } if (hi < e + 0.01) continue; if (lo > e - 0.01) { p.o = { ...p.o, gone: true }; break; }
      // (each point beyond the line goes back along the edge that leads there)
      for (let i = 0; i < n; i++) { const q = p.pos[i * 3 + c]; if (q <= e) continue; let j = -1; for (const o of [i ^ 1, i ^ 2, i - 1, i + 1]) if (o >= 0 && o < n && p.pos[o * 3 + c] <= e && Math.abs(p.pos[o * 3 + 2 - c] - p.pos[i * 3 + 2 - c]) < 0.05) { j = o; break; } if (j < 0) { p.pos[i * 3 + c] = e; continue; } const k = (q - e) / (q - p.pos[j * 3 + c]); for (const [a, w] of [[p.pos, 3], [p.uv, 2], [p.st, 2]] as const) for (let d = 0; d < w; d++) a[i * w + d] += (a[j * w + d] - a[i * w + d]) * k; }
    }
  }
}
