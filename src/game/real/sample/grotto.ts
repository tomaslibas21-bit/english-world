// A page of its own for the grotto (real-grotto.html): opens in a few seconds, with a handle for the tools (S.shot) and,
// with ?walk, the arrow keys or a finger to go about in it.
import * as THREE from "three";
import { loadGrotto, QUIET, type CaveState } from "../grotto";
import { Film } from "../stage";
import type { Hero } from "../hero";

const q = new URLSearchParams(location.search), tier = q.get("tier") === "phone" ? "phone" : "pc", canvas = document.getElementById("c") as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }); renderer.setPixelRatio(1); renderer.setSize(+(q.get("w") ?? 640), +(q.get("h") ?? 360), false); renderer.toneMapping = THREE.CustomToneMapping; renderer.info.autoReset = false;
const t0 = performance.now(), g = await loadGrotto(renderer, tier, "/real/"), cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.08, 220), hero = null as Hero | null; let film: Film | null = null;
for (const i of (q.get("cells") ?? "0").split(",")) await g.need(+i);
const EV = +(q.get("ev") ?? 1.2);
Object.assign(window, { S: { THREE, renderer, g, cam, hero, ms: performance.now() - t0,
  shot(pos: number[], at: number[], fov: number, w: number, h: number, o: { film?: boolean; time?: number; me?: number[]; state?: CaveState; ev?: number; type?: string } = {}) {
    renderer.setSize(w, h, false); cam.fov = fov; cam.aspect = w / h; cam.position.set(pos[0], pos[1], pos[2]); cam.lookAt(at[0], at[1], at[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); renderer.toneMappingExposure = o.ev ?? EV; if (o.time !== undefined) g.shared.uTime.value = o.time;
    const me = new THREE.Vector3(...((o.me ?? [pos[0], 0, pos[2]]) as [number, number, number])); g.update(0, cam, me, o.state ?? QUIET, h); renderer.info.reset(); g.before(cam, w, h, []);
    if (o.film ?? tier === "pc") { film ??= new Film(renderer, w, h, 4); film.size(w, h); film.render(g.scene, cam); } else { renderer.setRenderTarget(null); renderer.render(g.scene, cam); }
    const i = renderer.info.render; return { url: canvas.toDataURL(o.type ?? "image/jpeg", 0.92), calls: i.calls, tris: i.triangles };
  } } });
