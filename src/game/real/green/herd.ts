// Many plants of a few kinds: each is drawn as finely as its distance asks for: two versions made of leaves, and from
// there to the end of the view a picture of itself (pictures.ts). Nothing ever appears or vanishes: when a plant changes
// from one version to the next, the new one comes in through a fine pattern of points while the old one goes out through
// the others, in about half a second, and whatever is out of the picture changes at once.
import * as THREE from "three";
import { PACE } from "../pace";
import { hidden, inSun } from "../squares";
import type { Sheet } from "./leaves";
import type { V3 } from "../kit";
import type { SurfaceTextures } from "../surfaces";
import { barkMaterial, leafMaterial, type Light } from "./look";
import { Herd, Pictures, type Subject } from "./pictures";
import { toGeo, type Shape } from "./shape";

export interface Place { p: V3; yaw: number; s: number | V3; /** how far its top stands off to the side for each metre of height */ lean?: [number, number]; /** brightness and warmth of its own */ tint?: [number, number]; /** whitewashed up to (m) */ paint?: number; /** 0 to 1: changes to simpler versions nearer (what stands outside the town) */ near?: number }
export interface Version { leaf?: Shape; wood?: Shape }
interface One { p: THREE.Vector3; r: number; m: THREE.Matrix4; own: [number, number, number, number]; near: number; now: number; was: number; k: number }
interface Kind { reach: number[]; at: One[]; lod: { mesh: THREE.InstancedMesh[]; M: THREE.InstancedBufferAttribute; I: THREE.InstancedBufferAttribute; n: number; /** who stands at each place now and how far faded in: only what is new goes to the card */ who: (One | undefined)[]; f: number[]; top: number; fresh: boolean }[]; pic: number; big: boolean; shade: THREE.InstancedMesh[]; far?: THREE.InstancedMesh; solid: THREE.BufferGeometry }
const CHANGE = 0.55;
export class Plants {
  readonly group = new THREE.Group(); private kinds: Kind[] = []; private todo: { name: string; kind: Kind; s: Subject; big: boolean }[] = []; private herds: Herd[] = []; private fr = new THREE.Frustum(); private pm = new THREE.Matrix4(); private s = new THREE.Sphere(); private last = new THREE.Vector3(1e6, 0, 0); 
  private hid = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); private cut: THREE.MeshBasicMaterial; private leafM: THREE.Material; private barkM: Record<string, THREE.Material>;
  constructor(readonly L: Light, readonly sheet: Sheet, readonly barks: Record<string, SurfaceTextures>) { this.group.name = "real-plants"; this.cut = new THREE.MeshBasicMaterial({ map: sheet.map, alphaTest: 0.4, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); this.leafM = leafMaterial(L, sheet); this.barkM = Object.fromEntries(Object.entries(barks).map(([n, t]) => [n, barkMaterial(L, t, n)])); }
  /** `lods`: from near to far, `reach`: up to how far each is used (m); beyond, its picture (`picture`: what is photographed; left out: the last version stays).
   *  `solid`: what stands for it in the whole town's shade and in the light's making. */
  kind(name: string, o: { lods: Version[]; reach: number[]; places: Place[]; picture?: Version; big?: boolean; bark?: string; solid?: Shape; cast?: boolean; shade?: number | Version }) {
    if (!o.places.length) return; const N = o.places.length, geos = o.lods.map((v) => ({ leaf: v.leaf && v.leaf.i.length ? toGeo(v.leaf) : null, wood: v.wood && v.wood.i.length ? toGeo(v.wood) : null })), box = new THREE.Box3(); for (const g of [geos[0].leaf, geos[0].wood]) if (g) box.union(g.boundingBox!); const c = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length() / 2, solid = o.solid ? toGeo(o.solid) : (geos[geos.length - 1].leaf ?? geos[0].wood)!;
    const at = o.places.map((q): One => { const s = typeof q.s === "number" ? [q.s, q.s, q.s] : q.s, m = new THREE.Matrix4().compose(new THREE.Vector3(), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), q.yaw), new THREE.Vector3(...s)); if (q.lean) m.premultiply(new THREE.Matrix4().set(1, q.lean[0], 0, 0, 0, 1, 0, 0, 0, q.lean[1], 1, 0, 0, 0, 0, 1)); m.setPosition(...q.p); return { p: c.clone().applyMatrix4(m), r: R * Math.max(...s), m, own: [1, q.paint ?? 0, q.tint?.[0] ?? 1, q.tint?.[1] ?? 0], near: q.near ?? 1, now: -1, was: -1, k: 1 }; });
    const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: string, M?: THREE.InstancedBufferAttribute) => { const q = new THREE.InstancedMesh(g, m, M ? 1 : N); if (M) { q.instanceMatrix = M; } q.count = 0; q.frustumCulled = false; q.name = `real-${name}-${n}`; this.group.add(q); return q; };
    const kind: Kind = { reach: o.reach, at, pic: -1, big: !!o.big, solid, shade: [], lod: geos.map((g, i) => { const M = new THREE.InstancedBufferAttribute(new Float32Array(N * 16), 16), I = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); M.setUsage(THREE.DynamicDrawUsage); I.setUsage(THREE.DynamicDrawUsage); const mesh: THREE.InstancedMesh[] = []; for (const [q, m] of [[g.leaf, this.leafM], [g.wood, this.barkM[o.bark ?? "smooth"]]] as [THREE.BufferGeometry | null, THREE.Material][]) if (q) { q.setAttribute("aI", I); const x = inst(q, m, String(i), M); x.receiveShadow = true; x.castShadow = false; mesh.push(x); } return { mesh, M, I, n: 0, who: [], f: [], top: 0, fresh: false }; }) };
    if (o.cast !== false) { const h = o.shade ?? 0, g = typeof h === "number" ? geos[Math.min(h, geos.length - 1)] : { leaf: h.leaf ? toGeo(h.leaf) : null, wood: h.wood ? toGeo(h.wood) : null }; for (const [q, m] of [[g.leaf, this.cut], [g.wood, this.hid]] as [THREE.BufferGeometry | null, THREE.Material][]) if (q) { const x = inst(q, m, "shade"); x.castShadow = true; x.visible = false; kind.shade.push(x); } kind.far = inst(solid, this.hid, "far"); kind.far.castShadow = true; kind.far.visible = false; kind.far.count = N; at.forEach((q, i) => kind.far!.setMatrixAt(i, q.m)); }
    if (o.picture) { const w = { leaf: o.picture.leaf ? toGeo(o.picture.leaf) : null, wood: o.picture.wood && o.picture.wood.i.length ? toGeo(o.picture.wood) : null }, b = new THREE.Box3(); for (const g of [w.leaf, w.wood]) if (g) b.union(g.boundingBox!); let rad = 0; for (const g of [w.leaf, w.wood]) if (g) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) rad = Math.max(rad, Math.hypot(a.getX(i), a.getZ(i))); } this.todo.push({ name, kind, big: !!o.big, s: { ...w, bark: o.bark ?? "smooth", R: rad, y0: b.min.y, y1: b.max.y } }); }
    this.kinds.push(kind); return kind;
  }
  /** Takes the pictures: once all kinds are in. `far`: trees so far outside that they are never anything but a picture: x, y, z, size, turn, which kind. */
  photograph(r: THREE.WebGLRenderer, cell: number, views: number, far: [number, number, number, number, number, string][]) {
    for (const big of [true, false]) { const own = far.filter((f) => this.todo.some((t) => t.big === big && t.name === f[5])); const L = this.todo.filter((t) => t.big === big); if (!L.length) continue; const P = new Pictures(r, L.map((t) => t.s), this.sheet, this.barks, big ? cell : cell >> 1, big ? views : views > 6 ? 6 : 4); L.forEach((t, i) => { t.kind.pic = i; for (const g of [t.s.leaf, t.s.wood]) g?.dispose(); }); const h = P.mesh(this.L, L.reduce((s, t) => s + t.kind.at.length, 0), big ? "trees" : "bushes"); this.herds[big ? 0 : 1] = h; this.group.add(h.o); h.o.userData.dispose = () => P.dispose();
      if (own.length) { const f = P.mesh(this.L, own.length, big ? "forest" : "scrub"), m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); for (const [x, y, z, s, yaw, k] of own) f.add(m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, yaw), new THREE.Vector3(s, s, s)), [1, 0, 0.6 + ((x * 3.7 + z * 1.9) % 1 + 1) % 1 * 0.3, ((x * 1.3) % 1) * 0.12], 1, L.findIndex((t) => t.name === k)); f.done(); this.group.add(f.o); } }
    this.todo = [];
  }
  /** Which of them are drawn from here, and how finely; `dt`: time since the last picture (0: everything as it should be, at once). */
  update(cam: THREE.Camera | null, eye?: THREE.Vector3, dt = 0) {
    if (cam) this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const e = eye ?? cam!.position, snap = dt <= 0 || e.distanceTo(this.last) > 12, step = dt / CHANGE; this.last.copy(e);
    for (const k of this.kinds) { const herd = k.pic >= 0 ? this.herds[k.big ? 0 : 1] : null, top = herd ? k.lod.length : k.lod.length - 1;
      const put = (q: One, i: number, f: number) => { if (i >= k.lod.length) { herd!.add(q.m, q.own, f, k.pic); return; } const l = k.lod[i], n = l.n++; if (l.who[n] === q && l.f[n] === f) return; l.who[n] = q; l.f[n] = f; l.fresh = true; l.top = Math.max(l.top, n + 1); q.m.toArray(l.M.array as Float32Array, n * 16); l.I.setXYZW(n, f, q.own[1], q.own[2], q.own[3]); };
      for (const q of k.at) {
        const d = Math.max(0, e.distanceTo(q.p) - q.r * 0.5), R = k.reach; let i = 0; while (i < top && d > R[i] * PACE.reach * q.near * (q.now > i ? 0.96 : 1.02)) i++; this.s.set(q.p, q.r * 1.1); const seen = !cam || (this.fr.intersectsSphere(this.s) && !hidden(e, q.p.x, q.p.y, q.p.z, q.r * 1.1));
        if (snap || !seen || q.now < 0) { q.now = i; q.k = 1; } else if (q.k < 1) q.k = Math.min(1, q.k + step); else if (i !== q.now) { q.was = q.now; q.now = i; q.k = Math.min(1, step); }
        if (!seen) continue; put(q, q.now, q.k); if (q.k < 1) put(q, q.was, -q.k); }
      for (const l of k.lod) { for (const m of l.mesh) { m.count = l.n; m.visible = l.n > 0; } if (l.fresh) { l.fresh = false; l.M.clearUpdateRanges(); l.M.addUpdateRange(0, l.top * 16); l.M.needsUpdate = true; l.I.clearUpdateRanges(); l.I.addUpdateRange(0, l.top * 4); l.I.needsUpdate = true; } l.n = 0; } }
    for (const h of this.herds) h?.done();
  }
  /** Those whose shade falls near `x`, `z` stand ready for the sun's fine shadow picture (the next frame's only). */
  shade(x: number, z: number, on: boolean) { for (const k of this.kinds) { let n = 0; if (on && k.shade.length) for (const q of k.at) if (Math.hypot(q.p.x - x, q.p.z - z) < 44 && inSun(q.p.x, q.p.y, q.p.z, q.r * 1.1)) { for (const s of k.shade) s.setMatrixAt(n, q.m); n++; } for (const s of k.shade) { s.count = n; s.visible = n > 0; s.instanceMatrix.needsUpdate = true; } } }
  far(on: boolean) { for (const k of this.kinds) if (k.far) k.far.visible = on; }
  /** (for the path tracer: every plant's shape and place) */
  *all(): Generator<[THREE.BufferGeometry, THREE.Matrix4]> { for (const k of this.kinds) if (k.far) for (const q of k.at) if (q.near === 1) yield [k.solid, q.m]; }
  get count() { return this.kinds.map((k) => [k.far?.name ?? k.lod[0].mesh[0].name, k.at.length, ...k.lod.map((l) => l.mesh.reduce((s, m) => s + m.geometry.index!.count / 3, 0))]); }
}
