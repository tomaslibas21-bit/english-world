// The game's own marks in this look's pictures: the ring at the taxi, the arrow on the lane, the bay to stop in, the keys over
// cars one may take. They stay what they are and where they are; they lie on this town's ground, and shine enough to be read
// in its light.
import * as THREE from "three";
import type { DriveSource } from "./game";
import { ground } from "./stance";

const paint = (glow: number) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color() }, uA: { value: 1 }, uE: { value: 1 }, uT: { value: 0 }, uG: { value: glow } }, vertexShader: "varying vec3 vP; varying vec4 vK; attribute vec4 color; void main(){ vP = position; vK = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: "varying vec3 vP; varying vec4 vK; uniform vec3 uC; uniform float uA, uE, uT, uG; void main(){ float a = uA, l = 1.; vec3 c = uC; if (uG > .5) { float s = vP.z, w = fract(s * 3. + uT * .8 + abs(vP.x) * .9); l = .75 + .55 * smoothstep(.55, .95, w) * smoothstep(1., .95, w); a *= smoothstep(.52, .38, s) * (.8 + .2 * l); } else { c *= vK.rgb; a *= vK.a; } gl_FragColor = vec4(c * uE * l, clamp(a, 0., 1.));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
const M4 = new THREE.Matrix4(), AT = new THREE.Vector3(), SC = new THREE.Vector3();
export class Marks {
  /** what to draw over the picture: hangs in the game's own scene, only shown through here */ readonly group = new THREE.Group(); private arrow = paint(1); private bay = paint(0); private back: (() => void)[] = []; private t = 0;
  constructor(private G: DriveSource) {}
  /** gets them ready for one picture; `more`: something else of the game's to draw with them (its guide lights) */
  begin(dt: number, exposure: number, more: THREE.Object3D | null, cam?: THREE.PerspectiveCamera, high = 1): THREE.Object3D | null {
    const T = this.G.taxi, list: THREE.Object3D[] = more ? [more] : [], put = (o: THREE.Object3D, y: number) => { const was = o.position.y; o.position.y = y; this.back.push(() => { o.position.y = was; }); list.push(o); }, dress = (m: THREE.Mesh, q: THREE.ShaderMaterial, k: number) => { const was = m.material as THREE.MeshBasicMaterial; q.uniforms.uC.value.copy(was.color); q.uniforms.uA.value = Math.min(1, (was.transparent ? was.opacity : 0.92) * k); m.material = q; this.back.push(() => { m.material = was; }); };
    this.t += dt; for (const q of [this.arrow, this.bay]) { q.uniforms.uE.value = 1.35 / exposure; q.uniforms.uT.value = this.t; }
    const K = this.G.rides["parkingKeys"]; if (K.visible && K.count) { const c = (K.material as THREE.MeshBasicMaterial).color, was = c.clone(); c.multiplyScalar(1.1 / exposure); this.back.push(() => c.copy(was)); if (!cam || this.key(K, cam, high)) list.push(K); }
    if (T) {
      const M = T["marker"], H = T["highlight"], S = T["stopBay"]?.root; if (M.visible) { put(M, ground(M.position.x, M.position.z) + 0.03); for (const o of [T["ring"], T["halo"]]) { const c = o.material.color, was = c.clone(); c.multiplyScalar(1.3 / exposure); this.back.push(() => c.copy(was)); } }
      if (H.visible) { put(H, ground(H.position.x, H.position.z) + 0.03); dress(H, this.arrow, 1.7); }
      if (S?.visible) { put(S, ground(S.position.x, S.position.z) + 0.03); S.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.visible) { if (!(m.material as THREE.MeshBasicMaterial).transparent) dress(m, this.bay, 0.95); else { const c = (m.material as THREE.MeshBasicMaterial).color, was = c.clone(); c.multiplyScalar(1.2 / exposure); this.back.push(() => c.copy(was)); } } }); }
    }
    this.group.children = list; return list.length ? this.group : null;
  }
  /** One key only: over the nearest car one can take, from 5.5 m on, small (a fortieth of the picture's height), turned to the camera. */
  private key(K: THREE.InstancedMesh, cam: THREE.PerspectiveCamera, high: number): boolean {
    const me = this.G.rides.host.player.root.position, n = K.count; let best = -1, near = 5.5; for (let i = 0; i < n; i++) { K.getMatrixAt(i, M4); const d = Math.hypot(M4.elements[12] - me.x, M4.elements[14] - me.z); if (d < near) { near = d; best = i; } } if (best < 0) return false;
    const first = new THREE.Matrix4(); K.getMatrixAt(0, first); K.getMatrixAt(best, M4); AT.setFromMatrixPosition(M4); AT.y += ground(AT.x, AT.z); const px = Math.max(17, high / 40), far = AT.distanceTo(cam.position), k = (px / high) * 2 * far * Math.tan((cam.fov * Math.PI) / 360) / 0.78 * Math.min(1, (5.5 - near) / 0.7); M4.makeRotationFromQuaternion(cam.quaternion).scale(SC.setScalar(Math.max(1e-3, k))).setPosition(AT); K.setMatrixAt(0, M4); K.count = 1; K.instanceMatrix.needsUpdate = true;
    this.back.push(() => { K.setMatrixAt(0, first); K.count = n; K.instanceMatrix.needsUpdate = true; }); return true;
  }
  end() { for (const f of this.back.reverse()) f(); this.back.length = 0; this.group.children = []; }
  dispose() { this.arrow.dispose(); this.bay.dispose(); }
}
