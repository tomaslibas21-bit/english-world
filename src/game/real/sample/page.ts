// The sample as a page to open on a computer or a phone: walk down the taxi street, talk to Don Rigo.
// Built on its own (tools/real/sample.config.ts); the game never loads it.
import * as THREE from "three";
import { speechFrom, type Speech } from "../person";
import { makeRigo, type Rigo } from "../rigo";
import { Film, TAXIS, createStage, type Stage } from "../stage";
import type { Tier } from "../materials";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T, touch = matchMedia("(pointer: coarse)").matches;
const HOME = new THREE.Vector3(124.5, 0.142, -1.4), clampf = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
interface Step { id: string; es: string; en: string; answer: [string, string] }
const STEPS: Step[] = [
  { id: "hi", es: "¡Buenas! ¿A dónde lo llevo?", en: "Hi! Where can I take you?", answer: ["Al centro, por favor.", "To the center, please."] },
  { id: "fare", es: "¿Al centro? Son cien pesos. ¿Le parece bien?", en: "To the center? That's 100 pesos. Is that okay?", answer: ["Sí, está bien.", "Yes, that's fine."] },
  { id: "from", es: "Perfecto. ¿Y de dónde es usted?", en: "Perfect. So where are you from?", answer: ["Soy de Lituania.", "I'm from Lithuania."] },
  { id: "first", es: "¡Uy, de muy lejos! ¿Es su primera vez aquí?", en: "Wow, that's a long way! Is it your first time here?", answer: ["Sí, es mi primera vez.", "Yes, it's my first time."] },
  { id: "welcome", es: "¡Bienvenido! Le va a encantar. ¡Vámonos!", en: "Welcome! You're going to love it. Let's go!", answer: ["Hablar otra vez", "Talk again"] },
];

// ---- one world at a time: the chosen quality's street, taxis and Don Rigo
interface World { tier: Tier; canvas: HTMLCanvasElement; r: THREE.WebGLRenderer; scene: THREE.Scene; stage: Stage; rigo: Rigo; film: Film | null; w: number; h: number }
let W: World | null = null, busy = false; const cam = new THREE.PerspectiveCamera(60, 1, 0.08, 1200);
const bar = (k: number, t: string) => { $("fill").style.width = `${Math.round(k * 100)}%`; $("what").textContent = t; };
async function open(tier: Tier) {
  if (busy) return; busy = true; $("load").hidden = false; document.body.dataset.q = tier; for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tier]")) b.setAttribute("aria-pressed", String(b.dataset.tier === tier));
  if (W) { W.rigo.dispose(); W.stage.dispose(); W.r.dispose(); W.r.forceContextLoss(); W.canvas.remove(); W = null; }
  try {
    bar(0.08, "Loading the street"); const pc = tier === "pc", canvas = document.createElement("canvas"); $("view").append(canvas);
    const r = new THREE.WebGLRenderer({ canvas, antialias: !pc, powerPreference: "high-performance" }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.2; r.info.autoReset = false;
    await Promise.race([Promise.all([document.fonts.load("800 60px Nunito"), document.fonts.load("900 60px Nunito")]).catch(() => 0), new Promise((ok) => setTimeout(ok, 2500))]);
    const scene = new THREE.Scene(), sfx = pc ? "" : "-s", stage = await createStage(r, scene, tier, { clouds: `./real/clouds${sfx}.webp`, light: `./real/light${sfx}.webp` }); bar(0.62, "Waking up Don Rigo"); await new Promise((ok) => setTimeout(ok, 30));
    const rigo = await makeRigo(r, tier, { shape: import.meta.env.DEV ? "./real/rigo.bin" : "./real/rigo.json", skin: `./real/skin${sfx}.webp`, relief: `./real/skin-h${sfx}.webp` }); rigo.root.position.copy(HOME); rigo.root.rotation.y = -Math.PI / 2; stage.group.add(rigo.root); rigo.root.updateMatrixWorld(true); stage.sun.shadow.needsUpdate = true;
    W = { tier, canvas, r, scene, stage, rigo, film: null, w: 0, h: 0 }; hands(canvas); size(); bar(0.9, "Turning on the light"); await new Promise((ok) => setTimeout(ok, 30)); frame(1 / 60, true); frame(1 / 60, true); bar(1, "Ready"); $("load").hidden = true; document.body.dataset.ready = "1";
  } catch (e) { $("what").textContent = "This device couldn't start the 3D street. Reload the page, or try the phone quality."; console.error(e); }
  busy = false;
}
function size() {
  if (!W) return; const b = $("view").getBoundingClientRect(), w = Math.max(2, Math.round(b.width)), h = Math.max(2, Math.round(b.height)), pc = W.tier === "pc", dpr = pc ? Math.min(devicePixelRatio, 1.5) : Math.min(devicePixelRatio, 1.75);
  W.w = w; W.h = h; W.r.setPixelRatio(dpr); W.r.setSize(w, h); if (pc) { const x = Math.round(w * dpr), y = Math.round(h * dpr); if (!W.film) W.film = new Film(W.r, x, y, 4); W.film.size(x, y); }
}
window.addEventListener("resize", size);

// ---- walking and looking
const me = { x: 111.2, z: -1.75, y: 1.77, yaw: -Math.PI / 2 - 0.05, pitch: 0.03 }, keys = new Set<string>(), stick = { id: -1, x: 0, y: 0, dx: 0, dy: 0 }, drag = { id: -1, x: 0, y: 0 };
window.addEventListener("keydown", (e) => { if (/^(Arrow|Key[WASD]$)/.test(e.code)) { keys.add(e.code); if (e.code.startsWith("Arrow")) e.preventDefault(); } }); window.addEventListener("keyup", (e) => keys.delete(e.code)); window.addEventListener("blur", () => keys.clear());
function hands(c: HTMLCanvasElement) {
  c.addEventListener("pointerdown", (e) => { c.setPointerCapture(e.pointerId); if (e.pointerType === "touch" && e.clientX < innerWidth * 0.42 && stick.id < 0 && !talk.on) { Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); const s = $("stick"); s.hidden = false; s.style.left = `${e.clientX}px`; s.style.top = `${e.clientY}px`; } else if (drag.id < 0) Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY }); });
  c.addEventListener("pointermove", (e) => { if (e.pointerId === stick.id) { let x = (e.clientX - stick.x) / 52, y = (e.clientY - stick.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.dx = x; stick.dy = y; $("knob").style.transform = `translate(${x * 34}px, ${y * 34}px)`; } else if (e.pointerId === drag.id) { const k = 0.0042; me.yaw += (e.clientX - drag.x) * k; me.pitch = clampf(me.pitch + (e.clientY - drag.y) * k, -0.7, 0.7); drag.x = e.clientX; drag.y = e.clientY; } });
  const up = (e: PointerEvent) => { if (e.pointerId === stick.id) { stick.id = -1; stick.dx = stick.dy = 0; $("stick").hidden = true; $("knob").style.transform = ""; } if (e.pointerId === drag.id) drag.id = -1; }; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
}
function walk(dt: number) {
  const f = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - stick.dy, s = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) + stick.dx, l = Math.max(1, Math.hypot(f, s)), v = (3.1 * dt) / l, S = Math.sin(me.yaw), C = Math.cos(me.yaw); let x = me.x + (-S * f + C * s) * v, z = me.z + (-C * f - S * s) * v;
  // (round the taxis, Don Rigo, the columns; not into the houses)
  for (const [tx, tz] of TAXIS) { const ax = 2.75, az = 1.35, dx = x - tx, dz = z - tz; if (Math.abs(dx) < ax && Math.abs(dz) < az) { if (ax - Math.abs(dx) < az - Math.abs(dz)) x = tx + Math.sign(dx) * ax; else z = tz + Math.sign(dz) * az; } }
  for (const [cx, cz, cr] of [[HOME.x, HOME.z, 0.95], [126.2, -3.2, 0.8], [126.2, -0.1, 0.8], [115.6, 0.35, 0.4]]) { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d < cr && d > 0) { x = cx + (dx / d) * cr; z = cz + (dz / d) * cr; } }
  me.x = clampf(x, 98, 131); me.z = clampf(z, -12.4, 3.4); const g = me.z > -3.05 ? 0.152 : 0.02; me.y += (g + 1.62 - me.y) * (1 - Math.exp(-dt * 9));
}

// ---- the talk
const talk = { on: false, k: 0, step: 0, t: 0 }; let ac: AudioContext | null = null, src: AudioBufferSourceNode | null = null; const clips = new Map<string, Promise<{ b: AudioBuffer; s: Speech }>>();
const clip = (id: string) => { let p = clips.get(id); if (!p) { p = fetch(`./voice/${id}.mp3`).then((r) => r.arrayBuffer()).then((b) => ac!.decodeAudioData(b)).then((b) => ({ b, s: speechFrom(b.getChannelData(0), b.sampleRate) })); clips.set(id, p); } return p; };
async function say(i: number) {
  const s = STEPS[i]; talk.step = i; $("es").textContent = s.es; $("en").textContent = s.en; const a = $<HTMLButtonElement>("answer"); a.disabled = true; $("aes").textContent = s.answer[0]; $("aen").textContent = s.answer[1]; const done = () => { a.disabled = false; };
  try { ac ??= new AudioContext(); await ac.resume(); const c = await clip(s.id); if (!talk.on || !W) return; src?.stop(); src = ac.createBufferSource(); src.buffer = c.b; src.connect(ac.destination); const t0 = ac.currentTime + 0.05, ctx = ac; src.start(t0); W.rigo.say(c.s, () => ctx.currentTime - t0); src.onended = done; setTimeout(done, c.b.duration * 1000 + 400); if (STEPS[i + 1]) void clip(STEPS[i + 1].id); } catch (e) { console.warn(e); done(); }
}
function begin() { if (talk.on) return; talk.on = true; document.body.dataset.talk = "1"; $("panel").hidden = false; stick.dx = stick.dy = 0; void say(0); }
function leave() { talk.on = false; delete document.body.dataset.talk; $("panel").hidden = true; src?.stop(); W?.rigo.say(null); me.x = 121.6; me.z = -0.9; me.yaw = Math.atan2(-(HOME.x - me.x), -(HOME.z - me.z)); me.pitch = 0; }
$("talk").addEventListener("click", begin); $("leave").addEventListener("click", leave); $("again").addEventListener("click", () => void say(talk.step)); $("answer").addEventListener("click", () => void say((talk.step + 1) % STEPS.length)); for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tier]")) b.addEventListener("click", () => { if (!busy && b.dataset.tier !== W?.tier) void open(b.dataset.tier as Tier); });

// ---- every frame
const a = new THREE.Vector3(), b = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0); let time = 0;
export function frame(dt: number, still = false) {
  if (!W) return; time += dt; if (!still && !talk.on) walk(dt); talk.k += ((talk.on ? 1 : 0) - talk.k) * (1 - Math.exp(-dt * (still ? 99 : 3.2))); if (Math.abs(talk.k - (talk.on ? 1 : 0)) < 0.002) talk.k = talk.on ? 1 : 0;
  const tall = W.h > W.w, k = talk.k, aspect = W.w / W.h, view = tall ? 74 : 56; a.set(me.x, me.y, me.z); q0.setFromEuler(new THREE.Euler(me.pitch, me.yaw, 0, "YXZ"));
  // (he fills the part of the picture that the words leave free)
  b.set(122.86 + Math.sin(time * 0.31) * 0.012, 1.68 + Math.sin(time * 0.43) * 0.008, -0.93); m.lookAt(b, new THREE.Vector3(124.5, 1.555, -1.38), UP); q1.setFromRotationMatrix(m); cam.position.lerpVectors(a, b, k); cam.quaternion.slerpQuaternions(q0, q1, k); cam.fov = view + ((tall ? 47 : 33) - view) * k; cam.aspect = aspect;
  if (k > 0) cam.setViewOffset(W.w, W.h, tall ? 0 : W.w * 0.0 * k, W.h * (tall ? 0.13 : 0.05) * k, W.w, W.h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  W.stage.update(dt); const near = Math.hypot(me.x - HOME.x, me.z - HOME.z), r = W.r; r.info.reset(); W.rigo.update(dt, cam, W.h * r.getPixelRatio()); if (near < 14 || k > 0) W.rigo.shadow(r);
  if (W.film) { const d = cam.position.distanceTo(a.set(HOME.x, 1.62, HOME.z)); W.film.focus = k > 0.02 ? d - 0.08 : 0; W.film.aperture = 0.0115 * k; W.film.render(W.scene, cam); } else { r.setRenderTarget(null); r.render(W.scene, cam); }
  $("talk").hidden = talk.on; info.t += dt; info.n++; info.tris = r.info.render.triangles; info.calls = r.info.render.calls; if (info.t > 0.7 && !still) { $("fps").textContent = `${Math.round(info.n / info.t)} frames a second`; info.t = info.n = 0; }
}
const info = { t: 0, n: 0, tris: 0, calls: 0 }; let last = 0; const loop = (t: number) => { requestAnimationFrame(loop); const dt = Math.min(0.1, (t - last) / 1000); last = t; if (!busy && !(window as unknown as { HOLD?: boolean }).HOLD && document.visibilityState === "visible") frame(dt); }; requestAnimationFrame(loop);
Object.assign(window, { P: { frame, me, talk, begin, leave, say, info, STEPS, get world() { return W; }, open } });
if (touch) $("how").textContent = "Left thumb walks, right thumb looks around."; void open(touch || Math.min(innerWidth, innerHeight) < 520 ? "phone" : "pc");
