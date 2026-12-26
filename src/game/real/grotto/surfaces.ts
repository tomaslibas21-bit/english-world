// The grotto's surfaces: limestone eaten by water, flowstone, silt, moss, a ceiba's bark, the old white road's plaster.
// Painted by the graphics card when one first comes near (nothing to download), all on the leaves of two books of
// pictures, so the rock's one material can turn to any of them: colour and roughness; relief with its hollows.
import * as THREE from "three";
import { NOISE } from "../surfaces";
import { breath, usable } from "../shaders/warm";

/** `s`: metres one tile covers, `d`: how deep its relief is (metres); `glsl` sets col, h (0-1), r. */
export const LEAVES: { name: string; s: number; d: number; glsl: string }[] = [
  { name: "lime", s: 3.0, d: 0.075, glsl: `
    float big = fbm(p * 3., 3., 6), mid = fbm(p * 11. + big, 11., 5), fine = fbm(p * 70., 70., 4); vec3 c = cells(p * 26. + (vec2(mid, big) - .5) * 1.4, 26., 1.), k = cells(p * 9. + (vec2(fine, mid) - .5) * .5, 9., 1.), g = cells(p * 80., 80., 1.);
    float zone = smoothstep(.44, .60, fbm(p * 3. + 23., 3., 4)), pit = (1. - smoothstep(.04, .34, c.x)) * smoothstep(.35, .95, c.z) * (.25 + .75 * zone), hole = (1. - smoothstep(.05, .42, k.x)) * smoothstep(.72, .98, k.z) * zone, crust = smoothstep(.52, .70, fbm(p * 6. + 3., 6., 6));
    float w = fbm(p * 2. + 7., 2., 3) * 1.2; float bed = p.y * 5. + w + fbm(p * vec2(4., 8.), 8., 3) * .3, bl = (fract(bed) - .5) / .045, line = exp(-bl * bl) * smoothstep(.40, .6, fbm(p * vec2(3., 6.) + 5., 6., 3));
    float crack = (1. - smoothstep(0., .011, abs(fbm(p * 3. + fbm(p * 12., 12., 3) * .4 + 11., 3., 5) - .5))) * smoothstep(.5, .6, fbm(p * 2. + 3., 2., 2));
    // level beds, two thicknesses of them, broken off block by block: each stands out as far as it likes, dark under its lower edge
    float ledge = 0., under = 0., tone = 0.; vec2 wl = vec2(mid - .5, (fbm(p * 5. + 41., 5., 5) - .5)); for (int l = 0; l < 2; l++) { float R = l == 0 ? 10. : 26., y = p.y * R + wl.y * (l == 0 ? 1.5 : 2.6) + (mid - .5) * .35, row = floor(y), fy = y - row, C = l == 0 ? 5. : 11., x = p.x * C + h1(vec2(mod(row, R), 3.7 + float(l))) * C + wl.x * .5, col1 = floor(x), fx = x - col1; float o = h1(vec2(mod(col1, C) + 17., mod(row, R) + 5. + float(l) * 31.)), up = h1(vec2(mod(floor(x), C) + 17., mod(row + 1., R) + 5. + float(l) * 31.)), k1 = l == 0 ? .62 : .38;
      ledge += o * k1; under = max(under, (1. - smoothstep(.0, .20, fy)) * (.45 + .55 * o) * k1 * 1.5); under = max(under, (1. - smoothstep(.0, .05, min(fx, 1. - fx))) * step(.35, o) * k1); tone += (o - .5) * k1; }
    col = mix(vec3(.27,.245,.20), vec3(.60,.56,.47), clamp(big * .9 + mid * .75 - .36 + tone * .7, 0., 1.)); col = mix(col, vec3(.70,.665,.58), crust * .55); col = mix(col, vec3(.44,.33,.21), smoothstep(.58, .78, fbm(p * 4. + 19., 4., 5)) * .5);
    col *= .84 + fine * .32; col *= (1. - pit * .26 - hole * .34 - line * .2 - crack * .4) * (1. - under * .62); col = mix(col, vec3(.20,.195,.17), smoothstep(.60, .82, fbm(p * 14. + 31., 14., 5)) * .32);
    h = .14 + ledge * .52 + big * .10 + mid * .20 + fine * .09 + crust * .06 - pit * .20 - hole * .34 - line * .12 - crack * .28 - under * .30 + (g.y) * .04; r = .82 - crust * .12;` },
  { name: "flow", s: 2.6, d: 0.030, glsl: `
    float big = fbm(p * vec2(4., 2.), 4., 5), wv = (fbm(p * vec2(5., 2.), 5., 3) - .5) * .5; float a = vnx(vec2(p.x * 14. + wv * 4., p.y * 2. + wv), vec2(14., 2.)), b = vnx(vec2(p.x * 38. + wv * 9., p.y * 4. + a), vec2(38., 4.)), c = vnx(vec2(p.x * 96. + wv * 20., p.y * 9.), vec2(96., 9.)); float rib = 1. - abs(a * 2. - 1.);
    float gy = p.y * 42. + fbm(p * 8., 8., 4) * 9., dam = smoothstep(.5, .8, fbm(p * vec2(22., 9.) + 3., 22., 4)) * .6 + gy * 0.; float glit = h1(floor(p * 900.)), fine = fbm(p * vec2(60., 40.), 60., 4), pop = 1. - smoothstep(.0, .5, cells(p * 30., 30., 1.).x);
    float ir = smoothstep(.48, .78, fbm(p * vec2(11., 1.) + 5., 11., 4)), dk = smoothstep(.60, .82, fbm(p * vec2(17., 2.) + 9., 17., 4));
    col = mix(vec3(.55,.475,.365), vec3(.78,.725,.61), big * .7 + rib * .35); col = mix(col, vec3(.54,.36,.20), ir * .5); col = mix(col, vec3(.30,.275,.225), dk * .55); col = mix(col, vec3(.86,.83,.76), smoothstep(.6, .85, b) * .3); col *= .86 + fine * .26; col += step(.988, glit) * .10; h = .22 + rib * .32 + b * .16 + c * .06 + dam * .14 + fine * .10 + pop * .06; r = .50 + fine * .15;` },
  { name: "silt", s: 3.2, d: 0.034, glsl: `
    float big = fbm(p * 3., 3., 6), mid = fbm(p * 13., 13., 6), fine = fbm(p * 130., 130., 3), sz = smoothstep(.42, .60, fbm(p * 4. + 11., 4., 4)); vec3 c = cells(p * 34. + (mid - .5) * .8, 34., 1.), k = cells(p * 88., 88., 1.), q = cells(p * 13. + (mid - .5) * .6, 13., 1.), g = cells(p * 17. + (fbm(p * 40., 40., 3) - .5) * .5, 17., .95);
    float s1 = (1. - smoothstep(.20, .40, c.x)) * step(.52, c.z) * sz, s2 = (1. - smoothstep(.2, .42, k.x)) * step(.35, k.z) * (.3 + .7 * sz), s3 = (1. - smoothstep(.24, .42, q.x)) * step(.80, q.z), st = max(max(s1, s2 * .5), s3); float id = s3 > 0. ? q.z : s1 > 0. ? c.z : k.z, mc = (1. - smoothstep(.0, .055, g.y)) * smoothstep(.50, .62, big) * (1. - sz);
    float lime = smoothstep(.52, .66, fbm(p * 5. + 31., 5., 6)); vec3 mud = mix(vec3(.17,.135,.095), vec3(.32,.27,.20), big * .7 + mid * .45) * (.82 + fine * .34); mud = mix(mud, vec3(.42,.39,.325) * (.8 + fine * .4), lime * .6); mud *= 1. - mc * .45; vec3 pb = mix(vec3(.31,.285,.24), vec3(.62,.58,.50), fract(id * 9.7)); pb = mix(pb, vec3(.42,.29,.19), step(.85, fract(id * 23.1)) * .7); col = mix(mud, pb * (.82 + fine * .26), smoothstep(.05, .3, st)); float ring = smoothstep(.0, .16, st) * (1. - smoothstep(.16, .45, st)); col *= 1. - ring * .4;
    h = .24 + big * .14 + mid * .22 + st * .46 + fine * .07 - mc * .25 + lime * .06; r = mix(.84, .7, st) - smoothstep(.55, .75, big) * .12;` },
  { name: "moss", s: 1.3, d: 0.035, glsl: `
    float big = fbm(p * 4., 4., 5); vec3 c = cells(p * 16. + big, 16., 1.), k = cells(p * 70., 70., 1.); float cu = 1. - smoothstep(.0, .62, c.x), f = 1. - smoothstep(.0, .5, k.x), fine = fbm(p * 150., 150., 2);
    col = mix(vec3(.035,.055,.012), mix(vec3(.13,.19,.035), vec3(.27,.31,.07), c.z), cu * .55 + f * .45) * (.7 + fine * .7); col = mix(col, vec3(.22,.20,.10), smoothstep(.6, .8, big) * .4); h = cu * .55 + f * .32 + fine * .13; r = .95;` },
  { name: "bark", s: 2.4, d: 0.034, glsl: `
    float big = fbm(p * 3., 3., 5), w = (fbm(p * vec2(6., 3.), 6., 4) - .5); float v = fbm(vec2(p.x * 20. + w * 7., p.y * 4. + w), 20., 5), v2 = vnx(vec2(p.x * 80. + w * 26., p.y * 13.), vec2(80., 13.)), fine = fbm(p * 110., 110., 3); float fis = 1. - smoothstep(.0, .09, abs(v - .5)), li = smoothstep(.54, .66, fbm(p * 8. + 9., 8., 6)), ring = smoothstep(.62, .85, fbm(vec2(p.x * 5. + w, p.y * 46.), 5., 2)); vec3 th = cells(p * vec2(9., 9.), 9., 1.); float thorn = (1. - smoothstep(.0, .13, th.x)) * step(.86, th.z);
    col = mix(vec3(.215,.18,.14), vec3(.40,.365,.305), big * .5 + v * .6) * (.78 + fine * .38); col = mix(col, vec3(.47,.48,.41), li * .5); col = mix(col, vec3(.15,.185,.085), smoothstep(.52, .74, fbm(p * 5. + 21., 5., 5)) * .5); col *= 1. - fis * .42 - ring * .08; col = mix(col, vec3(.30,.25,.19), thorn * .6); h = .42 + v * .18 + v2 * .16 - fis * .36 + li * .06 + thorn * .5 + fine * .06; r = .88;` },
  { name: "road", s: 3.4, d: 0.022, glsl: `
    vec2 wb = (vec2(fbm(p * 9., 9., 3), fbm(p * 9. + 5., 9., 3)) - .5) * .5; vec3 c = cells(p * 7. + wb, 7., .82), k = cells(p * 46., 46., 1.); float n = c.z, big = fbm(p * 3., 3., 5), mid = fbm(p * 20. + n * 7., 20., 5), fine = fbm(p * 150., 150., 3), in_ = smoothstep(.02, .10, c.y + (mid - .5) * .06), worn = smoothstep(.40, .62, fbm(p * 4. + 17., 4., 5)), pit = (1. - smoothstep(.06, .26, k.x)) * step(.62, k.z), crk = (1. - smoothstep(0., .012, abs(fbm(p * 5. + n * 3., 5., 5) - .5))) * step(.55, fract(n * 5.3));
    vec3 st = mix(vec3(.47,.425,.34), vec3(.76,.715,.615), n * .55 + mid * .5) * (.82 + fine * .3) * (1. - pit * .35 - crk * .35), jo = mix(vec3(.25,.215,.16), vec3(.50,.455,.37), worn) * (.75 + fine * .5); jo = mix(jo, vec3(.12,.155,.055), smoothstep(.46, .66, fbm(p * 11. + 3., 11., 4)) * .7 * (1. - worn)); col = mix(jo, st, in_ * mix(1., .4, worn)); col = mix(col, vec3(.36,.31,.235), smoothstep(.55, .8, fbm(p * 5. + 13., 5., 6)) * .5);
    h = in_ * mix(.50, .22, worn) + mid * .22 + fine * .10 + worn * .2 - pit * .22 - crk * .2 + (n - .5) * .16; r = .74 - worn * .08;` },
];

export interface Books { col: THREE.Texture; rel: THREE.Texture; dispose(): void }
/** Paints them all, `S` pixels square: their programs are asked for together and made beside the page, then one picture after the other. (In one go it held the page up for as long as the card needed for all of them, when one only walked by the cenote.) */
export async function paintBooks(r: THREE.WebGLRenderer, S: number): Promise<Books> {
  const mk = () => { const t = new THREE.WebGLArrayRenderTarget(S, S, LEAVES.length, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); t.texture.anisotropy = Math.min(S > 600 ? 8 : 4, r.capabilities.getMaxAnisotropy()); return t; }, a = mk(), b = mk();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const on = (t: THREE.WebGLRenderTarget, layer: number, f: () => void) => { const keep = r.getRenderTarget(), tone = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(t, layer); try { f(); } finally { r.setRenderTarget(keep); r.toneMapping = tone; } };
  const all = LEAVES.flatMap((f, i) => ([[a, false], [b, true]] as const).map(([t, rel]) => ({ t, i, m: new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: "in vec3 position; out vec2 vP; void main(){ vP = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `precision highp float; precision highp int; in vec2 vP; out vec4 o; ${NOISE} void tex(vec2 p, out vec3 col, out float h, out float r){ ${f.glsl} }
      void main(){ vec3 c, t; float h, hx, hy, r, q; tex(vP, c, h, r); ${rel ? `float e = 1. / ${S.toFixed(1)}; tex(vP + vec2(e, 0.), t, hx, q); tex(vP + vec2(0., e), t, hy, q); vec3 n = normalize(vec3(-(hx - h), -(hy - h), e * ${(f.s / f.d).toFixed(2)})); o = vec4(n * .5 + .5, clamp(h, 0., 1.));` : "o = vec4(sqrt(clamp(c, 0., 1.)), clamp(r, 0., 1.));"} }` }) })));
  for (const q of all) { on(q.t, q.i, () => { quad.material = q.m; r.compile(sc, cam); }); await breath(); } await usable(r, all.map((q) => q.m));
  for (const q of all) { /* (its smaller sizes once, with the last) */ q.t.texture.generateMipmaps = q.i === LEAVES.length - 1; on(q.t, q.i, () => { quad.material = q.m; r.render(sc, cam); }); await breath(); } for (const q of all) q.m.dispose();
  quad.geometry.dispose(); return { col: a.texture, rel: b.texture, dispose() { a.dispose(); b.dispose(); } };
}
