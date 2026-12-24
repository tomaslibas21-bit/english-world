// The stone, moss and roots of the cenote, painted like the town's surfaces (surfaces.ts there says how): limestone the
// rain and the pool have eaten for thousands of years. Laid on from three sides (rock.ts), so nothing is stretched.
import { SURFACES } from "../surfaces";
export const KARST = ["kaan", "wmoss", "wroot"] as const;
Object.assign(SURFACES, {
  // broken faces, scoops the water licked out with sharp crests between them, clusters of holes, beds as thin as a finger, cracks
  kaan: { s: 2.6, d: 0.075, big: true, glsl: `
    float big = fbm(p * 3., 3., 5), mid = fbm(p * 12., 12., 5), fine = fbm(p * 90., 90., 4), grain = h1(floor(p * 700.)) - .5; vec2 wb = (vec2(fbm(p * 8., 8., 4), fbm(p * 8. + 5., 8., 4)) - .5);
    // broken faces: each lies its own way, sharp steps between them; larger ones and smaller ones
    float face = 0., edge = 0.; vec3 tone = vec3(0.); for (int l = 0; l < 2; l++) { float P = l == 0 ? 6. : 14.; vec2 q = p * vec2(P, P * 1.5) + wb * (l == 0 ? 1.1 : .9); q = p * P + wb * 1.0; vec2 i = floor(q), f = fract(q); float a = 9., b = 9.; vec2 id = vec2(0.), at = vec2(0.); for (int k = 0; k < 9; k++) { vec2 g = vec2(float(k % 3) - 1., float(k / 3) - 1.), o = h2(mod(i + g, P) + float(l) * 9.7), d = (g + .1 + o * .8 - f) * vec2(1., 1.45); float e = dot(d, d); if (e < a) { b = a; a = e; id = mod(i + g, P); at = d; } else if (e < b) b = e; } float n = h1(id + 3.1 + float(l)), an = h1(id + 7.7) * 6.283; float up = dot(at, vec2(cos(an), sin(an))) * .55 + (n - .5) * .5; float k2 = l == 0 ? 1. : .5; face += up * k2; edge = max(edge, (1. - smoothstep(.0, .05, sqrt(b) - sqrt(a))) * k2 * step(.45, fract(n * 7.1))); tone += (n - .5) * k2; }
    // scoops the water has licked out, sharp crests between them, where it ran
    vec2 ws = p + wb * .06; vec3 s1 = cells(ws * 9., 9., 1.), s2 = cells(ws * 21. + mid * .6, 21., 1.); float lick = smoothstep(.40, .58, fbm(p * 3. + 41., 3., 4)), scoop = min(s1.x * s1.x * 1.6, 1.) * .65 + min(s2.x * s2.x * 1.6, 1.) * .35;
    // beds as thin as a finger, washed out here and there
    float by = p.y * 9. + (fbm(p * vec2(2., 3.), 3., 3) - .5) * 1.6, bl = fract(by), bn = h1(vec2(mod(floor(by), 9.), 4.)), bed = (bn - .5) * .5, line = smoothstep(.10, .0, min(bl, 1. - bl)) * smoothstep(.40, .60, fbm(p * vec2(3., 6.) + 5., 6., 4));
    // holes the water has eaten: in clusters, three sizes, with sharp rims
    float zone = smoothstep(.46, .62, fbm(p * 4. + 23., 4., 4)); vec3 c1 = cells(p * 13. + wb * .8, 13., 1.), c2_ = cells(p * 34. + wb * 1.5, 34., 1.), c3 = cells(p * 84., 84., 1.); float o1 = (1. - smoothstep(.16, .30, c1.x)) * step(.62, c1.z) * zone, o2 = (1. - smoothstep(.14, .30, c2_.x)) * step(.52, c2_.z) * (.2 + .8 * zone), o3 = (1. - smoothstep(.12, .30, c3.x)) * step(.62, c3.z) * (.3 + .7 * zone);
    float crack = (1. - smoothstep(0., .007, abs(fbm(p * 3. + 11., 3., 6) - .5))) * smoothstep(.48, .56, fbm(p * 2. + 3., 2., 2));
    h = clamp(.52 + (scoop - .35) * (.20 + .44 * lick) + face * .18 + bed * .22 + (mid - .5) * .20 + (fine - .5) * .16 + grain * .03 - o1 * .42 - o2 * .24 - o3 * .12 - line * .16 - crack * .3 - edge * .05, 0., 1.); float cav = smoothstep(.22, .66, h);
    col = mix(vec3(.44,.415,.36), vec3(.62,.585,.505), clamp(big * .9 + tone.x * .22 - .1, 0., 1.)); col = mix(col, vec3(.70,.665,.585), smoothstep(.55, .75, fbm(p * 5. + 3., 5., 5)) * .35); col = mix(col, vec3(.55,.45,.32), smoothstep(.58, .80, fbm(p * 3. + 19., 3., 4)) * .3); col = mix(col, vec3(.30,.30,.275), smoothstep(.56, .66, fbm(p * 15. + 31., 15., 6)) * .35);
    col *= .84 + fine * .30 + grain * .16; col *= mix(.42, 1.10, cav); col *= 1. - o1 * .3 - o2 * .3 - o3 * .25 - crack * .45 - line * .2; r = .93 - tone.x * .05;` },
  // cushions of moss and small ferny green
  wmoss: { s: 1.3, d: 0.035, glsl: `
    float big = fbm(p * 4., 4., 5); vec3 c = cells(p * 16. + big, 16., 1.), k = cells(p * 70., 70., 1.); float cu = 1. - smoothstep(.0, .62, c.x), f = 1. - smoothstep(.0, .5, k.x), fine = fbm(p * 150., 150., 2);
    col = mix(vec3(.07,.09,.03), mix(vec3(.19,.26,.06), vec3(.36,.40,.11), c.z), cu * .55 + f * .45) * (.7 + fine * .7); col = mix(col, vec3(.30,.27,.14), smoothstep(.56, .8, big) * .5); h = cu * .55 + f * .32 + fine * .13; r = .95;` },
  // a root's bark: long shallow furrows, grey skin over red-brown
  wroot: { s: 0.9, d: 0.012, glsl: `
    float big = fbm(p * 3., 3., 5), w = fbm(p * 6., 6., 4) - .5, v = fbm(vec2(p.x * 24. + w * 6., p.y * 4.), 24., 5), fine = fbm(p * 110., 110., 3), fis = 1. - smoothstep(.0, .10, abs(v - .5)), li = smoothstep(.54, .66, fbm(p * 8. + 9., 8., 6)), ring = smoothstep(.55, .85, fbm(vec2(p.x * 4. + w, p.y * 40.), 40., 2));
    col = mix(vec3(.26,.20,.145), vec3(.47,.40,.32), big * .5 + v * .6) * (.78 + fine * .38); col = mix(col, vec3(.55,.54,.47), li * .45); col *= 1. - fis * .42 - ring * .16; h = .45 + v * .25 - fis * .36 + li * .06 - ring * .12 + fine * .08; r = .88;` },
});
