// The cenote's stone: one shape from one formula (tools/real/cenote/), and its material. The file says at every point how
// wet, limy, mossy, dark the stone is and what lies on it; the pictures (karst.ts) are laid on from three sides.
import * as THREE from "three";
import type { Kit } from "../kit";
import { MORE, type Look } from "../materials";
import { KARST } from "./karst";
import { SEA_GLSL, under } from "./pool";
import { CEN } from "./plan";

export interface Rock { geo: THREE.BufferGeometry; pos: Float32Array; nor: Float32Array; st: Float32Array; idx: Uint32Array; parts: number[] }
/** Reads the stone's file. */
export async function loadRock(url: string): Promise<Rock> {
  const got = await fetch(url); if (!got.ok) throw new Error(url + " " + got.status);
  const b = await new Response(got.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), h = new DataView(b).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h))) as { n: number; t: number; lo: number[]; size: number[]; parts: number[]; arrays: Record<string, [number, number]> }, raw = (k: string) => new Uint8Array(b, 4 + h + info.arrays[k][0], info.arrays[k][1]), n = info.n;
  const undo = (src: Uint8Array, at: number, len: number, put: (i: number, v: number) => void) => { let a = 0; for (let i = 0; i < len; i++) { const u = src[at + i] | (src[at + len + i] << 8); a += u & 1 ? -(u + 1) / 2 : u / 2; put(i, a); } };
  const pos = new Float32Array(n * 3), st = new Float32Array(n * 2), nor = new Float32Array(n * 3), mix = new Uint8Array(n * 8), p = raw("p"), uv = raw("uv"), no = raw("n"), me = raw("m"), C = [CEN.x, 0, CEN.z];
  for (let k = 0; k < 3; k++) undo(p, k * 2 * n, n, (i, v) => { pos[i * 3 + k] = C[k] + info.lo[k] + (v / 16383) * info.size[k]; }); for (let k = 0; k < 2; k++) undo(uv, k * 2 * n, n, (i, v) => { st[i * 2 + k] = v / 8192; });
  let ox = 0, oz = 0; const s8 = (v: number) => ((v + 128) & 255) - 128; for (let i = 0; i < n; i++) { ox = s8(ox + no[i]); oz = s8(oz + no[n + i]); let x = ox / 127, z = oz / 127; const y = 1 - Math.abs(x) - Math.abs(z); if (y < 0) { const q = x; x = (1 - Math.abs(z)) * (q >= 0 ? 1 : -1); z = (1 - Math.abs(q)) * (z >= 0 ? 1 : -1); } const l = 1 / Math.hypot(x, y, z); nor[i * 3] = x * l; nor[i * 3 + 1] = y * l; nor[i * 3 + 2] = z * l; }
  for (let k = 0; k < 8; k++) { let a = 0; for (let i = 0; i < n; i++) { a = (a + me[k * n + i]) & 255; mix[i * 8 + k] = a * 17; } }
  const idx = new Uint32Array(info.t * 3); let hi = 0; undo2(raw("i"), idx.length, (i, v) => { idx[i] = hi - v; if (idx[i] === hi) hi++; });
  const g = new THREE.BufferGeometry(), M = new THREE.InterleavedBuffer(mix, 8), q = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) q[i * 4 + k] = Math.round(nor[i * 3 + k] * 127);
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(q, 4, true)); g.setAttribute("aA", new THREE.InterleavedBufferAttribute(M, 4, 0, true)); g.setAttribute("aB", new THREE.InterleavedBufferAttribute(M, 4, 4, true)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? idx : new Uint16Array(idx), 1)); return { geo: g, pos, nor, st, idx, parts: info.parts };
}
function undo2(src: Uint8Array, len: number, put: (i: number, v: number) => void) { for (let i = 0; i < len; i++) { put(i, src[i] | (src[len + i] << 8) | (src[2 * len + i] << 16)); } }
/** Gives the stone its place in the part's light map (and in the camera's and the light maker's shapes). It is drawn by `rockMeshes`. */
export function putRock(k: Kit, R: Rock, m: number) { const list = <T extends ArrayLike<number>>(a: T): number[] => Array.from(a); k.pieces.push({ mat: "w-kaan", pos: list(R.pos), nor: list(R.nor), uv: new Array(R.st.length).fill(0), st: list(R.st), idx: list(R.idx), w: m, h: m, o: { lm: 8 }, x: 0, y: 0, pw: 0, ph: 0 }); return k.pieces[k.pieces.length - 1]; }
export function rockMeshes(k: Kit, piece: Kit["pieces"][number], R: Rock, mat: THREE.Material, S: number): THREE.Group {
  const n = R.st.length / 2, lm = new Float32Array(n * 2), col = new Uint8Array(n * 4).fill(255), uv = new Uint8Array(n * 2), g = new THREE.Group(); for (let i = 0; i < n; i++) { const [u, v] = k.lightUv(piece, i, S); lm[i * 2] = u; lm[i * 2 + 1] = v; }
  R.geo.setAttribute("uv1", new THREE.BufferAttribute(lm, 2)); R.geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); void col; const c2 = new Float32Array(n * 4); for (let i = 0; i < n; i++) c2.set([1, 1, 1, 2], i * 4); R.geo.setAttribute("color", new THREE.BufferAttribute(c2, 4));
  // cut into pieces that are drawn or left out one by one: by where they are round the pool and whether they look in or out. One that shows (almost) only its
  // back to the camera isn't drawn; it still throws its shade.
  const all = R.geo.index!.array, by = new Map<number, number[]>(); for (let i = 0; i + 1 < R.parts.length; i++) for (let j = R.parts[i]; j < R.parts[i + 1]; j += 3) { const a = all[j] * 3, x = R.pos[a] - CEN.x, z = R.pos[a + 2] - CEN.z, d = Math.hypot(x, z) || 1, out = (R.nor[a] * x + R.nor[a + 2] * z) / d > 0.1 && d > 6.4 ? 1 : 0, k = i === 0 || i === 3 ? i : 10 + Math.floor(((Math.atan2(z, x) + Math.PI) / 6.2832) * 7.999) * 2 + out, l = by.get(k) ?? by.set(k, []).get(k)!; l.push(all[j], all[j + 1], all[j + 2]); }
  for (const [k, L] of by) { const q = new THREE.BufferGeometry(); for (const a in R.geo.attributes) q.setAttribute(a, R.geo.attributes[a]); q.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(L) : new Uint16Array(L), 1)); const b = new THREE.Box3(), v = new THREE.Vector3(); for (const m of L) b.expandByPoint(v.fromArray(R.pos, m * 3)); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(q, mat); o.name = "real-w-rock" + k; o.castShadow = k > 0; o.receiveShadow = true; o.matrixAutoUpdate = false; g.add(o); if (k < 10) continue;
    const m = Math.min(90, Math.floor(L.length / 3)), S = new Float32Array(m * 6), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); for (let i = 0; i < m; i++) { const t = Math.floor((i / m) * (L.length / 3)) * 3; A.fromArray(R.pos, L[t] * 3); B.fromArray(R.pos, L[t + 1] * 3).sub(A); C.fromArray(R.pos, L[t + 2] * 3).sub(A); B.cross(C).normalize(); S.set([A.x, A.y, A.z, B.x, B.y, B.z], i * 6); }
    o.onBeforeRender = (_r, _s, cam) => { const e = cam.matrixWorld.elements; let c = 0; for (let i = 0; i < m * 6; i += 6) if ((e[12] - S[i]) * S[i + 3] + (e[13] - S[i + 1]) * S[i + 4] + (e[14] - S[i + 2]) * S[i + 5] > 0) c++; q.setDrawRange(0, c < m * 0.12 ? 0 : Infinity); }; o.onBeforeShadow = () => { q.setDrawRange(0, Infinity); }; }
  return g;
}

/** What the material adds: all of the stone's look (the painted pictures come in as `map` and `normalMap`). */
MORE["w-kaan"] = { surf: "wmoss", env: 0.55, bump: 1, whole: true, more: { key: "w-kaan",
  head: `
    varying vec4 vA, vB; uniform sampler2D uStoneC, uStoneN, uRootC, uRootN, uSandC, uSandN; vec3 kN, kX, kY, kP, kO, kW; float kWet, kIn;
    // one picture from three sides: colour (its root is stored), roughness, how its relief turns the light, its height
    void lay(sampler2D C, sampler2D R, float s, inout vec4 c, inout vec3 n, inout float h, float k){ vec3 p = kP * s, dx = kX * s, dy = kY * s, b = vec3(0.), sg = sign(kN); vec4 a = vec4(0.); float g = 0.;
      if (kW.x > .02) { vec2 u = vec2(p.z * sg.x, p.y), e = vec2(dx.z * sg.x, dx.y), f = vec2(dy.z * sg.x, dy.y); a += textureGrad(C, u, e, f) * kW.x; vec4 r = textureGrad(R, u, e, f); r.xy = r.xy * 2. - 1.; b += vec3(0., r.y, r.x * sg.x) * kW.x; g += r.a * kW.x; }
      if (kW.y > .02) { vec2 u = vec2(p.x, p.z + .37), e = dx.xz, f = dy.xz; a += textureGrad(C, u, e, f) * kW.y; vec4 r = textureGrad(R, u, e, f); r.xy = r.xy * 2. - 1.; b += vec3(r.x, 0., r.y) * kW.y; g += r.a * kW.y; }
      if (kW.z > .02) { vec2 u = vec2(-p.x * sg.z + .61, p.y), e = vec2(-dx.x * sg.z, dx.y), f = vec2(-dy.x * sg.z, dy.y); a += textureGrad(C, u, e, f) * kW.z; vec4 r = textureGrad(R, u, e, f); r.xy = r.xy * 2. - 1.; b += vec3(-r.x * sg.z, r.y, 0.) * kW.z; g += r.a * kW.z; }
      a.rgb *= a.rgb; c = mix(c, a, k); n = mix(n, b, k); h = mix(h, g, k); }
    float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 a = i.xy + i.z * vec2(17.3, 9.7), b = a + vec2(17.3, 9.7); return mix(mix(mix(mh(a), mh(a + vec2(1., 0.)), f.x), mix(mh(a + vec2(0., 1.)), mh(a + 1.), f.x), f.y), mix(mix(mh(b), mh(b + vec2(1., 0.)), f.x), mix(mh(b + vec2(0., 1.)), mh(b + 1.), f.x), f.y), f.z); }
    // the same relief at another size over it, from the nearest side only
    void again(float s, float k, inout vec4 c, inout vec3 n, inout float h){ bool ax = kW.x > kW.y && kW.x > kW.z, ay = !ax && kW.y > kW.z; vec2 g = (ax ? kP.zy : ay ? kP.xz : kP.xy) * s + .31, gx = (ax ? kX.zy : ay ? kX.xz : kX.xy) * s, gy = (ax ? kY.zy : ay ? kY.xz : kY.xy) * s; vec4 r = textureGrad(uStoneN, g, gx, gy); vec3 a = textureGrad(uStoneC, g, gx, gy).rgb; r.xy = (r.xy * 2. - 1.) * k; n += ax ? vec3(0., r.y, r.x) : ay ? vec3(r.x, 0., r.y) : vec3(r.x, r.y, 0.); float l = dot(a * a, vec3(.33)); c.rgb *= mix(1., clamp(.30 + l * 2.1, .35, 1.4), k); h = mix(h, h * .6 + r.a * .4, k); }`,
  alb: `{ kN = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix)); vec3 W = vW; kP = W; float pd = 0.04 - W.y; bool wetIn = vWay > 0. && pd > 0.; if (wetIn) kP.xz += (texture2D(uRip, W.xz * .11 + uPT * .017).rg - .5) * min(pd, 1.) * .12; kX = dFdx(kP); kY = dFdy(kP); kW = pow(abs(kN), vec3(5.)); kW /= kW.x + kW.y + kW.z; kW = max(kW - PICK, 0.); kW /= kW.x + kW.y + kW.z;
    float wet = vA.x, lime = vA.y, moss = vA.z, root = vA.w, sand = vB.x, earth = vB.y, film = vB.z; kIn = vB.w; vec4 c = vec4(0.); vec3 n = vec3(0.); float h = .5, big = n3(W * .43) * .55 + n3(W * 1.3 + 7.) * .45, dist = distance(cameraPosition, W), near = 1. - smoothstep(3.5, 12., dist);
    float ks = smoothstep(.3, .7, sand + (big - .5) * .5), kr = smoothstep(.35, .65, root), stone = (1. - ks) * (1. - kr);
    if (ks < .985 && kr < .985) lay(uStoneC, uStoneN, 1. / 2.6, c, n, h, 1.);
    if (ks > .015) lay(uSandC, uSandN, 1. / 3.2, c, n, h, ks); if (kr > .015) lay(uRootC, uRootN, 1. / .9, c, n, h, kr);
    if (near > .01) again(kr > .5 ? 2.1 : 1.27, near * .5 * (1. - ks * .8), c, n, h); if (stone > .02) again(.117, stone * .5, c, n, h);
    // ---- what the years did to the stone: warm and grey patches, streaks where water runs down it, lime, a pale dry crust
    float hewn = step(W.x, -144.05) * step(abs(W.z + 6.), 1.8), v = (1. - smoothstep(.45, .85, abs(kN.y))) * (1. - hewn), a2 = atan(W.z + 6., -136. - W.x) * 6.4, u = a2 + mn(vec2(W.y * .35, a2 * .4)) * .9;
    c.rgb *= mix(1., mix(.74, 1.08, big), stone); c.rgb = mix(c.rgb, c.rgb * vec3(1.18, .98, .74), stone * smoothstep(.48, .72, n3(W * .7 + 11.)) * .75);
    float s1 = mn(vec2(u * 1.9, W.y * .10 + 3.)) * .6 + mn(vec2(u * 6.3, W.y * .21)) * .4, s2 = mn(vec2(u * 3.1 + 40., W.y * .13)) * .6 + mn(vec2(u * 11., W.y * .3 + 9.)) * .4, rg = mn(vec2(u * .23, W.y * .13 + 7.));
    c.rgb *= mix(vec3(1.), vec3(.24, .24, .235), clamp(smoothstep(.54, .74, s1) * smoothstep(.35, .65, rg) * .7 + film * .6 * smoothstep(.30, .62, s1 + h * .15), 0., 1.) * v * stone);
    c.rgb = mix(c.rgb, c.rgb * vec3(1.30, .78, .42), smoothstep(.55, .74, s2) * smoothstep(.62, .36, rg) * v * .7 * stone); c.rgb = mix(c.rgb, vec3(.74, .70, .60) * (.55 + .7 * h), clamp(smoothstep(.62, .80, mn(vec2(u * 2.3 + 77., W.y * .09)) * .7 + mn(vec2(u * 9., W.y * .2 + 5.)) * .3) * v * .6 + smoothstep(.35, .8, lime + (h - .5) * .5) * .62, 0., 1.) * stone * (1. - film * .5));
    c.rgb = mix(c.rgb, c.rgb * vec3(.80, 1.02, .62), stone * v * smoothstep(3.4, .3, W.y) * smoothstep(.36, .62, mn(vec2(u * 1.3 + 9., W.y * .5))) * .8); // (a green breath of algae towards the water)
    // ---- earth and dead leaves in the corners, moss on what faces up or stays damp
    float ke = smoothstep(.40, .70, earth + (big - .5) * .5 + (.5 - h) * .5 + kN.y * .12) * (1. - ks) * mix(1., smoothstep(.2, .7, kN.y), step(.8, W.y)); if (ke > .015) { vec4 e4 = vec4(.5); vec3 en = vec3(0.); float eh = .5; lay(uSandC, uSandN, 1. / 1.9, e4, en, eh, 1.); c.rgb = mix(c.rgb, vec3(.21, .152, .098) * (.35 + e4.rgb * 1.7) * (.72 + .5 * big), ke * .86); n = mix(n, en * 1.3, ke * .8); h = mix(h, .35 + eh * .4, ke * .7); }
    float km = smoothstep(.44, .74, moss * .74 + (h - .5) * .7 + (n3(W * 3.1) - .5) * .46 + (n3(W * 11.) - .5) * .34 + kN.y * .16 - .05) * (1. - ks); c.rgb = mix(c.rgb, c.rgb * vec3(.62, .78, .40), smoothstep(.20, .60, moss + (big - .5) * .4) * stone * .8); if (km > .015) { lay(map, normalMap, 1. / 1.3, c, n, h, km); c.rgb = mix(c.rgb, c.rgb * mix(vec3(.42, .36, .20), vec3(.62, .66, .46), big), km); }
    // ---- at the water's edge: a dark wet band, a line of green slime in it, pale lime just over it
    float t = W.y - .04 + (mn(W.xz * 2.3) - .5) * .10 + (mn(W.xz * 9.) - .5) * .03, edge = float(distance(W.xz, vec2(-136., -6.)) < 7.9); c.rgb = mix(c.rgb, vec3(.70, .67, .58) * (.6 + .5 * h), smoothstep(.40, .30, t) * smoothstep(.20, .26, t) * .5 * edge * stone * (1. - km)); c.rgb = mix(c.rgb, c.rgb * vec3(.34, .46, .20) + vec3(.004, .010, .002), smoothstep(.15, .05, t) * smoothstep(-.9, -.05, t) * edge * (1. - ks) * .85); wet = max(wet * .9, smoothstep(.27, .12, t) * edge);
    if (wetIn) c.rgb = mix(c.rgb, vec3(.60, .60, .50) * (.55 + .8 * h), .40 * smoothstep(.2, 1.2, pd) * (1. - ks) * (1. - kr)); c.rgb = mix(c.rgb, c.rgb * vec3(1.16, 1.12, 1.02), ks);
    kWet = clamp(wet * 1.3 - (h - .45) * .7 + (n3(W * 1.7) - .5) * .4, 0., 1.) * (1. - km * .7) * (1. - ks * .3) * step(-.02, W.y); c.rgb *= mix(1., .46, kWet); alb = c.rgb * (1. - kIn * .35); gTx.a = c.a; gH = clamp(h, 0., 1.) * .75; kO = n; }`,
  rough: " roughnessFactor = mix(roughnessFactor, .16, kWet * .9);",
  edit: (sh, L: Look) => {
    const s = L.surfaces; Object.assign(sh.uniforms, { uStoneC: { value: s.kaan.map }, uStoneN: { value: s.kaan.normal }, uRootC: { value: s.wroot.map }, uRootN: { value: s.wroot.normal }, uSandC: { value: s.sand.map }, uSandN: { value: s.sand.normal } }); under(sh);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aA, aB; varying vec4 vA, vB;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvA = aA; vB = aB;");
    sh.fragmentShader = sh.fragmentShader.replaceAll("PICK", L.tier === "pc" ? ".05" : ".17").replace("#include <normal_fragment_maps>", "{ vec3 kn = normalize(kN + kO * mix(1.2, .6, kWet)); normal = normalize((viewMatrix * vec4(kn, 0.)).xyz); }")
      // (the map knows how much light comes to a place, the relief turns towards or away from where it comes from: the open sky over the pool)
      .replace("irradiance += li;", `{ vec3 op = normalize(vec3(${CEN.x.toFixed(1)}, 5.5, ${CEN.z.toFixed(1)}) - vW); op = normalize(mix(vec3(0., 1., 0.) + kN * .3, op * vec3(1., .6, 1.) + vec3(0., .5, 0.), smoothstep(7.6, 6.8, distance(vW.xz, vec2(${CEN.x.toFixed(1)}, ${CEN.z.toFixed(1)}))))); vec3 kn = normalize(kN + kO * 1.2); li *= clamp((.52 + .62 * dot(kn, op)) / (.58 + .62 * dot(kN, op)), .25, 1.9); } li = 1.28 * pow(li, vec3(.76)); { /* (the sun on the water plays on the stone over it) */ float r = distance(vW.xz, vec2(${CEN.x.toFixed(1)}, ${CEN.z.toFixed(1)})), up = vW.y - .04, f = smoothstep(7.4, 6.6, r) * smoothstep(.0, .12, up) * exp(-up * .55) * clamp(.35 - kN.y * .8 + .3, 0., 1.); if (f > .01) { float a = atan(vW.z - (${CEN.z.toFixed(1)}), ${CEN.x.toFixed(1)} - vW.x) * 6.4; vec2 q = vec2(a, up * 1.5 + a * .1); float n = texture2D(uRip, q * .21 + vec2(.013, -.021) * uPT).b * texture2D(uRip, q * .27 + vec2(-.017, -.012) * uPT + .4).b; li += vec3(.62, .95, .80) * n * f * 5.5 * smoothstep(-4., 3., vW.x - (${CEN.x.toFixed(1)}) + 5.); } } irradiance += li;`)
      // (inside the cave, the cleft and the pit: the grotto's own soft light comes up)
      .replace("#include <opaque_fragment>", `{ float up = smoothstep(1.7, -.5, vW.y), gl = kIn * up * (.8 + .2 * sin(uPT * .9 + vW.y * 2. + vW.z)); outgoingLight *= mix(vec3(1.), vec3(.16, .20, .20), kIn); outgoingLight += diffuseColor.rgb * vec3(.10, .88, 1.05) * gl * gl * (.55 + .9 * gH) * 1.5; }\n#include <opaque_fragment>`);
  } } };
void SEA_GLSL; void KARST;
