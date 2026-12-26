// Long loose hair just as it is in somebody's photo-like views (tools/real/hair_relief.py): each view's hair, cut out with its single hairs, lies on a relief as deep as
// the locks are there. One sees the views nearest to where one stands: the one that is left behind sinks into the hair of the next, so nothing jumps and nothing fades.
// Under them lies one closed surface round the head: it throws the shadow and fills what no view has seen.
import * as THREE from "three";
import type { Tier } from "../materials";
import { FILM_GLSL } from "../light";
import { DIRECT, Pack, personMaterial, type PersonLook } from "../person";
import type { Bands } from "./cards";
import { ss } from "./face";
import type { HairMotion } from "./hair";
import type { N3 } from "./net";
import type { Hair } from "./people";

/** One view: its shape, from where it was taken (degrees round the head, 0 in front, + from their left), how a place on the body goes to its dots of the sheet. */
export interface View { geo: THREE.BufferGeometry; at: number; rows: number[][]; /** the other side of the head shows it mirrored */ turned?: boolean; /** made for the talk's camera: it counts as 6 degrees nearer */ talk?: boolean }
export interface Relief { views: View[]; mid: N3; /** the light that comes from the hair is on the sheet itself, as a photograph of their talk has it: how much 1 on the sheet is (0: not so), and how bright it is where that was */ glow: number; bright: number }
const unit = (a: number[]): N3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export async function reliefShapes(url: string, tier: Tier, bones: { head: number; chest: number; neckY: number }): Promise<Bands & { relief: Relief }> {
  const k = await Pack.load(url), I = k.info as unknown as { views: { name: string; at: number; points: number; faces: number; rows: number[][] }[]; lo: N3; size: N3; mid: N3; core: { n: [number, number]; lo: N3; size: N3 }; shade: { lo: N3; size: N3 }; glow?: number; bright?: number; /** a plait or a bunch hangs on one side only: from three quarters the other side is not the same */ uneven?: boolean }, p = k.raw("p"), u = k.raw("u"), q = k.raw("f"), n = p.length / 3; void tier;
  const f = (a: ArrayLike<number>, s: number) => new THREE.BufferAttribute(new Float32Array(a), s), free = (y: number) => ss(bones.neckY + 0.06, bones.neckY - 0.14, y) * 0.55, onBones = (g: THREE.BufferGeometry) => { const P = g.getAttribute("position"), c = P.count, SI = new Uint16Array(c * 4), SW = new Float32Array(c * 4), W = new Float32Array(c); for (let i = 0; i < c; i++) { const h = ss(bones.neckY - 0.10, bones.neckY + 0.06, P.getY(i)); SI[i * 4] = bones.head; SI[i * 4 + 1] = bones.chest; SW[i * 4] = h; SW[i * 4 + 1] = 1 - h; W[i] = free(P.getY(i)); } g.setAttribute("skinIndex", new THREE.BufferAttribute(SI, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(SW, 4)); g.setAttribute("aW", new THREE.BufferAttribute(W, 1)); };
  const views: View[] = []; let v0 = 0, f0 = 0; for (const V of I.views) { const P = new Float32Array(V.points * 3), U = new Float32Array(V.points * 2), X: number[] = []; for (let i = 0; i < V.points; i++) { for (let c = 0; c < 3; c++) P[i * 3 + c] = I.lo[c] + (p[c * n + v0 + i] / 65535) * I.size[c]; for (let c = 0; c < 2; c++) U[i * 2 + c] = u[c * n + v0 + i] / 65535; }
    for (let i = f0; i < f0 + V.faces; i++) { const [a, b, c, d] = [0, 1, 2, 3].map((j) => q[i * 4 + j] - v0); X.push(a, c, b, b, c, d); } v0 += V.points; f0 += V.faces; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); g.setIndex(X); g.computeVertexNormals(); onBones(g); views.push({ geo: g, at: V.at, rows: V.rows, talk: V.name === "talk" }); }
  // (nobody has seen the other side: there it is this one, mirrored)
  const one = views.filter((v) => v.at > 25 && v.at < 155), other = views.filter((v) => v.at < -25 && v.at > -155); if (!other.length) for (const v of one) { if (I.uneven && v.at < 60) continue; const g = v.geo.clone(), P = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal") as THREE.BufferAttribute, X = Array.from(g.index!.array); for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } for (let i = 0; i < X.length; i += 3) [X[i + 1], X[i + 2]] = [X[i + 2], X[i + 1]]; g.setIndex(X); views.push({ geo: g, at: -v.at, rows: v.rows, turned: true }); }
  views.sort((a, b) => a.at - b.at);
  // ---- what is under them
  const { n: [a, b], lo, size } = I.core, qc = k.raw("core"), bits = k.raw("core_ok"), c = a * b, Y: N3[] = Array.from({ length: c }, (_, i) => [0, 1, 2].map((d) => lo[d] + (qc[d * c + i] / 65535) * size[d]) as N3), id = (i: number, j: number) => (((i % a) + a) % a) * b + Math.min(b - 1, Math.max(0, j)), ok = (i: number, j: number) => { const e = id(i, j); return j < b && (bits[e >> 3] >> (7 - (e & 7))) & 1; }, sub = (x: N3, y: N3) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], P: number[] = [], N: number[] = [], X: number[] = [];
  for (let i = 0; i <= a; i++) for (let j = 0; j < b; j++) { const x = Y[id(i, j)], t = sub(Y[id(i, j + 1)], Y[id(i, j - 1)]), s = sub(Y[id(i + 1, j)], Y[id(i - 1, j)]), o = sub(x, I.mid); let nn = unit([t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]]); if (nn[0] * o[0] + nn[1] * o[1] + nn[2] * o[2] < 0) nn = [-nn[0], -nn[1], -nn[2]]; P.push(...x); N.push(...nn); }
  // (what lies behind a neck or a cheek in a view is there although that view has no hair to show: 0 to 1, view by view)
  const qh = k.raw("core_hid"), nv = I.views.length, hid = views.map((v) => { const i0 = I.views.findIndex((q2) => q2.rows === v.rows), h = new Float32Array((a + 1) * b); for (let i = 0; i <= a; i++) for (let j = 0; j < b; j++) h[i * b + j] = qh[i0 * c + id(v.turned ? a - i : i, j)] / 255; return h; }); if (nv < 1) throw new Error("no views");
  for (let i = 0; i < a; i++) for (let j = 0; j < b - 1; j++) if (ok(i, j) && ok(i + 1, j) && ok(i, j + 1) && ok(i + 1, j + 1)) { const e = i * b + j; X.push(e, e + 1, e + b, e + 1, e + b + 1, e + b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", f(P, 3)); geo.setAttribute("normal", f(N, 3)); geo.setIndex(X); onBones(geo); for (let z = 0; z < 2; z++) { const h = new Float32Array((a + 1) * b * 4); for (let i = 0; i < 4; i++) { const q3 = hid[z * 4 + i]; if (q3) for (let j = 0; j < q3.length; j++) h[j * 4 + i] = q3[j]; } geo.setAttribute("aH" + z, new THREE.BufferAttribute(h, 4)); } const sh = k.raw("shade"), m = sh.length / 3, points: number[] = []; for (let i = 0; i < m; i++) for (let d = 0; d < 3; d++) points.push(I.shade.lo[d] + (sh[d * m + i] / 65535) * I.shade.size[d]);
  return { geo, stray: new THREE.BufferGeometry(), points, sheet: "", relief: { views, mid: I.mid, glow: I.glow ?? 0, bright: I.bright ?? 0 } };
}
/** Which view one sees: the nearest, and the last one stays until another is clearly nearer. When it changes, the new one comes in and then the old one goes, in a third of a second. */
export class Sides {
  now = -1; private was = -1; private t = 9; private last = NaN; readonly a = { value: new THREE.Vector4() }; readonly b = { value: new THREE.Vector4() }; readonly h0 = { value: new THREE.Vector4() }; readonly h1 = { value: new THREE.Vector4() }; readonly at: { there: { value: number }; o: THREE.Object3D[] }[] = [];
  /** how much light comes from a place that is 1 on the sheet */ readonly glow = { value: 0 };
  constructor(readonly R: Relief) { this.glow.value = R.glow; }
  /** `bright`: how bright it is where they are now (lamp.ts; 0: not known). */
  lightHere(bright: number) { this.glow.value = this.R.glow * (bright && this.R.bright ? Math.min(3, Math.max(0.2, bright / this.R.bright)) : 1); }
  /** `a`: from how many degrees round the head one looks. */
  update(dt: number, a: number, near: boolean) {
    const off = (i: number) => Math.abs(((a - this.R.views[i].at + 540) % 360) - 180) - (this.R.views[i].talk ? 6 : 0); let best = 0; this.R.views.forEach((_, i) => { if (off(i) < off(best)) best = i; });
    // (where the camera jumps, as at the start of a talk, or runs round them, the right one is there at once: the other one would hang before the face)
    const cut = !(Math.abs(((a - this.last + 540) % 360) - 180) < 14) || off(this.now < 0 ? best : this.now) - off(best) > 30; this.last = a;
    if (this.now < 0 || cut) { if (best !== this.now) { this.now = best; this.was = -1; this.t = 9; } } else if (best !== this.now && this.t > 0.34 && off(best) + 4 < off(this.now)) { this.was = this.now; this.now = best; this.t = 0; } this.t += dt; const V = this.R.views[this.now], k = V.turned ? -1 : 1; this.a.value.set(V.rows[0][0] * k, V.rows[0][1], V.rows[0][2], V.rows[0][3]); this.b.value.set(V.rows[1][0] * k, V.rows[1][1], V.rows[1][2], V.rows[1][3]); this.h0.value.set(0, 0, 0, 0); this.h1.value.set(0, 0, 0, 0); (this.now < 4 ? this.h0 : this.h1).value.setComponent(this.now % 4, 1);
    this.at.forEach((s, i) => { const w = i === this.now ? Math.min(1, this.t / 0.17) : i === this.was ? 1 - Math.min(1, Math.max(0, this.t / 0.17 - 1)) : 0; s.there.value = w; s.o.forEach((o, j) => (o.visible = w > 0.01 && (j === 0 || near))); });
  }
}
/** Darker hair a little lighter than in the picture, and less brown: the game's film makes both stronger again. */
const TAME = "vec3 tame(vec3 c){ float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), c, .72) * vec3(1.01, 1.02, .96); return c * pow(max(l, .0015) / .024, -.36) * .92; }", COME = "if (uThere < 1. && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > uThere) discard;";
/** The hair of one view. `sheet`: all views, their colour without light from above, and how much hair there is; `soft`: only what one sees through. */
export function reliefHair(L: PersonLook, mo: HairMotion, sheet: THREE.Texture, H: Hair, soft: boolean, S: Sides, there: { value: number }): THREE.MeshStandardMaterial {
  const mid = S.R.mid, own = S.R.glow > 0, m = `vec3(${mid.map((x) => x.toFixed(4)).join(",")})`, shine = H.shine ?? 1;
  return personMaterial({ ...L, ao: false }, soft ? { map: sheet, roughness: 0.55, side: THREE.DoubleSide, transparent: true, depthWrite: false } : { map: sheet, roughness: 0.55, side: THREE.DoubleSide, alphaToCoverage: true }, `castrelief${soft ? "soft" : ""}${own ? "glow" : ""}${m}${shine}`, {
    uniforms: { uSwing: mo.swing, uT: mo.time, uThere: there, uGlow: S.glow }, vert: "attribute float aW; uniform vec3 uSwing; uniform float uT; varying vec3 vRound;", move: "transformed += uSwing * aW + vec3(sin(uT * 1.3 + position.x * 22.), 0., cos(uT * 1.1 + position.y * 16.)) * .0014 * aW;",
    late: `vOwn.z -= .014; vRound = normalize((modelViewMatrix * vec4((skinMatrix * vec4((position - ${m}) * vec3(1., .22, 1.) + vec3(0., 0., .02), 0.)).xyz, 0.)).xyz);`, frag: `varying vec3 vRound; uniform float uThere, uGlow; ${TAME}`,
    color: `{ ${COME} vec4 cs = texture2D(map, vMapUv, -.7); float al = cs.a; vec3 c = ${own ? "vec3(0.)" : "tame(cs.rgb)"}; ${own ? "totalEmissiveRadiance = cs.rgb * uGlow;" : ""} ${soft ? "al = min(1., al * 1.1); if (al < .04) discard;" : "al = max(al, smoothstep(.50, .80, textureLod(map, vMapUv, 3.4).a)); al = clamp((al - .50) / max(fwidth(al), .30) + .5, 0., 1.); if (al < .05) discard;"} diffuseColor = vec4(c, al); }`,
    normal: "normal = normalize(vNormal); if (dot(normal, normalize(vViewPosition)) < -.3) normal = -normal; normal = normalize(mix(normal, normalize(vRound), .80));",
    ambient: "{ float lum = dot(iblIrradiance, vec3(.33)); iblIrradiance = mix(iblIrradiance, vec3(lum), .65); irradiance = mix(irradiance, vec3(dot(irradiance, vec3(.33))), .65); radiance *= 0.; }",
    direct: DIRECT("float k = clamp(dot(geometryNormal, L) * .55 + .45, 0., 1.); reflectedLight.directDiffuse += directLight.color * k * material.diffuseContribution * RECIPROCAL_PI;"),
  });
}
/** The surface under them: dark hair, and only where the view one sees has hair too (`seen`: how a place goes to its dots). */
export function underHair(L: PersonLook, mo: HairMotion, sheet: THREE.Texture, seen: Sides): THREE.MeshStandardMaterial {
  return personMaterial({ ...L, ao: false }, { roughness: 0.8, side: THREE.DoubleSide }, seen.R.glow ? "castunderglow" : "castunder", { uniforms: { uSwing: mo.swing, uSheet: { value: sheet }, uSeeU: seen.a, uSeeV: seen.b, uH0: seen.h0, uH1: seen.h1, uGlow: seen.glow }, vert: "attribute float aW; attribute vec4 aH0, aH1; uniform vec4 uH0, uH1; varying float vHid; uniform vec3 uSwing;", move: "transformed += uSwing * aW; vHid = dot(aH0, uH0) + dot(aH1, uH1);", late: "vOwn.z -= .014;", frag: `uniform sampler2D uSheet; uniform vec4 uSeeU, uSeeV; uniform float uGlow; varying float vHid; ${TAME}`,
    color: "{ vec2 q = vec2(dot(uSeeU, vec4(vB, 1.)), dot(uSeeV, vec4(vB, 1.))); vec4 c = textureLod(uSheet, q, 3.); if (max(c.a, vHid * 1.4) < .50) discard; " + (seen.R.glow ? "diffuseColor.rgb = vec3(0.); totalEmissiveRadiance = mix(vec3(.105, .082, .066), textureLod(uSheet, q, 1.6).rgb, c.a) * mix(1., .62, c.a) * uGlow; }" : "diffuseColor.rgb = tame(mix(vec3(.010, .0065, .0045), textureLod(uSheet, q, .6).rgb, c.a)) * .85; }"), ambient: "radiance *= 0.;", direct: DIRECT("reflectedLight.directDiffuse += directLight.color * clamp(dot(geometryNormal, L), 0., 1.) * material.diffuseContribution * RECIPROCAL_PI;") });
}
/** Its single hairs once more over the finished picture (stage.ts, FINE): where things far behind somebody's head are blurred, the hairs before them stay clear. */
export function overRelief(L: PersonLook, mo: HairMotion, sheet: THREE.Texture, S: Sides, there: { value: number }): THREE.ShaderMaterial {
  const own = S.R.glow > 0;
  return new THREE.ShaderMaterial({ name: "person-overrelief", transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { uSwing: mo.swing, uT: mo.time, uPx: L.px, uThere: there, uMap: { value: sheet }, uZ: { value: null }, uQ: { value: new THREE.Vector4() }, uGlow: S.glow, toneMappingExposure: { value: 1 } },
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      attribute float aW; varying vec2 vU; varying float vW; uniform vec3 uSwing; uniform float uT;
      void main(){
        #include <skinbase_vertex>
        #include <begin_vertex>
        transformed += uSwing * aW + vec3(sin(uT * 1.3 + position.x * 22.), 0., cos(uT * 1.1 + position.y * 16.)) * .0014 * aW;
        #include <skinning_vertex>
        #include <project_vertex>
        vU = uv; vW = -mvPosition.z; }`,
    fragmentShader: `uniform sampler2D uZ, uMap; uniform vec4 uQ; uniform float uThere, uGlow; varying vec2 vU; varying float vW; ${own ? `uniform float toneMappingExposure; ${FILM_GLSL}` : ""} void main(){ vec4 c = texture2D(uMap, vU); if (c.a < .04) discard; float d = texture2D(uZ, gl_FragCoord.xy / vec2(textureSize(uZ, 0))).r * 2. - 1., z = 2. * uQ.x * uQ.y / (uQ.y + uQ.x - d * (uQ.y - uQ.x)), far = smoothstep(.05, .14, z - vW), own = abs((vW - uQ.z) / vW) * uQ.w; if (far <= 0.) discard;
      vec3 k = ${own ? "filmCurve(c.rgb * uGlow); k = mix(k * 12.92, pow(max(k, vec3(0.)), vec3(.41666)) * 1.055 - .055, step(.0031308, k))" : "pow(max(c.rgb, vec3(0.)), vec3(1. / 2.2)) * .92"}; gl_FragColor = vec4(k, min(1., c.a * 1.15) * .92 * far * uThere * (1. - smoothstep(.0009, .0028, own))); }` });
}
