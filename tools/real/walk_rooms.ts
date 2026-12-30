// The rooms as Game.getZone, spawnNpcs and Inside leave them, without a renderer.
// Used by flood.ts. VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/flood.ts
import { EDITION } from "../../src/edition";
import { ROOM_PEOPLE } from "../../src/game/world/roomPeople";
import { getInterior } from "../../src/game/world/interiors";
import { Colliders } from "../../src/game/world/util";
import { addAdStandColliders } from "../../src/game/ads/stands";
import { Ledges } from "../../src/game/ledges";
import { ROOMS } from "../../src/game/real/rooms/index";
import { fill, RoomSet } from "../../src/game/real/rooms/set";
import plans from "../../src/game/real/rooms/plans.json";
import type { Plan } from "../../src/game/real/rooms/room";
const PLANS = plans as unknown as Record<string, Plan>;

// As in tests/jump-more.test.ts, only the sign painters need a canvas.
const gradient = () => ({ addColorStop() {} });
const ctx = new Proxy({ measureText: (s: string) => ({ width: s.length * 9 }), createLinearGradient: gradient, createRadialGradient: gradient },
  { get: (o, k) => Reflect.get(o, k) ?? (() => {}) });
class Canvas { width = 0; height = 0; getContext() { return ctx; } }
Object.assign(globalThis, { HTMLCanvasElement: Canvas, document: { createElement: () => new Canvas() } });

export async function* rooms() {
  for (const [id, load] of Object.entries(ROOMS)) {
    const spec = await load(), R = new RoomSet(spec, PLANS[id].w, PLANS[id].d), it = getInterior(id), plan = it ?? PLANS[id];
    fill(spec, R);
    // Game.block replaces Maple Harbor's original walls and ledges with the drawn room's plan.
    const own = EDITION.id === "en", base = own ? null : it;
    const col = base?.colliders ?? new Colliders(), ledges = base?.ledges ?? Ledges.restore([], []);
    const box = ([a, b, c, d]: number[]) => col.addBox((a + c) / 2, (b + d) / 2, c - a, d - b, "counter");
    if (!base) { // also the library without the optional shelf enabled
      console.log(id, "using the recorded plan");
      for (const b of PLANS[id].boxes) box(b.slice(0, 4) as number[]);
      for (const [x, z, r] of PLANS[id].rounds) col.addCircle(x, z, r);
    }
    if (!own) addAdStandColliders(col, id);
    const drawn = own ? spec.people ?? PLANS[id].people : null;
    for (const p of ROOM_PEOPLE[id] ?? []) {
      if (p.run !== undefined || (drawn && !drawn.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.6))) continue;
      col.circles.push({ x: p.x, z: p.z, r: p.sit !== undefined ? 0.3 : 0.38, extra: true });
    }
    for (const b of R.solids) box(b);
    for (const p of spec.people ?? []) if (p.seat === undefined && !p.way && !p.lie) col.addBox(p.x, p.z, 0.4, 0.4, "counter");
    for (const p of plan.npcs) if (p.npc !== (process.env.PARTNER === "emma" ? "sam" : "emma")) col.circles.push({ x: p.x, z: p.z, r: 0.45, npc: p.npc });
    yield { id, plan, col, ledges, R, spec };
  }
}
