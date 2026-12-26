// Everything that grows in the town, put up on the page: the twigs' sheet and the barks are drawn, the shapes (made beside the page by now, as a rule: town/worker.ts)
// get their places (plants.ts) and are photographed for far off.
import type * as THREE from "three";
import { outWest } from "../drive/exits";
import type { Tier } from "../materials";
import { planned } from "../far/plan";
import { planted, type Planted } from "../plants";
import { paintSurfaces, type SurfaceTextures } from "../surfaces";
import type { Lawn } from "./grass";
import { Plants } from "./herd";
import { SMALLER, sprigs } from "./leaves";
import type { Light } from "./look";
import type { Green } from "./shapes";

export interface Garden extends Planted { plants: Plants }
export const barks = (renderer: THREE.WebGLRenderer, tier: Tier, later?: Promise<unknown>[]) => paintSurfaces(renderer, tier === "pc" ? 1024 : 512, ["barkSmooth", "barkRidged", "barkPalm"], later);
/** (bit by bit: turns.ts) `bark`: its pictures, painted already */
export function* buildPlants(renderer: THREE.WebGLRenderer, tier: Tier, light: Omit<Light, "tier">, lawn: Lawn, made?: Green, bark = barks(renderer, tier)): Generator<void, Garden> {
  const pc = tier === "pc", sheet = sprigs(renderer, pc ? 512 : 256, pc ? {} : SMALLER, made?.twigs); yield; const plants = new Plants({ tier, ...light, town: true }, sheet, { smooth: bark.barkSmooth, ridged: bark.barkRidged, palm: bark.barkPalm }, made?.kinds); yield;
  plants.lawn = lawn; yield* planned();
  const all = yield* planted(tier, { on: lawn.on, out: outWest }); yield; for (const [name, o] of all.kinds) { plants.kind(name, o); yield; } yield* plants.photograph(renderer, pc ? 192 : 160, pc ? 8 : 6, all.far); return { plants, ...all };
}
