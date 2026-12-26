// The sun's fine shade round the learner is drawn anew every seven metres they walk: on a phone that alone was up to 400,000 triangles more in that one picture, a hitch each time (and on a
// computer, whose sheet is four times as large, one a second for whoever runs, two in the first flight).
// So it is made bit by bit, in four to twelve pictures, on a second sheet nobody looks at yet; when it is whole the two sheets change places. (Whatever throws it stands still: who moves has a shade of their own.)
import * as THREE from "three";
import { sunSees } from "./squares";

/** So many triangles a picture: on a phone, on a computer. */
export const BIT = { phone: 30000, pc: 150000 };
export class SunShade {
  /** it is being made; `sun.userData.turn` says so to those who have plants of their own out there (west/) */ busy = false; private twin = new THREE.DirectionalLight(); private left: THREE.Object3D[] | null = null; private off = false; private x = 0; private z = 0;
  private few = { visible: true, layers: { test: () => false }, children: [] as THREE.Object3D[] };
  /** `set`: puts a light where the sun stands for somebody at x, z; `cast`: those that throw shade near x, z stand ready (or no longer); `done`: the new sheet is the sun's now. */
  constructor(private r: THREE.WebGLRenderer, private sun: THREE.DirectionalLight, private set: (l: THREE.DirectionalLight, x: number, z: number) => void, private cast: (x: number, z: number, on: boolean) => void, private done: () => void, thin: (s: THREE.LightShadow) => void, private most = BIT.phone) {
    const a = sun.shadow, b = this.twin.shadow, c = a.camera; this.twin.castShadow = true; b.mapSize.copy(a.mapSize); Object.assign(b.camera, { left: c.left, right: c.right, top: c.top, bottom: c.bottom, near: c.near, far: c.far }); b.autoUpdate = false; thin(b);
    const m = r.shadowMap as unknown as { render(l: unknown[], s: unknown, c: unknown): void }, draw = m.render; m.render = (l, s, c) => { if (this.busy && !this.off && r.shadowMap.enabled && (r.shadowMap.autoUpdate || r.shadowMap.needsUpdate) /* (a picture that draws no shade, soft.ts, isn't the one to do it in: nothing would come onto the sheet) */ && l.includes(sun)) this.bit(s as THREE.Object3D, (q) => draw.call(m, [this.twin], q, c)); draw.call(m, l, s, c); };
  }
  begin(x: number, z: number) { this.x = x; this.z = z; this.set(this.twin, x, z); sunSees(this.twin.shadow, this.twin); this.cast(x, z, true); this.busy = true; this.left = null; this.sun.userData.turn = true; }
  /** (the sun moved in one go meanwhile: what was begun is no longer wanted) */
  forget() { if (this.busy) this.end(); }
  private end() { this.busy = false; this.left = null; this.few.children = []; this.cast(this.x, this.z, false); this.sun.userData.turn = null; }
  private bit(scene: THREE.Object3D, draw: (s: unknown) => void) {
    const { r, sun, twin, few } = this; let first = false; if (!this.left) { first = true; const l: THREE.Object3D[] = (this.left = []), go = (o: THREE.Object3D) => { if (!o.visible) return; if (o.castShadow && (o as THREE.Mesh).isMesh) l.push(o); else for (const c of o.children) go(c); }; go(scene); }
    const n = r.info.render, had = n.triangles, clear = r.clear; try { do { few.children = this.left.splice(0, 2); twin.shadow.needsUpdate = true; if (!first) r.clear = () => {}; draw(few); first = false; } while (this.left.length && n.triangles - had < this.most); } finally { r.clear = clear; }
    if (this.left.length) return; this.end(); const a = sun.shadow, b = twin.shadow, m = a.map; if (!b.map) return; a.map = b.map; b.map = m; a.matrix.copy(b.matrix); this.set(sun, this.x, this.z); this.done();
  }
  /** (the sun's sheet has another size now, pace.ts: so has this one, from the next time on) */
  sized() { this.forget(); const a = this.sun.shadow, b = this.twin.shadow; if (b.mapSize.equals(a.mapSize)) return; (b.map as THREE.WebGLRenderTarget | null)?.depthTexture?.dispose(); b.map?.dispose(); b.map = null; b.mapSize.copy(a.mapSize); }
  dispose() { this.off = true; this.busy = false; this.twin.shadow.map?.depthTexture?.dispose(); this.twin.shadow.map?.dispose(); }
}
