// What stands and lies in the town's sea: El Muelle's deck on its piles and the bay's boats. The water knows of them: a broken ring of foam and small
// ripples round every pile, dark under the deck, the deck, the wall, the roof and the piles in its mirror, their shade on it. The same for both waters
// (town/water.ts from afar, surf/water.ts near by). On the piles themselves: the wet dark band where the waves reach, and a soft dark where they
// go into the sand. The shapes of the deck are beach.ts's and stay as they are (their light is baked); this only knows their measures.
import * as THREE from "three";
import { SUN, SUN_COLOR } from "../light";
import type { Tier } from "../materials";

type P2 = [number, number];
/** the piles round the edge of the deck: they rise over it and carry the ropes; under the deck stand fifteen more */
const RIM: P2[] = [[-40.45, -73.95], [-40.45, -77.2], [-40.45, -80.5], [-40.45, -83.8], [-40.45, -86.95], [-36.8, -86.95], [-33.4, -86.95], [-30, -86.95], [-26.6, -86.95], [-23.2, -86.95], [-19.55, -86.95], [-19.55, -83.8], [-19.55, -80.5], [-19.55, -77.2], [-19.55, -73.95], [-37.4, -73.95], [-34.4, -73.95], [-31.62, -73.95], [-28.38, -73.95], [-25.6, -73.95], [-22.6, -73.95]];
const UNDER: P2[] = [-37.2, -33.6, -30, -26.4, -22.8].flatMap((x) => [-77.4, -80.8, -84.2].map((z): P2 => [x, z]));
/** the ones in the sand: along the two terraces and under the way out */
const SAND: P2[] = [[-40.45, -68.75], [-40.45, -71.45], [-37.4, -71.45], [-34.4, -71.45], [-31.62, -71.45], [-28.38, -71.45], [-25.6, -71.45], [-22.6, -71.45], [-19.55, -71.45], [-19.55, -68.75]];
const N = (v: number) => (Number.isInteger(v) ? v + "." : String(+v.toFixed(4))), list = (name: string, P: P2[]) => `const vec2 ${name}[${P.length}] = vec2[${P.length}](${P.map(([x, z]) => `vec2(${N(x)}, ${N(z)})`).join(", ")});`;

/** The boats that lie in the water just now, the four nearest: x, z, sine and cosine of their heading; half length, half width, how high their side is, how much (0: none); the stripe's colour. */
export const FLOATS = { uFloat: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uFloatB: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uFloatC: { value: Array.from({ length: 4 }, () => new THREE.Vector3(0.5, 0.5, 0.5)) } };

/** The fisherman rows past the moorings. His boat belongs to life/wheel-boat.ts.
 *  Read the waterline from its mask and give it a place among the four nearest hulls.
 *  Keep our own list so a town view cannot change the boats on the swimming sheet. */
export function townBoats(group: THREE.Group) {
  const pos = FLOATS.uFloat.value.slice(), size = FLOATS.uFloatB.value.slice(), tint = FLOATS.uFloatC.value.slice();
  const row = new THREE.Vector4(), hull = new THREE.Vector4(1.68, .47, .42, .83), blue = new THREE.Vector3(.029, .153, .342);
  let mask: THREE.Object3D | undefined, parts = -1, slot = -1;
  function update(camera: THREE.Camera) {
    if (slot !== -1) {
      pos[slot] = FLOATS.uFloat.value[slot];
      size[slot] = FLOATS.uFloatB.value[slot];
      tint[slot] = FLOATS.uFloatC.value[slot];
      slot = -1;
    }
    // The small life of the town comes in one group at a time.
    if (!mask) {
      const life = group.parent?.children.find(o => o.name === "real-life");
      if (life && parts !== life.children.length) {
        parts = life.children.length;
        mask = life.getObjectByName("boat-mask");
      }
    }
    if (!mask) return;
    let parent: THREE.Object3D | null = mask;
    while (parent && parent !== group.parent) {
      if (!parent.visible) return;
      parent = parent.parent;
    }
    if (!parent) { mask = undefined; parts = -1; return; }
    const m = mask.matrixWorld.elements, eye = camera.matrixWorld.elements;
    const x = m[12], z = m[14], dx = eye[12], dz = eye[14];
    let far = (x - dx) ** 2 + (z - dz) ** 2;
    for (let i = 0; i < pos.length; i++) {
      if (!size[i].w) { slot = i; break; }
      const d = (pos[i].x - dx) ** 2 + (pos[i].y - dz) ** 2;
      if (d > far) { far = d; slot = i; }
    }
    if (slot === -1) return;
    const length = Math.hypot(m[8], m[10]) || 1;
    // The bow curves up sooner than the stern, so the waterline sits a little aft.
    const sx = m[8] / length, sz = m[10] / length;
    pos[slot] = row.set(x + sx * .12, z + sz * .12, -sx, -sz);
    size[slot] = hull;
    tint[slot] = blue;
  }
  return { update, uniforms: { uFloat: { value: pos }, uFloatB: { value: size }, uFloatC: { value: tint } } };
}

const LIT = SUN_COLOR.map((c) => c * 0.318), SKYA = [0.42, 0.55, 0.7].map((c) => c * 0.318 * 1.25);
// The close sheet already has the swimmer's centre. Spread the pressure of a stroke
// out from the body. The sheet gives the height and slope of the wave breaking beside it.
const bay = (pc: boolean) => `
    if (uBody.w > 0.) {
      vec2 d = p - uBody.xy;
      if (dot(d, d) < 4.84) {
        float r = length(d);
        float a = r * 16. - 6.7 * t + 1.65 * sin(d.x * 9. + d.y * 5. - t);
        float b = cos(a * 1.43 + d.y * 13. - t);
        float k = uBody.w * (1. - smoothstep(.16, 2.2, r));
        o.zw += d / max(r, .2) * k * (.145 * cos(a) + .091 * b);
        o.y = .32 * k * (1. - smoothstep(.18, .49, r));
        o.x = k * k * max(0., b * sin(a) - .42) * .63;
      }
    }
    ${pc ? `vec4 chop = texture2D(tRip, p * vec2(.43, .73) - vec2(.12, .23) * t);
    o.zw += (chop.rg - .5) * .86 * smoothstep(.02, .38, vP.z) * (1. - smoothstep(7., 27., length(cameraPosition - vW))); ` : ""}
    if (p.y > -82.) {
      float h = vW.y + .125 - .045 * sin(.55 * t + .021 * p.x);
      float k = smoothstep(-82., -77., p.y) * smoothstep(.036, .24, vP.z);
      float e = k * smoothstep(.046, .083, h);
      o.x = max(o.x, e * (.46 + .4 * sin(p.x * 1.28 + t)));
      o.zw -= vN.xz * (.67 * k + 1.85 * e);
    }`;

/** `standing`: foam (x), how much of the light it takes from the water (y), the slope of the ripples (zw). `mirrored`: what a ray from the water meets, and whether it meets anything. `shaded`: whether the sun reaches that place. */
export const STANDING = (tier: Tier, town = false) => { const pc = tier === "pc"; return `
  ${list("RIM", RIM)} ${pc ? list("UNDER", UNDER) : ""} uniform vec4 uFloat[4], uFloatB[4]; uniform vec3 uFloatC[4];
  float stN(vec2 p){ return .5 + .27 * sin(p.x * 2.8 + p.y) + .23 * cos(p.y * 3.9 - p.x * 1.6); }
  void pileAt(vec2 d, float n, float r, float t, inout vec4 o){ float d2 = dot(d, d); if (d2 > 3.61) return; float l = sqrt(d2); float e = l - r; vec2 u = d / max(l, 1e-3); float surge = .5 + .5 * sin(t * .95 + n * 2.4), a = stN(u * 1.9 + n * 7.1 + t * .16), b = stN(d * 9. + n * 3.7 - t * .35);
    /* foam that clings to it, thick on one side and thin on the other, and a torn ring that drifts away */
    float w = .012 + (.045 + .075 * surge) * a * a * 1.7, clings = (1. - smoothstep(w * .35, w, e)) * smoothstep(.18, .5, b + .35 * a), age = fract(t * .23 + n * .37), away = .05 + .34 * age, torn = (1. - smoothstep(0., .035 + .03 * age, abs(e - away - (b - .5) * .09))) * smoothstep(.50, .74, stN(d * 5.3 + n * 11. + .4 * a)) * (1. - age) * smoothstep(0., .2, age);
    o.x = max(o.x, max(clings * .92, torn * .7)); o.y = max(o.y, .62 * exp(-max(0., e) * 6.5)); o.zw += u * (cos(e * 24. - t * 6.1 + n) * .75 + cos(e * 13. - t * 3.9 + n * 1.7) * .6 * surge) * .17 * exp(-max(0., e) * 2.5) * (1. - smoothstep(1.2, 1.9, l)); }
  vec4 standing(vec2 p, float t){ vec4 o = vec4(0.);
    ${town ? "" : bay(pc)}
    if (p.x > -42.6 && p.x < -17.4 && p.y > -89.2 && p.y < -71.6) { vec2 b = vec2(10.6, 6.6) - abs(p - vec2(-30., -80.5)); o.y = max(o.y, smoothstep(-.9, 1.1, min(b.x, b.y)) * .87); for (int i = 0; i < ${RIM.length}; i++) pileAt(p - RIM[i], float(i), .15, t, o); ${pc ? `if (min(b.x, b.y) > 0.) for (int i = 0; i < ${UNDER.length}; i++) pileAt(p - UNDER[i], float(i) + 30., .15, t, o);` : ""} }
    for (int i = 0; i < 4; i++) { vec4 B = uFloatB[i]; if (B.w <= 0.) continue; vec4 F = uFloat[i]; vec2 d = p - F.xy; if (dot(d, d) > 40.) continue; float al = dot(d, F.zw), ac = dot(d, vec2(F.w, -F.z)), q = clamp(abs(al) / B.x, 0., 1.), hw = B.y * sqrt(max(0., 1. - pow(q, al > 0. ? 2.3 : 7.))); vec2 g = normalize(vec2(ac / (B.y * B.y), (al > 0. ? 1. : .5) * al / (B.x * B.x)) + 1e-5), W = vec2(F.w, -F.z) * g.x + F.zw * g.y; float e = q >= 1. ? length(vec2(ac, abs(al) - B.x)) : max(-.3, abs(ac) - hw) * mix(1., .75, q);
      float surge = .5 + .5 * sin(t * 1.1 + float(i) * 2.1), n = stN(p * 3.1 + float(i) * 9. - t * .3), m = stN(p * 9.7 + t * .4); o.x = max(o.x, (1. - smoothstep(.004, .018 + .07 * n * n * (.4 + surge), abs(e))) * smoothstep(.3, .55, m + n * .3) * .85 * B.w); o.y = max(o.y, .72 * exp(-max(0., e) * 3.6) * B.w); o.zw += W * (cos(e * 11. - t * 3.7 + float(i)) * (.45 + .55 * surge) + .5 * cos(e * 19. - t * 5.2)) * .13 * exp(-max(0., e) * 1.35) * B.w; }
    return o; }
  float stBox(vec3 o, vec3 r, vec3 c, vec3 h, out vec3 n){ vec3 k = (step(vec3(0.), r) * 2. - 1.) / max(abs(r), vec3(.00001)), a = (c - o) * k, b = abs(k) * h, t1 = a - b, t2 = a + b; float s = max(max(t1.x, t1.y), t1.z), f = min(min(t2.x, t2.y), t2.z); n = -sign(r) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz); return f < max(s, 0.) ? 1e4 : s < 0. ? 0. : s; }
  const vec3 ST_SUN = vec3(${SUN.toArray().map(N).join(", ")}), ST_LIT = vec3(${LIT.map(N).join(", ")}), ST_AIR = vec3(${SKYA.map(N).join(", ")});
  vec3 stLight(vec3 n){ return ST_LIT * max(0., dot(n, ST_SUN)) + ST_AIR * (.75 + .25 * n.y); }
  /* the roof: over y 3.35, under four slopes */
  ${pc ? `float stRoof(vec3 o, vec3 r, out vec3 n){ float s = 0., f = 1e4; n = vec3(0., -1., 0.); vec4 P[5]; P[0] = vec4(0., -1., 0., -3.34); P[1] = vec4(0., 1., .438, 3.40 - .438 * 72.2); P[2] = vec4(0., 1., -.438, 3.40 + .438 * 87.5); P[3] = vec4(.558, 1., 0., 3.40 - .558 * 19.4); P[4] = vec4(-.558, 1., 0., 3.40 + .558 * 40.6);
    for (int i = 0; i < 5; i++) { float d = dot(P[i].xyz, r), e = P[i].w - dot(P[i].xyz, o); if (abs(d) < 1e-5) { if (e < 0.) return 1e4; continue; } float a = e / d; if (d < 0.) { if (a > s) { s = a; n = P[i].xyz; } } else f = min(f, a); } n = normalize(n); return f > s ? s : 1e4; }` : `float stRoof(vec3 o, vec3 r, out vec3 n){ return stBox(o, r, vec3(-30., 3.91, -79.85), vec3(10.6, .57, 7.65), n); }`}
  vec4 mirrored(vec3 w, vec3 r, float px){ vec3 n, c = vec3(0.); float best = 1e3, a = 0.; if (r.y < .004) r.y = .004;
    if (stBox(w, r, vec3(-30., 3.4, -80.2), vec3(10.9, 3.6, 7.9), n) < 1e3) { float s = stBox(w, r, vec3(-30., .19, -80.5), vec3(10.6, .13, 6.6), n);
      if (s < best) { best = s; a = 1.; vec3 h = w + r * s; c = n.y < -.5 ? vec3(.030, .024, .018) * (.7 + .6 * step(.12, fract(h.z * 6.6))) : vec3(.38, .30, .21) * stLight(n); }
      s = stBox(w, r, vec3(-30., .80, -80.), vec3(9.05, .48, 6.), n); if (s < best) { best = s; a = 1.; c = vec3(.66, .60, .48) * stLight(n) * (.55 + .45 * smoothstep(.3, .7, (w + r * s).y)); }
      s = stRoof(w, r, n); if (s < best) { best = s; a = 1.; vec3 h = w + r * s; c = n.y < 0. ? vec3(.085, .056, .032) : vec3(.36, .29, .19) * stLight(n) * (.8 + .35 * stN(vec2((h.x + h.z) * 3., h.y * 5.))); }
      float l2 = max(1e-4, dot(r.xz, r.xz)); for (int i = 0; i < ${RIM.length}; i++) { vec2 d = RIM[i] - w.xz; float k = dot(d, r.xz) / l2; if (k <= 0. || k > best) continue; float y = w.y + r.y * k; if (y > ${pc ? "3.3" : "1.32"}) continue; float off = length(d - r.xz * k), R = y > 1.32 ? .11 : .15, m = 1. - smoothstep(R - .01 - px, R + .02 + px, off); if (m <= .0) continue; float side = dot(vec2(r.z, -r.x) / sqrt(l2), d - r.xz * k) / R; vec2 q = -r.xz / sqrt(l2), v = normalize(q * sqrt(max(.02, 1. - side * side)) - vec2(r.z, -r.x) / sqrt(l2) * side); vec3 pc = (y < .1 ? vec3(.055, .052, .03) : vec3(.41, .34, .26)) * stLight(vec3(v.x, 0., v.y)); c = mix(c, pc, m); a = max(a, m); best = k; } }
    for (int i = 0; i < 4; i++) { vec4 B = uFloatB[i]; if (B.w <= 0.) continue; vec4 F = uFloat[i]; vec3 d = vec3(F.x, w.y, F.y) - w; if (dot(d, d) > 400.) continue; vec3 o = vec3(-dot(d.xz, vec2(F.w, -F.z)), 0., -dot(d.xz, F.zw)), q = vec3(dot(r.xz, vec2(F.w, -F.z)), r.y, dot(r.xz, F.zw)), k = vec3(B.y, B.z, B.x), O = o / k, Q = q / k; /* (half an egg) */ float A = dot(Q, Q), H = dot(O, Q), C = dot(O, O) - 1., D = H * H - A * C; if (D < 0.) continue; float s = (-H - sqrt(D)) / A; if (s < 0. || s > best) continue; vec3 h = o + q * s, m = normalize(h / (k * k)), g = vec3(F.w * m.x + F.z * m.z, m.y * .3, -F.z * m.x + F.w * m.z); best = s; a = B.w; c = (h.y > B.z * .58 ? uFloatC[i] : vec3(.72, .70, .64)) * stLight(normalize(g)); }
    return vec4(c, a); }
  float shaded(vec3 w){ vec3 n, r = ST_SUN; if (max(abs(w.x + 26.), abs(w.z + 83.)) > 16.) return 0.; return min(min(stBox(w, r, vec3(-30., .19, -80.5), vec3(10.6, .13, 6.6), n), stBox(w, r, vec3(-30., .80, -80.), vec3(9.05, .48, 6.), n)), stRoof(w, r, n)) < 1e3 ? 1. : 0.; }
`; };

/** The town's sea in numbers, as town/water.ts draws it. */
export { seaY } from "./swell";

/** The wet band round every pile, a little wider than the pile: nearly black and green where the sea always is, brown above, its edge ragged; and soft dark on the sand round those that stand there. */
export function makeWet(tier: Tier, sand: (x: number, z: number) => number): THREE.Group {
  const g = new THREE.Group(), pc = tier === "pc", P = [...RIM, ...(pc ? UNDER : [])], tube = new THREE.CylinderGeometry(1, 1, 1, pc ? 14 : 9, 1, true), m = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false }); g.name = "real-wet";
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying float vFoot;").replace("#include <project_vertex>", "#include <project_vertex>\nvAt = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vFoot = (instanceMatrix * vec4(0., -.5, 0., 1.)).y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying float vFoot; float wh(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(wh(i), wh(i + vec2(1., 0.)), f.x), mix(wh(i + vec2(0., 1.)), wh(i + 1.), f.x), f.y); }").replace("#include <map_fragment>", `float u = vAt.x * 1.3 + vAt.z, y = vAt.y, n = wn(vec2(u * 17., y * 5.)), k = wn(vec2(u * 60., y * 60.)); if (vFoot > -.3) { diffuseColor = vec4(.02, .017, .012, .62 * pow(clamp(1. - (y - vFoot - .02) / .20, 0., 1.), 2.)); } else { float wet = smoothstep(.27, .10, y - (n - .5) * .13 + .03), weed = smoothstep(.075, -.035, y - (n - .5) * .11), shell = smoothstep(.70, .80, k) * smoothstep(.13, .04, y) * smoothstep(-.10, .0, y); diffuseColor = vec4(mix(vec3(.030, .022, .014), vec3(.018, .026, .010), weed), max(wet * .56, weed * .82)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .32, .27), shell * .55); }`); }; m.customProgramCacheKey = () => "real-wet";
  const o = new THREE.InstancedMesh(tube, m, P.length + SAND.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(); P.forEach(([x, z], i) => o.setMatrixAt(i, M.compose(v.set(x, -0.02, z), q, s.set(0.1595, 0.72, 0.1595)))); SAND.forEach(([x, z], i) => { const y = sand(x, z); o.setMatrixAt(P.length + i, M.compose(v.set(x, y + 0.11, z), q, s.set(0.148, 0.24, 0.148))); }); o.frustumCulled = false; o.renderOrder = 1; o.name = "real-wet"; g.add(o);
  return g;
}
