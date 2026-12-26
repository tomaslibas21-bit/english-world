// Floors that mirror softly, as every photograph of a shop shows them: polished cement and waxed clay tiles. The windows, the lamps and the walls in them come from the room's own picture
// (materials.ts `boxed`); counters, shelves and racks are too near for that (they would stand in the wrong place), so the floor is told where the large ones are and in what colour, and their
// blurred image hangs under them, sharper where they touch it. No triangles, no picture more: a few lines for each point of the floor, on phones too. Any room can have one:
//   const F = polished("cemento", "tienda", [[-5, -3.3, -1, -2.3, 1.05, hex("#c8604a")], …]); floor(R, F, { tint: … });
import { MORE, type Def } from "../materials";
import type { RGB } from "./set";

/** Something large on the floor: from x, z to x, z (m), its height, its colour as one sees it from the floor; `from`: where it begins above the floor (a table's top). */
export type Stands = [number, number, number, number, number, RGB, number?];
const f = (v: number) => v.toFixed(3), v3 = (x: number, y: number, z: number) => `vec3(${f(x)}, ${f(y)}, ${f(z)})`;
/** What stands in the floor, as light that comes from there: rgb and how much of it covers. */
const image = (S: Stands[]) => `
  void inFloor(inout vec4 s, vec3 o, vec3 d, float ro, vec3 lo, vec3 hi, vec3 c){ vec3 a = (lo - o) / d, b = (hi - o) / d, m = min(a, b), M = max(a, b); float t0 = max(0., max(m.x, max(m.y, m.z))), t1 = min(M.x, min(M.y, M.z)), w = .02 + ro * (.10 + .9 * t0), k = smoothstep(-.35 * w, w, t1 - t0) * step(0., t1); s = vec4(mix(c, s.rgb, s.a), s.a + k * (1. - s.a)); }
  vec4 standsIn(vec3 o, vec3 d, float ro){ vec4 s = vec4(0.); d = normalize(d + vec3(1.3e-4, 2e-4, 1.1e-4)); ${S.map(([x0, z0, x1, z1, h, c, y0]) => `inFloor(s, o, d, ro, ${v3(x0, y0 ?? 0, z0)}, ${v3(x1, h, z1)}, ${v3(...c)});`).join(" ")} return s; }`;
/** `shine`: how much stronger than plain light it mirrors (the picture of a room knows no lamps brighter than white; `env` counts for nothing where a scene has its own surroundings). */
const KINDS: Record<string, { def: Def; shine: number; alb: string; rough: string }> = {
  // cement laid by hand years ago and polished since: warm clouds of brown and grey, darker where oil and coffee went in, the arcs of the trowel, fine scratches
  cemento: { def: { surf: "concreto", special: "floor", rough: 0.62, env: 1.5 }, shine: 1.2, alb: `{ vec2 q = vW.xz, w = q + (vec2(mn(q * 1.3), mn(q * 1.3 + 17.)) - .5) * 1.2; float c1 = mn(w * .42 + 3.) * .5 + mn(w * 1.1 + 5.) * .3 + mn(w * 2.9 + 9.) * .2, c2 = mn(w * 5.7 + 2.) * .6 + mn(q * 14.) * .4, g = mn(q * 47.) * .5 + mn(q * 101.) * .5;
    alb = mix(alb, vec3(dot(alb, vec3(.33))), .4) * mix(vec3(.94, .93, .90), vec3(1.10, .97, .81), smoothstep(.32, .68, c1)) * (.70 + .36 * c1 + .24 * c2 + .09 * g);
    alb *= 1. - .26 * smoothstep(.60, .78, mn(w * .75 + 23.) * .6 + mn(w * 3.1 + 7.) * .4); alb = mix(alb, alb * vec3(1.16, 1.14, 1.12), .6 * smoothstep(.58, .74, mn(w * .6 + 41.) * .55 + mn(w * 2.3 + 1.) * .45));
    vec2 cl = floor(q*.62), fc= (fract(q * .62) - vec2(mh(cl + 2.), mh(cl + 8.))) / .62; float R=length(fc), an=R>0.?atan(fc.y,fc.x):0.; alb *= 1. - .055 * smoothstep(.35, .9, mn(vec2(R * 34., an * 1.2 + mh(cl) * 9.))) * smoothstep(-1.1,-.5,-R);
    vec2 r2 = mat2(.82, .57, -.57, .82) * q; alb *= 1. + .10 * smoothstep(.86, .93, mn(r2 * vec2(2.1, 88.))) - .10 * smoothstep(.87, .93, mn(r2.yx * vec2(1.6, 71.) + 9.)); }`,
    rough: `{ vec2 q = vW.xz; roughnessFactor = clamp(.17 + .30 * mn(q * .9 + 3.) * mn(q * 3.7 + 8.) + .07 * mn(q * 21.) + (roughnessFactor - .3) * .35, .13, .7); }` },
  // clay tiles waxed for thirty years: the wax has pooled in some and gone from others, so each mirrors differently
  encerado: { def: { surf: "barro", special: "floor", rough: 0.42, env: 1.5 }, shine: 1.9, alb: `{ alb = mix(vec3(dot(alb, vec3(.33))), alb, .93) * (.84 + .30 * mn(vW.xz * .8 + 3.) + .10 * mn(vW.xz * 7.)); alb *= 1. - .22 * smoothstep(.6, .8, mn(vW.xz * 1.9 + 21.) * .6 + mn(vW.xz * 6.3) * .4) * step(.3, gH); }`,
    rough: `{ float w = mh(tId * .37 + 4.4); roughnessFactor = mix(.72, clamp(.15 + .13 * w * w + .10 * mn(vW.xz * 2.7) + .05 * mn(vW.xz * 23.) + (roughnessFactor - .25) * .25, .13, .6), smoothstep(.35, .6, gH)); }` },
};
/** A floor's material of its own for one room: `kind` (KINDS), a name for the room, and what stands on it. */
export function polished(kind: "cemento" | "encerado", room: string, S: Stands[]): string {
  const K = KINDS[kind], name = `${kind}-${room}`; let sum = 0; for (const c of image(S)) sum = (sum * 31 + c.charCodeAt(0)) | 0;
  MORE[name] = { ...K.def, more: { key: `${name}${sum}${K.shine}:`, head: image(S), alb: K.alb, rough: K.rough, edit: (sh) => { const at = "float so = clamp("; if (!sh.fragmentShader.includes(at)) return;
    sh.fragmentShader = sh.fragmentShader.replace(at, `{ vec3 rf = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix); rf.y = max(rf.y, .02); vec4 st = standsIn(vW, rf, material.roughness); iMir = st; } ${at}`).replace("material.roughness) * so;", `material.roughness) * so * ${K.shine.toFixed(2)} * (1. - iMir.a) + iMir.rgb * li * .31 * iMir.a;`).replace("void main() {", "vec4 iMir = vec4(0.);\nvoid main() {"); } } };
  return name;
}
