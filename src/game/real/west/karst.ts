// The stone, moss and roots of the cenote, painted like the town's surfaces (surfaces.ts there says how): limestone the
// rain and the pool have eaten for thousands of years. Laid on from three sides (rock.ts), so nothing is stretched.
import { SURFACES } from "../surfaces";
export const KARST = ["karst", "wmoss", "wroot"] as const;
Object.assign(SURFACES, {
  // sharp little holes and ridges, thin beds, cracks, pale crust where it is dry, dark film where it is old
  karst: { s: 2.9, d: 0.07, big: true, glsl: `
    float big = fbm(p * 3., 3., 6), mid = fbm(p * 11. + big, 11., 6), fine = fbm(p * 70., 70., 4); vec3 c = cells(p * 26. + (vec2(mid, big) - .5) * 1.6, 26., 1.), k = cells(p * 9. + (vec2(fine, mid) - .5) * .6, 9., 1.), g = cells(p * 64. + (mid - .5), 64., 1.);
    float zone = smoothstep(.42, .60, fbm(p * 3. + 23., 3., 4)), pit = (1. - smoothstep(.04, .36, c.x)) * smoothstep(.30, .95, c.z) * (.35 + .65 * zone), hole = (1. - smoothstep(.05, .42, k.x)) * smoothstep(.70, .98, k.z) * zone, tiny = (1. - smoothstep(.05, .35, g.x)) * step(.55, g.z), crust = smoothstep(.50, .68, fbm(p * 6. + 3., 6., 6));
    float w = fbm(p * 2. + 7., 2., 3) * 1.2, bed = p.y * 6. + w + fbm(p * vec2(4., 8.), 8., 3) * .3, bl = fract(bed), line = exp(-pow((bl - .5) / .05, 2.)) * smoothstep(.36, .56, fbm(p * vec2(3., 6.) + 5., 6., 3)), ridge = 1. - abs(fbm(p * 8. + 13., 8., 6) * 2. - 1.); ridge = smoothstep(.72, 1., ridge);
    float crack = (1. - smoothstep(0., .010, abs(fbm(p * 3. + fbm(p * 12., 12., 3) * .4 + 11., 3., 5) - .5))) * smoothstep(.46, .56, fbm(p * 2. + 3., 2., 2));
    col = mix(vec3(.30,.285,.25), vec3(.64,.60,.51), clamp(big * .9 + mid * .8 - .38, 0., 1.)); col = mix(col, vec3(.74,.70,.61), crust * .6); col = mix(col, vec3(.52,.41,.27), smoothstep(.58, .78, fbm(p * 4. + 19., 4., 5)) * .4); col = mix(col, vec3(.20,.20,.185), smoothstep(.56, .78, fbm(p * 7. + 31., 7., 6)) * .55);
    col *= .82 + fine * .36; col *= 1. - pit * .34 - hole * .42 - line * .35 - crack * .5 - tiny * .16; col *= .93 + ridge * .22;
    h = clamp(.40 + big * .18 + mid * .28 + fine * .12 + crust * .10 + ridge * .12 - pit * .32 - hole * .5 - line * .28 - crack * .4 - tiny * .08, 0., 1.); r = .90 - crust * .06;` },
  // cushions of moss and small ferny green
  wmoss: { s: 1.3, d: 0.035, glsl: `
    float big = fbm(p * 4., 4., 5); vec3 c = cells(p * 16. + big, 16., 1.), k = cells(p * 70., 70., 1.); float cu = 1. - smoothstep(.0, .62, c.x), f = 1. - smoothstep(.0, .5, k.x), fine = fbm(p * 150., 150., 2);
    col = mix(vec3(.07,.09,.03), mix(vec3(.19,.26,.06), vec3(.36,.40,.11), c.z), cu * .55 + f * .45) * (.7 + fine * .7); col = mix(col, vec3(.30,.27,.14), smoothstep(.56, .8, big) * .5); h = cu * .55 + f * .32 + fine * .13; r = .95;` },
  // a root's bark: long shallow furrows, grey skin over red-brown
  wroot: { s: 0.9, d: 0.012, glsl: `
    float big = fbm(p * 3., 3., 5), w = fbm(p * 6., 6., 4) - .5, v = fbm(vec2(p.x * 24. + w * 6., p.y * 4.), 24., 5), fine = fbm(p * 110., 110., 3), fis = 1. - smoothstep(.0, .10, abs(v - .5)), li = smoothstep(.54, .66, fbm(p * 8. + 9., 8., 6)), ring = smoothstep(.55, .85, fbm(vec2(p.x * 4. + w, p.y * 40.), 40., 2));
    col = mix(vec3(.26,.20,.145), vec3(.47,.40,.32), big * .5 + v * .6) * (.78 + fine * .38); col = mix(col, vec3(.55,.54,.47), li * .45); col *= 1. - fis * .42 - ring * .16; h = .45 + v * .25 - fis * .36 + li * .06 - ring * .12 + fine * .08; r = .88;` },
});
