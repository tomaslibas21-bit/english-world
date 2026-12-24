// What wheels leave behind: rubber on asphalt and paving in a slide or under hard braking, ruts in the sand, bent grass and
// earth on the lawns, wet tracks after the sea. One ribbon of quads for all of them (the oldest are written over), laid on
// this town's ground and multiplied into the picture, so shade and light stay as they are under it.
import * as THREE from "three";
import { ground } from "./stance";

/** 0 rubber, 1 sand, 2 grass, 3 wet */
export type Kind = 0 | 1 | 2 | 3;
const LIFE = [38, 30, 26, 14];
interface End { x: number; z: number; nx: number; nz: number; s: number; k: number; kind: Kind; q: number }
export class Traces {
  readonly mesh: THREE.Mesh; private pos: Float32Array; private a: Float32Array; private b: Float32Array; private next = 0; private last = new Map<string, End>(); private lo = 1e9; private hi = -1; private m: THREE.ShaderMaterial; private n: number; private used = 0;
  constructor(pc: boolean, readonly time: { value: number }) {
    const n = (this.n = pc ? 1400 : 700), g = new THREE.BufferGeometry(), ix = new Uint16Array(n * 6); this.pos = new Float32Array(n * 12); this.a = new Float32Array(n * 16); this.b = new Float32Array(n * 8); for (let i = 0; i < n; i++) ix.set([0, 2, 1, 1, 2, 3].map((k) => k + i * 4), i * 6);
    // a: across (-1 to 1), along (m), how strong, kind; b: born at, a number of its own
    const put = (nm: string, d: Float32Array, k: number) => g.setAttribute(nm, new THREE.BufferAttribute(d, k).setUsage(THREE.DynamicDrawUsage)); put("position", this.pos, 3); put("aA", this.a, 4); put("aB", this.b, 2); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, 0); this.b.fill(-1e6);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, side: THREE.DoubleSide, uniforms: { uT: time, uLinear: { value: 1 } },
      vertexShader: "attribute vec4 aA; attribute vec2 aB; varying vec4 vA; varying vec2 vB; varying vec3 vW; void main(){ vA = aA; vB = aB; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec4 vA; varying vec2 vB; varying vec3 vW; uniform float uT, uLinear; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
        void main(){ float u = vA.x, k = vA.w, age = uT - vB.x, fine = n(vW.xz * 34.), mid = n(vW.xz * 7.), far = distance(vW, cameraPosition); vec3 c = vec3(1.); float life = k < .5 ? ${LIFE[0]}. : k < 1.5 ? ${LIFE[1]}. : k < 2.5 ? ${LIFE[2]}. : ${LIFE[3]}., s = clamp(vA.z, 0., 1.) * (1. - smoothstep(life * .6, life, age));
          if (k < .5) { float rib = .82 + .18 * smoothstep(.2, .6, abs(fract(u * 2.5) - .5) * 2.), e = smoothstep(1., .72, abs(u)); float a = s * e * rib * (.55 + .45 * smoothstep(.25, .7, fine * .55 + mid * .6)); c = mix(vec3(1.), vec3(.30, .29, .29), a * .9); }
          else if (k < 1.5) { float w = u + (n(vec2(vA.y * 3., 1.)) - .5) * .25, tread = .9 + .1 * step(.5, fract(vA.y * 5.5 + abs(w) * .9)), pit = smoothstep(.78, .5, abs(w)), rim = smoothstep(.62, .84, abs(w)) * smoothstep(1., .86, abs(w)); c = mix(vec3(1.), vec3(.66, .63, .60) * tread, pit * s) * (1. + rim * s * .26 * (.6 + .8 * fine)); }
          else if (k < 2.5) { float e = smoothstep(1., .55, abs(u)) * (.45 + .75 * mid); vec3 g = mix(vec3(.74, .80, .62), vec3(.72, .55, .42), smoothstep(.55, .8, mid * .7 + s * .35)); c = mix(vec3(1.), g * (.86 + .3 * fine), e * s); }
          else { float e = smoothstep(1., .6, abs(u)) * smoothstep(.2, .5, mid + s * .5); c = mix(vec3(1.), vec3(.52, .51, .50), e * s * .85); }
          c = mix(c, vec3(1.), smoothstep(55., 90., far)); gl_FragColor = vec4(mix(pow(c, vec3(.4545)), c, uLinear), 1.); }` });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.name = "real-traces"; this.mesh.visible = false;
  }
  /** `linear`: the picture is still light, not yet a finished one (the computer's film) */
  set linear(on: boolean) { this.m.uniforms.uLinear.value = on ? 1 : 0; }
  /** the wheel `who` is at (x, z) and leaves a mark `w` wide and `k` strong (0: lifted) */
  mark(who: string, x: number, z: number, w: number, k: number, kind: Kind) {
    const l = this.last.get(who); if (k <= 0.03) { if (l) this.last.delete(who); return; } if (!l || Math.hypot(x - l.x, z - l.z) > 2.5 || l.kind !== kind) { this.last.set(who, { x, z, nx: 0, nz: 0, s: 0, k: l && l.kind !== kind ? k : 0, kind, q: -1 }); return; }
    const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz); if (d < 0.22) return; const nx = (-dz / d) * w * 0.5, nz = (dx / d) * w * 0.5, q = this.next, P = this.pos, o = q * 12, s1 = l.s + d; if (!l.nx && !l.nz) { l.nx = nx; l.nz = nz; } if (l.nx * nx + l.nz * nz < 0) { this.last.delete(who); return; }
    [[l.x - l.nx, l.z - l.nz], [l.x + l.nx, l.z + l.nz], [x - nx, z - nz], [x + nx, z + nz]].forEach(([px, pz], j) => { P[o + j * 3] = px; P[o + j * 3 + 1] = ground(px, pz) + 0.011; P[o + j * 3 + 2] = pz; const a = q * 16 + j * 4; this.a[a] = j % 2 ? 1 : -1; this.a[a + 1] = j < 2 ? l.s : s1; this.a[a + 2] = j < 2 ? l.k : k; this.a[a + 3] = kind; this.b[q * 8 + j * 2] = this.time.value; this.b[q * 8 + j * 2 + 1] = q; });
    // (the piece before it ends where this one begins, or bends would show gaps)
    if (l.q >= 0) for (const j of [2, 3]) { const p = l.q * 12 + j * 3, m = o + (j - 2) * 3; P[p] = P[m] = (P[p] + P[m]) / 2; P[p + 2] = P[m + 2] = (P[p + 2] + P[m + 2]) / 2; }
    this.last.set(who, { x, z, nx, nz, s: s1, k, kind, q }); this.lo = Math.min(this.lo, q, l.q < 0 ? q : l.q); this.hi = Math.max(this.hi, q, l.q); this.next = (q + 1) % this.n; this.used = Math.min(this.n, Math.max(this.used, q + 1)); this.mesh.visible = true;
  }
  lift() { this.last.clear(); }
  update() { if (this.hi < 0) return; const g = this.mesh.geometry; for (const [nm, k] of [["position", 12], ["aA", 16], ["aB", 8]] as const) { const a = g.getAttribute(nm) as THREE.BufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(this.lo * k, (this.hi - this.lo + 1) * k); a.needsUpdate = true; } g.setDrawRange(0, this.used * 6); this.lo = 1e9; this.hi = -1; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.m.dispose(); }
}
