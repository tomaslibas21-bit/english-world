// The sun's shade far beyond the fine shadows round the car: one depth picture of the next few hundred metres (plants,
// walls, posts, mesas), drawn again when the car has gone some way. materials.ts reads it (FAR) where the fine ones end.
import * as THREE from "three";
import { FAR_R } from "../materials";

export const REACH = { back: 40, ahead: 380, wide: 125 };
export class FarShade {
  readonly scene = new THREE.Scene(); readonly m = new THREE.Matrix4(); private rt: THREE.WebGLRenderTarget; private cam = new THREE.OrthographicCamera(); private at = NaN; private up = -1; readonly X = new THREE.Vector3(); readonly Y = new THREE.Vector3(); private v = new THREE.Vector3(); readonly mid = new THREE.Vector3(); box = { w: 0, y0: 0, y1: 0 };
  constructor(private r: THREE.WebGLRenderer, readonly size: number) { const d = new THREE.DepthTexture(size, size, THREE.FloatType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: d }); }
  get map() { return this.rt.depthTexture!; } get radius() { return 1.6 / this.size; }
  /** true: it has to be drawn now (then `aim` was done, and `draw` follows once the casters stand ready) */
  due(s: number, x: number, sun: THREE.Vector3, every: number) {
    if (Math.abs(s - this.at) < every && Math.abs(sun.y - this.up) < 0.006) return false; this.at = s; this.up = sun.y; const c = this.cam, m = this.mid.set(x, 0, -(s + (REACH.ahead - REACH.back) / 2)); c.position.copy(m).addScaledVector(sun, 900); c.lookAt(m); c.updateMatrixWorld(true); this.X.setFromMatrixColumn(c.matrixWorld, 0); this.Y.setFromMatrixColumn(c.matrixWorld, 1);
    const b = new THREE.Box3(); for (const a of [-REACH.wide, REACH.wide]) for (const y of [-4, 9]) for (const z of [REACH.back, -REACH.ahead]) b.expandByPoint(this.v.set(x + a, y, -s + z).applyMatrix4(c.matrixWorldInverse)); Object.assign(c, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: 1, far: 1500 }); c.updateProjectionMatrix(); this.box = { w: Math.max(-b.min.x, b.max.x), y0: b.min.y, y1: b.max.y }; return true;
  }
  draw() { const r = this.r, t = r.getRenderTarget(), on = r.shadowMap.enabled, ac = r.autoClear; r.shadowMap.enabled = false; r.autoClear = true; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam); r.setRenderTarget(t); r.shadowMap.enabled = on; r.autoClear = ac; this.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(this.cam.projectionMatrix).multiply(this.cam.matrixWorldInverse); FAR_R.value = this.radius; }
  dispose() { this.rt.dispose(); }
}
