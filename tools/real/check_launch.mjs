// The last step of launching a beached lancha must not lift her off the bottom in a single frame.
// VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_launch.mjs
import assert from "node:assert/strict";
import { Group, MathUtils } from "three";
import { Fleet } from "../../src/game/real/sea/shore.ts";
import { groundY } from "../../src/game/real/town/ground.ts";
import { LEVEL } from "../../src/game/real/town/swell.ts";
import { THEME } from "../../src/game/world/theme.ts";
import { SHORE } from "../../src/game/water.ts";

assert.ok(THEME.lanchas, "run with VITE_EDITION=es");
// Only the paint on the hull needs a canvas.
globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {}, beginPath() {}, ellipse() {}, fill() {} }) }) };
const water = { at: () => ({ y: LEVEL }) };
let now = 0;
performance.now = () => now * 1000;
for (const tier of ["phone", "pc"]) for (const hz of [15, 60]) {
  const fleet = new Fleet(tier, groundY), dt = Math.min(1 / hz, 0.05);
  let largest = 0;
  for (const [x, z, rot, tint] of THEME.lanchas.beached) {
    const mesh = new Group(), p = mesh.position;
    const r = { id: String(x), kind: "boat", mesh, m: { speed: 0, steer: 0 }, townBoat: { beached: true, tint }, beach: {} };
    const g = fleet.of(r).group;
    // Rides.launchBoat slides each of them from her home to SHORE.edge minus half the length.
    for (let i = 0; i <= Math.round(1.5 / dt); i++) {
      const t = i * dt / 1.5, k = MathUtils.smoothstep(t, 0.23, 1);
      p.set(x - Math.sin(rot) * 1.2 * k, 0, MathUtils.lerp(z, SHORE.edge - 3.3, k));
      if (t >= 1) delete r.beach;
      const before = g.position.y;
      now += dt;
      fleet.update([r], p, water);
      const change = Math.abs(g.position.y - before);
      if (i) largest = Math.max(largest, change);
      if (!r.beach) { assert.ok(change < 0.001); assert.equal(g.position.y, LEVEL); }
    }
  }
  console.log(tier, hz, "largest vertical step in metres", largest);
  assert.ok(largest < 1.3 * dt);
}

// On reload the helm asks for one boat before the bay asks for the whole fleet.
const fleet = new Fleet("phone", groundY);
const rides = THEME.lanchas.afloat.map(([x, z, rot, tint], i) => {
  const mesh = new Group();
  mesh.position.set(x, 0, z); mesh.rotation.y = rot;
  return { id: String(i), kind: "boat", mesh, m: { speed: 0, steer: 0 }, townBoat: { tint } };
});
for (const _ of fleet.made(rides)) { /* prepare all hulls */ }
const saved = rides[2], seat = fleet.of(saved), eye = saved.mesh.position;
fleet.update([saved], eye, water);
assert.equal(seat.group.position.z, eye.z);
fleet.update(rides, eye, water);
assert.equal(fleet.of(saved), seat);
assert.equal(seat.group.parent, fleet.boats.group);
assert.deepEqual(rides.map(r => fleet.boats.list.indexOf(fleet.of(r))), [0, 1, 2]);

// When only the two motorboats were ready, restore the last anchored boat first.
const partial = new Fleet("phone", groundY), pair = [{ id: "pier" }, { id: "beach" }];
for (const _ of partial.made(pair)) { /* prepare the motorboats */ }
const pier = partial.of(pair[0]), full = [...pair.map((r) => ({ ...r, mesh: new Group(), kind: "boat", m: { speed: 0, steer: 0 } })), ...rides];
partial.prepare(full);
const last = partial.of(saved);
partial.update([saved], eye, water);
partial.update(full, eye, water);
assert.equal(partial.of(pair[0]), pier);
assert.equal(partial.of(saved), last);
assert.equal(last.group.parent, partial.boats.group);
assert.equal(partial.boats.list.at(-1), last);
