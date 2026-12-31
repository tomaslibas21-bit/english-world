// The land the road runs through, and the road itself. Along the asphalt it is the game's own (track.ts: every bend and
// rise), beyond it the desert as it lies: a shoulder of gravel, a ditch, low swells, dry streams that pass under the road,
// a canyon the road was cut through (CANYON), and the slow climb to the hills. `ground` says how high it is anywhere, so
// plants, poles and rocks stand on it. It is built in strips that move ahead with the car: fine near, coarse far off.
import * as THREE from "three";
import { center, height, ROAD_HALF } from "../../road/track";
import { exitHalf } from "../../world/roadExit";
import { looseMaterial, type Tier } from "../materials";
import type { SurfaceTextures } from "../surfaces";
import { fbm, mix, own, ridge, ss, vn } from "./noise";
import { airy } from "./sky";

/** Where the road runs between walls of rock (metres along it): the game's second stretch falls here. */
export const CANYON: [number, number][] = [[1255, 1850], [2010, 2640]];
export const cut = (s: number) => { let e = 0; for (const [a, b] of CANYON) e = Math.max(e, ss(a, a + 46, s) * (1 - ss(b - 46, b, s))); return e; };
/** How far from the road's middle the wall's foot stands, and how high its top is. */
export const wallAt = (s: number, side: number) => 14.6 + 5.5 * vn(s / 83 + side * 9, 3.3) + 2.6 * vn(s / 21 + side * 4, 8.1);
/** The canyon's tableland at its ends: 0 below, 1 on top, up over three beds of cliff with ledges between; its edge wanders. */
export function rise(s: number, x: number): number { let e = 0; for (const [a, b] of CANYON) { const w = (fbm(x / 58 + a, a * 0.01, 3) - 0.5) * 62 + (vn(x / 11, a) - 0.5) * 7, t = Math.min(s - a - w, b - s + w) / 30; if (t > 0) e = Math.max(e, 0.40 * ss(0.03, 0.16, t) + 0.05 * ss(0.16, 0.42, t) + 0.20 * ss(0.42, 0.50, t) + 0.05 * ss(0.5, 0.78, t) + 0.30 * ss(0.78, 0.88, t)); } return e; }
export const wallTop = (s: number, side: number) => (12 + 13 * vn(s / 170 + side * 31, 1.7) + 4 * vn(s / 47 + side * 7, 5.2)) * rise(s, side * 19);
export const half = (s: number) => (s < 0 ? exitHalf(s) : ROAD_HALF);
/** The dry streams: where the k-th crosses under the road, and its way through the land. */
export const WASH = 340;
export const washAt = (k: number) => k * WASH + 60 + own(k, 1) * 190;
const washLine = (k: number, x: number) => washAt(k) + 15 * Math.sin(x / 41 + k * 2.1) + 26 * Math.sin(x / 117 + k) + x * (own(k, 2) - 0.5) * 0.5 - (15 * Math.sin(k * 2.1) + 26 * Math.sin(k));
/** 1 in the bed of a dry stream */
export function wash(s: number, x: number): number { if (Math.abs(x) > 420) return 0; let w = 0; const k0 = Math.round((s - 155) / WASH); for (let k = Math.max(1, k0 - 1); k <= k0 + 1; k++) { const wide = 3.4 + 2.4 * own(k, 3) + 1.5 * vn(x / 17, k), d = Math.abs(s - washLine(k, x)); w = Math.max(w, 1 - ss(wide * 0.55, wide * 1.35, d)); } return w * (1 - cut(s)); }

/** The land's height at `s` along the road, `x` to its right (metres), the road's own height included. */
export function ground(s: number, x: number): number {
  const a = Math.abs(x), o = a - half(s), y0 = height(s); if (o <= 0) return y0 - 0.02;
  const side = x < 0 ? -1 : 1, far = ss(8, 70, o), wx = center(s) + x, c = cut(s);
  let y = y0 * (1 - far * 0.85) - 0.045 - Math.min(o, 2.2) * 0.045;
  y -= 0.62 * ss(2.2, 5.6, o) * (1 - ss(6.2, 11, o)) * (0.35 + 0.65 * vn(s / 43 + side * 5, 2)) ; // (the ditch)
  y += (vn(s / 6.3, wx / 5.1) - 0.5) * 0.24 * ss(2.4, 7, o) + (vn(s / 2.3, wx / 2.1) - 0.5) * 0.07 * ss(3, 6, o);
  y += (fbm(s / 74 + 5, wx / 61, 3) - 0.46) * 5.2 * ss(6, 90, o) + (fbm(s / 310, wx / 260 + 8, 2) - 0.45) * 13 * ss(60, 340, o);
  y += Math.max(0, o - 170) * 0.03 + ridge(s / 420 + side * 3, wx / 330, 3) * 62 * ss(330, 1250, o);
  const w = wash(s, x), z = rise(s, x); if (w > 0) y -= w * (1.55 + 0.5 * vn(s / 9, wx / 9)) * ss(0.9, 4.2, o) * (0.75 + 0.25 * ss(4, 30, o));
  if (c > 0 || z > 0) { const W = wallAt(s, side), H = (12 + 13 * vn(s / 170 + side * 31, 1.7) + 4 * vn(s / 47 + side * 7, 5.2)) * z; y = mix(y, y0 * 0.5 - 0.1 + ss(W - 6, W, a) * (0.7 + 1.5 * vn(s / 7, side * 3)) * (1 - ss(W + 9, W + 60, a)), c * ss(7, 11, a) * (1 - ss(W + 40, W + 160, a))); y += H * ss(W + 3.5, W + 9, a) * (0.93 + 0.07 * vn(s / 11, wx / 9)) + z * ss(W + 9, W + 60, a) * (vn(s / 33, wx / 29) - 0.4) * 5; }
  return y;
}
/** The same as a place in the world. */
export const spot = (s: number, x: number, up = 0, out = new THREE.Vector3()) => out.set(center(s) + x, ground(s, x) + up, -s);

const LAT = [0, 0.7, 1.5, 2.3, 3.2, 4.2, 5.3, 6.5, 7.8, 9.2, 10.8, 12.6, 14.6, 16.8, 19.4, 22.4, 26, 30.5, 36, 43, 52, 63, 78, 98, 125, 162, 215, 290, 400, 560, 800, 1150, 1700];
interface Lod { len: number; rows: number; lat: number[]; road: number }
const LODS: Lod[] = [{ len: 64, rows: 32, lat: LAT, road: 6 }, { len: 256, rows: 32, lat: LAT.filter((_, i) => i % 2 === 0), road: 2 }];
const NEAR = 5, AHEAD = 2700;

/** One stretch of land and road; used again further on when the car has passed it. */
class Stretch {
  readonly land: THREE.Mesh; readonly road: THREE.Mesh; at = NaN;
  constructor(readonly L: Lod, land: THREE.Material, road: THREE.Material) {
    const nl = L.lat.length, R = L.rows + 1, idx: number[] = [], ir: number[] = [], C = L.road + 1;
    for (let s = 0; s < 2; s++) for (let i = 0; i < L.rows; i++) for (let j = 0; j < nl; j++) { const a = s * R * (nl + 1) + i * (nl + 1) + j, b = a + nl + 1; if (s) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
    for (let i = 0; i < L.rows; i++) for (let j = 0; j < L.road; j++) { const a = i * C + j, b = a + C; ir.push(a, a + 1, b, a + 1, b + 1, b); }
    const geo = (n: number, ix: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(n * 4), 4, true)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(); return g; };
    const g = geo(2 * R * (nl + 1), idx); g.setAttribute("aBed", new THREE.BufferAttribute(new Uint8Array(2 * R * (nl + 1) * 4), 4, true)); this.land = new THREE.Mesh(g, land); this.road = new THREE.Mesh(geo(R * C, ir), road); this.land.name = "desert-land"; this.road.name = "desert-road"; for (const o of [this.land, this.road]) { o.receiveShadow = true; o.visible = false; o.matrixAutoUpdate = false; }
  }
  /** A row at a time, so that it can be laid between the pictures: eleven thousand questions to `ground` are thirty milliseconds, and in one go the drive stood still for that long every two seconds. Only when all of it lies there it says where (`at`), and can be seen. */
  *lay(at: number): Generator<void, void> {
    this.at = NaN; this.land.visible = this.road.visible = false; const { len, rows, lat, road } = this.L, s0 = at * len, nl = lat.length, g = this.land.geometry, P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Int8Array, U = g.attributes.uv.array as Float32Array, B = g.attributes.aBed.array as Uint8Array, d = len / rows; let v = 0, lo = 1e9, hi = -1e9;
    for (const side of [-1, 1]) for (let i = 0; i <= rows; i++) { const s = s0 + i * d, h = half(s), cx = center(s), join = len < 256 && s % 256 === 0; /* (where a coarse stretch may follow: its straight lines, or the sky shows through) */ for (let j = 0; j <= nl; j++, v++) { // (the first point lies under the asphalt)
      const x = side * (j ? h + lat[j - 1] : h - 0.3), y = join && j && !(j & 1) ? mix(ground(s, side * (h + lat[j - 2])), ground(s, side * (h + lat[j])), (lat[j - 1] - lat[j - 2]) / (lat[j] - lat[j - 2])) : ground(s, x) - (j ? 0 : 0.1), e = Math.max(0.35, lat[Math.max(0, j - 1)] * 0.05), q = side * (j ? 1 : 1.02), hx = (ground(s, x + q * e) - ground(s, x - q * e * (j > 1 ? 1 : 0))) / (e * (j > 1 ? 2 : 1)), hs = (ground(s + e, x) - ground(s - e, x)) / (2 * e), l = 1 / Math.hypot(hx, 1, hs); P[v * 3] = cx + x; P[v * 3 + 1] = y; P[v * 3 + 2] = -s; N[v * 4] = -side * hx * l * 127; N[v * 4 + 1] = l * 127; N[v * 4 + 2] = hs * l * 127; U[v * 2] = x; U[v * 2 + 1] = s; B[v * 4] = wash(s, x) * 255; B[v * 4 + 1] = cut(s) * 255; lo = Math.min(lo, y); hi = Math.max(hi, y); } yield; }
    this.at = at; const put = (m: THREE.Mesh, w: number) => { const q = m.geometry.boundingSphere!; q.center.set(0, (lo + hi) / 2, -(s0 + len / 2)); q.radius = Math.hypot(w, len / 2, (hi - lo) / 2 + 4); for (const a of Object.values(m.geometry.attributes)) a.needsUpdate = true; }; put(this.land, 1720);
    const q = this.road.geometry, p = q.attributes.position.array as Float32Array, n = q.attributes.normal.array as Int8Array, u = q.attributes.uv.array as Float32Array; v = 0; for (let i = 0; i <= rows; i++) { const s = s0 + i * d, h = half(s), y = height(s), hs = (height(s + 0.5) - height(s - 0.5)), l = 1 / Math.hypot(1, hs); for (let j = 0; j <= road; j++, v++) { const x = (j / road * 2 - 1) * h; p[v * 3] = center(s) + x; p[v * 3 + 1] = y; p[v * 3 + 2] = -s; n[v * 4] = 0; n[v * 4 + 1] = l * 127; n[v * 4 + 2] = hs * l * 127; u[v * 2] = x; u[v * 2 + 1] = s; } } put(this.road, 20);
  }
}

export class Land {
  readonly group = new THREE.Group(); private near: Stretch[]; private far: Stretch[]; private todo: [Stretch, number][] = []; private from = NaN;
  constructor(readonly tier: Tier, land: THREE.Material, road: THREE.Material) { this.group.name = "desert-land"; this.near = Array.from({ length: NEAR + 6 }, () => new Stretch(LODS[0], land, road)); this.far = Array.from({ length: Math.ceil(AHEAD / 256) + 2 }, () => new Stretch(LODS[1], land, road)); for (const q of [...this.near, ...this.far]) this.group.add(q.land, q.road);
    // (the plain beyond, out to the mountains)
    const g = new THREE.RingGeometry(1500, 8000, 48, 3).rotateX(-Math.PI / 2), n = g.attributes.position.count; g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2).fill(1000), 2)); g.setAttribute("aBed", new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true)); this.plain = new THREE.Mesh(g, land); this.plain.position.y = -9; this.plain.frustumCulled = false; this.plain.name = "desert-plain"; this.group.add(this.plain); }
  private plain: THREE.Mesh; private now: { q: Stretch; i: number; w: Generator<void, void> } | null = null; private a = -2; private split = NaN; private next = NaN;
  /** What has to lie there when the car is at `s`, the nearest first, as far as the time goes (`until`, on the page's clock). True: something close ahead is still missing. */
  update(s: number, until: number): boolean {
    this.plain.position.z = -s; WALLS.value = cut(s + 14); const c = Math.floor(s / 64);
    if (c !== this.from) {
      this.from = c; this.todo = []; const a = (this.a = Math.max(-2, c - 1)), split = (this.next = Math.ceil((c + NEAR) / 4)); if (until === Infinity) { this.split = split; this.now = null; } /* (a new run starts behind the last one) */
      const want = (list: Stretch[], from: number, to: number) => { const j = this.now && list.includes(this.now.q) ? this.now : null; if (j && (j.i < from || j.i > to)) this.now = null; const free = list.filter((q) => q !== this.now?.q && (q.at < from || q.at > to || Number.isNaN(q.at))), has = new Set(list.map((q) => q.at)); if (j && this.now) has.add(j.i); for (let i = from; i <= to; i++) if (!has.has(i)) { const q = free.pop(); if (q) this.todo.push([q, i]); } };
      want(this.near, a, split * 4 - 1); want(this.far, this.split < split ? this.split : split, split + Math.ceil(AHEAD / 256)); this.todo.sort((p, q) => p[1] * p[0].L.len - q[1] * q[0].L.len); this.show();
    }
    while ((this.now || this.todo.length) && performance.now() < until) { if (!this.now) { const [q, i] = this.todo.shift()!; this.now = { q, i, w: q.lay(i) }; } if (this.now.w.next().done) { this.now = null; this.show(); } }
    const f = this.now ? this.now.i * this.now.q.L.len : this.todo.length ? this.todo[0][1] * this.todo[0][0].L.len : Infinity; return f - s < 130;
  }
  /** The fine stretches near by, the coarse ones behind them. (Where the fine ones go on farther, the coarse one there stays until all of them lie: no hole in the land.) */
  private show() { if (this.next !== this.split) { const has = new Set(this.near.map((q) => q.at)); let all = true; for (let i = this.a; i < this.next * 4; i++) all &&= has.has(i); if (all) this.split = this.next; } const { a, split } = this; for (const q of this.far) q.land.visible = q.road.visible = q.at >= split; for (const q of this.near) q.land.visible = q.road.visible = q.at >= a && q.at < split * 4; }
  dispose() { this.plain.geometry.dispose(); for (const q of [...this.near, ...this.far]) { q.land.geometry.dispose(); q.road.geometry.dispose(); } }
}

/** How much of what lies in the shade is lit by the canyon's red walls instead of the sky (0 to 1): by where the car is. */
const WALLS = { value: 0 };
/** Light in the shade: the sky's blue is mixed with what the ground and the walls round it throw back, warm; `most`: how much of the blue goes in open land. */
const bounced = (sh: THREE.WebGLProgramParametersWithUniforms, most: string) => { sh.uniforms.uWalls = WALLS; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uWalls;").replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>\n{ float bl = dot(iblIrradiance, vec3(.3, .5, .2)); iblIrradiance = mix(iblIrradiance, bl * mix(vec3(1.07, .99, .90), vec3(1.17, .98, .83), uWalls), mix(${most}, .82, uWalls)); radiance = mix(radiance, dot(radiance, vec3(.3, .5, .2)) * vec3(1.10, .99, .88), .6 * uWalls); }`); };
const TILES = "vec4 tl(sampler2D t, vec2 p){ return texture2D(t, p); }";
/** What the road and the land share: the pictures they are painted from. */
export function landMaterials(tier: Tier, S: Record<string, SurfaceTextures>, time: { value: number }, heat: { value: number }) {
  const pc = tier === "pc", G = { uGrain: { value: S.dGrain.map }, uTime: time, uHeat: heat };
  const vert = (sh: THREE.WebGLProgramParametersWithUniforms, more = "", main = "") => { sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec2 vR; ${more}`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvR = uv; ${main}`); };
  S.asphalt.map.repeat.setScalar(1 / S.asphalt.s); S.asphalt.normal.repeat.setScalar(1 / S.asphalt.s); S.dEarth.map.repeat.setScalar(1 / S.dEarth.s); S.dEarth.normal.repeat.setScalar(1 / S.dEarth.s);
  const road = airy(looseMaterial({ tier }, { map: S.asphalt.map, normalMap: S.asphalt.normal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 1, envMapIntensity: 1 }, (sh) => {
    Object.assign(sh.uniforms, G, { uSand: { value: S.dSand.map } }); vert(sh);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec2 vR; uniform sampler2D uGrain, uSand; uniform float uTime, uHeat; float gRough, gSand, gFlat; ${TILES} float h2(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 4375.85); }
      float bar(float x, float w){ float f = fwidth(x); return clamp((w - abs(x)) / max(f, 1e-4) + .5, 0., 1.) * min(1., 2. * w / max(f, 1e-4)); }`)
      .replace("#include <map_fragment>", `
        vec4 tx = texture2D(map, vMapUv); vec3 alb = tx.rgb * tx.rgb; float gH = texture2D(normalMap, vNormalMapUv).a, x = vR.x, s = vR.y, ax = abs(x); gRough = tx.a; gFlat = 0.;
        float hw = mix(5., 6.3, smoothstep(-29.7, -4., s)); vec4 g1 = tl(uGrain, vR / vec2(31., 83.)), g2 = tl(uGrain, vR / vec2(9.1, 11.7)), g3 = tl(uGrain, vR / 2.3);
        // twenty summers: bleached grey, patchy, darker where the wheels run and where engines drip
        float l0 = dot(alb, vec3(.33)); alb = mix(alb, vec3(l0) * vec3(1.03, 1.06, .90), .85) /* (between a golden sun and a blue sky grey stone goes violet: so a breath of green in it) */ * (.98 + g1.r * .5 + (g2.g - .5) * .32); alb += vec3(.018, .014, .010) * g1.g;
        float lane = floor(x / 4. + .5), lx = x - lane * 4., wheel = exp(-pow2((abs(lx + (g1.g - .5) * .3) - .82) / .36)), oil = exp(-pow2(lx / .38)) * smoothstep(.25, .8, g1.r); alb *= 1. - wheel * .30 - oil * .30; /* (single stones: worn pale on top, dust and tar between them) */ { float st = smoothstep(-24.,-5.,-length(vFw-cameraPosition)); alb *= mix(1., .62 + .78 * smoothstep(.25, .8, gH) * (.8 + .4 * g3.g), st); } gRough -= wheel * .10 + oil * .06;
        // patches of newer asphalt, squared off, with tar along their edges
        { vec2 c = vec2(lane, floor(s / 23.)); float a = h2(c + 3.1), b = h2(c + 7.7), e = h2(c + 13.3); if (a > .74) { vec2 m = vec2((b - .5) * 1.1, (.5 + (e - .5) * .5) * 23.), z = vec2(.62 + .95 * fract(a * 17.), 1.1 + 5.5 * fract(b * 13.)); vec2 q = vec2(lx, s - c.y * 23.) - m; q += (g2.rg - .5) * .16 + (g3.rg - .5) * .05; /* (two boxes of different width: they mended what was broken and then a little more) */ vec2 z2 = vec2(z.x * (.55 + .4 * e), z.y * .38), q2 = q - vec2((fract(b * 29.) - .5) * .5, z.y * (fract(e * 23.) > .5 ? 1.15 : -1.15)); float d = min(max(abs(q.x) - z.x, abs(q.y) - z.y), max(abs(q2.x) - z2.x, abs(q2.y) - z2.y)), w = fwidth(d) + .008, in_ = smoothstep(-w,w,-d), rim = smoothstep(-(.045+w),-.012,-abs(d)) * smoothstep(.30, .55, g3.a * .5 + g2.b * .5);
          float dk = mix(.62, .90, fract(e * 9.)); alb = mix(alb, vec3(.036, .034, .031) * (.7 + g3.g * .7) + alb * dk * .72, in_ * .92); gFlat = max(gFlat, in_ * .35); alb = mix(alb, vec3(.022), rim * .62); gRough = mix(gRough, .74, rim * .6); gFlat = max(gFlat, rim * .4); } }
        // cracks: across every few metres, along the wheel tracks, a fine net where it has given way; some sealed with tar
        { float n = s / 13.7 + (g1.g - .5) * .10 + (g2.r - .5) * .05 + (g3.r - .5) * .012, k = floor(n + .5), t = (n - k) * 13.7, on = step(.26, h2(vec2(k, 5.))) * smoothstep(-1.5, .5, (h2(vec2(k, 8.)) - .3) * 9. + (h2(vec2(k, 2.)) > .5 ? x : -x)), w = max(fwidth(t), .004), cr = on * smoothstep(-(w*1.4+.012),-.004,-abs(t)) * min(1., .020 / w), seal = on * step(.6, h2(vec2(k, 11.))) * smoothstep(-(w+.055),-.03,-abs(t+(g3.g-.5)*.03)) * min(1., .085 / w);
          float al = x + (g1.r - .5) * 1.1 + (g2.g - .5) * .16 + (g3.g - .5) * .03, a2 = min(abs(al - 2.9), abs(al + 1.35)), wa = max(fwidth(al), .004), ca = min(1., .020 / wa) * smoothstep(-(wa*1.4+.012),-.003,-a2) * smoothstep(.34, .52, g1.g), sa = smoothstep(-(wa+.05),-.028,-(a2+(g3.r-.5)*.02)) * smoothstep(.46, .62, g1.g);
          float net = (1. - g3.b) * smoothstep(.60, .78, g1.r * .6 + g2.r * .5) * exp(-ddx2(vR) * 3.); float dark = max(max(cr, ca), net * .9); alb *= 1. - dark * .85; float tar = max(seal, sa); alb = mix(alb, vec3(.017, .016, .015), tar * .9); gRough = mix(gRough, .60 + g3.a * .25, tar); gFlat = max(gFlat, tar * .5); }
        // paint, worn by twenty years of tyres and sand
        { float w = .075, ln = bar(ax - (hw - .23), w), dl = LANEAT(s), on = s < 64. ? step(mod(s + 14., 8.), 3.) * step(-14., s) : step(mod(s, 9.), 3.), dv = bar(ax - dl, .068) * on; if (s < -12.) dv = bar(x, .09) * step(mod(s + 28.7, 4.5), 2.5);
          float p = max(ln, dv), worn = smoothstep(-.8,-.42,-(g2.r*.42+g3.g*.38+(1.-gH)*.34+wheel*.05)); alb = mix(alb, vec3(.80, .765, .69) * (.72 + .30 * gH) * (.86 + g3.r * .22), p * (.30 + .66 * worn)); gRough = mix(gRough, .72, p * worn); }
        // sand the wind has carried over the edges, and dust between the wheels
        { float in_ = hw - ax, reach = .10 + 1.9 * pow(max(0., g1.g * .72 + g2.r * .42 - .34), 1.35), t = smoothstep(-reach,-(reach*.25-.05),-(in_+(g3.r-.5)*.35+(gH-.5)*.1)), du = (1. - wheel) * smoothstep(.5, .85, g1.r * .6 + g2.g * .5) * .30; vec4 sa = tl(uSand, vR / 4.4); gSand = clamp(max(t, du * (.4 + .6 * step(.5, gH))), 0., 1.); alb = mix(alb, sa.rgb * sa.rgb * vec3(.86, .74, .62), gSand * .93); gRough = mix(gRough, .97, gSand); gFlat = max(gFlat, t * .7); }
        diffuseColor.rgb = alb;`.replace("LANEAT(s)", "(2. * (s < 64. ? smoothstep(-15., 0., s) : 1.))").replace("ddx2(vR)", "length(fwidth(vR))"))
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(gRough, .3, 1.);")
      .replace("#include <normal_fragment_maps>", "vec3 nWas = normal;\n#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nWas, clamp(gFlat + smoothstep(8., 60., length(vViewPosition)) * .6, 0., 1.)));")
      // hot air lies on the asphalt: far ahead, where one looks along it, it mirrors the sky and trembles
      .replace("#include <opaque_fragment>", `{ vec3 W = vFw - cameraPosition; float L = length(W); vec3 d = W / L; float gz = -dot(d, inverseTransformDirection(nonPerturbedNormal, viewMatrix)), wv = sin(vFw.z * .19 + uTime * 2.7) * .5 + sin(vFw.z * .43 - uTime * 4.1 + vFw.x * .6) * .3; float m = uHeat * smoothstep(-.03,-.011,-(gz+wv*.0028+(g1.r-.5)*.008)) * smoothstep(45., 140., L); outgoingLight = mix(outgoingLight, skyAt(normalize(vec3(d.x, .02 + max(gz, 0.) * 1.6 + wv * .004, d.z))) * .94, m * .86); }
        #include <opaque_fragment>`);
    bounced(sh, ".62");
  }, "desert-road"));
  const land = airy(looseMaterial({ tier }, { map: S.dEarth.map, normalMap: S.dEarth.normal, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 1, envMapIntensity: 1 }, (sh) => {
    Object.assign(sh.uniforms, G, { uGravel: { value: S.dGravel.map }, uGravelN: { value: S.dGravel.normal }, uSand: { value: S.dSand.map }, uSandN: { value: S.dSand.normal }, uRock: { value: S.dRock.map } }); vert(sh, "attribute vec4 aBed; varying vec4 vBed;", "vBed = aBed;");
    sh.vertexShader = sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>\nvMapUv = vNormalMapUv = position.xz / ${S.dEarth.s.toFixed(1)};`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec2 vR; varying vec4 vBed; uniform sampler2D uGrain, uGravel, uGravelN, uSand, uSandN, uRock; uniform float uTime; vec3 gN; float gRough; ${TILES}`)
      .replace("#include <map_fragment>", `
        vec2 P = vFw.xz; float D = length(vViewPosition), o = abs(vR.x) - 6.3; vec4 g0 = tl(uGrain, P / 690.), g1 = tl(uGrain, P / 97. + .3), g2 = tl(uGrain, P / 13.1), g3 = tl(uGrain, P / 3.1);
        vec4 tx = texture2D(map, vMapUv); vec3 nm = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1.; ${pc ? "vec4 t2 = texture2D(map, mat2(.8, .6, -.6, .8) * P * .061); tx = mix(tx, t2, smoothstep(6., 34., D) * .65);" : ""} vec3 alb = tx.rgb * tx.rgb;
        // reds and ochres in broad fields, crusts, paler where the wind has swept
        alb *= mix(vec3(1.06, .86, .74), vec3(1.10, 1.08, 1.02), smoothstep(.25, .75, g0.r)) * (.72 + g1.r * .34 + g2.g * .24); alb = mix(alb, alb * vec3(1.22, 1.20, 1.16) + .02, smoothstep(.55, .8, g1.g)); alb = mix(alb, alb * vec3(.80, .74, .70), smoothstep(.6, .85, g2.r * .6 + g0.g * .5));
        // the shoulder: gravel, tyres have pressed two tracks into it
        float gv = smoothstep(-3.1,-1.7,-(o+(g2.r-.5)*1.7+(g3.r-.5)*.6)); { vec4 v = tl(uGravel, P / 2.2); vec3 n2 = tl(uGravelN, P / 2.2).xyz * 2. - 1.; float tr = exp(-pow2((o - .62 - (g1.r - .5) * .5) / .17)) + exp(-pow2((o - 2.12 - (g1.r - .5) * .7) / .18)); tr *= smoothstep(.36, .6, g1.g + (g2.g - .5) * .4); alb = mix(alb, v.rgb * v.rgb * (.82 + g2.g * .3), gv); alb = mix(alb, alb * .78 + vec3(.03, .018, .010), tr * gv * .75); nm = mix(nm, n2 * vec3(1., 1., 1.) , gv * (1. - tr * .7)); }
        // beds of dry streams: pale sand, ripples, a dark line where the last water stood
        float bd = smoothstep(.35, .8, vBed.x + (g3.r - .5) * .35); { vec4 v = tl(uSand, P / 4.4); vec3 n2 = tl(uSandN, P / 4.4).xyz * 2. - 1.; alb = mix(alb, v.rgb * v.rgb * vec3(1.02, .93, .84), bd * .9); alb *= 1. - .28 * smoothstep(.12, .3, vBed.x) * smoothstep(-.52,-.3,-vBed.x); nm = mix(nm, n2, bd); }
        // fields of stones, washed out by the rain
        { float gf = smoothstep(.54, .70, g1.r * .55 + g2.g * .5) * (1. - gv) * (1. - bd); vec4 v = tl(uGravel, mat2(.6, .8, -.8, .6) * P / 2.6); vec3 n2 = tl(uGravelN, mat2(.6, .8, -.8, .6) * P / 2.6).xyz * 2. - 1.; alb = mix(alb, v.rgb * v.rgb * (.80 + g2.r * .35), gf * .85); nm = mix(nm, n2, gf); }
        // sand gathered in the lee
        { float dr = smoothstep(.62, .82, g2.r * .55 + g1.r * .5) * (1. - gv) * (1. - bd); vec4 v = tl(uSand, P.yx / 5.3); alb = mix(alb, v.rgb * v.rgb * vec3(.94, .78, .64), dr * .6); nm = mix(nm, vec3(0., 0., 1.), dr * .5); }
        // steep places show the rock beneath
        vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix); float st = smoothstep(-.86,-.7,-wn.y); { vec4 v = tl(uRock, vec2(P.x + P.y, vFw.y) / 14.); alb = mix(alb, v.rgb * v.rgb * .95, st); }
        // far off the bushes stand as dots
        float fd = smoothstep(90., 330., D); { float b = smoothstep(.60, .74, tl(uGrain, P / 38.).a * .55 + g2.a * .45 + (g1.g - .5) * .22); alb = mix(alb, vec3(.105, .115, .058), b * fd * .75 * (1. - st) * (1. - bd)); }
        gN = nm; gRough = .97; diffuseColor.rgb = alb;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRough;")
      .replace("#include <normal_fragment_maps>", `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 u0 = dFdx(P), u1 = dFdy(P); float k = 1. - smoothstep(14., 90., D); vec3 q1p = cross(q1, normal), q0p = cross(normal, q0), T = q1p * u0.x + q0p * u1.x, B = q1p * u0.y + q0p * u1.y; float dt = max(dot(T, T), dot(B, B)), sc = dt == 0. ? 0. : inversesqrt(dt); normal = normalize(T * (gN.x * sc * k * 1.1) + B * (gN.y * sc * k * 1.1) + normal * max(gN.z, .2)); }`);
    bounced(sh, ".35");
  }, "desert-land"));
  return { road, land };
}
