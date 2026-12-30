// The word game on the open sea (src/game/sea/) in the realistic look. The game keeps its rules, its places, its camera and
// the words on the boards (HTML laid over the picture); this draws everything else: `seaFilm(view)` is asked by SeaView
// each frame and draws instead of the old scene as soon as it is ready. The sea, the boat and the learner are the bay's own
// (shore.ts), borrowed for the run. They stay where they are on the sheet of water and the world goes past below: the
// sheet's textures and swell are worked out for the place in the world, so nothing slides.
import * as THREE from "three";
import { EDITION } from "../../../edition";
import type { SeaGate } from "../../sea/buoys";
import type { SeaView } from "../../sea/view";
import { surface } from "../../sea/backdrop";
import { DesertLens } from "../desert/film";
import { AIR_U, Sky } from "../desert/sky";
import { installFilm } from "../light";
import { CLOUDS, FAR_R, MOVES, SEE, WALKER, type Tier } from "../materials";
import { fieldOf } from "../person";
import { LEVEL } from "../surf/water";
import { Isles } from "./isles";
import { Marks, answerSparks } from "./marks";
import { HERE, type BayRide, type Shore } from "./shore";

export interface SeaFilm { readonly ready: boolean; draw(r: THREE.WebGLRenderer, time: number, gate?: SeaGate, passing?: SeaGate): boolean; dispose(): void }
const { clamp, smoothstep, lerp } = THREE.MathUtils, AT = `${import.meta.env.BASE_URL}real/`, BOAT_Z = -300, /** the game's sea lies at -0.25 */ LIFT = LEVEL + 0.25, AZIMUTH = -0.26;
const near = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));

class Out {
  readonly world = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(60, 1, 0.3, 9000); private sun = new THREE.DirectionalLight(0xffffff, 1); private lens: DesertLens | null; private size = new THREE.Vector2(640, 360); private around = new THREE.Scene(); private seen = -1; private sunD = new THREE.Vector3(); private sunC = new THREE.Vector3(); private skyA = new THREE.Vector3(); private away = new THREE.Vector2(); private birds: THREE.InstancedMesh | null = null; private birdM: THREE.MeshBasicMaterial | null = null;
  private floats = [0, 1, 2].map(() => new THREE.Vector3()); private of: SeaView | null = null; private clock = -1; private day = 0; private from = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50 }; private start = new THREE.Vector2(); private back = 0; private v = new THREE.Vector3(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private kept: { sun: THREE.Vector3; sunC: THREE.Vector3; skyA: THREE.Vector3; fog: number; spray: [THREE.Vector3, THREE.Vector3, THREE.Vector3] } | null = null;
  constructor(private r: THREE.WebGLRenderer, readonly tier: Tier, readonly shore: Shore, private sky: Sky, private isles: Isles, private marks: Marks) {
    const pc = tier === "pc", s = this.sun.shadow; this.lens = pc ? new DesertLens(r, 4) : null; this.sun.castShadow = true; s.mapSize.setScalar(pc ? 2048 : 1024); s.bias = -0.0005; s.normalBias = 0.03; s.radius = pc ? 2.4 : 1.4; Object.assign(s.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 });
    this.world.fog = new THREE.FogExp2(new THREE.Color(0.56, 0.66, 0.74), 0.00002); this.world.add(sky.dome, isles.group, marks.group, this.sun, this.sun.target);
  }
  static async make(r: THREE.WebGLRenderer, shore: Shore): Promise<Out> {
    const tier: Tier = import.meta.env.DEV && new URLSearchParams(location.search).get("run") === "pc" ? "pc" : shore.T.tier /* (?run=pc: the computer's run over the phone's town, for a machine with little memory) */, q = tier === "pc" ? "" : "-s", breath = () => new Promise<void>((ok) => setTimeout(ok, 0)); installFilm(); const strips = await new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(`${AT}desert-sky${q}.webp`, (t) => { t.colorSpace = THREE.NoColorSpace; ok(t); }, undefined, no));
    const sky = new Sky(r, tier, strips, { azimuth: AZIMUTH, dust: 0.45 }); strips.dispose(); await breath(); const isles = new Isles(tier); await breath(); const marks = new Marks(tier, shore.T.fleet.boats.mat); await breath(); const o = new Out(r, tier, shore, sky, isles, marks); o.light(0, 0, true); const back = o.stage(); try { r.setRenderTarget(o.lens?.target ?? null); const p = r.compileAsync(o.world, o.cam); back(); await Promise.race([p, new Promise((ok) => setTimeout(ok, 5000))]); } finally { back(); } return o;
  }
  /** What the town's materials share is lent for the time of a picture, then given back. */
  private stage() { const r = this.r, F = this.shore.T.field, u = F ? (fieldOf(F) as { uFieldK: { value: number } }) : null, k = { tone: r.toneMapping, ev: r.toneMappingExposure, target: r.getRenderTarget(), type: r.shadowMap.type, on: r.shadowMap.enabled, fr: FAR_R.value, see: SEE.a.value.w, walk: WALKER.on.value, move: MOVES.on.value, cloud: CLOUDS.k.value, field: u?.uFieldK.value ?? 0 }; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = this.sky.eye * 1.08; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; SEE.a.value.w = WALKER.on.value = MOVES.on.value = CLOUDS.k.value = 0; if (u) u.uFieldK.value = k.field * lerp(1.05, 0.42, smoothstep(this.day, 0.1, 1)); let done = false;
    return () => { if (done) return; done = true; r.toneMapping = k.tone; r.toneMappingExposure = k.ev; r.shadowMap.enabled = k.on; r.shadowMap.type = k.type; SEE.a.value.w = k.see; WALKER.on.value = k.walk; MOVES.on.value = k.move; CLOUDS.k.value = k.cloud; if (u) u.uFieldK.value = k.field; r.setRenderTarget(k.target); }; }
  /** The time of day: sky, sun, what the water and the boat mirror. */
  private light(day: number, dt: number, force = false) {
    const { sky } = this; this.day = day; sky.set(day, dt); const S = AIR_U.uSunC.value, low = smoothstep(day, 0.15, 1); this.sunD.copy(sky.sun); this.sunC.copy(S); this.skyA.set(lerp(0.40, 0.34, low), lerp(0.58, 0.33, low), lerp(0.80, 0.42, low)); AIR_U.uGround.value.set(0.022 * (S.x * 0.2 + 0.5), 0.062 * (S.y * 0.2 + 0.6), 0.075 * (S.z * 0.2 + 0.7)); AIR_U.uHaze.value.set(lerp(2.6e-4, 5.2e-4, low), 1 / 300, 0, 0); if (sky.surround(force) || force) this.world.environment = sky.env;
    if (force || Math.abs(day - this.seen) > 0.03) { this.seen = day; const r = this.r, dome = sky.dome, p = dome.parent, c = new THREE.CubeCamera(0.3, 2000, this.shore.light.cube), tone = r.toneMapping, t = r.getRenderTarget(); r.toneMapping = THREE.NoToneMapping; this.around.add(dome, c); S.multiplyScalar(0.05); /* (without the sun itself: the water has its own glitter) */ c.update(r, this.around); S.copy(this.sunC); this.around.remove(c); p?.add(dome); r.toneMapping = tone; r.setRenderTarget(t); }
  }
  private cheered: SeaView["now"]["burst"];
  /** The run begins: sea, boat and learner come over. */
  private begin(view: SeaView) {
    const N = view.now, L = this.shore.light, W = L.water, last = this.shore.last, b = N.ride.mesh.getWorldPosition(this.v); this.from.p.copy(last.at).sub(b); this.from.fov = last.fov; const m = new THREE.Matrix4().lookAt(last.at, last.look, new THREE.Vector3(0, 1, 0)); this.from.q.setFromRotationMatrix(m); if (!(this.from.p.length() < 30)) { this.from.p.copy(N.camera.position).sub(b); this.from.q.copy(N.camera.quaternion); this.from.fov = N.camera.fov; }
    this.of = view; this.clock = -1; this.back = 0; this.kept = { sun: W.uSun.value as THREE.Vector3, sunC: W.uSunC.value as THREE.Vector3, skyA: W.uSkyA.value as THREE.Vector3, fog: W.fogDensity.value as number, spray: [L.spray.uSun.value, L.spray.uSunC.value, L.spray.uSkyA.value] }; this.shore.lend(this.world, N.ride as unknown as BayRide); W.uSun.value = L.spray.uSun.value = this.sunD; W.uSunC.value = L.spray.uSunC.value = this.sunC; W.uSkyA.value = L.spray.uSkyA.value = this.skyA; W.fogDensity.value = 0.0011; this.start.set(b.x, b.z); this.light(N.day, 0, true);
    // (the game's own birds, in this light)
    view.scene.traverse((o) => { const i = o as THREE.InstancedMesh; if (i.isInstancedMesh && i.geometry.getAttribute("wingPose")) { const old = i.material as THREE.MeshBasicMaterial; this.birdM = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }); this.birdM.onBeforeCompile = old.onBeforeCompile; this.birds = new THREE.InstancedMesh(i.geometry, this.birdM, i.count); this.birds.instanceMatrix = i.instanceMatrix; this.birds.frustumCulled = false; this.birds.userData.of = i; } }); if (this.birds) this.world.add(this.birds);
  }
  leave(view: SeaView) { if (this.of !== view) return; this.of = null; this.marks.reset(); const L = this.shore.light, W = L.water, k = this.kept; if (k) { W.uSun.value = k.sun; W.uSunC.value = k.sunC; W.uSkyA.value = k.skyA; W.fogDensity.value = k.fog; [L.spray.uSun.value, L.spray.uSunC.value, L.spray.uSkyA.value] = k.spray; } this.kept = null; for (const v of W.uIsle.value as THREE.Vector4[]) v.set(0, 0, 0, 1); if (this.birds) { this.birds.removeFromParent(); this.birdM?.dispose(); this.birds = null; } this.seen = -1; if (HERE.shore === this.shore) this.shore.giveBack(); }

  draw(view: SeaView, time: number, gate?: SeaGate, passing?: SeaGate): boolean {
    if (this.of !== view) this.begin(view); const N = view.now, { r, shore, sky, cam, v } = this, L = shore.light, W = shore.water, boat = N.boat, dt = this.clock < 0 ? 1 / 60 : clamp(time - this.clock, 0, 0.1); this.clock = time; view.scene.updateMatrixWorld(); r.getDrawingBufferSize(this.size); const mesh = N.ride.mesh, h = this.size.y;
    mesh.getWorldPosition(v); const bx = v.x, bz = v.z, away = this.away.set(0, bz - BOAT_Z); this.light(clamp(N.day, 0, 1), dt); if (!W.roll) W.roll = { open: 0, time, off: 0 }; W.roll.open = surface.open; W.roll.time = time; W.roll.off = lerp(70, 50, smoothstep(N.age, 0, 6)); this.isles.group.position.set(this.start.x, LEVEL, this.start.y - away.y); this.isles.time.value = time; this.isles.about(bx - this.start.x, bz - this.start.y, W.uniforms.uIsle.value as THREE.Vector4[], this.start.x, this.start.y - away.y);
    this.e.setFromQuaternion(mesh.getWorldQuaternion(this.q), "YXZ"); const own = shore.out(dt, { ride: N.ride as unknown as BayRide, x: bx, z: BOAT_Z, rotation: this.e, heading: this.e.y, speed: boat?.speed ?? N.ride.m.speed, steer: boat ? clamp(boat.lateral / 9, -1, 1) : 0, floats: this.floats.slice(0, this.marks.close(bx, BOAT_Z, this.floats)) }, away, cam, h);
    // ---- the camera: the game's (the words lie over its boards); from the bay's own over into it, and back again
    cam.copy(view.camera, false); cam.position.z -= away.y; cam.position.y += LIFT; cam.near = 0.3; cam.far = 9000; const g = own.group.position, into = N.departure ? 1 - smoothstep(N.age, 0.15, 1.55) : 0; if (into > 0 && N.home === undefined) { v.copy(this.from.p).add(g); v.y -= 0.0; cam.position.lerp(v, into); cam.quaternion.slerp(this.from.q, into); cam.fov = lerp(cam.fov, this.from.fov, into); if (into > 0.02) cam.clearViewOffset(); }
    if (N.home !== undefined) { this.back = near(this.back, 1, dt, 4); const y = this.e.y, k = smoothstep(this.back, 0, 0.97), a = new THREE.Vector3(g.x - Math.sin(y) * 7.4, g.y + own.line + 2.3, g.z - Math.cos(y) * 7.4), to = new THREE.Matrix4().lookAt(a, new THREE.Vector3(g.x + Math.sin(y) * 4, g.y + own.line + 0.6, g.z + Math.cos(y) * 4), new THREE.Vector3(0, 1, 0)); cam.position.lerp(a, k); cam.quaternion.slerp(this.q.setFromRotationMatrix(to), k); cam.fov = lerp(cam.fov, cam.aspect < 0.9 ? 62 : 54, k); cam.clearViewOffset(); }
    { const y = W.at(cam.position.x, cam.position.z).y + 0.5; if (cam.position.y < y) cam.position.y = y; } cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    if (EDITION.id === "es" && N.burst && this.cheered !== N.burst && view["sparks"].count) {
      this.cheered = N.burst;
      shore.fan(N.burst.x, N.burst.z - away.y, boat?.heading ?? this.e.y);
      if (!N.reduced) sky.flash();
    }
    this.marks.update([gate, passing], away, LIFT, (x, z) => W.at(x, z), sky.eye, cam.position.z); shore.drops(dt, cam, h); if (this.birds) { const i = this.birds.userData.of as THREE.InstancedMesh; this.birds.visible = i.visible; this.birds.position.set(0, LIFT, -away.y); this.birdM!.color.setRGB(this.sunC.x * 0.07 + 0.16, this.sunC.y * 0.07 + 0.17, this.sunC.z * 0.07 + 0.22); }
    // ---- shade round the boat
    const l = this.sun; l.target.position.set(bx, 0, BOAT_Z - 2); l.position.copy(l.target.position).addScaledVector(sky.sun, 60); l.color.copy(sky.sunColor); l.updateMatrixWorld(); l.target.updateMatrixWorld(); if (this.tier === "pc" || this.of) shore.T.hero.shadow(r);
    const target = r.getRenderTarget(), back = this.stage(), low = smoothstep(N.day, 0.45, 1);
    const restore = answerSparks(view, this.world, LIFT, away.y);
    try { if (this.lens) { this.lens.size(this.size.x, this.size.y); this.lens.render(this.world, cam, target, { sun: sky.sun, time, heat: 0, rush: N.reduced ? 0 : clamp(N.load, 0, 1) * 0.5, dusk: low }); } else { r.render(this.world, cam); if (!target) this.solid(); } } finally { restore?.(); back(); }
    return true;
  }
  private solid() { const { state } = this.r, c = state.buffers.color, gl = this.r.getContext(); c.setMask(false); gl.colorMask(false, false, false, true); c.setClear(0, 0, 0, 1, false); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(false, false, false, false); c.setMask(true); }
  dispose() { if (this.of) this.leave(this.of); this.sky.dispose(); this.isles.dispose(); this.marks.dispose(); this.lens?.dispose(); this.sun.dispose(); this.world.clear(); }
}

// ---- one open sea for all runs, made while one is still on the way out of the bay; it goes with the shore it borrows from
let live: { shore: Shore; at: Promise<Out>; out: Out | null; failed: boolean } | null = null;
/** Makes it ready (shore.ts calls this when a boat heads out). */
export function readyRun(r: THREE.WebGLRenderer) { const shore = HERE.shore; clearTimeout(timer); if (!shore) return null; if (live?.shore === shore && !live.failed) return live; live?.out?.dispose(); const h: NonNullable<typeof live> = { shore, at: Out.make(r, shore), out: null, failed: false }; live = h; r.domElement.addEventListener("webglcontextlost", () => { if (live === h) { clearTimeout(timer); h.out?.dispose(); live = null; } }, { once: true }); h.at.then((o) => { if (live === h && !r.getContext().isContextLost()) h.out = o; else o.dispose(); }, (e) => { h.failed = true; console.warn("cinematic sea", e); }); return h; }
export function endRun(shore: Shore) { if (live?.shore !== shore) return; live.out?.dispose(); live = null; }
/** (kept a little while in case another run follows, then its pictures go) */
let timer: ReturnType<typeof setTimeout> | 0 = 0; const rest = () => { clearTimeout(timer); timer = setTimeout(() => { if (live) { live.shore.again(); live.out?.dispose(); live = null; } }, 40000); };
export function seaFilm(view: SeaView): SeaFilm {
  let gone = false, run: typeof live = null;
  return {
    get ready() { return !!live?.out; },
    draw(r, time, gate, passing) {
      if (gone || r.getContext().isContextLost()) return false;
      // Even a warm start must cancel the last voyage's timer. Retry a failed load once per visit.
      if (!run || run !== live || run.shore !== HERE.shore) run = readyRun(r);
      return run?.out?.draw(view, time, gate, passing) ?? false;
    },
    dispose() {
      if (gone) return;
      gone = true;
      if (run && run === live) { run.out?.leave(view); rest(); }
    },
  };
}
