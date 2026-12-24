// The desert road (the game's drive, src/game/road/) in the realistic look. The game keeps its rules, its places, its
// camera and the words on the boards (HTML laid over the picture); this draws everything else: `desertFilm(view)` is
// called by RoadView when the cinematic style is on, and draws instead of the old scene as soon as it is ready.
import * as THREE from "three";
import type { Gate } from "../../road/gates";
import type { RoadView } from "../../road/view";
import { FAR, SEE, WALKER, MOVES, CLOUDS, readyWalker, type Tier } from "../materials";
import { installFilm } from "../light";
import { Film } from "../stage";
import { paintSurfaces, type SurfaceTextures } from "../surfaces";
import { carFor } from "./car";
import type { RealCar } from "../cars/types";
import { Gates } from "./gates";
import { Land, landMaterials } from "./land";
import { Sky } from "./sky";
import { PAINTED } from "./surfaces";

export interface DesertFilm { readonly ready: boolean; draw(r: THREE.WebGLRenderer, gate?: Gate, passing?: Gate): boolean; advance(dt: number): void; look(o: { cam?: number[]; look?: number[]; fov?: number }): void; dispose(): void }

const load = (url: string) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.NoColorSpace; ok(t); }, undefined, no));
const SUN_FAR = 170, AT = `${import.meta.env.BASE_URL}real/`;

class Desert {
  readonly world = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(60, 1, 0.3, 9000); private sun = new THREE.DirectionalLight(0xffffff, 1); private film: Film | null; private time = { value: 0 }; private heat = { value: 1 }; private size = new THREE.Vector2(); private v = new THREE.Vector3(); car: RealCar | null = null; other: { cam?: number[]; look?: number[]; fov?: number } = {}; private none = new THREE.Matrix4().makeTranslation(-9, -9, -9);
  private constructor(readonly r: THREE.WebGLRenderer, readonly tier: Tier, private sky: Sky, private S: Record<string, SurfaceTextures>, private land: Land, private garage: Awaited<ReturnType<typeof carFor>>, private gates: Gates, mats: { heat: { value: number }; time: { value: number } }) {
    const pc = tier === "pc"; this.film = pc ? new Film(r, 2, 2, 4) : null; this.heat = mats.heat; this.time = mats.time; this.world.add(sky.dome, land.group, gates.group, this.sun, this.sun.target);
    const s = this.sun.shadow; this.sun.castShadow = true; s.mapSize.setScalar(pc ? 2048 : 1024); s.bias = -0.0006; s.normalBias = 0.035; s.radius = pc ? 2.4 : 1.4;
  }
  static async make(r: THREE.WebGLRenderer, tier: Tier) {
    installFilm(); readyWalker(r); const pc = tier === "pc", [strips, garage] = await Promise.all([load(`${AT}desert-sky${pc ? "" : "-s"}.webp`), carFor(tier)]), sky = new Sky(r, tier, strips); strips.dispose(); const S = paintSurfaces(r, pc ? 1024 : 512, [...PAINTED, "clay", "barkRidged"]), time = { value: 0 }, heat = { value: 1 }, m = landMaterials(tier, S, time, heat), land = new Land(tier, m.land, m.road);
    const gates = new Gates(tier, S); return new Desert(r, tier, sky, S, land, garage, gates, { heat, time });
  }
  /** The car the game drives. */
  drive(view: RoadView) { const file = view.model.file.replace(/\.glb$/, "").replace("truck", "pickup"); this.car ??= this.garage.make(file, "#a4402c"); this.world.add(this.car.root); }
  step(view: RoadView, dt: number) { this.time.value += dt; void view; }
  private aim(p: THREE.Vector3) {
    const s = this.sun, c = s.shadow.camera, up = this.sky.sun, e = up.y, h = Math.hypot(up.x, up.z), R = this.tier === "pc" ? 21 : 17, L = 27; this.v.copy(p); s.target.position.copy(this.v); s.position.copy(this.v).addScaledVector(up, SUN_FAR); Object.assign(c, { left: -R, right: R, top: L * e + 7 * h, bottom: -L * e - 1.5 * h, near: 1, far: SUN_FAR + 60 }); c.updateProjectionMatrix(); s.color.copy(this.sky.sunColor); s.intensity = 1; s.updateMatrixWorld(); s.target.updateMatrixWorld();
  }
  draw(view: RoadView, gate: Gate | undefined, passing: Gate | undefined): boolean {
    const r = this.r, { distance: s } = view.cameraMotion, day = THREE.MathUtils.clamp(view.day, 0, 1); this.drive(view); view.scene.updateMatrixWorld(); /* (the game reads its places from there: the words on the boards) */ r.getDrawingBufferSize(this.size);
    this.land.update(s, Number.isNaN((this.land as unknown as { from: number }).from) ? 99 : 2); this.sky.set(day, 0); if (this.sky.surround()) this.world.environment = this.sky.env; this.heat.value = 1 - THREE.MathUtils.smoothstep(day, 0.35, 0.8);
    const car = this.car!, g = view.car; car.root.position.copy(g.position); car.root.quaternion.copy(g.quaternion);
    this.gates.update(0, { gates: [gate, passing], day, eye: this.sky.eye, track: view.track, mark: view.scene.children.find((o) => o.name === "road-checkpoint" || o.name === "road-finish"), speed: view.cameraMotion.speed });
    const cam = this.cam; cam.copy(view.camera, false); cam.near = 0.3; cam.far = 9000; if (this.other.cam) { const [x, y, z] = this.other.cam, [a, b, c] = this.other.look ?? [0, 1, 8]; cam.clearViewOffset(); cam.fov = this.other.fov ?? 50; cam.position.set(g.position.x + x, g.position.y + y, g.position.z - z); cam.lookAt(g.position.x + a, g.position.y + b, g.position.z - c); } cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    this.v.copy(g.position).setY(g.position.y); this.v.z -= 13; this.aim(this.v);
    const keep = { tone: r.toneMapping, ev: r.toneMappingExposure, target: r.getRenderTarget(), type: r.shadowMap.type, on: r.shadowMap.enabled, far: FAR.m.value, see: SEE.a.value.w, walk: WALKER.on.value, move: MOVES.on.value, cloud: CLOUDS.k.value };
    r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = this.sky.eye; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; FAR.m.value = this.none; SEE.a.value.w = WALKER.on.value = MOVES.on.value = CLOUDS.k.value = 0;
    try { if (this.film) { this.film.size(this.size.x, this.size.y); this.film.focus = 0; this.film.render(this.world, cam, keep.target); } else r.render(this.world, cam); }
    finally { r.toneMapping = keep.tone; r.toneMappingExposure = keep.ev; r.shadowMap.enabled = keep.on; r.shadowMap.type = keep.type; FAR.m.value = keep.far; SEE.a.value.w = keep.see; WALKER.on.value = keep.walk; MOVES.on.value = keep.move; CLOUDS.k.value = keep.cloud; r.setRenderTarget(keep.target); }
    return true;
  }
  dispose() { this.car?.dispose(); this.garage.dispose(); this.gates.dispose(); this.land.dispose(); this.sky.dispose(); this.sun.dispose(); for (const t of Object.values(this.S)) { t.map.dispose(); t.normal.dispose(); } }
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
