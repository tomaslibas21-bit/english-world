// A page for one room at a time: its shapes with or without their light, from any place, with the learner, the guests and the
// camera that follows. (For building only: the game never loads it.)
//
// From the shell, with the look's own server running:  node tools/real/room.mjs OUT_DIR sunny-cup '{"name":"door","cam":[0,1.7,5],"look":[0,1.5,-3]}' …
// In the page, window.S:
//   S.shot({ cam: [x, y, z], look: [x, y, z], fov, w, h, film, ev, t })        → { url, tris, calls, ms }
//   S.shot({ at: [x, z], rot, yaw, pitch, … })  the learner stands there, seen by the walking camera (yaw: which way it looks)
//   S.shot({ top: true })                       from above, without the ceiling
//   await S.hero("woman")                       who the learner is
//   S.shapes()                                  what tools/real/room_bake.py needs, as base64
// Address: ?room=sunny-cup&tier=phone&raw=1 (raw: without baked light, a plain even one)
import * as THREE from "three";
import { Folk, type Spot } from "../folk";
import { makeHero, type Hero, type Who } from "../hero";
import { installFilm } from "../light";
import { MOVES, SEE, WALKER, CLOUDS, readyWalker } from "../materials";
import { contactMaterial, contactShape } from "../person";
import { Follow, castWalker } from "../play";
import { ROOMS } from "../rooms";
import { guestsOf, standIn } from "../rooms/guests";
import { createRoom, sunIn, ROOM_LIGHT } from "../rooms/room";
import { letters } from "../rooms/letters";
import { Film } from "../stage";

const q = new URLSearchParams(location.search), id = q.get("room") ?? "sunny-cup", tier = q.get("tier") === "phone" ? "phone" : "pc", pc = tier === "pc", sfx = pc ? "" : "-s", raw = q.has("raw"), t0 = performance.now();
const canvas = document.getElementById("c") as HTMLCanvasElement, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.CustomToneMapping; renderer.info.autoReset = false; installFilm(); readyWalker(renderer); CLOUDS.k.value = 0; await letters("/real/");
const spec = await ROOMS[id](), time = { value: 0 }, base = `/real/rooms/${id}`, have = async (u: string) => { const r = await fetch(u, { method: "HEAD" }).catch(() => null); return !!r?.ok && !(r.headers.get("content-type") ?? "").includes("html"); }, v = "?" + Date.now(), lit = !raw && (await have(`${base}${sfx}.webp`)), fld = !raw && (await have(`${base}-f.webp`));
const room = await createRoom(renderer, tier, spec, { light: lit ? `${base}${sfx}.webp${v}` : null, field: fld ? `${base}-f.webp${v}` : null, view: (s) => `${base}-${s}.webp${v}` }, time), scene = room.scene; room.enter();
const even = new THREE.HemisphereLight(new THREE.Color(1, 0.96, 0.9), new THREE.Color(0.75, 0.6, 0.48), lit ? 0 : 1.6); if (!lit) scene.add(even);
const cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.06, 80), follow = new Follow(), film = new Film(renderer, 1280, 720, 4), under = new THREE.InstancedMesh(contactShape(), contactMaterial(), 16), ma = new THREE.Matrix4(), vb = new THREE.Vector3(); under.frustumCulled = false; under.renderOrder = 1; under.count = 0; scene.add(under);
let hero: Hero | null = null, folk: Folk | null = null; const at = new THREE.Vector3(room.plan.spawn.x, 0, room.plan.spawn.z); let rot = room.plan.spawn.rot;
interface Shot { cam?: number[]; look?: number[]; fov?: number; w?: number; h?: number; at?: number[]; rot?: number; yaw?: number; pitch?: number; dist?: number; top?: boolean; film?: boolean; ev?: number; t?: number; v?: number; focus?: number; hero?: boolean }
async function setHero(who: Who) { hero?.dispose(); if (hero) scene.remove(hero.root); hero = await makeHero(renderer, tier, who, { shape: `/real/${who}.bin`, skin: `/real/${who}-skin.webp`, relief: `/real/${who}-skin-h.webp` }, room.field ?? undefined); scene.add(hero.root); return who; }
async function guests() { const S = [...(spec.people ?? guestsOf(id, room.plan)), ...room.plan.npcs.map((n) => { const q = standIn(n.npc); return { who: q.who, x: n.x, z: n.z, rot: n.rot, move: q.move ?? (n.sit ? "sit" : "wait"), wear: q.wear, print: q.print, t: 2, ...(n.sit ? { seat: (n.seat ?? 0.5) - 0.035 } : {}) } as Spot; })]; if (!S.length) return 0; folk = await Folk.load({ shapes: `/real/folk${sfx}.bin`, man: "/real/man-skin.webp", woman: "/real/woman-skin.webp" }, tier, S, room.field ?? undefined, () => 0); scene.add(folk.group); return S.length; }
function shot(s: Shot = {}) {
  const t = performance.now(), w = s.w ?? 1280, h = s.h ?? 720; cam.aspect = w / h; if (s.at) { at.set(s.at[0], 0, s.at[1]); } if (s.rot !== undefined) rot = s.rot; const dt = 1 / 30, n = Math.max(1, Math.round((s.t ?? 1) / dt)), v = s.v ?? 0; room.group.traverse((o) => { if (o.name === "real-plaster-ceiling") o.visible = !s.top; });
  if (s.top) { cam.position.set(0, 15.5, 0.01); cam.fov = 58; cam.lookAt(0, 0, 0); cam.near = 11.6; } else { cam.near = 0.06; if (s.cam) { cam.position.set(...(s.cam as [number, number, number])); cam.fov = s.fov ?? 45; cam.lookAt(...((s.look ?? [0, 1.4, 0]) as [number, number, number])); } else { follow.yaw = s.yaw ?? rot; follow.pitch = s.pitch ?? 0.12; follow.snap(); for (let i = 0; i < 90; i++) { follow.yaw = s.yaw ?? rot; follow.update(1 / 60, cam, at, hero?.height ?? 1.75, rot, v, w / h, (a, b) => room.ground.free!(a, b)); } SEE.a.value.w = 0; } }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); renderer.setSize(w, h, false); for (let i = 0; i < n; i++) { time.value += dt; room.update(dt); if (hero) { hero.root.position.copy(at); hero.root.rotation.y = rot; hero.update(dt, v, 0, cam, h); } folk?.update(dt, cam, at); } if (hero) { hero.root.visible = s.hero !== false && !!(s.at || hero.root.visible); }
  let c = 0; if (hero?.root.visible) { ma.makeRotationY(rot).scale(vb.set(0.64, 1, 0.74)); under.setMatrixAt(c++, ma.setPosition(at.x, 0.012, at.z)); } under.count = c; under.instanceMatrix.needsUpdate = true; WALKER.on.value = 0; MOVES.on.value = 0; if (hero?.root.visible) castWalker(renderer, hero);
  renderer.toneMappingExposure = s.ev ?? room.exposure; renderer.info.reset(); if (pc && s.film !== false) { film.size(w, h); film.focus = s.focus ?? 0; film.aperture = 0.0105; film.render(scene, cam); } else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
  const i = renderer.info.render; return { url: canvas.toDataURL("image/jpeg", 0.92), tris: i.triangles, calls: i.calls, ms: Math.round(performance.now() - t) };
}
/** the shapes for the baker: positions, colours (linear, with the surface's own mean), light map places, lamps, glass */
function shapes() {
  const pos: Float32Array[] = [], col: Float32Array[] = [], uv: Float32Array[] = [];
  const meanOf = (m: THREE.MeshStandardMaterial): [number, number, number] => { const map = m.map as THREE.Texture | null; if (!map) return [m.color.r, m.color.g, m.color.b]; const sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: map } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, v); }" })); sc.add(qd); const r = new THREE.WebGLRenderTarget(64, 64), b = new Uint8Array(64 * 64 * 4); renderer.setRenderTarget(r); renderer.render(sc, oc); renderer.readRenderTargetPixels(r, 0, 0, 64, 64, b); renderer.setRenderTarget(null); let R = 0, G = 0, B = 0; for (let i = 0; i < b.length; i += 4) { R += (b[i] / 255) ** 2; G += (b[i + 1] / 255) ** 2; B += (b[i + 2] / 255) ** 2; } r.dispose(); const n = b.length / 4; return [R / n, G / n, B / n]; };
  const sheets = new Map<THREE.Texture, { d: Uint8ClampedArray; w: number }>(), pixel = (t: THREE.Texture) => { let s = sheets.get(t); if (!s) { const c = document.createElement("canvas"), W = 1024; c.width = c.height = W; const g = c.getContext("2d")!; g.drawImage(t.image as HTMLCanvasElement, 0, 0, W, W); s = { d: g.getImageData(0, 0, W, W).data, w: W }; sheets.set(t, s); } return s; };
  room.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry.getAttribute("uv1")) return; const mat = m.material as THREE.MeshStandardMaterial, nm = mat.name.replace("real-", ""), hood = nm === "hood"; if (nm.startsWith("pane") || nm.startsWith("view") || nm === "glow" || nm === "lit" || m.name.startsWith("real-pane")) return; /* (glass lets the light through; what shines is given as lamps) */ const g = m.geometry, p = g.getAttribute("position"), c = g.getAttribute("color"), u1 = g.getAttribute("uv1"), u0 = g.getAttribute("uv"), ix = g.index!, n = ix.count, A = new Float32Array(n * 3), B = new Float32Array(n), D = new Float32Array(n * 2), sheet = /^(pic|goods)/.test(nm), pal = spec.palettes?.[nm], mc: number[] = hood ? [1, 1, 1] : sheet ? [1, 1, 1] : pal ? [0, 1, 2].map((i) => pal[3][i] * 0.5 + (pal[0][i] + pal[1][i] + pal[2][i]) * 0.1667) : meanOf(mat);
    for (let i = 0; i < n; i++) { const v = ix.getX(i); A.set([p.getX(v), p.getY(v), p.getZ(v)], i * 3); D.set([u1.getX(v), u1.getY(v)], i * 2); } for (let t = 0; t < n; t += 3) { const v = ix.getX(t); let k = mc; if (sheet) { const s = pixel(mat.map!), a = ix.getX(t + 1), b = ix.getX(t + 2), uu = (u0.getX(v) + u0.getX(a) + u0.getX(b)) / 3, vv = (u0.getY(v) + u0.getY(a) + u0.getY(b)) / 3, X = Math.min(s.w - 1, Math.max(0, Math.floor(uu * s.w))), Y = Math.min(s.w - 1, Math.max(0, Math.floor((1 - (vv * mat.map!.repeat.y + mat.map!.offset.y)) * s.w))), e = (Y * s.w + X) * 4; k = [(s.d[e] / 255) ** 2.2, (s.d[e + 1] / 255) ** 2.2, (s.d[e + 2] / 255) ** 2.2]; } B[t] = k[0] * c.getX(v); B[t + 1] = k[1] * c.getY(v); B[t + 2] = k[2] * c.getZ(v); } pos.push(A); col.push(B); uv.push(D); });
  const join = (a: Float32Array[]) => { const n = a.reduce((s, x) => s + x.length, 0), o = new Float32Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } const b = new Uint8Array(o.buffer); let s = ""; for (let j = 0; j < b.length; j += 32768) s += String.fromCharCode(...b.subarray(j, j + 32768)); return btoa(s); };
  const d = sunIn(spec.face); return { pos: join(pos), col: join(col), uv: join(uv), info: { id, w: room.set.w, d: room.set.d, h: room.set.h, size: spec.size ?? 1024, sun: [d.x, d.y, d.z], lamps: room.set.lamps, glass: room.set.glass, day: spec.day ?? 5, scale: ROOM_LIGHT, far: spec.views ?? { front: 14 } } };
}
Object.assign(window, { S: { THREE, renderer, scene, cam, room, spec, shot, shapes, hero: setHero, guests, get folk() { return folk; }, get me() { return hero; }, lit, tris: room.tris, density: room.size, ms: Math.round(performance.now() - t0) } });
if (q.has("live")) { const r = () => { requestAnimationFrame(r); shot({ w: innerWidth, h: innerHeight, t: 1 / 30 }); }; r(); }
