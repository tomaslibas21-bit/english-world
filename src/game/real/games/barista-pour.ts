// What runs from a spout into a cup: a thin, uneven stream that falls as water falls. It begins at the spout and has to come
// down first; when the jug is lifted it thins out and its last end falls after it. It never just appears or is gone.
import * as THREE from "three";
import { clamp, type V } from "../cars/puppet";

const RINGS = 22, SEG = 8, G = 9.81, OUT = 0.42; /* (how fast it leaves the spout, m/s) */
export class Stream {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>; private flow = 0; private head = 0; private tail = 0; private t = 0; /** how wide it is now at the spout and at its lower end (m; for measuring) */ wide = [0, 0];
  constructor(material: THREE.MeshPhysicalMaterial) {
    const g = new THREE.BufferGeometry(), n = (RINGS + 1) * (SEG + 1), ix: number[] = []; g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (let j = 0; j < RINGS; j++) for (let i = 0; i < SEG; i++) { const a = j * (SEG + 1) + i, b = a + SEG + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } g.setIndex(ix); this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = "pour";
  }
  /** `on`: the jug gives; `from`: its lip, `to`: where it meets the drink; `k`: how strong. */
  update(dt: number, on: boolean, from: V, to: V, k = 1) {
    this.t += dt; const h = Math.max(0.004, from.y - to.y), T = (-OUT + Math.sqrt(OUT * OUT + 2 * G * h)) / G; /* (how long a drop falls) */
    if (on) { if (this.flow <= 0.01) this.head = 0; this.tail = 0; this.flow = Math.min(1, this.flow + dt / 0.09); this.head = Math.min(T, this.head + dt); } else { this.flow = Math.max(0, this.flow - dt / 0.10); this.head = Math.min(T, this.head + dt); this.tail += dt * 0.8; }
    const a = Math.min(this.tail, T), b = this.head; this.mesh.visible = this.flow > 0.015 && b - a > 0.002; if (!this.mesh.visible) { if (!on) this.flow = this.flow > 0.015 ? this.flow : 0; this.wide = [0, 0]; return; }
    const P = this.mesh.geometry.getAttribute("position") as THREE.BufferAttribute, N = this.mesh.geometry.getAttribute("normal") as THREE.BufferAttribute, dx = to.x - from.x, dz = to.z - from.z, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len, landed = b >= T - 1e-4;
    for (let j = 0; j <= RINGS; j++) {
      // (each ring is so long on its way; bulges and thin places fall with the drink)
      const t = a + ((b - a) * j) / RINGS, v = OUT + G * t, y = OUT * t + (G * t * t) / 2, w = t - this.t, uneven = 1 + 0.17 * Math.sin(w * 71) + 0.11 * Math.sin(w * 173 + 1.3) + 0.06 * Math.sin(w * 331), end = landed ? 1 + 0.9 * clamp((j - RINGS + 1.6) / 1.6, 0, 1) : 1 - 0.7 * clamp((j - RINGS + 3) / 3, 0, 1) ** 2;
      let r = 0.0027 * Math.sqrt(OUT / v) * uneven * end * (0.72 + 0.28 * k) * Math.sqrt(this.flow); r = Math.max(r, this.flow > 0.5 ? 0.0015 : 0.0004); const flat = 0.72 * Math.exp(-t / 0.018), ra = r * (1 + flat * 0.7), rb = r * (1 - flat * 0.35), sw = 0.0009 * (t / Math.max(T, 0.01)) * Math.sin(w * 37 + 0.6);
      if (!j) this.wide[0] = (ra + rb); if (j === RINGS - 3) this.wide[1] = ra + rb; const x = from.x + dx * (t / T) - uz * sw, z = from.z + dz * (t / T) + ux * sw;
      for (let i = 0; i <= SEG; i++) { const f = (i / SEG) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), o = j * (SEG + 1) + i; P.setXYZ(o, x - uz * c * ra + ux * s * rb, from.y - y, z + ux * c * ra + uz * s * rb); N.setXYZ(o, -uz * c + ux * s, 0.12, ux * c + uz * s); }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
