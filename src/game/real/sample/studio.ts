// A studio for people: the town's sun, sky, film curve and shadows on a plain floor, without the town round it, so it
// opens in a few seconds. It shows anybody of ours at any distance, standing, walking or in a pose, and hands out pictures.
// (For building only: the game never loads it.)
//
// From the shell, with the look's own server running (REAL_PORT=5211 npx vite --config tools/real/sample.config.ts):
//   REAL_PORT=5211 node tools/real/studio.mjs OUT_DIR '{"name":"back","put":"woman","v":1.55,"view":"game"}' '{"name":"face","from":20,"dist":1,"at":1.55}'
// Each {...} is one picture: `put` (who stands there; stays until the next `put`) and what S.shot, S.row or S.walk below takes.
//
// In the page, window.S:
//   await S.put("woman")   or   await S.put([{ who: "man", x: -0.6 }, { who: "ana", x: 0.6, move: "talkA" }, { who: "rigo", z: -1 }])
//     who: man, woman, rigo or anybody in folk.bin; x, z in metres; rot: 0 looks to +z; v: m/s; turn: rad/s; pose: hero.ts; talk: true.
//     A townsperson takes all that a Spot has (folk.ts): move, hold, seat, wear, print, way, size ...
//   S.shot({ from: 180, dist: 3.8, at: 0.95, up: 1.6, fov: 30, w: 640, h: 900 })   → { url, tris, calls, ms }
//     from: degrees round them (0 in front, 90 their left side, 180 behind); dist: metres off; at: the height looked at; up: the camera's
//     height; of: which one of those put there (0 the first); or cam: [x, y, z] and look: [x, y, z]; view: "game" = the walking camera's
//     own place (play.ts); t: seconds that pass before the picture; v, turn, pose, talk: changes them for the first one from now on;
//     shade: true = in the shade of a house; film: false = without the computer's film; focus: metres; steps: true = stairs of 17 cm ahead.
//   S.row({ ...the same, n: 8, every: 0.1 })   a row of pictures side by side, time passing between them (stay: true = the camera stays)
//   S.walk([[seconds, right, forward, run, jump], ...], { n: 12, every: 0.25 })   steers as keys do on the look's own page (game: true: as in the game, much quicker), seen by the walking camera
//   S.live([[seconds, right, forward, run, jump], ...], { from: 90, dist: 4 })   the same at real speed, for a film (tools/real/film-people.mjs)
//   S.check(moves?, rates?, steps?)   measures how the main character put there moves (check.ts); tools/real/studio.mjs OUT '{"check":["walk"]}'
//   S.run(seconds)   lets time pass. The computer's quality; ?tier=phone for the phone's.
import * as THREE from "three";
import { Street, check, type Keys } from "./check";
import { Folk, type Spot } from "../folk";
import { heroFiles, makeHero, type Hero, type Who } from "../hero";
import { SUN, SUN_COLOR, installFilm, makeSky } from "../light";
import { CLOUDS, MOVES, SEE, WALKER, materials, readyWalker, type Look } from "../materials";
import { contactMaterial, contactShape, type Speech } from "../person";
import { Follow, Walk, castWalker } from "../play";
import { makeRigo, type Rigo } from "../rigo";
import { FIELD_AT, Film } from "../stage";
import { paintSurfaces } from "../surfaces";

const q = new URLSearchParams(location.search), tier = q.get("tier") === "phone" ? "phone" : "pc", pc = tier === "pc", sfx = pc ? "" : "-s", t0 = performance.now();
const canvas = document.getElementById("c") as HTMLCanvasElement, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.CustomToneMapping; renderer.info.autoReset = false; installFilm(); readyWalker(renderer);
const load = (u: string) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(u, (t) => { t.colorSpace = THREE.NoColorSpace; ok(t); }, undefined, no)), [clouds, light] = await Promise.all([load(`/real/clouds${sfx}.webp`), load("/real/field.webp")]); clouds.wrapS = THREE.RepeatWrapping; light.flipY = false; light.generateMipmaps = false; light.minFilter = THREE.LinearFilter; light.needsUpdate = true;

// ---- the light of one place in town (?place=x,z: the open square), the same wherever they stand here
const [px, pz] = (q.get("place") ?? "26,-17.8").split(",").map(Number), E = 1e-5, field = { map: light, at: new THREE.Vector4(-((px - FIELD_AT.x) * FIELD_AT.z) / E, -((pz - FIELD_AT.y) * FIELD_AT.w) / E, E, E) };
const scene = new THREE.Scene(), stage = new THREE.Group(), people = new THREE.Group(), moving = new THREE.Scene(); scene.add(stage, people); stage.add(makeSky(clouds)); scene.fog = new THREE.FogExp2(new THREE.Color(0.56, 0.66, 0.74), 0.012); moving.overrideMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
const look: Look = { tier, surfaces: paintSurfaces(renderer, pc ? 1024 : 512, ["plaza", "stucco"]), lightMap: null, lightScale: 1, time: { value: 0 }, paint: new THREE.Texture(), paintAt: new THREE.Vector4() }, mat = materials(look);
const plain = (g: THREE.BufferGeometry, k = 1) => { const n = g.getAttribute("position").count, c = new Float32Array(n * 4).fill(k); for (let i = 0; i < n; i++) c[i * 4 + 3] = 1; g.setAttribute("color", new THREE.BufferAttribute(c, 4)); return g; };
const slab = (w: number, h: number, d: number) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.getAttribute("position"), n = g.getAttribute("normal"), u = g.getAttribute("uv"); for (let i = 0; i < p.count; i++) Math.abs(n.getY(i)) > 0.5 ? u.setXY(i, p.getX(i), p.getZ(i)) : u.setXY(i, p.getX(i) + p.getZ(i), p.getY(i)); return plain(g); };
{ const g = plain(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2)), u = g.getAttribute("uv"); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 240, u.getY(i) * 240); const o = new THREE.Mesh(g, mat("plaza")); o.receiveShadow = true; stage.add(o); }
/** stairs of five steps, 17 cm high and 34 cm deep, up to a platform: they begin 2 m ahead */
const STEP = { from: 2, high: 0.17, deep: 0.34, n: 5, top: 2.4 }, stairs = new THREE.Group(); stairs.visible = false; stage.add(stairs); { const m = mat("plaza"); for (let i = 0; i < STEP.n; i++) { const d = STEP.deep * (STEP.n - i) * 2 + STEP.top - (i === STEP.n - 1 ? 0 : 0), o = new THREE.Mesh(slab(3, STEP.high, d), m); o.position.set(0, STEP.high * (i + 0.5), STEP.from + STEP.deep * i + d / 2); o.receiveShadow = o.castShadow = true; stairs.add(o); } }
const height = (x: number, z: number) => { if (!stairs.visible || Math.abs(x) > 1.5) return 0; const a = z - STEP.from, end = STEP.deep * STEP.n * 2 + STEP.top, b = end - a; if (a < 0 || b < 0) return 0; return STEP.high * Math.min(STEP.n, Math.floor(Math.min(a, b) / STEP.deep) + 1); };
const sun = new THREE.DirectionalLight(new THREE.Color(...SUN_COLOR), 1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 20, far: 150 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = pc ? 2.6 : 1.5; sun.shadow.autoUpdate = false; scene.add(sun, sun.target);
const board = new THREE.Mesh(new THREE.BoxGeometry(30, 0.2, 30), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); board.castShadow = true; board.visible = false; scene.add(board);

// ---- what shines mirrors something like the square: house fronts in the sun and in the shade, trees, the paving
const only = new THREE.Scene(); only.add(makeSky(clouds)); { const r = (i: number) => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); }, C = ["#d9a24a", "#c8573a", "#e9dfc8", "#3f8f8a", "#d98a92", "#7f9a55", "#4f6a35", "#5a7440"]; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, d = 13 + r(i) * 7, tree = r(i + 40) < 0.3, h = tree ? 5 + r(i + 9) * 3 : 4 + r(i + 9) * 5, lit = Math.max(0, -(Math.sin(a) * SUN.x + Math.cos(a) * SUN.z)), c = new THREE.Color(C[tree ? 6 + (i % 2) : i % 6]).multiplyScalar(0.34 + lit * 1.5), o = new THREE.Mesh(tree ? new THREE.SphereGeometry(h * 0.45, 12, 8) : new THREE.BoxGeometry(4.6, h, 1), new THREE.MeshBasicMaterial({ color: c })); o.position.set(Math.sin(a) * d, tree ? h * 0.6 : h / 2, Math.cos(a) * d); o.lookAt(0, o.position.y, 0); only.add(o); } const f = new THREE.Mesh(new THREE.CircleGeometry(60, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.55, 0.45) })); only.add(f); }
{ const tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const cube = new THREE.WebGLCubeRenderTarget(pc ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(0.3, 400, cube), pm = new THREE.PMREMGenerator(renderer); eye.position.set(0, 1.35, 0); eye.update(renderer, only); scene.environment = pm.fromCubemap(cube.texture).texture; cube.dispose(); pm.dispose(); renderer.toneMapping = tone; }

/** a plain round seat for the sitting poses */
const stool = new THREE.Mesh(plain(new THREE.CylinderGeometry(0.19, 0.17, 1, 28).translate(0, 0.5, 0)), mat("plaza")); stool.visible = false; stool.castShadow = stool.receiveShadow = true; stage.add(stool);

// ---- whoever stands here
interface Put { who: string; x?: number; z?: number; rot?: number; v?: number; turn?: number; pose?: string; talk?: boolean; chat?: boolean; seat?: number; [k: string]: unknown }
interface One { p: Put; at: THREE.Vector3; rot: number; v: number; turn: number; hero?: Hero; rigo?: Rigo }
interface Shot { of?: number; from?: number; dist?: number; at?: number; up?: number; fov?: number; w?: number; h?: number; cam?: number[]; look?: number[]; view?: "game"; pitch?: number; t?: number; v?: number; turn?: number; pose?: string | null; talk?: boolean; meet?: boolean; chat?: boolean; seat?: number; shade?: boolean; film?: boolean; focus?: number; steps?: boolean; n?: number; every?: number; stay?: boolean; ev?: number; back?: string | null; game?: boolean; /** (walk) seconds before the first picture */ after?: number }
let here: One[] = [], folk: Folk | null = null, film: Film | null = null, H = 720, fresh = true, clock = 0; const cam = new THREE.PerspectiveCamera(30, 1, 0.08, 400), follow = new Follow(), strolls = new Walk({ resolve: () => {}, height, free: () => 1 }, follow), street = new Street({ resolve: () => {}, height, free: () => 1 }, follow), under = new THREE.InstancedMesh(contactShape(), contactMaterial(), 12); let walker: Walk = strolls; under.frustumCulled = false; under.renderOrder = 1; under.count = 0; scene.add(under);
const FEATURE = ["man", "woman", "rigo"], murmur: Speech = (() => { const n = 1200, a = () => new Float32Array(n), s = { rate: 100, n, open: a(), wide: a(), round: a(), teeth: a(), loud: a() }; for (let i = 0; i < n; i++) { const t = i / 100, on = Math.sin(t * 1.1) > -0.75 ? 1 : 0, syl = Math.max(0, Math.sin(t * 27 + Math.sin(t * 3.1) * 2)); s.open[i] = on * syl * (0.45 + 0.4 * Math.sin(t * 5.3) ** 2); s.loud[i] = on * (0.3 + 0.4 * syl); s.wide[i] = on * 0.4 * Math.sin(t * 4.1) ** 2; s.round[i] = on * 0.4 * Math.cos(t * 4.1) ** 2; } return s; })();
async function put(what: string | Put | Put[]) {
  const L: Put[] = (Array.isArray(what) ? what : [what]).map((p) => (typeof p === "string" ? { who: p } : p)), keep = here, old = folk; here = []; folk = null; fresh = true;
  for (const p of L) { const o: One = { p, at: new THREE.Vector3(p.x ?? 0, 0, p.z ?? 0), rot: p.rot ?? 0, v: p.v ?? 0, turn: p.turn ?? 0 }, had = keep.find((k) => k.p.who === p.who && (k.hero || k.rigo)); if (had) { o.hero = had.hero; o.rigo = had.rigo; keep.splice(keep.indexOf(had), 1); }
    if ((p.who === "man" || p.who === "woman") && !o.hero) { o.hero = await makeHero(renderer, tier, p.who as Who, heroFiles("/real/", p.who as Who), field); people.add(o.hero.root); } if (p.who === "rigo" && !o.rigo) { o.rigo = await makeRigo(renderer, tier, { shape: "/real/rigo.bin", skin: `/real/skin${sfx}.webp`, relief: `/real/skin-h${sfx}.webp` }); people.add(o.rigo.root); } here.push(o); set(o, p); }
  for (const k of keep) { k.hero?.dispose(); k.rigo?.dispose(); } old?.dispose(); moving.clear();
  const spots = L.filter((p) => !FEATURE.includes(p.who)).map((p) => ({ move: "wait", rot: 0, x: 0, z: 0, ...p }) as unknown as Spot); if (spots.length) { folk = await Folk.load({ shapes: `/real/folk${sfx}.bin`, man: "/real/man-skin.webp", woman: "/real/woman-skin.webp" }, tier, spots, field, height); people.add(folk.group); moving.add(folk.shade); }
  return here.map((o) => o.p.who);
}
/** changes how somebody goes on */
function set(o: One, s: { v?: number; turn?: number; pose?: string | null; talk?: boolean; chat?: boolean; seat?: number }) { if (s.v !== undefined) o.v = s.v; if (s.turn !== undefined) o.turn = s.turn; const h = o.hero; if (h) { h.ground = height; if (s.pose !== undefined) h.pose = s.pose as Hero["pose"]; if (s.chat !== undefined) h.chat = s.chat; if (s.seat !== undefined) h.seat = s.seat; stool.visible = h.pose === "sit" || h.pose === "stool"; if (stool.visible) { stool.position.set(o.at.x - Math.sin(o.rot) * (h.pose === "stool" ? 0.3 : 0.4), 0, o.at.z - Math.cos(o.rot) * (h.pose === "stool" ? 0.3 : 0.4)); stool.scale.set(1, h.seat, 1); } } if (s.talk !== undefined) (o.hero ?? o.rigo)?.say(s.talk ? murmur : null, () => clock % 12); }
const face = new THREE.Vector3();
function tick(dt: number, meet: boolean, drive?: [number, number, boolean]) {
  clock += dt; look.time.value = clock; if (meet) face.copy(cam.position);
  here.forEach((o, i) => { if (drive && i === 0) { walker.step(dt, drive[0], drive[1], drive[2]); o.at.copy(walker.at); o.rot = walker.heading; o.v = walker.speed; o.turn = walker.turn; } else { o.rot += o.turn * dt; o.at.x += Math.sin(o.rot) * o.v * dt; o.at.z += Math.cos(o.rot) * o.v * dt; o.at.y += (height(o.at.x, o.at.z) - o.at.y) * (1 - Math.exp(-dt * 13)); }
    const r = o.hero?.root ?? o.rigo?.root; if (r) { r.position.copy(o.at); if (o.hero?.air) r.position.y += o.hero.air.up; r.rotation.y = o.rot; } if (o.hero) { o.hero.look = meet ? face : null; o.hero.move.stop = drive && i === 0 && walker === street ? street.stop : null; o.hero.update(dt, o.v, o.turn, cam, H); } if (o.rigo) { o.rigo.look = meet ? face : null; o.rigo.update(dt, cam, H); } });
}
const me = () => here[0]?.at ?? new THREE.Vector3(), run = (s: number, meet = false, drive?: [number, number, boolean]) => { const n = Math.round(s * 60); for (let i = 0; i < n; i++) tick(1 / 60, meet, drive); if (folk) for (let i = 0; i < Math.round(s * 20); i++) folk.update(1 / 20, cam, me()); };
/** where the camera stands for a shot */
function aim(s: Shot, w: number, h: number) {
  const o = here[s.of ?? 0], f = folk?.people.find((x) => x.s.who === o?.p.who && Math.hypot(x.s.x - (o.p.x ?? 0), x.s.z - (o.p.z ?? 0)) < 0.01), at = f ? new THREE.Vector3(f.x, 0, f.z) : o?.at ?? new THREE.Vector3(), rot = f ? f.rot : o?.rot ?? 0; cam.aspect = w / h; H = h;
  if (s.cam) { cam.position.set(...(s.cam as [number, number, number])); cam.fov = s.fov ?? 30; cam.lookAt(...((s.look ?? [at.x, 1, at.z]) as [number, number, number])); }
  else if (s.view === "game") { follow.yaw = rot; follow.pitch = s.pitch ?? 0.12; follow.snap(); const v = o?.v ?? 0; for (let i = 0; i < 90; i++) { follow.yaw = rot; follow.update(1 / 60, cam, at, o?.hero?.height ?? 1.75, rot, v, w / h, () => 1); } SEE.a.value.w = 0; }
  else { const a = rot + ((s.from ?? 0) * Math.PI) / 180, d = s.dist ?? 4, y = at.y + (s.at ?? 0.92); cam.position.set(at.x + Math.sin(a) * d, at.y + (s.up ?? (s.at ?? 0.92) + 0.12 * d), at.z + Math.cos(a) * d); cam.fov = s.fov ?? 30; cam.lookAt(at.x, y, at.z); }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
}
const mv = { rt: new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: (() => { const d = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return d; })() }), cam: new THREE.OrthographicCamera(-8, 8, 8, -8, 1, 120) }, ma = new THREE.Matrix4(), vb = new THREE.Vector3();
function draw(s: Shot, w: number, h: number) {
  renderer.setSize(w, h, false); const m = me(); sun.position.set(m.x, 0, m.z).addScaledVector(SUN, 90); sun.target.position.set(m.x, 0, m.z); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); board.visible = !!s.shade; board.position.set(m.x, 0, m.z).addScaledVector(SUN, 30); sun.shadow.needsUpdate = true; CLOUDS.k.value = 0; scene.background = null; stage.children[0].visible = !s.back; if (s.back) scene.background = new THREE.Color(s.back);
  folk?.update(0, cam, m); let n = 0; for (const o of here) { const r = o.hero?.root ?? o.rigo?.root; if (!r) continue; ma.makeRotationY(o.rot).scale(vb.set(0.64, 1, 0.74)); under.setMatrixAt(n++, ma.setPosition(o.at.x, height(o.at.x, o.at.z) + 0.012, o.at.z)); } under.count = n; under.instanceMatrix.needsUpdate = true;
  if (folk) { const c = mv.cam, t = renderer.getRenderTarget(); c.position.copy(m).addScaledVector(SUN, 60); c.lookAt(m); c.updateMatrixWorld(true); renderer.shadowMap.enabled = false; renderer.setRenderTarget(mv.rt); renderer.clear(); renderer.render(moving, c); renderer.setRenderTarget(t); renderer.shadowMap.enabled = true; MOVES.map.value = mv.rt.depthTexture!; MOVES.m.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); MOVES.on.value = 1; } else MOVES.on.value = 0;
  WALKER.on.value = 0; for (const o of here) { if (o.rigo) o.rigo.shadow(renderer); if (o.hero) { if (o === here[0]) castWalker(renderer, o.hero); else o.hero.shadow(renderer); } }
  renderer.toneMappingExposure = s.ev ?? (s.shade ? 1.42 : 1.2); renderer.info.reset();
  if (pc && s.film !== false) { film ??= new Film(renderer, w, h, 4); film.size(w, h); film.focus = s.focus ?? 0; film.aperture = 0.0105; film.render(scene, cam); } else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
}
function begin(s: Shot) { stairs.visible = s.steps ?? stairs.visible; if (here[0]) set(here[0], s); run(s.t ?? (fresh ? 1.5 : 0), s.meet); fresh = false; }
function shot(s: Shot = {}) { const t = performance.now(), w = s.w ?? 640, h = s.h ?? 860; aim(s, w, h); begin(s); if (!s.stay) aim(s, w, h); draw(s, w, h); const i = renderer.info.render; return { url: canvas.toDataURL("image/jpeg", 0.92), tris: i.triangles, calls: i.calls, ms: Math.round(performance.now() - t) }; }
function strip(w: number, h: number, n: number, per: number) { const c = document.createElement("canvas"); c.width = w * Math.min(n, per); c.height = h * Math.ceil(n / per); const x = c.getContext("2d")!; return { put: (i: number) => x.drawImage(canvas, (i % per) * w, Math.floor(i / per) * h), url: () => c.toDataURL("image/jpeg", 0.9) }; }
function row(s: Shot = {}) { const w = s.w ?? 300, h = s.h ?? 560, n = s.n ?? 8, S = strip(w, h, n, Math.max(1, Math.floor(2600 / w))), t = performance.now(); aim(s, w, h); begin(s); aim(s, w, h); for (let i = 0; i < n; i++) { if (i) { run(s.every ?? 0.1, s.meet); if (!s.stay) aim(s, w, h); } draw(s, w, h); S.put(i); } const i = renderer.info.render; return { url: S.url(), tris: i.triangles, calls: i.calls, ms: Math.round(performance.now() - t) }; }
/** `keys`: [seconds, right, forward, run] one after the other */
function walk(keys: Keys, s: Shot = {}) {
  const w = s.w ?? 420, h = s.h ?? 420, n = s.n ?? 12, S = strip(w, h, n, Math.max(1, Math.floor(2600 / w))), every = Math.round((s.every ?? 0.25) * 60), t = performance.now(); stairs.visible = s.steps ?? stairs.visible; walker = s.game ? street : strolls; walker.put(here[0].p.x ?? 0, here[0].p.z ?? 0, here[0].p.rot ?? 0); cam.aspect = w / h; H = h; let k = 0, left = Math.round(keys[0][0] * 60), at = 0, wait = 0, fresh2 = true; const hero = here[0].hero;
  for (let i = 0; at < n; i++) { while (left <= 0 && k < keys.length - 1) { left = Math.round(keys[++k][0] * 60); fresh2 = true; } if (hero) { if (fresh2 && keys[k][4] && !hero.air) { hero.air = { up: 0, vy: 0 }; wait = 0.1; } fresh2 = false; const a = hero.air; if (a) { if (wait > 0) { wait -= 1 / 60; if (wait <= 0) a.vy = 3.05; } else { a.up += a.vy / 60; a.vy -= 9.81 / 60; if (a.up <= 0) hero.air = null; } } } const c = left > 0 ? keys[k] : [0, 0, 0, false]; left--; tick(1 / 60, false, [c[1] as number, c[2] as number, !!c[3]]); const o = here[0]; follow.update(1 / 60, cam, o.at, o.hero?.height ?? 1.75, o.rot, o.v, w / h, () => 1, o.hero?.phase ?? 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); SEE.a.value.w = 0; const j = i - Math.round((s.after ?? 0) * 60); if (j >= 0 && j % every === 0) { if (s.from !== undefined && !(s.stay && at)) aim(s, w, h); draw(s, w, h); S.put(at++); } }
  const i = renderer.info.render; return { url: S.url(), tris: i.triangles, calls: i.calls, ms: Math.round(performance.now() - t) };
}
/** The same at real speed, drawn as fast as the computer can (tools/real/film-people.mjs films it): done when the last of `keys` is over. */
function live(keys: Keys, s: Shot = {}) {
  const w = s.w ?? 1280, h = s.h ?? 720, total = keys.reduce((a, k) => a + k[0], 0), hero = here[0].hero; stairs.visible = s.steps ?? stairs.visible; walker = s.game === false ? strolls : street; walker.put(here[0].p.x ?? 0, here[0].p.z ?? 0, here[0].p.rot ?? 0); if (here[0]) set(here[0], s); run(1); let t = 0, last = 0, seen = -1, wait = 0;
  return new Promise<number>((ok) => { const f = (now: number) => { const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now; t += dt; let k = 0, a = 0; while (k < keys.length - 1 && a + keys[k][0] <= t) a += keys[k++][0]; const c = keys[k]; if (hero) { if (k !== seen && c[4] && !hero.air) { hero.air = { up: 0, vy: 0 }; wait = 0.1; } const j = hero.air; if (j) { if (wait > 0) { wait -= dt; if (wait <= 0) j.vy = 3.05; } else { j.up += j.vy * dt; j.vy -= 9.81 * dt; if (j.up <= 0) hero.air = null; } } } seen = k; tick(dt, !!s.meet, [c[1], c[2], !!c[3]]); aim(s, w, h); draw(s, w, h); if (t < total) requestAnimationFrame(f); else ok(t); }; requestAnimationFrame(f); });
}
const first = q.get("who"); if (first) { await put(first.split(",").map((who, i) => ({ who, x: i * 0.9 }))); const r = () => { requestAnimationFrame(r); if ((window as unknown as { HOLD?: boolean }).HOLD) return; tick(1 / 60, false); aim({ dist: 5 }, innerWidth, innerHeight); draw({}, innerWidth, innerHeight); }; if (q.has("live")) r(); }
/** feet and hands in numbers, at these picture rates; `from`: where they set out (x, z, heading) */
const measure = (moves?: string[], rates?: number[], steps = false, from: [number, number, number] = [0, 0, 0], keys?: Keys, game = false) => { stairs.visible = steps; const o = here.find((x) => x.hero); return o ? check(o.hero!, height, cam, moves?.length ? moves : undefined, rates, from, keys, game) : []; };
Object.assign(window, { S: { live, canvas, check: measure, THREE, renderer, scene, cam, put, shot, row, walk, run, height, get here() { return here; }, get folk() { return folk; }, ms: Math.round(performance.now() - t0) } });
