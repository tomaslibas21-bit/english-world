// The grotto's rock: one material for all that stone, bark, silt and road. The file says how much of each there is at
// every point; the pictures (surfaces.ts) are laid on from three sides, so nothing is ever stretched. Wet stone is
// darker and mirrors the hall; under water the light goes green and blue with the depth.
import * as THREE from "three";
import type { Tier } from "../materials";
import type { Books } from "./surfaces";
import { LEAVES } from "./surfaces";
import { LIGHT_SCALE, NOISE3, OUT_GLSL, WATER, lightGlsl, type Shared } from "./shade";

export function rockMaterial(tier: Tier, S: Shared, B: Books, light: THREE.Texture, room: Record<string, THREE.IUniform>, env: { value: THREE.Texture | null }, deep = 1, seams: THREE.Vector4[] = [], jump: number[] = []): THREE.ShaderMaterial {
  const pc = tier === "pc", L = LEAVES.map((l) => (1 / l.s).toFixed(5));
  return new THREE.ShaderMaterial({
    uniforms: { ...S, ...room, uCol: { value: B.col }, uRel: { value: B.rel }, uLight: { value: light }, uEnv: env, uDeep: { value: deep }, uSeam: { value: [0, 1].map((i) => seams[i] ?? new THREE.Vector4(1e5, 1e5, 1, 0)) }, uJump: { value: new THREE.Vector2(jump[0] ?? 1, jump[1] ?? 1) } } as Record<string, THREE.IUniform>,
    vertexShader: `attribute vec4 aA, aB; varying vec3 vW, vN; varying vec2 vL; varying vec4 vA, vB; void main(){ vW = position; vN = normal; vL = uv / 8192.; vA = aA; vB = aB; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `precision highp sampler2DArray; varying vec3 vW, vN; varying vec2 vL; varying vec4 vA, vB; uniform sampler2DArray uCol, uRel; uniform sampler2D uLight; uniform samplerCube uEnv; uniform vec4 uPlay[2], uSeam[2]; uniform vec2 uJump; uniform float uEV, uDeep, uMirrorOn; uniform sampler2D uMirror; uniform mat4 uMirrorM;
      ${NOISE3} ${lightGlsl(pc ? 16 : 8)}
      vec3 gW, gX, gY, gw;
      // one kind of surface from three sides: colour (its square root is stored), roughness, how the relief turns the light, height
      void leaf(float i, float s, inout vec4 c, inout vec3 n, inout float h, float k){ vec3 p = gW * s, dx = gX * s, dy = gY * s; vec4 a = vec4(0.); vec3 b = vec3(0.); float g = 0.; vec3 sg = sign(vN);
        if (gw.x > .02) { vec3 u = vec3(p.z * sg.x, p.y, i); vec2 e = vec2(dx.z * sg.x, dx.y), f = vec2(dy.z * sg.x, dy.y); a += textureGrad(uCol, u, e, f) * gw.x; vec4 r = textureGrad(uRel, u, e, f); r.xy = r.xy * 2. - 1.; b += vec3(0., r.y, r.x * sg.x) * gw.x; g += r.a * gw.x; }
        if (gw.y > .02) { vec3 u = vec3(p.x, p.z + .37, i); vec2 e = dx.xz, f = dy.xz; a += textureGrad(uCol, u, e, f) * gw.y; vec4 r = textureGrad(uRel, u, e, f); r.xy = r.xy * 2. - 1.; b += vec3(r.x, 0., r.y) * gw.y; g += r.a * gw.y; }
        if (gw.z > .02) { vec3 u = vec3(-p.x * sg.z + .61, p.y, i); vec2 e = vec2(-dx.x * sg.z, dx.y), f = vec2(-dy.x * sg.z, dy.y); a += textureGrad(uCol, u, e, f) * gw.z; vec4 r = textureGrad(uRel, u, e, f); r.xy = r.xy * 2. - 1.; b += vec3(-r.x * sg.z, r.y, 0.) * gw.z; g += r.a * gw.z; }
        a.rgb *= a.rgb; c = mix(c, a, k); n = mix(n, b, k); h = mix(h, g, k); }
      float caus(vec2 p, float t){ vec2 q = p; float c = 0.; for (int i = 0; i < 3; i++) { float f = float(i); q += vec2(sin(q.y * 1.7 + t * (1.1 + f * .2) + f), cos(q.x * 1.5 - t * (.9 + f * .3) + f * 2.)) * .42; c += 1. / (.12 + abs(sin(q.x * 1.6 + q.y * .7 + f) + cos(q.y * 1.9 - q.x * .5))); } return smoothstep(.9, 4.2, c * .52); }
      void main(){
        vec3 W = vW, N0 = normalize(vN), V = normalize(cameraPosition - W); float under = smoothstep(-(${(WATER + 0.02).toFixed(3)}), -(${(WATER - 0.02).toFixed(3)}), -W.y) * step(${WATER.toFixed(3)}, cameraPosition.y);
        gW = W; if (under > .5) { float d = ${WATER.toFixed(3)} - W.y; gW.xz += vec2(sin(W.x * 2.3 + uTime * 1.3 + W.z), cos(W.z * 2.1 - uTime * 1.1 + W.x * .7)) * min(d, 1.) * .035; } gX = dFdx(gW); gY = dFdy(gW); gw = pow(abs(N0), vec3(5.)); gw /= gw.x + gw.y + gw.z; gw = max(gw - ${pc ? ".05" : ".17"}, 0.); gw /= gw.x + gw.y + gw.z;
        float wet = vA.x, cal = vA.y, moss = vA.z, bark = vA.w, road = vB.x, silt = vB.y, stain = vB.z; vec4 c = vec4(0.); vec3 n = vec3(0.); float h = .5, big = gn(W.xz * .31 + W.y * .27) * .6 + gn(W.xy * 1.1 + W.z) * .4;
        float ks = smoothstep(.25, .75, silt + (big - .5) * .5), kb = smoothstep(.3, .7, bark), kr = smoothstep(.35, .65, road), kc = smoothstep(.30, .70, cal + (big - .5) * .6) * (1. - kb);
        if (max(max(ks * (1. - kr), kb), kr) < .985 || road > .3) { leaf(0., ${L[0]}, c, n, h, 1.); c.rgb = mix(vec3(dot(c.rgb, vec3(.30, .55, .15))), c.rgb, .30) * vec3(.80, .91, 1.00); } /* (slate, not lime: blue-grey) */
        if (kc > .015) { vec3 was = c.rgb; leaf(1., ${L[1]}, c, n, h, kc); c.rgb = mix(c.rgb, mix(was, c.rgb, .45) * vec3(.86, .93, .96), kc); } /* (what the water leaves on it: thinner than on lime) */
        if (ks > .015) leaf(2., ${L[2]}, c, n, h, ks);
        if (kr > .015 && N0.y > .6 && W.y < .25) { float k5 = kr * smoothstep(.6, .8, N0.y); leaf(5., ${L[5]}, c, n, h, k5); c.rgb = mix(c.rgb, mix(vec3(dot(c.rgb, vec3(.33))), c.rgb, .4) * vec3(.70, .77, .83), k5); }
        if (kb > .015) leaf(4., ${L[4]}, c, n, h, kb);
        float km = smoothstep(.42,.62,moss*.85+kb*smoothstep(-9.,-.4,-W.y)*smoothstep(-.35,.6,dot(N0,vec3(.5,.2,.8)))*.52+(h-.5)*.5+(gn(W.xz*3.1+W.y*2.3)-.5)*.35+N0.y*.12); if (km > .015) leaf(3., ${L[3]}, c, n, h, km);
        // (close up: the stone's own grain, from the same pictures drawn small, so nothing goes soft under one's eyes)
        float near = 1. - smoothstep(4., 14., length(cameraPosition - W)); if (near > .01) { bool ax = gw.x > gw.y && gw.x > gw.z, ay = !ax && gw.y > gw.z; vec2 g = (ax ? gW.zy : ay ? gW.xz : gW.xy) * 1.93 + .31, gx = (ax ? gX.zy : ay ? gX.xz : gX.xy) * 1.93, gy = (ax ? gY.zy : ay ? gY.xz : gY.xy) * 1.93; float i = kb > .5 ? 4. : ks > .5 && km < .5 ? 2. : 0.; vec4 r = textureGrad(uRel, vec3(g, i), gx, gy); vec3 a = textureGrad(uCol, vec3(g, i), gx, gy).rgb; r.xy = (r.xy * 2. - 1.) * near * .55; n += ax ? vec3(0., r.y, r.x) : ay ? vec3(r.x, 0., r.y) : vec3(r.x, r.y, 0.); float l = dot(a * a, vec3(.33)); c.rgb *= mix(1., clamp(.45 + l * 1.75, .35, 1.7), near * .85); h = mix(h, h * .6 + r.a * .4, near); }
        // (and from some way off: the same relief again, ten steps wide, so a wall is never one even sheet)
        float wall = (1. - ks) * (1. - kb) * (1. - kr) * (1. - km); if (wall > .02) { bool ax = gw.x > gw.y && gw.x > gw.z, ay = !ax && gw.y > gw.z; vec2 g = (ax ? gW.zy : ay ? gW.xz : gW.xy) * .117 + .13, gx = (ax ? gX.zy : ay ? gX.xz : gX.xy) * .117, gy = (ax ? gY.zy : ay ? gY.xz : gY.xy) * .117; vec4 r = textureGrad(uRel, vec3(g, 0.), gx, gy); vec3 a = textureGrad(uCol, vec3(g, 0.), gx, gy).rgb; r.xy = (r.xy * 2. - 1.) * .30 * wall; /* (large and soft: hardly any relief from it, or the stone looks like putty) */ n += ax ? vec3(0., r.y, r.x) : ay ? vec3(r.x, 0., r.y) : vec3(r.x, r.y, 0.); float l = dot(a * a, vec3(.33)); c.rgb *= mix(1., clamp(.30 + l * 2.05, .30, 1.65), wall); h = mix(h, h * .82 + r.a * .18, wall); c.rgb *= mix(1., mix(.36, 1.22, smoothstep(.24, .60, h)), wall); c.rgb *= mix(1., .74, wall);
          // Dark wet runs. Reuse their masks and the existing relief below, replacing
          // the two noise calls for vertical lime streaks with slate and quartz.
          float v = 1. - smoothstep(.5, .85, abs(N0.y)), u = (ax ? W.z : W.x) + gn(vec2(W.y * .35, W.x + W.z)) * .8, s1 = gn(vec2(u * 1.9, W.y * .11 + 3.)) * .6 + gn(vec2(u * 6.3, W.y * .23)) * .4, s2 = gn(vec2(u * 3.1 + 40., W.y * .13)) * .6 + gn(vec2(u * 11., W.y * .3 + 9.)) * .4, rg = gn(vec2(u * .23, W.y * .17 + 7.)); c.rgb *= mix(vec3(1.), vec3(.30, .30, .29), smoothstep(.52, .72, s1) * smoothstep(.35, .6, rg) * v * .85 * wall);
          // Almost level cleavage, in metres. A dark split and its upturned lip.
          // Fade fine edges as the pixel footprint approaches a bed's thickness.
          float bed = vW.y + dot(W.xz, vec2(.036, -.023)) + .14 * big + .035 * h;
          float edge = fract(bed * 5.8 + .26 * big);
          float detail = wall * v * clamp(1.4 - 9. * (abs(gX.y) + abs(gY.y)), 0., 1.);
          float split = max(0., 1. - abs(edge - .19) * 7.);
          float lip = max(0., 1. - abs(edge - .36) * 8.);
          n.y += (lip - split) * .46 * detail;
          c.rgb *= 1. + detail * (.28 * lip - .55 * split - .13 * edge);
          float rust = smoothstep(.5, .76, s2) * (1. - rg) * v * wall;
          c.rgb *= 1. + vec3(.96, -.31, -.72) * rust * (.62 + lip * detail);
          // Broken milk-white vein cutting across a few plates at a shallower frequency.
          float vein = abs(fract(.68 * bed + .08 * W.x + .21 * big) - .5);
          c.rgb = mix(c.rgb, vec3(.76, .80, .81), max(0., 1. - vein * 54.) * rg * v * wall);
        }
        vec3 alb = c.rgb; float rough = c.a; alb *= .62 + .68 * big; alb *= mix(1., .74, ks * (1. - kr)); alb *= mix(1., 1.38, kr); alb = mix(alb, alb * vec3(.42, .43, .42), stain * .75 * (1. - km));
        // (a tide mark of pale minerals where the water stands, dark damp just over it)
        float tide = W.y - ${WATER.toFixed(3)} + (gn(W.xz * 5.) - .5) * .03; alb = mix(alb, vec3(.62, .60, .52) * (.7 + .5 * h), smoothstep(-.1,-.05,-tide) * smoothstep(-.02, .015, tide) * .3 * (1. - kb) * step(-.5, W.y)); wet = max(wet, smoothstep(-.16,-.03,-tide) * step(-.02, tide));
        wet = max(wet, max(ks, kr) * (.30 + .5 * smoothstep(.45, .7, gn(W.xz * .33 + 5.)))); float film = clamp(wet * 1.25 - (h - .45) * .8 + (gn(W.xz * 1.7 + W.y) - .5) * .5, 0., 1.) * (1. - km * .8); alb *= mix(1., .52, film); rough = mix(rough, N0.y > .7 ? .20 : .13, film * .92);
        vec3 N = normalize(N0 + n * mix(1.5, .7, film));
        // (what lies low beside the road stands under still, clear water: a floor of flat stones and silt shows through it, greener and darker the deeper, and the hall lies on it upside down)
        float dep = 0.; vec2 rip2 = vec2(0.); float lake = (1. - smoothstep(.06, .40, road)) * (1. - kb) * smoothstep(.90, .965, N0.y) * smoothstep(-.27,-.19,-W.y) * (1. - under) * mix(1., smoothstep(.85, 1.25, length((W.xz - vec2(3.4, -23.2)) / vec2(5.6, 4.6)) + (gn(W.xz * .9) - .5) * .7), hall(W.z)) * mix(smoothstep(.30, .42, gn(W.xz * .42 + 3.) * .7 + gn(W.xz * 1.7) * .3 + (.5 - h) * .25), 1., hall(W.z)); if (lake > .01) { float t = uTime * .22; vec2 rq = W.xz * vec2(2.6, 3.4), rp = vec2(gn(rq + t) - gn(rq + vec2(.35, 0.) + t), gn(rq + 9. - t * .9) - gn(rq + vec2(9., 9.35) - t * .9)) + .45 * vec2(gn(rq * 3.1 - t * 2.) - gn(rq * 3.1 + vec2(.4, 0.) - t * 2.), gn(rq * 3.1 + 5. + t * 2.) - gn(rq * 3.1 + vec2(5., 5.4) + t * 2.));
          float far1 = 1. - smoothstep(5., 22., length(cameraPosition - W)); dep = lake * smoothstep(.02, .30, road < .001 ? .30 : .32 - road) * (.30 + .70 * smoothstep(.28, .66, gn(W.xz * .36 + 11.) * .75 + gn(W.xz * 1.1 + 4.) * .25));
          // (the stones: flat, some as long as an arm, each a little paler or darker, their rims catch the light)
          vec2 sp = (W.xz + rp * .10) * 1.55 + (gn(W.xz * 2.3) - .5) * .5, c0 = floor(sp); float d1 = 9., d2 = 9., own = 0.; if (far1 > .12) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c1 = c0 + vec2(float(i), float(j)); float a1 = gh1(c1), a2 = gh1(c1 + 17.3); vec2 e = sp - c1 - .5 - (vec2(a1, a2) - .5) * .8; e = vec2(e.x * cos(a1 * 6.) + e.y * sin(a1 * 6.), e.y * cos(a1 * 6.) - e.x * sin(a1 * 6.)) * vec2(1., 1.25 + a2 * .7) / (.40 + .75 * a2); float d = length(e); if (d < d1) { d2 = d1; d1 = d; own = a1; } else d2 = min(d2, d); }
          float flat1 = smoothstep(-.62,-.4,-(d1+(h-.5)*.35)) * step(.28, own) * smoothstep(.12, .4, far1), rim = smoothstep(.30, .46, d1) * flat1; alb = mix(alb, mix(alb, vec3(dot(alb, vec3(.33))), .5) * mix(1., .55 + .9 * smoothstep(.3, .62, h), .55) * vec3(.62, .70, .50), lake); alb = mix(alb, vec3(.235, .225, .160) * (.30 + 1.25 * own) * (.55 + .8 * h) * (1. + .15 * rim) * mix(.72, 1.1, smoothstep(-.5, -.1, -d1)), flat1 * lake * .86 * (1. - .4 * dep));
          N = normalize(mix(N, vec3(rp.x * .17, 1., rp.y * .17), lake * .97)); rough = mix(rough, .03, lake); film = mix(film, 1., lake); { vec2 f0 = W.xz * vec2(4.6, 12.) + vec2(t * 3., t * 5.), f1 = W.xz * vec2(9., 23.) - vec2(t * 6., t * 4.); float a0 = gn(f0), b0 = gn(f1); rip2 = vec2(gn(f0 + vec2(.3, 0.)) - a0, gn(f0 + vec2(0., .3)) - a0) + .7 * vec2(gn(f1 + vec2(.3, 0.)) - b0, gn(f1 + vec2(0., .3)) - b0); N = normalize(N + vec3(rip2.x * .06, 0., rip2.y * .13) * lake * far1); } }
        float hol = mix(.52, 1.12, smoothstep(.12, .62, h));
        // ---- light: the map's, turned a little by the relief with the help of what the air knows
        vec3 li = lit3(texture2D(uLight, vL).rgb), q = roomAt(W + N0 * .7); vec3 fx = face(q, N0.x > 0. ? 0. : 1.), fy = face(q, N0.y > 0. ? 2. : 3.), fz = face(q, N0.z > 0. ? 4. : 5.); vec3 g0 = N0 * N0, g1 = N * N * step(0., N * N0); vec3 a0 = g0.x * fx + g0.y * fy + g0.z * fz, a1 = g1.x * fx + g1.y * fy + g1.z * fz; li *= clamp((a1 + .004) / (a0 + .004), vec3(.25), vec3(2.4)); li *= hol;
        // (from hall to hall one's eyes get used to another darkness: here that change is spread over the way between them)
        for (int i = 0; i < 2; i++) { vec2 d = W.xz - uSeam[i].xy; if (dot(d, d) < 120.) li *= pow(i == 0 ? uJump.x : uJump.y, 1. - smoothstep(0., 7.5, abs(dot(d, uSeam[i].zw)))); }
        if (lake > .01) { float cc = caus(W.xz * 1.5 + 2., uTime * .6); li *= 1. + lake * (.55 * cc - .12); } /* (soft nets of light on the bottom, as if the shaft's light went about under there) */ float k = feet(W, N0), nl = max(dot(N, SUND), 0.); li *= k; vec3 sun = vec3(0.); float sh = 0.; if (dot(N0, SUND) > -.1 && uSunOn > .5) { sh = sunAt(W + N0 * .09); sun = SUNL * nl * sh * smoothstep(-.1, .12, dot(N0, SUND)); }
        vec3 spec = vec3(0.), gl = lamps(W, N, V, film * .5 + .03, spec); li += gl * hol;
        // the sun on the water plays on the walls and the roof round it
        for (int i = 0; i < 2; i++) { vec3 d = W - vec3(uPlay[i].x, ${WATER.toFixed(3)}, uPlay[i].y); float r = length(d); if (uPlay[i].w > 0. && d.y > .0 && r < uPlay[i].z) { d /= r; float f = 1. - r / uPlay[i].z; li += vec3(.75, 1., .92) * uPlay[i].w * f * f * max(dot(N, -d) , 0.) * caus(d.xz / (d.y + .35) * 5.5, uTime * .8) * smoothstep(.02, .25, d.y); } }
        if (under > .5) { float d = ${WATER.toFixed(3)} - W.y; sun *= mix(1., .35 + 2.2 * caus(W.xz * 1.6, uTime * .9), smoothstep(0., .25, d)) * exp(-d * vec3(1.1, .22, .20)); li *= .75 + .6 * caus(W.xz * 1.1 + 4., uTime * .7) * smoothstep(0., .4, d); }
        { float w1 = hall(W.z); float ll = dot(li, vec3(.3, .55, .15)); li = mix(li, mix(vec3(ll), li, .38) * vec3(1.03, 1.02, .86) * (.50 + .85 * smoothstep(.0, .5, ll)), w1); alb = mix(alb, alb * vec3(1.03, 1.01, .83) * (N0.y > .7 ? .72 : .86), w1); } vec3 col = alb * (li + sun * (.35 + .65 * k)); // (right under a shoe there is no sun either)
        if (lake > .01) { float way = dep * .34 / max(.35, sqrt(1. - (1. - V.y * V.y) * .56)); vec3 T = exp(-way * vec3(4.4, 2.7, 3.3)), up = air6(vec3(W.x, .4, W.z), vec3(0., 1., 0.)); col = mix(col, col * T + (up * vec3(.013, .030, .024) + SUNL * sh * vec3(.010, .036, .030)) * (1. - T), lake);
          // (the shaft of light glints on the ripples that lean towards it)
          vec3 L2 = normalize(vec3(2.5, 6., -23.5) - W), N2 = normalize(vec3(rip2.x * .30, 1., rip2.y * .85)); float gl2 = smoothstep(.9965, .9995, dot(N2, normalize(V + L2))); gl2 *= .25 + .75 * smoothstep(.45, .7, gn(W.xz * .8 + uTime * .05)); col += vec3(1., .90, .66) * gl2 * .11 * lake * hall(W.z) * uSunOn; }
        // ---- what is wet mirrors the hall
        float nv=clamp(dot(N,V),0.,1.), F= .022 + .978 * pow(1.-mix(nv,clamp(dot(N0,V),0.,1.),.5),5.) * (1. - rough * .85) * (N0.y > .7 ? 1. : .35); vec3 R = reflect(-V, N); vec3 env = textureLod(uEnv, vec3(R.x, R.y, R.z), rough * 6.5).rgb, here = airMean(W + R * 1.5); float occ = dot(li, vec3(.33)) / (dot(here, vec3(.33)) + .02); env = mix(env, air6(W + R, R), .35 + rough * .6);
        // (the wet floor mirrors the hall as the puddles do, only softer: the shaft of light, the lit stones, the way ahead)
        if (uMirrorOn > .5 && N0.y > .7 && W.y < .4 && under < .5) { vec4 s = uMirrorM * vec4(W.x, ${WATER.toFixed(3)}, W.z, 1.); vec2 mu = s.xy / s.w + (N.xz - N0.xz * .6) * .07; vec3 mi = textureLod(uMirror, mu, 1. + rough * 5.5).rgb / uEV; float mk = smoothstep(.7, .93, N0.y) * smoothstep(-.4,-.15,-W.y) * smoothstep(0., .04, min(min(mu.x, mu.y), min(1. - mu.x, 1. - mu.y))); env = mix(env, mi, mk); occ = mix(occ, 1., mk); F = mix(F, (.03 + .97 * pow(1. - nv, 4.)) * (1. - rough * .9), mk); }
        col += env * F * (.12 + .88 * k) * clamp(occ * 1.2 - .05, .03, 1.) * hol * (1. + film); { vec3 H = normalize(V + SUND); float a = max(rough * rough, .004), nh = max(dot(N, H), 0.), t = nh * nh * (a * a - 1.) + 1.; col += SUNL * nl * sh * min(a * a / (t * t) * .25, 12.) * (.02 + .5 * pow(1.-clamp(dot(V,H),0.,1.),5.)); } col += spec * .5;
        // ---- under water: the way through it takes the red, and the water has a light of its own
        if (under > .5) { float d = (${WATER.toFixed(3)} - W.y) * uDeep, way = d / max(.35, sqrt(1. - (1. - V.y * V.y) * .56)); vec3 T = exp(-way * vec3(1.05, .20, .19)), up = air6(vec3(W.x, .3, W.z), vec3(0., 1., 0.)); col = col * T + (mix(vec3(.008, .088, .125), vec3(.012, .115, .100), hall(W.z)) * (.30 + .24 * d) * (.8 + .4 * caus(W.xz * .7, uTime * .4)) * min(1., 7. / uEV) + up * vec3(.04, .30, .32) + SUNL * sh * vec3(.02, .10, .10)) * (1. - T) ; }
        // (the cove's own water shines in at the cave's mouth)
        { float m = clamp((W.z - 13.5) / 5., 0., 1.); col += vec3(.07, .36, .42) * m * m * smoothstep(-2.4,-.5,-W.y) * (.7 + .5 * caus(W.xz * .9 + W.y, uTime * .5)); }
        gl_FragColor = vec4(hazed(col, W) * uEV, 1.);
        ${OUT_GLSL} }`,
  });
}
void LIGHT_SCALE;
