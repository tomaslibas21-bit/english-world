// What stands between the camera and the learner: things are cut open round the line of sight (`a`, `b`: materials.ts), people on it or right before the
// lens dissolve as a whole, in fine points (person.ts); their shade stays. Nothing of it while two people talk (`a.w` = 0).
import * as THREE from "three";
/** A walk with the camera behind the learner: what stands between `a` and `b` is left out, `a.w` metres round the line. `me`: the learner's feet (x, z) and how much of them is seen (1 = all: only where the camera can't get away from them it is less). */
export const SEE = { a: { value: new THREE.Vector4(0, 0, 0, 0) }, b: { value: new THREE.Vector3(0, 1, 0) }, me: { value: new THREE.Vector3(1e6, 1e6, 1) } };
/** Whoever comes between is gone or there, never half: at IN of the way they begin to go, back below OUT they come again, and either takes TAKES seconds, wherever the camera stops. */
const ON = 0.46, OFF = 0.64, NEAR = 1.04, FAR = 1.34, IN = 0.55, OUT = 0.2, TAKES = 0.2;
/** (a person is where their feet are: everything they wear goes with them; person.ts sets it for every material before it is drawn) */
export const GONE_V = "uniform float uGone; varying float vGone;";
export const GONE_F = "if (vGone > .004 && (vGone > .996 || fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < vGone)) discard;";
const st3 = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const who: { x: number; z: number; k: number; out: boolean; t: number }[] = [];
/** How far somebody whose feet are at (x, z) has gone out of the way: 0 there, 1 gone. Known again from picture to picture by where they are. */
export function gone(x: number, z: number): number {
  const A = SEE.a.value, M = SEE.me.value; if (A.w <= 0) { who.length = 0; return 0; } if (Math.hypot(x - M.x, z - M.y) < 0.36) return 1 - M.z; const lx = M.x - A.x, lz = M.y - A.z, st = Math.min(1, Math.max(0, ((x - A.x) * lx + (z - A.z) * lz) / Math.max(1e-4, lx * lx + lz * lz)));
  const want = Math.max((1 - st3(ON, OFF, Math.hypot(x - A.x - lx * st, z - A.z - lz * st))) * (1 - st3(0.7, 0.9, st)), 1 - st3(NEAR, FAR, Math.hypot(x - A.x, z - A.z))), now = performance.now(); let e: (typeof who)[number] | null = null, d = 0.3; for (const q of who) { const l = Math.hypot(q.x - x, q.z - z); if (l < d) { d = l; e = q; } }
  if (!e || now - e.t > 400) { if (want < IN && !e) return 0; if (!e) who.push((e = { x, z, k: 0, out: false, t: now })); else { e.out = want > IN; e.k = e.out ? 1 : 0; } } const dt = Math.min(0.1, (now - e.t) / 1000); e.x = x; e.z = z; e.t = now; e.out = e.out ? want > OUT : want > IN; e.k = Math.min(1, Math.max(0, e.k + (e.out ? dt : -dt) / TAKES)); if (!e.out && !e.k) who.splice(who.indexOf(e), 1); return e.k;
}
type Asked = THREE.Material & { uniformsNeedUpdate?: boolean; isShaderMaterial?: boolean };
/** (from `onBeforeRender`: this material's values have changed since the mesh before; see `ownValue`) */
export const sendAgain = (m: THREE.Material) => { (m as Asked).uniformsNeedUpdate = (m as Asked).isShaderMaterial = true; };
/** Gives a mesh a value of its own in a material it shares with others: `set` puts it in place right before the mesh is drawn and says whether that changed anything. three.js sends a material's
 *  values only once for all meshes that follow each other; only for shaders written by hand it asks again (`uniformsNeedUpdate`), so for this one moment the material says it is one. (Without that, of two
 *  shapes of one person that change over into each other both were drawn with the same points: they turned into dots and vanished for half a second whenever the camera came near.) */
export function ownValue(o: THREE.Object3D, m: THREE.Material, set: () => boolean) {
  const M = m as Asked; o.onBeforeRender = () => { if (set()) sendAgain(m); }; o.onAfterRender = () => { if (M.uniformsNeedUpdate !== undefined) { delete M.uniformsNeedUpdate; delete M.isShaderMaterial; } };
}
