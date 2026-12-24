// The soft shade under whoever sits in a room, chair and all: the baked light knows only the furniture. One drawing for all. (Under the feet, and
// under those who stand: soles.ts, folk.ts.)
import * as THREE from "three";

/** A wide weak patch, 1 by 1 in the plane. */
function shade(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, "rgba(0,0,0,.40)"); g.addColorStop(0.45, "rgba(0,0,0,.25)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
export class Pads {
  readonly mesh: THREE.InstancedMesh; private i = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(0.72, 0.95, 1); private e = new THREE.Euler(-Math.PI / 2, 0, 0, "YXZ");
  constructor(private max: number) {
    const m = new THREE.MeshBasicMaterial({ color: 0, map: shade(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.name = "real-pads"; this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, max); this.mesh.frustumCulled = false; this.mesh.renderOrder = -1; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0;
  }
  begin() { this.i = 0; }
  /** Somebody at x, z looking towards `rot`; `sits`: on a chair (their feet are before it, their lap shades more); whoever stands needs none here. */
  add(x: number, z: number, rot: number, sits = false) {
    if (!sits || this.i >= this.max || Math.abs(x) > 500) return; this.e.y = rot + Math.PI; this.q.setFromEuler(this.e); this.p.set(x + Math.sin(rot) * 0.24, 0.013, z + Math.cos(rot) * 0.24); this.mesh.setMatrixAt(this.i++, this.m.compose(this.p, this.q, this.s));
  }
  end() { this.mesh.count = this.i; this.mesh.instanceMatrix.needsUpdate = true; }
  dispose() { const m = this.mesh.material as THREE.MeshBasicMaterial; m.map?.dispose(); m.dispose(); this.mesh.geometry.dispose(); this.mesh.removeFromParent(); this.mesh.dispose(); }
}
