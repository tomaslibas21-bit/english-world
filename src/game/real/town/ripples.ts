// The sea's small waves as a picture (water.ts lays it on the water). Pure arithmetic, made with the town's shapes beside the page (shapes.ts).
import { rng } from "../kit";
import { rockShore } from "./rocks";

/** how many points a side */
export const POINTS = { pc: 256, phone: 128 };
/** The two pictures travel together from the worker. First the pool and pond, just as before, then the open sea. */
export function ripples(N: number): Uint8Array {
  const size = N * N, pair = new Uint8Array(8 * size), still = pair.subarray(0, 4 * size), sea = pair.subarray(4 * size);
  const r = rng(23), rock = rockShore(N), gx = new Float64Array(size), gz = new Float64Array(size), h = new Float64Array(size);
  // One sine and cosine per step along a wave. Points beside one another on its crest use the same pair.
  // The longest wave vector is 23.5. Even across a diagonal, |x| + |z| fits in 36 steps.
  const sine = new Float64Array(36 * N), cosine = new Float64Array(36 * N);
  for (let m = 0; m < 46; m++) {
    const k = 1.5 + Math.pow(r(), 1.6) * 22, a = -.5 + (r() + r() - 1) * 1.5;
    const x = Math.round(Math.sin(a) * k), z = Math.round(Math.cos(a) * k) || 1, p = r() * 6.283, w = 1 / Math.pow(Math.hypot(x, z), 1.05);
    const lo = (Math.min(x, 0) + Math.min(z, 0)) * (N - 1), hi = (Math.max(x, 0) + Math.max(z, 0)) * (N - 1);
    for (let i = lo; i <= hi; i++) {
      const q = i * (6.2832 / N) + p;
      sine[i - lo] = Math.sin(q) * w; cosine[i - lo] = Math.cos(q) * w;
    }
    for (let j = 0, o = 0; j < N; j++) for (let i = 0, q = z * j - lo; i < N; i++, q += x, o++) {
      gx[o] += cosine[q] * x; gz[o] += cosine[q] * z; h[o] += sine[q];
    }
  }
  const byte = (x: number) => Math.max(0, Math.min(255, 127.5 + x));
  for (let i = 0; i < size; i++) {
    still[4 * i] = byte(gx[i] * 14); still[4 * i + 1] = byte(gz[i] * 14);
    still[4 * i + 2] = byte(h[i] * 40); still[4 * i + 3] = rock[i];
  }
  windWaves(N, still, sea);
  threads(N, still, sea);
  return pair;
}

/** Wind ripples. Most run up the picture. Their ends cross, their crests are steeper than their troughs.
 *  Whole numbers of waves across the picture let us lay it down again where it ends. */
function windWaves(N: number, still: Uint8Array, sea: Uint8Array) {
  const r = rng(918), size = N * N, h = new Float32Array(size), dx = new Float32Array(size), dz = new Float32Array(size);
  const sine = Float32Array.from({ length: N }, (_, i) => Math.sin(i * 2 * Math.PI / N));
  for (let k = 0; k < 72; k++) {
    const a = (r() + r() - 1) * 1.18, f = 6 + r() * 14, x = Math.round(f * Math.sin(a)), z = Math.round(f * Math.cos(a)), p = Math.floor(r() * N);
    for (let j = 0, m = 0; j < N; j++) for (let i = 0, q = j * z + p; i < N; i++, m++, q += x) {
      const s = sine[q & (N - 1)], c = sine[(q + N / 4) & (N - 1)];
      h[m] += s / f; dx[m] += c * x / f; dz[m] += c * z / f;
    }
  }
  const byte = (x: number) => Math.min(255, Math.max(0, Math.round(127.5 + x)));
  for (let i = 0; i < size; i++) {
    const o = 4 * i, steep = 8.5 * (1 + .68 * Math.tanh(h[i] * 2.2));
    sea[o] = byte(dx[i] * steep); sea[o + 1] = byte(dz[i] * steep);
    sea[o + 2] = byte(h[i] * 78 + .19 * (still[o + 2] - 127.5));
  }
}

/** The gap between the two nearest centres goes to zero along a thin, branching line.
 *  Bend the lines a little. Seen through the moving water they make the sun's net on the sand.
 *  On the water, at much smaller scales, they are the walls between bubbles. */
function threads(N: number, still: Uint8Array, sea: Uint8Array) {
  const rand = rng(156), count = 8, centres = Float32Array.from({ length: 2 * count * count }, () => .08 + rand() * .84);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = 4 * (j * N + i), u = i * count / N + (still[o + 2] - 128) * .0036, v = j * count / N + (still[4 * (i * N + j) + 2] - 128) * .0031;
    const x = Math.floor(u), z = Math.floor(v);
    let a = 9, b = 9;
    for (let l = z - 1; l <= z + 1; l++) for (let k = x - 1; k <= x + 1; k++) {
      const q = 2 * ((l & 7) * count + (k & 7)), dx = k + centres[q] - u, dz = l + centres[q + 1] - v, d = dx * dx + dz * dz;
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    sea[o + 3] = Math.max(0, Math.round(255 - 480 * (Math.sqrt(b) - Math.sqrt(a))));
  }
}
