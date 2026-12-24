// Hair for the cast, lock by lock: every lock is led from its root over head, neck and shoulders, lies on what is under
// it, and is drawn as a band of strands (with single hairs over it on computers). One way for long hair (straight, wavy, curls, a
// braid), one for short; what differs is in the list (people.ts).
import * as THREE from "three";
import type { Tier } from "../materials";
import { DIRECT, personMaterial, random, type PersonLook } from "../person";
import { cross, lin, mix, sprout, ss, unit } from "./face";
import type { Near } from "./near";
import type { F32, N3, Net, Part, Person } from "./net";
import type { Hair } from "./people";

// (all on the shared body: cast.py's template)
const EY = 1.5535, HZ = 0.026;
/** How far inside the hair's edge a point of the scalp is (m). `up`: the edge higher in front; `back`: temples going back. */
export function hairline(q: N3, man: boolean, up = 0, back = 0): number {
  const f = Math.abs(Math.atan2(q[0], q[2] - HZ)), X = [0, 0.45, 0.75, 1, 1.25, 1.5, 1.75, 2.1, 2.6, 3.15], Y = man ? [0.062, 0.064, 0.058, 0.040, 0.004, -0.030, -0.032, -0.052, -0.070, -0.074] : [0.066, 0.063, 0.052, 0.032, 0.004, -0.022, -0.032, -0.056, -0.078, -0.082];
  let i = 1; while (i < 9 && f > X[i]) i++; const u = Math.min(1, (f - X[i - 1]) / (X[i] - X[i - 1])); return q[1] - (EY + Y[i - 1] * (1 - u) + Y[i] * u + up * ss(1.2, 0.5, f) + back * ss(0.3, 0.65, f) * ss(1.15, 0.8, f));
}
export const onEar = (q: N3) => q[1] < EY + 0.040 && Math.abs(q[0]) > 0.0705 && Math.abs(q[2] - 0.018) < 0.040 && q[1] > EY - 0.06;

interface Lock { path: N3[]; /** which way is out */ out: N3[]; layer: number; w: number; tint: N3; tip: N3; col: number; shade: number }
/** What is drawn: bands of strands with their own place in the strands' picture. */
class Bands {
  P: number[] = []; N: number[] = []; T: number[] = []; U: number[] = []; C: number[] = []; X: number[] = []; tris = 0;
  /** A band along `pt`, `width` wide, its face towards `out`; `col` 0 to 3 of the picture (4: one solid hair). */
  add(m: number, pt: (u: number) => N3, out: (u: number, p: N3, t: N3) => N3, width: (u: number) => number, col: number, colour: (u: number) => N3, free: (p: N3, u: number) => number, round = 0.28) {
    const b = this.P.length / 3; for (let i = 0; i <= m; i++) { const u = i / m, c = pt(u), a = pt(Math.max(0, u - 0.5 / m)), e = pt(Math.min(1, u + 0.5 / m)), t = unit([e[0] - a[0], e[1] - a[1], e[2] - a[2]]); let o = out(u, c, t); const d = o[0] * t[0] + o[1] * t[1] + o[2] * t[2]; o = unit([o[0] - t[0] * d, o[1] - t[1] * d, o[2] - t[2] * d]); const s = cross(t, o), w = width(u) / 2, k = colour(u), fr = free(c, u); for (const e2 of [-1, 1]) { this.P.push(c[0] + s[0] * w * e2, c[1] + s[1] * w * e2, c[2] + s[2] * w * e2); this.N.push(...unit([o[0] + s[0] * round * e2, o[1] + s[1] * round * e2, o[2] + s[2] * round * e2])); this.T.push(...t, fr); this.U.push(col > 3.5 ? 1.5 : (col + 0.02 + (0.96 * (e2 + 1)) / 2) / 4, u); this.C.push(...k); } if (i) { const v = b + i * 2; this.X.push(v - 2, v - 1, v, v - 1, v + 1, v); } }
  }
  build(weight: (y: number) => number, head: number, chest: number) { const g = new THREE.BufferGeometry(), n = this.P.length / 3, I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const h = weight(this.P[i * 3 + 1]); I[i * 4] = head; I[i * 4 + 1] = chest; W[i * 4] = h; W[i * 4 + 1] = 1 - h; } const set = (k: string, a: number[], c: number) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), c)); set("position", this.P, 3); set("normal", this.N, 3); set("aT", this.T, 4); set("uv", this.U, 2); set("color", this.C, 3); g.setAttribute("skinIndex", new THREE.BufferAttribute(I, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); g.setIndex(this.X); return g; }
}
let strands: THREE.Texture | null = null;
/** Four bands of strands side by side: red how light each strand is, green where there is hair. */
function strandPicture(): THREE.Texture {
  if (strands) return strands; const c = document.createElement("canvas"); c.width = 512; c.height = 1024; const x = c.getContext("2d")!, r = random(5); x.fillStyle = "rgb(110,0,0)"; x.fillRect(0, 0, 512, 1024); x.lineCap = "round";
  for (let k = 0; k < 4; k++) for (let i = 0; i < 130; i++) { const a = 9 + r() * 110, b = 64 + (a - 64) * (0.62 + r() * 0.4) + (r() - 0.5) * 14, end = 1024 * (0.88 + r() * 0.13), l = 80 + r() * 150, thin = i > 60; x.strokeStyle = `rgb(${l | 0},255,0)`; const at = (t: number) => k * 128 + a + (b - a) * t * t + Math.sin(t * 7 + i) * 2.6 * t; for (let s = 0; s < 16; s++) { const t0 = s / 16, t1 = (s + 1.05) / 16; x.lineWidth = (thin ? 1.3 : 4.4) * (1 - 0.55 * t0); x.beginPath(); x.moveTo(at(t0), t0 * end); x.lineTo(at(t1), t1 * end); x.stroke(); } }
  strands = new THREE.CanvasTexture(c); strands.flipY = false; strands.anisotropy = 8; return strands;
}
export interface HairMotion { swing: { value: THREE.Vector3 }; time: { value: number } }
/** Hair in the light: two sheens along the strands, light that goes round it, darker underneath. */
export function castHair(L: PersonLook, mo: HairMotion, shine = 1) {
  return personMaterial({ ...L, ao: false }, { vertexColors: true, map: strandPicture(), roughness: 0.5, side: THREE.DoubleSide, alphaToCoverage: true }, `casthair${shine.toFixed(2)}`, {
    vert: "attribute vec4 aT; varying vec3 vT; varying vec3 vWn; uniform vec3 uSwing; uniform float uT;", move: "transformed += uSwing * aT.w + vec3(sin(uT * 1.3 + position.x * 22.), 0., cos(uT * 1.1 + position.y * 16.)) * .0016 * aT.w;", late: "vT = normalize((modelViewMatrix * vec4((skinMatrix * vec4(aT.xyz, 0.)).xyz, 0.)).xyz); vOwn.z -= .004 + aT.w * .008;",
    frag: "varying vec3 vT; vec3 gT; float gHair;", uniforms: { uSwing: mo.swing, uT: mo.time },
    color: "{ vec4 h = vMapUv.x > 1.2 ? vec4(.55, 1., 0., 1.) : texture2D(map, vMapUv); gHair = h.r; float a = h.g * 1.25; a = clamp((a - .42) / max(fwidth(a), .10) + .5, 0., 1.); diffuseColor.rgb = vColor.rgb * (.30 + 1.75 * h.r) * (gl_FrontFacing ? 1. : .55); diffuseColor.a = a; if (a < .08) discard; }",
    normal: "normal = normalize(vNormal) * (gl_FrontFacing ? 1. : 1.); gT = normalize(vT);",
    // (what comes from all round: two soft sheens along the strands, as from a window high up behind you)
    ambient: `{ vec3 V = normalize(vViewPosition), U = (viewMatrix * vec4(0., 1., 0., 0.)).xyz, Lw = normalize(U * .95 + V * .75 + vec3(-.35, 0., 0.)), H = normalize(Lw + V); float js = (gHair - .45) * .22, a = dot(gT, H) - .05 + js, b = dot(gT, H) + .16 + js, k = clamp(dot(normal, Lw) * .6 + .45, 0., 1.), lum = dot(iblIrradiance, vec3(.33)); iblIrradiance = mix(iblIrradiance, vec3(lum), .3) * 1.15; radiance *= 0.;
      reflectedLight.indirectSpecular += k * lum * (pow(max(0., 1. - a * a), 34.) * ${(0.030 * shine).toFixed(4)} * (.25 + 1.6 * gHair * gHair) + pow(max(0., 1. - b * b), 9.) * .30 * vColor.rgb * (.4 + 1.2 * gHair)); }`,
    direct: DIRECT(`float tl = dot(gT, L), dn = dot(geometryNormal, L), k = clamp(dn * .6 + .4, 0., 1.); reflectedLight.directDiffuse += directLight.color * sqrt(max(0., 1. - tl * tl)) * k * BRDF_Lambert(material.diffuseContribution) * 1.25; vec3 H = normalize(L + geometryViewDir); float js = (gHair - .45) * .09, a = dot(gT, H) - .07 + js, b = dot(gT, H) + .11 + js; reflectedLight.directSpecular += directLight.color * k * (pow(max(0., 1. - a * a), 70.) * ${(0.045 * shine).toFixed(4)} + pow(max(0., 1. - b * b), 14.) * .5 * material.diffuseContribution);`),
  });
}
export interface Made { geo: THREE.BufferGeometry; /** how much hair stands on each point of the skin (0 to 1) */ scalp: F32; /** points of the locks, for the shade they throw */ points: number[] }

export function growHair(net: Net, P: Part, who: Person, p: F32, n: Float32Array, H: Hair, near: Near, tier: Tier): Made | null {
  const pc = tier === "pc", man = who.man, r = random(H.seed ?? 7), k = who.tall / net.info.tall, B = new Bands(), c0 = lin(H.color), c1 = lin(H.tips ?? H.color), points: number[] = [], M = who.marks, HC = M.hc, ey = M.eye.c[1], NKY = M.joints[net.bone("neck_01")][1], cover = H.cover ?? 0, edge = (q: N3) => (onEar(q) ? -1 : hairline(q, man, H.up ?? 0, H.back ?? 0)), scalp = new Float32Array(P.surf.n);
  const top = (q: N3) => (H.style === "fringe" ? ss(EY + 0.062, EY + 0.045, q[1]) : 1) * (cover ? ss(cover + 0.004, cover - 0.006, q[1]) : 1);
  for (let i = 0; i < P.surf.n; i++) { const q: N3 = [P.q[i * 3], P.q[i * 3 + 1], P.q[i * 3 + 2]]; if (q[1] < 1.44) continue; scalp[i] = ss(-0.003, H.style === "buzz" || man ? 0.016 : 0.010, edge(q)) * (H.style === "fringe" ? ss(EY + 0.075, EY + 0.045, q[1]) : 1) * (H.ground ?? 0.92); }
  const grey = H.grey ?? 0, tint = (u: number): [N3, N3] => { const g = 0.72 + 0.56 * r(), s = r() < u ? 1 : 0, a = r() < grey ? lin(H.white ?? "#cfcac2") : c0, b = s ? c1 : a; return [[a[0] * g, a[1] * g, a[2] * g], [b[0] * g, b[1] * g, b[2] * g]]; };
  // ---- the locks' ways: out of the scalp, over the head, down
  const long = H.long ?? 0.4, vol = H.volume ?? 0.02, part = (H.part ?? 0.01) * k, curl = H.curl ?? 0, wave = H.wave ?? 0.04, ST = pc ? 18 : 12, locks: Lock[] = [];
  if (["curls", "wavy", "long", "bob"].includes(H.style)) {
    const N = Math.round((H.locks ?? 520) * (pc ? 1 : 0.42)), cand = sprout(P, p, n, N, r, (q) => { const d = edge(q); return d > -0.001 ? (d < 0.012 ? 1 : 0.62) * top(q) : 0; });
    cand.sort((a, b) => a.q[1] - b.q[1] + (a.i[0] % 7 - b.i[0] % 7) * 0.004);
    cand.forEach((o, i) => {
      // (inner locks first: low on the head; the crown's fall over them)
      const layer = Math.min(1, Math.max(0, i / cand.length * 0.75 + r() * 0.3)), side = Math.sign(o.p[0] - part + (r() - 0.5) * (H.mess ?? 0)) || 1, d0 = [o.p[0] - HC[0], o.p[1] - HC[1], o.p[2] - HC[2]], f0 = Math.abs(Math.atan2(d0[0], d0[2])), front = ss(1.5, 0.6, f0), crown = ss(0.01, 0.07, d0[1]), over = f0 < 0.7 && crown > 0.3 && r() < (H.fringe ?? 0), L = (over ? 0.15 + 0.07 * r() : long) * k * (0.80 + 0.26 * r()) * (H.style === "bob" ? 0.72 + 0.28 * crown : 0.9 + 0.12 * crown), m = ST, step = L / m, forward = f0 < 1.35 && r() < (H.front ?? 0.6);
      let d = unit([side * (0.35 + 0.65 * front) * (0.4 + 0.8 * crown) + o.n[0] * (0.35 + vol * 12), 0.10 * crown + o.n[1] * (0.4 + vol * 10) - 0.35 * (1 - crown), -0.55 * front - 0.25 * crown + o.n[2] * (0.25 + vol * 7)]), q: N3 = [o.p[0] + o.n[0] * 0.001, o.p[1] + o.n[1] * 0.001, o.p[2] + o.n[2] * 0.001]; const path: N3[] = [q], out: N3[] = [o.n], x1 = (0.055 + 0.075 * r()) * side + vol * 0.55 * side;
      const sx = side * (0.056 + 0.018 * r()) * k; if (over) d = unit([side * 0.5, 0.35, 1]);
      for (let z = 0; z < m; z++) { const u = z / m, high = q[1] > ey - 0.05, g = over && q[1] > ey - 0.02 ? unit([(sx - q[0]) * 9, -1, (HC[2] + 0.108 * k - q[2]) * 7]) : high ? unit([side * (0.55 * crown * front + 0.15), -1.0, -0.42 * front * (1 - ss(0.3, 0.7, u)) + (forward ? 0.10 : -0.12)]) : unit([(x1 - q[0]) * (forward ? 5 : 2.4), -1, forward ? (0.105 - q[2]) * 4.5 : (-0.085 - q[2]) * 4.5]), stiff = mix(0.74, 0.60, u); d = unit([d[0] * stiff + g[0] * (1 - stiff), d[1] * stiff + g[1] * (1 - stiff), d[2] * stiff + g[2] * (1 - stiff)]);
        let w: N3 = [q[0] + d[0] * step, q[1] + d[1] * step, q[2] + d[2] * step], on: N3 = out[out.length - 1]; const room = 0.0035 + (0.006 + vol * (0.55 + 0.75 * Math.sin(Math.min(1, u * 1.5) * 1.57))) * (0.12 + 0.88 * layer) * Math.min(1, 0.35 + z * (0.22 + vol * 4));
        for (let y = 0; y < 2; y++) { const c = near.at(w, 0.10); if (!c) { const e = [HC[0] - w[0], Math.min(HC[1], w[1]) - w[1], HC[2] - w[2]], l = Math.hypot(e[0], e[1], e[2]); w = [w[0] + e[0] / l * 0.03, w[1] + e[1] / l * 0.03, w[2] + e[2] / l * 0.03]; continue; } on = c.n; const over = c.d; if (over < room) w = [w[0] + c.n[0] * (room - over), w[1] + c.n[1] * (room - over), w[2] + c.n[2] * (room - over)]; else if (z > 1 && over > room + 0.02) { const e = (over - room - 0.02) * 0.45; w = [w[0] - c.n[0] * e, w[1] - c.n[1] * e, w[2] - c.n[2] * e]; } }
        const t = unit([w[0] - q[0], w[1] - q[1], w[2] - q[2]]); w = [q[0] + t[0] * step, q[1] + t[1] * step, q[2] + t[2] * step]; d = t; q = w; path.push(w); const ax = w[1] > ey - 0.06 ? HC : [0, w[1], -0.01]; out.push(unit([(w[0] - ax[0]) + on[0] * 0.03, (w[1] > ey - 0.06 ? w[1] - ax[1] : 0.01) + on[1] * 0.02, w[2] - ax[2] + on[2] * 0.03])); }
      for (let y = 0; y < 3; y++) for (let z = 1; z < path.length - 1; z++) path[z] = [0, 1, 2].map((c) => (path[z - 1][c] + 2 * path[z][c] + path[z + 1][c]) / 4) as N3;
      const [a, b] = tint(H.lights ?? 0); locks.push({ path, out, layer, w: (H.wide ?? 0.02) * (over ? 0.6 : 0.75 + 0.5 * r()), tint: a, tip: b, col: i % 4, shade: 0.30 + 0.70 * ss(0.05, 0.7, layer) }); for (let z = 2; z < path.length; z += pc ? 3 : 2) points.push(...path[z]);
    });
    const at = (l: N3[], u: number): N3 => { const x = u * (l.length - 1), j = Math.min(l.length - 2, Math.floor(x)), f = x - j, a = l[Math.max(0, j - 1)], b = l[j], c = l[j + 1], d = l[Math.min(l.length - 1, j + 2)]; return [0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f)) as N3; };
    const free = (q: N3, u: number) => u * u * ss(NKY + 0.10, NKY - 0.12, q[1]);
    for (const l of locks) {
      const L = l.path.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - l.path[i - 1][0], q[1] - l.path[i - 1][1], q[2] - l.path[i - 1][2]) : 0), 0), turns = curl ? L / wave : 0, ph = r() * 6.28, hand = r() < 0.5 ? 1 : -1, a = curl * (0.75 + 0.5 * r()), m = curl ? Math.max(ST, Math.round(turns * (pc ? 8 : 5.5))) : pc ? 20 : 12, grow = (u: number) => ss(0.03, 0.3, u), colour = (u: number): N3 => { const s = l.shade * (0.62 + 0.38 * ss(0, 0.14, u)), t = ss(0.2, 0.95, u); return [0, 1, 2].map((c) => mix(l.tint[c], l.tip[c], t) * s) as N3; };
      // (a curl goes round its lock's way; its band lies on the outside of that round, like a ribbon drawn over scissors)
      const frame = (u: number) => { const c = at(l.path, u), e = at(l.path, Math.min(1, u + 0.03)), b = at(l.path, Math.max(0, u - 0.03)), t = unit([e[0] - b[0], e[1] - b[1], e[2] - b[2]]), o0 = at(l.out, u), d = o0[0] * t[0] + o0[1] * t[1] + o0[2] * t[2], o = unit([o0[0] - t[0] * d, o0[1] - t[1] * d, o0[2] - t[2] * d]); return { c, t, o, s: cross(t, o) }; }, ang = (u: number) => ph + hand * turns * 6.283 * (u + 0.03 * Math.sin(u * 9 + ph));
      const pt = curl ? (u: number, k2 = 1, p2 = 0): N3 => { const { c, o, s } = frame(u), g = grow(u) * a * k2, w = ang(u) + p2, co = Math.cos(w), si = Math.sin(w); return [0, 1, 2].map((i) => c[i] + (o[i] * (co + 0.6) + s[i] * si * 1.15) * g) as N3; } : (u: number): N3 => at(l.path, u), out = curl ? (u: number): N3 => { const { o, s, t } = frame(u), w = ang(u), g = grow(u) * 0.8; void t; return [0, 1, 2].map((i) => o[i] * (1 - g * 0.55) + (o[i] * Math.cos(w) + s[i] * Math.sin(w)) * g) as N3; } : (u: number): N3 => at(l.out, u);
      const taper = (u: number) => (0.10 + 0.90 * ss(0, 0.09, u)) * (1 - (curl ? 0.35 : 0.5) * ss(0.7, 1, u)); B.add(m, (u) => pt(u), (u) => out(u), (u) => l.w * taper(u) * (pc ? 1 : 1.5), l.col, colour, free, curl ? 0.12 : 0.28);
      if (pc) for (let j = 0; j < (H.single ?? 3); j++) { const o1 = (r() - 0.5) * (curl ? 0.6 : 1) * l.w * 1.25, o2 = (r() - 0.25) * 0.006, k2 = 0.85 + r() * 0.5, p2 = (r() - 0.5) * 1.1, e = 0.82 + r() * 0.2, wi = 0.0007 + r() * 0.0006, q2 = r() * 6; B.add(curl ? Math.round(m * 0.62) : 12, (u) => { const v = u * e, { o, s } = frame(v), c = pt(v, k2, p2), g = ss(0, 0.25, v); return [0, 1, 2].map((i) => c[i] + (s[i] * o1 + o[i] * o2 + s[i] * 0.0025 * Math.sin(q2 + v * 9)) * g) as N3; }, (u) => out(u * e), (u) => wi * (1 - 0.6 * u), 4, (u) => { const c = colour(u * e); return [c[0] * 1.15, c[1] * 1.15, c[2] * 1.15]; }, free); }
    }
  }
  if (!B.P.length) return { geo: new THREE.BufferGeometry(), scalp, points };
  return { geo: B.build((y) => ss(NKY - 0.10, NKY + 0.05, y), net.bone("head"), net.bone("spine_03")), scalp, points };
}
