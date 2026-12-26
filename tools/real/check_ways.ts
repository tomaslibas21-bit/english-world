// Can one still walk everywhere in a room? Without a browser, in seconds:  npx tsx tools/real/check_ways.ts [ROOM ROOM …]      (without names: every room)
// The learner is a circle of 0.3 m; the ways go round what the game has (plans.json) and what the look adds (`R.solids`), from the door to everybody one talks to, to
// the places one stands (`spots`) and back out. Says also how narrow the narrowest place on the way is, and which of the look's own things stand in the game's ways.
import fs from "node:fs";
import plans from "../../src/game/real/rooms/plans.json";
import { fill, RoomSet, type RoomSpec } from "../../src/game/real/rooms/set";

type P2 = { x: number; z: number };
interface Plan { w: number; d: number; spawn: P2; exit: P2; boxes: (number | string)[][]; rounds: number[][]; npcs: { npc: string; x: number; z: number; rot: number; ax?: number; az?: number }[]; spots?: Record<string, P2> }
async function main() {
  const src = fs.readFileSync("src/game/real/rooms/index.ts", "utf8"), all = plans as unknown as Record<string, Plan>, S = 0.08; let bad = 0;
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(all)) {
    const file = src.match(new RegExp(`"?${id}"?: \\(\\) => import\\("\\./([\\w-]+)"\\)`))?.[1]; if (!file) { console.log(id, "- not in the new look"); continue; }
    const spec = Object.values(await import(`../../src/game/real/rooms/${file}.ts`)).find((v) => !!(v as RoomSpec)?.build) as RoomSpec, P = all[id], R = new RoomSet(spec, P.w, P.d); fill(spec, R);
    const nx = Math.ceil(P.w / S), nz = Math.ceil(P.d / S), hit = (x: number, z: number, b: number[]) => { const dx = Math.max(b[0] - x, 0, x - b[2]), dz = Math.max(b[1] - z, 0, z - b[3]); return Math.hypot(dx, dz); };
    const boxes = P.boxes.map((b) => b.slice(0, 4) as number[]), room = (x: number, z: number, own: boolean) => { let q = Math.min(x + P.w / 2, P.w / 2 - x, z + P.d / 2, P.d / 2 - z + (Math.abs(x - P.exit.x) < 1.2 ? 1 : 0)); for (const b of boxes) q = Math.min(q, hit(x, z, b)); for (const c of P.rounds) q = Math.min(q, Math.hypot(x - c[0], z - c[1]) - c[2]); for (const n of P.npcs) q = Math.min(q, Math.hypot(x - n.x, z - n.z) - 0.3); if (own) for (const b of R.solids) q = Math.min(q, hit(x, z, b as number[])); return q; };
    /** how wide each place can be reached: the widest way there (a circle's radius, metres) */
    const wide = (own: boolean) => { const F = new Float32Array(nx * nz), W = new Float32Array(nx * nz).fill(-1); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) F[j * nx + i] = room(-P.w / 2 + (i + 0.5) * S, -P.d / 2 + (j + 0.5) * S, own); const s = Math.floor((P.spawn.z + P.d / 2) / S) * nx + Math.floor((P.spawn.x + P.w / 2) / S), L: number[][] = Array.from({ length: 41 }, () => []), key = (v: number) => Math.max(0, Math.min(40, Math.floor(v * 40))); W[s] = Math.min(1, F[s]); L[key(W[s])].push(s); for (let k = 40; k > 0; k--) while (L[k].length) { const c = L[k].pop()!; const i = c % nx, j = (c - i) / nx; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = i + a, Z = j + b; if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue; const q = Z * nx + X, v = Math.min(W[c], F[q]); if (v > W[q] + 1e-4) { W[q] = v; L[Math.min(k, key(v))].push(q); } } } return W; };
    const before = wide(false), now = wide(true), goals: [string, P2][] = [["exit", { x: P.exit.x, z: P.exit.z - 1 }], ...P.npcs.map((n): [string, P2] => [n.npc, n.ax === undefined ? { x: n.x + Math.sin(n.rot) * 1.5, z: n.z + Math.cos(n.rot) * 1.5 } : { x: n.ax, z: n.az! }]), ...Object.entries(P.spots ?? {})], out: string[] = [];
    for (const [n, g] of goals) { const best = (W: Float32Array) => { let q = 0; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const X = Math.floor((g.x + P.w / 2) / S) + i, Z = Math.floor((g.z + P.d / 2) / S) + j; if (X >= 0 && Z >= 0 && X < nx && Z < nz) q = Math.max(q, W[Z * nx + X]); } return q; }, a = best(before), b = best(now); if (b < 0.3 && b < a - 0.03) { bad++; out.push(`${n}: NO WAY (${(b * 2).toFixed(2)} m wide; without the look's own things ${(a * 2).toFixed(2)})`); } else if (b < 0.45 && b < a - 0.05) out.push(`${n}: narrow, ${(b * 2).toFixed(2)} m (${(a * 2).toFixed(2)} without the look's own things)`); }
    console.log(id, out.length ? "\n  " + out.join("\n  ") : "ok");
  }
  process.exit(bad ? 1 : 0);
}
void main();
