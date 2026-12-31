import { boardFaces } from "../kit/boardFaces";
import type { GatePacer } from "./pacer";
import { ROAD_EDITION, type RoadEdge } from "../../content/road";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { spinCarWheels, type CarModelEntry } from "../world/carModels";
import { OpenSky } from "../kit/openSky";
import { SoftPuffs } from "../kit/puffs";
import { EXIT_HAZE, exitPostTops, frameFor } from "../world/roadExit";
import { colourMerge } from "../world/util";
import { course, firstPole, laneOffset, point, ROAD_HALF, type Track } from "./track";
import { gateSilhouetteTop, type Gate } from "./gates";
import { ROAD_LOOK } from "./look";
import { Props } from "./props";
import { Ranges } from "./ranges";
import { DRIVE_SECONDS, FIRST_GATE } from "./run";
import { projectedCar, roadBendYaw, RoadChase, roadSlingshot, SLINGSHOT_END, type ChaseMotion } from "./chase";
import type { SpeedFeel } from "../rides/speedFeel";
import type { Pose } from "./ghost";
import { ROAD_STEER_YAW, type RoadCar } from "./steering";
import { RoadWind } from "./wind";
import { roadMissAnchor, roadPointsAnchor } from "./store";
import type { RoadTier } from "./tier";
import { IS_CINEMATIC } from "../style";
import type { DesertFilm } from "../real/desert/desert";

const tyrePosition = new THREE.Vector3();
const tyreVelocity = new THREE.Vector3();
const TYRE_SMOKE = new THREE.Color("#b7a798");
const paperColour = new THREE.Color();

const dummy = new THREE.Object3D();

const GLASS = new THREE.Color("#3b5068");
const GLASS_SILL = new THREE.Color("#253447");
const TYRE = new THREE.Color("#d9d8d2");
const HUB = new THREE.Color("#f8f3eb");
const PROCEDURAL_GLASS = new THREE.Color("#7fa9c4");

function shadeRoadCar(geometry: THREE.BufferGeometry, part: string, model: CarModelEntry) {
  const uv = geometry.getAttribute("uv"), rgb = geometry.getAttribute("color");
  if (!rgb) return;
  const position = geometry.getAttribute("position"), normal = geometry.getAttribute("normal");
  if (!normal || !position) return;
  const wheel = part.startsWith("wheel-");
  const wheelRange = geometry.userData.crashWheels as [number, number] | undefined;
  const rearGlass = (i: number, column: number, row: number) => normal.getZ(i) < -0.32 && position.getY(i) > 0.48
    && (part === "body" && column === 1 && row >= 12 ||
      Math.abs(rgb.getX(i) - PROCEDURAL_GLASS.r) < 0.003 && Math.abs(rgb.getY(i) - PROCEDURAL_GLASS.g) < 0.003
      && Math.abs(rgb.getZ(i) - PROCEDURAL_GLASS.b) < 0.003);
  let sill = Infinity;
  for (let i = 0; i < rgb.count; i++) if (rearGlass(i,
    uv ? Math.floor(uv.getX(i) * 16) : -1, uv ? Math.floor(uv.getY(i) * 16) : -1)) sill = Math.min(sill, position.getY(i));

  let reshaped = false;
  for (let i = 0; i < rgb.count; i++) {
    const column = uv ? Math.floor(uv.getX(i) * 16) : -1, row = uv ? Math.floor(uv.getY(i) * 16) : -1;
    const mergedWheel = wheelRange && i >= wheelRange[0] && i < wheelRange[1];
    if (wheel || mergedWheel) {
      const tint = (wheel ? column === 5 : rgb.getX(i) < 0.15) ? TYRE : HUB;
      rgb.setXYZ(i, rgb.getX(i) * tint.r, rgb.getY(i) * tint.g, rgb.getZ(i) * tint.b);
      if (part.startsWith("wheel-back")) {
        position.setX(i, position.getX(i) * 1.12);
        reshaped = true;
      }
    } else if (rearGlass(i, column, row)) {
      const tint = position.getY(i) <= sill + 0.065 ? GLASS_SILL : GLASS;
      rgb.setXYZ(i, rgb.getX(i) * tint.r, rgb.getY(i) * tint.g, rgb.getZ(i) * tint.b);
    } else if (normal.getZ(i) < -0.38 && position.getZ(i) < -0.58) {
      const y = position.getY(i);
      const bodyPaint = column === model.paintColumn && row >= 4 && row <= 7 || column === 12 && row === 1;
      if (bodyPaint && y > 0.33 && y < sill + 0.04) {
        rgb.setXYZ(i, rgb.getX(i) * 1.13, rgb.getY(i) * 1.10, rgb.getZ(i) * 1.08);
      }
      if (y < 0.43) {
        position.setY(i, y + 0.075 * THREE.MathUtils.smoothstep(0.43 - y, 0, 0.26));
        reshaped = true;
      }
    }
  }
  if (reshaped) {
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }
}

function contactShadow() {
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { opacity: { value: 0.58 }, shade: { value: new THREE.Color("#30292b") } },
      vertexShader: `
        varying vec2 spot;
        void main() {
          spot = uv - 0.5;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float opacity;
        uniform vec3 shade;
        varying vec2 spot;
        void main() {
          float body = 1.0 - smoothstep(0.22, 0.50, length(spot));
          vec2 tyre = abs(spot) - vec2(0.30, 0.27);
          float contact = 1.0 - smoothstep(0.035, 0.15, length(tyre));
          gl_FragColor = vec4(shade, opacity * max(body * 0.76, contact));
          #include <colorspace_fragment>
        }`,
    }));
}

function copyCar(source: THREE.Object3D, model: CarModelEntry) {
  const car = source.clone(true);
  const geometry = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  const rears = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  let bumper: { original: THREE.Material; shaded: THREE.Material } | undefined;
  car.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (!mesh.isMesh) return;
    const batch = mesh.name.startsWith("wheel-back") ? rears : geometry;
    if (!batch.has(mesh.geometry)) {
      const copy = mesh.geometry.clone();
      shadeRoadCar(copy, mesh.name, model);
      batch.set(mesh.geometry, copy);
    }
    mesh.geometry = batch.get(mesh.geometry)!;
    if (mesh.name === "body" && mesh.geometry.attributes.uv && !Array.isArray(mesh.material)) {
      const original = mesh.material, shaded = original.clone();
      mesh.geometry.computeBoundingBox();
      const seam = { value: new THREE.Vector2(model.file === "van.glb" ? 0.31 : 0.36, mesh.geometry.boundingBox!.min.z + 0.16) };
      shaded.onBeforeCompile = (shader) => {
        shader.uniforms.bumperSeam = seam;
        shader.vertexShader = `varying vec3 vRearBody;\n${shader.vertexShader}`.replace("#include <begin_vertex>", `
          #include <begin_vertex>
          vRearBody = vec3(position.yz, -normal.z);`);
        shader.fragmentShader = `uniform vec2 bumperSeam; varying vec3 vRearBody;\n${shader.fragmentShader}`.replace("#include <color_fragment>", `
          #include <color_fragment>
          float seam = (1.0 - smoothstep(0.012, 0.025, abs(vRearBody.x - bumperSeam.x))) *
            (1.0 - smoothstep(bumperSeam.y - 0.045, bumperSeam.y, vRearBody.y)) * smoothstep(0.4, 0.85, vRearBody.z);
          diffuseColor.rgb *= 1.0 - 0.49 * seam;`);
      };
      mesh.material = shaded;
      bumper = { original, shaded };
    }
    mesh.castShadow = mesh.receiveShadow = false;
  });
  car.visible = true;
  car.rotation.order = "YXZ";
  return { car, geometry: [...geometry.values(), ...rears.values()], bumper };
}

function makeClouds() {
  const geometry = colourMerge([
    [new THREE.IcosahedronGeometry(1, 0).scale(7.8, 1.5, 4.2), "#dfe3ea"],
    [new THREE.IcosahedronGeometry(1, 0).scale(5, 2.3, 3.8).translate(-1.8, 0.95, 0), "#f6f3ee"],
    [new THREE.IcosahedronGeometry(1, 0).scale(3.4, 1.8, 3.1).translate(3.1, 0.7, -0.85), "#ffffff"],
  ]);
  // Small and high near the road, long and low toward the horizon.
  const positions = [[-37, 27, -156, 1], [19, 31, -196, 1.1], [44, 20, -118, 0.9], [-95, 32, -175, 1.4], [91, 27, -238, 1.5],
    [-150, 38, -330, 2.6], [128, 44, -390, 3], [-36, 52, -420, 3.2], [210, 36, -300, 2.4]];
  const clouds = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), positions.length);
  const matrix = new THREE.Matrix4();
  positions.forEach(([x, y, z, k], i) => {
    matrix.makeScale(k * (1 + i % 3 * 0.12), 0.8 + i % 2 * 0.25, 1.2 * k).setPosition(x, y, z);
    clouds.setMatrixAt(i, matrix);
  });
  clouds.frustumCulled = false;
  return clouds;
}

const DUST = 28;
const RICH_DUST = 48;
const GATE_PAPER = 10;
const FINISH_PAPER = 22;
const CONFETTI = ["#ffd166", "#76ffda", "#ff8a5c"];
const VERGE_FADE_SECONDS = 0.75;
export type RoadEnvironment = {
  sky: THREE.Mesh; fog: THREE.Fog | null; sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight; environment: THREE.Texture | null; environmentIntensity: number; exitHills?: THREE.Mesh;
};

function departureFrame(car: THREE.Object3D, rider: THREE.Object3D, camera: THREE.PerspectiveCamera,
  roof: THREE.Vector3, asphalt: THREE.Vector3, width: number, height: number, toTown?: THREE.Matrix4) {
  const pixel = (p: THREE.Vector3) => {
    const projected = p.clone().project(camera);
    return [(projected.x + 1) * width / 2, (1 - projected.y) * height / 2];
  };
  const shared = (p: THREE.Vector3) => pixel(toTown ? p.clone().applyMatrix4(toTown) : p);
  const landmarks = { pole: firstPole(), gate: gateSilhouetteTop(FIRST_GATE),
    leftAsphalt: point(104, -ROAD_HALF), rightAsphalt: point(104, ROAD_HALF) };
  return { car: car.getWorldPosition(new THREE.Vector3()).toArray(),
    carRotation: car.getWorldQuaternion(new THREE.Quaternion()).toArray(),
    rider: rider.getWorldPosition(new THREE.Vector3()).toArray(),
    camera: camera.position.toArray(), rotation: camera.quaternion.toArray(), fov: camera.fov,
    viewOffset: camera.view ? { ...camera.view } : null, roof: pixel(roof), posts: exitPostTops.map(shared), asphalt: shared(asphalt),
    landmarks: Object.fromEntries(Object.entries(landmarks).map(([name, p]) => [name, p.toArray()])) };
}

type DepartureFrame = ReturnType<typeof departureFrame>;
const WHITE = new THREE.Color("#ffffff");
const VERGE_SAND = new THREE.Color(ROAD_LOOK.sand[0]);

export class RoadView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(57, 1, 0.18, 960);
  readonly props = new Props();
  readonly gateMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  car: THREE.Object3D;
  ghost: THREE.Object3D;
  private shadow = contactShadow();
  private wind = new RoadWind();
  braking = false;
  private exhaustFrames = 0;
  streakGlow = 0;
  squash = 0;
  private tier: RoadTier = "lite";
  private sky = new OpenSky(700, ROAD_LOOK.sky, ROAD_LOOK.sunAzimuth);
  private ranges = new Ranges(ROAD_LOOK.rock);
  private clouds = makeClouds();
  private sun = new THREE.DirectionalLight("#ffffff", 2);
  private fill = new THREE.HemisphereLight("#ffffff", "#ffffff", 1.3);
  private fog = new THREE.Fog("#ffffff", 100, 298);
  // Dust the tyres lift when they bite.
  private dust = new SoftPuffs(DUST, ROAD_LOOK.dust, 0.36, true);
  private puffIn = 0;
  private smoke = 0;

  // The right gate: paper flies up from its lane and a ring of light runs out along the road.
  private burst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), FINISH_PAPER);
  joy?: { time: number; s: number; lane: number; paint: THREE.Color; finish: boolean };
  day = -1;
  private readonly pointsProjection = new THREE.Vector3();
  private miss?: { time: number; lane: number };
  private geometries: Iterable<THREE.BufferGeometry>;
  private ghostGeometries: THREE.BufferGeometry[] = [];
  private ghostMaterials: THREE.Material[] = [];
  private readonly bumperMaterial?: THREE.Material;
  readonly models: Promise<void>;
  private readonly chase = new RoadChase();
  private readonly reducedMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  private readonly roofHeight: number;
  private readonly carHalfWidth: number;
  private readonly carRear: number;
  readonly bumperOffset: number;
  private readonly roofWorld = new THREE.Vector3();
  private readonly carCorners: THREE.Vector3[];
  private readonly worldCorners: THREE.Vector3[];
  private town?: RoadEnvironment;
  private rider?: THREE.Object3D;
  private returnRider?: () => void;
  seam?: {
    age: number; camera: THREE.PerspectiveCamera; rider: THREE.Object3D; reference?: DepartureFrame;
    fovDelta: number; vibration: number; speedSuppressed?: boolean;
  };
  private continuity?: { town: DepartureFrame; road: DepartureFrame };
  private vergeFade?: { color: THREE.BufferAttribute; original: Float32Array; count: number };
  private chaseCenter = new THREE.Vector3();
  readonly cameraMotion = { distance: 0, time: 0, dt: 0, speed: 0 };
  driving = false;
  private readonly townSun = new THREE.Vector3();
  readonly chaseMotion: ChaseMotion = { pace: 0, boost: 0, lift: 0, steer: 0, punch: 0, hit: 0, reduced: false };
  private boostLens = 0;
  private wasBoosting = false;
  private boostPunch = 0;
  private hitThud = 0;
  private slingshotAge = SLINGSHOT_END;
  private slungThisBoost = false;
  private landingAge = 1;
  private landingSide = 1;
  private readonly noonHeat = { value: 0 };
  private readonly baseCarYScale: number;
  speedFovDelta = 0;
  /** The cinematic trial style draws the same road in its own way (real/desert/); nothing of it is loaded otherwise. */
  film?: DesertFilm;
  track?: Track;
  wheel?: RoadCar;
  shakeAmplitude = 0;

  private readonly exit: ReturnType<typeof frameFor>;
  private readonly localRotation: THREE.Quaternion;

  constructor(mesh: THREE.Object3D, size: { width: number; length: number }, readonly model: CarModelEntry, edge: RoadEdge = ROAD_EDITION.edge, exitHills?: THREE.Mesh) {
    this.exit = frameFor(edge);
    this.localRotation = this.exit.rotation.clone().invert();
    this.scene.fog = this.fog;
    this.sun.position.set(-40, 62, 34);
    this.burst.frustumCulled = false;
    this.burst.count = 0;
    this.burst.visible = false;
    this.burst.renderOrder = 3;
    this.scene.add(this.sky.mesh, this.ranges.mesh, this.clouds, this.sun, this.fill, this.props.group, this.dust.mesh, this.burst);
    if (exitHills) {
      const hills = exitHills.clone(false);
      hills.applyMatrix4(this.exit.toLocal);
      hills.receiveShadow = false;
      this.scene.add(hills);
    }
    this.daylight(0);
    const { car, geometry, bumper } = copyCar(mesh, model);
    this.bumperMaterial = bumper?.shaded;
    this.car = car;
    this.baseCarYScale = car.scale.y;
    car.position.set(0, 0, 0);
    car.rotation.set(0, 0, 0);
    const { min, max } = new THREE.Box3().setFromObject(car);
    this.roofHeight = max.y;
    this.carHalfWidth = (max.x - min.x) / 2;
    this.carRear = -min.z;
    this.bumperOffset = max.z;
    this.carCorners = [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z]
      .map((z) => new THREE.Vector3(x, y, z))));
    this.worldCorners = this.carCorners.map((corner) => corner.clone());
    this.geometries = geometry;
    this.ghost = new THREE.Group();
    const ghostParts = new Map<THREE.Material, THREE.BufferGeometry[]>();
    car.updateMatrixWorld(true);
    car.traverse((part) => {
      const mesh = part as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
      if (!mesh.isMesh || !mesh.visible || Array.isArray(mesh.material)) return;
      const material = bumper && mesh.material === bumper.shaded ? bumper.original : mesh.material;
      const pieces = ghostParts.get(material) ?? [];
      ghostParts.set(material, pieces);
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      pieces.push(geometry.applyMatrix4(mesh.matrixWorld));
    });
    for (const [material, pieces] of ghostParts) {
      const ghostMaterial = material.clone();
      ghostMaterial.transparent = true;
      ghostMaterial.forceSinglePass = true;
      ghostMaterial.opacity = 0.3;
      ghostMaterial.depthWrite = false;
      this.ghostMaterials.push(ghostMaterial);
      const merged = mergeGeometries(pieces, false);
      if (merged) pieces.forEach((piece) => piece.dispose());
      for (const geometry of merged ? [merged] : pieces) {
        this.ghost.add(new THREE.Mesh(geometry, ghostMaterial));
        this.ghostGeometries.push(geometry);
      }
    }
    this.ghost.visible = false;
    this.shadow.geometry.scale(size.width * 1.52, 1, size.length * 1.13);
    this.scene.add(this.shadow, car, this.ghost, this.wind.mesh);
    this.models = this.props.loadModels();
    this.clouds.material.transparent = true;
    // Keep the build switch beside the import so Vite can leave the trial files out.
    if (IS_CINEMATIC && (import.meta.env.DEV || import.meta.env.VITE_WORLD_STYLES === "1")) this.filming = import("../real/desert/desert").then((m) => (this.film = m.desertFilm(this)), (e) => { this.filming = undefined; console.warn("cinematic road", e); });
  }
  private filming?: Promise<DesertFilm | void>;
  /** The other way of drawing is on its way (the loading card stays until then). */
  get preparing() { return !!this.filming && !this.film?.settled; }

  prepareDeparture(town: RoadEnvironment) {
    this.town = town;
    const material = town.sky.material;
    if (material instanceof THREE.ShaderMaterial) this.sky.inheritTown(material, new THREE.Matrix3().setFromMatrix4(this.exit.toTown));
    this.scene.environment = town.environment;
    this.blendTownLight(1);
  }

  depart(source: THREE.Object3D, rider: THREE.Object3D, camera: THREE.PerspectiveCamera, width: number, height: number, feel?: SpeedFeel) {
    camera.updateMatrixWorld(true);
    source.updateWorldMatrix(true, true);
    rider.updateWorldMatrix(true, false);
    const townCamera = camera.clone();
    townCamera.updateMatrixWorld(true);
    const localCamera = camera.clone();
    localCamera.position.applyMatrix4(this.exit.toLocal);
    localCamera.quaternion.premultiply(this.localRotation);
    localCamera.updateMatrixWorld(true);
    this.car.position.setFromMatrixPosition(source.matrixWorld).applyMatrix4(this.exit.toLocal);
    this.car.quaternion.copy(source.getWorldQuaternion(new THREE.Quaternion())).premultiply(this.localRotation);
    this.model.wheelNodes.forEach((name) => {
      const current = source.getObjectByName(name), road = this.car.getObjectByName(name);
      if (current && road) road.quaternion.copy(current.quaternion);
    });
    this.chaseCenter.copy(this.car.position);
    this.car.updateMatrixWorld(true);
    const reference = departureFrame(source, rider, townCamera, this.roof(source), this.asphalt(), width, height, this.exit.toTown);
    const position = this.car.worldToLocal(rider.getWorldPosition(new THREE.Vector3()).applyMatrix4(this.exit.toLocal));
    const rotation = rider.getWorldQuaternion(new THREE.Quaternion()).premultiply(this.localRotation)
      .premultiply(this.car.quaternion.clone().invert());
    this.seatPlayer(rider, position, rotation);
    this.seam = { age: 0, camera: localCamera,
      fovDelta: camera.fov - (feel?.baseFov ?? camera.fov), vibration: feel?.townVibration ?? 0,
      rider, reference };
  }

  seatPlayer(rider: THREE.Object3D, position: THREE.Vector3, rotation: THREE.Quaternion) {
    const original = { parent: rider.parent, position: rider.position.clone(), rotation: rider.quaternion.clone() };
    this.rider = rider;
    this.car.add(rider);
    rider.position.copy(position);
    rider.quaternion.copy(rotation);
    this.returnRider = () => {
      rider.removeFromParent();
      original.parent?.add(rider);
      rider.position.copy(original.position);
      rider.quaternion.copy(original.rotation);
    };
  }

  seatedPose() {
    const rider = this.rider;
    return rider && { position: rider.position.clone(), rotation: rider.quaternion.clone() };
  }

  private roof(car: THREE.Object3D, out = new THREE.Vector3()) {
    return car.localToWorld(out.set(0, this.roofHeight, 0));
  }

  private asphalt() {
    // At the crest, both worlds share the same road cross-section beside the car.
    const x = this.chaseCenter.x, side = x > 0 ? -1 : 1;
    return point(0, x + side * (this.carHalfWidth + 0.65));
  }

  get hasSeatedPlayer() { return !!this.rider; }

  setTier(tier: RoadTier) {
    this.tier = tier;
    if (tier === "lite") return;
    this.ranges.enrich();
    this.dust.mesh.removeFromParent();
    this.dust.dispose();
    this.dust = new SoftPuffs(RICH_DUST, ROAD_LOOK.dust, 0.36, true);
    this.scene.add(this.dust.mesh);
    const material = this.sky.mesh.material;
    material.uniforms.noonHeat = this.noonHeat;
    // Shape the warm horizon and its glow in the dome's own pass.
    material.fragmentShader = material.fragmentShader.replace(
      "col = mix(col, zenith, smoothstep(0.06, 0.42, e));",
      "col = mix(col, zenith, smoothstep(0.025, 0.58, e));",
    ).replace(
      "col += haloColor * flash * 0.07;",
      "col += haloColor * (flash * 0.07 + 0.15 * exp(-abs(e - sunDir.y) * 16.0) * wide);",
    ).replace(
      "uniform float streaks, flash, ridges, drift, alpha;", "uniform float streaks, flash, ridges, drift, alpha, noonHeat;",
    ).replace(
      "gl_FragColor = vec4(col, alpha);", `float hotAir = 1.0 - smoothstep(0.002, 0.025, abs(e - 0.012 - 0.002 * sin(turn * 125.66 + drift * 185.0)));
        gl_FragColor = vec4(mix(col, horizon, noonHeat * 0.24 * hotAir), alpha);`,
    );
    material.needsUpdate = true;
    this.blendTownLight(this.seam ? 1 : 0);
  }

  get motionReduced() { return !!this.reducedMotion?.matches; }

  get windPace() { return Math.max(this.chaseMotion.pace, this.chaseMotion.hurry ?? 0); }
  get streakEnvelope() { return this.streakGlow; }
  get boostEnvelope() { return this.chaseMotion.boost; }
  get streakCount() { return this.wind.count; }
  get surfaceStreakCount() { return this.wind.surfaceCount; }
  get roadTier() { return this.tier; }
  get visibleGhost() { return this.ghost.visible; }

  departureDebug() { return this.continuity; }

  /** The right gate at `s`, passed in `lane`, painted `paint`. */
  celebrate(time: number, s: number, lane: number, paint = "#ffd166", finish = false) {
    if (finish) this.sky.pulse();
    this.joy = { time, s, lane, paint: new THREE.Color(paint), finish };
  }

  /** The timer is the time of day: 0 as the run starts, 1 as it ends. */
  markMiss(time: number, lane: number) { this.miss = { time, lane }; }

  private daylight(day: number) {
    if (Math.abs(day - this.day) < 0.004) return;
    this.day = day;
    this.sky.blend(day);
    this.blendTownLight(this.seam ? 1 - THREE.MathUtils.smoothstep(this.seam.age, 0, 3) : 0);
  }

  private blendTownLight(mix: number) {
    const sky = this.sky;
    this.fog.color.copy(sky.haze);
    this.sun.color.copy(sky.light);
    this.sun.intensity = sky.lightPower;
    this.fill.color.copy(sky.fillSky);
    this.fill.groundColor.copy(sky.fillGround);
    this.fill.intensity = sky.fill;
    this.ranges.light(sky.haze, sky.light, sky.mesh.material.uniforms.ridgeNear.value, sky.mesh.material.uniforms.ridgeFar.value);
    this.clouds.material.color.copy(sky.cloud);
    this.ranges.mesh.material.uniforms.opacity.value = 1 - mix;
    this.ranges.mesh.visible = mix < 1;
    this.clouds.visible = this.tier === "rich" && mix < 1;
    this.clouds.material.opacity = 1 - mix;
    const town = this.town;
    if (town) {
      if (sky.mesh.material.uniforms.townMix) sky.mesh.material.uniforms.townMix.value = mix;
      this.fog.near = THREE.MathUtils.lerp(100, EXIT_HAZE.near, mix);
      this.fog.far = THREE.MathUtils.lerp(298, EXIT_HAZE.far, mix);
      if (town.fog) this.fog.color.lerp(town.fog.color, mix);
      this.sun.color.lerp(town.sun.color, mix);
      this.sun.intensity = THREE.MathUtils.lerp(this.sun.intensity, town.sun.intensity, mix);
      this.sun.position.set(-40, 62, 34).lerp(this.townSun.copy(town.sun.position).sub(town.sun.target.position).applyQuaternion(this.localRotation), mix);
      this.fill.color.lerp(town.hemi.color, mix);
      this.fill.groundColor.lerp(town.hemi.groundColor, mix);
      this.fill.intensity = THREE.MathUtils.lerp(this.fill.intensity, town.hemi.intensity, mix);
      this.scene.environmentIntensity = town.environmentIntensity * mix;
    }
    this.dust.tint.set(ROAD_LOOK.dust).lerp(TYRE_SMOKE, this.smoke).multiply(sky.cloud);
  }

  private raiseDust(s: number, lateral: number, lift: number, drift: boolean, landed: boolean,
    boost: boolean, pace: number, dt: number) {
    const rich = this.tier === "rich";
    this.smoke = THREE.MathUtils.lerp(this.smoke, drift ? 1 : 0, 1 - Math.exp(-dt * 8));
    this.dust.tint.set(ROAD_LOOK.dust).lerp(TYRE_SMOKE, this.smoke).multiply(this.sky.cloud);
    this.puffIn -= dt;
    const hard = drift || landed || boost;
    if ((hard || pace > 0.85) && (this.puffIn <= 0 || landed || boost) && lift < 0.19) {
      const size = landed ? 0.36 : hard ? 0.31 : 0.19;
      this.puffIn = hard ? (rich ? 0.055 : 0.10) : rich ? 0.24 : 0.38;
      const pairs = (landed || boost) && rich ? 2 : 1;
      for (let i = 0; i < pairs; i++) for (let side = -1; side <= 1; side += 2) {
        point(s - this.carRear - 0.35 - i * 0.42, lateral + side * this.carHalfWidth * 0.87, 0.14, tyrePosition);
        tyreVelocity.set(side * (boost ? 2.5 : hard ? 0.9 : 0.14), hard ? 0.18 : 0.08, hard ? 1.2 : 0.56);
        this.dust.emit(tyrePosition, size, hard ? 0.31 : 0.23, tyreVelocity, hard ? 0.63 : 0.44);
      }
    }
    this.dust.update(dt);
  }

  private throwPaper(time: number) {
    const joy = this.joy;
    const age = joy ? (time - joy.time) / (joy.finish ? 0.77 : 0.43) : 1;
    if (!joy || age >= 1 || age < 0) {
      this.joy = undefined;
      this.burst.visible = false;
      this.burst.count = 0;
      return;
    }
    const fresh = this.burst.count === 0;
    const count = joy.finish ? FINISH_PAPER : GATE_PAPER;
    const x = laneOffset(joy.lane);
    const fade = 1 - THREE.MathUtils.smoothstep(age, 0.44, 1);
    for (let i = 0; i < count; i++) {
      const a = i * 2.399, b = (i * 0.618) % 1, side = i % 2 ? 1 : -1;
      const depth = joy.s + 1 + age * (joy.finish ? 5 + b * 7 : 3 + b * 6);
      point(depth, x + side * (1.38 + age * (0.6 + b)),
        0.48 + Math.sin(Math.PI * age) * (0.65 + b * (joy.finish ? 2.1 : 0.9)), dummy.position);
      dummy.rotation.set(a + age * 9, a * 1.7 + age * 6, age * 8 + i);
      const size = (0.09 + 0.10 * b) * fade * (joy.finish ? 1.5 : 1);
      dummy.scale.set(size * 0.54, size, 1);
      dummy.updateMatrix();
      this.burst.setMatrixAt(i, dummy.matrix);
      if (fresh) this.burst.setColorAt(i, i % 3 ? paperColour.copy(joy.paint).lerp(WHITE, 0.35) : paperColour.set(CONFETTI[Math.floor(i / 3) % CONFETTI.length]));
    }
    this.burst.count = count;
    this.burst.visible = true;
    this.burst.instanceMatrix.needsUpdate = true;
    if (fresh && this.burst.instanceColor) this.burst.instanceColor.needsUpdate = true;
  }

  passenger(root: THREE.Object3D) { this.car.add(root); }

  pose(car: RoadCar, ghost: Pose | undefined, time: number, dt: number, streak = 0, cruise = 21, boostHit = false) {
    const { s, x: lateral, height: lift, yaw, wobble, speed } = car;
    this.wheel = car;
    const boost = car.boost > 0;
    point(s, lateral, lift, this.chaseCenter);
    this.car.position.copy(this.chaseCenter);
    this.car.position.x += Math.sin(time * 29) * wobble * 0.23;
    const lean = this.motionReduced ? 0 : car.lean;
    this.car.rotation.set(lift * -0.095, course(s) + yaw, lean + Math.sin(time * 27) * wobble * 0.11);
    this.squash = car.landed ? 0.12 : Math.max(0, this.squash - dt);
    this.car.scale.y = this.baseCarYScale * (1 - 0.145 * this.squash / 0.12);
    if (this.seam) this.seam.age += dt;
    point(s, lateral, 0.043, this.shadow.position);
    this.shadow.rotation.y = this.car.rotation.y;
    this.shadow.material.uniforms.opacity.value = 0.58 / (1 + lift * 2.5);

    this.ghost.visible = !!ghost && Math.abs(ghost[0] - s) < 105;
    if (ghost && this.ghost.visible) {
      point(ghost[0], ghost[1], ghost[2] + 0.06, this.ghost.position);
      this.ghost.rotation.y = course(ghost[0]) + ghost[3];
    }
    const ignition = boostHit || boost && !this.wasBoosting;
    const pace = THREE.MathUtils.clamp((Math.min(speed, cruise) - 21) / 10, 0, 1);
    if (dt > 0) this.raiseDust(s, lateral, lift, car.drifting, car.landed, ignition, pace, dt);
    this.braking = car.braking;
    const glow = streak >= 8 ? 1 : streak >= 5 ? 0.66 : streak >= 3 ? 0.33 : 0;
    this.streakGlow = THREE.MathUtils.lerp(this.streakGlow, glow, 1 - Math.exp(-dt / 0.28));
    this.sky.update(dt, this.camera.position);
    this.ranges.update(s);
    spinCarWheels(this.car, this.model, speed * dt);
    if (ignition) {
      this.boostPunch = 0.25;
      this.exhaustFrames = 2;
      this.slungThisBoost = false;
    }
    if ((boost || ignition) && pace >= 0.85 && !this.slungThisBoost) {
      this.slingshotAge = 0;
      this.slungThisBoost = true;
    }
    if (car.landed) {
      this.landingAge = 0;
      this.landingSide = Math.sign(Math.abs(yaw) > 0.025 ? yaw : -roadBendYaw(s, pace, 0)) || 1;
    }
    if (car.hit) this.hitThud = 0.19;
    this.wasBoosting = boost;
    this.boostLens = THREE.MathUtils.clamp(this.boostLens + dt / (boost ? 0.18 : -0.9), 0, 1);
    this.chaseMotion.boost = THREE.MathUtils.smoothstep(this.boostLens, 0, 1);
    this.chaseMotion.hurry = car.hurryFeel;
    this.chaseMotion.pace = pace;
    this.chaseMotion.lift = lift;
    this.chaseMotion.steer = -yaw / ROAD_STEER_YAW;
    this.chaseMotion.punch = this.boostPunch / 0.25;
    this.chaseMotion.hit = this.hitThud / 0.19;
    this.chaseMotion.slingshot = roadSlingshot(this.slingshotAge);
    this.chaseMotion.landingRoll = this.landingSide * Math.sin(Math.PI * THREE.MathUtils.clamp(this.landingAge / 0.24, 0, 1));
    this.slingshotAge = Math.min(SLINGSHOT_END, this.slingshotAge + dt);
    this.landingAge = Math.min(0.24, this.landingAge + dt);
    this.boostPunch = Math.max(0, this.boostPunch - dt);
    this.hitThud = Math.max(0, this.hitThud - dt);
    this.cameraMotion.distance = s;
    this.cameraMotion.time = time;
    this.cameraMotion.dt = dt;
    this.cameraMotion.speed = speed;
    // The clouds keep their place in the sky and drift a little.
    if (this.tier === "rich") {
      this.clouds.position.set(Math.sin(time * 0.02) * 14, 0, -s * 0.985);
    }
  }

  stream(track: Track, s: number, time: number, propsChanged = false) {
    this.daylight(time / DRIVE_SECONDS);
    if (IS_CINEMATIC) track.setBare(this.preparing || !!this.film?.ready);
    const changed = track.stream(s);
    this.track = track;
    const opening = track.pieces.get(0), color = opening?.mesh.geometry.getAttribute("color") as THREE.BufferAttribute | undefined;
    if (time === 0 && opening && color) {
      this.vergeFade = { color, original: (color.array as Float32Array).slice(0, opening.vergeVertices * 3),
        count: opening.vergeVertices };
      if (!this.town) this.fadeVerge(VERGE_FADE_SECONDS);
    }
    this.props.update(track, changed, propsChanged);
  }

  private fadeVerge(age: number) {
    if (!this.vergeFade || age === 0) return;
    const { color, original, count } = this.vergeFade;
    const mix = THREE.MathUtils.smoothstep(age, 0, VERGE_FADE_SECONDS);
    const { r, g, b } = VERGE_SAND;
    for (let v = 0; v < count; v++) color.setXYZ(v,
      THREE.MathUtils.lerp(original[3 * v], r, mix),
      THREE.MathUtils.lerp(original[3 * v + 1], g, mix),
      THREE.MathUtils.lerp(original[3 * v + 2], b, mix));
    color.clearUpdateRanges();
    color.addUpdateRange(0, count * 3);
    color.needsUpdate = true;
    if (mix === 1) this.vergeFade = undefined;
  }

  startDrive(car: RoadCar, time: number) {
    this.driving = true;
    if (ROAD_EDITION.id === "maple-harbor") this.sky.loadPainted(this.tier === "lite");
    this.pose(car, undefined, time, 0);
  }

  render(renderer: Pick<THREE.WebGLRenderer, "render">, width: number, height: number, gate: Gate | undefined, feel?: SpeedFeel,
    approach?: GatePacer, passing?: Gate) {
    const { distance, time, dt } = this.cameraMotion;
    this.car.updateMatrix();
    this.worldCorners.forEach((corner, i) => corner.copy(this.carCorners[i]).applyMatrix4(this.car.matrix));
    this.chaseMotion.reduced = feel?.reducedMotion ?? this.motionReduced;
    if (this.tier === "rich") {
      this.noonHeat.value = this.chaseMotion.reduced ? 0 : 1 - THREE.MathUtils.smoothstep(this.day, 0.20, 1 / 3);
      this.ranges.shimmer(time, 0.40 * this.noonHeat.value);
    }
    this.chase.update(this.camera, this.chaseCenter, distance, this.chaseMotion, time, dt,
      width, height, this.carHalfWidth, this.carRear, this.roofHeight, this.driving ? this.worldCorners : undefined);
    let vibration = this.chase.shakeY;
    this.shakeAmplitude = this.chase.shakeAmplitude;
    this.speedFovDelta = this.chase.speedFovDelta;
    const seam = this.seam;
    if (seam) {
      // Once the inherited cues are removed, fresh road feedback supplies any returning motion.
      if (this.chaseMotion.reduced) seam.speedSuppressed = true;
      // Preserve the town shot on the briefing. Starting play cuts directly to the normal chase.
      if (!this.driving) {
        this.camera.copy(seam.camera, false);
        this.speedFovDelta = seam.fovDelta;
        if (seam.speedSuppressed && (seam.fovDelta || seam.vibration)) {
          this.camera.fov -= seam.fovDelta;
          this.camera.updateProjectionMatrix();
          this.camera.position.y -= seam.vibration;
          this.camera.updateMatrixWorld(true);
          this.speedFovDelta = 0;
        }
        this.shakeAmplitude = vibration = 0;
      }
      this.blendTownLight(1 - THREE.MathUtils.smoothstep(seam.age, 0, 3));
      this.fadeVerge(seam.age);
      if (seam.age >= 3) this.seam = undefined;
    }
    if (vibration) {
      // Apply the final vertical translation after framing, with the look direction already set.
      this.camera.position.y += vibration;
      this.camera.updateMatrixWorld(true);
    }
    const motion = this.chaseMotion;
    this.wind.update(this.camera, this.car, distance, motion.pace, Math.max(motion.boost, motion.hurry ?? 0), this.tier,
      this.streakGlow, this.braking, this.exhaustFrames > 0, this.sky.light, this.carHalfWidth, this.carRear, motion.reduced, motion.hurry);
    this.exhaustFrames = Math.max(0, this.exhaustFrames - 1);
    this.throwPaper(time);
    // Finalize the lens and pose once before gate fading, rendering and overlay projection.
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
    gate?.present(this.camera, this.cameraMotion.speed);
    passing?.present(this.camera, this.cameraMotion.speed);
    this.sky.mesh.position.copy(this.camera.position);
    // (while the other way of drawing gets ready the last picture of the town stays on)
    if (!this.film?.draw(renderer as THREE.WebGLRenderer, gate, passing) && !this.preparing) {
      gate?.shape();
      passing?.shape();
      renderer.render(this.scene, this.camera);
    }
    const points = roadPointsAnchor.node;
    if (points && this.joy) {
      const at = this.pointsProjection.copy(this.chaseCenter);
      at.y += this.roofHeight + 0.18;
      at.project(this.camera);
      points.style.transform = `translate3d(${(1 + at.x) * width / 2}px,${(1 - at.y) * height / 2}px,0)`;
    }
    const mark = roadMissAnchor.node, miss = this.miss;
    if (mark && miss && time - miss.time < 0.40) {
      const at = point(distance + 7, laneOffset(miss.lane), 0.76, this.pointsProjection).project(this.camera);
      const x = THREE.MathUtils.clamp((1 + at.x) * width / 2, 22, width - 22);
      const y = THREE.MathUtils.clamp((1 - at.y) * height / 2, height * 0.38, height * 0.64);
      mark.style.transform = `translate3d(${x}px,${y}px,0)`;
      mark.style.visibility = "visible";
    } else if (mark) mark.style.visibility = "hidden";
    const preview = gate && approach?.preview && { id: gate.id, clock: approach.preview, canChoose: approach.canChoose };
    const presentation = (preview || passing) ? { preview, passing: passing && { id: passing.id, faces: passing.faces() } } : undefined;
    boardFaces.road.draw(this.camera, width, height, gate?.id, gate?.faces(), !!gate && !gate.crossed, this.chaseMotion.reduced, time, presentation);
    if (seam?.reference && !this.driving) {
      const town = seam.reference;
      const road = departureFrame(this.car, seam.rider, this.camera, this.roof(this.car), this.asphalt(), width, height);
      new THREE.Vector3().fromArray(road.car).applyMatrix4(this.exit.toTown).toArray(road.car);
      new THREE.Vector3().fromArray(road.rider).applyMatrix4(this.exit.toTown).toArray(road.rider);
      new THREE.Vector3().fromArray(road.camera).applyMatrix4(this.exit.toTown).toArray(road.camera);
      new THREE.Quaternion().fromArray(road.carRotation).premultiply(this.exit.rotation).toArray(road.carRotation);
      new THREE.Quaternion().fromArray(road.rotation).premultiply(this.exit.rotation).toArray(road.rotation);
      this.continuity = { town, road };
      seam.reference = undefined;
    }
  }

  carFraming() {
    const projected = this.worldCorners.map((corner) => corner.clone().project(this.camera));
    return {
      left: (1 + Math.min(...projected.map((p) => p.x))) * 0.5,
      right: (1 + Math.max(...projected.map((p) => p.x))) * 0.5,
      top: (1 - Math.max(...projected.map((p) => p.y))) * 0.5,
      bottom: (1 - Math.min(...projected.map((p) => p.y))) * 0.5,
      width: (Math.max(...projected.map((p) => p.x)) - Math.min(...projected.map((p) => p.x))) * 0.5,
      horizon: this.settleFraming().horizonY,
    };
  }

  settleFraming() {
    const { roof, width, horizonY } = projectedCar(this.camera, this.roof(this.car), this.worldCorners);
    return { roofY: (1 - roof.y) / 2, chassisWidth: width / 2, horizonY: (1 - horizonY) / 2 };
  }

  dispose() {
    void this.filming?.then((film) => film?.dispose());
    this.returnRider?.();
    this.scene.clear();
    this.sky.dispose();
    this.ranges.dispose();
    this.dust.dispose();
    this.burst.geometry.dispose();
    this.burst.material.dispose();
    this.burst.dispose();
    this.clouds.geometry.dispose();
    this.clouds.material.dispose();
    this.clouds.dispose();
    this.props.dispose();
    for (const geometry of this.geometries) geometry.dispose();
    for (const geometry of this.ghostGeometries) geometry.dispose();
    for (const material of this.ghostMaterials) material.dispose();
    this.bumperMaterial?.dispose();
    this.gateMaterial.dispose();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
    this.wind.dispose();
  }
}
