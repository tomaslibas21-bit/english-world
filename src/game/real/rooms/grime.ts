// What use does to single things in a room: rubbed edges, the dark where hands go, rings of cups, a stain where water came through, cracks, chips of
// paint, scuffs, the pale place where a picture hung, a wind rose painted on a floor and half worn off, and the soft shade where something stands. Thin sheets that only make what is there darker or
// lighter (the picture times 0 to 2), worked out in the shader, as town/patina.ts does it outdoors: no light map, no picture, two triangles each, all
// of a room in one drawing. So they never leave dark rims in the light, as a patch of its own would. (The ways people walk: wear.ts.)
//   on a wall (inside R.wall):       grime(k, "stain", x, y, w, h, { tint, seed, k })        x, y: its lower left corner
//   on anything that lies:           grimeOn(k, "ring", x, y, z, w, d, { rot })              its middle; y: how high the thing's top is
//   on the front of a thing to +z:   grime(k, "rub", x, y, w, h, { z })                      in that thing's own frame
import * as THREE from "three";
import type { Kit, RGB, V3 } from "../kit";
import { SEE } from "../materials";

const KINDS = ["stain", "rub", "hands", "ring", "run", "crack", "shade", "scuff", "pale", "chips", "dust", "rose"] as const;
export type Grime = (typeof KINDS)[number];
export interface GrimeOpts { /** what the surface's colour is multiplied by where the thing is thickest (0 to 2) */ tint?: RGB; seed?: number; /** how strong (1) */ k?: number; /** how far out of the wall (m) */ z?: number; rot?: number; /** chips: how many share of the places (0.3); shade: how far it reaches out (m, 0.08) */ n?: number }
const TINT: Record<Grime, RGB> = { stain: [0.8, 0.68, 0.5], rub: [1.28, 1.24, 1.18], hands: [0.72, 0.65, 0.56], ring: [0.62, 0.52, 0.42], run: [0.76, 0.68, 0.54], crack: [0.38, 0.34, 0.3], shade: [0.68, 0.65, 0.61], scuff: [0.5, 0.47, 0.44], pale: [1.16, 1.15, 1.13], chips: [1.7, 1.62, 1.5], dust: [1.2, 1.17, 1.1], rose: [0.4, 0.66, 0.66] };
interface Sheets { p: number[]; q: number[]; s: number[]; k: number[]; t: number[] }
const all = new WeakMap<Kit, Sheets>();
function sheet(k: Kit, kind: Grime, o: V3, u: V3, v: V3, w: number, h: number, c: GrimeOpts) {
  const S = all.get(k) ?? all.set(k, { p: [], q: [], s: [], k: [], t: [] }).get(k)!, t = c.tint ?? TINT[kind], n = KINDS.indexOf(kind);
  for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { S.p.push(...k.place([o[0] + u[0] * a * w + v[0] * b * h, o[1] + u[1] * a * w + v[1] * b * h, o[2] + u[2] * a * w + v[2] * b * h]).p); S.q.push(a * w, b * h); S.s.push(w, h); S.k.push(n, ((c.seed ?? 1) * 7.31) % 97, c.k ?? 1, c.n ?? (kind === "shade" ? 0.08 : 0.3)); S.t.push(...t); }
}
/** On something upright that faces +z in the current frame (a wall, a counter's front): from its lower left corner. */
export const grime = (k: Kit, kind: Grime, x: number, y: number, w: number, h: number, o: GrimeOpts = {}) => sheet(k, kind, [x, y, o.z ?? 0.003], [1, 0, 0], [0, 1, 0], w, h, o);
/** On something that lies (a floor, a table), its middle at x, z; `y`: its height. */
export const grimeOn = (k: Kit, kind: Grime, x: number, y: number, z: number, w: number, d: number, o: GrimeOpts = {}) => k.at(x, y, z, o.rot ?? 0, () => sheet(k, kind, [-w / 2, 0.002, d / 2], [1, 0, 0], [0, 0, -1], w, d, o));
/** Under a ceiling at `y`. */
export const grimeUnder = (k: Kit, kind: Grime, x: number, y: number, z: number, w: number, d: number, o: GrimeOpts = {}) => k.at(x, y, z, o.rot ?? 0, () => sheet(k, kind, [-w / 2, -0.003, -d / 2], [1, 0, 0], [0, 0, 1], w, d, o));
/** The soft shade under something `w` by `d` that stands on a floor or a table: darkest at its rim, gone `reach` further out. */
export const stands = (k: Kit, x: number, y: number, z: number, w: number, d: number, rot = 0, reach = 0.08, strong = 1) => grimeOn(k, "shade", x, y, z, w + 2 * reach, d + 2 * reach, { rot, n: reach, k: strong });

const GLSL = `varying vec2 q; varying vec2 s; varying vec4 k; varying vec3 t; varying vec3 w; uniform vec4 uSeeA; uniform vec3 uSeeB; uniform float uCurve;
  float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y); }
  float ln(float d, float r, float a){ return (1. - smoothstep(r, r + a, abs(d))) * min(1., r / a * 1.6); }
  void main(){
    if (uSeeA.w > 0.) { vec3 sl = uSeeB - uSeeA.xyz; float st = clamp(dot(w - uSeeA.xyz, sl) / dot(sl, sl), 0., 1.); if (st < .94 && distance(w, uSeeA.xyz + sl * st) < uSeeA.w) discard; }
    float m = 0.; int n = int(k.x + .5); vec2 e = q + k.y * 3.7, g = (q / s - .5) * 2.; vec3 c = t; float px = max(length(fwidth(q)), 1e-4), L = max(s.x, s.y);
    if (n == 0) { float f = length(g) + (no(e * 3.2 / L) - .5) * .62 + (no(e * 8. / L) - .5) * .24, f2 = length(g + vec2(.16, -.1)) * 1.5 + (no(e * 4.1 / L + 9.) - .5) * .6; float a = px * 2. / L; m = (1. - smoothstep(.78, .80 + a, f)) * .42 + ln(f - .775, .012, .035 + a) * .75; m += (1. - smoothstep(.66, .69 + a, f2)) * .26 + ln(f2 - .66, .01, .03 + a) * .42; m *= .8 + .4 * no(e * 11.); m *= smoothstep(1., .9, max(abs(g.x), abs(g.y))); }
    else if (n == 1) { float f = 1. - pow(abs(g.x), 3.) - pow(abs(g.y), 4.) + (no(vec2(e.x * 5., e.y * 26.)) - .5) * .9 + (no(vec2(e.x * 24., e.y * 90.)) - .5) * .5; m = smoothstep(.25, 1.05, f) * smoothstep(1., .82, max(abs(g.x), abs(g.y))); }
    else if (n == 2) { m = max(0., 1. - dot(g, g)); m *= m * (.55 + .7 * no(e * 22.)); }
    else if (n == 3) { float r = length(g) * .5 * s.x, R = s.x * .44; m = ln(r - R, .0012, .0016 + px) * (.35 + .75 * smoothstep(.3, .7, no(vec2(atan(g.y, g.x) * 1.4 + k.y, 2.)))) + ln(r - R * .93, .0006, .0012 + px) * .3; }
    else if (n == 4) { float x = q.x / s.x, y = 1. - q.y / s.y, a = no(vec2(e.x * 26., y * .8)) * .55 + no(vec2(e.x * 70., y * 1.7 + 4.)) * .45; m = smoothstep(.0, .2, x) * smoothstep(1., .8, x) * pow(max(0., 1. - y), 1.2) * smoothstep(.3, .7, a + .24 * (1. - y)) * smoothstep(0., .03, y); }
    else if (n == 5) { float x = q.x / s.x, y = q.y / s.y, path = .5 + (no(vec2(y * 3. + k.y, k.y)) - .5) * .7 + (no(vec2(y * 13. + k.y, 2.)) - .5) * .16; m = ln((x - path) * s.x, .0022 * (.4 + y), .002 + px) * smoothstep(0., .1, y) * smoothstep(1., .9, y); float b2 = path + (y - .45) * .8 * step(.45, y); m = max(m, ln((x - b2) * s.x, .0014, .002 + px) * step(.45, y) * smoothstep(1., .7, y)); }
    else if (n == 6) { vec2 b = max(abs(q - s * .5) - (s * .5 - k.w), 0.); float f = length(b) / k.w; m = pow(max(0., 1. - f), 1.7); }
    else if (n == 7) { for (int i = 0; i < 7; i++) { float a = float(i) + k.y * 13.; vec2 o = vec2(h1(vec2(a, 1.)), h1(vec2(a, 2.))) * s, d = q - o; float an = h1(vec2(a, 3.)) * 2.4 - 1.2, cs = cos(an), sn = sin(an); d = vec2(d.x * cs + d.y * sn, d.y * cs - d.x * sn); float l = .02 + .07 * h1(vec2(a, 4.)); d.y += d.x * d.x * 2.5; m = max(m, ln(d.y, .002 + .002 * h1(vec2(a, 5.)), .002 + px) * smoothstep(l, l * .5, abs(d.x)) * (.4 + .6 * h1(vec2(a, 6.)))); } m *= smoothstep(1., .85, max(abs(g.x), abs(g.y))); }
    else if (n == 8) { vec2 b = abs(q - s * .5) - s * .5 + .012; float f = max(b.x, b.y); m = 1. - smoothstep(-.003, .003 + px, f); c = mix(t, vec3(.82, .79, .74), ln(f - .001, .004, .005 + px) * .8); m = max(m, ln(f - .001, .004, .005 + px) * .6); m *= .85 + .3 * no(e * 4.); }
    else if (n == 9) { float f = no(e * 16.) * .5 + no(e * 41.) * .32 + no(e * 97.) * .18, edge = smoothstep(1., .55, max(abs(g.x), abs(g.y))); float th = .80 - k.w * .5 + (1. - edge) * .3; m = smoothstep(th, th + .015 + px * 6., f); float r2 = smoothstep(th - .03, th, f) * (1. - m); c = mix(t, vec3(.7), r2 * .7); m = max(m, r2 * .5); }
    else if (n == 11) { float r = length(g), a = atan(g.y, g.x), px2 = px * 2. / s.x, on = 0.; for (int i = 0; i < 3; i++) { float N = i == 2 ? 8. : 4., R = i == 0 ? .93 : i == 1 ? .66 : .44, ri = i == 0 ? .17 : i == 1 ? .2 : .24, st = 3.14159265 / N, o = i == 0 ? 0. : i == 1 ? st : st, b = mod(a - o + st, 2. * st) - st, f = abs(b); vec2 p = r * vec2(cos(f), sin(f)), A = vec2(R, 0.), B = ri * vec2(cos(st), sin(st)), d = normalize(B - A); float side = d.x * (p.y - A.y) - d.y * (p.x - A.x), q2 = smoothstep(-px2, px2, side) * (1. - on); if (q2 > 0.) { c = mix(c, b > 0. ? (i == 0 ? vec3(.78, .36, .28) : t) : vec3(1.55, 1.5, 1.36), q2); on = max(on, q2); } }
      float li = max(ln(r - .52, .008, px2 * 1.5), max(ln(r - .965, .014, px2 * 1.5), ln(r - .925, .004, px2 * 1.5))) * (1. - on); if (on < .5) c = t; m = max(on, li); float we = no(e * 2.1) * .45 + no(e * 7.) * .3 + no(vec2(e.x * 60., e.y * 5.)) * .25; m *= smoothstep(.70, .40, we) * .82; }
    else { float f = no(e * 2.3) * .5 + no(e * 7.) * .3 + no(e * 23.) * .2; m = smoothstep(.35, .75, f) * smoothstep(1., .5, max(abs(g.x), abs(g.y))) * .7; }
    m = clamp(m, 0., 1.4) * k.z; if (m < .004) discard; gl_FragColor = vec4(pow(clamp(mix(vec3(1.), c, m), .08, 1.95), vec3(uCurve)) * .5, 1.); }`;
/** All of a room's as one drawing (room.ts asks for it), or nothing. */
export function grimeOf(k: Kit): THREE.Mesh | null {
  const S = all.get(k); if (!S) return null; const n = S.p.length / 3, idx: number[] = []; for (let i = 0; i < n; i += 4) idx.push(i, i + 1, i + 2, i, i + 2, i + 3); const g = new THREE.BufferGeometry(), put = (name: string, a: number[], c: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, c)); put("position", S.p, 3); put("aq", S.q, 2); put("as", S.s, 2); put("ak", S.k, 4); put("at", S.t, 3); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ uniforms: { uSeeA: SEE.a, uSeeB: SEE.b, uCurve: { value: 1 } }, vertexShader: "attribute vec2 aq, as; attribute vec4 ak; attribute vec3 at; varying vec2 q, s; varying vec4 k; varying vec3 t, w; void main(){ q = aq; s = as; k = ak; t = at; w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }", fragmentShader: GLSL, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), o = new THREE.Mesh(g, m); m.name = o.name = "real-grime"; o.renderOrder = -1; o.castShadow = o.receiveShadow = false;
  // (phones draw straight onto the screen: what is there has its brightness curve already, so the same step is a smaller number)
  o.onBeforeRender = (r) => { const c = r.getRenderTarget() ? 1 : 0.48; if (m.uniforms.uCurve.value !== c) { m.uniforms.uCurve.value = c; m.uniformsNeedUpdate = true; } }; return o;
}
