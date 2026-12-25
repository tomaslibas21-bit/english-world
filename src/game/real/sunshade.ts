// The sun's fine shade round the learner is drawn anew every seven metres they walk: on a phone that alone was up to 300,000 triangles more in that one picture, a hitch each time.
// So it is made in two pictures (three beyond the town), on a second sheet nobody looks at yet: first plants, cars and people, then the town itself, then the cenote's and the ruins' land where it is
// there; when it is whole the two sheets change places.
import * as THREE from "three";
import { sunSees } from "./squares";

export class SunShade {
  /** 0: nothing to do, 1: the first part is next, 2 and more: `late[step - 2]` */ step = 0; /** what has a picture of its own, one after the other (`sun.userData.turn` says whose turn it is) */ late: THREE.Object3D[]; private twin = new THREE.DirectionalLight(); private hid: THREE.Object3D[] = [];
  /** `set`: puts a light where the sun stands for somebody at x, z; `cast`: those that throw shade near x, z stand ready (or no longer); `done`: the new sheet is the sun's now. */
  constructor(private r: THREE.WebGLRenderer, private sun: THREE.DirectionalLight, town: THREE.Object3D, private root: THREE.Object3D, private set: (l: THREE.DirectionalLight, x: number, z: number) => void, private cast: (x: number, z: number, on: boolean) => void, private done: () => void, thin: (s: THREE.LightShadow) => void) {
    this.late = [town]; const a = sun.shadow, b = this.twin.shadow, c = a.camera; this.twin.castShadow = true; b.mapSize.copy(a.mapSize); Object.assign(b.camera, { left: c.left, right: c.right, top: c.top, bottom: c.bottom, near: c.near, far: c.far }); b.autoUpdate = false; thin(b);
    const m = r.shadowMap as unknown as { render(l: unknown[], s: unknown, c: unknown): void }, draw = m.render; m.render = (l, s, c) => { if (this.step && !this.off && r.shadowMap.enabled && l.includes(sun)) this.half((q) => draw.call(m, q, s, c)); draw.call(m, l, s, c); };
  }
  private off = false; private x = 0; private z = 0;
  begin(x: number, z: number) { this.x = x; this.z = z; this.set(this.twin, x, z); sunSees(this.twin.shadow, this.twin); this.cast(x, z, true); this.step = 1; this.sun.userData.turn = null; }
  /** (the sun moved in one go meanwhile: what was begun is no longer wanted) */
  forget() { this.step = 0; this.sun.userData.turn = null; }
  private half(draw: (l: unknown[]) => void) {
    const { r, sun, twin, late } = this, first = this.step === 1, one = late[this.step - 2]; this.hid.length = 0; const hide = (o: THREE.Object3D) => { if (o.visible) { o.visible = false; this.hid.push(o); } };
    if (first) late.forEach(hide); else { for (const o of this.root.children) if (o !== one) hide(o); const S = this.root.parent; if (S) for (const o of S.children) if (o !== this.root) hide(o); }
    const clear = r.clear; if (!first) r.clear = () => {}; twin.shadow.needsUpdate = true; try { draw([twin]); } finally { r.clear = clear; for (const o of this.hid) o.visible = true; }
    if (first) this.cast(this.x, this.z, false); do this.step++; while (late[this.step - 2] && !late[this.step - 2].visible); sun.userData.turn = late[this.step - 2] ?? null; if (sun.userData.turn) return;
    this.step = 0; const a = sun.shadow, b = twin.shadow, m = a.map; a.map = b.map; b.map = m; a.matrix.copy(b.matrix); this.set(sun, this.x, this.z); this.done();
  }
  dispose() { this.off = true; this.step = 0; this.twin.shadow.map?.depthTexture?.dispose(); this.twin.shadow.map?.dispose(); }
}
