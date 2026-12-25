// What the air moves: flags and pegs (air-cloth.ts), steam and smoke (air-smoke.ts), fans, lamps and signs (air-lamps.ts), bulbs on their cables (air-ropes.ts), a kite over
// the beach (air-kite.ts), the fountain in the park (air-water.ts). All of it in one wind: ../wind.ts. The washing, awnings and stall roofs move in their own material (kit.ts `sway`).
import * as THREE from "three";
import { makeCloth } from "./air-cloth";
import { makeKite } from "./air-kite";
import { makeLamps } from "./air-lamps";
import { makeRopes } from "./air-ropes";
import { makeSmoke } from "./air-smoke";
import { makeFountain } from "./air-water";
import { bits, breath } from "../turns";
import type { LifeKit, Part } from "./part";

export async function makeAirs(K: LifeKit): Promise<Part> {
  const group = new THREE.Group(), shade = new THREE.Group(), time = K.stage.time, cloth = makeCloth(K.tier); await bits(cloth.begin()); const kite = makeKite(K), all: Part[] = [cloth]; await breath(); for (const make of [() => makeSmoke(K.tier, time, K.field), () => makeLamps(K.tier, time), () => makeRopes(K.tier, time), () => makeFountain(K.tier, time)]) { all.push(make()); await breath(); } all.push(kite); group.name = "life-airs"; for (const q of all) group.add(q.group); shade.add(cloth.shade);
  return { group, shade, update(n) { for (const q of all) q.update(n); }, dispose() { for (const q of all) q.dispose(); } };
}
