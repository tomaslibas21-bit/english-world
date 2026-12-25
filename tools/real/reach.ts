// Can one walk from a room's door to everybody in it and out again? The same question as reach.mjs, with the game's own way-finding and the
// room's own file, but without a browser: a second a room.   npx tsx tools/real/reach.ts [bank,clinic]
import fs from "node:fs";
import { Colliders } from "../../src/game/world/util";
import { NavGrid } from "../../src/game/nav";
import plans from "../../src/game/real/rooms/plans.json";
import { fill, RoomSet, type RoomSpec } from "../../src/game/real/rooms/set";

type Plan = { w: number; d: number; spawn: { x: number; z: number }; exit: { x: number; z: number }; boxes: (number | string)[][]; rounds: number[][]; npcs: { npc: string; x: number; z: number; ax?: number; az?: number }[] };
async function main() {
  const index = fs.readFileSync("src/game/real/rooms/index.ts", "utf8"); let bad = 0;
  for (const id of process.argv[2]?.split(",") ?? Object.keys(plans)) {
    const file = index.match(new RegExp(`"?${id}"?: \\(\\) => import\\("\\./([\\w-]+)"\\)`))?.[1]; if (!file) { console.log(id, "- not in the new look yet"); continue; }
    const spec = Object.values(await import(`../../src/game/real/rooms/${file}.ts`)).find((v) => !!(v as RoomSpec)?.build) as RoomSpec, P = (plans as unknown as Record<string, Plan>)[id], R = new RoomSet(spec, P.w, P.d); fill(spec, R);
    const col = new Colliders(), box = (b: number[]) => col.addBox((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[2] - b[0], b[3] - b[1]); for (const b of P.boxes) box(b.slice(0, 4) as number[]); for (const [x, z, r] of P.rounds) col.addCircle(x, z, r);
    for (const b of [...R.solids, ...(spec.people ?? []).filter((s) => s.seat === undefined && !s.way && !s.lie).map((s) => [s.x - 0.2, s.z - 0.2, s.x + 0.2, s.z + 0.2])]) box(b);
    const n = new NavGrid(-P.w / 2 - 1, -P.d / 2 - 1, P.w / 2 + 1, P.d / 2 + 3, 0.2, col, 0.34), S = P.spawn, no: string[] = [], end = (x: number, z: number, t: boolean) => { const w = n.path(S.x, S.z, x, z, t), e = w?.at(-1); return w ? Math.hypot(e![0] - x, e![1] - z) : Infinity; };
    for (const q of P.npcs) { const x = q.ax ?? q.x, z = q.az ?? q.z, e = end(x, z, false); if (e > 0.75) no.push(`${q.npc}: ${e < 1e3 ? `one stops ${e.toFixed(1)} m before` : "no way"} (${x}, ${z})`); } if (end(P.exit.x, P.exit.z, true) > 1.1) no.push("no way out");
    console.log(id, no.length ? "!! " + no.join("; ") : `ok: ${P.npcs.map((q) => q.npc).join(", ")}`); if (!no.length) continue; bad++;
    const at = new Map([[n.idx(S.x, S.z), "P"], ...P.npcs.map((q): [number, string] => [n.idx(q.ax ?? q.x, q.az ?? q.z), "T"])]); for (let r = 0; r < n.rows; r++) { let s = ""; for (let c = 0; c < n.cols; c++) { const i = r * n.cols + c; s += at.get(i) ?? (n.blocked[i] ? "#" : "."); } console.log(s); }
  }
  process.exit(bad ? 1 : 0);
}
void main();
