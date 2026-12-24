// The ruins' iguanas: the town's own animal (life/), lying on hot stones where the game has them, and two more: they soak up the sun, look
// round, push themselves up and nod; on the wall and the terrace they go a few quick steps. Pepe, the one Rosario tells of, never leaves his stone.
import * as THREE from "three";
import type { Field } from "../person";
import type { Tier } from "../materials";
import { creep, lazy, type Creep } from "../life/crawl";
import { herd } from "../life/kinds";
import { drift, near, ss, turnTo } from "../life/legs";
import { chance } from "../life/yard";
import { Shade, loadZoo, type Beast } from "../life/zoo";

/** Green like Pepe, grey, sand-coloured; their bands; their bellies. */
const COLOURS = [[0x76804e, 0x2f3422, 0xa9a67c], [0x86836f, 0x3a3b32, 0xb3ad95], [0x8d8262, 0x443d2c, 0xb8ab88]];
/** Where one lies (town's metres), the height of what it lies on, which way it looks, its size, how far it may go (m, along the way it looks). */
export interface Spot { x: number; y: number; z: number; h: number; size: number; roam?: number; tint?: number }
export interface Iguanas { group: THREE.Group; shade: THREE.Object3D; update(dt: number, cam: THREE.PerspectiveCamera, me: THREE.Vector3): void; dispose(): void }
export async function makeIguanas(url: string, tier: Tier, field: Field | undefined, L: Spot[]): Promise<Iguanas> {
  const zoo = await loadZoo(url), H = herd(zoo, "iguana", tier, field, L.length), group = new THREE.Group(), shade = new Shade(tier === "pc" ? 3000 : 1800, tier === "pc" ? 5000 : 3000), see = new THREE.Frustum(), m = new THREE.Matrix4(); group.name = "real-w-iguanas"; group.add(H.group, shade.under);
  const all = L.map((q, i) => { const r = chance(171 + i * 7), b = H.add({ size: q.size, y: q.y, tint: [...COLOURS[(q.tint ?? i) % 3], i + 3], soft: [0.95, 0.4, 0.17] }), p: Creep = { ...lazy(), t: r() * 60, curl: (r() - 0.5) * 1.6 }; b.x = q.x; b.z = q.z; b.h = q.h; return { q, b, p, r, s: 0, to: 0, act: "sun", left: 3 + r() * 9 }; }), by = new Map<Beast, (typeof all)[0]>(all.map((a) => [a.b, a]));
  return { group, shade: shade.mesh, update(dt, cam, me) {
    see.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const close: Beast[] = [];
    for (const a of all) { if (!dt) continue; const { q, b, p } = a, dx = me.x - b.x, dz = me.z - b.z, d = Math.hypot(dx, dz); p.t += dt; a.left -= dt;
      if (a.left < 0 && a.act !== "run") { const k = a.r(); a.left = 5 + a.r() * 11; a.act = k < 0.42 ? "sun" : k < 0.68 ? "up" : k < 0.88 || !q.roam ? "nod" : "run"; if (a.act === "nod") a.left = 2.6; if (a.act === "run") a.to = a.s > q.roam! * 0.5 ? 0 : q.roam!; }
      if (d < 1.5 && q.roam && a.act !== "run") { a.act = "run"; a.to = a.s > q.roam * 0.5 ? 0 : q.roam; } if (d < 1.9 && a.act === "sun") { a.act = "up"; a.left = 5; }
      const go = a.act === "run" && Math.abs(a.to - a.s) > 0.05, dir = Math.sign(a.to - a.s) || 1, h = turnTo(b.h, q.h + (go && dir < 0 ? Math.PI : 0)); if (go) b.h += h * Math.min(1, dt * 9); p.v = near(p.v, go && Math.abs(h) < 0.7 ? 1.5 : 0, dt, 10); if (go && p.v > 0.01) { a.s += dir * p.v * dt; p.way += p.v * dt; b.x = q.x + Math.sin(q.h) * a.s; b.z = q.z + Math.cos(q.h) * a.s; } if (!go && a.act === "run") { a.act = "up"; a.left = 3 + a.r() * 4; }
      p.up = near(p.up, a.act === "up" || a.act === "nod" ? 1 : 0.35, dt, 2.5); p.flat = near(p.flat, a.act === "sun" ? 0.7 : 0, dt, 2.5); p.bob = near(p.bob, a.act === "nod" ? 1 : 0, dt, 6); const w = Math.max(-0.9, Math.min(0.9, turnTo(b.h, Math.atan2(dx, dz)))); p.yaw = near(p.yaw, go ? 0 : w * ss(5, 2.5, d) + 0.4 * drift(p.t * 0.2, 2) * ss(2.5, 5, d), dt, 3); }
    H.sort(cam, see); for (const a of H.all) if (a.lod >= 0) { creep(a, by.get(a)!.p); if (Math.abs(a.x - me.x) < 14 && Math.abs(a.z - me.z) < 14) close.push(a); } H.draw(); close.sort((a, b) => a.far - b.far); shade.draw(close, (b) => b.y); },
    dispose() { shade.dispose(); H.dispose(); } };
}
