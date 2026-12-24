// What stands between the camera and the learner: things are cut open round the line of sight (`a`, `b`: materials.ts), people on it or right before the
// lens dissolve as a whole, in fine points (person.ts); their shade stays. Nothing of it while two people talk (`a.w` = 0).
import * as THREE from "three";
/** A walk with the camera behind the learner: what stands between `a` and `b` is left out, `a.w` metres round the line. `me`: the learner's feet (x, z) and how much of them is seen (1 = all: only where the camera can't get away from them it is less). */
export const SEE = { a: { value: new THREE.Vector4(0, 0, 0, 0) }, b: { value: new THREE.Vector3(0, 1, 0) }, me: { value: new THREE.Vector3(1e6, 1e6, 1) } };
const ON = 0.48, OFF = 0.62, NEAR = 1.08, FAR = 1.32; // (a narrow edge: nobody stands there half gone for long)
/** (a person is where their feet are: everything they wear goes with them) */
export const GONE_V = `uniform vec4 uSeeA; uniform vec3 uSeeB, uSeeMe; varying float vGone;
  float goneAt(vec2 p){ if (uSeeA.w <= 0.) return 0.; if (distance(p, uSeeMe.xy) < .36) return 1. - uSeeMe.z; vec2 c = uSeeA.xz, l = uSeeMe.xy - c; float st = clamp(dot(p - c, l) / max(dot(l, l), 1e-4), 0., 1.);
    return max((1. - smoothstep(${ON}, ${OFF}, distance(p, c + l * st))) * (1. - smoothstep(.7, .9, st)), 1. - smoothstep(${NEAR}, ${FAR}, distance(p, c))); }`;
export const GONE_F = "if (vGone > .004 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < vGone) discard;";
const st3 = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The same for what isn't painted as a person is (a cup, a guitar): 0 = there, 1 = gone. */
export function gone(x: number, z: number): number {
  const A = SEE.a.value, M = SEE.me.value; if (A.w <= 0) return 0; const lx = M.x - A.x, lz = M.y - A.z, st = Math.min(1, Math.max(0, ((x - A.x) * lx + (z - A.z) * lz) / Math.max(1e-4, lx * lx + lz * lz)));
  return Math.max((1 - st3(ON, OFF, Math.hypot(x - A.x - lx * st, z - A.z - lz * st))) * (1 - st3(0.7, 0.9, st)), 1 - st3(NEAR, FAR, Math.hypot(x - A.x, z - A.z)));
}
