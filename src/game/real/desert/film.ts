// The camera of the drive (computers; phones draw straight to the screen): glow, the sun's rays through the dust, hot air
// that trembles over the ground far ahead, the edges of the picture rushing by in a boost, then the same film as in the
// town (../light.ts) with a little of the evening's colour.
import * as THREE from "three";
import { FILM_GLSL } from "../light";

const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
export class DesertLens {
  private rt: THREE.WebGLRenderTarget; private down: THREE.WebGLRenderTarget[] = []; private rays: THREE.WebGLRenderTarget; private ray2: THREE.WebGLRenderTarget; private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private sc = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private m: Record<"down" | "ray" | "out", THREE.ShaderMaterial>; private w = 0; private h = 0; private s = new THREE.Vector3();
  constructor(private r: THREE.WebGLRenderer, samples = 4) {
    const o = { type: THREE.HalfFloatType, depthBuffer: false } as const; this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples }); this.rt.depthTexture = new THREE.DepthTexture(2, 2); for (let i = 0; i < 5; i++) this.down.push(new THREE.WebGLRenderTarget(2, 2, o)); this.rays = new THREE.WebGLRenderTarget(2, 2, o); this.ray2 = new THREE.WebGLRenderTarget(2, 2, o); this.quad.frustumCulled = false; this.sc.add(this.quad); const mk = (f: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }), t = () => ({ value: null as THREE.Texture | null });
    this.m = {
      down: mk("varying vec2 v; uniform sampler2D t; uniform vec2 e; uniform float k; void main(){ vec3 c = texture2D(t, v).rgb * .25; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.); c += texture2D(t, v + o * e).rgb * .1875; } c = c.r + c.g + c.b >= 0. ? min(c, vec3(24.)) : vec3(0.); if (k > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.15, 3.4, l); } gl_FragColor = vec4(c, 1.); }", { t: t(), e: { value: new THREE.Vector2() }, k: { value: 0 } }),
      // the bright sky smeared away from the sun: what stands before it leaves its shade in the air
      ray: mk("varying vec2 v; uniform sampler2D t, z; uniform vec2 at; uniform float k, uv0; void main(){ vec3 c=vec3(0.); vec2 d=(at-v)*uv0; float w=0.; for(int i=0;i<14;i++){ vec2 p=v+d*float(i)/14.; float a=uv0>.5?step(.99999,texture2D(z,p).r):1., q=1.-float(i)/18.; vec3 x=texture2D(t,p).rgb; if(x.r+x.g+x.b>=0.) c+=min(x,vec3(6.))*a*q; w+=q; } gl_FragColor=vec4(c/w*k,1.); }", { t: t(), z: t(), at: { value: new THREE.Vector2() }, k: { value: 0 }, uv0: { value: 1 } }),
      out: mk(`varying vec2 v; uniform sampler2D t, z, ray, b0, b1, b2, b3, b4; uniform float n, time, heat, rush, dusk, toneMappingExposure; uniform vec2 q, px, at; uniform float hor; ${FILM_GLSL}
        float far(vec2 p){ float d = textureLod(z, p, 0.).r * 2. - 1.; return 2. * q.x * q.y / (q.y + q.x - d * (q.y - q.x)); }
        vec3 rgb(vec2 p){ vec3 c=textureLod(t,p,0.).rgb; float s=c.r+c.g+c.b; return s>=0.&&s<1e6?c:vec3(0.); } void main(){ vec2 p=v; float d=far(v);
          // hot air in the distance
          if (heat > .01) { float h = (v.y - hor) * px.y / px.x, k = heat * smoothstep(70., 420., d) * exp(-pow(max(h, 0.) * 26., 1.5)) * smoothstep(-.10, -.012, h); if (k > .01) { vec2 u = vec2(v.x * 74. * px.x / px.y * .6, v.y * 330. - time * 2.6); vec2 w = vec2(sin(u.y * .9 + sin(u.x * .7 + time * 1.7) * 1.7) + .5 * sin(u.y * 2.3 - time * 5.), .55 * sin(u.x * 1.1 + time * 2.3 + sin(u.y * .7))); p += w * k * vec2(.00115 * px.y / px.x, .0011); if (far(p) < 60.) p = v; } }
          vec3 c = rgb(p);
          // boost blurs the edges
          if (rush > .01) { vec2 o = v - at, k = o; k.y = o.y > 0. ? o.y : min(0., o.y + max(0., at.y - .27)); float e = smoothstep(.10, .62, length(k * vec2(1.2, 1.1))) * rush; if (e > .01) { vec3 s = c; for (int i=1; i<20; i++) s += rgb(v-o*float(i)*.0036*e); c = s / 20.; } }
          vec3 g = texture2D(b0, v).rgb * .22 + texture2D(b1, v).rgb * .24 + texture2D(b2, v).rgb * .22 + texture2D(b3, v).rgb * .18 + texture2D(b4, v).rgb * .14; c += g * .13 + texture2D(ray, v).rgb;
          vec2 e = v - .5; c *= 1. - dot(e, e) * .38; float l = dot(c, vec3(.3, .55, .15)); c = mix(c, c * mix(vec3(.94, .95, 1.10), vec3(1.05, 1.0, .93), smoothstep(.02, .5, l)), .35 + dusk * .5); c = filmCurve(c); float gr = fract(sin(dot(gl_FragCoord.xy + n * 17., vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
          gl_FragColor.rgb += gr * .016; }`, { t: t(), z: t(), ray: t(), b0: t(), b1: t(), b2: t(), b3: t(), b4: t(), n: { value: 0 }, time: { value: 0 }, heat: { value: 0 }, rush: { value: 0 }, dusk: { value: 0 }, toneMappingExposure: { value: 1 }, q: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() }, at: { value: new THREE.Vector2() }, hor: { value: 0 } }),
    }; const u = this.m.out.uniforms; u.t.value = this.rt.texture; u.z.value = this.m.ray.uniforms.z.value = this.rt.depthTexture; u.ray.value = this.rays.texture; this.down.forEach((d, i) => (u["b" + i].value = d.texture));
  }
  get target() { return this.rt; }
  /** The last step's shader is another one for the screen than for a picture nobody sees. */
  async ready() { const r = this.r, t = r.getRenderTarget(), tone = r.toneMapping; let p: Promise<unknown>; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(null); this.quad.material = this.m.out as unknown as THREE.MeshBasicMaterial; try { p = r.compileAsync(this.sc, this.cam); } finally { r.toneMapping = tone; r.setRenderTarget(t); } await p; }
  size(w: number, h: number) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.rt.setSize(w, h); this.down.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); for (const t of [this.rays, this.ray2]) t.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m as unknown as THREE.MeshBasicMaterial; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  /** `sun`: the way to it; `rush`: 0 to 1; `heat`: 0 to 1 */
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, to: THREE.WebGLRenderTarget | null, o: { sun: THREE.Vector3; time: number; heat: number; rush: number; dusk: number }) {
    const r = this.r, tone = r.toneMapping, { down, ray, out } = this.m, u = out.uniforms; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    let src: THREE.Texture = this.rt.texture, w = this.w, h = this.h; this.down.forEach((t, i) => { down.uniforms.t.value = src; down.uniforms.e.value.set(1 / w, 1 / h); down.uniforms.k.value = i ? 0 : 1; this.pass(down, t); src = t.texture; w = t.width; h = t.height; });
    const s = this.s.copy(cam.position).addScaledVector(o.sun, 500).project(cam), on = s.z < 1 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(s.x), Math.abs(s.y)) - 0.9) * 1.6) : 0; ray.uniforms.at.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5); // (twice: a long smear in few steps, then a short one that closes its gaps)
    ray.uniforms.t.value = this.rt.texture; ray.uniforms.uv0.value = 1; ray.uniforms.k.value = 1; this.pass(ray, this.ray2); ray.uniforms.t.value = this.ray2.texture; ray.uniforms.uv0.value = 1 / 13; ray.uniforms.k.value = on * (0.045 + 0.12 * o.dusk); this.pass(ray, this.rays);
    // (where the horizon and the road's far end are in the picture)
    s.set(0, 0, -1).transformDirection(cam.matrixWorld).setY(0).normalize().multiplyScalar(4000).add(cam.position).project(cam); u.hor.value = s.y * 0.5 + 0.5; u.at.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5); u.q.value.set(cam.near, cam.far); u.px.value.set(this.w, this.h); u.time.value = o.time % 500; u.heat.value = o.heat; u.rush.value = o.rush; u.dusk.value = o.dusk; u.toneMappingExposure.value = r.toneMappingExposure; u.n.value = (u.n.value + 1) % 61; this.pass(out, to); r.toneMapping = tone;
  }
  dispose() { this.rt.depthTexture?.dispose(); for (const t of [this.rt, this.rays, this.ray2, ...this.down]) t.dispose(); for (const m of Object.values(this.m)) m.dispose(); this.quad.geometry.dispose(); }
}
