// Draw the visible squares of each material together. Each square has a full list
// of triangles and simpler ones for the distance (kit.ts).
import * as THREE from "three";

export const SIDE = 12;
/** `box`: six numbers a square (least x, y, z, most x, y, z); `at`: for each list of triangles and each square, where it begins and how long it is; `steps`: from how many metres on each shorter list is drawn (after them comes the one for the sun's own picture); `end`: nothing is seen from there on (fine things, measured over the ground). */
export interface Squares { box: Float32Array; at: Uint32Array; steps: number[]; end: number; k: Uint8Array; /** what stood behind a house when it was last asked, and from where */ hid?: Uint8Array; when?: number; /** several lists in one mesh (the parts of town, town/shapes.ts), each with the ball round it: its own numbers above are empty then */ parts?: { S: Squares; ball: [number, number, number, number] }[] }
/** `on`: all of it, in full (for the sun's own pictures and the lights); how fast one goes by, and how far small things are drawn (pace.ts): town.ts `Detail` says so before each picture. */
export const WHOLE = { on: true, hurry: 0, /** how large a point of the picture is, against an upright phone's */ dot: 1, reach: 1, eye: new THREE.Vector3(), /** (off only to compare: tools/real/same.mjs) */ hide: true, shade: true };

/** Closed houses, a little smaller than they are (six numbers each, as above): what lies wholly behind one of them isn't drawn. */
let houses = new Float32Array(0), stamp = 0; const from = new THREE.Vector3(1e9, 0, 0);
// Many thousands of rays share one eye. A house wholly west of it cannot cut a ray
// going east, and likewise north and south. Keep any house touching an axis on both sides.
const quarters: number[][] = [[], [], [], []], count = [0, 0, 0, 0];
let eyeX = NaN, eyeZ = NaN;
export function standing(l: number[]) { houses = Float32Array.from(l); stamp++; eyeX = NaN; }
function sortHouses(e: THREE.Vector3) {
  eyeX = e.x; eyeZ = e.z;
  count.fill(0);
  for (let h = 0; h < houses.length; h += 6) {
    if (eyeX > houses[h] && eyeX < houses[h + 3] && eyeZ > houses[h + 2] && eyeZ < houses[h + 5]) continue;
    if (houses[h] <= eyeX) { if (houses[h + 2] <= eyeZ) quarters[0][count[0]++] = h; if (houses[h + 5] >= eyeZ) quarters[2][count[2]++] = h; }
    if (houses[h + 3] >= eyeX) { if (houses[h + 2] <= eyeZ) quarters[1][count[1]++] = h; if (houses[h + 5] >= eyeZ) quarters[3][count[3]++] = h; }
  }
}
// x, y, z are the reciprocals of the ray direction, shared by all houses.
const meets = (e: THREE.Vector3, x: number, y: number, z: number, H: Float32Array, h: number) => {
  let a = 0, b = 1; let p = (H[h] - e.x) * x, q = (H[h + 3] - e.x) * x; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); if (a > b) return false;
  p = (H[h + 2] - e.z) * z; q = (H[h + 5] - e.z) * z; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); if (a > b) return false; p = (H[h + 1] - e.y) * y; q = (H[h + 4] - e.y) * y; return Math.max(a, Math.min(p, q)) <= Math.min(b, Math.max(p, q));
};
/** Whether nothing of a box can be seen from `e` because one house stands before all of it: what a house hides from one point is a round-about bulging room, so its eight corners tell. */
export function behind(e: THREE.Vector3, B: ArrayLike<number>, b = 0): boolean {
  const x = (B[b] + B[b + 3]) / 2, y = (B[b + 1] + B[b + 4]) / 2, z = (B[b + 2] + B[b + 5]) / 2, H = houses;
  // Most houses are nowhere between the eye and the middle of this box. Keep the small allowance for parallel lines in meets.
  const x0 = Math.min(e.x, x) - 1e-8, x1 = Math.max(e.x, x) + 1e-8, z0 = Math.min(e.z, z) - 1e-8, z1 = Math.max(e.z, z) + 1e-8;
  // A house clear of the whole centre ray cannot hide the box. Include the tiny positive step in meets for a parallel ray.
  const left = Math.min(e.x, x), right = Math.max(e.x, x) + 1e-9, near = Math.min(e.z, z), far = Math.max(e.z, z) + 1e-9;
  if (e.x !== eyeX || e.z !== eyeZ) sortHouses(e);
  const side = (x >= eyeX ? 1 : 0) + (z >= eyeZ ? 2 : 0), q = quarters[side];
  const dx = 1 / (x - e.x || 1e-9), dy = 1 / (y - e.y || 1e-9), dz = 1 / (z - e.z || 1e-9);
  for (let i = 0; i < count[side]; i++) { const h = q[i]; if (x1 < H[h] || x0 > H[h + 3] || z1 < H[h + 2] || z0 > H[h + 5] || H[h] > right || H[h + 3] < left || H[h + 2] > far || H[h + 5] < near || !meets(e, dx, dy, dz, H, h)) continue; let all = true; for (let c = 7; c >= 0 && all; c--) all = meets(e, 1 / (B[b + (c & 1) * 3] - e.x || 1e-9), 1 / (B[b + 1 + ((c >> 1) & 1) * 3] - e.y || 1e-9), 1 / (B[b + 2 + ((c >> 2) & 1) * 3] - e.z || 1e-9), H, h); if (all) return true; } return false;
}
const Q6 = new Float32Array(6);
/** The same for somebody or a plant: a ball of `r` metres round a point (`up`: half as high as that, if it isn't round). */
export function hidden(e: THREE.Vector3, x: number, y: number, z: number, r: number, up = r) { if (!houses.length || !WHOLE.hide) return false; Q6[0] = x - r; Q6[1] = y - up; Q6[2] = z - r; Q6[3] = x + r; Q6[4] = y + up; Q6[5] = z + r; return behind(e, Q6); }

const M = new THREE.Matrix4(), was = new THREE.Matrix4(), F = new THREE.Frustum(), E = new THREE.Vector3(), L = new THREE.Vector3(), P = new Float32Array(24); let known = false;
/** how many ranges the mesh being drawn has (0: one, as always) */ let n = 0, starts = new Int32Array(64), counts = new Int32Array(64);
interface Multi { multiDrawElementsWEBGL(mode: number, c: Int32Array, co: number, type: number, s: Int32Array, so: number, n: number): void }
const ready = new WeakSet<object>();
/** (three.js draws a mesh as one range of its triangles; where there are several, they go to the card together) */
function teach(gl: WebGL2RenderingContext) {
  ready.add(gl); const one = gl.drawElements, g = gl as unknown as { drawElements(m: number, c: number, t: number, o: number): void }; let ext = gl.getExtension("WEBGL_multi_draw") as Multi | null; gl.canvas.addEventListener("webglcontextrestored", () => { ext = gl.getExtension("WEBGL_multi_draw") as Multi | null; });
  g.drawElements = (mode, c, type, o) => { if (!n) one.call(gl, mode, c, type, o); else if (ext) ext.multiDrawElementsWEBGL(mode, counts, 0, type, starts, 0, n); else for (let i = 0; i < n; i++) one.call(gl, mode, counts[i], type, starts[i]); };
}
/** What of a mesh this camera sees goes into `starts` and `counts`. (All these meshes lie where their numbers say, none is moved or turned.) */
function choose(o: THREE.Mesh, S: Squares, cam: THREE.Camera, full: boolean, /** for the sun's own picture: with the list made for that */ shade = false) {
  M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  if (!known || !M.equals(was)) { known = true; was.copy(M); F.setFromProjectionMatrix(M, cam.coordinateSystem); F.planes.forEach((p, i) => { P[i * 4] = p.normal.x; P[i * 4 + 1] = p.normal.y; P[i * 4 + 2] = p.normal.z; P[i * 4 + 3] = p.constant; }); }
  n = 0; let all = 0; if (!S.parts) all = pick(S, cam, full, shade); else for (const q of S.parts) { const b = q.ball; let out = false; for (let p = 0; p < 24 && !out; p += 4) out = P[p] * b[0] + P[p + 1] * b[1] + P[p + 2] * b[2] + P[p + 3] < -b[3]; if (!out) all += pick(q.S, cam, full, shade); }
  // Three still calls drawElements for a count of zero. An empty range
  // past the index has no intersection with the buffer, so it skips the call.
  if (!n) { o.geometry.setDrawRange(o.geometry.index!.count + 1, 0); return; }
  if (n === 1) { o.geometry.setDrawRange(starts[0], counts[0]); n = 0; } else { o.geometry.setDrawRange(0, all); const b = o.geometry.index!.array.BYTES_PER_ELEMENT; for (let i = 0; i < n; i++) starts[i] *= b; }
}
/** One list of squares; says how many numbers of triangles have come to what there is already. */
function pick(S: Squares, cam: THREE.Camera, full: boolean, shade: boolean): number {
  const B = S.box, m = B.length / 6, wall = !full && WHOLE.hide && (cam as THREE.PerspectiveCamera).isPerspectiveCamera; E.copy(WHOLE.eye); let old = true, H = S.hid; if (wall) { L.setFromMatrixPosition(cam.matrixWorld); if (!L.equals(from)) { from.copy(L); stamp++; } H = S.hid ??= new Uint8Array(m); old = S.when === stamp; S.when = stamp; if (!old) H.fill(2); }
  const fast = (1 + 0.9 * WHOLE.hurry) * WHOLE.dot, end = (S.end * WHOLE.reach) / (1 + 0.7 * WHOLE.hurry); let all = 0; if (n + m > starts.length) { const a = starts, b = counts; starts = new Int32Array((n + m) * 2); counts = new Int32Array((n + m) * 2); starts.set(a); counts.set(b); }
  for (let i = 0; i < m; i++) {
    const b = i * 6; let out = false; for (let p = 0; p < 24 && !out; p += 4) out = P[p] * B[P[p] > 0 ? b + 3 : b] + P[p + 1] * B[P[p + 1] > 0 ? b + 4 : b + 1] + P[p + 2] * B[P[p + 2] > 0 ? b + 5 : b + 2] + P[p + 3] < 0; if (out) continue;
    let k = shade ? S.steps.length + 1 : 0; if (!full) { const x = Math.max(B[b] - E.x, 0, E.x - B[b + 3]), y = Math.max(B[b + 1] - E.y, 0, E.y - B[b + 4]), z = Math.max(B[b + 2] - E.z, 0, E.z - B[b + 5]), l = x * x + z * z; if (Math.sqrt(l) >= end) continue; if (wall) { if (H![i] === 2) H![i] = behind(L, B, b) ? 1 : 0; if (H![i]) continue; } if (!shade) { const d = Math.sqrt(l + y * y) * fast; while (k < S.steps.length && d > S.steps[k] * (k < S.k[i] ? 0.95 : 1)) k++; S.k[i] = k; } }
    const a = (k * m + i) * 2, s = S.at[a], c = S.at[a + 1]; if (!c) continue; all += c; if (n && starts[n - 1] + counts[n - 1] === s) counts[n - 1] += c; else { starts[n] = s; counts[n++] = c; }
  }
  return all;
}
const OF = new WeakMap<THREE.Mesh, Squares>();
/** the squares of a mesh, for whoever sends it to the page (town/shapes.ts) */
export const squaresOf = (o: THREE.Mesh) => OF.get(o) ?? null;
/** This mesh draws only what is wanted of its squares from now on. */
export function squared(o: THREE.Mesh, S: Squares) {
  OF.set(o, S); const steps = !!(S.parts ? S.parts[0].S : S).steps.length;
  const see = o.onBeforeRender, shade = o.onBeforeShadow, go = (r: THREE.WebGLRenderer, cam: THREE.Camera, full: boolean, shade = false) => { const gl = r.getContext() as WebGL2RenderingContext; if (!ready.has(gl)) teach(gl); choose(o, S, cam, full, shade); };
  o.onBeforeRender = function (r, s, c, ...a) { see.call(this, r, s, c, ...a); go(r as THREE.WebGLRenderer, c, WHOLE.on, WHOLE.on && (c as THREE.OrthographicCamera).isOrthographicCamera && steps); }; /* (the whole town's shade in one picture, once or twice in a game: a point of it is 15 cm wide) */
  /* (glass is drawn twice, its back first: so it is over only now) */ const late = o.onAfterRender, dusk = o.onAfterShadow; o.onAfterRender = function (...a) { n = 0; late.apply(this, a); }; o.onAfterShadow = function (...a) { n = 0; dusk.apply(this, a); };
  o.onBeforeShadow = function (r, s, c, l, ...a) { shade.call(this, r, s, c, l, ...a); go(r as THREE.WebGLRenderer, l, WHOLE.on, WHOLE.shade && steps && !WHOLE.on); };
}
/** A shape that lies all over town, made of single triangles, comes under the same rule: its triangles are put in order by squares of `side` metres (its points stay as they are). `steps` are not for it. */
export function inSquares(o: THREE.Mesh, side: number, pad = 0.05): THREE.Mesh {
  const g = o.geometry, X = g.index, p = g.getAttribute("position"), n = (X ? X.count : p.count) / 3; if (n < 300 || !p.array.length) return o; const by = new Map<string, number[]>(), at = (i: number) => (X ? X.getX(i) : i);
  for (let t = 0; t < n; t++) { const a = at(t * 3), b = at(t * 3 + 1), c = at(t * 3 + 2), k = `${Math.floor((p.getX(a) + p.getX(b) + p.getX(c)) / 3 / side)},${Math.floor((p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 / side)}`; (by.get(k) ?? by.set(k, []).get(k)!).push(a, b, c); }
  const all = [...by.values()], m = all.length, box = new Float32Array(m * 6), ats = new Uint32Array(m * 2), idx = new (p.count > 65535 ? Uint32Array : Uint16Array)(n * 3); let w = 0;
  all.forEach((l, i) => { const b = i * 6; for (let c = 0; c < 3; c++) { box[b + c] = 1e9; box[b + 3 + c] = -1e9; } for (const v of l) for (let c = 0; c < 3; c++) { const q = p.getComponent(v, c); box[b + c] = Math.min(box[b + c], q - pad); box[b + 3 + c] = Math.max(box[b + 3 + c], q + pad); } ats[i * 2] = w; ats[i * 2 + 1] = l.length; idx.set(l, w); w += l.length; });
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, idx.length); squared(o, { box, at: ats, steps: [], end: Infinity, k: new Uint8Array(m) }); return o;
}
/** What the sun's own fine shadow picture shows just now (stage.ts): whatever lies outside of it needn't be drawn for it. */
export const SUNS = new THREE.Frustum(); const ball = new THREE.Sphere(); let lit = false;
export function sunSees(s: THREE.DirectionalLightShadow, l: THREE.DirectionalLight) { s.camera.updateProjectionMatrix(); s.updateMatrices(l); SUNS.copy(s.getFrustum()); lit = true; }
export const inSun = (x: number, y: number, z: number, r: number) => { if (!lit) return true; ball.center.set(x, y, z); ball.radius = r; return SUNS.intersectsSphere(ball); };
