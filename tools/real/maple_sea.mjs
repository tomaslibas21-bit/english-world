// Sample the paint on the hull and water, read both bow decals and count the islands.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple_sea.mjs
import assert from "node:assert/strict";
import { Color, Vector4 } from "three";
import { Fleet } from "../../src/game/real/sea/shore.ts";
import { harbour } from "../../src/game/real/sea/harbour.ts";
import { Isles } from "../../src/game/real/sea/isles.ts";
import { RIDES } from "../../src/game/world/rides.ts";
import { SEA_ISLANDS, SEA_STACKS } from "../../src/game/sea/look.ts";

const labels = [];
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillText(t) { labels.push(t); }, beginPath() {}, ellipse() {}, fill() {}
}) }) };
for (const tier of ["phone", "pc"]) {
  const fleet = new Fleet(tier, () => 0);
  for (const r of harbour()) {
    const boat = fleet.of(r), stripe = RIDES.boats.find(q => q.id === r.id).stripe;
    const tint = fleet.tint(r).clone().multiplyScalar(1 / 0.8);
    assert.equal("#" + new Color(...tint.toArray()).getHexString(), stripe);
    let count = 0, tris = 0;
    boat.group.traverse(m => {
      if (!m.isMesh) return;
      const c = m.geometry.getAttribute("color");
      tris += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
      if (c) for (let i = 0; i < c.count; ++i)
        if ("#" + new Color().fromBufferAttribute(c, i).getHexString() === stripe) ++count;
    });
    assert.ok(count > 0);
    assert.match(labels[1], /^ME \d{4} [A-Z]{2}$/);
    console.log(tier, r.id, stripe, count, "painted vertices,", tris, "triangles", labels.splice(0));
  }
  fleet.boats.clear();
  const isles = new Isles(tier);
  for (const [out, x] of [...SEA_ISLANDS, ...SEA_STACKS]) {
    const near = Array.from({ length: 4 }, () => new Vector4());
    isles.about(x, -out + 40, near, 0, 0);
    assert.ok(near.some(q => q.x === x && q.y === -out));
  }
  for (const o of isles.group.children) for (const attr of ["position", "normal"])
    assert.ok(o.geometry.getAttribute(attr).array.every(Number.isFinite));
  console.log(tier, isles.tris, "island layer triangles");
  assert.ok(isles.tris <= (tier === "phone" ? 184502 : 433872));
  isles.dispose();
}
