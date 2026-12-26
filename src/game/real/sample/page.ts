// The sample as a page to open on a computer or a phone: walk through the town, talk to Don Rigo.
// Built on its own (tools/real/sample.config.ts); the game never loads it.
import * as THREE from "three";
import { speechFrom, type Speech } from "../person";
import { makeColibri, makeSeabirds, Sounds } from "../air";
import { heroFiles, makeHero, type Hero, type Who } from "../hero";
import { Course, Follow, Walk, castWalker, talkShot, windClouds } from "../play";
import { makeRigo, type Rigo } from "../rigo";
import { StreetLife } from "../street-life";
import { AFAR, Folk } from "../folk";
import { Film, createStage, type Stage } from "../stage";
import { townsfolk } from "../town/people";
import { townGround } from "../town/solid";
import { makeLife } from "../life/life";
import { SEE, WALKER, type Tier } from "../materials";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T, touch = matchMedia("(pointer: coarse)").matches;
const HOME = new THREE.Vector3(124.5, 0.142, -1.4), clampf = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
interface Step { id: string; es: string; en: string; answer: [string, string]; mine?: string; her?: string }
const STEPS: Step[] = [
  { id: "hi", es: "¡Buenas! ¿A dónde lo llevo?", en: "Hi! Where can I take you?", answer: ["Al centro, por favor.", "To the center, please."], mine: "a1", her: "¡Buenas! ¿A dónde la llevo?" },
  { id: "fare", es: "¿Al centro? Son cien pesos. ¿Le parece bien?", en: "To the center? That's 100 pesos. Is that okay?", answer: ["Sí, está bien.", "Yes, that's fine."], mine: "a2" },
  { id: "from", es: "Perfecto. ¿Y de dónde es usted?", en: "Perfect. So where are you from?", answer: ["Soy de Lituania.", "I'm from Lithuania."], mine: "a3" },
  { id: "first", es: "¡Uy, de muy lejos! ¿Es su primera vez aquí?", en: "Wow, that's a long way! Is it your first time here?", answer: ["Sí, es mi primera vez.", "Yes, it's my first time."], mine: "a4" },
  { id: "welcome", es: "¡Bienvenido! Le va a encantar. ¡Vámonos!", en: "Welcome! You're going to love it. Let's go!", answer: ["Hablar otra vez", "Talk again"], her: "¡Bienvenida! Le va a encantar. ¡Vámonos!" },
];

// ---- one world at a time: the chosen quality's street, taxis, Don Rigo and you
interface World { tier: Tier; canvas: HTMLCanvasElement; r: THREE.WebGLRenderer; scene: THREE.Scene; stage: Stage; rigo: Rigo; hero: Hero | null; bird: ReturnType<typeof makeColibri>; folk: Folk | null; film: Film | null; w: number; h: number }
const course = new Course();
let W: World | null = null, busy = false; const cam = new THREE.PerspectiveCamera(60, 1, 0.08, 1200);
const bar = (k: number, t: string) => { $("fill").style.width = `${Math.round(k * 100)}%`; $("what").textContent = t; };
const EXT = import.meta.env.DEV ? "bin" : "json"; let who: Who = "man";
const dress = async (r: THREE.WebGLRenderer, tier: Tier, stage: Stage, w: Who) => { const h = await makeHero(r, tier, w, heroFiles("./real/", w, EXT), stage.field); stage.group.add(h.root); h.ground = (x, z) => ground.height(x, z, me.feet); return h; };
const press = () => { for (const b of document.querySelectorAll<HTMLButtonElement>("[data-who]")) b.setAttribute("aria-pressed", String(b.dataset.who === who)); };
/** The other character steps in where the first one stood. */
async function change(w: Who) { if (busy || !W || w === who || talk.on) return; busy = true; who = w; press(); document.body.dataset.wait = "1"; try { const h = await dress(W.r, W.tier, W.stage, w); W.hero?.dispose(); W.hero = h; h.root.position.copy(me.at); h.root.rotation.y = me.heading; } catch (e) { console.error(e); } delete document.body.dataset.wait; busy = false; }
async function open(tier: Tier) {
  if (busy) return; busy = true; $("load").hidden = false; document.body.dataset.q = tier; for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tier]")) b.setAttribute("aria-pressed", String(b.dataset.tier === tier));
  if (W) { W.folk?.dispose(); W.rigo.dispose(); W.hero?.dispose(); W.stage.dispose(); W.r.dispose(); W.r.forceContextLoss(); W.canvas.remove(); W = null; }
  try {
    bar(0.08, "Loading the street"); const pc = tier === "pc", canvas = document.createElement("canvas"); $("view").append(canvas); canvas.addEventListener("webglcontextrestored", () => { if (W?.canvas === canvas) void open(W.tier); });
    const r = new THREE.WebGLRenderer({ canvas, antialias: !pc, powerPreference: "high-performance" }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.2; r.info.autoReset = false;
    await Promise.race([Promise.all([document.fonts.load("800 60px Nunito"), document.fonts.load("900 60px Nunito")]).catch(() => 0), new Promise((ok) => setTimeout(ok, 2500))]);
    const scene = new THREE.Scene(), sfx = pc ? "" : "-s", stage = await createStage(r, scene, tier, { clouds: `./real/clouds${sfx}.webp`, light: (z) => `./real/light-${z}${sfx}.webp`, field: "./real/field.webp" }); bar(0.5, "Waking up Don Rigo"); await new Promise((ok) => setTimeout(ok, 30));
    const rigo = await makeRigo(r, tier, { shape: import.meta.env.DEV ? "./real/rigo.bin" : "./real/rigo.json", skin: `./real/skin${sfx}.webp`, relief: `./real/skin-h${sfx}.webp` }); rigo.root.position.copy(HOME); rigo.root.rotation.y = -Math.PI / 2; stage.group.add(rigo.root); rigo.root.updateMatrixWorld(true); stage.again();
    const birds = makeSeabirds(9, new THREE.Vector3(60, 0, -66), stage.time), bird = makeColibri(tier, BLOSSOMS); stage.group.add(birds, bird.root); bar(0.78, "Getting you dressed"); const hero = await dress(r, tier, stage, who);
    W = { tier, canvas, r, scene, stage, rigo, hero, bird, folk: null, film: null, w: 0, h: 0 }; hands(canvas); size(); bar(0.9, "Turning on the light"); await new Promise((ok) => setTimeout(ok, 30)); frame(1 / 60, true); frame(1 / 60, true); bar(1, "Ready"); $("load").hidden = true; document.body.dataset.ready = "1"; void people(W);
  } catch (e) { $("what").textContent = "This device couldn't start the 3D street. Reload the page, or try the phone quality."; console.error(e); }
  busy = false;
}
/** The townspeople come in once the street is up, so nobody waits for them. */
async function people(w: World) { try { const f = await Folk.load({ shapes: `./real/folk${w.tier === "pc" ? "" : "-s"}.${EXT}`, man: "./real/man-skin.webp", woman: "./real/woman-skin.webp" }, w.tier, townsfolk(w.tier !== "pc", townGround().resolve), w.stage.field, (x, z) => ground.height(x, z)); if (W !== w) { f.dispose(); return; } await w.r.compileAsync(f.group, cam, w.scene).catch(() => 0); if (W !== w) { f.dispose(); return; } w.stage.group.add(f.group); w.stage.moving.add(f.shade); w.stage.people.at = f.at; w.folk = f; w.stage.life = makeLife({ renderer: w.r, tier: w.tier, stage: w.stage, at: "./real/", ext: EXT, field: w.stage.field, folk: () => w.folk, ground: (x, z) => ground.height(x, z) }); document.body.dataset.folk = "1"; } catch (e) { console.error(e); } }
function size() {
  if (!W) return; const b = $("view").getBoundingClientRect(), w = Math.max(2, Math.round(b.width)), h = Math.max(2, Math.round(b.height)), pc = W.tier === "pc", dpr = pc ? Math.min(devicePixelRatio, 1.5) : Math.min(devicePixelRatio, 1.75);
  W.w = w; W.h = h; W.r.setPixelRatio(dpr); W.r.setSize(w, h); if (pc) { const x = Math.round(w * dpr), y = Math.round(h * dpr); if (!W.film) W.film = new Film(W.r, x, y, 4); W.film.size(x, y); }
}
window.addEventListener("resize", size);

// ---- walking and looking
/** Blossoms by the pavement for the hummingbird (plants.ts has the bushes). */
const BLOSSOMS: [number, number, number][] = [[126.02, 1.62, 4.2], [126.05, 2.25, 3.35], [126.1, 1.25, 4.75], [126.15, 2.5, 2.85], [126.35, 2.05, 5.0], [112.2, 1.0, -17.0], [115.8, 1.05, -16.95], [119.4, 1.0, -17.0], [122.9, 1.05, -16.95]];
const ground = townGround(() => (W ? [...W.stage.cars.list.map((c) => c).slice(0, W.stage.parked), ...W.stage.traffic.at, ...W.stage.traffic.light] : []), () => [{ x: HOME.x, z: HOME.z, r: 0.3 }, ...(W?.stage.people.at ?? []).map((p) => ({ x: p.x, z: p.z, r: 0.28 }))], () => W?.stage.view ?? null);
const follow = new Follow(), me = new Walk(ground, follow); me.put(26, -17.2, 3.3);
const keys = new Set<string>(), stick = { id: -1, x: 0, y: 0, dx: 0, dy: 0 }, drag = { id: -1, x: 0, y: 0 }, mouse = { x: 0.5, in: false }, sounds = new Sounds(), life = new StreetLife(sounds, { x: 30, z: -30 }); let lastTap = 0, fast = false;
window.addEventListener("keydown", (e) => { if (e.code === "Space" && !talk.on && !(document.activeElement instanceof HTMLButtonElement || document.activeElement instanceof HTMLSelectElement)) { e.preventDefault(); sounds.start(); if (!e.repeat) me.jump(); } if (/^(Arrow|Key[WASD]$|Shift)/.test(e.code)) { keys.add(e.code); if (e.code.startsWith("Arrow")) e.preventDefault(); sounds.start(); } if ((e.code === "KeyE" || e.code === "Enter") && !talk.on && document.body.dataset.near && document.activeElement?.tagName !== "BUTTON") begin(); }); window.addEventListener("keyup", (e) => keys.delete(e.code)); window.addEventListener("blur", () => keys.clear());
function hands(c: HTMLCanvasElement) {
  const locked = () => document.pointerLockElement === c;
  c.addEventListener("pointerdown", (e) => { sounds.start(); if (e.pointerType === "mouse") { if (!talk.on && !locked()) try { (c.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => 0); } catch { /* (some frames don't allow it: the mouse still looks round, and the edges turn) */ } return; } c.setPointerCapture(e.pointerId); if (e.clientX < innerWidth * 0.45 && stick.id < 0 && !talk.on) { fast = e.timeStamp - lastTap < 320; lastTap = e.timeStamp; Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); const s = $("stick"); s.hidden = false; s.style.left = `${e.clientX}px`; s.style.top = `${e.clientY}px`; } else if (drag.id < 0) Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY }); });
  c.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") { mouse.x = e.clientX / innerWidth; mouse.in = true; if (!talk.on) follow.look(e.movementX * 0.0026, e.movementY * 0.0021); return; }
    if (e.pointerId === stick.id) { let x = (e.clientX - stick.x) / 56, y = (e.clientY - stick.y) / 56; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.dx = x; stick.dy = y; if (l > 1.55) fast = true; $("knob").style.transform = `translate(${x * 34}px, ${y * 34}px)`; } else if (e.pointerId === drag.id) { follow.look((e.clientX - drag.x) * 0.0052, (e.clientY - drag.y) * 0.004); drag.x = e.clientX; drag.y = e.clientY; }
  });
  c.addEventListener("pointerleave", () => (mouse.in = false)); const up = (e: PointerEvent) => { if (e.pointerId === stick.id) { stick.id = -1; stick.dx = stick.dy = 0; fast = false; $("stick").hidden = true; $("knob").style.transform = ""; } if (e.pointerId === drag.id) drag.id = -1; }; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
}
// (a button that was clicked lets go of the keys again, so that Space goes on jumping)
document.addEventListener("click", (e) => { if (e.detail > 0 && document.activeElement instanceof HTMLButtonElement && !talk.on) document.activeElement.blur(); });
$("jump").addEventListener("pointerdown", (e) => { e.preventDefault(); sounds.start(); me.jump(); }); $("jump").addEventListener("click", (e) => { if (e.detail === 0) me.jump(); });
function walk(dt: number) {
  const on = (...k: string[]) => (k.some((c) => keys.has(c)) ? 1 : 0), x = on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft") + stick.dx, y = on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown") - stick.dy;
  // (without a captured mouse: near the side of the picture it keeps turning)
  if (mouse.in && !document.pointerLockElement && !touch) { const q = Math.max(0, Math.abs(mouse.x - 0.5) - 0.40) / 0.10; if (q > 0) follow.look(Math.sign(mouse.x - 0.5) * q * dt * 1.7, 0); }
  me.step(dt, x, y, fast || on("ShiftLeft", "ShiftRight") > 0);
}

// ---- places to go to at once
const PLACES: [string, number, number, number][] = [["Taxi stand", 112.4, -1.55, 1.53], ["Main street", 71.5, -5.2, -1.62], ["The square", 26, -17.8, 3.3], ["Music in the kiosk", 30.6, -26.7, 3.2], ["Market", -52, -47.6, 0.2], ["Beach", -3.5, -64.6, -2.4], ["El Muelle", -30, -66.6, 3.14], ["Cafés", -34, -11.6, -1.0], ["Bus station", 20, 46, 1.35], ["South streets", -62, 46.2, 1.55], ["Park", 82, -44.5, 1.2]];
const go = $<HTMLSelectElement>("go"); for (const [i, p] of PLACES.entries()) go.add(new Option(p[0], String(i))); go.addEventListener("change", () => { const p = PLACES[+go.value]; if (!p || talk.on) return; me.put(p[1], p[2], p[3]); go.selectedIndex = 0; go.blur(); });

// ---- the talk: you walk up to him; the camera is on whoever speaks
const talk = { on: false, step: 0, t: 0, onMe: false, k: 0 }; let ac: AudioContext | null = null, src: AudioBufferSourceNode | null = null, turn = 0; const clips = new Map<string, Promise<{ b: AudioBuffer; s: Speech }>>();
const clip = (id: string) => { let p = clips.get(id); if (!p) { p = fetch(`./voice/${id}.mp3`).then((r) => r.arrayBuffer()).then((b) => ac!.decodeAudioData(b)).then((b) => ({ b, s: speechFrom(b.getChannelData(0), b.sampleRate) })); clips.set(id, p); } return p; };
/** plays a line, its speaker's mouth following; resolves when it is over (or was cut short) */
async function speak(id: string, by: { say(s: Speech | null, c?: () => number): void } | null) {
  const mine = ++turn; try { ac ??= new AudioContext(); await ac.resume(); const c = await clip(id); if (!talk.on || mine !== turn) return false; src?.stop(); const s = (src = ac.createBufferSource()); s.buffer = c.b; s.connect(ac.destination); const t0 = ac.currentTime + 0.05, ctx = ac; s.start(t0); by?.say(c.s, () => ctx.currentTime - t0); await new Promise<void>((ok) => { s.onended = () => ok(); setTimeout(ok, c.b.duration * 1000 + 400); }); } catch (e) { console.warn(e); await new Promise((ok) => setTimeout(ok, 900)); }
  return talk.on && mine === turn;
}
const voiceOf = (s: Step) => (who === "woman" && s.her ? s.id + "-f" : s.id);
async function say(i: number) {
  const s = STEPS[i]; talk.step = i; talk.onMe = false; talk.t = 0; $("es").textContent = who === "woman" && s.her ? s.her : s.es; $("en").textContent = s.en; const a = $<HTMLButtonElement>("answer"); a.disabled = true; $("aes").textContent = s.answer[0]; $("aen").textContent = s.answer[1]; $("panel").hidden = false;
  if (ac) { if (s.mine) void clip(`${who}-${s.mine}`).catch(() => 0); if (STEPS[i + 1]) void clip(voiceOf(STEPS[i + 1])).catch(() => 0); } W?.hero?.say(null); await speak(voiceOf(s), W?.rigo ?? null); if (talk.on && talk.step === i && !talk.onMe) a.disabled = false;
}
/** your answer: you say it, then he goes on */
async function answer() { const s = STEPS[talk.step]; if (!s.mine) { void say(0); return; } const n = talk.step + 1; $<HTMLButtonElement>("answer").disabled = true; $("es").textContent = s.answer[0]; $("en").textContent = s.answer[1]; talk.onMe = true; talk.t = 0; W?.rigo.say(null); if (await speak(`${who}-${s.mine}`, W?.hero ?? null)) void say(n); }
function begin() { if (talk.on || !W || me.go) return; if (document.pointerLockElement) document.exitPointerLock(); talk.on = true; talk.t = 0; document.body.dataset.talk = "1"; stick.dx = stick.dy = 0; sounds.start(); if (!ac) try { ac = new AudioContext(); void ac.resume(); } catch { /* (no sound here) */ } void clip(voiceOf(STEPS[0])).catch(() => 0); me.go = { x: HOME.x - 1.34, z: HOME.z + 0.02, face: Math.PI / 2, done: () => void say(0) }; }
function leave() { turn++; talk.on = false; me.go = null; delete document.body.dataset.talk; $("panel").hidden = true; src?.stop(); W?.rigo.say(null); W?.hero?.say(null); follow.yaw = me.heading; follow.snap(); }
$("talk").addEventListener("click", begin); $("leave").addEventListener("click", leave); $("again").addEventListener("click", () => void say(talk.step)); $("answer").addEventListener("click", () => void answer()); $("sound").addEventListener("click", () => { sounds.start(); sounds.mute(!sounds.muted); $("sound").setAttribute("aria-pressed", String(!sounds.muted)); $("sound").textContent = sounds.muted ? "Sound off" : "Sound on"; });
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tier]")) b.addEventListener("click", () => { if (!busy && !talk.on && b.dataset.tier !== W?.tier) void open(b.dataset.tier as Tier); }); for (const b of document.querySelectorAll<HTMLButtonElement>("[data-who]")) b.addEventListener("click", () => void change(b.dataset.who as Who));

// ---- every frame
const mix = new THREE.Vector3(), q0 = new THREE.Quaternion(), eyes = new THREE.Vector3(), his = new THREE.Vector3(HOME.x - 0.06, 1.70, HOME.z), last = { x: 0, k: 0 }; let time = 0, wasMe = false, shock = 0;
export function frame(dt: number, still = false) {
  if (!W) return; time += dt; const r = W.r, h = W.hero, aspect = W.w / W.h, tall = aspect < 0.9; if (!still) { if (talk.on) me.step(dt, 0, 0, false, true); else walk(dt); } if (h) { h.root.position.copy(me.at); h.root.userData.floor = me.at.y - me.lift; h.root.rotation.y = me.heading; h.chat = talk.on && !me.go; h.look = talk.on ? his : Math.hypot(me.at.x - HOME.x, me.at.z - HOME.z) < 3 ? his : null; h.air = me.leaping; h.move.rise = me.rise1; h.move.wall = me.beside(); h.root.rotation.y = course.now(dt, me.at.x, me.at.z, me.heading, false, me.rise1?.dir ?? null); h.update(dt, me.speed, me.turn, cam, W.h * r.getPixelRatio()); if (h.step && !me.leaping) sounds.step(me.speed > 2.6); } if (me.shock > shock + 0.05) sounds.land(me.shock); shock = me.shock;
  const H = h?.height ?? 1.75; eyes.set(me.at.x, me.at.y + H - 0.11, me.at.z); if (h) eyes.copy(h.head).setY(h.head.y + 0.055);
  const near = Math.hypot(me.at.x - HOME.x, me.at.z - HOME.z), at = talk.on && !me.go; talk.k += ((at ? 1 : 0) - talk.k) * (1 - Math.exp(-dt * (still ? 99 : 4.2))); if (at) talk.t += dt; if (talk.k > 0.985 && at) talk.k = 1; if (talk.k < 0.015 && !at) talk.k = 0;
  if (talk.k < 1) follow.update(dt, cam, me.at, H, me.heading, me.speed, aspect, ground.free, h?.phase ?? 0, ground.aside);
  if (talk.k === 1) SEE.a.value.w = 0;
  if (talk.k > 0) { mix.copy(cam.position); q0.copy(cam.quaternion); const f = cam.fov; talkShot(cam, eyes, his, talk.onMe, talk.t, aspect); if (talk.k < 1) { cam.position.lerp(mix, 1 - talk.k); cam.quaternion.slerp(q0, 1 - talk.k); cam.fov += (f - cam.fov) * (1 - talk.k); } }
  if (wasMe !== talk.onMe) wasMe = talk.onMe;
  // (the speaker fills the part of the picture that the words leave free)
  if (talk.k > 0) cam.setViewOffset(W.w, W.h, 0, W.h * (tall ? 0.14 : 0.07) * talk.k, W.w, W.h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  if ((window as unknown as { SKIP?: boolean }).SKIP) return; // (filming: time passes, nothing is drawn)
  windClouds(time); r.toneMappingExposure = 1.2 * W.stage.adapt(dt, me.at.x, me.at.z); W.folk?.update(dt, cam, me.at, [h?.root, W.rigo.root]); W.stage.update(dt, cam, me.at); W.bird.update(dt, eyes); sounds.rustle(dt, W.stage.brush.touch); sounds.update(dt, clampf(1 - (me.at.z + 68) / 62, 0.06, 1), W.bird.at.distanceTo(cam.position)); life.update(dt, cam, me.at, W.stage.people.at, W.stage.traffic.at); r.info.reset(); W.rigo.root.visible = !W.folk || Math.hypot(HOME.x - cam.position.x, HOME.z - cam.position.z) < AFAR[W.tier]; if (W.rigo.root.visible) { W.rigo.look = eyes; W.rigo.update(dt, cam, W.h * r.getPixelRatio()); } if ((near < (W.tier === "pc" ? 14 : 7) || talk.k > 0) && (W.tier === "pc" || info.n % (talk.k > 0 ? 2 : 4) === 0)) W.rigo.shadow(r); /* (phones: his own shadow every few pictures) */ if (h) castWalker(r, h); else WALKER.on.value = 0;
  if (W.film) { const d = cam.position.distanceTo(talk.onMe ? eyes : his); W.film.focus = talk.k > 0.02 ? d - 0.06 : 0; W.film.aperture = 0.0105 * talk.k; W.film.render(W.scene, cam); } else { r.setRenderTarget(null); r.render(W.scene, cam); }
  const close = near < 4.2 && !talk.on; if (close !== !!document.body.dataset.near) { if (close) document.body.dataset.near = "1"; else delete document.body.dataset.near; } $("talk").hidden = talk.on || near > 9; $("how").hidden = talk.on || moved > 14; moved += me.speed * dt; info.t += dt; info.n++; info.tris = r.info.render.triangles; info.calls = r.info.render.calls; if (info.t > 0.7 && !still) { $("fps").textContent = `${Math.round(info.n / info.t)} frames a second`; info.t = info.n = 0; }
}
let moved = 0; const info = { t: 0, n: 0, tris: 0, calls: 0 }; let before = 0; void last; const loop = (t: number) => { requestAnimationFrame(loop); const dt = Math.min(0.1, (t - before) / 1000); before = t; if (!busy && !(window as unknown as { HOLD?: boolean }).HOLD && document.visibilityState === "visible") frame(dt); }; requestAnimationFrame(loop);
Object.assign(window, { P: { frame, me, follow, keys, talk, begin, leave, answer, say, info, STEPS, sounds, change, get world() { return W; }, open } });
if (touch) $("how").textContent = "Left thumb walks (push far to run), right thumb looks around, the arrow jumps."; $("jump").hidden = !touch; press(); void open(touch || Math.min(innerWidth, innerHeight) < 520 ? "phone" : "pc");
