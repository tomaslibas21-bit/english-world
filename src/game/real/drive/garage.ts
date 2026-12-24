// Where the cars one sees while driving come from, whatever the game calls them.
import type * as THREE from "three";
import { loadGarage, MODELS, nearest } from "../cars/garage";
import type { Garage, RealCar } from "../cars/types";
import type { Tier } from "../materials";
import type { Field } from "../person";
import { plain } from "./plain";
import type { Wheels } from "./stance";

export type Car = RealCar;
export async function garageFor(tier: Tier, at: string, field: Field | undefined): Promise<Garage> {
  const g = await loadGarage(tier, at, { field }), has = (model: string) => MODELS.includes(model) || !["sedan", "convertible"].includes(nearest(model, (n) => MODELS.includes(n)));
  return { make: (model, paint, inside) => (has(model) ? g.make(model, paint, inside) : plain(tier, model, model === "bus" || model === "colectivo" ? "van" : kin(model), paint)), dispose: () => g.dispose() }; // (what it has not yet: plain.ts)
}
/** What the town's own parked cars (taxi.ts) call the game's models. */
const KIN: Record<string, string> = { police: "suv", ambulance: "van", delivery: "van", garbage: "pickup", firetruck: "van" };
export const kin = (model: string) => KIN[model] ?? model;
/** Where its wheels stand. */
export const stands = (car: Car): Wheels => car.stands ?? { front: 1.36, back: -1.36, side: 0.78, r: 0.33 };
