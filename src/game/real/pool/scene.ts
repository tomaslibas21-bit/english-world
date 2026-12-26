// The children's ball game in the hotel's pool, as cinematic.ts asks for it: Maple Harbor's hotel has no pool.
import type * as THREE from "three";
export interface PoolBody { root: THREE.Object3D; poolPose?: { paddle: number; reach: number; surprise: number; laugh: number } }
export class PoolScene {
  readonly on = false; readonly ready = true; readonly toy = null as unknown as THREE.Vector3;
  constructor(_: unknown) {}
  learner(..._: unknown[]) { return false; }
  leave() {}
  update(..._: unknown[]) {}
  dispose() {}
}
