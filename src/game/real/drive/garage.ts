// Where the cars one sees while driving come from (cars/garage.ts), and how the wheels find the ground.
import type { RealCar } from "../cars/types";
import type { Wheels } from "./stance";

export type Car = RealCar;
/** Where its wheels stand. */
export const stands = (car: Car): Wheels => car.stands ?? { front: 1.36, back: -1.36, side: 0.78, r: 0.33 };
