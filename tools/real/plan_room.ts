// What stands otherwise in the live game's room than in the look's (src/game/real/rooms/plans.json: walls, furniture one can't walk through, where people are). Without a browser:
//   node --import tsx --import ./tools/edition-hook.mjs tools/real/plan_room.ts [room,room]        the differences: "+" the live game has it and the look doesn't, "-" the other way round
//   … tools/real/plan_room.ts ROOM --write                                                          takes the live game's room over into plans.json (once the look's room is built that way)
// In the look a room goes by plans.json and by its own `R.solids` (Game.ts `block`), so whatever is taken over here must be drawn, and whatever is drawn needs its wall.
import fs from "node:fs";
const gradient = () => ({ addColorStop() {} });
const ctx = new Proxy({ measureText: (s: string) => ({ width: s.length * 9 }), createLinearGradient: gradient, createRadialGradient: gradient }, { get: (o, k) => Reflect.get(o, k) ?? (() => {}) });
class Canvas { width = 0; height = 0; getContext() { return ctx; } }
Object.assign(globalThis, { HTMLCanvasElement: Canvas, document: { createElement: () => new Canvas() } });
const { getInterior } = await import("../../src/game/world/interiors"), { ROOM_PEOPLE } = await import("../../src/game/world/roomPeople");
const FILE = new URL("../../src/game/real/rooms/plans.json", import.meta.url), text = fs.readFileSync(FILE, "utf8"), plans = JSON.parse(text) as Record<string, any>, args = process.argv.slice(2).filter((a) => !a.startsWith("--")), write = process.argv.includes("--write");
const r = (v: number) => Math.round(v * 1000) / 1000, near = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]) < 0.05);
for (const id of args[0]?.split(",") ?? Object.keys(plans)) {
  const it = getInterior(id), P = plans[id]; if (!it) { console.log(`${id}: the live game builds it only in the browser`); continue; }
  const boxes = it.colliders.boxes.map((b) => [r(b.minX), r(b.minZ), r(b.maxX), r(b.maxZ), ...(b.tag ? [b.tag] : [])]), rounds = it.colliders.circles.map((c) => [r(c.x), r(c.z), r(c.r)]), people = ROOM_PEOPLE[id] ?? [];
  const npcs = it.npcs.map((n) => { const was = P?.npcs.find((q: { npc: string }) => q.npc === n.npc); return { ...n, ...(was?.name ? { name: was.name } : {}) }; });
  if (write) { const now = JSON.stringify({ w: it.w, d: it.d, spawn: it.spawn, exit: it.exit, boxes, rounds, npcs, people }).replace(/,"/g, ',"'), line = new RegExp(`^ "${id}": .*$`, "m"); const m = text.match(line); if (!m) throw new Error(`no line for ${id} in plans.json`); fs.writeFileSync(FILE, text.replace(line, () => ` "${id}": ${now}${m[0].endsWith(",") ? "," : ""}`)); console.log(`${id}: written, ${boxes.length} boxes, ${rounds.length} rounds, ${npcs.length} to talk to, ${people.length} guests`); continue; }
  const say: string[] = [], n4 = (b: (number | string)[]) => b.slice(0, 4) as number[], f = (b: number[]) => b.map((v) => v.toFixed(2)).join(" ");
  if (it.w !== P.w || it.d !== P.d) say.push(`size ${it.w} x ${it.d}, in the look ${P.w} x ${P.d}`);
  for (const b of boxes) if (!P.boxes.some((q: number[]) => near(n4(b), n4(q)))) say.push(`+ box ${f(n4(b))} ${b[4] ?? ""}`); for (const b of P.boxes) if (!boxes.some((q) => near(n4(b), n4(q)))) say.push(`- box ${f(n4(b))} ${b[4] ?? ""}`);
  for (const c of rounds) if (!P.rounds.some((q: number[]) => near(c, q))) say.push(`+ round ${f(c)}`); for (const c of P.rounds) if (!rounds.some((q) => near(c, q))) say.push(`- round ${f(c)}`);
  for (const n of npcs) { const q = P.npcs.find((o: { npc: string }) => o.npc === n.npc); if (!q || Math.hypot(q.x - n.x, q.z - n.z) > 0.05 || Math.abs(q.rot - n.rot) > 0.05) say.push(`+ ${n.npc} at ${n.x} ${n.z}, turned ${n.rot.toFixed(2)}${n.sit ? ", sits" : ""}${q ? ` (look: ${q.x} ${q.z})` : ""}`); } for (const q of P.npcs) if (!npcs.some((n) => n.npc === q.npc)) say.push(`- ${q.npc} at ${q.x} ${q.z}`);
  for (const p of people) if (!P.people.some((q: { x: number; z: number }) => Math.hypot(q.x - p.x, q.z - p.z) < 0.3)) say.push(`+ guest at ${p.x} ${p.z}${p.sit ? ", sits" : ""}${p.says ? `, says "${p.says}"` : ""}`);
  console.log(`${id}: ${say.length ? "" : "as in the look"}`); for (const s of say) console.log("  " + s);
}
