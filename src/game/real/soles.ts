// The soft dark where shoes meet the ground: one patch under each foot, which goes where that foot goes, turns with it, shrinks to its toes when the
// heel comes up and fades when it leaves the ground; and a wide weak one under the whole person. One drawing of each kind for everybody in a place
// (the town: folk.ts, a room: rooms/pads.ts).
import * as THREE from "three";

/** where the shoes are among somebody's bones: ankle and ball, left and right, and how high both are at rest (m over the sole) */
interface Shoes { a: THREE.Object3D[]; b: THREE.Object3D[]; ya: number; yb: number; root: THREE.Object3D }
const known = new WeakMap<THREE.Object3D, Shoes | null>(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), m4 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** how high a joint lies over the soles when they just stand: from the place its bone was bound at */
const high = (root: THREE.Object3D, name: THREE.Object3D, or: number) => { let y = or; root.traverse((o) => { const s = (o as THREE.SkinnedMesh).skeleton; if (!s || y !== or) return; const i = s.bones.indexOf(name as THREE.Bone); if (i >= 0) y = m4.copy(s.boneInverses[i]).invert().elements[13]; }); return y > 0.005 && y < 0.2 ? y : or; };
/** the shoes of somebody whose bones have names (the two learners, everybody one talks with) */
export function shoesOf(root: THREE.Object3D): Shoes | null {
  let s = known.get(root); if (s !== undefined) return s; const by = (n: string) => root.getObjectByName(n), a = [by("foot_l"), by("foot_r")], b = [by("ball_l"), by("ball_r")]; if (a[0] && a[1] && b[0] && b[1]) s = { a: a as THREE.Object3D[], b: b as THREE.Object3D[], ya: high(root, a[0], 0.085), yb: high(root, b[0], 0.022), root }; else s = null; known.set(root, s); return s;
}
/** … and of the townspeople, whose bones have numbers */
export const shoesFrom = (root: THREE.Object3D, bones: THREE.Object3D[], joints: readonly (readonly number[])[]): Shoes => ({ a: [bones[12], bones[20]], b: [bones[13], bones[21]], ya: joints[12][1], yb: joints[13][1], root });

/** For ground that darkens itself (the grotto's rock): heel and ball of both feet as four small balls, x, y, z and how far each reaches, from `out[i]` on. */
export function heelsAndToes(s: Shoes | null, floor: (x: number, z: number) => number, out: THREE.Vector4[], i: number) {
  for (let f = 0; f < 2; f++) for (let e = 0; e < 2; e++) { const o = out[i + f * 2 + e]; if (!s) { o.set(0, -99, 0, 0.001); continue; } const k = s.root.scale.x; va.setFromMatrixPosition(s.a[f].matrixWorld); vb.setFromMatrixPosition(s.b[f].matrixWorld); X.subVectors(vb, va).setY(0).normalize(); const p = e ? vb : va, y = floor(p.x, p.z), low = Math.max(0, p.y - y - (e ? s.yb : s.ya) * k); p.addScaledVector(X, (e ? 0.035 : -0.015) * k); o.set(p.x, y, p.z, Math.max(0.001, 0.120 * k * (1 - smooth(0.01, 0.16, low)))); }
}

/** A shoe's print: full under the sole, soft for a few centimetres round it (1 by 1, long along z). */
function print(): THREE.DataTexture {
  const w = 32, h = 48, d = new Uint8Array(w * h * 4), hw = SPREAD_X / 2, hl = SPREAD_Z / 2; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = Math.abs(((i + 0.5) / w - 0.5) * SPREAD_X), z = ((j + 0.5) / h - 0.5) * SPREAD_Z, q = Math.hypot(x, Math.max(0, Math.abs(z) - 0.098)) - 0.040, e = Math.max(0, Math.min(1, 1 - q / 0.080)), rim = Math.min(1, (hw - x) / 0.012, (hl - Math.abs(z)) / 0.012); d[(j * w + i) * 4 + 3] = 255 * Math.pow(e, 1.55) * Math.max(0, rim); }
  const t = new THREE.DataTexture(d, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const SPREAD_X = 0.245, SPREAD_Z = 0.445;
let shape: THREE.DataTexture | null = null;

export class Soles {
  readonly mesh: THREE.InstancedMesh; private n = 0;
  /** `max` people; `dark`: how dark right under a shoe */
  constructor(private max: number, dark: number, order: number) {
    const m = new THREE.MeshBasicMaterial({ map: (shape ??= print()), color: "#000000", toneMapped: false, opacity: Math.min(.95, dark * 1.16), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); m.name = "real-soles"; this.max = max * 2;
    // (how "high" a patch is says how strong it is, as in person.ts contactMaterial)
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vStrong;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvStrong = 1.;\n#ifdef USE_INSTANCING\nvStrong = min(1., length(instanceMatrix[1].xyz));\n#endif"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vStrong;").replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.a *= vStrong;"); }; m.customProgramCacheKey = () => "real-soles";
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, this.max); this.mesh.name = "real-soles"; this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0;
  }
  begin() { this.n = 0; }
  /** Both feet of somebody over a floor at `floor`; `floorAt`: the ground is not level (steps, kerbs, sand). False: they have no shoes to go by. */
  put(s: Shoes | null, floor: number, floorAt?: (x: number, z: number) => number): boolean {
    if (!s) return false; const k = s.root.scale.x; for (let i = 0; i < 2; i++) {
      if (this.n >= this.max) return true; va.setFromMatrixPosition(s.a[i].matrixWorld); vb.setFromMatrixPosition(s.b[i].matrixWorld); if (!(Math.abs(va.x) < 1e4)) continue; X.subVectors(vb, va).setY(0); let l = X.length(); if (l < 0.02) { X.set(0, 0, 1).transformDirection(s.root.matrixWorld).setY(0); l = X.length() || 1; } Z.copy(X).multiplyScalar(1 / l); vc.copy(va).addScaledVector(Z, 0.055 * k); const y = floorAt ? floorAt(vc.x, vc.z) : floor;
      // (heel and toes: whichever is lower says how near the ground it is; only the toes down: a short patch under them)
      const heel = va.y - y - s.ya * k, toe = vb.y - y - s.yb * k, low = Math.max(0, Math.min(heel, toe)), on = 1 - smooth(0.004, 0.17, low), tip = smooth(0.012, 0.09, heel - toe), back = smooth(0.02, 0.09, toe - heel); if (on < 0.02) continue;
      const wide = (1 + low * 2.2) * k, long = wide * (1 - 0.46 * Math.max(tip, back * 0.8)); vc.addScaledVector(Z, (0.072 * tip - 0.075 * back) * k); X.crossVectors(up, Z); Y.set(0, Math.max(0.001, on * (1 - low * 1.5) * ((s.root.userData.shade as number | undefined) ?? 1) /* (less in bright water: hero-swim-change.ts) */), 0); m4.makeBasis(X.multiplyScalar(SPREAD_X * wide), Y, Z.multiplyScalar(SPREAD_Z * long)); m4.setPosition(vc.x, y + 0.011, vc.z); this.mesh.setMatrixAt(this.n++, m4); }
    return true;
  }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; }
  dispose() { (this.mesh.material as THREE.Material).dispose(); this.mesh.geometry.dispose(); this.mesh.removeFromParent(); this.mesh.dispose(); }
}
