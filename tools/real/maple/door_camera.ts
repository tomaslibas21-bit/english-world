// The first frame through each Maple Harbor door, and the robot's lost learner beside Dan's partition.
// VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/maple/door_camera.ts [dans-house,station]
import * as THREE from "three";
import { Follow } from "../../../src/game/real/play";
import { SEE } from "../../../src/game/real/see";
import { ROOMS } from "../../../src/game/real/rooms";
import { PLANS, buildRoom, roomGround } from "../../../src/game/real/rooms/room";

const only = process.argv[2]?.split(","), point = new THREE.Vector3();
for (const [id, open] of Object.entries(ROOMS)) {
  if (only && !only.includes(id)) continue;
  const R = buildRoom(await open()), P = PLANS[id], S = P.spawn;
  const ground = roomGround(P, R.h, R.solids, R.tall, undefined, R.wide);
  let nearest = Infinity, visible = 0, shots = 0;
  for (const height of [1.70, 1.82]) for (const aspect of [390 / 844, 844 / 390, 16 / 9]) {
    const cam = new THREE.PerspectiveCamera(), at = new THREE.Vector3(S.x, 0, S.z), f = new Follow();
    f.inside = ground; f.reach = aspect < 0.9 ? 0.77 : 0.76;
    function frame(yaw: number, pitch: number) {
      f.yaw = yaw; f.pitch = pitch;
      f.update(1 / 60, cam, at, height, yaw, 0, aspect, ground.free);
      cam.near = Math.max(0.06, f.clip); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    }
    function inFrame(x: number, y: number, z: number) {
      point.set(x, y, z).project(cam);
      return Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) < 1;
    }
    // Game's home pitch is 0.47. Inside.draw converts the rig tilt to a pitch for Follow.
    frame(S.rot, 0.1 + (0.47 - 0.62) * 0.8);
    nearest = Math.min(nearest, cam.near);
    if (!inFrame(at.x, 1.5, at.z) || !inFrame(at.x, 0.9, at.z) || SEE.me.value.z < 1 || cam.near < 0.4) {
      console.error(id, height, aspect, "check learner or near plane", cam.position.toArray(), cam.near); process.exitCode = 1;
    }
    if (P.npcs.some(n => inFrame(n.x, n.sit ? 1.18 : 1.55, n.z))) visible++;
    shots++;
    if (id === "dans-house" && aspect < 0.9) {
      at.set(-3.17, 0, -0.43); f.snap();
      for (let i = 0; i < 90; i++) {
        frame(-Math.PI / 2, -0.3);
        if (i >= 45 && (SEE.me.value.z < 0.9 || ![0.2, 0.9, 1.5].some(y => inFrame(at.x, y, at.z)))) {
          console.error(id, height, "lost at partition", i); process.exitCode = 1; break;
        }
      }
    }
  }
  console.log(id, "nearest possible surface", nearest.toFixed(2), "m, speaker in frame", visible, "of", shots);
}
