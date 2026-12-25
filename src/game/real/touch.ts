// The soft dark where things stand on the ground: chair legs, table feet, posts, flower pots, bins, cabinets. The baked light is too coarse for a leg
// of three centimetres, so everything thin seemed to hover. Worked out from the shapes themselves while a room or the town is built (nobody keeps
// lists): every piece whose lower edge lies on the ground gets a patch as large as what stands there and a few centimetres more.
import * as THREE from "three";
import type { Piece } from "./kit";
import type { Tier } from "./materials";

/** x, height, z, turn, half its length, half its width, how far the dark reaches, 1 if it is round */
export type Touch = [number, number, number, number, number, number, number, number];

/** Where the pieces stand. `ground`: how high the ground is at a place; `most`: longer things (walls, counters) have their dark from the baked light. */
export function touches(pieces: readonly Piece[], ground: (x: number, z: number) => number, most = 1.7): Touch[] {
  const out = new Map<string, Touch>(), xs: number[] = [], zs: number[] = [];
  for (const p of pieces) {
    const P = p.pos, n = P.length; if (n < 9 || p.o.part || p.o.gone || p.o.noCast && p.o.fine) continue; let lo = 1e9, hi = -1e9; for (let i = 1; i < n; i += 3) { const y = P[i]; if (y < lo) lo = y; if (y > hi) hi = y; } if (hi - lo < 0.012 || lo > 1.2 || lo < -1) continue;
    // (what lies flat is ground itself; what goes on below it, like a post in the sand, counts where it goes through)
    const g = ground(P[0], P[2]); if (lo > g + 0.03) continue; xs.length = zs.length = 0; let up = 0, m = 0; for (let i = 0; i < n; i += 3) if (P[i + 1] < g + 0.03) { xs.push(P[i]); zs.push(P[i + 2]); m++; if (p.nor[i + 1] > 0.8) up++; }
    if (up === m && hi - lo < 0.05) continue; let cx = 0, cz = 0, a = 0, b = 0, c = 0; for (let i = 0; i < m; i++) { cx += xs[i]; cz += zs[i]; } cx /= m; cz /= m; for (let i = 0; i < m; i++) { const x = xs[i] - cx, z = zs[i] - cz; a += x * x; b += x * z; c += z * z; }
    const t = Math.abs(b) < 1e-7 && Math.abs(a - c) < 1e-4 * (a + c) ? 0 : 0.5 * Math.atan2(2 * b, a - c), C = Math.cos(t), S = Math.sin(t); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < m; i++) { const u = xs[i] * C + zs[i] * S, v = -xs[i] * S + zs[i] * C; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
    const L = (u1 - u0) / 2, W = (v1 - v0) / 2; let far = 0; for (let i = 0; i < m; i++) far = Math.max(far, Math.hypot(xs[i] - cx, zs[i] - cz)); const round = m > 6 && far < Math.min(L, W) * 1.12 ? 1 : 0; if (Math.max(L, W) * 2 > most || Math.max(L, W) < 0.004) continue; const u = (u0 + u1) / 2, v = (v0 + v1) / 2, x = u * C - v * S, z = u * S + v * C, y = ground(x, z); if (Math.abs(y - g) > 0.04) continue;
    const reach = p.o.reach ?? Math.min(0.19, (hi - lo > 0.3 ? 0.068 : 0.056) + 0.34 * Math.min(1, Math.min(L, W) * 1.0 + Math.max(L, W) * 0.12)), key = `${Math.round(x / 0.035)},${Math.round(z / 0.035)}`, was = out.get(key); if (!was || was[4] * was[5] < L * W || was[4] < L) out.set(key, [x, y, z, t, L, W, reach, round]);
  }
  return [...out.values()];
}

let mat: THREE.MeshBasicMaterial | null = null, users = 0;
/** One look for all: full under the thing, softer and softer beside it. */
function material(): THREE.MeshBasicMaterial {
  if (mat) return mat; mat = new THREE.MeshBasicMaterial({ color: "#000000", toneMapped: false, opacity: 0.6, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }); mat.name = "real-touch";
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vAt; flat varying vec4 vBox;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec3 box = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz), length(instanceMatrix[1].xyz)); vAt = position.xz * box.xy; vBox = vec4(box.xy * .5 - box.z, box.z, max(.012, min(box.x, box.y) * .5 - box.z) * instanceMatrix[1].w + .012 * (1. - instanceMatrix[1].w));"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vAt; flat varying vec4 vBox;").replace("#include <map_fragment>", "vec2 q = max(abs(vAt) - max(vBox.xy - vBox.w, 0.), 0.); float e = clamp(1. - (length(q) - vBox.w) / vBox.z, 0., 1.); diffuseColor.a *= e * sqrt(e);"); }; mat.customProgramCacheKey = () => "real-touch"; return mat;
}

export class Touches {
  readonly group = new THREE.Group(); private cells: { m: THREE.InstancedMesh; x: number; z: number; r: number }[] = []; count = 0;
  /** `cell`: in squares of so many metres, each drawn only from near by (0: all in one, a room) */
  constructor(T: readonly Touch[], private tier: Tier, cell = 0, order = -1) {
    this.group.name = "real-touch"; users++; material().opacity = tier === "pc" ? .72 : .49; /* (on a phone the finished colours are darkened, not the light: the same number would look twice as strong) */ const by = new Map<string, Touch[]>(); for (const t of T) { const k = cell ? `${Math.floor(t[0] / cell)},${Math.floor(t[2] / cell)}` : ""; const l = by.get(k); if (l) l.push(t); else by.set(k, [t]); }
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
    for (const l of by.values()) { const m = new THREE.InstancedMesh(plane, material(), l.length), b = new THREE.Box3(); l.forEach(([x, y, z, t, L, W, s, round], i) => { const c = Math.cos(t), n = Math.sin(t); M.makeBasis(X.set(c, 0, n).multiplyScalar((L + s) * 2), Y.set(0, s, 0), Z.set(-n, 0, c).multiplyScalar((W + s) * 2)).setPosition(x, y + 0.008, z); M.elements[7] = round; /* (the plane has no height, so this says only: round) */ m.setMatrixAt(i, M); b.expandByPoint(X.set(x, y, z)); }); b.expandByScalar(0.6); m.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); m.boundingBox = b; m.name = "real-touch"; m.renderOrder = order; this.group.add(m); this.cells.push({ m, x: m.boundingSphere.center.x, z: m.boundingSphere.center.z, r: m.boundingSphere.radius }); this.count += l.length; }
  }
  /** what is far off goes without */
  update(eye: THREE.Vector3) { const far = this.tier === "pc" ? 34 : 17; for (const c of this.cells) c.m.visible = Math.hypot(c.x - eye.x, c.z - eye.z) < far + c.r; }
  dispose() { for (const c of this.cells) c.m.dispose(); this.cells[0]?.m.geometry.dispose(); this.group.removeFromParent(); if (!--users) { mat?.dispose(); mat = null; } }
}
/** The same dark under one thing that is moved about by itself (a jug on a counter, a tray): `w` by `d` metres is what stands there, `reach` how far the dark goes. Lies at its own y = 0. */
export function under(w: number, d: number, reach: number, round = true): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material(), 1), M = new THREE.Matrix4().makeScale(w + reach * 2, reach, d + reach * 2); M.elements[7] = round ? 1 : 0; m.setMatrixAt(0, M); m.name = "real-under"; m.renderOrder = -1; m.frustumCulled = false; users++; return m;
}
