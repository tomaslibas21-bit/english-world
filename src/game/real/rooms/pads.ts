// Soft shade under everybody's feet in a room, and under whoever sits: the baked light knows only the furniture. One drawing for all.
import * as THREE from "three";

/** Two soles and the wider, weaker shade round them (1 by 1 in the plane; feet towards +y). */
function shade(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!, spot = (cx: number, cy: number, rx: number, ry: number, a: number) => { x.save(); x.translate(cx, cy); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.45, `rgba(0,0,0,${a * 0.62})`); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); };
  spot(64, 64, 62, 62, 0.34); spot(47, 60, 15, 30, 0.62); spot(81, 60, 15, 30, 0.62); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
export class Pads {
  readonly mesh: THREE.InstancedMesh; private i = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private e = new THREE.Euler(-Math.PI / 2, 0, 0, "YXZ");
  constructor(private max: number) {
    const m = new THREE.MeshBasicMaterial({ color: 0, map: shade(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.name = "real-pads"; this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, max); this.mesh.frustumCulled = false; this.mesh.renderOrder = -1; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0;
  }
  begin() { this.i = 0; }
  /** Somebody at x, z looking towards `rot`; `sits`: on a chair (their feet are before it, their lap shades more). `up`: metres over the floor. */
  add(x: number, z: number, rot: number, sits = false, up = 0) {
    if (this.i >= this.max || Math.abs(x) > 500) return; const f = sits ? 0.24 : 0.02, k = 1 / (1 + up * 3); this.e.y = rot + Math.PI; this.q.setFromEuler(this.e); this.p.set(x + Math.sin(rot) * f, 0.013, z + Math.cos(rot) * f); this.s.set((sits ? 0.72 : 0.6) / k, (sits ? 0.95 : 0.62) / k, 1); this.mesh.setMatrixAt(this.i++, this.m.compose(this.p, this.q, this.s));
  }
  end() { this.mesh.count = this.i; this.mesh.instanceMatrix.needsUpdate = true; }
  dispose() { const m = this.mesh.material as THREE.MeshBasicMaterial; m.map?.dispose(); m.dispose(); this.mesh.geometry.dispose(); this.mesh.removeFromParent(); this.mesh.dispose(); }
}
