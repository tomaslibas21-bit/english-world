// Which function of a room's files makes how many triangles, on computers and on phones (without a browser):
//   npx tsx tools/real/weigh_room.ts ROOM [how many lines]
import fs from "node:fs";
import plans from "../../src/game/real/rooms/plans.json";
import { thinner } from "../../src/game/real/kit";
import { fill, RoomSet, type RoomSpec } from "../../src/game/real/rooms/set";

async function main() {
  const [id, most = "30"] = process.argv.slice(2), file = fs.readFileSync("src/game/real/rooms/index.ts", "utf8").match(new RegExp(`"?${id}"?: \\(\\) => import\\("\\./([\\w-]+)"\\)`))?.[1]; if (!file) throw new Error("no room " + id);
  const spec = Object.values(await import(`../../src/game/real/rooms/${file}.ts`)).find((v) => !!(v as RoomSpec)?.build) as RoomSpec, P = (plans as unknown as Record<string, { w: number; d: number }>)[id], R = new RoomSet(spec, P.w, P.d), from: string[] = []; Error.stackTraceLimit = 14;
  const list = R.k.pieces, push = list.push.bind(list); list.push = (...a) => { const s = (new Error().stack ?? "").split("\n").filter((l) => /rooms\//.test(l)).map((l) => l.match(/at (?:Object\.|RoomSet\.)?([\w.<>]+)/)?.[1] ?? "?").filter((n) => !["wall", "at", "with", "soft", "round", "rod", "vessel"].includes(n)), inner = s.find((n) => n !== "<anonymous>" && !n.includes("anonymous")) ?? "build"; for (let i = 0; i < a.length; i++) from.push(inner); return push(...a); };
  fill(spec, R); const by = new Map<string, [number, number, number]>(); let pc = 0, ph = 0; list.forEach((p, i) => { if (p.o.gone) return; const t = p.idx.length / 3, q = p.o.pc ? 0 : thinner(p).idx.length / 3, e = by.get(from[i]) ?? [0, 0, 0]; e[0] += t; e[1] += q; e[2]++; by.set(from[i], e); pc += t; ph += q; });
  console.log(`${id}: ${pc} triangles on computers, ${ph} on phones`); for (const [n, [a, b, c]] of [...by].sort((x, y) => y[1][1] - x[1][1]).slice(0, +most)) console.log(`${String(b).padStart(8)} phone ${String(a).padStart(8)} computer ${String(c).padStart(6)} pieces  ${n}`);
}
void main();
