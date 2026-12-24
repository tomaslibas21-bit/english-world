// Which animals there are: their colours, and how each kind is moved.
import type { Tier } from "../materials";
import type { Field } from "../person";
import { Herd, type Beast, type Kind, type Look } from "./zoo";
import { pose, still, type Pose, type Style } from "./legs";
import { creep, flit, lazy, scuttle, type Creep, type Flit, type Scuttle } from "./crawl";
import { calm, wingPose, type Fly, type Wing } from "./wings";

export interface Cage { name: string; herd: Herd; /** one of them for a look at it, `k`: which colours */ show(k: number): Beast; /** puts it into a pose (numbers of its kind of movement) */ pose(b: Beast, p: Record<string, number>, dt: number): void }
const col = (...c: string[]) => [...c.map((x) => parseInt(x.slice(1), 16))];
/** coat, dark, pale */
export const DOGS = [col("#7f6a52", "#2a211c", "#d9cdb8"), col("#2a2624", "#131110", "#a37a50"), col("#d5cab6", "#7d5a3c", "#e6dfd0"), col("#b39468", "#6e5238", "#ddd2bc")];
export const DOG: Style = { step: [0.74, 1.05], lift: 0.055 };
/** grey tabby with white, ginger, black, sand-coloured */
export const CATS = [col("#8d8272", "#2b2622", "#e8e2d6"), col("#c08a55", "#8a5126", "#ecdcc4"), col("#2a2726", "#181615", "#e6e1d8"), col("#b9a88c", "#7d684c", "#ece4d4")];
export const CAT: Style = { step: [0.40, 0.66], lift: 0.028, cat: true, tail: [-0.42, 0.12, 0.25, 0.05], seat: [0.42, 0.10, 0.10, 0.02] };
export const BIRDS: Record<string, { how: Wing; tints: number[][]; soft: [number, number, number] }> = {
  pigeon: { how: { step: 0.075, bob: 0.20, glide: 0.35, low: 0.020 }, tints: [col("#878d96", "#3a3d44", "#5c6a72"), col("#767c86", "#2d3037", "#4d5e66"), col("#a08778", "#5d463c", "#8a6f66"), col("#d9d7d2", "#6e6c6a", "#b9b9b4"), col("#4b4e55", "#26282c", "#3a4a50")], soft: [0.95, 0.22, 0.12] },
  grackle: { how: { step: 0.07, bob: 0.08, glide: 0.25, low: 0.016 }, tints: [col("#16181f", "#101117", "#1a1a2c"), col("#5b4636", "#33281f", "#8a7258")], soft: [0.9, 0.2, 0.09] },
  gull: { how: { step: 0.09, bob: 0.03, glide: 0.20, low: 0.026 }, tints: [col("#f1efea", "#7e858c", "#1d1f22"), col("#e9e4da", "#8b8378", "#2b2724")], soft: [0.95, 0.30, 0.15] },
  pelican: { how: { step: 0.14, bob: 0.02, glide: 0.10, tuck: [-0.75, 0.55, 0.75], low: 0.075 }, tints: [col("#7d7368", "#3a332d", "#e6dcc2"), col("#8a8278", "#443c35", "#efe8d6")], soft: [1, 0.72, 0.34] },
};
export const IGUANAS = [col("#5d5b50", "#23241f", "#8f8a78"), col("#77735c", "#34362c", "#a59d84"), col("#4b4f42", "#1b1d19", "#7d7a66")], CRABS = [col("#d9c8a4", "#a58d66", "#f0e8d6"), col("#cdbb99", "#8d7a5c", "#ebe2cf")];
/** the butterflies: 0 orange and black, 1 yellow, 2 black with a red band, 3 white */
export const MOTHS = [col("#d9731f", "#17120f", "#f1ece0"), col("#e8c63c", "#5b4a1a", "#f6eebc"), col("#1b1715", "#b8352a", "#e9dfa0"), col("#ece9df", "#4a463f", "#f6f4ee")];
const FEATHERS = `if (kd > 2.5 && kd < 3.5) { float a = vFu.y, s = vFu.x - .5, br = sin((a * 1.3 - abs(s) * .5) * 260.) * .5 + .5; c *= (.86 + .16 * br * (1. - smoothstep(.0006, .003, wide))) * (1. - .28 * smoothstep(.36, .5, abs(s))) ; c = mix(c, c * .55 + .05, smoothstep(.05, .015, abs(s)) * .55); }
  else if (kd > 9.5) { float r = 1. - smoothstep(.0010, .0055, wide * uHairs / 620.); vec2 q = vec2(vB.z + abs(vB.x) * .4, vB.y - vB.z * .28) * uHairs * vec2(.115, .175); q.y += .5 * mod(floor(q.x), 2.); vec2 f = fract(q); f.y -= .5; float d = length(vec2(f.x * .92, f.y * 1.15)); c *= mix(1., (.80 + .32 * smoothstep(.0, .42, f.x)) * (1. - .42 * smoothstep(.50, .60, d)), r * .85); gRel = r * smoothstep(.62, .40, d) * .0009; }
  else if (kd < .5) { float r = 1. - smoothstep(.0012, .005, wide); vec2 fq = vec2(vB.z * uHairs * .16, atan(vB.x, vB.y - .1) * 9.); fq.y += .5 * mod(floor(fq.x), 2.); vec2 fp = fract(fq) - .5; c *= 1. - .13 * r * smoothstep(.25, .55, length(fp * vec2(1., .8) + vec2(.2, 0.))); }`;
const LOOKS: Record<string, Look> = { dog: { fur: 0.0125, hairs: 900, eye: "#24130a", },
  // (stripes: across the flanks, rings round legs and tail, a line along the back, the M on the forehead)
  cat: { fur: 0.0125, hairs: 1150, eye: "#77742e", bare: "#b86a60", pink: "#c9737a", slit: true, coat: `{ vec3 w = vB + (vec3(n3(vB * 38. + vSeed), n3(vB * 38. + 7.), 0.) - .5) * .016; float body = smoothstep(.105, .135, vB.y), st = sin(w.z * 205. + w.y * 40. + sin(w.y * 60.) * .9), lg = sin(w.y * 300.), tl = smoothstep(-.165, -.185, vB.z), hd = smoothstep(.135, .155, vB.z) * smoothstep(.235, .255, vB.y), m = mix(mix(lg, st, body), sin(w.z * 175.), tl); m = mix(m, sin(abs(w.x) * 520. + w.y * 60. - 1.2), hd * smoothstep(.283, .296, vB.y)); float ridge = smoothstep(.010, .004, abs(w.x)) * smoothstep(.215, .225, vB.y) * (1. - hd); mk.r = clamp(mk.r * smoothstep(-.05, .55, m) * .9 + ridge * mk.r * .8, 0., 1.); }` },
  // (two dark bars over the folded wing; green and purple on the neck, changing with where one stands)
  pigeon: { hairs: 620, eye: "#c8641e", bare: "#84484a", horn: "#3c3633", coat: "if (vB.y < .19 && abs(vB.x) > .012 && kd > 9.5) { float s = vB.z - (vB.y - .15) * .55; mk.r = max(mk.r, .92 * max(smoothstep(.0035, .0015, abs(s + .044)), smoothstep(.0045, .002, abs(s + .078)))); }", more: FEATHERS + " if (kd < .5 && mk.g > .02) { float g = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); c = mix(c, mix(vec3(.045, .105, .080), vec3(.115, .060, .110), smoothstep(.25, .75, g + .25 * n3(vB * 60.))), min(1., mk.g) * .7); gGloss = mk.g * .25; } if (kd > 7.5 && kd < 8.5) c = vec3(.62, .60, .56);", rough: ".72", reach: undefined },
  grackle: { hairs: 620, eye: "#e8d060", bare: "#191716", horn: "#141312", more: FEATHERS + " if (kd < .5 || kd > 9.5 || (kd > 2.5 && kd < 3.5)) { float g = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); c += mix(vec3(.001, .004, .014), vec3(.011, .003, .014), g) * (1. + 1.2 * mk.g) * step(c.r, .06); gGloss = .42 * step(c.r, .08); }" },
  gull: { hairs: 420, eye: "#1c1512", bare: "#33201c", horn: "#3a1a16", more: FEATHERS, rough: ".7" },
  pelican: { hairs: 170, eye: "#cfc8a8", bare: "#4b4238", horn: "#8d8168", more: FEATHERS + " if (kd < .5 && vB.y > .655) c = mix(c, vec3(.78, .62, .28), .35 * smoothstep(.66, .69, vB.y));", rough: ".75" },
  // (scales in rows, larger under the belly; dark bands over the back and rings round the tail)
  iguana: { eye: "#7a5a2c", horn: "#2f2f28", bare: "#3a382f", rough: ".62", coat: "{ float bd = smoothstep(.35, .75, sin(vB.z * 74. + n3(vB * 40.) * 2.4) * .5 + .5); mk.r = clamp(mk.r * .55 + bd * .6, 0., 1.) * (1. - mk.g * .6); }", more: "if (kd > 3.5 && kd < 4.5) { float r = 1. - smoothstep(.0006, .0030, wide); vec2 q = vec2(vB.z * 260., atan(vB.x, vB.y - .06) * 15.); q.y += .5 * mod(floor(q.x), 2.); vec2 f = fract(q) - .5; float d = max(abs(f.x), abs(f.y) * .9 + abs(f.x) * .3); c *= mix(1., .74 + .42 * smoothstep(.52, .20, d), r); gRel = smoothstep(.50, .15, d) * .0007 * r; } if (kd > 4.5 && kd < 5.5) gGloss = .1;" },
  crab: { eye: "#0a0908", horn: "#b9a585", bare: "#c9b592", rough: ".45", more: "if (kd > 5.5 && kd < 6.5) { gRel = n3(vB * 1500.) * .00035; c *= .88 + .24 * n3(vB * 700.); }", reach: undefined },
  // (veins that run out from the body, a dark rim with pale spots; the light comes through)
  moth: { rough: ".85", more: "if (kd > 8.5 && kd < 9.5) { vec2 w = vec2(vFu.x * .04, vFu.y * .054 - .026); float e = clamp(vK.y / 3., 0., 1.), an = atan(w.y - .002, w.x), ve = smoothstep(.16, .05, abs(fract(an * 3.1 + .2) - .5) * (.4 + e)), rim = smoothstep(.74, .82, e + .05 * sin(an * 22.)); vec3 k = vC2; if (vSeed > 1.5 && vSeed < 2.5) { c = mix(vC1, vC2, smoothstep(.10, .06, abs(e - .62)) * step(.0, w.y)); c = mix(c, vC3, smoothstep(.05, .02, abs(e - .45)) * step(w.y, -.002)); } else { c = mix(vC1, k, max(ve * .85, rim)); float sp = smoothstep(.030, .018, abs(e - .88)) * smoothstep(.25, .1, abs(fract(an * 7.) - .5)); c = mix(c, vC3, sp); } if (vSeed > .5 && (vSeed < 1.5 || vSeed > 2.5)) c = mix(vC1 * (.9 + .15 * e), k, max(ve * .16, smoothstep(.93, .97, e) * .7)); }", reach: undefined } };
export function herd(zoo: Record<string, Kind>, name: string, tier: Tier, field: Field | undefined, most: number) { return new Herd(zoo[name], tier, field, most, LOOKS[name] ?? {}); }
export function cages(zoo: Record<string, Kind>, tier: Tier, field: Field | undefined): Cage[] {
  const out: Cage[] = []; if (zoo.dog) { const h = herd(zoo, "dog", tier, field, 4), P = still(); out.push({ name: "dog", herd: h, show: (k) => (h.all[k] ??= h.add({ tint: [...DOGS[k], k], soft: [1, 0.95, 0.42] })), pose: (b, p) => pose(b, { ...P, tail: 0.5, ...p } as Pose, DOG) }); }
  if (zoo.cat) { const h = herd(zoo, "cat", tier, field, 5), P = still(); out.push({ name: "cat", herd: h, show: (k) => (h.all[k] ??= h.add({ tint: [...CATS[k], k], soft: [1, 0.55, 0.24] })), pose: (b, p) => pose(b, { ...P, tail: 0.6, ...p } as Pose, CAT) }); }
  for (const [name, B] of Object.entries(BIRDS)) if (zoo[name]) { const h = herd(zoo, name, tier, field, 16), P = calm(); out.push({ name, herd: h, show: (k) => (h.all[k] ??= h.add({ tint: [...B.tints[k % B.tints.length], k], soft: B.soft })), pose: (b, p) => wingPose(b, { ...P, ...p, beat: (p.beat ?? 0) + (p.rate ?? 0) * p.t } as Fly, B.how) }); }
  if (zoo.iguana) { const h = herd(zoo, "iguana", tier, field, 8), P = lazy(); out.push({ name: "iguana", herd: h, show: (k) => (h.all[k] ??= h.add({ tint: [...IGUANAS[k % 3], k], soft: [1, 0.42, 0.2] })), pose: (b, p) => creep(b, { ...P, ...p } as Creep) }); }
  if (zoo.crab) { const h = herd(zoo, "crab", tier, field, 16); out.push({ name: "crab", herd: h, show: (k) => (h.all[k] ??= h.add({ tint: [...CRABS[k % 2], k], soft: [0.9, 0.09, 0.13] })), pose: (b, p) => scuttle(b, { v: 0, way: 0, low: 0, eat: 0, dare: 0, ...p } as Scuttle) }); }
  if (zoo.moth) { const h = herd(zoo, "moth", tier, field, 24); out.push({ name: "moth", herd: h, show: (k) => (h.all[k] ??= h.add({ tint: [...MOTHS[k % 4], k], soft: [0.3, 0.05, 0.06] })), pose: (b, p) => flit(b, { shut: 0, beat: 0, amp: 0, pitch: 0, roll: 0, ...p } as Flit) }); }
  return out;
}
