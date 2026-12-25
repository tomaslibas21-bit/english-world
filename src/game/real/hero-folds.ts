// Folds that come and go with the pose. What the two main characters wear lies in folds for as long as a thigh, an arm, an elbow or the
// waist pulls at it, and is smooth again a moment later. The folds are drawn once, when somebody is made, onto one small sheet of heights:
// round the trunk and round one leg, as if the cloth were unrolled (the other side reads it the other way round). Each of its four colours is
// one cause; how strong each is, every picture says anew. On top of that the back of a shirt fills with air on a run and falls together
// after it, its front lies against the body, and the hem of the shorts swings a little late: a few centimetres in the points themselves.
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
/* causes on the trunk: the left arm is back, it is forward, the shoulders are turned to their left against the hips, air. On the leg: the thigh comes up, it goes back, the knee bends. */
const l1 = leg(0.100), l2 = leg(0.090);
const HER: Plan = {
  trunk: [1.08, 1.50], leg: [0.74, 1.05], zc: 0.040, r: 0.100, axis: [[0.096, 0.915, 0.016], [0.118, 0.512, 0.048], [0.128, 0.083, 0.020]],
  T: [
    [0, "pull", f(0.158, 1.335), f(0.128, 1.250), f(0.098, 1.120), 15, 11], [0, "pull", f(0.170, 1.310), f(0.156, 1.220), f(0.150, 1.095), 14, 10], [0, "pull", f(0.150, 1.345), f(0.110, 1.325), f(0.070, 1.335), 9, 4], [0, "push", b(0.142, 1.390), b(0.134, 1.320), b(0.142, 1.225), 11, 7], [0, "push", b(0.112, 1.375), b(0.100, 1.300), b(0.108, 1.200), 11, 5],
    [1, "pull", b(0.160, 1.340), b(0.105, 1.310), b(0.030, 1.315), 11, 6], [1, "pull", b(0.162, 1.325), b(0.105, 1.245), b(0.035, 1.170), 16, 12], [1, "pull", b(0.166, 1.305), b(0.132, 1.205), b(0.092, 1.100), 16, 11], [1, "push", f(0.142, 1.390), f(0.134, 1.335), f(0.142, 1.275), 9, 5],
    [2, "pull", b(-0.095, 1.390), b(-0.020, 1.270), b(0.066, 1.120), 18, 13], [2, "pull", b(-0.030, 1.410), b(0.036, 1.295), b(0.112, 1.140), 17, 11], [2, "pull", b(-0.132, 1.285), b(-0.070, 1.185), b(0.010, 1.095), 16, 11], [2, "pull", f(0.130, 1.330), f(0.105, 1.230), f(0.078, 1.110), 12, 6], [2, "pull", f(-0.066, 1.330), f(-0.095, 1.235), f(-0.130, 1.110), 12, 6], [2, "pull", [0.285, 1.300], [0.252, 1.210], [0.218, 1.100], 12, 7], [2, "pull", [-0.215, 1.300], [-0.248, 1.210], [-0.284, 1.100], 12, 7],
    [3, "pull", f(0.090, 1.270), f(0.140, 1.262), [0.262, 1.238], 11, 6], [3, "pull", f(0.085, 1.190), f(0.135, 1.184), [0.268, 1.158], 12, 7], [3, "pull", f(0.085, 1.130), f(0.140, 1.126), [0.262, 1.108], 10, 5], [3, "pull", b(0.040, 1.250), b(0.043, 1.180), b(0.047, 1.090), 15, 6], [3, "pull", b(0.112, 1.260), b(0.115, 1.185), b(0.120, 1.090), 14, 6],
  ],
  L: [
    [0, "push", l1(-0.080, 0.850), l1(-0.018, 0.888), l1(0.066, 0.948), 14, 12], [0, "push", l1(-0.078, 0.884), l1(-0.026, 0.932), l1(0.030, 0.985), 11, 6], [0, "push", l1(-0.082, 0.820), l1(0.002, 0.842), l1(0.104, 0.890), 13, 10], [0, "pull", l1(-0.080, 0.808), l1(0.002, 0.818), l1(0.086, 0.846), 10, 5], [0, "push", l1(0.092, 0.908), l1(0.132, 0.902), l1(0.180, 0.884), 9, 4],
    [0, "pull", l1(-0.234, 0.905), l1(-0.300, 0.868), l1(-0.408, 0.828), 11, 5], [0, "pull", l1(-0.232, 0.858), l1(-0.296, 0.826), l1(-0.390, 0.786), 10, 5],
    [1, "push", l1(-0.226, 0.852), l1(-0.305, 0.828), l1(-0.405, 0.858), 15, 13], [1, "push", l1(-0.222, 0.816), l1(-0.300, 0.792), l1(-0.385, 0.812), 13, 10], [1, "pull", l1(-0.236, 0.892), l1(-0.312, 0.880), l1(-0.390, 0.905), 12, 4], [1, "pull", l1(-0.072, 0.870), l1(-0.010, 0.832), l1(0.050, 0.780), 12, 3],
  ],
};
const HIS: Plan = {
  trunk: [0.92, 1.62], leg: [0.40, 1.08], zc: 0.028, r: 0.090, axis: [[0.112, 1.014, -0.005], [0.137, 0.552, 0.029], [0.175, 0.094, 0.010]],
  T: [
    [0, "pull", f(0.162, 1.425), f(0.132, 1.300), f(0.100, 1.110), 16, 12], [0, "pull", f(0.174, 1.400), f(0.158, 1.275), f(0.150, 1.070), 15, 11], [0, "pull", f(0.150, 1.438), f(0.105, 1.402), f(0.052, 1.408), 10, 4], [0, "push", b(0.150, 1.462), b(0.138, 1.380), b(0.146, 1.270), 12, 9], [0, "push", b(0.116, 1.455), b(0.100, 1.365), b(0.112, 1.250), 12, 6],
    [1, "pull", b(0.172, 1.428), b(0.105, 1.392), b(0.018, 1.398), 12, 7], [1, "pull", b(0.172, 1.410), b(0.110, 1.312), b(0.030, 1.215), 18, 14], [1, "pull", b(0.176, 1.392), b(0.138, 1.270), b(0.086, 1.115), 17, 13], [1, "push", f(0.152, 1.476), f(0.140, 1.412), f(0.150, 1.345), 10, 6],
    [2, "pull", b(-0.112, 1.440), b(-0.022, 1.285), b(0.080, 1.090), 20, 16], [2, "pull", b(-0.036, 1.462), b(0.040, 1.320), b(0.130, 1.130), 19, 13], [2, "pull", b(-0.150, 1.330), b(-0.080, 1.195), b(0.016, 1.045), 18, 13], [2, "pull", f(0.136, 1.370), f(0.095, 1.255), f(0.048, 1.120), 14, 7], [2, "pull", f(-0.042, 1.350), f(-0.082, 1.245), f(-0.130, 1.110), 14, 7], [2, "pull", [0.290, 1.340], [0.252, 1.220], [0.212, 1.060], 14, 8], [2, "pull", [-0.210, 1.340], [-0.248, 1.220], [-0.290, 1.060], 14, 8],
    [3, "pull", f(0.070, 1.352), f(0.130, 1.340), [0.255, 1.322], 11, 5], [3, "pull", f(0.034, 1.258), f(0.115, 1.246), [0.268, 1.206], 13, 8], [3, "pull", f(0.036, 1.176), f(0.115, 1.166), [0.270, 1.128], 13, 8], [3, "pull", f(0.040, 1.096), f(0.120, 1.090), [0.268, 1.062], 12, 7], [3, "pull", b(0.046, 1.230), b(0.050, 1.110), b(0.056, 0.950), 19, 8], [3, "pull", b(0.124, 1.260), b(0.128, 1.130), b(0.134, 0.960), 17, 8],
  ],
  L: [
    [0, "push", l2(-0.072, 0.928), l2(-0.012, 0.968), l2(0.060, 1.028), 14, 12], [0, "push", l2(-0.070, 0.952), l2(-0.016, 1.000), l2(0.038, 1.050), 9, 5], [0, "push", l2(-0.074, 0.906), l2(0.002, 0.934), l2(0.094, 0.982), 11, 8], [0, "pull", l2(-0.072, 0.886), l2(0.002, 0.894), l2(0.082, 0.922), 11, 6], [0, "pull", l2(-0.060, 0.872), l2(-0.020, 0.800), l2(-0.012, 0.690), 13, 4], [0, "pull", l2(-0.210, 0.985), l2(-0.270, 0.945), l2(-0.365, 0.900), 12, 5], [0, "pull", l2(-0.206, 0.925), l2(-0.266, 0.880), l2(-0.350, 0.820), 12, 6],
    [1, "push", l2(-0.204, 0.920), l2(-0.275, 0.896), l2(-0.362, 0.926), 14, 12], [1, "push", l2(-0.200, 0.880), l2(-0.272, 0.852), l2(-0.352, 0.880), 13, 9], [1, "push", l2(-0.208, 0.952), l2(-0.280, 0.934), l2(-0.358, 0.956), 10, 4], [1, "pull", l2(-0.066, 0.930), l2(-0.010, 0.870), l2(0.030, 0.780), 13, 3],
    [2, "push", l2(-0.165, 0.600), l2(-0.283, 0.582), l2(-0.402, 0.602), 10, 9], [2, "push", l2(-0.155, 0.568), l2(-0.283, 0.552), l2(-0.412, 0.570), 10, 11], [2, "push", l2(-0.165, 0.536), l2(-0.283, 0.524), l2(-0.402, 0.538), 10, 8], [2, "pull", l2(0.050, 0.572), l2(0.100, 0.620), l2(0.146, 0.690), 11, 5], [2, "pull", l2(0.052, 0.540), l2(0.105, 0.500), l2(0.150, 0.436), 11, 5], [2, "pull", l2(-0.050, 0.572), l2(-0.095, 0.618), l2(-0.136, 0.680), 11, 5], [2, "pull", l2(-0.050, 0.538), l2(-0.098, 0.500), l2(-0.140, 0.440), 11, 5],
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
export interface FoldCode { vert: string; move: string; late: string; frag: string; /** the relief of trunk and leg, to be put where each fabric is drawn */ trunk: string; leg: string; sleeve: string }
export function foldCode(man: boolean, pc: boolean): FoldCode {
  const P = man ? HIS : HER, S = lay(P, pc), row = (part: 0 | 1) => `(vB.y - ${n4((part ? P.leg : P.trunk)[0])}) * ${n4(S.per / S.h)} + ${n4(S.from[part] / S.h)}`, [h, k, a] = P.axis, yard = (i: 0 | 2) => `mix(${n4(h[i])} + (${n4(h[1])} - vB.y) * ${n4((k[i] - h[i]) / (h[1] - k[1]))}, ${n4(k[i])} + (${n4(k[1])} - vB.y) * ${n4((a[i] - k[i]) / (k[1] - a[1]))}, step(vB.y, ${n4(k[1])}))`;
  // (computers read the slope itself, from three places: near by, the corners of the sheet's own points would show)
  const tone = `{ float v_ = max(-h * k_, 0.); diffuseColor.rgb *= 1. + ${man ? ".06" : ".09"} * clamp(h * k_, 0., 1.3) - vec3(.50, .54, .55) * v_ / (v_ + ${man ? ".55" : ".38"}); }`;
  return {
    vert: "attribute float aG; uniform vec4 uAir; uniform vec4 uLeg; uniform vec4 uLag;" + `
      /* how far the back stands off (m), by its place */ float puff(vec2 p){ float hm = ${man ? "smoothstep(1.170, .950, p.y)" : "smoothstep(1.270, 1.095, p.y)"}; float y = clamp((${man ? "1.500" : "1.400"} - p.y) / ${man ? ".540" : ".310"}, 0., 1.15), x = p.x / ${man ? ".190" : ".165"}; return hm * ${man ? "(.0062 * sin(p.x * 47. + .9) + .0036 * sin(p.x * 83. + 2.4))" : "(.0066 * sin(p.x * 51. + 1.7) + .0040 * sin(p.x * 92. + .4))"} + uAir.x * smoothstep(.06, .62, y) * (1. - .30 * smoothstep(.74, 1.1, y)) * max(0., 1. - x * x) * (1. + y * (.15 * sin(uAir.z - p.y * 26. + p.x * 7.) + .11 * sin(uAir.z * 1.37 - p.y * 15. - p.x * 13. + 1.3))); }`,
    move: `float moved_ = 0.; if (aG > 0.) { vec3 D = vec3(0.), out_ = normalize(vec3(position.x, 0., position.z - ${n4(P.zc)}));
      if (${man ? "aK.x > 3.5" : "aK.x < 1.5"}) {
        /* its back fills with air */ float bk = smoothstep(${n4(P.zc - 0.010)}, ${n4(P.zc - 0.060)}, position.z); if (bk > 0.) { vec2 p = position.xy; float o = puff(p), ox = (puff(p + vec2(.004, 0.)) - o) * 250. * bk, oy = (puff(p + vec2(0., .004)) - o) * 250. * bk; D.z -= o * bk; D.y += o * bk * .16; vNormal = normalize(normalMatrix * (skinMatrix * vec4(normal - vec3(ox, oy, 0.) * step(0., -normal.z), 0.)).xyz); }
        /* its front lies against the body */ float fr = smoothstep(${n4(P.zc - 0.020)}, ${n4(P.zc + 0.050)}, position.z) * uAir.y; ${man ? "D -= out_ * fr * smoothstep(1.330, 1.200, position.y) * smoothstep(1.085, 1.150, position.y) * .026; /* (over the belt it stays outside) */" : "D += vec3(sign(position.x) * .014, 0., -.018) * fr * smoothstep(1.380, 1.130, position.y) * smoothstep(.190, .060, abs(position.x));"} }
      ${man ? "" : `else if (aK.x > 2.5 && position.y < .905) { /* the leg of her shorts: in front it stands off a thigh that comes up, behind it is drawn up over the seat; all of it swings a little late */ bool l = position.x > 0.; float w = smoothstep(.890, .765, position.y), up = l ? uLeg.x : uLeg.y, lag = l ? uLag.x : uLag.y; vec2 c = vec2(${n4(h[0])}, ${n4(h[2])}) + (${n4(h[1])} - position.y) * vec2(${n4((k[0] - h[0]) / (h[1] - k[1]))}, ${n4((k[2] - h[2]) / (h[1] - k[1]))}); out_ = normalize(vec3((abs(position.x) - c.x) * (l ? 1. : -1.), 0., position.z - c.y)); float fr = smoothstep(-.35, .65, out_.z);
        D = vec3(0., .004, .013) * up * w * fr + vec3(0., .017, -.006) * up * w * (1. - fr) + vec3(0., 0., lag) * w * w; }`}
      /* (never into what is under it) */ float in_ = dot(D, out_), most = -max(0., aG - ${man ? ".0065" : ".0050"}); if (in_ < most) D += out_ * (most - in_); moved_ = length(D) * step(dot(D, out_), 0.); transformed += D; }`,
    late: "vOwn.z -= moved_ * .22;",
    frag: "uniform highp sampler2D uFold; uniform vec4 uArm; uniform vec4 uLeg; uniform vec4 uLag; uniform vec4 uWaist; vec2 gFold = vec2(0.);",
    trunk: `{ vec2 at = vec2(atan(vB.x, vB.z - ${n4(P.zc)}) * .1591549 + .5, ${row(0)}); float k_ = ${man ? "step(1.5, pcs) * step(pcs, 9.5)" : "step(pcs, 9.5) * smoothstep(.215, .185, abs(vB.x))"}; still_ = 1. - .55 * uWaist.w; vec4 l_ = vec4(uArm.x, uArm.z, max(uWaist.x, 0.), uWaist.w), r_ = vec4(uArm.y, uArm.w, max(-uWaist.x, 0.), uWaist.w); float h = dot(texture2D(uFold, at), l_) + dot(texture2D(uFold, vec2(1. - at.x, at.y)), r_);
      ${pc ? `{ const float e = ${n4(1.4 / S.w)}, ey = ${n4(1.4 / S.h)}; vec2 a1 = at + vec2(e, 0.), a2 = at + vec2(0., ey); vec2 st = vec2(dot(texture2D(uFold, a1), l_) + dot(texture2D(uFold, vec2(1. - a1.x, a1.y)), r_) - h, dot(texture2D(uFold, a2), l_) + dot(texture2D(uFold, vec2(1. - a2.x, a2.y)), r_) - h) / vec2(e, ey); vec2 dx = dFdx(at), dy = dFdy(at); dx.x = fract(dx.x + .5) - .5; dy.x = fract(dy.x + .5) - .5; gFold += vec2(dot(st, dx), dot(st, dy)) * .010 * k_; }` : "gRel += h * .010 * k_;"} ${tone} }`,
    leg: `{ bool l = vB.x > 0.; float lx = abs(vB.x) - (${yard(0)}), lz = vB.z - (${yard(2)}); vec2 at = vec2(atan(lx, lz) * .1591549 + .5, ${row(1)}); float k_ = 1.; vec4 l_ = l ? vec4(uLeg.x, uLeg.z, uLag.z, 0.) : vec4(uLeg.y, uLeg.w, uLag.w, 0.); float h = dot(texture2D(uFold, at), l_) * smoothstep(.002, .016, abs(vB.x)); still_ = 1. - .65 * max(l_.x, l_.y);
      ${pc ? `{ const float e = ${n4(1.4 / S.w)}, ey = ${n4(1.4 / S.h)}; vec2 st = vec2(dot(texture2D(uFold, at + vec2(e, 0.)), l_) - h, dot(texture2D(uFold, at + vec2(0., ey)), l_) - h) / vec2(e, ey) * smoothstep(.002, .016, abs(vB.x)); vec2 dx = dFdx(at), dy = dFdy(at); dx.x = fract(dx.x + .5) - .5; dy.x = fract(dy.x + .5) - .5; gFold += vec2(dot(st, dx), dot(st, dy)) * .010; }` : "gRel += h * .010;"} ${tone} }`,
    // (his sleeves, by numbers: creases that run together at the inside of a bent elbow, and slanting ones above it)
    sleeve: man ? `if (pcs < 1.5) { float sg = vB.x > 0. ? 1. : -1., bd = sg > 0. ? uWaist.y : uWaist.z, sw = sg > 0. ? max(uArm.x, uArm.z) : max(uArm.y, uArm.w); vec3 e = vec3(.261 * sg, 1.198, .008), ax = vec3(.2166 * sg, -.9756, -.0368), d = vB - e; float s = dot(d, ax); vec3 r_ = d - ax * s; float an = abs(atan(r_.x * sg, r_.z) + .15), q_ = s / (.0170 * (.52 + .62 * an)) + (pn(vB.xy * 31.) - .5) * .5, in_ = smoothstep(1.9, .7, an), f = bd * in_ * exp(-q_ * q_ * .17) * (pow(.5 + .5 * cos(6.2832 * q_), 1.6) - .42);
      f += (.25 + .75 * sw) * smoothstep(-.225, -.150, s) * smoothstep(-.040, -.085, s) * (pow(.5 + .5 * sin(s * 74. + r_.z * 52. + r_.x * sg * 34. + pn(vB.xy * 19.) * 3.), 1.8) - .34) * .95; gRel += f * .0068; diffuseColor.rgb *= 1. + .05 * max(f, 0.) - vec3(.42, .45, .46) * max(-f, 0.) * 1.15; }` : "",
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
const THIGH = 10, CLA = 6, UP = 7, LOW = 8, CALF = 11, SIDE = 8, q1 = new THREE.Quaternion(), v1 = new THREE.Vector3();
/** All it needs of whoever moves them (hero-move.ts): the bones' turns against the one before, the joints at rest. */
interface Moved { L: THREE.Quaternion[]; rest: THREE.Vector3[] }
export class Folds {
  /** for the skin under the shorts: 1 (no sun gets there), and how far her legs are apart (0 to 1) */ readonly under = { value: new THREE.Vector2(1, 0) };
  readonly uniforms: { uFold: THREE.IUniform<THREE.Texture>; uArm: THREE.IUniform<THREE.Vector4>; uLeg: THREE.IUniform<THREE.Vector4>; uLag: THREE.IUniform<THREE.Vector4>; uWaist: THREE.IUniform<THREE.Vector4>; uAir: THREE.IUniform<THREE.Vector4> };
  private late = [{ a: 0, v: 0, on: false }, { a: 0, v: 0, on: false }]; private fill = 0; private vFill = 0; private press = 0; private time = 0;
  constructor(readonly man: boolean, pc: boolean) { const V4 = () => ({ value: new THREE.Vector4() }); this.uniforms = { uFold: { value: sheetOf(man ? HIS : HER, pc) }, uArm: V4(), uLeg: V4(), uLag: V4(), uWaist: V4(), uAir: V4() }; }
  /** `sp`: how fast they go (m/s); `foot`: on their own feet (in a car they lean against a seat); `fall`: how fast they come down (m/s) */
  update(dt: number, M: Moved, sp: number, foot: boolean, fall: number) {
    const { uArm, uLeg, uLag, uWaist, uAir } = this.uniforms, L = M.L, go = ss(0.4, 2.0, sp), A = [0, 0], F = [0, 0], U = [0, 0], B = [0, 0], K = [0, 0], E = [0, 0], S = [0, 0];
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
    this.under.value.y = Math.abs(U[0] - U[1]); uArm.value.set(A[0], A[1], F[0], F[1]); uLeg.value.set(U[0], U[1], B[0], B[1]); uLag.value.set(S[0], S[1], K[0], K[1]); uWaist.value.set(turn, E[0], E[1], Math.min(1, fill)); uAir.value.set(fill * (this.man ? 0.085 : 0.034), this.press, this.time % (TAU * 100), 0);
  }
  dispose() { this.uniforms.uFold.value.dispose(); }
}
