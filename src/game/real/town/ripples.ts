// The sea's small waves as a picture (water.ts lays it on the water). Pure arithmetic, made with the town's shapes beside the page (shapes.ts).
import { rng } from "../kit";
import { rockShore } from "./rocks";

/** how many points a side */
export const POINTS = { pc: 256, phone: 128 };
/** Ripples as a picture that tiles: the slope of many small waves (r, g) and their height (b); and (a) how far the water round the lighthouse is from its rock (rocks.ts). */
export function ripples(N: number): Uint8Array {
  const r = rng(23), W = Array.from({ length: 46 }, () => { const k = 1.5 + Math.pow(r(), 1.6) * 22, a = -0.5 + (r() + r() - 1) * 1.5, x = Math.round(Math.sin(a) * k), z = Math.round(Math.cos(a) * k) || 1; return [x, z, r() * 6.283, 1 / Math.pow(Math.hypot(x, z), 1.05)]; }), d = new Uint8Array(N * N * 4), rock = rockShore(N), sx = Array.from({ length: N }, (_, i) => (i / N) * 6.2832);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let gx = 0, gz = 0, h = 0; for (const [x, z, p, a] of W) { const q = x * sx[i] + z * sx[j] + p, c = Math.cos(q) * a; gx += c * x; gz += c * z; h += Math.sin(q) * a; } const o = (j * N + i) * 4; d[o] = Math.max(0, Math.min(255, 127.5 + gx * 14)); d[o + 1] = Math.max(0, Math.min(255, 127.5 + gz * 14)); d[o + 2] = Math.max(0, Math.min(255, 127.5 + h * 40)); d[o + 3] = rock[j * N + i]; }
  return d;
}
