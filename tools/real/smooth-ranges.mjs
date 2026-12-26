// Compare every submitted index range and every level of detail on a moving camera, then change reach without moving it.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/smooth-ranges.mjs ./before-squares.ts
import assert from "node:assert/strict";
import * as THREE from "three";
import { bodies } from "../../src/game/real/town/plan.ts";
import * as current from "../../src/game/real/squares.ts";
const old = await import(process.argv[2]);
const cam = new THREE.PerspectiveCamera(54, 16 / 9, 0.1, 200), houses = bodies();
const boxes = [], at = [];
for (let x = -120; x <= 156; x += 12) for (let z = -96; z <= 84; z += 12) boxes.push(x, -1, z, x+12, 4, z+12);
const n = boxes.length / 6;
let end = 0;
for (const count of [12,6,3]) for (let i = 0; i < n; i++) { at.push(end,count); end += count; }
function make(api) {
  const mesh = new THREE.Mesh(), k = new Uint8Array(n), ranges = [];
  const gl = { canvas: new EventTarget(), getExtension: () => null, drawElements(m,c,t,offset) { ranges.push(offset,c); } };
  const r = { getContext: () => gl };
  mesh.geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(end),1));
  api.standing(houses);
  api.squared(mesh, { box: Float32Array.from(boxes), at: Uint32Array.from(at), steps: [16,36], end: 70, k });
  api.WHOLE.on = false;
  return (reach,hurry) => {
    Object.assign(api.WHOLE, { reach, hurry }); api.WHOLE.eye.copy(cam.position);
    ranges.length = 0;
    mesh.onBeforeRender(r, null, cam);
    const { start, count } = mesh.geometry.drawRange;
    if (count) gl.drawElements(4,count,5123,start*2);
    mesh.onAfterRender(r, null, cam);
    return { ranges,k };
  };
}
const before = make(old), after = make(current);
let ranges = 0;
for (let i = 0; i < 300; i++) {
  cam.position.set(i < 130 ? 130-i : i-190, i%3 ? 1.8 : 9, i < 130 ? -8 : -55);
  cam.rotation.y = 0.03 * i; cam.updateMatrixWorld();
  for (const [reach,hurry] of [[0.6,1],[1,0],[0.8,0.5]]) {
    const was = before(reach,hurry), now = after(reach,hurry);
    assert.deepEqual(now,was,"different draw at view " + i);
    ranges += now.ranges.length/2;
  }
}
assert.ok(ranges > 0);
console.log("900 pictures of",n,"squares,",ranges,"identical ranges");
