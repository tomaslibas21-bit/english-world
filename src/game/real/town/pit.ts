// Where the hotel's pool is dug: what the ground and the deck round it have to know (the basin itself and its water: basin.ts).
import { HOTEL_POOL } from "../../world/pool";

const { x: X, z: Z, halfWidth: HW, halfLength: HL } = HOTEL_POOL;
/** The basin (x0, z0, x1, z1): decks and lawns leave it open. */
export const BASIN: [number, number, number, number] = [X - HW, Z - HL, X + HW, Z + HL];
/** What is around a hole in a flat piece of ground. */
export const around = (x0: number, z0: number, x1: number, z1: number, [a, b, c, d]: [number, number, number, number] = BASIN): [number, number, number, number][] => [[x0, z0, x1, b], [x0, d, x1, z1], [x0, b, a, d], [c, b, x1, d]];
