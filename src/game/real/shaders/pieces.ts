// Large things go to the graphics card piece by piece while pictures are being shown. A room has shapes of four megabytes and pictures of ten: handed over in one go, the page stood still until the card's
// own process had taken all of it, 0.15 to 0.3 seconds each on the owner's laptop with its memory full (1 January 2027). Here the card first gets a place of the right size, and then a quarter of a megabyte
// at a time (turns.ts), for things nobody sees yet; a shape that isn't all there is not drawn meanwhile (kinds.ts).
import type * as THREE from "three";
import { shown } from "../turns";

type GL = WebGL2RenderingContext;
type Ask = Record<string, (...a: unknown[]) => unknown>;
const SHAPE = 262144, PICTURE = 524288, STATIC = 35044, known = new WeakSet<GL>(); let mine: Set<unknown> | null = null, picture = false, going = false;
/** what still has to go, for which place on the card */
const line: { of: unknown; go(): void }[] = [];
/** the lists of numbers that aren't all there */
export const coming = new Set<object>();
/** Whether this shape has to wait for one of its lists. */
export function waits(g: THREE.BufferGeometry) { if (mine) return false; if (g.index && coming.has(g.index)) return true; for (const k in g.attributes) { const a = g.attributes[k] as { data?: object }; if (coming.has(a) || (a.data && coming.has(a.data))) return true; } return false; }
const run = (p: { go(): void }) => { going = true; try { p.go(); } finally { going = false; } };
/** All that is waiting for one place (or everything), at once. */
function flush(of?: unknown) { for (let i = 0; i < line.length; ) if (of === undefined || line[i].of === of) run(line.splice(i, 1)[0]); else i++; if (!line.length) coming.clear(); }
/** As soon as nothing waits any more (a picture is let go of then, thrift.ts). */
export const after = (go: () => void) => { if (line.length) line.push({ of: go, go }); else go(); };
function take(gl: GL) {
  if (known.has(gl)) return; known.add(gl); const G = gl as unknown as Ask, { bufferData, bufferSubData, texSubImage2D, generateMipmap, deleteBuffer, deleteTexture } = G, place = (target: unknown) => gl.getParameter(target === gl.ELEMENT_ARRAY_BUFFER ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING) as unknown;
  const on = (t: unknown, go: () => void) => { const was = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture | null; gl.bindTexture(gl.TEXTURE_2D, t as WebGLTexture); go(); gl.bindTexture(gl.TEXTURE_2D, was); };
  G.bufferData = (...a) => {
    const src = a[1] as ArrayBufferView; if (!mine?.has(src) || a.length !== 3) return bufferData.apply(gl, a); const b = place(a[0]), all = new Uint8Array(src.buffer as ArrayBuffer, src.byteOffset, src.byteLength), T = gl.COPY_WRITE_BUFFER; bufferData.call(gl, a[0], all.length, a[2]);
    for (let at = 0; at < all.length; at += SHAPE) line.push({ of: b, go: () => { gl.bindBuffer(T, b as WebGLBuffer); bufferSubData.call(gl, T, at, all, at, Math.min(SHAPE, all.length - at)); gl.bindBuffer(T, null); } });
  };
  // (somebody changes a list that is still on its way: first all of it, then the change)
  G.bufferSubData = (...a) => { if (line.length && !going) { const b = place(a[0]); if (line.some((p) => p.of === b)) flush(b); } return bufferSubData.apply(gl, a); };
  G.texSubImage2D = (...a) => {
    const im = a[6] as ImageBitmap; if (!picture || a.length !== 7 || !(im instanceof ImageBitmap) || im.width * im.height * 4 < PICTURE * 2) return texSubImage2D.apply(gl, a); const t = gl.getParameter(gl.TEXTURE_BINDING_2D) as unknown, { width: w, height: h } = im, n = Math.max(4, Math.floor(PICTURE / (w * 4)));
    for (let y = 0; y < h; y += n) line.push({ of: t, go: () => on(t, () => { gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); texSubImage2D.call(gl, a[0], a[1], 0, y, w, Math.min(n, h - y), a[4], a[5], im); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); }) });
  };
  G.generateMipmap = (...a) => { if (line.length && !going) { const t = gl.getParameter(gl.TEXTURE_BINDING_2D) as unknown; if (line.some((p) => p.of === t)) { line.push({ of: t, go: () => on(t, () => generateMipmap.apply(gl, a)) }); return; } } return generateMipmap.apply(gl, a); };
  const without = (of: unknown) => { for (let i = line.length - 1; i >= 0; i--) if (line[i].of === of) line.splice(i, 1); }; G.deleteBuffer = (...a) => { without(a[0]); return deleteBuffer.apply(gl, a); }; G.deleteTexture = (...a) => { without(a[0]); return deleteTexture.apply(gl, a); };
}
/** Draws a thing nobody sees for the first time (`draw`): whatever is large of its shape only gets its place, and goes with `pieces`. */
export function inPieces(r: THREE.WebGLRenderer, g: THREE.BufferGeometry, draw: () => void) {
  const L = new Map<unknown, object>(); if (shown()) for (const a of [g.index, ...Object.values(g.attributes)]) { const b = ((a as { data?: unknown } | null)?.data ?? a) as THREE.BufferAttribute | null; if (b?.array && b.array.byteLength >= SHAPE * 2 && b.usage === STATIC) L.set(b.array, b); }
  if (!L.size) { draw(); return; } take(r.getContext() as GL); const n = line.length; mine = new Set(L.keys()); try { draw(); } finally { mine = null; if (line.length > n) for (const b of L.values()) coming.add(b); }
}
/** One after the other, whoever they belong to. (Given up in the middle: the rest at once.) */
export function* pieces(): Generator<void, void> { let all = false; try { do { yield; if (line.length) run(line.shift()!); } while (line.length); all = true; } finally { if (!all) flush(); if (!line.length) coming.clear(); } }
/** A finished picture (thrift.ts, `pictureBeside`) onto the card, in bands. */
export function* band(r: THREE.WebGLRenderer, t: THREE.Texture): Generator<void, void> { if (shown()) { take(r.getContext() as GL); picture = true; } try { r.initTexture(t); } finally { picture = false; } yield* pieces(); }
