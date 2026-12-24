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
  dEarth: { s: 3.6, d: 0.03, big: true, glsl: `
    float big = fbm(p * 3., 3., 6), mid = fbm(p * 17., 17., 5), fine = fbm(p * 120., 120., 3); vec3 c = cells(p * 26., 26., 1.), e = cells(p * 61. + .3, 61., 1.), g = cells(p * 150., 150., 1.);
    float s1 = (1. - smoothstep(.16, .30, c.x)) * step(.72, c.z), s2 = (1. - smoothstep(.2, .36, e.x)) * step(.62, e.z), s3 = (1. - smoothstep(.25, .45, g.x)) * step(.5, g.z);
    vec3 so = mix(vec3(.31,.165,.092), vec3(.53,.315,.185), big * .6 + mid * .5) * (.82 + fine * .36); float n = fract(c.z * 13.7), m = fract(e.z * 17.3);
    vec3 st = mix(vec3(.20,.13,.10), mix(vec3(.50,.36,.27), vec3(.62,.54,.46), step(.8, n)), n), st2 = mix(vec3(.17,.11,.085), vec3(.56,.44,.35), m);
    col = mix(so, so * mix(vec3(.6), vec3(1.35,1.25,1.2), fract(g.z * 7.)), s3 * .7); col = mix(col, st2 * (.8 + fine * .4), s2); col = mix(col, st * (.8 + fine * .4), s1); col *= 1. - .45 * (smoothstep(.40, .30, c.x) - smoothstep(.30, .16, c.x)) * step(.72, c.z);
    h = big * .18 + mid * .16 + fine * .05 + s3 * .06 + s2 * .2 * (1. - e.x * 2.) + s1 * .55 * (1. - c.x * 2.2); r = .96 - s1 * .12;` },
  dGravel: { s: 2.2, d: 0.028, big: true, glsl: `
    vec3 a = cells(p * 34., 34., 1.), b = cells(p * 72. + .4, 72., 1.), g = cells(p * 160., 160., 1.); float fine = fbm(p * 130., 130., 3), big = fbm(p * 4., 4., 5); float A = smoothstep(.03, .3, a.y) * step(.35, a.z), B = smoothstep(.03, .28, b.y);
    float n = fract(a.z * 19.7), m = fract(b.z * 23.1); vec3 ca = mix(vec3(.30,.225,.18), vec3(.60,.49,.40), n), cb = mix(vec3(.25,.17,.125), vec3(.55,.41,.31), m); ca = mix(ca, vec3(.30,.29,.29), step(.82, n) * .7);
    col = mix(vec3(.33,.215,.145) * (.7 + fine * .6), cb, B * .8); col = mix(col, ca, A); col *= (.82 + big * .36) * (.88 + fine * .24); h = B * .35 + A * .5 * (1. - a.x * .7) + fine * .1; r = .93;` },
  dSand: { s: 4.4, d: 0.035, big: true, glsl: `
    float w = fbm(p * 3., 3., 5), rp = .5 + .5 * sin((p.y * 24. + w * 3.2 + fbm(p * 8., 8., 3) * 1.1) * 6.2832), g = fbm(p * 230., 230., 2), m = fbm(p * 14., 14., 4); vec3 k = cells(p * 40., 40., 1.); float peb = (1. - smoothstep(.12, .24, k.x)) * step(.93, k.z);
    col = mix(vec3(.52,.36,.24), vec3(.70,.53,.38), w * .5 + rp * .18 + m * .25) * (.9 + g * .2); col = mix(col, vec3(.34,.24,.19), peb); h = rp * .3 * smoothstep(.3, .6, w) + m * .3 + peb * .4 + g * .05; r = .97;` },
  // cliffs: beds of different hardness lie one on the other, joints cut down through them, dark varnish runs from the ledges
  dRock: { s: 14, d: 0.55, big: true, glsl: `
    float wob = (fbm(p * vec2(3., 5.), 3., 4) - .5) * .045, y = p.y + wob; float bed = y * 9., id = floor(bed), f = fract(bed), n = h1(vec2(mod(id, 9.), 4.)), n2 = h1(vec2(mod(id, 9.), 9.)); float lam = vnx(vec2(p.x * 3., y * 95.), vec2(3., 95.)), lam2 = vnx(vec2(p.x * 9., y * 260.), vec2(9., 260.));
    vec2 q = vec2(p.x * 7. + n * 5. + (fbm(p * 9., 9., 4) - .5) * .8, y * 3.); vec3 j = cells(q, 7., .95); vec3 j2 = cells(vec2(p.x * 26., y * 18.) + (fbm(p * 20., 20., 3) - .5), 26., 1.);
    float joint = smoothstep(.0, .09, j.y), chip = smoothstep(.0, .14, j2.y), led = smoothstep(.0, .06, f) * (1. - smoothstep(.93, 1., f)), gr = fbm(p * 120., 120., 3), mid = fbm(p * 14., 14., 5);
    vec3 b = mix(vec3(.47,.215,.12), vec3(.60,.33,.19), n); b = mix(b, vec3(.68,.50,.35), step(.72, n2) * .75); b = mix(b, vec3(.36,.145,.095), step(n2, .2) * .7); b *= .8 + lam * .22 + lam2 * .1 + mid * .2;
    float run = smoothstep(.55, .8, vnx(vec2(p.x * 40., y * 2.), vec2(40., 2.))) * smoothstep(.35, .7, mid); b = mix(b, vec3(.17,.09,.07), run * .5); b *= .72 + .28 * joint; b *= .86 + .14 * chip; b *= .7 + .3 * led; col = b * (.86 + gr * .28);
    h = (.34 + n * .2) * led + .22 * joint * (.6 + .4 * fract(j.z * 7.)) + chip * .07 + lam * .05 + mid * .12 + gr * .03; r = .93 - run * .15;` },
});
/** What the desert paints; the first ones from the town's list. */
export const PAINTED = ["asphalt", "concrete", "wood", "paint", "plain", "stucco", "dGrain", "dEarth", "dGravel", "dSand", "dRock"];
