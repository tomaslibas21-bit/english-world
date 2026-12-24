// Flags in the wind, worked out as cloth: a net of points held at the pole, that the wind pushes, the weight pulls and the weave keeps together. Only
// flags one can see are worked out. And the pegs on the washing lines (the washing itself moves in its material: materials.ts SWAY).
import * as THREE from "three";
import { looseMaterial, type Tier } from "../materials";
import { FLAGS } from "../town/parts";
import { PEGS } from "../town/buildings";
import type { Now } from "./part";

/** The wind at a place (m/s): the same gusts that go through leaves and washing. */
export function windAt(t: number, x: number, z: number, out: THREE.Vector3) { const q = x * 0.75 + z * 0.5, g = 0.5 + 0.32 * Math.sin(t * 0.41 - q * 0.06) + 0.18 * Math.sin(t * 0.97 - q * 0.15), v = 1.5 + 4.6 * g; return out.set(v * 0.83 + Math.sin(t * 1.9 + q) * 0.5, Math.sin(t * 2.7 + x) * 0.35, v * 0.55 + Math.cos(t * 1.6 + z) * 0.7); }

const W = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
class Flag {
  readonly mesh: THREE.Mesh; readonly shade: THREE.Mesh; private p: Float32Array; private q: Float32Array; private rest: number[] = []; private pairs: number[] = []; private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute; private idx: number[] = []; private left = 0; private mid: THREE.Vector3; private started = false; private pull: Float32Array;
  constructor(f: (typeof FLAGS)[number], private nu: number, private nv: number, m: THREE.Material) {
    const n = (nu + 1) * (nv + 1), P = (this.p = new Float32Array(n * 3)), tip = new THREE.Vector3(...f.tip), way = new THREE.Vector3(...f.foot).sub(tip).normalize(), uv: number[] = [], id = (i: number, j: number) => j * (nu + 1) + i, out = new THREE.Vector3(0.83, 0, 0.55).addScaledVector(way, -way.x * 0.83 - way.z * 0.55).normalize(); this.pull = new Float32Array(n * 3);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { A.copy(tip).addScaledVector(way, (j / nv) * f.h).addScaledVector(out, (i / nu) * f.w); A.y -= (i / nu) * f.w * 0.3; P.set([A.x, A.y, A.z], id(i, j) * 3); uv.push(i / nu, 1 - j / nv); if (i < nu && j < nv) this.idx.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)); }
    const tie = (a: number, b: number, l: number) => { this.pairs.push(a, b); this.rest.push(l); }, du = f.w / nu, dv = f.h / nv; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { if (i < nu) tie(id(i, j), id(i + 1, j), du); if (j < nv) tie(id(i, j), id(i, j + 1), dv); if (i < nu && j < nv) { tie(id(i, j), id(i + 1, j + 1), Math.hypot(du, dv)); tie(id(i + 1, j), id(i, j + 1), Math.hypot(du, dv)); } if (i < nu - 1) tie(id(i, j), id(i + 2, j), du * 2); }
    this.q = P.slice(); const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute; this.nor = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute; g.setAttribute("position", this.pos); g.setAttribute("normal", this.nor); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(this.idx);
    this.mid = tip.clone().addScaledVector(way, f.h / 2); g.boundingSphere = new THREE.Sphere(this.mid.clone(), f.w + f.h); this.mesh = new THREE.Mesh(g, m); this.mesh.receiveShadow = true; this.mesh.name = "life-flag"; this.shade = new THREE.Mesh(g);
  }
  update(n: Now, seen: THREE.Frustum) {
    const d = n.eye.distanceTo(this.mid), on = d < 95 && seen.intersectsSphere(this.mesh.geometry.boundingSphere!); this.shade.visible = Math.hypot(n.me.x - this.mid.x, n.me.z - this.mid.z) < 24; if (!on && this.started) return; let steps: number; if (!this.started) { this.started = true; steps = 150; } else { this.left = Math.min(this.left + n.dt, 1 / 20); steps = Math.floor(this.left * 60); this.left -= steps / 60; } for (let i = 0; i < steps; i++) this.step(n.t - (steps - i) / 60); if (steps) this.smooth();
  }
  private step(t: number) {
    const { p, q, idx, pull: F, pairs, rest, nu } = this, dt = 1 / 60, w = nu + 1, n = p.length / 3; windAt(t, this.mid.x, this.mid.z, W); F.fill(0);
    // the wind pushes each field across its own plane: that is what makes flags beat
    for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3; A.set(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]); B.set(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]); N.crossVectors(A, B); const l = N.length() || 1, vx = W.x - (p[a] - q[a]) * 60, vy = W.y - (p[a + 1] - q[a + 1]) * 60, vz = W.z - (p[a + 2] - q[a + 2]) * 60, k = ((vx * N.x + vy * N.y + vz * N.z) / l) * 3.1; for (const e of [a, b, c]) { F[e] += (N.x / l) * k + vx * 0.10; F[e + 1] += (N.y / l) * k + vy * 0.10; F[e + 2] += (N.z / l) * k + vz * 0.10; } }
    for (let i = 0; i < n; i++) { if (i % w === 0) continue; const o = i * 3; for (let c = 0; c < 3; c++) { const x = p[o + c]; p[o + c] += (x - q[o + c]) * 0.988 + (F[o + c] * 0.55 - (c === 1 ? 9.8 : 0)) * dt * dt; q[o + c] = x; } }
    for (let s = 0; s < 7; s++) for (let i = 0; i < rest.length; i++) { const a = pairs[i * 2], b = pairs[i * 2 + 1], x = a * 3, y = b * 3, dx = p[y] - p[x], dy = p[y + 1] - p[x + 1], dz = p[y + 2] - p[x + 2], l = Math.hypot(dx, dy, dz) || 1e-6; if (b === a + 2 && l > rest[i] * 0.72) continue; /* (only stops sharp folds) */ const k = (l - rest[i] * (b === a + 2 ? 0.72 : 1)) / l, fa = a % w === 0, fb = b % w === 0; if (fa && fb) continue; const ka = fa ? 0 : fb ? k : k / 2, kb = fb ? 0 : fa ? k : k / 2; p[x] += dx * ka; p[x + 1] += dy * ka; p[x + 2] += dz * ka; p[y] -= dx * kb; p[y + 1] -= dy * kb; p[y + 2] -= dz * kb; }
  }
  private smooth() {
    const p = this.p, m = this.nor.array as Float32Array, idx = this.idx; m.fill(0); for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const e of [a, b, c]) { m[e] += x; m[e + 1] += y; m[e + 2] += z; } }
    for (let i = 0; i < m.length; i += 3) { const l = Math.hypot(m[i], m[i + 1], m[i + 2]) || 1; m[i] /= l; m[i + 1] /= l; m[i + 2] /= l; } this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
}
/** Thin cloth lets the sun through (looseMaterial's edit). */
export const THROUGH = (k: number) => (sh: THREE.WebGLProgramParametersWithUniforms) => { sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>\n#if NUM_DIR_LIGHTS > 0\nreflectedLight.directDiffuse += directLight.color * saturate(-dot(geometryNormal, directLight.direction)) * diffuseColor.rgb * ${k.toFixed(2)} * RECIPROCAL_PI;\n#endif`); };

export function makeCloth(tier: Tier) {
  const group = new THREE.Group(), shade = new THREE.Group(), pc = tier === "pc", mats: THREE.Material[] = [];
  const flags = FLAGS.map((f) => { const n = 96, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const c = new THREE.Color(f.c[Math.floor((i / n) * f.c.length)]).convertLinearToSRGB(), k = i > n - 4 ? 0.82 : 1; d.set([c.r * 255 * k, c.g * 255 * k, c.b * 255 * k, 255], i * 4); } const t = new THREE.DataTexture(d, n, 1); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const m = looseMaterial({ tier }, { map: t, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.75 }, THROUGH(0.6), "flag"); mats.push(m); const o = new Flag(f, pc ? 14 : 9, pc ? 8 : 5, m); group.add(o.mesh); shade.add(o.shade); return o; });
  // the pegs near the eye
  const NEAR = 40, w = new THREE.BoxGeometry(0.013, 0.062, 0.021).translate(0, -0.012, 0), pm = looseMaterial({ tier }, { color: "#c9a06a", roughness: 0.8, envMapIntensity: 0.6 }, undefined, "pegs"), pegs = new THREE.InstancedMesh(w, pm, NEAR); pegs.count = 0; pegs.frustumCulled = false; pegs.name = "life-pegs"; group.add(pegs); mats.push(pm); const m4 = new THREE.Matrix4(), at = new THREE.Vector3(1e6, 0, 0), seen = new THREE.Frustum(), pv = new THREE.Matrix4();
  const place = (e: THREE.Vector3) => { at.copy(e); const L = PEGS.map((p) => ({ p, d: Math.hypot(p[0] - e.x, p[2] - e.z) })).filter((q) => q.d < 14).sort((a, b) => a.d - b.d).slice(0, NEAR); L.forEach(({ p }, i) => pegs.setMatrixAt(i, m4.makeRotationY(p[3]).setPosition(p[0], p[1], p[2]))); pegs.count = L.length; pegs.instanceMatrix.needsUpdate = true; };
  return { group, shade, update(n: Now) { if (Math.hypot(at.x - n.eye.x, at.z - n.eye.z) > 2.5) place(n.eye); if (!n.cam) return; seen.setFromProjectionMatrix(pv.multiplyMatrices(n.cam.projectionMatrix, n.cam.matrixWorldInverse)); for (const f of flags) f.update(n, seen); }, dispose() { for (const f of flags) f.mesh.geometry.dispose(); for (const m of mats) { (m as THREE.MeshStandardMaterial).map?.dispose(); m.dispose(); } w.dispose(); pegs.dispose(); } };
}
