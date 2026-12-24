// The Maya ruins on the rocky point by the sea: the castillo with its stairs and temple, the walled lawn, what stands there.
import * as THREE from "three";
import type { Kit } from "../kit";
import type { Look } from "../materials";
import type { Life, WestHost } from "./west";
/** Everything that stands still (it has a place in the light map). */
export function buildRuins(k: Kit) { void k; }
/** Iguanas, signs, birds: what moves or is drawn its own way. */
export async function ruinsLife(h: WestHost, look: Look): Promise<Life> { void h; void look; return { group: new THREE.Group() }; }
