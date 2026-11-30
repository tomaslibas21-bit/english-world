import * as THREE from "three";
import { center, height, point } from "./track";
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

export const ROAD_TRAIL_MAX = 4.5;
export const ROAD_WIND_MAX = 6;

const vertex = /* glsl */ `
attribute vec4 ink;
attribute float shape;
varying vec4 vInk, clip;
varying vec2 vUv;
varying float vDepth, vShape;
void main() {
  vUv = uv; vInk = ink; vShape = shape;
  vec3 point = position;
  if (shape == 1.0) point.x *= mix(0.06, 1.0, uv.y);
  vec4 eye = modelViewMatrix * instanceMatrix * vec4(point, 1.0);
  vDepth = -eye.z;
  clip = projectionMatrix * eye;
  gl_Position = clip;
}`;

const fragment = /* glsl */ `
uniform float portrait;
varying vec4 vInk, clip;
varying vec2 vUv;
varying float vDepth, vShape;
void main() {
  float edge = 1.0 - smoothstep(0.0, 0.5, abs(vUv.x - 0.5));
  float taper = pow(vUv.y, 1.9);
  float y = clip.y / clip.w;
  if (vShape < 0.5) {
    taper = smoothstep(0.0, 0.55, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));
    taper *= smoothstep(4.0, 9.0, vDepth) * mix(1.0, smoothstep(-0.56, -0.31, y), portrait);
  } else if (vShape < 1.5) {
    taper *= mix(1.0, smoothstep(-0.66, -0.43, y), portrait);
  } else if (vShape > 2.5) {
    taper = smoothstep(0.0, 0.15, vUv.y) * (1.0 - smoothstep(0.70, 1.0, vUv.y));
  }
  gl_FragColor = vec4(vInk.rgb, vInk.a * edge * taper);
  #include <colorspace_fragment>
}`;

export class RoadWind {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly ink: THREE.InstancedBufferAttribute;
  private readonly shape: THREE.InstancedBufferAttribute;
  private readonly pose = new THREE.Object3D();
  private readonly rear = new THREE.Vector3();
  private readonly tint = new THREE.Color();
  count = 0;
  surfaceCount = 0;

  constructor() {
    const geometry = new THREE.PlaneGeometry();
    this.ink = new THREE.InstancedBufferAttribute(new Float32Array(84 * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("ink", this.ink);
    this.shape = new THREE.InstancedBufferAttribute(new Float32Array(84), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("shape", this.shape);
    this.mesh = new THREE.InstancedMesh(geometry, new THREE.ShaderMaterial({
      uniforms: { portrait: { value: 0 } }, vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide,
      transparent: true, depthWrite: false, forceSinglePass: true,
    }), 84);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  update(camera: THREE.PerspectiveCamera, car: THREE.Object3D, s: number,
    pace: number, boost: number, tier: RoadTier, streak: number, braking: boolean, flash: boolean,
    light: THREE.Color, halfWidth: number, rear: number, reduced: boolean, hurry = 0) {
    this.mesh.count = 0;
    this.mesh.material.uniforms.portrait.value = Number(camera.aspect < 1 / 1.15);
    this.count = roadWindCount(pace, boost, tier, reduced);
    const body = this.pose;
    this.tint.copy(WARM).lerp(GOLD, streak * 0.88).multiply(light);
    this.surfaceCount = !reduced && hurry > 0 ? 6 : 0;
    const surface = Math.min(1, Math.sqrt(hurry * 5));
    const onset = camera.aspect < 1 / 1.15 ? 1 - THREE.MathUtils.smoothstep(hurry, 0.08, 0.35) : 0;
    for (let i = 0; i < this.surfaceCount; i++) {
      const seed = (i * 0.61803399) % 1;
      const phase = ((i * 5.3 - s * 1.25) % 30 + 30) % 30;
      const end = s + 3 + phase;
      point(end, (i % 2 ? -1 : 1) * (2.8 + seed * 0.8), 0.025, body.position);
      body.rotation.set(-Math.PI / 2, 0, 0);
      body.scale.set(0.065, 1.4 + seed * 1.2, 1);
      const contrast = 1 + 1.3 * onset * (1 - THREE.MathUtils.smoothstep(phase, 6, 15));
      this.put(this.tint, surface * (0.10 + seed * 0.10) * contrast * Math.min(1, phase / 3, (30 - phase) / 5), 3);
    }
    for (let i = 0; i < this.count; i++) {
      const seed = (i * 0.61803399) % 1, wobble = (i * 0.41421356) % 1;
      const span = 36 + wobble * 27;
      const origin = s * 1.2 + seed * span;
      const age = (origin % span) / span;
      const end = s + span * (1 - age) - 13;
      const angle = i * 2.39996 + Math.floor(origin / span) * 0.9;
      const radius = 3 + wobble * 6;
      const size = 2.7 + seed * (ROAD_WIND_MAX - 2.7);
      const x = center(end) + (camera.position.x - center(-camera.position.z)) * 0.55 + Math.cos(angle) * radius;
      const y = height(end) + Math.max(0.17, 2.7 + Math.sin(angle) * radius);
      body.position.set(x, y, -end + size * 0.5);
      // The long axis stays parallel to the car's path. Rotate the short axis around it.
      body.rotation.set(-Math.PI / 2, angle, 0, "XYZ");
      body.scale.set(0.022 + 0.014 * seed, size, 1);
      this.put(this.tint, (0.20 + 0.15 * seed) * Math.min(1, age * 9, (1 - age) * 14), 0);
    }

    for (let side = -1; side <= 1; side += 2) {
      this.rear.set(side * halfWidth * 0.79, 0.63, -rear - 0.04).applyMatrix4(car.matrix);
      if (!reduced && boost > 0.035) {
        const length = boost * Math.min(ROAD_TRAIL_MAX, (tier === "rich" ? 4.05 : 3.7) + streak * 0.65);
        body.position.set(this.rear.x, this.rear.y, this.rear.z + length * 0.5);
        body.rotation.set(-Math.PI / 2, side * 0.4, 0);
        body.scale.set(0.14, length, 1);
        this.put(TAIL, boost * 0.83, 1);
      }
      if (braking) {
        body.position.copy(this.rear);
        body.rotation.set(0, car.rotation.y - Math.PI, 0);
        body.scale.set(0.47, 0.25, 1);
        this.put(BRAKE, 0.95, 2);
      }
    }
    if (flash && !reduced) {
      body.position.set(halfWidth * 0.48, 0.31, -rear - 0.23).applyMatrix4(car.matrix);
      body.rotation.set(Math.PI / 2, 0.24, 0);
      body.scale.set(0.34, 0.83, 1);
      this.put(GOLD, 1, 2);
    }
    this.mesh.visible = this.mesh.count > 0;
    if (this.mesh.visible) this.shape.needsUpdate = this.ink.needsUpdate = this.mesh.instanceMatrix.needsUpdate = true;
  }

  private put(colour: THREE.Color, alpha: number, shape: number) {
    const index = this.mesh.count++;
    this.pose.updateMatrix();
    this.mesh.setMatrixAt(index, this.pose.matrix);
    this.shape.setX(index, shape);
    this.ink.setXYZW(index, colour.r, colour.g, colour.b, alpha);
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}
