// The surf lesson's sea on a page of its own: opens in a few seconds, without the game. (For building only: the game
// never loads it.) From the shell: tools/real/surf.mjs.
//   S.set({ d, h, cap, ... })            one wave d metres out, h high, broken as far as cap; the rider's place x
//   S.shot({ cam, look, fov, w, h, t })  a picture; t: seconds that pass first
//   S.row({ ..., n, every, cols })       pictures over time in one sheet
import * as THREE from "three";
import { SUN, SUN_COLOR, installFilm, makeSky } from "../light";
import { CLOUDS } from "../materials";
import { Film } from "../stage";
import { makeSpray } from "../surf/spray";
import { makeSurfWater, type Swell } from "../surf/water";

const q = new URLSearchParams(location.search), tier = q.get("tier") === "phone" ? "phone" : "pc", pc = tier === "pc", sfx = pc ? "" : "-s";
const canvas = document.getElementById("c") as HTMLCanvasElement, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.toneMapping = THREE.CustomToneMapping; renderer.info.autoReset = false; installFilm(); CLOUDS.k.value = 0;
const load = (u: string) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(u, (t) => { t.colorSpace = THREE.NoColorSpace; ok(t); }, undefined, no)), clouds = await load(`/real/clouds${sfx}.webp`); clouds.wrapS = THREE.RepeatWrapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.08, 1200); scene.add(makeSky(clouds)); scene.fog = new THREE.FogExp2(new THREE.Color(0.56, 0.66, 0.74), 0.0031);
const sun = new THREE.DirectionalLight(new THREE.Color(...SUN_COLOR), 1); sun.position.copy(SUN).multiplyScalar(50); scene.add(sun, new THREE.HemisphereLight(new THREE.Color(0.8, 0.95, 1.2), new THREE.Color(0.5, 0.42, 0.3), 1));
{ const sandAt = (z: number) => (z > -68.5 ? 0.03 : z > -70.6 ? (z + 68.5) * 0.024 : z > -72.4 ? -0.05 + (z + 70.6) * 0.072 : z > -75 ? -0.18 + (z + 72.4) * 0.0923 : z > -80 ? -0.42 + (z + 75) * 0.106 : Math.max(-9, -0.95 + (z + 80) * 0.05)), g = new THREE.PlaneGeometry(500, 80, 1, 160).rotateX(-Math.PI / 2).translate(-60, 0, -58), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, sandAt(p.getZ(i))); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color(0.62, 0.5, 0.36), roughness: 1 }))); }
{ const m = new THREE.MeshStandardMaterial({ color: "#2f4a22", roughness: 1 }), b = new THREE.MeshStandardMaterial({ color: "#d9b38c", roughness: 1 }); for (let i = 0; i < 60; i++) { const s = new THREE.Mesh(i % 5 ? new THREE.SphereGeometry(2 + (i % 4), 9, 7) : new THREE.BoxGeometry(9, 8, 8), i % 5 ? m : b); s.position.set(-200 + i * 6.3, i % 5 ? 3 + (i % 3) : 4, -46 + (i % 7)); scene.add(s); } }
const cube = new THREE.WebGLCubeRenderTarget(pc ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); renderer.toneMapping = THREE.NoToneMapping; { const c = new THREE.CubeCamera(0.3, 600, cube); c.position.set(-60, 1.2, -78); scene.add(c); c.update(renderer, scene); scene.remove(c); } renderer.toneMapping = THREE.CustomToneMapping;
const water = makeSurfWater(renderer, tier, { value: cube.texture }, scene.fog as THREE.FogExp2); const spray = makeSpray(tier, water); scene.add(water.mesh, spray.group); const film = pc ? new Film(renderer, 2, 2, 4) : null;
const wave: Swell = { z: -84, h: 1.5, curl: -61.7, cap: 2, bend: 1 }; water.swells = [wave]; water.hero = wave; const me = { x: -60, z: -83 }; let ride = true, W = 0, H = 0;
interface Set { d?: number; h?: number; cap?: number; x?: number; curl?: number; ride?: boolean; more?: Partial<Swell>[] }
function set(s: Set) { if (s.x !== undefined) me.x = s.x; if (s.d !== undefined) { wave.z = -72.2 - s.d; me.z = wave.z + 0.95; } if (s.h !== undefined) wave.h = s.h; if (s.cap !== undefined) wave.cap = s.cap; wave.curl = me.x + (s.curl ?? -1.7); if (s.ride !== undefined) ride = s.ride; if (s.more) water.swells = [wave, ...s.more.map((m) => ({ z: -100, h: 0.6, curl: -62, cap: -1, bend: 0, ...m }))]; }
function tick(dt: number) { water.rider = me.x; water.stream.set(ride ? -3.6 : 0, ride ? -4.2 : 0); water.update(dt, me); }
interface Shot { cam?: number[]; look?: number[]; fov?: number; w?: number; h?: number; t?: number; n?: number; every?: number; cols?: number; ev?: number; set?: Set; from?: number[]; raw?: boolean }
function render(s: Shot, w: number, h: number) { if (w !== W || h !== H) { renderer.setSize(W = w, H = h, false); film?.size(w, h); } cam.aspect = w / h; cam.fov = s.fov ?? 50; const c = s.cam ?? [5.6, 1.15, 2.2], l = s.look ?? [-0.8, 0.75, 0]; /* (from the rider) */ cam.position.set(me.x + c[0], c[1], me.z + c[2]); cam.lookAt(me.x + l[0], l[1], me.z + l[2]); cam.updateProjectionMatrix(); renderer.toneMappingExposure = 1.2 * (s.ev ?? 1); spray.update(0, cam, h, 1); renderer.info.reset(); const t0 = performance.now(); if (film) film.render(scene, cam, null); else { renderer.setRenderTarget(null); renderer.render(scene, cam); } renderer.getContext().finish(); return performance.now() - t0; }
const run = (t: number) => { for (let i = 0, n = Math.round(t * 60); i < n; i++) tick(1 / 60); };
const S = { water, scene, cam, renderer, set, run, THREE,
  shot(s: Shot = {}) { if (s.set) set(s.set); run(s.t ?? 0.02); const ms = render(s, s.w ?? 960, s.h ?? 540); return { url: canvas.toDataURL("image/jpeg", 0.92), ms: Math.round(ms), tris: renderer.info.render.triangles }; },
  row(s: Shot = {}) { if (s.set) set(s.set); const n = s.n ?? 6, w = s.w ?? 640, h = s.h ?? 360, cols = s.cols ?? 3, c = document.createElement("canvas"); c.width = w * cols; c.height = h * Math.ceil(n / cols); const x = c.getContext("2d")!; run(s.t ?? 0); for (let i = 0; i < n; i++) { if (i) run(s.every ?? 0.12); render(s, w, h); x.drawImage(canvas, (i % cols) * w, Math.floor(i / cols) * h); } return { url: c.toDataURL("image/jpeg", 0.92), ms: 0, tris: renderer.info.render.triangles }; } };
run(3); (window as unknown as { S: typeof S }).S = S;
