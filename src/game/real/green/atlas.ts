// A sheet of pictures taken at the start (leaves, plants seen from far): each strip is drawn with smooth edges into a
// small buffer of its own and copied to its place, so only the finished sheet stays in the graphics card's memory.
import * as THREE from "three";
import { loose } from "../squeeze";

export class Atlas {
  readonly rt: THREE.WebGLRenderTarget; private ms: THREE.WebGLRenderTarget; private quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial>; private sc = new THREE.Scene(); private cam = new THREE.Camera(); private was: () => void;
  /** `w`, `h`: the whole sheet; `sw`, `sh`: one strip */
  constructor(private r: THREE.WebGLRenderer, w: number, h: number, private sw: number, private sh: number, anisotropy: number) {
    this.rt = new THREE.WebGLRenderTarget(w, h, { count: 2, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy }); this.ms = new THREE.WebGLRenderTarget(sw, sh, { count: 2, samples: 4 }); this.ms.scissorTest = true;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { a: { value: this.ms.textures[0] }, b: { value: this.ms.textures[1] } }, vertexShader: "in vec3 position; out vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "precision highp float; in vec2 v; uniform sampler2D a, b; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; void main(){ o0 = texture(a, v); o1 = texture(b, v); }" })); this.quad.frustumCulled = false; this.sc.add(this.quad);
    const keep = r.getRenderTarget(), sm = r.shadowMap.enabled, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), ac = r.autoClear; r.shadowMap.enabled = false; r.setClearColor(0, 0); r.autoClear = false; this.was = () => { r.setRenderTarget(keep); r.shadowMap.enabled = sm; r.setClearColor(cc, ca); r.autoClear = ac; };
  }
  /** an empty strip */
  begin() { const m = this.ms; m.viewport.set(0, 0, this.sw, this.sh); m.scissor.copy(m.viewport); this.r.setRenderTarget(m); this.r.clear(); }
  /** draws into a part of the strip */
  draw(sc: THREE.Scene, cam: THREE.Camera, x: number, y: number, w: number, h: number) { const m = this.ms; m.viewport.set(x, y, w, h); m.scissor.copy(m.viewport); this.r.setRenderTarget(m); this.r.render(sc, cam); }
  /** puts the strip in its place; with the `last` one the smaller copies are made */
  end(x: number, y: number, last: boolean) { for (const t of this.rt.textures) t.generateMipmaps = last; this.rt.viewport.set(x, y, this.sw, this.sh); this.rt.scissor.copy(this.rt.viewport); this.rt.scissorTest = true; this.r.setRenderTarget(this.rt); this.r.render(this.sc, this.cam); if (last) { this.was(); this.ms.dispose(); this.quad.geometry.dispose(); this.quad.material.dispose(); loose(10, ...this.rt.textures); } }
}
