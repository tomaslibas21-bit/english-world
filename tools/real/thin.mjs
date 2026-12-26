// Thins out the pieces of a townsperson for folk.py, one after the other, for as long as somebody asks. The work is done by meshoptimizer
// (MIT, Arseny Kapoulkine; it is in node_modules). Its way keeps triangles of an even size, which bend well at elbows and knees, and looks at
// more than the shape: at each point's normal, its place on the picture and what it moves with.
// In (little-endian): six u32: triangles' corners, points, numbers at each point, corners wanted, "even" (1) or not (0), the most it may be off (millionths of the piece's size);
// f32: how much each number counts; u32: the corners; f32: the points; f32: their numbers; u32 for each point: 1 stays.
// Out: u32: how many corners, then they themselves; f32: the points and their numbers, moved to where they stand best.
import { readSync, writeSync } from "node:fs";
import { MeshoptSimplifier as S } from "meshoptimizer";
await S.ready;
const take = (n) => { const b = Buffer.alloc(n); let at = 0; while (at < n) { const k = readSync(0, b, at, n - at, null); if (!k) process.exit(0); at += k; } return b.buffer.slice(b.byteOffset, b.byteOffset + n); };
const give = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); let at = 0; while (at < b.length) at += writeSync(1, b, at); };
for (;;) {
  const [n, m, k, want, even, most] = new Uint32Array(take(24)), w = [...new Float32Array(take(k * 4))], t = new Uint32Array(take(n * 4)), v = new Float32Array(take(m * 12)), a = new Float32Array(take(m * k * 4)), stay = Uint8Array.from(new Uint32Array(take(m * 4)));
  const [r] = S.simplifyWithUpdate(t, v, 3, a, k, w, stay, Math.min(n, want), most / 1e6, even ? ["Regularize"] : []);
  give(new Uint32Array([r])); give(t.subarray(0, r)); give(v); give(a);
}
