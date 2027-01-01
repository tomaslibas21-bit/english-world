// The realistic look's surfaces: asphalt, paving, plaster, wood, thatch… painted by the graphics card when the place
// loads (a few lines of shader each, so nothing to download), each as two tiling textures: colour + roughness, and the
// relief as a normal map with its hollows' shade. Colours are kept as square roots (more steps in the darks).
import * as THREE from "three";
import { breath, usable } from "./shaders/warm";
import { loose, still } from "./squeeze";
import { THRIFT } from "./thrift";

export const NOISE = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p){ float n = h1(p); return vec2(n, h1(p + n + 7.13)); }
float vn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  vec2 a = mod(i, per), b = mod(i + 1., per);
  return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
float fbm(vec2 p, float per, int oct){ float s = 0., a = .5, t = 0.; for (int i = 0; i < 8; i++) { if (i >= oct) break; s += a * vn(p + float(i) * 17.3, per); t += a; a *= .5; p *= 2.; per *= 2.; } return s / t; }
// (the same, stretched: another number of cells across than up. Whoever stretches p has to say both, or the tile's edge shows as a straight line: tools/real/seams.mjs)
float vn(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); vec2 a = mod(i, per), b = mod(i + 1., per);
  return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
float fbm(vec2 p, vec2 per, int oct){ float s = 0., a = .5, t = 0.; for (int i = 0; i < 8; i++) { if (i >= oct) break; s += a * vn(p + float(i) * 17.3, per); t += a; a *= .5; p *= 2.; per *= 2.; } return s / t; }
// nearest and second nearest cell: x = distance, y = the gap to the next cell, z = the cell's number
vec3 cells(vec2 p, float per, float jit){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 c = mod(i + g, per); vec2 r = g + mix(vec2(.5), h2(c), jit) - f; float d = dot(r, r);
    if (d < a) { b = a; a = d; id = h1(c + 3.7); } else if (d < b) b = d; }
  return vec3(sqrt(a), sqrt(b) - sqrt(a), id); }
// (the same, stretched: another number of cells across than up)
vec3 cellsx(vec2 p, vec2 per, float jit){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = mod(i + g, per), r = g + mix(vec2(.5), h2(c), jit) - f; float d = dot(r, r);
    if (d < a) { b = a; a = d; id = h1(c + 3.7); } else if (d < b) b = d; }
  return vec3(sqrt(a), sqrt(b) - sqrt(a), id); }
float vnx(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec2 a = mod(i, per), b = mod(i + 1., per);
  return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
`;
/** `s`: the metres one tile of the texture covers; `d`: how deep its relief is (metres); `glsl` sets col, h (0-1), r. */
export interface Surface { s: number; d: number; glsl: string; big?: boolean }
export const SURFACES: Record<string, Surface> = {
  asphalt: { s: 3, d: 0.0026, big: true, glsl: `
    // (old rolled asphalt: stones of three sizes in worn bitumen, the tops of some polished pale, others sunk in; hair cracks, patches where the binder came up)
    float big = fbm(p * 4., 4., 5), mid = fbm(p * 24., 24., 4), g = fbm(p * 380., 380., 2), bleed = smoothstep(.50, .72, fbm(p * 7. + 3., 7., 5)); vec2 w = (vec2(fbm(p * 90., 90., 2), fbm(p * 90. + 7., 90., 2)) - .5) * .012;
    vec3 c = cells((p + w) * 250., 250., 1.), c2 = cells((p + w) * 118. + .4, 118., 1.); float sz = .16 + .34 * fract(c.z * 7.3), st=smoothstep(-(sz+.10),-(sz-.06),-c.x) * step(.30 + bleed * .35, c.z), sz2 = .12 + .22 * fract(c2.z * 5.7), st2 = smoothstep(-(sz2+.05),-(sz2-.03),-c2.x) * step(.72 + bleed * .16, c2.z);
    vec3 bit = vec3(.188,.182,.176) * (.56 + g * .87), a1 = mix(vec3(.197,.194,.186), vec3(.375,.36,.33), pow(fract(c.z * 13.1), 2.)), a2 = mix(vec3(.225,.216,.20), vec3(.398,.382,.347), fract(c2.z * 11.7)); a1 = mix(a1, vec3(.33,.265,.205), step(.86, fract(c.z * 5.)) * .6);
    col = mix(bit, a1, st * .72); col = mix(col, a2, st2 * .8); col *= (.78 + big * .52) * (.92 + mid * .19); col = mix(col, col * vec3(.72,.72,.73), bleed * .55);
    float crack = 1. - smoothstep(.0, .005, abs(fbm(p * 3. + fbm(p * 9., 9., 3) * .35, 3., 4) - .47)); crack *= smoothstep(.5, .62, fbm(p * 2. + 5., 2., 2));
    col *= 1. - crack * .6; h = max(st * .35, st2 * .43) + mid * .2 + g * .18 - crack * .8 - bleed * .1; r = .93 - st2 * .10 - bleed * .10;` },
  concrete: { s: 3.2, d: 0.004, big: true, glsl: `
    float big = fbm(p * 3., 3., 6), mid = fbm(p * 20., 20., 5), fine = fbm(p * 170., 170., 3), wash = fbm(p * 9. + big * 2., 9., 5); vec3 c = cells(p * 92., 92., 1.), c2 = cells(p * 190., 190., 1.); float sz = .05 + .24 * fract(c.z * 37.), pit = (1. - smoothstep(sz * .6, sz, c.x + (fine - .5) * .16)) * step(.88, c.z) * smoothstep(.45, .65, fbm(p * 6. + 2., 6., 3));
    col = mix(vec3(.33,.315,.29), vec3(.55,.53,.49), big * .55 + mid * .28 + wash * .25) * (.78 + fine * .42); col = mix(col, vec3(.64,.61,.56), step(.82, c2.z)*smoothstep(-.44,-.2,-c2.x) * .35); col = mix(col, col * .55, step(c2.z, .12)*smoothstep(-.44,-.2,-c2.x) * .7); col = mix(col, vec3(.27,.245,.21), smoothstep(.54, .75, fbm(p * 5. + 9., 5., 5)) * .5);
    float crack = (1. - smoothstep(0., .0035, abs(fbm(p * 2. + fbm(p * 13., 13., 3) * .3 + 6., 4., 4) - .5))) * smoothstep(.56, .68, fbm(p * 2. + 3., 2., 2)); col *= 1. - pit * .34 - crack * .4; h = .2 + mid * .34 + fine * .4 - pit * .6 - crack * .4; r = .92;` },
  pavers: { s: 2.4, d: 0.006, big: true, glsl: `
    // (paving of cast stone, forty by twenty: grain and pores, corners knocked off, dark thin joints, each stone from another mixing)
    vec2 q = p * vec2(6., 12.); float row = floor(q.y); q.x += mod(row, 2.) * .5 + (h1(vec2(row, 3.)) - .5) * .12; vec2 id = vec2(mod(floor(q.x), 6.), mod(row, 12.)), f = fract(q); float n = h1(id + 1.7), n2 = h1(id + 6.1), wob = (fbm(p * 26., 26., 2) - .5) * .008 + (fbm(p * 150., 150., 2) - .5) * .006; vec2 e = min(f, 1. - f) * vec2(.4, .2); float edge = min(e.x, e.y) + wob - length(max(vec2(.02) - e, 0.)) * step(.5, h1(id + floor(f * 2.) * 5.3)) * .5 + .0010 - n2 * .001, in_ = smoothstep(.0002, .0042, edge), rim = smoothstep(.002, .016, edge);
    float g = fbm(p * 320., 320., 2), mid = fbm(p * 30. + n * 9., 30., 5), blot = fbm(p * 9. + n2 * 11., 9., 5), big = fbm(p * 3., 3., 4); vec3 c = cells(p * 220., 220., 1.), c2 = cells(p * 80., 80., 1.); float pore = step(.93, c2.z) * smoothstep(-(.06+.3*fract(c2.z*91.)),-.03,-(c2.x+(g-.5)*.2));
    vec3 b = mix(vec3(.455,.39,.325), vec3(.565,.505,.428), n); b = mix(b, vec3(.47,.365,.30), step(.74, n2) * .65); b = mix(b, vec3(.41,.372,.332), step(n2, .2) * .75); b *= .56 + mid * .42 + blot * .48;
    b *= .78 + g * .44; b = mix(b, vec3(.72,.67,.60), step(.87, c.z) * smoothstep(-.45,-.2,-c.x) * .4); b = mix(b, b * .5, step(c.z, .12) * smoothstep(-.45,-.2,-c.x) * .7 + pore * .6);
    b *= mix(.76, 1.02, rim); b = mix(b, vec3(.33,.29,.24), smoothstep(.55,.8,big) * .32); vec3 jo = mix(vec3(.15,.127,.105), vec3(.32,.275,.215), smoothstep(.52, .75, fbm(p * 7. + 4., 7., 4))) * (.6 + g * .8);
    col = mix(jo, b, in_); h = in_ * .36 + rim * .26 + mid * .16 + (n - .5) * .12 + g * .14 - pore * .2; r = mix(.98, .9 - rim * .04, in_);` },
  stucco: { s: 2.6, d: 0.0062, big: true, glsl: `
    // (lime and sand laid on by hand: sweeps of the float, grains that dragged a line, pinholes, coats of paint that filled some of it)
    float a = fbm(p * 7., 7., 5), sw = fbm(p * vec2(5., 11.) + fbm(p * 4. + 2., 4., 4) * 1.7, vec2(5., 11.), 4), b = fbm(p * 60., 60., 4), g = fbm(p * 250., 250., 2), big = fbm(p * 2., 2., 5), dr = vnx(vec2(p.x * 9. + a * 2., p.y * 150. + a * 12.), vec2(9., 150.)) * smoothstep(.5, .72, fbm(p * 5. + 8., 5., 3)); vec3 c = cells(p * 130., 130., 1.); float pin = step(.973, c.z) * smoothstep(-.3,-.1,-c.x);
    col = vec3(.915,.922,.935) * (.765 + a * .14 + sw * .18 + b * .11 + (g - .5) * .17); col *= mix(vec3(.90,.88,.85), vec3(1.02), smoothstep(.3,.62,big)); col *= 1. - pin * .4;
    float crack = (1. - smoothstep(0., .004, abs(fbm(p * 2.5 + fbm(p * 11., 11., 3) * .3 + 3., 2.5 * 2. , 4) - .5))) * smoothstep(.58, .7, fbm(p * 3. + 7., 3., 2)); col *= 1. - crack * .3;
    h = a * .26 + sw * .36 + b * .18 + g * .16 + dr * .14 - crack * .28 - pin * .36; r = .94;` },
  wood: { s: 1.2, d: 0.0022, glsl: `
    // (sawn boards that stood outside: growth rings that run in long flames, pores, cracks along the grain, a knot now and then; u runs along it)
    vec3 kn = cells(p * vec2(2., 6.), 6., .8); float kd = kn.x * (1. + .3 * fbm(p * 20., 20., 2)), knot = step(.86, kn.z)*smoothstep(-.17,-.06,-kd), pull = step(.86, kn.z) * smoothstep(-.55,0.,-kd), w = fbm(p * vec2(2., 6.), vec2(2., 6.), 4) + pull * .22;
    float ring = abs(fract(p.y * 9. + w * 3.4) - .5) * 2., g = vnx(vec2(p.x * 4. + w * .8, p.y * 90. + w * 14.), vec2(4., 90.)), f = vnx(vec2(p.x * 24., p.y * 230.), vec2(24., 230.)), po = vnx(vec2(p.x * 60., p.y * 170. + w * 9.), vec2(60., 170.)), t = fbm(p * vec2(2., 14.), vec2(2., 14.), 4), split = smoothstep(.85, .96, vnx(vec2(p.x * 3. + w * .5, p.y * 48. + w * 6.), vec2(3., 48.)));
    col = mix(vec3(.50,.47,.44), vec3(1.,.985,.96), g * .34 + t * .34 + smoothstep(.15, .85, ring) * .30) * (.74 + f * .24 + po * .16); col = mix(col, vec3(.27,.21,.16), knot * .75); col *= 1. - split * .62; h = .35 + g * .3 + f * .25 + ring * .1 - split * .6; r = .80 - g * .10 + split * .15;` },
  // (wood that has stood by the sea for years: silver and brown, split along its grain, with knots; u runs along it)
  drift: { s: 1.6, d: 0.0055, big: true, glsl: `
    vec3 kn = cellsx(p * vec2(3., 9.), vec2(3., 9.), .8); float knot = step(.90, kn.z) * smoothstep(-.26,0.,-kn.x), w = fbm(p * vec2(2., 7.), vec2(2., 7.), 4) + knot * .35; float g = vnx(vec2(p.x * 4. + w * .9, p.y * 96. + w * 13.), vec2(4., 96.)), f = vnx(vec2(p.x * 26., p.y * 420.), vec2(26., 420.)), t = fbm(p * vec2(2., 5.) + 3., vec2(2., 5.), 5), big = fbm(p * 2. + 7., 2., 4);
    float sp = vnx(vec2(p.x * 3. + w * .6, p.y * 56. + w * 5.), vec2(3., 56.)), sp2 = vnx(vec2(p.x * 7. + 5., p.y * 88. + w * 9.), vec2(7., 88.)); float split = smoothstep(.84, .95, sp) * .9 + .7 * smoothstep(.80, .95, sp2); split = min(1., split);
    vec3 grey = mix(vec3(.50,.475,.45), vec3(.92,.89,.85), g * .55 + f * .45), brown = mix(vec3(.40,.28,.18), vec3(.80,.62,.44), g * .6 + f * .4); col = mix(grey, brown, smoothstep(.46, .70, t * .7 + big * .35)); col *= .82 + big * .3; col = mix(col, vec3(.16,.105,.07), knot * .7); col *= 1. - split * .74; h = g * .32 + f * .22 + .3 - split * .75; r = .93 - g * .05;` },
  // (thick paint on cement, coat over coat: pitted like the skin of an orange, a few runs, small flakes gone)
  enamel: { s: .9, d: 0.0011, glsl: `
    float a = fbm(p * 64., 64., 4), g = fbm(p * 190., 190., 2), big = fbm(p * 3., 3., 5), run = smoothstep(.6, .85, fbm(p * vec2(14., 2.), vec2(14., 2.), 4)); vec3 c = cells(p * 24. + (a - .5) * .6, 24., 1.); float chip = (1. - smoothstep(.05, .10, c.x + (a - .5) * .14)) * step(.955, c.z);
    col = vec3(.97) * (.87 + (a - .5) * .06 + big * .11) * (1. - run * .07); col = mix(col, vec3(.80,.78,.74), chip); h = a * .55 + g * .3 + .1 - chip * .7; r = mix(.48 + big * .22, .95, chip);` },
  paint: { s: .9, d: 0.0008, glsl: `
    // (paint on iron, several coats, a little run and orange-skinned; where it came off the relief is at its lowest: materials.ts puts primer and rust there)
    float a = fbm(p * 34., 34., 3), b = fbm(p * 4., 4., 5), g = fbm(p * 150., 150., 2); vec3 c = cells(p * 15. + (a - .5) * .5, 15., 1.), k = cells(p * 44., 44., 1.); float chip = (1. - smoothstep(.10, .14, c.x + (a - .5) * .22)) * step(.90, c.z), nick = (1. - smoothstep(.16, .24, k.x)) * step(.95, k.z), sc = smoothstep(.93, .97, vnx(vec2(p.x * 7., p.y * 90. + p.x * 20.), vec2(7., 90.))) * smoothstep(.55, .7, fbm(p * 3. + 5., 3., 3)); chip = max(chip, max(nick, sc * .7));
    col = vec3(.93) * (.86 + b * .16 + (g - .5) * .05); h = .4 + a * .4 + g * .1 - chip * 1.2; r = mix(.44 + b * .26, .95, chip);` },
  clay: { s: 1.1, d: 0.003, glsl: `
    // (fired earth: clouds from the kiln, salt that came through, scratches, black specks of lichen)
    float a = fbm(p * 5., 5., 5), b = fbm(p * 40., 40., 4), g = fbm(p * 170., 170., 2), sa = fbm(p * 9. + 4., 9., 5), li = fbm(p * 17. + 8., 17., 5); vec3 c = cells(p * 26., 26., 1.);
    col = mix(vec3(.52,.55,.58), vec3(1.05,1.02,.99), a * .7 + b * .35) * (.80 + g * .34); col = mix(col, vec3(1.12,1.5,1.62), smoothstep(.56,.78,sa) * .30); col = mix(col, vec3(.34,.42,.46), smoothstep(.56,.74,li) * .55); col *= 1. - (1. - smoothstep(.03,.12,c.x)) * step(.85, c.z) * .4;
    h = a * .3 + b * .4 + g * .3; r = .92;` },
  thatch: { s: 1.4, d: 0.012, big: true, glsl: `
    float lay = fract(p.y * 5. + (fbm(p * vec2(23., 2.), vec2(23., 2.), 3) - .5) * 1.9), pt = fbm(p * 5., 5., 4), dry = vnx(p * vec2(12., 4.), vec2(12., 4.)), top = 0.; vec3 c = vec3(.17, .13, .09);
    /* (dried palm leaves torn into straws: seven layers, each a little askew the other way and back again within a tile, broad strips below, thin straws on top; every one with its own ribs and its own age) */
    for (int i = 0; i < 7; i++) { float k = float(i), n = floor(74. + k * 38.), m = (mod(k, 2.) * 2. - 1.) * floor(2. + k * 1.6), x = p.x + sin((p.y + k * .37) * 6.2832) * m / n * .22 + (fbm(vec2(p.x * 7. + k * 3., p.y * 7. + k), 7., 3) - .5) * .014; float col0 = mod(floor(x * n), n); vec2 q = vec2(x * n, p.y * (3. + mod(k, 3.)) + h1(vec2(col0, k)) * 9.); float f = abs(fract(q.x) - .5) * 2., cut = floor(q.y), l = 3. + mod(k, 3.), a = h1(vec2(col0 + .5, mod(cut, l) + k * 7.)), b = h1(vec2(col0 + 3.1, mod(cut, l) + k * 5.)), w = .74 + .26 * h1(vec2(col0 + 1.7, k));
      float on = step(.40 + .03 * k, a) * (1. - smoothstep(w-.16,w,f+.5*smoothstep(-.12,0.,-fract(q.y)))), rib = vnx(vec2(q.x * 5., p.y * 3.), vec2(n * 5., 3.)); vec3 st = mix(vec3(.37,.295,.205), vec3(.60,.52,.405), b); st = mix(st, vec3(.47,.45,.42), step(.58, fract(b * 7.3)) * .8); st = mix(st, vec3(.70,.63,.52), step(.92, fract(b * 13.1)) * .6); st *= (.80 + .20 * (1. - f * f)) * (.90 + .16 * rib) * (.74 + .05 * k); c = mix(c, st, on); top = mix(top, (.2 + .11 * k) * (1. - f * f * .5), on); }
    col = c * (.80 + pt * .42); col = mix(col, col * vec3(.86,.9,.95), smoothstep(.45,.75,pt)); col *= .92 + .2 * (dry - .5); col *= mix(.86, 1.03, smoothstep(0., .5, lay)) * vec3(.99,.93,.85); h = top * .8 + lay * .25; r = .97;` },
  grass: { s: 2.2, d: 0.02, big: true, glsl: `
    // (a mown lawn from above: short blades that lie every way, three layers of them, each blade its own green, some dry; bent noise made curls like a fingerprint)
    float big = fbm(p * 3., 3., 5), mid = fbm(p * 18., 18., 4), top = 0., tone = .5, dry = 0.;
    for (int l = 0; l < 3; l++) { float n = l == 0 ? 46. : l == 1 ? 61. : 79., lift = .30 + .32 * float(l); vec2 q = p * n + float(l) * 7.3, i = floor(q), f = fract(q);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = mod(i + g, n) + float(l) * 91.; for (int b = 0; b < 2; b++) { vec2 r = h2(c + float(b) * 17.7), r2 = h2(c + 5.1 + float(b) * 31.3); float a = r2.x * 6.2832, len = .55 + .6 * r2.y, u; vec2 d = vec2(cos(a), sin(a)), e = f - g - r; u = dot(e, d) / len; float w=.085*(1.-.75*min(abs(u),1.)), off = abs(dot(e, vec2(-d.y, d.x)) + .10 * u * u), on = step(abs(u), 1.)*smoothstep(-w,-(w*.35),-off), hh = on * (lift + .22 * r.x + .14 * u); if (hh > top) { top = hh; tone = r.y; dry = step(.88, fract(r2.y * 13.7)); } } } }
    col = mix(vec3(.05,.062,.02), mix(vec3(.13,.185,.045), vec3(.235,.30,.085), tone), smoothstep(.05, .75, top)); col = mix(col, vec3(.36,.32,.15) * (.55 + .5 * top), dry * .7); col = mix(col, vec3(.36,.31,.15) * (.5 + top * .6), smoothstep(.5,.78,big * .7 + mid * .35) * .75); h = top * .82 + mid * .16; r = .95;` },
  soil: { s: 1.5, d: 0.009, glsl: `
    vec3 c = cells(p * 57., 57., 1.), k = cells(p * 157., 157., 1.); float a = fbm(p * 8., 8., 5); float st = smoothstep(.29, .68, c.y + .32 * a);
    col = mix(vec3(.213,.161,.117), mix(vec3(.22,.176,.136), vec3(.47,.389,.31), c.z), st * .81) * (.51 + a * .93) * (.7 + k.z * .62); h = st * .34 + a * .36 + k.y * .37; r = .95;` },
  trunk: { s: 1.0, d: 0.012, glsl: `
    float y = p.y * 11. + (fbm(p * vec2(6., 11.), vec2(6., 11.), 3) - .5) * .5; float k = fract(y); float ring = smoothstep(0., .12, k) * (1. - smoothstep(.8, 1., k) * .5); float f = vnx(p * vec2(70., 22.), vec2(70., 22.)), a = fbm(p * 5., 5., 5);
    col = mix(vec3(.17,.14,.11), vec3(.47,.42,.36), ring * .75 + f * .2) * (.75 + a * .5); h = ring * .7 + f * .3; r = .93;` },
  bark: { s: 1.2, d: 0.02, glsl: `
    vec2 q = p * vec2(9., 3.); q += (vec2(fbm(p * 8., 8., 3), fbm(p * 8. + 3., 8., 3)) - .5) * .8; vec3 c = cellsx(q * vec2(2., 1.), vec2(18., 3.), .9); float pl = smoothstep(.02, .3, c.y), f = fbm(p * 60., 60., 3);
    col = mix(vec3(.09,.07,.055), vec3(.36,.31,.26), pl * (.6 + c.z * .4)) * (.75 + f * .5); h = pl * .7 + f * .3; r = .94;` },
  // (barks of the trees in green/: a metre a tile; paler than they end up, each tree has its own tint)
  barkSmooth: { s: 1, d: 0.011, big: true, glsl: `
    // (grey-brown skin that has stretched: fine cracks upwards, short lying lines, blisters, dark runs of water, pale spots of lichen)
    float a = fbm(p * 4., 4., 5), b = fbm(p * vec2(20., 40.), 20., 4), g = fbm(p * 150., 150., 3); vec2 w = p + vec2(0., (fbm(p * 6., 6., 3) - .5) * .05); float row = w.y * 46., ln = vnx(vec2(w.x * 7., row), vec2(7., 46.)), len = smoothstep(.62, .8, ln) * smoothstep(.45, .7, vnx(vec2(p.x * 15., floor(row)), vec2(15., 46.)));
    float wr = abs(fbm(p * vec2(3., 9.) + a * .4, 3., 4) - .5), fold = 1. - smoothstep(.0, .02, wr); vec3 c = cells(p * 19., 19., 1.); float knob = (1. - smoothstep(.0, .12, c.x)) * step(.86, c.z);
    vec2 q = p + vec2((fbm(p * 7. + 2., 7., 3) - .5) * .07, 0.); float u1 = abs(vnx(vec2(q.x * 17., q.y * 2.), vec2(17., 2.)) * 2. - 1.), u2 = abs(vnx(vec2(q.x * 41. + 7., q.y * 5.), vec2(41., 5.)) * 2. - 1.), crack = (1. - smoothstep(.0, .13, u1)) * smoothstep(.35, .62, a) + (1. - smoothstep(.0, .16, u2)) * .5, run = smoothstep(.52, .8, vnx(vec2(p.x * 9., p.y * 1.), vec2(9., 1.))), pale = smoothstep(.62, .7, fbm(p * 7. + 11., 7., 4)); crack = min(crack, 1.);
    col = mix(vec3(.34,.3,.25), vec3(.68,.62,.54), a * .75 + b * .3) * (.74 + g * .52); col *= 1. - len * .3; col *= 1. - fold * .12; col *= 1. - crack * .5; col *= 1. - run * .3; col = mix(col, vec3(.62,.63,.55) * (.8 + g * .3), pale * .45); col = mix(col, vec3(.25,.2,.155), knob * .6); h = .5 + a * .22 + b * .2 + g * .12 - fold * .07 + knob * .25 - len * .12 - crack * .3; r = .9;` },
  barkRidged: { s: 1, d: 0.017, big: true, glsl: `
    // (as on the photograph of the square: small rough plates, longer than wide, that stand off in scales; furrows between them that open and close, no long smooth lines)
    float big = fbm(p * 4., 4., 4), g = fbm(p * 150., 150., 3), m = fbm(p * 38., 38., 4); vec2 q = p + vec2((fbm(p * 6., 6., 3) - .5) * .07 + (m - .5) * .034, (fbm(p * 9. + 5., 9., 3) - .5) * .09 + (g - .5) * .012);
    vec3 c = cellsx(q * vec2(21., 7.), vec2(21., 7.), 1.), c2 = cellsx(q * vec2(47., 19.) + .37, vec2(47., 19.), 1.); float way = vnx(vec2(p.x * 8. + 2., p.y * 3.), vec2(8., 3.));
    float gap = (1. - smoothstep(.0, .20 + .16 * m, c.y)) * (.45 + .55 * smoothstep(.2, .6, way + (m - .5) * .5)), gap2 = (1. - smoothstep(.0, .22, c2.y)) * (.35 + .65 * smoothstep(.4, .6, m)), fib = vnx(vec2(q.x * 120., q.y * 22.), vec2(120., 22.)), fib2 = vnx(vec2(q.x * 57. + 9., q.y * 13.), vec2(57., 13.)), fur = 1. - smoothstep(.0, .17, abs(vnx(vec2(q.x * 9., q.y * 2.), vec2(9., 2.)) * 2. - 1.) + (m - .5) * .12);
    float pl = c.z * .55 + c2.z * .45, scale = clamp(.62 + (pl - .5) * .5 + (m - .5) * .9 + (g - .5) * .5, 0., 1.), deep = clamp(gap * .85 + gap2 * .42 + fur * .55, 0., 1.);
    col = mix(vec3(.30,.255,.21), vec3(.60,.555,.49), scale) * (.72 + fib * .22 + fib2 * .12 + g * .28) * (.80 + big * .4); col = mix(col, col * vec3(1.14, .97, .80), smoothstep(.45, .9, fract(c.z * 7.)) * .42); col = mix(col, vec3(.125,.10,.08), deep * .8);
    h = .36 + scale * .30 + fib * .07 + fib2 * .06 + g * .10 - deep * .36; r = .95;` },
  barkPalm: { s: 1, d: 0.0085, big: true, glsl: `
    // (scars of old fronds, 5 to 14 cm apart, none quite round the trunk; dry cracks that run upwards)
    float tw = 6.28318, py = p.y * 11. + .30 * sin(tw * (p.y * 2. + .13)) + .10 * sin(tw * (p.y * 5. + .4)) + .025 * sin(tw * (p.y * 9. + .7)), wob = (vnx(vec2(p.x * 2., p.y * 9.), vec2(2., 9.)) - .5) * .45 + sin(tw * (p.x + p.y * 3.)) * .1, y = py + wob, id = floor(y), k = fract(y);
    float n = h1(vec2(mod(id, 11.), 3.)), n2 = h1(vec2(mod(id, 11.), 7.)), part = smoothstep(.31, .75, vnx(vec2(p.x * 4., mod(id, 11.) * 1.), vec2(4., 11.)) + n2 * .35), lip = smoothstep(0., .07, k) * (1. - smoothstep(.07, .16 + n * .16, k)) * part, gap = (1. - smoothstep(0., .02 + n2 * .03, min(k, 1. - k))) * part, f = vnx(vec2(p.x * 80., p.y * 20.), vec2(80., 20.)), f2 = vnx(vec2(p.x * 190., p.y * 30.), vec2(190., 30.)), a = fbm(p * 5., 5., 5);
    float cl = p.x * 26. + (vnx(vec2(p.x * 13., p.y * 6.), vec2(13., 6.)) - .5) * 2.4, cq = abs(fract(cl) - .5), crack = (1. - smoothstep(.01, .07, cq)) * smoothstep(.78, .92, vnx(vec2(floor(cl) + 40., p.y * 5. + h1(vec2(mod(floor(cl), 26.), 2.)) * 5.), vec2(26., 5.))) * (.4 + .6 * a) , g = fbm(p * 130., 130., 2), dirt = smoothstep(.45, .75, fbm(p * 9. + 5., 9., 5));
    /* (the scars are fine lines, some close together, some a hand apart, hardly a step in the colour: in even dark steps a trunk looked turned on a lathe) */ col = mix(vec3(.4,.365,.32), vec3(.69,.655,.6), k * .13 + .085 + a * .62) * (.53 + f * .39 + f2 * .28 + g * .26) * (.9 + n * .17); col = mix(col, vec3(.2,.165,.13), lip * .14 * (.3 + n) + gap * .26 * (.35 + n2)); col *= 1. - crack * .32; col = mix(col, vec3(.27,.255,.2), dirt * .66); h = .35 + k * .03 + f * .29 + f2 * .19 + lip * .20 * (.4 + n) - gap * .24 * (.4 + n2) - crack * .5; r = .93;` },
  stone: { s: 2.4, d: 0.006, big: true, glsl: `
    vec2 q = p * vec2(4., 8.); float row = floor(q.y); q.x += mod(row, 2.) * .5; vec2 id = vec2(mod(floor(q.x), 4.), mod(row, 8.)), f = fract(q); vec2 e = min(f, 1. - f) * vec2(.6, .3); float n = h1(id + 5.1);
    float a = fbm(p * 24. + n * 11., 24., 5), g = fbm(p * 140., 140., 3), in_ = smoothstep(.003, .007, min(e.x, e.y) + (a - .5) * .004); vec3 c = cells(p * 44., 44., 1.); float pore = (1. - smoothstep(.06,.18,c.x)) * step(.6,c.z);
    col = mix(vec3(.5,.44,.35), vec3(.72,.66,.55) * (.86 + n * .2) * (.84 + a * .24 + g * .1) * (1. - pore * .3), in_); h = in_ * .6 + a * .25 + g * .1 - pore * .4; r = .86;` },
  adoquin: { s: 2.4, d: 0.007, big: true, glsl: `
    // (pressed concrete, twenty years under wheels: coarse grain, edges gone round and broken, thin dark joints with sand in some)
    vec2 q = p * vec2(12., 24.); float row = floor(q.y); q.x += mod(row, 2.) * .5 + (h1(vec2(row, 5.)) - .5) * .08; vec2 id = vec2(mod(floor(q.x), 12.), mod(row, 24.)), f = fract(q); float n = h1(id + 3.3), n2 = h1(id + 8.6), wob = (fbm(p * 34., 34., 2) - .5) * .009 + (fbm(p * 150., 150., 2) - .5) * .007; vec2 e = min(f, 1. - f) * vec2(.2, .1); float edge = min(e.x, e.y) + wob - length(max(vec2(.014) - e, 0.)) * .4 + .0012 - n2 * .0012, in_ = smoothstep(.0002, .0045, edge), rim = smoothstep(.002, .017, edge);
    float g = fbm(p * 330., 330., 2), mid = fbm(p * 40. + n * 7., 40., 5), blot = fbm(p * 13. + n2 * 11., 13., 4), big = fbm(p * 3., 3., 4); vec3 c = cells(p * 230., 230., 1.), c2 = cells(p * 96., 96., 1.);
    vec3 b = mix(vec3(.395,.310,.265), vec3(.445,.378,.325), n); b = mix(b, vec3(.35,.315,.283), step(.70, n2) * .7); b = mix(b, vec3(.25,.226,.206), step(.95, fract(n2 * 7.7)) * .55); /* (beside the photographs: one kind of brick, hardly any that stand out) */ b *= .52 + mid * .5 + blot * .46;
    b *= .74 + g * .52; b = mix(b, vec3(.62,.565,.50), step(.86, c.z) * smoothstep(-.45,-.2,-c.x) * .45); b = mix(b, b * .42, step(c.z, .13) * smoothstep(-.45,-.2,-c.x) * .7 + step(.95, c2.z) * smoothstep(-(.08+.3*fract(c2.z*91.)),-.04,-(c2.x+(g-.5)*.2)) * .5);
    b *= mix(.77, 1.03, rim); b = mix(b, vec3(.25,.22,.19), smoothstep(.55,.82,big) * .3); vec3 jo = mix(vec3(.208,.177,.149), vec3(.362,.315,.274), smoothstep(.42, .69, fbm(p * 7. + 4., 7., 4))) * (.6 + g * .8);
    col = mix(jo, b, in_); h = in_ * .34 + rim * .30 + mid * .16 + (n - .5) * .12 + g * .18; r = mix(.98, .93 - rim * .05, in_);` },
  // the square: sawn limestone slabs, eight by ten in a picture (60 by 48 cm), laid in courses; grey and buff, worn round at their edges, chipped corners, dark earth in the joints, stains that go on from slab to slab
  plaza: { s: 4.8, d: 0.007, big: true, glsl: `
    vec2 q = p * vec2(8., 10.); float row = floor(q.y); q.x += mod(row, 2.) * .5 + (h1(vec2(row, 4.)) - .5) * .3; vec2 id = vec2(mod(floor(q.x), 8.), mod(row, 10.)), f = fract(q); float n = h1(id + 9.1), n2 = h1(id + 3.7); vec2 e = min(f, 1. - f) * vec2(.6, .48);
    float wob = (fbm(p * 60., 60., 4) - .5) * .009, chip = .03 + .035 * h1(id + floor(f * 2.) * 3.1), cor = max(0., chip - e.x - e.y + wob * 2.), /* (corners broken off slantwise, now and then) */ edge = min(e.x, e.y) + wob - cor * step(.72, h1(id + floor(f * 2.) * 7.3)) * .9, in_ = smoothstep(.0008, .005, edge), rim = smoothstep(.004, .05, edge);
    float a = fbm(p * 18. + n * 13., 18., 6), g = fbm(p * 200., 200., 2), v = vnx(vec2(p.x * 9. + n2 * 9., p.y * 40.), vec2(9., 40.)) * .6 + vnx(vec2(p.x * 21., p.y * 90.), vec2(21., 90.)) * .4, big = fbm(p * 3., 3., 6), mid = fbm(p * 8. + 3., 8., 5); vec3 c = cells(p * 96., 96., 1.), c2 = cells(p * 30., 30., 1.); float pore = (1. - smoothstep(.02, .06 + .2 * fract(c.z * 53.), c.x + (g - .5) * .14)) * step(.66, c.z), pit = (1. - smoothstep(.02, .05 + .16 * fract(c2.z * 91.), c2.x + (a - .5) * .16)) * step(.86, c2.z);
    vec3 b = mix(vec3(.55,.49,.42), vec3(.78,.71,.62), .12 + n * .28 + a * .55); b = mix(b, vec3(.72,.625,.51), step(.72, n2) * .45); b = mix(b, vec3(.60,.565,.525), step(n2, .2) * .5); b *= (.86 + g * .16 + v * .14) * (1. - pore * .28 - pit * .4) * mix(.90, 1.07, h1(id + 21.7)); b = mix(b, vec3(dot(b, vec3(.33))) * vec3(1.05, 1., .94), .3 * step(.45, h1(id + 5.3))); /* (some slabs grey, some darker: laid in different years) */
    b *= mix(.8, .97, rim); b = mix(b, vec3(.40,.36,.31), smoothstep(.48, .74, big) * .4 + smoothstep(.54, .76, mid) * .35); col = mix(vec3(.25,.215,.17) * (.72 + g * .5), b, in_); h = in_ * (.5 + rim * .2) + a * .16 + v * .06 + g * .08 + (n - .5) * .14 - pore * .22 - pit * .35; r = mix(.96, .76 + a * .14, in_);` },
  sand: { s: 3.2, d: 0.024, big: true, glsl: `
    // (dry coral sand as people leave it: old footprints run together, crusts, crumbs, bits of shell and weed)
    float big = fbm(p * 4., 4., 5), mid = fbm(p * 18. + big, 18., 5), g = fbm(p * 330., 330., 2), lump = fbm(p * 46., 46., 4); vec3 c = cells(p * 9. + (mid - .5) * .5, 9., 1.), c2 = cells(p * 15. + .4, 15., 1.), gr = cells(p * 260., 260., 1.); float foot = (1. - smoothstep(.08, .38, c.x + (lump - .5) * .22)) * step(.35, c.z), foot2 = (1. - smoothstep(.10, .36, c2.x + (lump - .5) * .2)) * step(.6, c2.z), rim = smoothstep(.30, .40, c.x) * (1. - smoothstep(.40, .56, c.x)) * step(.35, c.z);
    vec3 k = cells(p * 60., 60., 1.); float shell = (1. - smoothstep(.05,.12,k.x)) * step(.965, k.z), weed = (1. - smoothstep(.10,.2,k.x + (g - .5) * .3)) * step(k.z, .03);
    col = mix(vec3(.55,.462,.345), vec3(.745,.665,.54), big * .42 + mid * .3 + lump * .22) * (.80 + g * .36); col = mix(col, col * vec3(.60,.52,.42), step(gr.z, .12)*smoothstep(-.45,-.15,-gr.x) * .8); col = mix(col, vec3(.90,.86,.80), step(.93, gr.z)*smoothstep(-.45,-.15,-gr.x) * .6 + shell * .8); col = mix(col, vec3(.16,.11,.06), weed * .7); col *= 1. - (foot + foot2 * .6) * .06;
    h = mid * .34 + lump * .26 + big * .2 - foot * .19 - foot2 * .12 + rim * .10 + g * .12; r = .97;` },
  brick: { s: 1.92, d: 0.006, big: true, glsl: `
    vec2 q = p * vec2(8., 24.); float row = floor(q.y); q.x += mod(row, 2.) * .5; vec2 id = vec2(mod(floor(q.x), 8.), mod(row, 24.)), f = fract(q), e = min(f, 1. - f) * vec2(.24, .08); float n = h1(id + 2.2), in_ = smoothstep(.0035, .007, min(e.x, e.y) + (fbm(p * 60., 60., 3) - .5) * .005), a = fbm(p * 30. + n * 9., 30., 4), g = fbm(p * 170., 170., 2);
    vec3 b = mix(vec3(.36,.115,.065), vec3(.55,.22,.13), n) * (.75 + a * .4 + g * .1); b = mix(b, vec3(.2,.08,.06), step(.88, fract(n * 5.1)) * .6); col = mix(vec3(.52,.48,.42) * (.8 + g * .3), b, in_); h = in_ * .7 + a * .2 + g * .1; r = .9;` },
  meterFace: { s: 1, d: 0.0004, glsl: `
    // On the left the old round meter, on the right a small green display and the maker's strip.
    if (p.x < .65) {
      vec2 q = (p - vec2(.32, .5)) / .30;
      float d = length(q), ring = smoothstep(.91, .94, d), ink = 0.;
      vec2 a = vec2(fract(q.x / .36) - .5, (q.y - .19) / .36);
      if (abs(q.x) < .72) {
        float s = atan(a.y, a.x) / 6.283185 + .5, l = length(a);
        ink = max(ink, step(.33, l) * step(l, .43) * step(.54, fract(s * 10.)));
        ink = max(ink, step(l, .28) * step(abs(fract(s + floor(q.x / .36) * .27) - .5) * l, .013));
      }
      if (abs(q.x) < .47 && abs(q.y + .31) < .105) ink = .34 + .66 * step(.28, fract(q.x * 6.));
      if (abs(q.x) < .56 && abs(q.y + .56) < .031) ink = .84;
      col = mix(vec3(.81,.8,.71), vec3(.12,.115,.10), max(ink, ring));
      col += vec3(.09,.11,.14) * smoothstep(.4, .95, q.y); h = .46; r = .42;
    } else {
      vec2 q = p - vec2(.82, .58);
      col = vec3(.43,.5,.38);
      if (abs(q.x) < .122 && abs(q.y) < .041) {
        // Seven little bars in each digit.
        vec2 f = vec2(fract(q.x * 24.) - .5, q.y * 11.);
        int i = int(floor(q.x * 24.)) + 3;
        int bars = i == 0 ? 63 : i == 1 ? 91 : i == 2 ? 7 : i == 3 ? 102 : i == 4 ? 109 : 79;
        int bar = abs(f.x) < .24 ? (f.y > .2 ? 1 : f.y < -.2 ? 8 : 64) : (f.x > 0. ? (f.y > 0. ? 2 : 4) : (f.y > 0. ? 32 : 16));
        if (abs(f.x) < .37 && (abs(f.x) >= .24 || abs(f.y) < .054 || abs(f.y) > .33)) col *= (bars & bar) != 0 ? .19 : .85;
      }
      if (p.y < .35) col = vec3(.87,.86,.78) * (abs(p.y - .23) < .025 && abs(q.x) < .117 ? .21 + .6 * h1(vec2(floor(p.x * 140.), 0.)) : 1.);
      h = .46; r = .61;
    }` },
  deck: { s: 1.68, d: 0.006, big: true, glsl: `
    // Split grain along each board. A knot bends the fibres on both sides.
    float y = p.y * 12., id = floor(y), f = fract(y), n = h1(vec2(mod(id, 12.), 4.));
    vec2 u = p + vec2(n, 0.), v = u * vec2(2., 12.);
    float w = fbm(v, vec2(2., 12.), 4), t = fbm(u * vec2(3., 12.), vec2(3., 12.), 4);
    vec2 k = vec2((fract(u.x + n) - .5) * 9., f - .36 - n * .26);
    float knot=smoothstep(-.32,-.03,-length(k)) * step(.74, n);
    float g = vnx(vec2(u.x * 6. + w, p.y * 156. + w * 9. + k.y * knot * 18.), vec2(6., 156.));
    float hair = vnx(vec2(u.x * 19., p.y * 363. + w * 11.), vec2(19., 363.));
    float e = min(f, 1. - f) * .14, in_ = smoothstep(.001, .006, e + (hair - .5) * .003);
    float split = smoothstep(.78, .95, g) * smoothstep(.44, .7, t);
    col = mix(vec3(.32,.23,.157), vec3(.72,.60,.44), w * .32 + g * .23 + t * .45);
    col *= (.74 + n * .34) * (.8 + .4 * hair) * (in_ * .84 + .16) * (1. - .60 * split - .42 * knot);
    h = in_ * .51 + g * .16 + hair * .14 - split * .42 - knot * .09; r = .84;` },
  tejas: { s: 2.52, d: 0.05, big: true, glsl: `
    // (barrel tiles from many firings, no two alike; black lichen where the rain runs, grey crusts, a few bleached ones, slipped rows)
    vec2 q = p * vec2(12., 7.); float cx = floor(q.x), n0 = h1(vec2(mod(cx, 12.), 2.)); q.y += (n0 - .5) * .22; vec2 id = vec2(mod(cx, 12.), mod(floor(q.y), 7.)), f = fract(q); float n = h1(id + 6.1), n2 = h1(id + 2.6), sk = (n2 - .5) * .10 * (f.y - .5), x = (f.x + sk) * 2. - 1., cover = sqrt(max(0., 1. - x * x / .56)), chan = step(.748, abs(x)), up = 1. - f.y;
    float a = fbm(p * 18. + n * 9., 18., 5), g = fbm(p * 170., 170., 2), mo = fbm(p * 4., 4., 5), li = fbm(p * 34., 34., 4); vec3 c = cells(p * 60., 60., 1.);
    vec3 b = mix(vec3(.50,.56,.62), vec3(.98,1.0,1.03), n * .62 + a * .42) * (.80 + g * .32); b = mix(b, vec3(.40,.52,.60), step(.86, n2) * .55); b = mix(b, vec3(1.02,1.42,1.55), step(n2, .10) * .5);
    b = mix(b, vec3(.23,.32,.38), smoothstep(.44, .72, mo * .62 + li * .42 + up * .06) * .72); b = mix(b, vec3(.72,1.15,1.35), smoothstep(.58, .74, li) * smoothstep(.45,.65, fbm(p * 7. + 3., 7., 4)) * .55); b = mix(b, vec3(.80,1.35,1.45), step(.9, c.z)*smoothstep(-.42,-.2,-c.x) * .5);
    float lip = smoothstep(0., .05, f.y + (a - .5) * .03); col = b * mix(1., .26, chan) * mix(.36, 1., lip) * (.8 + .2 * cover); h = mix(cover * .72, .02, chan) + up * .2 + a * .07 + g * .03; r = .93;` },
  // ---- indoors. (`pasta*` and `talavera*` hold masks, not colours: red, green and blue say where a room's own three colours
  // go, black its ground: materials.ts `palette`)
  plaster: { s: 2.4, d: 0.0016, glsl: `
    float a = fbm(p * 5., 5., 5), b = fbm(p * 70., 70., 3), g = fbm(p * 240., 240., 2), t = fbm(p * 9. + 5., 9., 4);
    col = vec3(.93) * (.95 + a * .06 + b * .03 + (g - .5) * .02); float crack = (1. - smoothstep(0., .0022, abs(fbm(p * 2. + fbm(p * 9., 9., 3) * .3 + 1., 4., 4) - .52))) * smoothstep(.62, .74, fbm(p * 2. + 9., 2., 2)); col *= 1. - crack * .22; h = a * .45 + t * .2 + b * .25 + g * .1 - crack * .3; r = .86 + b * .08;` },
  barro: { s: 2.4, d: 0.0055, big: true, glsl: `
    vec2 q = p * 8., id = mod(floor(q), 8.), f = fract(q); float n = h1(id + 2.3), n2 = h1(id + 8.9); vec2 e = min(f, 1. - f) * .3; float wob = (fbm(p * 34., 34., 3) - .5) * .006, edge = min(e.x, e.y) + wob, in_ = smoothstep(.0045, .0105, edge), a = fbm(p * 14. + n * 9., 14., 5), g = fbm(p * 190., 190., 2), sp = fbm(p * 60. + 3., 60., 3), big = fbm(p * 2., 2., 4); vec3 c = cells(p * 46., 46., 1.); float pit = (1. - smoothstep(.04, .12, c.x)) * step(.88, c.z);
    vec3 b = mix(vec3(.46,.19,.105), vec3(.66,.33,.19), n * .55 + a * .5); b = mix(b, vec3(.72,.44,.27), smoothstep(.6, .85, a) * .5 * n2); b = mix(b, vec3(.33,.13,.08), smoothstep(.55, .8, sp) * .28 + pit * .5) * (.93 + g * .12); b *= .9 + big * .2; col = mix(vec3(.47,.4,.32) * (.72 + g * .3 + a * .2), b, in_);
    h = in_ * (.62 + smoothstep(.01, .05, edge) * .22 + (n - .5) * .1) + a * .1 + g * .03 - pit * .25; r = mix(.9, .36 + a * .16 + pit * .3 + (n2 - .5) * .08, in_);` },
  pasta: { s: 1.6, d: 0.0011, big: true, glsl: `
    vec2 q = p * 8., id = mod(floor(q), 8.), f = fract(q), c = f - .5; float n = h1(id + 1.9), wob = (fbm(p * 90., 90., 2) - .5) * .014; vec2 ac = abs(c); float sq = max(ac.x, ac.y) + wob, di = (ac.x + ac.y) * .7071 + wob, star = min(sq, di), ring = length(c) + wob, w = .011; vec2 k = .5 - ac; float co = length(k) + wob;
    float A = 1. - smoothstep(.255 - w, .255 + w, star), B = 1. - smoothstep(.115 - w, .115 + w, ring), C = 1. - smoothstep(.205 - w, .205 + w, co), D = (1. - smoothstep(.012, .012 + w, abs(star - .305))) * step(.2, co), E = 1. - smoothstep(.095 - w, .095 + w, co), F = (1. - smoothstep(.008, .008 + w, abs(ring - .165))) * A;
    vec3 m = vec3(0.); m.r = A; m.g = 0.; m = mix(m, vec3(0.), F); m = mix(m, vec3(0.,1.,0.), B); m = mix(m, vec3(0.,0.,1.), C); m = mix(m, vec3(0.,1.,0.), E); m = mix(m, vec3(1.,0.,0.), D); float wear = smoothstep(.5, .9, fbm(p * 5., 5., 5)) * .3 + (fbm(p * 170., 170., 2) - .5) * .12; m *= 1. - wear * .5;
    vec2 e = min(f, 1. - f) * .2; float in_ = smoothstep(.0006, .0018, min(e.x, e.y)); col = m * (.9 + n * .1); h = in_ * .8 + fbm(p * 40., 40., 3) * .2; r = mix(.8, .33 + wear * .6 + n * .05, in_);` },
  ajedrez: { s: 1.6, d: 0.0012, big: true, glsl: `
    // (cement tiles 20 by 20, one dark, one pale: the pale ground is black here)
    vec2 q = p * 8., id = mod(floor(q), 8.), f = fract(q); float n = h1(id + 3.7), odd = mod(id.x + id.y, 2.), a = fbm(p * 12. + n * 9., 12., 5), cl = fbm(p * 5. + n * 3., 5., 4), g = fbm(p * 180., 180., 2), wear = smoothstep(.55, .9, fbm(p * 7. + 2., 7., 5)) * .35; vec2 e = min(f, 1. - f) * .2; float in_ = smoothstep(.0006, .002, min(e.x, e.y) + (fbm(p * 60., 60., 2) - .5) * .0012);
    col = vec3(odd * (1. - wear * .5) * (.86 + cl * .2), 0., 0.) * (.92 + g * .1); h = in_ * .8 + a * .15; r = mix(.9, .36 + a * .16 + wear * .4, in_);` },
  pastaflor: { s: 1.6, d: 0.0011, big: true, glsl: `
    vec2 q = p * 8., id = mod(floor(q), 8.), f = fract(q), c = f - .5; float n = h1(id + 4.4), wob = (fbm(p * 90., 90., 2) - .5) * .014, a = atan(c.y, c.x), l = length(c) + wob, w = .011; float pe = .16 + .115 * abs(cos(a * 2.)), pet = 1. - smoothstep(pe - w, pe + w, l), rib = pet * (1. - smoothstep(.006, .006 + w, abs(l - pe * .72))), mid = 1. - smoothstep(.06 - w, .06 + w, l); vec2 k = .5 - abs(c); float cl = length(k) + wob, ca = atan(k.y, k.x), cp = .2 + .055 * cos(ca * 8.), cor = 1. - smoothstep(cp - w, cp + w, cl), ce = 1. - smoothstep(.08 - w, .08 + w, cl), line = 1. - smoothstep(.007, .007 + w, abs(cl - .30));
    vec3 m = vec3(pet, 0., 0.); m = mix(m, vec3(0.), rib); m = mix(m, vec3(0.,1.,0.), mid); m = mix(m, vec3(0.,0.,1.), cor); m = mix(m, vec3(0.,1.,0.), ce); m = mix(m, vec3(0.,0.,1.), line * (1. - pet)); float wear = smoothstep(.5, .9, fbm(p * 5. + 3., 5., 5)) * .3 + (fbm(p * 170., 170., 2) - .5) * .12; m *= 1. - wear * .5;
    vec2 e = min(f, 1. - f) * .2; float in_ = smoothstep(.0006, .0018, min(e.x, e.y)); col = m * (.9 + n * .1); h = in_ * .8 + fbm(p * 40., 40., 3) * .2; r = mix(.8, .33 + wear * .6 + n * .05, in_);` },
  granito: { s: 2.4, d: 0.0008, big: true, glsl: `
    vec2 q = p * 4., f = fract(q); vec2 e = min(f, 1. - f) * .6; float jo = 1. - smoothstep(.0012, .0028, min(e.x, e.y)); vec3 a = cells(p * 62., 62., 1.), b = cells(p * 150. + .37, 150., 1.), c = cells(p * 26. + .7, 26., 1.); float n = fbm(p * 9., 9., 4);
    col = mix(vec3(.70,.655,.575), vec3(.76,.72,.65), n); vec3 ch = a.z < .3 ? vec3(.47,.36,.27) : a.z < .52 ? vec3(.30,.285,.27) : a.z < .75 ? vec3(.84,.81,.75) : vec3(.60,.43,.31); col = mix(col, ch, step(.38, fract(a.z * 7.3)) * smoothstep(.02, .09, a.y)*smoothstep(-.55,-.36,-a.x)); ch = b.z < .4 ? vec3(.38,.33,.29) : b.z < .7 ? vec3(.86,.84,.79) : vec3(.56,.44,.34); col = mix(col, ch, step(.5, fract(b.z * 5.1)) * smoothstep(.04, .14, b.y) * .8); col = mix(col, vec3(.80,.77,.70), step(.72, c.z) * smoothstep(.03, .09, c.y) * smoothstep(-.5,-.4,-c.x));
    col = mix(col, vec3(.35,.28,.19), jo * .8); h = 1. - jo * .8; r = .2 + n * .08 + jo * .3;` },
  ceramic: { s: 2.4, d: 0.0016, big: true, glsl: `
    vec2 q = p * 6., id = mod(floor(q), 6.), f = fract(q); float n = h1(id + 6.2); vec2 e = min(f, 1. - f) * .4; float in_ = smoothstep(.0014, .0036, min(e.x, e.y)), a = fbm(p * 7. + n * 11., 7., 5), v = fbm(p * vec2(12., 40.) + n * 5., vec2(12., 40.), 4), g = fbm(p * 200., 200., 2);
    col = vec3(.9) * (.93 + a * .09 + (v - .5) * .05 + (n - .5) * .035); col = mix(vec3(.5,.47,.42) * (.85 + g * .25), col, in_); h = in_ * .85 + a * .1; r = mix(.82, .16 + a * .07, in_);` },
  azulejo: { s: 1.2, d: 0.0022, glsl: `
    vec2 q = p * 8., id = mod(floor(q), 8.), f = fract(q); float n = h1(id + 3.1); vec2 e = min(f, 1. - f) * .15; float d = min(e.x, e.y), in_ = smoothstep(.0012, .0030, d), a = fbm(p * 10. + n * 7., 10., 4), g = fbm(p * 160., 160., 2); float cr = (1. - smoothstep(0., .02, abs(cells(p * 70., 70., 1.).y - .02))) * .05;
    col = vec3(.93) * (.95 + (n - .5) * .07 + a * .05 - cr); col = mix(vec3(.62,.59,.53) * (.8 + g * .3), col, in_); h = in_ * (.6 + smoothstep(.002, .02, d) * .25) + a * .12 + (n - .5) * .06; r = mix(.85, .1 + a * .05, in_);` },
  talavera: { s: 0.8, d: 0.0018, big: true, glsl: `
    vec2 q = p * 4., id = mod(floor(q), 4.), f = fract(q), c = f - .5; float n = h1(id + 5.7), wob = (fbm(p * 60., 60., 3) - .5) * .022, odd = mod(id.x + id.y, 2.), a = atan(c.y, c.x), l = length(c) + wob, w = .014; vec2 k = .5 - abs(c); float cl = length(k) + wob, ca = atan(k.y, k.x); vec3 m = vec3(0.);
    if (odd < .5) { float pe = .12 + .2 * pow(abs(cos(a * 4.)), .7); m = mix(m, vec3(1.,0.,0.), 1. - smoothstep(pe - w, pe + w, l)); m = mix(m, vec3(0.), (1. - smoothstep(.006, .006 + w, abs(l - pe * .74))) * step(.1, l)); m = mix(m, vec3(0.,1.,0.), 1. - smoothstep(.085 - w, .085 + w, l)); m = mix(m, vec3(1.,0.,0.), 1. - smoothstep(.03 - w, .03 + w, l)); m = mix(m, vec3(1.,0.,0.), (1. - smoothstep(.009, .009 + w, abs(l - .40 - .02 * cos(a * 16.)))) * .95); }
    else { float t = abs(cos(a * 2.)), le = .09 + .31 * pow(t, 2.2); m = mix(m, vec3(1.,0.,0.), 1. - smoothstep(le - w, le + w, l)); float di = abs(abs(c.x) - abs(c.y)) * .7; vec2 ax = abs(c); m = mix(m, vec3(0.), (1. - smoothstep(.004, .004 + w, min(ax.x, ax.y))) * step(.1, l) * step(l, le * .93)); m = mix(m, vec3(0.,1.,0.), 1. - smoothstep(.06 - w, .06 + w, l)); m = mix(m, vec3(0.,0.,1.), (1. - smoothstep(.024, .024 + w, di)) * step(.17, l) * step(l, .34)); }
    float cp = .15 + .02 * cos(ca * 12.); m = mix(m, vec3(1.,0.,0.), (1. - smoothstep(cp - w, cp + w, cl)) * smoothstep(.09 - w, .09 + w, cl)); m = mix(m, vec3(0.,1.,0.), 1. - smoothstep(.055 - w, .055 + w, cl)); float br = fbm(p * 110. + n * 5., 110., 3); m *= .8 + .4 * br;
    vec2 e = min(f, 1. - f) * .2; float dd = min(e.x, e.y), in_ = smoothstep(.0012, .0034, dd); col = m * in_; h = in_ * (.62 + smoothstep(.002, .02, dd) * .2) + dot(m, vec3(.08)) + fbm(p * 14. + n * 9., 14., 3) * .1; r = mix(.86, .09 + br * .05, in_);` },
  // (a knot is an eye with a dark rim, and the grain runs round it)
  planks: { s: 2.4, d: 0.0018, big: true, glsl: `
    float y = p.y * 18., row = floor(y), f = fract(y); float n0 = h1(vec2(mod(row, 18.), 3.)); float X = p.x * 2. + n0 * 5.; float bx = floor(X), fx = fract(X); vec2 id = vec2(mod(bx, 2.) + mod(row, 18.) * 3., n0); float n = h1(id + 1.3); float e = min(min(f, 1. - f) * .133, min(fx, 1. - fx) * 1.2), in_ = smoothstep(.0008, .0022, e); vec2 u = vec2(p.x + n * 3., p.y + n); vec2 kn = vec2((fx - .3 - .4 * n) * 1.2 * .5, (f - .32 - .36 * fract(n * 17.)) * .133); float kd = length(kn), has = step(.8, n), knot = has * smoothstep(-.0125,-.0085,-(kd+.002*vnx(p*260.,vec2(260.)))), dk=(kd-.0112)*420., eye=has*exp(-dk*dk); float w = fbm(u * vec2(2., 18.), vec2(2., 18.), 3) + has * exp(-kd * kd * 1300.) * .55, gr = vnx(vec2(u.x * 6. + w * .7, p.y * 210. + w * 16.), vec2(6., 210.)), po = vnx(vec2(u.x * 60., p.y * 640.), vec2(60., 640.)), t = fbm(u * vec2(4., 18.), vec2(4., 18.), 4);
    col = mix(vec3(.60,.56,.52), vec3(1.0,.95,.88), gr * .45 + t * .5) * (.72 + n * .42) * (.9 + po * .14); col = mix(col, col * vec3(.62,.44,.32) * (.86 + .22 * sin(kd * 2600.)), knot * .85); col *= 1. - eye * .42; col *= in_ * .85 + .15; h = in_ * .8 + gr * .12 + po * .08; r = mix(.9, .34 + gr * .1 + t * .1, in_);` },
  grain: { s: 1.6, d: 0.0009, big: true, glsl: `
    float w = fbm(p * vec2(2., 9.), vec2(2., 9.), 4), gr = vnx(vec2(p.x * 5. + w * .8, p.y * 130. + w * 14.), vec2(5., 130.)), g2 = vnx(vec2(p.x * 9. + 4., p.y * 300. + w * 9.), vec2(9., 300.)), po = vnx(vec2(p.x * 46., p.y * 560.), vec2(46., 560.)), t = fbm(p * vec2(3., 12.), vec2(3., 12.), 4), ri = abs(fract(p.y * 7. + w * 1.7 + t * .5) - .5) * 2.;
    col = mix(vec3(.62,.58,.54), vec3(1.0,.95,.88), gr * .35 + t * .35 + ri * .3) * (.86 + g2 * .16) * (.9 + po * .14); h = .5 + gr * .25 + po * .2; r = .36 + gr * .1 + t * .1;` },
  marble: { s: 2.2, d: 0.0003, big: true, glsl: `
    float w = fbm(p * 3., 3., 6), v = abs(fbm(p * 4. + w * 1.6, 4., 6) - .5), v2 = abs(fbm(p * 9. + w * 1.1 + 3., 9., 5) - .5), c0 = fbm(p * 2. + 7., 2., 5); col = mix(vec3(.80,.785,.755), vec3(.93,.92,.90), c0 * 1.2); col = mix(col, vec3(.42,.405,.39), smoothstep(-.028,0.,-v) * .65); col = mix(col, vec3(.56,.52,.47), smoothstep(-.02,0.,-v2) * .32); h = .5; r = .12 + c0 * .05;` },
  weave: { s: 0.4, d: 0.0011, glsl: `
    vec2 q = p * 96., id = floor(q), f = fract(q) - .5; float over = mod(id.x + id.y, 2.), l = over > .5 ? cos(f.y * 3.1416) * (1. - 1.4 * f.x * f.x) : cos(f.x * 3.1416) * (1. - 1.4 * f.y * f.y), n = h1(vec2(over > .5 ? mod(id.x, 96.) : mod(id.y, 96.), over)), fz = fbm(p * 300., 300., 2), big = fbm(p * 5., 5., 4); col = vec3(.95) * (.55 + l * .45) * (.85 + n * .2) * (.88 + fz * .24) * (.92 + big * .14); h = l * .85 + fz * .15; r = .95;` },
  leather: { s: 0.7, d: 0.0011, glsl: `
    vec3 a = cells(p * 70., 70., 1.), b = cells(p * 190., 190., 1.); float w = fbm(p * 4., 4., 5), cre = smoothstep(.0, .07, abs(fbm(p * 8. + w * 1.5, 8., 4) - .5)); float li = smoothstep(.0, .22, a.y); col = vec3(.95) * (.72 + li * .26) * (.86 + w * .2) * (.92 + cre * .08); col = mix(col, col * 1.18, smoothstep(.6, .85, w) * .5); h = li * .6 + smoothstep(0., .3, b.y) * .15 + cre * .25; r = .5 + (1. - li) * .25 - smoothstep(.6, .85, w) * .1;` },
  tule: { s: 0.5, d: 0.004, glsl: `
    vec2 q = p * vec2(1., 26.); float row = floor(q.y), f = fract(q.y) - .5, n = h1(vec2(mod(row, 26.), 2.)); float tw = vnx(vec2(p.x * 40. + f * 7. + n * 9., row * 1.7), vec2(40., 44.2)), fi = vnx(vec2(p.x * 26. + f * 4., p.y * 520.), vec2(26., 520.)), rd = sqrt(max(0., 1. - f * f * 3.9)); col = mix(vec3(.46,.33,.17), vec3(.83,.68,.42), tw * .55 + n * .25 + fi * .25) * (.34 + rd * .7); h = rd * .75 + tw * .2 + fi * .08; r = .82;` },
  petate: { s: 0.48, d: 0.0016, glsl: `
    vec2 q = vec2(p.x + p.y, p.x - p.y) * 16., id = floor(q), f = fract(q) - .5; float t = mod(id.x + id.y * 1., 4.), over = step(t, 1.5); vec2 g = over > .5 ? f.yx : f; float n = h1(mod(over > .5 ? vec2(id.x, 1.) : vec2(id.y, 2.), 16.) + over), fi = vnx(vec2(g.y * 2., g.x * 14. + n * 8.) + 20., vec2(400.)), ed=smoothstep(-.5,-.4,-abs(g.x)); col = mix(vec3(.60,.47,.27), vec3(.86,.74,.50), n * .5 + fi * .4) * (.5 + ed * .5) * (1. - .16 * abs(g.y) * 2.); h = ed * .7 + (1. - abs(g.y) * 1.6) * .3; r = .78;` },
  wool: { s: 0.6, d: 0.004, glsl: `
    vec2 q = p * vec2(110., 60.); float ro = floor(q.y); vec2 f = vec2(fract(q.x + mod(ro, 2.) * .5), fract(q.y)) - .5; vec2 id = vec2(mod(floor(q.x + mod(ro, 2.) * .5), 110.), mod(ro, 60.)); float n = h1(id), l = 1. - smoothstep(.1, .62, length(f * vec2(1.15, .95))), fz = fbm(p * 260., 260., 3), big = fbm(p * 6., 6., 4); col = vec3(.95) * (.42 + l * .6) * (.86 + n * .18) * (.82 + fz * .32) * (.9 + big * .16); h = l * .7 + fz * .4; r = .98;` },
  acoustic: { s: 1.2, d: 0.004, glsl: `
    vec2 q = p * 2., f = fract(q), e = min(f, 1. - f) * .6; float j = smoothstep(.006, .012, min(e.x, e.y)); vec3 c = cells(p * 90., 90., 1.), k = cells(p * 34., 34., 1.); float pit = (1. - smoothstep(.1, .28, c.x)) * step(.4, c.z), wm = (1. - smoothstep(.02, .10, k.y)) * step(.6, k.z); col = vec3(.9) * (1. - pit * .35 - wm * .12) * (.95 + fbm(p * 8., 8., 3) * .06); col = mix(vec3(.86), col, j); col *= 1. - .5 * smoothstep(.005, .010, min(e.x, e.y)) * smoothstep(-.024,-.011,-min(e.x,e.y)); /* (the shade beside each rail) */ h = mix(1., .55 - pit * .4 - wm * .2, j); r = .95;` },
  speckle: { s: 1.0, d: 0.0009, glsl: `
    vec3 a = cells(p * 80., 80., 1.), b = cells(p * 170., 170., 1.); col = vec3(.075,.078,.085); col = mix(col, a.z < .5 ? vec3(.24,.34,.40) : vec3(.42,.44,.45), step(.78, fract(a.z * 3.7))*smoothstep(-.36,-.2,-a.x)); col = mix(col, vec3(.30,.32,.34), step(.86, fract(b.z * 4.1)) * smoothstep(-.34,-.2,-b.x)); col *= .85 + fbm(p * 60., 60., 3) * .3; h = fbm(p * 120., 120., 3); r = .82;` },
  zellige: { s: 1.2, d: 0.0024, big: true, glsl: `
    // (glazed tiles 5 by 15 cm, upright, one over the other, each dipped by hand: no two the same shade)
    vec2 q = p * vec2(24., 8.), id = mod(floor(q), vec2(24., 8.)), f = fract(q); float n = h1(id + 1.7), n2 = h1(id + 6.3), wob = (fbm(p * 60., 60., 3) - .5) * .0024; vec2 e = min(f, 1. - f) * vec2(.05, .15); float ed = min(e.x, e.y) + wob, in_ = smoothstep(.0012, .003, ed), pool = fbm(p * vec2(22., 22.) + n * 7., 22., 4), sp = fbm(p * 150., 150., 2);
    vec3 b = vec3(.93) * (.62 + n * .34 + (pool - .5) * .3); b *= mix(vec3(1.05,.97,.9), vec3(.95,1.02,1.05), n2); b = mix(b, vec3(1.), smoothstep(-.012,-.0035,-ed)*.16) * (.97 + sp * .06); col = mix(vec3(.60,.56,.5), b, in_); h = in_ * (.55 + smoothstep(.003, .012, ed) * .2 + (n2 - .5) * .22) + pool * .16; r = mix(.92, .13 + pool * .1, in_);` },
  brushed: { s: 0.8, d: 0.0003, glsl: `float a = vnx(vec2(p.x * 3., p.y * 420.), vec2(3., 420.)), b = vnx(vec2(p.x * 9. + 3., p.y * 900.), vec2(9., 900.)), g = fbm(p * 5., 5., 4); col = vec3(.80,.80,.79) * (.86 + a * .14 + b * .08) * (.94 + g * .1); h = a * .6 + b * .4; r = .3 + a * .16 + g * .12;` },
  // (floors and walls of the second round)
  losa: { s: 3.6, d: 0.0035, big: true, glsl: `
    vec2 q = p * vec2(4., 6.); float row = floor(q.y); q.x += mod(row, 2.) * .5; vec2 id = vec2(mod(floor(q.x), 4.), mod(row, 6.)), f = fract(q); float n = h1(id + 4.7), wob = (fbm(p * 40., 40., 3) - .5) * .003; vec2 e = min(f, 1. - f) * vec2(.9, .6); float ed = min(e.x, e.y) + wob, in_ = smoothstep(.002, .0045, ed), v = fbm(p * vec2(6., 14.) + n * 9., vec2(6., 14.), 5), a = fbm(p * 20. + n * 5., 20., 5), g = fbm(p * 200., 200., 2); vec3 c = cells(p * 90., 90., 1.), c2 = cells(p * 30., 30., 1.); float pore = (1. - smoothstep(.05, .16, c.x)) * step(.74, c.z), shell = (1. - smoothstep(.10, .2, abs(c2.x - .22))) * step(.9, c2.z);
    vec3 b = mix(vec3(.60,.53,.42), vec3(.78,.72,.61), v * .7 + n * .35) * (.86 + a * .2 + g * .08); b = mix(b, vec3(.84,.8,.72), shell * .4); b *= 1. - pore * .35; col = mix(vec3(.45,.40,.32) * (.8 + g * .3), b, in_); h = in_ * (.6 + smoothstep(.0045, .02, ed) * .15 + (n - .5) * .08) + a * .14 + g * .05 - pore * .3; r = mix(.95, .5 + a * .22 + pore * .3, in_);` },
  porcelana: { s: 2.4, d: 0.0007, big: true, glsl: `
    vec2 q = p * 4., id = mod(floor(q), 4.), f = fract(q); float n = h1(id + 3.2); vec2 e = min(f, 1. - f) * .6; float in_ = smoothstep(.0008, .002, min(e.x, e.y)), a = fbm(p * 6. + n * 13., 6., 5), v = fbm(p * vec2(9., 5.) + n * 7., vec2(9., 5.), 5), g = fbm(p * 210., 210., 2);
    col = vec3(.90,.895,.88) * (.93 + a * .07 + (v - .5) * .05 + (g - .5) * .03); col = mix(vec3(.55,.54,.51), col, in_); h = in_ * .85 + a * .1; r = mix(.9, .34 + a * .12, in_);` },
  terrazo: { s: 2.4, d: 0.0004, big: true, glsl: `
    vec3 a = cells(p * 46., 46., 1.), b = cells(p * 120. + .37, 120., 1.), c = cells(p * 24. + .7, 24., 1.); float n = fbm(p * 7., 7., 4), g = fbm(p * 170., 170., 2);
    col = mix(vec3(.72,.69,.62), vec3(.79,.765,.71), n); vec3 ch = a.z < .28 ? vec3(.52,.44,.36) : a.z < .5 ? vec3(.36,.35,.34) : a.z < .76 ? vec3(.87,.85,.8) : vec3(.62,.5,.4); col = mix(col, ch, step(.42, fract(a.z * 7.3)) * smoothstep(.03, .12, a.y)*smoothstep(-.52,-.34,-a.x)); ch = b.z < .4 ? vec3(.44,.4,.36) : b.z < .7 ? vec3(.88,.86,.82) : vec3(.6,.5,.4); col = mix(col, ch, step(.55, fract(b.z * 5.1)) * smoothstep(.05, .16, b.y) * .75); col = mix(col, vec3(.84,.82,.77), step(.8, c.z) * smoothstep(.03, .1, c.y) * smoothstep(-.45,-.36,-c.x)); col *= .97 + g * .06; h = .5; r = .22 + n * .1;` },
  concreto: { s: 3.6, d: 0.0008, big: true, glsl: `
    float big = fbm(p * 3., 3., 6), mid = fbm(p * 11. + big, 11., 5), fine = fbm(p * 150., 150., 3), sw = fbm(p * vec2(5., 26.) + fbm(p * 4., 4., 3) * 2., vec2(5., 26.), 3); vec3 c = cells(p * 60., 60., 1.); float pit = (1. - smoothstep(.03, .1, c.x)) * step(.86, c.z);
    col = mix(vec3(.40,.39,.37), vec3(.62,.605,.575), big * .6 + mid * .45) * (.93 + fine * .12); col = mix(col, col * vec3(1.08,1.02,.92), smoothstep(.5,.8,sw) * .5); col *= 1. - pit * .45; h = .5 + mid * .12 + fine * .1 - pit * .5; r = .42 + mid * .26 + pit * .3;` },
  alfombra: { s: 2.0, d: 0.003, big: true, glsl: `
    vec2 q = p * 4., id = mod(floor(q), 4.), f = fract(q); float odd = mod(id.x + id.y, 2.), n = h1(id + 6.4); vec2 w = odd > .5 ? p.yx : p; vec2 k = w * vec2(260., 110.); float ro = floor(k.y); vec2 l = vec2(fract(k.x + mod(ro, 2.) * .5), fract(k.y)) - .5; float t = h1(vec2(mod(floor(k.x + mod(ro, 2.) * .5), 260.), mod(ro, 110.))), lo = 1. - smoothstep(.1, .62, length(l * vec2(1.1, .95))), st = vnx(w * vec2(3., 110.) + n * 5., vec2(3., 110.)); vec2 e = min(f, 1. - f) * .5; float se = smoothstep(.0006, .0026, min(e.x, e.y));
    col = vec3(1.25) * (.42 + lo * .6) * (.8 + t * .3) * (.86 + st * .26); col *= .82 + .18 * se; h = (lo * .7 + t * .2) * (.6 + .4 * se); r = .98;` },
  mosaico: { s: 1.6, d: 0.0012, big: true, glsl: `
    vec2 q = p * 8., id = mod(floor(q), 8.), f = fract(q); float n = h1(id + 7.9); vec2 e = min(f, 1. - f) * .2; float in_ = smoothstep(.0006, .002, min(e.x, e.y) + (fbm(p * 60., 60., 2) - .5) * .0012), a = fbm(p * 12. + n * 9., 12., 5), cl = fbm(p * 5. + n * 3., 5., 4), g = fbm(p * 180., 180., 2);
    col = vec3(.88) * (.82 + a * .18 + cl * .12 + (g - .5) * .05); col = mix(vec3(.5,.47,.42), col, in_); h = in_ * .8 + a * .15; r = mix(.92, .42 + a * .2, in_);` },
  cal: { s: 3.6, d: 0.003, big: true, glsl: `
    float a = fbm(p * 5., 5., 5), b = fbm(p * 60., 60., 3), g = fbm(p * 230., 230., 2), tr = fbm(p * vec2(7., 15.) + a * 1.4, vec2(7., 15.), 4);
    col = vec3(.93) * (.86 + a * .14 + tr * .05 + (g - .5) * .03);
    float crack = (1. - smoothstep(0., .0026, abs(fbm(p * 3. + fbm(p * 9., 9., 3) * .35 + 1., 3., 4) - .5))) * smoothstep(.5, .64, fbm(p * 2. + 9., 2., 2)); col *= 1. - crack * .38; h = .45 + a * .2 + tr * .22 + b * .1 + g * .05 - crack * .4; r = .92;` },
  pintura: { s: 1.6, d: 0.0002, glsl: `
    float a = fbm(p * 60., 60., 2), b = fbm(p * 3., 3., 3); col = vec3(.96) * (.99 + b * .012); h = .5 + (a - .5) * .12; r = .62 + b * .08;` },
  plain: { s: 1, d: 0.0004, glsl: `float a = fbm(p * 12., 12., 4); col = vec3(.95 + a * .08); h = a; r = .55 + a * .1;` },
  // (a sports hall's floor of narrow oiled strips, 67 mm wide, each from another tree; the varnish has gone in patches and dirt sits in the joints)
  duela: { s: 2.4, d: 0.0011, big: true, glsl: `
    float y = p.y * 36., row = floor(y), f = fract(y); float n0 = h1(vec2(mod(row, 36.), 5.)); float X = p.x * 3. + n0 * 7.; float bx = floor(X), fx = fract(X); vec2 id = vec2(mod(bx, 3.) + mod(row, 36.) * 5., n0); float n = h1(id + 2.7), n2 = h1(id + 9.1); float e = min(min(f, 1. - f) * .0667, min(fx, 1. - fx) * .8), in_ = smoothstep(.0002, .0013, e);
    float w = vnx(vec2(p.x * 3. + floor(n * 9.), p.y * 20.), vec2(3., 20.)), gr = vnx(vec2(p.x * 9. + floor(n * 40.) + w * 1.2, p.y * 260. + w * 22.), vec2(9., 260.)), po = vnx(vec2(p.x * 90. + floor(n * 70.), p.y * 900.), vec2(90., 900.)), wv = .5 + .5 * sin((f - .5 + (n2 - .5) * .8) * (9. + n * 16.) + sin((p.x + n) * 6.2832 * 2.) * 1.6 * n2 + w * 5.);
    col = mix(vec3(.30,.165,.075), vec3(.70,.455,.245), clamp(gr * .5 + wv * .28 + (n - .5) * .75 + .22, 0., 1.)); col = mix(col, col * vec3(1.12,.86,.72), step(.7, n2) * .8); col *= .82 + .26 * po; vec2 kn = vec2((fx - .3 - .4 * n) * .8, (f - .5) * .0667); col = mix(col, col * vec3(.34,.24,.18), step(.86, n) * exp(-dot(kn, kn) * 6000.));
    float bare = smoothstep(.52, .7, fbm(p * 3. + 2., 3., 5)); col = mix(col, vec3(dot(col, vec3(.33))) * vec3(1.32,1.16,.98), bare * .5); float hs = smoothstep(.70, .76, vnx(vec2(p.x * 14., p.y * 60.), vec2(14., 60.))) * .16; col *= 1. - hs; col *= in_ * .86 + .14; h = in_ * .84 + gr * .1 + po * .05; r = mix(.95, .38 + bare * .34 + gr * .08, in_);` },
  // (the terrazzo of the seventies, poured on the spot: broken marble, dark, brown and white, closely packed in grey cement and polished until it mirrors)
  granillo: { s: 1.8, d: 0.0002, big: true, glsl: `
    vec3 a = cells(p * 100., 100., 1.), b = cells(p * 190. + .37, 190., 1.), c = cells(p * 56. + .7, 56., 1.); float n = fbm(p * 5., 5., 4), g = fbm(p * 170., 170., 2), t = fract(a.z * 7.3), u = fract(b.z * 5.1); col = mix(vec3(.60,.575,.535), vec3(.68,.655,.615), n);
    vec3 ch = b.z < .3 ? vec3(.33,.305,.285) : b.z < .55 ? vec3(.76,.74,.70) : b.z < .8 ? vec3(.52,.475,.43) : vec3(.66,.63,.59); col = mix(col, ch, step(.35, u) * smoothstep(.05, .13, b.y)); ch = a.z < .34 ? vec3(.27,.25,.235) : a.z < .52 ? vec3(.44,.39,.345) : a.z < .80 ? vec3(.80,.785,.75) : vec3(.56,.53,.50); col = mix(col, ch * (.9 + .2 * g), step(.58, t) * smoothstep(.03, .08, a.y)); ch = c.z < .5 ? vec3(.86,.85,.82) : vec3(.28,.25,.23); col = mix(col, ch, step(.87, fract(c.z * 9.1)) * smoothstep(.02, .05, c.y)*smoothstep(-.62,-.5,-c.x)); h = .8; r = .17 + n * .1;` },
  // (rubber for weights, pressed from old tyres: grain by grain, here and there a coloured one; chalk and dust rubbed into it, soles have polished it)
  caucho: { s: 1.0, d: 0.0007, big: true, glsl: `
    vec3 a = cells(p * 260., 260., 1.), b = cells(p * 130., 130., 1.); float big = fbm(p * 4., 4., 5), mid = fbm(p * 18., 18., 3); col = vec3(.040,.041,.043) * (.72 + .6 * h1(vec2(a.z, 3.))); col = mix(col, b.z < .06 ? vec3(.10,.15,.19) : vec3(.17,.17,.165), step(.93, fract(b.z * 7.3 + a.z * .02)) * smoothstep(-.42,-.25,-b.x) * .8); col += vec3(.011,.0105,.009) * smoothstep(.42, .75, big) + vec3(.012) * smoothstep(.6, .8, mid) * big; h = .35 + a.x * .5 + mid * .15; r = .93 - .22*smoothstep(-.5,-.3,-big);` },
};
// (the same glazed tiles, 10 cm wide)
SURFACES.azulejito = { ...SURFACES.azulejo, s: 0.84 };

export interface SurfaceTextures { map: THREE.Texture; normal: THREE.Texture; s: number }
/** What is painted already, and how many use it (the town, a room): the same surface is never on the card twice. */
const painted = new WeakMap<THREE.WebGLRenderer, Map<string, { t: SurfaceTextures; rt: THREE.WebGLRenderTarget; n: number }>>(), owner = new WeakMap<SurfaceTextures, () => void>();
/** (how far a relief may be off, squeeze.ts) */
const LOOSE = 20, LOOSE_PC = 12;
/** Whoever asked for them needs them no more. */
export const freeSurfaces = (s: Record<string, SurfaceTextures>) => { for (const [k, t] of Object.entries(s)) { owner.get(t)?.(); delete s[k]; } };

/** Paints the surfaces asked for, `size` pixels square (half for the small ones). */
/** `later`: the pictures are painted after this has returned, one now and then, each as soon as its brush is there; what is put into this list says when all are. */
export function paintSurfaces(renderer: THREE.WebGLRenderer, size: number, names: string[], later?: Promise<unknown>[]): Record<string, SurfaceTextures> {
  let known = painted.get(renderer); if (!known) { painted.set(renderer, (known = new Map())); renderer.domElement.addEventListener("webglcontextlost", () => painted.get(renderer)?.clear()); } const have = known;
  const out: Record<string, SurfaceTextures> = {}, cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const keep = renderer.getRenderTarget(), tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  // (all brushes are made at once, then used one after the other: the graphics card makes them side by side, and nobody waits for each)
  const todo: { m: THREE.Material; rt: THREE.WebGLRenderTarget; e: { n: number } }[] = [];
  for (const n of names) {
    const f = SURFACES[n]; if (!f) continue;
    const S = f.big ? size : size / 2, key = `${n} ${S}`, old = have.get(key); if (old) { old.n++; out[n] = old.t; continue; }
    const rt = new THREE.WebGLRenderTarget(S, S, { count: 2, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
      vertexShader: "in vec3 position; out vec2 vP; void main(){ vP = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `precision highp float; precision highp int; in vec2 vP; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
        ${NOISE}
        void tex(vec2 p, out vec3 col, out float h, out float r){ ${f.glsl} }
        void main(){ vec3 c, t; float h, hx, hy, r, q; float e = 1. / ${S.toFixed(1)}; tex(vP, c, h, r); tex(vP + vec2(e, 0.), t, hx, q); tex(vP + vec2(0., e), t, hy, q);
          vec3 n = normalize(vec3(-(hx - h), -(hy - h), e * ${(f.s / f.d).toFixed(2)})); o0 = vec4(sqrt(clamp(c, 0., 1.)), clamp(r, 0., 1.)); o1 = vec4(n * .5 + .5, clamp(h, 0., 1.)); }` });
    quad.material = m; renderer.setRenderTarget(rt); renderer.compile(scene, cam);
    const e = { t: (out[n] = { map: rt.textures[0], normal: rt.textures[1], s: f.s }), rt, n: 1 }; have.set(key, e); todo.push({ m, rt, e }); owner.set(e.t, () => { if (--e.n > 0) return; e.rt.dispose(); if (have.get(key) === e) have.delete(key); });
  }
  const paint = ({ m, rt }: (typeof todo)[0]) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(scene, cam); m.dispose(); still(rt.textures[0]); loose(THRIFT.phone ? LOOSE : LOOSE_PC, rt.textures[1]); };
  if (!later) for (const q of todo) paint(q); renderer.setRenderTarget(keep); renderer.toneMapping = tone; if (!later) { quad.geometry.dispose(); return out; }
  later.push((async () => { for (const q of todo) { if (q.e.n > 0) await usable(renderer, [q.m]); await breath(); /* (whoever wanted it has gone) */ if (q.e.n <= 0) { q.m.dispose(); continue; } const keep = renderer.getRenderTarget(), tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; paint(q); renderer.setRenderTarget(keep); renderer.toneMapping = tone; } quad.geometry.dispose(); })()); return out;
}
