// The desert's own painted surfaces (see ../surfaces.ts: a few lines of shader each, painted when the place loads):
// earth with pebbles, the shoulder's gravel, the sand of dry streams, banded cliff rock, cactus skin; and `dGrain`, a
// picture of soft and cracked patterns from which roads and land get everything that is bigger than a tile.
import { SURFACES } from "../surfaces";

Object.assign(SURFACES, {
  // (red, green: soft patterns; blue: 0 along cracks; roughness: fine grain)
  dGrain: { s: 1, d: 0.05, big: true, glsl: `
    float a = fbm(p * 4., 4., 7), b = fbm(p * 5. + 11., 5., 7), w = fbm(p * 6., 6., 4), k = abs(fbm(p * 5. + vec2(w, -w) * .5 + 3., 5., 5) - .5), f = fbm(p * 90., 90., 3);
    vec2 q = p * 7. + (vec2(fbm(p * 9., 9., 4), fbm(p * 9. + 5., 9., 4)) - .5) * .9; vec3 c = cells(q, 7., 1.);
    col = vec3(clamp((a - .5) * 1.9 + .5, 0., 1.), clamp((b - .5) * 1.9 + .5, 0., 1.), min(smoothstep(.0, .03, k), smoothstep(.0, .05, c.y))); col *= col; h = a; r = f;` },
  dEarth: { s: 3.6, d: 0.022, big: true, glsl: `
    float big = fbm(p * 3., 3., 6), mid = fbm(p * 17., 17., 5), fine = fbm(p * 120., 120., 3); vec3 c = cells(p * 26., 26., 1.), e = cells(p * 61. + .3, 61., 1.), g = cells(p * 150., 150., 1.);
    float s1 = (1. - smoothstep(.13, .24, c.x + mid * .06)) * step(.93, c.z), s2 = (1. - smoothstep(.17, .32, e.x)) * step(.80, e.z), s3 = (1. - smoothstep(.25, .45, g.x)) * step(.62, g.z);
    float k = abs(fbm(p * 7. + mid * .3, 7., 4) - .5), crust = smoothstep(.02, .0, k) * smoothstep(.45, .62, fbm(p * 4. + 9., 4., 3));
    vec3 so = mix(vec3(.31,.165,.092), vec3(.53,.315,.185), big * .6 + mid * .5) * (.80 + fine * .40); float n = fract(c.z * 53.7), m = fract(e.z * 37.3);
    vec3 st = mix(vec3(.20,.13,.10), mix(vec3(.50,.36,.27), vec3(.62,.54,.46), step(.8, n)), n), st2 = mix(vec3(.17,.11,.085), vec3(.56,.44,.35), m);
    col = mix(so, so * mix(vec3(.6), vec3(1.35,1.25,1.2), fract(g.z * 7.)), s3 * .7); col *= 1. - crust * .35; col = mix(col, st2 * (.8 + fine * .4), s2); col = mix(col, st * (.8 + fine * .4), s1);
    h = big * .24 + mid * .24 + fine * .07 + s3 * .07 - crust * .14 + s2 * .2 * (1. - e.x * 2.) + s1 * .5 * (1. - c.x * 2.2); r = .96 - s1 * .12;` },
  dGravel: { s: 2.2, d: 0.024, big: true, glsl: `
    float mid = fbm(p * 9., 9., 5); vec3 a = cells(p * 30. + mid * .8, 30., 1.), b = cells(p * 66. + .4, 66., 1.), g = cells(p * 150., 150., 1.); float fine = fbm(p * 130., 130., 3), big = fbm(p * 4., 4., 5), few = smoothstep(.36, .62, big * .6 + mid * .4); float A = smoothstep(.02, .22, a.y) * (1. - smoothstep(.30, .50, a.x)) * step(.62 - few * .2, a.z), B = smoothstep(.03, .25, b.y) * (1. - smoothstep(.36, .60, b.x)) * step(.5 - few * .3, b.z), G = (1. - smoothstep(.3, .5, g.x)) * step(.4, g.z);
    float n = fract(a.z * 59.7), m = fract(b.z * 43.1); vec3 ca = mix(vec3(.30,.225,.18), vec3(.60,.49,.40), n), cb = mix(vec3(.25,.17,.125), vec3(.55,.41,.31), m); ca = mix(ca, vec3(.30,.29,.29), step(.82, n) * .7);
    vec3 so = mix(vec3(.36,.225,.145), vec3(.50,.335,.225), mid) * (.78 + fine * .42); col = mix(so, so * mix(vec3(.62), vec3(1.3,1.25,1.2), fract(g.z * 9.)), G * .8); col = mix(col, cb, B * .85); col = mix(col, ca, A); col *= (.84 + big * .3) * (.9 + fine * .2); h = mid * .2 + G * .10 + B * .30 * (1. - b.x * .8) + A * .52 * (1. - a.x * .9) + fine * .08; r = .94;` },
  dSand: { s: 4.4, d: 0.035, big: true, glsl: `
    float w = fbm(p * 3., 3., 5), rp = .5 + .5 * sin((p.y * 24. + w * 3.2 + fbm(p * 8., 8., 3) * 1.1) * 6.2832), g = fbm(p * 230., 230., 2), m = fbm(p * 14., 14., 4); vec3 k = cells(p * 40., 40., 1.); float peb = (1. - smoothstep(.12, .24, k.x)) * step(.93, k.z);
    col = mix(vec3(.52,.36,.24), vec3(.70,.53,.38), w * .5 + rp * .18 + m * .25) * (.9 + g * .2); col = mix(col, vec3(.34,.24,.19), peb); h = rp * .3 * smoothstep(.3, .6, w) + m * .3 + peb * .4 + g * .05; r = .97;` },
  // cliffs of sandstone: beds of different hardness one on the other, slanting layers in some, joints cut straight down
  // through several, blocks gone from between them, dark varnish run down from the ledges
  dRock: { s: 14, d: 0.6, big: true, glsl: `
    float wob = (vnx(vec2(p.x * 4., 1.), vec2(4., 1.)) - .5) * .02 + (vnx(vec2(p.x * 17., 2.), vec2(17., 3.)) - .5) * .006, y0 = p.y + wob * 1.7 + (fbm(p * 5. + 2., 5., 3) - .5) * .035, /* (thick beds and thin ones) */ y = y0 + .036 * sin(y0 * 12.5664 + 1.1) + .022 * sin(y0 * 18.8496 + 2.6) + .008 * sin(y0 * 43.9823); float bed = y * 8. + .8 * (h1(vec2(mod(floor(y * 8.), 8.), 6.)) - .5) * smoothstep(0., .1, fract(y * 8.)) * smoothstep(1., .9, fract(y * 8.)), id = mod(floor(y * 8.), 8.), f = fract(y * 8.), n = h1(vec2(id, 4.)), n2 = h1(vec2(id, 9.)), sup = floor(id / 3.);
    float gr = fbm(p * 140., 140., 3), mid = fbm(p * 16., 16., 5), big = fbm(p * 3., 3., 4);
    float slant = n2 > .45 ? 1. : 0., lam = vnx(vec2(p.x * 6. * slant + p.y * 90. + p.x * 24. * slant * (n - .5) * 2., id), vec2(180., 8.)), lam2 = vnx(vec2(p.x * 2., y * 210.), vec2(2., 210.));
    // joints: long ones through a set of beds, short ones within a bed
    float jx = p.x * 7. + h1(vec2(sup, 2.)) * 7. + (vn(vec2(p.x * 7., y * 34.), 238.) - .5) * .10 + (fbm(p * 4. + 7., 4., 3) - .5) * .8, jc = mod(floor(jx), 7.), jd = abs(fract(jx) - (.2 + .6 * h1(vec2(jc, sup + 20.)))) / 7., j1 = mix(1., smoothstep(.0008, .0052, jd + (gr - .5) * .001), smoothstep(.38, .62, h1(vec2(jc, sup + 33.)) * .6 + fbm(p * 6. + 4., 6., 3) * .55)); float kx = p.x * 18. + n * 18. + (vn(vec2(p.x * 18., y * 60.), 420.) - .5) * .12 + (mid - .5) * .9, kc = mod(floor(kx), 18.), kd = abs(fract(kx) - (.25 + .5 * h1(vec2(kc, id + 40.)))) / 18., j2 = mix(1., smoothstep(.0007, .0026, kd), step(.58, h1(vec2(kc, id + 60.))));
    float blk = h1(vec2(floor(jx + .5 - .5 * step(jd, 0.)) * 1. + mod(id, 8.) * 7., 3.)) , chunk = h1(vec2(kc + step(.25 + .5 * h1(vec2(kc, id + 40.)), fract(kx)), id + 80.)), led = mix(1., smoothstep(.0, .05, f) * smoothstep(1., .93, f), smoothstep(.30, .60, fbm(p * vec2(7., 9.) + 5., 9., 4) + (h1(vec2(id, 51.)) - .5) * .3)), spall = smoothstep(.56, .62, fbm(p * vec2(9., 14.) + 3., 14., 3));
    vec3 b = mix(vec3(.48,.225,.125), vec3(.60,.345,.20), n); b = mix(b, vec3(.68,.46,.31), step(.74, n2) * .55); b = mix(b, vec3(.37,.155,.10), step(n2, .18) * .7); b *= .80 + lam * .16 + lam2 * .10 + mid * .22; b *= .88 + chunk * .2;
    float run = smoothstep(.52, .8, vnx(vec2(p.x * 46., y * 2.), vec2(46., 2.))) * smoothstep(.35, .7, big + mid * .3 - .1) * smoothstep(1., .3, f * .4 + (1. - big)); b = mix(b, vec3(.155,.085,.07), run * .62); b = mix(b, b * vec3(1.18,1.08,1.0), spall * .5); b *= .58 + .42 * j1; b *= .80 + .20 * j2; b *= .66 + .34 * led; col = b * (.86 + gr * .28);
    h = (.30 + n * .26) * led + .20 * j1 + .09 * j2 + chunk * .12 * led + lam * .035 + lam2 * .02 + mid * .07 - spall * .05 + gr * .035; r = .94 - run * .18;` },
});
Object.assign(SURFACES, {
  // four ribs of a column cactus, a metre high: on every rib a row of woolly points, each with its star of spines
  dCactus: { s: 1, d: 0.012, big: true, glsl: `
    float f = fract(p.x * 4. + .5) - .5, id = mod(floor(p.x * 4. + .5), 4.), y = p.y * 27. + h1(vec2(id, 3.)) , g = fract(y) - .5, k = mod(floor(y), 27.), n = fbm(p * vec2(12., 9.), 9., 4), fine = fbm(p * 80., 80., 3), old = fbm(p * vec2(4., 3.) + 7., 3., 4); vec2 q = vec2(f * .115, g / 27.); float d = length(q), a = atan(q.y, q.x) + h1(vec2(k, id)) * 6.;
    float ar = 1. - smoothstep(.0055, .0085, d), sp = smoothstep(.55, .95, cos(a * 9.)) * (1. - smoothstep(.022, .040, d)) * smoothstep(.003, .008, d); float rib = 1. - smoothstep(.0, .5, abs(f));
    col = mix(vec3(.52,.60,.40), vec3(1.0,1.04,.80), rib) * (.78 + n * .34 + fine * .1); col = mix(col, vec3(.95,.80,.55), smoothstep(.55, .75, old) * .32); col = mix(col, vec3(.30,.24,.18), smoothstep(.72, .85, n) * .4); col = mix(col, vec3(1.,.92,.74), ar * .85); col = mix(col, vec3(1.,.93,.80), sp * .8); h = rib * .35 + ar * .4 + sp * .3 + fine * .08; r = .72 + ar * .2;` },
});
/** What the desert paints; the first ones from the town's list. */
export const PAINTED = ["asphalt", "concrete", "wood", "paint", "plain", "stucco", "dGrain", "dEarth", "dGravel", "dSand", "dRock", "dCactus", "clay", "barkRidged", "barkSmooth"];
