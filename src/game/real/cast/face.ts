// The skin and the face of the cast: one painted skin for everybody (tools/real/skin_cast.py), to which each person gives
// their own tone, lips, stubble, spots and lines; wet eyes, teeth one by one, lashes and brows hair by hair.
import * as THREE from "three";
import type { Tier } from "../materials";
import { DIRECT, normalFrom, normals, personMaterial, random, type PersonLook, type Root } from "../person";
import { shapeOf, type F32, type N3, type Net, type Part, type Person } from "./net";
import type { Face } from "./people";

export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lin = (h: string): N3 => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, unit = (v: number[]): N3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a: number[], b: number[]): N3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a: number, b: number, t: number) => a + (b - a) * t;
const vec = (c: N3) => new THREE.Vector3(...c);
/** The painted skin's own tone (linear; skin_cast.py prints it): each person's takes its place. */
const MEAN = [0.516, 0.251, 0.138];

export interface Skins { colour: THREE.Texture; marks: THREE.Texture; relief: THREE.Texture; lines: THREE.Texture; dispose(): void }
const pic = (url: string, srgb: boolean) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; ok(t); }, undefined, no));
const made = new WeakMap<THREE.WebGLRenderer, Promise<Skins>>();
/** The pictures all skins are made of; one set for each renderer. */
export function skins(r: THREE.WebGLRenderer, tier: Tier, at: string): Promise<Skins> {
  let p = made.get(r); if (!p) { const s = tier === "pc" ? "" : "-s"; p = Promise.all([pic(`${at}skin${s}.webp`, true), pic(`${at}marks.webp`, false), pic(`${at}relief${s}.webp`, false), pic(`${at}lines.webp`, false)]).then(([colour, marks, h, l]) => { const relief = normalFrom(r, h, tier === "pc" ? 2048 : 1024, tier === "pc" ? 5.5 : 4), lines = normalFrom(r, l, 1024, 9); h.dispose(); l.dispose(); return { colour, marks, relief, lines, dispose() { for (const t of [colour, marks, relief, lines]) t.dispose(); made.delete(r); } }; }); made.set(r, p); p.catch(() => made.delete(r)); } return p;
}
/** Skin: light sinks into it, so shadows end in a warm edge; two sheens; pores close up. */
/** A brow: how high it begins, its arch, half its width, how it tilts (on the shared body). */
const browShape = (f: Face, man: boolean) => { const B = f.brow ?? {}; return new THREE.Vector4(1.5535 + (man ? 0.0200 : 0.0222) + (B.high ?? 0) * 0.001, (B.arch ?? 1) * (man ? 0.0030 : 0.0046), (B.thick ?? 1) * (man ? 0.0043 : 0.0033), (B.tilt ?? 0) * 0.08); };
export function castSkin(L: PersonLook, S: Skins, f: Face, man: boolean): THREE.MeshStandardMaterial {
  const lip = f.lips ?? ["#a8473f", 0], stub = f.stubble ?? ["#1a1512", 0];
  return personMaterial(L, { map: S.colour, normalMap: S.relief, normalScale: new THREE.Vector2(1, 1).multiplyScalar(f.pores ?? 1), roughness: 0.5 }, "castskin", {
    vert: "attribute vec3 aQ; attribute float aH; varying vec3 vQ; varying float vH;", vertMain: "vQ = aQ; vH = aH;",
    uniforms: { uTone: { value: vec(lin(f.skin).map((c, i) => c / MEAN[i]) as N3) }, uLip: { value: new THREE.Vector4(...lin(lip[0]), lip[1]) }, uStub: { value: new THREE.Vector4(...lin(stub[0]), stub[1]) }, uAge: { value: new THREE.Vector4(f.age ?? 0, f.spots ?? 0, f.blush ?? 0.3, f.eyeline ?? 0) }, uScalp: { value: vec(lin(f.scalp ?? "#1a1310")) }, uBrow: { value: browShape(f, man) }, uBrowC: { value: vec(lin(f.brow?.color ?? "#17110d")) }, uMarks: { value: S.marks }, uLines: { value: S.lines } },
    frag: "varying vec3 vQ; varying float vH; uniform vec3 uTone, uScalp, uBrowC; uniform vec4 uBrow; uniform vec4 uLip, uStub, uAge; uniform sampler2D uMarks, uLines; vec3 gFlat; vec3 gMk; float gLine;",
    // (both halves are one picture: what is uneven from side to side comes from where a point is)
    color: `{ gMk = texture2D(uMarks, vMapUv).rgb; vec3 t = diffuseColor.rgb; float dark = 1. - smoothstep(.05, .30, dot(uTone * vec3(.516, .251, .138), vec3(.3, .5, .2)));
      t = pow(t / vec3(.516, .251, .138), vec3(mix(1., .86, dark))) * vec3(.516, .251, .138); t = mix(vec3(dot(t, vec3(.34, .46, .20))), t, .86); vec3 q = vQ * 38.; float un = pn(q.xy + q.z * .7) * .6 + pn(q.xy * 2.7 + 7.) * .4 - .5; t *= 1. + un * vec3(.05, .10, .11);
      float bl = exp(-dot((vec2(abs(vQ.x), vQ.y) - vec2(.047, 1.5165)) * vec2(38., 46.), (vec2(abs(vQ.x), vQ.y) - vec2(.047, 1.5165)) * vec2(38., 46.))) * step(.06, vQ.z); t *= mix(vec3(1.), vec3(1.03, .84, .83), bl * uAge.z);
      t *= uTone; float lip = gMk.r; t = mix(t, uLip.rgb * (.82 + .36 * pn(vQ.xy * 900.)), lip * uLip.w); t = mix(t, t * vec3(.62, .52, .48), gMk.b * uAge.y);
      float hr = smoothstep(.55, .9, pn(vQ.xy * 1500. + vQ.z * 1100.)); t = mix(t, mix(t * .74, uStub.rgb, .25 + .5 * hr), gMk.g * uStub.w);
      { float a = abs(vQ.x), m = uBrow.x + uBrow.y * sin(smoothstep(.012, .056, a) * 2.70) - .0034 * smoothstep(.040, .057, a) + uBrow.w * (a - .03), h = uBrow.z * smoothstep(.0085, .019, a) * (1. - .62 * smoothstep(.030, .0555, a)); float b = smoothstep(h * 1.15, h * .30, abs(vQ.y - m)) * step(.0092, a) * smoothstep(.0575, .053, a) * step(.07, vQ.z); t = mix(t, mix(t * .5, uBrowC, .55), b * .62); }
      t = mix(t, uScalp * (.8 + .5 * pn(vQ.xz * 700.)), clamp(vH, 0., 1.)); gLine = uAge.x; diffuseColor.rgb = t; }`,
    normal: "{ gFlat = nonPerturbedNormal; vec3 ln = texture2D(uLines, vNormalMapUv).xyz * 2. - 1.; ln.xy *= uAge.x; normal = normalize(normal + normalize(tbn * ln) - gFlat); }",
    rough: "{ float oil = exp(-pow(vQ.x * 34., 2.)) * smoothstep(1.49, 1.52, vQ.y) + .6 * exp(-pow((vQ.y - 1.60) * 40., 2.)) + .35 * exp(-dot((vec2(abs(vQ.x), vQ.y) - vec2(.046, 1.532)) * 55., (vec2(abs(vQ.x), vQ.y) - vec2(.046, 1.532)) * 55.)); oil *= step(1.44, vQ.y) * step(.05, vQ.z); roughnessFactor = mix(.60, .44, clamp(oil, 0., 1.)); roughnessFactor = mix(roughnessFactor, .36, gMk.r * (.5 + .5 * uLip.w)); roughnessFactor = mix(roughnessFactor, .8, clamp(vH, 0., 1.)); }",
    direct: DIRECT(`float nb = dot(geometryNormal, L), ns = dot(gFlat, L); vec3 w = vec3(.34, .12, .06), n = mix(vec3(nb), vec3(ns), vec3(.75, .4, .25)), d = clamp((n + w) / ((1. + w) * (1. + w)), 0., 1.);
      vec3 sh = pow(vec3(max(gOwn, .002)), vec3(-.2, .0, .04)); reflectedLight.directDiffuse += directLight.color * sh * d * BRDF_Lambert(material.diffuseContribution);
      PhysicalMaterial q = material; q.roughness = material.roughness * .62; vec3 sp = BRDF_GGX(L, geometryViewDir, geometryNormal, material) * .75 + BRDF_GGX(L, geometryViewDir, geometryNormal, q) * .22; reflectedLight.directSpecular += directLight.color * clamp(nb, 0., 1.) * sp * .62;`),
    ambient: "{ float lum = dot(iblIrradiance, vec3(.33)); iblIrradiance = mix(iblIrradiance, vec3(lum) * vec3(1.05, .98, .94), .25); radiance *= mix(1.35, .4, clamp(vH, 0., 1.)); }",
  });
}
/** A wet eye: the iris lies under the clear front, lids shade it, a window mirrors in it. */
export function castEye(L: PersonLook, iris: [string, string], old: number) {
  const v = (c: N3) => `vec3(${c.map((x) => x.toFixed(4)).join(",")})`, a = lin(iris[0]), b = lin(iris[1]);
  return personMaterial(L, { roughness: 0.05, envMapIntensity: 1 }, "casteye" + iris.join(), {
    vert: "varying vec3 vE; varying vec3 vVe;", vertMain: "vE = position; vVe = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position;", frag: "varying vec3 vE; varying vec3 vVe; float gLid;",
    color: `vec3 e = normalize(vE), ve = normalize(vVe); vec2 p = e.xy - ve.xy / max(ve.z, .35) * .06 * smoothstep(.44, .2, length(e.xy)); float d = length(p) / .43, an = atan(p.y, p.x); float fib = pn(vec2(an * 11., d * 2.)) * .55 + pn(vec2(an * 29., d * 4.)) * .45;
      vec3 ir = mix(${v(a)}, ${v(b)}, smoothstep(.98, .40, d) * (.30 + 1. * fib)); ir += ${v(b)} * .5 * smoothstep(.62, .45, d) * smoothstep(.34, .44, d); ir *= mix(1., .22, smoothstep(.80, 1., d)); ir = mix(vec3(.003), ir, smoothstep(.34, .38, d));
      float vein = pn(vec2(e.y * 26. + pn(e.xy * 9.) * 3., e.x * 7.)); vec3 sc = mix(vec3(.66,.60,.55), vec3(.62,.38,.32), smoothstep(.62, .95, vein) * smoothstep(.5, .9, abs(e.x)) * ${(0.35 + old * 0.4).toFixed(2)} + smoothstep(.68, .98, abs(e.x)) * .5); sc = mix(sc, vec3(.58,.48,.36), ${(old * 0.35).toFixed(2)});
      diffuseColor.rgb = mix(ir, sc, smoothstep(.95, 1.08, d)); gLid = smoothstep(.60, .02, e.y) * mix(.70, 1., smoothstep(-.60, -.30, e.y)) * mix(.45, 1., smoothstep(.92, .5, abs(e.x))); diffuseColor.rgb *= mix(.16, 1., gLid);`,
    ambient: "{ vec3 r = reflect(-geometryViewDir, geometryNormal); vec2 w = (r.xy - vec2(-.30, .42)) / vec2(.15, .19); float win = smoothstep(1.12, .9, abs(w.x)) * smoothstep(1.12, .9, abs(w.y)) * (1. - .75 * smoothstep(.10, .05, abs(w.x))); float lum = dot(iblIrradiance, vec3(.33)); radiance = radiance * mix(1., .30, smoothstep(.05, .7, r.y)) * gLid + vec3(1., .97, .92) * win * (1.2 + lum * 3.2) * smoothstep(.1, .5, gLid); iblIrradiance *= .85; }",
  });
}
/** Teeth with their gaps and gums, from the middle outwards; `up`: the upper row. */
export function castTeeth(L: PersonLook, up: boolean, y0: number, white = "#e9e1d0") {
  return personMaterial(L, { color: new THREE.Color(white), roughness: 0.18, envMapIntensity: 0.6, side: THREE.DoubleSide }, up ? "castteethu" : "castteethl", {
    vert: "attribute vec2 aS; varying vec2 vS;", vertMain: "vS = aS;", frag: "varying vec2 vS; float gGap;",
    color: `{ float s = abs(vS.x); float b0 = 0., b1 = ${up ? ".0086" : ".0054"}; ${(up ? [0.0086, 0.0152, 0.0228, 0.0298, 0.0366, 0.0465, 0.06] : [0.0054, 0.0112, 0.0180, 0.0250, 0.0322, 0.0425, 0.06]).map((b, i, a) => (i ? `if (s > ${a[i - 1]}) { b0 = ${a[i - 1]}; b1 = ${b}; }` : "")).join(" ")}
      float w = b1 - b0, c = (s - b0) / w * 2. - 1., g = smoothstep(.80, 1., abs(c)); gGap = c; float gum = ${up ? "smoothstep(-.0012, .0004, vS.y - .0092 + .0022 * c * c)" : "smoothstep(.0012, -.0004, vS.y + .0082 - .0020 * c * c)"};
      diffuseColor.rgb *= mix(1., .42, g * g) * (1. - .12 * smoothstep(.015, .024, s)) * mix(vec3(1.), vec3(1., .95, .86), smoothstep(.0, .008, abs(vS.y))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .14, .12), gum); diffuseColor.rgb *= mix(1., .30, smoothstep(.016, .040, s)); }`,
    normal: "{ vec3 t = normalize(dFdx(vS.x) * dFdx(-vViewPosition) + dFdy(vS.x) * dFdy(-vViewPosition) + vec3(1e-6)); normal = normalize(normal + t * gGap * abs(gGap) * .55 * sign(vS.x)); }",
    ambient: "{ float k = .55; irradiance *= k; iblIrradiance *= k; radiance *= .5; }",
  });
}

// ---- roots of hairs, chosen on the shared body and found again on each person's own
/** Like `roots` in person.ts, but where hairs grow is asked of the shared body's points `P.q`, so a brow is a brow on everybody. */
export function sprout(P: Part, p: F32, n: Float32Array, count: number, r: () => number, dense: (q: N3) => number): (Root & { q: N3 })[] {
  const f = P.surf.f, Q = P.q, cum: number[] = [], tri: number[] = []; let A = 0; const at = (a: ArrayLike<number>, i: number[], w: number[]) => [0, 1, 2].map((c) => a[i[0] * 3 + c] * w[0] + a[i[1] * 3 + c] * w[1] + a[i[2] * 3 + c] * w[2]) as N3;
  for (let z = 0; z < f.length; z += 4) for (const [x, y, u] of [[0, 1, 2], [0, 2, 3]]) { const i = f[z + x], j = f[z + y], k = f[z + u]; if (j === k) continue; const t = [i, j, k]; let any = 0; for (const w of [[0.34, 0.33, 0.33], [1, 0, 0], [0, 1, 0], [0, 0, 1]]) any = Math.max(any, dense(at(Q, t, w))); if (any <= 0) continue; const a = [0, 1, 2].map((c) => p[j * 3 + c] - p[i * 3 + c]), b = [0, 1, 2].map((c) => p[k * 3 + c] - p[i * 3 + c]); A += Math.hypot(...cross(a, b)); cum.push(A); tri.push(i, j, k); }
  const out: (Root & { q: N3 })[] = []; if (!A) return out; for (let g = 0; out.length < count && g < count * 40; g++) { const t = r() * A; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < t) lo = m + 1; else hi = m; } let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w: N3 = [1 - u - v, u, v], i = tri.slice(lo * 3, lo * 3 + 3) as N3, q = at(Q, i, w); if (r() < dense(q)) out.push({ p: at(p, i, w), n: unit(at(n, i, w)), i, b: w, q }); }
  return out;
}
/** Hairs that move with the skin under them: the shape hairMaterial (person.ts) draws. */
export class Tufts {
  private P: number[] = []; private T: number[] = []; private N: number[] = []; private C: number[] = []; private X: number[] = []; private Q: number[] = []; private R: { r: Root; n: number }[] = []; count = 0;
  add(r: Root, line: N3[], width: number, color: N3) { const b = this.P.length / 3, n = line.length, xi = (this.count * 0.61803398875) % 1; line.forEach((p, i) => { const a = line[Math.max(0, i - 1)], c = line[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1, t = i / (n - 1), w = width * (1 - t * t * 0.78); for (const s of [-1, 1]) { this.P.push(...p); this.T.push((c[0] - a[0]) / l, (c[1] - a[1]) / l, (c[2] - a[2]) / l, s * w); this.N.push(...r.n); this.C.push(...color, t); this.Q.push(xi, width); } if (i) { const k = b + i * 2; this.X.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); this.R.push({ r, n: n * 2 }); this.count++; }
  build(M: { d: F32[] }, bone: number): THREE.BufferGeometry { const n = this.P.length / 3, g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute("aT", new THREE.Float32BufferAttribute(this.T, 4)); g.setAttribute("aC", new THREE.Float32BufferAttribute(this.C, 4)); g.setAttribute("aQ", new THREE.Float32BufferAttribute(this.Q, 2)); g.setIndex(this.X); const I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { I[i * 4] = bone; W[i * 4] = 1; } g.setAttribute("skinIndex", new THREE.BufferAttribute(I, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4));
    g.morphAttributes.position = M.d.map((d) => { const o = new Float32Array(n * 3); let v = 0; for (const { r, n: c } of this.R) { const m = [0, 1, 2].map((x) => d[r.i[0] * 3 + x] * r.b[0] + d[r.i[1] * 3 + x] * r.b[1] + d[r.i[2] * 3 + x] * r.b[2]); for (let j = 0; j < c; j++) o.set(m, v++ * 3); } return new THREE.BufferAttribute(o, 3); }); g.morphTargetsRelative = true; return g; }
}
/** Brows, lashes, beards: black stays black. */
export function castTuft(L: PersonLook, dark = 1) {
  return personMaterial({ ...L, ao: false }, { roughness: 0.6, side: THREE.DoubleSide }, "casttuft" + dark.toFixed(1), {
    vert: "attribute vec4 aT; attribute vec4 aC; attribute vec2 aQ; varying vec3 vT; varying vec4 vC;",
    vertMain: "vT = normalize((modelViewMatrix * vec4((skinMatrix * vec4(aT.xyz, 0.)).xyz, 0.)).xyz); { vec3 sd = normalize(cross(vT, mvPosition.xyz)); float w = abs(aT.w), one = -mvPosition.z * uPx * 1.05, keep = min(1., aQ.y / one * 1.15), W = max(w, one * mix(1., .55, aC.a)) * smoothstep(-.06, .06, keep - aQ.x * .999); mvPosition.xyz += sd * sign(aT.w) * W * .5; gl_Position = projectionMatrix * mvPosition; } vC = aC;",
    frag: "varying vec3 vT; varying vec4 vC; vec3 gT;", color: "diffuseColor.rgb = vC.rgb * mix(.7, 1.1, smoothstep(.0, .55, vC.a));", normal: "normal = normalize(vNormal); gT = normalize(vT);",
    ambient: "{ float lum = dot(iblIrradiance, vec3(.33)), vt = dot(gT, normalize(vViewPosition)); radiance = vec3(lum) * (1. - vt * vt) * .022; }",
    direct: DIRECT(`float tl = dot(gT, L), dn = dot(geometryNormal, L), k = clamp(dn * .65 + .35, 0., 1.); reflectedLight.directDiffuse += directLight.color * sqrt(max(0., 1. - tl * tl)) * k * BRDF_Lambert(material.diffuseContribution); vec3 H = normalize(L + geometryViewDir); float a = dot(gT, H) - .06; reflectedLight.directSpecular += directLight.color * k * pow(max(0., 1. - a * a), 60.) * .012;`),
  });
}
/** Brows and lashes. */
export function browsAndLashes(T: Tufts, net: Net, P: Part, p: F32, n: Float32Array, f: Face, man: boolean, pc: boolean) {
  const r = random(23), B = f.brow ?? {}, c = lin(B.color ?? "#17110d"), S = browShape(f, man), y0 = S.x, arch = S.y, th = S.z, len = B.long ?? 1, x1 = 0.0555, tint = (k = 1): N3 => { const g = k * (0.7 + 0.6 * r()); return [c[0] * g, c[1] * g, c[2] * g]; };
  const mid = (a: number) => y0 + arch * Math.sin(ss(0.012, 0.056, a) * Math.PI * 0.86) - 0.0034 * ss(0.040, 0.057, a) + S.w * (a - 0.03), half = (a: number) => th * ss(0.0085, 0.017, a) * (1 - 0.62 * ss(0.030, 0.0555, a));
  for (const o of sprout(P, p, n, Math.round((pc ? 620 : 210) * (0.7 + 0.3 * (B.thick ?? 1))), r, ([x, y, z]) => { const a = Math.abs(x), h = half(a); return z > 0.07 && a > 0.0092 && a < x1 ? ss(h, h * 0.35, Math.abs(y - mid(a))) : 0; })) {
    const a = Math.abs(o.q[0]), s = Math.sign(o.q[0]), over = (o.q[1] - mid(a)) / Math.max(1e-4, half(a)), up = mix(1.25, 0.12, ss(0.010, 0.030, a)) - over * 0.42 - 0.35 * ss(0.042, 0.055, a), d = unit([s, up + (r() - 0.5) * 0.35, -0.12]), dn = d[0] * o.n[0] + d[1] * o.n[1] + d[2] * o.n[2], t = unit([d[0] - o.n[0] * dn, d[1] - o.n[1] * dn, d[2] - o.n[2] * dn]), L = (0.0066 + 0.0034 * r()) * len * (1 - 0.25 * ss(0.045, 0.056, a)), l: N3[] = []; for (let i = 0; i <= 4; i++) { const u = i / 4; l.push([0, 1, 2].map((k) => o.p[k] + t[k] * L * u + o.n[k] * (0.0003 + 0.0010 * Math.sin(u * 2.3)) - (k === 1 ? 0.0010 * u * u * ss(0.03, 0.05, a) : 0)) as N3); } T.add(o, l, pc ? 0.00018 : 0.00034, tint()); }
  // (the lids' edges: the points that close furthest)
  const M = net.morphs(P).d[net.names.indexOf("blink")], ec = net.info.template.eye, Q = P.q; let top = 0; for (let i = 0; i < P.surf.n; i++) top = Math.max(top, -M[i * 3 + 1]);
  for (const s of [1, -1]) for (const lower of [false, true]) {
    const E: { a: number; i: number; y: number }[] = []; for (let i = 0; i < P.surf.n; i++) { const x = Q[i * 3] * s, y = Q[i * 3 + 1], z = Q[i * 3 + 2]; if (x < 0.008 || x > 0.052 || z < ec.c[2] || Math.abs(y - ec.c[1]) > 0.012) continue; const dist = Math.hypot(x - ec.c[0], y - ec.c[1], z - ec.c[2]); if (dist > ec.r * 1.16) continue; const dy = -M[i * 3 + 1]; if (lower ? dy < top * 0.02 && y < ec.c[1] - 0.0005 : dy > top * 0.55) E.push({ a: (x - ec.c[0]) / ec.r, i, y }); }
    // (of the points at one place along the lid, the one nearest the opening)
    const K = 26, best: ({ a: number; i: number; y: number } | null)[] = Array(K).fill(null); for (const e of E) { const k = Math.floor((e.a + 1.05) / 2.1 * K); if (k < 0 || k >= K) continue; const b = best[k]; if (!b || (lower ? e.y > b.y : e.y < b.y)) best[k] = e; } const line = best.filter((b) => b) as { a: number; i: number; y: number }[]; if (line.length < 4) continue;
    const m = Math.round((pc ? 118 : 46) * (lower ? 0.45 : 1) * (f.lash ?? 1) ** 0.5); for (let j = 0; j < m; j++) { const x = ((j + r() * 0.8) / m) * (line.length - 1), k = Math.min(line.length - 2, Math.floor(x)), u = x - k, A = line[k].i, C = line[k + 1].i, o: Root = { p: [0, 1, 2].map((q) => mix(p[A * 3 + q], p[C * 3 + q], u)) as N3, n: [0, 1, 2].map((q) => mix(n[A * 3 + q], n[C * 3 + q], u)) as N3, i: [A, C, C], b: [1 - u, u, 0] }, a = mix(line[k].a, line[k + 1].a, u), d = unit([s * (a * 0.85 + (r() - 0.5) * 0.22), lower ? -0.45 : -0.05, 1]), L = (lower ? 0.0036 : man ? 0.0060 : 0.0078) * (f.lash ?? 1) * (0.8 + 0.35 * r()) * (0.7 + 0.42 * ss(-0.7, 0.8, a)), l: N3[] = []; for (let q = 0; q <= 5; q++) { const w = q / 5, up = lower ? -0.25 * w * w : -0.30 * w + 0.80 * w * w; l.push([o.p[0] + d[0] * L * w, o.p[1] + (d[1] + up) * L * w, o.p[2] + d[2] * L * (w - 0.25 * w * w)]); } T.add(o, l, pc ? 0.00021 : 0.0004, [0.005, 0.0038, 0.0033]); }
  }
}
/** The rows of teeth and the tongue: their own small meshes, on the head's bone. */
export function mouthParts(net: Net, who: Person, L: PersonLook, head: N3, f: Face, pc: boolean) {
  const mk = (name: "teethU" | "teethL" | "tongue", m: THREE.Material) => { const P = net.part(name, name === "tongue" ? (pc ? 1 : 0) : pc ? 2 : 1), p = net.put(P, who.p), g = shapeOf(P, p, normals(P.surf, p), () => true), q = g.getAttribute("aQ"), S = new Float32Array(q.count * 2); let lo = 9, hi = -9; for (let i = 0; i < q.count; i++) { lo = Math.min(lo, q.getY(i)); hi = Math.max(hi, q.getY(i)); } let fz = -9; for (let i = 0; i < q.count; i++) fz = Math.max(fz, q.getZ(i));
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = fz - q.getZ(i), s = Math.sign(x) * (Math.abs(x) < 0.0185 ? Math.abs(x) * (1 + 2.2 * x * x * 1000 * 0.35) : 0.0185 + Math.hypot(Math.abs(x) - 0.0185, Math.max(0, z - 0.008))); S[i * 2] = s; S[i * 2 + 1] = name === "teethU" ? q.getY(i) - lo : q.getY(i) - hi; } g.setAttribute("aS", new THREE.BufferAttribute(S, 2)); for (const a of ["aO", "aQ", "skinIndex", "skinWeight"]) g.deleteAttribute(a); if (name === "tongue") { g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z).scale(0.92, 0.7, 0.9).translate(c.x, c.y - 0.004, c.z - 0.004); } g.translate(-head[0], -head[1] - (name === "teethU" ? 0.0048 : name === "tongue" ? 0.0105 : 0.0040), -head[2] + 0.0008); const o = new THREE.Mesh(g, m); o.name = "cast-" + name; o.receiveShadow = true; return o; };
  const B: PersonLook = { ...L, ao: false }, up = mk("teethU", castTeeth(B, true, 0, f.teeth)), low = mk("teethL", castTeeth(B, false, 0, f.teeth)), tongue = mk("tongue", personMaterial(B, { color: new THREE.Color("#8a3b35"), roughness: 0.35, envMapIntensity: 0.3 }, "casttongue", { ambient: "irradiance *= .4; iblIrradiance *= .4; radiance *= .3;" })); return { up, low, tongue };
}
export function eyeballs(who: Person, L: PersonLook, head: N3, f: Face, pc: boolean) {
  const e = who.marks.eye, m = castEye({ ...L, ao: false }, f.eyes ?? ["#170c06", "#4a2813"], f.age ?? 0); return [1, -1].map((s) => { const g = new THREE.SphereGeometry(e.r * 0.985, pc ? 40 : 24, pc ? 28 : 16).rotateX(Math.PI / 2), P = g.getAttribute("position"); for (let i = 0; i < P.count; i++) { const l = Math.hypot(P.getX(i), P.getY(i)) / e.r, u = P.getZ(i) > 0 ? Math.max(0, 1 - (l / 0.48) ** 2) : 0, k = 1 + 0.035 * u; P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.name = "cast-eye"; o.position.set(e.c[0] * s - head[0], e.c[1] - head[1], e.c[2] - head[2]); o.receiveShadow = true; return o; });
}
