// Who and what is about out of doors besides the town itself, Don Rigo and the learner: the birds, the turnouts and the two streets that leave town, everybody in the street and whoever can sit in its
// cars, the small life. All of it comes from the town as it stands, nobody asks the game: so as a rule it is made behind the title page (early.ts), else when the look starts (cinematic.ts). What only
// the game knows, it tells later: `game`.
import * as THREE from "three";
import { AD_SPOTS } from "../ads/spots";
import { makeColibri, makeSeabirds } from "./air";
import { riders, type Crowd } from "./cars/crowd";
import { loadGarage, type FullGarage } from "./cars/garage";
import { buildExits } from "./drive/exits";
import { turnouts } from "./drive/lift";
import type { Feet } from "./feet";
import { Folk } from "./folk";
import type { LifeKit } from "./life/part";
import type { Tier } from "./materials";
import { HOME } from "./pair";
import type { Ground } from "./play";
import { unseen } from "./shaders/stroke";
import { warm } from "./shaders/warm";
import { harbour } from "./sea/harbour";
import { Fleet } from "./sea/shore";
import type { Stage } from "./stage";
import { SIZES, type Car } from "./taxi";
import { standing } from "./town/boards";
import { groundY } from "./town/ground";
import { contextEpoch } from "./thrift";
import { everyone } from "./town/people";
import { townGround, townMap } from "./town/solid";
import { Unwanted, bits, breath, mark } from "./turns";
import { westfolk } from "./west/people";
import { MIRADOR, POSTS } from "./west/where";

const BLOSSOMS: [number, number, number][] = [[126.02, 1.62, 4.2], [126.05, 2.25, 3.35], [126.1, 1.25, 4.75], [126.15, 2.5, 2.85], [126.35, 2.05, 5.0]];

/** What stands and drives on the town's streets, and who stands about there: everybody walks round all of it (town/solid.ts). */
export type Things = Pick<Feet, "parked" | "cars" | "people">;
export interface About {
  /** Loose posts that stop the walker. Keep the stonework in west/ends.ts separate. */
  posts: { x: number; z: number; r: number }[];
  /** the floor out of doors, and what is in the way there */ ground: Ground; things: Things; bird: ReturnType<typeof makeColibri>; /** the bay's boats */ fleet: Fleet; /** what is there from the first: birds, turnouts, streets, boats (their shaders haven't been asked for yet) */ still: THREE.Object3D[];
  /** settles when everybody is there, with their shaders, and those who can sit in a car */ folk: Promise<{ folk: Folk; riders: Crowd }>;
  /** … and the small life, too */ whole: Promise<void>;
  /** the boats, before the game says where they lie (else with the first picture) */ boats(): Promise<void>;
  /** everybody at what they are doing, a thing in their hands (else one of them a picture, when they are first seen) */ busy(): Promise<void>;
  /** the game's own cars and the learner's: nobody sees them before the street, so they are only fetched on request */ garage(): Promise<FullGarage>;
  /** what only the game knows */ game: Required<Pick<LifeKit, "cars" | "leads" | "sea">>;
  crowd(): void;
  /** (what of it is in the stage's own hands goes with the stage) */ dispose(): void;
}
/** `gone`: is it still wanted? */
export async function makeAbout(r: THREE.WebGLRenderer, tier: Tier, world: THREE.Scene, stage: Stage, gone?: () => boolean, deferFolk = false): Promise<About> {
  const ep = contextEpoch();
  let over = false; const off = () => over || ep !== contextEpoch() || !!gone?.(), pc = tier === "pc", at = `${import.meta.env.BASE_URL}real/`, s = pc ? "" : "-s", cam = new THREE.PerspectiveCamera(), go = <T,>(w: Generator<void, T>) => bits(w, off), rest = async () => { await breath(); if (off()) throw new Unwanted(); }, { group } = stage;
  const posts = [...POSTS.map(([x, z]) => ({ x, z, r: 0.17 })), ...standing(AD_SPOTS)];
  SIZES.mirador ??= { A: MIRADOR.b + 0.02, B: MIRADOR.a, roof: 1.8 }; const things: Things = {
    parked: () => [{ x: MIRADOR.x, z: MIRADOR.z, rot: 0, model: "mirador" } as Car, ...stage.cars.list.filter((_, i) => i < stage.parked && !stage.cars.away(i))],
    cars: () => (stage.traffic.light.length ? [...stage.traffic.at, ...stage.traffic.light] : stage.traffic.at),
    people: () => [{ x: HOME.x, z: HOME.z, r: 0.3 }, ...posts, ...stage.people.at.map((p) => ({ x: p.x, z: p.z, r: 0.28 }))] };
  await go(townMap()); const ground = townGround(() => [...things.parked(), ...things.cars()], things.people, () => stage.view), game: About["game"] = { cars: () => [], leads: () => [], sea: () => null }; let folk: Folk | null = null, crew: Crowd | null = null, cars: Promise<FullGarage> | null = null;
  const bird = makeColibri(tier, BLOSSOMS), still: THREE.Object3D[] = [makeSeabirds(9, new THREE.Vector3(60, 0, -66), stage.time), bird.root]; await rest(); still.push(await go(turnouts(stage)), await go(buildExits(stage.look, stage.lawn))); const fleet = new Fleet(tier, groundY); still.push(fleet.boats.group); group.add(...still);
  let goFolk = () => {};
  const gate = deferFolk ? new Promise<void>((ok) => { goFolk = ok; }) : Promise.resolve();
  const come = async () => {
    await gate; await rest();
    const spots = go(everyone(!pc, ground.resolve)).then((L) => [...L, ...westfolk(!pc)]), f = await Folk.load({ shapes: `${at}folk${s}.bin`, man: `${at}man-skin.webp`, woman: `${at}woman-skin.webp` }, tier, spots, stage.field, (x, z) => ground.height(x, z)); if (off()) { if (ep === contextEpoch()) f.dispose(); throw new Unwanted(); } folk = f; await rest(); const c = await go(riders(f, stage.field)); if (off()) { if (ep === contextEpoch()) c.dispose(); throw new Unwanted(); } crew = c;
    for (const g of [f.group, c.group]) { await warm(r, pc, g, world, cam, undefined, false, [], undefined, off); await rest(); } group.add(f.group, c.group); stage.moving.add(f.shade); stage.people.at = f.at;
    /* (and each of them, with their shade, onto the card while they are still fresh in memory: stroke.ts, `put`) */ void (async () => { for (const g of [f.group, c.group]) await unseen(r, pc, g, world, cam, true, off); await bits(stage.shades(cam), off); mark("people on the card"); })().catch(() => 0); return { folk: f, riders: c };
  }, there = come(); there.catch(() => {}); // (whoever waits for them hears of it)
  const life = async () => { await there; const m = await import("./life/life"); await rest(); await (stage.life = m.makeLife({ renderer: r, tier, stage, at, field: stage.field, folk: () => folk, ground: (x, z) => ground.height(x, z), cars: () => game.cars(), leads: () => game.leads(), sea: () => game.sea() })).ready; }, whole = life(); whole.catch(() => {});
  return { posts, ground, things, bird, fleet, still, folk: there, whole, game, crowd: () => goFolk(), boats: () => go(fleet.made(harbour())),
    async busy() { goFolk(); const f = (await there).folk; for (const o of f.people) if (o.busy && !o.life) { o.pose(null, 0); await rest(); } await warm(r, pc, f.group, world, cam, undefined, false, [], undefined, off); },
    garage: () => (cars ??= loadGarage(tier, at, { field: stage.field }).catch((e) => { cars = null; throw e; })), dispose() { over = true; goFolk(); if (ep === contextEpoch()) { crew?.dispose(); folk?.dispose(); fleet.boats.dispose(); } void cars?.then((g) => { if (ep === contextEpoch()) g.dispose(); }, () => {}); } };
}
