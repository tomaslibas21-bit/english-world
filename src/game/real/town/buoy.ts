// The floats that mark how far one swims: a hollow moulded body with its seam, paled by the sun above, green where the water reaches, with an eye for the rope on its head.
import * as THREE from "three";
import type { Tier } from "../materials";

type RGB = [number, number, number];
/** How wide it is at which height, from the keel to the neck (the water stands at about 0). */
const LINE: [number, number][] = [[0.02, -0.70], [0.17, -0.665], [0.30, -0.55], [0.405, -0.37], [0.46, -0.17], [0.478, 0.0], [0.475, 0.13], [0.468, 0.18], [0.488, 0.195], [0.488, 0.235], [0.465, 0.25], [0.448, 0.33], [0.40, 0.455], [0.33, 0.565], [0.245, 0.645], [0.172, 0.695], [0.138, 0.735], [0.13, 0.775], [0.145, 0.79], [0.145, 0.83], [0.12, 0.848], [0.004, 0.852]];
const FEW = [0, 2, 4, 6, 11, 13, 15, 21];
const ss = (a: number, b: number, v: number) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); }, mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** `body`: its paint (as light). */
export function buoyShape(tier: Tier, body: RGB = [0.76, 0.095, 0.024]): THREE.BufferGeometry {
  const pc = tier === "pc", N = pc ? 32 : 8, L = pc ? LINE : FEW.map((i) => LINE[i]), P: number[] = [], C: number[] = [], I: number[] = [], DARK: RGB = [0.018, 0.026, 0.045];
  const wave = (a: number, k: number) => 0.5 + 0.5 * Math.sin(a * 3 + k) * Math.sin(a * 7 + k * 2.3);
  for (const [j, [r, y]] of L.entries()) for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2; P.push(Math.cos(a) * r, y, Math.sin(a) * r);
    // (the sun on its shoulders, what the gulls left, a pale line of salt, then the green beard)
    let c = mix(body, [0.80, 0.27, 0.13], 0.55 * ss(0.25, 0.7, y)); c = mix(c, [0.68, 0.64, 0.58], 0.5 * ss(0.62, 0.95, wave(a, 1.7)) * ss(0.3, 0.6, y)); const w = 0.05 + 0.05 * wave(a, 4.1); c = mix(c, [0.66, 0.40, 0.29], 0.45 * ss(w + 0.12, w + 0.03, y)); c = mix(c, [0.05, 0.062, 0.022], ss(w + 0.02, w - 0.05, y));
    if (y > 0.71) c = DARK; C.push(...c); if (i && j) { const q = j * (N + 1) + i; I.push(q, q - N - 1, q - 1, q - 1, q - N - 1, q - N - 2); }
  }
  // the eye: a ring that stands on the head
  const M = 18, K = 8, o = P.length / 3; if (pc) for (let j = 0; j <= M; j++) for (let i = 0; i <= K; i++) { const a = (j / M) * Math.PI * 2, b = (i / K) * Math.PI * 2, r = 0.074 + 0.025 * Math.cos(b); P.push(Math.cos(a) * r, 0.922 + Math.sin(a) * r, 0.025 * Math.sin(b)); C.push(...DARK); if (i && j) { const q = o + j * (K + 1) + i; I.push(q, q - 1, q - K - 1, q - 1, q - K - 2, q - K - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  // (first and last column of the body are the same line)
  const n = g.getAttribute("normal"), v = new THREE.Vector3(), e = new THREE.Vector3(); for (let j = 0; j < L.length; j++) { const p = j * (N + 1), q = p + N; v.fromBufferAttribute(n, p).add(e.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, v.x, v.y, v.z); n.setXYZ(q, v.x, v.y, v.z); }
  return g;
}
/** The floats nearest to the eye, for the water round them (computers): where each is and how wide at the water's line (0: none), and its paint. Whoever moves them says so (town/shore.ts). */
export const FLOATS = { at: [0, 1, 2].map(() => new THREE.Vector4()), paint: [0, 1, 2].map(() => new THREE.Vector4()) };
