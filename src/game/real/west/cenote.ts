// Cenote Ka'an: its rock, the water, the deck, the ticket hut, El Salto, the ways into the grotto.
import * as THREE from "three";
import type { Kit } from "../kit";
import type { Look } from "../materials";
import type { Life, WestHost } from "./west";
/** Everything that stands still (it has a place in the light map). */
export function buildCenote(k: Kit) { void k; }
/** Water, vines, birds, signs: what moves or is drawn its own way. */
export async function cenoteLife(h: WestHost, look: Look): Promise<Life> { void h; void look; return { group: new THREE.Group() }; }
