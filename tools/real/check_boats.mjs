// Check each Puerto Colibrí boat's two name strips from outside, on both tiers.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_boats.mjs
import assert from "node:assert/strict";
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
  }
  boats.dispose();
}
