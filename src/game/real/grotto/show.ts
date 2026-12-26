// The caves below the town as cinematic.ts asks for them. Slate Cove's caves (src/game/cave) are drawn as the game has them: this stands for the other town's grotto and never comes on.
import type * as THREE from "three";
export interface CaveSource { group: THREE.Group; heart: boolean }
export class Show {
  readonly inside = false; readonly cam = null as unknown as THREE.PerspectiveCamera;
  constructor(..._: unknown[]) {}
  async prepare(..._: unknown[]) {}
  draw(..._: unknown[]) { return false; }
  leave() {}
  dispose() {}
}
