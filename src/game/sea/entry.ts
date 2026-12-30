import type { Fog, HemisphereLight, DirectionalLight, Mesh, Object3D, PerspectiveCamera, WebGLRenderer } from "three";
import { SEA_EDITION, SEA_UI } from "../../content/sea";
import type { ModeHost } from "../kit/host";
import type { GameMode, ModeFrame, ModeInput } from "../kit/modes";
import type { Ride } from "../rides/Rides";
import { BAY_EDGE, BOAT } from "../rides/drive";
import { BAY, type Splashes } from "../water";
import type { Town } from "../world/town";
import type { PlayWay } from "../road/save";
import type { SeaMode, PreparedSea } from "./mode";

export type SeaEnvironment = {
  sky: Mesh; sea: Town["sea"]; fog: Fog | null;
  hemi: HemisphereLight; sun: DirectionalLight; rings?: Splashes;
};

export interface SeaHost extends ModeHost {
  environment(): SeaEnvironment;
  clearTownHud(): void;
  returnBoat(boat: Ride, onFoot: boolean, handoff?: SeaHandoff): void;
  tip(title: string, body: string): void;
}

const OUTWARD = Math.cos(50 * Math.PI / 180);
const headsOut = (ride: Pick<Ride, "m">) => -ride.m.fz >= OUTWARD;

export function leavingBySea(ride: Pick<Ride, "kind" | "m">) {
  const { m } = ride;
  return ride.kind === "boat" && m.speed > 2 && headsOut(ride) && m.vz < 0
    && m.z + m.spec.half * m.fz <= BAY.z0;
}

export function seaReturn(ride: Pick<Ride, "m">): Ride["home"] {
  const margin = BAY_EDGE.inset + ride.m.spec.wide;
  return { x: Math.max(BAY.x0 + margin, Math.min(BAY.x1 - margin, ride.m.x)), z: BAY.z0 + 14, rot: 0 };
}

export const RETURN_SETTLE = 0.6;
export const RETURN_SPEED = 3.1;

export type SeaHandoff = {
  camera: PerspectiveCamera;
  time: number;
};

export function cameraPose(camera: PerspectiveCamera) {
  return { position: camera.position.toArray(), rotation: camera.quaternion.toArray(), fov: camera.fov };
}

export function crossingPose(camera: PerspectiveCamera, hull: Object3D, rider: Object3D, time: number) {
  const { half } = hull.userData.rideBoat ?? BOAT;
  const project = (x: number, y: number, z: number) => {
    const p = hull.position.clone().set(x, y, z);
    return hull.localToWorld(p).project(camera).toArray().slice(0, 2);
  };
  return {
    camera: cameraPose(camera), view: camera.view?.enabled ? { ...camera.view } : null,
    projection: camera.projectionMatrix.toArray(), time,
    hull: hull.position.toArray(), hullRotation: hull.quaternion.toArray(),
    rider: rider.position.toArray(), riderRotation: rider.quaternion.toArray(),
    landmarks: { bow: project(0, 0.55, half * 0.86), stern: project(0, 0.55, -half * 0.82),
      helm: rider.position.clone().project(camera).toArray().slice(0, 2) },
  };
}

export const loadSeaMode = () => import("./mode");

export class SeaEntry implements GameMode {
  readonly id = "sea";
  readonly cleanScreen = "menu";
  private loaded?: { Mode: typeof SeaMode; prepared: PreparedSea };
  private loading?: object;
  private failed = false;
  private retryAfter = 0;
  private retryUrl?: URL;
  private mode?: SeaMode;
  private boarded?: Ride;
  private heldAtEdge = false;
  private armed = true;
  private tipped = false;

  constructor(private host: SeaHost, private loader = loadSeaMode) {}
  get active() { return !!this.mode?.active; }
  get handingOff() { return !!this.mode?.handingOff; }
  get padHandoff() { return !!this.mode?.padHandoff; }
  get padDriving() { return !!this.mode?.padDriving; }
  padBack() { return this.mode?.padBack() ?? false; }
  padTick(input: Parameters<SeaMode["padTick"]>[0], pressed: number, _released: number, _dt: number, _direction: number, held: number) {
    if (this.padDriving) { this.mode?.padTick(input); this.mode?.pad(pressed, held); }
  }
  padCancel() { this.mode?.padCancel(); }

  tick(dt: number) { this.mode?.tickGuide(dt); }

  prefetch(boat: Ride, keepHold = false) {
    const request = this.loading = {};
    this.boarded = boat;
    if (!keepHold) this.heldAtEdge = false;
    this.failed = false;
    this.loaded = undefined;
    const retry = this.loader === loadSeaMode ? this.retryUrl : undefined;
    if (retry) retry.searchParams.set("sea-retry", String(this.host.time()));
    const load: Promise<typeof import("./mode")> = retry ? import(/* @vite-ignore */ retry.href) : this.loader();
    void load.catch((error) => {
      if (this.loading === request && this.loader === loadSeaMode && error instanceof Error) {
        const url = /https?:\/\/[^\s]+/.exec(error.message)?.[0];
        if (url && typeof location !== "undefined" && new URL(url).origin === location.origin) this.retryUrl = new URL(url);
        else if (import.meta.env.DEV && error instanceof TypeError) this.retryUrl = new URL(/* @vite-ignore */ "./mode.ts", import.meta.url);
      }
      throw error;
    }).then(async ({ SeaMode: Mode, prepareSea }) => {
      if (this.loading !== request) return;
      this.retryUrl = undefined;
      const prepared = await prepareSea();
      if (this.loading !== request) return;
      this.loading = undefined;
      this.loaded = { Mode, prepared };
    }).catch((error) => {
      if (this.loading !== request) return;
      this.loading = undefined;
      this.failed = true;
      this.retryAfter = this.host.time() + 4;
      console.warn("Sea game could not load", error);
    });
  }

  /** Only the seaward edge gives way. While loading, remember an approach that reaches its soft holding band. */
  openEdge(boat: Ride) {
    if (!this.active && boat !== this.boarded && this.host.rides.riding === boat && this.host.rides.phase === "on") {
      this.prefetch(boat);
    }
    if (boat.m.z >= BAY.z0 + 20) this.armed = true;
    if (boat.m.z > BAY.z0 + BAY_EDGE.inset + BAY_EDGE.fade + 2 || boat.m.vz > 0.5) this.heldAtEdge = false;
    if (boat !== this.boarded || !this.armed || !headsOut(boat) || boat.m.speed <= 2) return false;
    if (this.loaded) return this.host.canStart();
    if (boat.m.z <= BAY.z0 + BAY_EDGE.inset + BAY_EDGE.fade) {
      const firstHold = !this.heldAtEdge;
      this.heldAtEdge = true;
      if (this.failed && !this.loading && this.host.canStart() && (firstHold || this.host.time() >= this.retryAfter)) {
        this.prefetch(boat, true);
      }
    } else if (this.failed && !this.loading && this.host.canStart() && this.host.time() >= this.retryAfter) {
      this.prefetch(boat);
    }
    return false;
  }

  shouldStart(boat: Ride) {
    if (boat !== this.boarded) return false;
    if (!this.tipped && headsOut(boat) && boat.m.speed > 2 && boat.m.z < BAY.z0 + 40) {
      this.tipped = true;
      this.host.tip(SEA_UI.tipTitle, SEA_UI.tipBody);
    }
    return this.armed && !!this.loaded && (leavingBySea(boat) || this.heldAtEdge);
  }

  start() {
    const boat = this.host.rides.riding, loaded = this.loaded;
    if (this.active || !boat || this.host.rides.phase !== "on" || !loaded || !this.host.canStart() || !this.shouldStart(boat)) return false;
    this.armed = false;
    this.heldAtEdge = false;
    this.mode = new loaded.Mode(this.host, boat, loaded.prepared);
    this.mode.start();
    return true;
  }

  update(frame: ModeFrame) { this.mode?.update(frame); }
  input(input: ModeInput) { return this.mode?.input(input) ?? false; }
  action(name: string, value?: string | boolean) { this.mode?.action(name, value); }
  render(renderer: WebGLRenderer, w: number, h: number) {
    if (this.mode?.active) return this.mode.render(renderer, w, h);
    if (this.mode && !this.mode.guiding) {
      this.mode = undefined;
      const boat = this.host.rides.riding;
      if (boat && boat === this.boarded) this.prefetch(boat);
    }
    return false;
  }
  exit(immediate: boolean) { this.mode?.exit(immediate); }
  dispose() { this.loading = undefined; this.failed = false; this.mode?.exit(true); this.mode = undefined; }

  debug() { return { phase: "town", ...this.mode?.debug(), ready: !!this.loaded, armed: this.armed, enabled: SEA_EDITION.enabled }; }
  steer(lane: number) { this.mode?.steer(lane); }
  startWay(way: PlayWay) { return this.mode?.startWay(way) ?? false; }
  forceGate(correct: boolean) { return this.mode?.forceGate(correct) ?? false; }
  jumpTimer(seconds?: number) { this.mode?.jumpTimer(seconds); }
}
