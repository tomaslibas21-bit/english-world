// The people in the cars, on a page of their own (real-riders.html): the town's sun and sky on a plain floor, a car, and
// whoever sits in it. (For building only: the game never loads it.) From the shell, with the look's own server running:
//   REAL_PORT=5231 node tools/real/riders.mjs OUT_DIR '{"name":"wheel","who":"man","view":"hands"}' '{"name":"bend","row":6,"every":0.2,"keys":[[1,{"v":9}],[2,{"v":9,"steer":1}]]}'
// In the page, window.S:
//   await S.put({ who: "woman", paint: "#e58aa4" })   the learner at the wheel (`hide`: ["body"] draws no car)
//   S.shot({ view, t, v, steer, brake, ahead, side, w, h })   one picture; view: chase, kerb, front, face, hands, feet, over, side, or
//     cam: [x, y, z] and look: [x, y, z] in the car's room; t: seconds that pass before; v, steer ...: how it is driven from now on
//   S.row({ the same, n: 8, every: 0.2, keys: [[seconds, { v, steer }], ...] })   pictures over time
//   S.hop({ view, out, at: [x, z], yaw, n: 10 })   getting in from (x, z) or out to it, `n` pictures over the half second and the moment after
//   await S.own("west")   the owners of a convertible in it (park, east, west); S.shot, S.row as before; S.go({ do: "out" | "back", view, n, every })
//     the game's own states: they hop out and stand by, or walk back and get in; `me`: [x, z] where the learner stands
//   await S.traffic(4)   four of the traffic's people in the car (more: in rows without it)
//   await S.taxi("man")   you at the wheel and Don Rigo in the back; talk: true or false; see: whose eyes he meets
//   ?tier=phone: the phone's
import * as THREE from "three";
import { standIn } from "../cars/stand-in";
import { makeDriver, type Drive, type Driver } from "../cars/riders";
import { makeGuest, type Guest } from "../cars/guest";
import { makeRigo, type Rigo } from "../rigo";
import type { Speech } from "../person";
import { makeOwners, type OwnerOf, type Owners } from "../cars/owners";
import { makeCrowd, type Crowd } from "../cars/crowd";
import { Folk } from "../folk";
import type { RealCar } from "../cars/types";
import { makeHero, type Who } from "../hero";
import { SUN, SUN_COLOR, installFilm, makeSky } from "../light";
import { CLOUDS, MOVES, SEE, WALKER, materials, readyWalker, type Look } from "../materials";
import { castWalker } from "../play";
import { FIELD_AT, Film } from "../stage";
import { paintSurfaces } from "../surfaces";

const q = new URLSearchParams(location.search), tier = q.get("tier") === "phone" ? "phone" : "pc", pc = tier === "pc", sfx = pc ? "" : "-s", t0 = performance.now();
const canvas = document.getElementById("c") as HTMLCanvasElement, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.CustomToneMapping; renderer.info.autoReset = false; installFilm(); readyWalker(renderer);
const load = (u: string) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(u, (t) => { t.colorSpace = THREE.NoColorSpace; ok(t); }, undefined, no)), [clouds, light] = await Promise.all([load(`/real/clouds${sfx}.webp`), load("/real/field.webp")]); clouds.wrapS = THREE.RepeatWrapping; light.flipY = false; light.generateMipmaps = false; light.minFilter = THREE.LinearFilter; light.needsUpdate = true;

// ---- the light of one place in town (?place=x,z: the open square), the same wherever they stand here
const [px, pz] = (q.get("place") ?? "26,-17.8").split(",").map(Number), E = 1e-5, field = { map: light, at: new THREE.Vector4(-((px - FIELD_AT.x) * FIELD_AT.z) / E, -((pz - FIELD_AT.y) * FIELD_AT.w) / E, E, E) };
const scene = new THREE.Scene(), stage = new THREE.Group(), moving = new THREE.Scene(); scene.add(stage); stage.add(makeSky(clouds)); scene.fog = new THREE.FogExp2(new THREE.Color(0.56, 0.66, 0.74), 0.012); moving.overrideMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
const look: Look = { tier, surfaces: paintSurfaces(renderer, pc ? 1024 : 512, ["plaza", "stucco"]), lightMap: null, lightScale: 1, time: { value: 0 }, paint: new THREE.Texture(), paintAt: new THREE.Vector4() }, mat = materials(look);
const plain = (g: THREE.BufferGeometry, k = 1) => { const n = g.getAttribute("position").count, c = new Float32Array(n * 4).fill(k); for (let i = 0; i < n; i++) c[i * 4 + 3] = 1; g.setAttribute("color", new THREE.BufferAttribute(c, 4)); return g; };
{ const g = plain(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2)), u = g.getAttribute("uv"); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 240, u.getY(i) * 240); const o = new THREE.Mesh(g, mat("plaza")); o.receiveShadow = true; stage.add(o); }
const sun = new THREE.DirectionalLight(new THREE.Color(...SUN_COLOR), 1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 20, far: 150 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = pc ? 2.6 : 1.5; sun.shadow.autoUpdate = false; scene.add(sun, sun.target);
const board = new THREE.Mesh(new THREE.BoxGeometry(30, 0.2, 30), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); board.castShadow = true; board.visible = false; scene.add(board);

// ---- what shines mirrors something like the square: house fronts in the sun and in the shade, trees, the paving
const only = new THREE.Scene(); only.add(makeSky(clouds)); { const r = (i: number) => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); }, C = ["#d9a24a", "#c8573a", "#e9dfc8", "#3f8f8a", "#d98a92", "#7f9a55", "#4f6a35", "#5a7440"]; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, d = 13 + r(i) * 7, tree = r(i + 40) < 0.3, h = tree ? 5 + r(i + 9) * 3 : 4 + r(i + 9) * 5, lit = Math.max(0, -(Math.sin(a) * SUN.x + Math.cos(a) * SUN.z)), c = new THREE.Color(C[tree ? 6 + (i % 2) : i % 6]).multiplyScalar(0.34 + lit * 1.5), o = new THREE.Mesh(tree ? new THREE.SphereGeometry(h * 0.45, 12, 8) : new THREE.BoxGeometry(4.6, h, 1), new THREE.MeshBasicMaterial({ color: c })); o.position.set(Math.sin(a) * d, tree ? h * 0.6 : h / 2, Math.cos(a) * d); o.lookAt(0, o.position.y, 0); only.add(o); } const f = new THREE.Mesh(new THREE.CircleGeometry(60, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.55, 0.45) })); only.add(f); }
{ const tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const cube = new THREE.WebGLCubeRenderTarget(pc ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(0.3, 400, cube), pm = new THREE.PMREMGenerator(renderer); eye.position.set(0, 1.35, 0); eye.update(renderer, only); scene.environment = pm.fromCubemap(cube.texture).texture; cube.dispose(); pm.dispose(); renderer.toneMapping = tone; }

// ---- the car and whoever is in it
interface Shot { view?: string; cam?: number[]; look?: number[]; fov?: number; w?: number; h?: number; t?: number; v?: number; steer?: number; brake?: boolean; ahead?: number; side?: number; bump?: number; film?: boolean; focus?: number; n?: number; every?: number; keys?: [number, Partial<Shot>][]; see?: number[] | null; talk?: boolean; meet?: boolean; ev?: number }
const VIEWS: Record<string, [number[], number[], number]> = { chase: [[0, 2.3, -6.2], [0, 0.95, 1], 50], kerb: [[3.6, 1.5, 0.9], [0.3, 0.85, -0.1], 34], far: [[-3.6, 1.6, 1.3], [0.2, 0.85, -0.1], 34], front: [[0.9, 1.6, 2.6], [0.35, 0.95, -0.2], 34], face: [[0.95, 1.35, 0.95], [0.4, 1.2, -0.4], 34], hands: [[0.62, 1.42, -0.45], [0.38, 0.92, 0.2], 46], side: [[2.6, 1.05, -0.15], [0.4, 0.8, -0.05], 34], over: [[0.1, 2.4, -0.9], [0.38, 0.6, 0.05], 40], feet: [[0.75, 1.0, 0.1], [0.38, 0.35, 0.55], 48], rim: [[0.75, 1.12, 0.0], [0.55, 0.95, 0.18], 40], rimr: [[0.05, 1.12, 0.0], [0.23, 0.95, 0.18], 40], back: [[0.75, 1.55, -1.5], [0.38, 0.95, -0.2], 40] };
let car: RealCar | null = null, me: Driver | null = null, film: Film | null = null, going: Shot = {}, clock = 0, turned = 0, fresh = true, drive: Drive = { going: { v: 0, steer: 0 }, side: 0, ahead: 0 }; const cam = new THREE.PerspectiveCamera(40, 1, 0.05, 400), heroes: Record<string, Driver> = {}, seen = new THREE.Vector3(); let H = 720;
async function put(p: { who?: string; paint?: string; hide?: string[] }) {
  owners?.dispose(); folk?.dispose(); folk = owners = ride = null; taxiing = false; guest?.leave(); if (rigo) rigo.root.visible = false; crowd?.dispose(); crowd = null;   car?.dispose(); car = standIn(undefined, p.paint); scene.add(car.root); if (p.hide) for (const c of car.body.children) if (!(c as THREE.Group).isGroup) c.visible = false; for (const m of Object.values(heroes)) m.hero.root.visible = false; const who = (p.who ?? "man") as Who; me = heroes[who] ??= makeDriver(await makeHero(renderer, tier, who, { shape: `/real/${who}.bin`, skin: `/real/${who}-skin.webp`, relief: `/real/${who}-skin-h.webp` }, field)); me.hero.root.visible = true; scene.add(me.hero.root); fresh = true; going = {}; return me.hero.tris;
}
function tick(dt: number) {
  clock += dt; look.time.value = clock; const g = going, v = g.v ?? 0, s = g.steer ?? 0; turned += (s - turned) * (1 - Math.exp(-dt * 5.5)); const side = g.side ?? Math.max(-8, Math.min(8, (turned * v * v * 0.35) / 2.6)), ahead = g.ahead ?? 0; drive = { going: { v, steer: turned, brake: g.brake }, side, ahead, bump: g.bump };
  if (car) { car.body.rotation.set(-ahead * 0.0038, 0, side * 0.0085, "YXZ"); car.go(dt, drive.going); car.root.updateMatrixWorld(true); if (me) { me.look = g.see ? seen.set(...(g.see as [number, number, number])) : null; me.drive(dt, car, drive, cam, H); } }
  if (guest && rigo && car && taxiing) { rigo.say(g.talk ? murmur : null, () => clock % 12); guest.ride(dt, car, drive, cam, H, g.meet ? cam.position : null); if (!ride) folk?.update(dt, cam, v0); }
  game(dt); seats(dt);
}
// ---- the owners, moved as the game moves them (rides/Rides.ts)
let folk: Folk | null = null, owners: Owners | null = null, ride: { id: string; owners: OwnerOf[] } | null = null, learner: THREE.Vector3 | null = null; moving.overrideMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); const mv = { rt: new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: (() => { const d = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return d; })() }), cam: new THREE.OrthographicCamera(-8, 8, 8, -8, 1, 120) };
const PAINTS: Record<string, string> = { park: "#e58aa4", east: "#4fb7b3", west: "#e9bf45" };
async function own(id: string, at?: number[]) {
  crowd?.dispose(); crowd = null;   owners?.dispose(); folk?.dispose(); moving.clear(); car?.dispose(); if (me) me.hero.root.visible = false; me = null; car = standIn(undefined, PAINTS[id]); scene.add(car.root); folk = await Folk.load({ shapes: `/real/folk${sfx}.bin`, man: "/real/man-skin.webp", woman: "/real/woman-skin.webp" }, tier, [], field, () => 0); scene.add(folk.group); moving.add(folk.shade); owners = makeOwners(folk); going = {}; fresh = true; learner = at ? new THREE.Vector3(at[0], 1.6, at[1]) : null;
  const ids = id === "west" ? ["west1", "west2"] : [id]; ride = { id, owners: ids.map((who, k) => ({ who: { id: who }, seat: k ? [-0.43, -0.34] : [0.43, 0.02], state: "in", t: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), ch: { root: new THREE.Object3D(), anim: "sit", talking: 0 } })) }; return ids;
}
const ease = (k: number) => k * k * (3 - 2 * k), arc = (o: OwnerOf, k: number) => { const e = ease(k); o.ch.root.position.lerpVectors(o.from, o.to, e); o.ch.root.position.y += Math.sin(Math.PI * k) * 0.85; };
function game(dt: number) {
  if (!ride || !owners || !car || !folk) return; for (const o of ride.owners) { const p = o.ch.root.position, seat = () => new THREE.Vector3(o.seat[0], 0.22, o.seat[1]); if (o.state === "in") p.copy(seat()); else if (o.state === "hop-out" || o.state === "hop-in") { o.t += dt; const k = Math.min(1, Math.max(0, o.t) / 0.55); if (o.state === "hop-in") o.to.copy(seat()); arc(o, k); if (k >= 1) { if (o.state === "hop-in") o.state = "in"; else { o.state = "out"; p.y = 0; } } } else if (o.state === "out") o.ch.root.rotation.y += Math.atan2(Math.sin(Math.atan2(-p.x, -p.z) - o.ch.root.rotation.y), Math.cos(Math.atan2(-p.x, -p.z) - o.ch.root.rotation.y)) * Math.min(1, dt * 4); else { const x = Math.sign(o.seat[0]) * 1.75 - p.x, z = o.seat[1] - p.z, d = Math.hypot(x, z); if (d < 0.35 || Math.abs(p.x) - 0.95 < 0.7 && Math.abs(p.z) < 2.2) { o.state = "hop-in"; o.t = 0; o.from.copy(p); } else { const s = Math.min(d, 2.3 * dt); p.x += (x / d) * s; p.z += (z / d) * s; o.ch.root.rotation.y = Math.atan2(x, z); } } }
  owners.update(dt, [{ ride, car }], learner); folk.update(dt, cam, learner ?? v0);
}
const v0 = new THREE.Vector3();
/** the taxi ride: Don Rigo behind you */
let taxiing = false, guest: Guest | null = null, rigo: Rigo | null = null; const murmur: Speech = (() => { const n = 1200, a = () => new Float32Array(n), s = { rate: 100, n, open: a(), wide: a(), round: a(), teeth: a(), loud: a() }; for (let i = 0; i < n; i++) { const t = i / 100, on = Math.sin(t * 1.1) > -0.75 ? 1 : 0, syl = Math.max(0, Math.sin(t * 27 + Math.sin(t * 3.1) * 2)); s.open[i] = on * syl * (0.45 + 0.4 * Math.sin(t * 5.3) ** 2); s.loud[i] = on * (0.3 + 0.4 * syl); s.wide[i] = on * 0.4 * Math.sin(t * 4.1) ** 2; s.round[i] = on * 0.4 * Math.cos(t * 4.1) ** 2; } return s; })();
async function taxi(who = "man") { await put({ who, paint: "#f2efe4" }); rigo ??= await makeRigo(renderer, tier, { shape: "/real/rigo.bin", skin: `/real/skin${sfx}.webp`, relief: `/real/skin-h${sfx}.webp` }); folk ??= await Folk.load({ shapes: `/real/folk${sfx}.bin`, man: "/real/man-skin.webp", woman: "/real/woman-skin.webp" }, tier, [], field, () => 0); scene.add(folk.group); moving.add(folk.shade); guest = makeGuest(rigo, folk); scene.add(rigo.root); taxiing = true; return rigo.tris; }
/** the traffic's people: `n` of them in rows on nothing but seats, or (`n` 4) in the car */
let crowd: Crowd | null = null, ids: number[] = [], spots: THREE.Matrix4[] = [];
async function traffic(n = 4, seed = 1) {
  owners?.dispose(); folk?.dispose(); moving.clear(); car?.dispose(); crowd?.dispose(); if (me) me.hero.root.visible = false; me = null; ride = null; owners = null; car = standIn(undefined, "#cfd6d8", n === 4); scene.add(car.root); folk = await Folk.load({ shapes: `/real/folk${sfx}.bin`, man: "/real/man-skin.webp", woman: "/real/woman-skin.webp" }, tier, [], field, () => 0); const t = performance.now(); crowd = makeCrowd(folk, field); const ms = Math.round(performance.now() - t); scene.add(crowd.group); going = {}; fresh = true; const C = car.cockpit, S = [C.driver, C.passenger, ...C.back]; if (n > 4) car.root.visible = false;
  ids = []; spots = []; for (let i = 0; i < n; i++) { ids.push(crowd.board(seed + i, S[n > 4 ? i % 2 : i % 4], (n > 4 ? i % 2 : i % 4) === 0 ? C.wheel : undefined)); spots.push(n > 4 ? new THREE.Matrix4().makeTranslation((Math.floor(i / 2) % 5 - 2) * 1.5, 0, -Math.floor(i / 10) * 1.6) : new THREE.Matrix4()); } return { tris: crowd.tris, ms };
}
const seats = (dt: number) => { if (!crowd || !car) return; ids.forEach((id, i) => crowd!.place(id, spots[i].clone().multiply(car!.body.matrixWorld), drive.going.steer, drive.side)); crowd.update(dt); };
function begin(what: string, far = 3) { ride!.owners.forEach((o, i) => { if (what === "out") { o.from.copy(o.ch.root.position); o.to.set(-1.85, 0, i ? -0.75 : 0.75); o.state = "hop-out"; o.t = -i * 0.14; } else { if (far && o.state === "in") o.ch.root.position.set(-far, 0, i ? -1.6 : 1.2); o.state = "walk"; } }); }
function go(s: Shot & { do?: string; far?: number } = {}) { drives(s); if (s.do) begin(s.do, s.far); return row(s); }
const run = (s: number) => { for (let i = 0, n = Math.round(s * 60); i < n; i++) tick(1 / 60); };
function aim(s: Shot, w: number, h: number) { const V = VIEWS[s.view ?? "kerb"] ?? VIEWS.kerb; H = h; cam.aspect = w / h; cam.position.set(...((s.cam ?? V[0]) as [number, number, number])); cam.fov = s.fov ?? V[2]; cam.lookAt(...((s.look ?? V[1]) as [number, number, number])); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
function draw(s: Shot, w: number, h: number) {
  renderer.setSize(w, h, false); sun.position.copy(SUN).multiplyScalar(90); sun.target.position.set(0, 0, 0); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.needsUpdate = true; CLOUDS.k.value = 0; SEE.a.value.w = 0; MOVES.on.value = 0; WALKER.on.value = 0; if (folk) { folk.update(0, cam, learner ?? v0); const c = mv.cam, t = renderer.getRenderTarget(); c.position.copy(SUN).multiplyScalar(60); c.lookAt(0, 0, 0); c.updateMatrixWorld(true); renderer.shadowMap.enabled = false; renderer.setRenderTarget(mv.rt); renderer.clear(); renderer.render(moving, c); renderer.setRenderTarget(t); renderer.shadowMap.enabled = true; MOVES.map.value = mv.rt.depthTexture!; MOVES.m.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); MOVES.on.value = 1; } if (rigo?.root.visible) rigo.shadow(renderer); if (me) castWalker(renderer, me.hero); renderer.toneMappingExposure = s.ev ?? 1.2; renderer.info.reset();
  if (pc && s.film !== false) { film ??= new Film(renderer, w, h, 4); film.size(w, h); film.focus = s.focus ?? 0; film.aperture = 0.0105; film.render(scene, cam); } else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
}
const drives = (s: Partial<Shot>) => { for (const k of ["v", "steer", "brake", "ahead", "side", "bump", "see", "talk", "meet"] as const) if (s[k] !== undefined) (going as Record<string, unknown>)[k] = s[k]; };
function shot(s: Shot = {}) { const t = performance.now(), w = s.w ?? 720, h = s.h ?? 480; drives(s); aim(s, w, h); run(s.t ?? (fresh ? 1 : 0.02)); fresh = false; draw(s, w, h); const i = renderer.info.render; return { url: canvas.toDataURL("image/jpeg", 0.92), tris: i.triangles, calls: i.calls, ms: Math.round(performance.now() - t) }; }
function row(s: Shot = {}) {
  const w = s.w ?? 420, h = s.h ?? 320, n = s.n ?? 8, per = Math.max(1, Math.min(n, Math.floor(2520 / w))), c = document.createElement("canvas"), t = performance.now(); c.width = w * per; c.height = h * Math.ceil(n / per); const x = c.getContext("2d")!; drives(s); aim(s, w, h); run(s.t ?? (fresh ? 1 : 0)); fresh = false; let at = 0; const K = s.keys ?? [], step = Math.round((s.every ?? 0.2) * 60); let k = 0, left = K.length ? Math.round(K[0][0] * 60) : 1e9; if (K.length) drives(K[0][1]);
  for (let i = 0; i < n; i++) { if (i) for (let j = 0; j < step; j++) { if (left-- <= 0 && k < K.length - 1) { drives(K[++k][1]); left = Math.round(K[k][0] * 60); } tick(1 / 60); at++; } draw(s, w, h); x.drawImage(canvas, (i % per) * w, Math.floor(i / per) * h); } const i = renderer.info.render; void at; return { url: c.toDataURL("image/jpeg", 0.9), tris: i.triangles, calls: i.calls, ms: Math.round(performance.now() - t) };
}
/** getting in or out, seen from one place */
async function hop(s: Shot & { out?: boolean; at?: number[]; yaw?: number; after?: number } = {}) {
  const w = s.w ?? 420, h = s.h ?? 320, n = s.n ?? 12, per = Math.max(1, Math.min(n, Math.floor(2520 / w))), c = document.createElement("canvas"), t = performance.now(), at = new THREE.Vector3(s.at?.[0] ?? 1.75, 0, s.at?.[1] ?? -0.2), yaw = s.yaw ?? (s.out ? Math.sign(at.x) * Math.PI / 2 : -Math.sign(at.x) * Math.PI / 2), after = s.after ?? 0.25, total = 0.55 + after; c.width = w * per; c.height = h * Math.ceil(n / per); const x = c.getContext("2d")!, m = me!; going = {}; aim(s, w, h); if (s.out) run(1); else { m.leave(); m.hero.root.position.copy(at); m.hero.root.rotation.set(0, yaw, 0); for (let i = 0; i < 60; i++) { car!.go(1 / 60, { v: 0, steer: 0 }); m.hero.update(1 / 60, 0, 0, cam, h); } }
  let f = 0; const N = Math.round(total * 60); for (let i = 0; i < n; i++) { const to = Math.round((i / (n - 1)) * N); for (; f < to; f++) { const k = (f + 1) / 33; car!.go(1 / 60, { v: 0, steer: 0 }); car!.root.updateMatrixWorld(true); if (k <= 1) m.hop(1 / 60, car!, { out: !!s.out, k, at, yaw }, cam, h); else if (!s.out) m.drive(1 / 60, car!, { going: { v: 0, steer: 0 }, side: 0, ahead: 0 }, cam, h); else { m.leave(); m.hero.root.position.copy(at); m.hero.update(1 / 60, 0, 0, cam, h); } } draw(s, w, h); x.drawImage(canvas, (i % per) * w, Math.floor(i / per) * h); }
  const i = renderer.info.render; return { url: c.toDataURL("image/jpeg", 0.9), tris: i.triangles, calls: i.calls, ms: Math.round(performance.now() - t) };
}
Object.assign(window, { S: { hop, own, taxi, traffic, go, get folk() { return folk; }, get owners() { return owners; },  THREE, renderer, scene, cam, put, shot, row, run, get me() { return me; }, get car() { return car; } } });
