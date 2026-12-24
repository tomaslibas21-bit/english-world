// The realistic look's materials: each surface's painted texture (surfaces.ts) lit by the sun with its shadows, by the
// light map (sky and bounce light, worked out beforehand) and, for the shine, by the surroundings caught in one picture.
import * as THREE from "three";
import { steadyShadow } from "./light";
import { blow } from "./sway";
import type { SurfaceTextures } from "./surfaces";
import { MURALS, paintMural } from "./town/murals";

export type Tier = "pc" | "phone";
export interface Look {
  tier: Tier; surfaces: Record<string, SurfaceTextures>; lightMap: THREE.Texture | null; lightScale: number;
  /** road paint, stains and cracks: a picture laid over the ground, and where (x, z, 1 / width, 1 / depth) */
  paint: THREE.Texture; paintAt: THREE.Vector4; time: { value: number };
  /** the light over the ground (stage.ts): road markings have none of their own in the light maps */
  field?: { map: THREE.Texture; at: THREE.Vector4 };
  /** a room's own (rooms/room.ts): its four colours for a surface that holds masks (three, and the ground), its sheet of
   *  pictures and signs and the sheet of goods, and the box its reflections are caught in (corner, corner, from where) */
  palettes?: Record<string, RGB3[]>; sheets?: Record<string, THREE.Texture>; box?: { lo: THREE.Vector3; hi: THREE.Vector3; at: THREE.Vector3 };
  /** how a room's floor is used (rooms/wear.ts) */
  wear?: { map: THREE.Texture; at: THREE.Vector4 };
}
type RGB3 = [number, number, number];
export interface Def { surf: string; k?: number; metal?: number; rough?: number; env?: number; bump?: number; special?: "road" | "wall" | "ground" | "mark" | "sand" | "in" | "floor"; /** three colours of the room's go where the surface's masks say */ palette?: boolean; mural?: number; /** indoors: lines in the floor every so many metres, of brass or cut with a saw */ seams?: { m: number; of: "brass" | "saw" }; /** seen from both sides */ two?: boolean; /** what a place of its own adds to the shader (west/, grotto/): `alb` changes the colour \`alb\`, `rough` the roughness \`roughnessFactor\` (GLSL; \`vW\`: the point in the world, \`gH\`: the relief), `edit` anything else */ more?: { key: string; head?: string; alb?: string; rough?: string; edit?: (sh: THREE.WebGLProgramParametersWithUniforms, L: Look) => void } }
/** Materials of places outside the town (each place adds its own; the town never paints their surfaces). */
export const MORE: Record<string, Def> = {};
const DEFS: Record<string, Def> = {
  asphalt: { surf: "asphalt", special: "road", env: 0.7, bump: 0.9 }, pavers: { surf: "pavers", special: "ground", env: 0.6 }, concrete: { surf: "concrete", special: "ground", env: 0.5 },
  stucco: { surf: "stucco", special: "wall", env: 0.35, bump: 0.8 }, stone: { surf: "stone", special: "wall", env: 0.4 }, mural0: { surf: "stucco", special: "wall", env: 0.35, bump: 0.8, mural: 0 }, mural1: { surf: "stucco", special: "wall", env: 0.35, bump: 0.8, mural: 1 }, mural2: { surf: "stucco", special: "wall", env: 0.35, bump: 0.8, mural: 2 }, wood: { surf: "wood", env: 0.7 }, steel: { surf: "paint", env: 1, rough: 0.9 },
  chrome: { surf: "plain", metal: 1, rough: 0.35, env: 1.1 }, clay: { surf: "clay", env: 0.4 }, thatch: { surf: "thatch", env: 0.15, bump: 1.1 }, grass: { surf: "grass", env: 0.12, bump: 0.4 }, soil: { surf: "soil", env: 0.15 },
  trunk: { surf: "trunk", env: 0.25 }, bark: { surf: "bark", env: 0.25 }, adoquin: { surf: "adoquin", special: "ground", env: 0.5 }, plaza: { surf: "plaza", special: "ground", env: 0.5 }, sand: { surf: "sand", special: "sand", env: 0.12 }, brick: { surf: "brick", special: "wall", env: 0.35 }, deck: { surf: "deck", special: "ground", env: 0.4 }, cloth: { surf: "plain", rough: 1.7, env: 0.2 }, mark: { surf: "concrete", special: "mark", env: 0.5, bump: 0.4 },
  // indoors (`floor`: like `ground`, never cut away in front of the learner)
  plaster: { surf: "plaster", special: "in", env: 0.3 }, barro: { surf: "barro", special: "floor", rough: 0.65, env: 1.1 }, pasta: { surf: "pasta", special: "floor", rough: 0.45, env: 1.25, palette: true }, pastaflor: { surf: "pastaflor", special: "floor", rough: 0.45, env: 1.25, palette: true }, ajedrez: { surf: "ajedrez", special: "floor", rough: 0.5, env: 1.2, palette: true }, granito: { surf: "granito", special: "floor", rough: 0.4, env: 1.3 }, ceramic: { surf: "ceramic", special: "floor", rough: 0.55, env: 1.25 }, planks: { surf: "planks", special: "floor", rough: 0.55, env: 1.15 }, speckle: { surf: "speckle", special: "floor", env: 0.5 },
  azulejo: { surf: "azulejo", special: "in", rough: 0.8, env: 1.15 }, talavera: { surf: "talavera", special: "in", rough: 0.8, env: 1.15, palette: true }, marble: { surf: "marble", special: "in", rough: 0.45, env: 1.3 }, weave: { surf: "weave", special: "in", env: 0.25 }, leather: { surf: "leather", special: "in", rough: 0.85, env: 0.95 }, tule: { surf: "tule", special: "in", env: 0.35 }, petate: { surf: "petate", special: "in", env: 0.4 }, wool: { surf: "wool", special: "in", env: 0.15 }, acoustic: { surf: "acoustic", special: "in", env: 0.2 }, brushed: { surf: "brushed", special: "in", metal: 1, env: 1 }, brass: { surf: "brushed", special: "in", metal: 1, rough: 0.8, env: 1 }, oak: { surf: "grain", special: "in", rough: 0.6, env: 1.15 }, boards: { surf: "planks", special: "in", env: 0.8 }, lacquer: { surf: "plain", special: "in", rough: 0.42, env: 0.9 }, linen: { surf: "weave", special: "in", env: 0.2, two: true }, mirror: { surf: "plain", special: "in", metal: 1, rough: 0.03, env: 1, bump: 0 }, leafy: { surf: "plain", special: "in", rough: 1.1, env: 0.5, two: true },
  zellige: { surf: "zellige", special: "in", rough: 0.8, env: 1.15 },
  // (floors: `losa` slabs of stone 60 by 90, `porcelana` large plain tiles 60 by 60, `terrazo` poured in one piece with lines of brass, `concreto` polished, with saw cuts, `alfombra` carpet tiles 50 by 50, `mosaico` plain cement tiles 20 by 20, `ajedrez` the same in two colours: a room's `palettes`)
  losa: { surf: "losa", special: "floor", rough: 0.75, env: 1.05 }, porcelana: { surf: "porcelana", special: "floor", rough: 0.6, env: 1.15 }, terrazo: { surf: "terrazo", special: "floor", rough: 0.42, env: 1.3, seams: { m: 3.6, of: "brass" } }, concreto: { surf: "concreto", special: "floor", rough: 0.6, env: 1.05, seams: { m: 3, of: "saw" } }, alfombra: { surf: "alfombra", special: "floor", env: 0.12 }, mosaico: { surf: "mosaico", special: "floor", rough: 0.6, env: 1.1 },
  // (walls: `plaster` as on this coast, `cal` old lime plaster with mended patches, `pintura` plain new paint, `zellige` and `azulejo` glazed tiles, each with its own tone and tilt)
  cal: { surf: "cal", special: "in", env: 0.25 }, pintura: { surf: "pintura", special: "in", rough: 0.9, env: 0.4 },
  painted: { surf: "plain", special: "in", rough: 0.95, env: 0.55 }, // painted wood: panelling, not as shiny as lacquer
  tejas: { surf: "tejas", env: 0.25 }, plain: { surf: "plain", env: 0.7 }, gloss: { surf: "plain", rough: 0.3, env: 1 }, rubber: { surf: "plain", rough: 1.45, env: 0.4 }, wire: { surf: "plain", rough: 1.45, env: 0.4 },
};
/** The painted surfaces the materials above need outdoors. */
export const SURFACES_USED = [...new Set(Object.values(DEFS).filter((d) => d.special !== "in" && d.special !== "floor").map((d) => d.surf))];
/** The painted surfaces these materials need (a room paints only its own). */
export const surfacesFor = (names: Iterable<string>) => [...new Set(["plain", ...[...names].map((n) => (DEFS[n] ?? MORE[n])?.surf ?? "plain")])];

/** A walk with the camera behind the learner: what stands between `a` and `b` is left out, `a.w` metres round the line. */
export const SEE = { a: { value: new THREE.Vector4() }, b: { value: new THREE.Vector3(0, 1, 0) } };

/** The learner in the leaves (green/brush.ts sets it): where they are and have just been (x, y of the feet, z), and how hard they push (0 to 1; below 0: swinging back). */
export const BRUSH = { at: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, on: { value: 0 } };

/** Whoever walks about throws a shadow of their own (person.ts OwnShadow) on everything that stands still. */
const none = (() => { const t = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; return t; })(), noneIn = new THREE.WebGLRenderTarget(4, 4, { depthTexture: none });
/** (its stand-in while nobody walks has to be a real depth picture too) */
export const readyWalker = (r: THREE.WebGLRenderer) => { const t = r.getRenderTarget(); r.setRenderTarget(noneIn); r.clear(); r.setRenderTarget(t); WALKER.map.value = none; WALKER.on.value = 0; };
export const WALKER: { map: { value: THREE.Texture }; m: { value: THREE.Matrix4 }; on: { value: number } } = { map: { value: none }, m: { value: new THREE.Matrix4() }, on: { value: 0 } };
/** What moves near the learner (traffic, passers-by) throws its shade from one more small picture, drawn every time. */
export const MOVES: { map: { value: THREE.Texture }; m: { value: THREE.Matrix4 }; on: { value: number } } = { map: { value: none }, m: { value: new THREE.Matrix4() }, on: { value: 0 } };
/** The whole town's shade, drawn once: it takes over where the fine shadows round the learner end. */
export const FAR: { map: { value: THREE.Texture }; m: { value: THREE.Matrix4 } } = { map: { value: none }, m: { value: new THREE.Matrix4() } };
/** `W`: a point in the town (GLSL), `N`: its normal there. */
export const farGlsl = (n: number) => `uniform sampler2DShadow uFarMap; uniform mat4 uFarM; float farSun(vec3 W, vec3 N){
  float e = 0.;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  vec3 nc = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w; e = smoothstep(0., .05, min(min(nc.x, nc.y), min(1. - nc.x, 1. - nc.y))); if (e > .999) return 1.;
  #endif
  vec3 c = (uFarM * vec4(W + N * .09, 1.)).xyz; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return 1.; float s = 0.; for (int i = 0; i < ${n}; i++) { float r = sqrt((float(i) + .5) / ${n}.), a = float(i) * 2.39996; s += texture(uFarMap, vec3(c.xy + vec2(cos(a), sin(a)) * r * uFarR, c.z - .0004)); } return mix(s / ${n}., 1., e); }`;
export const FAR_R = { value: 0.0006 };
/** Small parts of buildings (kit.ts `fine`, marked in their colour's fourth number) go out point by point over the last metres of their reach: from, to (m). */
export const FINE: Record<Tier, [number, number]> = { pc: [46, 62], phone: [23, 33] };
const fineGlsl = (t: Tier) => `if (vColor.a > .25 && vColor.a < .75 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < smoothstep(${FINE[t][0]}., ${FINE[t][1]}., distance(vW, cameraPosition))) discard;`;
/** Clouds passing the sun: a slow, soft pattern drawn over the ground, and where it has got to. */
export const CLOUDS = { at: { value: new THREE.Vector2() }, k: { value: 0 } };
export const CLOUD_GLSL = `uniform vec2 uCloudAt; uniform float uCloudK; float ch(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ch(i), ch(i + vec2(1., 0.)), f.x), mix(ch(i + vec2(0., 1.)), ch(i + vec2(1., 1.)), f.x), f.y); }
  float cloudSun(vec2 p){ vec2 q = (p - uCloudAt) / 46.; float n = cn(q) * .62 + cn(q * 2.3 + 4.) * .28 + cn(q * 5.1) * .1; return 1. - uCloudK * smoothstep(.52, .70, n); }`;

/** Where the town is dirty, worn or sandy (town/wear.ts draws it): red dirt, green worn, blue sand; `at`: x from, z from, 1 / width, 1 / depth (0: nothing). */
export const WEAR = { map: { value: new THREE.Texture() as THREE.Texture }, at: { value: new THREE.Vector4() } };
/** Stones that repeat with their picture get a shade each, by their place in the town: rows of `n` by `m` in a picture, every other row half a stone on, `j`: how much the rows are shifted (as in surfaces.ts). */
const STONES: Record<string, { n: number; m: number; half: boolean; j: string }> = { pavers: { n: 6, m: 12, half: true, j: "(mh(vec2(mod(row, 12.), 3.)) - .5) * .12" }, adoquin: { n: 12, m: 24, half: true, j: "(mh(vec2(mod(row, 24.), 5.)) - .5) * .08" }, plaza: { n: 8, m: 8, half: false, j: "0." } };
/** What the outdoor ground gets besides its painted surface: a shade for each stone, repairs and sealed cracks in the asphalt, then wear, dirt and sand. */
const groundGlsl = (surf: string, road: boolean, pc: boolean) => { const s = STONES[surf], soft = surf === "sand" || surf === "grass" || surf === "soil" || surf === "deck"; return `
  { float tone = mn(mq * .041) * .55 + mn(mq * .137 + 3.) * .45; alb *= mix(vec3(.80, .785, .765), vec3(1.17, 1.165, 1.16), tone); }
  ${s ? `{ vec2 q = vMapUv * vec2(${s.n}., ${s.m}.), fq = fwidth(vMapUv) * vec2(${s.n}., ${s.m}.); float row = floor(q.y); q.x += ${s.half ? "mod(row, 2.) * .5 + " : ""}${s.j}; vec2 id = vec2(floor(q.x), row); float a = mh(id * .173 + .31), b = mh(id * .311 + 7.7), far = 1. - smoothstep(.35, 1.1, max(fq.x, fq.y));
    vec3 one = mix(vec3(.83, .81, .79), vec3(1.15, 1.15, 1.16), a); one = mix(one, one * vec3(1.05, .97, .90), step(.7, b)); one = mix(one, vec3(1.34, 1.32, 1.28), step(.975, a)); one = mix(one, one * .74, step(.955, b)); alb *= mix(vec3(1.), one, far); }` : ""}
  ${road ? `{ vec2 c = floor(vW.xz / vec2(9.5, 7.)), f = vW.xz - (c + .5) * vec2(9.5, 7.); float h = mh(c + 3.1), h2 = mh(c * 1.7 + 9.); if (h > .56) { vec2 at = (vec2(h2, mh(c + 21.)) - .5) * vec2(4.6, 3.4), sz = vec2(.45 + 1.7 * fract(h * 17.), .4 + 1.1 * fract(h2 * 13.)); vec2 d = abs(f - at) - sz; float sd = max(d.x, d.y) + (mn(vW.xz * 2.1) - .5) * .09, fw = max(fwidth(sd), .006), in_ = smoothstep(fw, -fw, sd); alb = mix(alb, alb * (h2 > .45 ? vec3(.60, .60, .61) : vec3(1.22, 1.19, 1.14)) * (.92 + .16 * mn(vW.xz * 9.)), in_ * .85); float seam = smoothstep(.035 + fw, .012, abs(sd)); alb = mix(alb, vec3(.028, .027, .027), seam * .75 * smoothstep(.25, .5, mn(vW.xz * 1.7 + 5.))); gTx.a = mix(gTx.a, .55, seam * .7); } }
    { vec2 w = vW.xz + (vec2(mn(vW.xz * .9), mn(vW.xz * .9 + 31.)) - .5) * 1.5; float n = mn(w * .21) + .22 * mn(w * .9 + 2.) - .61, e = max(fwidth(n), .0005), k = smoothstep(e + .0026, .0009, abs(n)) * smoothstep(.42, .6, mn(vW.xz * .11 + 13.)); alb = mix(alb, vec3(.028, .027, .027), k * .66 * min(1., .0045 / e)); gTx.a = mix(gTx.a, .5, k * .6); }` : ""}
  ${surf === "concrete" ? `if (vW.y < .6) { vec2 c = vW.xz / 1.55, e = (.5 - abs(fract(c) - .5)) * 1.55, fw = max(fwidth(vW.xz) * 1.55, vec2(.002)); vec2 j = smoothstep(vec2(.004) + fw, vec2(.002), e) * min(vec2(1.), .009 / fw); alb *= (.93 + .14 * mh(floor(c) + .7)) * (1. - .62 * max(j.x, j.y)); }` : ""}
  { vec2 wu = (vW.xz - uWearAt.xy) * uWearAt.zw; vec3 we = texture2D(uWear, wu).rgb * step(.0001, uWearAt.z) * step(0., min(min(wu.x, wu.y), min(1. - wu.x, 1. - wu.y))) * (1. - smoothstep(.5, 1.1, vW.y)); float loose = mn(vW.xz * 3.7) * .6 + mn(vW.xz * 11.) * .4, low = smoothstep(.8, .3, gH);
    float di = clamp(we.r * ${soft ? "0." : "(.55 + loose * .95)"} + we.r * low * .25, 0., .92); alb = mix(alb, alb * vec3(.40, .355, .30), di);
    ${road ? "alb *= 1. - .3 * min(1., we.g * 1.3);" : soft ? "" : "alb = mix(alb, alb * vec3(1.17, 1.15, 1.12), min(1., we.g * 1.6));"} gTx.a = clamp(gTx.a * (1. - .3 * min(1., we.g * 1.4)) + di * .05, 0., 1.);
    ${soft ? "" : `float sa = smoothstep(.16, .85, we.b * (.75 + low * .5) + (loose - .55) * .55 * smoothstep(.05, .3, we.b) + (mn(vW.xz * 47.) - .5) * .3 * smoothstep(.05, .3, we.b)) * .84; alb = mix(alb, vec3(.56, .465, .335) * (.85 + .3 * loose), sa); gTx.a = mix(gTx.a, .97, sa);`} }
  ${s && pc ? `{ vec2 c = floor(vW.xz * 1.35), f = fract(vW.xz * 1.35) - .5; float h = mh(c + 5.3); if (h > .74) { vec2 o = (vec2(mh(c + 1.1), mh(c + 8.2)) - .5) * .8; float d = length((f - o) * vec2(1., .8 + .5 * h)) - (.012 + .02 * fract(h * 31.)); alb *= 1. - .5 * smoothstep(max(.006, fwidth(d)), -.004, d); } }` : ""}`; };
/** Tiles indoors that repeat with their picture: `n` by `m` in it, every other row `half` a tile on, how much their tones differ, how much they lean. */
const TILES: Record<string, { n: number; m: number; half?: boolean; tone: number; tilt?: number }> = { barro: { n: 8, m: 8, tone: 0.17 }, pasta: { n: 8, m: 8, tone: 0.07 }, pastaflor: { n: 8, m: 8, tone: 0.07 }, ajedrez: { n: 8, m: 8, tone: 0.09 }, granito: { n: 4, m: 4, tone: 0.05 }, ceramic: { n: 6, m: 6, tone: 0.06 }, losa: { n: 4, m: 6, half: true, tone: 0.15 }, porcelana: { n: 4, m: 4, tone: 0.035 }, alfombra: { n: 4, m: 4, tone: 0.09 }, mosaico: { n: 8, m: 8, tone: 0.1 }, zellige: { n: 24, m: 8, tone: 0.1, tilt: 0.05 }, azulejo: { n: 8, m: 8, tone: 0.06, tilt: 0.022 }, talavera: { n: 4, m: 4, tone: 0.05, tilt: 0.015 } };
/** How round the edges of things are indoors (m), by their surface; what isn't here has none of its own (glass, leaves, cloth). */
const RIMS: Record<string, number> = { grain: 0.0035, planks: 0.004, marble: 0.004, plain: 0.003, plaster: 0.01, cal: 0.012, pintura: 0.006, brushed: 0.0014, paint: 0.0018, clay: 0.004, stone: 0.006, leather: 0.005, concrete: 0.008, brick: 0.008 };
/** Bends the light on a flat face towards its rims, as if they were rounded: no more shapes needed. Far off an edge is thinner than a pixel: then a little of it stays. (`eR`: how much of an edge a point is.) */
const rimGlsl = (r: number) => `
  if (vRim.z > 0.) { vec2 p = vRim.xy, s = vRim.zw, fw = fwidth(p), rr = min(max(vec2(${r}), fw * 1.3), s * .32), b = (clamp(1. - (s - p) / rr, 0., 1.) - clamp(1. - p / rr, 0., 1.)) * min(vec2(1.), ${(r * 2.4).toFixed(5)} / rr);
    vec3 dX = dFdx(-vViewPosition), dY = dFdy(-vViewPosition); vec2 px = dFdx(p), py = dFdy(p); float dt = px.x * py.y - px.y * py.x; if (abs(dt) > 1e-14) { vec3 U = (dX * py.y - dY * px.y) / dt, V = (dY * px.x - dX * py.x) / dt; normal = normalize(normal + U * b.x + V * b.y); eR = max(abs(b.x), abs(b.y)); } }`;
/** Walls that get dirty at their foot. */
const PLASTERS = ["plaster", "cal", "pintura"];
/** What floors, tiles and walls indoors get besides their painted surface: a tone for each tile, seams, and the room's own wear (rooms/wear.ts). */
const insideGlsl = (d: Def, floor: boolean, pc: boolean) => { const t = TILES[d.surf], soft = d.surf === "alfombra", waxed = ["barro", "planks", "pasta", "pastaflor", "ajedrez", "mosaico", "concreto"].includes(d.surf), k = (1 / (d.rough ?? 1)).toFixed(2); return `${t ? `
  { vec2 q = vMapUv * vec2(${t.n}., ${t.m}.), fq = fwidth(vMapUv) * vec2(${t.n}., ${t.m}.); ${t.half ? "q.x += mod(floor(q.y), 2.) * .5;" : ""} vec2 id = floor(q); float a = mh(id * .173 + .31), b = mh(id * .311 + 7.7); tFar = 1. - smoothstep(.35, 1.1, max(fq.x, fq.y)); tId = id;
    vec3 one = vec3(1.) + (a - .5) * 2. * vec3(${t.tone}, ${(t.tone * 0.97).toFixed(3)}, ${(t.tone * 0.92).toFixed(3)}); one *= mix(vec3(1.), vec3(${(1 + t.tone * 0.35).toFixed(3)}, 1., ${(1 - t.tone * 0.6).toFixed(3)}), step(.72, b)); one *= 1. - ${(t.tone * 0.9).toFixed(3)} * step(.94, a); ${soft ? "one *= .95 + .1 * mod(id.x + id.y, 2.);" : ""} alb *= mix(vec3(1.), one, tFar); gTx.a = clamp(gTx.a + (b - .5) * .13 * tFar, .04, 1.); }` : ""}
  ${floor ? `${d.seams ? `{ vec2 e = (.5 - abs(fract(vW.xz / ${d.seams.m.toFixed(2)} + vec2(.5, .31)) - .5)) * ${d.seams.m.toFixed(2)}, fw = max(fwidth(vW.xz), vec2(.0008)), j2 = (1. - smoothstep(vec2(.0022), vec2(.0022) + fw, e)) * min(vec2(1.), .0055 / fw); float j = max(j2.x, j2.y); ${d.seams.of === "brass" ? "alb = mix(alb, vec3(.52, .36, .17), j * .9); gTx.a = mix(gTx.a, .5, j);" : "alb *= 1. - .72 * j; gTx.a = mix(gTx.a, 1.3, j);"} }` : ""}
  ${d.surf === "concreto" ? "{ vec2 w = vW.xz + (vec2(mn(vW.xz * .9), mn(vW.xz * .9 + 31.)) - .5) * 1.3; float n = mn(w * .27) + .22 * mn(w * .9 + 2.) - .6, e = max(fwidth(n), .0004), c = smoothstep(e + .0008, .0002, abs(n)) * smoothstep(.45, .6, mn(vW.xz * .13 + 13.)); alb *= 1. - .5 * c * min(1., .0026 / e); }" : ""}
  { vec2 wu = (vW.xz - uWearAt.xy) * uWearAt.zw; vec3 we = texture2D(uWear, wu).rgb * step(.0001, uWearAt.z); float lo = mn(vW.xz * 3.7) * .6 + mn(vW.xz * 13.) * .4, low = smoothstep(.85, .4, gH);
    float di = clamp(we.r * (.45 + lo * .95) + low * ${soft ? "0." : "(.12 + .4 * we.r + .3 * we.g)"}, 0., .92); alb = mix(alb, alb * vec3(.42, .37, .31), di * .85); gTx.a = mix(gTx.a, .95 * ${k}, di * .42);
    float gr = min(1., we.g * (.7 + .6 * lo)) * (1. - di); ${soft ? "alb *= 1. - .14 * gr;" : waxed ? `alb *= 1. + .15 * gr; gTx.a *= 1. - .4 * gr;` : `alb *= 1. - .07 * gr; gTx.a += .24 * ${k} * gr;`}
    ${soft ? "" : `float sc = smoothstep(.08, .5, we.b); alb = mix(alb, alb * .45, sc * .6); gTx.a = mix(gTx.a, .7 * ${k}, sc * .5); gTx.a *= .86 + .3 * mn(vW.xz * 1.1 + 5.) ${pc ? "+ .06 * mn(vW.xz * 41.)" : ""};`} }` : PLASTERS.includes(d.surf) ? `${d.surf === "cal" ? `
  { float m = mn(mq * .62 + 11.) * .56 + mn(mq * 1.9 + 3.) * .26 + mn(mq * 6.3) * .12 + mn(mq * 27.) * .06, fw = max(fwidth(m), .004), pa = smoothstep(.655, .655 + fw, m), rim = smoothstep(.63, .65, m) * (1. - smoothstep(.66, .69, m)); float q = mn(mq * .81 + 41.) * .5 + mn(mq * 3.1 + 7.) * .3 + mn(mq * 11.) * .14 + mn(mq * 39.) * .06, fl = smoothstep(.70, .70 + max(fwidth(q), .004), q + .05 * smoothstep(1.2, .1, vW.y)) * (1. - pa);
    alb = mix(alb, vec3(.93, .925, .91) * (.93 + .07 * gH), pa * .75); alb *= 1. - .13 * rim; alb = mix(alb, vec3(.62, .55, .46) * (.8 + .3 * mn(mq * 19.)), fl * .62); alb *= 1. - .2 * smoothstep(.685, .70, q) * (1. - fl); alb *= .93 + .12 * mn(mq * .35 + 5.); }` : ""}
  if (vW.y < 1.6) { vec2 wu = clamp((vW.xz - uWearAt.xy) * uWearAt.zw, vec2(.004), vec2(.996)); vec3 we = texture2D(uWear, wu).rgb * step(.0001, uWearAt.z); float up = .16 + .5 * mn(mq * 1.3 + 3.) + .22 * mn(mq * 6.), f = smoothstep(up, .0, vW.y - .04) * (.35 + 1.1 * we.r + .7 * we.g); alb = mix(alb, alb * vec3(.68, .61, .52), clamp(f, 0., 1.) * .5);
    float s = smoothstep(.76, .84, mn(vec2(mq.x * 2.7, mq.y * 19.))) * smoothstep(.5, .7, mn(mq * .8 + 4.)) * smoothstep(1.05, .55, vW.y) * smoothstep(.02, .12, vW.y), s2 = smoothstep(.8, .86, mn(vec2(mq.x * 9., mq.y * 31.) + 7.)) * smoothstep(.35, .1, vW.y); alb *= 1. - .3 * s * (.4 + we.g) - .3 * s2; }` : ""}`; };
/** Another look at the same picture, turned and larger, laid over it in soft patches: so large even surfaces don't repeat. */
const twice = (pc: boolean) => `{ vec2 r2 = mat2(.8, .6, -.6, .8) * vMapUv * .83 + vec2(.37, .71); float k2 = smoothstep(.36, .64, mn(vMapUv * 1.07 + 9.)); gTx = mix(gTx, texture2D(map, r2), k2); alb = gTx.rgb * gTx.rgb; ${pc ? "gH = mix(gH, texture2D(normalMap, r2).a, k2);" : ""} }`;

/** three.js's look into the surroundings' picture, from the place itself instead of from the middle of the room: the way the
 *  mirrored light comes is followed to the room's walls first, so windows show in the floor where they belong. */
const boxed = () => "uniform vec3 uBoxLo, uBoxHi, uBoxAt;\n" + THREE.ShaderChunk.envmap_physical_pars_fragment.replace("reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );", "reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ); { vec3 bs = (mix(uBoxLo, uBoxHi, step(0., reflectVec)) - vW) / (reflectVec + sign(reflectVec) * 1e-5 + 1e-7); reflectVec = normalize(vW + reflectVec * max(0., min(bs.x, min(bs.y, bs.z))) - uBoxAt); }");

/** Cables and wires, `r` metres thick (half): never thinner than a pixel on the screen; where they would be, they grow fainter instead, so they don't break into dots. */
function thinLine(m: THREE.MeshStandardMaterial, r: number) {
  const px = { value: 0.001 }, size = new THREE.Vector2(), before = m.onBeforeCompile; m.transparent = true; m.depthWrite = false;
  m.onBeforeRender = (g, _s, cam) => { const t = g.getRenderTarget(); px.value = 1.1 / ((t ? t.height : g.getDrawingBufferSize(size).y) * cam.projectionMatrix.elements[5]); };
  m.onBeforeCompile = (sh, g) => { before.call(m, sh, g); sh.uniforms.uPixel = px; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uPixel; varying float vCover;").replace("#include <begin_vertex>", `#include <begin_vertex>\n{ float need = distance((modelMatrix * vec4(position, 1.)).xyz, cameraPosition) * uPixel; transformed += normal * max(0., need - ${r}); vCover = min(1., ${r} / need); }`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vCover;").replace("#include <opaque_fragment>", "diffuseColor.a = vCover;\n#include <opaque_fragment>"); };
  const key = m.customProgramCacheKey; m.customProgramCacheKey = () => key.call(m) + ":wire";
}

const pics = new Map<string, THREE.Texture>(), mural = (i: number, k: number) => { const n = i + ":" + k; let t = pics.get(n); if (!t) { t = new THREE.CanvasTexture(paintMural(MURALS[i], k)); t.anisotropy = 8; pics.set(n, t); } return t; };
export function materials(L: Look): (name: string) => THREE.Material {
  const made = new Map<string, THREE.Material>();
  return (name) => {
    const hit = made.get(name); if (hit) return hit; const full = name, sways = name.endsWith("+"); if (sways) name = name.slice(0, -1); // ("cloth+": the same, moving in the wind)
    // what shines by itself (a lamp's glass, a screen): its tint is its light
    if (name === "glow") { const g = new THREE.MeshBasicMaterial({ vertexColors: true }); g.name = "real-glow"; made.set(name, g); return g; }
    if (name.endsWith("-lit")) { const g = new THREE.MeshBasicMaterial({ vertexColors: true, map: L.sheets?.[name.slice(0, -4)] ?? null, alphaTest: 0.4, alphaToCoverage: true }); g.name = "real-lit"; made.set(name, g); return g; }
    const sheet = L.sheets?.[name.replace(/-.*/, "")], d = sheet ? { surf: "plain", special: "in" as const, env: name.endsWith("-gloss") ? 1 : 0.45, rough: name.endsWith("-gloss") ? 0.4 : 1.25, bump: 0 } as Def : DEFS[name] ?? MORE[name] ?? DEFS.plain, t = L.surfaces[d.surf];
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: d.rough ?? 1, metalness: d.metal ?? 0, shadowSide: THREE.DoubleSide, envMapIntensity: d.env ?? 0.6, map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(d.bump ?? 1, d.bump ?? 1) });
    if (name === "thatch" || d.two) m.side = THREE.DoubleSide; // (the fringe of a palapa is seen from under it too)
    t.map.repeat.setScalar(1 / t.s); t.normal.repeat.setScalar(1 / t.s); if (sheet) { m.map = sheet; m.normalMap = null; }
    const pal = d.palette ? (L.palettes?.[name] ?? [[0.03, 0.08, 0.3], [0.75, 0.45, 0.06], [0.45, 0.12, 0.05], [0.82, 0.78, 0.68]]).map((c) => new THREE.Vector3(...c)) : null, box = L.box;
    if (L.lightMap) { m.lightMap = L.lightMap; m.lightMapIntensity = Math.PI * L.lightScale; }
    const road = d.special === "road", wall = d.special === "wall", mark = d.special === "mark", sand = d.special === "sand", ground = d.special === "ground" || d.special === "floor" || road || mark || sand || name === "grass" || name === "soil"; if (mark) { m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -3; }
    const town = !box && !sheet && d.special !== "in" && d.special !== "floor" && !MORE[name], pc = L.tier === "pc", even = town && ["asphalt", "concrete", "sand", "stucco", "grass"].includes(d.surf), dull = town && !ground && !wall && name !== "thatch" && name !== "tejas" && d.surf !== "trunk" && d.surf !== "bark";
    /* (small parts have a few points of the light map each, and dark neighbours in it: near the ground they never get less than the light over the ground there) */ const small = !!L.field && !box && !!L.lightMap && !mark && !ground;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uWear = box ? { value: L.wear?.map ?? L.paint } : WEAR.map; sh.uniforms.uWearAt = box ? { value: L.wear?.at ?? new THREE.Vector4() } : WEAR.at;
      Object.assign(sh.uniforms, { uWalkMap: WALKER.map, uWalkM: WALKER.m, uWalkOn: WALKER.on, uCloudAt: CLOUDS.at, uCloudK: CLOUDS.k, uFarMap: FAR.map, uFarM: FAR.m, uFarR: FAR_R, uTime: L.time, uMoveMap: MOVES.map, uMoveM: MOVES.m, uMoveOn: MOVES.on }); if (d.mural !== undefined) { sh.uniforms.uMural = { value: mural(d.mural, L.tier === "pc" ? 1 : 0.55) }; sh.uniforms.uMuralAt = { value: new THREE.Vector2(t.s / MURALS[d.mural].w, t.s / MURALS[d.mural].h) }; } if (pal) sh.uniforms.uPal = { value: pal }; if (box) Object.assign(sh.uniforms, { uBoxLo: { value: box.lo }, uBoxHi: { value: box.hi }, uBoxAt: { value: box.at } }); sh.uniforms.uSeeA = SEE.a; sh.uniforms.uSeeB = SEE.b; sh.uniforms.uPaint = { value: L.paint }; sh.uniforms.uPaintAt = { value: L.paintAt };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <project_vertex>", "#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;");
      sh.fragmentShader = steadyShadow(sh.fragmentShader, L.tier === "pc" ? 12 : 5, town && pc)
        .replace("#include <common>", `#include <common>
          varying vec3 vW; uniform float uTime; ${town || box ? "uniform sampler2D uWear; uniform vec4 uWearAt; vec2 tId; float tFar = 0.;" : ""} ${d.mural === undefined ? "" : "uniform sampler2D uMural; uniform vec2 uMuralAt;"} ${CLOUD_GLSL} uniform sampler2DShadow uWalkMap; uniform mat4 uWalkM; uniform float uWalkOn; float walkSun(vec3 n){ if (uWalkOn < .5) return 1.; vec3 c = (uWalkM * vec4(vW + n * .012, 1.)).xyz; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return 1.; float s = 0.; for (int i = 0; i < ${L.tier === "pc" ? 9 : 4}; i++) { float r = sqrt((float(i) + .5) / ${L.tier === "pc" ? 9 : 4}.), a = float(i) * 2.39996; s += texture(uWalkMap, vec3(c.xy + vec2(cos(a), sin(a)) * r * .0042, c.z - .002)); } return s / ${L.tier === "pc" ? 9 : 4}.; }
          uniform sampler2DShadow uMoveMap; uniform mat4 uMoveM; uniform float uMoveOn; float moveSun(vec3 n){ if (uMoveOn < .5) return 1.; vec3 c = (uMoveM * vec4(vW + n * .02, 1.)).xyz; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return 1.; float s = 0.; for (int i = 0; i < ${L.tier === "pc" ? 7 : 4}; i++) { float r = sqrt((float(i) + .5) / ${L.tier === "pc" ? 7 : 4}.), a = float(i) * 2.39996; s += texture(uMoveMap, vec3(c.xy + vec2(cos(a), sin(a)) * r * .0011, c.z - .0008)); } return s / ${L.tier === "pc" ? 7 : 4}.; }
          ${pal ? "uniform vec3 uPal[4];" : ""} uniform vec4 uSeeA; uniform vec3 uSeeB; uniform sampler2D uPaint; uniform vec4 uPaintAt; vec4 gTx; float gH;
          float mh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          float mn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mh(i), mh(i + vec2(1., 0.)), f.x), mix(mh(i + vec2(0., 1.)), mh(i + vec2(1., 1.)), f.x), f.y); }${d.more?.head ?? ""}`)
        .replace("#include <lights_pars_begin>", `#include <lights_pars_begin>`).replace("void main() {", `uniform float uFarR; ${farGlsl(L.tier === "pc" ? 9 : 4)}\nvoid main() {`)
        .replace("#include <envmap_physical_pars_fragment>", box ? boxed() : "#include <envmap_physical_pars_fragment>")
        .replace("#include <map_fragment>", `${fineGlsl(L.tier)}
          ${ground ? "" : "if (uSeeA.w > 0. && vColor.a < 1.5) { vec3 sl = uSeeB - uSeeA.xyz; float st = clamp(dot(vW - uSeeA.xyz, sl) / dot(sl, sl), 0., 1.); if (st < .94 && distance(vW, uSeeA.xyz + sl * st) < uSeeA.w * (.75 + .25 * mh(floor(gl_FragCoord.xy)))) discard; }"}
          ${sheet ? "gTx = texture2D(map, vMapUv); vec3 alb = gTx.rgb; if (gTx.a < .5) discard; gTx.a = .55; gH = .72;" : `gTx = texture2D(map, vMapUv); vec3 alb = gTx.rgb * gTx.rgb; gH = texture2D(normalMap, vNormalMapUv).a;${pal ? " { vec3 ms = alb; alb = (uPal[0] * ms.r + uPal[1] * ms.g + uPal[2] * ms.b + uPal[3] * max(0., 1. - ms.r - ms.g - ms.b)) * (.8 + .26 * gH); }" : ""}`}
          ${even ? twice(pc) : ""}
          ${ground ? "vec2 mq = vW.xz;" : "vec2 mq = vec2(vW.x + vW.z, vW.y);"}
          float mac = mn(mq * .23) * .6 + mn(mq * .9 + 7.) * .4; alb *= ${box && !PLASTERS.includes(d.surf) ? ".93 + mac * .14" : dull ? ".95 + mac * .1" : town && wall ? ".92 + mac * .15" : d.surf === "pintura" ? ".96 + mac * .08" : ".84 + mac * .32"};
          ${box && !sheet && (d.special === "floor" || TILES[d.surf] || PLASTERS.includes(d.surf)) ? insideGlsl(d, d.special === "floor", pc) : ""}
          ${town && ground && !mark ? groundGlsl(d.surf, road, pc) : ""}
          ${wall ? `float foot = smoothstep(.95, .0, vW.y) * (.45 + .8 * mn(vec2(vW.x + vW.z, vW.y * .6) * 1.7)); alb = mix(alb, alb * vec3(.66,.6,.52), clamp(foot, 0., 1.) * .6);
            float run = smoothstep(.62, .95, mn(vec2((vW.x + vW.z) * 2.6, vW.y * .16))); alb *= 1. - run * ${town ? ".17" : ".1"};${town ? " { vec2 wu = (vW.xz - uWearAt.xy) * uWearAt.zw; vec3 we = texture2D(uWear, wu).rgb * step(.0001, uWearAt.z) * step(0., min(min(wu.x, wu.y), min(1. - wu.x, 1. - wu.y))); float up = .5 * mn(mq * 1.3) + .35 * mn(mq * 5.) + .15; alb = mix(alb, alb * vec3(.55, .47, .38) + vec3(.02, .015, .01), clamp(we.r * 1.5, 0., 1.) * smoothstep(1.15 * up, .0, vW.y - .15) * .75); } alb = mix(alb, alb * vec3(1.06, 1.06, 1.05) + .012, smoothstep(2.5, 9., vW.y) * .8);" : ""}` : ""}
          ${d.mural === undefined ? "" : `{ vec3 mu = texture2D(uMural, vMapUv * uMuralAt).rgb; float fl = smoothstep(${d.mural === 2 ? ".79, .83" : ".73, .77"}, mn(vMapUv * 2.3) * .42 + mn(vMapUv * 9.) * .22 + mn(vMapUv * 37.) * .2 + (1. - gH) * .26); alb = mix(mu * mu * .92 * (.55 + .5 * alb), alb * vec3(.8,.76,.68), fl * .85); }`}
          ${road ? `vec2 pu = (vW.xz - uPaintAt.xy) * uPaintAt.zw; if (pu.x > 0. && pu.x < 1. && pu.y > 0. && pu.y < 1.) { vec4 pt = texture2D(uPaint, vec2(pu.x, 1. - pu.y)); float lum = max(pt.r, max(pt.g, pt.b)); float wear = lum > .3 * max(pt.a, .001) ? smoothstep(.2, .5, gH + mn(vW.xz * 2.3) * .45 - .12) : 1.; vec3 pc = pt.rgb / max(pt.a, .001); alb = mix(alb, pc * pc * (.82 + .3 * gH), pt.a * wear); }` : ""}
          ${mark ? `float worn = mn(vW.xz * 1.9) * .55 + mn(vW.xz * 7.) * .3 + mn(vW.xz * 31.) * .28; diffuseColor.a = .94 * (1. - smoothstep(.66, .92, worn + (1. - gH) * .22)); alb = vec3(.92) * (.78 + .3 * mn(vW.xz * 3.1));` : ""}
          ${sand ? `float wet = smoothstep(-71.0 - .5 * sin(vW.x * .21) - .22 * sin(uTime * .5 + vW.x * .06), -72.0, vW.z); alb = mix(alb, alb * vec3(.46,.43,.40), wet);` : ""}
          ${d.more?.alb ?? ""}
          diffuseColor.rgb *= alb;`)
        .replace("#include <color_fragment>", dull ? `#include <color_fragment>
          { float up = max(0., inverseTransformDirection(normalize(vNormal), viewMatrix).y); diffuseColor.rgb = max(diffuseColor.rgb, vec3(.034, .034, .033)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .285, .23), (.035 + .2 * up) * (.5 + mn(mq * 2.3))); }` : town && ground && d.surf === "concrete" ? `
          { vec3 vc = vColor.rgb; float sat = step(vW.y, .6) * smoothstep(.25, .5, max(vc.r, max(vc.g, vc.b)) - min(vc.r, min(vc.g, vc.b))), off = smoothstep(.56, .68, mn(vW.xz * 5.3 + vW.y * 9.) * .42 + mn(vW.xz * 21. + vW.y * 40.) * .3 + mn(vW.xz * .7) * .2 + (1. - gH) * .2); diffuseColor.rgb *= mix(vc, vec3(.95, .92, .87), sat * off); }` : "#include <color_fragment>")
        .replace("#include <roughnessmap_fragment>", `float roughnessFactor = min(1., roughness * gTx.a);${sand ? " roughnessFactor = mix(roughnessFactor, .16, wet * .9);" : ""}${d.more?.rough ?? ""}`)
        .replace("#include <lights_fragment_begin>", "#include <lights_fragment_begin>\nvec3 wNn = inverseTransformDirection(geometryNormal, viewMatrix); float ws = walkSun(wNn) * moveSun(wNn) * cloudSun(vW.xz) * farSun(vW, inverseTransformDirection(geometryNormal, viewMatrix)); ws *= step(.25, vColor.a); reflectedLight.directDiffuse *= ws; reflectedLight.directSpecular *= ws;")
        .replace("#include <lights_fragment_maps>", L.lightMap ? `vec4 lt = texture2D(lightMap, vLightMapUv); ${mark && L.field ? "lt = texture2D(uField, vec2(clamp((vW.x - uFieldAt.x) * uFieldAt.z, 0., 1.), .008 + .484 * clamp((vW.z - uFieldAt.y) * uFieldAt.w, 0., 1.)));" : ""} vec3 li = lt.rgb * lt.rgb * lightMapIntensity * mix(${box ? (d.surf === "plain" ? "1., 1." : ".74, 1.06") : !town ? ".55, 1.08" : d.surf === "plain" || d.surf === "paint" ? "1., 1." : wall && d.surf === "stucco" ? ".86, 1.02" : d.surf === "wood" ? ".84, 1.05" : ".55, 1.08"}, smoothstep(.0, .75, gH)); ${small ? `${name === "cloth" ? "if (true) {" : "if (vColor.a > .25 && vColor.a < .75 && vW.y < 2.6) {"} vec2 fu = clamp((vW.xz - uFieldAt.xy) * uFieldAt.zw, 0., 1.); vec3 fa = texture2D(uField, vec2(fu.x, .008 + fu.y * .484)).rgb, fb = texture2D(uField, vec2(fu.x, .508 + fu.y * .484)).rgb; li = max(li, ${name === "cloth" ? "mix(fb * fb, fa * fa, .75) * lightMapIntensity * .8" : "mix(fb * fb, fa * fa, wNn.y * .5 + .5) * lightMapIntensity * .62 * (1. - .5 * smoothstep(1.9, 2.6, vW.y))"}); /* (cloth lets the day through: its shaded side is never dark) */ }` : ""} irradiance += li;
          float so = clamp(${box ? "sqrt(dot(li, vec3(.33))) * 1.15" : "dot(li, vec3(.33)) * .62"}, 0., 1.); radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * so;`
          : `iblIrradiance += getIBLIrradiance(geometryNormal); radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness);`);
      if ((mark || small) && L.field) { sh.uniforms.uField = { value: L.field.map }; sh.uniforms.uFieldAt = { value: L.field.at }; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uField; uniform vec4 uFieldAt;"); }
      if (box && !sheet && RIMS[d.surf] && !d.more && !ground) { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 rim; varying vec4 vRim;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRim = rim;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vRim; float eR = 0.;").replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>${rimGlsl(RIMS[d.surf])}`).replace("irradiance += li;", "li *= 1. + .3 * eR; irradiance += li;"); }
      if (box && TILES[d.surf]?.tilt) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4((vec3(mh(tId * .17 + 2.1), mh(tId * .23 + 5.3), mh(tId * .31 + 8.9)) - .5) * ${(TILES[d.surf].tilt! * 2).toFixed(3)} * tFar, 0.)).xyz);`);
      if (sways) blow(sh);
      d.more?.edit?.(sh, L);
    };
    m.customProgramCacheKey = () => `${sways ? "sway:" : ""}real:${small ? (name === "cloth" ? "cloth:" : "small:") : ""}${town ? "town-" + (STONES[d.surf] || ["stucco", "paint", "wood", "plain", "sand", "grass", "soil", "deck", "asphalt", "concrete"].includes(d.surf) ? d.surf : "") + dull + ":" : ""}${d.more?.key ?? ""}${sheet ? "sheet" : ""}${pal ? "pal" : ""}${box ? "box" : ""}${d.surf === "plain" ? "p" : PLASTERS.includes(d.surf) ? d.surf : ""}${box && (d.special === "floor" || TILES[d.surf]) ? "in-" + d.surf + name : ""}${box && !sheet && RIMS[d.surf] && !d.more && !ground ? "rim" + RIMS[d.surf] : ""}${d.mural === undefined ? "" : d.mural === 2 ? "mural2" : "mural"}${d.special ?? ""}:${ground}:${!!L.lightMap}:${L.tier}`;
    if (sways) m.alphaToCoverage = true; if (name === "wire") thinLine(m, 0.011);
    m.name = "real-" + full; made.set(full, m);
    return m;
  };
}

/** The finished rooms as one sees them through the street's windows: a picture taken from each room's middle (tools/real/peek.mjs), a layer each,
 *  laid on the walls of a box as large as the room. Filled by town/peek.ts. a: the house's middle, the way to the right as one looks in;
 *  b: how much larger the room is than the house (across, in depth), where the door is, its layer + 1; c: half its width, its height, half its depth, how far it has
 *  come up (0: still the made-up shop). The picture: 280 degrees round, from 53.33 down to 40 up. */
export const PEEK_N = 26; /** where a room's picture for the street is taken from: this far from its middle towards the door (1: at the front wall), about where one looks in from */ export const PEEK_EYE = 0.72;
export const PEEK = { map: { value: new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1) as THREE.DataArrayTexture }, a: { value: Array.from({ length: PEEK_N }, () => new THREE.Vector4()) }, b: { value: Array.from({ length: PEEK_N }, () => new THREE.Vector4()) }, c: { value: Array.from({ length: PEEK_N }, () => new THREE.Vector4()) } };

/** Window glass: the street mirrored in it, and behind it a dim room worked out from the way you look in. */
export function glassMaterial(L: Look): THREE.Material {
  const m = new THREE.MeshStandardMaterial({ color: "#050708", vertexColors: true, roughness: 0.05, metalness: 0, envMapIntensity: 1, shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uPeek: PEEK.map, uPa: PEEK.a, uPb: PEEK.b, uPc: PEEK.c });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; varying vec3 vN2; attribute float lot; uniform vec4 uPa[${PEEK_N}], uPb[${PEEK_N}]; varying vec3 vRp, vRd; varying float vL;`).replace("#include <project_vertex>", "#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vN2 = normalize(mat3(modelMatrix) * objectNormal);\nvRp = vRd = vec3(0.); vL = 0.; int li = int(lot + .5); if (li > 0) { vec4 A = uPa[li - 1], B = uPb[li - 1]; vec2 q = vW.xz - A.xy, r = A.zw, f = vec2(-r.y, r.x); vec3 e = vW - cameraPosition; vRp = vec3((dot(q, r) - B.z) * B.x, vW.y - .16, dot(q, f) * B.y); vRd = vec3(dot(e.xz, r) * B.x, e.y, dot(e.xz, f) * B.y); if (B.w > .5) vL = lot; }");
    sh.fragmentShader = steadyShadow(sh.fragmentShader, L.tier === "pc" ? 12 : 5).replace("#include <common>", `#include <common>
      uniform mediump sampler2DArray uPeek; uniform vec4 uPb[${PEEK_N}], uPc[${PEEK_N}]; varying vec3 vRp, vRd; varying float vL;
      // (the room itself: where the look through this pane meets the room's walls, and what its picture shows there)
      vec3 peek(int i){ vec4 K = uPc[i]; vec3 h = K.xyz, p = vec3(clamp(vRp.x, .03 - h.x, h.x - .03), clamp(vRp.y, .03, h.y - .03), clamp(vRp.z, .03 - h.z, h.z - .03)), d = vRd + vec3(1e-5), t = vec3((sign(d.x) * h.x - p.x) / d.x, ((d.y > 0. ? h.y : 0.) - p.y) / d.y, (sign(d.z) * h.z - p.z) / d.z), q = normalize(p + d * min(t.x, min(t.y, t.z)) - vec3(0., 1.65, h.z * ${PEEK_EYE}));
        float l = log2(max(1., max(length(dFdx(q)), length(dFdy(q))) * float(textureSize(uPeek, 0).x) * .2046)) + 24. * max(0., max(q.y - .6, -.76 - q.y)); /* (above and below what the picture holds: soft, not streaks) */ vec3 c = textureLod(uPeek, vec3(clamp(atan(q.x, -q.z) * .2046278 + .5, .001, .999), clamp((asin(clamp(q.y, -1., 1.)) + .9308) * .6138834, .002, .998), uPb[i].w - 1.), l).rgb; return c * c * 1.9; }
      varying vec3 vW; varying vec3 vN2; float gh(float n){ return fract(sin(n * 91.7) * 43758.5453); }
      vec3 hue(float n){ n = gh(n) * 9.; return n < 1. ? vec3(.62, .53, .38) : n < 2. ? vec3(.40, .27, .16) : n < 3. ? vec3(.10, .22, .13) : n < 4. ? vec3(.12, .30, .30) : n < 5. ? vec3(.50, .20, .10) : n < 6. ? vec3(.58, .38, .10) : n < 7. ? vec3(.33, .07, .08) : n < 8. ? vec3(.68, .66, .60) : vec3(.09, .14, .25); }
      // (goods on a shelf, six or seven of a kind side by side: boxes, bottles, jars; f: the board, across and up; px: how much of a thing one pixel takes)
      vec3 ware(vec2 f, float o, float k, float id, vec3 back, float px){ float g = o + gh(k * 3.1 + id) * 7., n = floor(g / 6.5), x = fract(g) * 2. - 1., kind = gh(n * 5.3 + k * 1.9 + id * 3.7), one = gh(floor(g) * 1.3 + k * 7.7 + id), H = (.52 + .36 * gh(n * 2.1 + k + id)) * (.97 + .06 * one); if (one > .94) H = 0.;
        vec3 c = hue(n * 1.7 + k * 13.1 + id * 7.3), l = kind < .5 ? vec3(.66, .62, .52) : hue(n * 4.1 + k + id); float y = f.y / max(H, .01), w = kind < .36 ? .93 : kind < .7 ? mix(.80, .34, smoothstep(.56, .74, y)) : .82 - .1 * step(.86, y), lab = step(abs(y - (kind < .36 ? .62 : .33)), .15) * step(abs(x), .74), sh = kind < .36 ? .9 + .1 * step(x, .2) : 1.05 - .55 * x * x;
        vec3 t = mix(c, l, lab) * sh * (.88 + .24 * one); float in1 = step(abs(x), w) * step(y, 1.); vec3 far = mix(back, c * .82, .8 * step(f.y, H)); return mix(mix(back * (.75 + .25 * f.y), t, in1), far, smoothstep(.3, .9, px)); }
      // (a framed picture on a wall: land, water or a pattern in two colours)
      vec3 print(vec2 f, float n){ vec3 a = hue(n), b = hue(n + 3.3); float h = gh(n + 8.1), y = f.y + .16 * sin(f.x * (4. + 5. * h) + n); return h < .6 ? mix(a, mix(b, vec3(.66, .6, .48), .5), smoothstep(-.05, .02, y)) : mix(vec3(.64, .58, .46), a, step(length(f * vec2(1., .8) - vec2(.12 * h, 0.)), .52)); }
      vec3 lamps(vec3 h){ vec3 a = h - vec3(1.55, 2.35, 2.1), b = h - vec3(4.05, 2.35, 2.1); return vec3(1., .72, .42) * (1.2 / (.7 + dot(a, a)) + 1.2 / (.7 + dot(b, b))); }
      // (a room behind every pane, worked out from where you look: walls, shelves with goods, a counter with somebody at it, two lamps)
      vec3 room(vec3 w, vec3 n, vec3 d){ vec3 t = normalize(cross(vec3(0., 1., 0.), n)), p = vec3(dot(w, t), w.y - .15, 0.), v = vec3(dot(d, t), d.y, max(-dot(d, n), 1e-3)); float up = floor(p.y / 3.6); p.y -= up * 3.6; const vec3 R = vec3(5.6, 3.4, 5.); float id = floor(p.x / R.x) + up * 31. + floor(abs(n.x) * 3. + .5) * 7.; p.x = mod(p.x, R.x);
        vec3 s = (step(0., v) * R - p) / (v + sign(v) * 1e-4 + 1e-6); s.z = R.z / v.z; float q = min(s.x, min(s.y, s.z)), a = gh(id), b = gh(id + 3.7), shop = step(up, .5), on = max(shop, step(.6, b)); vec3 h = p + v * q, wall = a < .4 ? vec3(.66, .52, .33) : a < .7 ? vec3(.34, .5, .47) : vec3(.62, .34, .25), c;
        if (q == s.y) c = v.y > 0. ? vec3(.5, .4, .28) * (.62 + .38 * step(.14, fract(h.x * 1.5))) : mix(vec3(.46, .36, .26), vec3(.24, .17, .13), abs(mod(floor(h.x * 1.55) + floor(h.z * 1.55), 2.)));
        else { float u = q == s.z ? h.x : h.z + 11., y = (h.y - .42) / .44, k = floor(y), f = fract(y); c = mix(wall * .5, wall, step(1.02, h.y));
          if (shop > .5 && k >= 0. && k < 4. && (q == s.z ? b > .25 : a > .5)) { vec3 B = c * .42; c = f < .075 ? vec3(.30, .19, .10) * (f < .02 ? .5 : 1.) : abs(fract(u / 1.12) - .5) > .487 ? vec3(.22, .14, .075) : ware(vec2(0., (f - .075) / .925), u * (7.5 + 3. * gh(k * 2.7 + id)), k, id, B, (length(w - cameraPosition) + h.z) * .0105) * (.62 + .38 * smoothstep(1., .72, f)); }
          else if (abs(h.y - 1.8) < .45) { float g = abs(fract(u / 2.4) - .5); if (g < .21) c = g < .195 && abs(h.y - 1.8) < .41 ? (g < .165 && abs(h.y - 1.8) < .34 ? print(vec2((fract(u / 2.4) - .5) / .165, (h.y - 1.8) / .34), floor(u / 2.4) + id * 2.) * .8 : vec3(.6, .56, .48)) : vec3(.10, .06, .035); } }
        c *= vec3(.42, .47, .52) * exp(-h.z * .42) + lamps(h) * on;
        float z = 3.1 / v.z; vec3 m = p + v * z; if (shop > .5 && z < q) { float x = m.x - 1.1 - 3.4 * gh(id + 11.), sw = clamp((1.46 - m.y) * 1.3, 0., 1.), bd = max(abs(x) - .19 * sqrt(sw), m.y - 1.46), hd = length(vec2(x * 1.12, (m.y - 1.6) * .84)) - .092; vec3 l = vec3(.10, .11, .12) + lamps(m) * .62; c = mix(c, mix(vec3(.07, .10, .16), vec3(.34, .27, .19), gh(id + 5.)) * l, smoothstep(.012, -.012, bd)); c = mix(c, (m.y > 1.625 || abs(x) > .068 ? vec3(.035, .026, .02) : vec3(.30, .17, .105)) * l, smoothstep(.01, -.01, hd)); if (b > .3 && m.y < 1.04 && abs(m.x - 2.7) < 2.2) c = (m.y > .98 ? vec3(.55, .42, .3) : vec3(.34, .2, .11) * (.8 + .2 * step(.06, fract(m.x * 2.2)))) * l; }
        z = 2.1 / v.z; if (on > .5 && z < q) { m = p + v * z; float x = m.x < 2.8 ? m.x - 1.55 : m.x - 4.05, r = length(vec2(x, m.y - 2.35)); if (m.y > 2.45 && abs(x) < .007) c *= .2; c += vec3(1., .66, .34) * .012 / (r * r + .02); c = mix(c, vec3(5., 3.7, 2.1), smoothstep(.125, .1, r)); }
        return c; }`)
      .replace("#include <map_fragment>", fineGlsl(L.tier)).replace("#include <emissivemap_fragment>", "int li = int(vL + .5) - 1; vec3 seen = peek(max(li, 0)); if (vColor.r > .5) totalEmissiveRadiance += mix(room(vW, normalize(vN2), normalize(vW - cameraPosition)) * .55, seen, li >= 0 && vRp.y < uPc[max(li, 0)].y - .2 ? uPc[max(li, 0)].w : 0.);")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.specularColor = vec3(.15); material.specularColorBlended = vec3(.15); material.specularF90 = .62;");
  };
  m.customProgramCacheKey = () => "real:glass" + L.tier; m.name = "real-glass";
  return m;
}

/** Glass one sees through: a bus shelter's back, the lighthouse's lantern. */
export const paneMaterial = (L: Look, clean = false): THREE.Material => looseMaterial(L, { color: "#e6f0ec", roughness: 0.04, transparent: true, opacity: clean ? 0.07 : 0.17, depthWrite: false, envMapIntensity: 1.3, side: THREE.DoubleSide }, undefined, clean ? "pane-clean" : "pane");

/** Things that move or are drawn many times (leaves, the taxis, people): lit by the surroundings' picture. */
export function looseMaterial(L: Pick<Look, "tier">, p: THREE.MeshPhysicalMaterialParameters & { physical?: boolean }, edit?: (sh: THREE.WebGLProgramParametersWithUniforms) => void, key = "") {
  const { physical, ...q } = p, m = physical ? new THREE.MeshPhysicalMaterial(q) : new THREE.MeshStandardMaterial(q as THREE.MeshStandardMaterialParameters);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uFarMap: FAR.map, uFarM: FAR.m, uFarR: FAR_R }); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vFw;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvec4 fwP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nfwP = instanceMatrix * fwP;\n#endif\nvFw = (modelMatrix * fwP).xyz;");
    sh.fragmentShader = steadyShadow(sh.fragmentShader, L.tier === "pc" ? 12 : 5).replace("#include <common>", "#include <common>\nvarying vec3 vFw; uniform float uFarR;").replace("void main() {", `${farGlsl(4)}\nvoid main() {`).replace("#include <lights_fragment_begin>", "#include <lights_fragment_begin>\nfloat fsun = farSun(vFw, vec3(0.)); reflectedLight.directDiffuse *= fsun; reflectedLight.directSpecular *= fsun;"); edit?.(sh); };
  m.customProgramCacheKey = () => "real-loose:" + key + L.tier + !!physical;
  return m;
}
