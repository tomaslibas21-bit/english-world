// The trio that plays under the kiosk's roof: their tune (an own one) and its clock, their instruments, and where their
// hands go, so that what is heard (street-life.ts) and what is seen (folk.ts) are the same music.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { looseMaterial, type Tier } from "./materials";

export type Plays = "marimba" | "guitar" | "bass";
/** Eighths, eight to a bar; 0 rests. Chords change every two bars. */
export const TUNE = [67, 0, 72, 0, 76, 0, 74, 72, 76, 0, 0, 72, 67, 0, 0, 0, 77, 0, 76, 74, 71, 0, 74, 0, 77, 0, 0, 74, 71, 0, 67, 0, 67, 0, 71, 0, 74, 0, 77, 76, 74, 0, 0, 71, 67, 0, 0, 0, 72, 0, 76, 0, 79, 0, 76, 72, 76, 0, 74, 0, 72, 0, 0, 0, 81, 0, 81, 79, 77, 0, 81, 0, 84, 0, 0, 81, 77, 0, 0, 0, 79, 0, 79, 77, 76, 0, 79, 0, 84, 0, 0, 79, 76, 0, 0, 0, 77, 0, 76, 0, 74, 0, 71, 0, 74, 0, 77, 0, 71, 0, 74, 0, 72, 0, 67, 0, 76, 0, 72, 0, 72, 0, 0, 0, 0, 0, 0, 0];
export const CHORDS = [[48, 64, 67, 72], [43, 62, 65, 71], [43, 62, 65, 71], [48, 64, 67, 72], [41, 65, 69, 72], [48, 64, 67, 72], [43, 62, 65, 71], [48, 64, 67, 72]], EIGHTH = 0.272;
const WHITE = [0, 2, 4, 5, 7, 9, 11];
/** the note two steps below, for the second mallet */
export const third = (m: number) => { let k = m, n = 0; while (n < 2) { k--; if (WHITE.includes(((k % 12) + 12) % 12)) n++; } return k; };
/** How many eighths a note stands alone. */
export const rest = (i: number) => { let r = 1; while (r < 6 && !TUNE[(i + r) % TUNE.length]) r++; return r; };
/** Long notes are rolled: so many strokes to an eighth. */
export const ROLL = 2.6;
/** Where in the tune they are, in eighths; `heard` while the sound sets it. */
export const BAND = { at: 0, heard: false };

type V = [number, number, number];
const bar = (m: number) => { const o = Math.floor(m / 12), k = ((m % 12) + 12) % 12; let i = 0; while (i < 6 && WHITE[i + 1] <= k) i++; return o * 7 + i - 28; }, barX = (b: number) => 0.97 - b * 0.0672, BAR_Y = 0.93, BAR_Z = 0.56, ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Where a hand goes (its wrist, in the player's own room), which way its fingers point and which way the palm looks. `sd`: 1 the left hand, -1 the right. */
export function hand(p: Plays, sd: 1 | -1, to: THREE.Vector3, F: THREE.Vector3, N: THREE.Vector3) {
  const n = TUNE.length, at = BAND.at + 1e-4, i = Math.floor(at);
  if (p === "marimba") {
    let a = i; while (!TUNE[((a % n) + n) % n]) a--; let b = i + 1; while (!TUNE[b % n]) b++; const long = b - a > 2, since = (at - a) * EIGHTH, next = (b - at) * EIGHTH, pitch = (k: number) => { const m = TUNE[((k % n) + n) % n]; return barX(bar(sd < 0 ? m : third(m))) + sd * 0.012; }, x = pitch(a) + (pitch(b) - pitch(a)) * ss(0.2, 0.92, (at - a) / (b - a)); let up: number;
    if (long && at - a < Math.min(6, b - a) * 0.92) { const c = ((at - a) * ROLL) % 2, own = sd > 0 ? c : (c + 1) % 2, d = Math.min(own, 2 - own); up = 0.058 * Math.min(1, d * 1.15); } else up = 0.13 * Math.min(1, since / 0.11) * Math.min(1, next / 0.09); const u = up / 0.13; to.set(x * 0.93 + sd * 0.03, BAR_Y + 0.105 + up * 0.62, BAR_Z - 0.32 + (sd > 0 ? 0.02 : -0.02)); F.set(-sd * 0.05 + x * 0.07, -0.30 + 0.34 * u, 0.95); N.set(0, -1, 0.1);
  } else if (p === "guitar") {
    if (sd < 0) { const b = ((i % 8) + 8) % 8, hit = b === 2 || b === 6 || b === 7, f = at - i, dn = hit ? (b === 7 ? 1 - ss(0, 0.5, f) : ss(0, 0.35, f)) : b === 3 ? 1 - ss(0.1, 0.9, f) : b === 0 ? 0 : 0; to.set(-0.155 + 0.02 * dn, 1.235 - 0.085 * dn, 0.265); F.set(0.72, -0.62 - 0.25 * dn, 0.12); N.set(0.1, 0.0, -1); }
    else { const c = Math.floor(at / 16) % 8, s = [0, 0.10, 0.10, 0, 0.05, 0, 0.10, 0][c]; to.set(0.47 - s, 1.145 - s * 0.32, 0.235); F.set(-0.16, 0.93, 0.18); N.set(0.1, 0.05, -1); }
  } else if (sd < 0) { const b = ((i % 4) + 4) % 4, f = at - i, dn = b === 0 ? 1 - ss(0, 0.8, f) : b === 3 ? ss(0.4, 1, f) : 0; to.set(-0.005 - 0.035 * dn, 1.09, 0.41); F.set(0.86, -0.42, 0.06); N.set(0.15, 0.05, -1); }
  else { const c = Math.floor(at / 16) % 8, s = [0, 0.13, 0.13, 0, 0.2, 0, 0.13, 0][c]; to.set(0.325, 1.43 - s, 0.235 + s * 0.12); F.set(-0.62, 0.30, 0.62); N.set(-0.55, 0.05, -0.82); }
}

/** The hand's turn for those two directions (in rest the fingers hang down and the palms look at the legs). */
export function handTurn(sd: 1 | -1, F: THREE.Vector3, N: THREE.Vector3, out: THREE.Quaternion) { const y = F.clone().normalize().negate(), x = N.clone().multiplyScalar(-sd); x.addScaledVector(y, -x.dot(y)).normalize(); return out.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); }

const painted = (g: THREE.BufferGeometry, c: string, at?: THREE.Matrix4) => { const q = g.index ? g.toNonIndexed() : g, k = new THREE.Color(c), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); q.deleteAttribute("uv"); if (at) q.applyMatrix4(at); return q; };
const T = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: V = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...s));
const box = (w: number, h: number, d: number, c: string, m: THREE.Matrix4) => painted(new THREE.BoxGeometry(w, h, d), c, m);
/** a flat body with a waist, like a guitar's: half widths up its length */
const waisted = (w: [number, number][], len: number, deep: number, c: string, side: string) => { const P = w.map(([t, x]) => new THREE.Vector2(x, t * len)), curve = new THREE.SplineCurve([...P, ...P.slice(1, -1).reverse().map((v) => new THREE.Vector2(-v.x, v.y))].concat([P[0]])).getPoints(56); const g = new THREE.ExtrudeGeometry(new THREE.Shape(curve), { depth: deep, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 1 }), q = painted(g, side), N = q.attributes.normal, C = q.attributes.color, k = new THREE.Color(c); q.computeVertexNormals(); for (let i = 0; i < N.count; i++) if (Math.abs(q.attributes.normal.getZ(i)) > 0.8) C.setXYZ(i, k.r, k.g, k.b); return q; };

const made = new Map<string, THREE.BufferGeometry>(); let mat: THREE.Material | null = null;
/** The instrument in the player's own room (the player looks to +z). */
export function instrument(p: Plays, tier: Tier): THREE.Mesh {
  let g = made.get(p); if (!g) {
    const L: THREE.BufferGeometry[] = [], W = "#8a4b25", D = "#4b2413", H = "#c98d4a";
    if (p === "marimba") {
      for (let b = 0; b <= 28; b++) { const x = barX(b), l = 0.50 - b * 0.0092; L.push(box(0.058, 0.022, l, b % 7 === 0 ? "#7d3a1f" : "#93492a", T(x, BAR_Y, BAR_Z))); const r = 0.50 - b * 0.0118; L.push(box(0.052, r, 0.075, b % 2 ? "#a8693a" : "#9a5c31", T(x, BAR_Y - 0.045 - r / 2, BAR_Z)), box(0.03, 0.03, 0.03, D, T(x, BAR_Y - 0.06 - r, BAR_Z))); }
      for (const s of [1, -1]) { const w0 = 0.245, w1 = 0.145; L.push(box(2.02, 0.045, 0.03, W, T(0, BAR_Y - 0.04, BAR_Z + s * ((w0 + w1) / 2 + 0.03), 0, s * Math.atan2(w0 - w1, 1.94)))); } for (const [x, w] of [[0.99, 0.6], [-0.99, 0.4]]) { L.push(box(0.05, 0.09, w, W, T(x, BAR_Y - 0.055, BAR_Z))); for (const s of [1, -1]) L.push(box(0.055, BAR_Y - 0.06, 0.055, D, T(x * 0.985, (BAR_Y - 0.06) / 2, BAR_Z + s * (w / 2 - 0.05), 0, 0, 0))); L.push(box(0.035, 0.05, w - 0.1, D, T(x * 0.985, 0.24, BAR_Z))); }
      L.push(box(1.96, 0.15, 0.022, H, T(0, BAR_Y - 0.13, BAR_Z + 0.268, 0, 0.0))); for (let i = 0; i < 13; i++) { const x = -0.9 + i * 0.15; L.push(box(0.075, 0.075, 0.026, i % 2 ? "#a8322a" : "#1f6f63", T(x, BAR_Y - 0.13, BAR_Z + 0.268, 0, 0, Math.PI / 4))); } L.push(box(1.96, 0.012, 0.028, D, T(0, BAR_Y - 0.052, BAR_Z + 0.268)), box(1.96, 0.012, 0.028, D, T(0, BAR_Y - 0.208, BAR_Z + 0.268)));
    } else if (p === "guitar") {
      const tilt = -Math.PI / 2 + 0.36, M = T(-0.30, 0.985, 0.135, 0, 0, tilt), add = (q: THREE.BufferGeometry) => L.push(q.applyMatrix4(M)); add(waisted([[0, 0], [0.03, 0.10], [0.16, 0.185], [0.32, 0.18], [0.52, 0.125], [0.62, 0.12], [0.80, 0.14], [0.93, 0.115], [1, 0]], 0.47, 0.085, "#d49a4c", "#5b2b17")); add(painted(new THREE.CylinderGeometry(0.047, 0.047, 0.004, 24), "#1a0f0a", T(0, 0.315, 0.093, Math.PI / 2))); add(painted(new THREE.TorusGeometry(0.056, 0.006, 5, 26), D, T(0, 0.315, 0.092))); add(box(0.16, 0.02, 0.012, D, T(0, 0.12, 0.096))); add(box(0.052, 0.50, 0.024, D, T(0, 0.655, 0.09))); add(box(0.07, 0.15, 0.016, W, T(0, 0.965, 0.078, 0.18))); for (const s of [1, -1]) for (const y of [0.92, 0.96, 1.0]) add(box(0.03, 0.012, 0.012, "#efe6d0", T(s * 0.045, y, 0.078))); for (let i = 0; i < 6; i++) add(box(0.0012, 0.78, 0.0012, "#efe9dc", T(-0.02 + i * 0.008, 0.51, 0.104)));
      L.push(painted(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.27, 1.06, 0.13], [-0.17, 1.28, 0.12], [-0.10, 1.45, 0.06], [0.03, 1.49, -0.06], [0.13, 1.40, 0.02], [0.16, 1.24, 0.14]].map((q) => new THREE.Vector3(...(q as V)))), 24, 0.008, 4), "#7a1f2a"));
    } else {
      const M = T(0.14, 0.05, 0.36, -0.10, -0.15, 0.03), add = (q: THREE.BufferGeometry) => L.push(q.applyMatrix4(M)); add(box(0.02, 0.06, 0.02, "#2a2a2c", T(0, 0.02, 0.09))); add(waisted([[0, 0], [0.02, 0.16], [0.15, 0.30], [0.32, 0.29], [0.52, 0.19], [0.62, 0.185], [0.80, 0.235], [0.92, 0.19], [1, 0.03]], 1.02, 0.17, "#a8622c", "#5a2814").translate(0, 0.05, 0)); add(box(0.05, 0.92, 0.035, D, T(0, 1.30, 0.20))); add(box(0.06, 0.62, 0.05, W, T(0, 1.38, 0.165))); add(box(0.075, 0.2, 0.035, W, T(0, 1.79, 0.17, 0.15))); add(painted(new THREE.TorusGeometry(0.035, 0.018, 6, 14), W, T(0, 1.90, 0.155, 0, Math.PI / 2))); for (const s of [1, -1]) { add(box(0.09, 0.016, 0.016, "#1a1a1c", T(s * 0.06, 1.74 + s * 0.03, 0.16))); add(box(0.014, 0.17, 0.004, "#1a0f0a", T(s * 0.105, 0.52, 0.181, 0, 0, s * -0.12))); } add(box(0.13, 0.075, 0.014, H, T(0, 0.47, 0.215))); add(box(0.05, 0.26, 0.02, D, T(0, 0.27, 0.20))); for (let i = 0; i < 4; i++) add(box(0.0022, 1.32, 0.0022, "#e8e2d2", T(-0.018 + i * 0.012, 1.07, 0.226)));
    }
    g = mergeGeometries(L.map((q) => (q.index ? q.toNonIndexed() : q)))!; made.set(p, g);
  }
  mat ??= looseMaterial({ tier }, { vertexColors: true, roughness: 0.42, envMapIntensity: 0.42 }, undefined, "band"); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = "instrument"; return m;
}
/** A mallet, held at the hand's middle and pointing where the fingers do. */
export function mallet(): THREE.Mesh { let g = made.get("mallet"); if (!g) { g = mergeGeometries([painted(new THREE.CylinderGeometry(0.0045, 0.0045, 0.36, 5), "#d9bf8c", T(0, -0.13, 0)), painted(new THREE.SphereGeometry(0.02, 10, 8), "#2a1c18", T(0, -0.315, 0))])!; made.set("mallet", g); } return new THREE.Mesh(g, mat!); }
