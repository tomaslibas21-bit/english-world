// The town's window glass. By day a window is darker than the street: it mirrors the sky and what stands across (more, the flatter one
// looks at it), and behind it one sees the first metres of a dim room.
//   - Houses with a finished room: that room's own picture, taken from near its door, with how far away everything in it is (peek.ts,
//     tools/real/peek.mjs). Computers use a little of this depth so tables, plants
//     and counters shift against the walls as one walks by. Phones lay the picture on the walls of a box as large as the room.
//   - Upper floors and houses without a room: worked out here, window by window: curtains, a blind, slats, shutters, a dim room with a fan.
//   - The mirror: a small map of the town from above (what colour, how high) that the mirrored look runs over (`townMap`).
import * as THREE from "three";
import { BUILDINGS } from "../../world/layout";
import { SKY_GLSL, SUN } from "../light";
import { HURRY, fineGlsl, type Look } from "../materials";
import { PALMS, TREES } from "../plants";
import { PEEKS } from "../rooms";
import plans from "../rooms/plans.json";
import { acrossTheStreet, FRONTS } from "./fronts";
import { ADOQUIN, EW, LOTS, NS } from "./plan";

/** The rooms' pictures: each taken from the street, straight through the front wall (the wall itself left out), so a point of the picture is a point on the
 *  front wall's plane; from the middle, 1.65 m up and `back` metres before the wall. Colour: its root; alpha: how far the look gets from the front wall
 *  before it meets something, as a share of the way to the walls, the floor or the ceiling.
 *  a: the house's middle, the way to the right as one looks in; b: how much larger the room is than the house (across, in depth), where the door is, its layer + 1;
 *  c: half its width, its height, half its depth, how far its picture has come up (0: not there yet). */
export const PEEK_N = 26, back = (w: number) => Math.max(2, 0.22 * w);
export const PEEK = { street: { value: null as THREE.Texture | null }, map: { value: null as THREE.Texture | null }, a: { value: Array.from({ length: PEEK_N }, () => new THREE.Vector4()) }, b: { value: Array.from({ length: PEEK_N }, () => new THREE.Vector4()) }, c: { value: Array.from({ length: PEEK_N }, () => new THREE.Vector4()) } };
/** `q`: a point of the room, seen from where the picture was taken; `h`: half the room's width, its height, half its depth; `a`: `back`. Gives where in the picture it lies, its share of
 *  the way (as in alpha), and how many metres the whole way is. */
export const PEEK_GLSL = `vec4 peekAt(vec3 q, vec3 h, float a){ float t0 = a / -q.z, t1 = min(h.x / max(abs(q.x), 1e-5), min((q.y > 0. ? h.y - 1.65 : 1.65) / max(abs(q.y), 1e-5), (2. * h.z + a) / -q.z)), w = max(t1 - t0, 1e-4);
  return vec4(q.x * t0 / h.x * .5 + .5, (q.y * t0 + 1.65) / h.y, (1. - t0) / w, w * length(q)); }`;

/** The houses whose windows show a room: one place each in PEEK. */
export const HOUSES = LOTS.map((b) => ({ b, room: BUILDINGS.find((q) => q.id === b.id)?.loc ?? "" })).filter((q) => (plans as Record<string, unknown>)[q.room] && q.room in PEEKS).slice(0, PEEK_N);
/** The builder numbers the windows by lot (panes.ts), the rooms behind them go by HOUSES. */
export function byHouse(lot: Float32Array) { const to = [0, ...LOTS.map((b) => 1 + HOUSES.findIndex((q) => q.b === b))]; for (let i = 0; i < lot.length; i++) lot[i] = to[lot[i]]; }
/** What moves before the windows and is seen in them: the learner and the nearest people (their feet, w: 0 nobody, else what they wear), the nearest cars (x, z, which way: cosine, sine; colour, y). */
const N_FOLK = 4, N_CARS = 4, FOLK = { value: Array.from({ length: N_FOLK }, () => new THREE.Vector4()) }, CARS = { value: Array.from({ length: N_CARS }, () => new THREE.Vector4()) }, CAR_C = { value: Array.from({ length: N_CARS }, () => new THREE.Vector4()) };
/** The nearest coconut palms, for the mirror: x, z, how high their crown sits, a number of their own; and how much of them is there (the farthest ones come and go softly). */
const N_PALMS = 6, PALM_P = { value: Array.from({ length: N_PALMS }, () => new THREE.Vector4()) }, PALM_K = { value: new Array<number>(N_PALMS).fill(0) };
/** Sets them, once a picture. `me`: null while the learner drives. */
export function mirrored(eye: THREE.Vector3, me: THREE.Vector3 | null, people: { x: number; z: number }[], cars: { list: { color: readonly number[] }[]; where(i: number): THREE.Matrix4; away(i: number): boolean }, groundY: (x: number, z: number) => number) {
  const near = <T extends { d: number }>(a: T[], n: number) => a.filter((q) => q.d < 26).sort((p, q) => p.d - q.d).slice(0, n); let k = 0; if (me) FOLK.value[k++].set(me.x, me.y, me.z, 1.37); for (const q of near(people.map((p, i) => ({ p, i, d: Math.hypot(p.x - eye.x, p.z - eye.z) })), N_FOLK - k)) FOLK.value[k++].set(q.p.x, groundY(q.p.x, q.p.z), q.p.z, 2 + ((q.i * 0.377) % 1)); for (; k < N_FOLK; k++) FOLK.value[k].w = 0;
  const C: { i: number; d: number }[] = []; for (let i = 0; i < cars.list.length; i++) if (!cars.away(i)) { const e = cars.where(i).elements; C.push({ i, d: Math.hypot(e[12] - eye.x, e[14] - eye.z) }); } { const L = PALMS.map((p, i) => ({ p, i, d: Math.hypot(p[0] - eye.x, p[1] - eye.z) })).sort((a, b) => a.d - b.d), end = Math.min(60, L[N_PALMS]?.d ?? 60); for (let i = 0; i < N_PALMS; i++) { const { p: [x, z, h, a], i: n, d } = L[i], lean = [1, 0.45, 1.75, 0.8][n % 4]; PALM_P.value[i].set(x + Math.cos(a) * lean, z + Math.sin(a) * lean, h + 0.2, 1 + ((n * 0.618) % 1)); PALM_K.value[i] = Math.max(0, Math.min(1, (end - d) / 5)); } }
  const q = near(C, N_CARS); for (k = 0; k < N_CARS; k++) { const v = CARS.value[k], c = CAR_C.value[k]; if (!q[k]) { v.set(0, 0, 0, 0); c.w = -99; continue; } const e = cars.where(q[k].i).elements, K = cars.list[q[k].i].color; v.set(e[12], e[14], e[0], e[2]); c.set(K[0], K[1], K[2], e[13]); }
}

// ---- the town from above, for the mirror
const MAP = { x: -120, z: -94, w: 310, d: 194, W: 620, H: 388 }, TALL = 24;
/** Colour (its root) and height (alpha) of what stands where; and the trees (red: how high their crowns go, green: where they begin, blue: which colour, alpha: the house here for the mirror). */
function townMap(): { town: THREE.DataTexture; trees: THREE.DataTexture } {
  const make = () => { const c = document.createElement("canvas"); c.width = MAP.W; c.height = MAP.H; const g = c.getContext("2d", { willReadFrequently: true })!; g.scale(MAP.W / MAP.w, MAP.H / MAP.d); g.translate(-MAP.x, -MAP.z); return g; }, col = make(), up = make(), tcol = make(), tup = make(), tlow = make(), tall = (h: number) => { const v = Math.round((Math.min(h, TALL) / TALL) * 255); return `rgb(${v},${v},${v})`; };
  col.fillStyle = "#7d8a55"; col.fillRect(MAP.x, MAP.z, MAP.w, MAP.d); up.fillStyle = "#000"; up.fillRect(MAP.x, MAP.z, MAP.w, MAP.d); col.fillStyle = "#e6d6b0"; col.fillRect(MAP.x, MAP.z, MAP.w, 27.6);
  for (const [grow, c] of [[7, "#c3b29a"], [0, "#66655f"]] as const) { col.fillStyle = c; for (const [z, w, x0, x1] of EW) col.fillRect(x0, z - (w + grow) / 2, x1 - x0, w + grow); for (const [x, w, z0, z1] of NS) col.fillRect(x - (w + grow) / 2, z0, w + grow, z1 - z0); } col.fillStyle = "#ab927c"; for (const [x0, z0, x1, z1] of ADOQUIN) col.fillRect(x0, z0, x1 - x0, z1 - z0); col.fillStyle = "#c9b28f"; col.fillRect(10, -49, 56, 34);
  for (const b of LOTS) { col.fillStyle = b.wall; col.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d); up.fillStyle = tall(b.h); up.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d); }
  for (const [g, c] of [[tcol, "#000"], [tup, "#000"], [tlow, "#fff"]] as const) { g.fillStyle = c; g.fillRect(MAP.x, MAP.z, MAP.w, MAP.d); } tup.globalCompositeOperation = "lighten"; tlow.globalCompositeOperation = "darken";
  const crown = (x: number, z: number, r: number, kind: number, top: number, mid: number, low: number) => { tcol.fillStyle = `rgb(${kind * 30},0,0)`; tcol.beginPath(); tcol.arc(x, z, r * 1.2, 0, 6.3); tcol.fill(); for (const [g, y] of [[tup, top], [tlow, low]] as const) { const q = g.createRadialGradient(x, z, 0, x, z, r); for (const t of [0, 0.35, 0.6, 0.8, 0.93, 1]) q.addColorStop(t, tall(mid + (y - mid) * Math.sqrt(1 - t * t))); g.fillStyle = q; g.beginPath(); g.arc(x, z, r, 0, 6.3); g.fill(); } };
  TREES.forEach(([x, z, s, k], i) => { for (let j = 0; j < 5; j++) crown(x + Math.sin(i * 2.1 + j * 1.9) * s * 1.4, z + Math.cos(i * 3.7 + j * 1.9) * s * 1.4, (2.0 - 0.12 * j) * s, 1 + k, (6.6 - 0.35 * j) * s, 3.9 * s, 1.6 * s); }); /* (coconut palms are drawn frond by frond instead: see `palms`) */
  const pack = (g: CanvasRenderingContext2D, q: CanvasRenderingContext2D) => { const a = g.getImageData(0, 0, MAP.W, MAP.H).data, b = q.getImageData(0, 0, MAP.W, MAP.H).data, o = new Uint8Array(a.length); for (let i = 0; i < a.length; i += 4) { o[i] = a[i]; o[i + 1] = a[i + 1]; o[i + 2] = a[i + 2]; o[i + 3] = b[i]; } const t = new THREE.DataTexture(o, MAP.W, MAP.H); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; const t = pack(tup, tlow), T = t.image.data as Uint8Array, k = tcol.getImageData(0, 0, MAP.W, MAP.H).data; for (let i = 0; i < T.length; i += 4) { T[i + 1] = T[i + 3]; T[i + 2] = k[i]; T[i + 3] = 0; }
  // (outside the houses, instead of a number: 128 + how far away the nearest one is at least, in quarters of a metre)
  for (let i = 3; i < T.length; i += 4) T[i] = 255;
  for (const b of LOTS) for (let v = Math.max(0, Math.floor((b.z - b.d / 2 - 33 - MAP.z) * 2)); v < Math.min(MAP.H, (b.z + b.d / 2 + 33 - MAP.z) * 2); v++) { const dz = Math.max(0, Math.abs(MAP.z + (v + 0.5) / 2 - b.z) - b.d / 2); for (let u = Math.max(0, Math.floor((b.x - b.w / 2 - 33 - MAP.x) * 2)); u < Math.min(MAP.W, (b.x + b.w / 2 + 33 - MAP.x) * 2); u++) { const i = (v * MAP.W + u) * 4 + 3, d = 128 + Math.max(0, Math.floor((Math.hypot(Math.max(0, Math.abs(MAP.x + (u + 0.5) / 2 - b.x) - b.w / 2), dz) - 0.75) * 4)); if (d < T[i]) T[i] = d; } }
  LOTS.forEach((b, i) => {
    const x = (b.x - MAP.x) * 2, z = (b.z - MAP.z) * 2;
    for (let v = Math.floor(z - b.d); v < Math.ceil(z + b.d); v++) for (let u = Math.floor(x - b.w); u < Math.ceil(x + b.w); u++) T[(v * MAP.W + u) * 4 + 3] = i + 1;
  });
  return { town: pack(col, up), trees: t };
}
let town: ReturnType<typeof townMap> | null = null;

const FIELD_ = "vec3 uField_(vec2 p){ vec2 q = clamp((p - uFieldAt.xy) * uFieldAt.zw, .002, .998); vec3 a = textureLod(uField, vec2(q.x, q.y * .5), 0.).rgb, b = textureLod(uField, vec2(q.x, .5 + q.y * .5), 0.).rgb; return (a * a + b * b) * 3.2; }";
const pc_palms = (L: Pick<Look, "tier">) => (L.tier === "pc" ? N_PALMS : 3);
const pc_cars = (L: Pick<Look, "tier">) => (L.tier === "pc" ? N_CARS : 2);
/** What a look mirrored in a pane meets: a house or a tree across, cars, people, the street, the sky. (`w`: from where, `r`: which way, `n`: the way out of the wall, `o`: the roof over the pavement) */
const mirrorGlsl = (steps: number, L: Pick<Look, "tier" | "field">, car = false, fine = car || L.tier === "pc", rich = L.tier === "pc" || !car) => `${SKY_GLSL}
uniform float uHurry; uniform sampler2D uTown, uTrees, uClouds; uniform vec3 uSun; uniform vec4 uFolk[${N_FOLK}], uCars[${N_CARS}], uCarC[${N_CARS}], uPalms[${N_PALMS}]; uniform float uPalmK[${N_PALMS}]; ${L.field && !car ? "uniform sampler2D uField; uniform vec4 uFieldAt;" : ""}
vec2 townUv(vec2 p){ return (p - vec2(${MAP.x}., ${MAP.z}.)) * vec2(${(1 / MAP.w).toFixed(8)}, ${(1 / MAP.d).toFixed(8)}); } float mn1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh(i.x + i.y * 57.), gh(i.x + 1. + i.y * 57.), f.x), mix(gh(i.x + i.y * 57. + 57.), gh(i.x + i.y * 57. + 58.), f.x), f.y); }
float houseUp(vec2 p){ ivec2 i = ivec2((p - vec2(${MAP.x}., ${MAP.z}.)) * ${(MAP.W / MAP.w).toFixed(4)}); return i.x < 0 || i.y < 0 || i.x >= ${MAP.W} || i.y >= ${MAP.H} ? 0. : texelFetch(uTown, i, 0).a * ${TALL}.; }
${car ? `// (how far it is from there to the nearest house, at least)
float away(vec2 p){ ivec2 i = ivec2((p - vec2(${MAP.x}., ${MAP.z}.)) * ${(MAP.W / MAP.w).toFixed(4)}); return i.x < 0 || i.y < 0 || i.x >= ${MAP.W} || i.y >= ${MAP.H} ? 32. : max(0., texelFetch(uTrees, i, 0).a * 255. - 128.) * .25; }` : ""}
// (above 0: in a house, a car or a tree's crown; tree: which)
float solid(vec3 p, out float tree){ float h = houseUp(p.xz) - p.y; vec2 t = textureLod(uTrees, townUv(p.xz), 0.).rg * ${TALL}.; float c = min(t.x - p.y, p.y - t.y); if (c > -.7) c += .30 * sin(p.x * 5.9 + p.y * 4.7) * sin(p.z * 6.3 - p.y * 5.1) ${rich ? "" : `+ .22${fine ? " * clamp(1.5 - gFine * distance(p, gFrom) * 8., 0., 1.)" : ""} * sin(p.x * 23. + p.z * 13.) * sin(p.y * 21. + p.z * 11.)`} - .08; tree = step(h, c); return max(h, c); }
vec3 leafy(vec2 p){ int k = int(texelFetch(uTrees, ivec2((p - vec2(${MAP.x}., ${MAP.z}.)) * ${(MAP.W / MAP.w).toFixed(4)}), 0).b * 8.5 + .5) - 1; return k == 0 ? vec3(.30, .085, .025) : k == 1 ? vec3(.085, .15, .028) : k == 2 ? vec3(.055, .11, .028) : k == 3 ? vec3(.36, .26, .035) : k == 4 || k == 6 ? vec3(.07, .13, .03) : vec3(.11, .17, .04); }
${rich ? `// (one layer of leaves, each its own place, turn and tone: how much of the point it covers, and that leaf's number)
vec2 leaves(vec2 p, float blur){ p += vec2(mn1(p * .31), mn1(p * .29 + 9.)) * 1.1; /* (more of it draws the leaves out into streaks) */ vec2 b = floor(p - .5), out1 = vec2(0.); float best = -1.; for (int j = 0; j < 4; j++) { vec2 i = b + vec2(float(j & 1), float(j >> 1)); float a = gh(i.x * 1.37 + i.y * 57.3), k = gh(i.x * 7.1 + i.y * 13.9 + 3.), an = a * 6.2832; vec2 d = p - i - .5 - (vec2(k, gh(i.x * 3.3 + i.y * 29.7)) - .5) * 1.05, q = vec2(d.x * cos(an) + d.y * sin(an), d.y * cos(an) - d.x * sin(an)); float e = abs(q.y) + .55 * q.x * q.x - .235, c = 1. - smoothstep(-blur, blur, e); if (c > .02 && k > best) { best = k; out1 = vec2(max(out1.x, c), k); } } return out1; }
vec4 crown(vec3 p, vec3 w, vec3 r, float up, float px, vec3 lf, float sun, vec3 sky){
  vec2 t = textureLod(uTrees, townUv(p.xz), 0.).rg * ${TALL}.; t.x = max(t.x, t.y + .001); float in1 = smoothstep(-.1, 1.1, min(t.x - p.y, p.y - t.y)); /* (laid on a plane across the look, or leaves are drawn out where the crown curves away) */ bool side = abs(r.x) > abs(r.z); float ax = side ? abs(r.x) : abs(r.z), D = (floor((side ? abs(p.x - w.x) : abs(p.z - w.z)) / 6.) + .5) * 6.; vec3 o = w + r * (D / max(ax, .05)); vec2 q = vec2(side ? o.z : o.x, o.y) + D * 3.; float far1 = clamp(px * 5. - .25, 0., 1.);
  float open = mn1(q * .75 + 3.) * .5 + mn1(q * 2.1) * .33 + mn1(q * 5.3) * .17, many = smoothstep(-.7,-.42,-(open-in1*.16)), high = .45 + .75 * smoothstep(up * .4, up, p.y);
  vec2 A = leaves(mat2(.83, .56, -.56, .83) * q * 8.6, .06 + px * 4.4), B = leaves(mat2(.42, -.91, .91, .42) * q * 13. + 11., .07 + px * 6.6); float a = A.x * step(fract(A.y * 17.3), many * 1.1) * smoothstep(.1, .5, many), b = B.x * smoothstep(.0, .55, many + in1 * .3);
  vec3 dark = lf * .16, back = mix(sky * smoothstep(t.y, mix(t.y, t.x, .55), p.y), dark, clamp(many * .9 + in1 * .25 - .25, 0., 1.)), bright = lf * high * (.5 + 3.4 * A.y * A.y * A.y) * (.45 + .9 * sun) + sky * .07 * step(.7, A.y), mid = lf * high * (.16 + .8 * B.y) * (.5 + .4 * sun);
  vec3 c = mix(mix(back, mid, b), bright, a); /* (at its rim a crown is single leaves and twigs with the day between them: how much of it lies behind this point) */
  vec3 e = p + r * 1.1; vec2 te = textureLod(uTrees, townUv(e.xz), 0.).rg * ${TALL}.; float deep = smoothstep(.0, 1.5, min(te.x - e.y, e.y - te.y) + .9 * (open - .5)); deep = max(deep, smoothstep(-mix(t.y,t.x,.62),-mix(t.y,t.x,.30),-p.y)); /* (behind its lower half stand houses, not the sky) */ return vec4(mix(c, mix(sky, lf * (.28 + .45 * sun) * high, .35 + .5 * many), far1), max(deep, max(a, b * .8) * smoothstep(-.6, .5, min(te.x - e.y, e.y - te.y) + 1.6 * (open - .42)))); }` : ""}
// (a coconut palm seen from its side, x metres beside its trunk and y over its crown's foot: a star of hanging fronds on a thin trunk, dark against the sky, some of them in the sun)
vec3 palm1(vec3 c, float x, float y, float id, float blur, float K){ if (abs(x) > 3.7 || y > 1.7) return c;
  if (y < .1) { float tr = smoothstep(-(.13+blur),-(.12-min(blur,.1)),-abs(x+.035*y*sin(id*5.))); c = mix(c, vec3(.075, .066, .055), tr * K * .9); } if (y < -3.2) return c;
  for (int j = 0; j < 11; j++) { float f = float(j), a = f * 2.39996 + id, h = gh(f + id), co = cos(a), up = .95 - f * .13 + .3 * h, L1 = 3.1 + .6 * h, X = L1 * (abs(co) * .8 + .2) * (co < 0. ? -1. : 1.) * cos(up * .7), u = x / X; if (u < .02 || u > 1.) continue;
    float rib = L1 * (sin(up) * u - (.62 + .3 * h) * u * u), d = rib - y, deep = (.16 + .62 * sqrt(max(0., sin(3.1 * min(1., u * .85 + .13))))) * (.75 + .3 * h); if (d < -.2 || d > deep + .1) continue;
    float comb = abs(fract(abs(x) * 7.5 + d * 1.6 + h * 5.) - .5) * 2., thin = smoothstep(.0, .5, comb - d / deep * .62 + .1), cov = mix(thin, .62, clamp(blur * 9. - .1, 0., 1.)) * smoothstep(-.13 - blur, -.02, d) * smoothstep(-(deep+blur),-(deep*.72),-d);
    vec3 lf = mix(vec3(.022, .03, .012), vec3(.20, .22, .075), step(.62, gh(f * 3.7 + id)) * (.4 + .6 * comb) + .22 * h); c = mix(c, lf, cov * K); }
  return c; }
// (the coconut palms a look passes)
vec3 palms(vec3 c, vec3 w, vec3 r, float seen, float px){ float l = length(r.xz); if (l < .05) return c;
  for (int i = 0; i < ${pc_palms(L)}; i++) { vec4 P = uPalms[i]; float K = uPalmK[i]; if (K < .01) continue; vec2 q = P.xy - w.xz; float s = dot(q, r.xz) / (l * l); if (s < 1.5 || s > seen) continue; c = palm1(c, (q.x * r.z - q.y * r.x) / l, w.y + r.y * s - P.z, P.w * 7.3, .012 + px * s, K); }
  return c; }
vec3 mirror(vec3 w, vec3 r, vec3 n, vec2 o){
  if (o.x > w.y && r.y > .01) { float t = (o.x - w.y) / r.y, d = dot(r, n) * t; if (d < o.y) return vec3(.17, .145, .115) * (.35 + .65 * d / o.y) * (.9 + .1 * step(.5, fract(d * 2.2))); }
  vec3 sky = skyBase(normalize(vec3(r.x, max(r.y, .02), r.z)), uSun); { float el = asin(clamp(r.y, 0., 1.)) / 1.2217305; if (el < 1.) { vec2 u = vec2(atan(r.z, r.x) * .15915494, pow(max(el, .001), .625)); float a = textureLod(uClouds, vec2(u.x, .502 + u.y * .496), 1.5).r, l = textureLod(uClouds, vec2(u.x, .002 + u.y * .496), 1.5).r; sky = mix(sky, l * l * 1.8 + vec3(.32, .35, .38), a); } }
  vec3 h = normalize(vec3(r.x, 0., r.z)), c = sky; float ground = r.y < -.002 ? (w.y - .1) / -r.y : 1e4, far = min(70., ground), t = 1.2, dt = ${steps > 16 ? "1." : "1.6"}, tree, was = t, miss = -9., mt = 0., mk = 0.; bool hit = false, own = ${car ? "false" : "houseUp(w.xz + n.xz * .3) > w.y"};${car ? " float l = max(length(r.xz), .05), near = 0.;" : ""} /* (a pane behind an arcade, under its own house's roof: the look goes out through the arches first) */
  for (int i = 0; i < ${steps}; i++) { if (t > far) break; vec3 p = w + r * t; if (p.y > ${TALL}.) break; float q = solid(p, tree); if (own) { if (houseUp(p.xz) > p.y) { was = t; t += .7; continue; } own = false; } ${car ? `
    // (between this step and the last the look may have cut a house's corner or its eaves: look there in small steps, or the house's edge lies on the paint like a staircase)
    { float far1 = away(p.xz); if (q <= 0. && i > 0 && near + far1 < (t - was) * l) { float s = was + max(near / l, ${steps > 16 ? ".15" : ".3"}); for (int j = 0; j < ${steps > 16 ? 12 : 6}; j++) { if (s >= t) break; vec2 g = w.xz + r.xz * s; if (houseUp(g) > w.y + r.y * s) { hit = true; t = s; tree = 0.; break; } was = s; s += max(away(g) / l, ${steps > 16 ? ".15" : ".3"}); } if (hit) break; } near = far1; }` : ""} if (q > 0.) { hit = true; break; } q /= .10 + t * .022; if (q > miss) { miss = q; mt = t; mk = tree; } was = t; t += dt; dt *= ${steps > 16 ? "1.09" : "1.2"}; }
  // (a look that just misses a crown or a roof still takes some of it: old glass and bent tin have no sharp edges, and the steps don't show)
  float cover = hit ? 1. : ground < 70. ? 0. : smoothstep(-1., -.05, miss); vec3 past = c; if (!hit) { t = mt; tree = mk; }
  if (cover > .01) { if (hit) for (int i = 0; i < 4; i++) { float m = (was + t) * .5, k; vec3 p = w + r * m; if (solid(p, k) > 0.) t = m; else was = m; }
    vec3 p = w + r * (t + .35); vec4 T = textureLod(uTown, townUv(p.xz), 0.); bool x = abs(houseUp(p.xz - vec2(h.x * 1.6, 0.)) - houseUp(p.xz)) > 1.; float sun = max(0., dot(uSun, x ? vec3(-sign(r.x), 0., 0.) : vec3(0., 0., -sign(r.z))));
    if (tree > .5) { float up = textureLod(uTrees, townUv(p.xz), 0.).r * ${TALL}., l = mn1(vec2(p.x + p.z, p.y) * 2.6) * .6 + mn1(vec2(p.x - p.z, p.y) * 6.) * .4; vec3 lf = leafy(p.xz); if (lf.r > .25) lf = mix(vec3(.08, .135, .03), lf * vec3(1.35, .9, .8), smoothstep(.50, .62, mn1(vec2(p.x + p.z * .7, p.y * 1.3) * 3.4) * .6 + mn1(vec2(p.x - p.z, p.y) * 8.) * .4) * smoothstep(up * .45, up * .75, p.y)); /* (trees in flower are green under their flowers) */ ${rich ? "{ vec4 C = crown(p, w, r, up, gFine * t, lf, sun, sky); c = C.rgb; cover *= C.a; }" : `c = lf * (.18 + .5 * sun * l + .75 * l * smoothstep(up * .6, up, p.y)); ${fine ? `/* (polished paint shows the sky between the leaves) */ { float q = mn1(vec2(p.x * 1.3 + p.z, p.y + p.z * .5) * 6.) * .6 + mn1(vec2(p.x - p.z * .8, p.y * 1.2 - p.x * .4) * 15.) * .4; float f = clamp(1.4 - gFine * t * 9., 0., 1.); c = mix(c, sky, mix(.34, .9 * smoothstep(.52, .70, q), f)); }` : ""}`} }
    ${car ? `else { c = T.rgb * T.rgb * (.30 + 1.25 * sun); float up = houseUp(p.xz); if (up > 3.5) { float A = x ? p.z : p.x, a = (fract(A / 2.9) - .5) * 2.9, f = mod(p.y - .2, 3.4) - 1.72, e = .02 + min(.35, ${fine ? "gFine * t * 1.4" : ".004 * t"}); vec2 b = vec2(abs(a), abs(f)) - vec2(.52, .84); float d = max(b.x, b.y), pane = smoothstep(-e,e,-d), rim = smoothstep(-e,e,-(d-.13)) - pane; /* (windows with a surround, a cross and in some of them the sky) */
        c = mix(c, vec3(dot(c, vec3(.34))) * 1.3, rim * .8); c = mix(c, mix(vec3(.035, .042, .05) + .14 * sky * step(.55, fract(floor(A / 2.9) * .37 + floor(p.y / 3.4) * .61)), vec3(.11, .09, .07), smoothstep(-(.035+e),-(.035-e*.5),-min(abs(a),abs(f+.25))) * clamp(1.2 - e * 7., 0., 1.)), pane * .9); } ${fine ? " { float a = x ? p.z : p.x, n = mix(mn1(vec2(a * .9, p.y * .7)) * .6 + mn1(vec2(a * 3.1, p.y * 2.3)) * .4, .5, clamp(gFine * t * 2.5 - .4, 0., 1.)); c *= (.78 + .4 * smoothstep(.3, .62, n)) * (p.y < .95 ? .5 : 1.); if (up > 3. && p.y > up - .34) c *= 1.2; if (up > 3. && p.y > up - .6 && p.y < up - .34) c *= .55; } /* (its foot, its cornice, trees' shade on it) */" : ""} }` : `else {
      int id = int(texelFetch(uTrees, ivec2(townUv(p.xz) * vec2(${MAP.W}., ${MAP.H}.)), 0).a * 255. + .5) - 1; if (id > 126) id = -1;
      c = (id < 0 ? T.rgb * T.rgb : front(id, w, r, max(houseUp(p.xz), 1.), gFine * t)) * (.29 + 1.08 * sun); }` } c = mix(past, mix(c, sky, 1. - exp(-t * .004)), cover); }
  else if (ground < 70.) { vec3 p = w + r * ground; vec4 T = textureLod(uTown, townUv(p.xz), 0.); c = T.rgb * T.rgb * ${L.field ? "(uField_(p.xz))" : "1.6"}; ${car ? " c *= .3 + .7 * smoothstep(.2, 1.6, ground * length(r.xz));" : ""} }
  float seen = hit ? t : ground; vec3 lit = ${L.field ? "uField_(w.xz + n.xz * 2.5)" : "vec3(.6)"} * .8 + .08;
  c = palms(c, w, r, hit ? t : min(ground, 70.), gFine);
  ${car ? "" : `// (upstairs every second pane or so has palms in it, wherever one stands: a row of them some way out from the wall, that nobody can check from down here)
  if (gHigh > .5 && r.y > 0. && (!hit || t > 15.)) { float rn = max(dot(r, n), .05), s = 19. / rn; vec2 p = w.xz + r.xz * s; float u = dot(p, vec2(n.z, -n.x)) / 5.2, k = floor(u), g = gh(k * 3.1 + 5.); if (g > .22 && s < 60.) c = palm1(c, (fract(u) - .5 - (g - .6) * .5) * 5.2, w.y + r.y * s - 9.6 - 1.6 * gh(k + 9.), k * 1.7, .012 + gFine * s, 1.); }`}
  // (cars: a low box and a cabin with dark glass on it)
  for (int i = 0; i < ${pc_cars(L)}; i++) { vec4 K = uCars[i], C = uCarC[i]; if (C.w < -9.) continue; vec2 o = w.xz - K.xy;${car ? " if (dot(o, o) < 7.6) continue;" : ""} vec3 p = vec3(o.x * K.z + o.y * K.w, w.y - C.w, -o.x * K.w + o.y * K.z), d = vec3(r.x * K.z + r.z * K.w, r.y, -r.x * K.w + r.z * K.z) + 1e-5; for (int j = 0; j < 2; j++) { vec3 b = j == 0 ? vec3(2.12, .34, .86) : vec3(1.15, .28, .70), m = j == 0 ? vec3(0., .62, 0.) : vec3(-.25, 1.2, 0.), e = (sign(d) * -b - (p - m)) / d, f = (sign(d) * b - (p - m)) / d; float a = max(e.x, max(e.y, e.z)), z = min(f.x, min(f.y, f.z)); if (a > 0. && a < z && a < seen) { vec3 h = p + d * a; seen = a; c = j == 1 ? vec3(.03, .035, .04) + (a == e.y ? C.rgb * lit : vec3(0.)) : a == e.y ? C.rgb * lit * 1.3 + .05 : C.rgb * lit * (.45 + .5 * smoothstep(.3, .95, h.y)); if (j == 0 && a == e.z) { vec2 q = vec2(abs(h.x) - 1.32, h.y - .32); if (dot(q, q) < .1) c = vec3(.018); } } } }
  for (int i = 0; i < ${N_FOLK}; i++) { vec4 P = uFolk[i]; if (P.w < .5) continue; vec2 q = P.xz - w.xz; float l = dot(r.xz, r.xz), s = dot(q, r.xz) / max(l, 1e-4); if (s > 0. && s < seen) { vec2 m = q - r.xz * s; float d = length(m), y = w.y + r.y * s - P.y, a = y < .86 ? mix(.11, .16, y / .86) : y < 1.46 ? .165 + .045 * smoothstep(.95, 1.3, y) - .15 * smoothstep(1.33, 1.46, y) : .104 * sqrt(max(0., 1. - (y - 1.6) * (y - 1.6) * 54.9)), in1 = smoothstep(-(a+.02),-(a-.02),-d) * smoothstep(-1.76,-1.73,-y) * step(0., y), k = fract(P.w); vec3 top = k < .3 ? vec3(.55, .52, .46) : k < .5 ? vec3(.30, .27, .22) : k < .7 ? vec3(.10, .22, .30) : vec3(.42, .12, .08); c = mix(c, (y > 1.62 ? vec3(.05, .035, .025) : y > 1.42 ? vec3(.30, .17, .10) : y > .85 ? top : vec3(.12, .13, .17)) * lit * (.75 + .4 * (1. - d / max(a, .05))), in1); } }
  return c; }`;

/** The same mirror for what is polished and stands in the street (cars/paint.ts), whose own drawing knows the light over the ground already: `carMirror(where, which way)`. */
export const carMirrorGlsl = (tier: Look["tier"], field: Look["field"]) => `float gh(float n){ return fract(sin(n * 91.7) * 43758.5453); } vec3 uField_(vec2 p); float gFine = 0.; vec3 gFrom; ${mirrorGlsl(tier === "pc" ? 22 : 8, { tier, field }, true)} ${FIELD_} vec3 carMirror(vec3 w, vec3 r, float px){ gFine = px; gFrom = w; return min(mirror(w, r, vec3(0.), vec2(0.)), vec3(9.)); }`;
export const carMirrorOwn = () => { town ??= townMap(); return { uHurry: HURRY, uTown: { value: town.town }, uTrees: { value: town.trees }, uClouds: CLOUDS, uSun: { value: SUN }, uFolk: FOLK, uCars: CARS, uCarC: CAR_C, uPalms: PALM_P, uPalmK: PALM_K }; };
/** Sun that comes through a tree's crown, for what moves and so has no light map (cars): `throughLeaves(where)`: for a place in the shade: 0 (a house stands before the sun) to 1 (under a crown; what else throws shade there are palms, whose fronds reach further than the map of crowns knows: 0.8);
 *  `sunSpots(where, how fine a pixel is)`: the round pictures of the sun its gaps throw. `own`: with its uniforms (else the mirror's are there already). */
export const leavesGlsl = (own: boolean) => `${own ? "uniform sampler2D uTown, uTrees; uniform vec3 uSun;" : ""} float throughLeaves(vec3 w){ float c = 0., h = 0.; for (int i = 0; i < 11; i++) { float t = 3.2 + 1.55 * float(i) + .8 * sin(float(i) * 2.4); vec3 p = w + uSun * t; vec2 u = (p.xz - vec2(${MAP.x}., ${MAP.z}.)) * vec2(${(1 / MAP.w).toFixed(8)}, ${(1 / MAP.d).toFixed(8)}), y = textureLod(uTrees, u, 0.).rg * ${TALL}.; c = max(c, smoothstep(-1.5, .2, min(y.x - p.y, p.y - y.y)) * step(.5, y.x)); h = max(h, step(p.y, textureLod(uTown, u, 0.).a * ${TALL}.)); } return max(c, .8) * (1. - h); }
float lh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ln(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lh(i), lh(i + vec2(1., 0.)), f.x), mix(lh(i + vec2(0., 1.)), lh(i + 1.), f.x), f.y); }
float sunSpots(vec3 w, float px){ vec2 g = w.xz - uSun.xz / uSun.y * w.y, a = vec2(.80, -.60), u = vec2(dot(g, a) * .60, dot(g, vec2(.60, .80))); float open = ln(u * .62) * .55 + ln(u * 1.7 + 7.) * .45, lit = 0.; for (int i = 0; i < 3; i++) { float fi = float(i), z = i == 0 ? 2.6 : i == 1 ? 4.6 : 7.4, ca = cos(fi * 1.9), sa = sin(fi * 1.9); vec2 o = mat2(ca, sa, -sa, ca) * u * z + fi * 13.7, id = floor(o), f = fract(o) - .5; float r = .17 + .30 * lh(id + 3.3), e = .15 + px * z; vec2 c = (vec2(lh(id + 5.1), lh(id + 8.7)) - .5) * (1. - 2. * r); lit += (1. - smoothstep(r - e, r + e * .5, length(f - c))) * step(lh(id), smoothstep(.36, .74, open + .06)) * (.62 + .38 * lh(id + 1.7)); }
  return clamp(max(lit, smoothstep(.60, .74, ln(u * 1.3 + 21.) * .45 + ln(u * 3.9) * .32 + ln(u * 9.) * .23 + .05)), 0., 1.); }`;
const CLOUDS = { value: null as THREE.Texture | null };

/** What the glass mirrors, drawn before the first pane needs it (bit by bit). */
export function* mirrorMaps(): Generator<void, void> { town ??= townMap(); yield; acrossTheStreet(); yield; }
/** Window glass. */
export function glassMaterial(L: Look, clouds: THREE.Texture | null): THREE.Material {
  const pc = L.tier === "pc", m = new THREE.MeshBasicMaterial({ color: "#ffffff", vertexColors: true, shadowSide: THREE.DoubleSide }); town ??= townMap(); CLOUDS.value = clouds;
  const faces = acrossTheStreet();
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, faces, { uHurry: HURRY, uPeek: PEEK.map, uStreet: PEEK.street, uPa: PEEK.a, uPb: PEEK.b, uPc: PEEK.c, uTown: { value: town!.town }, uTrees: { value: town!.trees }, uClouds: { value: clouds }, uSun: { value: SUN }, uFolk: FOLK, uCars: CARS, uCarC: CAR_C, uPalms: PALM_P, uPalmK: PALM_K, ...(L.field ? { uField: { value: L.field.map }, uFieldAt: { value: L.field.at } } : {}) });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
      varying vec3 vW, vN2, vRp, vRd; varying float vL; varying vec4 vWin; flat varying vec4 vBar; flat varying vec2 vRoof; attribute vec2 roof; attribute float lot; attribute vec4 win, bar; uniform vec4 uPa[${PEEK_N}], uPb[${PEEK_N}];`).replace("#include <project_vertex>", `#include <project_vertex>
      vW = (modelMatrix * vec4(transformed, 1.)).xyz; vN2 = mat3(modelMatrix) * normal; vWin = win; vBar = bar; vRoof = roof;
      vRp = vRd = vec3(0.); vL = 0.; int li = int(lot + .5); if (li > 0) { vec4 A = uPa[li - 1], B = uPb[li - 1]; vec2 q = vW.xz - A.xy, r = A.zw, f = vec2(-r.y, r.x); vec3 e = vW - cameraPosition; vRp = vec3((dot(q, r) - B.z) * B.x, vW.y - .16, dot(q, f) * B.y); vRd = vec3(dot(e.xz, r) * B.x, e.y, dot(e.xz, f) * B.y); vL = B.w > .5 ? lot : -lot; }`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D uStreet;
      const float tile[${HOUSES.length}] = float[](${HOUSES.map(({room}) => Object.keys(PEEKS).sort().indexOf(room).toFixed(1)).join(",")});
      uniform mediump sampler2DArray uPeek; uniform vec4 uPb[${PEEK_N}], uPc[${PEEK_N}]; varying vec3 vW, vN2, vRp, vRd; varying float vL; varying vec4 vWin; flat varying vec4 vBar; flat varying vec2 vRoof;
      float gh(float n){ return fract(sin(n * 91.7) * 43758.5453); } float gn(float x){ float i = floor(x), f = fract(x); return mix(gh(i), gh(i + 1.), f * f * (3. - 2. * f)); }
      ${L.field ? "vec3 uField_(vec2 p); " : ""}float gFine = 0., gHigh = 0., gStep = 0.; vec3 gFrom = vec3(0.); ${PEEK_GLSL} ${FRONTS} ${mirrorGlsl(pc ? 24 : 12, L)}
      ${L.field ? FIELD_ : ""}
      // (the room itself; px: how wide a pixel is, as an angle)
      vec3 look(int i, float px){ vec4 K = uPc[i]; vec3 h = K.xyz; float a = max(2., .44 * h.x), k = uPb[i].w - 1.; vec3 E = vec3(0., 1.65, h.z + a), p = vec3(clamp(vRp.x, .03 - h.x, h.x - .03), clamp(vRp.y, .03, h.y - .03), min(vRp.z, h.z - .02)), d = normalize(p - mix(vRp - vRd, E, ${pc ? ".67" : ".71"}) + vec3(1e-5)) /* (as if seen from partway to where the picture was taken from: less comes into view that the picture hasn't got) */, T = vec3((sign(d.x) * h.x - p.x) / d.x, ((d.y > 0. ? h.y : 0.) - p.y) / d.y, (sign(d.z) * h.z - p.z) / d.z); float s = min(T.x, min(T.y, T.z));
        vec3 q = p + d * s - E; vec2 uv = peekAt(q, h, a).xy;
        float deep = h.z - (p + d * s).z, light = mix(.31, .155, smoothstep(1.2, 8., deep));
        // Until the small pictures arrive, leave the glass dim.
        vec3 first = vec3(.022, .021, .018);
        if (K.w < 1. && textureSize(uStreet, 0).x > 1) {
          float j = tile[i]; vec2 corner = vec2(mod(j, 5.), floor(j / 5.)) * vec2(200.,80.) + 4.;
          vec2 small = (corner + clamp(vec2(uv.x, 1. - uv.y), .006, .994) * vec2(192.,72.)) / vec2(textureSize(uStreet, 0));
          first = textureLod(uStreet, vec2(small.x, 1. - small.y), 0.).rgb;
          first *= first * light * ${HOUSES.map(({room}, i) => room === "museum" ? '(i == '+i+' ? 3.61 : 1.)' : room === "market" ? '(i == '+i+' ? 2.25 : 1.)' : "").filter(Boolean).join(" * ") || "1."};
        }
        if (K.w <= 0.) return first;
        ${pc ? `// Slide nearer things a little against the wall. Soften the depth over the distance of the slide
        // or a chair seen from the side can tear a hole in the picture. Keep the colour sharp.
        vec2 shift = peekAt(p - E, h, a).xy - uv, size = vec2(textureSize(uPeek, 0).xy);
        shift /= 1. + length(shift * vec2(1., .375)) * 90.;
        float z = textureLod(uPeek, vec3(uv, k), log2(1. + 1.65 * length(shift * size))).a;
        uv += shift * (1. - z) * a / mix(a, -q.z, z);` : ""}
        uv = clamp(uv, .006, .994); float l = length(q), lod = log2(max(1., px * (distance(vW, cameraPosition) + s) / l * a / h.x * .5 * float(textureSize(uPeek, 0).x))); vec3 c = textureLod(uPeek, vec3(uv, k), lod).rgb; return mix(first, c * c * light, K.w); }
      // (cloth in folds: how bright a fold is at x, seen from its side by turn)
      float fold(float x, float n, float turn){ float a = x * n + 1.7 * gn(x * 2.3 + n), s = sin(a * 6.2832); return .74 + .2 * s + .16 * turn * cos(a * 6.2832); }
      vec3 cloth(float n){ n = gh(n + 2.3) * 8.; return n < 2.6 ? vec3(.56, .52, .44) : n < 3.8 ? vec3(.52, .40, .24) : n < 4.8 ? vec3(.16, .30, .30) : n < 5.6 ? vec3(.44, .16, .10) : n < 6.6 ? vec3(.30, .34, .22) : vec3(.42, .47, .50); }
      // (upper floors, homes: u, y on the pane, its size, the look inwards)
      vec3 home(vec4 W, vec3 v, float id, float shop, float up){ float a = gh(id * 7.1), b = gh(id * 13.7 + 1.), kind = shop > .5 ? 9. : shop > .2 ? (a < .18 ? 3. : a < .5 ? 4. : a < .84 ? 5. : 7.) : floor(a * 8.); vec3 day = mix(vec3(.50, .56, .62), vec3(.30, .30, .285), up) /* (upstairs, seen from the street, a room is darker still, and warm) */, c;
        // the room: 4.6 wide, 2.7 high, 3.8 deep, lit by its window only
        vec3 R = vec3(max(4.6, W.z + 1.6), max(2.7, W.w + .5), shop > .5 ? 6.5 : 3.8), p = vec3(W.x + (R.x - W.z) * (.2 + .6 * b), W.y + min(.9, R.y - W.w - .2), 0.), s = (step(0., v) * R - p) / (v + sign(v) * 1e-4 + 1e-6); s.z = R.z / v.z; float q = min(s.x, min(s.y, s.z)); vec3 h = p + v * q, wall = mix(vec3(.50, .44, .34), cloth(id * 3.3), .4);
        if (q == s.y) c = v.y > 0. ? vec3(.50, .47, .42) : mix(vec3(.30, .16, .10), vec3(.24, .13, .08), step(.5, fract(h.x * 1.6 + .5 * step(1., mod(h.z * 1.6, 2.)))));
        else { c = wall; if (h.y < .1) c *= .5; if (q == s.z) { float x = h.x - R.x * (.25 + .5 * gh(id + 4.)); if (abs(x) < .45 && h.y < 2.05) c = abs(x) > .38 || h.y > 1.98 ? vec3(.36, .30, .22) : vec3(.035, .03, .028); else { x = abs(x) - 1.25; float y = h.y - 1.5; if (abs(x) < .32 && abs(y) < .24) c = max(abs(x) - .28, abs(y) - .2) > 0. ? vec3(.10, .06, .04) : mix(cloth(id + 9.), vec3(.40, .42, .40), step(.02 + .1 * sin(x * 9.), y)); } } }
        float in1 = 1. / (1. + .55 * h.z * h.z); c *= day * (.10 + .95 * in1 * (q == s.y && v.y < 0. ? 1.5 : 1.)) * .8; if (shop > .5) { vec3 lamp = vec3(0.); float g = 0.; for (int j = 0; j < 3; j++) { vec3 o = vec3(R.x * (.2 + .3 * float(j)), R.y - .75, 2.2 + 1.3 * mod(float(j) + floor(b * 3.), 2.)); float t = dot(o - p, normalize(v)); g += .55 / (.5 + dot(h - o, h - o)); if (t > 0. && t < q * length(v)) { vec3 at = p + normalize(v) * t - o; float d = length(at); lamp += vec3(1., .66, .34) * .10 * exp(-d * 5.); if (d < .10) lamp = vec3(1.15, .84, .50) * (.75 + .25 * smoothstep(-.1,-.05,-d)); else if (length(at.xz) < .012 && at.y > 0.) lamp *= .4; } } c = min(c + c / max(dot(day, vec3(.33)) * .2, .02) * vec3(.10, .068, .036) * g, vec3(1.6)) + lamp; }
        if (shop > .2 && shop < .5) {
          // A suspended ceiling, deep beams, a row of frosted partitions and the top of a file cupboard.
          if (q == s.y && v.y > 0.) {
            vec2 uv = abs(fract(h.xz / vec2(.64, 1.18)) - .5);
            c *= .85 - .40 * smoothstep(.47, .49, max(uv.x, uv.y));
            vec2 l = abs(fract(h.xz / vec2(2.56, 2.36) + vec2(.125, .25)) - .5);
            if (l.x < .086 && l.y < .21) c = vec3(.56, .54, .45) * (.17 + .83 * step(.32, b));
            if (h.z < .32 || abs(h.x - R.x * .5) < .14) c *= .48;
          }
          float d = (1.75 + a - p.z) / v.z; vec3 t = p + v * d;
          if (d < q) {
            float u = fract((t.x + b * .7) / .95);
            if (t.y < 2.55) c = mix(c, vec3(.024,.043,.048), .48);
            if (u < .047 || abs(t.y - 2.55) < .035) c *= .21;
            if (t.y < 2.1 && t.x < 1.75 + b) c = vec3(.038,.024,.016) * (.27 + .73 * step(.025,u));
          }
        }
        if (shop < .2 && b > .62) { float z = (R.y - .35 - p.y) / v.y; vec3 f = p + v * z; if (v.y > .02 && z > 0. && z < q) { vec2 o = f.xz - vec2(R.x * .5, 1.9); float l = length(o), g = abs(mod(atan(o.y, o.x) + id * 6., 1.5708) - .7854); if (l < .1 || (l < .62 && g * l < .075)) c = vec3(.055, .045, .035); } }
        // what hangs behind the glass: 9 cm behind it, so it shifts against the frame
        float z = .09 / v.z, x = W.x + v.x * z, y = W.y + v.y * z, hang = -1., thin = 0.; vec3 cl = cloth(id * 5.7), k = vec3(0.); float over = 1.;
        if (kind < 3.) { float open = kind < 1. ? .20 + .10 * b : kind < 2. ? .30 + .12 * b : .16, d = min(x, W.z - x) / W.z, tie = 1. - .45 * step(kind, .5) * smoothstep(-.75,-.35,-(y/W.w)) * smoothstep(-.1, .3, y / W.w); hang = open * tie - d + .012 * sin(y * 5. + id * 9.); k = cl * fold(x / max(tie, .4), 7. + 4. * a, v.x) * (.55 + .45 * smoothstep(0., .4, y / W.w)); if (kind > 1.5) { float t = fold(x, 9., v.x); c = mix(c, vec3(.62, .62, .58) * day * t * .62, .72); } }
        else if (kind < 4.) { hang = 1.; k = vec3(.60, .58, .52) * fold(x, 6.5 + 3. * b, v.x); thin = .22; float g = smoothstep(-.02,0.,-(abs(x-W.z*(.42+.16*b))-.03*(1.-y/W.w))); k = mix(k, k * .35, g); }
        else if (kind < 5.) { float e = W.w * (.30 + .5 * b); hang = y - e; k = mix(vec3(.58, .53, .42), cl, step(.6, a * 8. - 4.)) * (.86 + .05 * gn(x * 20.)); if (y - e < .035) k *= .55; if (abs(x - W.z * .5) < .006 && y < e && y > e - .16) { c = vec3(.25); } }
        else if (kind < 6.) { float n = 21., r = y * n, f = fract(r), tilt = .32 + .3 * b, low = W.w * .12 * step(.6, b); if (y > low) { over = smoothstep(-(tilt+.16),-(tilt+.1),-f); hang = 1.; k = vec3(.60, .60, .57) * (.55 + .7 * f / tilt) * (.92 + .16 * gh(floor(r))); /* (from afar, where a slat is no wider than a point of the picture: an even tone, no slanted stripes) */ float far2 = clamp(gStep * n * 2.5 - .5, 0., 1.); over = mix(over, tilt + .13, far2); k = mix(k, vec3(.57, .57, .54), far2); if (abs(fract(x / W.z * 2.) - .5) < .012 / W.z) { over = 1.; k = vec3(.4); } } }
        else if (kind < 7.) { float d = min(x, W.z - x) / W.z, e = .5 * step(.5, b) + .24; hang = e - d; float f = fract(y * 14.); k = vec3(.26, .15, .08) * (.5 + .7 * f) * (abs(d - e + .03) < .025 || d < .03 ? 1.2 : 1.); }
        if (hang > 0.) { vec3 lit = k * day * (.62 + .3 * smoothstep(0., W.w, y)); c = mix(c, lit, over * (1. - thin)); } else if (hang > -.05) c *= .55 + .45 * smoothstep(0., .05, -hang); // (its shade on what is behind)
        return c; }`)
      .replace("#include <map_fragment>", fineGlsl(L.tier)).replace("#include <opaque_fragment>", `{
        gStep = fwidth(vW.y); vec3 e = normalize(vW - cameraPosition), n = normalize(vN2); float px = length(fwidth(e)) * .75; vec3 tx = abs(n.y) > .9 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), n)), v = vec3(dot(e, tx), e.y, max(-dot(e, n), .02)), c = vec3(.012, .015, .016);
        float cs = clamp(-dot(e, n), 0., 1.), F = .051 + .68 * pow(1. - cs, 4.) + .35 * pow(1. - cs, 2.); int li = int(abs(vL) + .5) - 1; bool ground = li >= 0 && vRp.y < uPc[li].y - .2 && vW.y - vWin.y < 3.; vec4 W = vWin; vec2 cell = floor(vec2(W.x / W.z * max(vBar.y, 1.), W.y / max(vBar.z, .3)) * .9999); float shop = mod(vBar.w, 2.);
        // (upstairs, glass from one end of the front to the other: a row of offices, each with its own blind, lamps or curtain)
        bool office = W.z > 15. && vW.y - W.y > 3.; vec4 O = W; float oid = vBar.x; if (office) { float n = max(1., floor(vBar.y / 3. + .5)), w = W.z / n, k = clamp(floor(W.x / w), 0., n - 1.); O.x = W.x - k * w; O.z = w; oid = fract(oid + k * .377); shop = .3; }
        if (vColor.r > .5) { if (ground) c = look(li, px); else c = home(O, v, oid, office ? .3 : shop > .5 ? 1. : 0., office ? .3 : smoothstep(4., 5., vW.y - W.y)); c *= vec3(.86, .90, .88);
          // (dust and wiped marks, low down and in the corners, in the light of the day)
          float d = gn(W.x * 3.1 + vBar.x * 9.) * gn(W.y * 2.3 + W.x * .7 + 4.), low = smoothstep(-.5,0.,-W.y); c += vec3(.55, .56, .55) * (.006 + .018 * d + .04 * low * d); }
        else F *= 1.3;
        // the mirror: each pane sits a little differently in its frame, and old glass is not quite flat
        float s = vBar.x * 50. + cell.x * 3.1 + cell.y * 7.7; vec3 m = normalize(n + tx * ((gh(s) - .5) * .022 + .004 * sin(W.y * 2.1 + s)) + vec3(0., 1., 0.) * ((gh(s + 5.) - .5) * .016 + .003 * sin(W.x * 2.6 + s)));
        vec3 r = reflect(e, m); if (dot(r, n) < .01) r = normalize(r + n * (.01 - dot(r, n))); gFine = px; gFrom = vW; /* (a platform's wide roof: the eye is used to its shade there, so the bright street stands clearly in the panes, over a dark hall; and the trees across are seen in them higher up than the roof's edge would really let them) */ bool wide = vRoof.y > 4.2 && vRoof.x < 5. && vW.y < vRoof.x; /* (the market's hall is open to the street: hardly a mirror, only what one sees behind it) */ if (li >= 0 && W.z > 15. && !office) F *= .1; else if (wide) { c *= .55; F = .16 + .84 * pow(1. - cs, 3.2); }
        /* (upstairs, in more than half of the panes, whole coconut palms: such a window hangs a little outwards, so that what stands across shows in it and not only the sky, and years of dust take some of the sky's blue) */ float high = wide ? 0. : smoothstep(4., 5., vW.y - W.y) * step(gh(floor(vBar.x * 977.)), .6); gHigh = high; if (r.y > 0.) r = normalize(vec3(r.x, r.y * mix(1., .5, high), r.z));
        vec3 g = mirror(vW, r, n, wide ? vec2(0.) : vRoof); /* (high windows look up into the palms' heads and the crowns across, not into an even blue: leaves with the sky between them, in each window another part of a tree, in some hardly any) */ if (high > .5) g = mix(g, vec3(dot(g, vec3(.3, .59, .11))) * vec3(.80, .82, .84), .6); else if (vW.y > 3.6 && !wide && r.y > .02) { vec2 u = vec2(dot(r, tx), r.y) * 5. + gh(floor(vBar.x) * 3.3 + 1.7) * 40. + vW.xz * .16; float many = .46 + .13 * gh(vBar.x * 17.3 + 2.), l = mn1(u) * .55 + mn1(u * vec2(3.1, 4.3) + 7.) * .28 + mn1(u * vec2(9., 14.) + 3.) * .17, k = smoothstep(many - .035, many + .035, l); g = mix(vec3(.045, .070, .022) * (.6 + 2.2 * mn1(u * 11.) * mn1(u * 3.7 + 5.)), g * .75, k); } if (office) {
          // A blind in the next office can be a storey away in the reflection.
          // Keep the nearer lamp rails and dark edges distinct against the sky.
          vec2 lightAt = O.xy + (.84 + .32*gh(oid*3.1)) * v.xy / v.z;
          float span = abs(lightAt.x - O.z*.51);
          float lamp = max(span - 1.02,abs(lightAt.y-2.36)-.034);
          float cover = step(.26,gh(oid*13. + 2.7));
          if (abs(span-.79)<.01 && lightAt.y>2.36) c *= .54;
          c *= .68 + .23*gh(oid*11.);
          c += vec3(.75,.597,.36) * cover * (.28*exp(-max(0.,lamp)*9.) + 1.22*(1.-smoothstep(-.008,.014,lamp)));
          F *= .65 + .16*gh(oid);
        } else if (vW.y > 3.9 && !wide) { c = mix(vec3(dot(c, vec3(.33))), c, .35) * .55; F *= high > .5 ? .8 : 1.5; } /* (from the street one sees little more than a dark ceiling up there, and more of the trees) */ outgoingLight = mix(c, g, clamp(F, 0., 1.));
        // bars and frame: a black seal along them, and their shade on the glass
        if (vBar.y > .5) { float X = max(W.z - .09, .1) / vBar.y, x = abs(W.x - .045 - X * clamp(floor((W.x - .045) / X + .5), 0., vBar.y)), Y = vBar.z, y = abs(W.y - .035 - Y * clamp(floor((W.y - .035) / Y + .5), 0., floor(vBar.w * .5))); float d = min(x, y) - .035; outgoingLight *= mix(.06, 1., smoothstep(.006, .010, d)) * (.72 + .28 * smoothstep(.0, .07, d)); }
        if (!(outgoingLight.r + outgoingLight.g + outgoingLight.b >= 0.)) outgoingLight = vec3(.02); // (never a point without a colour: one of them in the picture that everything shiny mirrors, and the whole town is black)
        outgoingLight = min(outgoingLight, vec3(20.));
      }
      if(cutPixel)discard;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "real:glass9" + L.tier + !!L.field; m.name = "real-glass";
  return m;
}
