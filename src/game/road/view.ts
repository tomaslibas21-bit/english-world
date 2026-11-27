import { boardFaces } from "../kit/boardFaces";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { spinCarWheels, type CarModelEntry } from "../world/carModels";
import { OpenSky } from "../kit/openSky";
import { SoftPuffs } from "../kit/puffs";
import { EXIT_HAZE, exitPostTops, exitRotation, exitToTown, townToExit } from "../world/roadExit";
import { colourMerge } from "../world/util";
import { course, firstPole, laneOffset, point, ROAD_HALF, type Track } from "./track";
import { gateSilhouetteTop, type Gate } from "./gates";
import { ROAD_LOOK } from "./look";
import { Props } from "./props";
import { Ranges } from "./ranges";
import { DRIVE_SECONDS, FIRST_GATE } from "./run";
import { projectedCar, RoadChase, type ChaseMotion } from "./chase";
import type { SpeedFeel } from "../rides/speedFeel";
import type { Pose } from "./ghost";
import type { RoadCar } from "./steering";
import { RoadWind } from "./wind";
import { roadPointsAnchor } from "./store";
import type { RoadTier } from "./tier";

const tyrePosition = new THREE.Vector3();
const tyreVelocity = new THREE.Vector3();
const TYRE_SMOKE = new THREE.Color("#ded7cb");
const paperPoints = Array.from({ length: 4 }, () => new THREE.Vector3());
const paperCorners = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
const paperColour = new THREE.Color();
const paperEye = new THREE.Vector3();

function paperPixelEdge(camera: THREE.PerspectiveCamera, scale: number, width: number, height: number) {
  for (let i = 0; i < 4; i++) paperPoints[i].set(paperCorners[i][0] * scale, paperCorners[i][1] * scale, 0)
    .applyQuaternion(dummy.quaternion).add(dummy.position).project(camera);
  let longest = 0;
  for (let i = 0; i < 4; i++) {
    const p = paperPoints[i], q = paperPoints[(i + 1) % 4];
    longest = Math.max(longest, Math.hypot((p.x - q.x) * width / 2, (p.y - q.y) * height / 2));
  }
  return longest;
}

const dummy = new THREE.Object3D();

function copyCar(source: THREE.Object3D) {
  const car = source.clone(true);
  const geometry = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  car.traverse((part) => {
    const mesh = part as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (!geometry.has(mesh.geometry)) geometry.set(mesh.geometry, mesh.geometry.clone());
    mesh.geometry = geometry.get(mesh.geometry)!;
    mesh.castShadow = mesh.receiveShadow = false;
  });
  car.visible = true;
  car.rotation.order = "YXZ";
  return { car, geometry };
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
const BURST = 44;
const CONFETTI = ["#ffd166", "#76ffda", "#ff8a5c"];
const ROAD_CAMERA_SECONDS = 1.6;
const VERGE_FADE_SECONDS = 0.75;
const LOCAL_ROTATION = exitRotation.clone().invert();
export type RoadEnvironment = {
  sky: THREE.Mesh; fog: THREE.Fog | null; sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight; environment: THREE.Texture | null; environmentIntensity: number; exitHills?: THREE.Mesh;
};

function departureFrame(car: THREE.Object3D, rider: THREE.Object3D, camera: THREE.PerspectiveCamera,
  roof: THREE.Vector3, asphalt: THREE.Vector3, width: number, height: number, toTown = false) {
  const pixel = (p: THREE.Vector3) => {
    const projected = p.clone().project(camera);
    return [(projected.x + 1) * width / 2, (1 - projected.y) * height / 2];
  };
  const shared = (p: THREE.Vector3) => pixel(toTown ? p.clone().applyMatrix4(exitToTown) : p);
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
  private car: THREE.Object3D;
  private ghost: THREE.Object3D;
  private shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 20),
    new THREE.MeshBasicMaterial({ color: "#423833", opacity: 0.27, transparent: true, depthWrite: false }));
  private wind = new RoadWind();
  private braking = false;
  private exhaustFrames = 0;
  private streakGlow = 0;
  private squash = 0;
  private tier: RoadTier = "lite";
  private sky = new OpenSky(700, ROAD_LOOK.sky, ROAD_LOOK.sunAzimuth);
  private ranges = new Ranges(ROAD_LOOK.rock);
  private clouds = makeClouds();
  private sun = new THREE.DirectionalLight("#ffffff", 2);
  private fill = new THREE.HemisphereLight("#ffffff", "#ffffff", 1.3);
  private fog = new THREE.Fog("#ffffff", 100, 298);
  // Dust the tyres lift when they bite.
  private dust = new SoftPuffs(DUST, ROAD_LOOK.dust, 0.5, true);
  private puffIn = 0;
  private smoke = 0;

  // The right gate: paper flies up from its lane and a ring of light runs out along the road.
  private burst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), BURST + 1);
  private joy?: { time: number; s: number; lane: number; paint: THREE.Color; flashAt?: number };
  private day = -1;
  private readonly pointsProjection = new THREE.Vector3();
  private geometries: Iterable<THREE.BufferGeometry>;
  private ghostGeometries: THREE.BufferGeometry[] = [];
  private ghostMaterials: THREE.Material[] = [];
  readonly models: Promise<void>;
  private readonly chase = new RoadChase();
  private readonly reducedMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  private readonly roofHeight: number;
  private readonly carHalfWidth: number;
  private readonly carRear: number;
  private readonly roofWorld = new THREE.Vector3();
  private readonly carCorners: THREE.Vector3[];
  private readonly worldCorners: THREE.Vector3[];
  private town?: RoadEnvironment;
  private rider?: THREE.Object3D;
  private returnRider?: () => void;
  private seam?: {
    age: number; camera: THREE.PerspectiveCamera; carRotation: THREE.Quaternion;
    carY: number; rider: THREE.Object3D; reference?: DepartureFrame; framing?: ReturnType<typeof projectedCar>;
    fovDelta: number; vibration: number; speedSuppressed?: boolean;
  };
  private continuity?: { town: DepartureFrame; road: DepartureFrame };
  private vergeFade?: { color: THREE.BufferAttribute; original: Float32Array; count: number };
  private chaseCenter = new THREE.Vector3();
  private readonly cameraMotion = { distance: 0, time: 0, dt: 0 };
  private readonly blendedCarRotation = new THREE.Quaternion();
  private readonly townSun = new THREE.Vector3();
  private readonly chaseMotion: ChaseMotion = { pace: 0, boost: 0, lift: 0, steer: 0, punch: 0, hit: 0, reduced: false };
  private boostLens = 0;
  private wasBoosting = false;
  private boostPunch = 0;
  private hitThud = 0;
  private wobble = 0;
  private readonly baseCarYScale: number;
  speedFovDelta = 0;
  shakeAmplitude = 0;

  constructor(mesh: THREE.Object3D, size: { width: number; length: number }, private model: CarModelEntry, exitHills?: THREE.Mesh) {
    this.scene.fog = this.fog;
    this.sun.position.set(-40, 62, 34);
    this.burst.frustumCulled = false;
    this.burst.count = 0;
    this.burst.visible = false;
    this.burst.renderOrder = 3;
    this.scene.add(this.sky.mesh, this.ranges.mesh, this.clouds, this.sun, this.fill, this.props.group, this.dust.mesh, this.burst);
    if (exitHills) {
      const hills = exitHills.clone(false);
      hills.applyMatrix4(townToExit);
      hills.receiveShadow = false;
      this.scene.add(hills);
    }
    this.daylight(0);
    const { car, geometry } = copyCar(mesh);
    this.car = car;
    this.baseCarYScale = car.scale.y;
    car.position.set(0, 0, 0);
    car.rotation.set(0, 0, 0);
    const { min, max } = new THREE.Box3().setFromObject(car);
    this.roofHeight = max.y;
    this.carHalfWidth = (max.x - min.x) / 2;
    this.carRear = -min.z;
    this.carCorners = [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z]
      .map((z) => new THREE.Vector3(x, y, z))));
    this.worldCorners = this.carCorners.map((corner) => corner.clone());
    this.geometries = geometry.values();
    this.ghost = new THREE.Group();
    const ghostParts = new Map<THREE.Material, THREE.BufferGeometry[]>();
    car.updateMatrixWorld(true);
    car.traverse((part) => {
      const mesh = part as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
      if (!mesh.isMesh || !mesh.visible || Array.isArray(mesh.material)) return;
      const pieces = ghostParts.get(mesh.material) ?? [];
      ghostParts.set(mesh.material, pieces);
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
    this.shadow.geometry.rotateX(-Math.PI / 2).scale(size.width * 0.6, 1, size.length * 0.52);
    this.scene.add(this.shadow, car, this.ghost, this.wind.mesh);
    this.models = this.props.loadModels();
    this.clouds.material.transparent = true;
  }

  prepareDeparture(town: RoadEnvironment) {
    this.town = town;
    const material = town.sky.material;
    if (material instanceof THREE.ShaderMaterial) this.sky.inheritTown(material, new THREE.Matrix3().setFromMatrix4(exitToTown));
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
    localCamera.position.applyMatrix4(townToExit);
    localCamera.quaternion.premultiply(LOCAL_ROTATION);
    localCamera.updateMatrixWorld(true);
    this.car.position.setFromMatrixPosition(source.matrixWorld).applyMatrix4(townToExit);
    this.car.quaternion.copy(source.getWorldQuaternion(new THREE.Quaternion())).premultiply(LOCAL_ROTATION);
    this.model.wheelNodes.forEach((name) => {
      const current = source.getObjectByName(name), road = this.car.getObjectByName(name);
      if (current && road) road.quaternion.copy(current.quaternion);
    });
    this.chaseCenter.copy(this.car.position);
    this.chase.openingRoadRoom = this.roofHeight >= 1.6;
    this.car.updateMatrixWorld(true);
    const reference = departureFrame(source, rider, townCamera, this.roof(source), this.asphalt(), width, height, true);
    const position = this.car.worldToLocal(rider.getWorldPosition(new THREE.Vector3()).applyMatrix4(townToExit));
    const rotation = rider.getWorldQuaternion(new THREE.Quaternion()).premultiply(LOCAL_ROTATION)
      .premultiply(this.car.quaternion.clone().invert());
    this.seatPlayer(rider, position, rotation);
    this.seam = { age: 0, camera: localCamera,
      fovDelta: camera.fov - (feel?.baseFov ?? camera.fov), vibration: feel?.townVibration ?? 0,
      carRotation: this.car.quaternion.clone(), carY: this.car.position.y, rider, reference };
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
    this.dust = new SoftPuffs(RICH_DUST, ROAD_LOOK.dust, 0.5, true);
    this.scene.add(this.dust.mesh);
    const material = this.sky.mesh.material;
    // Shape the warm horizon and its glow in the dome's own pass.
    material.fragmentShader = material.fragmentShader.replace(
      "col = mix(col, zenith, smoothstep(0.06, 0.42, e));",
      "col = mix(col, zenith, smoothstep(0.025, 0.58, e));",
    ).replace(
      "col += haloColor * flash * 0.07;",
      "col += haloColor * (flash * 0.07 + 0.15 * exp(-abs(e - sunDir.y) * 16.0) * wide);",
    );
    material.needsUpdate = true;
    this.blendTownLight(this.seam ? 1 : 0);
  }

  get motionReduced() { return !!this.reducedMotion?.matches; }

  get windPace() { return this.chaseMotion.pace; }
  get boostEnvelope() { return this.chaseMotion.boost; }
  get streakCount() { return this.wind.count; }
  get roadTier() { return this.tier; }
  get visibleGhost() { return this.ghost.visible; }

  departureDebug() { return this.continuity; }

  /** The right gate at `s`, passed in `lane`, painted `paint`. */
  celebrate(time: number, s: number, lane: number, paint = "#ffd166", flashAt?: number) {
    this.sky.pulse();
    this.joy = { time, s, lane, paint: new THREE.Color(paint), flashAt };
  }

  /** The timer is the time of day: 0 as the run starts, 1 as it ends. */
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
    this.ranges.light(sky.haze, sky.light);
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
      this.sun.position.set(-40, 62, 34).lerp(this.townSun.copy(town.sun.position).sub(town.sun.target.position).applyQuaternion(LOCAL_ROTATION), mix);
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
    if ((this.puffIn <= 0 || landed || boost) && lift < 0.22) {
      const hard = drift || landed || boost || this.wobble > 0.2;
      const size = landed ? 0.96 : hard ? 0.72 : 0.27 + pace * 0.18;
      this.puffIn = hard ? (rich ? 0.052 : 0.092) : rich ? 0.12 : 0.28;
      const pairs = landed || boost ? 2 : 1;
      for (let i = 0; i < pairs; i++) for (let side = -1; side <= 1; side += 2) {
        point(s - 1.45 - i * 0.52, lateral + side * this.carHalfWidth * 0.88, 0.22, tyrePosition);
        tyreVelocity.set(side * (boost ? 3.4 : hard ? 1.12 : 0.22), hard ? 0.75 : 0.48, hard ? 2.2 : 0.9);
        this.dust.emit(tyrePosition, size, hard ? 0.72 : 0.53, tyreVelocity, hard ? 1.65 : 1.25);
      }
    }
    this.dust.update(dt);
  }

  private throwPaper(time: number, width: number, height: number) {
    const joy = this.joy;
    const age = joy ? (time - joy.time) / 1.05 : 1;
    if (!joy || age >= 1 || age < 0) {
      if (joy) this.joy = undefined;
      this.burst.visible = false;
      this.burst.count = 0;
      return;
    }
    const fresh = this.burst.count === 0;
    const colour = paperColour;
    const x0 = laneOffset(joy.lane), out = 1 - (1 - age) ** 3;
    for (let i = 0; i < BURST; i++) {
      if (i < 16) {
        // A ring of dashes on the asphalt, running out from under the arch.
        const angle = i / 16 * Math.PI * 2, reach = 1.2 + out * 9.5;
        point(joy.s + Math.cos(angle) * reach + age * 7, x0 + Math.sin(angle) * reach * 0.62, 0.09, dummy.position);
        dummy.rotation.set(-Math.PI / 2, 0, -angle + Math.PI / 2);
        dummy.scale.set(0.22, (1.6 - age) * 1.0, 1).multiplyScalar(1 - age * age);
        if (fresh) colour.copy(joy.paint).lerp(WHITE, 0.35);
      } else {
        // Paper from the two posts of the arch: up and out, then fluttering down beside the car as it pulls away.
        const j = i - 16, a = j * 2.399, b = (j * 0.618) % 1, side = j % 2 ? 1 : -1;
        const rise = 2.2 + (j % 5) * 0.8;
        point(joy.s + 1 + age * (12 + b * 9), x0 + side * (1.8 + (0.6 + b * 2.9) * out),
          0.9 + rise * 1.7 * age - 4.6 * age * age + Math.sin(a) * 0.3, dummy.position);
        dummy.rotation.set(a + age * (7 + j % 4), a * 1.7 + age * 5, age * 9 + j);
        const depth = -paperEye.copy(dummy.position).applyMatrix4(this.camera.matrixWorldInverse).z;
        let scale = (0.42 + (j % 3) * 0.13) * Math.min(1, (1 - age) * 3.2) * THREE.MathUtils.smoothstep(depth, 2, 5);
        if (scale && paperPixelEdge(this.camera, scale, width, height) > 18) {
          let low = 0, high = scale;
          for (let step = 0; step < 8; step++) {
            const mid = (low + high) / 2;
            if (paperPixelEdge(this.camera, mid, width, height) <= 18) low = mid;
            else high = mid;
          }
          scale = low;
        }
        dummy.scale.setScalar(scale);
        if (fresh && j % 3 === 0) colour.set(CONFETTI[(j / 3 | 0) % 3]);
        else if (fresh) colour.copy(joy.paint).lerp(WHITE, j % 3 === 1 ? 0 : 0.45);
      }
      dummy.updateMatrix();
      this.burst.setMatrixAt(i, dummy.matrix);
      if (fresh) this.burst.setColorAt(i, colour);
    }
    this.burst.count = BURST;
    if (joy.flashAt !== undefined && age < 0.58) {
      const fade = 1 - age / 0.58;
      point(joy.flashAt, x0, 0.071, dummy.position);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(3.58, 12 * fade, 1);
      dummy.updateMatrix();
      this.burst.setMatrixAt(BURST, dummy.matrix);
      this.burst.setColorAt(BURST, colour.copy(joy.paint).multiplyScalar(fade * 0.68));
      this.burst.count++;
    }
    this.burst.visible = true;
    this.burst.instanceMatrix.needsUpdate = true;
    if (this.burst.instanceColor) this.burst.instanceColor.needsUpdate = true;
  }

  passenger(root: THREE.Object3D) { this.car.add(root); }

  pose(car: RoadCar, ghost: Pose | undefined, time: number, dt: number, streak = 0, cruise = 21, boostHit = false) {
    const { s, x: lateral, height: lift, yaw: steer, wobble, speed } = car;
    const boost = car.boost > 0;
    point(s, lateral, lift, this.chaseCenter);
    this.car.position.copy(this.chaseCenter);
    this.car.position.x += Math.sin(time * 29) * wobble * 0.23;
    this.car.rotation.set(lift * -0.095, course(s) + steer,
      THREE.MathUtils.clamp(steer * 0.29, -0.13, 0.13) + Math.sin(time * 27) * wobble * 0.11);
    this.squash = car.landed ? 0.12 : Math.max(0, this.squash - dt);
    this.car.scale.y = this.baseCarYScale * (1 - 0.145 * this.squash / 0.12);
    if (this.seam) {
      const seam = this.seam;
      seam.age += dt;
      const mix = THREE.MathUtils.smoothstep(seam.age, 0, ROAD_CAMERA_SECONDS);
      this.car.position.y += seam.carY * (1 - mix);
      this.car.quaternion.copy(this.blendedCarRotation.copy(seam.carRotation).slerp(this.car.quaternion, mix));
    }
    point(s, lateral, 0.045, this.shadow.position);
    this.shadow.rotation.y = this.car.rotation.y;
    this.shadow.material.opacity = 0.27 / (1 + lift);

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
    }
    if (car.hit) this.hitThud = 0.19;
    this.wobble = wobble;
    this.wasBoosting = boost;
    this.boostLens = THREE.MathUtils.clamp(this.boostLens + dt / (boost ? 0.18 : -0.9), 0, 1);
    this.chaseMotion.boost = THREE.MathUtils.smoothstep(this.boostLens, 0, 1);
    this.chaseMotion.pace = pace;
    this.chaseMotion.lift = lift;
    this.chaseMotion.steer = -steer / 0.30;
    this.chaseMotion.punch = this.boostPunch / 0.25;
    this.chaseMotion.hit = this.hitThud / 0.19;
    this.boostPunch = Math.max(0, this.boostPunch - dt);
    this.hitThud = Math.max(0, this.hitThud - dt);
    this.cameraMotion.distance = s;
    this.cameraMotion.time = time;
    this.cameraMotion.dt = dt;
    // The clouds keep their place in the sky and drift a little.
    if (this.tier === "rich") {
      this.clouds.position.set(Math.sin(time * 0.02) * 14, 0, -s * 0.985);
      this.ranges.shimmer(time, this.motionReduced ? 0 : 0.34 * (1 - THREE.MathUtils.smoothstep(this.day, 0.24, 1 / 3)));
    }
  }

  stream(track: Track, s: number, time: number, propsChanged = false) {
    this.daylight(time / DRIVE_SECONDS);
    const changed = track.stream(s);
    const opening = track.pieces.get(0);
    if (time === 0 && opening) {
      const color = opening.mesh.geometry.getAttribute("color") as THREE.BufferAttribute;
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

  render(renderer: Pick<THREE.WebGLRenderer, "render">, width: number, height: number, gate: Gate | undefined, feel?: SpeedFeel) {
    const { distance, time, dt } = this.cameraMotion;
    const strength = feel?.visualStrength ?? 0;
    this.car.updateMatrix();
    this.worldCorners.forEach((corner, i) => corner.copy(this.carCorners[i]).applyMatrix4(this.car.matrix));
    this.chaseMotion.reduced = feel?.reducedMotion ?? this.motionReduced;
    this.chase.update(this.camera, this.chaseCenter, distance, this.chaseMotion, time, dt,
      width, height, this.carHalfWidth, this.carRear, this.roofHeight);
    let vibration = this.chase.shakeY;
    this.shakeAmplitude = this.chase.shakeAmplitude;
    this.speedFovDelta = this.chase.speedFovDelta;
    const seam = this.seam;
    if (seam) {
      // Once the inherited cues are removed, fresh road feedback supplies any returning motion.
      if (this.chaseMotion.reduced) seam.speedSuppressed = true;
      const mix = THREE.MathUtils.smoothstep(seam.age, 0, ROAD_CAMERA_SECONDS);
      if (mix === 0) {
        this.camera.copy(seam.camera, false);
        if (!seam.framing) {
          this.camera.position.y -= seam.vibration;
          this.camera.updateMatrixWorld(true);
          seam.framing = projectedCar(this.camera, this.roof(this.car), this.worldCorners);
          this.camera.position.y = seam.camera.position.y;
          this.camera.updateMatrixWorld(true);
        }
        this.speedFovDelta = seam.fovDelta;
        if (seam.speedSuppressed && (seam.fovDelta || seam.vibration)) {
          this.camera.fov -= seam.fovDelta;
          this.camera.updateProjectionMatrix();
          this.camera.position.y -= seam.vibration;
          this.camera.updateMatrixWorld(true);
          this.speedFovDelta = 0;
        }
        this.shakeAmplitude = vibration = 0;
      } else if (mix < 1 && seam.framing) {
        const inheritedStrength = seam.speedSuppressed ? 0 : strength;
        const inheritedDelta = seam.fovDelta * inheritedStrength;
        const startFov = seam.camera.fov - (seam.fovDelta - inheritedDelta);
        this.chase.settle(this.camera, seam.camera, seam.framing, this.roof(this.car, this.roofWorld), this.worldCorners, mix, width, height, startFov);
        this.speedFovDelta = THREE.MathUtils.lerp(inheritedDelta, this.speedFovDelta, mix);
        this.shakeAmplitude *= mix;
        vibration = THREE.MathUtils.lerp(seam.vibration * inheritedStrength, vibration, mix);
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
    this.wind.update(this.camera, this.car, distance, motion.pace, motion.boost, this.tier,
      this.streakGlow, this.braking, this.exhaustFrames > 0, this.sky.light, this.carHalfWidth, this.carRear, motion.reduced);
    this.exhaustFrames = Math.max(0, this.exhaustFrames - 1);
    this.throwPaper(time, width, height);
    const points = roadPointsAnchor.node;
    if (points && this.joy) {
      const at = this.pointsProjection.copy(this.chaseCenter);
      at.y += this.roofHeight + 0.18;
      at.project(this.camera);
      points.style.transform = `translate3d(${(1 + at.x) * width / 2}px,${(1 - at.y) * height / 2}px,0)`;
    }
    this.sky.mesh.position.copy(this.camera.position);
    renderer.render(this.scene, this.camera);
    boardFaces.road.draw(this.camera, width, height, gate?.id, gate?.faces(), !!gate && !gate.crossed, this.chaseMotion.reduced);
    if (seam?.reference) {
      const town = seam.reference;
      const road = departureFrame(this.car, seam.rider, this.camera, this.roof(this.car), this.asphalt(), width, height);
      new THREE.Vector3().fromArray(road.car).applyMatrix4(exitToTown).toArray(road.car);
      new THREE.Vector3().fromArray(road.rider).applyMatrix4(exitToTown).toArray(road.rider);
      new THREE.Vector3().fromArray(road.camera).applyMatrix4(exitToTown).toArray(road.camera);
      new THREE.Quaternion().fromArray(road.carRotation).premultiply(exitRotation).toArray(road.carRotation);
      new THREE.Quaternion().fromArray(road.rotation).premultiply(exitRotation).toArray(road.rotation);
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
    this.gateMaterial.dispose();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
    this.wind.dispose();
  }
}
