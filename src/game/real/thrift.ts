// Saves memory without anybody seeing it. A phone closes a page that takes too much: so whatever is on the graphics card isn't kept a second time in the
// page's own memory, numbers are only as long as they have to be, and pictures nobody looks at (the colour behind a shadow) are as small as they can be.
import * as THREE from "three";
import { AGAIN, arrived, fetchFile, rest, standstill } from "./line";
import { after } from "./shaders/pieces";
import { clearWaiting, still } from "./squeeze";

/** On in the game (cinematic.ts); off on the pages that hand the shapes and sheets to whoever works out the light. */
export const THRIFT = { on: false, /** a phone */ phone: false };
/** A picture, tried three times, or an error, also when the line has come to a standstill (line.ts). A late picture has no owner. */
export async function loadPicture(url: string, fresh = false): Promise<THREE.Texture> {
  if (BESIDE && THRIFT.on && !THRIFT.phone && PEOPLE.test(url)) try { return await ofPeople(url); } catch (e) { console.warn("beside", url, e); }
  return element(url, fresh);
}
/** People's faces, skins, hair and clothes: they come while one walks past, and each was unpacked on the page at the first picture that wanted it. Here they come finished (`unpackedBeside`), turned over as they are wanted (`flipY`).
 *  Some are kept for the whole visit: should the card lose everything, they come back out of their file, as before. */
const PEOPLE = /\/real\/(cast|folk)\/[^/?#]+\.webp/;
async function ofPeople(url: string): Promise<THREE.Texture> {
  const got = await fetchFile(url); if (!got.ok) throw new Error("no picture " + url); const t = await unpackedBeside(await got.blob(), true); let away = false;
  const again = () => { const im = new Image(); im.onload = () => { if (away) return; (t.source as { data: unknown }).data = im; t.flipY = true; t.needsUpdate = true; }; im.src = url; }; kept.add(again); t.addEventListener("dispose", () => { away = true; kept.delete(again); }); return t;
}
/** …as an <img>: whoever wants to can read it. */
async function element(url: string, fresh: boolean): Promise<THREE.Texture> {
  for (let i = 0; ; i++) {
    let still = false;
    try {
      return await new Promise<THREE.Texture>((ok, no) => {
        const end = standstill(() => { still = true; no(new Error("no answer for " + url)); });
        // A broken picture can be a cached success (an error page with status 200): each retry has its own address.
        const src = i ? url.replace(/^[^#]*/, (path) => path + (path.includes("?") ? "&" : "?") + "retry=" + (fresh ? Date.now() : i)) : url;
        new THREE.TextureLoader().load(src, (t) => { end(); arrived(); if (still) t.dispose(); else ok(t); }, undefined, () => { end(); no(new Error("no picture " + url)); });
      });
    } catch (e) { if (still || !AGAIN[i]) throw e; }
    await rest(AGAIN[i]);
  }
}
/** A picture's file, unpacked beside the page (`pictureBeside`), where the browser can; else null. */
export const bitmapOf = async (file: Blob, over = true): Promise<THREE.Texture | null> => (BESIDE && THRIFT.on && !THRIFT.phone ? unpackedBeside(file, over).catch(() => null) : null);
async function unpackedBeside(file: Blob, over: boolean): Promise<THREE.Texture> {
  const im = await createImageBitmap(file, { imageOrientation: over ? "flipY" : "none", premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const size = { width: im.width, height: im.height }, t = new THREE.Texture(im as unknown as HTMLImageElement), away = () => { im.close(); (t.source as { data: unknown }).data = size; }; t.flipY = over; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; after(away); }; t.addEventListener("dispose", away); return t;
}
/** Computers with a browser of Chromium's family: a picture can be unpacked beside the page. */
const BESIDE = typeof createImageBitmap === "function" && typeof navigator !== "undefined" && /Chrom(e|ium)\/\d/.test(navigator.userAgent) && !/Mobile|Android/.test(navigator.userAgent);
/** The same for large pictures that come while somebody walks about. Out of an <img> the card gets its points only when it first wants them, and the page unpacks them there and then: thirty milliseconds for 2048 x 2048 points,
 *  two late pictures for each. Here they are unpacked beside the page and handed over finished; then the page lets go of them, so nobody can read them later. `over`: whether it is turned over (three.js: `flipY`, which has no say in
 *  a finished picture: say it here, not afterwards). */
export async function pictureBeside(url: string, over = true, fresh = false): Promise<THREE.Texture> {
  if (BESIDE && THRIFT.on && !THRIFT.phone) try {
    const got = await fetchFile(url); if (!got.ok) throw new Error("no picture " + url); return await unpackedBeside(await got.blob(), over);
  } catch (e) { console.warn("beside", url, e); }
  const t = await element(url, fresh); t.flipY = over; return t;
}
/** Three clamps to MAX_SAMPLES, but multisampling may be absent specifically for RGBA16F. */
export function halfSamples(r: THREE.WebGLRenderer, requested: number) {
  const gl = r.getContext() as WebGL2RenderingContext;
  const counts: Int32Array | null = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
  return Math.min(requested, Math.max(0, ...(counts ?? [])));
}
const empty = new Map<unknown, unknown>(), nothing = (a: { constructor: unknown }) => { const C = a.constructor as new (n: number) => THREE.TypedArray; let e = empty.get(C); if (!e) empty.set(C, (e = new C(0))); return e as THREE.TypedArray; };
function gone(this: THREE.BufferAttribute) { this.array = nothing(this.array); }
/** Shapes that never change again: their numbers go once they are on the card, colours and places in the light map get short numbers.
 *  `fresh`: nothing of it has been drawn yet, so its numbers can still be made shorter.
 *  (Not for shapes somebody still reads, moves or puts together with others. When the card loses everything, the town is built again anyway.) */
export function slim(root: THREE.Object3D, fresh = false) {
  if (!THRIFT.on) return root; each(root, (g) => { if (fresh) short(g); once(g); });
  // (three.js asks somebody who bends how large they are, point by point, before it draws them: told now)
  root.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.boundingSphere) m.boundingSphere = m.geometry.boundingSphere!.clone(); }); return root;
}
/** Only the shorter numbers, for shapes that somebody still reads for a while (`slim` later): one after the other (turns.ts). */
export function* briefly(root: THREE.Object3D): Generator<void, void> { if (!THRIFT.on) return; const l: THREE.BufferGeometry[] = []; each(root, (g) => { l.push(g); }); for (const g of l) { short(g); yield; } }
function each(root: THREE.Object3D, f: (g: THREE.BufferGeometry) => void) {
  const done = new Set<THREE.BufferGeometry>(); root.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (!g || done.has(g)) return; done.add(g); f(g); });
}
/** Shorter numbers where nobody can tell: four times 16 bits for a colour, twice 16 bits for a place in a picture that is not repeated. */
export function short(g: THREE.BufferGeometry) {
  const c = g.getAttribute("color") as THREE.BufferAttribute | undefined, u = g.getAttribute("uv1") as THREE.BufferAttribute | undefined;
  if (c && c.array instanceof Float32Array && !(c as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute && c.itemSize === 4) { const a = c.array, h = new Uint16Array(a.length), f = THREE.DataUtils.toHalfFloat, was = new Map<number, number>(); for (let i = 0; i < a.length; i++) { let q = was.get(a[i]); if (q === undefined) { q = f(a[i]); if (was.size < 5000) was.set(a[i], q); } h[i] = q; } g.setAttribute("color", new THREE.Float16BufferAttribute(h, 4)); }
  if (u && u.array instanceof Float32Array) { const a = u.array; let ok = true; for (let i = 0; i < a.length && ok; i++) ok = a[i] >= 0 && a[i] <= 1; if (ok) { const h = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) h[i] = Math.round(a[i] * 65535); g.setAttribute("uv1", new THREE.BufferAttribute(h, 2, true)); } }
}
/** How large a shape was before its numbers went: another shape made of the same places asks for it later (three.js would find no number and always draw it). */
const spheres = new WeakMap<object, THREE.Sphere>();
{ const P = THREE.BufferGeometry.prototype, was = P.computeBoundingSphere; P.computeBoundingSphere = function (this: THREE.BufferGeometry) { const p = this.attributes.position as THREE.BufferAttribute | undefined, s = p?.array && !p.array.length ? spheres.get(p) : undefined; if (s) (this.boundingSphere ??= new THREE.Sphere()).copy(s); else if (p?.array instanceof Float32Array && p.itemSize === 3 && p.array.length && (!this.morphAttributes.position || this.morphTargetsRelative) && !(p as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) { round(this, p.array, p.count * 3); /* (a face that changes moves by a few centimetres at most: three.js went through all its changes, point by point) */ if (this.morphAttributes.position) this.boundingSphere!.radius += 0.1; } else was.call(this); }; }
/** The same ball three.js finds (middle of the box, farthest point), straight from the list: a room's largest shape took a third of a second otherwise. */
function round(g: THREE.BufferGeometry, a: Float32Array, n: number) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; for (let i = 0; i < n; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const s = (g.boundingSphere ??= new THREE.Sphere()), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; let r = 0; for (let i = 0; i < n; i += 3) { const x = a[i] - cx, y = a[i + 1] - cy, z = a[i + 2] - cz, d = x * x + y * y + z * z; if (d > r) r = d; } s.center.set(cx, cy, cz); s.radius = Math.sqrt(r);
}
/** This shape's numbers leave the page's memory as soon as the card has them. */
export function once(g: THREE.BufferGeometry) {
  if (!g.boundingSphere) g.computeBoundingSphere(); if (g.attributes.position && g.boundingSphere) spheres.set(g.attributes.position, g.boundingSphere.clone());
  // (what is there already is handed over once more, then it goes)
  for (const a of [...Object.values(g.attributes), g.index]) { const b = a as THREE.BufferAttribute | null; if (b?.isBufferAttribute && !(b as THREE.InstancedBufferAttribute).isInstancedBufferAttribute && b.usage === THREE.StaticDrawUsage && b.array.length) { b.onUpload(gone); b.needsUpdate = true; } }
}
/** The same for a new list of triangles alone. */
export const onceList = (g: THREE.BufferGeometry) => { g.index?.onUpload(gone); };
/** Hair: its directions, colours and which points it follows in short numbers, and gone from the page once the card has them (nobody asks a hair where it is). */
export function hairs(m: THREE.Mesh) {
  const g = m.geometry; for (const k of ["aT", "aC"]) { const a = g.getAttribute(k) as THREE.BufferAttribute | undefined; if (a?.itemSize === 4 && a.array instanceof Float32Array) { const h = new Uint16Array(a.array.length), f = THREE.DataUtils.toHalfFloat; for (let i = 0; i < h.length; i++) h[i] = f(a.array[i]); g.setAttribute(k, new THREE.Float16BufferAttribute(h, 4)); } }
  const w = g.getAttribute("skinWeight") as THREE.BufferAttribute | undefined; if (w?.array instanceof Float32Array) { const h = new Uint16Array(w.array.length); for (let i = 0; i < h.length; i++) h[i] = Math.round(w.array[i] * 65535); g.setAttribute("skinWeight", new THREE.BufferAttribute(h, 4, true)); } if (THRIFT.on) once(g);
}
/** The hair of somebody who is finished (it was only done for the woman: the man's and Don Rigo's lay twice in the page and at full length on the card, 90 MB). */
export function lean(root: THREE.Object3D) {
  if (!THRIFT.on) return; root.traverse((o) => { const m = o as THREE.SkinnedMesh, a = m.geometry?.getAttribute("aT") as THREE.BufferAttribute | undefined; if (!a || !m.geometry.getAttribute("aC") || !a.array?.length || a.usage !== THREE.StaticDrawUsage) return; if (m.isSkinnedMesh && m.frustumCulled && !m.boundingSphere) m.computeBoundingSphere(); hairs(m); });
}
/** The numbers of faces that change: the picture on the card has them all, so they go as soon as it is there (`thinMorphs`), or once they have been drawn. */
export function slimMorphs(root: THREE.Object3D) {
  if (!THRIFT.on) return; const held = new Map<THREE.TypedArray, number>(), seen = new Set<THREE.BufferGeometry>();
  root.traverse((o) => { const m = o as THREE.Mesh, g = m.geometry, A = g?.morphAttributes; if (!A?.position?.length) return; if (!seen.has(g)) { seen.add(g); for (const l of Object.values(A)) for (const b of l ?? []) held.set(b.array, (held.get(b.array) ?? 0) + 1); } g.userData.once = true; const was = m.onAfterRender; m.onAfterRender = function (...a) { was.apply(this, a); changed(g); m.onAfterRender = was; }; });
  for (const [a, n] of held) if (n === 1) alone.add(a);
}
/** Lists that lie in one place only. */
const alone = new WeakSet<THREE.TypedArray>();
const changed = (g: THREE.BufferGeometry) => { for (const l of Object.values(g.morphAttributes)) for (const b of l ?? []) if (b.array.length) { const a = b.array; gone.call(b as THREE.BufferAttribute); if (alone.has(a)) free(a); } };
/** Numbers nobody else holds: their memory is given back now, not at the page's next clean-up (that comes when so and so much is lying about, and holds up the picture). */
const free = (a: THREE.TypedArray | null) => { const b = a?.buffer as (ArrayBuffer & { transfer?: (n: number) => unknown }) | undefined; if (a?.byteLength && a.byteLength === b!.byteLength) b!.transfer?.(0); };
/** The shape that is being drawn, if it changes (kinds.ts): a picture of changes doesn't say whose it is. Null afterwards. */
let drawn: THREE.BufferGeometry | null = null, whole: (() => void) | null = null;
export const drawing = (g: THREE.BufferGeometry | null) => { drawn = g; whole?.(); };
const NUMBERS = (globalThis as unknown as { Float16Array?: new (b: ArrayBufferLike) => { [i: number]: number } }).Float16Array, NONE = { count: 0 } as unknown as THREE.BufferAttribute;
/** All changes of a shape as half-long numbers, laid out as three.js (r186, WebGLMorphtargets) lays them out; null: not a shape this knows how to. Three.js itself wrote them into a list twice as long first, number by number: 30 ms and 9 MB for
 *  each face, in the middle of a picture. Here it finds nothing left to write (`NONE`) until the drawing is over (`whole`). */
function halves(g: THREE.BufferGeometry, im: { width: number; height: number; depth: number }): Uint16Array | null {
  const { position: P, normal: N, color } = g.morphAttributes as Record<string, THREE.BufferAttribute[] | undefined>, n = g.attributes.position?.count ?? 0, step = N ? 8 : 4, row = im.width * im.height * 4;
  if (!P || color || P.length !== im.depth || (N && N.length !== P.length) || n * step > row || ![...P, ...(N ?? [])].every((a) => a.array instanceof Float32Array && a.itemSize === 3 && !a.normalized && (a.array.length === n * 3 || !a.array.length))) return null;
  const h = new Uint16Array(row * P.length), o: { [i: number]: number } = NUMBERS ? new NUMBERS(h.buffer) : h, f = NUMBERS ? (x: number) => x : THREE.DataUtils.toHalfFloat;
  const put = (a: ArrayLike<number>, at: number) => { if (NUMBERS) for (let i = 0, k = at; i < a.length; i += 3, k += step) { o[k] = a[i]; o[k + 1] = a[i + 1]; o[k + 2] = a[i + 2]; } else for (let i = 0, k = at; i < a.length; i += 3, k += step) for (let j = 0; j < 3; j++) { const x = a[i + j]; if (x) o[k + j] = f(x); } };
  for (let i = 0; i < P.length; i++) { put(P[i].array, row * i); if (N) put(N[i].array, row * i + 4); }
  const all = [P, N].map((l) => l && ([l, l.slice()] as const)); for (const q of all) q?.[0].fill(NONE); whole = () => { whole = null; for (const q of all) q?.[1].forEach((a, i) => { q[0][i] = a; }); };
  return h;
}
/** Faces that change (morphs): three.js keeps them as one large picture of long numbers, on the card and in the page. Half as long is plenty for a few millimetres, and the page's copy goes. */
export function thinMorphs() {
  const P = THREE.DataArrayTexture.prototype; if (Object.getOwnPropertyDescriptor(P, "needsUpdate")) return;
  Object.defineProperty(P, "needsUpdate", { configurable: true, set(this: THREE.DataArrayTexture, v: boolean) {
    if (v !== true) return; this.version++; this.source.needsUpdate = true; const im = this.image as { data: unknown; width: number; height: number; depth: number }; let f = THRIFT.on && this.type === THREE.FloatType && !this.onUpdate && im.data instanceof Float32Array ? im.data : null; if (!f) return;
    this.type = THREE.HalfFloatType; const g = drawn; let h: Uint16Array | null = g && halves(g, im); if (h) { free(f); f = null; }
    // (a shape it doesn't know: three.js fills the numbers in after this and hands them over later, so they are made short when they are asked for)
    Object.defineProperty(im, "data", { configurable: true, enumerable: true, get() { if (!h && f) { h = new Uint16Array(f.length); const q = THREE.DataUtils.toHalfFloat; for (let i = 0; i < f.length; i++) if (f[i]) h[i] = q(f[i]); free(f); f = null; } return h; } });
    this.onUpdate = () => { whole?.(); free(h); free(f); f = h = null; if (g?.userData.once) changed(g); };
  } });
}
/** Sheets that a file keeps for good, how to forget them: when the card has lost everything they are drawn anew. */
const kept = new Set<() => void>();
/** A drawn sheet that a variable keeps for good: `forget` empties the variable once the card has lost everything (the drawn sheets are lost with it as a rule, and would come back black). */
let lossEpoch = 0;
export const contextEpoch = () => lossEpoch;
export const anew = (forget: () => void) => void kept.add(forget);
export const forgetSheets = () => { lossEpoch++; clearWaiting(); const l = [...kept]; kept.clear(); for (const f of l) f(); };
/** A drawn sheet that is only looked at from now on: the page lets go of the canvas once the card has it. `forget`: for one that a variable of the file keeps for good (and that nobody disposes of): empties the variable. */
export function sheetOnce<T extends THREE.Texture>(t: T, forget?: () => void): T { if (!THRIFT.on) return t; if (forget) kept.add(forget); const was = t.onUpdate; t.onUpdate = (q) => { was?.(q); const c = t.image as unknown; if (c instanceof HTMLCanvasElement) { Object.assign(t.userData, { w: c.width, h: c.height }); c.width = c.height = 1; still(t); } else if (c && ArrayBuffer.isView((c as { data?: unknown }).data)) (c as { data: unknown }).data = null; t.onUpdate = was; }; return t; }
/** A downloaded picture that nobody reads again: once the card has it, the page lets go of it (its points, unpacked, are as large as on the card). */
export function pictureOnce<T extends THREE.Texture>(t: T): T { if (!THRIFT.on) return t; const was = t.onUpdate; t.onUpdate = (q) => { was?.(q); const c = t.image as unknown; if (c instanceof HTMLImageElement) t.source.data = { width: c.naturalWidth, height: c.naturalHeight }; t.onUpdate = was; }; return t; }
/** A picture of depths alone, once it has been drawn: three.js wants a colour beside it that nobody looks at (one byte a point: a quarter of its size). It is taken off again. */
let lone: boolean | null = null; /* (whether this card takes depths without a colour beside them: asked once. Each such question waits until the card is through with everything it has been sent, up to half a second in the middle of a picture) */
export function bare(r: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget | null) {
  if (!THRIFT.on || !rt) return; const P = r.properties as unknown as { get(o: object): { __webglFramebuffer?: WebGLFramebuffer; __webglTexture?: WebGLTexture } }, f = P.get(rt).__webglFramebuffer, c = P.get(rt.texture).__webglTexture, gl = r.getContext() as WebGL2RenderingContext; if (!f || !c || rt.userData_bare === c) return;
  const was = r.getRenderTarget(); r.setRenderTarget(rt); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); if ((lone ??= gl.isContextLost() ? null : gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE)) gl.deleteTexture(c); else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); rt.userData_bare = c; r.setRenderTarget(was);
}
declare module "three" { interface WebGLRenderTarget { userData_bare?: WebGLTexture } }
/** A picture of depths alone: the colour that has to be there is one byte a point instead of four. */
export function depths(w: number, h: number, depth: THREE.DepthTexture) { if (THRIFT.on) depth.type = THREE.UnsignedShortType; /* (65,000 steps instead of 16 million: 2 mm over the street, 5 over the whole town) */ return new THREE.WebGLRenderTarget(w, h, { depthTexture: depth, format: THREE.RedFormat, generateMipmaps: false }); }
/** The same for the sun's own shadow picture, which three.js makes itself. */
export function thinShadow(s: THREE.LightShadow) { let m = s.map; Object.defineProperty(s, "map", { configurable: true, enumerable: true, get: () => { const d = THRIFT.on ? m?.depthTexture : null; if (d && d.version === 0) d.type = THREE.UnsignedShortType; return m; }, set(v: THREE.WebGLRenderTarget | null) { if (v && v.texture.format === THREE.RGBAFormat && v.texture.type === THREE.UnsignedByteType) v.texture.format = THREE.RedFormat; m = v; } }); }
/** What the game's own drawn town has on the card, while this look draws instead of it: it comes back by itself as soon as it is drawn again. */
export function asleep(root: THREE.Object3D) {
  const seen = new Set<unknown>(); root.traverse((o) => { const m = o as THREE.Mesh & { shadow?: THREE.LightShadow }; if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } if (m.shadow?.map) { m.shadow.map.depthTexture?.dispose(); m.shadow.map.dispose(); m.shadow.map = null; m.shadow.needsUpdate = true; }
    for (const q of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) { if (seen.has(q)) continue; seen.add(q); for (const v of Object.values(q)) if (v instanceof THREE.Texture && !v.isRenderTargetTexture && !seen.has(v)) { seen.add(v); v.dispose(); } } });
}
/** One large shape cut into squares of `cell` metres, each drawn only where one looks: for things that lie all over town in one piece. `near`: seen up to this far (m), smaller things less.
 *  What the shape was kept for (name, shade, order, material) stays. */
export function cells(o: THREE.Mesh, cell: number, near?: number): THREE.Mesh[] {
  const g = o.geometry, X = g.index, p = g.getAttribute("position"), n = (X ? X.count : p.count) / 3, by = new Map<string, number[][]>(), L = (g.userData.lists as [number, number][] | undefined) ?? [[0, n * 3]] /* (the full list and the sketches behind it, kit.ts: each cell gets its part of all of them) */, at = (i: number) => (X ? X.getX(i) : i);
  L.forEach(([from, many], l) => { for (let t = from / 3; t < (from + many) / 3; t++) { const a = at(t * 3), b = at(t * 3 + 1), c = at(t * 3 + 2), k = `${Math.floor((p.getX(a) + p.getX(b) + p.getX(c)) / 3 / cell)},${Math.floor((p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 / cell)}`; (by.get(k) ?? by.set(k, L.map(() => [])).get(k)!)[l].push(a, b, c); } });
  if (by.size < 2 && near === undefined) return [o]; const out: THREE.Mesh[] = [];
  for (const [k, lists] of by) { const ids = lists.flat();
    const map = new Map<number, number>(), old: number[] = [], idx = ids.map((i) => { let v = map.get(i); if (v === undefined) { v = old.length; map.set(i, v); old.push(i); } return v; }), q = new THREE.BufferGeometry();
    for (const [nm, a] of Object.entries(g.attributes)) { const s = a.itemSize, A = a.array, B = new (A.constructor as new (n: number) => THREE.TypedArray)(old.length * s); old.forEach((i, v) => { for (let e = 0; e < s; e++) B[v * s + e] = A[i * s + e]; }); const b = (a as { isFloat16BufferAttribute?: boolean }).isFloat16BufferAttribute ? new THREE.Float16BufferAttribute(B as Uint16Array, s, a.normalized) : new THREE.BufferAttribute(B, s, a.normalized); q.setAttribute(nm, b); }
    q.setIndex(new THREE.BufferAttribute(old.length > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), 1)); q.computeBoundingSphere(); if (L.length > 1) { let at0 = 0; q.userData.lists = lists.map((l): [number, number] => { at0 += l.length; return [at0 - l.length, l.length]; }); q.setDrawRange(0, lists[0].length); }
    const m = new THREE.Mesh(q, o.material); m.name = `${o.name}@${k}`; m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.matrixAutoUpdate = o.matrixAutoUpdate; m.matrix.copy(o.matrix); Object.assign(m.userData, o.userData); if (near !== undefined) m.userData.near = near; out.push(m);
  }
  g.dispose(); return out;
}

/** Shapes that are only there to throw a shade (they write neither colour nor depth) would be worked through for the picture itself, too: here they count for the shadows alone.
 *  `on` before a picture is drawn, `off` after it. */
export class ShadeOnly {
  private mats = new Set<THREE.Material>(); private n = 0; private active = false;
  constructor(r: THREE.WebGLRenderer, private root: THREE.Object3D) { const m = r.shadowMap as unknown as { render(l: unknown, s: unknown, c: unknown): void }, draw = m.render; m.render = (l, s, c) => { this.show(true); draw.call(m, l, s, c); this.show(!this.active); }; this.end = () => { m.render = draw; this.show(true); }; }
  private show(v: boolean) { for (const m of this.mats) m.visible = v; }
  on() { if (this.n++ % 90 === 0) this.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && !m.colorWrite && !m.depthWrite && o.castShadow) this.mats.add(m); }); this.active = true; this.show(false); }
  off() { this.active = false; this.show(true); }
  end: () => void;
}
/** Never moves again: three.js goes through every single thing before each picture and works out where it is; these are left out of that. */
export function rooted(...l: (THREE.Object3D | null | undefined)[]) { for (const o of l) if (o) { o.updateMatrixWorld(true); o.updateMatrixWorld = () => {}; } }
