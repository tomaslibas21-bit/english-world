// A page of its own for the grotto (real-grotto.html): opens in a few seconds, with handles for the tools and, with
// ?walk, the arrow keys (or a finger: drag to look, hold to go) to walk about in it.
//   ?tier=phone  ?cells=0,1  ?who=woman|none  ?open=1 (all gates open, all stones lit)  ?at=x,z
//   S.shot(pos, at, fov, w, h, { me: [x, z, rot, speed], state, time, film })   a picture from anywhere
//   S.walk({ from, speed })  then  S.next(dt, w, h)                             a walk down the old road, frame by frame
import * as THREE from "three";
import { ALUXES, CHAMBERS, GATES, SACBE, floorY, inside, walkable } from "../../cave/plan";
import type { CaveState } from "../grotto";
import { Show } from "../grotto/show";
import { makeHero, type Who } from "../hero";
import { readyWalker } from "../materials";
import type { Field } from "../person";
import { Film } from "../stage";

const q = new URLSearchParams(location.search), tier = q.get("tier") === "phone" ? "phone" : "pc", pc = tier === "pc", canvas = document.getElementById("c") as HTMLCanvasElement, live = q.has("walk");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !live, powerPreference: "high-performance" }); renderer.setPixelRatio(live ? Math.min(2, devicePixelRatio) : 1); renderer.setSize(live ? innerWidth : +(q.get("w") ?? 640), live ? innerHeight : +(q.get("h") ?? 360), false); renderer.toneMapping = THREE.CustomToneMapping; renderer.info.autoReset = false; readyWalker(renderer);
const t0 = performance.now(), who = (q.get("who") ?? "man") as Who | "none", stand = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); stand.needsUpdate = true; const field: Field = { map: stand, at: new THREE.Vector4(0, 0, 1, 1) };
const hero = await makeHero(renderer, tier, who === "none" ? "man" : who, { shape: `/real/hero-${who === "none" ? "man" : who}.bin`, skin: `/real/hero-${who === "none" ? "man" : who}-skin.webp`, relief: `/real/hero-${who === "none" ? "man" : who}-skin-h.webp` }, field);
const show = new Show(renderer, tier, "/real/", hero, field), start = (q.get("at") ?? "0,2.2").split(",").map(Number); await show.prepare(start[0], start[1]); const g = show.grotto!; for (const i of (q.get("cells") ?? "").split(",").filter(Boolean)) await g.need(+i); g.scene.add(hero.root);
let film: Film | null = null; const me = new THREE.Object3D(), size = new THREE.Vector2(), npcs = ALUXES.map((a) => { const root = new THREE.Object3D(); root.position.set(a.x, 0, a.z); root.rotation.y = a.rot; return { id: a.npc, ch: { root, talking: 0, mouthOpen: 0 } }; });
const OPEN: CaveState = { gates: Object.fromEntries(GATES.map((x) => [x.id, 1])), stones: Object.fromEntries(CHAMBERS.flatMap((c) => c.stones.map((s) => [s.id, true]))), calling: null, heart: 1 }, SHUT: CaveState = { gates: {}, stones: {}, calling: null, heart: 0 }, state: CaveState = q.get("open") ? OPEN : SHUT, rig = { yaw: Math.PI, pitch: 0, mode: "follow" };
me.position.set(start[0], 0, start[1]); me.rotation.y = Math.PI;
const line = (() => { const p = new THREE.CatmullRomCurve3(SACBE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"); return { p, L: p.getLength() }; })(); let gone = 0, pace = 1.4, fresh = true;
const shot = (w: number, h: number) => { renderer.setSize(w, h, false); size.set(w, h); if (pc) film ??= new Film(renderer, w, h, 4); renderer.info.reset(); }, out = (type = "image/jpeg") => { const i = renderer.info.render; return { url: canvas.toDataURL(type, 0.92), calls: i.calls, tris: i.triangles }; };
Object.assign(window, { S: { THREE, renderer, show, g, hero, npcs, OPEN, SHUT, ms: performance.now() - t0,
  shot(pos: number[], at: number[], fov: number, w: number, h: number, o: { film?: boolean; time?: number; me?: number[]; state?: Partial<CaveState>; type?: string; focus?: number } = {}) {
    shot(w, h); const cam = show.cam; if (cam.view) cam.clearViewOffset(); cam.fov = fov; cam.aspect = w / h; cam.position.set(pos[0], pos[1], pos[2]); cam.lookAt(at[0], at[1], at[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); if (o.time !== undefined) g.shared.uTime.value = o.time; const m = o.me; hero.root.visible = !!m; hero.root.position.set(m ? m[0] : pos[0], m ? floorY(m[0], m[1]) : -9, m ? m[1] : pos[2]); hero.ground = floorY; if (m) { hero.root.rotation.y = m[2] ?? 0; hero.air = null; for (let i = 0; i < 70; i++) hero.update(1 / 60, m[3] ?? 0, 0, cam, h); }
    if (!m) hero.root.position.y = floorY(pos[0], pos[2]) - 30; show.stand(npcs, cam.position); show.render({ ...state, ...(o.state ?? {}) }, (o.film ?? pc) ? film : null, null, size, 0, null, o.focus ?? 0, o.focus ? 0.009 : 0); return out(o.type);
  },
  walk(o: { from?: number; speed?: number } = {}) { gone = o.from ?? 0; pace = o.speed ?? 1.4; fresh = true; hero.root.visible = true; },
  next(dt: number, w: number, h: number, type?: string) { shot(w, h); gone = Math.min(line.L - 0.1, gone + dt * pace); const u = gone / line.L, p = line.p.getPointAt(u), d = line.p.getTangentAt(u), a = line.p.getTangentAt(Math.min(1, u + 3 / line.L)); me.position.set(p.x, floorY(p.x, p.z), p.z); me.rotation.y = Math.atan2(d.x, d.z); rig.yaw = Math.atan2(a.x, a.z); rig.pitch = 0; me.visible = true; show.draw(null, me, rig, null, npcs, null, null, pc ? film : null, null, size, dt, fresh, 0, state); fresh = false; return { ...out(type), at: [p.x, p.z], metres: gone, of: line.L }; },
} } );
if (live) {
  const keys = new Set<string>(); let last = performance.now(), hold = false, px = 0, py = 0; window.addEventListener("keydown", (e) => keys.add(e.key.toLowerCase())); window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase())); addEventListener("resize", () => renderer.setSize(innerWidth, innerHeight, false)); canvas.addEventListener("pointerdown", (e) => { hold = true; px = e.clientX; py = e.clientY; }); window.addEventListener("pointerup", () => (hold = false)); window.addEventListener("pointermove", (e) => { if (!hold) return; rig.yaw -= (e.clientX - px) * 0.005; rig.pitch += (e.clientY - py) * 0.004; px = e.clientX; py = e.clientY; }); if (pc) film = new Film(renderer, 2, 2, 4);
  const loop = (now: number) => { requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now; const f = (keys.has("arrowup") || keys.has("w") ? 1 : 0) - (keys.has("arrowdown") || keys.has("s") ? 1 : 0) || (hold && e0(now) ? 1 : 0), t = (keys.has("arrowleft") || keys.has("a") ? 1 : 0) - (keys.has("arrowright") || keys.has("d") ? 1 : 0); rig.yaw += t * dt * 1.7; if (f) { const v = (keys.has("shift") ? 4 : 1.7) * dt * f, x = me.position.x + Math.sin(rig.yaw) * v, z = me.position.z + Math.cos(rig.yaw) * v; if (walkable(x, z)) me.position.set(x, 0, z); else if (walkable(x, me.position.z)) me.position.x = x; else if (walkable(me.position.x, z)) me.position.z = z; me.rotation.y = rig.yaw + (f < 0 ? Math.PI : 0); } me.position.y = floorY(me.position.x, me.position.z); renderer.getDrawingBufferSize(size); renderer.info.reset(); show.draw(null, me, rig, null, npcs, null, null, film, null, size, dt, false, 0, state); }, e0 = (now: number) => pointerHeld(now); let since = 0; canvas.addEventListener("pointerdown", () => (since = performance.now())); const pointerHeld = (now: number) => matchMedia("(pointer: coarse)").matches && now - since > 220; requestAnimationFrame(loop);
}
void inside;
