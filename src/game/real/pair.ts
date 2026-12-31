// The two who are always there: Don Rigo at his stand, and the learner. Each comes with all that changes his programs already on him (the light in a car, water in the clothes): put on later, every
// one of them would be made a second time, in the middle of a walk. As a rule they are made behind the title page (early.ts), else when the look starts (cinematic.ts).
import * as THREE from "three";
import { inCabin } from "./drive/cabin";
import { heroFiles, makeHero, type Hero, type Who } from "./hero";
import { SUN_COLOR } from "./light";
import type { Tier } from "./materials";
import { makeRigo, type Rigo } from "./rigo";
import { Wet } from "./sea/wet";
import type { Stage } from "./stage";
import { lean, slimMorphs } from "./thrift";

/** where Don Rigo stands */
export const HOME = new THREE.Vector3(124.5, 0.142, -1.4);
const at = `${import.meta.env.BASE_URL}real/`;
export async function rigoFor(r: THREE.WebGLRenderer, tier: Tier): Promise<Rigo> {
  const s = tier === "pc" ? "" : "-s", rigo = await makeRigo(r, tier, { shape: `${at}rigo.bin`, skin: `${at}skin${s}.webp`, relief: `${at}skin-h${s}.webp` });
  rigo.own.open(r); rigo.root.position.copy(HOME); rigo.root.rotation.y = -Math.PI / 2; rigo.root.updateMatrixWorld(true); inCabin(rigo.root); slimMorphs(rigo.root); lean(rigo.root); return rigo;
}
export interface Learner { who: Who; hero: Hero; wet: Wet }
export async function learnerFor(r: THREE.WebGLRenderer, tier: Tier, who: Who, field: Stage["field"]): Promise<Learner> {
  const hero = await makeHero(r, tier, who, heroFiles(at, who), field), wet = new Wet(hero.root, [], new THREE.Vector3(...SUN_COLOR)); hero.own.open(r); slimMorphs(hero.root); lean(hero.root); return { who, hero, wet };
}
