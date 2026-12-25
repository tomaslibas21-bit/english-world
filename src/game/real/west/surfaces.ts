// The surfaces of the places west of the town: limestone as the sea and the rain leave it, the old white road's crushed
// stone, the floor of the low jungle under its leaves, the ruins' blocks. Painted by the graphics card like the town's
// (surfaces.ts there says how); added to the common list, so only who comes here has them made.
import { SURFACES } from "../surfaces";

export const WEST_SURFACES = ["limestone", "hewn", "karst", "litter", "sascab"] as const;
Object.assign(SURFACES, {
  // pitted grey rock: beds that run level, holes the water has eaten, sharp little ridges, pale where it broke
  limestone: { s: 4.2, d: 0.05, big: true, glsl: `
    vec2 w = p + (vec2(fbm(p * 6., 6., 4), fbm(p * 6. + 3., 6., 4)) - .5) * .09; float big = fbm(p * 3., 3., 5), bedd = fbm(vec2(p.x * 3., p.y * 26.) + big * vec2(0., 2.), vec2(3., 26.), 4), mid = fbm(w * 15., 15., 5), fine = fbm(p * 120., 120., 3);
    vec3 c = cells(w * 21., 21., 1.), k = cells(w * 62., 62., 1.); float hole = (1. - smoothstep(.12, .42, c.x)) * step(.42, c.z), pit = (1. - smoothstep(.1, .34, k.x)) * step(.35, k.z), ridge = 1. - abs(mid * 2. - 1.); ridge *= ridge;
    float crack = 1. - smoothstep(0., .012, abs(fbm(w * 4. + 7., 4., 5) - .5)); crack *= smoothstep(.42, .6, fbm(p * 3. + 2., 3., 3));
    vec3 b = mix(vec3(.36,.335,.29), vec3(.66,.62,.53), big * .5 + bedd * .35 + mid * .25); b = mix(b, vec3(.78,.72,.60), smoothstep(.60,.78, fbm(p * 5. + 11., 5., 5)) * .6); b = mix(b, vec3(.27,.26,.24), smoothstep(.52,.74, fbm(p * 7. + 5., 7., 5)) * .55); b = mix(b, vec3(.62,.50,.36), smoothstep(.62,.8, fbm(p * 4. + 17., 4., 4)) * .4);
    col = b * (.84 + fine * .3) * (1. - hole * .5) * (1. - pit * .32) * (1. - crack * .55) * (.86 + ridge * .22); h = clamp(.42 + (bedd - .5) * .5 + (mid - .5) * .42 + ridge * .16 + (fine - .5) * .16 - hole * .42 - pit * .2 - crack * .4, 0., 1.); r = .93;` },
  // the ruins' stones: cut long ago, soft and full of small holes, bits of shell in it, here and there still the marks of the tool
  hewn: { s: 2.4, d: 0.02, big: true, glsl: `
    vec2 w = p + (vec2(fbm(p * 9., 9., 3), fbm(p * 9. + 4., 9., 3)) - .5) * .03; float big = fbm(p * 3., 3., 4), mid = fbm(w * 12., 12., 5), low = fbm(p * 6. + 9., 6., 3), fine = fbm(p * 150., 150., 3); vec3 c = cells(w * 70., 70., 1.), k = cells(w * 24., 24., 1.), e = cells(p * 110., 110., 1.);
    float nest = smoothstep(.44, .64, fbm(p * 7. + 31., 7., 4)), ps = .08 + .30 * fract(c.z * 53.), ks = .05 + .34 * pow(fract(k.z * 91.), 2.); /* (holes of every size, in nests, their edges torn: even round ones looked like dots) */ float pit = (1. - smoothstep(ps * .4, ps, c.x + (fine - .5) * .22)) * step(.60, c.z) * (.25 + .75 * nest), deep = (1. - smoothstep(ks * .5, ks, k.x + (fine - .5) * .34 + (mid - .5) * .5)) * step(.62, k.z) * nest * (.4 + .6 * fract(k.z * 37.)), bit = smoothstep(.22, .12, e.x) * step(.90, e.z), tool = smoothstep(.5, .75, fbm(p * 5. + 21., 5., 3)) * (fbm(vec2(p.x * 60. + p.y * 60., p.y * 60.) , 60., 2) - .5);
    col = mix(vec3(.52,.485,.40), vec3(.73,.68,.565), big * .45 + mid * .55) * (.86 + fine * .28); col = mix(col, vec3(.80,.77,.69), bit * .6); col *= (1. - pit * .22) * (1. - deep * .32); h = clamp(.55 + (mid - .5) * .55 + (low - .5) * .3 + (fine - .5) * .22 + tool * .22 - pit * .26 - deep * .5 + bit * .08, 0., 1.); r = .95;` },
  // the rock the spray has eaten: hollow beside hollow, sharp crests between them, grey and black where it is old, pale where it broke
  karst: { s: 3.0, d: 0.11, big: true, glsl: `
    vec2 w = p + (vec2(fbm(p * 8., 8., 4), fbm(p * 8. + 5., 8., 4)) - .5) * .045; float big = fbm(p * 3., 3., 4), mid = fbm(w * 18., 18., 4), fine = fbm(p * 140., 140., 3); vec3 a = cells(w * 8., 8., 1.), b = cells(w * 19. + 3., 19., 1.), c = cells(w * 47. + 7., 47., 1.);
    float ha = smoothstep(.04, .62, a.x), hb = smoothstep(.05, .60, b.x), hc = smoothstep(.06, .58, c.x); h = clamp(ha * mix(.42, .16, a.z) + hb * mix(.30, .16, b.z) + hc * .16 + (mid - .5) * .24 + (big - .5) * .22 + (fine - .5) * .05 + .02, 0., 1.);
    vec3 k = mix(vec3(.30,.295,.27), vec3(.52,.50,.44), mid * .6 + big * .4); k = mix(k, vec3(.17,.17,.165), smoothstep(.42, .7, fbm(p * 5. + 2., 5., 5)) * .6); k = mix(k, vec3(.64,.60,.50), smoothstep(.62, .8, fbm(p * 7. + 13., 7., 4)) * .6); col = k * (.44 + .85 * smoothstep(.08, .75, h)) * (.88 + fine * .24); r = .94;` },
  // blocks laid dry by hand long ago: courses of uneven height, small stones between, edges worn round
  ashlar: { s: 3.6, d: 0.035, big: true, glsl: `
    vec2 q = p * vec2(7., 12.); float row = floor(q.y); q.x = q.x * (.86 + .0) / .86 + h1(vec2(mod(row, 12.), 3.)) * 5.; float cx = floor(q.x); vec2 id = vec2(mod(cx, 7.), mod(row, 12.)), f = fract(q); float n = h1(id + 2.7), split = step(.72, h1(id + 9.1)); if (split > .5) { f.x = fract(f.x * 2.); n = fract(n * 7.3 + floor(fract(q.x) * 2.) * .37); }
    vec2 m = vec2(split > .5 ? .257 : .514, .3), e = min(f, 1. - f) * m; float wob = (fbm(p * 34., 34., 4) - .5) * .05 + (n - .5) * .012, dd = min(e.x, e.y); float rnd = smoothstep(0., .05 + n * .03, dd + wob * .7), in_ = smoothstep(.004, .016, dd + wob * .45);
    float a = fbm(p * 20. + n * 13., 20., 5), g = fbm(p * 130., 130., 3), big = fbm(p * 3., 3., 5); vec3 k = cells(p * 56., 56., 1.); float pit = (1. - smoothstep(.1,.36,k.x)) * step(.45, k.z);
    vec3 b = mix(vec3(.42,.39,.33), vec3(.68,.63,.53), n * .5 + a * .5) * (.86 + g * .24); b = mix(b, vec3(.30,.295,.27), smoothstep(.5,.74,big) * .5); b = mix(b, vec3(.70,.60,.44), step(.86, fract(n * 5.7)) * .35);
    float chink = cells(p * 40., 40., 1.).z; col = mix(mix(vec3(.17,.15,.115), vec3(.40,.36,.29), chink) * (.6 + g * .5), b * (1. - pit * .3) * (.72 + rnd * .3), in_); h = clamp(in_ * (.3 + rnd * .34 + (n - .5) * .22 + a * .18 - pit * .16) + chink * .1 * (1. - in_) + g * .06, 0., 1.); r = .94;` },
  // the jungle's floor: leaves in layers, brown and grey, a few still yellow, bits of twig, dark earth between
  litter: { s: 2.0, d: 0.025, big: true, glsl: `
    float big = fbm(p * 4., 4., 4), fine = fbm(p * 120., 120., 3); col = mix(vec3(.10,.075,.05), vec3(.19,.145,.095), fbm(p * 30., 30., 4)) * (.7 + fine * .6); h = .12 + fine * .1;
    for (int l = 0; l < 3; l++) { float P = l == 0 ? 17. : l == 1 ? 14. : 10.; vec2 q = p * P + float(l) * 5.3, i = floor(q), ff = fract(q); for (int a = 0; a < 9; a++) { vec2 g = vec2(float(a % 3) - 1., float(a / 3) - 1.), c = mod(i + g, P); vec2 o = h2(c + float(l) * 7.1), o2 = h2(c + 31.7 + float(l)); if (o2.x < .22) continue; vec2 d = g + .15 + o * .7 - ff; float an = o2.y * 6.283; d = mat2(cos(an), sin(an), -sin(an), cos(an)) * d; float L = .36 + o.x * .22, W = L * (.30 + o.y * .2), t = clamp(d.x / L * .5 + .5, 0., 1.), w = W * sin(3.1416 * pow(t, .8)), s = abs(d.y) / max(w, .001);
        if (abs(d.x) < L && s < 1.) { float t3 = h1(c + 3.3 + float(l)); vec3 lc = t3 < .5 ? mix(vec3(.20,.125,.07), vec3(.36,.235,.13), t3 * 2.) : t3 < .82 ? vec3(.37,.32,.24) * (.8 + t3 * .3) : t3 < .93 ? vec3(.46,.34,.12) : vec3(.20,.21,.08); float rib = smoothstep(.12, .03, s); float up = .3 + float(l) * .2 + (1. - s * s) * .14 + t * .06; if (up > h) { col = lc * (.72 + (1. - s) * .22 + rib * .22) * (.86 + fine * .24); h = up; } } } }
    col *= .78 + big * .4; r = .92;` },
  // sascab, the crushed white limestone the old roads are made of: trodden flat, small stones in it
  sascab: { s: 2.4, d: 0.016, big: true, glsl: `
    float big = fbm(p * 3., 3., 5), mid = fbm(p * 16., 16., 5), fine = fbm(p * 170., 170., 3); vec3 c = cells(p * 40., 40., 1.), k = cells(p * 95., 95., 1.); float st = smoothstep(.40, .24, c.x) * step(.58, c.z), sm = smoothstep(.42, .28, k.x) * step(.5, k.z);
    col = mix(vec3(.60,.535,.42), vec3(.82,.765,.64), big * .55 + mid * .45) * (.87 + fine * .24); col = mix(col, vec3(.74,.71,.64) * (.62 + c.z * .5), st * .8); col = mix(col, vec3(.55,.50,.42) * (.6 + k.z * .6), sm * .55); col = mix(col, vec3(.45,.37,.27), smoothstep(.58,.82, fbm(p * 5. + 8., 5., 4)) * .45);
    h = clamp(mid * .3 + big * .16 + st * .4 + sm * .16 + fine * .1, 0., 1.); r = .95;` },
});
