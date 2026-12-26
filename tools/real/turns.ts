// What through.mjs says in every situation: the answers of the situation's own `sims`, one that runs to its end without a word that isn't understood.
//   EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/turns.ts TURNS.json
import fs from "node:fs";
import { SITUATIONS } from "../../src/content/situations";
import { playSim } from "../sim-play";
const out: Record<string, Record<string, unknown>> = {};
for (const sit of SITUATIONS) for (const gender of ["m", "f"] as const) {
  let best: { score: number; [k: string]: unknown } | null = null;
  for (const [k, sim] of (sit.sims ?? []).entries()) for (let seed = 1; seed <= 2 && !(best && best.score < 2); seed++) {
    const r = playSim(sit, sim, seed, { gender, visits: 0 }), bad = r.turns.filter((t) => !t.out.understood).length;
    const score = (r.conv.completed ? 0 : 1000) + r.unused * 5 + bad * 10 + (r.conv.ended ? 0 : 3) + Math.abs(r.turns.length - 9) * 0.1 + k * 0.3;
    if (!best || score < best.score) best = { score, sim: k, name: sim.name, seed, done: r.conv.completed, turns: r.turns.map((t) => [t.waiting, t.say]) };
  }
  (out[sit.id] ??= { location: sit.location, npc: sit.npc, mode: sit.mode, chapter: sit.chapter, order: sit.order })[gender] = best;
}
fs.writeFileSync(process.argv[2], JSON.stringify(out)); console.log(Object.keys(out).length, "situations");
