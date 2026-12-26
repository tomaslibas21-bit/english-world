import { THROUGH_LANES, trafficHaze, trafficPose, type ThroughLane } from "./world/trafficRoad";
// Ambient life in Maple Harbor: townspeople strolling between places, people at the café tables and on benches,
// pairs chatting in the square and on the promenade, and a few cars on the east–west streets. Decorative only: they
// give way to the player (cars stop, people wait) and never start conversations.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createCharacter, addFarVersion, type GameCharacter } from "./characters";
import { STYLED, IS_TOON, vertexColorMaterial, makeOutline, outlineColorFor } from "./style";
import { carGeometry as styledCarGeometry } from "./world/styled";
import { carGeometry, mergeCarParts, mxTaxiParts, colectivoParts, busParts, VEHICLE_LENGTH } from "./world/car";
import { THEME, type Vehicle } from "./world/theme";
import { Ledges, type Piece } from "./ledges";
import { Colliders as GroundPlan } from "./world/util";
import type { NavGrid } from "./nav";
import type { HairStyle, Look } from "../content/npcs";
import { rand, type Colliders } from "./world/util";
import { TRAFFIC_PLACEMENTS, TRAFFIC_LANES, CHAT_SPOTS, ROADS } from "./world/layout";
import { carLedges, carModelEntry, type CarModelName, type CarPaint } from "./world/carModels";
import type { Seat } from "./world/town";
import { Dog } from "./dog";
import { aheadOnArc, pushOutOfBox, startles } from "./rides/drive";

const crossStreets = ROADS.filter((road) => road.x1 === road.x2);
type DrivenCar = { x: number; z: number; heading: number };
export const TRAFFIC_RIDE_CLEARANCE = 0.15;

/** A townsperson: one who strolls between places ("walk"), sits at a café table or on a bench ("sit"), or stands
 *  chatting with someone ("stand"). */
export interface Walker {
  id: number;
  ch: GameCharacter; female: boolean; kind: "walk" | "sit" | "stand";
  path: [number, number][] | null; wait: number; speed: number;
  heading: number; greetT: number; lastTarget: number;
  greeted?: boolean;
  chat?: Chatter;
  dog?: Dog;
  /** Behind a stall (theme.ts `vendors`): a vendor's lines when clicked (content/ambient.ts VENDOR_LINES). */
  vendor?: boolean;
  /** Holding their pose far from the player (theme.ts `stillBeyond`): their parts' matrices frozen; `posed` once they
   *  have taken it (sitting down, facing the other one). */
  still?: boolean; posed?: boolean;
  /** Their look (for their far version, theme.ts `farPeople`), and whether that is drawn now. */
  look?: Look; far?: boolean;
  /** Startled by a car going by close and fast (rides/Rides.ts): how long until they can be startled again (s), how
   *  far through their jump aside they are (0–1), and which way it takes them. */
  scare?: number;
  hop?: number;
  dodge?: [number, number];
  /** After calling after a car: how long until they would again (s). */
  quiet?: number;
  /** How long a car one can drive has stood in their way (s). */
  boxT?: number;
  /** Which of the passers-by's calling voices is theirs (content/voices.ts shoutVoice): the same one every time. */
  tone?: number;
}

/** Two people talking in turns: one talks for a couple of seconds while the other listens (eyes on them, a nod
 *  halfway), then the other; now and then a pause, when both may look round or sip their coffee. Outdoors (the café
 *  tables, the pairs in the square) and in the rooms (roomPeople.ts). */
export class Chatter {
  private who: 0 | 1;
  private t: number;
  private talk = 0;
  private nod = 0;
  /** Each one's head (they look at each other while one talks), and what each watched before (the learner). */
  private heads = [new THREE.Vector3(), new THREE.Vector3()];
  private watched: (THREE.Vector3 | null | undefined)[] | null = null;
  constructor(private a: GameCharacter, private b: GameCharacter, private r: () => number) {
    this.who = r() < 0.5 ? 0 : 1;
    this.t = r() * 3;
  }
  /** Their eyes on each other (while one talks), or free again (a pause: they may glance at the learner). */
  private face(on: boolean) {
    this.watched ??= [this.a.watch, this.b.watch];
    for (let i = 0; i < 2; i++) {
      const c = i ? this.b : this.a;
      const o = i ? this.a : this.b, p = o.root.position;
      if (on) this.heads[i].set(p.x, p.y + (o.anim === "sit" ? 1.25 : 1.5), p.z);
      c.watch = on ? this.heads[i] : this.watched![i] ?? null;
      c.steady = on;
    }
  }
  /** A pause of `s` seconds (one of them is greeted by the player). */
  hold(s: number) { this.t = s; this.talk = 0; this.a.attentive = this.b.attentive = false; this.face(false); }
  update(dt: number) {
    const speaker = this.who ? this.b : this.a, listener = this.who ? this.a : this.b;
    if (this.talk > 0) {
      this.talk -= dt;
      this.nod -= dt;
      if (this.nod <= 0 && this.nod > -dt) listener.react?.("nod");
      if (this.talk <= 0) { this.who = this.who ? 0 : 1; this.t = 0.3 + this.r() * 0.9; }
      return;
    }
    this.a.attentive = this.b.attentive = false;
    this.t -= dt;
    if (this.t > 0) return;
    if (this.r() < 0.22) { this.t = 1.5 + this.r() * 3; this.face(false); return; }
    this.talk = 1.6 + this.r() * 2.6;
    this.nod = this.talk * (0.3 + this.r() * 0.4);
    speaker.talk(this.talk);
    speaker.attentive = listener.attentive = true;
    this.face(true);
  }
}
export interface TrafficCar {
  index: number;
  mesh: THREE.Mesh; kind: Vehicle; lane: number; dir: 1 | -1; x: number; from: number; to: number;
  speed: number; max: number; hidden: number; route: ThroughLane;
  model?: CarModelName; color: string; paint: CarPaint; half: { x: number; z: number };
  /** How much earlier a longer vehicle starts braking for people. */
  front: number;
  /** Present on its route. */
  whole?: boolean;
  /** The player climbed on while it was moving. */
  rider?: boolean;
  /** Waiting for the player to get off or step away (s still to wait once they have), and how long they have stood
   *  beside it without getting on (s). */
  held?: number;
  crashStop?: number;
  batchBody?: THREE.Mesh;
  damagedBody?: THREE.Mesh;
  byT?: number;
  brakingForPlayer?: boolean;
  /** The pieces read from its mesh at `at`, shifted to the car's current position in `now`. */
  decks?: { at: number; pieces: Piece[]; x: number; now: Piece[] };
}
type Car = TrafficCar;

/** A vehicle of the edition's traffic (theme.ts) other than a car, as one vertex-coloured geometry. */
function vehicleGeometry(kind: Exclude<Vehicle, "car">, color: string) {
  if (kind === "taxi") return mergeCarParts(mxTaxiParts(THEME.taxi?.body ?? "#f4f6f8", THEME.taxi?.trim ?? "#1f8a4c"));
  if (kind === "colectivo") return mergeCarParts(colectivoParts("#f4f6f8", color));
  return mergeCarParts(busParts("#f4f6f8", "#1f8fa3", 7));
}

const SKINS = ["#f2d3bd", "#f6dcc8", "#d9a47e", "#c68e63", "#a0694a", "#6e4630", "#4f3223"];
const HAIRS = ["#1f1a17", "#5a3a25", "#7b4a2a", "#d9b36a", "#a8472a", "#b8b3ac", "#e8e4dc"];
// (none of the player's tops, ui/Title.tsx LOOKS: no passer-by is dressed like the player)
const TOPS = ["#c9184a", "#606c38", "#e9c46a", "#5e548e", "#b56576", "#ddb892", "#6a994e", "#bc4749", "#3d5a80", "#a44a3f", "#f2cc8f", "#81b29a"];
const BOTTOMS = ["#264653", "#3d405b", "#2b2d42", "#5c4b3a", "#4a5a7a", "#6b705c", "#22223b"];
// (a woman's hair is always long: loose, wavy, long curls or a thick braid; Character.ts LONG_HAIR)
const F_HAIR: HairStyle[] = ["long", "braid", "wavy", "curls", "long", "wavy"];
/** A braid's ribbon. */
const TIES = ["#e4007c", "#f2b632", "#2aa7a0", "#f4f1ea", "#d94b3d"];
const M_HAIR: HairStyle[] = ["short", "buzz", "side", "bald", "curly", "wavy"];
const LANES = THROUGH_LANES;
const _hand = new THREE.Vector3(), _steer = new THREE.Vector3(), _side = { x: 0, z: 0 };

const NOOP = () => {};

/** Someone far from the player keeping their pose (theme.ts `stillBeyond`), or moving again: their matrices and their
 *  skeleton worked out once more, then left alone (three.js would otherwise redo every bone's matrix, the skin's inverse
 *  and its bone texture each frame for a pose that does not change). */
function holdPose(root: THREE.Object3D, hold: boolean) {
  if (hold) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      o.matrixAutoUpdate = false;
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) { const s = (o as THREE.SkinnedMesh).skeleton; s.update(); s.update = NOOP; }
    });
    root.updateMatrixWorld = NOOP;
  } else {
    Reflect.deleteProperty(root, "updateMatrixWorld");
    root.traverse((o) => {
      o.matrixAutoUpdate = true;
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) Reflect.deleteProperty((o as THREE.SkinnedMesh).skeleton, "update");
    });
  }
}

/** This edition's own draws for its passers-by's straw hats, shorts and sandals (theme.ts `walkers`), so that `r`'s stay
 *  as they are; started again with each town's townspeople (Ambient). */
let rWear = rand(9090);
/** And for its beach people's clothes (theme.ts `beachwear`). */
let rBeach = rand(5151);

/** A townsperson dressed for the beach (theme.ts `beachwear`; Character.ts's beachwear, which Maple Harbor never
 *  wears): `look` keeps its skin, hair, glasses, height and build, and what it carries. Men: swim trunks with a
 *  T-shirt or a tank, or shorts and a short-sleeved shirt; a bucket hat or a straw one now and then. Women: a one-piece
 *  swimsuit under a sarong or under an open shirt, a sundress, or shorts and a tank; a sun hat often. Sandals. */
export function beachLook(look: Look, female: boolean, r: () => number = rBeach): Look {
  const B = THEME.beachwear;
  if (!B) return look;
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const acc: NonNullable<Look["acc"]> = (look.acc ?? []).filter((a) => a === "glasses" || a === "sunglasses" || a === "earrings" || a === "beard");
  const x = r(), hat = r();
  if (r() < 0.3 && !acc.includes("glasses") && !acc.includes("sunglasses")) acc.push("sunglasses");
  const out: Look = {
    skin: look.skin, hair: look.hair, height: look.height, build: look.build, female, carry: look.carry, phone: look.phone,
    top: pick(B.tops), bottom: pick(B.swim), shoes: pick(B.sandals), flipflops: true, acc,
  };
  if (female) {
    const suit = pick(B.swim);
    if (x < 0.36) {
      // a swimsuit under a sarong
      Object.assign(out, { swim: "suit", top: suit, bottom: pick(B.wraps), skirt: true });
      acc.push("sarong");
    } else if (x < 0.62) {
      // a swimsuit under an open shirt, a sarong too as often as not
      Object.assign(out, { swim: "suit", top: suit, bottom: suit, accColor: pick(B.covers) });
      acc.push("coverup");
      if (r() < 0.5) { out.skirt = true; out.bottom = pick(B.wraps); acc.push("sarong"); }
    } else if (x < 0.86) {
      // a sundress
      const c = pick(B.wraps);
      Object.assign(out, { top: c, bottom: c, skirt: true, sleeves: "none" });
    } else Object.assign(out, { shorts: true, sleeves: "none", bottom: pick(B.shorts) });
    if (hat < 0.42) { acc.push("sunhat"); out.accColor ??= pick(B.swim); } else if (hat < 0.55) acc.push("strawhat");
  } else {
    if (x < 0.5) Object.assign(out, { swim: "trunks", sleeves: "short" });
    else if (x < 0.78) Object.assign(out, { swim: "trunks", sleeves: "none" });
    else Object.assign(out, { shorts: true, sleeves: "short", bottom: pick(B.shorts) });
    if (hat < 0.2) { acc.push("bucket"); out.accColor = pick(B.covers); } else if (hat < 0.4) acc.push("strawhat");
  }
  return out;
}

/** A passer-by's look, drawn from `r` (the town's random stream; the dev lineup passes its own); in this edition's
 *  colors (theme.ts `walkers`; Maple Harbor's below). */
export function walkerLook(female: boolean, r: () => number): Look {
  const W = THEME.walkers;
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const acc: Look["acc"] = [];
  if (r() < 0.2) acc.push("glasses");
  if (r() < 0.12) acc.push(female ? "earrings" : "cap");
  if (!female && r() < 0.15) acc.push("beard");
  if (r() < 0.08) acc.push("sunglasses");
  const look: Look = braided({
    skin: pick(W?.skins ?? SKINS), hair: { style: pick(female ? F_HAIR : M_HAIR), color: pick(W?.hairs ?? HAIRS) },
    top: pick(W?.tops ?? TOPS), bottom: pick(W?.bottoms ?? BOTTOMS), skirt: female && r() < 0.3, acc,
    height: 0.92 + r() * 0.14, build: 0.92 + r() * 0.2, female,
  });
  if (!W) return look;
  // a straw hat now and then (a cap becomes one), shorts and sandals in the heat
  const hat = rWear(), shorts = rWear(), sandals = rWear();
  const cap = acc.indexOf("cap");
  if (cap >= 0) acc[cap] = "strawhat"; else if (hat < W.straw) acc.push("strawhat");
  return { ...look, shorts: !look.skirt && shorts < W.shorts, flipflops: sandals < W.sandals };
}
/** A braid's shoulder and ribbon, drawn from the clothes' colours (not from the random stream: the looks stay as
 *  they were). */
function braided(look: Look): Look {
  if (look.hair.style !== "braid") return look;
  const n = parseInt(look.top.slice(1), 16) + parseInt(look.bottom.slice(1), 16);
  return { ...look, hair: { ...look.hair, side: n % 2 ? 1 : -1, tie: TIES[n % TIES.length] } };
}

/** What a passer-by has with them (their own random stream, so the looks above stay as they were): a shopping bag or
 *  a coffee to go now and then, a phone in the pocket for every other one. */
export function walkerThings(look: Look, r: () => number): Look {
  const x = r();
  return { ...look, carry: x < 0.28 ? "bag" : x < 0.45 ? "coffee" : undefined, phone: r() < 0.55 };
}

export class Ambient {
  group = new THREE.Group();
  /** Where the learner's head is: the townspeople glance at it when it comes near (characters: `watch`). */
  private learner = new THREE.Vector3(0, -99, 0);
  private walkers: Walker[] = [];
  private chats: Chatter[] = [];
  private greeting?: { walker: Walker; left: number; speak: () => void };
  private cars: Car[] = [];
  get traffic(): readonly Car[] { return this.cars; }
  onHonk?: (car: TrafficCar) => void;
  /** Cinematic traffic uses the curved approach to the town gates. */
  private streetPose?: (car: TrafficCar, x: number) => ReturnType<typeof trafficPose>;
  setStreetPose(pose?: Ambient["streetPose"]) {
    this.streetPose = pose;
    // Traffic may already be on the bend when the cinematic town opens.
    for (const car of this.cars) this.poseCar(car);
  }
  bendGap?: (car: TrafficCar, x: number, z: number) => number | undefined;
  onBump?: (walker: Walker, look: THREE.Vector3) => void;
  private bumpContact = new Set<Walker>();
  private r = rand(4242);
  /** Things in the passers-by's hands, and the people sitting and standing: streams of their own. */
  private rThings = rand(5150);
  private rPeople = rand(6060);
  private pathBudget = 0;
  private pathCooldown = 0;
  /** Where the town's NPCs stand (Game sets it): passers-by step round them. */
  obstacles: [number, number][] = [];
  /** The cars one can drive (src/game/rides), as they stand or roll now: the passers-by step out of their way, the
   *  traffic stops behind them. `riding`: the player is in one (their place is the car's own). */
  rideBoxes: { x: number; z: number; heading: number; hl: number; hw: number; modeCar?: boolean }[] = [];
  waterReservations?: readonly Ambient["rideBoxes"][number][];
  private waterDogStep?: (x: number, z: number) => boolean;

  get carWaterDogStepClear() {
    return this.waterReservations?.length ? this.waterDogStep ??= (x, z) => !this.waterReserved(x, z, 0.4) : undefined;
  }

  waterReserved(x: number, z: number, radius = 0.46) {
    const boxes = this.waterReservations;
    if (boxes) for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      _side.x = x; _side.z = z;
      if (pushOutOfBox(_side, radius, b.x, b.z, b.heading, b.hl, b.hw)) return true;
    }
    return false;
  }

  carWaterPeopleClear(clear: (x: number, z: number, radius: number) => boolean, reserve: boolean) {
    for (const w of this.walkers) {
      const p = w.ch.root.position, dog = w.dog?.root.position, radius = dog && reserve ? 1.15 : 0.45;
      if (!clear(p.x, p.z, radius) || dog && !clear(dog.x, dog.z, 0.4)) return false;
      if (reserve && w.path?.length) {
        const [x, z] = w.path[w.path.length - 1];
        if (!clear(x, z, radius)) return false;
      }
    }
    return true;
  }

  carWaterTrafficClear(clear: (x: number, z: number, half: number, wide: number) => boolean) {
    for (const car of this.cars) {
      if (car.hidden <= 0 && car.mesh.scale.x >= 0.5 && !clear(car.x, car.lane, car.half.x, car.half.z)) return false;
    }
    return true;
  }

  riding = false;
  private colliders?: Colliders;

  /** `later`: whoever makes them goes through `come` itself, a bit at a time, and calls `settle` when the town takes them (townSlot.ts). */
  constructor(private nav: NavGrid, private places: [number, number][], quality: "high" | "low", seats: Seat[] = [], colliders?: Colliders, finalTraffic = false, later = false) {
    this.colliders = colliders;
    rWear = rand(9090);
    rBeach = rand(5151);
    if (later) return;
    for (const w = this.come(quality, seats, finalTraffic); !w.next().done;);
    this.settle();
  }
  /** Where somebody stands: nobody walks through them. */
  private stands: [number, number, number][] = [];
  settle() { for (const [x, z, r] of this.stands.splice(0)) this.colliders?.addCircle(x, z, r); }
  /** Everybody, one after the other. */
  *come(quality: "high" | "low", seats: Seat[], finalTraffic: boolean): Generator<void, void> {
    const high = quality === "high";
    // each person is a single draw call (characters/Character.ts), so the town can hold a crowd
    const nw = high ? 12 : 6, nc = high ? 8 : 4;
    for (let i = 0; i < nw; i++) { this.addWalker(i); yield; }
    // two of them (one in „Paprasta“) walk a dog, on the lead in the hand without a bag
    this.walkers.filter((w) => w.ch.root.userData.carry !== "bag").slice(0, high ? 2 : 1).forEach((w, i) => {
      const dog = new Dog(i * 2 + 1, 0.9 + (i % 2) * 0.25);
      dog.root.position.copy(w.ch.root.position).add(new THREE.Vector3(0.6, 0, 0.3));
      this.group.add(dog.root, dog.lead);
      w.dog = dog;
    });
    yield;
    yield* this.seatPeople(seats, high);
    yield;
    // Keep the beach's witnesses on phones too, including by the lanchas at each end.
    const beach = THEME.beachwear;
    const chats = high ? CHAT_SPOTS : CHAT_SPOTS.filter(([, az, , bz], i) => i === 0 || (beach && az < beach.z && bz < beach.z));
    yield* this.standPairs(chats);
    if (high) yield* this.standAlone(THEME.vendors);
    // (graphics round 5, theme.ts `farPeople`) each of them in fewer triangles too, drawn when far from the camera
    if (THEME.farPeople !== null) for (const w of this.walkers) if (w.look) { yield; addFarVersion(w.ch, w.look); }
    yield;
    const carMat = trafficHaze(STYLED ? vertexColorMaterial("prop") : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    for (let i = 0; i < nc; i++) {
      const lane = LANES[i % LANES.length];
      const { kind, color, model, paint } = TRAFFIC_PLACEMENTS[i];
      // Model-backed traffic still needs a pose handle for collision, wheels and damage.
      const poseOnly = finalTraffic && model !== undefined;
      const geometry = poseOnly ? new THREE.BufferGeometry()
        : kind !== "car" ? vehicleGeometry(kind, color) : STYLED ? styledCarGeometry(color) : carGeometry(color);
      const mesh = new THREE.Mesh(geometry, carMat);
      mesh.castShadow = true;
      if (!poseOnly && IS_TOON) {
        const outline = makeOutline(mesh, outlineColorFor(new THREE.Color(color)), 0.03);
        outline.material = trafficHaze(outline.material as THREE.Material);
        mesh.add(outline);
      }
      mesh.rotation.y = lane.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      // the cars sharing a lane start spread out along it (never on top of each other)
      const k = Math.floor(i / LANES.length), inLane = Math.ceil((nc - (i % LANES.length)) / LANES.length);
      const t = ((i * 0.37) % 1 + this.r() * 0.15 + k / inLane) % 1;
      // Keep the initial population in town. Subsequent recycling uses the distant ends.
      const { from, to } = TRAFFIC_LANES[i % LANES.length];
      const x = from + (to - from) * t;
      const pose = trafficPose(lane, x);
      mesh.position.set(x, pose.y, pose.z);
      mesh.rotation.set(pose.pitch, pose.heading, 0, "YXZ");
      if (!poseOnly) this.group.add(mesh);
      const size = model ? carModelEntry(model).collisionBox : undefined;
      const half = size ? { x: size.length / 2, z: size.width / 2 } : { x: VEHICLE_LENGTH[kind] / 2 + 0.05, z: 1.25 };
      this.cars.push({ index: i, mesh, kind, model, color, paint, half, front: size ? 0 : (VEHICLE_LENGTH[kind] - VEHICLE_LENGTH.car) / 2,
        lane: lane.z, dir: lane.dir, x, from: lane.from, to: lane.to, speed: 6, max: 7 + this.r() * 2.5, hidden: 0, route: lane, whole: true });
    }
  }

  /** Defer any traffic overlapping a restored player position to the next clear lane spawn. */
  clearPlayerSpawn(p: { x: number; z: number }, radius: number) {
    for (const car of this.cars) {
      const dx = Math.max(0, Math.abs(car.x - p.x) - car.half.x);
      const dz = Math.max(0, Math.abs(car.lane - p.z) - car.half.z);
      if (Math.hypot(dx, dz) >= radius) continue;
      car.hidden = 0.5;
      car.mesh.visible = false;
    }
  }

  /** A townsperson's character (no shadow of their own: cheaper; the blob under the feet in „Paprasta“). */
  private person(look: Look, female: boolean, kind: Walker["kind"]): Walker {
    const ch = createCharacter(look);
    ch.root.traverse((o) => { o.castShadow = false; });
    // (they glance at the learner passing by)
    ch.watch = this.learner;
    ch.noticeWithin = 4;
    this.group.add(ch.root);
    const w: Walker = { id: this.walkers.length, ch, female, kind, path: null, wait: 0.5 + this.r() * 4, speed: 1.7 + this.r() * 0.6, heading: 0, greetT: 0, lastTarget: -1, look };
    this.walkers.push(w);
    return w;
  }

  private addWalker(i: number) {
    const female = i % 2 === 0;
    // (theme.ts `beachwear`: some of them come from the beach)
    const B = THEME.beachwear, plain = walkerLook(female, this.r);
    const look = walkerThings(B && rBeach() < B.walkers ? beachLook(plain, female) : plain, this.rThings);
    const w = this.person(look, female, "walk");
    w.ch.root.userData.carry = look.carry;
    const k = Math.floor(this.r() * this.places.length);
    const [x, z] = this.places[k];
    const cell = this.nav.nearestFree(x + (this.r() - 0.5) * 3, z + (this.r() - 0.5) * 3);
    const [cx, cz] = cell >= 0 ? this.nav.center(cell) : [x, z];
    w.ch.root.position.set(cx, 0, cz);
    w.heading = this.r() * Math.PI * 2;
    w.lastTarget = k;
  }

  /** People at the café tables (two at some, chatting over their cups, one alone at others) and on the benches (a
   *  reader with the paper, someone resting by the fountain). */
  private *seatPeople(seats: Seat[], high: boolean): Generator<void, void> {
    const r = this.rPeople;
    const sit = (s: Seat, carry?: Look["carry"]) => {
      const female = r() < 0.5;
      // (theme.ts `beachwear`: on the malecón and the sand, dressed for the beach)
      const plain = { ...walkerLook(female, r), carry };
      const w = this.person(THEME.beachwear && s.z < THEME.beachwear.z ? beachLook(plain, female) : plain, female, "sit");
      w.ch.root.position.set(s.x, 0, s.z);
      w.ch.root.rotation.y = s.rot;
      w.ch.seatY = s.y;
      if (s.table) w.ch.handSurface = { x0: s.table[0] - 0.6, x1: s.table[0] + 0.6, z0: s.table[1] - 0.6, z1: s.table[1] + 0.6, top: 0.79, rest: true };
      if (s.recline) {
        // a lounger: lying back against its rest, the hips half a metre back from the seat's middle, on its board
        w.ch.root.position.set(s.x - Math.sin(s.rot) * 0.5, 0, s.z - Math.cos(s.rot) * 0.5);
        w.ch.seatY = s.y - 0.06;
        w.ch.recline = s.recline;
      }
      w.ch.setAnim("sit");
      return w;
    };
    const tables = new Map<string, Seat[]>();
    for (const s of seats) if (s.table) { const k = s.table.join(); tables.set(k, [...(tables.get(k) ?? []), s]); }
    for (const [i, pair] of [...tables.values()].entries()) {
      yield;
      // high: two at the first table of each place, one at the second; low: the first table only
      const n = high ? (i % 2 === 0 ? 2 : 1) : i === 0 ? 2 : 0;
      const people = pair.slice(0, n).map((s) => sit(s, "cup"));
      if (people.length === 2) this.chat(people[0], people[1]);
    }
    const benches = seats.filter((s) => !s.table);
    const reader = benches.find((s) => Math.abs(s.x + 48.45) < 0.2 && Math.abs(s.z + 17.5) < 0.2);
    if (reader) sit(reader, "paper");
    const resting = benches.find((s) => Math.abs(s.x - 30) < 0.2 && Math.abs(s.z + 22.6) < 0.2);
    if (high && resting) sit(resting);
    // the edition's own (theme.ts `sitters`): none in Maple Harbor
    for (const [x, z] of high ? THEME.sitters : []) {
      const s = benches.find((b) => Math.abs(b.x - x) < 0.2 && Math.abs(b.z - z) < 0.2);
      yield;
      if (s) sit(s);
    }
  }

  /** People standing on their own, facing a way (theme.ts `vendors`: the tianguis' vendors behind their stalls):
   *  walkers' paths and the player go round them. */
  private *standAlone(spots: [number, number, number][]): Generator<void, void> {
    const r = this.rPeople;
    for (const [x, z, rot] of spots) {
      yield;
      const female = r() < 0.5;
      const w = this.person(walkerLook(female, r), female, "stand");
      w.vendor = true;
      w.ch.root.position.set(x, 0, z);
      w.ch.root.rotation.y = w.heading = rot;
      this.stands.push([x, z, 0.35]);
      if (this.nav.blocked) { const c = this.nav.idx(x, z); if (c >= 0) this.nav.blocked[c] = 1; }
    }
  }

  /** Pairs standing and chatting (layout CHAT_SPOTS): walkers' paths and the player go round them. */
  private *standPairs(spots: typeof CHAT_SPOTS): Generator<void, void> {
    const r = this.rPeople;
    for (const [ax, az, bx, bz] of spots) {
      yield;
      const two = [[ax, az, bx, bz], [bx, bz, ax, az]].map(([x, z, ox, oz]) => {
        const female = r() < 0.5;
        const plain = walkerThings(walkerLook(female, r), r);
        const w = this.person(THEME.beachwear && z < THEME.beachwear.z ? beachLook(plain, female) : plain, female, "stand");
        w.ch.root.position.set(x, 0, z);
        // facing the other one
        w.ch.root.rotation.y = w.heading = Math.atan2(ox - x, oz - z);
        this.stands.push([x, z, 0.4]);
        // no paths through them (a cell around each)
        if (this.nav.blocked) for (const [dx, dz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
          const c = this.nav.idx(x + dx, z + dz);
          if (c >= 0) this.nav.blocked[c] = 1;
        }
        return w;
      });
      this.chat(two[0], two[1]);
    }
  }

  private chat(a: Walker, b: Walker) {
    const c = new Chatter(a.ch, b.ch, this.rPeople);
    a.chat = b.chat = c;
    this.chats.push(c);
  }

  /** Which walker (if any) owns this object (for clicks). */
  walkerFor(obj: THREE.Object3D | null): Walker | null {
    while (obj) { const w = this.walkers.find((x) => x.ch.root === obj); if (w) return w; obj = obj.parent; }
    return null;
  }
  get walkerRoots() { return this.walkers.map((w) => w.ch.root); }

  /** Give the first walking hello a wave, or a seated hello a nod, before the spoken line. */
  greet(w: Walker, px: number, pz: number, speak: () => void) {
    this.cancelGreeting();
    w.chat?.hold(4);
    if (w.kind === "walk") {
      w.path = null;
      w.wait = 3.5;
      w.heading = Math.atan2(px - w.ch.root.position.x, pz - w.ch.root.position.z);
      w.ch.root.rotation.y = w.heading;
    }
    const wave = w.kind === "walk" && !w.greeted;
    if (w.kind === "walk") w.greeted = true;
    const nod = w.kind === "sit" && !!w.ch.react;
    if ((!wave && !nod) || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { speak(); return; }
    w.ch.talkPose?.interrupt();
    if (wave) w.ch.setAnim("wave");
    else w.ch.react?.("nod");
    this.greeting = { walker: w, left: wave ? 1 : 0.8, speak };
  }

  cancelGreeting() {
    const ch = this.greeting?.walker.ch;
    if (ch?.anim === "wave") ch.setAnim("idle");
    this.greeting = undefined;
  }

  update(dt: number, player: THREE.Vector3, cam?: THREE.Vector3, feet = player.y, air = false, driven?: DrivenCar, onFoot = !this.riding, taxiHalfWidth?: number) {
    this.learner.set(player.x, player.y + 1.5, player.z);
    // at most one path search every 0.3 s (a long search takes a few milliseconds)
    this.pathCooldown -= dt;
    this.pathBudget = this.pathCooldown <= 0 ? 1 : 0;
    const dogStepClear = this.carWaterDogStepClear;
    for (const c of this.chats) c.update(dt);
    // (in the edition's town, theme.ts `stillBeyond`, someone sitting or standing farther than that from the player keeps
    // their pose, their parts' matrices frozen: a breath or a blink that far away costs a frame's time and shows nothing)
    const R2 = THEME.stillBeyond === null ? Infinity : THEME.stillBeyond ** 2;
    for (const w of this.walkers) {
      if (w.scare) w.scare = Math.max(0, w.scare - dt);
      if (w.quiet) w.quiet = Math.max(0, w.quiet - dt);
      const p = w.ch.root.position, x = p.x, z = p.z;
      if (w.hop !== undefined) this.hopAside(w, dt);
      if (w.kind === "walk") this.updateWalker(w, dt, player);
      else if (R2 === Infinity) w.ch.update(dt);
      else {
        const far = (w.ch.root.position.x - player.x) ** 2 + (w.ch.root.position.z - player.z) ** 2 >= R2
          && !!w.posed && this.greeting?.walker !== w;
        w.posed = true;
        if (far !== !!w.still) { w.still = far; holdPose(w.ch.root, far); }
        if (!far) w.ch.update(dt);
      }
      // (theme.ts `farPeople`) far from the camera, the far version
      if (cam && THEME.farPeople !== null) {
        const p = w.ch.root.position, far = (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 > THEME.farPeople ** 2;
        if (far !== !!w.far) { w.far = far; w.ch.setFar?.(far); }
      }
      if (this.waterReservations?.length && this.waterReserved(p.x, p.z, w.dog ? 1.15 : 0.46)) { p.x = x; p.z = z; }
      if (w.dog) {
        const side=w.ch.root.userData.carry==="bag"?"R":"L";
        w.ch.gripHand?.(side,0.003);
        const leadHand=w.ch.handGrip?.(side,_hand,0.003) ?? w.ch.root.localToWorld(_hand.set(-0.38,0.74,0.08));
        w.dog.update(dt, leadHand, p.x, p.z, w.heading, w.ch.anim === "walk", dogStepClear);
      }
    }
    const greeting = this.greeting;
    if (greeting && (greeting.left -= dt) <= 0) {
      this.cancelGreeting();
      greeting.speak();
    }
    for (const c of this.cars) this.updateCar(c, dt, player, feet, air, onFoot, driven, taxiHalfWidth);
  }

  nearbyWalker(x: number, z: number, range: number, accepts?: (point: THREE.Vector3) => boolean, includeSeated = false) {
    let nearest: Walker | undefined, best = range ** 2;
    for (const w of this.walkers) {
      const p = w.ch.root.position, d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if ((includeSeated || w.kind !== "sit") && w.ch.root.visible && d <= best && (!accepts || accepts(p))) { nearest = w; best = d; }
    }
    return nearest;
  }

  /** Check the proposed step before collision resolution removes the part that hit the person. */
  checkBump(from: THREE.Vector3, to: THREE.Vector3, dt: number) {
    if (dt <= 0) return;
    const vx = (to.x - from.x) / dt, vz = (to.z - from.z) / dt;
    for (const w of this.walkers) {
      if (w.kind === "sit" || !w.ch.root.visible) continue;
      const p = w.ch.root.position, dx = p.x - from.x, dz = p.z - from.z;
      const reach = w.kind === "stand" ? 0.78 : 0.68;
      const d = Math.hypot(dx, dz);
      if (d > reach + 0.12) this.bumpContact.delete(w);
      if (this.bumpContact.has(w) || d < 1e-4 || Math.hypot(p.x - to.x, p.z - to.z) >= reach) continue;
      const forward = (vx * dx + vz * dz) / d;
      const pace = w.kind === "walk" && w.ch.anim === "walk" ? w.speed : 0;
      const closing = forward - pace * (Math.sin(w.heading) * dx + Math.cos(w.heading) * dz) / d;
      if (forward > 0 && closing >= 1.2) {
        this.bumpContact.add(w);
        w.tone ??= w.id % 2;
        this.learner.set(from.x, from.y + 1.5, from.z);
        this.onBump?.(w, this.learner);
      }
    }
  }

  private updateWalker(w: Walker, dt: number, player: THREE.Vector3) {
    const p = w.ch.root.position;
    w.greetT -= dt;
    // a car one can drive is never where someone on foot is: they step out of its way, standing or walking
    let held = false;
    for (const b of this.rideBoxes) if (Math.abs(b.x - p.x) < 4 && Math.abs(b.z - p.z) < 4) {
      _side.x = p.x; _side.z = p.z;
      if (pushOutOfBox(_side, 0.32, b.x, b.z, b.heading, b.hl, b.hw) &&
          !this.colliders?.blockedByOrientedBox(_side.x, _side.z, 0.25)) {
        p.x = _side.x; p.z = _side.z; held = true;
        // someone walking who cannot get past it (it stands across their way) does not wait at its side: after a
        // moment they turn back a few steps and go somewhere else (no crowd gathers round a car left on a sidewalk)
        if (w.kind === "walk" && (w.boxT = (w.boxT ?? 0) + dt) > 1.1) {
          w.boxT = 0;
          const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1;
          const back = this.nav.path(p.x, p.z, p.x + (dx / d) * 6, p.z + (dz / d) * 6);
          w.path = back && back.length > 1 ? back.slice(1) : null;
          w.wait = 0.3 + this.r() * 0.6;
          w.lastTarget = -1;
        }
      }
    }
    if (!held && w.boxT) w.boxT = Math.max(0, w.boxT - dt * 0.5);
    // the player has right of way: a walker within arm's length steps aside (back and to one side), also while
    // standing, so the player's walk is never held up by someone waiting for them to pass
    if (!this.riding) {
      const dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz);
      if (d < 0.75 && d > 1e-4) {
        const k = 0.75 - d, ux = dx / d, uz = dz / d;
        const nx = p.x + (ux * 0.7 - uz * 0.7) * k * 1.4, nz = p.z + (uz * 0.7 + ux * 0.7) * k * 1.4;
        if (!this.colliders?.blocked(nx, nz, 0.2) && !this.waterReserved(nx, nz)) { p.x = nx; p.z = nz; }
      }
    }
    if (w.wait > 0) {
      w.wait -= dt;
      if (w.ch.anim === "walk") w.ch.setAnim("idle");
      w.ch.update(dt);
      return;
    }
    if (!w.path || !w.path.length) {
      if (this.pathBudget <= 0) { w.ch.update(dt); return; }
      this.pathBudget--;
      this.pathCooldown = 0.3;
      // a new destination, not too close
      let k = 0, tries = 0;
      do { k = Math.floor(this.r() * this.places.length); tries++; }
      while (tries < 8 && (k === w.lastTarget || Math.hypot(this.places[k][0] - p.x, this.places[k][1] - p.z) < 25));
      w.lastTarget = k;
      const [tx, tz] = this.places[k];
      const path = this.nav.path(p.x, p.z, tx + (this.r() - 0.5) * 2, tz + (this.r() - 0.5) * 2);
      const end = path?.[path.length - 1];
      w.path = path && (!end || !this.waterReserved(end[0], end[1], w.dog ? 1.15 : 0.46)) ? path.slice(1) : null;
      if (!w.path) { w.wait = 2; return; }
    }
    // give way to the player
    const toP = new THREE.Vector3(player.x - p.x, 0, player.z - p.z);
    const dP = toP.length();
    const [tx, tz] = w.path[0];
    const dir = new THREE.Vector3(tx - p.x, 0, tz - p.z);
    const d = dir.length();
    if (d < 0.3) { w.path.shift(); if (!w.path.length) { w.path = null; w.wait = 2 + this.r() * 6; } w.ch.update(dt); return; }
    dir.divideScalar(d);
    if (!this.riding && dP < 1.4 && dir.dot(toP.clone().divideScalar(Math.max(dP, 1e-3))) > 0.2) {
      if (w.ch.anim === "walk") w.ch.setAnim("idle");
      if (w.greetT <= 0 && this.r() < 0.5) {
        w.greetT = 25;
        w.ch.setAnim("wave");
        setTimeout(() => { if (w.ch.anim === "wave" && this.greeting?.walker !== w) w.ch.setAnim("idle"); }, 1400);
      }
      w.ch.update(dt);
      return;
    }
    // round the people near by (the others walking, sitting and chatting, the NPCs, the player): never through them
    const way = this.steerAround(w, dir, player);
    if (!way) { if (w.ch.anim === "walk") w.ch.setAnim("idle"); w.wait = 0.2 + this.r() * 0.4; w.ch.update(dt); return; }
    const step = Math.min(d, w.speed * dt);
    const nx = p.x + way.x * step, nz = p.z + way.z * step;
    if (this.waterReserved(nx, nz, w.dog ? 1.15 : 0.46)) {
      w.path = null; w.lastTarget = -1; w.wait = 0.25;
    } else if (!this.colliders?.blocked(nx, nz, 0.25)) { p.x = nx; p.z = nz; }
    else {
      const x = p.x + dir.x * step, z = p.z + dir.z * step;
      if (!this.waterReserved(x, z) && !this.colliders?.blockedByOrientedBox(x, z, 0.25)) { p.x = x; p.z = z; }
      else { w.path = null; w.lastTarget = -1; w.wait = 0.25; }
    }
    for (const o of this.walkers) if (o !== w) this.keepOut(p, o.ch.root.position.x, o.ch.root.position.z, 0.55);
    for (const [x, z] of this.obstacles) this.keepOut(p, x, z, 0.62);
    if (!this.riding) this.keepOut(p, player.x, player.z, 0.68);
    const h = Math.atan2(way.x, way.z);
    let dh = h - w.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    w.heading += dh * Math.min(1, dt * 8);
    w.ch.root.rotation.y = w.heading;
    if (w.ch.anim !== "wave") w.ch.setAnim("walk");
    w.ch.update(dt);
  }

  private poseCar(c: Car) {
    const pose = this.streetPose?.(c, c.x) ?? trafficPose(c.route, c.x);
    if (Math.abs(pose.z - c.mesh.position.z) > 1e-5 || Math.abs(pose.y - c.mesh.position.y) > 1e-5) c.decks = undefined;
    c.mesh.position.set(pose.x, pose.y, pose.z);
    c.mesh.rotation.set(pose.pitch, pose.heading, 0, "YXZ");
  }

  private blockedAhead(c: Car, x: number, z: number): number {
    const bend = this.bendGap?.(c, x, z);
    if (bend !== undefined) return bend;
    const ahead = (x - c.x) * c.dir - c.front;
    const reach = c.model ? c.half.z + 0.9 : 1.9;
    if (ahead <= 0 || ahead > 11 || Math.abs(z - c.mesh.position.z) > reach) return Infinity;
    // (beside its front half, short of its bumper, is not in its way: a learner waiting there for it to go, the car
    // waiting for them, stood there for good, 26 Nov 2026)
    if (ahead < c.half.x - c.front && Math.abs(z - c.mesh.position.z) > c.half.z) return Infinity;
    return ahead;
  }

  private updateCar(c: Car, dt: number, player: THREE.Vector3, feet: number, air: boolean, onFoot: boolean, driven?: DrivenCar, taxiHalfWidth?: number) {
    if (c.hidden > 0) {
      c.brakingForPlayer = false;
      c.hidden -= dt;
      const sx = c.dir > 0 ? c.from : c.to;
      const clear = !this.cars.some((o) => o !== c && o.lane === c.lane && o.hidden <= 0 && Math.abs(o.x - sx) < 10);
      if (c.hidden <= 0 && clear) {
        c.x = sx;
        c.whole = true;
        c.speed = c.max * 0.85;
        this.poseCar(c);
        c.mesh.visible = true;
      } else if (c.hidden <= 0) c.hidden = 0.5;
      return;
    }
    const h = c.half, dx = Math.abs(player.x - c.x), dz = Math.abs(player.z - c.mesh.position.z);
    const ux = Math.sin(c.mesh.rotation.y), uz = Math.cos(c.mesh.rotation.y);
    if (c.whole && dx < h.x + 6 && dz < h.z + 6) this.readDecks(c);
    // on it: standing on its hood, roof or trunk; or in the air over it having jumped up from it (they keep its pace).
    // Someone in the air who came from the street is not: the car comes in under them, and they land on it.
    const px = player.x - c.x, pz = player.z - c.mesh.position.z;
    const along = Math.abs(px * ux + pz * uz), across = Math.abs(px * uz - pz * ux);
    const over = !!(c.whole && c.decks?.pieces.length && !this.riding && along < h.x + 0.45 && across < h.z + 0.45);
    const on = over && (air ? !!c.rider && feet > 0.3 : player.y > 0.3);
    const standing = this.standing(c);
    c.rider = on && (!!c.rider || !standing);
    // A player on this car is out of its way, and so is one in the air (a jump onto it as it comes: it keeps its pace
    // and they come down on it, 22 Nov 2026); on the ground ahead of it they are waited for.
    const playerGap = this.riding || on || air ? Infinity : this.blockedAhead(c, player.x, player.z);
    let gap = Infinity;
    // (and a car one can drive, parked in the lane or rolling along it; a ride outside the lane's ends cannot block it)
    for (const b of this.rideBoxes) {
      const s = Math.abs(Math.sin(b.heading - c.mesh.rotation.y + Math.PI / 2)), co = Math.abs(Math.cos(b.heading - c.mesh.rotation.y + Math.PI / 2));
      const ex = s * b.hl + co * b.hw, ez = co * b.hl + s * b.hw;
      if (b.x - ex > c.to + h.x || b.x + ex < c.from - h.x) continue;
      // A tangent on a bend can point at a parked car that the lane curves past.
      if (Math.abs(ux) < 0.995 && Math.abs(b.z - (this.streetPose?.(c, b.x) ?? trafficPose(c.route, b.x)).z) > b.hw + h.z + 0.25) continue;
      const dx = b.x - c.x, dz = b.z - c.mesh.position.z;
      const a = dx * ux + dz * uz, across = Math.abs(dz * ux - dx * uz);
      // Use the full footprint for mode cars. A wider band would permanently block traffic at some curbs.
      const lateralReach = ez + h.z + (b.modeCar ? 0 : TRAFFIC_RIDE_CLEARANCE);
      if (a <= 0 || a >= 18 + ex || across >= lateralReach) continue;
      // Let traffic already alongside a yielding mode car finish passing. Use the car's round-ended
      // collision shape, with room for the few centimetres of contact left by a physics step.
      const collisionEdge = co * (b.hl - b.hw) + b.hw + h.z;
      if (b.modeCar && a < ex + h.x && across >= collisionEdge - 0.05) continue;
      gap = Math.min(gap, a - ex - h.x + 0.6);
    }
    for (const w of this.walkers) if (w.kind === "walk") gap = Math.min(gap, this.blockedAhead(c, w.ch.root.position.x, w.ch.root.position.z));
    for (const o of this.cars) if (o !== c && o.lane === c.lane && o.hidden <= 0) {
      const a = (o.x - c.x) * c.dir, both = c.half.x + o.half.x;
      if (a > 0 && a < 16 + (both - VEHICLE_LENGTH.car)) {
        const distance = Math.hypot(a, o.mesh.position.z - c.mesh.position.z);
        gap = Math.min(gap, distance - both + 0.7);
      }
    }
    const brakesForPlayer = onFoot && c.whole && playerGap < gap && c.speed > Math.max(0, (playerGap - 3.4) * 1.4);
    if (brakesForPlayer && !c.brakingForPlayer && c.speed >= 3 && !c.crashStop) {
      c.brakingForPlayer = true;
      this.onHonk?.(c);
    } else if (playerGap === Infinity) c.brakingForPlayer = false;
    gap = Math.min(gap, playerGap);
    let want = gap === Infinity ? c.max : Math.max(0, Math.min(c.max, (gap - 3.4) * 1.4));
    if (driven) {
      const behind = (c.x - driven.x) * c.dir;
      const alongLane = Math.sin(driven.heading) * c.dir;
      if (behind > 2.5 && behind < 11 && alongLane > 0.75 && Math.abs(driven.z - c.mesh.position.z) < 1.65) {
        want = Math.min(want, c.max * 0.72);
      }
      if (behind < 0 && behind > -21 && Math.abs(driven.z - c.mesh.position.z) < 5.1 && Math.abs(alongLane) < 0.78
        && crossStreets.some((road) => Math.abs(driven.x - road.x1) < road.w * 0.5
          && c.lane >= road.z1 - 3 && c.lane <= road.z2 + 3)) {
        const committed = taxiHalfWidth !== undefined && -behind < h.x + taxiHalfWidth + 0.35;
        // Let committed traffic clear the crossing. The normal physical gap protects a cab in the lane.
        if (!committed) want = Math.min(want, Math.max(0, (-behind - h.x - 4.1) * 1.1));
      }
    }
    // A car that was already standing still waits for the player to get off.
    if (standing && !c.rider) {
      const by = dx < h.x + 1.1 && dz < h.z + 1.1;
      // (beside it only for a few seconds: time to jump on, not a street held up by someone talking at the curb)
      c.byT = by && !on ? (c.byT ?? 0) + dt : 0;
      if (c.decks?.pieces.length && (on || (by && c.byT < 4))) c.held = 0.8;
      else c.held = Math.max(0, (c.held ?? 0) - dt);
      if (c.held > 0) want = 0;
    } else c.held = 0;
    const end = c.dir > 0 ? c.to : c.from;
    const boundary = c.dir > 0 ? c.route.east.x : c.route.west.x;
    const room = c.rider ? Math.max(0, (boundary - c.x) * c.dir - 6) : Infinity;
    want = Math.min(want, Math.sqrt(2 * 9 * room));
    // (a crash: it comes to a stop and stands a moment)
    if (c.crashStop && c.crashStop > 0) {
      c.speed = Math.max(0, c.speed - 20 * dt);
      if (c.speed === 0) c.crashStop = Math.max(0, c.crashStop - dt);
    // (someone right at its bumper, come down from a jump in front of it: it stops at once, not after a shove; the gap
    // is measured from where a car's front would be, blockedAhead)
    } else c.speed += Math.max((gap < c.half.x - c.front + 1.8 ? -30 : -9) * dt, Math.min(3 * dt, want - c.speed));
    const step = Math.min(c.speed * Math.abs(ux) * dt, room);
    if (step === room) c.speed = 0;
    const previousHeading = c.mesh.rotation.y;
    c.x += step * c.dir;
    this.poseCar(c);
    if (c.rider) {
      const turn = c.mesh.rotation.y - previousHeading;
      const sin = Math.sin(turn), cos = Math.cos(turn);
      player.x = c.x + px * cos + pz * sin;
      player.z = c.mesh.position.z + pz * cos - px * sin;
    }
    if ((end - c.x) * c.dir <= 0) {
      c.mesh.visible = false;
      c.whole = false;
      c.hidden = 2 + this.r() * 6;
    }
  }

  /** A car of the traffic just ahead of someone on foot at (x, z) going (dx, dz) (a unit direction), `r` across: one
   *  standing on the crosswalk, or going by. A walk to a spot waits for it (Game, the walk to a clicked spot). */
  carInWay(x: number, z: number, dx: number, dz: number, r: number, reach = 0.9) {
    if (!this.group.visible) return null;
    for (const c of this.cars) {
      if (c.hidden > 0 || c.mesh.scale.x < 0.5) continue;
      const { x: hx, z: hz } = c.half;
      for (const k of [0.5, 1]) {
        const px = x + dx * reach * k, pz = z + dz * reach * k;
        if (Math.abs(px - c.x) < hx + r && Math.abs(pz - c.mesh.position.z) < hz + r) return c;
      }
    }
    return null;
  }

  nearbyTraffic(x: number, z: number, range: number) {
    return this.cars.some((car) => car.hidden <= 0 && Math.hypot(car.x - x, car.mesh.position.z - z) <= range);
  }

  /** How loud the traffic is where the player stands (0–1): the cars in sight, louder the nearer and faster. */
  carNoise(px: number, pz: number) {
    let n = 0;
    for (const c of this.cars) if (c.hidden <= 0 && this.group.visible) n += Math.max(0, 1 - Math.hypot(c.x - px, c.mesh.position.z - pz) / 28) * (0.4 + 0.6 * Math.min(1, c.speed / 7));
    return Math.min(1, n);
  }

  /** A walker's way round the people near it: its direction pushed away from everyone within about a metre (more the
   *  closer, and a little to its right when someone is ahead, so two walking towards each other pass), or null when
   *  someone is right in its way (it waits a moment). */
  private steerAround(w: Walker, dir: THREE.Vector3, player: THREE.Vector3): THREE.Vector3 | null {
    const p = w.ch.root.position, out = _steer.copy(dir);
    let blocked = false;
    const away = (x: number, z: number, reach: number) => {
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
      if (d > reach || d < 1e-4) return;
      const k = (reach - d) / reach, ahead = -(dx * dir.x + dz * dir.z) / d;
      out.x += (dx / d) * k * 1.6; out.z += (dz / d) * k * 1.6;
      if (ahead > 0.3) { out.x += dir.z * k * 0.9; out.z -= dir.x * k * 0.9; }
      if (d < 0.5 && ahead > 0.75) blocked = true;
    };
    for (const o of this.walkers) if (o !== w) away(o.ch.root.position.x, o.ch.root.position.z, 1.1);
    for (const [x, z] of this.obstacles) away(x, z, 1.15);
    away(player.x, player.z, 1.25);
    const len = Math.hypot(out.x, out.z);
    if (blocked || len < 1e-3 || out.x * dir.x + out.z * dir.z < -0.25) return null;
    return out.set(out.x / len, 0, out.z / len);
  }

  /** Moves `p` out to `min` from (x, z), unless that would put it into a wall or a bench. */
  private keepOut(p: THREE.Vector3, x: number, z: number, min: number) {
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
    if (d >= min || d < 1e-4) return;
    const nx = x + (dx / d) * min, nz = z + (dz / d) * min;
    if (!this.colliders?.blocked(nx, nz, 0.2) && !this.waterReserved(nx, nz)) { p.x = nx; p.z = nz; }
  }

  /** Keep the player out of the people walking about and their dogs (the others stand or sit where colliders are;
   *  `seated`: and out of the people sitting, for a player who can jump onto the bench they sit on). */
  resolvePeople(p: THREE.Vector3, r: number, seated = false) {
    for (const w of this.walkers) {
      if (w.kind !== "walk" && !(seated && w.kind === "sit")) continue;
      for (const [x, z, reach] of [[w.ch.root.position.x, w.ch.root.position.z, r + 0.3], ...(w.dog ? [[w.dog.root.position.x, w.dog.root.position.z, r + 0.22]] : [])]) {
        const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
        if (d < reach && d > 1e-4) { p.x = x + (dx / d) * reach; p.z = z + (dz / d) * reach; }
      }
    }
  }

  /** A car comes close and fast (at (x, z), along (fx, fz), `speed` m/s; `hl`, `hw`: half its length and width;
   *  `street`: whether a place is asphalt): whoever on foot it is really coming at starts (rides/drive.ts `startles`):
   *  someone walking or standing jumps (a walker also a good step aside, away from its line), someone sitting looks
   *  up, puzzled. Someone on the sidewalk while the car keeps to the street does nothing. Each of them only once in a
   *  while. Returns one of those who jumped just now and has not called after a car lately (they may call after it:
   *  `called`), or null. Nobody is touched: the car stops short of anyone in its way (personAhead). */
  startle(x: number, z: number, fx: number, fz: number, speed: number, hl: number, hw: number, street: (x: number, z: number) => boolean): Walker | null {
    let who: Walker | null = null;
    const carOnStreet = street(x, z);
    for (const w of this.walkers) {
      if (w.scare || w.hop !== undefined) continue;
      const p = w.ch.root.position, dx = p.x - x, dz = p.z - z;
      if (Math.abs(dx) > 14 || Math.abs(dz) > 14) continue;
      const along = dx * fx + dz * fz, lat = dx * fz - dz * fx;
      if (!startles(along, lat, speed, hl, hw, street(p.x, p.z), carOnStreet)) continue;
      w.scare = 9 + this.r() * 7;
      w.tone ??= this.walkers.indexOf(w) % 2;
      if (w.kind === "sit") { w.ch.react?.("puzzled"); continue; }
      w.hop = 0;
      w.chat?.hold(2.5);
      if (w.kind === "walk") {
        const side = lat >= 0 ? 1 : -1;
        w.dodge = [fz * side, -fx * side];
        w.wait = Math.max(w.wait, 1.5);
        // (they turn to look after it)
        w.heading = Math.atan2(x - p.x, z - p.z);
      }
      if (!w.quiet) who ??= w;
    }
    return who;
  }

  /** Someone has called after a car: they do not again for a good while (nobody keeps on at the driver). */
  called(w: Walker) { w.quiet = 240; }

  /** Someone startled jumps: up and down again in under half a second, a walker a good step aside with it. */
  private hopAside(w: Walker, dt: number) {
    const k = Math.min(1, (w.hop! += dt / 0.44)), ch = w.ch, p = ch.root.position;
    ch.lift = Math.sin(Math.PI * k) * 0.4;
    ch.tuck = Math.sin(Math.PI * k) * 0.45;
    if (w.dodge) {
      const step = (1.15 / 0.44) * dt, nx = p.x + w.dodge[0] * step, nz = p.z + w.dodge[1] * step;
      if (!this.colliders?.blocked(nx, nz, 0.25) && !this.waterReserved(nx, nz)) { p.x = nx; p.z = nz; }
      ch.root.rotation.y = w.heading;
    }
    if (k >= 1) { w.hop = undefined; w.dodge = undefined; ch.lift = 0; ch.tuck = 0; }
  }

  /** How far ahead of a car at (x, z) going along (fx, fz) the nearest person on foot or dog is, in the strip `half` m
   *  to each side of its way and within `reach` m (Infinity: nobody): it stops short of them (rides/drive.ts). `curv`:
   *  its way's curvature with the wheel as it is (0: straight ahead). */
  personAhead(x: number, z: number, fx: number, fz: number, reach: number, half: number, curv = 0) {
    let gap = Infinity;
    for (const w of this.walkers) {
      const p = w.ch.root.position;
      gap = Math.min(gap, aheadOnArc(x, z, fx, fz, curv, p.x, p.z, reach, half));
      if (w.kind !== "walk") continue;
      // (and where they will be in a moment, walking on: someone about to step into its way is seen in time)
      if (w.wait <= 0 && w.path?.length) gap = Math.min(gap, aheadOnArc(x, z, fx, fz, curv, p.x + Math.sin(w.heading) * w.speed * 1.3, p.z + Math.cos(w.heading) * w.speed * 1.3, reach, half));
      if (w.dog) gap = Math.min(gap, aheadOnArc(x, z, fx, fz, curv, w.dog.root.position.x, w.dog.root.position.z, reach, half));
    }
    return gap;
  }

  /** How near the nearest person sitting (at a café table, on a bench) is to a car's body lying at (x, z) along
   *  `heading`, `hl` by `hw` half (m; 0: touching it). A driven car makes no move that brings it closer than a hand's
   *  breadth (rides/Rides.ts). */
  gapToBox(x: number, z: number, heading: number, hl: number, hw: number) {
    const s = Math.sin(heading), c = Math.cos(heading);
    let gap = Infinity;
    const at = (px: number, pz: number) => {
      const dx = px - x, dz = pz - z;
      if (Math.abs(dx) > hl + 4 || Math.abs(dz) > hl + 4) return;
      const u = Math.abs(dx * s + dz * c) - hl, w = Math.abs(dx * c - dz * s) - hw;
      gap = Math.min(gap, Math.hypot(Math.max(0, u), Math.max(0, w)));
    };
    // (those who sit: whoever walks or stands steps out of a car's way by themselves, update below)
    for (const w of this.walkers) if (w.kind === "sit") { const p = w.ch.root.position; at(p.x, p.z); }
    return gap;
  }

  /** The nearest car of the traffic on a driven car's way (as personAhead, along its wheel's arc): how far its body is
   *  (m, from the driven car's middle; Infinity: none) and how fast it goes the same way (m/s; 0 or less: standing, or
   *  coming the other way). The driven car eases in behind it instead of running into it (rides/Rides.ts). */
  carAhead(x: number, z: number, fx: number, fz: number, reach: number, half: number, curv = 0, out = { gap: Infinity, speed: 0 }) {
    out.gap = Infinity; out.speed = 0;
    for (const c of this.cars) {
      if (c.hidden > 0 || c.mesh.scale.x < 0.5 || Math.abs(c.x - x) > reach + 4 || Math.abs(c.mesh.position.z - z) > reach + 4) continue;
      const h = c.half;
      // (its body as three points along its length; its own half width is added to the strip)
      for (const k of [-0.8, 0, 0.8]) {
        const gap = aheadOnArc(x, z, fx, fz, curv, c.x + k * h.x * Math.sin(c.mesh.rotation.y), c.mesh.position.z + k * h.x * Math.cos(c.mesh.rotation.y), reach, half + h.z) - 0.2 * h.x;
        if (gap < out.gap) { out.gap = gap; out.speed = c.speed * (Math.sin(c.mesh.rotation.y) * fx + Math.cos(c.mesh.rotation.y) * fz); }
      }
    }
    return out;
  }

  /** A point (a driven car's front, middle or back, `r` across) pushed out of the traffic's cars. */
  pushOutOfCars(p: { x: number; z: number }, r: number, hit?: { x: number; z: number; dx: number; dz: number }) {
    let car: Car | null = null, most = 0;
    for (const c of this.cars) {
      if (c.hidden > 0 || c.mesh.scale.x < 0.5) continue;
      const h = c.half;
      if (Math.abs(c.x - p.x) > h.x + r || Math.abs(c.mesh.position.z - p.z) > h.x + r) continue;
      const x = p.x, z = p.z;
      if (!pushOutOfBox(p, r, c.x, c.mesh.position.z, c.mesh.rotation.y, h.x, h.z)) continue;
      const dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz;
      if (d <= most) continue;
      most = d;
      car = c;
      if (hit) { hit.x = p.x; hit.z = p.z; hit.dx = dx; hit.dz = dz; }
    }
    return car;
  }

  /** A car standing still at its full size. */
  private standing(c: Car) { return c.hidden <= 0 && !!c.whole && c.speed < 0.05; }

  /** A traffic car has the same climbable surfaces as a parked car of its model (a bus or a colectivo: read from its
   *  own mesh), read once and moved with it (carPieces); none for what is too tall to climb: that stays a wall. */
  private readDecks(c: Car) {
    if (c.decks) return;
    const pieces = c.model ? carLedges(c.model, c.x, c.mesh.position.z, c.mesh.rotation.y) : this.proceduralDecks(c);
    c.decks = { at: c.x, pieces, x: c.x, now: pieces };
  }

  /** Read the bus and colectivo's surfaces from their procedural meshes. */
  private proceduralDecks(c: Car) {
    const plan = new GroundPlan();
    plan.addBox(c.x, c.mesh.position.z, c.half.x * 2, c.half.z * 2, "car");
    return Ledges.build(c.mesh, plan).pieces;
  }

  /** The nearby cars' pieces at their current positions. */
  carPieces(x: number, z: number): Piece[] {
    if (!this.group.visible) return NO_PIECES;
    let out: Piece[] = NO_PIECES;
    for (const c of this.cars) {
      if (!c.whole || c.hidden > 0 || Math.abs(c.x - x) > 8 || Math.abs(c.mesh.position.z - z) > 7) continue;
      this.readDecks(c);
      const d = c.decks;
      if (!d?.pieces.length) continue;
      if (d.x !== c.x) { const dx = c.x - d.at; d.now = d.pieces.map((q) => ({ ...q, minX: q.minX + dx, maxX: q.maxX + dx })); d.x = c.x; }
      out = out.length ? out.concat(d.now) : d.now;
    }
    return out;
  }

  /** Cars without usable pieces keep their box collision. */
  resolvePlayer(p: THREE.Vector3, r: number) {
    for (const c of this.cars) {
      if (c.hidden > 0 || c.mesh.scale.x < 0.5 || (c.whole && c.decks?.pieces.length)) continue;
      const { x: hx, z: hz } = c.half;
      const cx = Math.max(c.x - hx, Math.min(p.x, c.x + hx)), cz = Math.max(c.mesh.position.z - hz, Math.min(p.z, c.mesh.position.z + hz));
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-9) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
        else p.z = p.z < c.mesh.position.z ? c.mesh.position.z - hz - r : c.mesh.position.z + hz + r;
      }
    }
  }
}

const NO_PIECES: Piece[] = [];
