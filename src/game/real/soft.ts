// In a talk whoever stands with their back to us, close before the lens, is out of focus, as in any film. On computers the whole picture goes through such a lens
// (Film in stage.ts); a phone draws straight onto the screen and showed the learner's shoulder and hair pin-sharp from half a metre, where every strip that hair is
// made of can be counted. Here only they are drawn apart, one point per point of the page instead of nine, softened and laid over the finished picture. It costs less
// than drawing them sharp, and needs no shader of its own for them: the small picture is told to be one for the screen.
import * as THREE from "three";

const LAYER = 8, v = new THREE.Vector3(), f = new THREE.Vector3(), clear = new THREE.Color();
export interface Before { root: THREE.Object3D; /** where the head is */ head: THREE.Vector3 }
export class Soft {
  private rt: THREE.WebGLRenderTarget | null = null; private out: THREE.WebGLRenderTarget | null = null; private sc = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private blur: THREE.ShaderMaterial; private lay: THREE.ShaderMaterial; private hid: [THREE.Object3D, number][] = []; private lit = new Set<THREE.Object3D>(); private last: THREE.Object3D | null = null; private idle = 0;
  constructor(private r: THREE.WebGLRenderer) {
    const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", o = { vertexShader: V, depthTest: false, depthWrite: false, toneMapped: false } as const;
    this.blur = new THREE.ShaderMaterial({ ...o, name: "real-soft", blending: THREE.NoBlending, uniforms: { t: { value: null }, e: { value: new THREE.Vector2() } }, fragmentShader: "varying vec2 v; uniform sampler2D t; uniform vec2 e; void main(){ vec4 s = vec4(0.); for (int i = 0; i < 24; i++) { float q = sqrt((float(i) + .5) / 24.), g = float(i) * 2.39996; s += texture2D(t, v + vec2(cos(g), sin(g)) * q * e); } gl_FragColor = s / 24.; }" });
    // (what is in the small picture has its share of the point in its colour already)
    this.lay = new THREE.ShaderMaterial({ ...o, name: "real-soft-over", transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { t: { value: null } }, fragmentShader: "varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, v); }" });
    this.quad.frustumCulled = false; this.sc.add(this.quad);
  }
  /** How far out of focus somebody is who stands before what is sharp: the radius, as a part of the picture's width (as Film has it, and a little more: the picture is small). */
  static circle(head: THREE.Vector3, cam: THREE.PerspectiveCamera, focus: number, aperture: number) { const d = v.copy(head).sub(cam.position).dot(cam.getWorldDirection(f)); return d > 0.05 && d < focus ? Math.min(1, (focus - d) / d) * aperture * 1.3 : 0; }
  /** Before the picture itself is drawn: `who` apart, if they are out of focus (`k`: circle). They are missing in the picture then until `over`. */
  apart(who: THREE.Object3D, scene: THREE.Scene, cam: THREE.PerspectiveCamera, size: THREE.Vector2, k: number): boolean {
    const r = this.r, dot = Math.max(1.5, r.getPixelRatio()), w = Math.round(size.x / dot), h = Math.round(size.y / dot); if (k * w < 1.1 || !who.visible) { this.last = null; if (this.rt && ++this.idle > 900) this.free(); return false; } this.idle = 0;
    if (!this.rt || !this.out) {
      const t = (this.rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 })), u = (this.out = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false })); for (const q of [t, u]) { q.texture.colorSpace = THREE.SRGBColorSpace; q.texture.internalFormat = "RGBA8"; /* (the colours lie in it as the screen wants them) */ q.texture.generateMipmaps = false; } (t as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;
    } else if (this.rt.width !== w || this.rt.height !== h) { this.rt.setSize(w, h); this.out.setSize(w, h); }
    if (this.last !== scene) { this.last = scene; this.lit.clear(); scene.traverse((o) => { if (!(o as THREE.Light).isLight) return; o.layers.enable(LAYER); for (let q: THREE.Object3D | null = o; q; q = q.parent) this.lit.add(q); }); }
    for (const o of this.lit) { const l = o as THREE.DirectionalLight; if (l.isLight && l.castShadow && l.visible && l.shadow && !l.shadow.map) return false; } /* (the very first picture of a place: its sun has drawn no shade yet) */
    who.traverse((o) => { if (o.layers.mask) { this.hid.push([o, o.layers.mask]); o.layers.set(LAYER); } });
    const mask = cam.layers.mask, back = scene.background, auto = r.shadowMap.autoUpdate, alpha = r.getClearAlpha(), ac = r.autoClear, gone: THREE.Object3D[] = []; r.getClearColor(clear); for (let q = who; q.parent; q = q.parent) for (const o of q.parent.children) if (o !== q && o.visible && !this.lit.has(o)) { o.visible = false; gone.push(o); }
    try { cam.layers.set(LAYER); scene.background = null; r.shadowMap.autoUpdate = false; r.autoClear = true; r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.render(scene, cam); }
    finally { cam.layers.mask = mask; scene.background = back; r.shadowMap.autoUpdate = auto; r.setClearColor(clear, alpha); for (const o of gone) o.visible = true; }
    this.blur.uniforms.t.value = this.rt.texture; (this.blur.uniforms.e.value as THREE.Vector2).set(k, (k * w) / h); this.quad.material = this.blur; r.setRenderTarget(this.out); r.render(this.sc, this.cam); r.autoClear = ac; return true;
  }
  /** After it: they are laid over it. */
  over() { const r = this.r, ac = r.autoClear; for (const [o, m] of this.hid) o.layers.mask = m; this.hid.length = 0; if (!this.out) return; this.lay.uniforms.t.value = this.out.texture; this.quad.material = this.lay; r.autoClear = false; r.render(this.sc, this.cam); r.autoClear = ac; }
  private free() { this.rt?.dispose(); this.out?.dispose(); this.rt = this.out = null; }
  dispose() { this.free(); this.blur.dispose(); this.lay.dispose(); this.quad.geometry.dispose(); }
}
