// How everything in the grotto is lit: the light worked out beforehand (on the rock: a light map; in the air: a book of
// places, seen from six sides), the sun through the openings in the roof as it is now, a few lamps that come and go with
// the game (a stone that has been lit, a gate), what the feet of whoever walks there keep dark, and the air's own haze.
import * as THREE from "three";
import type { RoomInfo } from "./data";

/** Metres the sunlight moves in x and z for each metre it falls (tools/real/grotto/cave.py has the same). */
export const LEAN = [0.25, 0.10] as const;
export const SUN_DIR = new THREE.Vector3(-LEAN[0], 1, -LEAN[1]).normalize();
/** In the light map's units: the light on a white wall facing the sun. */
export const SUN_LIGHT = new THREE.Vector3(7.0, 6.1, 4.7).multiplyScalar(1 / Math.PI);
export const LIGHT_SCALE = 3.0, WATER = -0.05, LAMPS = 6, FEET = 7;

export interface Shared {
  uTime: { value: number }; uSunMap: { value: THREE.Texture }; uSunAt: { value: THREE.Vector4 }; uSunY: { value: THREE.Vector2 }; uSunOn: { value: number };
  uLamp: { value: THREE.Vector4[] }; uLampC: { value: THREE.Vector3[] }; uFeet: { value: THREE.Vector4[] }; uHaze: { value: number }; /** how wide the eyes stand open down here: everything is this much brighter */ uEV: { value: number }; /** how far the great tree has come into flower */ uHeart: { value: number }; uWalkMap: { value: THREE.Texture }; uWalkAt: { value: THREE.Vector4 }; uWalkY: { value: THREE.Vector2 };
  /** the hall upside down, as the water mirrors it (water.ts): the wet floor shines with it too */ uMirror: { value: THREE.Texture | null }; uMirrorM: { value: THREE.Matrix4 }; uMirrorOn: { value: number };
  /** where the sun strikes the water: its light plays on the walls round it (x, z, radius, strength) */ uPlay: { value: THREE.Vector4[] };
}
/** (a stand-in has to be a real depth picture too) */
const blankShadow = (r: THREE.WebGLRenderer) => { const t = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType), rt = new THREE.WebGLRenderTarget(4, 4, { depthTexture: t }), k = r.getRenderTarget(); t.compareFunction = THREE.LessEqualCompare; r.setRenderTarget(rt); r.clear(); r.setRenderTarget(k); return t; };
export function shared(r: THREE.WebGLRenderer): Shared {
  const none = blankShadow(r);
  return { uTime: { value: 0 }, uSunMap: { value: none }, uSunAt: { value: new THREE.Vector4(1e6, 1e6, 1, 1) }, uSunY: { value: new THREE.Vector2(20, 1 / 24) }, uSunOn: { value: 0 }, uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 1)) }, uLampC: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }, uFeet: { value: Array.from({ length: FEET }, () => new THREE.Vector4(0, -99, 0, 0.3)) }, uHaze: { value: 0.0075 }, uEV: { value: 6.6 }, uHeart: { value: 0 }, uWalkMap: { value: none }, uWalkAt: { value: new THREE.Vector4(1e6, 1e6, 1, 1) }, uWalkY: { value: new THREE.Vector2(3, 0.25) }, uMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 }, uPlay: { value: [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)] } };
}
export const roomUniforms = (t: THREE.Data3DTexture, r: RoomInfo) => ({ uRoom: { value: t }, uRoomO: { value: new THREE.Vector3(...r.o) }, uRoomS: { value: new THREE.Vector3(1 / (r.n[0] * r.s[0]), 1 / (r.n[1] * r.s[1]), 1 / (r.n[2] * r.s[2])) }, uRoomH: { value: r.n[1] } });

export const NOISE3 = `float gh1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh1(i), gh1(i + vec2(1., 0.)), f.x), mix(gh1(i + vec2(0., 1.)), gh1(i + vec2(1., 1.)), f.x), f.y); }`;
/** GLSL: `air6(W, N)` the light in the air on something facing N, `airMean(W)` from all round, `sunAt(W)`, `lamps(W, N)`. */
export const lightGlsl = (taps: number) => `
uniform highp sampler3D uRoom; uniform vec3 uRoomO, uRoomS; uniform float uRoomH; uniform float uTime, uHaze, uSunOn; uniform highp sampler2DShadow uSunMap; uniform vec4 uSunAt; uniform vec2 uSunY; uniform highp sampler2DShadow uWalkMap; uniform vec4 uWalkAt; uniform vec2 uWalkY; uniform vec4 uLamp[${LAMPS}]; uniform vec3 uLampC[${LAMPS}]; uniform vec4 uFeet[${FEET}];
const vec3 SUND = vec3(${SUN_DIR.toArray().map((v) => v.toFixed(6)).join(",")}), SUNL = vec3(${SUN_LIGHT.toArray().map((v) => v.toFixed(4)).join(",")});
// (a little steeper than it was written down: dark corners stay dark)
vec3 lit3(vec3 c){ c *= c; return c * c * ${(LIGHT_SCALE * 1.73).toFixed(2)}; }
vec3 face(vec3 q, float f){ float y = clamp(q.y * uRoomH, .5, uRoomH - .5) + 1.; return lit3(texture(uRoom, vec3(q.x, (f + y / (uRoomH + 2.)) / 6., q.z)).rgb); }
vec3 roomAt(vec3 W){ return clamp((W - uRoomO) * uRoomS, .002, .998); }
vec3 air6(vec3 W, vec3 N){ vec3 q = roomAt(W), n = N * N; return n.x * face(q, N.x > 0. ? 0. : 1.) + n.y * face(q, N.y > 0. ? 2. : 3.) + n.z * face(q, N.z > 0. ? 4. : 5.); }
vec3 airMean(vec3 W){ vec3 q = roomAt(W); return (face(q, 2.) + face(q, 3.)) * .5; }
float shadowAt(highp sampler2DShadow m, vec4 at, vec2 ys, vec3 W, float r){ vec2 l = (W.xz + vec2(${LEAN[0]}, ${LEAN[1]}) * W.y - at.xy) * at.zw + .5; if (l.x < 0. || l.y < 0. || l.x > 1. || l.y > 1.) return -1.; float z = (ys.x - W.y) * ys.y - .0022, s = 0.; const float ph = .6; /* (the same few places every time: a pattern of its own in every pixel would swim as one walks) */
  for (int i = 0; i < ${taps}; i++) { float a = float(i) * 2.39996 + ph, q = sqrt((float(i) + .5) / ${taps}.) * r; s += texture(m, vec3(l + vec2(cos(a), sin(a)) * q * at.zw, z)); } return s / ${taps}.; }
float sunAt(vec3 W){ if (uSunOn < .5) return 0.; float s = shadowAt(uSunMap, uSunAt, uSunY, W, .012 * clamp(14. - W.y, 2., 14.) * .55); if (s <= 0.) return 0.; float w = shadowAt(uWalkMap, uWalkAt, uWalkY, W, .012); return s * (w < 0. ? 1. : w); }
vec3 lamps(vec3 W, vec3 N, vec3 V, float gloss, inout vec3 spec){ vec3 s = vec3(0.); for (int i = 0; i < ${LAMPS}; i++) { vec3 d = uLamp[i].xyz - W; float r = uLamp[i].w, k = dot(d, d); if (k > r * r) continue; float l = sqrt(k); d /= l; float f = 1. - k / (r * r); f = f * f / (k * .9 + .25); s += uLampC[i] * f * clamp(dot(N, d) * .8 + .2, 0., 1.); float h = max(dot(N, normalize(d + V)), 0.); spec += uLampC[i] * f * pow(h, 60.) * gloss; } return s; }
/** what stands there keeps the light off the floor round its feet */
float feet(vec3 W, vec3 N){ float k = 1.; for (int i = 0; i < ${FEET}; i++) { vec4 f = uFeet[i]; vec3 d = W - f.xyz; float a = dot(d.xz, d.xz) / (f.w * f.w), up = d.y / (f.w * 2.4); if (a < 12. && up > -1. && up < 3.) k *= 1. - (i < 3 ? .62 : .76) * exp(-a * .85 - max(up, 0.) * max(up, 0.) * 2.); } return k; }
/* (the first hall, under the sky's eye: warm light, clear dark air) */ float hall(float z){ return smoothstep(-47., -41., z); }
vec3 hazed(vec3 c, vec3 W){ vec3 d = W - cameraPosition; float l = length(d), k = 1. - exp(-l * uHaze); vec3 a = airMean(cameraPosition + d * .45) ${taps > 9 ? "* .5 + airMean(cameraPosition + d * .8) * .5" : ""}; return mix(c, a * mix(vec3(.62, .84, .86), vec3(.56, .56, .42), hall(W.z)), k * mix(1., .58, hall(W.z))); }`;
export const OUT_GLSL = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
