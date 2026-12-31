// Rock: mesas and buttes beside the road and out to the horizon, the mountains all round, the walls of the canyon, and
// boulders. The mesas, mountains and boulders were worn by rain beforehand (tools/real/desert.py); the canyon's walls are
// built here along the road, bed upon bed. All show the same beds at the same height, as rock does.
import * as THREE from "three";
import { center, height } from "../../road/track";
import { looseMaterial, type Tier } from "../materials";
import type { SurfaceTextures } from "../surfaces";
import { cut, ground, wallAt, wallTop } from "./land";
import { fbm, mix, own, ridge, ss, vn } from "./noise";
import { airy } from "./sky";

export type RockName = "butte" | "mesa" | "table" | "towers" | "fin" | "hill" | "range";
export interface Rocks { big: Record<RockName, THREE.BufferGeometry>; boulders: THREE.BufferGeometry[] }
/** Unpacks desert.bin. */
export function unpackRocks(b: ArrayBuffer): Rocks {
  const v = new DataView(b), n = v.getUint32(4, true), all: THREE.BufferGeometry[] = []; let p = 8;
  for (let i = 0; i < n; i++) { const np = v.getUint32(p, true), nt = v.getUint32(p + 4, true), box = new Float32Array(b, p + 8, 6); p += 32; const pos = new Float32Array(np * 3), nor = new Int8Array(np * 4), ao = new Uint8Array(np);
    for (let j = 0; j < np; j++, p += 10) { for (let a = 0; a < 3; a++) pos[j * 3 + a] = box[a] + (v.getUint16(p + a * 2, true) / 65535) * (box[a + 3] - box[a]); let x = v.getInt8(p + 6) / 127, z = v.getInt8(p + 7) / 127; const y = 1 - Math.abs(x) - Math.abs(z); if (y < 0) { const q = x; x = (1 - Math.abs(z)) * (q >= 0 ? 1 : -1); z = (1 - Math.abs(q)) * (z >= 0 ? 1 : -1); } const l = Math.hypot(x, y, z) || 1; nor[j * 4] = (x / l) * 127; nor[j * 4 + 1] = (y / l) * 127; nor[j * 4 + 2] = (z / l) * 127; ao[j] = v.getUint8(p + 8); }
    const idx = new Uint16Array(nt * 3); for (let j = 0; j < nt * 3; j++, p += 2) idx[j] = v.getUint16(p, true); p += (4 - (p % 4)) % 4;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true)); g.setAttribute("aOpen", new THREE.BufferAttribute(ao, 1, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); all.push(g); }
  const [butte, mesa, table, towers, fin, hill, range, ...boulders] = all; return { big: { butte, mesa, table, towers, fin, hill, range }, boulders };
}

/** `far`: the mountains (no fine relief, their valleys darker); `loose`: boulders. */
export function rockMaterial(tier: Tier, S: Record<string, SurfaceTextures>, kind: "cliff" | "far" | "loose" = "cliff"): THREE.Material {
  const m = airy(looseMaterial({ tier }, { roughness: 1, envMapIntensity: 1 }, (sh) => {
    Object.assign(sh.uniforms, { uGrain: { value: S.dGrain.map }, uRock: { value: S.dRock.map }, uRockN: { value: S.dRock.normal }, uGravel: { value: S.dGravel.map }, uEarth: { value: S.dEarth.map }, uEarthN: { value: S.dEarth.normal } });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aOpen; varying float vOpen; varying vec3 vWn; varying vec3 vRs;").replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\nvOpen = aOpen; { vec3 wn = objectNormal; vRs = vec3(0.);\n#ifdef USE_INSTANCING\nwn = mat3(instanceMatrix) * wn; vRs = instanceMatrix[3].xyz;\n#endif\nvWn = normalize(mat3(modelMatrix) * wn); }");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vOpen; varying vec3 vWn, vRs; uniform sampler2D uGrain, uRock, uRockN, uGravel, uEarth, uEarthN; vec3 gW; float gO;")
      .replace("#include <map_fragment>", kind === "loose" ? `
        vec3 wn = normalize(vWn), p = vFw - vRs; vec3 a = abs(wn); float sd = fract(vRs.x * .37 + vRs.z * .13); vec2 u = a.x > a.z ? p.zy : p.xy; if (a.y > max(a.x, a.z)) u = p.xz; vec4 r = texture2D(uRock, u / 5.5 + sd * 7.), n = texture2D(uRockN, u / 5.5 + sd * 7.), g = texture2D(uGrain, u / 1.3 + sd);
        vec3 alb = mix(vec3(dot(r.rgb * r.rgb, vec3(.4))) * vec3(1.3, 1.02, .82), r.rgb * r.rgb, .55 + sd * .45) * (.75 + g.r * .5) * (.85 + sd * .4); alb = mix(alb, vec3(.44, .285, .18), smoothstep(.45, .95, wn.y) * (.35 + g.g * .4)); alb = mix(alb, vec3(.40, .235, .14), smoothstep(-.12,.12,-(p.y-g.r*.12)) * .8); gW = normalize(wn + (a.x > a.z ? vec3(0., n.y - .5, n.x - .5) : vec3(n.x - .5, n.y - .5, 0.)) * 1.1); gO = vOpen * (.6 + .4 * n.a); diffuseColor.rgb = alb;`
        : `
        vec3 wn = normalize(vWn); vec3 a = abs(wn); float D = length(vViewPosition), kx = smoothstep(.42, .58, a.x / (a.x + a.z + 1e-4)); vec4 g1 = texture2D(uGrain, vFw.xz / 173. + vFw.y * .0011), g2 = texture2D(uGrain, vFw.xz / 41. + vFw.y * .013);
        float yy = vFw.y + (g1.r - .5) * 3. + ${kind === "far" ? "g2.r * 60." : "0."}, sc = ${kind === "far" ? "160." : "14."}; vec2 ux = vec2(vFw.z, yy) / sc, uz = vec2(vFw.x + 3.7, yy) / sc; ${kind === "cliff" ? `{ // (bent, so that the picture's joints never stand in rows like tiles)
          float hq = mix(vFw.x, vFw.z, kx); vec4 b1 = texture2D(uGrain, vec2(hq / 211., yy / 173. + .4), 4.); vec2 bend = vec2((b1.g - .5) * .5, (b1.r - .5) * .35); ux += bend; uz += bend; }` : ""} vec4 r = mix(texture2D(uRock, uz), texture2D(uRock, ux), kx), n = mix(texture2D(uRockN, uz), texture2D(uRockN, ux), kx); ${tier === "pc" && kind === "cliff" ? "{ vec4 r2 = mix(texture2D(uRock, uz * .29 + .37), texture2D(uRock, ux * .29 + .37), kx); r.rgb = mix(r.rgb, r2.rgb, .42); }" : ""}
        ${kind === "cliff" ? `// here and there the wall is one smooth face without joints; dark streaks where water runs down after a storm
        float hz = mix(vFw.x, vFw.z, kx), sm = smoothstep(.40, .62, texture2D(uGrain, vec2(hz / 63., yy / 31.)).g * .7 + g2.g * .3) * .85, vs = smoothstep(.50, .78, texture2D(uGrain, vec2(hz / 11., yy / 150. + .2)).r * .62 + texture2D(uGrain, vec2(hz / 3.7, yy / 60.)).g * .38) * (.35 + .65 * g1.g);
        { vec4 q = mix(texture2D(uRock, uz, 4.5), texture2D(uRock, ux, 4.5), kx); r = mix(r, q, sm); n = mix(n, vec4(.5, .5, 1., .8), sm * .8); r.rgb *= 1. - vs * vec3(.30, .34, .34); }` : ""}
        ${kind === "cliff" && tier === "pc" ? `{ // near by: grain, flakes and little ledges
          float nr = 1. - smoothstep(18., 70., D); if (nr > .01) { vec2 h2 = vec2(mix(vFw.x, vFw.z, kx), yy); vec4 f1 = texture2D(uGrain, (h2 + (g2.rg - .5) * 3.) / vec2(6.7, 2.9)), f2 = texture2D(uGrain, mat2(.8, .6, -.6, .8) * h2 / 3.7); r.rgb *= mix(1., (.90 + .18 * f1.r) * (.90 + .20 * f2.g) * (.88 + .16 * f2.b), nr); n.y += (f1.g - .5) * .12 * nr; n.x += (f2.r - .5) * .14 * nr; } }` : ""}
        // beds as broad bands that go through the whole country at the same height
        float bed = yy / 9.2, fi = floor(bed), ff = fract(bed), h0 = fract(sin(fi * 91.7) * 4375.5), h1 = fract(sin((fi + 1.) * 91.7) * 4375.5), hb = mix(h0, h1, smoothstep(.86, .97, ff)); vec3 band = mix(vec3(.80, .62, .50), vec3(1.18, 1.0, .86), hb); band = mix(band, vec3(1.32, 1.28, 1.2), step(.8, hb) * .55); vec3 cl = r.rgb * r.rgb * band * (.80 + g2.r * .4);
        // what has crumbled lies below at its slope: earth and stones, gullies darker, a little green
        vec4 e = texture2D(uEarth, vFw.xz / 7.3), v = texture2D(uGravel, vFw.xz / 6.1); vec3 ta = mix(e.rgb * e.rgb, v.rgb * v.rgb * vec3(1.05, .86, .74), .5 + (g2.g - .5) * .8) * mix(vec3(1.12, .82, .66), vec3(1.10, 1.0, .9), g1.g) * (.82 + g2.r * .4); ta = mix(ta, vec3(.13, .125, .065), smoothstep(.58, .74, texture2D(uGrain, vFw.xz / 29.).a * .55 + g2.a * .45) * .6 * smoothstep(60., 200., D));
        float st = smoothstep(${kind === "far" ? "-.80, -.62" : "-.84, -.68"}, -(wn.y + (g2.r - .5) * .12)); vec3 alb = mix(ta, cl, st); alb *= .55 + .45 * smoothstep(.1, .8, vOpen); ${kind === "far" ? "alb = mix(alb, alb * vec3(.82, .80, .84), .5);" : ""}
        float k = 1. - smoothstep(120., 1500., D) * .7; vec3 off = mix(vec3(n.x - .5, n.y - .5, 0.), vec3(0., n.y - .5, n.x - .5), kx) * 2.2 * st * k; { vec3 en = texture2D(uEarthN, vFw.xz / 7.3).xyz - .5; off += vec3(en.x, 0., en.y) * (1. - st) * 1.1 * k; } gW = normalize(wn + off); gO = mix(vOpen, vOpen * (.45 + .55 * smoothstep(.1, .6, n.a)), st); diffuseColor.rgb = alb;`)
      .replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(gW, 0.)).xyz);")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = .95;")
      .replace("#include <lights_fragment_begin>", "#include <lights_fragment_begin>\n{ float gs = smoothstep(-.02, .14, dot(normalize(vWn), uSunD)); reflectedLight.directDiffuse *= gs; reflectedLight.directSpecular *= gs; }").replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\nirradiance *= gO; iblIrradiance *= gO * vec3(1.08, 1., .94); radiance *= gO;");
  }, "desert-rock-" + kind)); m.name = "desert-rock-" + kind; return m;
}

interface Standing { name: RockName; s: number; x: number; yaw: number; k: number; up: number }
const WIDE: Record<RockName, number> = { butte: 105, mesa: 215, table: 250, towers: 118, fin: 160, hill: 118, range: 0 };
/** Where the mesas stand: three rows on each side, near ones few, far ones big. (The land goes on for ever.) */
function standing(from: number, to: number): Standing[] {
  const L: Standing[] = [], pick = (l: RockName[], q: number) => l[Math.floor(q * l.length) % l.length];
  const rows: { gap: number; near: number; far: number; k: [number, number]; of: RockName[]; id: number }[] = [
    { gap: 610, near: 34, far: 120, k: [0.42, 0.72], of: ["fin", "butte", "hill", "towers", "hill"], id: 1 }, { gap: 430, near: 230, far: 460, k: [0.75, 1.15], of: ["butte", "towers", "mesa", "fin", "hill", "butte"], id: 2 }, { gap: 520, near: 720, far: 1500, k: [1.25, 2.1], of: ["table", "mesa", "butte", "mesa", "towers", "table"], id: 3 }];
  for (const R of rows) for (const side of [-1, 1]) for (let i = Math.floor(from / R.gap) - 1; i <= to / R.gap; i++) { const q = i * 7 + R.id * 131 + (side > 0 ? 57 : 0), s = (i + 0.15 + own(q, 1) * 0.7 + (side > 0 ? 0.5 : 0)) * R.gap, k = mix(R.k[0], R.k[1], own(q, 2)), name = pick(R.of, own(q, 3)), x = side * (WIDE[name] * k + R.near + own(q, 4) * (R.far - R.near)); if (s < from || s > to || s < 140) continue; if (R.id === 1 && (Math.max(cut(s), cut(s - 130), cut(s + 130)) > 0 || s < 420)) continue; L.push({ name, s, x, yaw: own(q, 5) * 6.283, k, up: 0.85 + own(q, 6) * 0.35 }); }
  return L;
}

const V = 20;
/** One stretch of the canyon's two walls. */
class Wall {
  readonly mesh: THREE.Mesh; at = NaN;
  constructor(readonly len: number, readonly n: number, m: THREE.Material) { const N = 2 * (n + 1) * (V + 1), g = new THREE.BufferGeometry(), idx: number[] = []; for (const [k, t, sz] of [["position", Float32Array, 3], ["normal", Int8Array, 4]] as const) g.setAttribute(k, new THREE.BufferAttribute(new t(N * sz), sz, k === "normal")); g.setAttribute("aOpen", new THREE.BufferAttribute(new Uint8Array(N), 1, true)); for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) for (let j = 0; j < V; j++) { const a = q * (n + 1) * (V + 1) + i * (V + 1) + j, b = a + V + 1; if (q) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); } g.setIndex(idx); g.boundingSphere = new THREE.Sphere(); this.mesh = new THREE.Mesh(g, m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false; this.mesh.name = "desert-canyon"; }
  /** A strip at a time (as the land, land.ts): only when all of it stands it says where, and can be seen. Where no canyon is there is nothing to build. */
  *lay(at: number): Generator<void, void> {
    this.at = NaN; this.mesh.visible = false; { let none = true; for (let i = 0; i <= this.n; i++) none &&= cut((at + i / this.n) * this.len) <= 0.001; if (none) { this.at = at; this.mesh.userData.any = false; return; } }
    const s0 = at * this.len, d = this.len / this.n, g = this.mesh.geometry, P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Int8Array, O = g.attributes.aOpen.array as Uint8Array, A = new THREE.Vector3(), B = new THREE.Vector3(), Q = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; let v = 0;
    for (const side of [-1, 1]) for (let i = 0; i <= this.n; i++) { for (let j = 0; j <= V; j++, v++) { const s = s0 + i * d, p = face(s, j / V, side, A); P[v * 3] = p.x; P[v * 3 + 1] = p.y; P[v * 3 + 2] = p.z; O[v] = open * 255; const e = Math.max(0.35, d * 0.5), h = 0.5 / V; face(s + e, j / V, side, Q[0]); face(s - e, j / V, side, Q[1]); face(s, Math.min(1, j / V + h), side, Q[2]); face(s, Math.max(0, j / V - h), side, Q[3]); B.subVectors(Q[2], Q[3]); Q[0].sub(Q[1]); if (side > 0) B.cross(Q[0]); else B.crossVectors(Q[0], B.clone()); B.normalize(); N[v * 4] = B.x * 127; N[v * 4 + 1] = B.y * 127; N[v * 4 + 2] = B.z * 127; } yield; }
    this.at = at; for (const a of Object.values(g.attributes)) a.needsUpdate = true; g.boundingSphere!.center.set(0, 10, -(s0 + this.len / 2)); g.boundingSphere!.radius = Math.hypot(this.len / 2, 36, 22); this.mesh.userData.any = true;
  }
}
let open = 1;
/** A point of the wall: `v` from its foot (0) over the edge (0.86) and back on the top (1). */
function face(s: number, v: number, side: number, out: THREE.Vector3): THREE.Vector3 {
  const W = wallAt(s, side), H = Math.max(0.01, wallTop(s, side)), y0 = height(s) * 0.5 - 0.9, f = Math.min(1, v / 0.86), y = f * (H + 0.9), wy = y0 + y, r = ss(0.86, 1, v), k = Math.min(1, H / 6);
  // beds: hard ones stand out as ledges, soft ones have worn back
  const bed = wy / 2.35 + (vn(s / 37 + side * 3, 4.4) - 0.5) * 0.8, i = Math.floor(bed), t = bed - i, hard = own(i, 7), next = own(i + 1, 7), h = mix(hard, next, ss(0.82, 0.98, t)), joint = ridge(s / 9.5 + side * 7, wy / 60 + side, 3), bay = fbm(s / 27 + side * 5, wy / 45, 3);
  const deep = (1 - h) * 1.5 + joint * 1.5 + (bay - 0.5) * 4.2 + (vn(s / 2.4 + i * 3.1, wy / 1.7) - 0.5) * 0.55 + f * f * 1.7, foot = (1 - ss(0, 0.17, f)) * 2.4 * (0.5 + vn(s / 5, side * 2)); open = Math.min(1, 0.42 + 0.5 * h + 0.25 * f - joint * 0.3) * (0.7 + 0.3 * f);
  const x = W + (deep - foot) * k + r * 10; return out.set(center(s) + side * x, wy + (r > 0 ? (vn(s / 6, r * 2 + side) - 0.3) * 0.8 * r - ss(0, 0.25, r) * 0.25 : 0), -s);
}

export class Cliffs {
  readonly group = new THREE.Group(); private set: Partial<Record<RockName, THREE.InstancedMesh>> = {}; private range: THREE.Mesh; private near: Wall[]; private far: Wall[]; private from = NaN; private todo: [Wall, number][] = []; private list: Standing[] = []; readonly mats: THREE.Material[]; readonly walls = new THREE.Group(); /** the same shapes for the far shade */ readonly dark = new THREE.Group();
  constructor(readonly tier: Tier, R: Rocks, S: Record<string, SurfaceTextures>) {
    const pc = tier === "pc", m = rockMaterial(tier, S), f = rockMaterial(tier, S, "far"); this.mats = [m, f]; this.group.name = "desert-rocks";
    for (const n of ["butte", "mesa", "table", "towers", "fin", "hill"] as const) { const o = new THREE.InstancedMesh(R.big[n], m, 16); o.count = 0; o.frustumCulled = false; o.receiveShadow = false; o.name = "desert-" + n; this.set[n] = o; this.group.add(o); } this.range = new THREE.Mesh(R.big.range, f); this.range.frustumCulled = false; this.range.name = "desert-range"; this.group.add(this.range);
    this.near = Array.from({ length: 8 }, () => new Wall(64, pc ? 72 : 40, m)); this.far = Array.from({ length: 6 }, () => new Wall(256, pc ? 56 : 32, m)); for (const w of [...this.near, ...this.far]) { w.mesh.visible = false; this.walls.add(w.mesh); } this.group.add(this.walls);
    const hid = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); this.mats.push(hid); for (const o of Object.values(this.set)) { const d = new THREE.InstancedMesh(o.geometry, hid, 1); d.instanceMatrix = o.instanceMatrix; d.frustumCulled = false; d.onBeforeRender = () => {}; d.userData.of = o; this.dark.add(d); } for (const w of [...this.near, ...this.far]) { const d = new THREE.Mesh(w.mesh.geometry, hid); d.matrixAutoUpdate = false; d.userData.of = w.mesh; this.dark.add(d); }
  }
  /** The lowest ground under a rock's outline, so that no side of it hangs in the air. */
  private foot(t: Standing, g: THREE.BufferGeometry) { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!, rx = (b.max.x - b.min.x) * t.k * 0.46, rz = (b.max.z - b.min.z) * t.k * 0.46, c = Math.cos(t.yaw), n = Math.sin(t.yaw); let y = ground(t.s, t.x); for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, u = Math.cos(a) * rx, w = Math.sin(a) * rz, X = t.x + u * c + w * n, Z = -u * n + w * c; y = Math.min(y, Math.abs(X) > 1650 ? -9 : ground(t.s - Z, X)); } return y; }
  /** the mountains by themselves, for what mirrors them */
  mirror() { const o = new THREE.Mesh(this.range.geometry, this.range.material); o.frustumCulled = false; return o; }
  /** What stands there when the car is at `s`, the nearest walls first, as far as the time goes (as the land, land.ts). True: something close ahead is still missing. */
  update(s: number, until: number): boolean {
    this.range.position.set(0, 0, -s * 0.9); const c = Math.floor(s / 64);
    if (c !== this.from) {
      this.from = c; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), feet = this.feet; this.feet = new Map(); this.list = standing(s - 420, s + 3300); for (const o of Object.values(this.set)) o.count = 0; for (const t of this.list) { const o = this.set[t.name]!; if (o.count >= 16) continue; const at = `${t.s} ${t.x}`, y = feet.get(at) ?? this.foot(t, o.geometry); this.feet.set(at, y); o.setMatrixAt(o.count++, M.compose(new THREE.Vector3(center(t.s) + t.x, y - 1.5, -t.s), q.setFromAxisAngle(Y, t.yaw), new THREE.Vector3(t.k, t.k * t.up, t.k))); } for (const o of Object.values(this.set)) o.instanceMatrix.needsUpdate = true;
      this.todo = []; const a = (this.a = c - 1), split = (this.next = Math.ceil((c + 3) / 4)); if (until === Infinity) { this.split = split; this.now = null; }
      const want = (list: Wall[], from: number, to: number) => { const j = this.now && list.includes(this.now.w) ? this.now : null; if (j && (j.i < from || j.i > to)) this.now = null; const free = list.filter((w) => w !== this.now?.w && (Number.isNaN(w.at) || w.at < from || w.at > to)), has = new Set(list.map((w) => w.at)); if (j && this.now) has.add(j.i); for (let i = from; i <= to; i++) if (!has.has(i)) { const w = free.pop(); if (w) this.todo.push([w, i]); } };
      want(this.near, a, split * 4 - 1); want(this.far, this.split < split ? this.split : split, split + 4); this.todo.sort((p, t) => p[1] * p[0].len - t[1] * t[0].len); this.show();
    }
    while ((this.now || this.todo.length) && performance.now() < until) { if (!this.now) { const [w, i] = this.todo.shift()!; this.now = { w, i, g: w.lay(i) }; } if (this.now.g.next().done) { this.now = null; this.show(); } }
    for (const d of this.dark.children as THREE.InstancedMesh[]) { d.visible = d.userData.of.visible; if (d.isInstancedMesh) d.count = d.userData.of.count; }
    const f = this.now ? this.now.i * this.now.w.len : this.todo.length ? this.todo[0][1] * this.todo[0][0].len : Infinity; return f - s < 130;
  }
  private now: { w: Wall; i: number; g: Generator<void, void> } | null = null; private a = -2; private split = NaN; private next = NaN; /** how deep each rock stands, by where it is */ private feet = new Map<string, number>();
  /** (the coarse wall stays where fine ones follow it until all of those stand) */
  private show() { if (this.next !== this.split) { const has = new Set(this.near.map((w) => w.at)); let all = true; for (let i = this.a; i < this.next * 4; i++) all &&= has.has(i); if (all) this.split = this.next; } const { a, split } = this; for (const w of this.near) w.mesh.visible = !!w.mesh.userData.any && w.at >= a && w.at < split * 4; for (const w of this.far) w.mesh.visible = !!w.mesh.userData.any && w.at >= split; }
  dispose() { for (const o of Object.values(this.set)) { o.geometry.dispose(); o.dispose(); } this.range.geometry.dispose(); for (const w of [...this.near, ...this.far]) w.mesh.geometry.dispose(); for (const m of this.mats) m.dispose(); }
}
