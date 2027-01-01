// The picture cards on the square, as cinematic.ts asks for them: Maple Harbor's square has a farmers' market there.
import * as THREE from "three";
export interface LoteriaView { score: boolean }
export class LoteriaTable {
  readonly group = new THREE.Group(); readonly on = false; readonly focus = 0; readonly aperture = 0;
  constructor(_r: unknown, _tier: unknown, _field: unknown, _picture: (id: string) => string) {}
  *making(): Generator<void, void> {}
  call(..._: unknown[]) {}
  seat(..._: unknown[]) {}
  leave(..._: unknown[]) {}
  film(..._: unknown[]) {}
  update(..._: unknown[]) {}
  dispose() {}
}
