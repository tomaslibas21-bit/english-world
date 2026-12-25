// How plants are lit and drawn: leaves from their pictures (the sun on them, through them, and what little light gets
// inside a crown), bark, and the soft change from one version of a plant to the next.
import * as THREE from "three";
import { SUN } from "../light";
import type { Sheet } from "./leaves";
import { BRUSH, CLOUDS, CLOUD_GLSL, SEE, looseMaterial, type Tier } from "../materials";
import type { SurfaceTextures } from "../surfaces";
import { WIND } from "./shape";

export interface Light { tier: Tier; time: { value: number }; /** the light over the ground (stage.ts), and where it lies */ field: THREE.Texture | null; at: THREE.Vector4 }
/** Every plant in the town carries four numbers: how much of it is drawn (`aI.x`, see `fadeGlsl`), how high its trunk is
 *  whitewashed (m), and its own shade of colour (brightness, warmth). */
export const OWN = "attribute vec4 aI;";
/** 1: all of it. 0 to 1: coming (that share of the points of a fine pattern), 0 to -1: going (the other points), so the two versions of a plant never cover the same point. */
export const fadeGlsl = "float dth = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (vOwn.x > 0. ? dth >= vOwn.x : dth < -vOwn.x) discard;";
/** (the whole town's shade is coarse: a plant asks a little nearer the sun, or it would lie in the shade of itself) */
export const NEARER = `vec3(${SUN.toArray().map((v) => (v * 0.3).toFixed(3)).join()})`;
/** Light that reaches a point from the sky and the ground: near the ground it comes from the picture worked out for the town, so a bush in a house's shade is as dim as the wall beside it. */
export const AMB_V = `uniform sampler2D uField; uniform vec4 uFieldAt; uniform float uFieldOn; varying vec4 vUp; varying vec4 vDn;
  void ambientAt(vec3 w){ vec2 u = (w.xz - uFieldAt.xy) * uFieldAt.zw; float on = uFieldOn * step(0., min(min(u.x, u.y), min(1. - u.x, 1. - u.y))) * (1. - smoothstep(2.2, 6.5, w.y)); u = clamp(u, 0., 1.); vec3 a = texture2D(uField, vec2(u.x, .008 + u.y * .484)).rgb, b = texture2D(uField, vec2(u.x, .508 + u.y * .484)).rgb; vUp = vec4(pow(a * a * 9.42, vec3(.88)), on); vDn = vec4(pow(b * b * 9.42, vec3(.88)), 1. - uCloudK * .0); }`;
export const AMB_F = "varying vec4 vUp; varying vec4 vDn;";
/** (`n`: the point's normal in the town) */
export const ambient = (n: string, ao: string) => `{ vec3 wn = ${n}; iblIrradiance = mix(iblIrradiance, mix(vDn.rgb, vUp.rgb, clamp(wn.y * .5 + .5, 0., 1.)), vUp.a); radiance *= mix(1., clamp(dot(vUp.rgb, vec3(.36)), .06, 1.), vUp.a) * ${ao}; iblIrradiance *= ${ao}; irradiance *= ${ao}; }`;
export const uniformsOf = (L: Light) => ({ uTime: L.time, uField: { value: L.field }, uFieldAt: { value: L.at }, uFieldOn: { value: L.field ? 1 : 0 }, uCloudAt: CLOUDS.at, uCloudK: CLOUDS.k, uSeeA: SEE.a, uSeeB: SEE.b, uBrush: BRUSH.at, uBrushOn: BRUSH.on });
/** Leaves make way for whoever goes through them: aside and down, the higher on their stalk (`h`, m above the root) the more, as far as an arm reaches. */
const BRUSHED = `uniform vec4 uBrush[6]; uniform float uBrushOn; vec3 brushed(vec3 w, float h){ if (uBrushOn < .5 || distance(w.xz, uBrush[0].xz) > 3.6) return vec3(0.); vec3 o = vec3(0.); float b = smoothstep(.0, .55, h); for (int i = 0; i < 6; i++) { vec4 q = uBrush[i]; vec2 d = w.xz - q.xz; float l = length(d), up = 1. - smoothstep(1.3, 2.1, w.y - q.y); float f = q.w * up * b * (1. - smoothstep(.22, .95, l)); d /= max(l, .05); o += vec3(d.x, -.62, d.y) * f * .5; } float m = length(o); return m > .64 ? o * .64 / m : o; }`;
/** (what stands between the camera and the learner is left out, as with the town's own things: materials.ts SEE) */
const SEE_U = "uniform vec4 uSeeA; uniform vec3 uSeeB;", see = (w: string) => `if (uSeeA.w > 0.) { vec3 sl = uSeeB - uSeeA.xyz; float st = clamp(dot(${w} - uSeeA.xyz, sl) / dot(sl, sl), 0., 1.); if (st < .94 && distance(${w}, uSeeA.xyz + sl * st) < uSeeA.w * (.84 + .1 * dth)) discard; }`;
const cloudV = "varying float vCloud;", cloudF = "varying float vCloud;";

/** `place`: GLSL that puts `transformed` somewhere else first (the lawns, grass.ts). */
export function leafMaterial(L: Light, sheet: Sheet, o: { rough?: number; head?: string; place?: string; own?: string; key?: string; uniforms?: Record<string, THREE.IUniform>; flat?: boolean } = {}): THREE.Material {
  return looseMaterial(L, { side: THREE.DoubleSide, roughness: o.rough ?? 0.5, envMapIntensity: 0.8, map: sheet.map, alphaTest: 0.42, alphaToCoverage: true }, (sh) => {
    Object.assign(sh.uniforms, uniformsOf(L), { uRelief: { value: sheet.relief } }, o.uniforms);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${CLOUD_GLSL} ${WIND} ${BRUSHED} ${o.own ?? OWN} attribute vec4 aCol; varying vec4 vLeaf, vOwn; ${AMB_V} ${cloudV} ${o.head ?? ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${o.place ?? ""}`)
      .replace("#include <project_vertex>", `vOwn = aI; vLeaf = vec4(aCol.rgb * aCol.rgb * 2. * vec3(1. + aI.w, 1., 1. - aI.w * .5) * aI.z, aCol.a); vec4 wP = vec4(transformed, 1.); vec3 foot = vec3(0.);
        #ifdef USE_INSTANCING
        wP = instanceMatrix * wP; foot = (modelMatrix * instanceMatrix[3]).xyz;
        #else
        foot = wP.xyz;
        #endif
        wP = modelMatrix * wP; ambientAt(wP.xyz); vCloud = cloudSun(wP.xz); wP.xyz += plantWind(transformed, normal, foot) + brushed(wP.xyz, ${o.flat ? "position.y * .3" : "wP.y - foot.y"}); vec4 mvPosition = viewMatrix * wP; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform sampler2D uRelief; float lfh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float lfn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lfh(i), lfh(i + vec2(1., 0.)), f.x), mix(lfh(i + vec2(0., 1.)), lfh(i + 1.), f.x), f.y); } uniform float uCloudK; float palm_ = 0.; ${SEE_U} varying vec4 vLeaf, vOwn; ${AMB_F} ${cloudF}`)
      .replace("#include <map_fragment>", `${fadeGlsl} if (dth > smoothstep(.62, .82, length(vViewPosition))) discard; ${o.flat ? "" : see("vFw")}
        float vd = length(vViewPosition), melt = smoothstep(7., 30., vd), bs = mix(-.55, -.30, melt); vec4 tx = texture2D(map, vMapUv, bs), rl = texture2D(uRelief, vMapUv, bs); float lvl = 0.; /* (near by a little sharper than is smooth, single leaves and not a sheet of green; from 7 to 30 m they melt into groups) */ bool plain = vMapUv.x + vMapUv.y < .0006; if (plain) { tx = vec4(1.); rl = vec4(.5, .5, 1., 0.); }
        { float cv = max(tx.a, .02); vec3 al = tx.rgb / cv; al = al * al * vLeaf.rgb; diffuseColor.rgb = max(vec3(0.), mix(vec3(dot(al, vec3(.3, .6, .1))), al, 1.17)); /* (as strong a green as on the photographs) */ palm_ = step(.5, vMapUv.x) * step(vMapUv.x, .625) * step(vMapUv.y, .25) * (plain ? 0. : 1.); /* (a palm's old fronds: straw and olive, not orange) */ { float pl = dot(diffuseColor.rgb, vec3(.35, .55, .1)), old = smoothstep(1.02, .80, diffuseColor.g / max(diffuseColor.r, .001)); diffuseColor.rgb = mix(diffuseColor.rgb, pl * mix(vec3(.92, 1.10, .34), vec3(1.16, .98, .52), old), palm_ * .6); } rl = clamp(rl / cv, 0., 1.); vec2 q = vMapUv * vec2(textureSize(map, 0)), a = dFdx(q), b = dFdy(q); lvl = max(0., .5 * log2(max(dot(a, a), dot(b, b))) + bs); diffuseColor.a = plain ? 1. : min(1., tx.a * (1. + mix(.07, .14, palm_) * lvl));
          /* (across a street a whole twig is only a dozen points wide and its leaves run into one flat patch with a smooth outline: there every leaf-wide spot gets its own tone and its own cover again) */ float few = plain ? 0. : smoothstep(2., 4., lvl) * .8 * (1. - palm_); if (few > 0.) { vec2 lq = vMapUv * vec2(8., 4.) * 5.; float l1 = lfn(lq + 3.), l2 = lfn(lq * 1.7 + 20.); diffuseColor.a = min(1., diffuseColor.a * mix(1., .30 + 1.25 * l1, few)); diffuseColor.rgb *= mix(1., .45 + 1.1 * l2, few); } }`)
      // (a palm's frond stays airy far off: there its cover is as thin as its picture, not cut out in one piece)
      .replace("#include <alphatest_fragment>", `float airy = step(${(4 / 8).toFixed(3)}, vMapUv.x) * step(vMapUv.x, ${(5 / 8).toFixed(3)}) * step(vMapUv.y, .25) * smoothstep(1., 2.6, lvl); float cut = smoothstep(alphaTest, alphaTest + max(fwidth(diffuseColor.a), 1e-4), diffuseColor.a); { /* (bougainvillea and vines near by: a card seen from its edge is only streaks, so it goes) */ float bo = step(vMapUv.x, .25) * step(.25, vMapUv.y) * step(vMapUv.y, .5) * smoothstep(14., 7., length(vViewPosition)); if (bo > 0.) { vec3 fn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); cut *= mix(1., step(dth * .22 + .20, abs(dot(fn, normalize(vViewPosition)))), bo); } } diffuseColor.a = mix(cut, min(1., tx.a * 1.25), airy); if (diffuseColor.a < .03) discard;`)
      // (a leaf is lit as part of its crown, whichever side is seen; its picture's relief bends that a little)
      .replace("#include <normal_fragment_begin>", `float faceDirection = 1.; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal, qx = dFdx(-vViewPosition), qy = dFdy(-vViewPosition), leafN = normalize(cross(qx, qy));
        ${o.flat ? "" : "if (!plain) { vec2 sx = dFdx(vMapUv), sy = dFdy(vMapUv); float dt = sx.x * sy.y - sx.y * sy.x; vec3 T = (qx * sy.y - qy * sx.y) * sign(dt), B = (qy * sx.x - qx * sy.x) * sign(dt); T /= max(length(T), 1e-9); B /= max(length(B), 1e-9); normal = normalize(normal + (T * (rl.x * 2. - 1.) + B * (rl.y * 2. - 1.)) * mix(1.0, .4, melt)); }"}`).replace("#include <normal_fragment_maps>", "").replace("farSun(vFw, vec3(0.))", `farSun(vFw + ${NEARER}, vec3(0.))`)
      .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
        float ao = .20 + .80 * vLeaf.a * (.42 + .58 * rl.z);
        #if NUM_DIR_LIGHTS > 0
        { float cs = dot(nonPerturbedNormal, directLight.direction), sd = mix(dot(leafN, directLight.direction), cs * .75, ${o.flat ? "0." : "plain ? 0. : mix(.38, .62, melt)"}), same = plain || ${o.flat ? "true" : "false"} ? 1. : smoothstep(-.1, .12, sd), gr = smoothstep(.9, 1.25, diffuseColor.g / max(diffuseColor.r, .001)); float deep = ${o.flat ? "1." : "plain ? 1. : mix(.42, 1.10, smoothstep(.08, .5, vLeaf.a * (.25 + .75 * rl.z)))"}; /* (leaves shade the leaves behind them) */ reflectedLight.directDiffuse *= mix(.18, 1.12, same) * deep; reflectedLight.directSpecular *= same * (.4 + .6 * ao);
          reflectedLight.directDiffuse += directLight.color * (1. - same) * (.72 + .78 * abs(sd)) * (1. - .34 * palm_) * deep * diffuseColor.rgb * mix(vec3(1.05, .88, .82), vec3(1.12, 1.2, .42), gr) * rl.w * RECIPROCAL_PI; reflectedLight.directDiffuse *= vCloud; reflectedLight.directSpecular *= vCloud; }
        #endif`)
      // (inside a crown it is dim and green)
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>\n${ambient("inverseTransformDirection(normal, viewMatrix)", "ao")}\niblIrradiance += vec3(.62, .72, .34) * (1. - ao) * mix(1., clamp(dot(vUp.rgb, vec3(.3)), .1, 1.), vUp.a); iblIrradiance *= vec3(1.04, 1., .6); /* (among leaves the light is yellow-green, not the sky's blue) */ radiance *= ao * (1. - .65 * palm_);`);
  }, `leaf${o.key ?? ""}${!!o.flat}`);
}

export function barkMaterial(L: Light, t: SurfaceTextures, kind: string): THREE.Material {
  return looseMaterial(L, { roughness: 1, envMapIntensity: 0.8, map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(1.1, 1.1) }, (sh) => {
    Object.assign(sh.uniforms, uniformsOf(L)); sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${CLOUD_GLSL} ${WIND} ${OWN} attribute vec4 aCol; varying vec4 vLeaf, vOwn; varying vec3 vAt; ${AMB_V} ${cloudV}`).replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = vNormalMapUv = uv * vec2(16., 100.);")
      .replace("#include <project_vertex>", `vOwn = aI; vLeaf = vec4(aCol.rgb * aCol.rgb * 2. * aI.z, aCol.a); vec4 wP = instanceMatrix * vec4(transformed, 1.); wP = modelMatrix * wP; vec3 foot = (modelMatrix * instanceMatrix[3]).xyz; vAt = vec3(wP.xz, aI.y - transformed.y * length(instanceMatrix[1].xyz)); ambientAt(wP.xyz); vCloud = cloudSun(wP.xz); wP.xyz += plantWind(transformed, normal, foot); vec4 mvPosition = viewMatrix * wP; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uCloudK; ${SEE_U} varying vec4 vLeaf, vOwn; varying vec3 vAt; ${AMB_F} ${cloudF} float bh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float bn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(bh(i), bh(i + vec2(1., 0.)), f.x), mix(bh(i + vec2(0., 1.)), bh(i + 1.), f.x), f.y); }`)
      .replace("#include <map_fragment>", `${fadeGlsl} ${see("vFw")}
        vec4 tx = texture2D(map, vMapUv); vec3 alb = tx.rgb * tx.rgb * vLeaf.rgb; float gH = texture2D(normalMap, vNormalMapUv).a; vec2 lp = vec2(vMapUv.x * 1.7, vMapUv.y * 1.3) + vAt.xy * .13; float li = bn(lp * 2.1) * .6 + bn(lp * 7.3) * .4;
        alb *= .8 + .4 * bn(lp * .9 + 3.); ${kind === "palm" ? "{ /* (the scars old fronds left: a dark step every hand's width, never quite level; far off they melt away) */ float sy = vMapUv.y * 9.5 + bn(vec2(vMapUv.x * .9, vMapUv.y * .8)) * 1.6, sf = fract(sy), sw1 = fwidth(sy); alb *= mix(1., .84 + .22 * smoothstep(.0, .34, sf) * smoothstep(1.04, .72, sf) * (.86 + .28 * bh(vec2(floor(sy), 3.))), 1. - smoothstep(.3, .8, sw1)); }" : ""} ${kind === "smooth" ? "alb = mix(alb, vec3(.36, .39, .31), smoothstep(.6, .68, li) * .55); alb = mix(alb, vec3(.12, .1, .075), smoothstep(.62, .75, bn(lp * 3.3 + 9.)) * .4);" : "alb = mix(alb, vec3(.27, .3, .22), smoothstep(.62, .76, li) * .4);"}
        if (vOwn.y > 0.) { float up = vOwn.y - vAt.z, edge = vAt.z + (bn(vec2(vMapUv.x * 1.3, 3.)) - .5) * ${kind === "ridged" ? ".26" : ".17"} + (bn(vMapUv * vec2(5., 9.)) - .5) * .05 - .16 * smoothstep(.72, .95, bn(vec2(vMapUv.x * 9., 7.))) * bn(vMapUv * vec2(3., .7)), worn = bn(vMapUv * vec2(6., 5.)) * .55 + bn(vMapUv * vec2(21., 17.)) * .35 + gH * ${kind === "ridged" ? "1.05 - .24 /* (on rough bark the lime stays on the plates and never got into the furrows) */" : ".25"} - .3 * smoothstep(.42, .02, up) * bn(vMapUv * vec2(4., 7.) + 5.); float w = smoothstep(0., .012, edge) * smoothstep(.36, .5, worn); alb = mix(alb, vec3(.74, .72, .66) * ${kind === "ridged" ? "(.44 + .62 * gH)" : "(.78 + .22 * gH)"} * (.7 + .3 * smoothstep(0., .5, up)), w); alb = mix(alb, vec3(.3, .25, .19), w * .55 * smoothstep(.3, .0, up + (bn(vMapUv * vec2(7., 3.)) - .5) * .25)); }
        diffuseColor.rgb = alb;`).replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(tx.a, .4, 1.);")
      .replace("#include <lights_fragment_begin>", "#include <lights_fragment_begin>\nfloat ao = (.2 + .8 * vLeaf.a) * (.66 + .34 * smoothstep(.1, .6, gH)); reflectedLight.directDiffuse *= vCloud; reflectedLight.directSpecular *= vCloud * .6;")
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>\n${ambient("inverseTransformDirection(normal, viewMatrix)", "ao")}`);
  }, "bark" + kind);
}

/** Lights a plain material as the plants are lit: by the light over the ground, with the clouds' shade. */
const lit = (L: Light, more?: (sh: THREE.WebGLProgramParametersWithUniforms) => void, up = false) => (sh: THREE.WebGLProgramParametersWithUniforms) => {
  Object.assign(sh.uniforms, uniformsOf(L)); sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${CLOUD_GLSL} ${AMB_V} ${cloudV} varying vec3 vAw;`).replace("#include <project_vertex>", "#include <project_vertex>\n{ vec3 w = (modelMatrix * vec4(transformed, 1.)).xyz; vAw = w; ambientAt(w); vCloud = cloudSun(w.xz); }");
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n${AMB_F} ${cloudF} varying vec3 vAw;`).replace("#include <lights_fragment_begin>", "#include <lights_fragment_begin>\nreflectedLight.directDiffuse *= vCloud;").replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>\n${ambient(up ? "vec3(0., 1., 0.)" : "inverseTransformDirection(normal, viewMatrix)", "1.")}`); more?.(sh);
};
/** Earth in a bed: soft-edged patches that lie on the ground, only where there is lawn (`map`: grass.ts). */
export const patchMaterial = (L: Light, t: THREE.Texture, map: THREE.Texture | null, at: { x: number; z: number; w: number; d: number }): THREE.Material => looseMaterial(L, { map: t, roughness: 1, envMapIntensity: 0.12, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }, lit(L, (sh) => { if (!map) return; sh.uniforms.uLawn = { value: map }; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uLawn;").replace("#include <map_fragment>", `#include <map_fragment>\n{ vec2 u = (vAw.xz - vec2(${at.x.toFixed(1)}, ${at.z.toFixed(1)})) / vec2(${at.w.toFixed(1)}, ${at.d.toFixed(1)}); diffuseColor.a *= smoothstep(.35, .65, texture2D(uLawn, vec2(u.x, 1. - u.y)).r); }`); }, true), "patch" + !!map);
export const solidMaterial = (L: Light, color: string): THREE.Material => looseMaterial(L, { color, roughness: 0.9, envMapIntensity: 0.4 }, lit(L), "solid");
