// Cloth that stands in the town and moves in the wind (kit.ts `sway`, the material "cloth+"): how it swings and folds, what is cut out of a plain piece on a
// washing line, and how its light goes along.
import type * as THREE from "three";
import { SUN } from "./light";
import { GUST_GLSL } from "./wind";

/** Cloth in the wind (kit.ts `sway`): it leans in the gusts that go through the town (wind.ts), swings from where it hangs, each piece at its own pace,
 *  folds run down through it, and in a hard gust its free edge flaps; the light goes along with the folds. */
export const SWAY = `${GUST_GLSL} uniform float uTime; attribute vec4 aSway, aSwing, aCut; varying vec4 vCut; varying float vBeat; float gSway; vec3 gAlong;
  float swayAt(vec2 w, float a, float h, float wd){ float t = uTime, q = dot(w, vec2(.75, .5)), s = aSwing.z * 6.283, g = gustAt(w, t), p = .85 + .4 * fract(aSwing.z * 7.3);
    float swing = sin(t * 2.3 * p + s - q * .35) * .55 + sin(t * 1.37 * p + s * 1.7) * .3, flap = g * g * h * h * (sin(h * 6.3 - t * 10.3 * p + a * 5.1 + s) * .20 + sin(h * 9.1 - t * 14.7 + a * 8.3 + s * 3.) * .11), folds = sin(h * 5.2 - t * 4.1 + a * 4.3 + s) * .24 + sin(h * 3.1 - t * 2.9 - a * 7.9 + s * 2.) * .17;
    return aSwing.x * (h * sqrt(h) * (wd * g * (.35 + 1.05 * g) + swing * (.12 + .75 * g)) + h * folds * (.2 + 1.2 * g) + flap) + step(.05, aCut.z) * (sin(a * 15. + s * 3.) * .5 + sin(a * 27. + s * 5. + h) * .22) * .021 * (.25 + h); }`; // (the last: folds that washing always has)
/** (before the normal is used) */
const SWAY_N = `{ vec3 sD = aSway.xyz; bool up = sD.y > .5; float sH = aSwing.y * 3.984; gAlong = up ? vec3(.8, 0., .6) : vec3(-sD.z, 0., sD.x); float a = dot(position, gAlong), wd = up ? .4 : dot(sD, vec3(.83, 0., .55)); gSway = swayAt(position.xz, a, aSway.w, wd);
  float da = (swayAt(position.xz + gAlong.xz * .03, a + .03, aSway.w, wd) - gSway) / .03, dh = sH > 0. ? (swayAt(position.xz, a, aSway.w + .03, wd) - gSway) / (.03 * sH) : 0.; objectNormal = normalize(objectNormal - (gAlong * da - vec3(0., 1., 0.) * dh) * (dot(objectNormal, sD) < 0. ? -1. : 1.)); }`;
const SWAY_P = `vBeat = aSwing.z; vCut = vec4(aCut.xy, floor(aCut.z * 10. + .5), aCut.w * 2.); if (vCut.z > .5) transformed.y -= .022 * vCut.w * sin(aCut.x * 3.1416) * (1. - .6 * aCut.y); transformed += aSway.xyz * gSway; if (aSwing.y > 0.) transformed.y += gSway * gSway / (2. * max(.12, aSwing.y * 3.984 * aSway.w));`;

/** What hangs on the line, cut out of its piece: how solid it is at `q` (0 to 1 across, 0 to 1 down), and its pattern. */
const CUTS = `varying vec4 vCut; varying float vBeat; float cutAt(vec4 c){ if (c.z < .5 || c.z > 3.5) return 1.; float x = abs(c.x - .5), v = c.y, e;
    if (c.z < 1.5) { float body = x - .295 + .02 * sin(v * 3.1), slv = max(x - .5 + .10 * v, v - .40 + (x - .3) * .35); e = max(min(body, slv), (x - .08) * .2 - v); e = max(e, .5 - length(vec2(x * 3.6, v * 3.8 + .06)) * .9); e = max(e, v - .985); }
    else if (c.z < 2.5) { e = max(x - .36 - .05 * v, .035 + .03 * v - x - smoothstep(.36, .30, v)); e = max(e, v - .985); }
    else { e = x - mix(.24, .47, smoothstep(.12, 1., v)); e = max(e, .5 - length(vec2(x * 3.1, v * 3.4 + .05)) * .9); }
    float w = max(fwidth(e), .002); return clamp(.5 - e / w, 0., 1.); }
  vec3 cloths(vec3 c, vec4 q, float s){ float x = abs(q.x - .5), v = q.y; if (q.z > 3.5 && q.z < 4.5) { float b = smoothstep(.012, .0, abs(abs(v - .5) - .36) - .025) + smoothstep(.006, .0, abs(abs(v - .5) - .30) - .006); return mix(c, dot(c, vec3(.33)) > .4 ? vec3(.10, .24, .38) : vec3(.86, .83, .76), clamp(b, 0., 1.)); }
    if (q.z > .5 && q.z < 1.5) { float seam = smoothstep(.007, .002, abs(x - .295)) * .22 + smoothstep(.006, .002, abs(v - .955)) * .25; if (s > .55) c = mix(c, c * .45 + vec3(.42, .40, .36), step(.5, fract(v * 9.)) ); return c * (1. - seam); }
    if (q.z > 1.5 && q.z < 2.5) return c * (1. - .35 * smoothstep(.008, .002, abs(v - .07)) - .2 * smoothstep(.007, .002, abs(x - .2)) * step(.1, v));
    if (q.z > 2.5 && q.z < 3.5 && s > .35) { vec2 p = vec2(q.x * q.w, v * .8) * 13., i = floor(p); vec2 d = fract(p) - .5 - (vec2(mh(i), mh(i + 7.)) - .5) * .5; return mix(c, vec3(.92, .88, .78), smoothstep(.2, .14, length(d))); }
    return c * (1. - .25 * smoothstep(.008, .002, abs(v - .96)) * step(4.5, q.z)); }`;

/** Puts all that into the town's cloth (materials.ts). Its own shade on the card is that of the cloth at rest: so it looks for shade a little nearer to the sun
 *  than it hangs. Thin cloth lets some sun through. How solid each point is goes to the edges of what is cut out, so they are smooth. */
export function blow(sh: THREE.WebGLProgramParametersWithUniforms) {
  const near = `vec3(${SUN.toArray().map((x) => (x * 0.42).toFixed(3)).join(", ")})`;
  sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${SWAY}`).replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${SWAY_N}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${SWAY_P}`).replace("#include <shadowmap_vertex>", `#if defined( USE_SHADOWMAP )\nworldPosition.xyz += ${near};\n#endif\n#include <shadowmap_vertex>`);
  sh.fragmentShader = sh.fragmentShader.replace("float mn(vec2 p){", `${CUTS}\nfloat mn(vec2 p){`).replace("#include <opaque_fragment>", "diffuseColor.a = gCut;\n#include <opaque_fragment>").replace("void main() {", "float gCut;\nvoid main() {\ngCut = cutAt(vCut); if (gCut < .02) discard;").replace("float roughnessFactor =", "if (vCut.z > .5) diffuseColor.rgb = cloths(diffuseColor.rgb, vCut, vBeat); float roughnessFactor =").replace("farSun(vW, ", `farSun(vW + ${near}, `).replace("reflectedLight.directSpecular *= ws;", "reflectedLight.directSpecular *= ws;\n#if NUM_DIR_LIGHTS > 0\nreflectedLight.directDiffuse += directLight.color * saturate(-dot(geometryNormal, directLight.direction)) * diffuseColor.rgb * .38 * RECIPROCAL_PI * ws;\n#endif");
}
