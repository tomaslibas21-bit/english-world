// The list of shots for a long review film of a whole town: every house from the street, every room from its door, and the big views (for stepfilm.mjs):
//   [EDITION=es] npx tsx [--import ./tools/edition-hook.mjs] tools/real/reviewshots.ts OUT.json
import fs from "node:fs";
import { BUILDINGS } from "../../src/game/world/layout";
const N = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const, shots: Record<string, unknown>[] = []; let i = 0;
const add = (what: string, s: Record<string, unknown>) => { i++; shots.push({ name: String(i).padStart(2, "0") + "-" + what, rest: 0.6, ...s }); };
for (const [what, a, b] of [["harbour from the water", [-86, 2.1, -158, -40, 4.2, -92, 46], [-78, 2.8, -146, -38, 4.6, -90, 46]], ["beach", [-10, 1.8, -66, 30, 1.6, -70, 58], [2, 1.8, -65, 42, 1.6, -70, 58]], ["lighthouse", [86, 1.7, -61, 106, 7.5, -86, 48], [92, 1.8, -64, 106, 7, -86, 48]], ["main street", [-38, 1.8, -14.35, -28, 2.15, -14.35, 57], [-20, 1.8, -14.1, -10, 2.2, -14.2, 57]], ["main street back", [60, 1.8, -8, 20, 2.6, -8, 57], [48, 1.8, -8, 8, 2.6, -8, 57]], ["square", [6, 1.9, -15, 20, 2.6, -22, 58], [17, 2.4, -15.5, 36, 2.8, -30, 56]]] as [string, number[], number[]][]) add(what, { secs: 4, cam: [a, b] });
for (const [what, at] of [["walking on the avenue", [84.2, -8.8, 1.5708]], ["walking on the square", [20, -17, 0.6]], ["running past the shops", [-38, -13, 1.5708]]] as [string, number[]][]) add(what, { secs: 4, setup: [["at", at], ["wait", 1.2]], keys: what.startsWith("run") ? [[0.05, "down", "Shift"], [0.05, "down", "w"]] : [[0.05, "down", "w"]], after: [["up", "w"], ["up", "Shift"]] });
for (const b of BUILDINGS) {
  if (!b.loc) continue; const [nx, nz] = N[b.face], along = b.doorOffset ?? 0, hx = (b.face === "e" || b.face === "w" ? b.w : b.w) / 2, hz = b.d / 2, dx = b.x + nx * hx + (nz ? along : 0), dz = b.z + nz * hz + (nx ? along : 0), rx = -nz, rz = nx;
  const p = (f: number, r: number, y: number) => [dx + nx * f + rx * r, y, dz + nz * f + rz * r].map((v) => +v.toFixed(2)), look = [dx, Math.min(3.2, b.h * 0.42), dz].map((v) => +v.toFixed(2));
  add("outside " + b.loc, { secs: 3, cam: [[...p(11, -6, 1.8), ...look, 58], [...p(8.6, 3.5, 1.75), ...look, 56]] });
}
for (const loc of new Set(BUILDINGS.map((b) => b.loc).filter(Boolean))) add("inside " + loc, { secs: 4.4, setup: [["in", loc], ["wait", 1.6]], keys: [[0.1, "down", "w"], [1.3, "up", "w"]], turn: 1.5, rest: 1 });
fs.writeFileSync(process.argv[2], JSON.stringify(shots, null, 1)); console.log(shots.length, "shots,", shots.reduce((a, s) => a + (s.secs as number), 0).toFixed(0), "s");
