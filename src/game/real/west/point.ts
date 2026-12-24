// The point the ruins stand on: limestone the sea has eaten into ledges, sharp ridges and pits, from under the castillo out into the
// water; and the sand on both sides of it. In the ruins' own metres.
import * as THREE from "three";
import type { Kit, V3 } from "../kit";
import { RU, noise, ss } from "./plan";
import { lump } from "./stone";

/** Pools the tide leaves: x, z, radius, how high their water lies. */
export const POOLS: [number, number, number, number][] = [[9.6, -7.6, 0.95, 0.42], [-3.4, -12.2, 1.1, 0.5], [4.6, -13.4, 0.8, 0.2], [12.3, -1.6, 0.7, 0.2]];
const ridged = (x: number, z: number) => { const a = 1 - Math.abs(noise(x, z) * 2 - 1); return a * a; };
/** How high the rock is there (over the ruins' ground), or far below where there is none. */
export function rock(x: number, z: number): number {
  const w1 = (noise(x * 0.31 + 3, z * 0.31) - 0.5) * 3.4, w2 = (noise(x * 0.9 + 9, z * 0.9) - 0.5) * 1.1, X = x + w1 * 0.6 + w2, Z = z + w1 + w2 * 0.7;
  // (out to the sea it goes down in ledges; to the land it ends at the kerb; to the sides in the sand)
  const sea = ss(-17.4, -9.4, Z), land = ss(5.0, 2.3, z + w2 * 0.35), east = ss(14.6, 9.6, X), west = ss(-15.6, -11.2, X); let h = -1.25 + 2.55 * Math.min(sea, 1) * Math.min(east, west) + 0.12; h = h * land + (1 - land) * (-0.35 + 0.33 * ss(9.7, 8.9, x) * ss(-13.4, -12.6, x)); // (under the kerb it comes up to the lawn)
  const T = 0.5, q = h / T, f = q - Math.floor(q); h = h * 0.25 + 0.75 * T * (Math.floor(q) + ss(0.62, 0.9, f)); // ledges
  // (sharp crests between hollows, as the rain and the spray leave this stone)
  const c1 = ridged(x * 0.52 + 4 + w2 * 0.4, z * 0.52), c2 = ridged(x * 1.25 + w1 * 0.3, z * 1.25 + 8), c3 = ridged(x * 2.3, z * 2.3 + 30), on = ss(-0.7, 0.35, h); h += (c1 * c1 - 0.3) * 0.26 * on + (c2 - 0.35) * 0.2 * on + (c3 - 0.35) * 0.2 * on + (ridged(x * 4.1, z * 4.1) - 0.35) * 0.1 * on; const pit = noise(x * 1.6 + 20, z * 1.6); h -= ss(0.66, 0.8, pit) * 0.42 * ss(0, 0.5, h);
  for (const [a, b, r, y] of POOLS) { const d = Math.hypot(x - a, (z - b) * 1.25) / (r * (0.8 + 0.45 * noise(x * 1.7, z * 1.7 + 3))); h = h + (y + 0.13 * ss(0.95, 1.3, d) - 0.34 * ss(1.0, 0.45, d) - h) * ss(1.9, 1.1, d); }
  // (level under the shrine and the tiers' feet)
  const s = Math.hypot(x + 8.4, z + 8); h += (0.62 - h) * ss(3.1, 2.2, s); h = h + (Math.min(h, 1.15) - h) * ss(8, 6.6, Math.abs(x)) * ss(-9.2, -8, z) * ss(3, 1.8, z); return h;
}
export function* buildPoint(k: Kit): Generator<void> {
  const c = 0.2, x0 = -16.2, x1 = 15.4, z0 = -19.6, z1 = 5.1, nx = Math.round((x1 - x0) / c), nz = Math.round((z1 - z0) / c), H: number[] = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz; H.push(rock(x, z)); } yield;
  const N = 16; for (let bj = 0; bj < nz; bj += N) for (let bi = 0; bi < nx; bi += N) {
    const i1 = Math.min(nx, bi + N), j1 = Math.min(nz, bj + N); let hi = -9; const P: V3[][] = [], cols: number[] = []; for (let j = j1; j >= bj; j--) { const row: V3[] = []; for (let i = bi; i <= i1; i++) { const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz, h = H[j * (nx + 1) + i], g = (a: number, b: number) => H[Math.min(nz, Math.max(0, j + b)) * (nx + 1) + Math.min(nx, Math.max(0, i + a))]; hi = Math.max(hi, h); const e = Math.min(1, Math.max(-1, h * 1.0 - (g(2, 0) + g(-2, 0) + g(0, 2) + g(0, -2)) / 4)), s = (0.62 + 0.3 * ss(-13, -3, z) + e * 0.9) + (noise(x * 1.3, z * 1.3 + 50) - 0.5) * 0.3; row.push([x + (noise(x * 2.3, z * 2.3 + 90) - 0.5) * 0.16, h, z + (noise(x * 2.3 + 60, z * 2.3) - 0.5) * 0.16]); cols.push(s, s * 0.985, s * 0.95); } P.push(row); }
    if (hi < -0.75) continue; k.grid("w-rock", P, { lm: 5, cols, off: [bi * c, bj * c] });
  }
  yield;
  // loose blocks the winter storms have left, and stones standing in the water
  for (const [x, y, z, w, h, d, r] of LOOSE) lump(k, x, y, z, w, h, d, r, Math.round(x * 13 + z * 7) + 2000, { mat: "w-rock", round: 0.55, lm: 6, seg: 20 });
}
/** Loose blocks: x, how high, z, their width, height, depth, turn. */
const LOOSE: [number, number, number, number, number, number, number][] = [[13.4, -0.35, -5.4, 1.9, 1.1, 1.5, 0.6], [14.9, -0.5, -8.3, 1.3, 0.85, 1.1, 1.9], [11.8, -0.45, -13.2, 2.3, 1.25, 1.7, 0.3], [14.2, -0.75, -12.4, 1.0, 0.8, 0.9, 2.4], [7.2, -0.6, -17.6, 2.6, 1.3, 1.9, 1.1], [-1.2, -0.8, -19.2, 2.0, 1.15, 1.6, 0.2], [-7.8, -0.6, -17.2, 2.4, 1.4, 1.8, 2.2], [-13.6, -0.5, -12.0, 2.2, 1.3, 1.6, 0.7], [-16.1, -0.55, -7.2, 1.7, 1.0, 1.4, 1.4], [-15.2, -0.25, -2.0, 1.5, 0.9, 1.2, 0.2], [12.8, -0.1, 2.4, 1.0, 0.6, 0.8, 0.9], [15.6, -0.3, -2.8, 0.9, 0.55, 0.8, 2.0], [16.8, -0.85, -10.6, 1.2, 0.8, 1.0, 0.4]];
/** The beach goes on under the point, as the town has it (town/ground.ts). For the small page only. */
export const SAND: [number, number][] = [[-66.3, 0.03], [-68.5, 0], [-70.6, -0.05], [-72.4, -0.18], [-75, -0.42], [-80, -0.95]];

/** Foam where the sea washes round the rocks, and the pools' still water. */
export function washes(tier: "pc" | "phone", time: { value: number }, sky: THREE.Texture | null): THREE.Group {
  const G = new THREE.Group(), p: number[] = [], a: number[] = [], ix: number[] = [], c = tier === "pc" ? 0.3 : 0.45, x0 = -19.5, x1 = 19.5, z0 = -22, z1 = 2, nx = Math.round((x1 - x0) / c), nz = Math.round((z1 - z0) / c), LV = -0.225; const D: number[] = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz; D.push(LV - rock(x, z)); p.push(x, 0, z); }
  // (how far each point is from the rock's edge in the water: spread outwards from it)
  const F: number[] = D.map((d) => (d <= 0 ? 0 : 9)); for (let q = 0; q < 2; q++) { for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const o = j * (nx + 1) + i; for (const [u, v, l] of [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.41], [1, -1, 1.41]]) { const b = i + u, e = j + v; if (b >= 0 && b <= nx && e >= 0) F[o] = Math.min(F[o], F[e * (nx + 1) + b] + l * c); } } for (let j = nz; j >= 0; j--) for (let i = nx; i >= 0; i--) { const o = j * (nx + 1) + i; for (const [u, v, l] of [[1, 0, 1], [0, 1, 1], [1, 1, 1.41], [-1, 1, 1.41]]) { const b = i + u, e = j + v; if (b >= 0 && b <= nx && e <= nz) F[o] = Math.min(F[o], F[e * (nx + 1) + b] + l * c); } } }
  // (and round the blocks that stand in the water by themselves)
  p.length / 3 && F.forEach((f, i) => { const x = p[i * 3], z = p[i * 3 + 2]; for (const [bx, by, bz, w, , d, t] of LOOSE) { if (by > -0.3) continue; const X = x - bx, Z = z - bz; if (X * X + Z * Z > 12) continue; const u = X * Math.cos(t) - Z * Math.sin(t), v = X * Math.sin(t) + Z * Math.cos(t); f = Math.min(f, Math.max(0.001, (Math.hypot(u / (w * 0.47), v / (d * 0.47)) - 1) * 0.5 * Math.min(w, d))); } F[i] = f; });
  for (const f of F) a.push(f); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * (nx + 1) + i, L = [F[o], F[o + 1], F[o + nx + 1], F[o + nx + 2]]; if (Math.min(...L) > 2.4 || Math.max(...L) <= 0) continue; ix.push(o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aF", new THREE.Float32BufferAttribute(a, 1)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ name: "real-w-foam", transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: time }, vertexShader: `#include <fog_pars_vertex>
    attribute float aF; varying float vF; varying vec3 vW; uniform float uTime; void main(){ vF = aF; vec4 w = modelMatrix * vec4(position, 1.); w.y = -.112 + .045 * sin(w.z * .62 + uTime * .95) + .025 * sin(w.x * .5 - uTime * .7); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition; #include <fog_vertex>
    }`.replace("; #include", ";\n#include"), fragmentShader: `#include <common>
    #include <fog_pars_fragment>
    varying float vF; varying vec3 vW; uniform float uTime; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
    float lace(vec2 p){ vec2 q = p + vec2(n(p * 1.3 + 3.), n(p * 1.3 + 9.)) * .8; return abs(n(q * 2.6 + uTime * .05) - .5) + abs(n(q * 6.1 - uTime * .04) - .5) * .7; }
    void main(){ float up = .5 + .5 * sin(vW.z * .62 + vW.x * .3 - uTime * 1.36 + n(vW.xz * .4) * 3.), f = vF + (n(vW.xz * 1.1 + uTime * .06) - .5) * .7, near = 1. - smoothstep(.12, .3 + .35 * up, f), far = (1. - smoothstep(.3, 1.3 + 1.0 * up, f)) * (.35 + .4 * up), l = lace(vW.xz); float a = max(near * smoothstep(.02, .16, l + near * .13), far * (1. - smoothstep(.05, .17, l))) * step(.001, vF + .3); if (a < .01) discard;
      gl_FragColor = vec4(vec3(1.55, 1.52, 1.44) * (.8 + .3 * n(vW.xz * 9.)), a * .86);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }` }); const f = new THREE.Mesh(g, m); f.renderOrder = 3; f.name = "real-w-foam"; f.position.set(RU.x, 0, RU.z); G.add(f);
  const w = new THREE.MeshStandardMaterial({ color: "#2f4a44", roughness: 0.04, envMap: sky, envMapIntensity: 1, transparent: true, opacity: 0.72, depthWrite: false }); for (const [x, z, r, y] of POOLS) { const o = new THREE.Mesh(new THREE.CircleGeometry(r * 1.02, 22).rotateX(-Math.PI / 2), w); o.position.set(RU.x + x, y + 0.1 - 0.05, RU.z + z); o.renderOrder = 2; o.name = "real-w-pool"; G.add(o); } return G;
}
