// Compare Maple Harbor's phone woods as separate meshes and as one drawing, with and without multi-draw.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/woods.mjs
import assert from "node:assert/strict";
import * as T from "three";
import { meshOf } from "../../../src/game/real/far/build.ts";
import { countryShapes } from "../../../src/game/real/far/shapes.ts";
import { bodies } from "../../../src/game/real/town/plan.ts";
import { standing, WHOLE } from "../../../src/game/real/squares.ts";
import { PLACES } from "../town_shots.mjs";
const material = new T.MeshBasicMaterial(), woods = thrift => countryShapes("phone", thrift).jungle.map(q => meshOf(q, material));
const before = woods(false), after = woods(true);
assert.equal(after.length, 1);
const [one] = after, g = one.geometry;
// Every corner of every triangle in draw order, including its normal and crown type.
let at = 0;
for (const {geometry: old} of before) {
  for (const [k, a] of Object.entries(old.attributes)) {
    const b = g.getAttribute(k);
    for (let i = 0; i < old.index.count; i++) for (let j = 0; j < a.itemSize; j++)
      assert.equal(a.getComponent(old.index.getX(i), j), b.getComponent(g.index.getX(at + i), j));
  }
  at += old.index.count;
}
assert.equal(at, g.index.count);
const cam = new T.PerspectiveCamera(55, 430 / 932, .1, 1200), F = new T.Frustum(), M = new T.Matrix4();
standing(bodies()); WHOLE.on = false;
let calls = 0, indices = 0;
const gl = {getExtension: () => null, canvas: {addEventListener() {}}, drawElements(mode, n) { calls++; indices += n; }};
const total = [0, 0, 0, 0, 0];
for (const [pos, at, fov] of Object.values(PLACES)) {
  cam.position.fromArray(pos); cam.lookAt(...at); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  WHOLE.eye.copy(cam.position); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const seen = before.filter(o => F.intersectsObject(o)), old = seen.reduce((s,o) => s + o.geometry.index.count, 0);
  calls = indices = 0; one.onBeforeRender({getContext: () => gl}, null, cam);
  if (g.drawRange.count) gl.drawElements(4, g.drawRange.count, 0, 0);
  one.onAfterRender();
  assert.equal(indices, g.drawRange.count); assert.ok(indices <= old);
  [old / 3, seen.length, indices / 3, +!!indices, calls].forEach((n, i) => total[i] += n);
}
console.log("meshes", before.length, after.length, "before tris, draws, after tris, draws, fallback draws", total);
assert.ok(total[4] < total[1]);
