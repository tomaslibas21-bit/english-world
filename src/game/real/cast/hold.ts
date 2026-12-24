// What hands do while they rest: one lies round a mug, one lies on the table. Each finger is bent as far as it takes to touch.
import * as THREE from "three";
import { contactMaterial, personMaterial, type PersonLook } from "../person";
import { GRIPS, type Grip, type Hand } from "../hands";

/** A mug of their own: how thick (its radius), how high (m). */
export const MUG = { r: 0.0405, h: 0.092 };
const a = new THREE.Vector3(), b = new THREE.Vector3(), RAD = Math.PI / 180;
const mid = (h: Hand, i: number, out: THREE.Vector3) => { const f = h.fingers[i]; return out.copy(f.b).sub(f.a).applyQuaternion(h.turns[i * 2]).add(f.a).sub(h.wrist); };
/** Round an upright thing `r` thick whose middle is `c` from the wrist (the hand not yet turned): every finger closes until it lies on it, the thumb comes round the other way. */
export function wrap(h: Hand, c: THREE.Vector3, r: number): Grip {
  const g = GRIPS.cup.slice() as number[], off = (p: THREE.Vector3) => { b.copy(p).sub(c); b.addScaledVector(h.thumb, -b.dot(h.thumb)); return b.length(); }, set = () => h.shape(g as unknown as Grip); g[11] = 1;
  for (let i = 1; i < 5; i++) { const k = i * 2 - 2; g[k + 1] = 0; for (g[k] = -24; g[k] < 80; g[k] += 1) { set(); if (off(mid(h, i, a)) < r + 0.0108 - i * 0.0003) break; } for (g[k + 1] = -8; g[k + 1] < 100; g[k + 1] += 1) { set(); if (off(h.tip(i, a)) < r + 0.0076) break; } }
  // (the thumb: along the near side, its tip on the mug, a little lower than the first finger)
  set(); const want = h.tip(1, a).clone().sub(c).dot(h.thumb) + 0.004; let best = 1e9, own = [30, 0, 10]; for (let p = -10; p <= 64; p += 6) for (let q = -36; q <= 44; q += 8) for (let t = -8; t <= 48; t += 8) { g[8] = p; g[9] = q; g[10] = t; set(); const m = off(mid(h, 0, a)), e = Math.max(0, r + 0.0115 - m) * 3 + Math.max(0, m - r - 0.022); h.tip(0, a); const d = Math.abs(off(a) - r - 0.0078), up = b.copy(a).sub(c).dot(h.thumb), x = b.copy(a).sub(c).dot(h.along), y = -b.dot(h.palm), an = Math.atan2(x, y) / RAD, s = d * 4 + e + Math.abs(up - want) * 0.5 + Math.abs(an + 62) * 0.00022 + (Math.abs(p - 26) + Math.abs(q) + Math.abs(t - 14)) * 0.00002; if (s < best) { best = s; own = [p, q, t]; } } [g[8], g[9], g[10]] = own; return g as unknown as Grip;
}
/** Lying on a table `low` under the wrist, turned by `q`: fingers loosely bent (`loose`), their tips on the wood. */
export function lie(h: Hand, q: THREE.Quaternion, low: number, loose: Grip): Grip {
  const g = loose.slice() as number[], y = (i: number) => { h.shape(g as unknown as Grip); return h.tip(i, a).applyQuaternion(q).y + low; };
  for (let i = 1; i < 5; i++) { const k = i * 2 - 2, pad = 0.0102 - i * 0.0004; while (y(i) < pad && g[k] > -26) g[k] -= 1; while (y(i) < pad && g[k + 1] > -10) g[k + 1] -= 1; while (y(i) > pad && g[k + 1] < loose[k + 1] + 34) g[k + 1] += 1; while (y(i) > pad && g[k] < loose[k] + 30) g[k] += 1; }
  for (g[8] = loose[8]; y(0) < 0.010 && g[8] > -30; g[8] -= 2) { /* (up from the wood) */ } for (; y(0) > 0.014 && g[8] < loose[8] + 24; g[8] += 1) { /* (down to it) */ } return g as unknown as Grip;
}
/** The mug itself, handle to +x, coffee in it; it stands with its foot at 0. */
export function mug(L: PersonLook, color: string, band: string): THREE.Mesh {
  const { r, h } = MUG, pc = L.tier === "pc", seg = pc ? 48 : 24, P: [number, number][] = [[0, 0.0035], [r * 0.72, 0.0035], [r * 0.76, 0], [r * 0.82, 0.0006], [r * 0.93, 0.006], [r * 0.985, 0.014], [r, 0.026], [r, h * 0.80], [r * 1.004, h - 0.0030], [r * 1.002, h - 0.0008], [r * 0.985, h], [r * 0.955, h - 0.0009], [r * 0.93, h - 0.0045], [r * 0.915, h * 0.80], [r * 0.90, 0.014], [r * 0.70, 0.0065], [0, 0.006]], g = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(Math.max(x, 1e-5), y)), seg);
  const C = new THREE.CatmullRomCurve3([[r * 0.97, h * 0.80], [r + 0.012, h * 0.83], [r + 0.0265, h * 0.70], [r + 0.0275, h * 0.48], [r + 0.017, h * 0.27], [r * 0.97, h * 0.20]].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal"), t = new THREE.TubeGeometry(C, pc ? 26 : 14, 0.0052, pc ? 12 : 7); { const p = t.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * 1.45); t.computeVertexNormals(); }
  const top = new THREE.CircleGeometry(r * 0.922, seg).rotateX(-Math.PI / 2).translate(0, h * 0.86, 0), all: [THREE.BufferGeometry, number][] = [[g, 0], [t, 0], [top, 1]], pos: number[] = [], nor: number[] = [], kind: number[] = [], idx: number[] = []; for (const [q, k] of all) { const n = pos.length / 3; pos.push(...(q.getAttribute("position").array as Float32Array)); nor.push(...(q.getAttribute("normal").array as Float32Array)); for (let i = 0; i < q.getAttribute("position").count; i++) kind.push(k); idx.push(...Array.from(q.index!.array, (i) => i + n)); }
  const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute("aM", new THREE.Float32BufferAttribute(kind, 1)); G.setIndex(idx); const c = new THREE.Color(band), v = `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
  const m = personMaterial({ ...L, ao: false }, { color: new THREE.Color(color), roughness: 0.24, side: THREE.DoubleSide }, "castmug", { vert: "attribute float aM; varying float vM; varying vec3 vMp;", late: "vM = aM; vMp = position;", frag: "varying float vM; varying vec3 vMp; float gR;", color: `gR = .22; float sp = smoothstep(.70, .78, pn(vMp.xy * 900. + vMp.z * 700.)) * .10; diffuseColor.rgb *= 1. - sp; float rim = smoothstep(${(h * 0.93).toFixed(4)}, ${(h * 0.945).toFixed(4)}, vMp.y + .0008 * sin(atan(vMp.x, vMp.z) * 9.)); float raw = smoothstep(.0085, .0065, vMp.y + .0006 * sin(atan(vMp.x, vMp.z) * 7.)); diffuseColor.rgb = mix(diffuseColor.rgb, ${v}, rim * .9); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .27, .17), raw); gR = mix(gR, .85, raw); if (vM > .5) { float d = length(vMp.xz) / ${(r * 0.92).toFixed(4)}; vec3 milk = vec3(.52, .30, .15), crema = vec3(.24, .105, .035); vec2 h = vec2(vMp.x, -vMp.z) * 62. + vec2(0., .12); float q = dot(h, h) - .62, ht = q * q * q - h.x * h.x * h.y * h.y * h.y; diffuseColor.rgb = mix(crema, milk, smoothstep(.10, -.06, ht)) * (1. - .35 * smoothstep(.93, 1., d)); gR = .32; }`, rough: "roughnessFactor = gR;" }), o = new THREE.Mesh(G, m); o.name = "cast-mug"; o.receiveShadow = true; return o;
}
/** Soft shade where hands, wrists and a mug touch what they lie on: small dark ovals just over the wood. */
export class Touch {
  readonly mesh: THREE.InstancedMesh; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3(); private n = 0;
  constructor(max = 14) { this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), contactMaterial(), max); this.mesh.name = "cast-touch"; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.count = 0; }
  begin() { this.n = 0; }
  /** `x`, `z`: where; `wx`, `wz`: how large; `k`: how dark (0 to 1) */
  put(x: number, y: number, z: number, wx: number, wz: number, yaw: number, k: number) { if (k < 0.02 || this.n >= this.mesh.instanceMatrix.count) return; this.q.setFromAxisAngle(a.set(0, 1, 0), yaw); this.mesh.setMatrixAt(this.n++, this.m.compose(b.set(x, y + 0.0012, z), this.q, this.s.set(wx, Math.max(0.001, k), wz))); }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.visible = this.n > 0; }
}
