// Photographs of our own world for what hangs and stands in rooms: posters, leaflets, postcards (public/real/photos.webp: six pictures side by side,
// taken with tools/real/west.mjs and the town's page; a room fetches them only when something in it shows one).
import type { Draw } from "./set";

/** the temple, the cenote, the lighthouse, the beach, the kiosk on the square, palms on the promenade */
export type Photo = 0 | 1 | 2 | 3 | 4 | 5;
let picture: Promise<HTMLImageElement | null> | null = null, here: HTMLImageElement | null = null, wanted = false;
/** One of the photographs, as large as the paper; `up`: which part of its height stays when it is cut (0 top, 1 bottom). `aged`: 0 fresh, 1 years in the sun. */
export const photo = (i: Photo, o: { up?: number; aged?: number } = {}): Draw => { wanted = true; return (g, w, h) => {
  if (!here) { g.fillStyle = "#5f9fb0"; g.fillRect(0, 0, w, h); return; } const W = here.width / 3, H = here.height / 2, k = Math.max(w / W, h / H), a = w / k, b = h / k; g.imageSmoothingQuality = "high";
  g.drawImage(here, (i % 3) * W + (W - a) / 2 + 0.5, Math.floor(i / 3) * H + (H - b) * (o.up ?? 0.5) + 0.5, a - 1, b - 1, 0, 0, w, h); const q = o.aged ?? 0.25; g.save(); g.globalCompositeOperation = "soft-light"; g.fillStyle = `rgba(255,214,150,${0.55 * q})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over"; g.fillStyle = `rgba(244,226,190,${0.22 * q})`; g.fillRect(0, 0, w, h); g.restore(); }; };
/** Before a room draws its papers: waits for the photographs, if it has any. */
export async function photosReady(url: string) { if (!wanted) return; picture ??= new Promise((ok) => { const m = new Image(); const failed = () => { clearTimeout(timer); m.onload = m.onerror = null; picture = null; ok(null); }, timer = setTimeout(failed, 40000); m.onload = () => { clearTimeout(timer); ok((here = m)); }; m.onerror = () => { m.onerror = failed; m.src = url + (url.includes("?") ? "&" : "?") + "retry=" + Date.now(); }; m.src = url; }); await picture; }
