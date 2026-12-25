// The grotto's still water: it mirrors the roof (the hall drawn once more, upside down), trembles a little, and rings run
// out where a drop falls from the roof or somebody wades. What is seen in it, and its colour, the rock does (rock.ts).
import * as THREE from "three";
import type { Tier } from "../materials";
import { NOISE3, OUT_GLSL, SUN_DIR, WATER, lightGlsl, type Shared } from "./shade";

export interface PoolAt { x: number; z: number; rx: number; rz: number; calm?: number }
export class Water {
  readonly group = new THREE.Group(); private rt: THREE.WebGLRenderTarget; private cam = new THREE.PerspectiveCamera(); private M = { value: new THREE.Matrix4() }; private frustum = new THREE.Frustum(); private pools: { ball: THREE.Sphere }[] = [];
  constructor(private tier: Tier, private S: Shared, pools: PoolAt[], box: { x0: number; x1: number; z0: number; z1: number }, room: Record<string, THREE.IUniform>) {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: tier === "pc" ? 2 : 0 }); this.rt.texture.generateMipmaps = true; this.rt.texture.minFilter = THREE.LinearMipmapLinearFilter;
    // (one sheet under the whole cell: wherever the floor dips below it there is water, the pools as well as the puddles)
    for (const p of pools) this.pools.push({ ball: new THREE.Sphere(new THREE.Vector3(p.x, WATER, p.z), Math.max(p.rx, p.rz) * 1.1) }); const { x0, x1, z0, z1 } = box, pos = [x0, WATER, z1, x1, WATER, z1, x1, WATER, z0, x0, WATER, z0], idx = [0, 1, 2, 0, 2, 3];
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const pc = tier === "pc";
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...S, ...room, uMirror: { value: this.rt.texture }, uM: this.M } as unknown as Record<string, THREE.IUniform>,
      vertexShader: "varying vec3 vW; uniform mat4 uM; varying vec4 vS; void main(){ vW = position; vS = uM * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec3 vW; varying vec4 vS; uniform sampler2D uMirror; uniform float uEV; ${NOISE3} ${lightGlsl(pc ? 8 : 4)}
        vec2 ring(vec2 d, float t, float life, float sp){ float r = length(d), f = r - t * sp, a = exp(-f * f * 60.) * exp(-t * 2.2 / life) * smoothstep(0., .06, t) * smoothstep(-3.2,-.2,-r); return d / max(r, .02) * cos(f * 34.) * a; }
        void main(){ vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; vec2 p = vW.xz; vec2 n = vec2(0.); float t = uTime;
          n += vec2(cos(p.x * 1.9 + p.y * .8 + t * .9), cos(p.y * 2.2 - p.x * .6 - t * .8)) * .006 + vec2(cos(p.x * 5.1 - p.y * 3.3 + t * 1.7), cos(p.y * 4.7 + p.x * 2.9 - t * 1.5)) * .004; n += (vec2(gn(p * 6. + t * .35), gn(p * 6. + 9. - t * .3)) - .5) * .018;
          // (drops: every few metres one falls now and then)
          for (int i = 0; i < 2; i++) { vec2 q = p / 2.7 + float(i) * 7.37, c0 = floor(q); float h = gh1(c0 + float(i) * 3.1), per = 3.4 + h * 5., c = t / per + h * 9., id = floor(c); vec2 o = .3 + .4 * vec2(gh1(c0 + id * 1.7), gh1(c0 - id * 2.3)); n += ring((q - c0 - o) * 2.7, fract(c) * per, 1.3, .5) * .12 * smoothstep(-.5,-.3,-abs(q.x-c0.x-.5)) * smoothstep(-.5, -.3, -abs(q.y - c0.y - .5)); }
          for (int i = 0; i < 2; i++) { vec4 f = uFeet[i]; if (f.y < .05 && f.y > -1.) { vec2 d = p - f.xz; n += (ring(d, fract(t * .9 + float(i) * .5) * 1.4, 1.1, .8) + ring(d, fract(t * .9 + .5) * 1.4, 1.1, .8)) * .10; } }
          float under = step(cameraPosition.y, ${WATER.toFixed(3)}); vec3 N = normalize(vec3(-n.x, 1., -n.y)); float nv = clamp(dot(N, V), 0., 1.), F = .02 + .98 * pow(1. - nv, 5.); F = mix(F, 1., 0.) ;
          vec3 r = texture2D(uMirror, vS.xy / vS.w + n * vec2(1., 1.6) * clamp(3. / dist, .12, 1.) * .9).rgb; vec3 c = r * F; float s = 0.;
          vec3 H = normalize(V + SUND); s = pow(max(dot(N, H), 0.), 900.) * 60.; if (uSunOn > .5) { float sh = sunAt(vW); c += SUNL * uEV * sh * (s * .04 + .010); }
          float fog = 1. - exp(-dist * uHaze); gl_FragColor = vec4(c * (1. - fog), F * (1. - fog)); if (under > .5) gl_FragColor = vec4(0.);
          ${OUT_GLSL} }` })); m.renderOrder = 3; m.name = "water"; m.frustumCulled = false; this.group.add(m);
  }
  /** Draws what the water mirrors (nothing if none of it is in sight). `hide`: small things left out of it. */
  mirror(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, w: number, h: number, hide: THREE.Object3D[]) {
    this.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const see = cam.position.y > WATER; void this.pools; this.group.visible = see; if (!see) { this.S.uMirrorOn.value = 0; return; }
    const k = this.tier === "pc" ? 0.6 : 0.42, W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k)); if (this.rt.width !== W || this.rt.height !== H) this.rt.setSize(W, H);
    const c = this.cam, d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); cam.getWorldDirection(d); c.position.set(cam.position.x, 2 * WATER - cam.position.y, cam.position.z); c.up.set(-up.x, up.y, -up.z); d.y = -d.y; c.up.set(up.x, -up.y, up.z).negate(); c.lookAt(c.position.clone().add(d)); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.updateMatrixWorld(true);
    this.M.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const was = hide.map((o) => o.visible); hide.forEach((o) => (o.visible = false)); this.group.visible = false; const t = r.getRenderTarget(), tone = r.toneMapping; r.toneMapping = THREE.NoToneMapping; this.S.uMirrorOn.value = 0; this.S.uMirror.value = null; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(t); r.toneMapping = tone; hide.forEach((o, i) => (o.visible = was[i])); this.group.visible = true; this.S.uMirror.value = this.rt.texture; this.S.uMirrorM.value.copy(this.M.value); this.S.uMirrorOn.value = 1;
  }
  dispose() { this.rt.dispose(); this.group.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material)?.dispose?.(); }); }
}
void SUN_DIR;
