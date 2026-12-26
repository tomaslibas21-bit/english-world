// The game's hints still need drawing when the look owns the picture. No browser.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_missing.ts
import assert from "node:assert/strict";
import * as THREE from "three";
import { EDITION } from "../../src/edition";
import type { SeaView } from "../../src/game/sea/view";
import { answerSparks } from "../../src/game/real/sea/marks";
import { withGuide } from "../../src/game/real/guide";
import { Marks } from "../../src/game/real/drive/marks";
import { CONVERTIBLE, PARKED_CARS, TAXI } from "../../src/game/world/layout";
import { parkedCars } from "../../src/game/real/drive/fleet";
import type { DriveSource } from "../../src/game/real/drive/game";

const boats = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshBasicMaterial(), 8);
const school = new THREE.Group();
school.position.set(-44.6, 0.05, -70.85);
const source = { surfStart: school, rides: { parkingKeys: { visible: false }, marks: boats } } as unknown as DriveSource;
const marks = new Marks(source), guide = new THREE.Group();
for (const [visible, count] of [[true, 7], [false, 7], [true, 0]] as const) {
  school.visible = visible;
  boats.visible = visible; boats.count = count;
  const picture = marks.begin(1 / 30, 1, guide);
  assert(picture && picture.children.includes(guide));
  assert.equal(picture.children.includes(boats), EDITION.id === "es" && visible && count > 0, "diamonds over free boats");
  assert.equal(picture.children.includes(school), EDITION.id === "es" && visible, "surf school start");
  marks.end();
  assert.equal(school.position.y, 0.05);
  assert.equal(picture.children.length, 0);
  assert.equal(boats.count, count);
}
marks.dispose();
console.log(EDITION.id, "boat and surf marks OK");

// A tap in a room and one on the pavement, both halfway through their fade.
const tap = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.4, 20), new THREE.MeshBasicMaterial({ opacity: 0.45 }));
const material = tap.material;
tap.position.set(17, 0.05, -25);
guide.add(tap);
for (const town of [false, true]) {
  tap.name = town ? "town-tap" : "tap";
  guide.position.y = town ? 0.16 : 0;
  withGuide(guide, new THREE.Vector3(), new THREE.Vector3(), () => {
    assert(tap.visible && tap.material === material && tap.material.opacity === 0.45);
    const y = tap.getWorldPosition(new THREE.Vector3()).y;
    assert(Math.abs(y - (town ? 0.202 : 0.05)) < 0.005);
  });
  assert.equal(tap.position.y, 0.05);
}
console.log("tap rings OK");

// The car being sold isn't a ride. Keep the indices used by Fleet.update and add just the prop.
const homes = PARKED_CARS.filter(c => c !== TAXI);
const cars = parkedCars();
assert.deepEqual(cars.slice(0, homes.length).map(c => [c.x, c.z]), homes.map(c => [c.x, c.z]));
assert.equal(cars.length, homes.length + Number(EDITION.id === "es"));
if (EDITION.id === "es") {
  const sale = cars[homes.length];
  assert.equal(sale.model, "convertible");
  assert.deepEqual([sale.x, sale.z, sale.rot], [CONVERTIBLE.x, CONVERTIBLE.z, CONVERTIBLE.rot - Math.PI / 2]);
  assert(sale.color[0] > sale.color[2] && sale.color[0] > sale.color[1]);
}
console.log(EDITION.id, "car for sale and parking order OK");

// The game updates these gold sparks in world space. The film keeps the boat near z = -300.
const bay = new THREE.Scene(), sea = new THREE.Scene();
const sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.095), new THREE.MeshBasicMaterial({ opacity: 0.5 }), 16);
bay.add(sparks);
const view = { scene: bay, sparks } as unknown as SeaView;
for (const count of [0, 16, 0]) {
  sparks.count = count;
  const restore = answerSparks(view, sea, 0.25, -160);
  const lit = EDITION.id === "es" && count > 0;
  assert.equal(sparks.parent === sea, lit, "correct answer over the bow");
  if (lit) assert.deepEqual(sparks.position.toArray(), [0, 0.25, 160]);
  restore?.();
  assert(sparks.parent === bay && sea.children.length === 0);
  assert.deepEqual(sparks.position.toArray(), [0, 0, 0]);
  assert.equal(sparks.material.opacity, 0.5);
}
console.log(EDITION.id, "sea answer sparks OK");
