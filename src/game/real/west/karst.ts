// The stone, moss and roots of the cenote, painted like the town's surfaces (surfaces.ts there says how): limestone the
// rain and the pool have eaten for thousands of years. Laid on from three sides (rock.ts), so nothing is stretched.
import { SURFACES } from "../surfaces";
export const KARST = ["kaan", "wmoss", "wroot"] as const;
Object.assign(SURFACES, {
  // broken faces under it, and all over them what the rain and the pool have eaten out: holes of four sizes, from a fist's to a pinhead's, that run
  // into each other, knife edges between them, dark at their feet; grey-olive skins of algae and lichen on what is left standing
  kaan: { s: 2.6, d: 0.085, big: true, glsl: `
    float big = fbm(p * 3., 3., 5), mid = fbm(p * 12., 12., 5), fine = fbm(p * 90., 90., 4), grain = h1(floor(p * 900.)) - .5; vec2 wb = (vec2(fbm(p * 8., 8., 4), fbm(p * 8. + 5., 8., 4)) - .5), wf = (vec2(fbm(p * 40., 40., 3), fbm(p * 40. + 5., 40., 3)) - .5);
    // broken faces: each lies its own way, sharp steps between them; larger ones and smaller ones
    float face = 0., edge = 0.; vec3 tone = vec3(0.); for (int l = 0; l < 2; l++) { float P = l == 0 ? 6. : 14.; vec2 q = p * P + wb * 1.0; vec2 i = floor(q), f = fract(q); float a = 9., b = 9.; vec2 id = vec2(0.), at = vec2(0.); for (int k = 0; k < 9; k++) { vec2 g = vec2(float(k % 3) - 1., float(k / 3) - 1.), o = h2(mod(i + g, P) + float(l) * 9.7), d = (g + .1 + o * .8 - f) * vec2(1., 1.45); float e = dot(d, d); if (e < a) { b = a; a = e; id = mod(i + g, P); at = d; } else if (e < b) b = e; } float n = h1(id + 3.1 + float(l)), an = h1(id + 7.7) * 6.283; float up = dot(at, vec2(cos(an), sin(an))) * .55 + (n - .5) * .5; float k2 = l == 0 ? 1. : .5; face += up * k2; edge = max(edge, (1. - smoothstep(.0, .05, sqrt(b) - sqrt(a))) * k2 * step(.45, fract(n * 7.1))); tone += (n - .5) * k2; }
    // beds as thin as a finger, washed out here and there
    float by = p.y * 9. + (fbm(p * vec2(2., 3.), vec2(2., 3.), 3) - .5) * 1.6, bl = fract(by), bn = h1(vec2(mod(floor(by), 9.), 4.)), bed = (bn - .5) * .5, line = smoothstep(.10, .0, min(bl, 1. - bl)) * smoothstep(.40, .60, fbm(p * vec2(3., 6.) + 5., vec2(3., 6.), 4));
    // where the stone is eaten most, where it stayed whole
    float zone = smoothstep(.36, .60, fbm(p * 5. + 23., 5., 4)), calm = smoothstep(.54, .68, fbm(p * 4. + 51., 4., 4));
    // four sizes of holes: each hole has its own width, its rim torn by the finer noise
    float o1, o2, o3, o4, rim; { vec3 c = cells(p * 14. + wb * 1.0 + wf * .5, 14., 1.); float w = .20 + .36 * fract(c.z * 7.3); o1 = (1. - smoothstep(w * .45, w, c.x + (mid - .5) * .35 + (fine - .5) * .16)) * step(.42, c.z) * (.25 + .75 * zone); rim = smoothstep(.10, .0, abs(c.x - w * 1.05)) * step(.42, c.z); }
    { vec3 c = cells(p * 33. + wb * 1.2 + wf * .9, 33., 1.); float w = .34 + .36 * fract(c.z * 7.3); o2 = (1. - smoothstep(w * .40, w, c.x + (fine - .5) * .28)) * step(.16, c.z) * (.45 + .55 * zone); rim += smoothstep(.12, .0, abs(c.x - w * 1.05)) * .6 * step(.30, c.z); }
    { vec3 c = cells(p * 78. + wf * 1.5, 78., 1.); float w = .36 + .36 * fract(c.z * 7.3); o3 = (1. - smoothstep(w * .40, w, c.x + (fine - .5) * .24)) * step(.20, c.z) * (.55 + .45 * zone); } { vec3 c = cells(p * 190., 190., 1.); o4 = (1. - smoothstep(.16, .46, c.x)) * step(.45, c.z); }
    float whole = 1. - calm * .25; o2 *= whole; o3 *= whole; float crack = (1. - smoothstep(0., .007, abs(fbm(p * 3. + 11., 3., 6) - .5))) * smoothstep(.48, .56, fbm(p * 2. + 3., 2., 2)), eaten = max(max(o1, o2 * .85), o3 * .6);
    h = clamp(.66 + face * .15 + bed * .16 + (mid - .5) * .26 + (fine - .5) * .09 + grain * .015 + rim * .03 - o1 * .50 - o2 * .30 * (1. - o1 * .4) - o3 * .15 * (1. - o2 * .3) - o4 * .05 - line * .14 - crack * .3 - edge * .05, 0., 1.); float cav = smoothstep(.16, .72, h);
    col = mix(vec3(.31,.300,.235), vec3(.50,.480,.395), clamp(big * .8 + mid * .3 + tone.x * .22 - .16, 0., 1.)); float li = smoothstep(.50, .60, fbm(p * 21. + 7., 21., 6)) * smoothstep(.42, .62, fbm(p * 5. + 3., 5., 5)); col = mix(col, vec3(.63,.61,.53), li * .55 * (1. - eaten)); col = mix(col, vec3(.45,.36,.23), smoothstep(.56, .78, fbm(p * 3. + 19., 3., 4)) * .32);
    col = mix(col, vec3(.175,.178,.145), smoothstep(.50, .60, fbm(p * 9. + 31., 9., 7)) * .62); col = mix(col, vec3(.20,.215,.095), smoothstep(.55, .66, fbm(p * 13. + 61., 13., 6)) * .45);
    col *= .80 + fine * .38 + grain * .16; col *= mix(.26, 1.18, cav); col *= 1. - o1 * .30 - o2 * .34 - o3 * .46 - o4 * .30 - crack * .5 - line * .25; r = .93 - tone.x * .05;` },
  // cushions of moss, each of its own size, of thousands of short shoots; bright and yellow where they are young, brown where they dried
  wmoss: { s: 1.3, d: 0.04, glsl: `
    float big = fbm(p * 4., 4., 5), fine = fbm(p * 170., 170., 3), mid = fbm(p * 22., 22., 5); vec2 w = vec2(fbm(p * 9., 9., 5), fbm(p * 9. + 4., 9., 5)) - .5, w2 = vec2(fbm(p * 60., 60., 3), fbm(p * 60. + 4., 60., 3)) - .5;
    vec3 c = cells(p * 9. + w * 2.6, 9., 1.), c2 = cells(p * 23. + w * 4. + w2 * .5, 23., 1.); float cu = sqrt(clamp(1. - c.x * c.x * 1.9, 0., 1.)) * (.6 + .4 * fract(c.z * 5.7)), cv = sqrt(clamp(1. - c2.x * c2.x * 1.7, 0., 1.)) * (.5 + .5 * fract(c2.z * 5.7));
    vec2 q = p * 128. + w2 * 3.4; float sh = 0.; { vec3 k = cells(q, 128., 1.); sh = (1. - smoothstep(.05, .62, k.x)) * (.45 + .55 * fract(k.z * 9.1)); k = cells(q * 2. + 3.7, 256., 1.); sh = max(sh, (1. - smoothstep(.05, .6, k.x)) * (.3 + .5 * fract(k.z * 9.1))); }
    h = clamp(cu * .40 + cv * .26 + sh * .20 + (fine - .5) * .16 + (mid - .5) * .2, 0., 1.); float up = smoothstep(.30, .86, h);
    col = mix(vec3(.035,.050,.014), mix(vec3(.15,.225,.040), vec3(.33,.39,.085), clamp(c2.z * .5 + (big - .3) * 1.1, 0., 1.)), up); col = mix(col, vec3(.46,.50,.15), sh * up * .42); col *= .72 + fine * .62; col = mix(col, vec3(.25,.19,.085) * (.5 + up), smoothstep(.56, .72, fbm(p * 6. + 13., 6., 5)) * .55); r = .95;` },
  // a root's bark: long shallow furrows, grey skin over red-brown
  wroot: { s: 0.9, d: 0.012, glsl: `
    float big = fbm(p * 3., 3., 5), w = fbm(p * 6., 6., 4) - .5, v = fbm(vec2(p.x * 24. + w * 6., p.y * 4.), vec2(24., 4.), 5), fine = fbm(p * 110., 110., 3), fis = 1. - smoothstep(.0, .10, abs(v - .5)), li = smoothstep(.54, .66, fbm(p * 8. + 9., 8., 6)), ring = smoothstep(.55, .85, fbm(vec2(p.x * 4. + w, p.y * 40.), vec2(4., 40.), 2));
    col = mix(vec3(.26,.20,.145), vec3(.47,.40,.32), big * .5 + v * .6) * (.78 + fine * .38); col = mix(col, vec3(.55,.54,.47), li * .45); col *= 1. - fis * .42 - ring * .16; h = .45 + v * .25 - fis * .36 + li * .06 - ring * .12 + fine * .08; r = .88;` },
});
