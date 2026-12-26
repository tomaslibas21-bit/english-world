// Puts the realistic town together: ground, buildings and what stands in the streets, each part of town with a light
// map of its own; near things in full detail, far ones without their small parts.
import * as THREE from "three";
import { PACE } from "../pace";
import { THRIFT } from "../thrift";
import { atOnce } from "../turns";
import { byHouse, glassMaterial, mirrorMaps } from "./glass";
import { SKETCH, SKETCH_FINE } from "../kit";
import { drawList } from "../cast/coarse";
import { WHOLE, squared } from "../squares";
import { FINE, HURRY, materials, type Look, type Tier, paneMaterial } from "../materials";
import { ZONES, type Zone } from "./ground";
import type { Sign } from "./parts";
import type { Town } from "./shapes";

const W2 = "#f6ecd6";
/** The airport's own boards. */
export const AIRPORT_SIGNS: Sign[] = [
  { p: [133.86, 7.218, -8], rot: -Math.PI / 2, w: 9.4, h: 1.426, /* (up to the ledge: over the tops of the two windows behind it) */ text: "Aeropuerto de Puerto Colibrí", bg: W2, fg: "#1f3d44", edge: "#b5482f" },
  { p: [125.926, 2.64, 0.95], rot: -Math.PI / 2, w: 1.46, h: 0.52, text: "SITIO", sub: "DE TAXIS", bg: "#15704c", fg: "#ffffff", edge: "#f4f1e8" }, { p: [125.974, 2.64, 0.95], rot: Math.PI / 2, w: 1.46, h: 0.52, text: "SITIO", sub: "DE TAXIS", bg: "#15704c", fg: "#ffffff", edge: "#f4f1e8" },
];
/** The pictures of the town's light are written this much lighter than the rooms' (tools/real/light.py: 2.0736 squared), so that dark walls have finer steps. */
const TOWN_LIGHT = 4.3;
/** The town's shapes (shapes.ts) as meshes, each part of town with its own light. */
export const townMeshes = (T: Town, look: Look, lights: Partial<Record<Zone | "all", THREE.Texture | null>>, clouds: THREE.Texture | null = null): THREE.Group => atOnce(townParts(T, look, lights, clouds));
/** (bit by bit) */
export function* townParts(T: Town, look: Look, lights: Partial<Record<Zone | "all", THREE.Texture | null>>, clouds: THREE.Texture | null = null): Generator<void, THREE.Group> {
  yield* mirrorMaps(); let n = 0; const g = new THREE.Group(); g.name = "real-town"; g.userData.stat = T.stat;
  for (const z of [...ZONES, "all"] as const) { if (!T.lumps.some((l) => l.z === z)) continue; const mats = materials({ ...look, lightMap: lights[z] ?? null, lightFine: TOWN_LIGHT }), glass = glassMaterial(look, clouds), pane = paneMaterial(look);
    for (const l of T.lumps) { if (l.z !== z) continue; const G = new THREE.BufferGeometry(), [x, y, u, r] = l.ball; for (const [k, a, n, unit, half] of l.at) { if (k === "lot") byHouse(a as Float32Array); G.setAttribute(k, half ? new THREE.Float16BufferAttribute(a as Uint16Array, n, unit) : new THREE.BufferAttribute(a, n, unit)); } G.setIndex(new THREE.BufferAttribute(l.x, 1)); if (l.lists) G.userData.lists = l.lists; G.setDrawRange(...l.range); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, u), r);
      const m = new THREE.Mesh(G, l.mat === "glass" ? glass : l.mat === "pane" ? pane : mats(l.mat)); m.name = l.name; m.castShadow = l.cast; m.receiveShadow = true; m.matrixAutoUpdate = false; if (l.fine) m.userData.fine = true; if (l.sq) { m.userData.squares = (l.sq.parts?.reduce((a, q) => a + q.S.box.length, 0) ?? l.sq.box.length) / 6; squared(m, l.sq); } g.add(m); if (++n % 30 === 0) yield; } }
  if (THRIFT.on) T.lumps = []; /* (the meshes have their numbers now, until the card has them: kept here as well they were 107 MB that nobody asks for again) */ return g;
}
/** Small parts only near the eye (they go out softly before they are left out: materials.ts FINE). */
export class Detail {
  private list: { o: THREE.Object3D; c: THREE.Vector3; r: number; from: number; to: number }[] = []; private far: { g: THREE.BufferGeometry; c: THREE.Vector3; r: number; k: number; at: readonly (readonly [number, number, number])[] }[] = [];
  /** whether what is far away is drawn with fewer triangles (kit.ts SKETCH) */ sketch: boolean;
  constructor(tier: Tier, g: THREE.Object3D) { this.sketch = tier === "phone"; const R = FINE[tier][1]; g.traverse((o) => { const G = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (G?.userData.lists) { if (!G.boundingSphere) G.computeBoundingSphere(); this.far.push({ g: G, c: G.boundingSphere!.center.clone().applyMatrix4(o.matrixWorld), r: G.boundingSphere!.radius, k: 0, at: o.userData.fine ? SKETCH_FINE : SKETCH }); } const m = o as THREE.Mesh, u = o.userData as { fine?: boolean; near?: number; far?: number }; if (!m.isMesh || !(u.fine || u.near !== undefined || u.far !== undefined)) return; const s = (o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh).boundingSphere! : (m.geometry.boundingSphere ?? (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere!)); this.list.push({ o, c: s.center.clone().applyMatrix4(o.matrixWorld), r: s.radius, from: u.far ?? 0, to: u.fine ? R : (u.near ?? Infinity) }); }); }
  /** `u.near`: shown when nearer than that; `u.far`: shown when farther (measured to the middle of the group) */
  update(eye: THREE.Vector3, /** how fast one goes by (0 to 1, by car): then what is far off may be simpler sooner */ hurry = WHOLE.hurry, /** how large a point of the picture is, against an upright phone's */ dot = WHOLE.dot) { WHOLE.on = false; WHOLE.hurry = hurry; WHOLE.dot = dot; WHOLE.reach = PACE.reach; WHOLE.eye.copy(eye); const sk = this.sketch ? 1 : PACE.reach >= 1 ? 0 : PACE.reach > 0.7 ? 1.4 : 1; /* (computers: only in the lower steps of quality) */ for (const q of this.far) { const d = (Math.hypot(eye.x - q.c.x, eye.y - q.c.y, eye.z - q.c.z) - q.r) * (1 + 0.9 * hurry) * dot; let k = 0; if (sk) while (k < q.at.length && d > q.at[k][0] * sk * (k < q.k ? 0.95 : 1)) k++; if (k !== q.k) drawList(q.g, (q.k = k)); } for (const q of this.list) { const d = Math.hypot(eye.x - q.c.x, eye.z - q.c.z), near = Math.max(0, d - q.r); q.o.visible = q.from ? d >= q.from && d < q.to : q.to === Infinity || (q.o.userData.fine ? near * (1 + 0.7 * hurry) < q.to * PACE.reach : d < q.to); } HURRY.value = 1 + 0.7 * hurry; }
  all(on: boolean) { WHOLE.on = true; for (const q of this.list) q.o.visible = on; for (const q of this.far) if (q.k) drawList(q.g, (q.k = 0)); }
}
