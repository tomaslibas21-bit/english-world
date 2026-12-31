// Who moves by themselves. The last pictures put together make the one on the screen (steady.ts), and for that every point has to know where it was a moment ago. The town stands still, so there
// the camera's way says it; but whoever breathes, turns their head or lifts a hand was somewhere else, and without knowing that faces and hair came out as if a brush had gone over them.
// People are pieces on bones here: head, chest, hips, arms and legs, each as thick as it is. A point that lies in a piece goes the way that piece has gone. (Lips, lids and swinging hair are too small to matter.)
// Cars, and people farther off, go as one: a box round them, wherever it was a moment ago. (Without it a car that drove past came out as if a brush had gone over it, above all where a computer draws few points.)
import * as THREE from "three";

type N3 = readonly number[];
/** `a` to `b`: a line in the bone's own room, `r` how thick the piece is round it (m); `kind` 0: whatever lies in it belongs to it (a head and its hair), BODY: only what is marked as somebody (person.ts, folk/look.ts: an arm on a counter doesn't take the counter along), -BODY: so in its lower half */
interface Piece { bone: THREE.Object3D; a: THREE.Vector3; b: THREE.Vector3; r: number; kind: number; was: THREE.Matrix4; at: number }
interface Mover { root: THREE.Object3D; pieces: Piece[] }
/** What goes as one: from its middle on the ground so far to its left and right, so far ahead and back, so high (m); `low`: from there up it counts, not the ground below it */
interface Whole { root: THREE.Object3D; half: [number, number]; high: number; low: number; was: THREE.Matrix4; at: number; /** how far it has gone since the last picture (m) */ gone: number }
const ALL = new Set<Mover>(), CARS = new Set<Whole>();
/** As many pieces and as many people as one picture asks about. */
const MOST = 28, CROWD = 6, BODY = 0.15, /** as many that go as one; how far off people and cars are looked at (m) */ WHOLES = 12, FAR = { people: 34, cars: 95 };
const whole = (root: THREE.Object3D, wide: number, long: number, high: number, low: number): Whole => ({ root, half: [wide, long], high, low, was: new THREE.Matrix4(), at: -9, gone: 0 });
/** A car with whatever is in it: `wide`, `long`: half of both, `high`: all of it (m). Gives back how one takes it away again. */
export function rolls(root: THREE.Object3D, wide: number, long: number, high: number): () => void { const o = whole(root, wide, long, high, 0.05); CARS.add(o); return () => { CARS.delete(o); }; }
const AFAR = new WeakMap<Mover, Whole>();

const ORDER = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", ...["l", "r"].flatMap((s) => ["clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf", "foot", "ball"].map((b) => `${b}_${s}`))];
/** Somebody made of bones: `at` says where each of them is on the resting body, `names` what they are called (without it: as in cast.bin, folk.bin and the learner's). `grab`: what lies in their hands goes with them, whatever it is. Gives back how one takes them away again. */
export function moves(root: THREE.Object3D, bones: THREE.Object3D[], at: N3[], names: string[] = ORDER, grab = false): () => void {
  const m: Mover = { root, pieces: [] }, J = (n: string) => at[names.indexOf(n)], legs = names.includes("thigh_l"), high = J("neck_01")[1] / 1.45;
  /* (from the bone `n`, or `from` it, to `to` from the bone `k`) */ const put = (n: string, k: string, r: number, kind: number, to: N3 = [0, 0, 0], from: N3 = [0, 0, 0]) => { const i = names.indexOf(n), a = J(n), b = J(k); if (i >= 0 && b) m.pieces.push({ bone: bones[i], a: new THREE.Vector3(from[0], from[1], from[2]), b: new THREE.Vector3(b[0] - a[0] + to[0], b[1] - a[1] + to[1], b[2] - a[2] + to[2]), r: r * high, kind, was: new THREE.Matrix4(), at: -9 }); };
  put("head", "head", 0.20, 0, [0, 0.13, 0.01], [0, 0.03, 0.01]); put("spine_03", "neck_01", 0.26, -BODY, [0, -0.03, 0], [0, J("spine_02")[1] - J("spine_03")[1], 0]); put("pelvis", "spine_01", legs ? 0.24 : 0.28, BODY, [0, 0.03, 0], [0, legs ? -0.06 : 0.12 - J("pelvis")[1], 0]);
  for (const [a, b, r] of [["upperarm", "lowerarm", 0.09], ["lowerarm", "hand", 0.08], ["hand", "", 0.114], ["thigh", "calf", 0.14], ["calf", "foot", 0.12]] as const) for (const s of ["_l", "_r"]) { if (b) { put(a + s, b + s, r, BODY); continue; } const h = J("hand" + s), e = J("lowerarm" + s), d = [0, 1, 2].map((c) => h[c] - e[c]), l = Math.hypot(d[0], d[1], d[2]) || 1; put(a + s, a + s, r, grab ? 0 : BODY, d.map((v) => (v / l) * 0.12)); }
  ALL.add(m); return () => { ALL.delete(m); };
}
export interface Told { /** of each piece: from where a point is now to where it was, both as the camera sees them */ way: THREE.Matrix4[]; from: THREE.Vector4[]; to: THREE.Vector4[]; /** of each person: where (x, z), how far round that they reach (squared), their first piece and behind the point how many (/ 64) */ who: THREE.Vector4[]; /** the part of the picture they are in (0 to 1: left, below, right, above) */ box: THREE.Vector4; n: number;
  /** what goes as one: from a point as the camera sees it into its box (-1 to 1 each way), and to where that point was; how surely somebody has to be there; the part of the picture all of them are in; how many */ into: THREE.Matrix4[]; went: THREE.Matrix4[]; only: number[]; all: THREE.Vector4; m: number }
export const told = (): Told => { const four = (k: number) => Array.from({ length: k }, () => new THREE.Vector4()); return { way: Array.from({ length: MOST }, () => new THREE.Matrix4()), from: four(MOST), to: four(MOST), who: four(CROWD), box: new THREE.Vector4(), n: 0, into: Array.from({ length: WHOLES }, () => new THREE.Matrix4()), went: Array.from({ length: WHOLES }, () => new THREE.Matrix4()), only: Array.from({ length: WHOLES }, () => 0), all: new THREE.Vector4(), m: 0 }; };
const eye = new THREE.Vector3(), q = new THREE.Vector3(), c4 = new THREE.Vector4(), here = new THREE.Matrix4(), seen = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };
let turn = 0;
/** Who is near just now and where they have gone since the last picture (once for each picture, when everybody's bones are where they are drawn). `now`, `last`: how the camera sees the town in this picture and in the one before; `inverse`: of `now`. */
export function tell(o: Told, cam: THREE.Camera, now: THREE.Matrix4, inverse: THREE.Matrix4, last: THREE.Matrix4) {
  turn++; o.n = 0; o.box.set(1, 1, 0, 0); eye.setFromMatrixPosition(cam.matrixWorld); wholes(o, now, inverse, last); if (!ALL.size) return; let i = 0; const near: [number, Mover][] = [];
  for (const m of ALL) { const e = m.root.matrixWorld.elements, d = Math.hypot(e[12] - eye.x, e[14] - eye.z); if (d < 9 && seen(m.root)) near.push([d, m]); } near.sort((x, y) => x[0] - y[0]); const P = now.elements, X = Math.hypot(P[0], P[4], P[8]) * 0.55, Y = Math.hypot(P[1], P[5], P[9]) * 0.55;
  for (const [d, m] of near) {
    const full = o.n >= CROWD ? 0 : d < 4 ? 13 : d < 6 ? 5 : 3, first = i, R = m.root.matrixWorld.elements; let far = 0; m.pieces.forEach((s, k) => {
      const W = s.bone.matrixWorld; if (k < full && i < MOST && s.at === turn - 1) {
        const size = W.getMaxScaleOnAxis(), r = s.r * size; let w = 9; for (const [v, t] of [[s.a, o.from[i]], [s.b, o.to[i]]] as const) { q.copy(v).applyMatrix4(W); t.set(q.x, q.y, q.z, 0); far = Math.max(far, Math.hypot(q.x - R[12], q.z - R[14]) + r); c4.set(q.x, q.y, q.z, 1).applyMatrix4(now); w = Math.min(w, c4.w); if (c4.w > 0.15) { const x = (c4.x / c4.w) * 0.5 + 0.5, y = (c4.y / c4.w) * 0.5 + 0.5, rx = (r * X) / c4.w, ry = (r * Y) / c4.w; o.box.x = Math.min(o.box.x, x - rx); o.box.y = Math.min(o.box.y, y - ry); o.box.z = Math.max(o.box.z, x + rx); o.box.w = Math.max(o.box.w, y + ry); } }
        if (w > -0.6) { if (w <= 0.15) o.box.set(0, 0, 1, 1); o.from[i].w = r; o.to[i].w = s.kind; o.way[i].copy(last).multiply(s.was).multiply(here.copy(W).invert()).multiply(inverse); i++; }
      } s.was.copy(W); s.at = turn;
    }); if (i > first) o.who[o.n++].set(R[12], R[14], far * far, first + (i - first) / 64);
  }
}
const inv = new THREE.Matrix4(), fit = new THREE.Matrix4(), list: { d: number; w: Whole; kind: number }[] = [];
/** Cars, and people too far off to be told by their bones: those that have moved since the last picture, the nearest first. */
function wholes(o: Told, now: THREE.Matrix4, inverse: THREE.Matrix4, last: THREE.Matrix4) {
  o.m = 0; o.all.set(1, 1, 0, 0); list.length = 0;
  const look = (w: Whole, far: number, kind: number) => {
    const M = w.root.matrixWorld.elements, d = Math.hypot(M[12] - eye.x, M[14] - eye.z), W = w.was.elements; if (d > far) { w.at = -9; return; } if (!seen(w.root)) { w.at = -9; return; }
    /* (by its middle and by a point at its front: one that only turns goes, too) */ w.gone = Math.hypot(M[12] - W[12], M[13] - W[13], M[14] - W[14]) + Math.hypot(M[8] - W[8], M[9] - W[9], M[10] - W[10]) * w.half[1]; const known = w.at === turn - 1; if (known && w.gone > 0.0015 && w.gone < 3) list.push({ d, w, kind }); else { w.was.copy(w.root.matrixWorld); w.at = turn; }
  };
  for (const w of CARS) look(w, FAR.cars, 0);
  for (const m of ALL) { const e = m.root.matrixWorld.elements, d = Math.hypot(e[12] - eye.x, e[14] - eye.z); if (d < 8.5 || d > FAR.people) { const w = AFAR.get(m); if (w) w.at = -9; continue; } let w = AFAR.get(m); if (!w) AFAR.set(m, (w = whole(m.root, 0.5, 0.5, 2.05, -0.1))); look(w, FAR.people, BODY); }
  list.sort((a, b) => a.d - b.d);
  for (const { w, kind } of list) {
    if (o.m < WHOLES) {
      const M = w.root.matrixWorld, mid = (w.high + w.low) / 2, tall = (w.high - w.low) / 2; let x0 = 9, y0 = 9, x1 = -9, y1 = -9, behind = 0; for (let k = 0; k < 8; k++) { c4.set((k & 1 ? 1 : -1) * w.half[0], mid + (k & 2 ? 1 : -1) * tall, (k & 4 ? 1 : -1) * w.half[1], 1).applyMatrix4(M).applyMatrix4(now); if (c4.w < 0.15) { behind++; continue; } const x = (c4.x / c4.w) * 0.5 + 0.5, y = (c4.y / c4.w) * 0.5 + 0.5; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (behind < 8 && (behind || (x1 > 0 && x0 < 1 && y1 > 0 && y0 < 1))) {
        if (behind) o.all.set(0, 0, 1, 1); else { o.all.x = Math.min(o.all.x, x0); o.all.y = Math.min(o.all.y, y0); o.all.z = Math.max(o.all.z, x1); o.all.w = Math.max(o.all.w, y1); }
        inv.copy(M).invert(); fit.makeScale(1 / w.half[0], 1 / tall, 1 / w.half[1]); fit.elements[13] = -mid / tall; o.into[o.m].copy(fit).multiply(inv).multiply(inverse); o.went[o.m].copy(last).multiply(w.was).multiply(inv).multiply(inverse); o.only[o.m] = kind; o.m++;
      }
    }
    w.was.copy(w.root.matrixWorld); w.at = turn;
  }
}
/** `clip`: a point as the camera sees it, `who`: how surely somebody is there. Leaves `c0` as it is where nobody is, else puts the way of the piece there that the point lies deepest in. */
export const MOVERS_GLSL = `uniform int mn; uniform mat4 mInv; uniform mat4 mWay[${MOST}]; uniform vec4 mA[${MOST}], mB[${MOST}], mWho[${CROWD}], mBox;
  float moved(vec4 clip, float who, inout vec4 c0){ vec4 w4 = mInv * clip; vec3 P = w4.xyz / w4.w; float best = 1.; int k = -1;
    for (int m = 0; m < ${CROWD}; m++) { if (m >= mn) break; vec2 to = P.xz - mWho[m].xy; if (dot(to, to) > mWho[m].z) continue; int i0 = int(mWho[m].w), i1 = i0 + int(fract(mWho[m].w) * 64. + .5);
      for (int i = i0; i < i1; i++) { vec3 a = mA[i].xyz, d = mB[i].xyz - a; float s = clamp(dot(P - a, d) / max(dot(d, d), 1e-6), 0., 1.), e = distance(P, a + d * s) / mA[i].w, kind = mB[i].w; if (e < best && (who >= abs(kind) - .02 || (kind < 0. && s > .5))) { best = e; k = i; } } }
    if (k < 0) return 0.; c0 = mWay[k] * clip; return 1.; }
  uniform int wn; uniform mat4 wInto[${WHOLES}], wWent[${WHOLES}]; uniform float wOnly[${WHOLES}]; uniform vec4 wAll;
  /* (a car, or somebody farther off: the first box the point lies in) */ float rode(vec4 clip, float who, inout vec4 c0){ for (int i = 0; i < ${WHOLES}; i++) { if (i >= wn) break; if (who < wOnly[i]) continue; vec4 q = wInto[i] * clip; vec3 a = abs(q.xyz / q.w); if (max(a.x, max(a.y, a.z)) < 1.) { c0 = wWent[i] * clip; return 1.; } } return 0.; }`;
/** (their places in the program) */
export const moversU = (t: Told, inverse: THREE.Matrix4) => ({ mn: { value: 0 }, mInv: { value: inverse }, mWay: { value: t.way }, mA: { value: t.from }, mB: { value: t.to }, mWho: { value: t.who }, mBox: { value: t.box }, wn: { value: 0 }, wInto: { value: t.into }, wWent: { value: t.went }, wOnly: { value: t.only }, wAll: { value: t.all } });
