// Is there a seat under each seated guest, speaker and learner on both tiers? Optional room id after the command.
// npx esbuild tools/real/check_door_seats.ts --bundle --platform=node --format=esm --define:import.meta.env.DEV=false --outfile=/tmp/seats.mjs && node /tmp/seats.mjs
import { ROOMS } from "../../src/game/real/rooms/index";
import { guestsOf } from "../../src/game/real/rooms/guests";
import { buildRoom, PLANS } from "../../src/game/real/rooms/room";

let checked = 0;
for (const id of process.argv[2] ? [process.argv[2]] : Object.keys(ROOMS)) {
  const spec = await ROOMS[id](), plan = PLANS[id];
  const places: [string, number, number, number, number][] = [];
  for (const p of spec.people ?? guestsOf(id, plan)) if (p.seat !== undefined && !p.lie) places.push([p.who, p.x, p.z, p.rot, p.seat]);
  for (const p of plan.npcs) if (p.sit) places.push([p.npc, p.x, p.z, p.rot, p.seat ?? 0.5]);
  for (const [who, chair] of Object.entries(spec.chairs ?? {})) places.push(["learner with " + who, ...chair]);
  if (!places.length) continue;
  const R = buildRoom(spec);
  for (const [who, x, z, rot, y] of places) {
    const probes = [-0.12, -0.06, 0, 0.06, 0.12].flatMap((a) => [-0.09, -0.03, 0.03, 0.09].map((b) =>
      ({ x: x + a * Math.cos(rot) + b * Math.sin(rot), z: z - a * Math.sin(rot) + b * Math.cos(rot), pc: false, phone: false })));
    for (const { pos: p, idx, o } of R.k.pieces) {
      if (o.gone) continue;
      for (let i = 0; i < idx.length; i += 3) {
        const a = 3 * idx[i], b = 3 * idx[i + 1], c = 3 * idx[i + 2];
        if (Math.min(p[a], p[b], p[c]) > x + 0.16 || Math.max(p[a], p[b], p[c]) < x - 0.16 || Math.min(p[a + 2], p[b + 2], p[c + 2]) > z + 0.16 || Math.max(p[a + 2], p[b + 2], p[c + 2]) < z - 0.16) continue;
        const u = p[b] - p[a], v = p[b + 2] - p[a + 2], w = p[c] - p[a], t = p[c + 2] - p[a + 2], d = u * t - w * v;
        if (d >= -1e-8) continue; // upward faces only
        for (const q of probes) {
          const X = q.x - p[a], Z = q.z - p[a + 2], l = (X * t - Z * w) / d, m = (Z * u - X * v) / d;
          if (l < -1e-5 || m < -1e-5 || l + m > 1.00001 || Math.abs((1 - l - m) * p[a + 1] + l * p[b + 1] + m * p[c + 1] - y) > 0.09) continue;
          q.pc = true; if (!o.pc) q.phone = true;
        }
      }
    }
    checked++;
    for (const tier of ["pc", "phone"] as const) {
      const n = probes.filter((p) => p[tier]).length;
      if (n < 10) { console.log(id, who, x, z, tier, n, "of 20"); process.exitCode = 1; }
    }
  }
}
console.log(checked, "seat positions checked");
