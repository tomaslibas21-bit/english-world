// Between the look and its sound: after each picture it writes down where the learner is, how their feet stand and what goes on
// round them (ears.ts Frame).
import * as THREE from "three";
import type { TownView } from "../cinematic";
import type { Drive } from "../drive";
import type { Feet } from "../feet";
import type { Hero } from "../hero";
import { DOORS, type Inside } from "../rooms/inside";
import { PLANS } from "../rooms/room";
import type { Stage } from "../stage";
import { Sound, groundAt, rightOf, wades, type Frame } from "./index";
import { SURF as POOL_TOP } from "../town/basin";
import { AIRS } from "./rooms";
import type { Car } from "./town";

interface Look { T: TownView; stage: Stage; hero: Hero; drive: Drive; rooms: Inside; feet: Feet; phone: boolean; /** down in the grotto */ grotto(): boolean; /** a lesson that has its own sounds */ away(): boolean; /** the picture is taken under water */ under(): boolean; eye(): THREE.Camera }
export function hearing(L: Look): { after(drawn: boolean): void; dispose(): void } {
  const { T, stage, hero, drive, rooms, feet } = L, sound = new Sound(L.phone, T.woman), v = new THREE.Vector3(), others = new Map<string, Car>(); let last = 0;
  const moving = (): Car[] => { const l: Car[] = [...stage.traffic.at]; for (const o of drive.fleet?.live ?? []) { if (!o.shown || o === drive.car || (o.still && !o.traffic)) continue; let c = others.get(o.id); if (!c) others.set(o.id, (c = { x: 0, z: 0, v: 0, model: o.model })); c.x = o.stance.at.x; c.z = o.stance.at.z; c.v = Math.abs(o.going.v); l.push(c); } return l; };
  const frame = (): Frame => {
    const now = performance.now(), dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60, cam = L.eye(), [rx, rz] = rightOf(cam), cave = L.grotto(), id = !cave && rooms.inside ? rooms.room?.id ?? null : null, fly = T.flight() !== null, D = new Date(); last = now;
    if (fly) v.setFromMatrixPosition(cam.matrixWorld); else hero.root.getWorldPosition(v); const { x, y, z } = v, on = drive.on, P = id ? PLANS[id] : null, there = id ? T.people() : [], h = feet.hop;
    const bay = T.bay(), wet = !id && !cave && (bay.swim > 0 || bay.dive > 0 || (feet.pool(x, z) && y < POOL_TOP - 0.03) || wades(x, y, z, stage.time.value));
    return { dt, up: fly ? Math.max(0, y - 2) : 0, where: fly ? "air" : cave ? "cave" : id ? "room" : "town", x, z, rx, rz, down: fly || on || drive.aboard || bay.ride ? null : [hero.move.down(0), hero.move.down(1)], speed: hero.speed, air: h.air ? h.vy : null, ground: id ? AIRS[id]?.floor ?? "tile" : cave ? "paving" : groundAt(x, z, y, stage.lawn), wet, leaves: id || cave ? 0 : stage.brush.touch, under: L.under(),
      sea: stage.time.value, people: id || cave ? [] : stage.people.at, cars: id || cave ? stage.traffic.at : moving(), radio: false, clock: [D.getHours(), D.getMinutes()], drive: on && drive.car ? { v: drive.car.going.v, revs: 0, model: drive.car.model } : null,
      room: id && P ? { id, w: P.w, d: P.d, h: rooms.room?.spec.h ?? 3.4, guests: P.people.length + there.length, counter: there[0] ? { x: there[0].ch.root.position.x, z: there[0].ch.root.position.z } : null, exit: Math.hypot(x - P.exit.x, z - P.exit.z), step: DOORS.find((q) => q.id === id) ?? { x: 0, z: 0 } } : null };
  };
  return { after: (drawn) => sound.frame(drawn && !L.away() ? frame : null, stage.lawn), dispose: () => sound.dispose() };
}
