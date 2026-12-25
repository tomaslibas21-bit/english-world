// Places in a room one cannot get away from: every free spot of 5 cm, sixteen directions, half a second each, as the game walks (boxes, ledges, guests who stand).
// Prints the spots from which one gets no farther than 40 cm, joined into patches, and whether one can get into them on foot or only by a jump.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/pockets.ts [room]      (also en)
import { Vector3 } from "three";
import { rooms } from "./walk_rooms";

const only = process.argv[2], C = 0.05, FAR = 0.4, V = 4.4 / 30;
for await (const { id, plan, col, ledges } of rooms()) {
  if (only && only !== id) continue;
  const { w, d, spawn } = plan, nx = Math.round(w / C), nz = Math.round(d / C), N = nx * nz, a = new Vector3(), p = new Vector3(), X = (i: number) => -w / 2 + ((i % nx) + 0.5) * C, Z = (i: number) => -d / 2 + (Math.floor(i / nx) + 0.5) * C;
  const go = (k: number) => { const r = (k / 16) * 2 * Math.PI; a.copy(p); p.x += Math.sin(r) * V; p.z += Math.cos(r) * V; ledges.moveInside(col, a, p, 0.38, 0, false); }, cell = (x: number, z: number) => { const i = Math.floor((x + w / 2) / C), j = Math.floor((z + d / 2) / C); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : i + j * nx; };
  const ok = new Uint8Array(N), stuck = new Uint8Array(N);
  for (let i = 0; i < N; i++) { p.set(X(i), 0, Z(i)); ledges.moveInside(col, a.copy(p), p, 0.38, 0, false); if (Math.hypot(p.x - X(i), p.z - Z(i)) < 0.004) ok[i] = 1; }
  let any = 0;
  for (let i = 0; i < N; i++) { if (!ok[i]) continue; let far = 0; for (let k = 0; k < 16 && far <= FAR; k++) { p.set(X(i), 0, Z(i)); for (let t = 0; t < 15 && far <= FAR; t++) { go((k * 5) % 16); far = Math.max(far, Math.hypot(p.x - X(i), p.z - Z(i))); } } if (far <= FAR) { stuck[i] = 1; any++; } }
  if (!any) { console.log(id, "none"); continue; }
  const seen = new Uint8Array(N), todo = [cell(spawn.x, spawn.z)]; // on foot from the door
  while (todo.length) { const i = todo.pop()!; if (i < 0 || seen[i]) continue; seen[i] = 1; for (let k = 0; k < 16; k++) { p.set(X(i), 0, Z(i)); go(k); const n = cell(p.x, p.z); if (n >= 0 && !seen[n]) todo.push(n); } }
  for (let i = 0; i < N; i++) { if (stuck[i] !== 1) continue; const patch: number[] = [], q = [i]; while (q.length) { const j = q.pop()!; if (j < 0 || j >= N || stuck[j] !== 1) continue; stuck[j] = 2; patch.push(j); q.push(j - 1, j + 1, j - nx, j + nx); }
    const xs = patch.map(X), zs = patch.map(Z); console.log(id, `x ${Math.min(...xs).toFixed(2)} to ${Math.max(...xs).toFixed(2)}, z ${Math.min(...zs).toFixed(2)} to ${Math.max(...zs).toFixed(2)}: ${patch.length} spots,`, patch.some((j) => seen[j]) ? "ONE WALKS INTO IT" : "only by a jump"); }
}
