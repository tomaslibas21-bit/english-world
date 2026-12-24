// Drops thrown up in the pool: each flies its own arc in the shader, drawn out along its way, bright against the sun.
import * as THREE from "three";
import type { Tier } from "../materials";

export class Drops {
  readonly mesh: THREE.Points; private n: number; private at = 0; private dirty = false; private p: THREE.BufferAttribute; private v: THREE.BufferAttribute; private b: THREE.BufferAttribute; private px = { value: 500 };
  constructor(tier: Tier, private time: { value: number }, floor: number) {
    const n = (this.n = tier === "pc" ? 900 : 360), g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.v = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.b = new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3); for (const a of [this.p, this.v, this.b]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute("position", this.p); g.setAttribute("aV", this.v); g.setAttribute("aB", this.b); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time, uPx: this.px }, vertexShader: `attribute vec3 aV, aB; uniform float uT, uPx; varying float vK; varying vec2 vD;
      void main(){ float s = uT - aB.x; vec3 p = position + aV * s - vec3(0., 4.9 * s * s, 0.); vK = s < 0. || s > aB.y || p.y < ${floor.toFixed(3)} ? 0. : 1.; vec4 e = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * e; vec4 w = viewMatrix * vec4(aV - vec3(0., 9.8 * s, 0.), 0.); float l = length(w.xy); vD = l > .01 ? w.xy / l * min(l * .55, 2.2) : vec2(0.);
        float px = aB.z * uPx / max(.1, -e.z); vK *= min(1., px / 1.1); gl_PointSize = clamp(px * 2. * (1. + length(vD)), 1.5, 90.); if (vK <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`,
      fragmentShader: `varying float vK; varying vec2 vD; void main(){ vec2 c = (gl_PointCoord * 2. - 1.) * vec2(1., -1.); float d = length(vD), k = 1. + d; vec2 u = d > .001 ? vD / d : vec2(1., 0.); vec2 q = vec2(dot(c, u), dot(c, vec2(-u.y, u.x)) * k); float r = length(q); if (r > 1.) discard; float rim = smoothstep(.35, 1., r), hi = smoothstep(.55, .1, length(q - vec2(-.25, .35)));
        gl_FragColor = vec4(mix(vec3(.55, .78, .84), vec3(1.5, 1.6, 1.65), max(rim * .35, hi)), vK * (.30 + .45 * max(rim * .5, hi)) * smoothstep(1., .45, r));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.mesh = new THREE.Points(g, m); this.mesh.name = "real-pool-drops"; this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  /** `n` drops from round `p`: up at `up` m/s, outwards at `out`, `size` m big. */
  burst(p: THREE.Vector3, n: number, up: number, out: number, size = 0.011, box = 0.08) {
    const c = Math.round(this.n > 500 ? n : n * 0.5); for (let i = 0; i < c; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()), z = Math.random(), k = out * (0.25 + 0.9 * r); this.p.setXYZ(this.at, p.x + Math.cos(a) * box * r, p.y, p.z + Math.sin(a) * box * r); this.v.setXYZ(this.at, Math.cos(a) * k, up * (0.35 + 0.8 * Math.random()), Math.sin(a) * k); this.b.setXYZ(this.at, this.time.value - Math.random() * 0.015, 0.5 + 0.8 * Math.random(), size * (0.3 + 1.0 * z * z)); this.at = (this.at + 1) % this.n; } this.dirty = true;
  }
  update(cam: THREE.PerspectiveCamera, h: number) { this.px.value = h / (2 * Math.tan((cam.fov * Math.PI) / 360)); if (this.dirty) { this.p.needsUpdate = this.v.needsUpdate = this.b.needsUpdate = true; this.dirty = false; } }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
