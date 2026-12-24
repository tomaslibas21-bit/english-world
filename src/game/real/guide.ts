// The game's guide lights (the way to the next task and the beams over it) in the realistic look's pictures: a beam one stands in, or
// that the camera is in, is left out, so it doesn't lay a yellow veil over the whole picture.
import * as THREE from "three";

const p = new THREE.Vector3();
/** Draws with the guide lights as they should be seen from `cam` with the learner at `me`. */
export function withGuide(guide: THREE.Object3D, cam: THREE.Vector3, me: THREE.Vector3, draw: () => void) {
  const hid: THREE.Object3D[] = []; guide.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible || m.geometry.type !== "CylinderGeometry") return; m.getWorldPosition(p); if (Math.hypot(p.x - cam.x, p.z - cam.z) < 2.6 || Math.hypot(p.x - me.x, p.z - me.z) < 1.5) { m.visible = false; hid.push(m); } });
  try { draw(); } finally { for (const o of hid) o.visible = true; }
}
