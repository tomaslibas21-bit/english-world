// The surf lesson's sea on a page of its own: opens in a few seconds, without the game. (For building only: the game
// never loads it.) From the shell: tools/real/surf.mjs.
//   S.set({ d, h, cap, ... })            one wave d metres out, h high, broken as far as cap; the rider's place x
//   S.shot({ cam, look, fov, w, h, t })  a picture; t: seconds that pass first
//   S.row({ ..., n, every, cols })       pictures over time in one sheet
//   S.play({ level, to: { phase, t } })  the real lesson, played by a calm learner, on to so many seconds into a phase;
//                                        shots then come from the lesson's own camera unless `cam` is given
// ?town=1: with the whole town behind (takes longer to open). WHO=woman: ?who=woman
import * as THREE from "three";
import { SUN, SUN_COLOR, installFilm, makeSky } from "../light";
import { CLOUDS } from "../materials";
import { Film } from "../stage";
import { makeSpray } from "../surf/spray";
import { makeSurfWater, type Swell } from "../surf/water";
import { createCharacter } from "../../characters";
import type { Look } from "../../../content/npcs";
import { NPCS } from "../../../content/npcs";
import { SURF_SPOT } from "../../world/surf";
import { SEA_LEVEL } from "../../water";
import { Surf } from "../../surf/Surf";
import { SurfLogic, arrowFor, type Level } from "../../surf/logic";
import { makeSurfScene, type SurfScene } from "../surf/scene";
import { createStage, FIELD_AT, type Stage } from "../stage";
import { groundY } from "../town/ground";
import { windClouds } from "../play";

const q = new URLSearchParams(location.search), tier = q.get("tier") === "phone" ? "phone" : "pc", pc = tier === "pc", sfx = pc ? "" : "-s";
const canvas = document.getElementById("c") as HTMLCanvasElement, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.toneMapping = THREE.CustomToneMapping; renderer.info.autoReset = false; installFilm(); CLOUDS.k.value = 0;
const load = (u: string) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(u, (t) => { t.colorSpace = THREE.NoColorSpace; ok(t); }, undefined, no)), clouds = await load(`/real/clouds${sfx}.webp`); clouds.wrapS = THREE.RepeatWrapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.08, 1200), town: Stage | null = q.has("town") ? await createStage(renderer, scene, tier, { clouds: `/real/clouds${sfx}.webp`, light: (z) => `/real/light-${z}${sfx}.webp`, field: "/real/field.webp" }) : null; if (town) town.group.getObjectByName("real-sea")!.visible = false; else {
scene.add(makeSky(clouds)); scene.fog = new THREE.FogExp2(new THREE.Color(0.56, 0.66, 0.74), 0.0031);
const sun = new THREE.DirectionalLight(new THREE.Color(...SUN_COLOR), 1); sun.position.copy(SUN).multiplyScalar(50); scene.add(sun, new THREE.HemisphereLight(new THREE.Color(0.8, 0.95, 1.2), new THREE.Color(0.5, 0.42, 0.3), 1));
{ const sandAt = (z: number) => (z > -68.5 ? 0.03 : z > -70.6 ? (z + 68.5) * 0.024 : z > -72.4 ? -0.05 + (z + 70.6) * 0.072 : z > -75 ? -0.18 + (z + 72.4) * 0.0923 : z > -80 ? -0.42 + (z + 75) * 0.106 : Math.max(-9, -0.95 + (z + 80) * 0.05)), g = new THREE.PlaneGeometry(500, 80, 1, 160).rotateX(-Math.PI / 2).translate(-60, 0, -58), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, sandAt(p.getZ(i))); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color(0.62, 0.5, 0.36), roughness: 1 }))); }
{ const m = new THREE.MeshStandardMaterial({ color: "#2f4a22", roughness: 1 }), b = new THREE.MeshStandardMaterial({ color: "#d9b38c", roughness: 1 }); for (let i = 0; i < 60; i++) { const s = new THREE.Mesh(i % 5 ? new THREE.SphereGeometry(2 + (i % 4), 9, 7) : new THREE.BoxGeometry(9, 8, 8), i % 5 ? m : b); s.position.set(-200 + i * 6.3, i % 5 ? 3 + (i % 3) : 4, -46 + (i % 7)); scene.add(s); } }
}
const cube = new THREE.WebGLCubeRenderTarget(pc ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); renderer.toneMapping = THREE.NoToneMapping; { const c = new THREE.CubeCamera(0.3, 600, cube); c.position.set(-60, 1.2, -78); scene.add(c); c.update(renderer, scene); scene.remove(c); if (!town) { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromCubemap(cube.texture).texture; } } renderer.toneMapping = THREE.CustomToneMapping;
const own = new THREE.Group(); scene.add(own); const water = makeSurfWater(renderer, tier, { value: cube.texture }, scene.fog as THREE.FogExp2), spray = makeSpray(tier, water); own.add(water.mesh, spray.group); const film = pc ? new Film(renderer, 2, 2, 4) : null;
// ---- the real lesson
let L: SurfLogic | null = null, surf: Surf | null = null, look: SurfScene | null = null, T0 = 0, waited = 0, held: string | null = null; const input = { x: 0, y: 0, stroke: false, up: false };
async function lesson(level: Level) {
  own.visible = false; const field = town?.field ?? { map: await load("/real/field.webp").then((t) => { t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }), at: FIELD_AT };
  look ??= await makeSurfScene({ renderer, tier, group: town?.group ?? (scene as unknown as THREE.Group), scene, field, at: "/real/", woman: q.get("who") === "woman", ground: groundY }); const man = createCharacter({ skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } as Look); surf ??= new Surf(SURF_SPOT!, { player: man, splash() {}, aspect: 16 / 9 }, new THREE.Group());
  let seed = +(q.get("seed") ?? 5); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, s = surf; L = new SurfLogic({ say: () => 1.3, answer: () => 0.2, fx: (n) => s.fx(n, T0), rnd, shoreStop: (l) => s.shoreStop(l, T0) }, { level, rides: +(q.get("rides") ?? 0) }); s.begin(L, NPCS[SURF_NPC].look, T0); look.show(true); waited = 0; held = null; T0 = 0;
}
const SURF_NPC = "surf"; void SEA_LEVEL;
let steer: ((l: SurfLogic) => { x?: number; y?: number } | null) | null = null;
function live(dt: number, w: number, h: number, seen = true) {
  const l = L!, td = l.todo; waited += dt; input.stroke = input.up = false; input.x = input.y = 0;
  if (l.choice && waited > 0.7) { l.choose({ board: l.level === "beginner" ? "b_long" : "b_short", again: "a_again" }[l.choice.id as string] ?? l.choice.options[0]); waited = 0; }
  else if (td) { if (td.do === "paddle") { if (waited > 0.72) { input.stroke = true; waited = 0; } } else if (td.do === "up") { if (waited > 0.5) { input.up = true; waited = 0; } } else if (waited > 0.8) { const k = arrowFor(td.do)[0] ?? null; held = k; if (td.do === "jump") input.up = true; } }
  if (held) { if (!l.todo) { held = null; waited = 0; } else { input.x = held === "left" ? -1 : held === "right" ? 1 : 0; input.y = held === "up" ? 1 : held === "down" ? -1 : 0; } } const own2 = steer?.(l); if (own2) { input.x = own2.x ?? 0; input.y = own2.y ?? 0; }
  T0 += dt; (surf as unknown as { host: { aspect: number } }).host.aspect = w / h; surf!.update(dt, T0, input); if (!seen) return; look!.update(dt, surf!, cam, w / h, h); if (town) { town.update(dt, cam, look!.me); windClouds(town.time.value); }
}
const wave: Swell = { z: -84, h: 1.5, curl: -61.7, cap: 2, bend: 1 }; water.swells = [wave]; water.hero = wave; const me = { x: -60, z: -83 }; let ride = true, W = 0, H = 0;
interface Set { d?: number; h?: number; cap?: number; x?: number; curl?: number; ride?: boolean; more?: Partial<Swell>[] }
function set(s: Set) { if (s.x !== undefined) me.x = s.x; if (s.d !== undefined) { wave.z = -72.2 - s.d; me.z = wave.z + 0.95; } if (s.h !== undefined) wave.h = s.h; if (s.cap !== undefined) wave.cap = s.cap; wave.curl = me.x + (s.curl ?? -1.7); if (s.ride !== undefined) ride = s.ride; if (s.more) water.swells = [wave, ...s.more.map((m) => ({ z: -100, h: 0.6, curl: -62, cap: -1, bend: 0, ...m }))]; }
function tick(dt: number) { if (L) { live(dt, W || 960, H || 540); return; } water.rider = me.x; water.stream.set(ride ? -3.6 : 0, ride ? -4.2 : 0); water.update(dt, me); }
interface Shot { cam?: number[]; look?: number[]; fov?: number; w?: number; h?: number; t?: number; n?: number; every?: number; cols?: number; ev?: number; set?: Set; from?: number[]; raw?: boolean }
function render(s: Shot, w: number, h: number) { if (w !== W || h !== H) { renderer.setSize(W = w, H = h, false); film?.size(w, h); } cam.aspect = w / h; if (!L || s.fov) cam.fov = s.fov ?? 50; if (!L || s.cam) { const c = s.cam ?? [5.6, 1.15, 2.2], l = s.look ?? [-0.8, 0.75, 0]; /* (from the rider) */ const M = L ? look!.me : me; cam.position.set(M.x + c[0], c[1], M.z + c[2]); cam.lookAt(M.x + l[0], l[1], M.z + l[2]); } cam.updateProjectionMatrix(); renderer.toneMappingExposure = 1.2 * (s.ev ?? 0.77); if (L) look!.shadows(); else spray.update(0, cam, h, 1); renderer.info.reset(); const t0 = performance.now(); if (film) film.render(scene, cam, null); else { renderer.setRenderTarget(null); renderer.render(scene, cam); } renderer.getContext().finish(); return performance.now() - t0; }
const run = (t: number) => { for (let i = 0, n = Math.round(t * 60); i < n; i++) tick(1 / 60); };
interface Play { level?: Level; /** seconds worked out in full before the picture */ lead?: number; to?: { phase?: string; t?: number; more?: number }; w?: number; h?: number }
/** On with the lesson until it has been `t` seconds in `phase` (or `more` seconds from now). */
async function play(p: Play) {
  const fresh = p.level || !L, w = p.w ?? 960, h = p.h ?? 540; W = 0; if (p.to?.more) { for (let i = 0; i < p.to.more * 60; i++) live(1 / 60, w, h); return L!.phase; }
  const go = (n: number, dry: boolean, last = 0) => { let t = 0, i = 0; for (; i < n && t < (p.to?.t ?? 0) + 1e-6; i++) { live(1 / 60, w, h, !dry && i >= last); if (!p.to?.phase || L!.phase === p.to.phase) t += 1 / 60; } return i; };
  // (first without drawing, to know when it will be; then again, with only the last seconds worked out in full)
  if (fresh) { await lesson(p.level ?? "beginner"); const n = go(60 * 240, true); await lesson(p.level ?? L!.level); go(n, false, n - 60 * (p.lead ?? 4)); } else go(60 * 240, false); return L!.phase; }
const S = { play, steer(f: typeof steer) { steer = f; }, get L() { return L; }, get look() { return look; }, surf: () => surf, town, water, scene, cam, renderer, set, run, THREE,
  shot(s: Shot = {}) { if (s.set) set(s.set); run(s.t ?? 0.02); const ms = render(s, s.w ?? 960, s.h ?? 540); return { url: canvas.toDataURL("image/jpeg", 0.92), ms: Math.round(ms), tris: renderer.info.render.triangles }; },
  row(s: Shot = {}) { if (s.set) set(s.set); const n = s.n ?? 6, w = s.w ?? 640, h = s.h ?? 360, cols = s.cols ?? 3, c = document.createElement("canvas"); c.width = w * cols; c.height = h * Math.ceil(n / cols); const x = c.getContext("2d")!; run(s.t ?? 0); for (let i = 0; i < n; i++) { if (i) run(s.every ?? 0.12); render(s, w, h); x.drawImage(canvas, (i % cols) * w, Math.floor(i / cols) * h); } return { url: c.toDataURL("image/jpeg", 0.92), ms: 0, tris: renderer.info.render.triangles }; } };
run(3); (window as unknown as { S: typeof S }).S = S;
