import * as THREE from "three";
import { center, height } from "./track";
import type { RoadTier } from "./tier";

export function roadWindCount(pace: number, boost: number, tier: RoadTier, reduced: boolean) {
  if (reduced) return 0;
  const cruise = tier === "rich" ? 28 : 14;
  const top = tier === "rich" ? 70 : 36;
  const wind = cruise * THREE.MathUtils.clamp(pace, 0, 1);
  return Math.round(THREE.MathUtils.lerp(wind, top, boost));
}

const WARM = new THREE.Color("#fff3db");
const GOLD = new THREE.Color("#ffcf79");
const TAIL = new THREE.Color("#ff6a25");
const BRAKE = new THREE.Color("#ff3923");

const vertex = /* glsl */ `
attribute vec4 ink;
varying vec4 vInk;
varying vec2 vUv;
void main() {
  vUv = uv; vInk = ink;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`;

const fragment = /* glsl */ `
varying vec4 vInk;
varying vec2 vUv;
void main() {
  float edge = 1.0 - smoothstep(0.15, 0.5, abs(vUv.x - 0.5));
  float taper = pow(vUv.y, 1.65);
  gl_FragColor = vec4(vInk.rgb, vInk.a * edge * taper);
  #include <colorspace_fragment>
}`;

export class RoadWind {
  readonly mesh: THREE.InstancedMesh;
  private readonly ink: THREE.InstancedBufferAttribute;
  private readonly pose = new THREE.Object3D();
  private readonly rear = new THREE.Vector3();
  private readonly tint = new THREE.Color();
  count = 0;

  constructor() {
    const geometry = new THREE.PlaneGeometry();
    this.ink = new THREE.InstancedBufferAttribute(new Float32Array(75 * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("ink", this.ink);
    this.mesh = new THREE.InstancedMesh(geometry, new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide,
      transparent: true, depthWrite: false, forceSinglePass: true,
    }), 75);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  update(camera: THREE.PerspectiveCamera, car: THREE.Object3D, s: number,
    pace: number, boost: number, tier: RoadTier, streak: number, braking: boolean, flash: boolean,
    light: THREE.Color, halfWidth: number, rear: number, reduced: boolean) {
    this.mesh.count = 0;
    this.count = roadWindCount(pace, boost, tier, reduced);
    const body = this.pose;
    this.tint.copy(WARM).lerp(GOLD, streak * 0.88).multiply(light);
    for (let i = 0; i < this.count; i++) {
      const seed = (i * 0.61803399) % 1, wobble = (i * 0.41421356) % 1;
      const span = 36 + wobble * 27;
      const origin = s * 1.2 + seed * span;
      const age = (origin % span) / span;
      const end = s + span * (1 - age) - 13;
      const angle = i * 2.39996 + Math.floor(origin / span) * 0.9;
      const radius = 3 + wobble * 6;
      const size = 4 + seed * 5;
      const x = center(end) + (camera.position.x - center(-camera.position.z)) * 0.55 + Math.cos(angle) * radius;
      const y = height(end) + Math.max(0.17, 2.7 + Math.sin(angle) * radius);
      body.position.set(x, y, -end + size * 0.5);
      // The long axis stays parallel to the car's path. Rotate the short axis around it.
      body.rotation.set(-Math.PI / 2, angle, 0, "XYZ");
      body.scale.set(0.03 + 0.02 * seed, size, 1);
      this.put(this.tint, (0.25 + 0.2 * seed) * Math.min(1, age * 9, (1 - age) * 14));
    }

    for (let side = -1; side <= 1; side += 2) {
      this.rear.set(side * halfWidth * 0.79, 0.63, -rear - 0.04).applyMatrix4(car.matrix);
      if (!reduced && boost > 0.035) {
        const length = boost * ((tier === "rich" ? 12 : 9) + streak * (tier === "rich" ? 4 : 2));
        body.position.set(this.rear.x, this.rear.y, this.rear.z + length * 0.5);
        body.rotation.set(-Math.PI / 2, side * 0.4, 0);
        body.scale.set(0.14, length, 1);
        this.put(TAIL, boost * 0.83);
      }
      if (braking) {
        body.position.copy(this.rear);
        body.rotation.set(0, car.rotation.y - Math.PI, 0);
        body.scale.set(0.47, 0.25, 1);
        this.put(BRAKE, 0.95);
      }
    }
    if (flash && !reduced) {
      body.position.set(halfWidth * 0.48, 0.31, -rear - 0.23).applyMatrix4(car.matrix);
      body.rotation.set(Math.PI / 2, 0.24, 0);
      body.scale.set(0.34, 0.83, 1);
      this.put(GOLD, 1);
    }
    this.mesh.visible = this.mesh.count > 0;
    if (this.mesh.visible) this.ink.needsUpdate = this.mesh.instanceMatrix.needsUpdate = true;
  }

  private put(colour: THREE.Color, alpha: number) {
    const index = this.mesh.count++;
    this.pose.updateMatrix();
    this.mesh.setMatrixAt(index, this.pose.matrix);
    this.ink.setXYZW(index, colour.r, colour.g, colour.b, alpha);
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}
