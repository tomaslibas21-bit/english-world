// Check the names on both sides of Puerto Colibrí's hulls and the fit of each fishing boat's cooler.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_boats.mjs
import assert from "node:assert/strict";
import { Raycaster, Vector3 } from "three";
import { Boats } from "../../src/game/real/sea/boats.ts";
import { EDITION } from "../../src/edition.ts";

assert.equal(EDITION.id, "es", "run with the Spanish edition hook");
// Boat lettering needs a canvas. Only its mesh is used here.
globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {}, beginPath() {}, ellipse() {}, fill() {} }) }) };
for (const tier of ["phone", "pc"]) {
  const boats = new Boats(tier);
  for (const model of ["motor", "lancha"]) {
    const b = boats.add(model, "#e4007c"), decals = b.near.slice(1);
    assert.equal(decals.length, 2);
    for (const { geometry: g } of decals) {
      const p = g.getAttribute("position"), n = g.getAttribute("normal"), uv = g.getAttribute("uv");
      for (let i = 0; i < p.count; i++) assert.ok(p.getX(i) * n.getX(i) > 0, tier + " " + model + " name faces in");
      assert.ok(p.getX(0) * (p.getZ(p.count - 1) - p.getZ(0)) * (uv.getX(0) - uv.getX(p.count - 1)) > 0, "mirrored name");
    }
    console.log(tier, model, "both names face out and read left to right");
    if (model === "lancha") {
      const p = b.near[0].geometry.getAttribute("position"), ray = new Raycaster();
      // The cooler sits between the forward bench and the bulkhead. Cast from outside through its vertices.
      let max = -Infinity, count = 0;
      for (let i = 0; i < p.count; i++) {
        const v = new Vector3().fromBufferAttribute(p, i);
        if (v.z < 1.83 || v.z > 2.17 || v.y > 0.3) continue;
        const side = Math.sign(v.x) || 1;
        ray.set(new Vector3(side * 2, v.y, v.z), new Vector3(-side, 0, 0));
        const hit = ray.intersectObject(b.group.children[0])[0];
        if (!hit) throw new Error("no hull beside cooler");
        max = Math.max(max, side * (v.x - hit.point.x)); count++;
      }
      assert.ok(count > 0 && max < 0, `cooler through hull by ${max} m`);
      console.log(tier, count, "cooler vertices inside by at least", Math.floor(-max * 1000), "mm");
    }
  }
  boats.dispose();
}
