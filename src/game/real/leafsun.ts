// Spots of sun between leaves, on people. Where the street's shade is drawn without them, they are painted on the paving (town/patina.ts, "sun");
// whoever stands there gets the same spots: each point of a body looks where the ray that meets it would reach the ground, and asks the same pattern.
import * as THREE from "three";
import { SUN } from "./light";

const MOST = 8;
/** x from, z from, x to, z to; the pattern's seed and how many spots there are */
const areas: { value: THREE.Vector4[] } = { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, how: { value: THREE.Vector2[] } = { value: Array.from({ length: MOST }, () => new THREE.Vector2()) }, many = { value: 0 };
export const leafSunU = { uLeafR: areas, uLeafK: how, uLeafN: many };
/** Another sheet of such spots; sheets of the same kind that touch become one (so a town that is built twice has them once). */
export function leafSunAt(x0: number, z0: number, x1: number, z1: number, seed: number, n: number) {
  for (let i = 0; i < many.value; i++) { const a = areas.value[i], k = how.value[i]; if (k.x !== seed || k.y !== n || x0 > a.z + 1 || x1 < a.x - 1 || z0 > a.w + 1 || z1 < a.y - 1) continue; a.set(Math.min(a.x, x0), Math.min(a.y, z0), Math.max(a.z, x1), Math.max(a.w, z1)); return; }
  if (many.value < MOST) { areas.value[many.value].set(x0, z0, x1, z1); how.value[many.value++].set(seed, n); }
}
/** All of them as numbers (for the town that is built beside the page, town/lists.ts); with `l`: these and no others. */
export function leafSuns(l?: number[][]): number[][] {
  if (l) { many.value = 0; for (const [x0, z0, x1, z1, seed, n] of l) { areas.value[many.value].set(x0, z0, x1, z1); how.value[many.value++].set(seed, n); } }
  return areas.value.slice(0, many.value).map((a, i) => [a.x, a.y, a.z, a.w, how.value[i].x, how.value[i].y]);
}
/** `leafSun(w)`: how much sun comes through to the point w of the world (0 to 1). The pattern is patina.ts's (kind 13), without what only a flat sheet needs. */
export const LEAFSUN = `uniform vec4 uLeafR[${MOST}]; uniform vec2 uLeafK[${MOST}]; uniform float uLeafN;
  float lh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float ln2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lh(i), lh(i + vec2(1., 0.)), f.x), mix(lh(i + vec2(0., 1.)), lh(i + 1.), f.x), f.y); }
  float leafSun(vec3 w){ if (uLeafN < .5) return 0.; vec2 p = w.xz - vec2(${(SUN.x / SUN.y).toFixed(4)}, ${(SUN.z / SUN.y).toFixed(4)}) * max(0., w.y - .16), k = vec2(-1.);
    for (int i = 0; i < ${MOST}; i++) { if (float(i) >= uLeafN) break; vec4 r = uLeafR[i]; if (p.x > r.x && p.y > r.y && p.x < r.z && p.y < r.w) k = uLeafK[i]; } if (k.y < 0.) return 0.;
    vec2 u = vec2(dot(p, vec2(.80, .60)) * .60, dot(p, vec2(-.60, .80))) + k.x; float open = ln2(u * .62) * .55 + ln2(u * 1.7 + 7.) * .45, many = k.y >= 1. ? k.y - 1. : k.y * .8, lit = 0.;
    for (int i = 0; i < 4; i++) { float fi = float(i), z = i == 0 ? 2.3 : i == 1 ? 3.6 : i == 2 ? 5.7 : 8.3, ca = cos(fi * 1.9), sa = sin(fi * 1.9); vec2 o = mat2(ca, sa, -sa, ca) * u * z + fi * 13.7, id = floor(o), f = fract(o) - .5; float h = lh(id), r = .16 + .30 * lh(id + 3.3); vec2 c = (vec2(lh(id + 5.1), lh(id + 8.7)) - .5) * (1. - 2. * r); lit += (1. - smoothstep(r - .2, r + .1, length(f - c))) * step(h, smoothstep(.36, .74, open + many * .34 - .17) * .92) * (.62 + .38 * lh(id + 1.7)); }
    float gap = smoothstep(.62, .76, ln2(u * 1.3 + 21.) * .45 + ln2(u * 3.9) * .32 + ln2(u * 9.) * .23 + many * .10); return clamp(max(lit, gap), 0., 1.) * smoothstep(.02, .3, many); }`;
