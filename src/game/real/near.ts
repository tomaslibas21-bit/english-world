// Shade where things come close to each other: a foot on the ground, a cup on its table, an arm along the side, leaves in a bush. The baked
// light knows only what stands still; this is worked out for everything, in every picture, from how far away each point is. Computers only
// (at half the size, 12 looks around per point, then smoothed along the surfaces).
import * as THREE from "three";
import { PACE } from "./pace";

const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
/** the way back from the depth picture to metres: x to the right, y up, z away from the eye */
const POS = `uniform sampler2D z; uniform vec4 k; uniform vec4 c;
  float far(vec2 p){ float d = textureLod(z, p, 0.).r * 2. - 1.; return 2. * c.x * c.y / (c.y + c.x - d * (c.y - c.x)); }
  vec3 pos(vec2 p){ float d = far(p); return vec3((p * 2. - 1. + k.zw) * k.xy * d, d); }`;
const LOOKS = 12;

export class Near {
  /** how far something throws its shade, in metres */ reach = 0.55;
  private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private look: THREE.ShaderMaterial; private soft: THREE.ShaderMaterial;
  constructor(depth: THREE.DepthTexture, w: number, h: number) {
    const o = { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const; this.a = new THREE.WebGLRenderTarget(w, h, o); this.b = new THREE.WebGLRenderTarget(w, h, o);
    const mk = (f: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.look = mk(`varying vec2 v; ${POS} uniform float R, asp; uniform int looks; void main(){
      vec3 C = pos(v); if (C.z > 70.) { gl_FragColor = vec4(1., C.z, 0., 1.); return; }
      vec2 e = c.zw; vec3 r = pos(v + vec2(e.x, 0.)) - C, l = C - pos(v - vec2(e.x, 0.)), u = pos(v + vec2(0., e.y)) - C, d = C - pos(v - vec2(0., e.y)), N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d)); if (dot(N, C) > 0.) N = -N;
      float px = clamp(R / (2. * k.y * C.z), 5. * e.y, .13), q = px * 2. * k.y * C.z, g = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0.; C += N * .0015 * C.z;
      for (int i = 0; i < looks; i++) { float t = (float(i) + .6) / float(looks), a = g + float(i) * 2.39996; vec3 D = pos(v + vec2(cos(a) / asp, sin(a)) * px * t) - C; float L = length(D) + 1e-4; s += max(0., dot(D, N) / L - .12) * (1. - smoothstep(.25, 1., L / q)); }
      gl_FragColor = vec4(mix(clamp(1. - s * 2.3 / float(looks), 0., 1.), 1., smoothstep(35., 70., C.z)), C.z, 0., 1.); }`,
      { looks: { value: LOOKS }, z: { value: depth }, k: { value: new THREE.Vector4() }, c: { value: new THREE.Vector4() }, R: { value: 0.5 }, asp: { value: 1 } });
    this.soft = mk(`varying vec2 v; uniform sampler2D t; uniform vec2 e; void main(){ vec2 m = texture2D(t, v).rg; float s = m.r * 1.5, w = 1.5; for (int i = -3; i < 4; i++) if (i != 0) { vec2 q = texture2D(t, v + e * float(i)).rg; float k = max(0., 1. - abs(q.g - m.g) / (.035 * m.g + .015)) * (1.15 - abs(float(i)) * .22); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, m.g, 0., 1.); }`, { t: { value: null }, e: { value: new THREE.Vector2() } });
  }
  size(w: number, h: number) { this.a.setSize(w, h); this.b.setSize(w, h); }
  get texture() { return this.a.texture; }
  dispose() { this.a.dispose(); this.b.dispose(); this.look.dispose(); this.soft.dispose(); }
  render(cam: THREE.PerspectiveCamera, w: number, h: number, pass: (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget) => void) {
    const p = cam.projectionMatrix.elements, u = this.look.uniforms; u.k.value.set(1 / p[0], 1 / p[5], p[8], p[9]); u.c.value.set(cam.near, cam.far, 1 / w, 1 / h); u.R.value = this.reach; u.looks.value = PACE.close; u.asp.value = w / h; pass(this.look, this.a);
    const s = this.soft.uniforms; s.t.value = this.a.texture; s.e.value.set(1 / this.a.width, 0); pass(this.soft, this.b); s.t.value = this.b.texture; s.e.value.set(0, 1 / this.a.height); pass(this.soft, this.a);
  }
}
/** For the last step of the picture: the shade at a point `d` metres away, taken from the half-size picture along the surface it belongs to. */
export const NEAR_GLSL = `uniform sampler2D near; uniform vec3 nq; float close(vec2 p, float d){ vec2 f = p / nq.xy - .5, i = floor(f), w = f - i; float s = 0., W = 0.; for (int j = 0; j < 4; j++) { vec2 o = vec2(j == 1 || j == 3 ? 1. : 0., j > 1 ? 1. : 0.), a = texture2D(near, (i + o + .5) * nq.xy).rg; float k = (o.x > .5 ? w.x : 1. - w.x) * (o.y > .5 ? w.y : 1. - w.y) * max(.002, 1. - abs(a.g - d) / (.03 * d + .01)) + 1e-5; s += a.r * k; W += k; } return s / W; }`;
