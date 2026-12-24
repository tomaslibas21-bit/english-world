// Puts the realistic taxi street together: surfaces, scenery with its light map, plants, taxis, sky, sun and its
// shadows, reflections, and (computers) the camera's film: glow, depth of field, a touch of grain. Used by the game's
// "cinematic" world style and by the sample page (sample/).
import { NEAR_GLSL, Near } from "./near";
import { makeLitter } from "./town/litter";
import { makeFar, type Far } from "./far/far";
import { STANDING, rise } from "./far/plan";
import * as THREE from "three";
import { loose } from "./squeeze";
import type { Field } from "./person";
import { FILM_GLSL, SUN, SUN_COLOR, SUN_OFF, SUN_OWN, installFilm, makeSky } from "./light";
import { BRUSH, FAR, FAR_R, MOVES, SURFACES_USED, readyWalker, type Look, type Tier } from "./materials";
import { Brush } from "./green/brush";
import { findLawns, makeLawns, type Lawn } from "./green/grass";
import { buildPlants, buildTrunks, type Plants } from "./plants";
import { PAINT_AREA, drawPaint } from "./street";
import { paintSurfaces } from "./surfaces";
import { hex } from "./street";
import { Cars, type Car } from "./taxi";
import { loadFleet } from "./cars/fleet";
import { PARKED } from "./town/plan";
import { Traffic, drivers } from "./town/traffic";
import { ZONES, groundY, onRoad, type Kits, type Zone } from "./town/ground";
import { letters } from "./rooms/letters";
import { makeSigns } from "./town/signs";
import { touches, Touches } from "./touch";
import { AIRPORT_SIGNS, Detail, buildTown, townMeshes } from "./town/town";
import { dressWindows, mirrored } from "./town/glass";
import { Peeks } from "./town/peek";
import { makeDecals } from "./town/decals";
import { makeShore } from "./town/shore";
import { makeStreets } from "./town/streets";
import { makePapel } from "./town/papel";
import { makeWater } from "./town/water";
import { makeWear } from "./town/wear";
import { makePatina } from "./town/patina";
import { View } from "./view";
import { glance } from "./glance";
import { PACE } from "./pace";
import { roundAbout } from "./six";
import { rooted, bare, depths, pictureOnce, sheetOnce, slim, thinShadow } from "./thrift";
import { WIND_TIME } from "./wind";
const size2 = new THREE.Vector2();

export const LIGHT_SCALE = 2.4;
/** `light`: one picture for each part of town (null: none yet, the sky alone lights it). */
export interface StageAssets { clouds: string; light: ((z: Zone) => string) | null; field?: string; /** which cars stand about, when somebody else drives the rest (the game's own: drive/) */ cars?: Car[] }
/** The light over the ground, for whoever walks there (tools/real/bake.py ... field): x from, z from, 1 / width, 1 / depth. */
export const FIELD_AT = new THREE.Vector4(-114, -88, 1 / 252, 1 / 176);
export interface Stage { /** the rooms behind the windows near by */ peeks: Peeks; tier: Tier; group: THREE.Group; /** the shapes before they were put together, for the light bake (development only: they are large) */ kits: Kits | null; /** what the camera must not go through */ view: View; plants: Plants; /** the country beyond the town */ far: Far; /** the learner in the leaves */ brush: Brush; /** where grass grows */ lawn: Lawn; cars: Cars; traffic: Traffic; /** how many cars at the head of the list are parked */ parked: number; /** the small life, once it has come in (life/life.ts) */ life: { update(dt: number, cam: THREE.PerspectiveCamera | null, me: THREE.Vector3): void; dispose(): void } | null; /** 0 to 1: one goes by fast (in a car, drive/) */ hurry: number; /** draws the shadows again (something still has changed) */ again(): void; /** the far shade again, as far west as `x0` (a place beyond the town has come in; `ready`: shows and hides what stands for its plants) */ wider(x0: number, ready: (on: boolean) => void): void; moving: THREE.Scene; sun: THREE.DirectionalLight; env: THREE.Texture | null; field: Field | undefined; time: { value: number }; look: Look; /** how much wider the eyes open where they stand: 1 in the sun, up to 1.42 in deep shade */ adapt(dt: number, x: number, z: number, /** how bright it is there, where somebody else knows (west/) */ light?: number): number; /** `ahead`: the middle of the fine shadows, for whoever is quicker than on foot (else the learner) */ update(dt: number, eye?: THREE.PerspectiveCamera, me?: THREE.Vector3, ahead?: THREE.Vector3): void; people: { at: { x: number; z: number }[] }; dispose(): void }


const load = (url: string, linear = true) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; loose(2, t); ok(t); }, undefined, no));
export const TAXIS: [number, number, number][] = [[120.6, -4.35, Math.PI], [114.0, -4.4, Math.PI]];

interface Mover { rt: THREE.WebGLRenderTarget; cam: THREE.OrthographicCamera }
/** The shade of whatever moves within some twenty metres of the learner, drawn afresh every picture. */
function moveShade(r: THREE.WebGLRenderer, sc: THREE.Scene, me: THREE.Vector3, q: Mover) {
  const c = q.cam; c.position.copy(me).addScaledVector(SUN, 60); c.lookAt(me); c.updateMatrixWorld(true); c.updateProjectionMatrix(); const t = r.getRenderTarget(), en = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(q.rt); r.clear(); r.render(sc, c); r.setRenderTarget(t); bare(r, q.rt); r.shadowMap.enabled = en; MOVES.map.value = q.rt.depthTexture!; MOVES.m.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); MOVES.on.value = 1;
}
let farPic: THREE.WebGLRenderTarget | null = null;
/** The whole town's shade as the sun sees it, in one depth picture. */
function farShade(r: THREE.WebGLRenderer, group: THREE.Group, detail: Detail, plants: Plants, cars: Cars, S: number, west = -116) {
  const cam = new THREE.OrthographicCamera(), c = new THREE.Vector3(35, 0, -4), v = new THREE.Vector3(); cam.position.copy(c).addScaledVector(SUN, 260); cam.lookAt(c); cam.updateMatrixWorld(true); const b = new THREE.Box3(); for (const x of [west, 186]) for (const y of [0, 24]) for (const z of [-92, 98]) b.expandByPoint(v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse)); Object.assign(cam, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: -b.max.z - 60, far: -b.min.z + 20 }); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const depth = new THREE.DepthTexture(S, Math.round(S * 0.7), THREE.FloatType); depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter; const rt = depths(S, Math.round(S * 0.7), depth), sc = new THREE.Scene(), hid: THREE.Object3D[] = []; detail.all(false); plants.far(true); cars.far(true); group.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible && !o.castShadow) { o.visible = false; hid.push(o); } });
  const parent = group.parent; sc.add(group); sc.overrideMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); const t = r.getRenderTarget(), en = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.setRenderTarget(t); bare(r, rt); r.shadowMap.enabled = en; for (const o of hid) o.visible = true; detail.all(true); plants.far(false); cars.far(false); sc.overrideMaterial.dispose(); sc.remove(group); parent?.add(group);
  farPic?.dispose(); farPic = rt; FAR.map.value = depth; FAR.m.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); FAR_R.value = 1.7 / S;
}

/** How bright it is where somebody stands (about 2.7 on the open square, 0.9 in the shade of a house), from the light over the ground. */
function brightness(t: THREE.Texture): (x: number, z: number) => number {
  const w = Math.round(0.5 / FIELD_AT.z), h = Math.round(1 / FIELD_AT.w), c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(t.image as CanvasImageSource, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, q = (i: number, j: number) => { const k = (Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))) * 4, l = (v: number) => (v / 255) ** 2 * 9.42; return l(d[k]) * 0.3 + l(d[k + 1]) * 0.5 + l(d[k + 2]) * 0.2; };
  return (x, z) => { const u = (x - FIELD_AT.x) * FIELD_AT.z * w, v = (z - FIELD_AT.y) * FIELD_AT.w * (h / 2), i = Math.floor(u), j = Math.min(h / 2 - 1, Math.max(0, Math.floor(v))); return q(i, j) + q(i, j + h / 2); };
}

/** `scene` gets the lights and the surroundings' picture; everything to look at is in the stage's group. */
export async function createStage(renderer: THREE.WebGLRenderer, scene: THREE.Scene, tier: Tier, assets: StageAssets): Promise<Stage> {
  installFilm(); readyWalker(renderer);
  const pc = tier === "pc", time = WIND_TIME; time.value = 0;
  void letters(assets.clouds.replace(/[^/]*$/, "")); /* (the lettering of the painted signs) */ const none = Promise.resolve(null), [clouds, field, sides, ...lights] = await Promise.all([load(assets.clouds), assets.field ? load(assets.field).catch(() => null) : none, assets.field ? load(assets.field.replace("field", "field-side")).catch(() => null) : none, ...ZONES.map((z) => (assets.light ? load(assets.light(z)).catch(() => null) : none))]); await letters(""); if (field) { field.flipY = false; field.generateMipmaps = false; field.minFilter = THREE.LinearFilter; field.needsUpdate = true; }
  clouds!.wrapS = THREE.RepeatWrapping; clouds!.anisotropy = 4; for (const l of lights) if (l) { l.channel = 1; l.flipY = false; l.anisotropy = 4; l.needsUpdate = true; pictureOnce(l); }
  const cv = document.createElement("canvas"); drawPaint(cv, pc ? 53 : 34); const paint = new THREE.CanvasTexture(cv); paint.anisotropy = 8; paint.premultiplyAlpha = true; sheetOnce(paint);
  const look: Look = { tier, field: field ? { map: field, at: FIELD_AT } : undefined, surfaces: paintSurfaces(renderer, pc ? 1024 : 512, SURFACES_USED), lightMap: null, lightScale: LIGHT_SCALE * 1.25, time, paint, paintAt: new THREE.Vector4(PAINT_AREA.x, PAINT_AREA.z, 1 / PAINT_AREA.w, 1 / PAINT_AREA.d) };
  const wear = makeWear(tier), kits = buildTown(buildTrunks), view = new View(Object.values(kits)), group = new THREE.Group(); group.name = "real-stage"; const stands = new Touches(touches(Object.values(kits).flatMap((k) => k.pieces), groundY).filter((t) => t[0] > -112), tier, 24, 1); group.add(stands.group); const town = townMeshes(kits, look, Object.fromEntries(ZONES.map((z, i) => [z, lights[i]])), 48, clouds); group.add(town); dressWindows(town, view); slim(town, true);
  const lit = { time, field: field ?? null, at: FIELD_AT }, lawn = findLawns(renderer, town, pc), { plants, beds, worn, leafy, rings } = buildPlants(renderer, tier, lit, lawn), stand: Car[] = [...(assets.cars ?? [...TAXIS.map(([x, z, rot]): Car => ({ model: "taxi", x, z, rot, color: [1, 1, 1] })), ...PARKED.map(([model, x, z, rot, c]): Car => ({ model, x, z, rot, color: hex(c), y: onRoad(x, z) ? undefined : 0.146 }))]), ...STANDING.map(([model, c, x, z, rot]): Car => ({ model, x, z, rot, color: hex(c), y: rise(x, z) + 0.008 }))], ride = assets.cars ? stand : [...stand, ...drivers(tier)], cars = new Cars(tier, ride, await loadFleet(tier, assets.clouds.replace(/[^/]*$/, ""), ride.map((c) => c.model), field ? { map: field, at: FIELD_AT } : null).catch(() => null)), own = (cars.standing = stand.length), traffic = new Traffic(cars, own, cars.list.length - own), moving = new THREE.Scene(), driving = new Set(cars.list.map((_, i) => i).filter((i) => i >= own)); moving.add(cars.moving(own)); moving.overrideMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); group.add(plants.group, cars.group, makeSigns(tier, AIRPORT_SIGNS), makeDecals(tier), makePatina(tier), makeStreets(look, lawn), makePapel(tier, time));
  const sky = makeSky(clouds!); group.add(sky);
  scene.fog = new THREE.FogExp2(new THREE.Color(0.56, 0.688, 0.76), 0.0025);
  const far = makeFar(renderer, look); group.add(far.group); const litter = makeLitter(tier); const grass = makeLawns(lawn, { tier, ...lit }, plants.sheet, beds, rings, worn); group.add(litter.group, grass); const brush = new Brush(tier, leafy, groundY); group.add(brush.bits);
  scene.add(group);
  // ---- the sun: fine shadows round the learner, drawn again when they have walked on; one picture of the whole town's behind them
  const sun = new THREE.DirectionalLight(new THREE.Color(...SUN_COLOR), 1); sun.castShadow = true; const s = sun.shadow; s.mapSize.set(pc ? 4096 : 2048, pc ? 3072 : 1536); Object.assign(s.camera, { left: -30, right: 30, top: 25, bottom: -17, near: 20, far: 150 }); s.bias = -0.0004; s.normalBias = 0.03; s.radius = pc ? 2.6 : 1.5; s.autoUpdate = false; s.intensity = SUN_OWN; thinShadow(s); scene.add(sun, sun.target);
  const at = new THREE.Vector3(1e6, 0, 0), sR = new THREE.Vector3(0, 1, 0).cross(SUN).normalize(), sU = SUN.clone().cross(sR).normalize(), sP = new THREE.Vector3(), whole = (v: THREE.Vector3, w: number, h: number) => { for (const [a, step] of [[sR, w], [sU, h]] as const) { const d = v.dot(a); v.addScaledVector(a, Math.round(d / step) * step - d); } return v; }, /* (always whole points of its picture further on: edges stay where they are) */ sunAt = (x: number, z: number) => { at.set(x, 0, z); whole(sP.copy(at), 60 / s.mapSize.x, 42 / s.mapSize.y); sun.position.copy(sP).addScaledVector(SUN, 90); sun.target.position.copy(sP); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); s.needsUpdate = true; plants.shade(x, z, true); cars.shade(x, z, true, driving); }; sunAt(118, -6);
  const detail = new Detail(tier, group); group.updateMatrixWorld(true); farShade(renderer, group, detail, plants, cars, pc ? 4096 : 2048); detail.all(false); plants.far(true); far.shade(renderer, group); plants.far(false); detail.all(true);
  for (const o of [far.group, litter.group, plants.group, grass]) slim(o); rooted(town, litter.group, plants.group, grass); group.matrixAutoUpdate = scene.matrixAutoUpdate = false;
  // ---- what shines mirrors the street: first the sky alone, then a look round from the stand
  const pmrem = new THREE.PMREMGenerator(renderer), tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  const only = new THREE.Scene(), s2 = makeSky(clouds!); only.add(s2); const first = pmrem.fromScene(only, 0, 0.1, 100, { size: pc ? 256 : 128 }); scene.environment = first.texture; group.add(makeWater(tier, time, first.texture), makeShore(tier, time));
  const cube = new THREE.WebGLCubeRenderTarget(pc ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(0.3, 400, cube); eye.position.set(121.6, 1.35, -1.9);
  cars.group.visible = false;
  scene.add(eye); plants.update(null, eye.position); cars.update(null, eye.position); if (pc) eye.update(renderer, scene); else glance(renderer, scene, eye, (o) => o.name === "real-sky", 1); scene.remove(eye); cars.group.visible = true; s.needsUpdate = true;
  const env = pmrem.fromCubemap(cube.texture); scene.environment = env.texture; cube.dispose(); pmrem.dispose(); s2.geometry.dispose(); renderer.toneMapping = tone;
  const mS = pc ? 2048 : 1024, md = new THREE.DepthTexture(mS, mS, THREE.UnsignedIntType); md.compareFunction = THREE.LessEqualCompare; md.minFilter = md.magFilter = THREE.LinearFilter; const mv: Mover = { rt: depths(mS, mS, md), cam: new THREE.OrthographicCamera(-22, 22, 22, -22, 1, 120) }, people: { at: { x: number; z: number }[] } = { at: [] };
  let pace = -1; /* (the step of quality has changed: finer or coarser shade, as soft as before) */ const paced = () => { if (!pc || pace === PACE.n) return; pace = PACE.n; const w = Math.min(PACE.sun, renderer.capabilities.maxTextureSize); if (s.mapSize.x !== w) { const m = s.map as THREE.WebGLRenderTarget | null; m?.depthTexture?.dispose(); m?.dispose(); s.map = null; s.mapSize.set(w, w * 0.75); s.radius = (2.6 * w) / 4096; sunAt(at.x, at.z); drawn = true; } if (mv.rt.width !== PACE.moving) mv.rt.setSize(PACE.moving, PACE.moving); };
  const bright = field ? brightness(field) : () => 2.7; let eyes = 0;
  const peeks = new Peeks(renderer, assets.clouds.replace(/[^/]*$/, ""), tier);
  let drawn = true; detail.update(eye.position); const made: Stage = { peeks, tier, life: null, adapt(dt, x, z, light) { const want = Math.min(2.2, Math.max(0.86, (1.75 / Math.max(0.05, light ?? bright(x, z))) ** 0.9)); eyes = eyes && dt ? eyes + (want - eyes) * (1 - Math.exp(-dt * 1.1)) : want; return eyes; }, group, kits: import.meta.env.DEV ? kits : null, view, plants, cars, traffic, parked: own, brush, lawn, far, hurry: 0, again() { sunAt(at.x, at.z); drawn = true; }, wider(x0, ready) { ready(true); farShade(renderer, group, detail, plants, cars, pc ? 4096 : 2048, x0); ready(false); }, moving, sun, env: env.texture, field: field ? { map: roundAbout(field, sides, !pc), at: FIELD_AT, six: 0.4, flat: field } : undefined, time, look, update(dt, eye, me, ahead) { paced(); time.value += dt; if (dt) far.update(dt); if (me) made.life?.update(dt, eye ?? null, me); if (eye) peeks.update(dt, eye.position); if (eye) mirrored(eye.position, ahead ? null : me ?? null, people.at, cars, groundY); if (drawn && !s.needsUpdate) { plants.shade(0, 0, false); cars.shade(0, 0, false); drawn = false; } if (me) { if (dt) traffic.update(dt, [me, ...people.at]); moveShade(renderer, moving, ahead ?? me, mv); brush.update(dt, me); } if (eye) { { /* (a phone held sideways has half as many points up and down for the same view: what is far off may be simpler nearer) */ const c = eye as THREE.PerspectiveCamera, h = pc || !c.isPerspectiveCamera ? 0 : renderer.getSize(size2).y, dot = h ? Math.min(1.75, Math.max(1, (2 * Math.tan((c.fov * Math.PI) / 360)) / h / 0.0013)) : 1; detail.update(eye.position, made.hurry, dot); } stands.update(eye.position); litter.update(eye.position.x, eye.position.z); plants.update(eye, undefined, dt); cars.update(eye); } const mid = ahead ?? me; if (mid && Math.hypot(mid.x - at.x, mid.z - at.z) > (ahead ? 10 : 7)) sunAt(mid.x, mid.z); if (mid) { sP.copy(sun.target.position).negate().add(mid); SUN_OFF.value.x = sP.dot(sR) / 60; SUN_OFF.value.y = sP.dot(sU) / 42; } if (s.needsUpdate) drawn = true; else bare(renderer, s.map as THREE.WebGLRenderTarget | null); (sky.material as THREE.ShaderMaterial).uniforms.drift.value += dt * 0.00012; }, people, dispose() { made.life?.dispose(); MOVES.on.value = 0; BRUSH.on.value = 0; mv.rt.dispose(); scene.fog = null; scene.remove(group, sun, sun.target); scene.environment = null; env.dispose(); first.dispose(); wear.dispose(); peeks.dispose(); } }; return made;
}

/** Finds where an edge runs through a point and how far along it the next step is, and looks that much across the edge: a stair becomes a slope. (After the idea of FXAA, written anew.) */
const EVEN = `varying vec2 v; uniform sampler2D t; uniform vec2 e; float lu(vec3 c){ return dot(c, vec3(.299, .587, .114)); } float at(vec2 p){ return lu(texture2D(t, p).rgb); }
  void main(){ vec4 c = texture2D(t, v); float m = lu(c.rgb), n = at(v + vec2(0., e.y)), s = at(v - vec2(0., e.y)), ea = at(v + vec2(e.x, 0.)), w = at(v - vec2(e.x, 0.)), hi = max(m, max(max(n, s), max(ea, w))), lo = min(m, min(min(n, s), min(ea, w))), con = hi - lo; gl_FragColor = c;
    if (con < max(.07, hi * .16)) return;
    float ne = at(v + e), sw = at(v - e), nw = at(v + vec2(-e.x, e.y)), se = at(v + vec2(e.x, -e.y)), mean = (2. * (n + s + ea + w) + ne + nw + se + sw) / 12., sub = smoothstep(0., 1., clamp(abs(mean - m) / con, 0., 1.)); sub = sub * sub * .6;
    bool level = 2. * abs(n + s - 2. * m) + abs(ne + se - 2. * ea) + abs(nw + sw - 2. * w) >= 2. * abs(ea + w - 2. * m) + abs(ne + nw - 2. * n) + abs(se + sw - 2. * s);
    float a = level ? n : ea, b = level ? s : w, ga = abs(a - m), gb = abs(b - m); vec2 across = level ? vec2(0., e.y) : vec2(e.x, 0.), along = level ? vec2(e.x, 0.) : vec2(0., e.y); if (gb > ga) { across = -across; a = b; ga = gb; }
    vec2 p = v + across * .5; float mid = (m + a) * .5, over = ga * .25, d1 = 0., d2 = 0., q1 = 0., q2 = 0.; bool on1 = true, on2 = true;
    for (int i = 0; i < 9; i++) { float st = i < 4 ? 1. : i < 6 ? 2. : 4.; if (on1) { d1 += st; q1 = at(p + along * d1) - mid; on1 = abs(q1) < over; } if (on2) { d2 += st; q2 = at(p - along * d2) - mid; on2 = abs(q2) < over; } if (!on1 && !on2) break; }
    float q = d1 < d2 ? q1 : q2, k = (q < 0.) != (m - mid < 0.) ? .5 - min(d1, d2) / (d1 + d2) : 0.; gl_FragColor = vec4(texture2D(t, v + across * max(k, sub)).rgb, c.a); }`;
/** What the computer's film adds, in the open and in rooms: how crisp fine edges are, how much things stand out from what is round them, how much of the shade between things that come close is seen (0: none, and nothing worked out), how much darker the picture's corners are. Rooms need less of all of it: their light was made for them, with its own shade in every corner (measured on photographs of the same places, tools/real/briefs/targets; while developing: `?fine=0.5,0.24,0.6,0.42`). */
const OPEN = [0.5, 0.24, 0.6, 0.42], INDOORS = [0.34, 0.08, 0.48, 0.22];
/** The computer's film: the picture with its glow, its depth of field and its curve. `focus` = metres (0 = all sharp). */
export class Film {
  private near: Near; private tried: number[] | null = null;
  focus = 0; aperture = 0.022; /** something of the game's own to draw into the picture (its guide lights) */ extra: THREE.Object3D | null = null; private rt: THREE.WebGLRenderTarget; private down: THREE.WebGLRenderTarget[] = []; private blur: THREE.WebGLRenderTarget; private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private sc = new THREE.Scene(); private m: Record<"down" | "dof" | "out" | "even", THREE.ShaderMaterial>; /** steps along edges are evened out at the end (a leaf before the bright sky: what the card smooths by itself is smoothed before the film curve and lost there) */ even = true; private done: THREE.WebGLRenderTarget;
  constructor(private r: THREE.WebGLRenderer, w: number, h: number, samples = 4) {
    const o = { type: THREE.HalfFloatType, depthBuffer: false } as const; this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples }); this.rt.depthTexture = new THREE.DepthTexture(w, h);
    for (let i = 0; i < 5; i++) this.down.push(new THREE.WebGLRenderTarget(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)), o)); this.blur = new THREE.WebGLRenderTarget(w >> 1, h >> 1, o); this.done = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); this.quad.frustumCulled = false; this.sc.add(this.quad);
    this.near = new Near(this.rt.depthTexture, w >> 1, h >> 1); const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", mk = (f: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    const coc = "uniform sampler2D z; uniform vec4 q; float depth(vec2 p){ float d = texture2D(z, p).r * 2. - 1.; return 2. * q.x * q.y / (q.y + q.x - d * (q.y - q.x)); } float coc(vec2 p){ float d = depth(p); return clamp((d - q.z) / d, -1., 1.) * q.w; }";
    this.m = {
      down: mk("varying vec2 v; uniform sampler2D t; uniform vec2 e; uniform float k; void main(){ vec4 c = texture2D(t, v) * .25; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.); c += texture2D(t, v + o * e) * .1875; } c.rgb = c.r + c.g + c.b >= 0. ? min(c.rgb, vec3(24.)) : vec3(0.); /* (how bright it is hereabouts, in steps of two, goes along beside the glow) */ if (k > 0.) { float l = max(c.r, max(c.g, c.b)); c.a = log2(dot(c.rgb, vec3(.2126, .7152, .0722)) + .002); c.rgb *= smoothstep(1.1, 3.2, l); } gl_FragColor = c; }", { t: { value: null }, e: { value: new THREE.Vector2() }, k: { value: 0 } }),
      dof: mk(`varying vec2 v; uniform sampler2D t; uniform float a; uniform int looks; ${coc} void main(){ vec3 s = vec3(0.); float w = 0., over = 0.; for (int i = 0; i < looks; i++) { float r = sqrt((float(i) + .5) / float(looks)), g = float(i) * 2.39996; vec2 p = v + vec2(cos(g), sin(g) * a) * r * q.w; float c = coc(p); float k = c > 0. ? smoothstep(r * q.w * .9, r * q.w * 1.1 + 1e-5, c) : step(r * q.w, -c); vec3 x = texture2D(t, p).rgb; if (!(x.r + x.g + x.b >= 0.)) continue; x = min(x, vec3(6.)); if (c < 0.) over += k; k = max(k, .03) / (1. + max(0., max(x.r, max(x.g, x.b)) - 1.2) * 1.5); s += x * k; w += k; } gl_FragColor = vec4(s / max(w, 1e-4), over / float(looks)); }`, { looks: { value: 44 }, t: { value: null }, z: { value: this.rt.depthTexture }, q: { value: new THREE.Vector4() }, a: { value: 1 } }),
      out: mk(`varying vec2 v; uniform sampler2D t, d, b0, b1, b2, b3, b4; uniform float n, on, ready; ${coc} ${NEAR_GLSL} uniform float toneMappingExposure, edge, body; uniform vec2 fine; bool good(vec3 q){ float s = q.r + q.g + q.b; return s >= 0. && s < 1e6; } ${FILM_GLSL}
        void main(){ vec3 c = texture2D(t, v).rgb; float m = 0.; /* (a point without a colour, at the edge of hair or far out on the sea, takes its neighbour's: never a black dot) */ if (!good(c)) { vec2 e0 = 1. / vec2(textureSize(t, 0)); c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 q0 = texture2D(t, v + (i < 2 ? vec2(e0.x * (i == 0 ? 1. : -1.), 0.) : vec2(0., e0.y * (i == 2 ? 1. : -1.)))).rgb; if (good(q0)) { c = q0; break; } } }
          if (fine.x > 0.) { // fine edges as crisp as a photograph's: more where there is little contrast, none at hard edges (they'd crawl)
            vec2 e = 1. / vec2(textureSize(t, 0)); vec3 lw = vec3(.2126, .7152, .0722), s0 = c / (1. + dot(c, lw)), a1 = texture2D(t, v + vec2(e.x, 0.)).rgb, a2 = texture2D(t, v - vec2(e.x, 0.)).rgb, a3 = texture2D(t, v + vec2(0., e.y)).rgb, a4 = texture2D(t, v - vec2(0., e.y)).rgb; if (!good(a1)) a1 = c; if (!good(a2)) a2 = c; if (!good(a3)) a3 = c; if (!good(a4)) a4 = c;
            a1 /= 1. + dot(a1, lw); a2 /= 1. + dot(a2, lw); a3 /= 1. + dot(a3, lw); a4 /= 1. + dot(a4, lw); vec3 lo = min(s0, min(min(a1, a2), min(a3, a4))), hi = max(s0, max(max(a1, a2), max(a3, a4))); float am = sqrt(clamp(min(lo.g, 1. - hi.g) / max(hi.g, .001), 0., 1.)), wg = -am * mix(.08, .2, fine.x); vec3 cr = max((s0 + (a1 + a2 + a3 + a4) * wg) / (1. + 4. * wg), vec3(0.)); if (cr.r + cr.g + cr.b >= 0.) c = cr / max(.02, 1. - dot(cr, lw)); }
          if (on > 0.) { float k = coc(v); vec4 b = texture2D(d, v); m = max(smoothstep(.0011, .0032, abs(k)), smoothstep(.04, .55, b.a)); c = mix(c, b.rgb, m); } // (b.a: how much of what is blurred in front lies over this point)
          if (nq.z > 0.) c *= 1. - (1. - close(v, depth(v))) * mix(nq.z, max(nq.z, body), clamp((1. - texture2D(t, v).a) * 34., 0., 1.)) /* (people: person.ts marks them) */ * (1. - m) * (1. - .75 * smoothstep(.7, 3.5, max(c.r, max(c.g, c.b))));
          vec3 g = texture2D(b0, v).rgb * .24 + texture2D(b1, v).rgb * .24 + texture2D(b2, v).rgb * .22 + texture2D(b3, v).rgb * .17 + texture2D(b4, v).rgb * .13; c += g * .16;
          if (fine.y > 0.) { float hb = texture2D(b2, v).a * .3 + texture2D(b3, v).a * .4 + texture2D(b4, v).a * .3, hc = log2(dot(c, vec3(.2126, .7152, .0722)) + .002); c *= exp2(clamp((hc - hb) * fine.y, -.45, .3)); } // (things stand out from what is round them, as the eye sees them)
          vec2 p = v - .5; c *= 1. - dot(p, p) * edge; c = filmCurve(c); c += .005 * max(vec3(0.), 1. - c * 100.); /* (black shows its form too) */ float gr = fract(sin(dot(gl_FragCoord.xy + n * 17., vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
          if (ready > .5) gl_FragColor.rgb = mix(gl_FragColor.rgb * 12.92, pow(max(gl_FragColor.rgb, vec3(0.)), vec3(.41666)) * 1.055 - .055, step(.0031308, gl_FragColor.rgb)); gl_FragColor.rgb += gr * .018; }`, { t: { value: null }, d: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, b4: { value: null }, n: { value: 0 }, on: { value: 0 }, /* (1: written as the page wants it, for the last smoothing) */ ready: { value: 0 }, near: { value: null }, nq: { value: new THREE.Vector3() }, toneMappingExposure: { value: 1 }, fine: { value: new THREE.Vector2() }, edge: { value: 0 }, body: { value: +((import.meta.env.DEV && new URLSearchParams(location.search).get("body")) || 0.9) }, z: { value: this.rt.depthTexture }, q: { value: new THREE.Vector4() } }),
      even: mk(EVEN, { t: { value: this.done.texture }, e: { value: new THREE.Vector2() } }),
    }; if (import.meta.env.DEV) { const f = new URLSearchParams(location.search).get("fine"); if (f) this.tried = OPEN.map((d, i) => { const x = f.split(",")[i]; return x ? +x : d; }); }
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, to: THREE.WebGLRenderTarget | null = null) {
    const r = this.r, tone = r.toneMapping, ac = r.autoClear, { down, dof, out } = this.m; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); if (this.extra) { r.autoClear = false; r.render(this.extra, cam); r.autoClear = ac; }
    let src: THREE.Texture = this.rt.texture, w = this.rt.width, h = this.rt.height; this.down.forEach((t, i) => { down.uniforms.t.value = src; down.uniforms.e.value.set(1 / w, 1 / h); down.uniforms.k.value = i ? 0 : 1; this.pass(down, t); src = t.texture; w = t.width; h = t.height; });
    const q = out.uniforms.q.value as THREE.Vector4; q.set(cam.near, cam.far, this.focus || 1, this.aperture); dof.uniforms.q.value.copy(q); dof.uniforms.a.value = this.rt.width / this.rt.height;
    if (this.focus) { dof.uniforms.looks.value = PACE.looks; dof.uniforms.t.value = this.rt.texture; this.pass(dof, this.blur); }
    const [crisp, apart, close, edge] = this.tried ?? (r.toneMappingExposure >= 16 ? INDOORS : OPEN); (out.uniforms.fine.value as THREE.Vector2).set(crisp, apart); out.uniforms.edge.value = edge; // (light.ts, `adapted`: from 16 on it is a room's)
    if (close > 0) { this.near.render(cam, this.rt.width, this.rt.height, (m, t) => this.pass(m, t)); out.uniforms.near.value = this.near.texture; } out.uniforms.nq.value.set(1 / (this.rt.width >> 1), 1 / (this.rt.height >> 1), close);
    out.uniforms.on.value = this.focus ? 1 : 0; out.uniforms.t.value = this.rt.texture; out.uniforms.d.value = this.blur.texture; this.down.forEach((t, i) => (out.uniforms["b" + i].value = t.texture)); out.uniforms.toneMappingExposure.value = r.toneMappingExposure; out.uniforms.n.value = (out.uniforms.n.value + 1) % 61;
    const even = this.even && !to; out.uniforms.ready.value = even ? 1 : 0; if (even) { this.pass(out, this.done); this.m.even.uniforms.e.value.set(1 / this.rt.width, 1 / this.rt.height); this.pass(this.m.even, to); } else this.pass(out, to); r.toneMapping = tone; r.autoClear = ac;
  }
  size(w: number, h: number) { this.rt.setSize(w, h); this.down.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.blur.setSize(w >> 1, h >> 1); this.done.setSize(w, h); this.near.size(w >> 1, h >> 1); }
}
