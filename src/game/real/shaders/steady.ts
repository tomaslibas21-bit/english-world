// Several pictures make one. The card's own smoothing looks four times at every point of every picture, which was a third of all its work on a computer. Here each picture is taken a
// fraction of a point beside the one before, and what the last ones have seen is carried along to where it is now: after a tenth of a second every point has been looked at in many places,
// at the size of the page, although each single picture is smaller. (The idea is as old as temporal anti-aliasing with upsampling; written anew for this look.)
// Where something has come into view, or moves by itself, what was seen before doesn't fit what is round the point now: there it is held back to that, and the new picture counts for more.
// (People near the camera are told apart by their bones, cars and people farther off by a box round them, movers.ts: what was seen of them goes along with them. And where one of them has just been, what
// was seen there was them, not what one sees now: such a point says so, and nothing of it is kept.)
import * as THREE from "three";
import { MANY } from "../light";
import { MOVERS_GLSL, moversU, tell, told } from "./movers";

/** How each picture is moved (in points, -0.5 to 0.5): sixteen places spread evenly (Halton 2, 3). */
const PLACES = Array.from({ length: 16 }, (_, k) => { const h = (b: number) => { let f = 1, r = 0; for (let i = k + 1; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r - 0.5; }; return [h(2), h(3)] as const; });

const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const MAKE = `precision highp float; varying vec2 v; uniform sampler2D t, h; uniform highp sampler2D z; uniform vec2 big, j; uniform mat4 back; uniform vec2 nf; uniform float keep, turn; ${MOVERS_GLSL}
  vec3 to(vec3 c){ return vec3(dot(c, vec3(.25, .5, .25)), c.r - c.b, dot(c, vec3(-.5, 1., -.5))); } vec3 from(vec3 y){ float a = y.x - .5 * y.z; return vec3(a + .5 * y.y, y.x + .5 * y.z, a - .5 * y.y); }
  /* (kept with each point, in one number: in how many pictures it has been seen, whole, and behind the point whether it had to be held back in the last picture (a half) and how often lately; less than 0: here was somebody on their way, or a car) */
  float said(vec2 u){ return texelFetch(h, clamp(ivec2(u * big), ivec2(0), ivec2(big) - 1), 0).a; }
  /* (what was seen before, from between its points: five looks for sixteen, so that it doesn't get softer each time) */
  vec4 was(vec2 u){ vec2 p = u * big, c = floor(p - .5) + .5, f = p - c, f2 = f * f, f3 = f2 * f, w0 = f2 - .5 * (f3 + f), w1 = 1.5 * f3 - 2.5 * f2 + 1., w3 = .5 * (f3 - f2), w2 = 1. - w0 - w1 - w3, w12 = w1 + w2, a = (c - 1.) / big, b = (c + w2 / w12) / big, d = (c + 2.) / big;
    vec4 s = textureLod(h, b, 0.) * w12.x * w12.y + textureLod(h, vec2(b.x, a.y), 0.) * w12.x * w0.y + textureLod(h, vec2(a.x, b.y), 0.) * w0.x * w12.y + textureLod(h, vec2(d.x, b.y), 0.) * w3.x * w12.y + textureLod(h, vec2(b.x, d.y), 0.) * w12.x * w3.y;
    float W = w12.x * w12.y + w12.x * w0.y + w0.x * w12.y + w3.x * w12.y + w12.x * w3.y; return vec4(max(s.rgb / W, 0.), said(u)); }
  void main(){
    ivec2 n = textureSize(t, 0), top = n - 1; vec2 small = vec2(n), q = (v + j / small) * small, m0 = floor(q); ivec2 o = ivec2(m0);
    vec3 sum = vec3(0.), wide = vec3(0.), m1 = vec3(0.), m2 = vec3(0.), lo = vec3(9.), hi = vec3(-9.); float W = 0., X = 0., best = 0., near = 1., who = 0.; vec2 at = m0 + .5;
    for (int i = 0; i < 5; i++) { int x = i == 1 ? 1 : i == 2 ? -1 : 0, y = i == 3 ? 1 : i == 4 ? -1 : 0; /* (itself and its four neighbours: with the corners it cost half as much again and looked the same) */ ivec2 p = clamp(o + ivec2(x, y), ivec2(0), top); vec4 s = texelFetch(t, p, 0); vec3 c = to(s.rgb); vec2 d = m0 + vec2(x, y) + .5 - q; float w = exp(-2.6 * dot(d, d)), x_ = exp(-1.1 * dot(d, d)); sum += c * w; W += w; wide += c * x_; X += x_; best = max(best, w); m1 += c; m2 += c * c; lo = min(lo, c); hi = max(hi, c);
      who = max(who, s.a); float e = texelFetch(z, p, 0).r; if (e < near) { near = e; at = m0 + vec2(x, y) + .5; } }
    vec3 now = sum / W, mean = m1 / 5., sd = sqrt(max(m2 / 5. - mean * mean, 0.));
    // where this point was in the last picture: the town stands still and only the camera has moved
    vec2 u0 = (at - j) / small; vec4 clip = vec4(u0 * 2. - 1., near * 2. - 1., 1.), c0 = back * clip; vec4 stood = c0; float mine = mn > 0 && all(greaterThan(v, mBox.xy)) && all(lessThan(v, mBox.zw)) ? moved(clip, who, c0) : 0.; /* (somebody near: movers.ts) */ if (mine < .5 && wn > 0 && all(greaterThan(v, wAll.xy)) && all(lessThan(v, wAll.zw))) mine = rode(clip, who, c0); /* (how far it has gone against what stands still behind it, in the page's points) */ float went = mine > .5 && stood.w > 0. && c0.w > 0. ? length((c0.xy / c0.w - stood.xy / stood.w) * .5 * big) : 0.; bool goes = went > .35; who *= 1. - mine; vec2 u1 = v - (u0 - (c0.xy / c0.w * .5 + .5)); float dist = 2. * nf.x * nf.y / (nf.y + nf.x - (near * 2. - 1.) * (nf.y - nf.x));
    float there = keep * step(0., min(min(u1.x, u1.y), min(1. - u1.x, 1. - u1.y))) * step(0., c0.w); vec4 h1 = was(clamp(u1, vec2(0.), vec2(1.))); if ((h1.a < 0.) != goes) there = 0.; h1.a = abs(h1.a); vec3 old = to(h1.rgb); float mem = h1.a * there, age = floor(mem), often = fract(mem); vec2 gone = (u1 - v) * big;
    vec3 half_ = max(sd * 1.25, vec3(.004)), a = max(mean - half_, lo), b = min(mean + half_, hi); a = min(a, now); b = max(b, now); vec3 held = clamp(old, a, b); float off = length(old - held);
    // (whoever the camera goes with, the learner before all, stays where they are in the picture while the town goes by)
    if (keep > 0. && !goes && (who > .5 || dist < 6.) && off > .02 && said(v) >= 0.) { vec4 h2 = textureLod(h, v, 0.); vec3 o2 = to(h2.rgb), k2 = clamp(o2, a, b); float f2 = length(o2 - k2); if (f2 < off * .7) { held = k2; old = o2; off = f2; mem = said(v) * keep; age = floor(mem); often = fract(mem); } }
    // (a thin bar far away is met by one picture and missed by the next: held back each time it would twitch. What is really new is there in the next picture, too, so the first time most of what was seen before stays; and where it goes on and on it isn't new either)
    float last = step(.5, often), hit = step(.035, off); often = mix(fract(often * 2.), hit, .07); float stay = max(.85 * (1. - last), .82 * smoothstep(.12, .32, often)) * (1. - .8 * smoothstep(.4, 2.5, length(gone))) * (1. - .4 * who); held = mix(held, old, stay); off *= 1. - stay; often = .5 * hit + .5 * min(often, .94);
    float count = age * (1. - .85 * smoothstep(.05, .30, off)); now = mix(wide / X, now, smoothstep(.5, 5., count)); /* (seen for the first time: softly, not as single points) */ float w = clamp(best * 1.25, .15, 1.), add = max(w / (count + w), .045 * w); add = mix(add, max(add, .35), smoothstep(.10, .45, off)); if (age <= 0.) add = 1.;
    float says = floor(min(count + w + fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * turn, vec2(.06711056, .00583715)))) , 31.)) + min(often, .96); gl_FragColor = vec4(from(mix(held, now, add)), goes ? -max(says, .02) : says); }`;
/** Onto the page: a little crisper again, as much as many looks have made it softer (more where there is little contrast, never past what is beside it), and the film's grain. */
const SHOW = `precision highp float; varying vec2 v; uniform sampler2D h; uniform float n; void main(){ ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(h, 0) - 1; vec3 c = texelFetch(h, p, 0).rgb, a = texelFetch(h, clamp(p + ivec2(1, 0), ivec2(0), top), 0).rgb, b = texelFetch(h, clamp(p - ivec2(1, 0), ivec2(0), top), 0).rgb, d = texelFetch(h, clamp(p + ivec2(0, 1), ivec2(0), top), 0).rgb, e = texelFetch(h, clamp(p - ivec2(0, 1), ivec2(0), top), 0).rgb;
  vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e))); float am = sqrt(clamp(min(lo.g, 1. - hi.g) / max(hi.g, .001), 0., 1.)), w = -am * .125; c = clamp((c + (a + b + d + e) * w) / (1. + 4. * w), lo, hi); float g = fract(sin(dot(gl_FragCoord.xy + n * 17., vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(c + g * .012, 1.); }`;

type Pass = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => void;
export class Steady {
  private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private make: THREE.ShaderMaterial; private show: THREE.ShaderMaterial; private n = 0; private k = 0;
  private now = new THREE.Matrix4(); private last = new THREE.Matrix4(); private back = new THREE.Matrix4(); private inv = new THREE.Matrix4(); private folk = told(); private plain = new THREE.Matrix4(); private plainI = new THREE.Matrix4(); private j = new THREE.Vector2(); private eye = new THREE.Vector3(1e6, 0, 0); private way = new THREE.Vector3(); private wide = 0; private e = new THREE.Vector3(); private d = new THREE.Vector3(); private at = 0;
  constructor() {
    const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const; this.a = new THREE.WebGLRenderTarget(2, 2, o); this.b = new THREE.WebGLRenderTarget(2, 2, o);
    const mk = (name: string, f: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ name, vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    this.make = mk("real-steady", MAKE, { t: { value: null }, h: { value: null }, z: { value: null }, big: { value: new THREE.Vector2(1, 1) }, j: { value: this.j }, back: { value: this.back }, nf: { value: new THREE.Vector2() }, keep: { value: 0 }, turn: { value: 0 }, ...moversU(this.folk, this.inv) });
    this.show = mk("real-steady-show", SHOW, { h: { value: null }, n: { value: 0 } });
  }
  /** What was seen before is no longer wanted (another place, another film). */
  forget() { this.n = 0; }
  /** How far this picture has been moved (in its own points). */
  get moved(): THREE.Vector2 { return this.j; }
  /** Moves the picture that is about to be drawn (`w`, `h`: how many points it has); `settle` puts the camera back. */
  begin(cam: THREE.PerspectiveCamera, w: number, h: number, page: THREE.Vector2) {
    if (this.a.width !== page.x || this.a.height !== page.y) { this.a.setSize(page.x, page.y); this.b.setSize(page.x, page.y); this.n = 0; }
    // (a cut, a door, a jump: nothing of before fits; nor after a pause)
    cam.updateMatrixWorld(); this.e.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(this.d); const t = performance.now(); if (this.e.distanceTo(this.eye) > 2.2 || this.d.dot(this.way) < 0.94 || Math.abs(cam.fov - this.wide) > 6 || t - this.at > 700) this.n = 0; this.eye.copy(this.e); this.way.copy(this.d); this.wide = cam.fov; this.at = t;
    this.plain.copy(cam.projectionMatrix); this.plainI.copy(cam.projectionMatrixInverse); this.last.copy(this.now); this.now.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.inv.copy(this.now).invert(); this.back.copy(this.last).multiply(this.inv);
    const [x, y] = PLACES[(this.k = (this.k + 1) % PLACES.length)]; this.j.set(x, y); const e = cam.projectionMatrix.elements; e[8] -= (2 * x) / w; e[9] -= (2 * y) / h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); MANY.value[0] = this.k + 1;
  }
  settle(cam: THREE.PerspectiveCamera) { MANY.value[0] = 0; cam.projectionMatrix.copy(this.plain); cam.projectionMatrixInverse.copy(this.plainI); }
  /** `t`: this picture, finished, as the page wants it (its fourth channel: here is somebody); `z`: how far away everything in it is. Draws onto the page. */
  draw(cam: THREE.PerspectiveCamera, t: THREE.Texture, z: THREE.Texture, page: THREE.Vector2, pass: Pass, /** only made, not shown yet (`present`) */ later = false) {
    const u = this.make.uniforms; u.t.value = t; u.z.value = z; u.h.value = this.b.texture; (u.big.value as THREE.Vector2).copy(page); (u.nf.value as THREE.Vector2).set(cam.near, cam.far); u.keep.value = this.n ? 1 : 0; u.turn.value = this.k; tell(this.folk, cam, this.now, this.inv, this.last); u.mn.value = this.folk.n; u.wn.value = this.folk.m; pass(this.make, this.a); this.n++;
    const q = this.a; this.a = this.b; this.b = q; if (!later) this.present(pass);
  }
  /** The picture made last, onto the page. */
  present(pass: Pass) { this.show.uniforms.h.value = this.b.texture; this.show.uniforms.n.value = this.k; pass(this.show, null); }
  dispose() { this.a.dispose(); this.b.dispose(); this.make.dispose(); this.show.dispose(); }
}
