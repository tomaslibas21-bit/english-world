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
    const d = n.eye.distanceTo(this.mid), on = d < 130 && seen.intersectsSphere(this.mesh.geometry.boundingSphere!); this.shade.visible = Math.hypot(n.me.x - this.mid.x, n.me.z - this.mid.z) < 24; if (!on && this.started) return; let steps: number; if (!this.started) { this.started = true; steps = 150; } else { this.left = Math.min(this.left + n.dt, 1 / 20); steps = Math.floor(this.left * 60); this.left -= steps / 60; } for (let i = 0; i < steps; i++) this.step(n.t - (steps - i) / 60); if (steps) this.smooth();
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

/** A flag's picture: its stripes, the hem at the pole and at the end, and on the country's flag the coat of arms in a few strokes: an eagle on a cactus, a snake in its
 *  beak, a wreath under it (drawn here, simplified: from the pavement one sees its shape, not its feathers). */
function flagSheet(cols: string[], W: number): THREE.Texture {
  const c = document.createElement("canvas"), H = Math.round(W * 0.64); c.width = W; c.height = H; const x = c.getContext("2d")!, n = cols.length; cols.forEach((q, i) => { x.fillStyle = q; x.fillRect((W * i) / n, 0, W / n + 1, H); }); x.fillStyle = "rgba(0,0,0,.12)"; x.fillRect(0, 0, W * 0.012, H); x.fillRect(W * 0.982, 0, W * 0.018, H); x.fillRect(0, 0, W, H * 0.012); x.fillRect(0, H * 0.988, W, H * 0.012);
  if (cols[0] === "#006341") {
    x.save(); x.translate(W / 2, H * 0.5); x.scale(H * 0.23, H * 0.23); x.lineCap = x.lineJoin = "round"; const B = "#6b4424", b2 = "#8f6238", G = "#3f7d44", g2 = "#2c5f35", Y = "#c9962e", path = (f: string, p: number[]) => { x.fillStyle = f; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) x.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); x.fill(); };
    // the wreath, a branch on each side, tied below
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = 0.18 + i * 0.17, X = s * Math.sin(a) * 1.02, Q = Math.cos(a) * 0.98 + 0.08; x.save(); x.translate(X, Q); x.rotate(s * (-a - 0.9) + (s < 0 ? Math.PI : 0)); x.fillStyle = i % 2 ? G : g2; x.beginPath(); x.ellipse(0, 0, 0.17, 0.062, 0, 0, 7); x.fill(); x.restore(); } x.fillStyle = "#b3262c"; x.fillRect(-0.1, 1.02, 0.2, 0.09);
    // the cactus on its stone
    x.fillStyle = "#8aa7ad"; x.beginPath(); x.ellipse(0, 0.86, 0.42, 0.1, 0, 0, 7); x.fill(); for (const [a, b, r, q, t] of [[0, 0.62, 0.17, 0.2, 0], [-0.27, 0.5, 0.13, 0.17, -0.5], [0.27, 0.5, 0.13, 0.17, 0.5], [-0.46, 0.34, 0.1, 0.13, -0.7], [0.46, 0.34, 0.1, 0.13, 0.7]]) { x.fillStyle = a ? G : g2; x.beginPath(); x.ellipse(a, b, r, q, t, 0, 7); x.fill(); } x.fillStyle = "#b3262c"; for (const [a, b] of [[-0.53, 0.2], [0.53, 0.2], [-0.33, 0.33], [0.33, 0.33]]) { x.beginPath(); x.arc(a, b, 0.045, 0, 7); x.fill(); }
    // the eagle looks to the pole: tail, the far wing, body, the near wing with its long feathers, head, beak, leg
    path(B, [0.1, 0.1, 0.34, 0.3, 0.52, 0.5, 0.3, 0.46, 0.12, 0.4, 0.0, 0.3, 0.1, 0.1]); path(B, [-0.12, -0.12, -0.5, -0.36, -0.92, -0.9, -0.94, -0.3, -0.72, -0.02, -0.44, 0.22, -0.08, 0.16]); for (let i = 0; i < 5; i++) { x.strokeStyle = b2; x.lineWidth = 0.035; x.beginPath(); x.moveTo(-0.2 - i * 0.06, 0.06 - i * 0.03); x.lineTo(-0.5 - i * 0.09, -0.05 - i * 0.18); x.stroke(); }
    path(b2, [-0.24, -0.46, -0.02, -0.52, 0.06, -0.3, 0.2, -0.02, 0.14, 0.22, 0.02, 0.44, -0.14, 0.3, -0.3, 0.06, -0.24, -0.46]); path(B, [0.02, -0.26, 0.42, -0.5, 0.86, -1.0, 0.98, -0.42, 0.78, -0.06, 0.54, 0.24, 0.12, 0.2, 0.0, 0.0, 0.02, -0.26]); for (let i = 0; i < 6; i++) { x.strokeStyle = b2; x.lineWidth = 0.035; x.beginPath(); x.moveTo(0.16 + i * 0.06, 0.08 - i * 0.04); x.lineTo(0.46 + i * 0.08, -0.02 - i * 0.19); x.stroke(); }
    x.fillStyle = b2; x.beginPath(); x.arc(-0.16, -0.52, 0.15, 0, 7); x.fill(); path(Y, [-0.27, -0.6, -0.42, -0.58, -0.44, -0.42, -0.34, -0.47, -0.26, -0.46]); x.strokeStyle = Y; x.lineWidth = 0.06; x.beginPath(); x.moveTo(-0.06, 0.3); x.lineTo(-0.1, 0.5); x.moveTo(0.04, 0.3); x.lineTo(0.06, 0.48); x.stroke(); x.strokeStyle = G; x.lineWidth = 0.055; x.beginPath(); x.moveTo(-0.62, -0.62); x.bezierCurveTo(-0.5, -0.4, -0.4, -0.44, -0.36, -0.3); x.bezierCurveTo(-0.3, -0.08, -0.62, -0.1, -0.56, 0.1); x.stroke(); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function makeCloth(tier: Tier) {
  const group = new THREE.Group(), shade = new THREE.Group(), pc = tier === "pc", mats: THREE.Material[] = [];
  // three more on the hotel's roof, over its front, on poles of their own (they are seen from the beach and from the first flight)
  const roof: typeof FLAGS = [["#1f6f8b", "#f4efe4", "#1f6f8b"], ["#006341", "#f4efe4", "#c8102e"], ["#e0694c", "#f4efe4", "#e0694c"]].map((c, i) => ({ tip: [-91.5 + i * 4.5, 21.2, -18.9], foot: [-91.5 + i * 4.5, 16.6, -18.9], w: 1.7, h: 1.05, c })), pg = new THREE.CylinderGeometry(0.03, 0.045, 4.7, 8).translate(0, 18.95, 0), pb = new THREE.SphereGeometry(0.07, 10, 8).translate(0, 21.34, 0), poleM = looseMaterial({ tier }, { color: "#e9e6de", roughness: 0.35, envMapIntensity: 0.8 }, undefined, "pole"); mats.push(poleM); for (const g of [pg, pb]) { const o = new THREE.InstancedMesh(g, poleM, 3); roof.forEach((f, i) => o.setMatrixAt(i, new THREE.Matrix4().makeTranslation(f.tip[0], 0, f.tip[2]))); o.computeBoundingSphere(); o.name = "life-poles"; group.add(o); }
  const flags = [...FLAGS, ...roof].map((f) => { const t = flagSheet(f.c, pc ? 384 : 256); const m = looseMaterial({ tier }, { map: t, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.75 }, THROUGH(0.6), "flag"); mats.push(m); const o = new Flag(f, pc ? 14 : 9, pc ? 8 : 5, m); group.add(o.mesh); shade.add(o.shade); return o; });
  // the pegs near the eye
  const NEAR = 40, w = new THREE.BoxGeometry(0.013, 0.062, 0.021).translate(0, -0.012, 0), pm = looseMaterial({ tier }, { color: "#c9a06a", roughness: 0.8, envMapIntensity: 0.6 }, undefined, "pegs"), pegs = new THREE.InstancedMesh(w, pm, NEAR); pegs.count = 0; pegs.frustumCulled = false; pegs.name = "life-pegs"; group.add(pegs); mats.push(pm); const m4 = new THREE.Matrix4(), at = new THREE.Vector3(1e6, 0, 0), seen = new THREE.Frustum(), pv = new THREE.Matrix4();
  const place = (e: THREE.Vector3) => { at.copy(e); const L = PEGS.map((p) => ({ p, d: Math.hypot(p[0] - e.x, p[2] - e.z) })).filter((q) => q.d < 14).sort((a, b) => a.d - b.d).slice(0, NEAR); L.forEach(({ p }, i) => pegs.setMatrixAt(i, m4.makeRotationY(p[3]).setPosition(p[0], p[1], p[2]))); pegs.count = L.length; pegs.instanceMatrix.needsUpdate = true; };
  return { group, shade, update(n: Now) { if (Math.hypot(at.x - n.eye.x, at.z - n.eye.z) > 2.5) place(n.eye); if (!n.cam) return; seen.setFromProjectionMatrix(pv.multiplyMatrices(n.cam.projectionMatrix, n.cam.matrixWorldInverse)); for (const f of flags) f.update(n, seen); }, dispose() { pg.dispose(); pb.dispose(); for (const f of flags) f.mesh.geometry.dispose(); for (const m of mats) { (m as THREE.MeshStandardMaterial).map?.dispose(); m.dispose(); } w.dispose(); pegs.dispose(); } };
}
