// The game's hints still need drawing when the look owns the picture. No browser.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_missing.ts
import assert from "node:assert/strict";
import * as THREE from "three";
import { EDITION } from "../../src/edition";
import { Marks } from "../../src/game/real/drive/marks";
import type { DriveSource } from "../../src/game/real/drive/game";

const boats = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshBasicMaterial(), 8);
const source = { rides: { parkingKeys: { visible: false }, marks: boats } } as unknown as DriveSource;
const marks = new Marks(source), guide = new THREE.Group();
for (const [visible, count] of [[true, 7], [false, 7], [true, 0]] as const) {
  boats.visible = visible; boats.count = count;
  const picture = marks.begin(1 / 30, 1, guide);
  assert(picture && picture.children.includes(guide));
  assert.equal(picture.children.includes(boats), EDITION.id === "es" && visible && count > 0, "diamonds over free boats");
  marks.end();
  assert.equal(picture.children.length, 0);
  assert.equal(boats.count, count);
}
marks.dispose();
console.log(EDITION.id, "boat marks OK");
