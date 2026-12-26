// What each room sounds like: what hums in it, who talks (nobody says a word), what is used at its counter; and how long it answers.
import { STATION_PHONE } from "../../world/stationPhone";
import { EDITION } from "../../../edition";
import type { Desk } from "./desk";
import type { GroundKind } from "./bank";

type Where = "desk" | "room" | "far" | { x: number; z: number };
// The steam wand at the back of the coffee stand (rooms/airport.ts), across the hall from check-in.
const ESPRESSO = { x: 10.9, z: -12.72 };
/** a loop: its name and how loud; an event: its name, how loud, about every how many seconds, where */
interface Air { hum?: [string, number][]; /** murmur: which, and how loud for a full room */ talk?: [string, number]; often?: [string, number, number, Where][]; /** walls that swallow or throw back: 1 as usual */ hard?: number; floor?: GroundKind }
const SHOP: Air["often"] = [["till", -19, 34, "desk"], ["paper", -21, 15, "desk"], ["chair", -25, 40, "room"]], WORK: Air["often"] = [["typing", -22, 9, "desk"], ["paper", -21, 14, "desk"], ["phone", -29, 80, "far"], ["chair", -25, 45, "room"]], TABLE: Air["often"] = [["china", -19, 5, "room"], ["cutlery", -21, 4.5, "room"], ["chair", -23, 26, "room"]];
export const AIRS: Record<string, Air> = {
  library: { hum: [["fan", -29]], floor: "boards" },
  "sunny-cup": { hum: [["fan", -27]], talk: ["crowd", -17], often: [...TABLE, ["milk", -17, 24, "desk"], ["grinder", -18, 42, "desk"], ["till", -21, 48, "desk"]] },
  trattoria: { hum: [["fan", -29]], talk: ["crowd", -17], often: [...TABLE, ["china", -20, 13, "far"], ["paper", -26, 40, "desk"]] },
  "the-pier": { hum: [["fan", -29]], talk: ["crowd", -18], often: [...TABLE, ["cutlery", -22, 11, "desk"]], floor: "boards", hard: 0.8 },
  market: { hum: [["fridge", -25]], talk: ["crowd", -14], often: [["paper", -19, 7, "room"], ["till", -21, 38, "desk"], ["chair", -22, 21, "far"], ["china", -26, 19, "far"]], hard: 1.2 },
  "pool-hall": { hum: [["fan", -27]], talk: ["few", -19], often: [["balls", -17, 9, "room"], ["china", -23, 17, "desk"], ["chair", -24, 33, "room"]], floor: "tile" },
  airport: { hum: [["hall", -24]], talk: ["crowd", -19], often: [["gong", -19, 58, "far"], ["milk", -24, 28, ESPRESSO], ["typing", -24, 13, "desk"], ["paper", -25, 24, "desk"], ["chair", -25, 30, "far"]], hard: 1.15 },
  station: { hum: [["hall", -26]], talk: ["crowd", -19], often: [["gong", -20, 66, "far"], ["phone", -27, 74, STATION_PHONE], ["brake", -24, 36, "far"], ["till", -23, 40, "desk"], ["paper", -24, 20, "room"], ["chair", -24, 27, "room"]], hard: 1.15 },
  museum: { hum: [["hall", -29]], talk: ["few", -27], often: [["paper", -25, 26, "room"], ["chair", -27, 50, "far"]], hard: 1.35 },
  hotel: { hum: [["hall", -28]], talk: ["few", -23], often: [["typing", -23, 16, "desk"], ["paper", -23, 22, "desk"], ["phone", -28, 74, "desk"], ["china", -26, 25, "far"]] },
  bank: { hum: [["hall", -28]], talk: ["few", -26], often: [...WORK, ["stamp", -20, 23, "desk"], ["till", -23, 50, "desk"]], hard: 1.1 },
  "post-office": { hum: [["fan", -30]], talk: ["few", -26], often: [["stamp", -18, 11, "desk"], ["paper", -19, 9, "desk"], ["till", -22, 46, "desk"], ["chair", -25, 40, "room"]] },
  police: { hum: [["fan", -27], ["fridge", -32]], often: WORK },
  "town-hall": { hum: [["fan", -29]], often: [["clock", -27, 1, "far"], ["typing", -24, 13, "desk"], ["paper", -21, 13, "desk"], ["stamp", -20, 30, "desk"]] },
  "visitor-center": { hum: [["fan", -29]], often: [["paper", -20, 12, "desk"], ["typing", -24, 20, "desk"], ["phone", -29, 85, "desk"]], floor: "boards" },
  clinic: { hum: [["hall", -29]], often: [["typing", -23, 11, "desk"], ["paper", -21, 16, "desk"], ["phone", -30, 80, "far"], ["clock", -30, 1, "far"]], hard: 1.1 },
  pharmacy: { hum: [["fridge", -26]], often: [...SHOP!, ["typing", -25, 21, "desk"]] },
  "gas-station": { hum: [["fridge", -23]], often: SHOP }, threads: { hum: [["fan", -29]], often: [["paper", -21, 14, "desk"], ["chair", -25, 30, "room"], ["till", -21, 44, "desk"]], hard: 0.6 },
  salon: { hum: [["fan", -29]], talk: ["few", -23], often: [["snip", -20, 7, "room"], ["dryer", -20, 31, "room"], ["chair", -24, 36, "room"]] },
  "car-rental": { hum: [["fan", -29]], often: WORK }, office: { hum: [["hall", -28]], talk: ["few", -25], often: [["typing", -23, 4, "room"], ["paper", -22, 14, "room"], ["phone", -27, 48, "far"], ["chair", -24, 25, "room"], ["china", -27, 30, "far"]], hard: 0.8 },
  apartments: { hum: [["fridge", -28]], often: [["clock", -29, 1, "far"], ["china", -26, 38, "far"], ["chair", -27, 48, "far"]], hard: 0.7 }, "dans-house": { hum: [["fridge", -28]], often: [["clock", -29, 1, "far"], ["china", -26, 33, "far"], ["cutlery", -27, 45, "far"]], hard: 0.7 },
  gym: { hum: [["fan", -28]], often: [["iron", -18, 13, "room"], ["chair", -23, 24, "room"]], hard: 1.1, floor: "boards" }, sproutly: { hum: [["fan", -29], ["water", -28]], talk: ["few", -26], often: [["typing", -23, 8, "room"], ["paper", -22, 16, "room"], ["china", -26, 30, "far"]] },
};
// Maple Harbor laid floorboards in rooms that have tile in Puerto Colibrí.
const maple = EDITION.id === "en";
const boards = new Set(["sunny-cup", "trattoria", "pool-hall", "sproutly", "museum", "hotel", "office", "apartments", "dans-house", "threads", "salon", "post-office"]);
/** The large rugs and carpeted areas in room coordinates (linea, biblioteca, hotel, casa and threads). */
export function floorAt(id: string, x: number, z: number): GroundKind {
  const box = (a: number, b: number, c: number, d: number) => x >= a && z >= b && x <= c && z <= d;
  if (id === "office" && (box(-0.5, -7, 5.5, -3) || box(-0.5, -2.5, 8.5, 0.5) || box(-10.96, -7.96, -3.26, -1.86) || box(6.26, -7.96, 10.96, -3.36) || box(-4.4, 3.45, -0.8, 6.05))) return "carpet";
  if (id === "library" && (maple ? ((x - 3.21) / 2.36) ** 2 + ((z + 0.37) / 2.675) ** 2 <= 1 : box(1.3, -2.7, 5.4, 2))) return "carpet";
  if (id === "hotel" && (box(-8, 1, -3, 5) || box(5.6, 1.4, 10, 5))) return "carpet";
  if (id === "dans-house") {
    if (maple ? ((x + 5) / 1.8) ** 2 + ((z - 0.9) / 1.35) ** 2 <= 1 || box(3.46, 1.68, 6.72, 3.99) : box(-6.8, -0.45, -3.2, 2.25)) return "carpet";
    const a = x - 3.35, b = z - 0.95;
    if (!maple && Math.abs(0.99 * a - 0.14 * b) < 0.9 && Math.abs(0.14 * a + 0.99 * b) < 1.2) return "carpet";
  }
  if (!maple && id === "threads" && box(-2.46, -0.9, -0.54, 3)) return "carpet";
  return maple && boards.has(id) ? "boards" : AIRS[id]?.floor ?? "tile";
}
const R = Math.random;
export class Room {
  private next = new Map<string, number>(); private a: Air; private x: number; private z: number; private tock = 0;
  /** `w`, `d`, `h`: how big it is; `guests`: how many are in it */
  constructor(private desk: Desk, readonly id: string, private w: number, private d: number, h: number, private guests: number) {
    this.a = AIRS[id] ?? { hum: [["fan", -29]] }; const size = Math.cbrt(w * d * h), hard = this.a.hard ?? 1; this.x = w / 2; this.z = d / 2; const names = new Set([...(this.a.hum ?? []).map((q) => q[0]), ...(this.a.talk ? [this.a.talk[0]] : []), ...(this.a.often ?? []).map((q) => q[0])]); if (id === "pool-hall") names.add("radio"); this.names = [...names];
    desk.store.first(...(this.a.hum ?? []).map((q) => q[0]));
    desk.store.want(...this.names);
    desk.room((0.12 + 0.058 * size) * hard, Math.min(0.5, 0.20 + 0.013 * size) * Math.min(1.2, hard), 0.3);
  }
  readonly names: string[];
  /** `counter`: where whoever serves stands; `exit`: how close the learner is to the door (m); `radio`: the game's own music plays */
  update(t: number, counter: { x: number; z: number } | null, exit: number, radio: boolean) {
    const D = this.desk, A = this.a, full = Math.min(1, this.guests / 6); for (const [n, l] of A.hum ?? []) D.loop(`hum ${n}`, n, l + 4, { way: "room" }, 0.8);
    if (A.talk) D.pair("talk", A.talk[0], this.guests > 1 ? A.talk[1] + 8 * Math.log10(Math.max(0.2, full)) : null, { way: "room" }, 1); if (this.id === "pool-hall") D.loop("wireless", "radio", radio ? null : -18, { way: "room", at: { x: this.x * 0.5, z: -this.z * 0.75 }, near: 3, far: 40 });
    for (const [i, [n, l, every, where]] of (A.often ?? []).entries()) {
      const k = `${n}${i}`, at = this.next.get(k); if (n === "clock") { if (t - this.tock > 1) { this.tock = Math.max(this.tock + 1, t - 0.5); D.shot("clock", l + 2, { way: "room", take: Math.round(this.tock) % 2, at: { x: -this.x, z: 0 }, near: 2.5, far: 60, rank: 0.1 }); } continue; }
      if (at === undefined) { this.next.set(k, t + (where === STATION_PHONE ? 30 : every) * (0.15 + R() * 0.9)); continue; }
      if (t < at) continue;
      const wait = every * (0.4 - Math.log(1 - R() * 0.93) * 0.62);
      this.next.set(k, t + (where === STATION_PHONE ? 62 + wait * 0.45 : wait));
      const p = typeof where === "object" ? where : where === "desk" && counter ? { x: counter.x + (R() - 0.5) * 1.6, z: counter.z } : where === "far" ? { x: (R() < 0.5 ? -1 : 1) * this.x * (0.6 + R() * 0.4), z: -this.z * (0.5 + R() * 0.5) } : { x: (R() * 2 - 1) * this.x * 0.8, z: (R() * 2 - 1) * this.z * 0.7 }; D.shot(n, l + 2.5 - R() * 3, { way: "room", at: p, near: 2.8, far: 60, dull: where === "far" ? 3500 : undefined, rank: 0.4 });
    }
    D.door(exit < 2.4 ? 0.18 + 0.22 * (1 - exit / 2.4) : 0.12);
  }
  leave() { this.desk.hush("room"); }
}
