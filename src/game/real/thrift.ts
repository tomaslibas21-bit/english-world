// Saves memory without anybody seeing it. A phone closes a page that takes too much: so whatever is on the graphics card isn't kept a second time in the
// page's own memory, numbers are only as long as they have to be, and pictures nobody looks at (the colour behind a shadow) are as small as they can be.
import * as THREE from "three";

/** On in the game (cinematic.ts); off on the pages that hand the shapes and sheets to whoever works out the light. */
export const THRIFT = { on: false };
const empty = new Map<unknown, unknown>(), nothing = (a: { constructor: unknown }) => { const C = a.constructor as new (n: number) => THREE.TypedArray; let e = empty.get(C); if (!e) empty.set(C, (e = new C(0))); return e as THREE.TypedArray; };
function gone(this: THREE.BufferAttribute) { this.array = nothing(this.array); }
/** Shapes that never change again: their numbers go once they are on the card, colours and places in the light map get short numbers.
 *  (Not for shapes somebody still reads, moves or puts together with others. When the card loses everything, the town is built again anyway.) */
export function slim(root: THREE.Object3D) {
  if (!THRIFT.on) return root; const done = new Set<THREE.BufferGeometry>(); root.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (!g || done.has(g)) return; done.add(g); short(g); once(g); }); return root;
}
/** Shorter numbers where nobody can tell: four times 16 bits for a colour, twice 16 bits for a place in a picture that is not repeated. */
export function short(g: THREE.BufferGeometry) {
  const c = g.getAttribute("color") as THREE.BufferAttribute | undefined, u = g.getAttribute("uv1") as THREE.BufferAttribute | undefined;
  if (c && c.array instanceof Float32Array && !(c as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute && c.itemSize === 4) { const a = c.array, h = new Uint16Array(a.length), f = THREE.DataUtils.toHalfFloat, was = new Map<number, number>(); for (let i = 0; i < a.length; i++) { let q = was.get(a[i]); if (q === undefined) { q = f(a[i]); if (was.size < 5000) was.set(a[i], q); } h[i] = q; } g.setAttribute("color", new THREE.Float16BufferAttribute(h, 4)); }
  if (u && u.array instanceof Float32Array) { const a = u.array; let ok = true; for (let i = 0; i < a.length && ok; i++) ok = a[i] >= 0 && a[i] <= 1; if (ok) { const h = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) h[i] = Math.round(a[i] * 65535); g.setAttribute("uv1", new THREE.BufferAttribute(h, 2, true)); } }
}
/** This shape's numbers leave the page's memory as soon as the card has them. */
export function once(g: THREE.BufferGeometry) { if (!g.boundingSphere) g.computeBoundingSphere(); for (const a of [...Object.values(g.attributes), g.index]) { const b = a as THREE.BufferAttribute | null; if (b?.isBufferAttribute && !(b as THREE.InstancedBufferAttribute).isInstancedBufferAttribute && b.usage === THREE.StaticDrawUsage) b.onUpload(gone); } }
/** A drawn sheet that is only looked at from now on: the page lets go of the canvas once the card has it. */
export function sheetOnce<T extends THREE.Texture>(t: T): T { if (!THRIFT.on) return t; const was = t.onUpdate; t.onUpdate = (q) => { was?.(q); const c = t.image as unknown; if (c instanceof HTMLCanvasElement) { c.width = c.height = 1; } else if (c && ArrayBuffer.isView((c as { data?: unknown }).data)) (c as { data: unknown }).data = null; t.onUpdate = was; }; return t; }
/** A picture of depths alone: the colour that has to be there is one byte a point instead of four. */
export function depths(w: number, h: number, depth: THREE.DepthTexture) { return new THREE.WebGLRenderTarget(w, h, { depthTexture: depth, format: THREE.RedFormat, generateMipmaps: false }); }
/** The same for the sun's own shadow picture, which three.js makes itself. */
export function thinShadow(s: THREE.LightShadow) { let m = s.map; Object.defineProperty(s, "map", { configurable: true, enumerable: true, get: () => m, set(v: THREE.WebGLRenderTarget | null) { if (v && v.texture.format === THREE.RGBAFormat && v.texture.type === THREE.UnsignedByteType) v.texture.format = THREE.RedFormat; m = v; } }); }
/** What the game's own drawn town has on the card, while this look draws instead of it: it comes back by itself as soon as it is drawn again. */
export function asleep(root: THREE.Object3D) {
  const seen = new Set<unknown>(); root.traverse((o) => { const m = o as THREE.Mesh & { shadow?: THREE.LightShadow }; if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } if (m.shadow?.map) { m.shadow.map.depthTexture?.dispose(); m.shadow.map.dispose(); m.shadow.map = null; m.shadow.needsUpdate = true; }
    for (const q of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) { if (seen.has(q)) continue; seen.add(q); for (const v of Object.values(q)) if (v instanceof THREE.Texture && !v.isRenderTargetTexture && !seen.has(v)) { seen.add(v); v.dispose(); } } });
}
