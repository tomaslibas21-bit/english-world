// What the learner hears in the realistic look, moment by moment: a frame tells where they are and what goes on (index.ts gathers
// it from the game), and from it the desk gets its steps, its town or its room. Nothing here knows the game, so that a test or a
// film can play a walk again from what was written down (tools/real/sound.mjs).
import type { GroundKind, Shoe } from "./bank";
import { Desk } from "./desk";
import { Room } from "./rooms";
import { Feet, Others, byHotel } from "./steps";
import type { Store } from "./store";
import { Town, type Car, type Now } from "./town";

export interface Frame {
  dt: number; where: "town" | "room" | "cave" | "air"; x: number; z: number; /** the way to the right of the picture */ rx: number; rz: number; /** how high over the town they fly (m) */ up?: number; /** the feet that stand (absent: nobody walks) */ down: [boolean, boolean] | null; speed: number; air: number | null; ground: GroundKind; wet: boolean; leaves: number; /** under the water */ under: boolean;
  sea: number; people: { x: number; z: number }[]; cars: Car[]; radio: boolean; clock: [number, number]; drive: Now["drive"]; room: { id: string; w: number; d: number; h: number; guests: number; counter: { x: number; z: number } | null; exit: number; /** its door in the street */ step: { x: number; z: number } } | null;
}
export class Ears {
  readonly desk: Desk; readonly feet: Feet; private others: Others; private town: Town; private room: Room | null = null; private in = false; private still = true; private volume = -1; private open = -1; private seen = new Set<string>();
  constructor(readonly ctx: BaseAudioContext, out: AudioNode, readonly store: Store, phone: boolean, shoe: Shoe) { this.desk = new Desk(ctx, out, store, phone ? 24 : 40); this.feet = new Feet(this.desk, shoe); this.others = new Others(this.desk, shoe); this.town = new Town(this.desk, phone); }
  /** the ground they come to is made ready before the first step on it */
  private ready(g: GroundKind) { if (!this.seen.has(g)) { this.seen.add(g); this.feet.want(g); } }
  /** nothing to be heard now (a talk, a page over the picture, another look): `null`. */
  hear(F: Frame | null, volume = 1) {
    const D = this.desk; if (!F) { if (!this.still) { this.still = true; this.feet.rest(); D.hush(); this.town.rest(); } return; }
    if (this.still) { this.still = false; this.volume = -1; } if (F.up) volume *= 1 / (1 + F.up / 18);
    const t = this.ctx.currentTime, room = F.where === "room" ? F.room : null; Object.assign(D.ear, { x: F.x, z: F.z, rx: F.rx, rz: F.rz }); if (room) Object.assign(D.step, room.step); else Object.assign(D.step, D.ear);
    const first = !this.seen.size;
    this.ready(F.ground);
    // Ask before the first crossing, including the ground of someone walking past us.
    if (F.where === "town") {
      if (F.z < -44) { this.ready("brick"); this.ready("sand"); }
      if (byHotel(F.x, F.z)) {
        this.ready("paving"); this.ready("asphalt"); this.ready("grass");
        if (F.z < -32) { this.ready("shingle"); this.ready("slate"); this.ready("deck"); }
      }
      if (F.x > 65 && F.z < -60) { this.ready("deck"); this.ready("gravel"); this.ready("grass"); }
    }
    if (first) this.town.want();
    if (room?.id !== this.room?.id) { const was = this.room; if (was) { was.leave(); this.store.drop(...was.names.filter((n) => !TOWN.has(n))); } this.room = room ? new Room(D, room.id, room.w, room.d, room.h, room.guests) : null; if (was && !room) D.room(0, 0, 1); }
    const cave = F.where === "cave"; if (cave !== this.in) { this.in = cave; if (cave) { D.hush(); this.town.rest(); } D.room(cave ? 2.6 : 0, 0.5, cave ? 0 : 1); }
    if (F.down) {
      this.feet.update(F.dt, { down: (s) => F.down![s] }, F, F.where === "town");
      if (!cave) this.others.update(F.dt, F.people, (x, z) => {
        const g = room ? F.ground : this.under(x, z);
        this.ready(g);
        return g;
      });
    }
    if (!cave) volume *= this.town.update({ t, dt: F.dt, sea: F.sea, people: room ? [] : F.people, cars: F.cars, radio: F.radio, indoors: !!room, clock: F.clock, drive: F.drive });
    this.town.hands();
    if (Math.abs(volume - this.volume) > 0.01) { D.volume(volume, this.volume < 0 ? 0.9 : 0.3); this.volume = volume; }
    if (this.room && room) this.room.update(t, room.counter, room.exit, F.radio); else if (!cave) { const open = F.under ? 0.22 : 1; if (open !== this.open) { this.open = open; D.door(open, 0.12); } }
  }
  /** what others walk on, in the street */ under: (x: number, z: number) => GroundKind = () => "paving";
  dispose() { this.town.rest(); this.desk.dispose(); }
}
/** Sounds of rooms that the town has as well: they stay. */
const TOWN = new Set(["crowd", "few", "china", "cutlery", "water", "brake", "radio"]);
