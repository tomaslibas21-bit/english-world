// The realistic look's surfaces: asphalt, paving, plaster, wood, thatch… painted by the graphics card when the place
// loads (a few lines of shader each, so nothing to download), each as two tiling textures: colour + roughness, and the
// relief as a normal map with its hollows' shade. Colours are kept as square roots (more steps in the darks).
import * as THREE from "three";

const NOISE = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p){ float n = h1(p); return vec2(n, h1(p + n + 7.13)); }
float vn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  vec2 a = mod(i, per), b = mod(i + 1., per);
  return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
float fbm(vec2 p, float per, int oct){ float s = 0., a = .5, t = 0.; for (int i = 0; i < 8; i++) { if (i >= oct) break; s += a * vn(p + float(i) * 17.3, per); t += a; a *= .5; p *= 2.; per *= 2.; } return s / t; }
// nearest and second nearest cell: x = distance, y = the gap to the next cell, z = the cell's number
vec3 cells(vec2 p, float per, float jit){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 c = mod(i + g, per); vec2 r = g + mix(vec2(.5), h2(c), jit) - f; float d = dot(r, r);
    if (d < a) { b = a; a = d; id = h1(c + 3.7); } else if (d < b) b = d; }
  return vec3(sqrt(a), sqrt(b) - sqrt(a), id); }
float vnx(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec2 a = mod(i, per), b = mod(i + 1., per);
  return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
`;
/** `s`: the metres one tile of the texture covers; `d`: how deep its relief is (metres); `glsl` sets col, h (0-1), r. */
export interface Surface { s: number; d: number; glsl: string; big?: boolean }
export const SURFACES: Record<string, Surface> = {
  asphalt: { s: 3, d: 0.0045, big: true, glsl: `
    vec3 c = cells(p * 150., 150., .9); float big = fbm(p * 4., 4., 5), mid = fbm(p * 24., 24., 4);
    float stone = smoothstep(.02, .3, c.y); vec3 st = mix(vec3(.2,.195,.19), vec3(.42,.4,.375), c.z * c.z); st = mix(st, vec3(.34,.27,.21), step(.86, fract(c.z * 7.)) * .6);
    col = mix(vec3(.12,.118,.116), st, stone * .8) * (.8 + big * .4) * (.9 + mid * .2);
    float crack = 1. - smoothstep(.0, .006, abs(fbm(p * 3. + fbm(p * 9., 9., 3) * .35, 3., 4) - .47)); crack *= smoothstep(.5, .62, fbm(p * 2. + 5., 2., 2));
    col *= 1. - crack * .55; h = stone * .55 + mid * .3 - crack * .8; r = .9 - c.z * .12;` },
  concrete: { s: 3.2, d: 0.004, big: true, glsl: `
    float big = fbm(p * 3., 3., 6), mid = fbm(p * 20., 20., 5), fine = fbm(p * 160., 160., 3); vec3 c = cells(p * 70., 70., 1.);
    float pit = (1. - smoothstep(.05, .16, c.x)) * step(.72, c.z);
    col = mix(vec3(.36,.345,.32), vec3(.56,.54,.5), big * .75 + mid * .3) * (.88 + fine * .24); col = mix(col, vec3(.3,.27,.23), smoothstep(.56, .75, fbm(p * 5. + 9., 5., 5)) * .45);
    col *= 1. - pit * .4; h = mid * .4 + fine * .35 - pit * .7; r = .88;` },
  pavers: { s: 2.4, d: 0.007, big: true, glsl: `
    vec2 q = p * vec2(6., 12.); float row = floor(q.y); q.x += mod(row, 2.) * .5 + (h1(vec2(row, 3.)) - .5) * .12; vec2 id = vec2(mod(floor(q.x), 6.), mod(row, 12.)); vec2 f = fract(q);
    vec2 m = vec2(.4, .2); vec2 e = min(f, 1. - f) * m; float wob = (fbm(p * 60., 60., 3) - .5) * .006; float edge = min(e.x, e.y) + wob; float in_ = smoothstep(.004, .0085, edge);
    float n = h1(id + 1.7), fine = fbm(p * 130., 130., 4), mid = fbm(p * 22. + n * 9., 22., 4), big = fbm(p * 3., 3., 4);
    vec3 b = mix(vec3(.5,.42,.32), vec3(.66,.58,.46), n); b = mix(b, vec3(.56,.4,.3), step(.8, fract(n * 9.3)) * .5); b *= .8 + mid * .3 + fine * .14; b = mix(b, vec3(.34,.3,.25), smoothstep(.55,.8,big) * .35);
    col = mix(vec3(.25,.215,.17) * (.7 + fine * .6), b, in_); h = in_ * (.62 + smoothstep(.0085, .024, edge) * .2 + mid * .12 + (n - .5) * .12) + fine * .1; r = mix(.96, .8, in_);` },
  stucco: { s: 2.6, d: 0.0045, big: true, glsl: `
    float a = fbm(p * 7., 7., 5), b = fbm(p * 60., 60., 4), g = fbm(p * 220., 220., 2), big = fbm(p * 2., 2., 4);
    col = vec3(.86) * (.9 + a * .1 + b * .05 + (g - .5) * .06); col *= mix(vec3(.93,.915,.89), vec3(1.), smoothstep(.3,.62,big));
    float crack = (1. - smoothstep(0., .004, abs(fbm(p * 2.5 + fbm(p * 11., 11., 3) * .3 + 3., 2.5 * 2. , 4) - .5))) * smoothstep(.58, .7, fbm(p * 3. + 7., 3., 2)); col *= 1. - crack * .25;
    h = a * .5 + b * .3 + g * .2 - crack * .3; r = .93;` },
  wood: { s: 1.2, d: 0.0016, glsl: `
    float w = fbm(p * vec2(1., 6.), 6., 3); float g = vnx(vec2(p.x * 4. + w * .8, p.y * 90. + w * 14.), vec2(4., 90.)), f = vnx(vec2(p.x * 24., p.y * 420.), vec2(24., 420.)), t = fbm(p * vec2(2., 14.), 14., 4);
    col = mix(vec3(.62), vec3(1.), g * .55 + t * .45) * (.82 + f * .24); h = g * .5 + f * .5; r = .62 - g * .12;` },
  paint: { s: .9, d: 0.0006, glsl: `
    float a = fbm(p * 30., 30., 3), b = fbm(p * 4., 4., 4); vec3 c = cells(p * 14., 14., 1.); float chip = (1. - smoothstep(.04, .07, c.x + a * .03)) * step(.93, c.z);
    col = mix(vec3(.94) * (.93 + b * .1), vec3(.3,.2,.13), chip); h = a * .6 - chip; r = mix(.42 + b * .16, .9, chip);` },
  clay: { s: 1.1, d: 0.003, glsl: `
    float a = fbm(p * 5., 5., 5), b = fbm(p * 40., 40., 4), g = fbm(p * 170., 170., 2); vec3 c = cells(p * 26., 26., 1.);
    col = mix(vec3(.62,.6,.6), vec3(1.08,1.,.94), a * .8 + b * .3) * (.86 + g * .24); col = mix(col, vec3(1.25,1.3,1.25), smoothstep(.62,.8,fbm(p * 9. + 4., 9., 4)) * .28); col *= 1. - (1. - smoothstep(.03,.12,c.x)) * step(.85, c.z) * .3;
    h = a * .3 + b * .4 + g * .3; r = .9;` },
  thatch: { s: 1.4, d: 0.03, big: true, glsl: `
    float lay = fract(p.y * 5.), l = floor(p.y * 5.); float x = p.x + h1(vec2(l, 2.)) * 3.; float bend = (fbm(vec2(p.x * 8., l + p.y * 3.), 8., 3) - .5) * .05;
    float s = vnx(vec2((x + bend) * 150., p.y * 6. + l * 3.), vec2(150., 90.)), s2 = vnx(vec2((x + bend * 1.6) * 330., p.y * 10.), vec2(330., 90.)), pt = fbm(p * 5., 5., 4);
    float v = s * .55 + s2 * .45; col = mix(vec3(.16,.115,.07), vec3(.62,.49,.31), v) * (.72 + pt * .5); col = mix(col, vec3(.4,.38,.34), smoothstep(.5,.8,pt) * .4); col *= mix(.42, 1.06, smoothstep(0., .3, lay));
    h = v * .55 + lay * .45; r = .97;` },
  grass: { s: 2.2, d: 0.03, big: true, glsl: `
    float big = fbm(p * 3., 3., 5), mid = fbm(p * 18., 18., 4); vec2 w = vec2(fbm(p * 24., 24., 2), fbm(p * 24. + 5., 24., 2)) * .06;
    float b1 = vnx((p + w) * vec2(260., 70.), vec2(260., 70.)), b2 = vnx((p + w.yx) * vec2(80., 280.), vec2(80., 280.)); float v = max(b1, b2) * .7 + b1 * b2 * .5;
    col = mix(vec3(.045,.06,.018), vec3(.2,.26,.075), v); col = mix(col, vec3(.36,.31,.15) * (.6 + v * .6), smoothstep(.5,.78,big * .7 + mid * .35) * .75); h = v * .8 + mid * .2; r = .95;` },
  soil: { s: 1.5, d: 0.02, glsl: `
    vec3 c = cells(p * 34., 34., 1.), k = cells(p * 90., 90., 1.); float a = fbm(p * 6., 6., 5); float st = smoothstep(.05, .3, c.y);
    col = mix(vec3(.13,.09,.06), mix(vec3(.3,.22,.15), vec3(.46,.38,.3), c.z), st * .75) * (.7 + a * .6) * (.85 + k.z * .3); h = st * .6 + a * .2 + k.y * .3; r = .95;` },
  trunk: { s: 1.0, d: 0.012, glsl: `
    float y = p.y * 11. + (fbm(p * vec2(6., 11.), 6., 3) - .5) * .5; float k = fract(y); float ring = smoothstep(0., .12, k) * (1. - smoothstep(.8, 1., k) * .5); float f = vnx(p * vec2(70., 22.), vec2(70., 22.)), a = fbm(p * 5., 5., 5);
    col = mix(vec3(.17,.14,.11), vec3(.47,.42,.36), ring * .75 + f * .2) * (.75 + a * .5); h = ring * .7 + f * .3; r = .93;` },
  bark: { s: 1.2, d: 0.02, glsl: `
    vec2 q = p * vec2(9., 3.); q += (vec2(fbm(p * 8., 8., 3), fbm(p * 8. + 3., 8., 3)) - .5) * .8; vec3 c = cells(q * vec2(2., 1.), 18., .9); float pl = smoothstep(.02, .3, c.y), f = fbm(p * 60., 60., 3);
    col = mix(vec3(.09,.07,.055), vec3(.36,.31,.26), pl * (.6 + c.z * .4)) * (.75 + f * .5); h = pl * .7 + f * .3; r = .94;` },
  // (barks of the trees in green/: a metre a tile; paler than they end up, each tree has its own tint)
  barkSmooth: { s: 1, d: 0.006, big: true, glsl: `
    float a = fbm(p * 4., 4., 5), b = fbm(p * vec2(20., 40.), 20., 4), g = fbm(p * 150., 150., 3); vec2 w = p + vec2(0., (fbm(p * 6., 6., 3) - .5) * .05); float row = w.y * 46., ln = vnx(vec2(w.x * 7., row), vec2(7., 46.)), len = smoothstep(.62, .8, ln) * smoothstep(.45, .7, vnx(vec2(p.x * 15., floor(row)), vec2(15., 46.)));
    float wr = abs(fbm(p * vec2(3., 9.) + a * .4, 3., 4) - .5), fold = 1. - smoothstep(.0, .02, wr); vec3 c = cells(p * 19., 19., 1.); float knob = (1. - smoothstep(.0, .12, c.x)) * step(.9, c.z);
    col = mix(vec3(.4,.37,.32), vec3(.66,.62,.55), a * .75 + b * .3) * (.84 + g * .3); col *= 1. - len * .28; col *= 1. - fold * .08; col = mix(col, vec3(.3,.25,.2), knob * .5); h = .5 + a * .22 + b * .2 + g * .08 - fold * .07 + knob * .25 - len * .12; r = .86;` },
  barkRidged: { s: 1, d: 0.03, big: true, glsl: `
    vec2 q = p + vec2((fbm(p * 4., 4., 4) - .5) * .1 + (fbm(p * 11. + 7., 11., 3) - .5) * .03, 0.); float n1 = vnx(vec2(q.x * 12., q.y * 2.), vec2(12., 2.)), n2 = vnx(vec2(q.x * 23. + 3., q.y * 5.), vec2(23., 5.)), n3 = vnx(vec2(q.x * 47., q.y * 9.), vec2(47., 9.)), rd = abs(n1 * 2. - 1.), r2 = abs(n2 * 2. - 1.), r3 = abs(n3 * 2. - 1.); float ridge = smoothstep(.03, .42, rd * .55 + r2 * .3 + r3 * .12), brk = vnx(vec2(q.x * 12. + 5., q.y * 16.), vec2(12., 16.)), cut = smoothstep(.74, .82, brk) * smoothstep(.3, .8, ridge), f = fbm(p * vec2(60., 30.), 30., 4), big = fbm(p * 4., 4., 4), g = fbm(p * 140., 140., 2);
    col = mix(vec3(.2,.16,.125), vec3(.58,.52,.45), ridge) * (.62 + f * .45 + g * .22) * (.8 + big * .4); col *= 1. - cut * .3; h = ridge * .74 + f * .2 + g * .06 - cut * .25; r = .93;` },
  barkPalm: { s: 1, d: 0.02, big: true, glsl: `
    float wob = (fbm(p * vec2(3., 9.), 3., 4) - .5) * .5, y = p.y * 11. + wob, id = floor(y), k = fract(y); float n = h1(vec2(mod(id, 11.), 3.)), lip = smoothstep(0., .07, k) * (1. - smoothstep(.07, .24, k)), gap = 1. - smoothstep(0., .035, min(k, 1. - k)), f = vnx(vec2(p.x * 80., p.y * 20.), vec2(80., 20.)), f2 = vnx(vec2(p.x * 190., p.y * 30.), vec2(190., 30.)), a = fbm(p * 5., 5., 5), cx = abs(vnx(vec2(p.x * 22. + n * 0., p.y * 5.), vec2(22., 5.)) * 2. - 1.), crack = (1. - smoothstep(.0, .13, cx)) * smoothstep(.38, .6, fbm(p * 6. + 3., 6., 3)), g = fbm(p * 130., 130., 2), dirt = smoothstep(.45, .75, fbm(p * 9. + 5., 9., 5));
    col = mix(vec3(.38,.34,.29), vec3(.7,.66,.59), k * .35 + a * .6) * (.62 + f * .34 + f2 * .26 + g * .16) * (.84 + n * .28); col = mix(col, vec3(.2,.165,.13), lip * .5 + gap * .55); col *= 1. - crack * .62; col = mix(col, vec3(.25,.23,.18), dirt * .45); h = .42 + k * .16 + f * .16 + f2 * .1 + lip * .34 - gap * .5 - crack * .6; r = .93;` },
  stone: { s: 2.4, d: 0.006, big: true, glsl: `
    vec2 q = p * vec2(4., 8.); float row = floor(q.y); q.x += mod(row, 2.) * .5; vec2 id = vec2(mod(floor(q.x), 4.), mod(row, 8.)), f = fract(q); vec2 e = min(f, 1. - f) * vec2(.6, .3); float n = h1(id + 5.1);
    float a = fbm(p * 24. + n * 11., 24., 5), g = fbm(p * 140., 140., 3), in_ = smoothstep(.003, .007, min(e.x, e.y) + (a - .5) * .004); vec3 c = cells(p * 44., 44., 1.); float pore = (1. - smoothstep(.06,.18,c.x)) * step(.6,c.z);
    col = mix(vec3(.5,.44,.35), vec3(.72,.66,.55) * (.86 + n * .2) * (.84 + a * .24 + g * .1) * (1. - pore * .3), in_); h = in_ * .6 + a * .25 + g * .1 - pore * .4; r = .86;` },
  adoquin: { s: 2.4, d: 0.008, big: true, glsl: `
    vec2 q = p * vec2(12., 24.); float row = floor(q.y); q.x += mod(row, 2.) * .5 + (h1(vec2(row, 5.)) - .5) * .08; vec2 id = vec2(mod(floor(q.x), 12.), mod(row, 24.)), f = fract(q); vec2 e = min(f, 1. - f) * vec2(.2, .1); float n = h1(id + 3.3), wob = (fbm(p * 70., 70., 3) - .5) * .005, edge = min(e.x, e.y) + wob, in_ = smoothstep(.003, .0085, edge);
    float fine = fbm(p * 140., 140., 4), mid = fbm(p * 26. + n * 7., 26., 4), big = fbm(p * 3., 3., 4); vec3 b = mix(vec3(.36,.27,.21), vec3(.56,.44,.34), n); b = mix(b, vec3(.30,.27,.25), step(.82, fract(n * 7.7)) * .6); b *= .78 + mid * .34 + fine * .14; b = mix(b, vec3(.25,.22,.19), smoothstep(.55,.82,big) * .35);
    col = mix(vec3(.30,.26,.20) * (.6 + fine * .7), b, in_); h = in_ * (.6 + smoothstep(.0085, .02, edge) * .22 + mid * .12 + (n - .5) * .14) + fine * .1; r = mix(.96, .82, in_);` },
  plaza: { s: 4.8, d: 0.004, big: true, glsl: `
    vec2 q = p * 8.; vec2 id = mod(floor(q), 8.), f = fract(q); float n = h1(id + 9.1); vec2 e = min(f, 1. - f) * .6; float in_ = smoothstep(.003, .007, min(e.x, e.y) + (fbm(p * 80., 80., 3) - .5) * .004);
    float a = fbm(p * 20. + n * 13., 20., 5), g = fbm(p * 180., 180., 3), big = fbm(p * 3., 3., 5); vec3 c = cells(p * 90., 90., 1.); float pore = (1. - smoothstep(.06,.18,c.x)) * step(.7,c.z);
    vec3 b = mix(vec3(.56,.49,.38), vec3(.72,.65,.53), n * .6 + a * .4) * (.9 + g * .12) * (1. - pore * .25); b = mix(b, vec3(.42,.36,.28), smoothstep(.56,.85,big) * .4); col = mix(vec3(.36,.31,.24), b, in_); h = in_ * .6 + a * .2 + g * .1 + (n - .5) * .1 - pore * .3; r = .8;` },
  sand: { s: 3.2, d: 0.02, big: true, glsl: `
    float big = fbm(p * 4., 4., 5), mid = fbm(p * 18. + big, 18., 5), g = fbm(p * 260., 260., 2); vec3 c = cells(p * 9., 9., 1.); float foot = (1. - smoothstep(.10, .34, c.x)) * step(.45, c.z); vec3 k = cells(p * 60., 60., 1.); float shell = (1. - smoothstep(.05,.12,k.x)) * step(.96, k.z);
    col = mix(vec3(.55,.46,.34), vec3(.74,.66,.53), big * .5 + mid * .4) * (.9 + g * .2); col = mix(col, vec3(.88,.84,.78), shell * .8); h = mid * .5 + big * .3 - foot * .35 + g * .08; r = .97;` },
  brick: { s: 1.92, d: 0.006, big: true, glsl: `
    vec2 q = p * vec2(8., 24.); float row = floor(q.y); q.x += mod(row, 2.) * .5; vec2 id = vec2(mod(floor(q.x), 8.), mod(row, 24.)), f = fract(q), e = min(f, 1. - f) * vec2(.24, .08); float n = h1(id + 2.2), in_ = smoothstep(.0035, .007, min(e.x, e.y) + (fbm(p * 60., 60., 3) - .5) * .005), a = fbm(p * 30. + n * 9., 30., 4), g = fbm(p * 170., 170., 2);
    vec3 b = mix(vec3(.36,.115,.065), vec3(.55,.22,.13), n) * (.75 + a * .4 + g * .1); b = mix(b, vec3(.2,.08,.06), step(.88, fract(n * 5.1)) * .6); col = mix(vec3(.52,.48,.42) * (.8 + g * .3), b, in_); h = in_ * .7 + a * .2 + g * .1; r = .9;` },
  deck: { s: 1.68, d: 0.006, big: true, glsl: `
    float y = p.y * 12., id = floor(y), f = fract(y); float n = h1(vec2(mod(id, 12.), 4.)); float e = min(f, 1. - f) * .14, in_ = smoothstep(.002, .005, e); vec2 u = vec2(p.x + n, p.y); float w = fbm(u * vec2(1., 12.), 12., 3), g = vnx(vec2(u.x * 5. + w, p.y * 130. + w * 9.), vec2(5., 130.)), t = fbm(u * vec2(3., 12.), 12., 4);
    col = mix(vec3(.50,.42,.33), vec3(.80,.69,.54), g * .4 + t * .5) * (.8 + n * .3); col *= in_ * .8 + .2; h = in_ * .7 + g * .3; r = .84;` },
  tejas: { s: 2.52, d: 0.05, big: true, glsl: `
    vec2 q = p * vec2(12., 7.); float cx = floor(q.x), n0 = h1(vec2(mod(cx, 12.), 2.)); q.y += (n0 - .5) * .16; vec2 id = vec2(mod(cx, 12.), mod(floor(q.y), 7.)), f = fract(q); float n = h1(id + 6.1), x = f.x * 2. - 1., cover = sqrt(max(0., 1. - x * x / .56)), chan = step(.748, abs(x)), up = 1. - f.y;
    float a = fbm(p * 18. + n * 9., 18., 5), g = fbm(p * 150., 150., 2), moss = smoothstep(.5,.78,fbm(p * 4., 4., 5)); vec3 b = mix(vec3(.60,.58,.58), vec3(1.16,1.06,.98), n * .65 + a * .4) * (.86 + g * .2); b = mix(b, vec3(.42,.40,.36), moss * .4); b = mix(b, vec3(1.3,1.32,1.24), smoothstep(.62,.8,fbm(p * 11. + 3., 11., 4)) * .3);
    float lip = smoothstep(0., .045, f.y); col = b * mix(1., .34, chan) * mix(.42, 1., lip); h = mix(cover * .72, .02, chan) + up * .2 + a * .05; r = .9;` },
  plain: { s: 1, d: 0.0004, glsl: `float a = fbm(p * 12., 12., 4); col = vec3(.95 + a * .08); h = a; r = .55 + a * .1;` },
};

export interface SurfaceTextures { map: THREE.Texture; normal: THREE.Texture; s: number }

/** Paints the surfaces asked for, `size` pixels square (half for the small ones). */
export function paintSurfaces(renderer: THREE.WebGLRenderer, size: number, names: string[]): Record<string, SurfaceTextures> {
  const out: Record<string, SurfaceTextures> = {}, cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const keep = renderer.getRenderTarget(), tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  for (const n of names) {
    const f = SURFACES[n]; if (!f) continue;
    const S = f.big ? size : size / 2;
    const rt = new THREE.WebGLRenderTarget(S, S, { count: 2, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
      vertexShader: "in vec3 position; out vec2 vP; void main(){ vP = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `precision highp float; precision highp int; in vec2 vP; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
        ${NOISE}
        void tex(vec2 p, out vec3 col, out float h, out float r){ ${f.glsl} }
        void main(){ vec3 c, t; float h, hx, hy, r, q; float e = 1. / ${S.toFixed(1)}; tex(vP, c, h, r); tex(vP + vec2(e, 0.), t, hx, q); tex(vP + vec2(0., e), t, hy, q);
          vec3 n = normalize(vec3(-(hx - h), -(hy - h), e * ${(f.s / f.d).toFixed(2)})); o0 = vec4(sqrt(clamp(c, 0., 1.)), clamp(r, 0., 1.)); o1 = vec4(n * .5 + .5, clamp(h, 0., 1.)); }` });
    quad.material = m; renderer.setRenderTarget(rt); renderer.render(scene, cam); m.dispose();
    out[n] = { map: rt.textures[0], normal: rt.textures[1], s: f.s };
  }
  renderer.setRenderTarget(keep); renderer.toneMapping = tone; quad.geometry.dispose();
  return out;
}
