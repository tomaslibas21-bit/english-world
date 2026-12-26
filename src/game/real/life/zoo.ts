// The animals' shapes (public/real/life.bin, made by tools/real/life.py) and how many of a kind are drawn at once: each has bones of its own, all their
// bones lie in one small picture that the shader reads, so a kind is one drawing for each fineness. Close up on computers hair stands on the skin (`fur`).
import * as THREE from "three";
import { bring } from "../bones";
import { CLOUDS, CLOUD_GLSL, FAR, FAR_R, MOVES, farGlsl, type Tier } from "../materials";
import { Pack, contactMaterial, contactShape, personMaterial, type Field, type PersonLook } from "../person";
import { gone } from "../see";

export type N3 = [number, number, number];
interface Raw { bones: string[]; parents: number[]; joints: N3[]; lod: { n: number; t: number; lo: N3; st: number }[] }
interface Shape { g: THREE.BufferGeometry; n: number; /** for the shade: places, bones and weights as they are */ P: Float32Array; B: Uint8Array; W: Float32Array; I: Uint16Array }
export interface Kind { name: string; at: Record<string, number>; parents: number[]; J: Float32Array; lod: Shape[] }

function shape(p: Pack, k: string, L: Raw["lod"][number]): Shape {
  const n = L.n, sum = (nm: string, w: number, bits: number) => { const q = p.raw(k + nm), o = new Uint16Array(n * w), m = bits - 1, off = bits > 256 ? 32768 : 0; for (let c = 0; c < w; c++) { let a = 0; for (let i = 0; i < n; i++) { a = (a + q[c * n + i] - off) & m; o[i * w + c] = a; } } return o; }, flat = (nm: string, w: number) => { const q = p.raw(k + nm), o = new Uint8Array(n * w); for (let c = 0; c < w; c++) for (let i = 0; i < n; i++) o[i * w + c] = q[c * n + i]; return o; };
  const Q = sum("_p", 3, 65536), P = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) P[i] = L.lo[i % 3] + Q[i] * L.st; const g = new THREE.BufferGeometry(), dir = (a: Uint16Array) => { const o = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) o[i * 4 + c] = (a[i * 3 + c] << 24) >> 24; return new THREE.BufferAttribute(o, 4, true); };
  const v = p.raw(k + "_i"), I = new Uint16Array(v.length); let hw = -1; for (let i = 0; i < v.length; i++) { const x = hw + 1 - v[i]; I[i] = x; if (x > hw) hw = x; }
  const B = flat("_b", 3), w2 = flat("_w", 2), W = new Float32Array(n * 3), b4 = new Uint8Array(n * 4), k4 = new Uint8Array(n * 4), kk = p.raw(k + "_k"), ll = p.raw(k + "_l"), oo = sum("_o", 1, 256), c3 = sum("_c", 3, 256); for (let i = 0; i < n; i++) { W[i * 3 + 1] = w2[i * 2] / 255; W[i * 3 + 2] = w2[i * 2 + 1] / 255; W[i * 3] = 1 - W[i * 3 + 1] - W[i * 3 + 2]; b4.set([B[i * 3], B[i * 3 + 1], B[i * 3 + 2], 0], i * 4); k4.set([kk[i], ll[i], 0, 0], i * 4); }
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", dir(sum("_n", 3, 256))); g.setAttribute("aD", dir(sum("_d", 3, 256))); g.setAttribute("aBi", new THREE.BufferAttribute(b4, 4)); g.setAttribute("aBw", new THREE.BufferAttribute(w2, 2, true)); g.setAttribute("aK", new THREE.BufferAttribute(k4, 4)); g.setAttribute("aO", new THREE.BufferAttribute(new Uint8Array(oo), 1, true)); g.setAttribute("color", new THREE.BufferAttribute(new Uint8Array(c3), 3, true)); g.setAttribute("aFu", new THREE.BufferAttribute(flat("_u", 2), 2, true)); g.setIndex(new THREE.BufferAttribute(I, 1));
  return { g, n, P, B, W, I };
}
export async function loadZoo(url: string): Promise<Record<string, Kind>> {
  const p = await Pack.load(url), out: Record<string, Kind> = {}; for (const [name, r] of Object.entries((p.info as unknown as { kinds: Record<string, Raw> }).kinds)) out[name] = { name, at: Object.fromEntries(r.bones.map((b, i) => [b, i])), parents: r.parents, J: new Float32Array(r.joints.flat()), lod: r.lod.map((L, i) => shape(p, name + i, L)) }; return out;
}

// ------------------------------------------------------------------------------------------ one animal
const e = new THREE.Euler(), q0 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
/** One animal's bones: turns `L` against the bone before, turns `G` and places `P` in its own room (feet at 0, looking to +z). */
export class Beast {
  readonly L: THREE.Quaternion[]; readonly G: THREE.Quaternion[]; readonly P: THREE.Vector3[]; readonly S: Float32Array; readonly n: number; readonly hip = new THREE.Vector3(); readonly tilt = new THREE.Quaternion(); readonly M: Float32Array;
  x = 0; y = 0; z = 0; h = 0; size = 1; /** how strong the soft shade under it is, and how long and wide */ soft: N3 = [1, 0.7, 0.4]; tint = [0xffffff, 0x222222, 0xffffff, 0]; seen = true; lod = -1; far = 0;
  constructor(readonly K: Kind) { this.n = K.parents.length; const q = () => Array.from({ length: this.n }, () => new THREE.Quaternion()); this.L = q(); this.G = q(); this.P = Array.from({ length: this.n }, () => new THREE.Vector3()); this.S = new Float32Array(this.n).fill(1); this.M = new Float32Array(this.n * 12); }
  bone(b: string) { return this.K.at[b]; }
  /** back to how it was made */
  rest() { for (const q of this.L) q.identity(); this.hip.set(0, 0, 0); this.tilt.identity(); this.S.fill(1); }
  /** turns a bone by x, then z, then y (radians) */
  turn(b: string, x: number, y = 0, z = 0) { const i = this.K.at[b]; if (i !== undefined) this.L[i].multiply(q0.setFromEuler(e.set(x, y, z, "YXZ"))); }
  joint(i: number, o: THREE.Vector3) { return o.fromArray(this.K.J, i * 3); }
  /** works out places and turns of all bones from `from` on */
  solve(from = 0) {
    const { parents, J } = this.K; for (let i = from; i < this.n; i++) { const p = parents[i]; if (p < 0) { this.G[i].copy(this.tilt).multiply(this.L[i]); this.P[i].fromArray(J, i * 3).add(this.hip); } else { this.G[i].copy(this.G[p]).multiply(this.L[i]); this.P[i].set(J[i * 3] - J[p * 3], J[i * 3 + 1] - J[p * 3 + 1], J[i * 3 + 2] - J[p * 3 + 2]).applyQuaternion(this.G[p]).add(this.P[p]); } }
  }
  /** the turn of a bone that takes the way to the next one from how it was made to `d`, its bend towards `pole` */
  private aim(i: number, next: number, d: THREE.Vector3, pole: THREE.Vector3, restPole: THREE.Vector3, out: THREE.Quaternion) {
    const J = this.K.J, a = v3.set(J[next * 3] - J[i * 3], J[next * 3 + 1] - J[i * 3 + 1], J[next * 3 + 2] - J[i * 3 + 2]), basis = (m: THREE.Matrix4, u: THREE.Vector3, w: THREE.Vector3) => { const x = u.clone().normalize(), z = w.clone().addScaledVector(x, -w.dot(x)).normalize(); return m.makeBasis(x, z.clone().cross(x), z); }; basis(m0, a, restPole); basis(m1, d, pole); return out.setFromRotationMatrix(m1.multiply(m0.transpose()));
  }
  /** bends the two bones `a`, `b` so that joint `c` comes to `to` (own room), the bend towards `pole` (`was`: where it bends as it was made); call after solve(), then the bones behind have their places, too */
  reach(a: number, b: number, c: number, to: THREE.Vector3, pole: THREE.Vector3, was: THREE.Vector3) {
    const J = this.K.J, l1 = Math.hypot(J[b * 3] - J[a * 3], J[b * 3 + 1] - J[a * 3 + 1], J[b * 3 + 2] - J[a * 3 + 2]), l2 = Math.hypot(J[c * 3] - J[b * 3], J[c * 3 + 1] - J[b * 3 + 1], J[c * 3 + 2] - J[b * 3 + 2]), A = this.P[a], D = v0.copy(to).sub(A), L = Math.min(Math.max(D.length(), Math.abs(l1 - l2) + 1e-3), (l1 + l2) * 0.998), u = D.normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = v1.copy(pole).addScaledVector(u, -pole.dot(u)).normalize(), e1 = v2.copy(u).multiplyScalar(x).addScaledVector(p, h), e2 = v4.copy(u).multiplyScalar(L).sub(e1), pg = this.G[this.K.parents[a]];
    this.aim(a, b, e1, p, was, qa); this.aim(b, c, e2, p, was, qb); this.G[a].copy(qa); this.G[b].copy(qb); this.L[a].copy(qc.copy(pg).invert()).multiply(qa); this.L[b].copy(qc.copy(qa).invert()).multiply(qb); this.P[b].copy(A).add(e1); this.P[c].copy(A).addScaledVector(u, L);
  }
  /** a bone's turn in the animal's own room, whatever the ones before it do; `next`: the bones right behind that go along */
  whole(i: number, g: THREE.Quaternion, next: number[] = []) { const pg = this.G[this.K.parents[i]]; this.G[i].copy(g); this.L[i].copy(qc.copy(pg).invert()).multiply(g); const J = this.K.J; let p = i; for (const j of next) { this.G[j].copy(this.G[p]).multiply(this.L[j]); this.P[j].set(J[j * 3] - J[p * 3], J[j * 3 + 1] - J[p * 3 + 1], J[j * 3 + 2] - J[p * 3 + 2]).applyQuaternion(this.G[p]).add(this.P[p]); p = j; } }
  /** what the shader reads: for each bone how a point of the resting shape moves (three rows) */
  done() {
    const J = this.K.J, M = this.M; for (let i = 0; i < this.n; i++) { const q = this.G[i], s = this.S[i], x = q.x, y = q.y, z = q.z, w = q.w, a = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], p = this.P[i], X = J[i * 3], Y = J[i * 3 + 1], Z = J[i * 3 + 2], o = i * 12; for (let r = 0; r < 3; r++) { const A = a[r * 3] * s, B = a[r * 3 + 1] * s, C = a[r * 3 + 2] * s; M[o + r * 4] = A; M[o + r * 4 + 1] = B; M[o + r * 4 + 2] = C; M[o + r * 4 + 3] = p.getComponent(r) - (A * X + B * Y + C * Z); } }
  }
}

// ------------------------------------------------------------------------------------------ all of a kind
export interface Look { /** hair: how long the longest is (m; 0: none), how many hairs to the metre */ fur?: number; hairs?: number; /** colours of eye, bare skin, horn, mouth */ eye?: string; bare?: string; horn?: string; pink?: string; /** a slit instead of a round pupil */ slit?: boolean; /** changes `mk`, how much of the second and third colour there is and a shade, before anything else (GLSL) */ coat?: string; /** further paint (GLSL): `c` the colour, `vB` the place on the resting shape, `vK.x` the kind of surface, `vFu` along and across a feather */ more?: string; rough?: string; /** from so far on only the middle, from so far on only the coarse shape, beyond that nothing (m) */ reach?: N3 }
const lin = (c: string) => { const q = new THREE.Color(c); return new THREE.Vector3(q.r, q.g, q.b); };
const BONES = `attribute vec4 aD, aBi, aK; attribute vec2 aBw, aFu; attribute vec2 iRow; attribute vec4 iTint; uniform sampler2D uBones; varying vec2 vFu; varying vec4 vK; flat varying float vKi; varying vec3 vC1, vC2, vC3, vD; varying float vSeed;
  vec3 tint(float c){ return pow(vec3(floor(c / 65536.), mod(floor(c / 256.), 256.), mod(c, 256.)) / 255., vec3(2.2)); } mat4 boneAt(float b){ int r = int(iRow.x + .5), i = int(b + .5) * 3; return transpose(mat4(texelFetch(uBones, ivec2(i, r), 0), texelFetch(uBones, ivec2(i + 1, r), 0), texelFetch(uBones, ivec2(i + 2, r), 0), vec4(0., 0., 0., 1.))); } mat4 beast; `;
export class Herd {
  readonly group = new THREE.Group(); readonly all: Beast[] = []; private tex: THREE.DataTexture; private data: Float32Array; private lods: { mesh: THREE.InstancedMesh; row: THREE.InstancedBufferAttribute; tint: THREE.InstancedBufferAttribute }[] = []; private fur: Herd["lods"][number] | null = null; private wide: number; private m4 = new THREE.Matrix4(); private ball = new THREE.Sphere(); reach: N3;
  constructor(readonly K: Kind, readonly tier: Tier, field: Field | undefined, readonly most: number, look: Look = {}) {
    const pc = tier === "pc", nb = K.parents.length; this.reach = look.reach ?? (pc ? [7, 22, 70] : [9, 20, 45]); this.wide = nb * 3; this.data = new Float32Array(this.wide * most * 4); this.tex = new THREE.DataTexture(this.data, this.wide, most, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; this.group.name = "beasts-" + K.name;
    const own = { uniforms: { ownMap: MOVES.map, ownM: MOVES.m, ownR: { value: new THREE.Vector2(0.0005, 0.0005) } } } as unknown as PersonLook["own"], L: PersonLook = { tier: "phone", own, px: { value: 0.001 }, clear: 0.02, field, ao: true };
    const mk = (shell: boolean) => {
      const m = personMaterial(L, { vertexColors: true, envMapIntensity: 0.6, side: THREE.DoubleSide, ...(shell ? { alphaToCoverage: true } : {}) }, "beast-" + K.name + (shell ? "-fur" : ""), {
        vert: BONES + (shell ? "uniform float uFur;" : ""), move: `transformed = (beast * vec4(transformed, 1.)).xyz;${shell ? ` { float l = aK.y / 85. * uFur, h = iRow.y; vec3 d = normalize(mat3(beast) * aD.xyz); transformed += normalize(objectNormal) * l * h * (.55 - .2 * h) + (d * .9 - vec3(0., .2, 0.)) * l * h * h * .9; }` : ""}`,
        late: `vGone = fract(iRow.x) * 2.5; { vec4 ip = instanceMatrix * vec4(transformed, 1.); vOwn = (ownM * modelMatrix * (ip + vec4(normalize(mat3(instanceMatrix) * objectNormal) * .004, 0.))).xyz; vWp = (modelMatrix * ip).xyz; } vK = vec4(aK.x, aK.y / 85., iRow.y, 0.); vKi = aK.x; vFu = aFu; vC1 = tint(iTint.x); vC2 = tint(iTint.y); vC3 = tint(iTint.z); vSeed = iTint.w; vD = aD.xyz;`,
        frag: `varying vec2 vFu; varying vec4 vK; flat varying float vKi; varying vec3 vC1, vC2, vC3, vD; varying float vSeed; uniform vec3 uEye, uBare, uHorn, uPink; uniform float uHairs; float gRel; float gGloss;
          float h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1., 0., 0.)), f.x), mix(h3(i + vec3(0., 1., 0.)), h3(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(h3(i + vec3(0., 0., 1.)), h3(i + vec3(1., 0., 1.)), f.x), mix(h3(i + vec3(0., 1., 1.)), h3(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }`,
        color: `gRel = 0.; gGloss = 0.; float kd = vKi, wide = max(length(dFdx(vB)), length(dFdy(vB))); { vec3 mk = vColor.rgb * 1.2; ${look.coat ?? ""} vec3 c = mix(mix(vC1, vC2, min(1., mk.r)), vC3, min(1., mk.g)) * mk.b;
          if (kd < .5) { vec3 d = normalize(vD); vec3 p = vB - d * dot(vB, d) * .7; float nr = 1. - smoothstep(.0008, .004, wide), s = n3(p * 620. + vSeed) * .6 + n3(p * 1300.) * .4; c *= mix(1., .66 + .68 * s, nr * ${shell ? "0." : ".8"}) * (.9 + .2 * n3(vB * 45. + vSeed)); gRel = s * .0007 * nr;
            ${shell ? `{ float hs = uHairs * exp2(-ceil(min(log2(max(1.,wide*uHairs*1.9)),3.) - .001)); vec3 g = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6) * vB * hs; g += (vec3(n3(g * .37), n3(g * .37 + 9.), n3(g * .37 + 21.)) - .5) * 1.9; vec3 i = floor(g), f = fract(g) - .5; float a = h3(i + 3.), far = smoothstep(.6, 1.4, wide * hs), h = vK.z; vec3 o = vec3(h3(i + 11.), h3(i + 23.), h3(i + 37.)) - .5; float r = .62 * (1. - h * (.75 + .5 * a)), t = length(f - o * .42), al = mix(smoothstep(-(r+.10),-(r-.10),-t), .9 * (1. - h) * (1. - h), far); if (vK.y < .03) discard; diffuseColor.a = al; if (al < .12) discard; c *= (.50 + .62 * h) * (.80 + .42 * a); }` : ""} }
          else if (kd < 1.5) { c = uBare * (.75 + .5 * n3(vB * 900.)); gRel = n3(vB * 1100.) * .0007; gGloss = .45; }
          else if (kd < 2.5) { float t = vFu.x; ${look.slit ? "float pu = smoothstep(-.02,0.,-(abs(cos(vFu.y*6.2832))*t-.026)) * step(t, .21);" : "float pu = smoothstep(-.15, -.125, -t);"} c = mix(uEye * (.6 + .9 * smoothstep(.12, .24, t)) * (.8 + .4 * n3(vec3(vFu.y * 60., t * 4., 1.))), vec3(.004), pu); c = mix(c, vec3(.012, .009, .008), smoothstep(.27, .31, t)); gGloss = .95; }
          else if (kd > 4.5 && kd < 5.5) { c = uHorn * (.8 + .4 * n3(vB * 300.)); gGloss = .55; }
          else if (kd > 7.5 && kd < 8.5) { c = vec3(.75, .73, .68); }
          else if (kd > 6.5 && kd < 7.5) { c = uPink * (.85 + .3 * n3(vB * 500.)); gGloss = .7; }
          ${look.more ?? ""} diffuseColor.rgb = c; }`,
        rough: `roughnessFactor = mix(${look.rough ?? ".78"}, .12, gGloss);`, normal: shell ? "" : "{ float g = smoothstep(.12, .5, abs(dot(normalize(vViewPosition), normal))); normal = bumped(normal, -vViewPosition, gRel, g); }",
        ambient: "iblIrradiance = mix(vec3(dot(iblIrradiance, vec3(.3, .5, .2))), iblIrradiance, .7) * 1.1;",
        uniforms: { uBones: { value: this.tex }, uFur: { value: look.fur ?? 0 }, uHairs: { value: look.hairs ?? 620 }, uEye: { value: lin(look.eye ?? "#4a2a12") }, uBare: { value: lin(look.bare ?? "#241c1a") }, uHorn: { value: lin(look.horn ?? "#3a322c") }, uPink: { value: lin(look.pink ?? "#c9727a") }, uCloudAt: CLOUDS.at, uCloudK: CLOUDS.k, uFarMap: FAR.map, uFarM: FAR.m, uFarR: FAR_R } }), base = m.onBeforeCompile;
      m.onBeforeCompile = (sh, r) => { base.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace("#include <beginnormal_vertex>", "beast = boneAt(aBi.x) * (1. - aBw.x - aBw.y) + boneAt(aBi.y) * aBw.x + boneAt(aBi.z) * aBw.y;\n#include <beginnormal_vertex>\nobjectNormal = mat3(beast) * objectNormal;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uFarR; ${CLOUD_GLSL}`).replace("void main() {", `${farGlsl(4)}\nvoid main() {`).replace("gOwn = ownShade();", "gOwn = ownShade() * cloudSun(vWp.xz) * farSun(vWp, vec3(0.));"); }; return m;
    };
    const make = (g0: THREE.BufferGeometry, m: THREE.Material, count: number) => { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g0.attributes)) g.setAttribute(k, a); g.setIndex(g0.index); const inst = (n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }, mesh = new THREE.InstancedMesh(g, m, count), row = inst(2), tint = inst(4); g.setAttribute("iRow", row); g.setAttribute("iTint", tint); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.name = "beast-" + K.name; this.group.add(mesh); return { mesh, row, tint }; };
    const skin = mk(false); this.lods = K.lod.map((s) => make(s.g, skin, most)); if (pc && look.fur) { this.fur = make(K.lod[0].g, mk(true), 2 * SHELLS); this.fur.mesh.renderOrder = 1; }
  }
  add(o: Partial<Beast> = {}): Beast { const b = Object.assign(new Beast(this.K), o); this.all.push(b); return b; }
  /** says who is drawn how finely, before they are posed: `lod` < 0 is not seen at all */
  sort(cam: THREE.Camera | null, see: THREE.Frustum | null) {
    for (const b of this.all) { if (!b.seen) { b.lod = -1; continue; } const d = cam ? Math.hypot(b.x - cam.position.x, b.y - cam.position.y, b.z - cam.position.z) / b.size : 1; b.far = d; if (d > this.reach[2]) { b.lod = -1; continue; } this.ball.center.set(b.x, b.y + 0.3 * b.size, b.z); this.ball.radius = 1.5 * b.size; if (see && !see.intersectsSphere(this.ball)) { b.lod = -1; continue; } const n = this.lods.length; b.lod = Math.min(n - 1, d < this.reach[0] ? 0 : d < this.reach[1] ? 1 : 2); }
  }
  /** hands the poses over (after Beast.done) */
  draw() {
    const C = this.lods.map(() => 0); let row = 0, near = 0; const hair: Beast[] = [], F = this.fur; for (const b of this.all) { if (b.lod < 0 || row >= this.most) continue; this.data.set(b.M, row * this.wide * 4); const L = this.lods[b.lod], i = C[b.lod]++; this.place(b); L.mesh.setMatrixAt(i, this.m4); const at = row + 0.4 * gone(b.x, b.z); /* (a row, and behind the point how far it has gone out of the camera's way: see.ts) */ L.row.setXY(i, at, 0); L.tint.setXYZW(i, b.tint[0], b.tint[1], b.tint[2], b.tint[3]);
      if (F && b.lod === 0 && b.far < 4 && hair.length < 2) { hair.push(b); const n = b.far < 2.2 ? SHELLS : SHELLS - 5; for (let s = 1; s <= n; s++) { F.mesh.setMatrixAt(near, this.m4); F.row.setXY(near, at, s / n); F.tint.setXYZW(near, b.tint[0], b.tint[1], b.tint[2], b.tint[3]); near++; } } row++; }
    if (row) bring(this.tex); for (const [L, n] of [...this.lods.map((L, i) => [L, C[i]] as const), ...(F ? [[F, near] as const] : [])]) { L.mesh.count = n; L.mesh.visible = n > 0; if (n) { L.mesh.instanceMatrix.needsUpdate = L.row.needsUpdate = L.tint.needsUpdate = true; } }
  }
  private place(b: Beast) { const c = Math.cos(b.h) * b.size, s = Math.sin(b.h) * b.size; this.m4.set(c, 0, s, b.x, 0, b.size, 0, b.y, -s, 0, c, b.z, 0, 0, 0, 1); }
  dispose() { this.group.removeFromParent(); this.tex.dispose(); for (const L of [...this.lods, ...(this.fur ? [this.fur] : [])]) { L.mesh.geometry.dispose(); (L.mesh.material as THREE.Material).dispose(); L.mesh.dispose(); } }
}
const SHELLS = 14;

/** What the animals near the learner throw their shade with: the coarse shapes, bent here and not on the card (stage.ts draws whatever moves with one plain material), and the soft dark patch under each. */
export class Shade {
  readonly mesh: THREE.Mesh; readonly under: THREE.InstancedMesh; private pos: THREE.BufferAttribute; private idx: THREE.BufferAttribute; private q = new THREE.Matrix4();
  constructor(private points = 9000, tris = 14000, most = 90) { const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(points * 3), 3); this.pos.setUsage(THREE.DynamicDrawUsage); this.idx = new THREE.BufferAttribute(new Uint16Array(tris * 3), 1); this.idx.setUsage(THREE.DynamicDrawUsage); g.setAttribute("position", this.pos); g.setIndex(this.idx); this.mesh = new THREE.Mesh(g); this.mesh.frustumCulled = false; this.mesh.name = "beasts-shade"; this.under = new THREE.InstancedMesh(contactShape(), contactMaterial(), most); this.under.frustumCulled = false; this.under.count = 0; this.under.name = "beasts-under"; }
  /** `near`: those within reach of the moving shade's picture (posed this moment) */
  draw(near: Beast[], ground: (b: Beast) => number) {
    let v = 0, t = 0, n = 0; const P = this.pos.array as Float32Array, I = this.idx.array as Uint16Array; for (const b of near) { const s = b.K.lod[b.K.lod.length - 1]; if (v + s.n > this.points || t + s.I.length > I.length) break; const c = Math.cos(b.h) * b.size, sn = Math.sin(b.h) * b.size, M = b.M; for (let i = 0; i < s.n; i++) { const x = s.P[i * 3], y = s.P[i * 3 + 1], z = s.P[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let k = 0; k < 3; k++) { const w = s.W[i * 3 + k]; if (w <= 0) continue; const o = s.B[i * 3 + k] * 12; X += w * (M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3]); Y += w * (M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7]); Z += w * (M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11]); } const j = (v + i) * 3; P[j] = b.x + c * X + sn * Z; P[j + 1] = b.y + b.size * Y; P[j + 2] = b.z - sn * X + c * Z; } for (let i = 0; i < s.I.length; i++) I[t + i] = s.I[i] + v; v += s.n; t += s.I.length;
      const g = ground(b), up = Math.max(0, b.y - g), k = b.soft[0] * Math.max(0, 1 - up * 2.2); if (k > 0.03 && n < this.under.instanceMatrix.count) { const w = b.soft[2] * b.size, l = b.soft[1] * b.size, C = Math.cos(b.h), S = Math.sin(b.h); this.q.set(C * w, 0, S * l, b.x, 0, k, 0, g + 0.006, -S * w, 0, C * l, b.z, 0, 0, 0, 1); this.under.setMatrixAt(n++, this.q); } }
    this.mesh.geometry.setDrawRange(0, t); this.mesh.visible = t > 0; if (t) { this.pos.clearUpdateRanges(); this.pos.addUpdateRange(0, v * 3); this.pos.needsUpdate = true; this.idx.clearUpdateRanges(); this.idx.addUpdateRange(0, t); this.idx.needsUpdate = true; } this.under.count = n; this.under.visible = n > 0; if (n) this.under.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.under.geometry.dispose(); (this.under.material as THREE.Material).dispose(); this.under.dispose(); }
}
