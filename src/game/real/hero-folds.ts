// Folds that come and go with the pose. What the two main characters wear lies in folds for as long as a thigh, an arm, an elbow or the
// waist pulls at it, and is smooth again a moment later. The folds are drawn once, when somebody is made, onto one small sheet of heights:
// round the trunk and round one leg, as if the cloth were unrolled (the other side reads it the other way round). Each of its four colours is
// one cause; how strong each is, every picture says anew. On top of that the back of a shirt fills with air on a run and falls together
// after it, its front lies against the body, and the hem of the shorts swings a little late: a few centimetres in the points themselves.
// Sleeves and trouser legs trail the arm and the leg they hang on by half a centimetre to two, and what hangs swings on when they brake, set
// off or turn. (tools: how far, how late and how long is read from the graphics card; targets in briefs/review-30.md)
import * as THREE from "three";
import type { Body } from "./person";

type P2 = [number, number];
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2;

// ---------------------------------------------------------------- the sheet
/** One fold: its cause (0 to 3), how it came about (pulled: a crest with a valley under it; pushed together: a sharp valley between two round crests), from where over where to where, half its width and its height (mm). */
type Fold = [cause: 0 | 1 | 2 | 3, kind: "pull" | "push", from: P2, over: P2, to: P2, wide: number, high: number];
/** Places round the trunk (in turns: 0 in front, 0.25 their left side, 0.5 behind) from how far out they are in front and behind (m). */
const f = (x: number, y: number): P2 => [1.17 * x, y], b = (x: number, y: number): P2 => [0.5 - 1.17 * x, y];
/** round a leg, from its front outwards, in metres on the cloth, for legs `r` thick */
const leg = (r: number) => (m: number, y: number): P2 => [m / (TAU * r), y];

interface Plan { /** the trunk's part and the leg's: from which height to which (m) */ trunk: P2; leg: P2; /** the middle of the trunk (z), how thick the leg is with its cloth */ zc: number; r: number; /** where hip, knee and ankle are at rest: how far out, how high, how far ahead */ axis: [number, number, number][]; T: Fold[]; L: Fold[] }
/* causes on the trunk: the left arm is back, it is forward, the shoulders are turned to their left against the hips, air. On the leg: the thigh comes up, it goes back, the knee bends, nothing of all that. */
const l1 = leg(0.100), l2 = leg(0.090);
const HER: Plan = {
  trunk: [1.08, 1.50], leg: [0.74, 1.05], zc: 0.040, r: 0.100, axis: [[0.096, 0.915, 0.016], [0.118, 0.512, 0.048], [0.128, 0.083, 0.020]],
  T: [
    [0, "pull", f(0.160, 1.340), f(0.126, 1.245), f(0.090, 1.100), 18, 15], [0, "pull", f(0.172, 1.310), f(0.156, 1.215), f(0.144, 1.085), 17, 13], [0, "push", b(0.146, 1.395), b(0.134, 1.318), b(0.144, 1.205), 14, 11], [0, "push", b(0.110, 1.380), b(0.096, 1.300), b(0.104, 1.180), 14, 8],
    [1, "pull", b(0.164, 1.342), b(0.100, 1.300), b(0.010, 1.305), 15, 10], [1, "pull", b(0.164, 1.325), b(0.100, 1.235), b(0.016, 1.140), 18, 16], [1, "pull", b(0.170, 1.300), b(0.134, 1.200), b(0.084, 1.090), 18, 14], [1, "push", f(0.146, 1.395), f(0.134, 1.335), f(0.144, 1.255), 13, 9],
    [2, "pull", b(-0.095, 1.390), b(-0.020, 1.270), b(0.066, 1.120), 18, 13], [2, "pull", b(-0.030, 1.410), b(0.036, 1.295), b(0.112, 1.140), 17, 11], [2, "pull", b(-0.132, 1.285), b(-0.070, 1.185), b(0.010, 1.095), 16, 11], [2, "pull", f(0.130, 1.330), f(0.105, 1.230), f(0.078, 1.110), 12, 6], [2, "pull", f(-0.066, 1.330), f(-0.095, 1.235), f(-0.130, 1.110), 12, 6], [2, "pull", [0.285, 1.300], [0.252, 1.210], [0.218, 1.100], 12, 7], [2, "pull", [-0.215, 1.300], [-0.248, 1.210], [-0.284, 1.100], 12, 7],
    [3, "pull", f(0.090, 1.270), f(0.140, 1.262), [0.262, 1.238], 11, 6], [3, "pull", f(0.085, 1.190), f(0.135, 1.184), [0.268, 1.158], 12, 7], [3, "pull", f(0.085, 1.130), f(0.140, 1.126), [0.262, 1.108], 10, 5], [3, "pull", b(0.040, 1.250), b(0.043, 1.180), b(0.047, 1.090), 15, 6], [3, "pull", b(0.112, 1.260), b(0.115, 1.185), b(0.120, 1.090), 14, 6],
  ],
  L: [
    // (the thigh comes up: one deep crease from the crotch to the hip bone, long lines out over the thigh, the seat drawn tight)
    [0, "push", l1(-0.092, 0.838), l1(-0.020, 0.884), l1(0.078, 0.958), 16, 14], [0, "push", l1(-0.078, 0.888), l1(-0.024, 0.936), l1(0.034, 0.994), 12, 7], [0, "pull", l1(-0.095, 0.822), l1(0.010, 0.832), l1(0.128, 0.884), 17, 11], [0, "pull", l1(-0.085, 0.800), l1(0.005, 0.790), l1(0.100, 0.806), 15, 7], [0, "pull", l1(0.165, 0.952), l1(0.140, 0.880), l1(0.096, 0.800), 16, 8], [0, "pull", l1(0.215, 0.930), l1(0.200, 0.850), l1(0.165, 0.780), 15, 6], [0, "pull", l1(-0.222, 0.900), l1(-0.302, 0.858), l1(-0.425, 0.815), 15, 8], [0, "pull", l1(-0.215, 0.848), l1(-0.296, 0.808), l1(-0.405, 0.775), 14, 8],
    // (it goes back: pushed together under the seat, stretched in front)
    [1, "push", l1(-0.205, 0.848), l1(-0.305, 0.824), l1(-0.425, 0.862), 17, 14], [1, "push", l1(-0.225, 0.808), l1(-0.305, 0.784), l1(-0.395, 0.806), 14, 10], [1, "pull", l1(-0.335, 0.822), l1(-0.250, 0.790), l1(-0.170, 0.795), 13, 6], [1, "pull", l1(-0.240, 0.905), l1(-0.318, 0.886), l1(-0.400, 0.915), 14, 5], [1, "pull", l1(-0.070, 0.880), l1(-0.008, 0.836), l1(0.045, 0.775), 15, 5], [1, "pull", l1(0.085, 0.940), l1(0.080, 0.860), l1(0.060, 0.785), 15, 5],
    // (at rest)
    [3, "push", l1(-0.085, 0.860), l1(-0.030, 0.872), l1(0.045, 0.905), 13, 7], [3, "push", l1(-0.225, 0.838), l1(-0.300, 0.822), l1(-0.380, 0.834), 12, 6], [3, "pull", l1(0.020, 0.850), l1(0.040, 0.800), l1(0.050, 0.752), 15, 5], [3, "pull", l1(0.135, 0.870), l1(0.140, 0.810), l1(0.135, 0.752), 15, 5], [3, "pull", l1(-0.245, 0.850), l1(-0.260, 0.800), l1(-0.255, 0.752), 15, 5], [3, "pull", l1(-0.385, 0.870), l1(-0.380, 0.810), l1(-0.372, 0.752), 15, 5],
  ],
};
const HIS: Plan = {
  trunk: [0.92, 1.62], leg: [0.10, 1.08], zc: 0.028, r: 0.090, axis: [[0.112, 1.014, -0.005], [0.137, 0.552, 0.029], [0.175, 0.094, 0.010]],
  T: [
    [0, "pull", f(0.166, 1.432), f(0.130, 1.300), f(0.086, 1.080), 19, 16], [0, "pull", f(0.178, 1.400), f(0.160, 1.270), f(0.142, 1.040), 18, 14], [0, "pull", f(0.156, 1.440), f(0.100, 1.380), f(0.030, 1.345), 14, 8], [0, "push", b(0.156, 1.470), b(0.140, 1.385), b(0.152, 1.250), 15, 13], [0, "push", b(0.118, 1.462), b(0.098, 1.365), b(0.108, 1.225), 15, 9], [0, "pull", b(0.176, 1.330), b(0.150, 1.230), b(0.120, 1.100), 16, 8],
    [1, "pull", b(0.176, 1.432), b(0.100, 1.385), b(-0.010, 1.395), 16, 11], [1, "pull", b(0.176, 1.412), b(0.108, 1.300), b(0.000, 1.185), 20, 18], [1, "pull", b(0.180, 1.390), b(0.140, 1.262), b(0.074, 1.070), 19, 16], [1, "push", f(0.160, 1.482), f(0.142, 1.412), f(0.152, 1.325), 14, 11], [1, "push", f(0.122, 1.470), f(0.112, 1.410), f(0.118, 1.345), 12, 6],
    [2, "pull", b(-0.112, 1.440), b(-0.022, 1.285), b(0.080, 1.090), 20, 16], [2, "pull", b(-0.036, 1.462), b(0.040, 1.320), b(0.130, 1.130), 19, 13], [2, "pull", b(-0.150, 1.330), b(-0.080, 1.195), b(0.016, 1.045), 18, 13], [2, "pull", f(0.136, 1.370), f(0.095, 1.255), f(0.048, 1.120), 14, 7], [2, "pull", f(-0.042, 1.350), f(-0.082, 1.245), f(-0.130, 1.110), 14, 7], [2, "pull", [0.290, 1.340], [0.252, 1.220], [0.212, 1.060], 14, 8], [2, "pull", [-0.210, 1.340], [-0.248, 1.220], [-0.290, 1.060], 14, 8],
    [3, "pull", f(0.070, 1.352), f(0.130, 1.340), [0.255, 1.322], 11, 5], [3, "pull", f(0.034, 1.258), f(0.115, 1.246), [0.268, 1.206], 13, 8], [3, "pull", f(0.036, 1.176), f(0.115, 1.166), [0.270, 1.128], 13, 8], [3, "pull", f(0.040, 1.096), f(0.120, 1.090), [0.268, 1.062], 12, 7], [3, "pull", b(0.046, 1.230), b(0.050, 1.110), b(0.056, 0.950), 19, 8], [3, "pull", b(0.124, 1.260), b(0.128, 1.130), b(0.134, 0.960), 17, 8],
  ],
  L: [
    [0, "push", l2(-0.085, 0.905), l2(-0.012, 0.958), l2(0.082, 1.040), 16, 14], [0, "push", l2(-0.070, 0.962), l2(-0.020, 1.006), l2(0.034, 1.062), 12, 7], [0, "pull", l2(-0.090, 0.892), l2(0.020, 0.905), l2(0.140, 0.972), 17, 11], [0, "pull", l2(-0.080, 0.868), l2(0.012, 0.842), l2(0.120, 0.862), 18, 8], [0, "pull", l2(-0.055, 0.850), l2(0.005, 0.770), l2(0.030, 0.650), 17, 6], [0, "pull", l2(0.150, 0.965), l2(0.120, 0.850), l2(0.062, 0.700), 18, 7], [0, "pull", l2(-0.200, 0.985), l2(-0.268, 0.935), l2(-0.372, 0.880), 16, 7], [0, "pull", l2(-0.185, 0.915), l2(-0.262, 0.850), l2(-0.345, 0.760), 17, 8], [0, "pull", l2(0.262, 0.870), l2(0.212, 0.780), l2(0.150, 0.690), 17, 6],
    [1, "push", l2(-0.178, 0.912), l2(-0.272, 0.888), l2(-0.392, 0.930), 16, 13], [1, "push", l2(-0.205, 0.868), l2(-0.290, 0.835), l2(-0.372, 0.862), 13, 8], [1, "pull", l2(-0.300, 0.885), l2(-0.225, 0.835), l2(-0.135, 0.828), 14, 7], [1, "pull", l2(-0.040, 1.010), l2(0.000, 0.900), l2(0.010, 0.770), 18, 5], [1, "pull", l2(0.080, 0.990), l2(0.075, 0.880), l2(0.048, 0.760), 17, 5],
    // (the knee bends: one deep crease in its hollow, zigzags above and below it, long lines from it round to the front of thigh and shin, loose pipes underneath)
    [2, "push", l2(-0.098, 0.585), l2(-0.283, 0.545), l2(-0.470, 0.580), 15, 15], [2, "push", l2(-0.180, 0.655), l2(-0.268, 0.606), l2(-0.372, 0.618), 13, 10], [2, "push", l2(-0.225, 0.712), l2(-0.312, 0.664), l2(-0.405, 0.655), 14, 7], [2, "push", l2(-0.385, 0.488), l2(-0.300, 0.506), l2(-0.190, 0.478), 13, 10], [2, "push", l2(-0.345, 0.430), l2(-0.262, 0.446), l2(-0.160, 0.412), 14, 7],
    [2, "pull", l2(0.172, 0.572), l2(0.105, 0.622), l2(0.026, 0.735), 17, 11], [2, "pull", l2(0.178, 0.545), l2(0.108, 0.486), l2(0.030, 0.372), 17, 11], [2, "pull", l2(0.190, 0.600), l2(0.150, 0.690), l2(0.118, 0.800), 17, 7], [2, "pull", l2(-0.160, 0.575), l2(-0.105, 0.630), l2(-0.045, 0.722), 16, 9], [2, "pull", l2(-0.166, 0.542), l2(-0.112, 0.482), l2(-0.060, 0.395), 16, 9], [2, "pull", l2(-0.262, 0.425), l2(-0.290, 0.330), l2(-0.272, 0.225), 18, 8], [2, "pull", l2(-0.240, 0.800), l2(-0.282, 0.725), l2(-0.262, 0.650), 17, 7],
    // (at rest: a little of it behind the knee and at the crotch, slow diagonals, and the break over the shoe)
    [3, "push", l2(-0.205, 0.578), l2(-0.290, 0.556), l2(-0.392, 0.574), 13, 7], [3, "push", l2(-0.190, 0.532), l2(-0.270, 0.520), l2(-0.350, 0.542), 12, 5], [3, "pull", l2(-0.088, 0.905), l2(-0.036, 0.850), l2(0.018, 0.742), 17, 5], [3, "push", l2(-0.092, 0.935), l2(-0.040, 0.945), l2(0.026, 0.972), 12, 6], [3, "pull", l2(0.140, 0.450), l2(0.066, 0.372), l2(-0.032, 0.312), 18, 6], [3, "pull", l2(-0.270, 0.350), l2(-0.200, 0.282), l2(-0.108, 0.236), 17, 6], [3, "pull", l2(0.282, 0.690), l2(0.220, 0.640), l2(0.150, 0.622), 16, 4],
    [3, "push", l2(0.118, 0.232), l2(0.024, 0.196), l2(-0.082, 0.214), 14, 9], [3, "push", l2(0.048, 0.166), l2(-0.050, 0.142), l2(-0.150, 0.168), 13, 10], [3, "push", l2(0.262, 0.186), l2(0.180, 0.160), l2(0.092, 0.172), 13, 8], [3, "push", l2(-0.180, 0.204), l2(-0.268, 0.172), l2(-0.362, 0.196), 13, 8], [3, "push", l2(-0.205, 0.150), l2(-0.290, 0.134), l2(-0.380, 0.152), 11, 6],
  ],
};
/** soft noise over a sheet, -1 to 1: no fold is a ruler's line */
const waver = (x: number, y: number, z: number) => (Math.sin(x * 2.3 + y * 1.1 + z) + Math.sin(y * 2.9 - x * 1.7 + z * 2.1) + Math.sin(x * 4.7 + y * 3.9 + z * 3.3) * 0.5) / 2.5;

/** where the two parts lie on the sheet (rows), and how it is read */
interface Laid { w: number; h: number; rows: [number, number]; from: [number, number]; per: number }
const lay = (P: Plan, pc: boolean): Laid => { const w = pc ? 512 : 256, per = w / 1.0, a = Math.ceil((P.trunk[1] - P.trunk[0]) * per), c = Math.ceil((P.leg[1] - P.leg[0]) * per); return { w, h: a + c + 6, rows: [a, c], from: [1, a + 5], per }; };
function sheetOf(P: Plan, pc: boolean): THREE.DataTexture {
  const S = lay(P, pc), H = new Float32Array(S.w * S.h * 4);
  [P.T, P.L].forEach((list, part) => { const y0 = (part ? P.leg : P.trunk)[0], round = part ? TAU * P.r : 1, top = S.from[part] + S.rows[part]; list.forEach(([cause, kind, A, B, C, wide, high], k) => {
    // the line, a little uneven, in metres on the cloth
    const n = 20, X: number[] = [], Y: number[] = [], w = wide / 1000, z = k * 1.7 + part * 5; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, x = (u * u * A[0] + 2 * u * t * B[0] + t * t * C[0]) * round, y = u * u * A[1] + 2 * u * t * B[1] + t * t * C[1]; X.push(x + 0.0045 * waver(x * 17, y * 17, z)); Y.push(y + 0.0045 * waver(y * 17, x * 17, z + 4)); }
    const m = w * 2.9, i0 = Math.floor(((Math.min(...X) - m) / round + 0.5) * S.w), i1 = Math.ceil(((Math.max(...X) + m) / round + 0.5) * S.w), j0 = Math.max(S.from[part] - 1, Math.floor((Math.min(...Y) - m - y0) * S.per) + S.from[part]), j1 = Math.min(top, Math.ceil((Math.max(...Y) + m - y0) * S.per) + S.from[part]);
    for (let j = j0; j <= j1; j++) { let was = -1; for (let i = i0; i <= i1; i++) {
      const x = ((i + 0.5) / S.w - 0.5) * round, y = (j + 0.5 - S.from[part]) / S.per + y0; let d = 9, t = 0, side = 1, at = 0; for (let q = was < 0 ? 0 : Math.max(0, was - 3), end = was < 0 ? n : Math.min(n, was + 4); q < end; q++) { /* (the nearest piece of the line is close to that of the point before) */ const ax = X[q], ay = Y[q], ex = X[q + 1] - ax, ey = Y[q + 1] - ay, o = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1), px = x - ax - ex * o, py = y - ay - ey * o, e = px * px + py * py; if (e < d) { d = e; at = q; t = (q + o) / n; side = ex * (y - ay) - ey * (x - ax) > 0 ? 1 : -1; } }
      was = at; if (d > m * m) continue; const own = w * (kind === "pull" ? 0.78 + 0.44 * t : 1 - 0.3 * Math.abs(2 * t - 1)), e = (Math.sqrt(d) * side) / own; let h = 0;
      if (kind === "pull") h = (Math.exp(-e * e * (e > 0 ? 0.80 : 1.5)) - 0.52 * Math.exp(-(((e + 1.5) / 0.62) ** 2))) * ss(-0.02, 0.40, t) * ss(1.02, 0.48, t); else h = (0.62 * Math.exp(-(((Math.abs(e) - 1.12) / 0.56) ** 2)) - Math.exp(-((e / 0.44) ** 2))) * ss(0, 0.26, t) * ss(1, 0.70, t);
      if (h) H[(j * S.w + (((i % S.w) + S.w) % S.w)) * 4 + cause] += (h * high) / 10;
    } } }); });
  const half = new Uint16Array(H.length); for (let i = 0; i < H.length; i++) if (H[i]) half[i] = THREE.DataUtils.toHalfFloat(H[i]);
  const t = new THREE.DataTexture(half, S.w, S.h, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- in the shader
const n4 = (x: number) => x.toFixed(4);
export interface FoldCode { vert: string; move: string; /** after the bones, before the shirt is kept off the thighs */ lift: string; posed: string; late: string; frag: string; /** the relief of trunk and leg, to be put where each fabric is drawn */ trunk: string; leg: string; sleeve: string }
export function foldCode(man: boolean, pc: boolean): FoldCode {
  const P = man ? HIS : HER, S = lay(P, pc), row = (part: 0 | 1) => `(p.y - ${n4((part ? P.leg : P.trunk)[0])}) * ${n4(S.per / S.h)} + ${n4(S.from[part] / S.h)}`, mm = n4(S.per / S.h), [h, k, a] = P.axis, yard = (i: 0 | 2) => `mix(${n4(h[i])} + (${n4(h[1])} - p.y) * ${n4((k[i] - h[i]) / (h[1] - k[1]))}, ${n4(k[i])} + (${n4(k[1])} - p.y) * ${n4((a[i] - k[i]) / (k[1] - a[1]))}, step(p.y, ${n4(k[1])}))`;
  // (where a place on the body lies on the sheet: it wanders a little, on each side in its own way, or both legs would be each other's mirror; and how high the cloth is there now, in cm)
  const READ = `uniform highp sampler2D uFold; uniform vec4 uArm; uniform vec4 uWaist;
    vec2 yard(vec3 p){ return vec2(abs(p.x) - (${yard(0)}), p.z - (${yard(2)})); }
    vec2 legAt(vec3 p){ float s = p.x > 0. ? 1. : -1.; vec2 r = yard(p); float a = atan(r.x, r.y); return vec2(a * .1591549 + .5 + .011 * sin(p.y * 21. + s * 1.7) + .006 * sin(p.y * 47. - s * 2.), ${row(1)} + (.0065 * sin(a * 2. + s * 2.1 + p.y * 9.) + .0030 * sin(a * 5. - s)) * ${mm}); }
    vec4 legNow(vec3 p){ vec4 l = p.x > 0. ? vec4(uLeg.x, uLeg.z, uLag.z, 0.) : vec4(uLeg.y, uLeg.w, uLag.w, 0.); l.w = 1. - .62 * max(l.x, max(l.y, l.z)); return l * smoothstep(.002, .016, abs(p.x)); }
    vec2 trunkAt(vec3 p){ float a = atan(p.x, p.z - ${n4(P.zc)}); return vec2(a * .1591549 + .5 + .0050 * sin(p.y * 19. + 1.) + .0028 * sin(p.y * 43. + 2.), ${row(0)} + .0060 * sin(a * 3. + p.y * 11.) * ${mm}); }
    float trunkNow(vec2 at){ return dot(texture2D(uFold, at), vec4(uArm.x, uArm.z, max(uWaist.x, 0.), uWaist.w)) + dot(texture2D(uFold, vec2(1. - at.x, at.y)), vec4(uArm.y, uArm.w, max(-uWaist.x, 0.), uWaist.w)); }`;
  // (computers read the slope itself, from three places: near by, the corners of the sheet's own points would show)
  const tone = `{ float v_ = max(-h * k_, 0.); diffuseColor.rgb *= 1. + ${man ? ".06" : ".09"} * clamp(h * k_, 0., 1.3) - vec3(.50, .54, .55) * v_ / (v_ + ${man ? ".50" : ".28"}); }`;
  return {
    vert: "attribute float aG; uniform vec4 uAir; uniform vec4 uLeg; uniform vec4 uLag; uniform vec4 uSwing; uniform vec3 uLimb[6];" + (pc ? READ : " uniform highp vec4 uWaist;") + `
      /* how much of a point goes with this bone and the same one on the right */ vec2 on2(float b){ return vec2(dot(vec4(equal(skinIndex, vec4(b))), skinWeight), dot(vec4(equal(skinIndex, vec4(b + 8.))), skinWeight)); }
      /* how far the back stands off (m), by its place */ float puff(vec2 p){ float hm = ${man ? "smoothstep(1.170, .950, p.y)" : "smoothstep(1.270, 1.095, p.y)"}; float y = clamp((${man ? "1.500" : "1.400"} - p.y) / ${man ? ".540" : ".310"}, 0., 1.15), x = p.x / ${man ? ".190" : ".165"}; return hm * ${man ? "(.0062 * sin(p.x * 47. + .9) + .0036 * sin(p.x * 83. + 2.4))" : "(.0066 * sin(p.x * 51. + 1.7) + .0040 * sin(p.x * 92. + .4))"} + uAir.x * smoothstep(.06, .62, y) * (1. - .30 * smoothstep(.74, 1.1, y)) * max(0., 1. - x * x) * (1. + y * (.15 * sin(uAir.z - p.y * 26. + p.x * 7.) + .11 * sin(uAir.z * 1.37 - p.y * 15. - p.x * 13. + 1.3))); }`,
    move: `float moved_ = 0.; if (aG > 0.) { vec3 D = vec3(0.), out_ = normalize(vec3(position.x, 0., position.z - ${n4(P.zc)}));
      if (${man ? "(aK.x > 3.5 && aK.x < 4.5) || aK.x > 9.5" : "aK.x < 1.5"}) { vec2 arm2 = on2(7.); float body_ = 1. - clamp(arm2.x + arm2.y, 0., 1.);
        /* its back fills with air */ float bk = smoothstep(${n4(P.zc - 0.010)}, ${n4(P.zc - 0.060)}, position.z); if (bk > 0.) { vec2 p = position.xy; float o = puff(p), ox = (puff(p + vec2(.004, 0.)) - o) * 250. * bk, oy = (puff(p + vec2(0., .004)) - o) * 250. * bk; D.z -= o * bk; D.y += o * bk * .16; vNormal = normalize(normalMatrix * (skinMatrix * vec4(normal - vec3(ox, oy, 0.) * step(0., -normal.z), 0.)).xyz); }
        /* its front lies against the body */ float fr = smoothstep(${n4(P.zc - 0.020)}, ${n4(P.zc + 0.050)}, position.z) * uAir.y * body_; ${man ? "D -= out_ * fr * smoothstep(1.330, 1.200, position.y) * smoothstep(1.085, 1.150, position.y) * .026; /* (over the belt it stays outside) */" : "D += vec3(sign(position.x) * .014, 0., -.018) * fr * smoothstep(1.380, 1.130, position.y) * smoothstep(.190, .060, abs(position.x));"}
        /* what hangs swings on when they brake, set off or turn; in a run the hem's edge flutters */ float hw = ${man ? "smoothstep(1.170, .960, position.y)" : "smoothstep(1.310, 1.095, position.y)"} * body_; D += (uSwing.xyz + uSwing.w * vec3(.0035 * sin(uAir.z * 1.7 + position.z * 31.), 0., .0045 * sin(uAir.z * 1.9 - position.x * 24.))) * hw * hw;${pc ? " /* (the points follow the folds, so that the outline has them, too) */ D += out_ * clamp(trunkNow(trunkAt(position)), -1.2, 1.4) * .0062 * body_;" : ""} }
      ${man ? (pc ? "else if (aK.x > 4.5 && aK.x < 5.5) { vec2 r_ = yard(position); out_ = normalize(vec3(r_.x * (position.x > 0. ? 1. : -1.), 0., r_.y)); D += out_ * clamp(dot(texture2D(uFold, legAt(position)), legNow(position)), -1.2, 1.4) * .0075; }" : "") : `else if (aK.x > 2.5 && position.y < .905) { /* the leg of her shorts: in front it stands off a thigh that comes up, behind it is drawn up over the seat; all of it swings a little late */ bool l = position.x > 0.; float w = smoothstep(.890, .765, position.y), up = l ? uLeg.x : uLeg.y, lag = l ? uLag.x : uLag.y; vec2 c = vec2(${n4(h[0])}, ${n4(h[2])}) + (${n4(h[1])} - position.y) * vec2(${n4((k[0] - h[0]) / (h[1] - k[1]))}, ${n4((k[2] - h[2]) / (h[1] - k[1]))}); out_ = normalize(vec3((abs(position.x) - c.x) * (l ? 1. : -1.), 0., position.z - c.y)); float fr = smoothstep(-.35, .65, out_.z);
        D = vec3(0., .004, .013) * up * w * fr + vec3(0., .017, -.006) * up * w * (1. - fr) + (vec3(0., 0., lag) + .45 * uSwing.xyz) * w * w;${pc ? " D += out_ * clamp(dot(texture2D(uFold, legAt(position)), legNow(position)), -1.2, 1.4) * .0055 * smoothstep(.905, .880, position.y);" : ""} }`}
      /* (never into what is under it) */ float in_ = dot(D, out_), most = -max(0., aG - ${man ? ".0065" : ".0050"}); if (in_ < most) D += out_ * (most - in_); moved_ = length(D) * step(dot(D, out_), 0.); transformed += D; }`,
    // (his shirt lies on his thighs in front: one that comes up takes it along as far as it takes the trousers underneath, which hang on the thigh twice as much; left to itself the hem had stayed inside them)
    lift: man ? `if (aS >= 0. && position.z > -.03 && position.y < 1.14 && abs(position.x) < .24 && ((aK.x > 9.5 && aK.x < 10.5) || (aK.x > 3.5 && aK.x < 4.5))) { vec2 dw = max(vec2(0.), 1.08 * smoothstep(1.14, .90, position.y) * smoothstep(vec2(-.03), vec2(.13), vec2(position.x, -position.x)) - on2(10.)) * smoothstep(0., .8, uLeg.xy) * smoothstep(-.03, .03, position.z);
      if (dw.x + dw.y > 0.) { mat4 B_ = getBoneMatrix(0.), T_ = (getBoneMatrix(10.) - B_) * dw.x + (getBoneMatrix(18.) - B_) * dw.y; transformed += (bindMatrixInverse * vec4((T_ * (bindMatrix * vec4(position, 1.))).xyz, 0.)).xyz; vec3 n_ = mat3(bindMatrixInverse) * (mat3(T_) * (mat3(bindMatrix) * normal)); objectNormal += n_; vNormal = normalize(vNormal + normalMatrix * n_); /* (over the belt, too: both its sides the same way) */ vec3 o_ = normalize(vec3(position.x * .6, 0., position.z - ${n4(P.zc)})); transformed += normalize(mat3(skinMatrix) * o_ + mat3(bindMatrixInverse) * (mat3(T_) * (mat3(bindMatrix) * o_))) * min(.022, .075 * (dw.x + dw.y)); } }` : "",
    // (after the bones, so in the figure's own room: the cloth of a sleeve, a thigh, a shin stays a little behind the limb, as far as there is room for it: pressed on where it comes from, off where it goes)
    posed: `if (aG > 0. && ${man ? "aK.x > 3.5 && aK.x < 5.5" : "aK.x < 1.5"}) { vec2 a2 = on2(7.); vec3 D = (uLimb[0] * a2.x + uLimb[1] * a2.y) * ${man ? "smoothstep(1.440, 1.350, position.y)" : "smoothstep(1.390, 1.290, position.y)"}; ${man ? "vec2 f2 = on2(8.), t2 = on2(10.), c2 = on2(11.); D += .45 * (uLimb[0] * f2.x + uLimb[1] * f2.y) + (uLimb[2] * t2.x + uLimb[3] * t2.y) * smoothstep(.960, .640, position.y) + (uLimb[4] * c2.x + uLimb[5] * c2.y) * mix(.70, 1., smoothstep(.100, .260, position.y));" : ""}
      vec3 n_ = normalize(objectNormal); float in_ = dot(D, n_), most = -max(0., aG - .0045); if (in_ < most) D += n_ * (most - in_); moved_ = max(moved_, max(0., -in_)); transformed += D; }`,
    late: "vOwn.z -= moved_ * .22;" + (man && !pc ? " /* (phones: their shade is drawn from a coarser body, which sticks out of this one where a knee or an elbow is bent sharply) */ if (aK.x > 3.5 && aK.x < 5.5) { bool l_ = position.x > 0.; vOwn.z -= aK.x > 4.5 ? .0044 * (l_ ? uLag.z : uLag.w) * smoothstep(.190, .050, abs(position.y - .552)) : .0016 * (l_ ? uWaist.y : uWaist.z) * smoothstep(.215, .235, abs(position.x)) * smoothstep(.140, .040, abs(position.y - 1.198)); }" : ""),
    frag: "uniform vec4 uLeg; uniform vec4 uLag; vec2 gFold = vec2(0.);" + READ,
    trunk: `{ vec2 at = trunkAt(vB); float k_ = ${man ? "step(1.5, pcs) * step(pcs, 9.5)" : "step(pcs, 9.5) * smoothstep(.215, .185, abs(vB.x))"}, h = trunkNow(at); still_ = 1. - .55 * uWaist.w;
      ${pc ? `{ const float e = ${n4(1.4 / S.w)}, ey = ${n4(1.4 / S.h)}; vec2 dx = dFdx(at), dy = dFdy(at); dx.x = fract(dx.x + .5) - .5; dy.x = fract(dy.x + .5) - .5; vec2 st = vec2(trunkNow(at + vec2(e, 0.)) - h, trunkNow(at + vec2(0., ey)) - h) / vec2(e, ey); gFold += vec2(dot(st, dx), dot(st, dy)) * .010 * k_; }` : "gRel += h * .010 * k_;"} ${tone} }`,
    leg: `{ vec2 at = legAt(vB); vec4 l_ = legNow(vB); float k_ = 1., h = dot(texture2D(uFold, at), l_); still_ = 1. - .65 * max(l_.x, l_.y);
      ${pc ? `{ const float e = ${n4(1.4 / S.w)}, ey = ${n4(1.4 / S.h)}; vec2 dx = dFdx(at), dy = dFdy(at); dx.x = fract(dx.x + .5) - .5; dy.x = fract(dy.x + .5) - .5; vec2 st = vec2(dot(texture2D(uFold, at + vec2(e, 0.)), l_) - h, dot(texture2D(uFold, at + vec2(0., ey)), l_) - h) / vec2(e, ey); gFold += vec2(dot(st, dx), dot(st, dy)) * .010; }` : "gRel += h * .010;"} ${tone} }`,
    // (his sleeves, by numbers: creases that run together at the inside of a bent elbow, and slanting ones above it)
    sleeve: man ? `if (pcs < 1.5) { float sg = vB.x > 0. ? 1. : -1., bd = sg > 0. ? uWaist.y : uWaist.z, sw = sg > 0. ? max(uArm.x, uArm.z) : max(uArm.y, uArm.w); vec3 e = vec3(.261 * sg, 1.198, .008), ax = vec3(.2166 * sg, -.9756, -.0368), d = vB - e; float s = dot(d, ax); vec3 r_ = d - ax * s; float an = abs(atan(r_.x * sg, r_.z) + .15), wb = pn(vB.xy * 27. + sg * 3.) - .5, t_ = s + .005 * wb, f = 0.;
      /* (three deep ones fan out from the crook round to the back of the elbow, each as long and as steep as it likes) */ vec3 c_ = t_ - vec3(.003 + .010 * sg * an * .4, -.021 - .024 * an, .023 + .019 * an) - .0045 * sin(an * vec3(2.9, 2.1, 2.5) + vec3(sg, 2. - sg, 4.)), w_ = vec3(.0066, .0060, .0056) * (1. + .45 * an), e_ = c_ / w_; f = bd * dot((.62 * exp(-pow((abs(e_) - 1.15) / .58, vec3(2.))) - exp(-pow(e_ / .46, vec3(2.)))) * smoothstep(vec3(2.35, 1.75, 1.60), vec3(.70, .35, .30), vec3(an)), vec3(1.15, .95, .85));
      /* (above it long slanting ones, as the arm swings) */ float up_ = smoothstep(-.235, -.165, s) * smoothstep(-.020, -.075, s), w1 = fract(s * 13. + r_.z * 9.5 + r_.x * sg * 5. + wb * .55 + .3) - .5; f += (.30 + .70 * sw) * up_ * (.75 * exp(-pow((w1 - .10) / .15, 2.)) - .80 * exp(-pow((w1 + .13) / .085, 2.))) * (.55 + .9 * pn(vB.xy * 9. + sg * 5.)); gRel += f * .0088; { float d_ = max(-f, 0.); diffuseColor.rgb *= 1. + .06 * max(f, 0.) - vec3(.50, .54, .55) * d_ / (d_ + .50); } }`
      // (hers: from the armpit slanting out to the sleeve's edge)
      : `if (abs(vB.x) > .150 && vB.y < 1.400 && vB.y > 1.200 && pcs < 9.5) { float sg = vB.x > 0. ? 1. : -1., sw = sg > 0. ? max(uArm.x, uArm.z) : max(uArm.y, uArm.w); vec3 d = vB - vec3(.160 * sg, 1.347, .024), ax = vec3(.1938 * sg, -.9806, -.0237); float s = dot(d, ax); vec3 r_ = d - ax * s; float wb = pn(vB.xy * 25. + sg * 3.) - .5, w1 = fract(s * 11. - r_.z * 13. + r_.x * sg * 6. + wb * .5) - .5, f = (.45 + .75 * sw) * smoothstep(-.02, .035, s) * smoothstep(.150, .180, abs(vB.x)) * (.75 * exp(-pow((w1 - .10) / .15, 2.)) - .80 * exp(-pow((w1 + .13) / .085, 2.))) * (.5 + .9 * pn(vB.xy * 11. + sg * 5.)); gRel += f * .0072; { float d_ = max(-f, 0.); diffuseColor.rgb *= 1. + .08 * max(f, 0.) - vec3(.55, .56, .55) * d_ / (d_ + .42); } }`,
  };
}

// ---------------------------------------------------------------- how far each point can go inwards
/** The room between cloth and skin (m) for everything of these fabrics; what lies on them (a placket, a button) gets the room of the cloth under it, or it would sink into it. */
export function roomUnder(g: THREE.BufferGeometry, body: Body, main: (fabric: number, piece: number, y: number) => boolean, on: (fabric: number, piece: number, y: number) => boolean) {
  const p = g.getAttribute("position"), K = g.getAttribute("aK"), G = new Float32Array(p.count), C = 0.03, key = (x: number, y: number, z: number) => (Math.floor(x / C) + 512) * 1048576 + (Math.floor(y / C) + 512) * 1024 + Math.floor(z / C) + 512, net = (n: number, at: (i: number, c: number) => number, use: (i: number) => boolean) => { const m = new Map<number, number[]>(); for (let i = 0; i < n; i++) { if (!use(i)) continue; const k = key(at(i, 0), at(i, 1), at(i, 2)), l = m.get(k); if (l) l.push(i); else m.set(k, [i]); } return m; };
  const near = (m: Map<number, number[]>, at: (i: number, c: number) => number, x: number, y: number, z: number) => { let d = 1, v = -1; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const i of m.get(key(x + a * C, y + b * C, z + c * C)) ?? []) { const e = (at(i, 0) - x) ** 2 + (at(i, 1) - y) ** 2 + (at(i, 2) - z) ** 2; if (e < d) { d = e; v = i; } } return v; };
  const B = body.p, N = body.n, skinAt = (i: number, c: number) => B[i * 3 + c], skin = net(body.s.n, skinAt, () => true), clothAt = (i: number, c: number) => (c ? (c === 1 ? p.getY(i) : p.getZ(i)) : p.getX(i)), what = (i: number, f: typeof main) => f(Math.round(K.getX(i)), Math.round(K.getY(i)), p.getY(i));
  for (let i = 0; i < p.count; i++) if (what(i, main)) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = near(skin, skinAt, x, y, z); G[i] = v < 0 ? 0.034 : clamp((x - B[v * 3]) * N[v * 3] + (y - B[v * 3 + 1]) * N[v * 3 + 1] + (z - B[v * 3 + 2]) * N[v * 3 + 2], 0.001, 0.034); }
  const under = net(p.count, clothAt, (i) => G[i] > 0); for (let i = 0; i < p.count; i++) if (!G[i] && what(i, on)) { const v = near(under, clothAt, p.getX(i), p.getY(i), p.getZ(i)); if (v >= 0) G[i] = -G[v]; } for (let i = 0; i < G.length; i++) G[i] = Math.abs(G[i]); g.setAttribute("aG", new THREE.BufferAttribute(G, 1));
}

// ---------------------------------------------------------------- how strong each is
const THIGH = 10, CLA = 6, UP = 7, LOW = 8, CALF = 11, FOOT = 12, SIDE = 8, q1 = new THREE.Quaternion(), v1 = new THREE.Vector3();
/** All it needs of whoever moves them (hero-move.ts): the bones' turns against the one before, the joints at rest, and where they are now in the figure's own room. */
interface Moved { L: THREE.Quaternion[]; rest: THREE.Vector3[]; P: THREE.Vector3[] }
/** Something light on a soft spring that is pulled along by `to`: how far it is behind. `w`: how quick the spring is (rad/s), `z`: how soon it comes to rest (1: without going over the mark). */
class Trail {
  private y = new THREE.Vector3(); private v = new THREE.Vector3(); private on = false; readonly off = new THREE.Vector3();
  constructor(private w: number, private z: number) {}
  /** `turned`: how far the figure's own room has turned since the last time (rad): what hangs doesn't know of that yet */
  follow(to: THREE.Vector3, dt: number, turned: number) {
    const { y, v, w, z } = this; if (!this.on || y.distanceToSquared(to) > 1.5) { this.on = true; y.copy(to); v.set(0, 0, 0); } if (turned) { y.applyAxisAngle(UPW, -turned); v.applyAxisAngle(UPW, -turned); }
    for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.012)), d = dt / n; i < n; i++) { v.x += ((to.x - y.x) * w * w - v.x * 2 * z * w) * d; v.y += ((to.y - y.y) * w * w - v.y * 2 * z * w) * d; v.z += ((to.z - y.z) * w * w - v.z * 2 * z * w) * d; y.addScaledVector(v, d); }
    return this.off.copy(y).sub(to);
  }
}
const UPW = new THREE.Vector3(0, 1, 0), v2 = new THREE.Vector3();
/** never further than `most` (m), and softly towards it */
const within = (o: THREE.Vector3, most: number) => { const l = o.length(); return l > 1e-7 ? o.multiplyScalar((most * Math.tanh(l / most)) / l) : o; };
export class Folds {
  /** for the skin under the shorts: 1 (no sun gets there), and how far her legs are apart (0 to 1) */ readonly under = { value: new THREE.Vector2(1, 0) };
  readonly uniforms: { uFold: THREE.IUniform<THREE.Texture>; uArm: THREE.IUniform<THREE.Vector4>; uLeg: THREE.IUniform<THREE.Vector4>; uLag: THREE.IUniform<THREE.Vector4>; uWaist: THREE.IUniform<THREE.Vector4>; uAir: THREE.IUniform<THREE.Vector4>; uSwing: THREE.IUniform<THREE.Vector4>; uLimb: THREE.IUniform<THREE.Vector3[]> };
  /** elbows, knees, shins, left and right; the whole figure's speed */ private limbs = [0, 1, 2].flatMap((k) => [0, 1].map(() => new Trail(k ? 11 : 11.5, 0.46))); private whole = new Trail(11.5, 0.35);
  private late = [{ a: 0, v: 0, on: false }, { a: 0, v: 0, on: false }]; private fill = 0; private vFill = 0; private press = 0; private time = 0;
  constructor(readonly man: boolean, pc: boolean) { const V4 = () => ({ value: new THREE.Vector4() }); this.uniforms = { uFold: { value: sheetOf(man ? HIS : HER, pc) }, uArm: V4(), uLeg: V4(), uLag: V4(), uWaist: V4(), uAir: V4(), uSwing: V4(), uLimb: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) } }; }
  /** `sp`: how fast they go (m/s); `foot`: on their own feet (in a car they lean against a seat); `fall`: how fast they come down (m/s); `turn`: how quickly they turn (rad/s) */
  update(dt: number, M: Moved, sp: number, foot: boolean, fall: number, turn_ = 0) {
    const { uArm, uLeg, uLag, uWaist, uAir, uSwing, uLimb } = this.uniforms, L = M.L, go = ss(0.4, 2.0, sp), A = [0, 0], F = [0, 0], U = [0, 0], B = [0, 0], K = [0, 0], E = [0, 0], S = [0, 0];
    for (const s of [0, 1]) { const o = s * SIDE;
      // the thigh against the hips: how far it has come up (rad)
      const r = M.rest[CALF + o], up0 = Math.atan2(r.z, -r.y); v1.copy(r).applyQuaternion(L[THIGH + o]); const up = Math.atan2(v1.z, -v1.y) - up0; U[s] = ss(0.16, 1.0, up); B[s] = ss(0.20, -0.16, up) * go; K[s] = ss(0.35, 1.6, 2 * Math.acos(Math.min(1, Math.abs(L[CALF + o].w))));
      // the arm against the chest: forward or back; the elbow
      v1.copy(M.rest[LOW + o]).applyQuaternion(q1.copy(L[CLA + o]).multiply(L[UP + o])); const fore = Math.atan2(v1.z, -v1.y); F[s] = ss(0.18, 0.95, fore); A[s] = ss(0.14, 0.85, -fore); E[s] = ss(0.35, 1.35, 2 * Math.acos(Math.min(1, Math.abs(L[LOW + o].w))));
      // the hem comes after the thigh, on a spring
      const q = this.late[s]; if (!q.on) { q.on = true; q.a = up; } for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.012)), d = dt / n; i < n; i++) { q.v += ((up - q.a) * 520 - q.v * 30) * d; q.a += q.v * d; } S[s] = 0.012 * Math.tanh(((q.a - up) * 0.050) / 0.012);
    }
    q1.copy(L[1]).multiply(L[2]).multiply(L[3]); v1.set(0, 0, 1).applyQuaternion(q1); const tw = clamp(Math.atan2(v1.x, v1.z) / 0.36, -1, 1), turn = Math.sign(tw) * ss(0.10, 0.95, Math.abs(tw));
    // air: the back fills within a quarter of a second and falls together, once over the mark, within half a second
    const want = foot ? Math.max(ss(2.3, 6.4, sp), 0.6 * ss(1.0, 4.0, fall)) : 0; this.time += dt * (5 + 3.4 * Math.min(7, sp)); for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.012)), d = dt / n; i < n; i++) { this.vFill += ((want - this.fill) * (want > this.fill ? 90 : 190) - this.vFill * (want > this.fill ? 15 : 17)) * d; this.fill += this.vFill * d; } this.press += (want - this.press) * (1 - Math.exp(-dt * 9)); const fill = Math.max(0, this.fill);
    // sleeves and legs of cloth: a little behind their limb, and in a run the air holds them back
    const air = foot ? ss(2.2, 7, sp) : 0; this.limbs.forEach((t, i) => { const s = i % 2, k = i >> 1, o = s * SIDE, P = M.P; v2.copy(P[k ? CALF + o : LOW + o]); if (k === 2) v2.lerp(P[FOOT + o], 0.5); const f = t.follow(v2, dt, turn_ * dt).multiplyScalar(k ? 0.026 : 0.038); f.z -= (k ? 0.007 : 0.005) * air; within(uLimb.value[i].copy(f), k ? 0.019 : 0.015); });
    // and all that hangs goes on for a moment with the speed it had
    { const w = this.whole.follow(v2.set(0, 0, foot ? sp : 0), dt, turn_ * dt); v1.copy(w).multiplyScalar(this.man ? 0.050 : 0.052); v1.y = 0; within(v1, 0.045); uSwing.value.set(v1.x, 0.30 * v1.length(), v1.z, air); }
    this.under.value.y = Math.abs(U[0] - U[1]); uArm.value.set(A[0], A[1], F[0], F[1]); uLeg.value.set(U[0], U[1], B[0], B[1]); uLag.value.set(S[0], S[1], K[0], K[1]); uWaist.value.set(turn, E[0], E[1], Math.min(1, fill)); uAir.value.set(fill * (this.man ? 0.085 : 0.034), this.press, this.time % (TAU * 100), 0);
  }
  dispose() { this.uniforms.uFold.value.dispose(); }
}
