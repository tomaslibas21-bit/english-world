// The cenote's water. What lies under it is drawn where the eye really sees it: every point under water is moved to where
// the bent ray comes from (steps break at the surface, the bed seems nearer), its colour goes with the way the light takes through
// the water, red first, and the sun's nets of light run over it. The sheet on top only mirrors: the pool's surroundings are
// photographed once from its middle, and looked up from where the mirrored ray meets the wall of rock or the trees.
import * as THREE from "three";
import type { Tier } from "../materials";
import { asLight } from "../glance";
import { SUN } from "../light";
import { usable, warm } from "../shaders/warm";
import { CEN } from "./plan";

export const WY = CEN.y;
/** What all things in and on this water share. */
export const POOL = { uPT: { value: 0 }, uRip: { value: null as THREE.Texture | null }, uRing: { value: Array.from({ length: 14 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uSeaL: { value: 1 } };
const f = (n: number, k = 4) => n.toFixed(k), S2 = Math.hypot(SUN.x, SUN.z), LEAN = [SUN.x / S2, SUN.z / S2];
/** where the eye sees a point under the water: `seen(P, way)` gives the place to draw it at and how far the light has come through water */
const SEEN = `
  const float PW = ${f(WY)}; varying float vWay;
  bool pooled(vec3 P){ vec2 q = P.xz - vec2(${f(CEN.x)}, ${f(CEN.z)}); return dot(q, q) < (P.y < -.2 ? 76. : 54.) || (q.x < -4. && q.x > -11.2 && abs(q.y) < 3.1); }
  vec3 seen(vec3 P, out float way){ way = 0.; float d = PW - P.y; if (d <= 0. || !pooled(P)) return P; vec3 C = cameraPosition; float H = C.y - PW; if (H < .02) { way = distance(C, P); return P; }
    vec2 v = P.xz - C.xz; float L = length(v); if (L < .001) { way = d; return vec3(P.x, PW - d * .75, P.z); } float a = max(0., L - 1.134 * d), b = L, x = clamp(max(L * H / (H + d * .75), L - 1.11 * d), a, b);
    for (int i = 0; i < 5; i++) { float hi = sqrt(x * x + H * H), lo = sqrt((L - x) * (L - x) + d * d), g = x / hi - 1.333 * (L - x) / lo; if (g > 0.) b = x; else a = x; float dg = H * H / (hi * hi * hi) + 1.333 * d * d / (lo * lo * lo), n = x - g / dg; x = n >= a && n <= b ? n : (a + b) * .5; }
    vec3 s = vec3(C.xz + v / L * x, PW).xzy; way = sqrt((L - x) * (L - x) + d * d); vec3 e = normalize(s - C); return s + e * way * .82; }`;
export const SEA_GLSL = `
  const vec3 EXT = vec3(.32, .053, .036);
  float net1(vec2 q){ float t = uPT, a = texture2D(uRip, q + vec2(.021, .013) * t).b, b = texture2D(uRip, mat2(.86, .5, -.5, .86) * q * 1.13 + vec2(-.017, .019) * t + .37).b; return a * (1.0 + b * 1.8); }
  // (small meshes where it is shallow, wide and soft ones deep down)
  float nets(vec2 q, float d){ q -= vec2(${f(CEN.x)}, ${f(CEN.z)}); float k = smoothstep(.5, 2.4, d); return mix(k < .98 ? net1(q * .92) * 1.15 : 0., k > .02 ? net1(q * .33) : 0., k); }
  /** the sun under water at a point: nets of light, less red with every metre */
  vec3 sunUnder(vec3 W, float d){ vec2 q = W.xz + vec2(${f(LEAN[0])}, ${f(LEAN[1])}) * d * .8; float k = nets(q, d); return mix(1., .16 + 4.9 * k, smoothstep(.0, .22, d)) * exp(-d * 1.28 * EXT); }
  /** the colour of something under water after its way to the eye */
  vec3 sea(vec3 c, vec3 W, float way){ float d = max(0., ${f(WY)} - W.y), far = smoothstep(-1.5, 5.5, -(W.x - ${f(CEN.x)})); vec3 T = exp(-way * EXT), glow = mix(vec3(.007, .083, .078), vec3(.0015, .021, .031), clamp(smoothstep(1.0, 4.6, d) * .8 + far * .5, 0., 1.)) * mix(1., .6, far); glow += vec3(.0, .20, .185) * smoothstep(4.6, 8.2, -(W.x - (${f(CEN.x)}))) * smoothstep(-3.4, -1., -abs(W.z - (${f(CEN.z)}))); if (cameraPosition.y < ${f(WY)}) { c *= 1.25; glow = mix(glow, vec3(.010, .125, .165), .5); return mix(c * T + glow * uSeaL * (1. - exp(-way * .20)), glow * uSeaL * 1.05, 1. - exp(-way * way * .010)); } return c * T + glow * uSeaL * (1. - exp(-way * vec3(.15, .15, .15))); }`;
/** Lets a material of materials.ts or looseMaterial lie under this water (`W`: the name of its point in the world). */
export function under(sh: THREE.WebGLProgramParametersWithUniforms, W = "vW", lit = true) {
  Object.assign(sh.uniforms, POOL); const own = W === "vW";
  sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${SEEN}`).replace("#include <fog_vertex>", `#include <fog_vertex>\n{ vec4 pwP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\npwP = instanceMatrix * pwP;\n#endif\nvec3 sw = seen((modelMatrix * pwP).xyz, vWay); if (vWay > 0.) gl_Position = projectionMatrix * viewMatrix * vec4(sw, 1.); }`);
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying float vWay; uniform float uPT, uSeaL; uniform sampler2D uRip; ${SEA_GLSL}`)
    .replace("#include <opaque_fragment>", `if (vWay > 0. && ${W}.y < ${f(WY)}) outgoingLight = sea(outgoingLight, ${W}, vWay);\n#include <opaque_fragment>`);
  if (lit) sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_end>", `if (vWay > 0. && ${W}.y < ${f(WY)}) { float pd = ${f(WY)} - ${W}.y; reflectedLight.directDiffuse *= sunUnder(${W}, pd); reflectedLight.directSpecular *= 0.; irradiance *= exp(-pd * EXT * 1.1) * (1. + .8 * smoothstep(.1, 1.2, pd)) * mix(1., .62 + 2.6 * nets(${W}.xz, pd), .85 * smoothstep(.06, .4, pd) * smoothstep(-4.,-1.4,-pd)); /* (what comes from the whole sky plays a little, too: the shallow bed is never still) */\n#ifdef USE_ENVMAP\niblIrradiance *= exp(-pd * EXT * 1.1);\n#endif\n}\n#include <lights_fragment_end>`);
  void own;
}
/** Small waves (their slope, two ways) and the nets of light they throw, one picture that repeats. */
export function ripples(r: THREE.WebGLRenderer, S: number): THREE.WebGLRenderTarget {
  const rt = new THREE.WebGLRenderTarget(S, S, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, r.capabilities.getMaxAnisotropy()) });
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: "in vec3 position; out vec2 vP; void main(){ vP = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `precision highp float; in vec2 vP; out vec4 o; const float P2 = 6.2831853;
    float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    // (waves that repeat: many small ones, each its own way)
    float hgt(vec2 p){ float s = 0.; for (int i = 0; i < 26; i++) { float a = float(i) * 2.39996, k = 1.5 + float(i) * .55; vec2 d = floor(vec2(cos(a), sin(a)) * k + .5); if (dot(d, d) < .5) d = vec2(1., 2.); s += sin(dot(p, d) * P2 + h1(vec2(float(i), 3.)) * P2 + sin(dot(p, d.yx * vec2(-1., 1.)) * P2 + float(i)) * .9) / (length(d) + 1.); } return s; }
    float net(vec2 uv){ vec2 p = mod(uv * P2 * 2., P2) - 250., i = p; float c = 1.; for (int n = 0; n < 5; n++) { float t = 11.3 * (1. - (3.5 / float(n + 1))); i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + t) / .005), p.y / (cos(i.y + t) / .005))); } c = 1.17 - pow(c / 5., 1.4); return clamp(pow(abs(c), 8.), 0., 1.); }
    void main(){ float e = 1. / 512., h = hgt(vP); vec2 g = vec2(hgt(vP + vec2(e, 0.)) - h, hgt(vP + vec2(0., e)) - h) / e / 40.; o = vec4(clamp(g * .5 + .5, 0., 1.), net(vP), 1.); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), t = r.getRenderTarget(), tone = r.toneMapping; q.frustumCulled = false; s.add(q); r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rt); r.render(s, new THREE.Camera()); r.setRenderTarget(t); r.toneMapping = tone; q.geometry.dispose(); m.dispose(); return rt;
}

const ZERO = new THREE.Layers();
export class Water {
  readonly mesh: THREE.Mesh; private rt: THREE.WebGLCubeRenderTarget; private cam: THREE.CubeCamera; private rip: THREE.WebGLRenderTarget; private face = -1; private pc: boolean; private shots = 0; private next = 0;
  private U: Record<string, THREE.IUniform>;
  constructor(private r: THREE.WebGLRenderer, tier: Tier, private sun: THREE.DirectionalLight) {
    const pc = tier === "pc"; this.pc = pc; this.rip = ripples(r, pc ? 1024 : 512); POOL.uRip.value = this.rip.texture;
    this.rt = new THREE.WebGLCubeRenderTarget(pc ? 1024 : 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cam = new THREE.CubeCamera(0.2, 900, this.rt); this.cam.position.set(CEN.x, 0.75, CEN.z);
    // the sheet: round, further out under the cliff and into the cave's mouth (the stone hides the rest)
    const g = new THREE.BufferGeometry(), P: number[] = [CEN.x, WY, CEN.z], I: number[] = [], n = 72, R = (a: number) => { const x = Math.cos(a), z = Math.sin(a); return x < 0 && Math.abs(z) < 0.4 ? 10.8 : 6.24 + 0.75 * THREE.MathUtils.smoothstep(-x, -0.12, 0.05) + 0.36 * Math.max(0, 1 - Math.abs(Math.abs(a > Math.PI ? a - 2 * Math.PI : a) - 0.27 * Math.PI) / 0.62) ** 0.4; };
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, d = R(a); let z = Math.sin(a) * d; if (d > 10) z = Math.max(-2.7, Math.min(2.7, z)); P.push(CEN.x + Math.cos(a) * d, WY, CEN.z + z); I.push(0, 1 + ((i + 1) % n), 1 + i); } g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeBoundingSphere();
    this.U = { ...POOL, uCube: { value: this.rt.texture }, uHas: { value: 0 }, uSun: { value: new THREE.Color(4.55, 3.95, 3.1) } };
    const m = new THREE.ShaderMaterial({ transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false, side: THREE.DoubleSide, uniforms: this.U,
      vertexShader: "varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec3 vW; uniform samplerCube uCube; uniform sampler2D uRip; uniform float uPT, uHas, uSeaL; uniform vec3 uSun; uniform vec4 uRing[14]; const vec3 SD = vec3(${f(SUN.x)}, ${f(SUN.y)}, ${f(SUN.z)}); const vec3 MID = vec3(${f(CEN.x)}, .75, ${f(CEN.z)});
        float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        vec2 ring(vec2 d, float t, float life, float sp){ float r = length(d), q = r - t * sp, a = exp(-q * q * 46.) * exp(-t * 2.2 / life) * smoothstep(0., .06, t) * smoothstep(-3.4,-.2,-r); return d / max(r, .02) * cos(q * 30.) * a; }
        vec3 round_(vec3 R){ vec2 o = vW.xz - MID.xz; float A = max(dot(R.xz, R.xz), 1e-5), B = dot(o, R.xz); float rr = max(6.35, length(o) + .3), t = (-B + sqrt(max(B * B - A * (dot(o, o) - rr * rr), 0.))) / A; vec3 p = vW + R * t; float w = smoothstep(-.12,.28,-((p.x-MID.x)/rr)), top = mix(.85, 5.0, w), over = smoothstep(top - .35, top + .5, p.y); rr = 19.; float t2 = (-B + sqrt(max(B * B - A * (dot(o, o) - rr * rr), 0.))) / A; return mix(normalize(p - MID), normalize(vW + R * t2 - MID), over); }
        void main(){ vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; bool below = cameraPosition.y < ${f(WY)}; vec2 p = vW.xz; float t = uPT;
          vec2 n = (texture2D(uRip, p * .21 + vec2(.011, .007) * t).rg - .5) * 1.0 + (texture2D(uRip, mat2(.8, .6, -.6, .8) * p * .47 - vec2(.016, .012) * t).rg - .5) * .8 + (texture2D(uRip, mat2(.6, -.8, .8, .6) * p * 1.31 + vec2(.03, -.024) * t).rg - .5) * .45; n *= .085 * (.55 + .9 * smoothstep(.3, .7, texture2D(uRip, p * .045 + t * .003).r));
          // drips from the brow, whoever swims, what floats
          for (int i = 0; i < 2; i++) { vec2 q = p / 1.9 + float(i) * 7.37, c0 = floor(q); float h = h1(c0 + float(i) * 3.1), per = 3.0 + h * 5., c = t / per + h * 9., id = floor(c); vec2 o = .3 + .4 * vec2(h1(c0 + id * 1.7), h1(c0 - id * 2.3)); float edge = smoothstep(3.9, 4.7, length((c0 + o - float(i) * 7.37) * 1.9 - MID.xz)) * step(vW.x, MID.x + 1.); n += ring((q - c0 - o) * 1.9, fract(c) * per, 1.2, .5) * .15 * edge * smoothstep(-.5,-.3,-abs(q.x-c0.x-.5)) * smoothstep(-.5, -.3, -abs(q.y - c0.y - .5)); }
          for (int i = 0; i < 14; i++) { vec4 q = uRing[i]; if (q.w > 0. && t - q.z < 5.) n += ring(p - q.xy, t - q.z, 1.8, .75) * q.w; }
          vec3 N = normalize(vec3(-n.x, 1., -n.y));
          if (below) { N = -N; float c = dot(N, -V) ; vec3 I = -V, R = refract(I, -N * -1., 1.333); /* (from below: the day through a round window, round it the water's own dark mirrored) */ float k = 1.333 * 1.333 * (1. - dot(I, vec3(0., 1., 0.)) * dot(I, vec3(0., 1., 0.))); vec3 up = vec3(I.x * 1.333 + n.x * .8, sqrt(max(1. - k, 0.)), I.z * 1.333 + n.y * .8); float win = smoothstep(-1.03,-.93,-(k+(n.x+n.y)*.6)); vec3 day = uHas > .5 ? textureLod(uCube, round_(normalize(up)), 1.5).rgb : vec3(.5, .7, .8), dim = vec3(.010, .125, .165) * uSeaL; { /* (where the surface mirrors: the bed and its nets of light, shivering) */ vec2 mq = p + I.xz / max(.12, abs(I.y)) * min(dist, 3.) * .5 + n * 9.; float b = texture2D(uRip, mq * .19 + t * .012).b * texture2D(uRip, mq * .23 - t * .015 + .3).b; dim *= .62 + 5.5 * b + 2.2 * max(0., n.x + n.y) * 4.; } vec3 T = exp(-dist * vec3(.32, .053, .036)); gl_FragColor = vec4(mix(dim, day * .9, win) * T + dim * (1. - T), 1.); }
          else { float nv = clamp(dot(N, V), 0., 1.), F = .024 + .976 * pow(1. - nv, 4.6); vec3 R = reflect(-V, N); R.y = abs(R.y) + .004; R = normalize(R); vec3 c = uHas > .5 ? textureLod(uCube, round_(R), NEAR * (1. - smoothstep(1.5, 9., dist)) + clamp(dist * .02, 0., 1.4)).rgb /* (near by the little waves mix what they mirror: no hard edges as on a map) */ : vec3(.09, .12, .11); c = min(c, vec3(9.)) * F;
            // (the sun itself in the little waves, where the trees let it through)
            float open = uHas > .5 ? smoothstep(.9, 2.2, dot(textureLod(uCube, round_(SD), 3.).rgb, vec3(.33))) : 0.; float s = pow(max(dot(N, normalize(V + SD)), 0.), 1400.) * 26.; c += uSun * s * open; gl_FragColor = vec4(c, F); }
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`.replace("NEAR", pc ? "4.2" : "3.4") }); this.mesh = new THREE.Mesh(g, m); this.mesh.name = "real-w-water"; this.mesh.renderOrder = 3; this.mesh.frustumCulled = true;
  }
  /** Photographs the pool's surroundings, one of six sides a picture, once from afar and once more from near. `hide`: what isn't to be in it. (Phones with the screen's own programs, glance.ts `asLight`; either way only once all of them are there: a picture would stand still for each that is missing.) */
  look(scene: THREE.Object3D, near: number, hide: THREE.Object3D[], all = false) {
    if (!this.sun.shadow.map) return; /* (the shades aren't there yet) */ if (!this.pc && !all && this.sun.userData.turn) return; /* (one thing at a time) */ if (this.face < 0) { if ((this.shots === 0 && near < 55) || (this.shots === 1 && near < 15)) this.face = 0; else return; }
    if (!all && !this.face && !this.go) { if (!this.sure) { this.sure = 1; void this.ready(scene).then(() => { this.sure = 2; }, () => { this.sure = 2; }); } if (this.sure < 2) return; }
    const r = this.r, c = this.cam, was = hide.map((o) => o.visible), t = r.getRenderTarget(), tone = r.toneMapping, vis = this.mesh.visible; hide.forEach((o) => (o.visible = false)); this.mesh.visible = false; r.toneMapping = THREE.NoToneMapping; if (c.coordinateSystem !== r.coordinateSystem) { c.coordinateSystem = r.coordinateSystem; c.updateCoordinateSystem(); } c.updateMatrixWorld(true); const mip = this.rt.texture.generateMipmaps;
    // (phones: each side in eight goes, an eighth of the triangles each: layers 24 to 31; what one sees through comes last)
    const N = this.pc || all ? 1 : 8, auto = r.autoClear; if (N > 1 && this.face === 0 && this.go === 0) this.share(scene, N);
    do { this.rt.texture.generateMipmaps = this.face === 5 && this.go === N - 1; r.setRenderTarget(this.rt, this.face); const eye = c.children[this.face] as THREE.PerspectiveCamera; if (N > 1) eye.layers.set(24 + this.go); if (this.go === 0) r.clear(); else r.autoClear = false; const draw = () => r.render(scene as THREE.Scene, eye); if (this.pc) draw(); else asLight(r, this.rt, scene as THREE.Scene, draw); r.autoClear = auto; if (++this.go >= N) { this.go = 0; this.face++; } } while (all && this.face < 6);
    this.rt.texture.generateMipmaps = mip; r.setRenderTarget(t); r.toneMapping = tone; hide.forEach((o, i) => (o.visible = was[i])); this.mesh.visible = vis; if (this.face > 5) { this.face = -1; this.sure = 0; this.shots++; this.U.uHas.value = 1; }
  }
  private go = 0; /** the programs for it: not asked, asked, there */ private sure = 0;
  private async ready(scene: THREE.Object3D) {
    const r = this.r, all = new Set<THREE.Material>(), open: THREE.Object3D[] = []; scene.traverseVisible((o) => { const l = [(o as THREE.Mesh).material ?? []].flat(); if (l.some((m) => !(r.properties.get(m) as { currentProgram?: unknown }).currentProgram)) open.push(o); for (const m of l) all.add(m); });
    for (const o of open) await warm(r, this.pc, o, scene as THREE.Scene, new THREE.PerspectiveCamera()); await usable(r, [...all]);
  }
  /** Deals out everything there is to see over `n` layers, about as many triangles in each; lamps are in all of them. */
  private share(scene: THREE.Object3D, n: number) {
    const L: [THREE.Mesh, number][] = []; scene.traverse((o) => { for (let i = 0; i < n; i++) o.layers.disable(24 + i); if ((o as THREE.Light).isLight) for (let i = 0; i < n; i++) o.layers.enable(24 + i); const m = o as THREE.InstancedMesh; if (!(m.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) || !o.layers.test(ZERO)) return; const g = m.geometry, t = (Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position?.count ?? 0) / 3) * (m.isInstancedMesh ? m.count : 1) * (m.visible ? 1 : 0); L.push([m, t]); });
    // (plants are drawn whatever way one looks, the rest only where it is: so each kind is dealt out by itself)
    const sum = [0, 0], of = [0, 0]; for (const [m, t] of L) of[+m.frustumCulled] += t; for (const [m, t] of L) { const c = +m.frustumCulled; m.layers.enable(24 + ((Array.isArray(m.material) ? m.material[0] : m.material)?.transparent ? n - 1 : Math.min(n - 1, Math.floor(((sum[c] + t / 2) / (of[c] || 1)) * n)))); sum[c] += t; }
  }
  /** A ring runs out from here. */
  ring(x: number, z: number, k = 0.12) { POOL.uRing.value[this.next].set(x, z, POOL.uPT.value, k); this.next = (this.next + 1) % 14; }
  dispose() { this.rt.dispose(); this.rip.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
