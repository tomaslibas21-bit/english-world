// A page for the small games (games/): their room with their scene, played by hand from here instead of by the game, so that
// one sees a moment within seconds. (For building only: the game never loads it.)
//   REAL_PORT=5211 node tools/real/games.mjs OUT_DIR barista '{"name":"milk","do":[["pick","drink","latte"],["wait",2],["pick","milk","oat"]],"t":1.2}'
// In the page, window.S: S.act("pick", "drink", "latte"), S.run(seconds), S.shot({ w, h, cam, look, fov }). ?game=barista&tier=phone&who=woman
import * as THREE from "three";
import { installFilm } from "../light";
import { CLOUDS, readyWalker } from "../materials";
import { heroFiles, makeHero, type Who } from "../hero";
import { Inside, type Actor } from "../rooms/inside";
import { FIELD_AT, Film } from "../stage";
import { GAMES } from "../games";
import type { Play, PlayId } from "../games/types";
import { arcadeDriver } from "./games-arcade";
import { baristaDriver } from "./games-barista";
import { billiardsDriver } from "./games-billiards";
import { karaokeDriver } from "./games-karaoke";
import { gymDriver } from "./games-gym";
import { readingDriver } from "./games-reading";

const q = new URLSearchParams(location.search), id = (q.get("game") ?? "barista") as PlayId, tier = q.get("tier") === "phone" ? "phone" : "pc", pc = tier === "pc", who = (q.get("who") ?? "man") as Who, t0 = performance.now();
const canvas = document.getElementById("c") as HTMLCanvasElement, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.CustomToneMapping; renderer.info.autoReset = false; installFilm(); readyWalker(renderer); CLOUDS.k.value = 0;
const light = await new THREE.TextureLoader().loadAsync("/real/field.webp"), field = { map: light, at: FIELD_AT }, time = { value: 0 }, hero = await makeHero(renderer, tier, who, heroFiles("/real/", who), field), rooms = new Inside(renderer, tier, "/real/", hero, field, time), film = pc ? new Film(renderer, 1280, 720, 4) : null, size = new THREE.Vector2(1280, 720), guide = new THREE.Group();
/** ?as=2: a small picture framed as one of twice its size (the game's panels are so many pixels high, whatever the screen) */ const AS = +(q.get("as") ?? 1);
/** What stands in for the game: `act` does what a player does, `step` lets time pass, `play` is what the drawing gets. */
export interface Driver { act(name: string, ...a: string[]): void; step(dt: number): void; play(): Play; camera(w: number, h: number): THREE.PerspectiveCamera; actors: Actor[] }
await rooms.prepare(GAMES[id].room, true); rooms.call(id); const D: Driver = ({ barista: baristaDriver, billiards: billiardsDriver, karaoke: karaokeDriver, arcade: arcadeDriver, gym: gymDriver, reading: readingDriver } as Record<string, (rooms: Inside, hero: { height: number }) => Driver>)[id](rooms, hero); void guide;
const scene = () => (rooms as unknown as { scene: { s: unknown } | null }).scene?.s; for (let i = 0; i < 600 && !scene(); i++) await new Promise((ok) => setTimeout(ok, 100));
let eye: { cam: number[]; look: number[]; fov?: number } | null = null; const mine = new THREE.PerspectiveCamera(45, 1, 0.06, 90); mine.userData.fixed = true; // (a scene with cameras of its own leaves this one alone)
function draw(dt: number, show = true) { renderer.info.reset(); time.value += dt; let c = D.camera(size.x * AS, size.y * AS); if (eye) { mine.position.set(...(eye.cam as [number, number, number])); mine.lookAt(...(eye.look as [number, number, number])); mine.fov = eye.fov ?? 40; mine.aspect = size.x / size.y; mine.updateProjectionMatrix(); mine.updateMatrixWorld(true); c = mine; } const real = renderer.render.bind(renderer); if (!show) renderer.render = () => {}; try { return rooms.play(D.play(), c, D.actors, show ? film : null, null, size, dt, false); } finally { renderer.render = real; } }
async function run(sec: number, by = 1 / 30) { for (let t = 0; t < sec - 1e-6; t += by) { D.step(by); draw(by, false); await null; } } // (what waits for something in the game goes on in between)
async function shot(s: { w?: number; h?: number; cam?: number[]; look?: number[]; fov?: number; t?: number; do?: (string | number)[][] } = {}) { for (const [n, ...a] of s.do ?? []) if (n === "wait") await run(+a[0]); else if (n === "load") await new Promise((ok) => setTimeout(ok, 1000 * +a[0])); else { D.act(n as string, ...(a as string[])); await run(0.05); } await run(s.t ?? 0); size.set(s.w ?? size.x, s.h ?? size.y); renderer.setSize(size.x, size.y, false); eye = s.cam ? { cam: s.cam, look: s.look!, fov: s.fov } : null; const t = performance.now(); D.step(1 / 30); draw(1 / 30); const i = renderer.info.render; return { url: canvas.toDataURL("image/jpeg", 0.93), tris: i.triangles, calls: i.calls, ms: Math.round(performance.now() - t) }; }
/** One picture of a film, `dt` seconds after the last (tools: a list of acts, a camera or null for the game's). */
function filmed(acts: string[][], c: typeof eye, dt: number, w: number, h: number) { for (const [n, ...q2] of acts) D.act(n, ...q2); if (size.x !== w || size.y !== h) { size.set(w, h); renderer.setSize(w, h, false); } eye = c; D.step(dt); draw(dt); return canvas.toDataURL("image/jpeg", 0.92); }
Object.assign(window, { S: { rooms, hero, D, run, film: filmed, shot, scene, renderer, act: D.act.bind(D), ms: Math.round(performance.now() - t0) } });
if (q.has("live")) { const r = () => { requestAnimationFrame(r); size.set(innerWidth, innerHeight); renderer.setSize(innerWidth, innerHeight, false); D.step(1 / 60); draw(1 / 60); }; r(); }
