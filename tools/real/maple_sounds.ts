// Listen for Puerto Colibrí's birds and street sellers on a ten minute walk round Maple Harbor.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple_sounds.ts
import { seeded } from "../../src/game/real/sound/dsp";
import type { Desk } from "../../src/game/real/sound/desk";

Math.random = seeded(71);
const { Town } = await import("../../src/game/real/sound/town");
const wanted = new Set<string>(), loops = new Set<string>(), shots: Record<string, number> = {};
const loop = (_: string, name: string, db: number | null) => { if (db !== null) loops.add(name); };
const step = { x: 0, z: 0 };
const town = new Town({
  step, ctx: {}, loop, pair: loop,
  store: { want: (...names: string[]) => names.forEach(n => wanted.add(n)), drop() {} },
  shot(name: string) { shots[name] = (shots[name] || 0) + 1; return 1; }
} as unknown as Desk, true);
town.want();
for (let i = 0; i < 6000; ++i) {
  const t = i / 10;
  step.x = 80 * Math.sin(t / 60); step.z = -20 - 51 * Math.cos(t / 40);
  town.update({ t, dt: 0.1, sea: t, people: [], cars: [], radio: false, indoors: false, clock: [16, 5], drive: null });
}
console.log("Loops", [...loops].join(", "), "Calls", shots);
for (const name of ["kiskadee", "parrots", "palms", "pipe", "steam"]) {
  if (wanted.has(name) || loops.has(name) || shots[name]) { console.error(name, "still in town"); process.exitCode = 1; }
}
if (!loops.has("leaves") || !shots.warbler || !shots.gull) throw Error("Missing local trees or birds");
