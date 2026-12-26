// The town and the road put the same car in different coordinate frames.
// Keep the cinematic camera relative to the car, including its field of view.
import * as THREE from "three";
import type { Stance } from "./stance";

type Shot = { offset: THREE.Vector3; turn: THREE.Quaternion; fov: number };
const shots = new WeakMap<THREE.WebGLRenderer, Shot>();
const rotation = new THREE.Quaternion(), position = new THREE.Vector3();

export function rememberChase(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, stance: Stance) {
  let shot = shots.get(r);
  if (!shot) {
    shot = { offset: new THREE.Vector3(), turn: new THREE.Quaternion(), fov: 0 };
    shots.set(r, shot);
  }
  rotation.copy(stance.turn).invert();
  shot.offset.copy(cam.position).sub(stance.at).applyQuaternion(rotation);
  shot.turn.multiplyQuaternions(rotation, cam.quaternion);
  shot.fov = cam.fov;
}

/** Start the briefing in the last town framing. Ease into RoadChase's
 * wider lens and off-axis projection as the word game starts. */
export function continueChase(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, car: THREE.Object3D, age: number) {
  const shot = shots.get(r);
  if (!shot || age >= 0.8) return;
  const k = 1 - THREE.MathUtils.smoothstep(age, 0, 0.8);
  cam.position.lerp(position.copy(shot.offset).applyQuaternion(car.quaternion).add(car.position), k);
  cam.quaternion.slerp(rotation.multiplyQuaternions(car.quaternion, shot.turn), k);
  cam.fov += (shot.fov - cam.fov) * k;
  if (cam.view?.enabled) {
    cam.view.offsetX *= 1 - k;
    cam.view.offsetY *= 1 - k;
  }
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
}
