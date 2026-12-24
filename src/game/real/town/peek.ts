// The street's windows show the rooms that are really behind them: each finished room's picture (rooms/index.ts PEEKS, tools/real/peek.mjs)
// is laid on the walls of a box of its size by the glass's shader (materials.ts). The pictures come one by one after the town is up;
// until then, and in the upper floors and houses without a room, the glass shows its made-up shops.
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
/** Fetches the pictures and hangs them behind the windows. */
export async function loadPeeks(r: THREE.WebGLRenderer, base: string, tier: Tier) {
  const [w, h] = tier === "pc" ? [768, 384] : [384, 192], ids = HOUSES.filter((q) => q.room in PEEKS); if (!ids.length) return; const t = new THREE.DataArrayTexture(new Uint8Array(w * h * 4 * ids.length), w, h, ids.length); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; r.initTexture(t); PEEK.map.value.dispose(); PEEK.map.value = t;
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true })!; g.translate(0, h); g.scale(1, -1); // (the picture's lowest row first)
  for (const [k, { b, room }] of ids.entries()) try {
    const im = await new THREE.ImageLoader().loadAsync(`${base}rooms/${room}-in${tier === "pc" ? "" : "-s"}.webp`); g.drawImage(im, 0, 0, w, h); (t.image.data as Uint8Array).set(g.getImageData(0, 0, w, h).data, k * w * h * 4); t.addLayerUpdate(k); t.needsUpdate = true;
    const i = HOUSES.findIndex((q) => q.b === b), f = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[b.face], along = Math.abs(f[0]) > 0.5, W = along ? b.d : b.w, D = along ? b.w : b.d, R = P[room], tall = PEEKS[room]; PEEK.a.value[i].set(b.x, b.z, f[1], -f[0]); PEEK.b.value[i].set(R.w / W, R.d / D, b.door - W / 2, k + 1); PEEK.c.value[i].set(R.w / 2, tall, R.d / 2, 1.5);
  } catch (e) { console.warn("no picture of", room, e); }
}
