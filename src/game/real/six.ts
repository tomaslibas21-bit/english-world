// The light on people from six sides: +x, -x, above, below, +z, -z, one tile over the other (roots of the values, as they are baked).
import * as THREE from "three";

/** how much more there is between the sides than was baked (1: as baked): in rooms, where light comes from everywhere; out of doors the open side of a street is three times as bright as the house as it is */
const asked = +((import.meta.env.DEV && typeof location !== "undefined" && new URLSearchParams(location.search).get("carve")) || 0), INSIDE = asked || 1.5, OUTSIDE = asked || 1;
interface Pic { d: Uint8ClampedArray | Uint8Array; w: number; h: number }
/** (whoever reads such a picture on the page asks here: it is no picture file any more but numbers, `drawImage` can't draw it) */
export function pixels(t: THREE.Texture, w?: number, h?: number): Pic {
  const im = t.image as { data?: Uint8Array; width: number; height: number }; if (im.data && !w) return { d: im.data, w: im.width, h: im.height };
  const c = document.createElement("canvas"); c.width = w ?? im.width; c.height = h ?? im.height; const g = c.getContext("2d", { willReadFrequently: true })!; g.imageSmoothingQuality = "high"; g.drawImage(im as unknown as CanvasImageSource, 0, 0, c.width, c.height); return { d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
}
const L = (r: number, g: number, b: number) => r * r * 0.2126 + g * g * 0.7152 + b * b * 0.0722;
/** `d`: six tiles of w by n. Between the bright side and the dark one there is more than was baked: a body keeps light from itself (one leg from the
 *  other, the arm from the side), and what the camera sees of a round thing is mostly its middle. The sum of all sides stays. */
function carve(d: Uint8Array, w: number, n: number, k: number) {
  const N = w * n, l = new Float32Array(6); for (let i = 0; i < N; i++) { let m = 0; for (let s = 0; s < 6; s++) { const o = (s * N + i) * 4; m += l[s] = L(d[o], d[o + 1], d[o + 2]); } if (m < 6) continue; m /= 6; let q = 0; for (let s = 0; s < 6; s++) { l[s] = Math.max(l[s], m * 0.02); const f = (l[s] / m) ** (k - 1); q += l[s] * f; l[s] = f; } q = (m * 6) / q; for (let s = 0; s < 6; s++) { const o = (s * N + i) * 4, f = Math.sqrt(l[s] * q); for (let c = 0; c < 3; c++) d[o + c] = Math.min(255, d[o + c] * f + 0.5); } }
}
function made(d: Uint8Array, w: number, h: number) { const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }
/** A room's six tiles, with more between its sides. */
export function carved(t: THREE.Texture, k = INSIDE): THREE.Texture { const p = pixels(t), d = new Uint8Array(p.d); carve(d, p.w, Math.round(p.h / 6), k); return made(d, p.w, p.h); }
/** Out of doors: `ground` above and below (field.webp, one half over the other), `sides` +x, -x, +z, -z at half its size (without them all sides are the middle of both). */
export function roundAbout(ground: THREE.Texture, sides: THREE.Texture | null, small: boolean, k = OUTSIDE): THREE.Texture {
  const im = ground.image as { width: number; height: number }, w = small ? im.width >> 1 : im.width, n = (small ? im.height >> 1 : im.height) >> 1, G = pixels(ground, w, n * 2), S = sides ? pixels(sides, w, n * 4) : null, N = w * n, d = new Uint8Array(N * 24).fill(255);
  const put = (to: number, from: Pic, at: number) => d.set(from.d.subarray(at * N * 4, (at + 1) * N * 4), to * N * 4); put(2, G, 0); put(3, G, 1); if (S) [0, 1, 4, 5].forEach((to, i) => put(to, S, i)); else for (const to of [0, 1, 4, 5]) for (let i = 0; i < N * 4; i++) d[to * N * 4 + i] = Math.sqrt((G.d[i] ** 2 + G.d[N * 4 + i] ** 2) / 2) + 0.5;
  if (k !== 1) carve(d, w, n, k); return made(d, w, n * 6);
}
