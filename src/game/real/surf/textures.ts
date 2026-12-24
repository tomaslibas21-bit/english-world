// Pictures the surf's water is made of, drawn by the graphics chip itself as the lesson opens (nothing to download):
// ripples, foam, and the sheet that remembers where foam has been left on the sea.
import * as THREE from "three";

const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export function pass(r: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget) {
  const q = (pass.quad ??= new THREE.Mesh(new THREE.PlaneGeometry(2, 2))); q.frustumCulled = false; q.material = m; const s = (pass.scene ??= new THREE.Scene()); s.add(q);
  const t = r.getRenderTarget(), a = r.autoClear, sh = r.shadowMap.autoUpdate, on = r.shadowMap.enabled, tone = r.toneMapping; r.autoClear = false; r.shadowMap.enabled = false; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(to); r.render(s, cam); r.setRenderTarget(t); r.autoClear = a; r.shadowMap.enabled = on; r.shadowMap.autoUpdate = sh; r.toneMapping = tone;
}
pass.quad = null as THREE.Mesh | null; pass.scene = null as THREE.Scene | null;

const HASH = `
vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p, float n){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h1(mod(i, n)), h1(mod(i + vec2(1., 0.), n)), f.x), mix(h1(mod(i + vec2(0., 1.), n)), h1(mod(i + 1., n)), f.x), f.y); }
float vn2(vec2 p, vec2 n){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h1(mod(i, n) + 7.), h1(mod(i + vec2(1., 0.), n) + 7.), f.x), mix(h1(mod(i + vec2(0., 1.), n) + 7.), h1(mod(i + 1., n) + 7.), f.x), f.y); }
/* cells: nearest and second nearest point */
vec2 cells(vec2 p, float n, float seed){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = h2(mod(i + g, n) + seed) * .86 + .07, d = g + o - f; float l = dot(d, d); if (l < a) { b = a; a = l; } else if (l < b) b = l; } return sqrt(vec2(a, b)); }`;

function draw(r: THREE.WebGLRenderer, n: number, body: string, aniso = 8): THREE.WebGLRenderTarget {
  const rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: aniso });
  const m = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: `precision highp float; varying vec2 v; ${HASH} ${body}`, depthTest: false, depthWrite: false }); pass(r, m, rt); m.dispose(); return rt;
}
/** Ripples that tile: their slope (r, g) and height (b); a: slower, longer ones for gusts. Wind ripples with sharp crests, more across than along. */
export const ripples = (r: THREE.WebGLRenderer, n: number) => draw(r, n, `
  void main(){ vec2 g = vec2(0.); float h = 0.; const float T = 6.2831853;
    for (int i = 0; i < 150; i++) { float f = float(i); vec2 q = h2(vec2(f, 3.7)), q2 = h2(vec2(f, 91.3)); float k = 2. + 46. * pow(q.x, 1.7), a = (q.y + q2.x - 1.) * 2.1 + .3; vec2 w = floor(vec2(sin(a), cos(a)) * k + .5); float l = length(w); if (l < 1.) continue;
      float ph = T * (dot(w, v) + q2.y), am = pow(l, -1.32) * .62, s = sin(ph), c = cos(ph), e = exp(s - 1.); /* (peaked) */ h += am * (e * 1.6 - .7); g += am * w * c * e * 1.6; }
    gl_FragColor = vec4(.5 + g * .115, .5 + h * .42, vn(v * 9., 9.) * .6 + vn(v * 19., 19.) * .4); }`);
/** Foam that tiles. r: which places keep foam longest (thin lines between cells that open up), spread evenly from 0 to 1;
 *  g: fine bubbles; b: heaps of froth; a: streaks along the second direction. */
export const foams = (r: THREE.WebGLRenderer, n: number) => draw(r, n, `
  float ridge(vec2 c, float w){ return 1. - smoothstep(0., w, c.y - c.x); }
  void main(){ vec2 w1 = vec2(vn(v * 5., 5.), vn(v * 5. + 2.5, 5.)) - .5, w2 = vec2(vn(v * 13., 13.), vn(v * 13. + 6.5, 13.)) - .5, p = v + w1 * .11 + w2 * .042;
    vec2 a = cells(p * 5., 5., 1.), b = cells(p * 11. + .3, 11., 5.), c = cells(p * 24. + .7, 24., 9.), d = cells(p * 52., 52., 13.), e = cells(v * 110., 110., 17.);
    float big = vn(v * 4. + w2 * .5, 4.) * .55 + vn(v * 9., 9.) * .45;
    float l = ridge(a, .34) * .95 + ridge(b, .42) * .62 + ridge(c, .5) * .40 + ridge(d, .6) * .2; l = l * .74 + big * .40 - .10 + (h1(floor(v * 900.)) - .5) * .02;
    float bub = (1. - smoothstep(.0, .62, d.x)) * .45 + (1. - smoothstep(0., .6, e.x)) * .55;
    vec2 q = v + w2 * .02; vec2 A = cells(q * 6., 6., 21.), B = cells(q * 13., 13., 25.), C = cells(q * 28., 28., 29.), D = cells(q * 60., 60., 33.); float heap = (1. - A.x * A.x) * .46 + (1. - B.x * B.x) * .27 + (1. - C.x * C.x) * .17 + (1. - D.x) * .10;
    vec2 s = v + vec2((vn(v * vec2(6., 3.), 6.) - .5) * .05, 0.); float st = vn2(s * vec2(26., 3.), vec2(26., 3.)) * .4 + vn2(s * vec2(61., 5.), vec2(61., 5.)) * .34 + vn2(s * vec2(130., 9.), vec2(130., 9.)) * .26;
    gl_FragColor = vec4(clamp(l, 0., 1.), bub, clamp(heap * 1.25 - .22, 0., 1.), clamp((st - .5) * 1.9 + .5, 0., 1.)); }`);

/** What the foam sheet needs to know: a window of the sea, held to the water as it streams by. */
export const SHEET = 44;
export class FoamSheet {
  private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private m: THREE.ShaderMaterial; readonly map: { value: THREE.Texture };
  constructor(private r: THREE.WebGLRenderer, n: number, head: string, uniforms: Record<string, THREE.IUniform>) {
    const mk = () => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.a = mk(); this.b = mk(); this.map = { value: this.a.texture };
    this.m = new THREE.ShaderMaterial({ vertexShader: V, depthTest: false, depthWrite: false, uniforms: { ...uniforms, tPrev: { value: null }, uDt: { value: 0 }, uWipe: { value: 1 } }, fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D tPrev; uniform float uDt, uWipe; ${head}
      void main(){ const float S = ${SHEET.toFixed(1)}; vec2 w = v * S, p = uWin + mod(w - uO - uWin + S * .5, S) - S * .5, e = abs(p - uWin); vec2 d = texture2D(tPrev, v).rg, px = vec2(1.) / vec2(textureSize(tPrev, 0)); /* (it spreads, and gets thinner as it does) */ d = mix(d, .25 * (texture2D(tPrev, v + vec2(px.x, 0.)).rg + texture2D(tPrev, v - vec2(px.x, 0.)).rg + texture2D(tPrev, v + vec2(0., px.y)).rg + texture2D(tPrev, v - vec2(0., px.y)).rg), min(.5, uDt * 5.)); vec2 src = foamSource(p);
        /* (what a board leaves goes sooner than what a broken wave leaves) */ d *= exp(-uDt * vec2(.34 + .5 * smoothstep(.0, .25, .25 - d.x) + 1.5 * (1. - uFree) * smoothstep(.42, .20, d.y) + 1.5 * uSpent, .11 + 1.6 * uSpent)); d = max(d, src); d *= uWipe * step(max(e.x, e.y), S * .5 - 1.2); gl_FragColor = vec4(d, 0., 1.); }` });
  }
  /** Time passes; `wipe`: the sea is clean again. */
  step(dt: number, wipe = false) { const u = this.m.uniforms; u.tPrev.value = this.a.texture; u.uDt.value = dt; u.uWipe.value = wipe ? 0 : 1; pass(this.r, this.m, this.b); [this.a, this.b] = [this.b, this.a]; this.map.value = this.a.texture; }
  dispose() { this.a.dispose(); this.b.dispose(); this.m.dispose(); }
}
