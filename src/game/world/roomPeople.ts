// Townspeople inside the rooms, like the passers-by outside (ambient.ts): guests at Sunny Cup's tables and diners at
// Lucia's, customers in the queues and the aisles, office workers at their desks, a client in the salon chair, a
// runner on the gym's treadmill… No name tags and no conversations of their own: they sit or stand where they are and
// do the little things people do while waiting (characters/Character.ts). Two with the same `chat` talk in turns.
// Game.spawnNpcs places them; their looks come from the passers-by's (walkerLook), drawn per room. Staff among them
// with no conversation here (`says`) answer with one friendly line that points to where the talking is.
import type { Look } from "../../content/npcs";
import { EDITION } from "../../edition";
import { GYM_TREADMILLS } from "./gymMat";
import { THEME } from "./theme";

export interface RoomPerson {
  x: number; z: number;
  /** Which way they face (radians; 0 = +z, towards the room's front). */
  rot: number;
  /** Sitting: the seat's height. */
  sit?: number;
  carry?: Look["carry"];
  phone?: boolean;
  /** Hands busy with a keyboard (an office desk). */
  busy?: "type";
  /** Running on a treadmill: its belt's height. */
  run?: number;
  chat?: number;
  /** Staff with no conversation of their own: the key of their one line in the edition's STAFF_LINES
   *  (content/ambient.ts), said when they are talked to (the talk prompt, E, or a tap on them), its meaning in a
   *  bubble, in the passers-by's voice of their gender; `female` fixes that gender, so look and voice agree. */
  says?: string;
  female?: boolean;
}

const P = Math.PI;

// (on the armchairs and sofas, deeper than the characters' thighs, they sit forward of the seat's middle: the knees
// over the front edge, the shins in front of it, not through it; owner, 27 Nov 2026)
export const ROOM_PEOPLE: Record<string, RoomPerson[]> = {
  "pool-hall": [
    // (on the bar stools a little back from the bar: their knees under its top, not through its front)
    { x: -3.05, z: -2.92, rot: P, sit: 0.74, carry: "cup", chat: 1 },
    { x: -1.85, z: -2.92, rot: P, sit: 0.74, carry: "cup", chat: 1 },
  ],
  // the round tables' chairs are half a metre high, north and south of each table
  "sunny-cup": [
    { x: 3, z: 1.45, rot: P, sit: 0.5, carry: "cup", chat: 1 }, { x: 3, z: -0.45, rot: 0, sit: 0.5, carry: "cup", chat: 1 },
    EDITION.id === "es" ? { x: 0.4, z: 2.05, rot: 0, sit: 0.5, carry: "paper" }
      : { x: 5.8, z: -0.85, rot: P, sit: 0.5, carry: "paper" },
    { x: -5.6, z: 2.45, rot: P, sit: 0.5, carry: "cup" },
    { x: 1.6, z: -2.0, rot: P, phone: true },
  ],
  trattoria: [
    { x: -4, z: -2.05, rot: P, sit: 0.5, carry: "cup", chat: 1 }, { x: -4, z: -3.95, rot: 0, sit: 0.5, carry: "cup", chat: 1 },
    { x: 4, z: 1.95, rot: P, sit: 0.5, carry: "cup", chat: 2 }, { x: 4, z: 0.05, rot: 0, sit: 0.5, carry: "cup", chat: 2 },
    { x: 0, z: -2.05, rot: P, sit: 0.5, carry: "cup" },
  ],
  bank: [{ x: 1.7, z: -1.9, rot: P, phone: true }, { x: -6, z: 3.3, rot: P, busy: "type" }],
  "post-office": [{ x: -1.8, z: -1.6, rot: P, carry: "bag" }, { x: -6.3, z: -1.5, rot: -P / 2 }],
  threads: [{ x: -4, z: 0.75, rot: P, carry: "bag" }, { x: 6.9, z: -3.2, rot: P / 2 }],
  pharmacy: [{ x: 6.3, z: 4.1, rot: -P / 2, sit: 0.48 }, { x: -4.5, z: 0.6, rot: P }],
  // (where the attendant pumps the gas outside, theme.ts outdoorNpcs, the shop's cashier is a character of his own with a
  // conversation: theme.ts roomNpcs, Paco in Tienda El Faro, x05-tienda)
  "gas-station": [{ x: -6, z: -3.55, rot: P, carry: "coffee" }, { x: 2, z: 1.4, rot: P, phone: true }],
  // a client in the chair Jessie works at, one under the dryer with a magazine, one waiting on the sofa
  salon: [
    { x: -3, z: -2.75, rot: P, sit: 0.8 },
    { x: -5.1, z: -0.6, rot: P / 2, sit: 0.63, carry: "paper" },
    { x: 4.3, z: 2.95, rot: P, sit: 0.58 },
  ],
  // three at their desks (the office chairs are 0.55 m high), one at the water cooler, one on the lounge sofa
  office: [
    { x: 1, z: -3.85, rot: P, sit: 0.55, busy: "type" }, { x: 4, z: -0.35, rot: P, sit: 0.55, busy: "type" },
    { x: 7, z: -0.35, rot: P, sit: 0.55, busy: "type" },
    { x: 5.95, z: 4.6, rot: P, carry: "coffee" },
    { x: -2.1, z: 5.42, rot: P, sit: 0.58, carry: "paper" },
  ],
  hotel: [{ x: -4.4, z: 4.55, rot: P, sit: 0.58, carry: "paper" }, { x: 2.8, z: -2.6, rot: P, carry: "bag" }],
  market: THEME.market === "mercado"
    // the market hall's stalls (interiors.ts mercado): at the juice stand, among the crates, at the chili stall
    ? [{ x: 2, z: -3.2, rot: P, carry: "bag" }, { x: 5.2, z: 1.8, rot: P, carry: "bag" }, { x: -7.9, z: 0.2, rot: -P / 2 }]
    : [{ x: 2, z: -3.2, rot: P, carry: "bag" }, { x: -4, z: -0.6, rot: P, carry: "bag" }, { x: -7.9, z: 0.2, rot: -P / 2 }],
  gym: [{ x: GYM_TREADMILLS[EDITION.id === "es" ? 2 : 1], z: -4.85, rot: P, run: 0.25 }],
  // a couple at a table and one diner (the middle table is the date's), away from the kitchen
  "the-pier": [
    { x: -5, z: 1.95, rot: P, sit: 0.5, carry: "cup", chat: 1 }, { x: -5, z: 0.05, rot: 0, sit: 0.5, carry: "cup", chat: 1 },
    { x: 5, z: -2.55, rot: P, sit: 0.5, carry: "cup" },
  ],
  // travellers on the benches (their backs to the north) and one reading the departures board
  station: [
    { x: -5.6, z: 1.05, rot: 0, sit: 0.55, carry: "paper" }, { x: -4.3, z: 1.05, rot: 0, sit: 0.55 },
    { x: 3.5, z: 4.05, rot: 0, sit: 0.55 }, { x: 4, z: -2, rot: P, carry: "bag" },
  ],
  // visitors in front of the paintings
  museum: [{ x: -4.8, z: -7.3, rot: P }, { x: -0.6, z: -7.3, rot: P + 0.2 }, { x: -11.3, z: -1, rot: -P / 2 }],
  // passengers queuing at check-in and one waiting at the baggage desk, a step back and to the side: clear of where the
  // player stands at each counter to talk (Kevin's and Priya's ax/az in interiors.ts) and of the way there from the door
  airport: THEME.roomExtras.customs
    // with customs after the baggage desk (interiors.ts arrivalsMx) the passenger waiting at the desk stands on its west
    // side, out of the officer's way, and one more walks out through the "Nada que declarar" lane
    ? [{ x: 7, z: -5.7, rot: P, carry: "bag" }, { x: 7.3, z: -4.5, rot: P, carry: "bag" }, { x: -6.7, z: -6.3, rot: P - 0.5 }, { x: -2.8, z: 1.7, rot: 0, carry: "bag" }]
    : [{ x: 7, z: -5.7, rot: P, carry: "bag" }, { x: 7.3, z: -4.5, rot: P, carry: "bag" }, { x: -2.3, z: -6.7, rot: P }],
};
