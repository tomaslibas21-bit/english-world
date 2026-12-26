// Reads the grotto's own files (tools/real/grotto/pack.py makes them): the skin of a cell's rock, the light on it, and
// the light in its air as a book of small pictures the graphics card can look up anywhere.
import * as THREE from "three";
import { loadPicture, pictureBeside } from "../thrift";
import { fetchFile } from "../line";

export interface RoomInfo { n: [number, number, number]; o: [number, number, number]; s: [number, number, number] }
export interface CellInfo { n: number; lo: number[]; size: number[]; room: RoomInfo; eyes: [number, number, number, number][]; parts: [number, number][]; arrays: Record<string, [number, number, string]>; dress?: Record<string, number[][]>; }
export interface CellShape { info: CellInfo; geo: THREE.BufferGeometry; raw(name: string): Uint8Array | Int8Array | Uint16Array | null }

export async function unpack(url: string): Promise<{ info: CellInfo; raw: CellShape["raw"] }> {
  const got = await fetchFile(url); if (!got.ok) throw new Error(url + " " + got.status);
  const b = await new Response(got.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), n = new DataView(b).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as CellInfo, at = 4 + n;
  return { info, raw(name) { const q = info.arrays[name]; if (!q) return null; const [o, len, t] = q; return t === "int8" ? new Int8Array(b, at + o, len) : t === "uint16" ? new Uint16Array(b, at + o, len) : new Uint8Array(b, at + o, len); } };
}
export async function loadShape(url: string): Promise<CellShape> {
  const { info, raw } = await unpack(url), n = info.n, p = raw("p") as Uint8Array, uv = raw("uv") as Uint8Array, no = raw("n") as Int8Array, me = raw("m") as Int8Array;
  const undo = (src: Uint8Array, at: number, to: { [i: number]: number }, step: number, off: number) => { let a = 0; for (let i = 0; i < n; i++) { const u = src[at + i] | (src[at + n + i] << 8); a = (a + (u & 1 ? -(u + 1) / 2 : u / 2)) & 65535; to[i * step + off] = a; } };
  const pos = new Uint16Array(n * 4), at3 = new Float32Array(n * 3), st = new Uint16Array(n * 2), nor = new Int8Array(n * 4), mix = new Uint8Array(n * 8); for (let k = 0; k < 3; k++) undo(p, k * 2 * n, pos, 4, k); for (let k = 0; k < 2; k++) undo(uv, k * 2 * n, st, 2, k);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) at3[i * 3 + k] = info.lo[k] + (pos[i * 4 + k] / 8191) * info.size[k];
  const ox = new Int8Array(n), oz = new Int8Array(n); for (const [k, o] of [[0, ox], [1, oz]] as const) { let a = 0; for (let i = 0; i < n; i++) { a = ((a + no[k * n + i] + 128) & 255) - 128; o[i] = a; } }
  for (let i = 0; i < n; i++) { let x = ox[i] / 63, z = oz[i] / 63; const y = 1 - Math.abs(x) - Math.abs(z); if (y < 0) { const q = x; x = (1 - Math.abs(z)) * (q >= 0 ? 1 : -1); z = (1 - Math.abs(q)) * (z >= 0 ? 1 : -1); } const l = 127 / Math.hypot(x, y, z); nor[i * 4] = Math.round(x * l); nor[i * 4 + 1] = Math.round(y * l); nor[i * 4 + 2] = Math.round(z * l); }
  for (let k = 0; k < 8; k++) { let a = 0; for (let i = 0; i < n; i++) { a = (a + me[k * n + i]) & 255; mix[i * 8 + k] = a * 17; } }
  const lo = raw("ilo") as Uint8Array, hi = raw("ihi") as Uint16Array, idx = n > 65535 ? new Uint32Array(lo.length) : new Uint16Array(lo.length); for (let i = 0, h = 0; i < lo.length; i++) { const v = h - (lo[i] | (hi[i] << 8)); idx[i] = v; if (v === h) h++; }
  const g = new THREE.BufferGeometry(), M = new THREE.InterleavedBuffer(mix, 8); g.setAttribute("position", new THREE.BufferAttribute(at3, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true)); g.setAttribute("uv", new THREE.BufferAttribute(st, 2)); g.setAttribute("aA", new THREE.InterleavedBufferAttribute(M, 4, 0, true)); g.setAttribute("aB", new THREE.InterleavedBufferAttribute(M, 4, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return { info, geo: g, raw };
}
/** (the large ones, the light on the rock, unpacked beside the page: nobody reads them) */ export const large = (url: string) => pictureBeside(url, false).then((t) => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; });
export const picture = (url: string) => loadPicture(url).then((t) => { t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; });
/** The light in the air: a block of places, one for each of the six ways one can look, one over the other. */
export async function loadRoom(url: string, r: RoomInfo): Promise<THREE.Data3DTexture> {
  const [nx, ny, nz] = r.n, c = document.createElement("canvas");
  let im: ImageBitmap | HTMLImageElement;
  if (typeof createImageBitmap === "function") {
    const response = await fetchFile(url);
    if (!response.ok) throw new Error(url + " " + response.status);
    const blob = await response.blob();
    try { im = await createImageBitmap(blob, { colorSpaceConversion: "none" }); }
    catch { im = await createImageBitmap(blob); }
  } else im = (await loadPicture(url)).image as HTMLImageElement;
   c.width = im.width; c.height = im.height; const x = c.getContext("2d", { willReadFrequently: true })!; try { x.drawImage(im, 0, 0); } finally { if ("close" in im) im.close(); } const s = x.getImageData(0, 0, c.width, c.height).data, H = ny + 2, d = new Uint8Array(nx * H * 6 * nz * 4), row = nx * ny * 4;
  // (each block keeps its lowest and highest layer twice, so nothing runs over into the next)
  for (let f = 0; f < 6; f++) for (let k = 0; k < nz; k++) for (let j = 0; j < H; j++) { const y = Math.min(ny - 1, Math.max(0, j - 1)), a = (f * nz + k) * row + y * nx * 4; d.set(s.subarray(a, a + nx * 4), (k * H * 6 + f * H + j) * nx * 4); }
  const t = new THREE.Data3DTexture(d, nx, H * 6, nz); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
