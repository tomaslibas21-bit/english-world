// Two places at Dan's where the robot lost the learner for 45 pictures on an upright phone.
// npx esbuild tools/real/check_door_frame.ts --bundle --platform=node --format=esm --define:import.meta.env.DEV=false --outfile=/tmp/frame.mjs && node /tmp/frame.mjs
import assert from "node:assert/strict";
import * as THREE from "three";
import { Follow } from "../../src/game/real/play";
import { ROOMS } from "../../src/game/real/rooms/index";
import { PLANS, buildRoom, roomGround } from "../../src/game/real/rooms/room";

const id = "dans-house", R = buildRoom(await ROOMS[id]()), G = roomGround(PLANS[id], R.h, R.solids, R.tall, undefined, R.wide);
for (const [x, z, yaw, height, step] of [[0.29, 5.44, 3.61133, 1.82, 0.2], [7.43, 2.45, 4.62654, 1.7, 0]]) {
  const at = new THREE.Vector3(x, 0, z), v = at.clone(), cam = new THREE.PerspectiveCamera(), f = new Follow();
  f.yaw = yaw; f.pitch = -0.26; f.reach = 0.77; f.inside = G;
  let missed = 0, longest = 0;
  for (let i = 0; i < 120; i++) {
    if (i) f.step = step;
    f.update(1 / 60, cam, at, height, yaw, 0, 390 / 844, G.free);
    cam.near = Math.max(0.06, f.clip); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const seen = [0.2, 0.9, 1.5].some((y) => { v.set(x, y, z).project(cam); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && Math.abs(v.z) < 1; });
    missed = seen ? 0 : missed + 1; longest = Math.max(longest, missed);
  }
  console.log(x, z, "longest absence", longest); assert.ok(longest < 45);
}
