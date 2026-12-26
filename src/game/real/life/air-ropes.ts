// Bulbs on their cables over El Muelle's terraces and the juice trailer: the cables swing in the gusts and the bulbs with them (town/parts.ts `STRINGS`).
import * as THREE from "three";
import { looseMaterial, type Tier } from "../materials";
import { STRINGS } from "../town/parts";
import { HANG } from "../town/papel";
import { together } from "./air-lamps";
import type { Now } from "./part";

export function makeRopes(tier: Tier, time: { value: number }) {
  const group = new THREE.Group(), pc = tier === "pc", gone: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => (gone.push(x), x); group.name = "life-ropes";
  const swing = (sh: THREE.WebGLProgramParametersWithUniforms) => { sh.uniforms.uTime = time; sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${HANG} attribute vec3 iFoot;`).replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += iFoot + hung(iFoot);"); };
  const cableM = keep(looseMaterial({ tier }, { color: "#23211f", roughness: 0.7, envMapIntensity: 0.6 }, (sh) => { sh.uniforms.uTime = time; sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${HANG}`).replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += hung(position);"); }, "cable")), socketM = keep(looseMaterial({ tier }, { color: "#262422", roughness: 0.55, envMapIntensity: 0.6 }, swing, "socket")), glassM = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.22, 0.62) })); glassM.onBeforeCompile = swing; glassM.customProgramCacheKey = () => "bulb";
  // (a glass like a pear, warm in its middle; a socket of dark rubber round its neck)
  const n = pc ? 9 : 5, glass = keep(new THREE.LatheGeometry((pc ? [[0, -0.108], [0.017, -0.103], [0.029, -0.082], [0.03, -0.07], [0.021, -0.05], [0.0135, -0.036]] : [[0, -0.107], [0.029, -0.084], [0.027, -0.062], [0.0135, -0.036]]).map(([a, b]) => new THREE.Vector2(a, b)), n)), socket = keep(together([new THREE.LatheGeometry([[0.016, -0.045], [0.0165, -0.012], [0.009, 0.002], [0.009, 0.012]].map(([a, b]) => new THREE.Vector2(a, b)), n)]));
  // those near each other are one drawing
  const near: (typeof STRINGS)[] = []; for (const s of STRINGS) { const g = near.find((l) => Math.hypot(l[0].a[0] - s.a[0], l[0].a[2] - s.a[2]) < 26); if (g) g.push(s); else near.push([s]); }
  const sets = near.map((L) => {
    const P: number[] = [], N: number[] = [], H: number[] = [], A: number[] = [], X: number[] = [], F: number[] = [], bh: number[] = [], ba: number[] = [], seg = pc ? 14 : 9, sides = pc ? 5 : 3, mid = new THREE.Vector3();
    L.forEach((s, q) => { const l = Math.hypot(s.b[0] - s.a[0], s.b[2] - s.a[2]) || 1, nx = -(s.b[2] - s.a[2]) / l, nz = (s.b[0] - s.a[0]) / l, seed = (q * 0.618 + 0.13) % 1, deep = (t: number) => Math.sin(t * Math.PI) * s.sag, at = (t: number) => [0, 1, 2].map((c) => s.a[c] + (s.b[c] - s.a[c]) * t - (c === 1 ? deep(t) : 0)); mid.add(new THREE.Vector3(...(at(0.5) as [number, number, number])).divideScalar(L.length));
      const o = P.length / 3; for (let i = 0; i <= seg; i++) { const t = i / seg, [x, y, z] = at(t); for (let j = 0; j < sides; j++) { const a = (j / sides) * 6.2832, c = Math.cos(a), u = Math.sin(a); P.push(x + nx * c * 0.0075, y + u * 0.0075, z + nz * c * 0.0075); N.push(nx * c, u, nz * c); H.push(t, deep(t), seed, 0); A.push(nx, nz); if (i < seg) { const k = o + i * sides, j2 = (j + 1) % sides; X.push(k + j, k + sides + j, k + j2, k + j2, k + sides + j, k + sides + j2); } } }
      for (let i = 0; i < s.n; i++) { const t = (i + (s.s > 1 ? 1 : 0.5)) / (s.s > 1 ? s.n + 1 : s.n); F.push(...at(t)); bh.push(t, deep(t), seed, 0.06); ba.push(nx, nz); } });
    const cg = keep(new THREE.BufferGeometry()); cg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); cg.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); cg.setAttribute("aHang", new THREE.Float32BufferAttribute(H, 4)); cg.setAttribute("aAcross", new THREE.Float32BufferAttribute(A, 2)); cg.setIndex(X); cg.computeBoundingSphere(); cg.boundingSphere!.radius += 0.5;
    const many = (g: THREE.BufferGeometry) => { const i = keep(new THREE.InstancedBufferGeometry()); i.setAttribute("position", g.getAttribute("position")); i.setAttribute("normal", g.getAttribute("normal")); i.setIndex(g.index); i.setAttribute("iFoot", new THREE.InstancedBufferAttribute(new Float32Array(F), 3)); i.setAttribute("aHang", new THREE.InstancedBufferAttribute(new Float32Array(bh), 4)); i.setAttribute("aAcross", new THREE.InstancedBufferAttribute(new Float32Array(ba), 2)); i.instanceCount = F.length / 3; i.boundingSphere = cg.boundingSphere!.clone(); return i; };
    const set = new THREE.Group(), fine = new THREE.Mesh(many(socket), socketM); set.add(new THREE.Mesh(cg, cableM), new THREE.Mesh(many(glass), glassM), fine); for (const m of set.children) m.name = "life-ropes"; group.add(set); return { set, fine, mid };
  });
  return { group, update(n: Now) { for (const s of sets) { const d = s.mid.distanceTo(n.eye); s.set.visible = d < 90; s.fine.visible = d < (pc ? 28 : 14); } }, dispose() { for (const g of gone) g.dispose(); } };
}
