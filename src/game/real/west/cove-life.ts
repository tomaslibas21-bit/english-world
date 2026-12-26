import type * as THREE from "three";
import type { Kit } from "../kit";
import type { Look } from "../materials";
import { paintCove } from "./cove-green";

// The cove has its own materials. Finish them before the first frame.
export function* coveLife(group: THREE.Group, k: Kit, mats: (name: string) => THREE.Material, look: Look) {
  yield* paintCove(mats);
}
