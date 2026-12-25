// The hotel's pool: a tiled basin with its shelf, its bench and its steps, and clear water in it. The water is a thin sheet
// one sees through: it mirrors the sky and the hotel, bends the tiles below it and throws the sun's bright net on them;
// rings run over it from whatever moves in it or falls into it (`RINGS`, set by pool/).
import * as THREE from "three";
import { HOTEL_POOL, hotelPoolBed } from "../../world/pool";
import { SUN } from "../light";
import { looseMaterial, type Tier } from "../materials";

/** This town's pavements are this much higher than the game's: so is all that belongs to the pool. */
export const UP = 0.152;
const { x: X, z: Z, halfWidth: HW, halfLength: HL, bench, steps, shallow, deep } = HOTEL_POOL;
/** the water's surface */
export const SURF = HOTEL_POOL.water + UP;
/** The basin (x0, z0, x1, z1): decks and lawns leave it open. */
export const BASIN: [number, number, number, number] = [X - HW, Z - HL, X + HW, Z + HL];
/** What is around a hole in a flat piece of ground. */
export const around = (x0: number, z0: number, x1: number, z1: number, [a, b, c, d]: [number, number, number, number] = BASIN): [number, number, number, number][] => [[x0, z0, x1, b], [x0, d, x1, z1], [x0, b, a, d], [c, b, x1, d]];
const NR = 12;
/** Rings on the water: where (x, z), since when, how strong; who stands in it (x, z, how wide, how much they stir it) and up to which height; the ball (x, y, z, how big). */
export const RINGS = { ring: { value: Array.from({ length: NR }, () => new THREE.Vector4(0, 0, -99, 0)) }, body: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) }, tall: { value: new THREE.Vector4() }, ball: { value: new THREE.Vector4(0, 9, 0, 0) }, sun: { value: SUN }, t: { value: 0 }, at: 0, add(x: number, z: number, k: number) { this.ring.value[this.at].set(x, z, this.t.value, k); this.at = (this.at + 1) % NR; } };

const RIPPLE = (n: number) => `uniform sampler2D uRip; uniform float uTime; uniform vec4 uRing[${NR}], uBody[4];
  vec2 rings(vec2 p){ vec2 s = vec2(0.); for (int i = 0; i < ${n}; i++) { vec4 r = uRing[i]; float a = uTime - r.z; if (a < 0. || a > 2.6) continue; vec2 d = p - r.xy; float l = length(d) + 1e-4, f = l - .08 - .95 * a, w = exp(-f * f * (26. - 6. * a)); s += d / l * cos(f * (30. - 6. * a)) * w * r.w * exp(-a * 1.7) * smoothstep(0., .08, a + l * .2); }
    for (int i = 0; i < 4; i++) { vec4 b = uBody[i]; if (b.w <= 0.) continue; vec2 d = p - b.xy; float l = length(d) + 1e-4, e = l - b.z; s += d / l * sin(e * 27. - uTime * 6.5) * exp(-max(0., e) * 3.4) * b.w * step(-.03, e); } return s; }
  vec2 slope(vec2 p){ float t = uTime; vec2 a = texture2D(uRip, p * .055 + vec2(.013, .009) * t).rg, b = texture2D(uRip, p.yx * .17 + vec2(-.024, .031) * t + .3).gr, c = texture2D(uRip, p * .43 + vec2(.05, -.043) * t + .6).rg; return ((a - .5) * 1.1 + (b - .5) * .8 + (c - .5) * .35) * .16 + rings(p) * .34; }`;
const NET = (n: number) => `float net(vec2 p, float t){ vec2 q = mod(p * 6.28318, 6.28318) - 250., i = q; float c = 1.; for (int n = 0; n < ${n}; n++) { float k = t * (1. - 3.5 / float(n + 1)); i = q + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x)); c += 1. / length(vec2(q.x / (sin(i.x + k) / .005), q.y / (cos(i.y + k) / .005))); } c = 1.17 - pow(c / ${n}., 1.4); return min(pow(abs(c), 8.), 1.6); }`;

/** The basin's shape: floor, slope, bench, steps, and the walls between them. */
function basin(): THREE.BufferGeometry {
  const xs = [-HW, bench.x0, steps.x - steps.width / 2, steps.x + steps.width / 2, HW], zs = [-HL, -2.2, bench.z0, bench.z1, ...[0, 1, 2, 3, 4, 5].map((i) => steps.foot + ((HL - steps.foot) * i) / 5)], p: number[] = [], n: number[] = [], ix: number[] = [], RIM = 0.012;
  const kind = (i: number, j: number) => { const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2; return z > steps.foot && Math.abs(x - steps.x) < steps.width / 2 ? j - 4 + 1 : x > bench.x0 && z > bench.z0 && z < bench.z1 ? -1 : 0; };
  const y = (i: number, j: number, z: number) => { if (i < 0 || j < 0 || i >= xs.length - 1 || j >= zs.length - 1) return RIM; const k = kind(i, j); return k > 0 ? shallow + (-shallow * (k - 0.5)) / 5 : k < 0 ? bench.y : shallow + (deep - shallow) * Math.min(1, Math.max(0, (0.5 - z) / 2.7)); };
  const quad = (a: number[], b: number[], c: number[], d: number[], N: THREE.Vector3) => { const o = p.length / 3; for (const q of [a, b, c, d]) { p.push(X + q[0], q[1] + UP, Z + q[2]); n.push(N.x, N.y, N.z); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const V = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c).normalize();
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const [x0, x1, z0, z1] = [xs[i], xs[i + 1], zs[j], zs[j + 1]], a = y(i, j, z0), b = y(i, j, z1); quad([x0, b, z1], [x1, b, z1], [x1, a, z0], [x0, a, z0], V(0, z1 - z0, a - b));
    // (the faces towards what is higher next to it, seen from here)
    { const c = y(i - 1, j, z0), d = y(i - 1, j, z1); if (c > a + 1e-4 || d > b + 1e-4) quad([x0, b, z1], [x0, a, z0], [x0, c, z0], [x0, d, z1], V(1, 0, 0)); } { const c = y(i + 1, j, z0), d = y(i + 1, j, z1); if (c > a + 1e-4 || d > b + 1e-4) quad([x1, a, z0], [x1, b, z1], [x1, d, z1], [x1, c, z0], V(-1, 0, 0)); }
    { const c = y(i, j - 1, z0); if (c > a + 1e-4) quad([x0, a, z0], [x1, a, z0], [x1, c, z0], [x0, c, z0], V(0, 0, 1)); } { const c = y(i, j + 1, z1); if (c > b + 1e-4) quad([x1, b, z1], [x0, b, z1], [x0, c, z1], [x1, c, z1], V(0, 0, -1)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g;
}

export function makeBasin(tier: Tier, time: { value: number }, sky: THREE.Texture, rip: THREE.Texture): THREE.Group {
  const pc = tier === "pc", g = new THREE.Group(), all = { uRip: { value: rip }, uTime: time, uRing: RINGS.ring, uBody: RINGS.body, uTall: RINGS.tall, uBall: RINGS.ball, uSunD: RINGS.sun }; g.name = "real-pool"; RINGS.t = time;
  const place = (sh: THREE.WebGLProgramParametersWithUniforms) => { Object.assign(sh.uniforms, all); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP; varying vec3 vPn;").replace("#include <project_vertex>", "#include <project_vertex>\nvP = (modelMatrix * vec4(transformed, 1.)).xyz; vPn = normal;"); };
  // ---- the tiles: small squares of four blues, a dark edge on bench and steps, two rows with a pattern along the water's line
  const tiles = looseMaterial({ tier }, { color: "#ffffff", roughness: 0.32, envMapIntensity: 0.55 }, (sh) => { place(sh);
    // (the sun's light bends where it goes into the water: whether a point down there lies in the shade is asked where its light comes in; asked at the point itself, only the thin stones of the rim threw a stripe on the floor, and light came in under the paving)
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 uSunD; varying vec2 vIn;").replace("#include <shadowmap_vertex>", `#include <shadowmap_vertex>
      { vec3 w = (modelMatrix * vec4(transformed, 1.)).xyz; float under = max(0., ${SURF.toFixed(3)} - w.y), h = length(uSunD.xz), sn = h / 1.33; vec3 e = w + vec3(uSunD.xz / h * (sn / sqrt(1. - sn * sn)), 1.).xzy * under; vIn = e.xz; if (under > 0.) { vFw = e;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        vDirectionalShadowCoord[0] = directionalShadowMatrix[0] * vec4(e, 1.);
        #endif
      } }`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vP; varying vec3 vPn; varying vec2 vIn; ${RIPPLE(pc ? NR : 6)} ${NET(pc ? 4 : 3)} float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } vec3 gPool; float gNet; uniform vec4 uTall, uBall; uniform vec3 uSunD;
      // (the shade of who is in the water, and of the ball)
      float shade(vec3 p){ float k = 1.; vec2 s = normalize(uSunD.xz); float up = uSunD.y / length(uSunD.xz); for (int i = 0; i < 4; i++) { vec4 b = uBody[i]; if (b.z <= 0.) continue; vec2 d = b.xy - p.xz; float t = dot(d, s), l = abs(d.x * s.y - d.y * s.x), h = p.y + max(t, 0.) * up; k *= 1. - .62 * smoothstep(b.z * 1.25, b.z * .7, l) * smoothstep(-b.z, 0., t) * smoothstep(uTall[i], uTall[i] - .25, h); } if (uBall.w > 0.) { vec3 d = uBall.xyz - p; float l = length(d - uSunD * dot(d, uSunD)); k *= 1. - .6 * smoothstep(uBall.w * 1.3, uBall.w * .7, l); } return k; }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        { vec3 P = vP, n = abs(vPn); float under = ${SURF.toFixed(3)} - P.y; vec3 V = P - cameraPosition; vec2 bend = vec2(0.); if (under > 0. && cameraPosition.y > ${SURF.toFixed(3)}) { vec2 c = mix(cameraPosition.xz, P.xz, (cameraPosition.y - ${SURF.toFixed(3)}) / max(.01, cameraPosition.y - P.y)); bend = slope(c) * min(under, 1.6) * .78; }
          vec2 u = n.y > .6 ? P.xz : n.x > .6 ? P.zy : P.xy; u += n.y > .6 ? bend : vec2(bend.x + bend.y, bend.y * .5); vec2 q = u / .05, id = floor(q), f = fract(q) - .5; float px = length(fwidth(q)), h = hs(id), h2 = hs(id + 17.);
          vec3 a = vec3(.19,.47,.49), b = vec3(.29,.56,.56), c = vec3(.11,.36,.42), d = vec3(.44,.68,.66); vec3 t = h < .36 ? a : h < .68 ? b : h < .86 ? c : d; t *= .93 + .14 * h2; vec3 mean = vec3(.238,.505,.513); t = mix(t, mean, smoothstep(.5, 1.7, px));
          // (dark edges where one could stumble: bench, steps)
          vec2 L = P.xz - vec2(${X.toFixed(1)}, ${Z.toFixed(1)}); L += n.y > .6 ? bend : vec2(0.); float edge = 0.; if (n.y > .6 && L.y > ${steps.foot.toFixed(2)} && abs(L.x - ${steps.x.toFixed(2)}) < ${(steps.width / 2).toFixed(3)}) { float s = (L.y - ${steps.foot.toFixed(2)}) / ${((HL - steps.foot) / 5).toFixed(3)}; edge = 1. - step(.17, fract(s)); } if (n.y > .6 && L.x > ${bench.x0.toFixed(2)} && L.y > ${bench.z0.toFixed(2)} && L.y < ${bench.z1.toFixed(2)}) edge = max(edge, 1. - step(.05, min(min(L.x - (${bench.x0.toFixed(2)}), L.y - ${bench.z0.toFixed(2)}), ${bench.z1.toFixed(2)} - L.y))); t = mix(t, vec3(.02,.12,.34) * (.85 + .4 * h2), edge);
          // (along the water's line: a band of white stars on dark blue between two pale rows)
          if (n.y < .4 && P.y > -.17) { float along = n.x > .6 ? P.z : P.x; vec2 w = vec2(along / .15, (P.y + .02) / .15), e = fract(w) - .5; float star = smoothstep(.03, -.02, min(max(abs(e.x), abs(e.y)) - .24, abs(e.x) + abs(e.y) - .37)), hole = smoothstep(.12, .08, length(e)); vec3 band = mix(vec3(.015,.10,.33), vec3(.90,.89,.83), star); band = mix(band, vec3(.86,.45,.08), hole); vec3 row = vec3(.88,.90,.87); t = mix(row, band, step(-.02, P.y) * step(P.y, .13)); }
          float gw = .055, grout = smoothstep(.5 - gw - px * .5, .5 - gw + px * .5 + .01, max(abs(f.x), abs(f.y))) * mix(1., .0, smoothstep(.6, 1.6, px)); if (n.y < .4 && P.y > -.17) grout *= .35; t = mix(t, mean, .42 * smoothstep(.1, .6, under)); t = mix(t, vec3(.72,.78,.76), grout * mix(.6, .24, smoothstep(.1, .6, under))); /* (under water the single tiles run into each other) */ diffuseColor.rgb *= t;
          // (less sky in the corners)
          vec2 W = vec2(${HW.toFixed(1)}, ${HL.toFixed(1)}) - abs(P.xz - vec2(${X.toFixed(1)}, ${Z.toFixed(1)})); if (n.x > .6) W.x = 9.; if (n.z > .6) W.y = 9.; float ao = 1. - .26 * exp(-min(W.x, W.y) * 2.6) - .20 * smoothstep(0., 1.9, under); gPool = vec3(ao);
          gNet = under > 0. ? 1. : 0.; if (gNet > 0.) { vec2 s = u; float dp = smoothstep(.02, .5, under); float k = net(s * .50 + vec2(.0, uTime * .012), uTime * .62 + 3.) ${pc ? "* .75 + net(s.yx * .97 + .37, uTime * .55 + 11.) * .5" : ""}; gNet = mix(1., .40 + 4.6 * k * k + 1.7 * k, dp); /* (a net of light with fine bright threads) */ } }`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n{ vec2 wl = vec2(${HW.toFixed(1)}, ${HL.toFixed(1)}) - abs(vIn - vec2(${X.toFixed(1)}, ${Z.toFixed(1)})); float dp = max(0., ${SURF.toFixed(3)} - vP.y); reflectedLight.directDiffuse *= mix(1., smoothstep(-.03 - .12 * dp, .03 + .12 * dp, min(wl.x, wl.y)), step(.001, dp)); } /* (the walls' own shade) */ reflectedLight.directDiffuse *= gNet * shade(vP); reflectedLight.indirectDiffuse *= gPool; reflectedLight.indirectSpecular *= vP.y < ${SURF.toFixed(3)} ? .15 : 1.;`)
      // (what the water takes out of the light on its way down and back up)
      .replace("#include <opaque_fragment>", `{ float under = max(0., ${SURF.toFixed(3)} - vP.y); vec3 V = normalize(cameraPosition - vP); float way = under * (1.15 + 1. / max(.35, sqrt(1. - (1. - V.y * V.y) / 1.77))); outgoingLight *= exp(-vec3(.40, .235, .300) * way); outgoingLight += vec3(.008, .052, .058) * (1. - exp(-way * .5)); }\n#include <opaque_fragment>`); }, "pool");
  const bed = new THREE.Mesh(basin(), tiles); bed.name = "real-pool-bed"; bed.receiveShadow = true; g.add(bed);
  // ---- the water
  const m = new THREE.MeshStandardMaterial({ color: "#000000", roughness: 0.085, envMap: sky, envMapIntensity: pc ? 0.9 : 0.72, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  m.onBeforeCompile = (sh) => { place(sh); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vP; varying vec3 vPn; uniform vec3 uSunD; ${RIPPLE(pc ? NR : 6)}
      // (the hotel stands beside it: where the mirrored view hits it there is wall and window instead of sky)
      vec4 house(vec3 p, vec3 d){ vec3 a = (vec3(-98., 0., -42.) - p) / d, b = (vec3(-76., 17., -18.) - p) / d, lo = min(a, b), hi = max(a, b); float n = max(max(lo.x, lo.y), lo.z), f = min(min(hi.x, hi.y), hi.z); if (n > f || f < 0.) return vec4(0.); vec3 h = p + d * n; float w = step(.32, fract(h.y / 3. + .3)) * step(fract(h.y / 3. + .3), .8) * step(.30, fract(h.z / 2.4)) * step(fract(h.z / 2.4), .72); return vec4(mix(vec3(.50,.45,.36), vec3(.16,.21,.24), w * .8), .92); }`)
      .replace("#include <normal_fragment_maps>", `vec2 sl = slope(vP.xz); sl *= 1. / (1. + length(vP - cameraPosition) * .02); { vec3 wn = normalize(vec3(-sl.x, 1., -sl.y)); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz); }`)
      .replace("#include <opaque_fragment>", `{ vec3 V = normalize(cameraPosition - vP), wn = normalize(vec3(-sl.x, 1., -sl.y)); float c = clamp(dot(V, wn), 0., 1.), F = .02 + .98 * pow(1. - c, 5.); vec3 R = reflect(-V, wn); R.y = abs(R.y) + .02; vec4 ho = house(vP, normalize(R)); vec3 spec = reflectedLight.directSpecular * 1.1 + reflectedLight.indirectSpecular * (1. - ho.a) * mix(1., .52, smoothstep(.45, .12, c)) /* (seen flat over the water: people under it still show) */ + ho.rgb * ho.a * F * .9;
        // (a crest is paler: more of the sky from above, a little light through it)
        float lift = clamp(length(sl) * 1.3, 0., 1.); float a = clamp(F + .035 + lift * .06, 0., 1.); vec3 on = vec3(.10, .34, .36) * (.035 + lift * .07);
        // (the surface seen as a surface: a thin veil that takes some of the contrast from what is below; slopes towards the sun paler, those away from it darker)
        float rel = dot(sl, normalize(vec2(-.66, .5))) * -2.6; vec3 veil = vec3(.028, .165, .18); a += (1. - a) * .13; on += veil * .13 * 1.5; vec2 s2 = (texture2D(uRip, vP.xz * .30 + vec2(.03, .021) * uTime).rg - .5) * .30 + (texture2D(uRip, vP.zx * .71 + vec2(-.041, .03) * uTime + .4).gr - .5) * .16; rel += (s2.x * s2.y * 9. + dot(s2, vec2(.45, -.65))) * 1.5; /* (small waves all over it, as wherever people play) */ on += vec3(.30, .52, .55) * smoothstep(.02, .55, rel) * .30; { float low = smoothstep(.0, .34, -rel) * .46; a += (1. - a) * low; on += vec3(.0, .075, .10) * low; }
        // (where somebody stands in it: the water stands up a little round them, a bright line, a dark one, a few bubbles)
        for (int i = 0; i < 4; i++) { vec4 b = uBody[i]; if (b.z <= 0.) continue; vec2 d = vP.xz - b.xy; float l = length(d), an = atan(d.y, d.x), wob = .016 * sin(an * 3. + uTime * 1.3 + float(i)) + .008 * sin(an * 7. - uTime * 2.1), e = l - b.z - wob, fw = max(fwidth(l), .003); float li = smoothstep(-fw, fw, e) * (1. - smoothstep(.012, .012 + fw + .014, e)), dk = smoothstep(.02, .035, e) * (1. - smoothstep(.04, .12, e)); float bub = smoothstep(.62, .80, texture2D(uRip, d * 2.6 + vec2(uTime * .03, float(i) * .3)).r) * smoothstep(-.01, .02, e) * (1. - smoothstep(.03, .15, e)) * min(1., .35 + b.w * 2.);
          float li2 = exp(-pow((e - .11 - .02 * sin(uTime * 1.9 + float(i))) / .012, 2.)) * (.35 + .65 * min(1., b.w * 3.)); float br = .30 + .70 * smoothstep(.35, .62, texture2D(uRip, vec2(an * .21, uTime * .05 + float(i) * .37)).g), up = min(1., li * .78 * br + li2 * .30 * br + bub * .45); a += (1. - a) * up; on = mix(on, vec3(.62, .80, .82), up); a += (1. - a) * dk * .30; on += vec3(.0, .05, .07) * dk * .3; }
        { vec2 fp = vP.xz; vec2 fi = (texture2D(uRip, fp * .62 + vec2(.045, -.03) * uTime).rg - .5) * .62 + (texture2D(uRip, fp.yx * 1.45 + vec2(-.06, .05) * uTime).gr - .5) * .42; vec3 n2 = normalize(vec3(-sl.x * 1.3 - fi.x, 1., -sl.y * 1.3 - fi.y)); float gl = max(0., dot(reflect(-V, n2), uSunD)); spec += vec3(1., .95, .84) * (pow(gl, 420.) * 11. + pow(gl, 60.) * .12); float sk = pow(1. - clamp(dot(V, n2), 0., 1.), 4.); on += vec3(.34, .46, .55) * sk * .16; } /* (small waves: the sun in single flashes, the sky on the slopes that lie away) */
        gl_FragColor = vec4(spec + on, a); }`); };
  m.customProgramCacheKey = () => "real-poolwater" + tier;
  const w = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, HL * 2).rotateX(-Math.PI / 2), m); w.position.set(X, SURF, Z); w.name = "real-pool-water"; w.receiveShadow = true; w.renderOrder = 2; g.add(w);
  void hotelPoolBed; return g;
}
