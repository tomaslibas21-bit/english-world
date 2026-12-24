// Where the desert's plants and stones stand, and which of them are drawn how finely. The land is planted plot by plot
// as the car comes near, always the same way: creosote flats, stands of cactus on the rises, mesquite and palo verde
// along the dry streams, grass where the road sheds its rain. Tall things keep out of the line from the car to the next
// boards, as in the game. Drawing: as the town's plants (../green/herd.ts), but for a land that goes on for ever.
import * as THREE from "three";
import { center } from "../../road/track";
import { barkMaterial, leafMaterial, type Light } from "../green/look";
import { sprigs, type Sheet } from "../green/leaves";
import { Herd, Pictures } from "../green/pictures";
import { toGeo } from "../green/shape";
import { rng } from "../kit";
import type { Tier } from "../materials";
import type { SurfaceTextures } from "../surfaces";
import { cut, ground, half, wallAt, wash } from "./land";
import { fbm, ss, vn } from "./noise";
import { DESERT_TWIGS, sorts, type Sort, type Version } from "./plants";
import { rockMaterial } from "./rocks";
import { airy } from "./sky";

const PLOT = 32, CHANGE = 0.5;
interface One { p: THREE.Vector3; r: number; m: THREE.Matrix4; own: [number, number, number, number]; kind: Kind; now: number; was: number; k: number }
interface Lod { mesh: THREE.InstancedMesh[]; M: THREE.InstancedBufferAttribute; I: THREE.InstancedBufferAttribute; n: number }
interface Kind { name: string; reach: number[]; lod: Lod[]; pic: number; big: boolean; c: THREE.Vector3; r: number; near: THREE.InstancedMesh[]; far: THREE.InstancedMesh[]; stone: boolean }
type Put = (kind: string, s: number, x: number, size: number, o?: { yaw?: number; tint?: number; warm?: number; sink?: number; flat?: number; lean?: [number, number] }) => void;

export class Flora {
  readonly group = new THREE.Group(); /** what throws shade on the land farther off (shade.ts) */ readonly dark = new THREE.Group(); private kinds: Record<string, Kind> = {}; private plots = new Map<number, One[]>(); private herds: Herd[] = []; private pics: Pictures[] = []; private fr = new THREE.Frustum(); private pm = new THREE.Matrix4(); private s = new THREE.Sphere(); private last = new THREE.Vector3(1e6, 0, 0); private from = NaN; private mats: THREE.Material[] = []; private geos: THREE.BufferGeometry[] = []; readonly L: Light; private ahead: number; private sheet: Sheet; count = 0;
  constructor(r: THREE.WebGLRenderer, readonly tier: Tier, S: Record<string, SurfaceTextures>, boulders: THREE.BufferGeometry[], time: { value: number }) {
    const pc = tier === "pc"; this.ahead = pc ? 520 : 300; this.group.name = "desert-plants"; this.L = { tier, time, field: null, at: new THREE.Vector4(0, 0, 1, 1) }; this.sheet = sprigs(r, pc ? 256 : 160, DESERT_TWIGS); const barks: Record<string, SurfaceTextures> = { cactus: S.dCactus, wood: S.barkRidged, green: S.barkSmooth };
    const leafM = airy(leafMaterial(this.L, this.sheet)), barkM = Object.fromEntries(Object.entries(barks).map(([n, t]) => [n, airy(barkMaterial(this.L, t, n === "green" ? "ridged" : n))])), cutM = new THREE.MeshBasicMaterial({ map: this.sheet.map, alphaTest: 0.4, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), hid = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), cutF = new THREE.MeshBasicMaterial({ map: this.sheet.map, alphaTest: 0.4, side: THREE.DoubleSide }), hidF = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), stoneM = rockMaterial(tier, S, "loose"); this.mats.push(leafM, ...Object.values(barkM), cutM, hid, cutF, hidF, stoneM);
    const all = sorts(tier), todo: { kind: Kind; q: Sort; big: boolean }[] = [], N = pc ? 700 : 340;
    const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: string, M?: THREE.InstancedBufferAttribute, max = N) => { const o = new THREE.InstancedMesh(g, m, M ? 1 : max); if (M) o.instanceMatrix = M; else o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.count = 0; o.visible = false; o.frustumCulled = false; o.name = "desert-" + n; return o; };
    const lodOf = (g: [THREE.BufferGeometry, THREE.Material][], n: string, own: boolean): Lod => { const M = new THREE.InstancedBufferAttribute(new Float32Array(N * 16), 16), I = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); M.setUsage(THREE.DynamicDrawUsage); I.setUsage(THREE.DynamicDrawUsage); const mesh = g.map(([q, m]) => { if (own) q.setAttribute("aI", I); const o = inst(q, m, n, M); o.receiveShadow = true; this.group.add(o); return o; }); return { mesh, M, I, n: 0 }; };
    for (const [name, q] of Object.entries(all)) { const geo = q.lods.map((v) => this.shapes(v)), box = new THREE.Box3(); for (const g of [geo[0].leaf, geo[0].wood]) if (g) box.union(g.boundingBox!); const kind: Kind = { name, reach: q.reach, pic: -1, big: !!q.big, stone: false, c: box.getCenter(new THREE.Vector3()), r: box.getSize(new THREE.Vector3()).length() / 2, lod: geo.map((g, i) => lodOf([g.leaf && [g.leaf, leafM], g.wood && [g.wood, barkM[q.bark ?? "wood"]]].filter(Boolean) as [THREE.BufferGeometry, THREE.Material][], name + i, true)), near: [], far: [] };
      const dark = (i: number, near: boolean) => { const g = geo[Math.min(i, geo.length - 1)]; return ([[g.leaf, near ? cutM : cutF], [g.wood, near ? hid : hidF]] as const).filter(([a]) => a).map(([a, m]) => { const o = inst(a!, m, name + "-shade", undefined, near ? 260 : 420); if (near) { o.castShadow = true; this.group.add(o); } else this.dark.add(o); return o; }); };
      if (name !== "grass") { kind.near = dark(q.shade[0], true); kind.far = dark(q.shade[1], false); } else kind.near = pc ? dark(0, true) : []; this.kinds[name] = kind; if (q.picture) todo.push({ kind, q, big: !!q.big }); }
    // stones: five shapes, near ones finely made
    boulders.forEach((g, i) => { const small = pc ? this.fewer(g) : g, kind: Kind = { name: "stone" + i, reach: pc ? [30, 330] : [160], pic: -1, big: false, stone: true, c: new THREE.Vector3(), r: 1.25, lod: (pc ? [g, small] : [g]).map((q, j) => lodOf([[q, stoneM]], "stone" + i + j, false)), near: [], far: [] }; this.geos.push(g, small); const n = inst(g, hid, "stone-shade", undefined, 160); n.castShadow = true; this.group.add(n); kind.near = [n]; const f = inst(small, hidF, "stone-shade", undefined, 200); this.dark.add(f); kind.far = [f]; this.kinds[kind.name] = kind; });
    // far off they are pictures of themselves
    for (const big of [true, false]) { const L = todo.filter((t) => t.big === big); if (!L.length) continue; const sub = L.map(({ q }) => { const g = this.shapes(q.picture!, false), b = new THREE.Box3(); let R = 0; for (const o of [g.leaf, g.wood]) if (o) { b.union(o.boundingBox!); const a = o.attributes.position; for (let i = 0; i < a.count; i++) R = Math.max(R, Math.hypot(a.getX(i), a.getZ(i))); } return { leaf: g.leaf, wood: g.wood, bark: q.bark ?? "wood", R, y0: b.min.y, y1: b.max.y }; }); const P = new Pictures(r, sub, this.sheet, barks, big ? (pc ? 256 : 128) : pc ? 128 : 96, pc ? 6 : 4); L.forEach((t, i) => (t.kind.pic = i)); for (const g of sub) { g.leaf?.dispose(); g.wood?.dispose(); } const h = P.mesh(this.L, pc ? 1600 : 700, big ? "trees" : "bushes"); airy(h.o.material as THREE.Material); this.mats.push(h.o.material as THREE.Material); this.pics.push(P); this.herds[big ? 0 : 1] = h; this.group.add(h.o); }
  }
  /** a ball of dry twigs to roll about (it shares this place's shapes and materials) */
  tumbleweed(): THREE.Object3D { const g = new THREE.Group(), src = this.kinds.tumble.lod[0].mesh[0], q = src.geometry.clone().translate(0, -0.4, 0), n = q.attributes.position.count, one = new Float32Array(n * 4); for (let i = 0; i < n; i++) one.set([1, 0, 1, 0.05], i * 4); q.setAttribute("aI", new THREE.BufferAttribute(one, 4)); this.geos.push(q); const o = new THREE.Mesh(q, src.material); o.castShadow = o.receiveShadow = true; g.add(o); return g; }
  private shapes(v: Version, keep = true) { const g = { leaf: v.leaf && v.leaf.i.length ? toGeo(v.leaf) : null, wood: v.wood && v.wood.i.length ? toGeo(v.wood) : null }; if (keep) for (const o of [g.leaf, g.wood]) if (o) this.geos.push(o); return g; }
  /** (a stone's far shape: every other point of it) */
  private fewer(g: THREE.BufferGeometry) { const o = new THREE.IcosahedronGeometry(1.0, 1), p = o.attributes.position, b = g.boundingBox!, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()).multiplyScalar(0.5); for (let i = 0; i < p.count; i++) p.setXYZ(i, c.x + p.getX(i) * s.x * 0.97, c.y + p.getY(i) * s.y * 0.95, c.z + p.getZ(i) * s.z * 0.97); o.computeVertexNormals(); o.deleteAttribute("uv"); o.setAttribute("aOpen", new THREE.BufferAttribute(new Uint8Array(p.count).fill(225), 1, true)); o.computeBoundingSphere(); return o; }

  private plant(i: number): One[] {
    const L: One[] = [], r = rng(i * 7919 + 13), s0 = i * PLOT, Y = new THREE.Vector3(0, 1, 0), pc = this.tier === "pc", few = pc ? 1 : 0.62;
    const put: Put = (kind, s, x, size, o = {}) => { const k = this.kinds[kind]; if (!k) return; const y = ground(s, x) - (o.sink ?? 0) * size, m = new THREE.Matrix4().compose(new THREE.Vector3(), new THREE.Quaternion().setFromAxisAngle(Y, o.yaw ?? r() * 6.283), new THREE.Vector3(size, size * (o.flat ?? 1), size)); if (o.lean) m.premultiply(new THREE.Matrix4().set(1, o.lean[0], 0, 0, 0, 1, 0, 0, 0, o.lean[1], 1, 0, 0, 0, 0, 1)); m.setPosition(center(s) + x, y, -s); L.push({ p: k.c.clone().applyMatrix4(m), r: k.r * size, m, own: [1, 0, (o.tint ?? 1) * (0.85 + r() * 0.3), (o.warm ?? 0) + (r() - 0.5) * 0.12], kind: k, now: -1, was: -1, k: 1 }); };
    /** whether something tall may stand there: never between the car and the boards */
    const free = (s: number, x: number, w: number) => Math.abs(center(s) + x) > 20.5 + w && Math.abs(x) > 12.5 + w && (s > 128 || Math.abs(x) > 26 + w), wall = (s: number, x: number) => { const c = cut(s); if (c < 0.02) return 0; const W = wallAt(s, x < 0 ? -1 : 1), a = Math.abs(x); return a < W - 1.5 ? 1 : a < W + 13 ? 2 : 3; };
    const at = (n: number, near: number, wide: number, e: number, f: (s: number, x: number, w: number) => void) => { for (let j = 0; j < n; j++) { const s = s0 + r() * PLOT, x = (r() < 0.5 ? -1 : 1) * (half(s) + near + Math.pow(r(), e) * wide), w = wall(s, x); if (w !== 2 && s > -20) f(s, x, w); } }, wet = (s: number, x: number) => wash(s, x);
    const X = (s: number, x: number) => center(s) + x, stand = (s: number, x: number, k: number, d: number) => fbm(s / d + k * 13, X(s, x) / d + k * 7, 3);
    // bushes over the flats, leaving bare ground between them
    at(Math.round(64 * few), 3.6, 190, 1.45, (s, x, w) => { if (w === 1 && r() < 0.75) return; const d = stand(s, x, 1, 60); if (d < 0.36 + r() * 0.16 || wet(s, x) > 0.4) return; const k = 0.55 + r() * 0.75; put(r() < 0.55 ? "creosote" : "creosote2", s, x, k * (Math.abs(x) < 11 ? 0.72 : 1), { tint: 0.95 + (d - 0.5) * 0.6, warm: 0.05 }); });
    at(Math.round(15 * few), 2.6, 60, 1.7, (s, x) => { if (stand(s, x, 2, 35) < 0.5) return; put("brittle", s, x, 0.6 + r() * 0.7); });
    at(Math.round(13 * few), 4.5, 130, 1.4, (s, x) => { if (wet(s, x) > 0.5) return; put("scrub", s, x, 0.5 + r() * 0.8, { warm: 0.1 }); });
    // stands of cactus
    at(9, 7, 190, 1.25, (s, x, w) => { if (w === 1 || !free(s, x, 1.5) || stand(s, x, 3, 95) < 0.47 || wet(s, x) > 0.2) return; put("cardon" + Math.floor(r() * 3), s, x, 0.62 + r() * 0.6, { lean: [(r() - 0.5) * 0.05, (r() - 0.5) * 0.05], tint: 0.9 + r() * 0.2 }); });
    at(5, 6, 120, 1.2, (s, x, w) => { if (w === 1 || !free(s, x, 1.6) || stand(s, x, 4, 80) < 0.5) return; put("organ" + Math.floor(r() * 2), s, x, 0.8 + r() * 0.5); });
    at(7, 3.8, 80, 1.5, (s, x) => { if (stand(s, x, 5, 45) < 0.46) return; const k = 0.7 + r() * 0.6; put("pear" + Math.floor(r() * 2), s, x, k); if (r() < 0.5) put("pear" + Math.floor(r() * 2), s + 0.9 * k, x + (r() - 0.5) * 1.4, k * 0.8); });
    at(5, 3.2, 55, 1.5, (s, x) => { if (stand(s, x, 6, 40) > 0.45) put("barrel", s, x, 0.7 + r() * 0.7); });
    at(4, 6, 100, 1.2, (s, x, w) => { if (w !== 1 && free(s, x, 1.2) && stand(s, x, 7, 70) > 0.5) put("ocotillo" + Math.floor(r() * 2), s, x, 0.8 + r() * 0.4); });
    at(6, 3.6, 75, 1.4, (s, x) => { if (stand(s, x, 8, 50) < 0.5) return; const tall = r() < 0.2 && free(s, x, 0.5); for (let j = 0; j < 1 + r() * 3; j++) put(tall && !j ? "agave1" : "agave0", s + (r() - 0.5) * 2.5, x + (r() - 0.5) * 2.5, 0.65 + r() * 0.55); });
    at(3, 7, 110, 1.2, (s, x, w) => { if (w !== 1 && free(s, x, 1) && stand(s, x, 9, 75) > 0.52) put("yucca" + Math.floor(r() * 2), s, x, 0.8 + r() * 0.5); });
    // trees where the water runs, and one now and then
    for (const side of [-1, 1]) for (let j = 0; j < 9; j++) { const s = s0 + r() * PLOT, x = side * (22 + r() * 150), w = wet(s, x), e = Math.max(wet(s + 5, x), wet(s - 5, x)); if (free(s, x, 2.6) && !wall(s, x) && ((e > 0.3 && w < 0.35) || r() < 0.035)) put(r() < 0.5 ? "mesquite" : "verde", s, x, 0.85 + r() * 0.65); }
    // grass and dry stalks along the road's edge, thinner farther off
    at(Math.round(30 * few), 1.7, 34, 2.0, (s, x) => { const e = Math.abs(x) - half(s); if (stand(s, x, 10, 14) < 0.42 + (e > 7 ? 0.08 : 0) || wet(s, x) > 0.6) return; const n = 1 + Math.floor(r() * r() * 7), tall = r() < 0.3, w = 0.35 + r() * 0.5; for (let j = 0; j < n; j++) { const a = r() * 6.283, d = j ? w * (0.4 + r()) : 0, X = x + Math.cos(a) * d; if (Math.abs(X) < half(s) + 0.9) continue; put(tall && r() < 0.6 ? "tall" : "grass", s + Math.sin(a) * d, X, (0.45 + r() * 0.7) * (j ? 0.8 : 1), { warm: (r() - 0.5) * 0.14, tint: 0.72 + r() * 0.4 }); } });
    if (r() < 0.16) put("tumble", s0 + r() * PLOT, (r() < 0.5 ? -1 : 1) * (8.6 + r() * 14), 0.8 + r() * 0.5);
    // stones: strewn, in heaps, fallen at the foot of the canyon's walls
    const stone = (s: number, x: number, k: number) => put("stone" + Math.floor(r() * 5), s, x, k, { sink: 0.22 + r() * 0.25, flat: 0.75 + r() * 0.4 }); at(Math.round(24 * few), 2.0, 110, 2.0, (s, x, w) => { const k = 0.10 + Math.pow(r(), 5) * 1.5; if (Math.abs(x) - half(s) < k * 1.6 + 1.3) return; stone(s, x, w === 1 ? k * 0.8 : k); });
    if (r() < 0.24) { const s = s0 + r() * PLOT, x = (r() < 0.5 ? -1 : 1) * (15 + r() * 45); if (!wall(s, x)) for (let j = 0; j < 12; j++) { const a = r() * 6.283, d = r() * 3.4; stone(s + Math.sin(a) * d, x + Math.cos(a) * d, 0.3 + Math.pow(r(), 2) * 1.5 * (1 - d / 5)); } }
    for (const side of [-1, 1]) for (let j = 0; j < 11 * few; j++) { const s = s0 + r() * PLOT, c = cut(s); if (c < 0.3) continue; const k = 0.18 + Math.pow(r(), 3) * 1.25, x = side * (wallAt(s, side) - 0.6 - Math.pow(r(), 2) * 4.6); if (Math.abs(x) > half(s) + 2 + k) stone(s, x, k); }
    void ss; void vn; return L;
  }
  /** Which plots are planted (at most `n` new ones now), what is drawn from here and how finely. */
  update(s: number, cam: THREE.Camera, dt: number, n = 1) {
    const c = Math.floor(s / PLOT), a = c - 2, b = c + Math.ceil(this.ahead / PLOT); if (c !== this.from) { this.from = c; for (const i of this.plots.keys()) if (i < a || i > b) this.plots.delete(i); } for (let i = a; i <= b && n > 0; i++) if (!this.plots.has(i)) { this.plots.set(i, this.plant(i)); n--; }
    this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const e = cam.position, snap = dt <= 0 || e.distanceTo(this.last) > 14, step = dt / CHANGE; this.last.copy(e); this.count = 0;
    for (const L of this.plots.values()) for (const q of L) { const k = q.kind, R = k.reach, herd = k.pic >= 0 ? this.herds[k.big ? 0 : 1] : null, d = Math.max(0, e.distanceTo(q.p) - q.r * 0.5), top = herd ? k.lod.length : k.lod.length - 1; let i = 0; while (i < top && d > R[i] * (q.now > i ? 0.96 : 1.02)) i++; if (!herd && d > R[R.length - 1]) { q.now = -1; continue; } this.s.set(q.p, q.r * 1.1); const seen = this.fr.intersectsSphere(this.s);
      if (snap || !seen || q.now < 0) { q.now = i; q.k = 1; } else if (q.k < 1) q.k = Math.min(1, q.k + step); else if (i !== q.now) { q.was = q.now; q.now = i; q.k = Math.min(1, step); }
      if (!seen) continue; this.count++; const put = (v: number, f: number) => { if (v >= k.lod.length) { herd!.add(q.m, q.own, f, k.pic); return; } const l = k.lod[v]; if (l.n >= l.M.count) return; const j = l.n++; q.m.toArray(l.M.array as Float32Array, j * 16); if (!herd) { const g = Math.min(1, (R[R.length - 1] - d) / (R[R.length - 1] * 0.22)); if (g < 1) for (let t = 0; t < 11; t++) (l.M.array as Float32Array)[j * 16 + t] *= g; } l.I.setXYZW(j, f, q.own[1], q.own[2], q.own[3]); }; put(q.now, q.k); if (q.k < 1 && !k.stone) put(q.was, -q.k); }
    for (const k of Object.values(this.kinds)) for (const l of k.lod) { for (const m of l.mesh) { m.count = l.n; m.visible = l.n > 0; } if (l.n) { l.M.clearUpdateRanges(); l.M.addUpdateRange(0, l.n * 16); l.M.needsUpdate = true; l.I.clearUpdateRanges(); l.I.addUpdateRange(0, l.n * 4); l.I.needsUpdate = true; } l.n = 0; } for (const h of this.herds) h?.done();
  }
  /** Those whose shade can fall into the box round `at` (light's own directions `X`, `Y`; half sizes `w`, `h`): `near` = the fine shadow picture, else the far one. */
  shade(near: boolean, at: THREE.Vector3, X: THREE.Vector3, Y: THREE.Vector3, w: number, y0: number, y1: number) {
    for (const k of Object.values(this.kinds)) for (const o of near ? k.near : k.far) o.count = 0; const v = new THREE.Vector3(); for (const L of this.plots.values()) for (const q of L) { const l = near ? q.kind.near : q.kind.far; if (!l.length || (!near && q.r < 0.4)) continue; v.subVectors(q.p, at); const a = v.dot(X), b = v.dot(Y); if (Math.abs(a) > w + q.r || b < y0 - q.r || b > y1 + q.r) continue; for (const o of l) if (o.count < o.instanceMatrix.count) o.setMatrixAt(o.count++, q.m); }
    for (const k of Object.values(this.kinds)) for (const o of near ? k.near : k.far) { o.visible = o.count > 0; if (o.count) { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, o.count * 16); o.instanceMatrix.needsUpdate = true; } }
  }
  dispose() { for (const g of this.geos) g.dispose(); for (const m of this.mats) m.dispose(); for (const p of this.pics) p.dispose(); this.sheet.map.renderTarget?.dispose(); this.group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); }); for (const h of this.herds) h?.o.geometry.dispose(); }
}
