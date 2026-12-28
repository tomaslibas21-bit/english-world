// Follow the learner's joints past each table and chair, in and out, without a browser.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_seat.ts  [room]  (also en)
import assert from "node:assert/strict";
import * as THREE from "three";
import { mover } from "./gait";
import { BODY, HEAD, LOW, UP, BALL, CALF, FOOT, HAND, PEL, S1, SIDE, THIGH } from "../../src/game/real/hero-move";
import type { Hero } from "../../src/game/real/hero";
import { ROOMS } from "../../src/game/real/rooms";
import { Block } from "../../src/game/real/rooms/block";
import { Seat, type Chair } from "../../src/game/real/rooms/seat";
import { fill, RoomSet } from "../../src/game/real/rooms/set";
import type { Plan } from "../../src/game/real/rooms/room";
import plans from "../../src/game/real/rooms/plans.json";
import { LIBRARY_CHAIRS } from "../../src/game/world/libraryRoom";

const Y = new THREE.Vector3(0, 1, 0), dt = 1 / 60;
for (const [id, load] of Object.entries(ROOMS)) {
  const spec = await load(), reading = id === "library";
  if ((!spec.chairs && !reading) || (process.argv[2] && process.argv[2] !== id)) continue;
  const plan = (plans as unknown as Record<string, Plan>)[id], set = new RoomSet(spec, plan.w, plan.d);
  fill(spec, set);
  const block = new Block(plan.w, plan.d);
  for (const _ of block.fill(set.k.pieces, plan.npcs)) { /* all */ }
  const people = [...plan.npcs, ...spec.people ?? []];
  const chairs: Record<string, Chair> = spec.chairs ?? Object.fromEntries(LIBRARY_CHAIRS.map((c, i) => [i, [c.x, c.z, c.rot, 0.46]]));
  for (const [key, c] of Object.entries(chairs)) {
    const n = plan.npcs.find(n => n.npc === key);
    const [x, z] = spec.stands?.[key] ?? (n ? [n.ax!, n.az!] : [LIBRARY_CHAIRS[+key].approach.x, LIBRARY_CHAIRS[+key].approach.z]);
    const f = n ? Math.atan2(n.x - x, n.z - z) : c[2] + Math.PI;
    const group = new THREE.Group(), part = new THREE.Group(); part.name = "#seat-" + c[0]; group.add(part);
    const place = { block, group, set, plan };
    const distant = new Seat(place, c, plan.spawn, plan.spawn.rot, people, reading);
    assert(distant.cut && distant.total < 3.45, key + " long approach");
    if (!reading) {
      assert(set.k.pieces.some(p => p.o.part === "seat-" + c[0]), key + " chair");
      const side = new Seat(place, c, { x, z }, f, people);
      const other = new Seat(place, c, { x, z }, f, [...people, side.path.at(-1)!]);
      if (key !== "kate") assert.equal(other.side, -side.side, key + " side taken");
      else assert(side.cut && side.side === 1, "stay left of the open glass door");
      // Adjacent, behind the table and outside the last step. Stop in
      // mid-turn, too. No frame may spin to a new heading or jump a leg.
      let fastest = 0, turn = 0;
      for (const radius of [0.85, 1.3, 2.45]) for (let k = 0; k < 32; k++) {
        const a = k * Math.PI / 16, from = { x: c[0] + Math.sin(a) * radius, z: c[1] + Math.cos(a) * radius };
        const actor = { root: new THREE.Group(), move: {}, who: "man" } as Hero;
        const seat = new Seat(place, c, from, Math.atan2(n!.x - from.x, n!.z - from.z), people);
        assert(seat.total <= 3.45);
        for (const enter of [true, false]) for (let i = 0; i < 30; i++) {
          seat.step(actor, 1 / 30, enter);
          fastest = Math.max(fastest, seat.speed); turn = Math.max(turn, Math.abs(seat.spin));
        }
        assert(seat.time < 1e-6 && part.position.length() < 1e-6 && actor.root.position.distanceTo(seat.path[0]) < 1e-6);
      }
      console.log(key, "96 approaches, max m/s, rad/s", fastest.toFixed(2), turn.toFixed(2));
      assert(fastest < 1.6 && turn < 6.5);
    }
    for (const who of ["man", "woman"]) {
      const m = await mover(who), root = new THREE.Group(), hero = { root, move: m, who } as Hero;
      root.position.set(x, 0, z); root.rotation.y = f;
      m.ground = () => 0;
      for (let i = 0; i < 50; i++) m.update(dt, root, 0, 0);
      const seat = new Seat(place, c, root.position, f, people, reading);
      let table = 10, leg = 10, rail = 10, glass = 10, guest = 10, speed = 0, spin = 0, pull = 0, error = 0, held = 0; const palms: THREE.Vector3[] = [];
      const at = (i: number) => m.P[i].clone().applyAxisAngle(Y, root.rotation.y).add(root.position);
      const local = (v: THREE.Vector3) => v.clone().sub(part.position).sub(new THREE.Vector3(c[0], 0, c[1])).applyAxisAngle(Y, -c[2]);
      for (const enter of [true, false]) for (let i = 0; i < Math.ceil(seat.total / dt) + 10; i++) {
        seat.step(hero, dt, enter);
        m.pose = hero.pose; m.seat = hero.seat; m.chat = enter;
        m.update(dt, root, seat.speed, seat.spin);
        speed = Math.max(speed, seat.speed); spin = Math.max(spin, Math.abs(seat.spin)); pull = Math.max(pull, part.position.length());
        const hips = at(PEL);
        // Keep the whole reach clear of the same 31 cm circles as the
        // route, including the turn and the steps after leaving the grid.
        for (let j = 0; j < BODY; j++) {
          const p = at(j), radius = j <= HEAD ? 0.2 : 0.1;
          for (const q of people) guest = Math.min(guest, Math.hypot(p.x - q.x, p.z - q.z) - radius - 0.31);
        }
        if (key === "kate") {
          // Glass door at the team room (linea.ts, leafAt). Include
          // the post at the end of the leaf and the chair's far arm.
          const door = (v: THREE.Vector3, r: number) => {
            const p = v.clone().sub(new THREE.Vector3(8.02, 0, -3.36)).applyAxisAngle(Y, -Math.PI / 2 - 0.1);
            return Math.hypot(p.z, Math.max(0, -p.x, p.x - 0.95)) - 0.026 - r;
          };
          const railAt = new THREE.Vector3(-0.25, 0, 0).applyAxisAngle(Y, c[2]).add(part.position).add(new THREE.Vector3(c[0], 0, c[1]));
          glass = Math.min(glass, door(hips, 0.19), door(railAt, 0.02), door(at(LOW + SIDE), 0.076), door(at(UP + SIDE), 0.076), ...[HAND, HAND + SIDE, FOOT, FOOT + SIDE].map(j => door(at(j), 0.09)));
        }
        if (enter && seat.time === seat.total) {
          const p = local(hips);
          error = Math.max(error, Math.hypot(p.x, p.z - (reading ? 0.1 : 0)));
        }
        if (reading) {
          for (const o of [0, SIDE]) {
            const ankle = local(at(FOOT + o)), knee = local(at(CALF + o)), toe = local(at(BALL + o));
            // Outer edge of the armchair's base at .44 and cushion at .40.
            leg = Math.min(leg, Math.min(ankle.z, toe.z) - 0.44 - 0.075);
            for (const y of [0.23, 0.31, 0.38, 0.42]) {
              const p = ankle.clone().lerp(knee, (y - ankle.y) / (knee.y - ankle.y));
              leg = Math.min(leg, p.z - (y < 0.32 ? 0.44 : 0.40) - 0.057);
            }
          }
          continue;
        }
        const edge = (p: THREE.Vector3) => id === "the-pier" ? Math.hypot(p.x, p.z + 3.5) - 0.74 : Math.hypot(Math.max(0, Math.abs(p.x - 8.6) - 1.25), Math.max(0, Math.abs(p.z + 5.7) - 0.5));
        for (const [j, r] of [[PEL, 0.14], [S1, 0.14], [THIGH, 0.095], [CALF, 0.072], [HAND, 0.04]]) {
          for (const o of j < THIGH && j !== HAND ? [0] : [0, SIDE]) {
            const p = at(j + o), dy = Math.max(0, Math.abs(p.y - 0.75) - 0.025);
            table = Math.min(table, Math.hypot(dy, edge(p)) - r);
          }
        }
        for (const o of [0, SIDE]) {
          const ankle = local(at(FOOT + o)), knee = local(at(CALF + o)), hand = local(at(HAND + o));
          for (const s of [-1, 1]) {
            for (const y of [0.12, 0.24, 0.36, 0.44]) {
              const p = ankle.clone().lerp(knee, (y - ankle.y) / (knee.y - ankle.y));
              const d = Math.hypot(p.x - s * 0.21, p.z - 0.19) - 0.08;
              leg = Math.min(leg, d);
            }
            // (both hands lie on its arms while the chair is drawn in: then they must not slip)
            if (!m.chair?.grip) rail = Math.min(rail, Math.hypot(hand.x - s * 0.25, hand.y - 0.735, hand.z - 0.085) - 0.055);
          }
          if (m.chair?.grip === 1 && m.chair.ends[o ? 1 : 0]) held = Math.max(held, hand.distanceTo(palms[o ? 1 : 0] ??= hand.clone()));
        }
      }
      console.log(key, who, seat.side, seat.cut ? "cut" : "walk", seat.total.toFixed(2), "s, m/s, rad/s", speed.toFixed(2), spin.toFixed(2), "mm pull, seat error, hands slip, table, leg, rail, door, guest", ...[pull, error, held, table, leg, rail, glass, guest].map(v => v === 10 ? "—" : Math.round(v * 1000)));
      assert(seat.cut === (key === "kate") && seat.total <= 3.5 && speed < 1.6 && error < 0.03 && held < 0.02);
      assert(Math.min(table, leg, rail, glass, guest) >= 0);
      assert(root.position.distanceTo(seat.path[0]) < 1e-5);
      assert(part.position.length() < 1e-6);
      seat.release(hero);
      assert(!hero.pose && !m.chair);
    }
  }
}
