// What lies on the sand (footprints, the line of seaweed the tide leaves, shells, sticks) and what passes far out: sails, the ferry to the
// island, fishermen's buoys. Loose things, without a light map; one draw call each.
import * as THREE from "three";
import { BAY, SHORE } from "../../water";
import { still } from "../squeeze";
import { rng, type RGB, type V3 } from "../kit";
import { looseMaterial, type Tier } from "../materials";
import { hazeOf } from "../light";
import { groundY } from "./ground";
import { FLOATS, buoyShape } from "./buoy";
import { seaY } from "./swell";

/** The last few inches on the beach, drawn on the sea's own sheet. The edge runs up
 *  quickly. Where it has just gone back the sand still mirrors the sky. */
export const WASH = `
  // x: thin water where a wave has been, y: foam it leaves behind
  vec2 wash(float level, float bed, float lap, float a, vec4 patches, vec4 bubbles, float lace){
    float bank = lap + (patches.b - .5) * .023;
    float highWater = -.125 + .045 * sin(uTime * .55 + vW.x * .021) + .053 + bank - bed;
    float film = smoothstep(-.044, .017, highWater) * (1. - smoothstep(-70.1, -69., vW.z));
    float retreat = 1. - smoothstep(-.52, .43, .34 * sin(a) - .94 * cos(a));
    float h = level + (bubbles.b - .5) * .008 + (patches.g - .5) * .011;
    float rim = 1. - smoothstep(.001, .012, abs(h - .004));
    float bubblesLeft = (1. - smoothstep(.001, .019, abs(highWater - .009))) * retreat;
    float beach = 1. - smoothstep(.005, .044, abs(h) + .022 * (patches.b - .5));
    float froth = smoothstep(.64, .88, lace + .21 * bubbles.b + .21 * rim + .13 * beach);
    float marks = smoothstep(.61, .85, lace * .55 + bubbles.a * .27 + bubbles.b * .31);
    return vec2(film, max(froth * beach, marks * max(.65 * bubblesLeft, .29 * film * retreat)) * (1. - smoothstep(.015, .07, level)));
  }`;

/** Colours of what passes far out. */
const PAL: Record<"white" | "blue" | "teal" | "deck" | "mast" | "sail" | "rust" | "sand" | "glass", RGB> = { white: [0.86, 0.86, 0.83], blue: [0.05, 0.16, 0.34], teal: [0.03, 0.32, 0.32], deck: [0.55, 0.42, 0.28], mast: [0.6, 0.6, 0.58], sail: [0.9, 0.88, 0.82], rust: [0.44, 0.115, 0.06], sand: [0.82, 0.72, 0.52], glass: [0.05, 0.08, 0.1] };

/** A sheet of four: a footprint, two tangles of seaweed, shells and bits. */
function sheet(S: number): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = S * 2; const g = c.getContext("2d")!, r = rng(61), cell = (i: number, f: () => void) => { g.save(); g.beginPath(); g.rect((i % 2) * S, Math.floor(i / 2) * S, S, S); g.clip(); g.translate((i % 2) * S, Math.floor(i / 2) * S); f(); g.restore(); };
  // (a bare foot, toes up: the hollow darker, a pale rim where the sand was pushed up)
  cell(0, () => { const u = S / 100, P = () => { g.beginPath(); g.ellipse(50 * u, 78 * u, 11.5 * u, 14 * u, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(40 * u, 74 * u); g.bezierCurveTo(38 * u, 56 * u, 33 * u, 48 * u, 34 * u, 37 * u); g.bezierCurveTo(36 * u, 26 * u, 62 * u, 24 * u, 64 * u, 36 * u); g.bezierCurveTo(65 * u, 50 * u, 60 * u, 60 * u, 60 * u, 74 * u); g.fill(); for (const [x, y, q] of [[38, 17, 6.4], [47.5, 13.5, 4.6], [54.5, 15, 4.2], [60.5, 18.5, 3.8], [65, 23.5, 3.4]]) { g.beginPath(); g.ellipse(x * u, y * u, q * u, q * 1.15 * u, 0, 0, 7); g.fill(); } }; g.filter = `blur(${2.6 * u}px)`; g.fillStyle = "rgba(255,236,200,.5)"; g.save(); g.translate(1.6 * u, 2.4 * u); P(); g.restore(); g.filter = `blur(${1.5 * u}px)`; g.fillStyle = "rgba(86,62,38,.62)"; P(); g.filter = "none"; });
  // (sargasso as the tide leaves it: mats of fine brown strands with little bladders, thick and nearly black in the middle, straggling at the edges, drawn out along the water)
  for (const i of [1, 2]) cell(i, () => { g.lineCap = "round"; const lump = Array.from({ length: 9 }, () => [S * (0.2 + r() * 0.6), S * (0.36 + r() * 0.28), S * (0.07 + r() * 0.1)]); g.filter = `blur(${S * 0.018}px)`; g.fillStyle = "rgba(74,52,30,.30)"; for (const [x, y, q] of lump) { g.beginPath(); g.ellipse(x, y, q * 1.3, q * 0.8, r(), 0, 7); g.fill(); } g.filter = "none"; for (let k = 0; k < 900; k++) { const [lx, ly, lq] = lump[k % 9], a = r() * 6.283, d = Math.pow(r(), 0.65) * lq * (k % 11 ? 1.5 : 2.3), x = lx + Math.cos(a) * d * 1.35, y = ly + Math.sin(a) * d * (i === 1 ? 0.8 : 1), b = r() * 6.283, l = S * (0.015 + r() * 0.055), q = Math.pow(r(), 1.5) * (0.45 + 0.55 * (k / 900)); g.strokeStyle = `rgba(${Math.round(62 + q * 62)},${Math.round(48 + q * 48)},${Math.round(30 + q * 28)},${(0.75 + r() * 0.25).toFixed(2)})`; g.lineWidth = S * (0.0025 + r() * 0.0045); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(b + 0.8) * l * 0.6, y + Math.sin(b + 0.8) * l * 0.6, x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); if (k % 5 === 0) { g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x, y, S * (0.003 + r() * 0.004), 0, 7); g.fill(); } } });
  cell(3, () => { for (let k = 0; k < 26; k++) { const x = S * (0.12 + r() * 0.76), y = S * (0.12 + r() * 0.76), q = S * (0.012 + r() * 0.03), a = r() * 6.283; g.save(); g.translate(x, y); g.rotate(a); if (k % 5 === 4) { g.fillStyle = "#8d7355"; g.fillRect(-q * 3, -q * 0.22, q * 6, q * 0.44); } else { g.fillStyle = ["#f3e6d2", "#e6c3ac", "#d9a58c", "#f7f1e6", "#cdb79a"][k % 5]; g.beginPath(); g.moveTo(0, q); for (let j = 0; j <= 8; j++) { const t = Math.PI * (1.12 + (j / 8) * 0.76) + Math.PI * 0; g.lineTo(Math.cos(t) * q * 1.15, Math.sin(t) * q * 1.15 * (j % 2 ? 0.94 : 1.04)); } g.closePath(); g.fill(); g.strokeStyle = "rgba(110,70,50,.45)"; g.lineWidth = q * 0.07; for (let j = 1; j < 8; j++) { const t = Math.PI * (1.12 + (j / 8) * 0.76); g.beginPath(); g.moveTo(0, q * 0.8); g.lineTo(Math.cos(t) * q, Math.sin(t) * q); g.stroke(); } } g.restore(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return still(t);
}
/** Ways people have gone along the water and down to it: points, then left and right foot in turn. */
const TRACKS: [number, number][][] = [[[-72, -67.4], [-71.6, -69.4], [-66, -70.9], [-58, -70.95], [-52, -70.7]], [[-12, -67.2], [-12.4, -69], [-14.5, -70.6], [-15.4, -71]], [[-10, -70.9], [-3, -70.95], [6, -70.7], [13, -70.9]], [[12, -67.3], [11.4, -69], [8.2, -70.4], [4.6, -70.4]], [[36, -67.3], [36.2, -69.2], [38.5, -70.8], [47, -70.9], [57, -70.75]], [[60, -67.3], [60.5, -69], [61.5, -70.6]], [[84, -67.3], [84.4, -69], [86, -70.7], [96, -70.9], [105, -70.8]], [[-96, -67.3], [-95.6, -69], [-93, -70.8], [-83, -70.95], [-76, -70.8]], [[24.5, -68], [27.5, -70.2], [34, -70.8]], [[-19, -68.2], [-17.6, -70.2], [-16.6, -70.8]]];

export function makeShore(tier: Tier, time: { value: number }): THREE.Group {
  const G = new THREE.Group(), pc = tier === "pc", p: number[] = [], n: number[] = [], uv: number[] = [], c: number[] = [], ix: number[] = [], r = rng(515); G.name = "real-shore";
  const put = (cell: number, x: number, z: number, w: number, d: number, a: number, col: RGB, up: number, bend = 0) => { const i = p.length / 3, C = Math.cos(a), S = Math.sin(a), u0 = (cell % 2) / 2, v0 = 1 - Math.floor(cell / 2) / 2, m = bend ? 2 : 1; for (let k = 0; k <= m; k++) for (const e of [-0.5, 0.5]) { const f = k / m, X = e * w, Z = (f - 0.5) * d, px = x + X * C + Z * S, pz = z - X * S + Z * C; p.push(px, groundY(px, pz) + up + (m > 1 && k === 1 ? bend : 0), pz); n.push(0, 1, 0); uv.push(u0 + (e + 0.5) * 0.5 * 0.98 + 0.005, v0 - f * 0.5 * 0.98 - 0.005); c.push(...col); } for (let k = 0; k < m; k++) { const q = i + k * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } };
  const clear = (x: number, z: number) => !(x > -41.5 && x < -18.5) && ![[-85, -70.4, 1.1], [-58.4, -70.4, 1.1], [-1, -70.6, 1.1], [36.5, -70.6, 1.1], [82.5, -70.5, 1.1], [6.1, -70.2, 0.95], [47, -68.9, 0.9]].some(([a, b, q]) => Math.hypot(x - a, z - b) < q); // (not on towels, nor through the sand castle)
  // ---- footprints: grown people's, a child's beside them now and then
  for (const [j, T] of TRACKS.entries()) for (const kid of j % 3 === 0 ? [0, 1] : [0]) { const step = kid ? 0.44 : 0.68, s = kid ? 0.72 : 1; let left = 0, side = 1; for (let i = 1; i < T.length; i++) { const [a, b] = [T[i - 1], T[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (; left < L; left += step * (0.93 + r() * 0.14)) { const o = side * 0.085 * s + (kid ? 0.62 : 0) + Math.sin(left * 0.35 + i) * 0.12, x = a[0] + ux * left - uz * o, z = a[1] + uz * left + ux * o; side = -side; if ((!pc && r() < 0.4) || !clear(x, z)) continue; const yaw = Math.atan2(-ux, -uz) + side * 0.1 + (r() - 0.5) * 0.12, k = 0.8 + r() * 0.3; put(0, x, z, side * 0.29 * s, 0.31 * s, yaw, [k, k, k], 0.006); } left -= L; } }
  // ---- the tide's line: seaweed in a wavering band, thicker here and there, with shells and bits in it
  for (let x = -108; x < 112; x += (pc ? 0.30 : 0.55) * (0.5 + r() * 1.1)) { const thick = Math.max(0, 0.5 + 0.34 * Math.sin(x * 0.19 + Math.sin(x * 0.07) * 3) + 0.24 * Math.sin(x * 0.53 + 1)), z = -70.05 + 0.16 * Math.sin(x * 0.19 + 1.3 * Math.sin(x * 0.043)) - 0.10 * Math.sin(x * 0.83 + 2) + (r() - 0.5) * (0.18 + 0.5 * thick); if (r() > 0.14 + thick * thick * 0.8 || !clear(x, z)) continue; const s = (0.18 + r() * 0.42) * (0.5 + thick * 0.7), k = 0.8 + r() * 0.45; put(r() < 0.5 ? 1 : 2, x, z, s * 2.1, s * 1.15, (r() - 0.5) * 1.4 + (r() < 0.5 ? 0 : Math.PI), [k, k * 0.97, k * 0.92], 0.008 + r() * 0.006, 0.010 + r() * 0.03 * s); }
  for (let i = 0; i < (pc ? 130 : 60); i++) { const x = -108 + r() * 220, z = -69.9 - r(); if (!clear(x, z)) continue; put(3, x, z, 0.5 + r() * 0.35, 0.5 + r() * 0.35, r() * 6.283, [1, 1, 1], 0.007); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, looseMaterial({ tier }, { map: sheet(pc ? 256 : 128), vertexColors: true, roughness: 0.95, envMapIntensity: 0.9, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, /* (in the shade it has its own colour, as the sand round it, not the sky's blue) */ (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "{ float ld = max(dot(diffuseColor.rgb, vec3(.3, .5, .2)), .004), k = dot(outgoingLight, vec3(.3, .5, .2)) / ld; outgoingLight = diffuseColor.rgb * max(k, .5) * vec3(1.03, 1., .95); }\n#include <opaque_fragment>"); }, "shore2")); m.receiveShadow = true; m.renderOrder = 1; m.name = "real-tideline"; G.add(m);
  G.add(offing(tier, time), pelicans(tier, time)); return G;
}
/** Brown pelicans in a line, low over the water along the beach: a few beats, then a long glide on bent wings, one after the other. */
function pelicans(tier: Tier, time: { value: number }): THREE.InstancedMesh {
  const P: number[] = [], C: number[] = [], F: number[] = [], X: number[] = [], B: RGB = [0.10, 0.085, 0.07], D: RGB = [0.035, 0.032, 0.03], H: RGB = [0.62, 0.55, 0.40], K: RGB = [0.34, 0.25, 0.13];
  // (a ring of the body: where along it, how wide, how high, its colour; then the bill; then each wing in three pieces, broad with fingers at its end)
  const n = 8, body: [number, number, number, number, RGB][] = [[-0.62, 0, 0.02, 0.005, D], [-0.5, 0.02, 0.10, 0.03, D], [-0.25, 0.02, 0.15, 0.12, B], [0.05, 0.0, 0.16, 0.15, B], [0.28, 0.03, 0.10, 0.11, B], [0.36, 0.12, 0.055, 0.06, H], [0.42, 0.16, 0.06, 0.065, H], [0.52, 0.14, 0.03, 0.035, H], [0.62, 0.11, 0.022, 0.045, K], [0.92, 0.04, 0.012, 0.014, K]];
  body.forEach(([z, y, w, h, c], j) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; P.push(Math.cos(a) * w, y + Math.sin(a) * h, z); C.push(...c.map((v) => v * (Math.sin(a) < -0.3 ? 0.8 : 1.1))); F.push(0); if (j) { const e = (i + 1) % n, b = j * n; X.push(b - n + i, b - n + e, b + i, b + i, b - n + e, b + e); } } });
  for (const s of [-1, 1]) { const b = P.length / 3, W: [number, number, number, number][] = [[0.08, 0.05, 0.2, -0.16], [0.42, 0.1, 0.27, -0.17], [0.8, 0.07, 0.22, -0.2], [1.12, 0.02, 0.06, -0.24]]; for (const [x, y, z0, z1] of W) for (const [z, c] of [[z0, B], [(z0 + z1) / 2, [0.2, 0.18, 0.15]], [z1, D]] as [number, RGB][]) { P.push(x * s, y, z); C.push(...c); F.push(x); } for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const q = b + j * 3 + i; X.push(q, q + 1, q + 3, q + 3, q + 1, q + 4); } }
  const N = tier === "pc" ? 7 : 5, g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("aWing", new THREE.Float32BufferAttribute(F, 1)); g.setIndex(X); g.setAttribute("aNo", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, (_, i) => i)), 1));
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: time }, vertexShader: `attribute vec3 color; attribute float aWing, aNo; uniform float t; varying vec3 vC; varying float vF; float way(float s){ return -100. - 5. * sin(s * .021) - 2.5 * sin(s * .05 + 1.); }
    void main(){ float T = 460., u = mod(t * 8.6 + 90., T * 2.), far = step(T, u), s = (far > .5 ? T * 2. - u : u) - 230. - (1. - 2. * far) * aNo * 1.75, d = 1. - 2. * far; float k = t * .42 - aNo * .21, beat = smoothstep(.25, .5, sin(k)), a = beat * sin(t * 9.5 - aNo * .9) * .55 + (1. - beat) * .06; vec3 p = position * 1.15;
      float r = aWing * 1.15; p.y += sin(a) * r + r * r * .04; p.x *= mix(1., cos(a), step(.01, aWing)); float z = way(s) - aNo * .55, dz = (way(s + 1.) - way(s)) * d; vec3 f = normalize(vec3(d, 0., dz)), rt = vec3(-f.z, 0., f.x); vec3 c = vec3(s, 1.5 + .7 * sin(s * .03 + 2.) + .12 * sin(t * 1.3 + aNo), z); vec3 w = c + rt * p.x + vec3(0., p.y, 0.) + f * p.z;
      vC = color * (1.5 + .9 * step(.01, aWing)) * (.8 + .5 * clamp(position.y * 4. + .5, 0., 1.)); vec4 q = viewMatrix * vec4(w, 1.); vF = -q.z; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `varying vec3 vC; varying float vF; void main(){ gl_FragColor = vec4(mix(vC, vec3(.56, .688, .76), ${hazeOf("max(vF, 0.)")}), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const o = new THREE.InstancedMesh(g, m, N), I = new THREE.Matrix4(); o.frustumCulled = false; o.name = "real-pelicans"; for (let i = 0; i < N; i++) o.setMatrixAt(i, I); return o;
}
/** Far out: five sails, the ferry on its way to the island and back, a line of buoys. */
function offing(tier: Tier, time: { value: number }): THREE.Group {
  const G = new THREE.Group(), mat = looseMaterial({ tier }, { vertexColors: true, roughness: 0.7, envMapIntensity: 0.8, side: THREE.DoubleSide }, undefined, "offing"), mesh = (T: { p: number[]; c: number[] }) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(T.p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(T.c, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, mat); };
  const make = () => { const T = { p: [] as number[], c: [] as number[] }; return { T, tri: (a: V3, b: V3, q: V3, c: RGB) => { T.p.push(...a, ...b, ...q); for (let i = 0; i < 3; i++) T.c.push(...c); }, quad(a: V3, b: V3, q: V3, d: V3, c: RGB) { this.tri(a, b, q, c); this.tri(a, q, d, c); }, box(x: number, y: number, z: number, w: number, h: number, d: number, c: RGB) { const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2], P = (i: number, j: number, k: number): V3 => [X[i], Y[j], Z[k]], s = (v: number): RGB => [c[0] * v, c[1] * v, c[2] * v]; this.quad(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), c); this.quad(P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), s(0.8)); this.quad(P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), s(0.9)); this.quad(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0), s(0.9)); this.quad(P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0), c); } }; };
  /** a hull whose bow is at +x: rows from the keel to the rail */
  const hull = (K: ReturnType<typeof make>, L: number, B: number, H: number, c: RGB, band: RGB) => { const n = 10, w = (t: number) => (B / 2) * Math.pow(Math.max(0, 1 - Math.pow(t, 3.2)), 0.7) * (0.75 + 0.25 * Math.min(1, t * 5)), at = (t: number, h: number, s: number): V3 => [(t - 0.5) * L + (h > 0.5 ? t * L * 0.03 : 0), h * H * (1 + 0.25 * t * t) - 0.2, s * w(t) * (0.62 + 0.38 * h)]; for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (const [a, b, q] of [[0, 0.72, c], [0.72, 0.84, band], [0.84, 1, c]] as [number, number, RGB][]) K.quad(at(i / n, a, s), at((i + 1) / n, a, s), at((i + 1) / n, b, s), at(i / n, b, s), q); for (let i = 0; i < n; i++) K.quad(at(i / n, 1, 1), at((i + 1) / n, 1, 1), at((i + 1) / n, 1, -1), at(i / n, 1, -1), PAL.deck); K.quad(at(0, 0, -1), at(0, 0, 1), at(0, 1, 1), at(0, 1, -1), c); };
  const move: ((t: number) => void)[] = [];
  // (no two alike: near and far, one that sails away from us, one with red sails, one small and quick)
  for (const [x, z, s, dir, tint, v, a, L1, H1] of [[-46, -188, 1.05, 1, PAL.sail, 1.1, 0.18, 1, 1], [96, -430, 1.2, -1, PAL.sail, 1.4, -0.3, 0.9, 1.12], [128, -176, 0.78, -1, PAL.rust, 0.9, 0.62, 1.1, 0.86], [-128, -540, 1.5, 1, PAL.sand, 1.5, 0.1, 1.05, 0.95], [16, -300, 0.7, 1, PAL.sail, 2.1, -0.85, 1.15, 0.8]] as [number, number, number, number, RGB, number, number, number, number][]) {
    const K = make(); hull(K, 9, 2.7, 1.1, PAL.white, PAL.blue); K.box(-0.4, 0.85, 0, 3.2, 0.5, 1.5, PAL.white); K.box(0.9, 0.9, 0, 0.12, 11 * H1, 0.12, PAL.mast); const S = 7, cv = (u: number, h: number, L: number, H: number, y: number, x0: number, belly: number): V3 => { const l = L * (1 - h); return [x0 + u * l, y + h * H, belly * Math.sin(u * Math.PI) * (1 - h * 0.6) * L * 0.13]; }; for (const [L, H, y, x0, m, b] of [[-4.4 * L1, 9.6 * H1, 1.9, 0.8, 1, 1], [3.6 * L1, 8.4 * H1, 1.3, 1.0, 0.94, 1]]) for (let i = 0; i < S; i++) for (let j = 0; j < 6; j++) { /* (panels sewn together: each its own tone, a darker seam between two, the edge the sun has eaten) */ const w = m * (0.93 + 0.12 * (((i * 5 + Math.round(H)) * 0.618) % 1)) * (j === 5 ? 0.86 : 1), t: RGB = [tint[0] * w, tint[1] * w, tint[2] * w], e: RGB = [t[0] * 0.72, t[1] * 0.7, t[2] * 0.68], h0 = i / S, h1 = (i + 1) / S, hs = h0 + 0.012; for (const [a, d, c] of [[h0, hs, e], [hs, h1, t]] as [number, number, RGB][]) K.quad(cv(j / 6, a, L, H, y, x0, b), cv((j + 1) / 6, a, L, H, y, x0, b), cv((j + 1) / 6, d, L, H, y, x0, b), cv(j / 6, d, L, H, y, x0, b), c); }
    const o = mesh(K.T); o.scale.setScalar(s); o.rotation.y = dir > 0 ? a : Math.PI - a; G.add(o); move.push((t) => { const w = 300, q = ((((x + 150 + dir * v * Math.cos(a) * t) % w) + w) % w) - 150; o.position.set(q, -0.15 + Math.sin(t * 0.7 + x) * 0.12, z - q * dir * Math.tan(a) * 0.5); o.rotation.x = -0.13 + Math.sin(t * 0.5 + x) * 0.03; o.rotation.z = Math.sin(t * 0.8 + x) * 0.02; o.scale.setScalar(s * Math.min(1, Math.max(0.001, (150 - Math.abs(q)) / 14))); });
  }
  { // the ferry: two hulls, a cabin in glass, a white wake
    const K = make(); for (const s of [-1, 1]) { const H = make(); hull(H, 26, 2.6, 2.2, PAL.white, PAL.teal); for (let i = 2; i < H.T.p.length; i += 3) H.T.p[i] += s * 3.1; K.T.p.push(...H.T.p); K.T.c.push(...H.T.c); } K.box(-1.5, 1.8, 0, 21, 0.7, 8.6, PAL.white); K.box(-2, 2.5, 0, 18, 1.5, 8.0, PAL.glass); K.box(-2, 4.0, 0, 18.6, 0.28, 8.5, PAL.white); K.box(3.6, 4.28, 0, 5, 1.4, 5.2, PAL.glass); K.box(3.6, 5.68, 0, 5.6, 0.22, 5.8, PAL.white); K.box(-6.5, 4.28, 0, 9.5, 0.9, 0.1, PAL.white); for (const x of [-10, -7, -4]) K.box(x, 4.28, 3.6, 0.1, 2.1, 0.1, PAL.mast); K.box(-7, 6.4, 0, 9, 0.12, 7.8, PAL.teal); K.box(4.2, 5.9, 0, 0.2, 2.4, 0.2, PAL.mast); const o = mesh(K.T); G.add(o);
    const W = make(); for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const a = -13 - i * 5, b = a - 5, f = (x: number, e: number): V3 => [x, 0.12, s * (2.2 + (-13 - x) * 0.085 + e * (1.2 + (-13 - x) * 0.03))]; const q = 0.9 - i * 0.03; W.quad(f(a, 0), f(b, 0), f(b, 1), f(a, 1), [q, q, q]); } const wk = mesh(W.T); (wk.material as THREE.Material) = new THREE.MeshBasicMaterial({ color: "#dfeaea", transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }); wk.renderOrder = 3; o.add(wk); move.push((t) => { const T = 150, u = (t + 40) % (2 * T), back = u > T, q = (back ? 2 * T - u : u) / T; o.position.set(-230 + q * 460, -0.1 + Math.sin(t * 0.9) * 0.1, -235 - q * 40); o.rotation.y = back ? Math.PI + 0.087 : 0.087; o.scale.setScalar(Math.min(1, Math.max(0.001, Math.min(q, 1 - q) * 14))); }); }
  { // The three edges where the game turns swimmers and boats back (Rides). Same spacing as its orange buoys.
    const at: V3[] = [], nx = Math.round((BAY.x1 - BAY.x0) / 15), nz = Math.max(1, Math.round((SHORE.limit - 14 - BAY.z0) / 15));
    for (let i = 0; i <= nx; i++) at.push([BAY.x0 + (BAY.x1 - BAY.x0) * i / nx, 0, BAY.z0]);
    for (let i = 1; i <= nz; i++) for (const x of [BAY.x0, BAY.x1]) at.push([x, 0, BAY.z0 + (SHORE.limit - 14 - BAY.z0) * i / nz]);
    const o = new THREE.InstancedMesh(buoyShape(tier), looseMaterial({ tier }, { vertexColors: true, roughness: 0.4, envMapIntensity: 0.9 }, undefined, "offing-buoy"), at.length), M = new THREE.Matrix4(), E = new THREE.Euler(); G.add(o); o.name = "real-buoys"; /* (they ride the same waves as the boats, and nod) */ move.push((t) => { at.forEach(([x, , z], i) => { M.makeRotationFromEuler(E.set(0.10 * Math.sin(t * 1.17 + i * 1.9), i * 2.4, 0.09 * Math.sin(t * 1.41 + i * 2.6))).setPosition(x, seaY(x, z, t) + 0.04, z); o.setMatrixAt(i, M); }); o.instanceMatrix.needsUpdate = true; });
  }
  // Move before Three tests the camera, even if the first sail is out of sight.
  const update = G.updateMatrixWorld.bind(G); let last = NaN;
  G.updateMatrixWorld = (force) => {
    if (last !== time.value) { last = time.value; for (const f of move) f(last); }
    update(force);
  };
  G.updateMatrixWorld();
  // (they move by at most 30 cm from where they begin)
  const buoys = G.children[G.children.length - 1] as THREE.InstancedMesh;
  buoys.computeBoundingSphere(); buoys.boundingSphere!.radius += 0.3;
  // (the water round the three nearest: rings, a dark belly, their picture. The sea is drawn after them)
  if (tier === "pc") {
    const eye = new THREE.Vector3(), near: [number, number][] = [], paint = new THREE.Vector4(0.76, 0.095, 0.024, 1);
    buoys.onBeforeRender = (_, __, cam) => {
      eye.setFromMatrixPosition(cam.matrixWorld); near.length = 0; const m = buoys.instanceMatrix.array;
      for (let i = 0; i < buoys.count; i++) near.push([Math.hypot(m[i * 16 + 12] - eye.x, m[i * 16 + 14] - eye.z), i]);
      near.sort((a, b) => a[0] - b[0]); for (const [k, at] of FLOATS.at.entries()) { const [d, i] = near[k]; at.set(m[i * 16 + 12], m[i * 16 + 13], m[i * 16 + 14], d < 80 ? 0.478 : 0); FLOATS.paint[k].copy(paint); }
    };
  }
  G.name = "real-offing"; return G;
}
