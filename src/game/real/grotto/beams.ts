// The sun in the grotto: what of it comes through each opening in the roof (one depth picture, drawn once, with the
// leaves and roots that hang in it), the beams it makes in the damp air, and the dust that drifts through them.
import * as THREE from "three";
import type { Tier } from "../materials";
import { LEAN, LIGHT_SCALE, NOISE3, SUN_LIGHT, type Shared } from "./shade";

/** An opening: where, how wide, the height its chimney begins at (tools/real/grotto/cave.py EYES). */
export interface Eye { x: number; z: number; r: number; y: number }
const TALL = 5.6, LID = 22, YTOP = 23, YDEEP = 27;
export class Sunlight {
  readonly at = new THREE.Vector4(); readonly ys = new THREE.Vector2(YTOP, 1 / YDEEP); readonly map: THREE.WebGLRenderTarget; readonly lit: THREE.WebGLRenderTarget; readonly group = new THREE.Group(); private slices: { mesh: THREE.Mesh; box: THREE.Box3; n: number }[] = []; private cpu: Uint8Array; private v = new THREE.Vector3();
  constructor(r: THREE.WebGLRenderer, tier: Tier, S: Shared, readonly eyes: Eye[], casters: THREE.Object3D, private thick = 1) {
    const pc = tier === "pc", b = new THREE.Box2(); for (const e of eyes) { const x = e.x + LEAN[0] * e.y, z = e.z + LEAN[1] * e.y, q = e.r * 1.45 + 0.5; b.expandByPoint(new THREE.Vector2(x - q, z - q)); b.expandByPoint(new THREE.Vector2(x + q, z + q)); }
    const w = b.max.x - b.min.x, h = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2, cz = (b.min.y + b.max.y) / 2, big = pc ? 3072 : 1536, k = Math.min(big / Math.max(w, h), 260), W = Math.max(64, Math.round(w * k)), H = Math.max(64, Math.round(h * k)); this.at.set(cx, cz, 1 / w, 1 / h);
    const d = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.map = new THREE.WebGLRenderTarget(W, H, { depthTexture: d });
    // (the rock over the roof is not drawn: a lid with the openings' own shapes keeps the day out everywhere else)
    const lid = new THREE.Shape([new THREE.Vector2(cx - w, cz - h), new THREE.Vector2(cx + w, cz - h), new THREE.Vector2(cx + w, cz + h), new THREE.Vector2(cx - w, cz + h)]); for (const e of eyes) { const p = new THREE.Path(); p.absellipse(e.x + LEAN[0] * (e.y - LID), e.z + LEAN[1] * (e.y - LID), e.r * 1.32 + 0.1, e.r * 1.32 + 0.1, 0, Math.PI * 2, true); lid.holes.push(p); } const cover = new THREE.Mesh(new THREE.ShapeGeometry(lid, 24).rotateX(Math.PI / 2).translate(0, LID, 0), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); casters.add(cover);
    const cam = lying(this.at, this.ys), keep = r.getRenderTarget(), sm = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(this.map); r.clear(); r.render(casters, cam);
    // how much of the sun gets down to three heights, a little soft: what the beams and the dust look up
    const lw = Math.min(1024, Math.round(w * 16)), lh = Math.min(1024, Math.round(h * 16)); this.lit = new THREE.WebGLRenderTarget(lw, lh, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { m: { value: d }, at: { value: this.at }, ys: { value: this.ys } }, toneMapped: false, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "varying vec2 v; uniform highp sampler2DShadow m; uniform vec4 at; uniform vec2 ys; float f(float y){ float s = 0.; for (int i = 0; i < 20; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + .5) / 20.) * .16; s += texture(m, vec3(v + vec2(cos(a), sin(a)) * r * at.zw, (ys.x - y) * ys.y - .003)); } return s / 20.; } void main(){ gl_FragColor = vec4(f(.4), f(5.5), f(11.), 1.); }" })); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); const tone = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.lit); r.render(sc, new THREE.Camera()); this.cpu = new Uint8Array(lw * lh * 4); r.readRenderTargetPixels(this.lit, 0, 0, lw, lh, this.cpu); r.toneMapping = tone; r.setRenderTarget(keep); r.shadowMap.enabled = sm; q.geometry.dispose(); casters.remove(cover); cover.geometry.dispose();
    this.beams(pc, S); this.dust(pc, S);
  }
  /** how much sun there is at a place (0 to 1) */
  sun(p: THREE.Vector3): number { const u = (p.x + LEAN[0] * p.y - this.at.x) * this.at.z + 0.5, v = (p.z + LEAN[1] * p.y - this.at.y) * this.at.w + 0.5, w = this.lit.width, h = this.lit.height; if (u < 0 || v < 0 || u >= 1 || v >= 1) return 0; const i = (Math.floor(v * h) * w + Math.floor(u * w)) * 4; return this.cpu[i] / 255; }
  private beams(pc: boolean, S: Shared) {
    for (const e of this.eyes) {
      const N = Math.round((pc ? 44 : 20) * Math.min(1, 0.45 + e.r * 0.16)), g = new THREE.InstancedBufferGeometry(); g.instanceCount = N; g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("aI", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, (_, i) => (i + 0.5) / N)), 1));
      const box = new THREE.Box3(), up = e.y + TALL; for (const y of [WATER0, up]) for (const s of [-1, 1]) for (const t of [-1, 1]) box.expandByPoint(this.v.set(e.x + LEAN[0] * (e.y - y) + s * (e.r * 1.35 + 0.2), y, e.z + LEAN[1] * (e.y - y) + t * (e.r * 1.35 + 0.2)));
      const u = { ...S, uLit: { value: this.lit.texture }, uAt: { value: this.at }, uR: { value: new THREE.Vector4() }, uD: { value: new THREE.Vector4() }, uTop: { value: up }, uK: { value: this.thick } };
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u as unknown as Record<string, THREE.IUniform>, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        // (sheets of lit air one behind the other, across the way one looks: whatever stands between them hides the ones behind it)
        vertexShader: "attribute float aI; uniform vec4 uR, uD; varying vec3 vW; void main(){ float d = mix(uD.x, uD.y, aI), k = d / uD.y; vec4 p = vec4(mix(uR.x, uR.y, position.x), mix(uR.z, uR.w, position.y), -d, 1.); vW = (inverse(viewMatrix) * p).xyz; gl_Position = projectionMatrix * p; }",
        fragmentShader: `varying vec3 vW; uniform sampler2D uLit; uniform vec4 uAt, uD; uniform float uTop, uTime, uK, uHaze, uEV; ${NOISE3}
          void main(){ if (vW.y > uTop || vW.y < ${WATER0.toFixed(2)}) discard; vec2 l = (vW.xz + vec2(${LEAN[0]}, ${LEAN[1]}) * vW.y - uAt.xy) * uAt.zw + .5; if (l.x < 0. || l.y < 0. || l.x > 1. || l.y > 1.) discard; vec3 t = textureLod(uLit, l, 1.2).rgb; float s = vW.y < 5.5 ? mix(t.r, t.g, clamp((vW.y - .4) / 5.1, 0., 1.)) : mix(t.g, max(t.b, .0), clamp((vW.y - 5.5) / 5.5, 0., 1.)); if (s < .004) discard;
            vec2 w = vec2(uTime * .07, uTime * .045); float a = gn(vW.xz * .55 + vW.y * .23 + w) * .55 + gn(vec2(vW.x - vW.z, vW.y * .8) * 1.1 - w * 1.7) * .30 + gn(vW.xy * 2.3 + vW.z + w * 2.) * .15; float d = length(vW - cameraPosition);
            vec3 v = normalize(vW - cameraPosition); float mu = dot(v, vec3(${(-LEAN[0] * 0).toFixed(1)}, 1., 0.)), ph = .55 + .75 * mu * mu + .5 * max(mu, 0.); gl_FragColor = vec4(vec3(${SUN_LIGHT.toArray().map((x) => x.toFixed(3)).join(",")}) * mix(vec3(1.), vec3(.60, .515, .37), smoothstep(-47., -41., vW.z)) * s * (.1 + 1.5 * a * a * 1.6) * ph * uK * uEV * uD.z * exp(-d * uHaze) * smoothstep(.3, 5.5, d), 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }` })); m.frustumCulled = false; m.renderOrder = 6; m.name = "beam"; this.group.add(m); this.slices.push({ mesh: m, box, n: N });
    } }
  private dust(pc: boolean, S: Shared) {
    const P: number[] = [], Q: number[] = []; let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const e of this.eyes) for (let i = 0, n = Math.round((pc ? 420 : 200) * Math.min(1, e.r / 3)); i < n; i++) { const y = r() * Math.min(9, e.y), a = r() * 6.283, d = Math.sqrt(r()) * e.r * 1.2; P.push(e.x + LEAN[0] * (e.y - y) + Math.cos(a) * d, y, e.z + LEAN[1] * (e.y - y) + Math.sin(a) * d); Q.push(r() * 6.283, 0.5 + r(), 0.35 + r() * r() * 1.4); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aQ", new THREE.Float32BufferAttribute(Q, 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...S, uLit: { value: this.lit.texture }, uAt: { value: this.at }, uPx: this.px } as unknown as Record<string, THREE.IUniform>,
      vertexShader: `attribute vec3 aQ; uniform float uTime, uPx, uEV; uniform sampler2D uLit; uniform vec4 uAt; varying float vA; void main(){ vec3 p = position; float t = uTime * .11 * aQ.y; p += vec3(sin(t + aQ.x) + .3 * sin(t * 3.1 + aQ.x * 2.), .8 * sin(t * .8 + aQ.x * 3.) , cos(t * .9 + aQ.x * 1.7)) * .55; vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vec2 l = (p.xz + vec2(${LEAN[0]}, ${LEAN[1]}) * p.y - uAt.xy) * uAt.zw + .5; vec3 s = textureLod(uLit, l, 0.).rgb; float d = -v.z, z = aQ.z * .0075 * uPx / max(d, .4); vA = uEV * .2 * mix(s.r, s.g, clamp(p.y / 5.5, 0., 1.)) * (.6 + .4 * sin(uTime * 1.3 * aQ.y + aQ.x * 9.)) * min(1., z * z) * smoothstep(.3, .9, d); gl_PointSize = clamp(z, 1.6, 9.); }`,
      fragmentShader: `varying float vA; void main(){ vec2 q = gl_PointCoord - .5; float a = smoothstep(.5, .1, length(q)); gl_FragColor = vec4(vec3(1., .92, .76) * a * vA * .55, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 7; m.name = "dust"; this.group.add(m); }
  readonly px = { value: 600 };
  update(cam: THREE.PerspectiveCamera, h: number) { this.px.value = h / (2 * Math.tan((cam.fov * Math.PI) / 360)); const v = this.v; for (const s of this.slices) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, d0 = 1e9, d1 = -1e9; const b = s.box; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(cam.matrixWorldInverse); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); d0 = Math.min(d0, -v.z); d1 = Math.max(d1, -v.z); }
      d0 = Math.max(d0, 0.25); s.mesh.visible = d1 > d0; if (!s.mesh.visible) continue; const u = (s.mesh.material as THREE.ShaderMaterial).uniforms, T = Math.tan((cam.fov * Math.PI) / 360) * d1, A = T * cam.aspect; (u.uR.value as THREE.Vector4).set(Math.max(x0, -A), Math.min(x1, A), Math.max(y0, -T), Math.min(y1, T)); (u.uD.value as THREE.Vector4).set(d0, d1, ((d1 - d0) / s.n) * DENSE, 0); s.mesh.visible = x0 < A && x1 > -A && y0 < T && y1 > -T; } }
  dispose() { this.map.dispose(); this.lit.dispose(); this.group.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material)?.dispose?.(); }); }
}
const WATER0 = -0.05, DENSE = 0.0135;
void LIGHT_SCALE;
/** A camera that looks along the sun: across the picture is where its light lands on the ground, into it is the height. */
export function lying(at: THREE.Vector4, ys: THREE.Vector2): THREE.Camera {
  const c = new THREE.Camera(), a = at.z * 2, b = at.w * 2; c.projectionMatrix.set(a, a * LEAN[0], 0, -at.x * a, 0, b * LEAN[1], b, -at.y * b, 0, -2 * ys.y, 0, 2 * ys.x * ys.y - 1, 0, 0, 0, 1); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.matrixAutoUpdate = false; return c;
}
