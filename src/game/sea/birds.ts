import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { EDITION } from "../../edition";
import { boardFaces, FACE_SIZES, type BoardFace } from "../kit/boardFaces";
import type { RoadTier } from "../road/tier";
import { SEA_LEVEL } from "../water";
import { colourMerge } from "../world/util";
import { LANE_WIDTH } from "./course";
import { SEA_ISLANDS, SEA_STACKS } from "./look";

export const seaBirdCount = (tier: RoadTier) => tier === "rich" ? 12 : 6;
const caribbean = EDITION.id === "es";
export const seaBirdSpecies = (index: number) => !caribbean ? "gull"
  : index === 3 || index === 5 || index === 8 || index === 11 ? "frigatebird" : "pelican";

export function seaBirdClearsGate(x: number, y: number, z: number, gateX: number, gateZ: number) {
  return y >= 9.5 || Math.abs(x - gateX) > LANE_WIDTH * 1.5 + 8 || Math.abs(z - gateZ) > 36;
}

type Part = [THREE.BufferGeometry, string];

function feather(parts: Part[], side: number, points: number[], paint: string) {
  const g = new THREE.BufferGeometry();
  for (let i = 0; i < points.length; i += 3) points[i] *= side;
  g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  parts.push([g, paint]);
}

function gullGeometry() {
  const white = "#fcf9ee", wing = "#dbe3e8", tip = "#344456";
  const body = new THREE.SphereGeometry(0.16, 6, 4).scale(0.91, 0.86, 2.55);
  const head = new THREE.SphereGeometry(0.12, 6, 4).translate(0, 0.075, 0.32);
  const bill = new THREE.ConeGeometry(0.055, 0.18, 5).rotateX(Math.PI / 2).translate(0, 0.044, 0.44);
  const parts: Part[] = [[body, white], [head, white], [bill, "#d69b53"]];
  for (const side of [-1, 1]) {
    feather(parts, side, [0.07, 0.04, 0.21, 0.66, 0.1, 0.1, 0.06, 0.02, -0.29,
      0.06, 0.02, -0.29, 0.66, 0.1, 0.1, 0.90, 0.04, -0.21], wing);
    feather(parts, side, [0.66, 0.1, 0.1, 1.37, 0.04, -0.34, 0.90, 0.04, -0.21], tip);
  }
  return colourMerge(parts);
}

function birdBody(x: number, y: number, z: number, up = 0, forward = 0) {
  return new THREE.SphereGeometry(1, 5, 3).scale(x, y, z).translate(0, up, forward);
}

function caribbeanGeometry() {
  const pelican: Part[] = [
    [birdBody(0.26, 0.23, 0.61), "#795944"],
    [birdBody(0.16, 0.25, 0.19, 0.16, 0.41), "#a28669"],
    [birdBody(0.14, 0.13, 0.19, 0.31, 0.51), "#d4c3a4"],
    [birdBody(0.12, 0.11, 0.32, 0.21, 0.78), "#947361"],
    [new THREE.ConeGeometry(0.105, 0.65, 4).rotateX(Math.PI / 2).translate(0, 0.32, 0.88), "#bead93"],
  ];
  const frigatebird: Part[] = [
    [birdBody(0.17, 0.15, 0.44), "#35323a"],
    [birdBody(0.11, 0.11, 0.16, 0.1, 0.37), "#302e35"],
    [new THREE.ConeGeometry(0.053, 0.26, 4).rotateX(Math.PI / 2).translate(0, 0.08, 0.56), "#97918d"],
    [birdBody(0.095, 0.08, 0.15, -0.075, 0.30), "#a14d49"],
  ];
  for (const side of [-1, 1]) {
    feather(pelican, side, [0.12, 0.09, 0.31, 1.06, 0.22, 0.23, 0.14, 0, -0.48,
      0.14, 0, -0.48, 1.06, 0.22, 0.23, 1.15, 0.11, -0.44], "#9f8065");
    feather(pelican, side, [1.06, 0.22, 0.23, 1.89, 0.16, -0.12, 1.15, 0.11, -0.44,
      1.89, 0.16, -0.12, 1.74, 0.11, -0.39, 1.15, 0.11, -0.44,
      1.74, 0.11, -0.39, 1.57, 0.09, -0.49, 1.15, 0.11, -0.44], "#59453d");
    feather(frigatebird, side, [0.08, 0.05, 0.22, 0.97, 0.2, 0.35, 0.11, 0.02, -0.31,
      0.11, 0.02, -0.31, 0.97, 0.2, 0.35, 0.83, 0.10, -0.19], "#4a444b");
    feather(frigatebird, side, [0.97, 0.2, 0.35, 2.19, 0.04, -0.46, 0.83, 0.10, -0.19], "#312f36");
    feather(frigatebird, side, [0, 0.02, -0.3, 0.14, 0.02, -0.33, 0.21, 0, -0.95], "#3a353c");
  }
  const models = [colourMerge(pelican), colourMerge(frigatebird)];
  models.forEach((model, i) => model.setAttribute("birdModel",
    new THREE.BufferAttribute(new Float32Array(model.attributes.position.count).fill(i), 1)));
  const geometry = mergeGeometries(models)!;
  models.forEach((model) => model.dispose());
  return geometry;
}

export class SeaBirds {
  readonly count: number;
  readonly mesh: THREE.InstancedMesh;
  soundLevel = 0;
  soundPan = 0;
  private readonly wings: THREE.InstancedBufferAttribute;
  private readonly bird = new THREE.Object3D();
  private readonly screen = new THREE.Vector3();
  private readonly corner = new THREE.Vector3();
  private readonly boxes = new Float32Array(12);
  private boxesUsed = 0;
  private x = 0;
  private z = 0;

  constructor(tier: RoadTier) {
    this.count = seaBirdCount(tier);
    const geometry = caribbean ? caribbeanGeometry() : gullGeometry();
    this.wings = new THREE.InstancedBufferAttribute(new Float32Array(this.count * 2), 2).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("wingPose", this.wings);
    if (caribbean) geometry.setAttribute("instanceModel", new THREE.InstancedBufferAttribute(
      Float32Array.from({ length: this.count }, (_, i) => seaBirdSpecies(i) === "frigatebird" ? 1 : 0), 1));
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
    material.onBeforeCompile = (shader) => {
      // Collapse the other species' triangles so both silhouettes can share a single draw.
      const models = caribbean ? "attribute float birdModel; attribute float instanceModel;\n" : "";
      shader.vertexShader = `${models}attribute vec2 wingPose;\n${shader.vertexShader}`.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        float span = max(0.0, abs(position.x) - ${caribbean ? "0.26" : "0.16"});
        transformed.y += span * wingPose.x;
        transformed.x -= sign(position.x) * span * wingPose.y;
        transformed.z -= span * wingPose.y * 0.44;
        ${caribbean ? "if (birdModel != instanceModel) transformed = vec3(0.0);" : ""}`);
    };
    this.mesh = new THREE.InstancedMesh(geometry, material, this.count);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.visible = false;
  }

  begin(x: number, z: number) {
    this.x = x;
    this.z = z;
    this.mesh.visible = false;
    this.soundLevel = 0;
  }

  private boardBounds(camera: THREE.Camera, faces: readonly BoardFace[], id?: number, width = 0, height = 0) {
    this.boxesUsed = 0;
    for (let lane = 0; lane < 3; lane++) {
      let face: BoardFace | undefined;
      for (const candidate of faces) if (candidate.lane === lane) { face = candidate; break; }
      let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity;
      const [w, h, z] = FACE_SIZES.sea;
      if (face && face.opacity > 0) for (let i = 0; i < 4; i++) {
        const p = this.corner.set((i % 2 - 0.5) * w, (Math.floor(i / 2) - 0.5) * h, z).applyMatrix4(face.world).project(camera);
        if (p.z < -1 || p.z > 1) continue;
        l = Math.min(l, p.x); r = Math.max(r, p.x); b = Math.min(b, p.y); t = Math.max(t, p.y);
      }
      const card = id === undefined ? undefined : boardFaces.sea.cardRect(id, lane);
      // Cover the path between a card at rest and its face as the sea cards dock.
      if (card && width > 0 && height > 0) {
        l = Math.min(l, 2 * card.left / width - 1);
        r = Math.max(r, 2 * (card.left + card.width) / width - 1);
        t = Math.max(t, 1 - 2 * card.top / height);
        b = Math.min(b, 1 - 2 * (card.top + card.height) / height);
      }
      if (l === Infinity) continue;
      const n = this.boxesUsed;
      this.boxes[n] = l; this.boxes[n + 1] = r; this.boxes[n + 2] = b; this.boxes[n + 3] = t;
      this.boxesUsed += 4;
    }
  }

  present(camera: THREE.Camera, boat: THREE.Vector3, age: number, cover: number, reduced: boolean,
    gate?: THREE.Vector3, faces: readonly BoardFace[] = [], gateId?: number, width = 0, height = 0) {
    this.mesh.visible = cover >= 0.94;
    this.soundLevel = 0;
    if (!this.mesh.visible) return;
    const travel = this.z - boat.z, time = reduced ? 0 : age;
    const bird = this.bird;
    const ear = camera.position, right = camera.matrixWorld.elements;
    let closest = 108 * 108;
    let island = 0, rock = 0;
    while (island < SEA_ISLANDS.length - 2 && SEA_ISLANDS[island][0] < travel - 30) island++;
    while (rock < SEA_STACKS.length - 2 && SEA_STACKS[rock][0] < travel - 18) rock++;
    if (gate) this.boardBounds(camera, faces, gateId, width, height);
    for (let i = 0; i < this.count; i++) {
      const perched = i < 2, crossing = i % 4 === 3;
      const frigatebird = seaBirdSpecies(i) === "frigatebird";
      const angle = time * (0.28 + i * 0.014) + i * 2.399;
      const scale = (caribbean ? 0.94 : 0.78) + (i % 4) * 0.075;
      let yaw = -0.7 + i * 1.4, bank = 0;
      if (perched) {
        const [out, side, size] = SEA_STACKS[rock + i];
        bird.position.set(this.x + side, SEA_LEVEL + 0.16 + size * 1.55, this.z - out);
      } else if (caribbean) {
        const bearing = time * (frigatebird ? 0.18 : 0.22) + i * 2.399;
        const wave = Math.sin(bearing), side = i % 2 === 0 ? 1 : -1;
        const radius = frigatebird ? 62 : 18;
        const rise = THREE.MathUtils.smoothstep(wave, -0.2, 0.88);
        const height = frigatebird ? 19 + i * 0.63 + 3 * Math.sin(bearing * 1.6) : 2.6 + 11 * rise;
        bird.position.set(this.x + side * (frigatebird ? 24 : 32) + wave * radius, height,
          boat.z - (frigatebird ? 95 : 47) - i * 10 + 16 * Math.cos(bearing));
        yaw = Math.atan2(radius * Math.cos(bearing), -16 * wave);
        bank = (frigatebird ? 0.2 : 0.11) * wave;
      } else if (crossing) {
        const side = Math.sin(angle) * 72;
        bird.position.set(this.x + side, 12 + (i % 5) * 1.48 + 1.4 * Math.sin(angle * 2), boat.z - 61 - i * 11 + 12 * Math.cos(angle));
        yaw = Math.cos(angle) >= 0 ? Math.PI / 2 : -Math.PI / 2;
        bank = Math.cos(angle) * 0.16;
      } else {
        const [out, side, radius, height] = SEA_ISLANDS[island + i % 2];
        const circle = radius + 4 + (i % 4) * 2;
        bird.position.set(this.x + side + Math.sin(angle) * circle,
          Math.max(12.5, height + 5.5) + (i % 4) * 2 + Math.sin(angle * 2.4) * 1.9,
          this.z - out + Math.cos(angle) * circle * 1.15);
        yaw = Math.atan2(Math.cos(angle), -Math.sin(angle) * 1.15);
        bank = 0.19 * Math.sin(angle);
      }
      let visible = true;
      if (gate) {
        const p = bird.position, screen = this.screen.copy(p).project(camera);
        const radius = 2.5 * scale;
        const depth = caribbean ? Math.max(1, -this.corner.copy(p).applyMatrix4(camera.matrixWorldInverse).z - radius) : Infinity;
        const projection = camera.projectionMatrix.elements;
        const xMargin = Math.max(0.071, (projection[0] + Math.abs(screen.x)) * radius / depth);
        const yMargin = Math.max(0.071, (projection[5] + Math.abs(screen.y)) * radius / depth);
        visible = seaBirdClearsGate(p.x, p.y, p.z, gate.x, gate.z);
        for (let n = 0; visible && n < this.boxesUsed; n += 4) {
          visible = screen.x + xMargin < this.boxes[n] || screen.x - xMargin > this.boxes[n + 1]
            || screen.y + yMargin < this.boxes[n + 2] || screen.y - yMargin > this.boxes[n + 3];
        }
      }
      if (visible && (!caribbean || !perched)) {
        const x = bird.position.x - ear.x, y = bird.position.y - ear.y, z = bird.position.z - ear.z;
        const distance = x * x + y * y + z * z;
        if (distance < closest) {
          closest = distance;
          this.soundLevel = 1 - THREE.MathUtils.smoothstep(Math.sqrt(distance), 15, 108);
          this.soundPan = THREE.MathUtils.clamp((right[0] * x + right[2] * z) / 52, -0.67, 0.67);
        }
      }
      const flapGroup = (time + i * 0.81) % (caribbean ? (frigatebird ? 9 : 6.2) : 4.8);
      const flap = perched || reduced || flapGroup > (caribbean ? 1.52 : 1.3) ? 0
        : Math.sin(flapGroup * (caribbean ? 8.25 : 19)) * (frigatebird ? 0.28 : 0.53);
      this.wings.setXY(i, flap, perched ? 0.83 : 0);
      bird.rotation.set(0, yaw, reduced ? 0 : bank, "YXZ");
      bird.scale.setScalar(visible ? scale * THREE.MathUtils.smoothstep(cover, 0.94, 1) : 0);
      bird.updateMatrix();
      this.mesh.setMatrixAt(i, bird.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = this.wings.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}
