// Sweep the actual indoor collisions, at an angle and mid-jump, also at outdoor sprint speed.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/run_rooms.ts [seed] [runs per room]
import { Vector3 } from "three";
import { NavGrid } from "../../src/game/nav";
import { Feet } from "../../src/game/real/feet";
import { cabinetPose } from "../../src/game/arcade/cabinets";
import { KARAOKE_PROMPT } from "../../src/game/karaoke/stage";
import { GYM_MAT } from "../../src/game/world/gymMat";
import { TABLE_PROMPT } from "../../src/game/billiards/table";
import { rooms } from "./walk_rooms";

const games: Record<string, { x: number; z: number }[]> = {
  "sunny-cup": [KARAOKE_PROMPT, { x: -2.55, z: -2.03 }], gym: [GYM_MAT],
  "pool-hall": [TABLE_PROMPT, cabinetPose("road"), cabinetPose("billiards")],
};
let seed = +(process.argv[2] ?? 19);
const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for await (const { id, plan, col, ledges, spec } of rooms()) {
  const { w, d, spawn, exit } = plan, nav = new NavGrid(-w / 2 - 1, -d / 2 - 1, w / 2 + 1, d / 2 + 3, 0.2, col, 0.34);
  const a = new Vector3(), p = new Vector3(), q = new Vector3(), f = new Feet(), h = f.hop;
  f.life = true;
  const resolve = (v: Vector3, y: number, air: boolean) => { col.resolve(v, 0.38, true); ledges.resolve(v, 0.38, y, air); };
  const clear = (x: number, z: number) => { q.set(x, 0, z); resolve(q, 0, false); return Math.hypot(q.x - x, q.z - z) < 0.001; };
  const place = (x: number, z: number) => {
    p.set(x, 0, z);
    for (let i = 0; i < 20; i++) ledges.moveInside(col, a.copy(p), p, 0.38, 0, false);
    if (!clear(p.x, p.z)) { console.log(id, "blocked placement", x, z); process.exitCode = 1; }
  };
  place(spawn.x, spawn.z);
  for (const p of games[id] ?? []) place(p.x, p.z);
  for (const t of [...plan.npcs, { ...exit, npc: "exit", ax: exit.x, az: exit.z }]) {
    const [x, z] = spec.stands?.[t.npc] ?? [t.ax ?? t.x, t.az ?? t.z];
    if (t.npc !== "exit") {
      const d = "sit" in t && t.sit ? 1.9 : 1.3, rot = "rot" in t ? t.rot : 0;
      if (spec.stands?.[t.npc] || t.ax !== undefined) place(x, z);
      else place(x + d * Math.sin(rot), z + d * Math.cos(rot));
    }
    const end = nav.path(spawn.x, spawn.z, x, z, t.npc === "exit")?.at(-1);
    if (!end || Math.hypot(end[0] - x, end[1] - z) > (t.npc === "exit" ? 1.1 : 0.75)) console.log(id, "check approach", t.npc, x, z, end);
  }
  let through = 0, large = 0, outside = 0, steps = 0, highest = 0, where = "";
  for (let k = 0; k < +(process.argv[3] ?? 300); k++) {
    do p.set((rand() - 0.5) * w, 0, (rand() - 0.5) * d); while (!clear(p.x, p.z));
    h.land(); const hz = k % 2 ? 20 : 60, speed = k % 3 ? 4.4 : 7.4, dir = rand() * 6.2832;
    for (let i = 0; i < hz * 1.5; i++) {
      if (i === 3 && k % 4 < 2) h.start();
      const dt = Math.min(0.05, i === 9 ? 2 : 1 / hz), r = dir + 0.25 * Math.sin(i / 9), y = h.clearance(dt);
      a.copy(p); p.x += Math.sin(r) * speed * dt; p.z += Math.cos(r) * speed * dt;
      ledges.moveInside(col, a, p, 0.38, y, h.air); steps++;
      if (p.distanceTo(a) > speed * dt + 0.12 && ++large < 3) console.log(id, "shove", a.toArray(), p.toArray(), y);
      for (let j = 1; j <= 8; j++) {
        q.lerpVectors(a, p, j / 8);
        if (col.boxes.some(b => !b.split && q.x > b.minX && q.x < b.maxX && q.z > b.minZ && q.z < b.maxZ)) {
          if (++through <= 2) console.log(id, "through", q.toArray()); break;
        }
      }
      h.update(dt, ledges.support(p.x, p.z, y, h.air));
      if (!h.air && h.y > highest) { highest = h.y; where = [p.x, p.z].map(t => t.toFixed(2)).join(","); }
      if (p.z > d / 2 - 0.2 && Math.abs(p.x) < 1.2) break;
      if (Math.abs(p.x) > w / 2 || Math.abs(p.z) > d / 2) { outside++; break; }
    }
  }
  console.log(id, steps, "frames", through, "through", outside, "outside", large, "shoves", highest.toFixed(2), where);
  if (through || outside || large) process.exitCode = 1;
}
