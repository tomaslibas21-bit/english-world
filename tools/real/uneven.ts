// Body, following camera and another walker on an empty straight road, against the same journey at a steady speed.
// npx tsx tools/real/uneven.ts
import * as THREE from "three";
import { Street } from "../../src/game/real/sample/check";
import { Follow } from "../../src/game/real/play";
import { One } from "../../src/game/real/folk";
import { frameSeconds } from "../../src/game/real/turns";

const free = () => 1;
for (const run of [false, true]) {
  const follow = new Follow(), street = new Street({ resolve() {}, height: () => 0, free }, follow);
  const cam = new THREE.PerspectiveCamera(), speed = run ? 7.4 : 4.4;
  street.put(0, 0, 0); follow.pitch = 0.12; // already at its resting pitch
  const step = (dt: number) => {
    street.step(dt, 0, 1, run);
    follow.update(dt, cam, street.at, 1.7, street.heading, street.speed, 16 / 9, free);
  };
  for (let i = 0; i < 300; i++) step(1 / 60);
  // One.stroll uses just the path and the current position. No shapes or WebGL needed.
  const s = { v: 1.25 }, ways = new Map([[s, { s: [0, 100], p: [[0, 0], [0, 100]] }]]);
  const other: One = Object.assign(Object.create(One.prototype), { K: { ways }, s, v: s.v, x: 0, z: 0, at: 0, rot: 0, side: 0, wait: 0 });
  const eye = cam.position.clone(), body = street.at.clone();
  const base = eye.y - Math.sin(5 * 0.9) * 0.004; // the deliberate rise and fall of the lens
  let time = 0, bodyError = 0, eyeError = 0, otherError = 0, min = Infinity, max = 0;
  for (let i = 0; i < 400; i++) {
    const dt = frameSeconds([16, 33, 16, 50][i % 4]), was = cam.position.z;
    step(dt); other.stroll(dt, [], null); time += dt;
    eye.y = base + Math.sin((5 + time) * 0.9) * 0.004; eye.z += speed * dt; body.z += speed * dt;
    eyeError = Math.max(eyeError, cam.position.distanceTo(eye));
    bodyError = Math.max(bodyError, street.at.distanceTo(body));
    otherError = Math.max(otherError, Math.abs(other.z - time * s.v));
    const v = (cam.position.z - was) / dt;
    min = Math.min(min, v); max = Math.max(max, v);
  }
  console.log({ speed, time, bodyError, eyeError, otherError, min, max });
  if (Math.max(eyeError, bodyError, otherError, speed - min, max - speed) > 1e-6) process.exitCode = 1;
}
