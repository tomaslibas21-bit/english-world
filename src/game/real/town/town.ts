// Puts the realistic town together: ground, buildings and what stands in the streets, each part of town with a light
// map of its own; near things in full detail, far ones without their small parts.
import * as THREE from "three";
import { Kit } from "../kit";
import { FINE, glassMaterial, materials, type Look, type Tier, paneMaterial, looseMaterial } from "../materials";
import { buildAirport } from "../street";
import { BLOOMS, CLIMBERS, buildBuildings } from "./buildings";
import { ZONES, buildGround, type Kits, type Zone } from "./ground";
import { SIGNS, type Sign } from "./parts";
import { BUCKETS, PAPEL, POND, POOL, TOWN_POTS, buildProps } from "./props";

const W2 = "#f6ecd6";
/** The airport's own boards. */
export const AIRPORT_SIGNS: Sign[] = [
  { p: [133.86, 7.08, -8], rot: -Math.PI / 2, w: 9.4, h: 1.15, text: "Aeropuerto de Puerto Colibrí", bg: W2, fg: "#1f3d44", edge: "#b5482f" },
  { p: [125.926, 2.64, 0.95], rot: -Math.PI / 2, w: 1.46, h: 0.52, text: "SITIO", sub: "DE TAXIS", bg: "#15704c", fg: "#ffffff", edge: "#f4f1e8" }, { p: [125.974, 2.64, 0.95], rot: Math.PI / 2, w: 1.46, h: 0.52, text: "SITIO", sub: "DE TAXIS", bg: "#15704c", fg: "#ffffff", edge: "#f4f1e8" },
];
export function buildTown(more: (K: Kits) => void = () => {}): Kits {
  for (const l of [SIGNS, BLOOMS, CLIMBERS, BUCKETS, PAPEL, POND, POOL, TOWN_POTS]) l.length = 0; // (the page can build it twice)
  const K = Object.fromEntries(ZONES.map((z) => [z, new Kit()])) as Kits; buildGround(K); buildAirport(K.east); buildBuildings(K); buildProps(K); more(K); return K;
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
/** One mesh a material, a part of town and a square of `cell` metres. */
export function townMeshes(K: Kits, look: Look, lights: Partial<Record<Zone, THREE.Texture | null>>, cell: number): THREE.Group {
  const g = new THREE.Group(); g.name = "real-town"; const stat: Record<string, unknown> = {};
  const packed = Object.fromEntries(ZONES.map((z) => [z, K[z].pack(2048)])) as Record<Zone, { scale: number; used: number }>; openWest(K);
  for (const z of ZONES) { const p = packed[z], mats = materials({ ...look, lightMap: lights[z] ?? null }), glass = glassMaterial(look), pane = paneMaterial(look), q = K[z].build((n) => (n === "glass" ? glass : n === "pane" ? pane : mats(n)), 2048, cell); stat[z] = [K[z].pieces.length, +p.scale.toFixed(2), Math.round(q.children.reduce((a, o) => a + (o as THREE.Mesh).geometry.index!.count / 3, 0))]; g.add(...q.children); }
  // (the kiosk's little top roof from below, and its drum from inside: they have no light of their own in the maps)
  const wood = looseMaterial(look, { color: "#8a6444", roughness: 0.9, envMapIntensity: 0.42, side: THREE.DoubleSide }, undefined, "lid"), lid = new THREE.Mesh(new THREE.CircleGeometry(1.76, 8).rotateX(Math.PI / 2), wood), drum = new THREE.Mesh(new THREE.CylinderGeometry(1.235, 1.235, 0.64, 8, 1, true).rotateY(Math.PI / 2), wood); lid.position.set(30, 7.105, -30); drum.position.set(30, 6.79, -30); const rim = new THREE.Mesh(new THREE.RingGeometry(1.08, 1.34, 8, 1, Math.PI / 8).rotateX(Math.PI / 2), wood); rim.position.set(30, 6.555, -30); lid.name = drum.name = rim.name = "real-lid"; g.add(lid, drum, rim);
  g.userData.stat = stat; return g;
}
/** Small parts only near the eye (they go out softly before they are left out: materials.ts FINE). */
export class Detail {
  private list: { o: THREE.Object3D; c: THREE.Vector3; r: number; from: number; to: number }[] = [];
  constructor(tier: Tier, g: THREE.Object3D) { const R = FINE[tier][1]; g.traverse((o) => { const m = o as THREE.Mesh, u = o.userData as { fine?: boolean; near?: number; far?: number }; if (!m.isMesh || !(u.fine || u.near !== undefined || u.far !== undefined)) return; const s = (o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh).boundingSphere! : (m.geometry.boundingSphere ?? (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere!)); this.list.push({ o, c: s.center.clone().applyMatrix4(o.matrixWorld), r: s.radius, from: u.far ?? 0, to: u.fine ? R : (u.near ?? Infinity) }); }); }
  /** `u.near`: shown when nearer than that; `u.far`: shown when farther (measured to the middle of the group) */
  update(eye: THREE.Vector3) { for (const q of this.list) { const d = Math.hypot(eye.x - q.c.x, eye.z - q.c.z), near = Math.max(0, d - q.r); q.o.visible = q.from ? d >= q.from && d < q.to : q.to === Infinity || (q.o.userData.fine ? near < q.to : d < q.to); } }
  all(on: boolean) { for (const q of this.list) q.o.visible = on; }
}
