// The land west of the town as cinematic.ts asks for it. Maple Harbor's lies in the town's own stage: nothing is fetched, nothing changes hands (the other town of this look has the cenote and the ruins here).
import type * as THREE from "three";
import type { Field } from "../person";
export class Out {
  readonly west = null; readonly high = 0; readonly failed = false;
  constructor(_host: unknown) {}
  near(_x: number, _z: number) {}
  is(_x: number, _z: number): boolean | null { return false; }
  async call(): Promise<void> {}
  light(_town: Field | undefined, _x: number) {}
  depth(_x: number, _z: number): number | null { return null; }
  bathe(..._: unknown[]) { return false; }
  film(_dt: number, _cam: unknown, _rig: unknown, _aspect: number, _free: (a: THREE.Vector3, b: THREE.Vector3) => number, _fresh: boolean) {}
  update(..._: unknown[]) {}
  bright(_x: number, _z: number): number | undefined { return undefined; }
  free(_a: THREE.Vector3, _b: THREE.Vector3) { return 1; }
  ground(_x: number, _z: number, y: number) { return y; }
  top(..._: unknown[]) { return false; }
  dispose() {}
}
