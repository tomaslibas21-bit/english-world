// One wind for everything: palms, trees, flags, washing, awnings, paper, ropes, bulbs, smoke, hair, and the dark patches on the sea. It blows from the sea
// into the town (`BLOWS`) in gusts that travel with it, 7 m a second: one sees a gust cross the square, first the palms at the promenade, then the
// stalls, the paper, the trees behind. A gust comes quickly and goes slowly; between two there is a lull. The same sum of a few waves on the
// graphics card (`GUST_GLSL`) and on the page (`gust`), so a flag and the cloth beside it feel the same gust.
import * as THREE from "three";

/** where it blows to (x, z), one metre long */
export const BLOWS: [number, number] = [0.8336, 0.5524];
export const GUST_SPEED = 7;
/** `gustAt(where (x, z), when)`: how hard it blows there now: 0.05 (a lull) to about 1.1 (a hard gust), 0.45 on average. */
export const GUST_GLSL = `
#ifndef REAL_GUST
#define REAL_GUST
float gustAt(vec2 w, float t){ float u = dot(w, vec2(.8336, .5524)) - 7. * t, v = dot(w, vec2(-.5524, .8336)); u += 5. * sin(v * .09 + t * .05) + 2.6 * sin(v * .21 - t * .11);
  float a = u * .10 + 1.2 * sin(v * .045 + t * .07), b = u * .23 + v * .06 + 1.9, c = u * .41 - v * .22 + t * .6; a -= .55 * sin(a); b -= .4 * sin(b);
  return max(.05, (.56 + .34 * sin(a) + .20 * sin(b) + .10 * sin(c)) * (.78 + .30 * sin(t * .083 + v * .01))); }
#endif
`;
const { sin, max } = Math;
export function gust(x: number, z: number, t: number): number {
  const v = x * -0.5524 + z * 0.8336, u = x * 0.8336 + z * 0.5524 - 7 * t + 5 * sin(v * 0.09 + t * 0.05) + 2.6 * sin(v * 0.21 - t * 0.11); let a = u * 0.1 + 1.2 * sin(v * 0.045 + t * 0.07), b = u * 0.23 + v * 0.06 + 1.9; const c = u * 0.41 - v * 0.22 + t * 0.6; a -= 0.55 * sin(a); b -= 0.4 * sin(b);
  return max(0.05, (0.56 + 0.34 * sin(a) + 0.2 * sin(b) + 0.1 * sin(c)) * (0.78 + 0.3 * sin(t * 0.083 + v * 0.01)));
}
/** The wind at a place (m/s), with its small swirls: for flags and whatever else is worked out on the page. */
export function windAt(t: number, x: number, z: number, out: THREE.Vector3): THREE.Vector3 {
  const g = gust(x, z, t), v = 0.9 + 6.4 * g, r = 0.22 * sin(t * 0.33 + z * 0.05) + 0.14 * sin(t * 1.07 + x * 0.21), c = Math.cos(r), s = sin(r);
  return out.set(v * (0.8336 * c + 0.5524 * s) + sin(t * 1.9 + x * 0.9) * 0.45, sin(t * 2.7 + x) * (0.2 + 0.4 * g), v * (0.5524 * c - 0.8336 * s) + Math.cos(t * 1.6 + z) * 0.6);
}
/** The wind's own clock: the town's (stage.ts sets it), so that what is worked out on the page and on the card agree. */
export const WIND_TIME = { value: 0 };
