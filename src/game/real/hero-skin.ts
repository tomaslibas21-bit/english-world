// Surface and lighting shared by the walkers, swimmers and surfers. The playable
// faces use portrait.py. The surf instructor still uses the procedural fallback.
import { DERMIS } from "./hero-dermis";
import { portraitSheets } from "./hero-portrait";
import * as THREE from "three";
import { still } from "./squeeze";
import { DIRECT, personMaterial, type PersonLook } from "./person";

type N3 = [number, number, number];
/** what is where on a face (m), from tools/real/hero_pack.py */
export interface FaceMap { mouth: { y: number; z: number; half: number; corner?: number }; nose: N3; chin: number; lids: { inner: [number, number]; outer: [number, number]; top: N3; low: N3; crease: [number, number] } }
const A = 1.95, LOW = 0.170, HIGH = 0.098, v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
/** the colour of the skin all over the body, as it is in the body's own picture, and what it is turned into */
const BODY: Record<"man" | "woman", N3> = { man: [0.478, 0.267, 0.174], woman: [0.585, 0.347, 0.242] };
type Place = "all" | "fore" | "side" | "temple" | "bone" | "apple" | "low" | "bridge" | "tip" | "wing" | "between" | "upper" | "under" | "corner" | "bag" | "lip" | "chin" | "jaw" | "ear" | "neck" | "lipU" | "lipL";
/** the skin's colour, place by place, and how rough it is there (as pictures give colours: sRGB) */
const PALETTE: Record<"man" | "woman", Record<Place, [string, number]>> = {
  woman: { all: ["#CB9376", 0.51], fore: ["#D09A7D", 0.42], side: ["#C68F71", 0.49], temple: ["#BB836B", 0.52], bone: ["#D49B80", 0.45], apple: ["#D18C77", 0.49], low: ["#C78D71", 0.55], bridge: ["#D19A7D", 0.50], tip: ["#D78F7D", 0.40], wing: ["#CA806E", 0.40], between: ["#C58A70", 0.43], upper: ["#B97867", 0.46], under: ["#C0856F", 0.48], corner: ["#B66E65", 0.37], bag: ["#C28A72", 0.52], lip: ["#C78A71", 0.47], chin: ["#CD9277", 0.43], jaw: ["#BF886D", 0.55], ear: ["#CB806C", 0.50], neck: ["#BE886A", 0.54], lipU: ["#A95750", 0.42], lipL: ["#BE6863", 0.36] },
  man: { all: ["#BF886C", 0.51], fore: ["#C68F72", 0.43], side: ["#BD876A", 0.49], temple: ["#B78063", 0.54], bone: ["#C9896E", 0.50], apple: ["#C8846B", 0.51], low: ["#BC8367", 0.54], bridge: ["#C78B6E", 0.40], tip: ["#CB856C", 0.38], wing: ["#C07A64", 0.42], between: ["#BC8268", 0.45], upper: ["#AC7260", 0.48], under: ["#B37C67", 0.50], corner: ["#A76558", 0.38], bag: ["#B27A62", 0.56], lip: ["#B98165", 0.50], chin: ["#BD866A", 0.47], jaw: ["#B98165", 0.53], ear: ["#C47E65", 0.48], neck: ["#B17A5D", 0.55], lipU: ["#99594D", 0.47], lipL: ["#B96F62", 0.43] },
};
const linear = (hex: string): N3 => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, NAMES = Object.keys(PALETTE.man) as Place[];
/** what the body's picture has to be multiplied by, so that neck, arms and face are one skin: the colour the face's sheets (tools/real/face) have at the side of the neck */
export const TAN: Record<"man" | "woman", N3> = (() => { const o = { man: [0.445, 0.220, 0.142], woman: [0.532, 0.273, 0.182] }; return { man: o.man.map((x, i) => x / BODY.man[i]) as N3, woman: o.woman.map((x, i) => x / BODY.woman[i]) as N3 }; })();
/** the colour of their skin in the middle of the face */
export const BASE: Record<"man" | "woman", N3> = { man: linear(PALETTE.man.all[0]), woman: linear(PALETTE.woman.all[0]) };
export interface Sheets { player?: "man" | "woman"; colour: THREE.Texture; normal: THREE.Texture; dispose(): void }
export interface FaceIn { p: Float32Array; n: Float32Array; f: ArrayLike<number>; lip: Float32Array; lid: Float32Array; nos?: Float32Array; base: N3; eye: { c: N3; r: number }; hc: N3; map: FaceMap; man: boolean; /** the skin as pictures of the same head show it (tools/real/face/skin.py): square root of its colour, laid out as these sheets */ pic?: THREE.Texture | null }

const NOISE = `float h1(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  vec3 h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1., 0., 0.)), f.x), mix(h1(i + vec3(0., 1., 0.)), h1(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(h1(i + vec3(0., 0., 1.)), h1(i + vec3(1., 0., 1.)), f.x), mix(h1(i + vec3(0., 1., 1.)), h1(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }
  float fb(vec3 p){ return vn(p) * .5 + vn(p * 2.03 + 7.1) * .3 + vn(p * 4.1 + 3.7) * .2; }
  // the nearest of scattered points: how far it is, a number of its own, and the way to it
  vec2 cell(vec3 p, out vec3 to){ vec3 i = floor(p), f = fract(p); vec2 b = vec2(9., 0.); to = vec3(0.); for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 g = vec3(float(x), float(y), float(z)), r = h3(i + g), d = g + r - f; float l = dot(d, d); if (l < b.x) { b = vec2(l, h1(i + g + 11.7)); to = d; } } b.x = sqrt(b.x); return b; }`;
/** a brow: [out from the middle, over the pupils, half its height] (mm), from the nose outwards */
export const BROW: Record<"man" | "woman", N3[]> = {
  man: [[10, 15.5, 2.6], [13, 16.1, 3.6], [18, 16.6, 4.6], [24, 17.2, 5.0], [31, 17.5, 4.6], [37, 18.1, 4.2], [44, 18.6, 3.7], [50, 17.1, 3.0], [56, 15.0, 2.4], [61, 12.5, 1.0]],
  woman: [[11.5, 17.0, 1.4], [14, 17.8, 2.2], [19, 18.55, 2.4], [25, 19.5, 2.5], [31, 20.45, 2.3], [36.5, 21.5, 1.9], [42, 21.9, 1.6], [47, 20.3, 1.3], [52, 18.5, 1.1], [56.5, 17.1, 0.5]],
};
/** Draws the sheets. `p`, `n`, `f`: the skin's points, directions and faces (four corners each); `lip`, `lid`: see hero_face.py `lines` (mm); `nos`: inside the nostrils; `base`: this skin's own colour. */
export function faceSheets(r: THREE.WebGLRenderer, F: FaceIn, pc: boolean): Sheets {
  if (F.pic) return portraitSheets(r, F.pic, F.man);
  const W = pc ? 2048 : 1024, H = pc ? 1536 : 768, g = new THREE.BufferGeometry(), x: number[] = [], n = F.p.length / 3, L = new Float32Array(n * 3), EY = F.eye.c[1], use = new Uint8Array(n); for (let i = 0; i < n; i++) { L[i * 3] = F.lip[i]; L[i * 3 + 1] = F.lid[i]; L[i * 3 + 2] = F.nos ? F.nos[i] : 0; const y = F.p[i * 3 + 1] - EY; use[i] = y > -LOW - 0.02 && y < HIGH + 0.03 && Math.abs(Math.atan2(F.p[i * 3], F.p[i * 3 + 2] - F.hc[2])) < A + 0.3 && Math.abs(F.p[i * 3]) < 0.13 ? 1 : 0; } // (nothing from behind: it would be smeared over the whole sheet)
  for (let i = 0; i < F.f.length; i += 4) { const [a, b, c, d] = [F.f[i], F.f[i + 1], F.f[i + 2], F.f[i + 3]]; if (!use[a] || !use[b] || !use[c]) continue; x.push(a, b, c); if (c !== d && use[d]) x.push(a, c, d); }
  g.setAttribute("position", new THREE.BufferAttribute(F.p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(F.n, 3)); g.setAttribute("aL", new THREE.BufferAttribute(L, 3)); g.setIndex(x);
  const M = F.map, l = M.lids, U = { uC: { value: new THREE.Vector3(0, EY, F.hc[2]) }, uE: { value: v3(F.eye.c) }, uMan: { value: F.man ? 1 : 0 }, uM: { value: new THREE.Vector4(M.mouth.y, M.mouth.z, M.mouth.half, M.mouth.corner ?? 0.0024) }, uN: { value: v3(M.nose) }, uChin: { value: M.chin }, uCr: { value: new THREE.Vector2(...l.crease) }, uIn: { value: new THREE.Vector4(l.inner[0], l.inner[1], l.outer[0], l.outer[1]) }, uBrow: { value: BROW[F.man ? "man" : "woman"].map((b) => new THREE.Vector3(...b)) }, uBase: { value: v3(F.base) }, uPal: { value: NAMES.map((k) => { const w = F.man ? "man" : "woman", [h, ro] = PALETTE[w][k], c = linear(h), a = BASE[w]; return new THREE.Vector4(c[0] / a[0], c[1] / a[1], c[2] / a[2], ro); }) }, uDo: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `attribute vec3 aL; varying vec3 vP; varying vec3 vN; varying vec3 vL; varying vec2 vU; uniform vec3 uC; void main(){ vP = position; vN = normal; vL = aL; vec2 q = position.xz - uC.xz; float a = atan(q.x, q.y); gl_Position = vec4(a / ${A.toFixed(3)}, (position.y - uC.y + ${LOW.toFixed(3)}) / ${(LOW + HIGH).toFixed(3)} * 2. - 1., 1. - 5. * length(q), 1.); vU = gl_Position.xy * .5 + .5; }`,
    fragmentShader: `precision highp float; varying vec3 vP; varying vec3 vN; varying vec3 vL; varying vec2 vU; uniform vec3 uC, uE, uN, uBase, uBrow[10]; uniform vec4 uIn, uM; uniform vec2 uCr; uniform float uMan, uChin; uniform int uDo; uniform vec4 uPal[${NAMES.length}]; ${NAMES.map((k, i) => `\n#define P_${k} uPal[${i}]`).join("")}
 ${NOISE}
      float ga(vec3 p, vec3 c, vec3 r){ vec3 d = (p - c) / r; return exp(-dot(d, d)); }
      float g1(float x, float w){ x /= w; return exp(-x * x); }
      float S(float a, float b, float x){ return smoothstep(a, b, x); }
      // a short hair in every cell, each its own way: how much of it is here
      float stroke(vec3 p, float size, float way, float len, float wide, float share, float sx){ p /= size; vec3 i = floor(p), f = fract(p); float o = 0.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 g = vec3(float(x), float(y), float(z)), r = h3(i + g); if (h1(i + g + 5.3) > share) continue; vec3 d = f - g - r; float a = way + (r.x - .5) * 1.1, c = cos(a), s = sin(a); vec2 u = vec2(d.x * sx * c - d.y * s, d.x * sx * s + d.y * c); o = max(o, S(wide, wide * .4, length(vec2(u.x, d.z * .7))) * S(len, len * .7, abs(u.y))); } return o; }
      void main(){
        vec3 q = vP * 1000., E = uE * 1000., N = uN * 1000.; float ax = abs(q.x), sx = sign(q.x), my = uM.x * 1000., half_ = uM.z * 1000., lip = vL.x, nos = S(.12, .85, vL.z), front = S(E.z - 62., E.z - 30., q.z), warp = vn(q / 11.) - .5, chin = uChin * 1000., woman = 1. - uMan; vec3 e = vec3(ax - E.x, q.y - E.y, q.z - E.z), aq = vec3(ax, q.yz), to; float t = clamp((e.x - uIn.x) / (uIn.z - uIn.x), 0., 1.), upper = e.y > mix(uIn.y, uIn.w, clamp((e.x - uIn.x) / (uIn.z - uIn.x), -.3, 1.3)) ? 1. : 0., lid = vL.y;
        // ---- where: nose, wings, cheeks, forehead, chin, lips, lids
        float tip = ga(aq, vec3(0., N.y + 1., N.z - 5.), vec3(11., 10., 16.)), bridge = ga(aq, vec3(0., N.y + 22., N.z - 16.), vec3(7., 17., 20.)), nose = max(tip, bridge * .7), wing = ga(aq, vec3(15., N.y - 4., N.z - 17.), vec3(6., 8., 12.)), cheek = ga(aq, vec3(41., E.y - 36., E.z - 4.), vec3(20., 18., 30.)), apple = ga(aq, vec3(32. + 5. * warp, E.y - 33. + 6. * (vn(q / 17. + 3.) - .5), E.z + 6.), vec3(17., 14., 30.)), low = S(E.y - 48., E.y - 66., q.y) * S(22., 40., ax), brow_ = S(E.y + 26., E.y + 38., q.y) * S(E.y + 90., E.y + 70., q.y) * front, fore = brow_ * g1(ax, 34.), chinm = ga(q, vec3(0., my - 31., E.z + 26.), vec3(13., 11., 26.)), near_ = S(14., 9., lid), under = near_ * (1. - upper) * S(1.2, 3.5, lid) * S(13., 7., lid + 2. * warp), ears = S(75., 79., ax);
        float seam = my + uM.w * 1000. * pow(clamp(ax / half_, 0., 1.), 2.6), ul = S(-.35, .35, q.y - seam), lips = S(-.55, .65, lip + .30 * (vn(q / .8) - .5)) * step(-30., lip), arch = sin(3.14159 * clamp(t * .92 + .04, 0., 1.)), cr = .3 + uCr.x * (.62 + .38 * arch) + .35 * (vn(q / 3.) - .5);
        // ---- a day and a half of beard: thick at the moustache, the chin and along the jaw, thin on the cheeks, almost none beside the soul patch
        float yl = q.y - my, mous = ga(vec3(ax, yl, 0.), vec3(17., 13.5, 0.), vec3(17., 6.5, 1.)) * S(2., 5., ax + .6 * max(0., yl - 10.)) + .5 * ga(vec3(ax, yl, 0.), vec3(0., 15., 0.), vec3(6., 5., 1.)), soul = ga(vec3(ax, yl, 0.), vec3(0., -15.5, 0.), vec3(6.5, 4.5, 1.)), chinb = S(-21., -31., yl) * S(36., 20., ax) * (.72 + .5 * S(-32., -44., yl)) + .62 * exp(-pow((ax - 33. - .10 * yl) / 5.5, 2.)) * S(4., -6., yl) * S(-40., -26., yl), jaw = S(E.y - 62., E.y - 82., q.y + 8. * warp - .16 * ax) * S(18., 34., ax), cheeks = S(E.y - 44., E.y - 60., q.y + 6. * warp) * S(30., 46., ax) * .42, side = S(62., 68., ax) * S(E.y - 6., E.y - 26., q.y), beard = uMan * front * clamp(max(max(max(mous, soul * .85), max(chinb, jaw * .85)), max(cheeks, side * .7)), 0., 1.) * (1. - S(-2.2, .3, lip) * step(-30., lip)) * S(chin - 24., chin - 6., q.y + 5. * warp) * (.72 + .5 * vn(q / 6.)); beard = max(beard, uMan * side * .6 * S(chin - 14., chin + 6., q.y) * S(E.z - 96., E.z - 84., q.z));
        float st = beard > .02 ? max(max(stroke(q, .98, .35, .30, .150, clamp(beard * 1.15, 0., .82), sx), stroke(q + 7.7, .80, .75, .30, .155, clamp(beard * 1.0, 0., .74), sx) * .92), stroke(q * 1.02 + 3.1, .62, .15, .32, .150, clamp(beard * .95 - .08, 0., .62), sx) * .70) : 0.;
        vec2 c1 = cell(q / mix(.74, .60, brow_), to); float zone = .40 + .60 * clamp(nose + apple * .8 + chinm * .5 + fore * .35, 0., 1.), pore = S(.42, .06, c1.x) * (.5 + .7 * c1.y) * zone * (1. - lips) * (1. - .85 * near_) * front * (1. - nos);
        // ---- freckles: a few clear ones over nose and cheeks, many faint ones, none like another
        vec3 tf; float wob = .22 * vn(q / .35); vec2 fc = cell(q / 2.3, tf), f2 = cell(q / 1.35 + 9., tf); float fz = clamp(ga(aq, vec3(25., E.y - 27., E.z + 8.), vec3(21., 12., 34.)) + nose * .8 + .22 * fore, 0., 1.) * front * mix(.18, 1., woman), fr = S(.36, .13, fc.x + wob) * step(fc.y, fz * .62) * (.30 + .70 * fract(fc.y * 37.)) + S(.36, .12, f2.x + wob) * step(f2.y, fz * .55) * (.15 + .4 * fract(f2.y * 53.));
        float inlip = lips * S(-.1, 1.6, lip), lx = q.x + .9 * (vn(q / vec3(1.7, 3.1, 9.)) - .5) + .016 * q.x * abs(yl), fur = S(.62, .95, vn(vec3(lx * 2.3, yl * .16, 3.))) * .8 + S(.60, .95, vn(vec3(lx * 5.1, yl * .22, 8.))) * .4;
        float by = 99., bh = 0.; for (int i = 0; i < 9; i++) if (ax >= uBrow[i].x && ax < uBrow[i + 1].x) { float u = (ax - uBrow[i].x) / (uBrow[i + 1].x - uBrow[i].x); by = mix(uBrow[i].y, uBrow[i + 1].y, u); bh = mix(uBrow[i].z, uBrow[i + 1].z, u); } float br = S(1.15, .35, abs(q.y - E.y - by) / max(bh, .3) + .4 * (vn(q / 1.1) - .5)) * front * S(uBrow[0].x + 1., uBrow[0].x + 7., ax);
        if (uDo == 0) { // ---------------- how high (mm)
          float h = .020 * (fb(q / 4.2) - .5) + .024 * (vn(q / 1.5) - .5) + .015 * (vn(q / .55) - .5); h -= pore * mix(.055, .072, uMan); h -= .012 * S(.09, .0, abs(vn(q * vec3(1., .75, 1.) / .85 + 4.) - .5)) * (1. - lips);
          h -= near_ * upper * (.20 * g1(lid - cr, .42) * S(.02, .15, t) + .020 * S(.65, 1., sin(lid * 5.2 + 3. * vn(q / 2.4))) * S(cr + 1., cr + 3., lid)); h -= under * .010 * S(.55, 1., sin(lid * 3.1 + 4. * vn(q / 1.9)));
          { vec2 o = vec2(e.x - uIn.z - 2., e.y - uIn.w); float ra = length(o), an = atan(o.y, o.x); h -= mix(.0, .022, uMan) * pow(abs(sin(an * 7.5 + warp * 2.)), 14.) * S(1., 4., ra) * S(12., 6., ra) * S(1.4, .6, abs(an)) * step(0., o.x); }
          h -= uMan * brow_ * .034 * (g1(q.y - E.y - 40. - 2. * sin(q.x * .06) - 5. * warp, .55) + .8 * g1(q.y - E.y - 51. + 2. * sin(q.x * .05) - 6. * warp, .6)) * S(46., 22., ax) * S(.25, .6, vn(q / vec3(14., 5., 14.)));
          { float py = S(my + 9.5, my + 13., q.y) * S(N.y - 6., N.y - 10., q.y); h += py * (.13 * g1(ax - 3.6, 1.7) - .12 * g1(ax, 1.9)); } // (the little valley under the nose)
          { vec2 a = vec2(18., N.y - 1.), b = vec2(half_ + 6.5, my + 3.), p2 = vec2(ax, q.y), ab = b - a; float k = clamp(dot(p2 - a, ab) / dot(ab, ab), 0., 1.), dd = length(p2 - a - ab * k - vec2(2.2 * sin(3.14 * k), 0.)); h -= mix(.05, .14, uMan) * exp(-dd * dd / 5.) * S(1., .55, k) * front; }
          h += mix(.045, .10, uMan) * g1(lip + .3, .8) * front * step(-30., lip) - inlip * (.050 * fur + .024 * (vn(q / .7) - .5)); h += st * .045 + beard * .02 * (vn(q / .6) - .5) + br * .05 * (vn(vec3(q.x * 3., q.y * .9, q.z)) - .5);
          h += fr * .006;
          gl_FragColor = vec4(h, 0., 0., 1.); return; }
        // ---------------- the skin's colour, and how rough it is: place by place, then uneven in three sizes
        float big = fb(q / 26.), big2 = fb(q / 19. + 31.), mid = fb(q / 4.6 + 5.), mid2 = fb(q / 2.6 + 17.), fine = vn(q / .8); vec3 aw = aq + vec3(5., 4., 0.) * (vec3(vn(q / 13.), vn(q / 12. + 9.), .5) - .5) * 2.; vec4 G = P_all;
        #define PUT(P, w) G = mix(G, P, clamp(w, 0., 1.))
        float down = S(-.25, -.75, vN.y) * S(E.y - 62., E.y - 84., q.y); PUT(P_neck, max(S(chin + 8., chin - 12., aw.y), down)); PUT(P_low, S(E.y - 42., E.y - 60., aw.y) * S(20., 38., aw.x) * (1. - down)); PUT(P_jaw, S(E.y - 66., E.y - 88., aw.y - .10 * aw.x) * S(22., 42., aw.x) * .85);
        PUT(P_fore, ga(vec3(aw.xy, 0.), vec3(0., E.y + 46., 0.), vec3(33., 25., 1.)) * 1.2); PUT(P_side, ga(vec3(aw.xy, 0.), vec3(47., E.y + 43., 0.), vec3(14., 22., 1.))); PUT(P_temple, S(51., 62., aw.x) * S(E.y - 16., E.y + 2., aw.y)); PUT(P_bone, ga(aw, vec3(49., E.y - 21., E.z - 8.), vec3(15., 11., 30.)) * 1.1); PUT(P_apple, ga(aw, vec3(33., E.y - 34., E.z + 6.), vec3(16., 13., 30.)) * (.7 + .6 * big));
        PUT(P_chin, chinm); PUT(P_lip, ga(vec3(ax, q.y - my, 0.), vec3(0., 13., 0.), vec3(17., 6., 1.)) * front); PUT(P_between, ga(aq, vec3(0., E.y + 13., E.z + 14.), vec3(9., 13., 24.))); PUT(P_bridge, bridge); PUT(P_wing, wing); PUT(P_tip, tip * 1.1); PUT(P_ear, ears * S(-.02, -.4, vL.z)); PUT(P_bag, under * (.60 + .4 * mid)); PUT(P_under, near_ * (1. - upper) * S(4.5, 2.5, lid)); PUT(P_upper, near_ * upper * S(cr + 1.2, cr - .6, lid)); PUT(P_corner, ga(aq, vec3(E.x - 18.5, E.y - 4., E.z + 8.), vec3(4., 4., 9.)) * .9);
        vec3 C = G.rgb; float ro = G.a, calm = 1. - .75 * near_;
        // 15 to 50 mm: warmer here, browner there; 2 to 10 mm: patches of red and of tan; under 1 mm: grain
        C *= 1. + calm * (vec3(.10, .16, .15) * (big - .5) + vec3(-.02, -.13, -.09) * (big2 - .5)); C *= 1. + calm * (vec3(.01, -.10, -.08) * S(.46, .80, mid) + vec3(-.05, -.08, -.10) * S(.50, .85, mid2) * .7 + vec3(.10, .13, .13) * (mid - .5)); C *= 1. + .055 * (fine - .5) + .05 * (vn(q / .42) - .5);
        C *= mix(vec3(1.), vec3(.88, .79, .77), ga(aq, vec3(E.x - 17., E.y + 5., E.z + 9.), vec3(7., 8., 12.)) * .8 + near_ * upper * S(cr, cr + 1.5, lid) * S(cr + 9., cr + 3., lid) * .40); C *= mix(vec3(1.), vec3(.42, .30, .28), near_ * upper * g1(lid - cr, mix(.50, .58, uMan)) * S(.03, .20, t) * S(1.25, .9, (e.x - uIn.x) / (uIn.z - uIn.x)) * .72); // (the crease over the lid)
        C *= mix(vec3(1.), vec3(.58, .42, .34), clamp(fr, 0., 1.) * mix(.55, 1., woman) * (1. - near_ * .6)); C *= mix(vec3(1.), vec3(.84, .77, .74), pore * .5);
        // the edge of the upper lid, where the lashes stand: a soft dark line, thicker outside; a faint one below; the wet rim
        { float at = mix(1.15, 1.45, S(.12, .7, t)), tt = (e.x - uIn.x) / (uIn.z - uIn.x), wd = mix(.42, .72, S(.08, .7, t)) * mix(1., .85, uMan); C = mix(C, C * vec3(.98, .74, .70), near_ * upper * S(1.05, .55, lid) * .7); C = mix(C, C * vec3(.085, .070, .068), near_ * upper * g1(lid - at, wd) * S(.02, .16, t) * S(1.06, .96, tt) * mix(.95, .80, uMan)); C *= mix(vec3(1.), vec3(.62, .50, .47), near_ * upper * g1(lid - at - .7, .9) * S(.05, .3, t) * S(1.08, .9, tt) * .6); C *= mix(vec3(1.), vec3(.55, .43, .40), near_ * (1. - upper) * g1(lid - 1.5, .55) * S(.05, .3, t) * mix(.55, .40, uMan)); C = mix(C, C * vec3(1.12, .74, .72), near_ * (1. - upper) * S(1.0, .45, lid) * .8); }
        // the beard: cooler and a little darker, then every hair
        { float bs = clamp(beard, 0., 1.) * (.75 + .5 * mid); C *= mix(vec3(1.), vec3(.40, .54, .66), bs * .34); C = mix(C, vec3(.085, .090, .098) * (1. + .5 * bs), st * mix(.70, .92, clamp(beard * 1.3, 0., 1.))); } C *= mix(vec3(1.), vec3(.50, .43, .40), br * mix(.62, .72, uMan));
        // lips: the upper one darker, the lower one full of blood and lighter in the middle, a dark seam
        { vec3 up = P_lipU.rgb, lo = P_lipL.rgb * (1. + mix(.05, .14, uMan) * ga(vec3(ax, yl, 0.), vec3(0., -5.5, 0.), vec3(13., 3.2, 1.))); vec3 lc = mix(lo, up, ul); lc = pow(lc, vec3(1.45)); lc *= (1. - .16 * fur * inlip) * (.93 + .14 * mid); C = mix(C, lc, lips * mix(.90, .86, uMan)); float sm = g1(q.y - seam, .55) * S(half_ + 2., half_ - 1., ax) * front; C = mix(C, vec3(.22, .10, .11), sm * .88); C *= 1. - mix(.40, .30, uMan) * ga(vec3(ax, q.y, 0.), vec3(half_ + mix(1.6, .6, uMan), seam, 0.), mix(vec3(4.2, 2.3, 1.), vec3(2.4, 1.6, 1.), uMan)) * front; C *= mix(vec3(1.), vec3(1.05, 1.02, 1.), g1(lip + 1.1, .7) * front * ul * step(-30., lip) * .8); }
        C = mix(C, vec3(.13, .075, .070), nos * .94); C *= mix(vec3(1.), vec3(.78, .62, .56), S(.02, .3, vL.z) * .8);
        // marks of their own: a mole or two, a few small spots
        { float mo = uMan > .5 ? .9 * g1(length(q - vec3(-50., E.y - 58.5, q.z)), .8) * step(0., -q.x) + .7 * g1(length(q - vec3(-49.5, E.y - 49., q.z)), .6) + .8 * g1(length(q.xy - vec2(33., E.y - 83.)), .6) : .9 * g1(length(q.xy - vec2(-37., E.y - 59.)), .65) * step(0., -q.x) + .6 * g1(length(q.xy - vec2(18., E.y - 60.)), .5); vec2 sp = cell(q / 13., tf); mo += .55 * S(.055, .02, sp.x) * step(sp.y, .55); C *= mix(vec3(1.), vec3(.42, .27, .21), clamp(mo * front, 0., 1.)); }
        ro += .07 * beard + .08 * (mid - .5) + .08 * (fine - .5) + .14 * pore + .07 * (big - .5); ro = mix(ro, mix(P_lipL.a, P_lipU.a, ul) + .10 * fur, lips); ro = mix(ro, .22, near_ * (1. - upper) * S(.9, .3, lid)); ro = mix(ro, .8, nos);
        gl_FragColor = vec4(sqrt(clamp(C * uBase, 0., 1.)), clamp(ro, 0., 1.)); }` });
  const rt = (type: THREE.TextureDataType, mips: boolean, depth: boolean) => new THREE.WebGLRenderTarget(W, H, { type, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter, magFilter: mips ? THREE.LinearFilter : THREE.NearestFilter, depthBuffer: depth, anisotropy: mips ? 8 : 1 }), high = rt(THREE.HalfFloatType, false, true), colour = rt(THREE.UnsignedByteType, true, true), normal = rt(THREE.UnsignedByteType, true, false);
  const mesh = new THREE.Mesh(g, m), s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), was = r.getRenderTarget(), tone = r.toneMapping, clear = r.getClearColor(new THREE.Color()).clone(), ca = r.getClearAlpha(), b2 = F.base.map(Math.sqrt); mesh.frustumCulled = false; s.add(mesh); r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(high); r.setClearColor(0x000000, 1); r.clear(); r.render(s, cam); U.uDo.value = 1; r.setRenderTarget(colour); r.setClearColor(new THREE.Color().setRGB(b2[0], b2[1], b2[2], THREE.LinearSRGBColorSpace), 0.55); r.clear(); r.render(s, cam);
  // from heights to directions; blue: how deep a point lies among those round it
  const m2 = new THREE.ShaderMaterial({ uniforms: { t: { value: high.texture } }, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D t; const vec2 px = vec2(${(1 / W).toFixed(8)}, ${(1 / H).toFixed(8)}); float h(float x, float y){ return texture2D(t, v + vec2(x, y) * px).r; } void main(){ float x = (h(1., 1.) + 2. * h(1., 0.) + h(1., -1.) - h(-1., 1.) - 2. * h(-1., 0.) - h(-1., -1.)) / 8., y = (h(1., 1.) + 2. * h(0., 1.) + h(-1., 1.) - h(1., -1.) - 2. * h(0., -1.) - h(-1., -1.)) / 8.; float c = h(0., 0.), b = 0.; for (int i = 0; i < 8; i++) { float a = float(i) * .7854; b += h(cos(a) * 3., sin(a) * 3.) + h(cos(a) * 6., sin(a) * 6.); } b = (c - b / 16.) * 5.; vec2 sl = vec2(x / ${((2 * A * 0.09 * 1000) / W).toFixed(5)}, y / ${(((LOW + HIGH) * 1000) / H).toFixed(5)}); gl_FragColor = vec4(normalize(vec3(-sl, 1.)).xy * .5 + .5, clamp(.5 + b, 0., 1.), 1.); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m2), s2 = new THREE.Scene(); q.frustumCulled = false; s2.add(q); r.setRenderTarget(normal); r.render(s2, cam); r.setRenderTarget(was); r.setClearColor(clear, ca); r.toneMapping = tone; high.dispose(); m.dispose(); m2.dispose(); g.dispose(); q.geometry.dispose(); still(colour.texture, normal.texture); return { colour: colour.texture, normal: normal.texture, dispose() { colour.dispose(); normal.dispose(); } };
}
/** where each point of the drawn skin lies on the sheets, how much they count there, and how far it lies under the hair (`line`: where that begins) */
export function onSheets(g: THREE.BufferGeometry, EY: number, hc: N3, head: number, line: (f: number) => number, short = false, ears?: { p: Float32Array; mark: Float32Array }) {
  // (`mark`: below 0 what belongs to an ear, by the body's points; the drawn ones are copies of them)
  const key = (x: number, y: number, z: number) => Math.round(x * 2e5) * 4e10 + Math.round(y * 2e5) * 1e5 + Math.round(z * 2e5), ear = new Map<number, number>(); if (ears) for (let i = 0; i < ears.mark.length; i++) if (ears.mark[i] < 0) ear.set(key(ears.p[i * 3], ears.p[i * 3 + 1], ears.p[i * 3 + 2]), -ears.mark[i]);
  const nr = g.getAttribute("normal"), p = g.getAttribute("position"), si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight"), o = new Float32Array(p.count * 4), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < p.count; i++) { let h = 0; for (let j = 0; j < 4; j++) if (si.getComponent(i, j) === head) h += sw.getComponent(i, j); const x = p.getX(i), y = p.getY(i) - EY, z = p.getZ(i) - hc[2], a = Math.atan2(x, z); o[i * 4] = 0.5 + a / (2 * A); o[i * 4 + 1] = (y + LOW) / (LOW + HIGH); const own = ear.get(key(x, p.getY(i), p.getZ(i))) ?? 0, bare = 1 - Math.min(1, 1.6 * own), behind = own > 0 && nr ? Math.min(1, own * 3) * ss(-0.05, -0.45, nr.getZ(i)) : 0; // (an ear's back lies under the same spot of the sheet as its front: it takes the body's skin)
    o[i * 4 + 3] = h > 0.03 && Math.abs(x) < 0.0765 && !(!short && Math.abs(x) > 0.058 && y < 0.007 && y > -0.055 && Math.abs(a) > 1.12 && Math.abs(a) < 2.0) ? bare * (1 - (short ? 0.10 : 0.12) * ss(0.85, 1.05, Math.abs(a)) * ss(0.045, 0.0, y)) * ss((short ? -.003 : -.004) - .005*ss(.69,.93,Math.abs(a))*ss(1.46,1.08,Math.abs(a)), short ? 0.0058 + 0.019 * ss(.81, 1.03, Math.abs(a)) * ss(1.40, 1.17, Math.abs(a)) + 0.0130 * ss(0.75, 0.55, Math.abs(a)) + 0.018 * ss(2.0, 2.4, Math.abs(a)) : 0.012 - 0.006 * ss(0.5, 0.15, Math.abs(a)) + 0.024 * ss(0.85, 1.6, Math.abs(a)), y - line(Math.abs(a)) - (short ? 0.003 * ss(2.0, 2.4, Math.abs(a)) : 0)) : 0; o[i * 4 + 2] = ss(1.0, 0.86, Math.abs(a) / A) * ss(-.149, -.120, y) * ss(HIGH, HIGH - 0.02, y) * ss(0.02, 0.25, h) * (1 - behind); }
  g.setAttribute("aF", new THREE.BufferAttribute(o, 4)); return g;
}
/** The skin's directions made even where `w` says so (0 to 1), over about `far` metres; the shape stays. The ridge of a nose turned from side to side within a few millimetres: the sun drew a hard stripe down it. */
export function evenOut(n: Float32Array, p: Float32Array, f: ArrayLike<number>, w: Float32Array, far: number) {
  const next = new Map<number, Set<number>>(), put = (a: number, b: number) => { if (!w[a]) return; const s = next.get(a); if (s) s.add(b); else next.set(a, new Set([b])); }; for (let i = 0; i < f.length; i += 4) for (let j = 0; j < 4; j++) { const a = f[i + j], b = f[i + ((j + 1) % 4)]; if (a !== b) { put(a, b); put(b, a); } }
  let sum = 0, cnt = 0; for (const [a, S] of next) for (const b of S) { sum += Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); cnt++; } const times = Math.min(80, Math.round(3 * (far / (sum / Math.max(1, cnt))) ** 2)), now = new Map<number, N3>();
  for (let k = 0; k < times; k++) { for (const [a, S] of next) { let x = 0, y = 0, z = 0; for (const b of S) { x += n[b * 3]; y += n[b * 3 + 1]; z += n[b * 3 + 2]; } const c = S.size, u = 0.65 * w[a]; x = n[a * 3] + (x / c - n[a * 3]) * u; y = n[a * 3 + 1] + (y / c - n[a * 3 + 1]) * u; z = n[a * 3 + 2] + (z / c - n[a * 3 + 2]) * u; const l = Math.hypot(x, y, z) || 1; now.set(a, [x / l, y / l, z / l]); } for (const [a, v] of now) n.set(v, a * 3); }
}
/** The edges of the lids as they are drawn, each eye by itself (hers differ by a millimetre and more): nine heights over the eye's middle (mm) from the inner corner to the outer one, and where these are.
 * `rim`: the body's points along them; `y`: over which height, `x`: from where, for the left and the right eye. As words for a picture's program: `lidUp(side, t)`, `lidLow(side, t)`, `lidAt(side, x)` = how far from corner to corner. */
export function lidLines(p: Float32Array, rim: Record<"l" | "r", { up: number[]; low: number[] }>, y: [number, number], x: [number, number]): string {
  const Y: number[] = [], X: number[] = []; (["l", "r"] as const).forEach((sd, k) => {
    const L = [rim[sd].up, rim[sd].low].map((q) => q.map((i) => [Math.abs(p[i * 3]) * 1000 - x[k], (p[i * 3 + 1] - y[k]) * 1000] as [number, number]).sort((a, b) => a[0] - b[0])), x0 = Math.min(L[0][0][0], L[1][0][0]), x1 = Math.max(L[0][L[0].length - 1][0], L[1][L[1].length - 1][0]); X.push(x0, x1);
    for (const l of L) for (let i = 0; i <= 8; i++) { const at = x0 + ((x1 - x0) * i) / 8; let j = 1; while (j < l.length - 1 && l[j][0] < at) j++; const u = Math.min(1, Math.max(0, (at - l[j - 1][0]) / Math.max(1e-6, l[j][0] - l[j - 1][0]))); Y.push(l[j - 1][1] + (l[j][1] - l[j - 1][1]) * u); }
  });
  const v = (a: number[]) => a.map((q) => q.toFixed(3)).join(","); return `const float LID_Y[36] = float[36](${v(Y)}); const vec4 LID_X = vec4(${v(X)}); float lidAt(int e, float x){ return e == 0 ? (x - LID_X.x) / (LID_X.y - LID_X.x) : (x - LID_X.z) / (LID_X.w - LID_X.z); } float lidY(int o, float t){ float f = clamp(t, 0., 1.) * 8.; int i = int(min(f, 7.)); return mix(LID_Y[o + i], LID_Y[o + i + 1], f - float(i)); } float lidUp(int e, float t){ return lidY(e * 18, t); } float lidLow(int e, float t){ return lidY(e * 18 + 9, t); }`;
}
/** Transmission near the sun-facing edge of thin skin. */
const THROUGH = " vec3 through(){ vec3 s = vec3(0.); for (int i = 0; i < 3; i++) { float a = float(i) * 2.0944 + .5; vec2 o = vOwn.xy + vec2(cos(a), sin(a)) * ownR * .9; s += texture(ownMap, vec3(o, vOwn.z - .00096)) * vec3(.32, .30, .18) + texture(ownMap, vec3(o, vOwn.z - .00147)) * vec3(.19, .055, .012) + texture(ownMap, vec3(o, vOwn.z - .0021)) * vec3(.14, .012, .0) + texture(ownMap, vec3(o, vOwn.z - .0031)) * vec3(.10, .0, .0); } return s / 3.; }";
/** What lies under the skin between chin and chest: the two cords from behind the ears down to the pit of the throat, the pit, the collarbones and the hollows over them, his Adam's apple. Heights in metres,
 * places measured from the pit (17 cm under the eyes); `gPit`: how much light from around gets into the hollows. */
const THROAT = (eye: number, man: boolean) => `float gPit = 1.; float throat(vec3 p) { float x = abs(p.x), y = p.y - ${(eye - (man ? 0.172 : 0.165)).toFixed(4)}; if (y < -.05 || y > .125 || x > .17 || p.z < -.03) return 0.; float t = clamp(y / .115, 0., 1.), front = smoothstep(-.03, .02, p.z);
  float pit = exp(-x * x / .000150 - y * y / .000190), s = max(y, -.02) / .115, dc = (x - .0125 - .0455 * s * (1.18 - .18 * s)) / mix(.0062, .0105, t), cord = exp(-dc * dc) * smoothstep(-.012, .008, y) * smoothstep(.122, .070, y), yc = y + .008 + .05 * x - .004 * sin((x - .02) * 45.), bone = exp(-yc * yc / .000078) * smoothstep(.010, .024, x) * smoothstep(.168, .12, x), over = exp(-(yc - .018) * (yc - .018) / .000150) * smoothstep(.022, .045, x) * smoothstep(.13, .085, x);
  gPit = 1. - front * (${man ? ".24" : ".20"} * pit + .20 * over * (1. - cord)); return front * (cord * ${man ? ".0033" : ".0016"} + bone * ${man ? ".0033" : ".0027"} - over * ${man ? ".0027" : ".0022"} - pit * ${man ? ".0044" : ".0029"}${man ? " + .0034 * exp(-x * x / .000120 - (y - .050) * (y - .050) / .000190)" : ""}); }`;
// The exposed strip between the lifted wave and the forehead. Taper
// the pigment hair by hair so the skin can show through the first row.
const hairline = `
#ifdef HAS_FIELD
  if (uFieldSix>.5 && vF.w>0. && vB.z>.091 && vB.y>1.63) {
    vec3 p = vB-vec3(.017,1.58914,.04345);
    float fan = smoothstep(.048,.074,p.z)*(1.-smoothstep(.049,.070,abs(vB.x)));
    float h = p.y-.065+4.9*vB.x*vB.x;
    float side = p.x*inversesqrt(.000041+p.x*p.x);
    float root = p.x-side*h*(.38+10.*h);
    root += .00062*sin(550.*root+h*91.);
    float band = pn(vec2(root*392.,h*52.));
    float tooth = (pn(vec2(root*1310.,h*64.))-.5)*h2 + (pn(vec2(root*3030.,h*107.))-.5)*h1;
    float deep = h+.005*(band-.5)+.008*tooth;
    float coverage = smoothstep(-.003,.014,deep);
    float gap = 1.-smoothstep(.0001,.0035,abs(p.x+.0016*(band-.5)));
    float opening = (1.-.15*gap)*(1.-.43*(1.-coverage));
    un *= mix(1.,opening,fan);
    // Warm shafts in the shadow of the front wave follow the lean of
    // the roots all the way up to the part, including on the phone.
    q = mix(q,vec3(.049,.033,.024)*(.52+.92*band+.59*tooth),fan);
  }
#endif
`;

/** Skin: light goes in and comes out a little further on, red light furthest; an oily and a dull sheen, as the sheets say. */
export function heroSkin(L: PersonLook, map: THREE.Texture, normal: THREE.Texture, S: Omit<Sheets, "dispose">, hair: N3, sun: N3, /** (where hair is parted, the middle of the head's z: a thin line of skin shows there) */ part?: number, /** the scalp's own colour under strips that leave gaps (phones), drawn with strokes like hair */ paint?: N3, /** where it is thin enough for the sun to come through: above this height (ears, nose), further out than this and lower than that (fingers), on the body at rest */ thin?: [number, number, number], /** the left eye's middle, on the body at rest */ eye?: N3, /** under her shorts (hero-folds.ts): no sun there; the further her legs are apart (y), the more light gets between them */ under?: THREE.IUniform<THREE.Vector2>, /** where the lips meet: its height, how much higher the corners are, half its width (m), how far the mouth is open (0 to 1) */ lips?: THREE.IUniform<THREE.Vector4>, lids?: /** `lidLines` over the left eye's height, from the middle of the face */ string, /** how far ahead the lips are */ mouthZ = 0.15, smile?: THREE.IUniform<number>): THREE.MeshStandardMaterial {
  const player = S.player, male = player === "man";
  // Positive vF.w is reserved for the scalp. At hand level use its negative
  // range for finger weights (the two shipped rigs use indices 22 through 51).
  // This keeps the detail off the adjoining thigh without a new attribute.
  const digits = player ? " if (position.y < .90) vF.w = -dot(skinWeight,step(vec4(21.5),skinIndex));" : "";
  const creases = player && smile && eye && L.tier === "pc";
  const detail = player ? `{
    float jaw = ${male ? "81.+41." : "74.+35."}*smoothstep(.060,.132,vB.z);
    float cover = vF.z*smoothstep(-jaw-6.,-jaw+14.,268.*vF.y-170.);
    skinDetail(vB,vBn,(1.-cover)*(1.-gUnder)*(1.-gIn),${male ? "1." : "0."},diffuseColor.rgb,gFace.a);
    ${creases ? `
    // Fine folds fan out from the outer canthus. The existing smile
    // raises their relief and the lower lid moves with the expression.
    vec2 corner = vec2(abs(vB.x)*1000.-${male ? "46.5" : "42.1"},
        (vB.y-${eye![1].toFixed(6)})*1000. + ${male ? ".3" : "-.36"} + .32*sign(vB.x));
    float cheek = smoothstep(.5,3.,corner.x)*(1.-smoothstep(8.,14.,corner.x))
      *smoothstep(.15,.83,uSmile)*cover;
    if (cheek > 0. && abs(corner.y)<13.) {
      float d = corner.y + .16*corner.x + .26*sin(.68*corner.x + sign(vB.x));
      float lines = bell((d+.4)/.46) + .58*bell((d+1.6+.34*corner.x)/.61)
        + .43*bell((d-.7-.39*corner.x)/.51);
      gHeight -= .000073*cheek*lines;
      diffuseColor.rgb *= 1.-.058*cheek*lines;
    }
    ` : ""}
  }` : "";
  const uniforms = { ...(creases ? {uSmile:smile} : {}), uFaceC: { value: S.colour }, uFaceN: { value: S.normal }, ...(under ? { uUnder: under } : {}), ...(lips ? { uLips: lips } : {}) }, m = personMaterial(L, { map, normalMap: normal, normalScale: new THREE.Vector2(0.8, 0.8), color: new THREE.Color().setRGB(...sun), roughness: 0.55, envMapIntensity: 1 }, `hero-skin${creases ? "-smile" : ""}${player ? (male ? "-m" : "-w") : ""}${part === undefined ? "" : "-p"}${paint ? "-h" : ""}${under ? "-u" : ""}${lips ? "-l" : ""}`, {
    uniforms, vert: "attribute vec4 aF; varying vec4 vF;" + (under ? " uniform vec2 uUnder; varying float vUnder;" : ""), vertMain: "vF = aF;" + digits + (under ? " vUnder = uUnder.x * smoothstep(.768, .784, position.y) * smoothstep(1.02, 1., position.y) * smoothstep(.122, .112, abs(position.x));" : ""), late: under ? "vO = mix(vO, max(vO, mix(.32, .60, uUnder.y)), smoothstep(.125, .060, abs(position.x)) * smoothstep(.55, .66, position.y) * smoothstep(1., .93, position.y));" : "", frag: (creases ? "uniform float uSmile; " : "") + (under ? "varying float vUnder; " : "") + "varying vec4 vF; uniform sampler2D uFaceC, uFaceN; float gUnder, gLip = 0., gEar = 0., gRidge = 0.; vec3 gFlat; vec4 gFace; float gDeep, gSun = 1., gTown = 1., gNose = 0., gSeam = 1., gIn = 0., gPocket = 0., gWetL = 0., gConch = 0.; vec3 gThru = vec3(0.), gPen = vec3(1.);" + (lips ? " uniform vec4 uLips;" : "") + (lids ? " " + lids : "") + (L.tier === "pc" ? THROUGH : "") + (player ? DERMIS : "") + (eye ? THROAT(eye[1], part === undefined) : ""),
    color: `{ vec4 f4 = texture2D(uFaceC, vF.xy); ${eye ? `{ vec2 e_ = vec2(vB.x, vB.y - ${eye[1].toFixed(4)}) * 1000.; gRidge = exp(-e_.x * e_.x / 130.) * smoothstep(-56., -44., e_.y) * smoothstep(-2., -14., e_.y) * vF.z;  }` : ""} gFace = vec4(f4.rgb * f4.rgb, mix(.57, f4.a, vF.z)); ${lids && eye ? `{ /* the lids' edges: the sheet looks at them from in front and has next to nothing of them. The upper one is seen from below, with the lashes on it: a dark line right to the eyeball; the lower one is a rosy, wet rim */ int sd = vB.x > 0. ? 0 : 1; float y_ = (vB.y - ${eye[1].toFixed(5)}) * 1000., t_ = lidAt(sd, abs(vB.x) * 1000.), du = y_ - lidUp(sd, t_), dl = lidLow(sd, t_) - y_, on_ = step(${eye[2].toFixed(4)}, vB.z) * vF.z; gFace.rgb *= mix(vec3(1.), vec3(.17, .125, .115), smoothstep(1.35, .70, du) * smoothstep(-3., -2.2, du) * smoothstep(.02, .22, t_) * smoothstep(1.01, .95, t_) * on_ * LASHLINE); gFace.rgb = mix(gFace.rgb, vec3(.44, .185, .150), smoothstep(.85, .25, dl) * smoothstep(-2.4, -1.6, dl) * smoothstep(.0, .10, t_) * smoothstep(.97, .74, t_) * on_ * .62); }`.replace("LASHLINE", part === undefined ? ".25" : ".43") : ""} diffuseColor.rgb = mix(diffuseColor.rgb, gFace.rgb, vF.z); gLip = smoothstep(2.9, 3.6, diffuseColor.r / max(diffuseColor.g, .001)) * vF.z; ${eye ? `{ /* Limit reflections in the sheltered concha. */ vec3 e_ = vec3(abs(vB.x), vB.y - ${eye[1].toFixed(4)}, vB.z); gEar = smoothstep(.0580, .0615, e_.x) * smoothstep(-.056, -.048, e_.y) * smoothstep(.024, .016, e_.y) * smoothstep(-.012, .0, e_.z) * smoothstep(.085, .070, e_.z) * smoothstep(.235, .33, diffuseColor.b / max(diffuseColor.r, .001)) * vF.z; gConch = smoothstep(.0580, .0630, e_.x) * smoothstep(-.056, -.048, e_.y) * smoothstep(.030, .020, e_.y) * smoothstep(.088, .074, e_.z); }` : ""} } float un; { vec2 hq = vec2(vB.z * 1.0 + vB.x * .6 - vB.y * .35, vB.y + vB.z * .3); /* (strokes finer than a picture point go into their mean: else they are a row of dots on the forehead) */ float hf = max(length(dFdx(hq)), length(dFdy(hq))), h1 = 1. - smoothstep(.00018, .00060, hf), h2 = 1. - smoothstep(.00036, .0011, hf); // Vary the density of fine roots at the temples.
      float temple = smoothstep(.139,.242,abs(vF.x-.5)) * (1.-smoothstep(.30,.39,abs(vF.x-.5)));
      un = smoothstep(.10, .85, vF.w + (.42 * h1 * (pn(hq * vec2(2600., 300.)) - .5) + .30 * h2 * (pn(hq * vec2(1300., 160.) + 7.) - .5)) * smoothstep(0., .15, vF.w) * (1.15 - vF.w) * (1.+.62*temple)); ${part === undefined ? "" : `{ float pz = vB.z - ${part.toFixed(4)}, px = vB.x - mix(.005, .016, smoothstep(.088, .048, pz)) + .0016 * (pn(vec2(pz * 210., 3.)) - .5) + .0008 * (pn(vec2(pz * 900., 5.)) - .5); // Only a trace of scalp shows through the roots. It receives
      // less sun than the forehead and has little saturated pigment.
      float line = smoothstep(.44,.92,un)*exp(-px * px / .25e-6) * smoothstep(.029,.053,pz)*(1.-smoothstep(.082,.094,pz));
      float skin = dot(diffuseColor.rgb,vec3(.34,.52,.14));
      diffuseColor.rgb = mix(diffuseColor.rgb, skin*vec3(1.13,1.,.89), smoothstep(.01,.32,line));
      un *= 1. - (.087+.24*pn(vec2(pz * 420.,9.))) * line; }`} { vec3 q = diffuseColor.rgb * vec3(${hair.map((x) => x.toFixed(3)).join(",")}); q = mix(q, dot(q, vec3(.35, .5, .15)) * vec3(1.42, .98, .78), .75); ${paint ? `q = vec3(${paint.map((x) => x.toFixed(4)).join(",")}) * (1.095 + .85 * h2 * (pn(hq * vec2(1500., 130.)) - .5) + .50 * h1 * (pn(hq * vec2(3100., 210.) + 3.) - .5) + .75 * (1. - smoothstep(${male ? ".0024,.0066" : ".0009, .0026"}, hf)) * (pn(hq * vec2(${male ? "208.,71." : "470., 62."}) + 5.) - .5)); ` : ""}${player === "woman" && part !== undefined ? hairline : ""}diffuseColor.rgb = mix(diffuseColor.rgb, q, un); } gFace.a = mix(gFace.a, .85, un); gUnder = un; }${lips && eye ? ` { /* inside the mouth: the lips' inner side is wet and red, the pocket behind them dark flesh (the body's picture has skin there, hair even), the darker the further back */ float y_ = vB.y - uLips.x, h_ = abs(y_ - uLips.y * pow(min(abs(vB.x) / uLips.z, 1.), 2.6)), dz = vB.z - ${mouthZ.toFixed(4)} + .018 + 22. * vB.x * vB.x, in_ = smoothstep(.041, .037, abs(vB.x)) * smoothstep(-.031, -.028, y_) * smoothstep(.050, .046, y_) * smoothstep(-.102, -.097, vB.z - ${mouthZ.toFixed(4)}) * (1. - smoothstep(-.12, -.35, vBn.y) * smoothstep(-.009, -.015, y_)) * (1. - smoothstep(.02, .25, vBn.x * sign(vB.x)) * smoothstep(-.006, -.012, y_)), /* (not what looks down there: that is the skin under the chin) */ wet = smoothstep(.55, .10, vBn.z) * smoothstep(.0100, .0070, h_) * smoothstep(uLips.z + .003, uLips.z - .002, abs(vB.x)) * in_; gPocket = in_ * max(smoothstep(.0, -.006, dz), smoothstep(-.05, -.35, vBn.z) * smoothstep(.024, .018, y_)); gIn = max(wet, gPocket); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.300, .072, .062), vec3(.230, .042, .030) * mix(.34, 1., smoothstep(-.045, .0, dz)), gPocket), max(wet * .85, gPocket)); gFace.a = mix(gFace.a, .5, gIn); gUnder *= 1. - gIn; gWetL = smoothstep(.0050, .0018, h_) * smoothstep(uLips.z + .002, uLips.z - .002, abs(vB.x)) * smoothstep(-.030, -.020, dz - .018); }` : ""}${detail}`,
    normal: "gFlat = nonPerturbedNormal; normal = normalize(mix(normal, gFlat, vF.z * .9)); { vec3 fn = texture2D(uFaceN, vF.xy).rgb; gDeep = mix(.5, fn.b, vF.z); vec2 d2 = (fn.rg * 2. - 1.) * vF.z * .83 * (1. - .25 * gRidge); if (vF.z > .001) { mat3 fr = getTangentFrame(-vViewPosition, normal, vF.xy); vec3 q = vec3(d2, sqrt(max(0., 1. - dot(d2, d2)))); normal = normalize(fr * q); } }" + (player ? " normal = bumped(normal, -vViewPosition, gHeight, 1.);" : "") + (eye ? " { float h_ = throat(vB); if (h_ != 0.) normal = bumped(normal, -vViewPosition, h_, 1.); }" : ""),
    rough: "roughnessFactor = gFace.a;" + (lips && eye ? ` { /* where the lips lie on each other neither sun nor sky gets in, as long as the mouth is shut */ float h_ = abs(vB.y - uLips.x - uLips.y * pow(min(abs(vB.x) / uLips.z, 1.), 2.6)); gSeam = 1. - .60 * max(smoothstep(.0006, .0001, h_), smoothstep(.05, .5, vBn.y) * smoothstep(.0013, .0003, h_)) * smoothstep(uLips.z + .001, uLips.z - .004, abs(vB.x)) * step(${eye[2].toFixed(4)}, vB.z) * (1. - smoothstep(.02, .16, uLips.w)); }` : "") + (eye ? ` { /* the forehead shines a little, the nose more, cheeks and chin less */ vec3 e_ = vec3(abs(vB.x), vB.y - ${eye[1].toFixed(4)}, vB.z - ${eye[2].toFixed(4)}) * 1000.; float n_ = exp(-dot(e_.xy - vec2(0., -36.), (e_.xy - vec2(0., -36.)) * vec2(.0060, .0024))) * smoothstep(-8., 4., e_.z), f_ = smoothstep(22., 40., e_.y), c_ = smoothstep(-74., -88., e_.y); gNose = n_; roughnessFactor = mix(roughnessFactor, mix(mix(mix(.50, ${part === undefined ? ".52" : ".45"}, f_), .45, c_), .47, n_), .17 * vF.z * (1. - gUnder) * smoothstep(.30, .42, roughnessFactor)); }` : ""),
    direct: DIRECT(`float nb = dot(geometryNormal, L), ns = dot(gFlat, L); vec3 w = vec3(.155, .080, .052) * (1. + 2.2 * gNose), n = mix(vec3(nb), vec3(ns), mix(vec3(.66, .40, .26), vec3(.90, .80, .72), gNose)), d = clamp((n + w) / ((1. + w) * (1. + w)), 0., 1.); /* (the sun leaves skin softly where it turns away: nothing of it is left there for the red that goes furthest, or a band glows orange) */ d *= mix(1., mix(smoothstep(.05, .44, ns), smoothstep(-.04, .34, ns), vF.z), gSun); /* (on thin arms and hands the grid of the shade's picture shows as a dotted line where they turn away: there the sun leaves a little sooner) */
      
#if NUM_DIR_LIGHTS > 0
if (gSun > .5) gTown = clamp(directLight.color.g / max(gOwn * directionalLights[0].color.g, 1e-5), 0., 1.);
#endif
  // The key changes with the window or sky. Keep some of its colour and
  // separate the oil highlight from the much broader surface reflection.
  vec3 sh = gPen * gSeam * (1. - .90 * gPocket);
  float luminance = dot(directLight.color, vec3(.27,.58,.15));
  vec3 key = mix(directLight.color, vec3(luminance), .44 * (1. - gSun));
  vec3 E = key * mix(vec3(1.),vec3(1.05,.98,.89),gSun) * sh * d * mix(1., mix(.96,.84,vF.z), gSun);
  reflectedLight.directDiffuse += E * BRDF_Lambert(material.diffuseContribution);
  PhysicalMaterial oil = material;
  oil.roughness = max(.24, material.roughness * .70);
  float cav = smoothstep(.18, .56, gDeep);
  vec3 sp = BRDF_GGX(L, geometryViewDir, geometryNormal, material) * .52
          + BRDF_GGX(L, geometryViewDir, geometryNormal, oil) * (.11 + .16*gWetL + .09*gNose);
  float rim = clamp(1.-dot(gFlat,geometryViewDir),0.,1.);
  float fuzz = rim*rim*rim*rim*(1.-gIn)*(1.-gUnder)*(1.-gLip);
  ${player === "woman" && L.tier === "pc" ? `
  // Scatter from forearm down when the light catches it from behind.
  float arm = smoothstep(.165,.214,abs(vB.x))*smoothstep(.745,.841,vB.y)
             *(1.-smoothstep(1.206,1.31,vB.y));
  float against = max(0.,-dot(geometryViewDir,L));
  float nap = .72+.56*pn(vec2((vB.z+vB.x)*1680.,vB.y*490.));
  reflectedLight.directSpecular += key*vec3(1.,.86,.63)*.101*arm*nap*fuzz
              *against*against*smoothstep(-.64,.18,ns);
  ` : ""}
  reflectedLight.directSpecular += key * (sp * clamp(nb,0.,1.) * mix(.26, .85, cav)
     * (1.-.84*gUnder) * (1.-.78*rim*rim) + .038*fuzz*max(0.,ns+.24)*sqrt(max(material.diffuseContribution,vec3(0.))))
     * gSeam * (1. - gPocket) * (1.-.94*gConch);
  ${L.tier === "phone" && thin ? `
    // One thickness sample suffices for the thin rim on the smaller tier.
    if(gSun>.5 && gEar>.01 && ns<-.2) {
      float light = texture(ownMap,vec3(vOwn.xy,vOwn.z-.0021));
      reflectedLight.directDiffuse += key/max(gOwn,.004) * vec3(.068,.011,.003)
        * light * gEar * smoothstep(-.2,-.87,ns)*(1.-gUnder);
    }` : ""}
  ${L.tier === "pc" ? " /* (what the sun sends through from behind) */ reflectedLight.directDiffuse += directLight.color / max(gOwn, .004) * gThru * smoothstep(-.32, -.72, ns) * " + (thin ? `max(step(${thin[0].toFixed(3)}, vB.y)${eye ? ` * max(smoothstep(.054, .060, abs(vB.x)), .22 * smoothstep(.020, .012, abs(vB.x)) * smoothstep(.026, .032, ${eye[1].toFixed(4)} - vB.y) * smoothstep(.054, .048, ${eye[1].toFixed(4)} - vB.y))` : ""}, .40 * step(${thin[1].toFixed(3)}, abs(vB.x)) * step(vB.y, ${thin[2].toFixed(3)}))` : "0.") + " * sqrt(max(material.diffuseContribution, vec3(0.))) * RECIPROCAL_PI * .6 * (1. - gUnder);" : ""}`),
    ambient: (eye ? "radiance *= 1. - .85 * gConch; irradiance *= gPit * gSeam; iblIrradiance *= gPit * gSeam; radiance *= gSeam * gSeam; { /* (what gets into a mouth has been on lips and tongue) */ const vec3 k = vec3(.3, .5, .2); float in_ = mix(.55, .40, gPocket); irradiance = mix(irradiance, dot(irradiance, k) * vec3(1.10, .94, .88) * in_, gIn); iblIrradiance = mix(iblIrradiance, dot(iblIrradiance, k) * vec3(1.10, .94, .88) * in_, gIn); { float w_ = .85 * gWetL * (1. - gIn); irradiance = mix(irradiance, dot(irradiance, k) * vec3(1.08, .97, .92), w_); iblIrradiance = mix(iblIrradiance, dot(iblIrradiance, k) * vec3(1.08, .97, .92), w_); radiance = mix(radiance, vec3(dot(radiance, k)), .8 * gWetL); } radiance *= (1. - .6 * gIn) * (1. - gPocket); } " : "") + `radiance *= (1. - .85 * gUnder) * (1. - .85 * gEar) * (1. - .35 * gLip) * mix(.22, 1., smoothstep(.008, .085, dot(diffuseColor.rgb, vec3(.33)))); /* (what is as dark as that is hair) */ { // Diffuse sky and bounce vary with the world normal. In rooms use the six field samples.
      float indoors = 0.;
      #ifdef HAS_FIELD
        indoors = step(.5,uFieldSix);
      #endif
      const vec3 k = vec3(.27,.58,.15);
      vec3 white = mix(vec3(1.), vec3(.97,1.,1.04), indoors);
      float adapt = mix(.40, .78, indoors);
      irradiance = mix(irradiance, dot(irradiance,k)*white, adapt);
      iblIrradiance = mix(iblIrradiance, dot(iblIrradiance,k)*white, adapt);
      float up = inverseTransformDirection(geometryNormal,viewMatrix).y*.5+.5;
      vec3 sky = mix(vec3(.83,.78,.74),vec3(1.09,1.22,1.24),up);
      sky *= mix(.866,1.05,smoothstep(.2,.8,gTown)) * vec3(1.,.98,.93);
      sky = mix(sky,vec3(1.12),indoors);
      float cav = smoothstep(.10,.55,gDeep);
      radiance *= mix(.3, .72, cav);
      float rim = clamp(1.-dot(gFlat,geometryViewDir),0.,1.);
      radiance *= (1.-.81*rim*rim)*(1.+.38*gNose);
      vec3 bounce = mix(vec3(.78,.70,.65),vec3(1.),cav)*sky;
      bounce += .25*rim*rim*rim*(1.-gUnder)*(1.-gIn);
      irradiance *= bounce;
      iblIrradiance *= bounce;
    } /* (what follows are lamps that don't throw this shade) */ gThru = vec3(0.); gPen = vec3(1.); gSun = 0.;`,
  }); m.userData.sheets = uniforms; /* (red light goes on under the skin into a shadow's edge) */ { const f = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); /* (where skin turns away from the sun its own shade is felt further off, or the grain of the shade's picture shows there as a comb. This rewrites person.ts's shade by its own words, all of them or none: 32 places that were still divided by 14 made the skin half as bright again) */ const list: [string, string][] = [...(L.tier === "pc" ? [["i < 14; i++) { float r = sqrt((float(i) + .5) / 14.)", "i < 32; i++) { float r = sqrt((float(i) + .5) / 32.)"], ["s / 14.;", "s / 32.;"], ["* r * ownR, vOwn.z", "* r * ownR * gWide, vOwn.z"], /* (turned a little from point to point: the same places for all would show the grid of the shade's picture) */ ["a = float(i) * 2.39996; s += texture(ownMap", "a = float(i) * 2.39996 + gTurn; s += texture(ownMap"]] as [string, string][] : []), ["float ownShade(){", "float gBias = .0004, gWide = 1., gTurn = 0.;\n float ownShade(){"], ["vOwn.z - .0004)", "vOwn.z - gBias)"], ["gOwn = ownShade();", "\n#if NUM_DIR_LIGHTS > 0\n " + (eye ? `gTurn = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.0671106, .0058372)))); gWide = 1. + .35 * smoothstep(${(eye[1] - 0.128).toFixed(3)}, ${(eye[1] - 0.160).toFixed(3)}, vB.y) + 1.6 * gRidge;` : "") + " gBias = .0004 + .0010 * smoothstep(.42, .05, dot(gFlat, directionalLights[0].direction));\n#endif\n gOwn = ownShade();" + (under ? " gOwn *= 1. - .96 * vUnder;" : "") + " gSun = 1.; gPen = pow(vec3(max(gOwn, .004)), vec3(-.09, .0, .03)); gOwn = max(gOwn, .004); gThru = vec3(0.);" + (L.tier === "pc" ? " gThru = through();" : "")]], lost = list.filter(([x]) => sh.fragmentShader.split(x).length !== 2).map(([x]) => x); if (!lost.length) for (const [x, y] of list) sh.fragmentShader = sh.fragmentShader.replace(x, y); else if (import.meta.env.DEV) console.warn(`warning: hero-skin.ts no longer finds these words (once) in the shade of person.ts, so skin goes without its soft edge: ${lost.join(" | ")}`); }; m.customProgramCacheKey = () => key.call(m) + `:thru${thin ?? ""}:${eye ?? ""}`; } return m;
}
/** The eye: a brown or hazel iris behind clear water, whites that are not white, shade under the lids, one clear light and a soft one. */
export function heroEye(L: PersonLook, iris: [N3, N3, N3], F: FaceMap["lids"], r: number, turn: { value: THREE.Matrix3 }, shut: { value: number }, /** `lidLines` from each eye's own middle; without them the lids' bows by `F` */ lids?: string, portrait?: THREE.Texture): THREE.MeshStandardMaterial {
  const v = (c: number[]) => `vec${c.length}(${c.map((x) => x.toFixed(4)).join(",")})`;
  return personMaterial(L, { roughness: 0.05, envMapIntensity: 1.0 }, `hero-eye${lids ? "-l" : ""}${portrait ? "-photo" : ""}`, { uniforms: { uTurn: turn, uShut: shut, uEyePic: { value: portrait ?? null } },
    vert: "attribute float aSide; uniform mat3 uTurn; varying vec3 vE; varying vec3 vVe; varying vec3 vH; varying float vSide;", vertMain: "vSide = aSide; vE = position; vVe = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position; vH = uTurn * position; vH.x *= aSide; vH *= 1000.;",
    frag: `varying vec3 vE; varying vec3 vVe; varying vec3 vH; varying float vSide; uniform float uShut; uniform sampler2D uEyePic; float gIris, gLid, gWet, gTear, gRim; ${lids ?? "float bow(float t, float k, float f){ float x = clamp(t, 0., 1.); x = x < k ? x / k : (1. - x) / (1. - k); return pow(clamp(sin(x * 1.5708), 0., 1.), 2. * f); }"}`,
    color: `vec3 e = normalize(vE), ve = normalize(vVe); vec2 p0 = e.xy; float d0 = length(p0) / .428; /* (what one sees of the iris is bent by the water before it) */ vec2 p = p0 - ve.xy / max(ve.z, .35) * .062 * smoothstep(1.08, .55, d0); float d = length(p) / .428, an = atan(p.y, p.x);
      ${portrait ? `
      // portrait.py pads these six samples outside the neck. Use the same
      // derivatives for both halves of the white even at the discontinuity.
      float leftEye = step(0.,vSide);
      vec2 texel = 1./vec2(2048.,1536.);
      vec2 disc = p/.428;
      vec2 uvI = (vec2(704.+640.*leftEye,44.)+36.*clamp(disc,vec2(-1.),vec2(1.)))*texel;
      vec3 ir = texture2D(uEyePic,uvI).rgb;
      float pupil = .33 + .015*sin(5.*an);
      ir = mix(vec3(.003,.0024,.002), ir*ir*vec3(.94,1.06,1.10)*mix(.73,1.52,smoothstep(.31,-.27,p.y)),smoothstep(pupil-.028,pupil+.028,d));
      vec2 white = vec2((abs(e.x)-.65)*2.65,e.y*2.7+.26);
      vec2 uvW = (vec2(832.+256.*leftEye+128.*step(0.,e.x),44.)+35.*clamp(white,vec2(-1.),vec2(1.)))*texel;
      vec3 sc = textureGrad(uEyePic,uvW,texel*35.*dFdx(white),texel*35.*dFdy(white)).rgb;
      sc = sc*sc*vec3(.92,.97,.99) * mix(.63,1.,smoothstep(.97,1.28,d));
      ` : `
      float f1 = pn(vec2(an * 21., d * 1.7 + 3.)), f2 = pn(vec2(an * 47., d * 3.1)), f3 = pn(vec2(an * 9., d * 5. + 7.)), pu = .350 + .010 * sin(an * 5.), col = smoothstep(.56, .47, d + .05 * (f3 - .5));
      vec3 ir = mix(${v(iris[1])}, ${v(iris[0])}, smoothstep(.55, 1., d)); ir = mix(ir, ${v(iris[2])}, col * .30); ir = mix(ir, vec3(dot(ir, vec3(.3, .5, .2))) * vec3(1.18, .98, .84), .30); ir *= .84 + .20 * f1 + .14 * f2 * f2; ir *= 1.12 * mix(1., .40, smoothstep(.56 + .12 * (f3 - .5), 1.02, d)); ir *= mix(.62, 1.32, smoothstep(.26, -.30, p.y)); /* (light falls through the water onto its lower half) */ ir = mix(vec3(.0040, .0030, .0026), ir, smoothstep(pu - .02, pu + .13, d));
      float vein = pn(vec2(e.y * 24. + pn(e.xy * 8.) * 3.4, e.x * 6.)); vec3 sc = mix(vec3(.725, .632, .535), vec3(.60, .30, .25), smoothstep(.66, .97, vein) * smoothstep(.45, .9, abs(e.x)) * .5 + smoothstep(.60, .98, abs(e.x)) * .34); sc *= mix(vec3(1.), vec3(.66, .62, .60), smoothstep(1.24, 1.0, d) * .55);
      `}
      gIris = smoothstep(1.075, .926, d); { const vec4 io = ${v([...F.inner, ...F.outer])}; float c1 = smoothstep(io.x + 5.2, io.x + 1.6, vH.x + .5 * abs(vH.y - io.y)), c2 = smoothstep(io.z - 4., io.z - .5, vH.x); { float lump = pn(vec2(vH.x * 1.7, vH.y * 1.5 + 4.)); sc = mix(sc, vec3(.45, .165, .130) * (.80 + .45 * lump), c1 * .95); sc *= 1. - .34 * exp(-pow((vH.x + .5 * abs(vH.y - io.y) - io.x - 4.1) / .42, 2.)); gWet = c1; } sc = mix(sc, vec3(.50, .30, .25), c2 * .5); sc *= .80; } diffuseColor.rgb = mix(sc, ir, gIris);
      { const vec4 io = ${v([...F.inner, ...F.outer])}; const vec3 tp = ${v(F.top)}, lw = ${v(F.low)}; float t = clamp((vH.x - io.x) / (io.z - io.x), 0., 1.), b = mix(io.y, io.w, t), m = (io.y + io.w) * .5; ${lids ? "int sd = vSide > 0. ? 0 : 1; float yu = lidUp(sd, lidAt(sd, vH.x)), yl = lidLow(sd, lidAt(sd, vH.x));" : "float yu = b + (tp.x - m) * bow(t, tp.y, tp.z), yl = b + (lw.x - m) * bow(t, lw.y, lw.z);"} yu = mix(yu, yl, uShut * .9); float du = yu - vH.y, dl = vH.y - yl, co = min(vH.x - io.x, io.z - vH.x); gTear = exp(-pow(abs(dl - .18) / max(.13,.5*fwidth(dl)), 2.)) * smoothstep(.2, 1.6, co); gRim = smoothstep(-.1, 1.2, min(min(du, dl), co)); gLid = mix(.27, 1., smoothstep(-.12, 3.75, du)) * mix(.62, 1., smoothstep(-.25, 1.72, dl)) * mix(.50, 1., smoothstep(-.5, 3.4, co)); diffuseColor.rgb *= gLid; }`,
    rough: "roughnessFactor = mix(mix(.20, .13, gWet), .10, gIris);",
    ambient: `{ float up = smoothstep(.1, .75, reflect(-geometryViewDir, geometryNormal).y); radiance *= mix(1., .4, up) * mix(.25, 1., gLid) * mix(.42, .20, gIris) * mix(.12, 1., gRim); { /* (the sky's blue comes to them from the side only: half of it) */ const vec3 k = vec3(.3, .5, .2); irradiance = mix(irradiance, vec3(dot(irradiance, k)), .5) * 1.12; iblIrradiance = mix(iblIrradiance, vec3(dot(iblIrradiance, k)), .5) * 1.12; }
      // A broken high reflection in the cornea. Locate the bright opening
      // from the local irradiance field, or follow the sky and sun outdoors.
      vec3 rr = reflect(-geometryViewDir,geometryNormal);
      vec3 sky = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
      vec3 key = sky;
      #if NUM_DIR_LIGHTS > 0
        key = normalize(sky + .94*directionalLights[0].direction);
      #endif
      float room = 0.;
      #ifdef HAS_FIELD
        if(uFieldSix > .5){
          vec2 uv = clamp((vWp.xz-uFieldAt.xy)*uFieldAt.zw,0.,1.);
          vec3 l = vec3(.26,.58,.16);
          float x = dot(tile6(uv,0.)-tile6(uv,1.),l);
          float z = dot(tile6(uv,4.)-tile6(uv,5.),l);
          key = normalize((viewMatrix*vec4(x,max(.015,.6*length(vec2(x,z))),z,0.)).xyz);
          room = 1.;
        }
      #endif
      vec3 lit = normalize(geometryViewDir + .062*sky + .235*key);
      vec3 crosswise = normalize(cross(sky,lit));
      vec2 pos = vec2(dot(rr,crosswise),dot(rr,cross(lit,crosswise)));
      vec2 q = abs(pos) / mix(vec2(.113,.089),vec2(.157,.114),room);
      float dist = mix(length(q),max(q.x,q.y),room);
      // Below one pixel, widen the reflected opening and reduce its
      // intensity by area so that a head turn cannot extinguish it abruptly.
      float footprint = max(length(dFdx(q)),length(dFdy(q)));
      float radius = clamp(.68*footprint,.93,2.4);
      float width = clamp(.48*footprint,.10,radius);
      float glint = (1.-smoothstep(radius-width,radius+width,dist))*
                    step(.4,dot(rr,lit))*.865/(radius*radius);
      glint *= mix(1.,.50,room*(1.-smoothstep(.04,.22,q.x)));
      float lum = dot(iblIrradiance+irradiance,vec3(.3,.5,.2));
      // A low-contrast broad reflection sits behind the small hard glint.
      float windowFalloff = exp(-dot(pos,pos)*6.)*smoothstep(.2,.8,dot(rr,lit))*gRim;
      irradiance *= 1.+.20*room;
      iblIrradiance *= 1.+.20*room;
      float tear = gTear*(.042+.088*pn(vH.xy*vec2(.75,.24)));
      reflectedLight.indirectSpecular += vec3(.89,.97,1.07)*lum*
        (tear + .059*windowFalloff*gLid + glint*.69*smoothstep(.07,.42,gLid)*gRim + .012*gWet);
    }`,
  });
}
