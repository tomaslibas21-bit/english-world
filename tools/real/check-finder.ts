// Aim the walking camera from the guide's distance. Check the first photo, changed sites, portrait crop and return to walking.
// EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/check-finder.ts (also EDITION=es)
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { EDITION } from "../../src/edition";
import { PHOTO_THINGS } from "../../src/content/photo-walk-lines";
import type { PhotoSpot } from "../../src/content/townQuests";
import { framedSubject, photoFrame, photoGuidePoint } from "../../src/game/photowalk/finder";
import { MAILBOX_PARTS, photoComposition } from "../../src/game/photowalk/subjects";
import { Finder, photoThings } from "../../src/game/real/finder";

const spots: PhotoSpot[] = PHOTO_THINGS.map(({ id }) => ({ id, x: 0, y: 1, z: 0 }));
const old = spots.slice(), outline = MAILBOX_PARTS.slice(), restore = photoThings(spots);
const targets: [string, number, number][] = EDITION.id === "en" ? [
  ["mailbox", 22, -0.75], ["food_truck", 33.5, -17.118], ["gazebo", 30, -30], ["hydrant", -7.2, -2.3],
  ["bus_stop", -10, 44.75], ["umbrella", -64, -68.9], ["pumpkin", -80.87, -0.44], ["maple", -16, -2.3],
] : [["mailbox", 33.9, -0.25]];
let checks = 0;
for (const [id, x, z] of targets) {
  const spot = spots.find(s => s.id === id && s.x === x && s.z === z);
  assert(spot, id);
  const range = PHOTO_THINGS.find(t => t.id === id)!.near;
  const guide = photoGuidePoint({ x, z: z - 10 }, spot, range, () => true, () => true)!;
  for (const [w, h] of [[390, 844], [844, 390], [1280, 720]]) for (const y of [1.71, 1.83]) for (const fps of [15, 60]) {
    const finder = new Finder(), cam = new PerspectiveCamera(55, w / h, 0.06, 400), eye = new Vector3(guide.x, y, guide.z);
    const frame = photoFrame(w, h, { left: 10, right: 304, top: 10, bottom: 246 }, h - 85);
    const aim = { ...spot, cx: frame.x + frame.width / 2, cy: frame.y + frame.height / 2 };
    const step = (speed: number) => {
      cam.position.copy(eye); cam.fov = 55; cam.updateProjectionMatrix(); cam.lookAt(x, spot.y, z);
      finder.update(1 / fps, cam, eye, { yaw: guide.rot, pitch: 0.12 }, speed, speed ? null : aim, false);
      cam.updateMatrixWorld();
    };
    for (let i = 0; i < fps * 2; i++) step(0);
    assert(finder.in);
    assert.equal(framedSubject(cam, frame, spot, Math.hypot(x - guide.x, z - guide.z), range, null, () => true), "ready", id);
    if (id === "mailbox") assert(photoComposition(cam, frame, spot)?.paths.length);
    for (let i = 0; i < fps; i++) step(1);
    assert(!finder.in); checks++;
  }
}
restore();
assert.deepEqual(spots, old); assert.deepEqual(MAILBOX_PARTS, outline);
console.log(EDITION.id, checks, "aims and exits");
