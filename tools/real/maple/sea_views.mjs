// Count the ocean and the wet strips around the pier in Maple Harbor, including a turn away and back.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/sea_views.mjs
import assert from "node:assert/strict";
import * as T from "three";
import { makeWater } from "../../../src/game/real/town/water.ts";
import { PLACES } from "../town_shots.mjs";

for (const tier of ["phone", "pc"]) {
  const town = makeWater(tier, { value: 0 }, new T.Texture()), sea = town.getObjectByName("real-sea");
  let wet;
  town.traverse(o => { if (o.name === "real-wet" && o.isMesh) wet = o; });
  const cam = new T.PerspectiveCamera(55, tier === "phone" ? 430 / 932 : 1280 / 720, .1, 1200);
  const F = new T.Frustum(), M = new T.Matrix4(), g = sea.geometry;
  const n = g.index.count / 3, strips = wet.geometry.index.count / 3 * wet.count;
  let missed = 0, dry = 0;
  town.updateMatrixWorld(true);
  for (const [pos, at, fov] of Object.values(PLACES)) {
    cam.position.fromArray(pos); cam.lookAt(...at); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    if (wet.frustumCulled && !F.intersectsObject(wet)) dry++;
    sea.onBeforeRender(null, town, cam);
    if (g.drawRange.start > g.index.count) {
      // An independent bound from the eight corners of the viewing volume.
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) assert.ok(new T.Vector3(x, y, z).unproject(cam).z > -69);
      missed++;
    }
    sea.onAfterRender();
    assert.equal(g.drawRange.start, 0); assert.ok(g.drawRange.count >= g.index.count);
  }
  console.log(tier, { n, strips, missed, dry, saved: missed * n + dry * strips });
  assert.ok(missed > 0 && missed < 24 && dry > 0 && dry < 24);
}
