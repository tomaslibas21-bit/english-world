// Check the names on both sides of Puerto Colibrí's hulls and the fit of the fishing boats' fittings.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_boats.mjs
import assert from "node:assert/strict";
import { Color, Raycaster, Vector3 } from "three";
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
      const hull = b.group.children[0], ray = new Raycaster();
      // Cast from outside, on the side nearest each corner, against the painted hull.
      function inside(name, mesh, select, colour) {
        const p = mesh.geometry.getAttribute("position");
        let gap = Infinity, count = 0;
        for (let i = 0; i < p.count; i++) {
          const v = new Vector3().fromBufferAttribute(p, i);
          if (!select(v)) continue;
          if (colour && new Color().fromBufferAttribute(mesh.geometry.getAttribute("color"), i).getHexString() !== colour) continue;
          const side = Math.sign(v.x) || 1;
          ray.set(new Vector3(side * 2, v.y, v.z), new Vector3(-side, 0, 0));
          const hit = ray.intersectObject(hull)[0];
          assert.ok(hit, "no hull beside " + name);
          gap = Math.min(gap, side * (hit.point.x - v.x)); count++;
        }
        assert.ok(count > 0 && gap > 0.002, name + " touches or crosses hull");
        console.log(tier, count, name, "vertices inside by at least", Math.floor(gap * 1000), "mm");
      }
      inside("cooler", b.near[0], v => v.z > 1.83 && v.z < 2.17 && v.y < 0.3);
      inside("bench base", hull, v => v.z > 1.63 && v.z < 1.87 && v.y < 0, "b7c9c9");
      inside("bulkhead", hull, v => Math.abs(v.z - 2.166) < 0.001 && v.y < 0 && Math.abs(v.x) > 0.1, "a9c6c8");
    }
  }
  boats.dispose();
}
