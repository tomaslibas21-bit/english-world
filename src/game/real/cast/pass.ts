// Shapes and sheets on their way from the worker to the page: plain lists of numbers, handed over, not copied.
import * as THREE from "three";
import { drawList } from "./coarse";
import type { Shapes } from "./shapes";

interface List { a: THREE.TypedArray; s: number; n: boolean }
interface Geo { at: Record<string, List>; x: THREE.TypedArray | null; m: Record<string, List[]>; r: boolean; two: [number, number][] | null }
interface Pic { d: Uint8Array; w: number; h: number; flip: boolean; wrap: boolean }
type Swap<T> = T extends THREE.BufferGeometry ? Geo : T extends THREE.Texture ? Pic : T extends (infer U)[] ? Swap<U>[] : T extends THREE.TypedArray ? T : T extends object ? { [K in keyof T]: Swap<T[K]> } : T;
export type Packed = Swap<Shapes>;

const list = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): List => ({ a: a.array, s: a.itemSize, n: a.normalized });
const geo = (g: THREE.BufferGeometry): Geo => ({ at: Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, list(a)])), x: g.index?.array ?? null, m: Object.fromEntries(Object.entries(g.morphAttributes).map(([k, l]) => [k, (l ?? []).map(list)])), r: g.morphTargetsRelative, two: g.userData.lists ?? null });
const pic = (t: THREE.Texture): Pic => { const c = t.image as OffscreenCanvas, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; return { d: new Uint8Array(d.buffer), w: c.width, h: c.height, flip: t.flipY, wrap: t.wrapS === THREE.RepeatWrapping }; };
const walk = (v: unknown): unknown => { if (v instanceof THREE.BufferGeometry) return geo(v); if (v instanceof THREE.Texture) return pic(v); if (Array.isArray(v)) return v.map(walk); if (!v || typeof v !== "object" || ArrayBuffer.isView(v)) return v; return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])); };
/** What can be sent, and the memory that goes along with it. */
export function pack(s: Shapes): [Packed, ArrayBuffer[]] { const o = walk(s) as Packed, l = new Set<ArrayBuffer>(), find = (v: unknown): void => { if (ArrayBuffer.isView(v)) l.add(v.buffer as ArrayBuffer); else if (v && typeof v === "object") Object.values(v).forEach(find); }; find(o); return [o, [...l]]; }

const attr = (l: List) => new THREE.BufferAttribute(l.a, l.s, l.n), isGeo = (v: object): v is Geo => "at" in v && "x" in v && "m" in v, isPic = (v: object): v is Pic => "d" in v && "wrap" in v;
const back = (v: unknown): unknown => {
  if (!v || typeof v !== "object" || ArrayBuffer.isView(v)) return v; if (Array.isArray(v)) return v.map(back);
  if (isGeo(v)) { const g = new THREE.BufferGeometry(); for (const [k, l] of Object.entries(v.at)) g.setAttribute(k, attr(l)); if (v.x) g.setIndex(new THREE.BufferAttribute(v.x, 1)); for (const [k, l] of Object.entries(v.m)) (g.morphAttributes as Record<string, THREE.BufferAttribute[]>)[k] = l.map(attr); g.morphTargetsRelative = v.r; if (v.two) { g.userData.lists = v.two; drawList(g, 0); } return g; }
  if (isPic(v)) { const t = new THREE.DataTexture(v.d, v.w, v.h); t.colorSpace = THREE.SRGBColorSpace; t.flipY = v.flip; t.wrapS = t.wrapT = v.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, back(x)]));
};
export const unpack = (p: Packed) => back(p) as Shapes;
