// Draws a room of the realistic look: its shapes with their light map, the sun through its windows, the street behind them,
// reflections, lamps, turning fans, and the light for whoever walks about in it. What is in a room is in its own file
// (cafe.ts …); index.ts knows them all. Loaded when the learner comes near the door.
import { Steam } from "../games/small";
import { touches, Touches } from "../touch";
import * as THREE from "three";
import { loose, still } from "../squeeze";
import { SUN_COLOR, TOWN_SUN, SUN } from "../light";
import { looseMaterial, materials, paneMaterial, surfacesFor, vesselMaterial, type Look, type Tier } from "../materials";
import { fieldOf, type Field } from "../person";
import { carved, pixels } from "../six";
import type { Ground } from "../play";
import { freeSurfaces, paintSurfaces } from "../surfaces";
import type { Face } from "../town/plan";
import { goodsSheet } from "./goods";
import OPEN from "./exposure.json"; // (how much further the eye opens in each room than its own say: tools/real/expose.mjs measures it)
import { photosReady } from "./photos";
import { PARK, SEA } from "./park";
import WHITE from "./white.json"; import SUNS from "./sun.json"; // (how far it gets used to the yellow of the light there: the same program)
import plans from "./plans.json";
import { Block } from "./block";
import { RoomSet, type RoomSpec, type Side } from "./set";
import { roomWear } from "./wear";
import { grimeOf } from "./grime";
import { glance } from "../glance";
import { THRIFT, brief, sheetOnce, slim, thinShadow } from "../thrift";

/** How light people are in a room, at most: its middle light times how far the eye is open. (In some rooms the eye is wide open because walls and floor are drawn with less contrast
 *  than people are: in Dan's house everybody was three times as light as on the photograph, white faces, white shirts. In the café it is 1.6, at the bus station 1.2.) */
const LEVEL = 1.8;
function level(field: THREE.Texture, eye: number, most: number) { const p = pixels(field), n = p.w * Math.round(p.h / 6), v = new Float32Array(n), l = (o: number) => (p.d[o] ** 2 * 0.3 + p.d[o + 1] ** 2 * 0.55 + p.d[o + 2] ** 2 * 0.15) / 65025; for (let i = 0; i < n; i++) { for (let k = 0; k < 6; k++) v[i] += (l((k * n + i) * 4) * Math.PI * ROOM_LIGHT) ** 0.88 / 6; } v.sort(); return Math.min(1, most / (v[n >> 1] * eye)) ** (1 / 0.88); }
/** The room's light map holds the square root of light / this; its field too. */
export const ROOM_LIGHT = 0.8;
/** How far the film's eye opens indoors (1.2 in the street). */
export const EXPOSURE = 4.2;
/** How much further apart light and dark are drawn than the light map has them (a power on what is above and below the room's middle):
 *  light that has been round a white room four times is as good as even, and even light is what a drawing of a house has, not a house. */
export const DEEP = 0.35;
/** The middle of a room's light: what its light map has on average, places without light left out. */
function middle(t: THREE.Texture | null): number {
  const c = document.createElement("canvas"), n = 64; c.width = c.height = n; const x = c.getContext("2d", { willReadFrequently: true }); if (!t || !x) return 1;
  try { x.drawImage(t.image as CanvasImageSource, 0, 0, n, n); } catch { return 1; } const d = x.getImageData(0, 0, n, n).data; let s = 0, k = 0; for (let i = 0; i < d.length; i += 4) { const [r, g, b] = [d[i], d[i + 1], d[i + 2]].map((v) => (v / 255) ** 2), l = 0.3 * r + 0.55 * g + 0.15 * b; if (l > 0.0012) { s += Math.log(l); k++; } }
  return k ? Math.exp(s / k) * Math.PI * ROOM_LIGHT : 1;
}
/** Where a house's front looks, as headings go (0 = +z). */
export const TURN: Record<Face, number> = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };
/** The sun as this room's walls see it. */
const sunIn = (face: Face) => TOWN_SUN.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -TURN[face]);
/** The sun in a room: the town's, or (sun.json, found by tools/real/suns.py) from where it lays patches of light on the part of the floor one sees from the door: nobody compares the two, and every photograph of a room lives on them. */
export const sunOf = (spec: { id: string; face: Face }) => { const s = (SUNS as unknown as Record<string, [number, number, number] | undefined>)[spec.id]; return s ? new THREE.Vector3(...s) : sunIn(spec.face); };
export interface Plan { w: number; d: number; spawn: { x: number; z: number; rot: number }; exit: { x: number; z: number }; boxes: (number | string)[][]; rounds: number[][]; npcs: { npc: string; x: number; z: number; rot: number; ax?: number; az?: number; sit?: boolean; seat?: number; name?: string }[]; people: { x: number; z: number; rot: number; sit?: number; carry?: string; phone?: boolean; busy?: string; run?: number; chat?: number }[] }
export const PLANS = plans as unknown as Record<string, Plan>;
/** Where the pictures of a room are: its light, the light for people, and what one sees from its windows. */
export interface RoomAssets { light: string | null; field: string | null; view: (s: Side) => string }
export interface RoomStage {
  id: string; spec: RoomSpec; /** how light it is in the middle; how much further apart its light and dark are drawn */ deep: THREE.Vector2; plan: Plan; set: RoomSet; scene: THREE.Scene; group: THREE.Group; sun: THREE.Vector3; look: Look; field: Field | null; ground: Ground; exposure: number; /** how much narrower than the room's own say its eye is (exposure.json) */ open: number; /** how far the eye gets used to the yellow of its light, 0 to 1 (white.json; light.ts `adapted`) */ white: number; size: number; tris: number;
  /** what stands between a face and the camera in a talk */ block: Block;
  /** nobody asks its shapes for anything any more: they stay on the card only */ settle(): void; /** the room takes over from the town (its sun, its light on people), and hands back */ enter(f?: Field): void; leave(f?: Field): void;
  /** whoever stands about: they are walked round */ people: { at: { x: number; z: number }[] }; update(dt: number): void; dispose(): void;
}
const load = (url: string, srgb = false) => new Promise<THREE.Texture | null>((ok) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (srgb) still(t); else loose(2, t); ok(t); }, undefined, () => ok(null)));

const AXES: Record<Side, { n: [number, number, number]; r: [number, number, number] }> = { front: { n: [0, 0, 1], r: [-1, 0, 0] }, back: { n: [0, 0, -1], r: [1, 0, 0] }, left: { n: [-1, 0, 0], r: [0, 0, -1] }, right: { n: [1, 0, 0], r: [0, 0, 1] } };
/** Where the pictures of the street were taken from (tools/real/views.mjs): `OFF` metres before the wall, at eye height. */
export const VIEW = { OFF: 1.2, Y: 1.75, LO: -Math.PI * 0.4, HI: Math.PI / 3, SCALE: 4 };
export const viewAt = (s: Side, w: number, d: number): [number, number, number] => { const { n } = AXES[s], h = (n[0] ? w : d) / 2 + VIEW.OFF; return [n[0] * h, VIEW.Y, n[2] * h]; };
/** A tree close by the window, for `trees` in a RoomSpec: whorls of leaves in four depths from so many metres outside on, each lit from above and dark below, trunk and boughs between them, the farther the softer, and the day behind. Nothing of it is a picture: it shifts as one walks and stirs a little. */
const LEAFAGE = (pc: boolean) => `
  float lh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float ln(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lh(i), lh(i + vec2(1., 0.)), f.x), mix(lh(i + vec2(0., 1.)), lh(i + vec2(1., 1.)), f.x), f.y); }
  float lm(vec2 p){ return ln(p) * .55 + ln(p * 2.3 + 7.) * .29 + ln(p * 5.1 + 3.) * .16; }
  vec4 leafage(vec3 d, float far) { vec3 c0 = cameraPosition - uAt; float up = max(dot(d, uN), .05); vec4 q = vec4(0.);
    for (int l = 0; l < 4; l++) { float L = float(l), D = far + 3.6 - L * 1.2, s = (D - dot(c0, uN)) / up; vec3 w = cameraPosition + d * s; vec2 p = vec2(dot(w - uAt, uR), w.y), sw = .012 * (L + 1.) * vec2(sin(uSway * .9 + p.y * .8 + L), sin(uSway * 1.3 + p.x * .7)); p += sw;
      float S = ${pc ? ".066 + .005 * L" : ".080 + .006 * L"}, blur = l == 0 ? .80 : l == 1 ? .62 : l == 2 ? .50 : .42; blur = max(blur, fwidth(p.x) / S * 1.3); vec2 g = p / S + L * 17.3, id = floor(g);
      /* (trunk and boughs: they lean, fork, and get thin upwards) */
      if (l < 3) { float k = L * 4.7, wob = .22 * sin(p.y * 1.3 + k) + .07 * sin(p.y * 4.1 + k * 2.), x0 = p.x - .30 * (l == 1 ? 1. : -1.) * (p.y - 1.) + wob, b = abs(mod(x0 + k, 3.3) - 1.65) - max(.012, .085 - .024 * p.y), x1 = p.x + .10 * sin(p.x * 3.7 + k) - p.y * (l == 1 ? .85 : -.72) + .12 * sin(p.y * 3.1 + k), f = abs(mod(x1 + k * 1.7, 2.6) - 1.3) - .016, e = .02 + .03 * blur; float br = max(smoothstep(e, -e, b), .8 * smoothstep(e, -e, f) * smoothstep(.45, .6, ln(p * 1.1 + k))); q = mix(q, vec4(mix(vec3(.030, .026, .018), vec3(.13, .11, .075), ln(p * vec2(9., 3.))) + .05 * (2. - L), 1.), br); }
      for (int i = ${pc ? "-1" : "0"}; i < 2; i++) for (int j = ${pc ? "-1" : "0"}; j < 2; j++) { vec2 o = ${pc ? "vec2(i, j)" : "vec2(i, j) - step(fract(g), vec2(.5))"}, k = id + o, r = vec2(lh(k + 3.1), lh(k * 1.7 + 8.4)), c = k + .5 + (r - .5) * ${pc ? ".8" : ".5"}, at = (c - L * 17.3) * S; float mass = lm(at * .95 + L * 5.1); if (mass < .41) continue;
        /* (they grow in whorls at the ends of twigs, each whorl a ball in the light: bright above, in its own shade below) */
        vec2 av = mat2(.84, -.54, .54, .84) * (at + .16 * vec2(ln(at * 2.1 + 5.), ln(at * 1.9 + 17.))), cw = av / vec2(.42, .37) + L * 3.3; cw.x += .5 * mod(floor(cw.y), 2.); vec2 ci = floor(cw), cr = vec2(lh(ci + 5.7), lh(ci * 1.3 + 2.9)), dv = (cw - ci - .5 - (cr - .5) * .55) * vec2(.42, .37) * mat2(.84, -.54, .54, .84); float rad = length(dv) / .22, dens = mass - (l == 0 ? .42 : .455 + .02 * L) - .10 * smoothstep(.55, 1.25, rad) * (.5 + r.y); if (dens < 0.) continue;
        float high = dv.y / .18 * .5 + .5, big = smoothstep(.36, .64, lm(at * .55 + 31. + L)), sun = smoothstep(.36, .92, high * .50 + (cr.x - .5) * .55 + (r.y - .5) * .30 + .62 * big - .10);
        float a = atan(dv.y + .05, dv.x) + (r.x - .5) * 1.1, ca = cos(a), sa = sin(a); vec2 e = mat2(ca, -sa, sa, ca) * (g - c); float len = ${pc ? ".86 + .34 * r.y" : ".74 + .22 * r.y"}, wd = ${pc ? ".27 + .11 * r.x" : ".23 + .09 * r.x"}, t = e.x / len, in1 = wd * (1. - t * t) * (1. - .25 * t) - abs(e.y), al = smoothstep(-blur, blur, in1) * smoothstep(1.35, 1., abs(t)); if (al < .01) continue;
        vec3 col = mix(mix(vec3(.010, .022, .006), vec3(.045, .085, .018), r.y), mix(vec3(.22, .33, .035), vec3(.92, .88, .22), r.x * r.x), sun); col *= mix(.62, 1.12, big); col *= .85 + .30 * smoothstep(-wd, wd, e.y * (r.x > .5 ? 1. : -1.)); if (r.x * r.y > .88) col = mix(col, vec3(.40, .32, .09), .5);
        /* (a thin leaf before the sky lets the light through) */ col = mix(col, vec3(.44, .54, .15), .55 * smoothstep(.10, .0, dens) * r.x); col = mix(col, vec3(.46, .54, .32), .34 - .10 * L); q = mix(q, vec4(col, 1.), al); } }
    return q; }`;
/** The glass of a window: the street behind it as it was photographed there, shifted as one moves (the ground is flat, the
 *  houses stand `far` metres off), and the room mirrored in it a little. */
function viewMaterial(tex: THREE.Texture | null, s: Side, w: number, d: number, far: number, gain: number, bright: { value: number }, box: NonNullable<Look["box"]>, trees = 0, time: { value: number } = { value: 0 }, pc = true, park = 0, sea = 0): THREE.Material {
  const { n, r } = AXES[s], m = new THREE.MeshStandardMaterial({ color: "#000000", roughness: 0.05, metalness: 0, envMapIntensity: trees ? 0.5 : 1 }); if (tex) { tex.anisotropy = 4; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; }
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { uView: { value: tex }, uAt: { value: new THREE.Vector3(...viewAt(s, w, d)) }, uN: { value: new THREE.Vector3(...n) }, uR: { value: new THREE.Vector3(...r) }, uFar: { value: far }, uGain: { value: tex ? gain * VIEW.SCALE : 0 }, uBright: bright, uSway: time }); void box;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <project_vertex>", "#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; uniform sampler2D uView; uniform vec3 uAt, uN, uR; uniform float uFar, uGain, uBright, uSway;" + (trees ? LEAFAGE(pc) : "") + (park ? PARK(pc) : "") + (sea ? SEA(pc) : ""))
      .replace("#include <emissivemap_fragment>", `{ vec3 d = normalize(vW - cameraPosition), o = cameraPosition - uAt; float tg = d.y < -1e-3 ? -(cameraPosition.y + .12) / d.y : 1e5, a = max(1e-4, dot(d.xz, d.xz)), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - uFar * uFar, tc = (-b + sqrt(max(b * b - a * c, 0.))) / a; vec3 q = normalize(o + d * min(tg, tc)); float az = atan(dot(q, uR), max(dot(q, uN), 1e-4)), el = asin(clamp(q.y, -1., 1.));
        float vu = az / ${Math.PI.toFixed(6)} + .5, vv = (el - (${VIEW.LO.toFixed(5)})) / ${(VIEW.HI - VIEW.LO).toFixed(5)}; vec3 v = texture2D(uView, vec2(vu, vv)).rgb; float un = smoothstep(.07, .02, vv); if (un > 0.) v = mix(v, (texture2D(uView, vec2(.3, .05)).rgb + texture2D(uView, vec2(.43, .05)).rgb + texture2D(uView, vec2(.57, .05)).rgb + texture2D(uView, vec2(.7, .05)).rgb) * .25, un); ${trees ? `/* (the day behind the leaves: what is there, far out of focus, and the light in the crown) */ vec3 day = mix(v * v * ${VIEW.SCALE.toFixed(1)}, vec3(.34, .46, .16) * (.20 + 1.15 * lm(vec2(az * 12., el * 14.))), .75); day = mix(day, vec3(1.05, 1.06, .93), smoothstep(.42, .60, lm(vec2(az * 9. + 3., el * 10.)) * .72 + ln(vec2(az * 47., el * 53.)) * .16 + ln(vec2(az * 90., el * 95.)) * .12 + el * .25)); vec4 lf = leafage(d, ${trees.toFixed(2)}); v = sqrt(mix(day, lf.rgb, lf.a) / ${VIEW.SCALE.toFixed(1)});` : ""} ${park ? `v = sqrt(park(d, ${park.toFixed(2)}, mix(vec3(.74, .88, 1.02), vec3(.24, .48, .98), clamp(el * 1.9, 0., 1.)), cameraPosition, uAt, uN, uR, uSway) / ${VIEW.SCALE.toFixed(1)});` : ""} ${sea ? `v = sqrt(sea(d, ${sea.toFixed(2)}, cameraPosition, uAt, uN, uR, uSway) / ${VIEW.SCALE.toFixed(1)});` : ""} totalEmissiveRadiance += v * v * uGain * uBright * vec3(.95, 1., .985); }`); };
  m.customProgramCacheKey = () => "room-view" + (trees ? trees + (pc ? "a" : "b") : "") + (park ? "p" + park + pc : "") + (sea ? "s" + sea + pc : ""); m.name = "real-view-" + s; return m;
}

const pq = new THREE.Vector3();
/** Walls, furniture and people in a room, for whoever walks there and for the camera behind them. */
export function roomGround(P: Plan, h: number, more: number[][], tall: number[][], people: () => { x: number; z: number; r: number }[] = () => []): Ground {
  const boxes = [...P.boxes.map((b) => b.slice(0, 4) as number[]), ...more], out = (p: THREE.Vector3, x: number, z: number, q: number) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < q && d > 1e-4) { p.x = x + (dx / d) * q; p.z = z + (dz / d) * q; } }, M = 0.22, solid = [[-P.w / 2 + M, P.w / 2 - M, -P.d / 2 + M, P.d / 2 - M]];
  return { height: () => 0,
    resolve(p, r) { for (let n = 0; n < 3; n++) { for (const b of boxes) { const nx = Math.max(b[0], Math.min(p.x, b[2])), nz = Math.max(b[1], Math.min(p.z, b[3])), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz); if (d >= r) continue; if (d > 1e-4) { p.x = nx + (dx / d) * r; p.z = nz + (dz / d) * r; } else { const e = [p.x - b[0], b[2] - p.x, p.z - b[1], b[3] - p.z], m = Math.min(...e); if (m === e[0]) p.x = b[0] - r; else if (m === e[1]) p.x = b[2] + r; else if (m === e[2]) p.z = b[1] - r; else p.z = b[3] + r; } } for (const c of P.rounds) out(p, c[0], c[1], c[2] + r); for (const c of people()) out(p, c.x, c.z, c.r + r); } },
    free(a, b) { // (the camera stays inside the four walls, under the ceiling, and on this side of the walls within)
      let t = 1; const D = [b.x - a.x, b.y - a.y, b.z - a.z]; const [x0, x1, z0, z1] = solid[0], lim = (o: number, d: number, lo: number, hi: number) => { if (d > 1e-6) t = Math.min(t, Math.max(0, (hi - o) / d)); else if (d < -1e-6) t = Math.min(t, Math.max(0, (lo - o) / d)); }; lim(a.x, D[0], x0, x1); lim(a.z, D[2], z0, z1); lim(a.y, D[1], 0.15, h - 0.25); return within(a, D, t); },
    past(a, b, yaw, pitch, w, u) {
      const t0 = this.free(a, b), D = [b.x - a.x, b.y - a.y, b.z - a.z], long = Math.hypot(...D), top = D[1] > 1e-6 ? Math.min(1, Math.max(0, (h - 0.25 - a.y) / D[1])) : 1; if (t0 >= top - 1e-3) return t0;
      // (as far back as its picture still shows nothing but the room through the wall, and the walls within can be left out as well: the farthest place that will do, found finely enough to move smoothly)
      const ok = (t: number) => { pq.set(a.x + D[0] * t, a.y + D[1] * t, a.z + D[2] * t); const n = this.cut!(pq, yaw, pitch, w, u); return n >= 0 && (n === 0 || n < t * long - 0.38) && this.hide!(pq, a, yaw) < t * long - 0.38; }; if (ok(top)) return top;
      const N = 16; for (let i = N - 1; i >= 0; i--) { let lo = t0 + ((top - t0) * i) / N, hi = t0 + ((top - t0) * (i + 1)) / N; if (i && !ok(lo)) continue; for (let j = 0; j < 5; j++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } return lo; } return t0; },
    hide(p, a, yaw) { // (how far from the lens the walls within end that stand between it and the learner, who is a little to the left of `a`)
      let n = 0; const S = Math.sin(yaw), C = Math.cos(yaw); for (const [o, y] of [[0, 0], [0.4, 0.1], [0.4, -1.2], [0.65, -0.5]]) { const d = [a.x + C * o - p.x, a.y + y - p.y, a.z - S * o - p.z], l = Math.hypot(...d); for (const q of tall) { let t0 = 0, t1 = 1, hit = true; for (const [c, e, lo, hi] of [[p.x, d[0], q[0], q[2]], [p.z, d[2], q[1], q[3]], [p.y, d[1], -1, q[4] ?? h]]) { if (Math.abs(e) < 1e-6) { if (c < lo || c > hi) { hit = false; break; } continue; } let f = (lo - c) / e, g = (hi - c) / e; if (f > g) [f, g] = [g, f]; t0 = Math.max(t0, f); t1 = Math.min(t1, g); } if (hit && t0 < t1) n = Math.max(n, t1 * l + 0.06); } } return n; },
    cut(p, yaw, pitch, w, u) { // (0: inside; below 0: something beyond the room would be in the picture. Else the picture begins where all its four corners are inside, for then all of it is)
      const X = P.w / 2 - 0.02, Z = P.d / 2 - 0.02, ex = Math.abs(p.x) - X, ez = Math.abs(p.z) - Z; if (ex <= 0 && ez <= 0) return 0; const S = Math.sin(yaw), C = Math.cos(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), mx = Math.min(0.3, 1.2 * Math.max(0, ex)), mz = Math.min(0.3, 1.2 * Math.max(0, ez)); /* (what hangs on the wall goes with it) */ let far = 0, end = 6;
      for (const i of [-1, 1]) for (const j of [-1, 1]) for (const [o, d, lo, hi] of [[p.x, S * cp - C * w * i + S * sp * u * j, p.x < 0 ? mx - X : -X, p.x > 0 ? X - mx : X], [p.z, C * cp + S * w * i + C * sp * u * j, p.z < 0 ? mz - Z : -Z, p.z > 0 ? Z - mz : Z], [p.y, -sp + cp * u * j, 0.02, h - 0.04]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return -1; continue; } const a = (lo - o) / d, b = (hi - o) / d; far = Math.max(far, Math.min(a, b)); end = Math.min(end, Math.max(a, b)); } return far <= end ? Math.max(far, 1e-3) : -1; } };
  // (the walls within)
  function within(a: THREE.Vector3, D: number[], t: number) { for (const q of tall) { let t0 = 0, t1 = 1, hit = true; for (const [o, d, lo, hi] of [[a.x, D[0], q[0] - 0.12, q[2] + 0.12], [a.z, D[2], q[1] - 0.12, q[3] + 0.12], [a.y, D[1], -1, (q[4] ?? h) + 0.1]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { hit = false; break; } continue; } let u = (lo - o) / d, v = (hi - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } if (hit && t0 <= t1 && t0 > 0 && t0 < t) t = t0; } return t; }
}

/** How much brighter the street is in what shines than one sees it through the glass: a window in the floor, in a varnished table, in a bottle. */
const MIRRORED = 3.2;
/** Lets the page breathe between two pieces of work: a picture can be drawn, a tap can be heard. */
export const breath = () => new Promise<void>((ok) => setTimeout(ok, 0));
let film4: THREE.WebGLRenderTarget | null = null;
/** Has the shaders of `what` ready before they are needed, without stopping the page: made for `scene`'s light, as the picture will be drawn (`pc`: into the film, without a curve). */
export async function warm(r: THREE.WebGLRenderer, pc: boolean, what: THREE.Object3D, scene: THREE.Scene, cam: THREE.Camera) {
  film4 ??= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); const t = r.getRenderTarget(), tone = r.toneMapping, on = r.shadowMap.enabled, type = r.shadowMap.type; r.setRenderTarget(pc ? film4 : null); r.toneMapping = pc ? THREE.NoToneMapping : THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  let p: Promise<unknown> = Promise.resolve(); try { p = r.compileAsync(what, cam, scene); } finally { r.setRenderTarget(t); r.toneMapping = tone; r.shadowMap.enabled = on; r.shadowMap.type = type; } await Promise.race([p, new Promise((ok) => setTimeout(ok, 8000))]);
}
/** The shapes alone, as they are baked (tools/real/room_bake.py) and drawn. */
export function buildRoom(spec: RoomSpec): RoomSet { const P = PLANS[spec.id], R = new RoomSet(spec, P.w, P.d); spec.build(R); return R; }
export async function createRoom(renderer: THREE.WebGLRenderer, tier: Tier, spec: RoomSpec, A: RoomAssets, time: { value: number }): Promise<RoomStage> {
  const asked = import.meta.env.DEV ? new URLSearchParams(location.search) : null, eye0 = (spec.exposure ?? EXPOSURE) * +(asked?.get("ev") ?? (OPEN as Record<string, number>)[spec.id] ?? 1);
  /* (in small steps: one may be walking up to the door) */ const pc = tier === "pc", P = PLANS[spec.id], set = buildRoom(spec), S = spec.size ?? 1024, { k, h, w, d } = set, sides = (Object.keys(spec.views ?? { front: 14 }) as Side[]); await breath(); const pack = k.pack(S), names = new Set(k.pieces.map((p) => p.mat));
  const lit = async (u: string) => { for (const pause of [0, 1500, 4000]) { if (pause) await new Promise((ok) => setTimeout(ok, pause)); const t = await load(u); if (t) return t; } throw new Error("no light " + u); }; /* (a room without its light would be black: then the game's own is drawn) */ let [light, field, ...views] = await Promise.all([A.light ? lit(A.light) : null, A.field ? load(A.field) : null, ...sides.map((s) => load(A.view(s)))]); if (light) { light.channel = 1; light.flipY = false; light.anisotropy = 4; light.needsUpdate = true; } if (field) field = carved(field);
  const box = { lo: new THREE.Vector3(-w / 2, 0, -d / 2), hi: new THREE.Vector3(w / 2, h, d / 2), at: new THREE.Vector3(0, Math.min(1.7, h * 0.45), 0), deep: { value: new THREE.Vector2(middle(light), +(asked?.get("deep") ?? spec.deep ?? DEEP)) }, polish: +(asked?.get("polish") ?? spec.polish ?? 1) }, sheets: Record<string, THREE.Texture> = {}; const pic = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return sheetOnce(t); }; if (set.pics.length) await photosReady(A.view("back").replace(/rooms\/[^/]*$/, pc ? "photos.webp" : "photos-s.webp")); if (set.pics.length) { const { canvas, k: q } = await set.sheet(pc ? 4096 : 2048, breath), t = pic(canvas); t.repeat.set(1, q); t.offset.set(0, 1 - q); sheets.pic = t; } await breath(); if ([...names].some((n) => n.startsWith("goods"))) sheets.goods = pic(goodsSheet(pc ? 2048 : 1024));
  await breath(); const none = document.createElement("canvas"); none.width = none.height = 4; const look: Look = { tier, surfaces: paintSurfaces(renderer, pc ? 1024 : 512, surfacesFor(names)), lightMap: light, lightScale: ROOM_LIGHT, time, paint: new THREE.CanvasTexture(none), paintAt: new THREE.Vector4(0, 0, 0, 0), palettes: spec.palettes, sheets, box, wear: roomWear(tier, P, set.solids, (spec.people ?? []).map((q) => ({ x: q.x, z: q.z }))) };
  await breath();
  const bright = { value: 1 }, mats = materials(look), pane = paneMaterial(look), clean = paneMaterial(look, true), vessel = vesselMaterial(look), view = new Map(sides.map((s, i) => [`view-${s}`, viewMaterial(views[i], s, w, d, spec.views?.[s] ?? 14, ((spec.outside ?? 1.5) * 1.2) / eye0, bright, box, spec.trees?.[s] ?? 0, time, pc, spec.park?.[s] ?? 0, spec.sea?.[s] ?? 0)])), group = new THREE.Group(), scene = new THREE.Scene(); group.name = "real-room-" + spec.id; const hood = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide }); hood.name = "real-hood"; const G = k.build((n) => view.get(n) ?? (n === "pane" ? pane : n === "pane-clean" ? clean : n === "pane-vessel" ? vessel : n === "hood" ? hood : mats(n)), S, 0, !pc, !pc); group.add(...G.children); await breath(); const used = grimeOf(k); if (used) group.add(used); let tris = 0; group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) tris += m.geometry.index!.count / 3; });
  await breath(); const stands = new Touches(touches(k.pieces, () => 0), tier); group.add(stands.group); brief(group); await breath(); const block = new Block(k.pieces, w, d, P.npcs); if (THRIFT.on) k.pieces.length = 0; await breath();
  // ---- fans
  const blades = set.fans.map((f) => { const g = new THREE.Group(), q = new THREE.BoxGeometry(0.62, 0.008, 0.13).translate(0.44, 0, 0).rotateX(0), m = looseMaterial(look, { color: new THREE.Color(...f.tint), roughness: 0.5, envMapIntensity: 0.6 }, undefined, "fan"); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(q, m); b.rotation.set(0.16, (i * Math.PI) / 2, 0, "YXZ"); b.receiveShadow = true; g.add(b); } g.position.set(f.x, f.y - 0.02, f.z); g.scale.setScalar(f.s ?? 1); group.add(g); return g; });
  scene.add(group); group.updateMatrixWorld(true);
  // ---- steam over pots (it turns to whoever looks, just before it is drawn; no part of the fixed shapes, so no light of its own)
  const steams = (spec.steam ?? []).map(([x, y, z, W, H, thick]) => { const s = new Steam(time, W, H, [1.25, 1.14, 0.98]); s.group.position.set(x, y, z); const o = s.group.children[0]; o.onBeforeRender = (_r, _s, cam) => { s.update(cam, thick); o.updateMatrixWorld(true); o.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, o.matrixWorld); }; s.update(new THREE.PerspectiveCamera(), thick); scene.add(s.group); return s; });
  // ---- the sun, if it reaches in: its shadows are drawn once, since nothing here moves but people (they have their own)
  const dir = sunOf(spec), sun = new THREE.DirectionalLight(new THREE.Color(...SUN_COLOR), 1), sh = sun.shadow, R = Math.hypot(w, d, h) / 2 + 0.6; sun.position.copy(dir).multiplyScalar(R + 4).add(new THREE.Vector3(0, h / 2, 0)); sun.target.position.set(0, h / 2, 0); sun.castShadow = true; sh.mapSize.setScalar(pc ? 4096 : 2048); Object.assign(sh.camera, { left: -R * 1.12, right: R * 1.12, top: R * 1.12, bottom: -R * 1.12, near: 0.5, far: 2 * R + 8 }); sh.bias = -0.0005; sh.normalBias = 0.02; sh.radius = pc ? 3 : 1.6; sh.autoUpdate = false; sh.needsUpdate = true; thinShadow(sh); scene.add(sun, sun.target);
  // ---- its pictures go to the graphics card one at a time, its shaders are made meanwhile
  for (const t of [light, ...views, ...Object.values(sheets)]) if (t) { renderer.initTexture(t); await breath(); }
  // ---- what shines mirrors the room itself
  const pm = new THREE.PMREMGenerator(renderer), dim = new THREE.Scene(), C = pc ? 512 : 256; dim.background = new THREE.Color(0.32, 0.27, 0.21); const curve = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const first = pm.fromScene(dim, 0, 0.1, 100, { size: C }); renderer.toneMapping = curve; scene.environment = first.texture; // (as large as the real one will be: another size would mean other shaders)
  if (pc) await warm(renderer, true, scene, scene, new THREE.PerspectiveCamera());
  const tone = renderer.toneMapping, sm = renderer.shadowMap.enabled, st = renderer.shadowMap.type; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; const cube = new THREE.WebGLCubeRenderTarget(C, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(0.05, 60, cube); eye.position.copy(box.at); scene.add(eye); bright.value = MIRRORED; if (pc) eye.update(renderer, scene); else glance(renderer, scene, eye, (o) => (o.material as THREE.Material).name?.startsWith("real-view")); bright.value = 1; scene.remove(eye); const env = pm.fromCubemap(cube.texture); first.dispose(); scene.environment = env.texture; cube.dispose(); pm.dispose(); renderer.toneMapping = tone; renderer.shadowMap.enabled = sm; renderer.shadowMap.type = st; sh.needsUpdate = true;
  const people: { at: { x: number; z: number }[] } = { at: [] }, F: Field | null = field ? { map: field, at: new THREE.Vector4(-w / 2, -d / 2, 1 / w, 1 / d) } : null, K = Math.PI * ROOM_LIGHT * (field ? level(field, eye0, +(asked?.get("level") ?? LEVEL)) : 1); if (F) { const u = fieldOf(F); u.uFieldK.value = K; u.uFieldSix.value = 1; } let keep: [THREE.Texture, THREE.Vector4, number, number] | null = null;
  return { id: spec.id, spec, deep: box.deep.value, plan: P, block, set, scene, group, sun: dir, look, field: F, exposure: eye0, open: eye0 / (spec.exposure ?? EXPOSURE), white: +(asked?.get("white") ?? (WHITE as Record<string, number>)[spec.id] ?? 0.4), size: pack.scale, tris, ground: roomGround(P, h, set.solids, set.tall, () => people.at.map((p) => ({ x: p.x, z: p.z, r: 0.28 }))), people,
    settle() { slim(group); }, enter(f) { SUN.copy(dir); if (f && F && !keep) { const u = fieldOf(f); keep = [u.uField.value, u.uFieldAt.value, u.uFieldK.value, u.uFieldSix.value]; u.uField.value = F.map; u.uFieldAt.value = F.at; u.uFieldK.value = K; u.uFieldSix.value = 1; } },
    leave(f) { SUN.copy(TOWN_SUN); if (f && keep) { const u = fieldOf(f); [u.uField.value, u.uFieldAt.value, u.uFieldK.value, u.uFieldSix.value] = keep; keep = null; } },
    update(dt) { for (const [i, b] of blades.entries()) b.rotation.y += (dt * (2.2 + i * 0.35)) / b.scale.x; },
    dispose() { for (const s of steams) { scene.remove(s.group); s.dispose(); } scene.remove(sun); sun.dispose(); env.dispose(); light?.dispose(); field?.dispose(); views.forEach((t) => t?.dispose()); for (const t of Object.values(sheets)) t.dispose(); look.wear?.map.dispose(); freeSurfaces(look.surfaces); stands.dispose(); group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); } };
}
