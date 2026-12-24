// The desert road (the game's drive, src/game/road/) in the realistic look. The game keeps its rules, its places, its
// camera and the words on the boards (HTML laid over the picture); this draws everything else: `desertFilm(view)` is
// called by RoadView when the cinematic style is on, and draws instead of the old scene as soon as it is ready.
import * as THREE from "three";
import type { Gate } from "../../road/gates";
import type { RoadView } from "../../road/view";
import { FAR, FAR_R, SEE, WALKER, MOVES, CLOUDS, readyWalker, type Tier } from "../materials";
import { installFilm } from "../light";
import { Film } from "../stage";
import { paintSurfaces, type SurfaceTextures } from "../surfaces";
import { carFor } from "./car";
import type { RealCar } from "../cars/types";
import { Flora } from "./flora";
import { Gates } from "./gates";
import { Land, landMaterials } from "./land";
import { Cliffs, unpackRocks } from "./rocks";
import { FarShade } from "./shade";
import { Sky } from "./sky";
import { PAINTED } from "./surfaces";
import { Things } from "./things";

export interface DesertFilm { readonly ready: boolean; draw(r: THREE.WebGLRenderer, gate?: Gate, passing?: Gate): boolean; advance(dt: number): void; look(o: { cam?: number[]; look?: number[]; fov?: number }): void; dispose(): void }

const load = (url: string) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.NoColorSpace; ok(t); }, undefined, no));
const data = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return r.arrayBuffer(); };
const SUN_FAR = 170, AT = `${import.meta.env.BASE_URL}real/`;

class Desert {
  readonly world = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(60, 1, 0.3, 9000); private sun = new THREE.DirectionalLight(0xffffff, 1); private film: Film | null; private time = { value: 0 }; private heat = { value: 1 }; private size: THREE.Vector2; private v = new THREE.Vector3(); car: RealCar | null = null; other: { cam?: number[]; look?: number[]; fov?: number } = {}; private far: FarShade; private lx = new THREE.Vector3(); private ly = new THREE.Vector3();
  private was = NaN; private dt = 0;
  private constructor(readonly r: THREE.WebGLRenderer, readonly tier: Tier, private sky: Sky, private S: Record<string, SurfaceTextures>, private land: Land, private garage: Awaited<ReturnType<typeof carFor>>, private gates: Gates, private cliffs: Cliffs, private flora: Flora, private things: Things, mats: { size: { value: THREE.Vector2 }; heat: { value: number }; time: { value: number } }) {
    const pc = tier === "pc"; this.far = new FarShade(r, pc ? 2048 : 1024); this.far.scene.add(flora.dark, cliffs.dark, things.dark); this.size = mats.size.value; this.film = pc ? new Film(r, 2, 2, 4) : null; this.heat = mats.heat; this.time = mats.time; this.world.add(sky.dome, land.group, cliffs.group, flora.group, things.group, gates.group, this.sun, this.sun.target);
    const s = this.sun.shadow; this.sun.castShadow = true; s.mapSize.setScalar(pc ? 2048 : 1024); s.bias = -0.0006; s.normalBias = 0.035; s.radius = pc ? 2.4 : 1.4;
  }
  static async make(r: THREE.WebGLRenderer, tier: Tier) {
    installFilm(); readyWalker(r); const pc = tier === "pc", q = pc ? "" : "-s", [strips, rocks, garage] = await Promise.all([load(`${AT}desert-sky${q}.webp`), data(`${AT}desert${q}.bin`), carFor(tier)]), sky = new Sky(r, tier, strips); strips.dispose(); const S = paintSurfaces(r, pc ? 1024 : 512, PAINTED), time = { value: 0 }, heat = { value: 1 }, m = landMaterials(tier, S, time, heat), land = new Land(tier, m.land, m.road);
    const gates = new Gates(tier, S), R = unpackRocks(rocks), cliffs = new Cliffs(tier, R, S), flora = new Flora(r, tier, S, R.boulders, time); const size = { value: new THREE.Vector2(640, 360) }, things = new Things(tier, S, time, size); sky.mirror(cliffs.mirror()); return new Desert(r, tier, sky, S, land, garage, gates, cliffs, flora, things, { heat, time, size });
  }
  /** The car the game drives. */
  drive(view: RoadView) { const file = view.model.file.replace(/\.glb$/, "").replace("truck", "pickup"); this.car ??= this.garage.make(file, "#a4402c"); this.world.add(this.car.root); }
  step(view: RoadView, dt: number) { this.time.value += dt; this.dt += dt; void view; }
  private aim(p: THREE.Vector3) {
    const s = this.sun, c = s.shadow.camera, up = this.sky.sun, e = up.y, h = Math.hypot(up.x, up.z), R = this.tier === "pc" ? 21 : 17, L = 27; this.v.copy(p); s.target.position.copy(this.v); s.position.copy(this.v).addScaledVector(up, SUN_FAR); Object.assign(c, { left: -R, right: R, top: L * e + 7 * h, bottom: -L * e - 1.5 * h, near: 1, far: SUN_FAR + 60 }); c.updateProjectionMatrix(); s.color.copy(this.sky.sunColor); s.intensity = 1; s.updateMatrixWorld(); s.target.updateMatrixWorld();
  }
  draw(view: RoadView, gate: Gate | undefined, passing: Gate | undefined): boolean {
    const r = this.r, { distance: s } = view.cameraMotion, day = THREE.MathUtils.clamp(view.day, 0, 1); this.drive(view); view.scene.updateMatrixWorld(); /* (the game reads its places from there: the words on the boards) */ r.getDrawingBufferSize(this.size);
    const far = Math.abs(s - this.was) > 200 || Number.isNaN(this.was); this.was = s; this.land.update(s, far ? 99 : 2); this.cliffs.update(s, far ? 99 : 1); this.things.update(s, this.dt); this.sky.set(day, 0); if (this.sky.surround()) this.world.environment = this.sky.env; this.heat.value = 1 - THREE.MathUtils.smoothstep(day, 0.35, 0.8);
    const car = this.car!, g = view.car; car.root.position.copy(g.position); car.root.quaternion.copy(g.quaternion);
    this.gates.update(0, { gates: [gate, passing], day, eye: this.sky.eye, track: view.track, mark: view.scene.children.find((o) => o.name === "road-checkpoint" || o.name === "road-finish"), speed: view.cameraMotion.speed });
    const cam = this.cam; cam.copy(view.camera, false); cam.near = 0.3; cam.far = 9000; if (this.other.cam) { const [x, y, z] = this.other.cam, [a, b, c] = this.other.look ?? [0, 1, 8]; cam.clearViewOffset(); cam.fov = this.other.fov ?? 50; cam.position.set(g.position.x + x, g.position.y + y, g.position.z - z); cam.lookAt(g.position.x + a, g.position.y + b, g.position.z - c); } cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    this.v.copy(g.position).setY(g.position.y); this.v.z -= 13; this.aim(this.v);
    this.flora.update(s, cam, this.dt, far ? 99 : 1); this.dt = 0; const c = this.sun.shadow.camera; c.position.copy(this.sun.position); c.lookAt(this.v); c.updateMatrixWorld(true); this.flora.shade(true, this.v, this.lx.setFromMatrixColumn(c.matrixWorld, 0), this.ly.setFromMatrixColumn(c.matrixWorld, 1), c.right, c.bottom, c.top);
    if (this.far.due(s, g.position.x, this.sky.sun, 22)) { const f = this.far; this.flora.shade(false, f.mid, f.X, f.Y, f.box.w, f.box.y0, f.box.y1); f.draw(); }
    const keep = { tone: r.toneMapping, ev: r.toneMappingExposure, target: r.getRenderTarget(), type: r.shadowMap.type, on: r.shadowMap.enabled, far: FAR.m.value, map: FAR.map.value, fr: FAR_R.value, see: SEE.a.value.w, walk: WALKER.on.value, move: MOVES.on.value, cloud: CLOUDS.k.value };
    r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = this.sky.eye; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; FAR.m.value = this.far.m; FAR.map.value = this.far.map; FAR_R.value = this.far.radius; SEE.a.value.w = WALKER.on.value = MOVES.on.value = CLOUDS.k.value = 0;
    try { if (this.film) { this.film.size(this.size.x, this.size.y); this.film.focus = 0; this.film.render(this.world, cam, keep.target); } else r.render(this.world, cam); }
    finally { r.toneMapping = keep.tone; r.toneMappingExposure = keep.ev; r.shadowMap.enabled = keep.on; r.shadowMap.type = keep.type; FAR.m.value = keep.far; FAR.map.value = keep.map; FAR_R.value = keep.fr; SEE.a.value.w = keep.see; WALKER.on.value = keep.walk; MOVES.on.value = keep.move; CLOUDS.k.value = keep.cloud; r.setRenderTarget(keep.target); }
    return true;
  }
  dispose() { this.car?.dispose(); this.garage.dispose(); this.gates.dispose(); this.cliffs.dispose(); this.flora.dispose(); this.things.dispose(); this.far.dispose(); this.land.dispose(); this.sky.dispose(); this.sun.dispose(); for (const t of Object.values(this.S)) { t.map.dispose(); t.normal.dispose(); } }
}

export function desertFilm(view: RoadView): DesertFilm {
  let desert: Desert | null = null, asked = false, gone = false;
  return {
    get ready() { return !!desert; },
    draw(r, gate, passing) {
      if (!asked) { asked = true; const q = new URLSearchParams(location.search), pc = import.meta.env.DEV && q.get("tier") ? q.get("tier") !== "phone" : !matchMedia("(pointer: coarse)").matches; void Desert.make(r, pc ? "pc" : "phone").then((d) => { if (gone) d.dispose(); else desert = d; }, (e) => console.warn("cinematic road", e)); }
      return desert?.draw(view, gate, passing) ?? false;
    },
    advance(dt) { desert?.step(view, dt); },
    look(o) { if (desert) desert.other = o; },
    dispose() { gone = true; desert?.dispose(); desert = null; },
  };
}
