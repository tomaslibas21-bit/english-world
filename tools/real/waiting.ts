// The players' hands in a stand, including the way into it and out again, at 60 pictures a second.
//   npx tsx tools/real/waiting.ts   (also VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/waiting.ts)
import assert from "node:assert/strict";
import * as THREE from "three";
import { HAND, LOW, PEL, SIDE, type Pose } from "../../src/game/real/hero-move";
import { mover } from "./gait";

for (const who of ["man", "woman"]) {
  const m = await mover(who), root = new THREE.Object3D(), tick = () => m.update(1 / 60, root, 0, 0);
  m.busy = true; // only the poses asked for here
  for (let i = 0; i < 60; i++) tick();
  for (const pose of ["back", "hip"] as Pose[]) {
    m.pose = pose;
    let bend = 0, forward = -1, step = 0;
    for (let i = 0; i < 640; i++) {
      if (i === 600) m.pose = null;
      const from = [m.P[HAND].clone(), m.P[HAND + SIDE].clone()];
      tick();
      for (const s of [0, 1]) {
        const h = HAND + s * SIDE, wrist = m.P[h];
        step = Math.max(step, from[s].distanceTo(wrist));
        if (i < 45 || i >= 600) continue;
        const hand = m.palms[s].f.clone().applyQuaternion(m.G[h]), palm = m.palms[s].n.clone().applyQuaternion(m.G[h]);
        bend = Math.max(bend, hand.angleTo(wrist.clone().sub(m.P[LOW + s * SIDE])) * 180 / Math.PI);
        if (pose === "back") forward = Math.max(forward, palm.applyQuaternion(m.G[PEL].clone().invert()).z);
      }
    }
    console.log(who, pose, "largest wrist bend", bend.toFixed(1), "degrees, largest step", (1000 * step).toFixed(1), "mm");
    assert.ok(step < 0.08 && bend < 35, who + " " + pose);
    if (pose === "back") assert.ok(forward < -0.95, who + ": both palms must face away from the back");
  }
}
