// Count the distant vessels in the 24 standard views, then compare their transforms and two views of the moving silhouettes.
// VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_offing.mjs [OUT.png] [--pc]
import { createHash } from "node:crypto";
import { Matrix4, PerspectiveCamera, Frustum, Vector3 } from "three";
import sharp from "sharp";
import { makeShore } from "../../src/game/real/town/shore.ts";
import { PLACES } from "./town_shots.mjs";

// The shore's separate footprint canvas isn't needed for the boats.
const ctx = new Proxy({}, { get: () => () => {} });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const time = { value: 0 }, pc = process.argv.includes("--pc"), shore = makeShore(pc ? "pc" : "phone", time);
const group = shore.getObjectByName("real-offing"), meshes = [];
group.traverse(o => { if (o.isMesh) meshes.push(o); });
const cam = new PerspectiveCamera(55, pc ? 16 / 9 : 430 / 932, 0.1, 1200), frustum = new Frustum(), hash = createHash("sha256");
function picture(eye, look, fov, aspect) {
  cam.fov = fov; cam.aspect = aspect; cam.position.fromArray(eye); cam.lookAt(...look);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); shore.updateMatrixWorld();
  frustum.setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const seen = meshes.filter(m => !m.frustumCulled || frustum.intersectsObject(m));
  for (const m of seen) m.onBeforeRender();
  return seen;
}
let drawings = 0, tris = 0, shots = 0, none = 0;
for (const t of [0, 0.42, 17, 109.9, 110.1, 198, 259.9, 260.1, 350, 3600]) {
  time.value = t;
  for (const [a,b,fov] of Object.values(PLACES)) {
    const seen = picture(a,b,fov,pc ? 16 / 9 : 430 / 932);
    for (const m of meshes) {
      hash.update(JSON.stringify(m.matrixWorld.elements));
      if (m.isInstancedMesh) hash.update(new Uint8Array(m.instanceMatrix.array.buffer));
    }
    shots++; drawings += seen.length; if (!seen.length) none++;
    for (const m of seen) tris += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 * (m.count ?? 1);
  }
}
console.log(shots, "views", none, "empty", drawings, "drawings", tris, "triangles", hash.digest("hex"));
if (process.argv[2] && !process.argv[2].startsWith("--")) {
  let svg = '<svg width="840" height="360" xmlns="http://www.w3.org/2000/svg"><rect width="840" height="360" fill="white"/>';
  for (const [t, aim, cy] of [[0, [-46, 3, -184], 90], [40, [15, 2, -256], 270]]) {
    time.value = t;
    svg += '<svg y="' + (cy-90) + '" width="840" height="180" overflow="hidden">';
    for (const m of picture([0,8,-30], aim, 9, 840/180)) {
      if (m.isInstancedMesh) continue;
      const p = m.geometry.attributes.position, v = new Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).project(cam);
        svg += (i % 3 ? 'L' : '<path fill="#21344c" d="M') + (420 + v.x*420).toFixed(3) + ' ' + (90 - v.y*90).toFixed(3) + (i % 3 === 2 ? 'Z"/>' : '');
      }
    }
    svg += "</svg>";
  }
  await sharp(Buffer.from(svg + '</svg>')).png().toFile(process.argv[2]);
}
