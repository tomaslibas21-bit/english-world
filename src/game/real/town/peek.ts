// The street's windows show the rooms that are really behind them: each finished room's picture (rooms/index.ts PEEKS, tools/real/peek.mjs)
// is laid on the walls of a box of its size by the glass's shader (materials.ts). Only the nearest houses' pictures are kept; one comes up
// softly when one gets near. Farther off, in the upper floors and in houses without a room, the glass shows its made-up shops.
import * as THREE from "three";
import { BUILDINGS } from "../../world/layout";
import { PEEK, PEEK_N, type Tier } from "../materials";
import { PEEKS } from "../rooms";
import plans from "../rooms/plans.json";
import { LOTS } from "./plan";

const P = plans as unknown as Record<string, { w: number; d: number }>, HOUSES = LOTS.map((b) => ({ b, room: BUILDINGS.find((q) => q.id === b.id)?.loc ?? "" })).filter((q) => P[q.room]).slice(0, PEEK_N);
/** Tells every pane which house it belongs to (`g`: the town's meshes). */
export function dressWindows(g: THREE.Object3D) {
  g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m.material as THREE.Material).name !== "real-glass") return; const p = m.geometry.getAttribute("position"), n = m.geometry.getAttribute("normal"), a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const x = p.getX(i) - n.getX(i) * 0.4, z = p.getZ(i) - n.getZ(i) * 0.4; a[i] = 1 + HOUSES.findIndex(({ b }) => Math.abs(x - b.x) < b.w / 2 + 0.05 && Math.abs(z - b.z) < b.d / 2 + 0.05); } m.geometry.setAttribute("lot", new THREE.BufferAttribute(a, 1)); });
}
/** Keeps the pictures of the houses near by behind their windows. */
export class Peeks {
  private size: [number, number, number]; private tex: THREE.DataArrayTexture | null = null; private held: number[] = []; private busy = false; private bad = new Set<number>(); private wait = 0; private g: CanvasRenderingContext2D | null = null;
  constructor(private r: THREE.WebGLRenderer, private base: string, private tier: Tier) { this.size = tier === "pc" ? [1536, 512, 8] : [768, 256, 6]; for (const c of PEEK.c.value) c.w = 0; for (const b of PEEK.b.value) b.w = 0; }
  update(dt: number, eye: THREE.Vector3) {
    for (const i of this.held) if (i >= 0) { const c = PEEK.c.value[i]; if (c.w < 1) c.w = Math.min(1, c.w + dt * 1.4); }
    if (this.busy || (this.wait -= dt) > 0) return; this.wait = 0.5; const far = (i: number) => { const b = HOUSES[i].b; return Math.hypot(Math.max(0, Math.abs(eye.x - b.x) - b.w / 2), Math.max(0, Math.abs(eye.z - b.z) - b.d / 2)); };
    let best = -1, near = 62; HOUSES.forEach((q, i) => { if (!(q.room in PEEKS) || this.held.includes(i) || this.bad.has(i)) return; const f = far(i); if (f < near) { near = f; best = i; } }); if (best < 0) return;
    const n = this.size[2]; let k = this.held.length; if (k >= n) { let most = near + 8; k = -1; this.held.forEach((i, j) => { const f = far(i); if (f > most) { most = f; k = j; } }); if (k < 0) return; } void this.fetch(best, k);
  }
  private async fetch(i: number, k: number) {
    this.busy = true; const { b, room } = HOUSES[i], [w, h, n] = this.size; try {
      const im = await new THREE.ImageLoader().loadAsync(`${this.base}rooms/${room}-in${this.tier === "pc" ? "" : "-s"}.webp`);
      if (!this.g) { const c = document.createElement("canvas"); c.width = w; c.height = h; this.g = c.getContext("2d", { willReadFrequently: true })!; this.g.translate(0, h); this.g.scale(1, -1); } // (the picture's lowest row first)
      if (!this.tex) { const t = new THREE.DataArrayTexture(new Uint8Array(w * h * 4 * n), w, h, n); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.r.initTexture(t); PEEK.map.value = this.tex = t; }
      const old = this.held[k]; if (old !== undefined) { PEEK.b.value[old].w = 0; PEEK.c.value[old].w = 0; } this.g.drawImage(im, 0, 0, w, h); (this.tex.image.data as Uint8Array).set(this.g.getImageData(0, 0, w, h).data, k * w * h * 4); this.tex.addLayerUpdate(k); this.tex.needsUpdate = true;
      const f = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[b.face], along = Math.abs(f[0]) > 0.5, W = along ? b.d : b.w, D = along ? b.w : b.d, R = P[room]; PEEK.a.value[i].set(b.x, b.z, f[1], -f[0]); PEEK.b.value[i].set(R.w / W, R.d / D, b.door - W / 2, k + 1); PEEK.c.value[i].set(R.w / 2, PEEKS[room], R.d / 2, 0); this.held[k] = i;
    } catch { this.bad.add(i); } this.busy = false;
  }
}
