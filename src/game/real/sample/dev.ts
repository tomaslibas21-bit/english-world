// A bare page for building the realistic look: no controls, a handle for the tools (tools/real/*).
import * as THREE from "three";
import { heroFiles, makeHero, type Who } from "../hero";
import { WALKER } from "../materials";
import { makeRigo } from "../rigo";
import { Film, createStage } from "../stage";
import { AFAR, Folk } from "../folk";
import { groundY } from "../town/ground";
import { townsfolk } from "../town/people";
import { townGround } from "../town/solid";
import { makeLife } from "../life/life";
const q = new URLSearchParams(location.search), tier = q.get("tier") === "phone" ? "phone" : "pc";
const canvas = document.getElementById("c") as HTMLCanvasElement, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1); renderer.setSize(+(q.get("w") ?? 960), +(q.get("h") ?? 540), false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.CustomToneMapping; 
const scene = new THREE.Scene(), t0 = performance.now(), light = q.get("light");
const stage = await createStage(renderer, scene, tier, { clouds: tier === "pc" ? "/real/clouds.webp" : "/real/clouds-s.webp", light: light === "0" ? null : (z) => `/real/light-${z}${tier === "pc" ? "" : "-s"}.webp`, field: "/real/field.webp" });
const pcT = tier === "pc", rigo = await makeRigo(renderer, tier, { shape: "/real/rigo.bin", skin: pcT ? "/real/skin.webp" : "/real/skin-s.webp", relief: pcT ? "/real/skin-h.webp" : "/real/skin-h-s.webp" });
rigo.root.position.set(124.5, +(q.get("gy") ?? 0.15), -1.4); rigo.root.rotation.y = -Math.PI / 2; stage.group.add(rigo.root); rigo.root.updateMatrixWorld(true); stage.sun.shadow.needsUpdate = true;
const who = (q.get("who") ?? "man") as Who, hero = q.get("who") === "none" ? null : await makeHero(renderer, tier, who, heroFiles("/real/", who), stage.field); if (hero) { stage.group.add(hero.root); hero.root.position.set(121.9, 0.152, -1.2); hero.root.rotation.y = Math.PI / 2; }
const folk = q.get("folk") === "0" ? null : await Folk.load({ shapes: `/real/folk${pcT ? "" : "-s"}.bin`, man: "/real/man-skin.webp", woman: "/real/woman-skin.webp" }, tier, townsfolk(!pcT, townGround().resolve), stage.field, groundY); if (folk) { stage.group.add(folk.group); stage.moving.add(folk.shade); stage.people.at = folk.at; }
const life = q.get("life") === "0" ? null : makeLife({ renderer, tier, stage, at: "/real/", field: stage.field, folk: () => folk, ground: groundY }); stage.life = life; await life?.ready;
let film: Film | null = null, sized = 0;
const cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 1200);
Object.assign(window, { S: { THREE, renderer, scene, stage, cam, rigo, hero, folk, life, WALKER, ms: performance.now() - t0,
  shot(pos: number[], at: number[], fov: number, w: number, h: number, o: { film?: boolean; focus?: number; ap?: number; samples?: number; type?: string; settle?: number; fix?: Record<string, number>; hide?: string[]; hero?: [number, number, number, number, number?]; sun?: [number, number]; noOwn?: boolean; noSun?: boolean; run?: number; /** seconds of the small life that go by first */ live?: number } = {}) {
    renderer.setSize(w, h, false); cam.fov = fov; cam.aspect = w / h; cam.position.set(pos[0], pos[1], pos[2]); cam.lookAt(at[0], at[1], at[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const me = new THREE.Vector3(o.sun?.[0] ?? at[0], 0, o.sun?.[1] ?? at[2]); renderer.toneMappingExposure = +(q.get("ev") ?? 1.2) * stage.adapt(0, pos[0], pos[2]); if (folk) { for (let i = 0; i < Math.round((o.run ?? 0) * 20); i++) folk.update(1 / 20, cam, null); folk.update(0, cam, me, [hero?.root, rigo.root]); } for (let i = 0; i < Math.round((o.live ?? 0) * 20); i++) life?.update(1 / 20, cam, me); renderer.info.autoReset = false; stage.update(0, cam, me); renderer.info.reset(); void sized;
    rigo.root.traverse((x) => { if (x.name.startsWith("rigo-")) x.visible = !o.hide?.includes(x.name.slice(5)); }); rigo.fix = o.fix ?? null; if (o.settle !== 0) for (let i = 0; i < (o.settle ?? 90); i++) rigo.update(1 / 30, cam, h); rigo.shadow(renderer); rigo.root.visible = !folk || Math.hypot(124.5 - pos[0], -1.4 - pos[2]) < AFAR[tier]; if (hero) { const g = o.hero ?? [121.9, -1.2, Math.PI / 2, 0]; hero.root.position.set(g[0], 0.152, g[1]); hero.root.rotation.y = g[2]; hero.look = null; for (let i = 0, n = Math.round((g[4] ?? 1.5) * 60); i < n; i++) hero.update(1 / 60, g[3], 0, cam, h); hero.shadow(renderer); WALKER.map.value = hero.own.uniforms.ownMap.value; WALKER.m.value.copy(hero.own.uniforms.ownM.value); WALKER.on.value = 1; } if (o.noOwn) rigo.own.uniforms.ownM.value.makeTranslation(-900, 0, 0); stage.sun.castShadow = !o.noSun;
    if (o.film) { film ??= new Film(renderer, w, h, o.samples ?? 4); film.size(w, h); film.focus = o.focus ?? 0; if (o.ap) film.aperture = o.ap; film.render(scene, cam); } else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
    const i = renderer.info.render; return { url: canvas.toDataURL(o.type ?? "image/jpeg", 0.92), calls: i.calls, tris: i.triangles };
  } } });
