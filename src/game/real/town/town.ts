// Puts the realistic town together: ground, buildings and what stands in the streets, each part of town with a light
// map of its own; near things in full detail, far ones without their small parts.
import * as THREE from "three";
import { PACE } from "../pace";
import { glassMaterial } from "./glass";
import { Kit, SKETCH, SKETCH_FINE } from "../kit";
import { drawList } from "../cast/coarse";
import { WHOLE } from "../squares";
import { THRIFT, cells } from "../thrift";
import { FINE, HURRY, materials, type Look, type Tier, paneMaterial } from "../materials";
import { buildAirport } from "../street";
import { BLOOMS, CLIMBERS, PEGS, buildBuildings } from "./buildings";
import { buildCentre } from "./centre";
import { buildEdge } from "./edge";
import { buildWest } from "./west";
import { ZONES, buildGround, type Kits, type Zone } from "./ground";
import { AIRS, FLAGS, SIGNS, STRINGS, type Sign } from "./parts";
import { noPatina } from "./patina";
import { IN as FAR_IN } from "../far/plan";
import { BUCKETS, PAPEL, POND, POOL, TOWN_POTS, buildProps } from "./props";

const W2 = "#f6ecd6";
/** The airport's own boards. */
export const AIRPORT_SIGNS: Sign[] = [
  { p: [133.86, 7.08, -8], rot: -Math.PI / 2, w: 9.4, h: 1.15, text: "Aeropuerto de Puerto Colibrí", bg: W2, fg: "#1f3d44", edge: "#b5482f" },
  { p: [125.926, 2.64, 0.95], rot: -Math.PI / 2, w: 1.46, h: 0.52, text: "SITIO", sub: "DE TAXIS", bg: "#15704c", fg: "#ffffff", edge: "#f4f1e8" }, { p: [125.974, 2.64, 0.95], rot: Math.PI / 2, w: 1.46, h: 0.52, text: "SITIO", sub: "DE TAXIS", bg: "#15704c", fg: "#ffffff", edge: "#f4f1e8" },
];
export function buildTown(more: (K: Kits) => void = () => {}): Kits {
  for (const l of [AIRS, FLAGS, STRINGS, PEGS, SIGNS, BLOOMS, CLIMBERS, BUCKETS, PAPEL, POND, POOL, TOWN_POTS]) l.length = 0; noPatina(); // (the page can build it twice)
  const K = Object.fromEntries(ZONES.map((z) => { const k = new Kit(); k.edge = 0.3; return [z, k]; })) as Kits; buildGround(K); buildAirport(K.east); buildBuildings(K); buildProps(K); buildCentre(K.centre); buildWest(K.west); buildEdge(K.south); more(K); return K;
}
/** West of the town's edge lies the way to the cenote and the ruins (west/), with ground of its own: the streets and the
 *  meadow that ran on there are cut off at the edge. (After `pack`: the light maps stay as they are.) */
const EDGE = -112;
function openWest(K: Kits) {
  for (const z of ["west", "beach"] as const) for (const p of K[z].pieces) {
    const n = p.pos.length / 3; if (n !== 4 || !/^(asphalt|grass|concrete|mark)$/.test(p.mat)) continue; let x0 = 1e9, x1 = -1e9, c = 0; for (let i = 0; i < 4; i++) { x0 = Math.min(x0, p.pos[i * 3]); x1 = Math.max(x1, p.pos[i * 3]); c += p.pos[i * 3 + 2] / 4; }
    if (x0 > EDGE - 0.01 || c < -88 || c > 33) continue; if (x1 < EDGE + 0.01) { p.o = { ...p.o, gone: true }; continue; }
    const k = (EDGE - x0) / (x1 - x0); for (let i = 0; i < 4; i++) if (p.pos[i * 3] < EDGE) { const j = i ^ 1, q = Math.abs(p.pos[j * 3 + 2] - p.pos[i * 3 + 2]) < 0.01 ? j : i ^ 2; p.pos[i * 3] = EDGE; for (const a of [p.uv, p.st]) for (const e of [0, 1]) a[i * 2 + e] += (a[q * 2 + e] - a[i * 2 + e]) * k; }
  }
}
/** The town's flat pieces that ran on east and south end where the country beyond begins (far/), with ground, roads and shore of its own. (After `pack`, too.) */
/** (calle Hidalgo bends away from here on: far/plan.ts) */
const WEST38 = -143;
function openFar(K: Kits) {
  for (const z of ZONES) for (const p of K[z].pieces) {
    const n = p.pos.length / 3; if (n !== 4 && !(p.mat === "sand" && p.pos[0] > FAR_IN.x1 - 20) || p.o.gone || !/^(asphalt|grass|concrete|mark|sand)$/.test(p.mat)) continue; if (p.mat === "grass" && p.pos.every((v, i) => (i % 3 === 0 ? v > 125.9 : i % 3 === 2 ? v > 71.9 && v < 80.1 : true))) { p.o = { ...p.o, gone: true }; continue; } /* (here the southern street goes on) */ if (z === "west" && /asphalt|mark/.test(p.mat) && p.pos[2] > 33 && p.pos.every((v, i) => i % 3 !== 0 || v < -112)) { let hi = -1e9; for (let i = 0; i < n; i++) hi = Math.max(hi, p.pos[i * 3]); if (hi < WEST38) { p.o = { ...p.o, gone: true }; continue; } } for (const [c, e] of [[0, FAR_IN.x1], [2, FAR_IN.z1]] as const) {
      let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, p.pos[i * 3 + c]); hi = Math.max(hi, p.pos[i * 3 + c]); } if (hi < e + 0.01) continue; if (lo > e - 0.01) { p.o = { ...p.o, gone: true }; break; }
      // (each point beyond the line goes back along the edge that leads there)
      for (let i = 0; i < n; i++) { const q = p.pos[i * 3 + c]; if (q <= e) continue; let j = -1; for (const o of [i ^ 1, i ^ 2, i - 1, i + 1]) if (o >= 0 && o < n && p.pos[o * 3 + c] <= e && Math.abs(p.pos[o * 3 + 2 - c] - p.pos[i * 3 + 2 - c]) < 0.05) { j = o; break; } if (j < 0) { p.pos[i * 3 + c] = e; continue; } const k = (q - e) / (q - p.pos[j * 3 + c]); for (const [a, w] of [[p.pos, 3], [p.uv, 2], [p.st, 2]] as const) for (let d = 0; d < w; d++) a[i * w + d] += (a[j * w + d] - a[i * w + d]) * k; }
    }
  }
}
/** One mesh a material, a part of town and a square of `cell` metres. */
export function townMeshes(K: Kits, look: Look, lights: Partial<Record<Zone, THREE.Texture | null>>, cell: number, clouds: THREE.Texture | null = null): THREE.Group {
  const g = new THREE.Group(); g.name = "real-town"; const stat: Record<string, unknown> = {};
  const packed = Object.fromEntries(ZONES.map((z) => [z, K[z].pack(2048)])) as Record<Zone, { scale: number; used: number }>; openWest(K); openFar(K);
  for (const z of ZONES) { const p = packed[z], mats = materials({ ...look, lightMap: lights[z] ?? null }), glass = glassMaterial(look, clouds), pane = paneMaterial(look), q = K[z].build((n) => (n === "glass" ? glass : n === "pane" ? pane : mats(n)), 2048, cell, look.tier === "phone", false, THRIFT.on); stat[z] = [K[z].pieces.length, +p.scale.toFixed(2), Math.round(q.children.reduce((a, o) => a + (o as THREE.Mesh).geometry.index!.count / 3, 0))]; g.add(...q.children.flatMap((o) => (look.tier === "phone" && o.userData.fine && !o.userData.squares && (o as THREE.Mesh).geometry.index!.count > 21000 ? cells(o as THREE.Mesh, 22) : [o]))); } // (phones: the heaviest of the small things in smaller squares, so that only those near by and in the picture are drawn)
  g.userData.stat = stat; return g;
}
/** Small parts only near the eye (they go out softly before they are left out: materials.ts FINE). */
export class Detail {
  private list: { o: THREE.Object3D; c: THREE.Vector3; r: number; from: number; to: number }[] = []; private far: { g: THREE.BufferGeometry; c: THREE.Vector3; r: number; k: number; at: readonly (readonly [number, number, number])[] }[] = [];
  /** whether what is far away is drawn with fewer triangles (kit.ts SKETCH) */ sketch: boolean;
  constructor(tier: Tier, g: THREE.Object3D) { this.sketch = tier === "phone"; const R = FINE[tier][1]; g.traverse((o) => { const G = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (G?.userData.lists) { if (!G.boundingSphere) G.computeBoundingSphere(); this.far.push({ g: G, c: G.boundingSphere!.center.clone().applyMatrix4(o.matrixWorld), r: G.boundingSphere!.radius, k: 0, at: o.userData.fine ? SKETCH_FINE : SKETCH }); } const m = o as THREE.Mesh, u = o.userData as { fine?: boolean; near?: number; far?: number }; if (!m.isMesh || !(u.fine || u.near !== undefined || u.far !== undefined)) return; const s = (o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh).boundingSphere! : (m.geometry.boundingSphere ?? (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere!)); this.list.push({ o, c: s.center.clone().applyMatrix4(o.matrixWorld), r: s.radius, from: u.far ?? 0, to: u.fine ? R : (u.near ?? Infinity) }); }); }
  /** `u.near`: shown when nearer than that; `u.far`: shown when farther (measured to the middle of the group) */
  update(eye: THREE.Vector3, /** how fast one goes by (0 to 1, by car): then what is far off may be simpler sooner */ hurry = WHOLE.hurry, /** how large a point of the picture is, against an upright phone's */ dot = WHOLE.dot) { WHOLE.on = false; WHOLE.hurry = hurry; WHOLE.dot = dot; WHOLE.reach = PACE.reach; WHOLE.eye.copy(eye); const sk = this.sketch ? 1 : PACE.reach === 1 ? 0 : PACE.reach > 0.7 ? 1.4 : 1; /* (computers: only in the lower steps of quality) */ for (const q of this.far) { const d = (Math.hypot(eye.x - q.c.x, eye.y - q.c.y, eye.z - q.c.z) - q.r) * (1 + 0.9 * hurry) * dot; let k = 0; if (sk) while (k < q.at.length && d > q.at[k][0] * sk * (k < q.k ? 0.95 : 1)) k++; if (k !== q.k) drawList(q.g, (q.k = k)); } for (const q of this.list) { const d = Math.hypot(eye.x - q.c.x, eye.z - q.c.z), near = Math.max(0, d - q.r); q.o.visible = q.from ? d >= q.from && d < q.to : q.to === Infinity || (q.o.userData.fine ? near * (1 + 0.7 * hurry) < q.to * PACE.reach : d < q.to); } HURRY.value = 1 + 0.7 * hurry; }
  all(on: boolean) { WHOLE.on = true; for (const q of this.list) q.o.visible = on; for (const q of this.far) if (q.k) drawList(q.g, (q.k = 0)); }
}
