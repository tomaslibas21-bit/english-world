import * as THREE from "three";
import { SEA_LEVEL } from "../water";
import { seaSwell as swell } from "./backdrop";

const SAMPLES = 49, LIFE = 2.1, EXTRA_LIFE = 1.1, STEP = 0.07;
type Sample = { x: number; z: number; sideX: number; sideZ: number; born: number };

export class SeaWake {
  private readonly samples: Sample[] = Array.from({ length: SAMPLES - 1 }, () => ({ x: 0, z: 0, sideX: 0, sideZ: 0, born: 0 }));
  private first = 0;
  private length = 0;
  private readonly position = new THREE.BufferAttribute(new Float32Array(SAMPLES * 6), 3).setUsage(THREE.DynamicDrawUsage);
  private readonly uv = new THREE.BufferAttribute(new Float32Array(SAMPLES * 4), 2).setUsage(THREE.DynamicDrawUsage);
  private readonly geometry = new THREE.BufferGeometry();
  private readonly material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    uniforms: { clock: { value: 0 }, opacity: { value: 1 }, thrust: { value: 0 } },
    vertexShader: `
      varying vec2 ribbon;
      void main() {
        ribbon = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 ribbon;
      uniform float clock, opacity, thrust;
      void main() {
        float edge = abs(ribbon.x * 2.0 - 1.0);
        float age = clamp(ribbon.y, 0.0, 1.0);
        float crest = (edge - 0.73) * 6.8;
        float streak = exp(-crest * crest);
        float churn = (1.0 - smoothstep(0.14, 0.68, edge)) * (1.0 - 0.8 * age);
        float foam = 0.72 + 0.28 * sin(age * 89.0 + edge * 14.0 - clock * 6.0);
        float alpha = (0.79 * streak + 0.51 * churn) * foam * (1.0 - age) * (1.0 - age);
        vec3 color = mix(vec3(0.91, 0.98, 1.0), vec3(0.99, 1.0, 1.0), thrust);
        gl_FragColor = vec4(color, min(1.0, alpha * (1.0 + 0.34 * thrust)) * opacity);
      }`,
  });
  readonly mesh = new THREE.Mesh(this.geometry, this.material);

  constructor() {
    const index: number[] = [];
    for (let i = 0; i < SAMPLES - 1; i++) {
      const v = i * 2;
      index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
    }
    this.geometry.setIndex(index);
    this.geometry.setAttribute("position", this.position);
    this.geometry.setAttribute("uv", this.uv);
    this.geometry.setDrawRange(0, 0);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  reset() {
    this.first = this.length = 0;
    this.geometry.setDrawRange(0, 0);
  }

  update(time: number, x: number, z: number, sideX: number, sideZ: number, beam: number, speed: number, opacity = 1, thrust = 0) {
    const samples = this.samples, capacity = samples.length;
    while (this.length && time - samples[this.first].born >= LIFE + EXTRA_LIFE) {
      this.first = (this.first + 1) % capacity;
      this.length--;
    }
    const last = this.length ? samples[(this.first + this.length - 1) % capacity].born : -Infinity;
    if (time - last >= STEP && speed > 3) {
      if (this.length === capacity) { this.first = (this.first + 1) % capacity; this.length--; }
      const sample = samples[(this.first + this.length++) % capacity];
      sample.x = x; sample.z = z; sample.sideX = sideX; sample.sideZ = sideZ; sample.born = time;
    }

    const life = LIFE + EXTRA_LIFE * thrust;
    let skip = 0;
    while (skip < this.length && time - samples[(this.first + skip) % capacity].born >= life) skip++;
    const count = this.length - skip + 1;
    for (let i = 0; i < count; i++) {
      const point = i < count - 1 ? samples[(this.first + skip + i) % capacity] : undefined;
      const age = point ? (time - point.born) / life : 0;
      const spread = beam * 0.9 + age * (3.5 + thrust * 0.6);
      for (let side = -1; side <= 1; side += 2) {
        const j = i * 2 + (side + 1) / 2;
        const px = (point?.x ?? x) + spread * (point?.sideX ?? sideX) * side;
        const pz = (point?.z ?? z) + spread * (point?.sideZ ?? sideZ) * side;
        this.position.setXYZ(j, px, SEA_LEVEL + swell(px, pz, time) + 0.075, pz);
        this.uv.setXY(j, (side + 1) / 2, age);
      }
    }
    this.position.needsUpdate = this.uv.needsUpdate = true;
    this.geometry.setDrawRange(0, (count - 1) * 6);
    this.material.uniforms.clock.value = time;
    this.material.uniforms.opacity.value = opacity;
    this.material.uniforms.thrust.value = thrust;
    this.mesh.visible = opacity > 0 && count > 1;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
