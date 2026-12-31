// The desert road (the game's drive, src/game/road/) in the realistic look. The game keeps its rules, its places, its
// camera and the words on the boards (HTML laid over the picture); this draws everything else: `desertFilm(view)` is
// called by RoadView when the cinematic style is on, and draws instead of the old scene as soon as it is ready.
import * as THREE from "three";
import type { Gate } from "../../road/gates";
import type { RoadView } from "../../road/view";
import type { RealCar } from "../cars/types";
import { drawnSize } from "../pace";
import { fetchFile } from "../line";
import { loadPicture } from "../thrift";
import { makeDriver, type Driver } from "../cars/riders";
import { heroFiles, makeHero } from "../hero";
import { useStore } from "../../../state/store";
import { continueChase } from "../drive/crest";
import { installFilm, TOWN_SUN } from "../light";
import { CLOUDS, FAR, FAR_R, MOVES, SEE, WALKER, readyWalker, type Tier } from "../materials";
import { freeSurfaces, paintSurfaces, type SurfaceTextures } from "../surfaces";
import { TAXI_WHITE, carFor, ghostly, modelOf, paintOf, type Cars } from "./car";
import { Dust } from "./dust";
import { DesertLens } from "./film";
import { Flora } from "./flora";
import { Gates } from "./gates";
import { Land, landMaterials } from "./land";
import { Cliffs, unpackRocks } from "./rocks";
import { shadeStrokes, unseen } from "../shaders/stroke";
import { bits } from "../turns";
import { FarShade } from "./shade";
import { Sky } from "./sky";
import { PAINTED } from "./surfaces";
import { Things } from "./things";

/** `ready`: it draws; `settled`: it is ready, or will not be (then the old scene stays). `advance`, `look`: for the page that takes pictures. */
export interface DesertFilm { readonly ready: boolean; readonly settled: boolean; draw(r: THREE.WebGLRenderer, gate?: Gate, passing?: Gate): boolean; advance(dt: number): void; look(o: Look): void; dispose(): void }
interface Look { cam?: number[]; look?: number[]; fov?: number }

const { clamp, smoothstep } = THREE.MathUtils, AT = `${import.meta.env.BASE_URL}real/`, SUN_FAR = 170, SHADE_EVERY = 22;
const data = async (url: string) => { const r = await fetchFile(url); if (!r.ok) throw new Error(url); return r.arrayBuffer(); };
/** (between two pieces of work the page gets its turn) */
const breath = () => new Promise<void>((ok) => setTimeout(ok, 0)), within = (p: Promise<unknown>, ms: number) => Promise.race([p, new Promise((ok) => setTimeout(ok, ms))]), LOOKS = 4;
interface Parts { sky: Sky; S: Record<string, SurfaceTextures>; land: Land; ground: THREE.Material[]; cliffs: Cliffs; flora: Flora; things: Things; gates: Gates; dust: Dust; cars: Cars; time: { value: number }; heat: { value: number }; size: { value: THREE.Vector2 } }

class Desert {
  readonly world = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(60, 1, 0.3, 9000); private sun = new THREE.DirectionalLight(0xffffff, 1); private lens: DesertLens | null; private far: FarShade; private X = new THREE.Vector3(); private Y = new THREE.Vector3(); private v = new THREE.Vector3();
  private car: RealCar | null = null; private ghost: { car: RealCar; dispose(): void } | null = null; private of: RoadView | null = null; private was = NaN; private clock = -1; private dt = 0; private boosted = 0; private late = false; private joy: RoadView["joy"]; other: Look = {};
  private constructor(private r: THREE.WebGLRenderer, private tier: Tier, private P: Parts) {
    const pc = tier === "pc", s = this.sun.shadow; this.lens = pc ? new DesertLens(r, LOOKS) : null; this.far = new FarShade(r, pc ? 2048 : 1024); this.far.scene.add(P.flora.dark, P.cliffs.dark, P.things.dark);
    this.sun.castShadow = true; s.mapSize.setScalar(pc ? 2048 : 1024); s.bias = -0.0006; s.normalBias = 0.035; s.radius = pc ? 2.4 : 1.4; this.world.add(P.sky.dome, P.land.group, P.cliffs.group, P.flora.group, P.things.group, P.gates.group, P.dust.group, this.sun, this.sun.target);
  }
  static async make(r: THREE.WebGLRenderer, tier: Tier, view: RoadView): Promise<Desert> {
    const model = modelOf(view);
    const q = tier === "pc" ? "" : "-s", picture = loadPicture(`${AT}desert-sky${q}.webp`), garage = carFor(tier, model);
    const [strips, rocks, cars] = await Promise.all([picture, data(`${AT}desert${q}.bin`), garage]).catch(e => {
      // The sky and the car may still be on their way when another file fails.
      void picture.then(t => t.dispose(), () => {}); void garage.then(g => g.dispose(), () => {}); throw e;
    });
    strips.colorSpace = THREE.NoColorSpace; installFilm(); readyWalker(r);
    const sky = new Sky(r, tier, strips); strips.dispose(); await breath(); const S = paintSurfaces(r, tier === "pc" ? 1024 : 512, PAINTED), time = { value: 0 }, heat = { value: 1 }, size = { value: new THREE.Vector2(640, 360) }; await breath();
    const m = landMaterials(tier, S, time, heat), land = new Land(tier, m.land, m.road), R = unpackRocks(rocks), cliffs = new Cliffs(tier, R, S); sky.mirror(cliffs.mirror()); await breath(); const flora = new Flora(r, tier, S, R.boulders, time); await breath(); const things = new Things(tier, S, time, size); await breath(); const gates = new Gates(tier, S); gates.ready(); await breath();
    const d = new Desert(r, tier, { sky, S, land, ground: [m.land, m.road], cliffs, flora, things, gates, dust: new Dust(tier, flora.tumbleweed()), cars, time, heat, size }); try { await d.compile(model); await within(d.seat(), 5000); await d.rehearse(view); } catch (e) { d.dispose(); throw e; } if (import.meta.env.DEV) Object.assign(window, { __desert: d }); return d;
  }
  /** Shaders are made ready beforehand, as they will be used. */
  private async compile(model: string) { this.P.sky.set(0); this.P.sky.surround(true); this.world.environment = this.P.sky.env; this.drive(model, "#a4402c"); const back = this.stage(); try { this.r.setRenderTarget(this.lens?.target ?? null); const p = this.r.compileAsync(this.world, this.cam); back(); await within(p, 6000); } finally { back(); } }
  /** The drive's first picture is drawn once beforehand, into a small one that nobody sees; then each thing that wasn't in it, three points of it, as it will be drawn, and the ghost of the best run. Only drawing brings shapes and pictures to the card, makes the shades' programs and lets the card make its own code for each: all that came in the first seconds of the drive before, up to a second at a time (31 December). While the card asks how one wants to play there is time for it. (Computers only: a phone draws straight to its screen, where the town's last picture still stands.) */
  private async rehearse(view: RoadView) {
    const { r, lens, world, cam } = this, off = () => this.over || r.getContext().isContextLost(); if (!lens || off()) return; const small = new THREE.WebGLRenderTarget(4, 4), t = r.getRenderTarget();
    r.setRenderTarget(small); try { this.draw(view, undefined, undefined); } finally { r.setRenderTarget(t); small.dispose(); this.of = null; } await breath(); if (off()) return;
    if (!this.ghost) { this.ghost = ghostly(this.P.cars.make(this.car!.model, "#ffffff")); const c = this.ghost.car.root; c.visible = false; world.add(c); const back = this.stage(); try { r.setRenderTarget(lens.target); const p = r.compileAsync(c, cam, world); back(); await within(p, 3000); } finally { back(); } if (off()) return; }
    await within(lens.ready(), 3000); await unseen(r, true, world, world, cam, true, off, undefined, LOOKS); await bits(shadeStrokes(r, true, world, world, cam), off);
  }
  /** The town and the desert share a few things (shade pictures, the film curve): lent for the time of a picture, then given back. */
  private stage() { const r = this.r, k = { tone: r.toneMapping, ev: r.toneMappingExposure, target: r.getRenderTarget(), type: r.shadowMap.type, on: r.shadowMap.enabled, far: FAR.m.value, map: FAR.map.value, fr: FAR_R.value, see: SEE.a.value.w, walk: WALKER.on.value, move: MOVES.on.value, cloud: CLOUDS.k.value }; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = this.P.sky.eye; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; FAR.m.value = this.far.m; FAR.map.value = this.far.map; FAR_R.value = this.far.radius; SEE.a.value.w = WALKER.on.value = MOVES.on.value = CLOUDS.k.value = 0; let done = false;
    return () => { if (done) return; done = true; r.toneMapping = k.tone; r.toneMappingExposure = k.ev; r.shadowMap.enabled = k.on; r.shadowMap.type = k.type; FAR.m.value = k.far; FAR.map.value = k.map; FAR_R.value = k.fr; SEE.a.value.w = k.see; WALKER.on.value = k.walk; MOVES.on.value = k.move; CLOUDS.k.value = k.cloud; r.setRenderTarget(k.target); }; }

  private drive(model: string, paint: THREE.ColorRepresentation) { this.paint = paint; if (!this.car || this.car.model !== model || this.P.cars.better(this.car)) { this.car?.root.removeFromParent(); this.car?.dispose(); this.ghost?.car.root.removeFromParent(); this.ghost?.dispose(); this.ghost = null; this.car = this.P.cars.make(model, paint); this.world.add(this.car.root); } else this.car.paint(model === "taxi" ? TAXI_WHITE : paint); }
  /** The learner at the wheel (a man or a woman, as in the game). */
  private me: Driver | null = null; private paint: THREE.ColorRepresentation = "#a4402c"; private v0 = 0; private yaw0 = 0; private side = 0; private push = 0; /** the body on its springs: height, nose, lean, and how fast each changes */ private weight = { y: 0, p: 0, r: 0, vy: 0, vp: 0, vr: 0 }; private over = false;
  private async seat() { try { const p = useStore.getState().progress.profile, who = p?.look?.female ?? p?.gender === "f" ? "woman" : "man", h = await makeHero(this.r, "phone", who, heroFiles(AT, who)); if (this.over) { h.dispose(); return; } /* (their shaders first: whoever takes long to come is not to stop the drive when they do) */ const back = this.stage(); let made: Promise<unknown>; try { this.r.setRenderTarget(this.lens?.target ?? null); made = this.r.compileAsync(h.root, this.cam, this.world); } finally { back(); } await within(made, 6000); if (this.over) { h.dispose(); return; } this.me = makeDriver(h); this.world.add(h.root); } catch (e) { console.warn("nobody at the wheel", e); } }
  /** Another run begins (or the first). */
  private begin(view: RoadView) {
    this.of = view; this.was = NaN; this.clock = -1; this.joy = undefined; this.boosted = 0;
    // The desert can be reused. A new car must not inherit the previous
    // one's lean, landing, steering angle or acceleration.
    this.dt = this.side = this.push = 0;
    this.weight = { y: 0, p: 0, r: 0, vy: 0, vp: 0, vr: 0 };
    this.v0 = view.wheel?.speed ?? view.cameraMotion.speed;
    this.yaw0 = view.wheel?.yaw ?? 0;
    this.P.sky.depart(TOWN_SUN.clone().transformDirection(view["exit"].toLocal));
    this.drive(modelOf(view), paintOf(view));
  }
  private place(view: RoadView) { const c = this.car!, g = view.car; c.root.position.copy(g.position); c.root.quaternion.copy(g.quaternion); const w = this.weight; c.body.position.y = -0.5 * view.squash + w.y; c.body.rotation.set(w.p, 0, w.r); c.root.updateMatrixWorld(true); }
  /** Time passes, by the game's own clock. */
  step(view: RoadView, dt: number) {
    if (dt <= 0) return; if (this.of !== view) this.begin(view); if (this.car && this.P.cars.better(this.car)) this.drive(this.car.model, this.paint); const { P } = this, w = view.wheel, joy = view.joy, car = this.car; P.time.value += dt; this.dt += dt; if (!w || !car) return; this.place(view); const boost = view.chaseMotion.boost, dusk = smoothstep(view.day, 0.62, 0.86);
    const going = { v: w.speed, steer: clamp(w.yaw * 6, -1, 1), brake: w.braking, lights: dusk }, k = 1 - Math.exp(-dt * 6); car.go(dt, going); this.side += (clamp(((w.yaw - this.yaw0) / dt) * w.speed, -9, 9) - this.side) * k; this.push += (clamp((w.speed - this.v0) / dt, -9, 9) - this.push) * k; this.v0 = w.speed; this.yaw0 = w.yaw;
    // (it dips its nose when it brakes, leans out of a bend and trembles on the old asphalt; in the air it hangs in its springs)
    { const q = this.weight, air = w.height > 0.05, n = Math.max(1, Math.ceil(dt / 0.012)), d = dt / n, fast = Math.min(1, w.speed / 20); for (let i = 0; i < n; i++) { const at = w.s + w.speed * d * i, rough = air ? 0.02 : (0.0035 * Math.sin(at * 0.9) + 0.0022 * Math.sin(at * 2.3 + 1)) * fast; q.vy += ((rough - q.y) * 88 - q.vy * 8) * d; q.y += q.vy * d; q.vp += ((air ? 0 : clamp(-this.push * 0.0058, -0.045, 0.05) + rough * 0.8) - q.p) * 80 * d - q.vp * 6.5 * d; q.p += q.vp * d; q.vr += (clamp(this.side * 0.006, -0.05, 0.05) - q.r) * 74 * d - q.vr * 5.6 * d; q.r += q.vr * d; } }
    if (this.me) { car.root.updateMatrixWorld(true); this.me.drive(dt, car, { going, side: this.side, ahead: this.push }, view.camera, this.P.size.value.y); }
    P.dust.step(dt, { car: car.root, s: w.s, x: w.x, speed: w.speed, lift: w.height, landed: w.landed, hit: w.hit, drifting: w.drifting, braking: w.braking, boost, ignition: boost > 0.05 && this.boosted <= 0.05, half: car.size[1], rear: car.size[0] }, view.camera.position); this.boosted = boost;
    if (joy !== this.joy) { this.joy = joy; if (joy) { P.dust.cheer(joy.s, joy.lane, w.speed, joy.paint, joy.finish); if (joy.finish) P.sky.flash(); } }
  }
  /** (the page's scripts let time pass without a picture) */
  ahead(view: RoadView, dt: number) { this.step(view, dt); this.clock = view.cameraMotion.time; }

  draw(view: RoadView, gate: Gate | undefined, passing: Gate | undefined): boolean {
    if (this.of !== view) this.begin(view); const { P, r, cam, v } = this, { distance: s, time: now, speed } = view.cameraMotion, day = clamp(view.day, 0, 1), g = view.car, calm = view.chaseMotion.reduced;
    view.scene.updateMatrixWorld(); // (the game reads its places from there: the words on the boards)
    drawnSize(r, P.size.value); if (this.clock >= 0 && now > this.clock) this.step(view, Math.min(0.1, now - this.clock)); this.clock = now; const dt = this.dt, far = !(Math.abs(s - this.was) < 200); this.was = s; this.dt = 0; if (far) P.dust.clear();
    // the land and all that stands on it, as far as the car has come; the light by the time of day
    // (what comes next is made in small steps, some milliseconds for each picture and more only when it is late: in one go it stopped the drive every two seconds)
    const busy = P.things.update(s, dt), until = far ? Infinity : performance.now() + (this.late ? 9 : busy ? 0 : 3.5); this.late = P.land.update(s, until); this.late = P.cliffs.update(s, until) || this.late; P.sky.set(day, dt); if (P.sky.surround()) this.world.environment = P.sky.env; P.heat.value = 1 - smoothstep(day, 0.35, 0.8); this.place(view); P.dust.show();
    P.gates.update(dt, { gates: [gate, passing], day, eye: P.sky.eye, track: view.track, mark: view.scene.children.find((o) => o.name === "road-checkpoint" || o.name === "road-finish"), speed });
    if (view.ghost.visible) { this.ghost ??= ghostly(P.cars.make(this.car!.model, "#ffffff")); const c = this.ghost.car.root; this.world.add(c); c.visible = true; c.position.copy(view.ghost.position); c.quaternion.copy(view.ghost.quaternion); } else if (this.ghost) this.ghost.car.root.visible = false;
    // the game's camera, with a longer sight
    // During play RoadView also projects the word boards with its camera.
    // Keep that projection in step with the easing of the chase.
    if (view.seam && view.driving && !this.other.cam) continueChase(r, view.camera, g, view.seam.age);
    cam.copy(view.camera, false);
    if (view.seam && !view.driving) continueChase(r, cam, g, 0);
    cam.near = 0.3; cam.far = 9000; if (this.other.cam) { const [x, y, z] = this.other.cam, [a, b, c] = this.other.look ?? [0, 1, 8]; cam.clearViewOffset(); cam.fov = this.other.fov ?? 50; cam.position.set(g.position.x + x, g.position.y + y, g.position.z - z); cam.lookAt(g.position.x + a, g.position.y + b, g.position.z - c); } cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); P.flora.update(s, cam, dt, until);
    // shade: fine round the car, for the next few hundred metres in one picture that is drawn again now and then
    const sun = P.sky.sun, l = this.sun, c = l.shadow.camera, e = sun.y, h = Math.hypot(sun.x, sun.z), W = this.tier === "pc" ? 21 : 17; v.set(g.position.x, g.position.y, g.position.z - 13); l.target.position.copy(v); l.position.copy(v).addScaledVector(sun, SUN_FAR); Object.assign(c, { left: -W, right: W, top: 27 * e + 7 * h, bottom: -27 * e - 1.5 * h, near: 1, far: SUN_FAR + 60 }); c.updateProjectionMatrix(); l.color.copy(P.sky.sunColor); l.updateMatrixWorld(); l.target.updateMatrixWorld();
    c.position.copy(l.position); c.lookAt(v); c.updateMatrixWorld(true); P.flora.shade(true, v, this.X.setFromMatrixColumn(c.matrixWorld, 0), this.Y.setFromMatrixColumn(c.matrixWorld, 1), c.right, c.bottom, c.top);
    if (this.far.due(s, g.position.x, sun, SHADE_EVERY)) { const f = this.far; P.flora.shade(false, f.mid, f.X, f.Y, f.box.w, f.box.y0, f.box.y1); f.draw(); }
    this.me?.hero.shadow(r); const target = r.getRenderTarget(), back = this.stage();
    try { if (this.lens) { this.lens.size(P.size.value.x, P.size.value.y); this.lens.render(this.world, cam, target, { sun, time: P.time.value, heat: calm ? 0 : P.heat.value, rush: calm ? 0 : Math.max(view.chaseMotion.boost, (view.chaseMotion.hurry ?? 0) * 1.2), dusk: smoothstep(day, 0.45, 1) }); } else { r.render(this.world, cam); if (!target) this.solid(); } } finally { back(); }
    return true;
  }
  /** (leaves with soft edges leave the canvas a little transparent there: the page would shine through as a pale rim) */
  private solid() { const { state } = this.r, c = state.buffers.color, gl = this.r.getContext(); c.setMask(false); gl.colorMask(false, false, false, true); c.setClear(0, 0, 0, 1, false); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(false, false, false, false); c.setMask(true); }
  /** The run is over; the desert stays ready for the next one. */
  leave(view: RoadView) { if (this.of === view) this.of = null; }
  dispose() { const P = this.P; this.over = true; this.me?.leave(); this.me?.hero.dispose(); this.car?.dispose(); this.ghost?.dispose(); for (const p of [P.cars, P.gates, P.cliffs, P.flora, P.things, P.dust, P.land, P.sky, this.far]) p.dispose(); this.lens?.dispose(); this.sun.dispose(); for (const m of P.ground) m.dispose(); freeSurfaces(P.S); /* (the town uses some of them, too) */ this.world.clear(); }
}

// ---- one desert for all runs: it is kept a little while after a run, in case another follows
interface Home { r: THREE.WebGLRenderer; at: Promise<Desert>; live: Desert | null; failed: boolean; users: number; timer: ReturnType<typeof setTimeout> | 0; end(): void }
let home: Home | null = null; const KEEP = 15000;
function open(r: THREE.WebGLRenderer, view: RoadView): Home {
  if (home?.r === r && !home.failed) { clearTimeout(home.timer); home.timer = 0; return home; } home?.end();
  const q = new URLSearchParams(location.search), pc = import.meta.env.DEV && q.get("tier") ? q.get("tier") !== "phone" : !matchMedia("(pointer: coarse)").matches, canvas = r.domElement; let gone = false;
  // (what the graphics chip has drawn for itself goes with its context: the old scene fills in, and the desert is made again)
  const h: Home = { r, at: Desert.make(r, pc ? "pc" : "phone", view), live: null, failed: false, users: 0, timer: 0, end() { if (gone) return; gone = true; clearTimeout(h.timer); canvas.removeEventListener("webglcontextlost", h.end); if (home === h) home = null; const d = h.live; h.live = null; d?.dispose(); } };
  canvas.addEventListener("webglcontextlost", h.end); h.at.then((d) => { if (gone) d.dispose(); else h.live = d; }, (e) => { h.failed = true; console.warn("cinematic road", e); }); return (home = h);
}
export function desertFilm(view: RoadView): DesertFilm {
  let h: Home | null = null, gone = false, since = 0; const live = () => h?.live ?? null, leave = () => { if (!h) return; h.live?.leave(view); const o = h; h = null; if (--o.users <= 0 && home === o) o.timer = setTimeout(o.end, KEEP); };
  return {
    get ready() { return !!live(); }, get settled() { return !!live() || !!h?.failed || (since > 0 && performance.now() - since > 15000); },
    draw(r, gate, passing) { if (gone || r.getContext().isContextLost()) return false; since ||= performance.now(); if (!h || (h !== home && !h.live)) { if (h?.failed) return false; /* (first the card that asks how one wants to play: the page has its hands full for a while then) */ if (!h && home?.r !== r && performance.now() - since < 100) return false; h = open(r, view); h.users++; } return live()?.draw(view, gate, passing) ?? false; },
    advance(dt) { live()?.ahead(view, dt); }, look(o) { const d = live(); if (d) d.other = o; }, dispose() { gone = true; leave(); },
  };
}
