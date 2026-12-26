// What a car of the realistic look is to whoever draws with it: the town's traffic, the ride through the town, the taxi, the
// desert road, and the people who sit in it. A car's own room is the game's: the wheels stand on y 0, z is ahead, x is to
// its left (the driver's side), metres, the middle of the car at 0. The shapes: garage.ts, tools/real/cars.py.
import type * as THREE from "three";
import type { V3 } from "../kit";

/** A place to sit. `hip`: the middle between the hip joints; `lean`: how far the back lies back (radians); `floor`: how high the heels stand. */
export interface Seat { hip: V3; lean: number; floor: number }
export interface Cockpit {
  driver: Seat; passenger: Seat; /** the bench behind: left, right (none in a pickup) */ back: Seat[];
  /** the steering wheel: its middle, how far it is across to the middle of its rim, how far it is tipped (0: upright like a clock, a quarter turn: flat like a table), how thick the rim is */
  wheel: { at: V3; r: number; tilt: number; rim: number };
  /** where the balls of the feet rest: on the pedals (right foot, left foot) and against the floor before the passenger */
  gas: V3; rest: V3;
  /** the top of the driver's door beside the elbow (the passenger's: x turned round), the mirror over the windscreen */
  door: V3; hinge?: V3; mirror: V3;
}
/** How it is driven just now. `v`: metres a second ahead (less than 0: back); `steer`: -1 (right) to 1 (left); `brake`: the lamps at the back; `lights`: 0 to 1. */
export interface Going { v: number; steer: number; brake?: boolean; lights?: number; /** -1 the right side blinks, 1 the left, 2 both */ blink?: number }
export interface RealCar {
  model: string; /** the whole car; put it where the game's car is, turned as that is */ root: THREE.Group;
  /** what sways on the springs (body, seats, whoever sits in it: add them here); the wheels stay on the road */ body: THREE.Group;
  /** the steering wheel's own frame: it turns about its z */ wheel: THREE.Object3D;
  cockpit: Cockpit; /** half its length, half its width, how high it is */ size: V3; roofed: boolean; tris: number;
  /** turns the wheels and the steering wheel, lights the lamps */ go(dt: number, g: Going): void;
  paint(c: THREE.ColorRepresentation): void; dispose(): void;
  /** A second paint above this height, on this car alone. */
  band?(above: number, color: THREE.ColorRepresentation): void;
  /** Come into the picture softly, using the same grain as a change of detail. */
  fade?(k: number): void;
  // (what the real ones can do besides; the stand-ins can't)
  /** front left, front right, back left, back right: free to be moved up and down (`position.y`); what turns is inside */ wheels?: THREE.Object3D[];
  /** where it stands: the axles' z, half the track, the wheels' radius */ stands?: { front: number; back: number; side: number; r: number };
  /** the shades under it: each tyre's own on the ground right under it (`spot`: how far that lies over the plane the wheels stand on, `lift`: how far the wheel is off it), the floor's laid over a kerb or a hump where it stands on one (`over`: the ground over that plane at a place of the car's own) */ shades?(spot: readonly number[], lift: readonly number[], over: ((x: number, z: number) => number) | null): void;
  /** a front door, 1 the left one, open 0 to 1 (a bus: -1, the two for the passengers) */ door?(side: 1 | -1, open: number): void;
  /** pushed in at `at` (the car's own room) along `dir`, `k` 0 to 1 how hard, `scrape`: how much paint goes; lamps there break */ dent?(at: V3, dir: V3, k: number, scrape?: number): void; heal?(): void;
  /** how far the camera is: further off it is drawn with less */ lod?(d: number, /** a cut of the film: at once, nothing dissolves */ cut?: boolean): void;
  /** a light closed shape of it, for shadows (it already throws one) */ shade?: THREE.BufferGeometry;
  /** what makes it this one car (0 to 1: its scratches, its plate, a taxi's number, what lies in it), how dusty, how old: as the town's parked ones have them (fleet.ts `lookOf`) */ own?(seed: number, dust: number, age: number): void;
  /** how old and dusty, 0 to 1 */ wear?(age: number, dust: number): void;
}
/** Which of our models stands for one of the game's cars (its mesh there) and how it is painted: the town's cars say it (drive/fleet.ts), the desert road asks. */
export interface Worn { model: string; paint: string }
export const wornBy = (mesh: THREE.Object3D): Worn | undefined => mesh.userData.worn as Worn | undefined;
/** `convertible` and the game's own names: sedan, taxi, hatchback, suv, pickup, van, delivery ... */
export interface Garage { make(model: string, paint: THREE.ColorRepresentation, inside?: THREE.ColorRepresentation): RealCar; dispose(): void }
/** The convertible's places (the game's CAR_SEATS and steering wheel, rides/shapes.ts, in this look's sizes). */
export const CONVERTIBLE: Cockpit = {
  driver: { hip: [0.4, 0.56, -0.28], lean: 0.36, floor: 0.27 }, passenger: { hip: [-0.4, 0.56, -0.28], lean: 0.36, floor: 0.27 },
  back: [{ hip: [0.36, 0.58, -1.0], lean: 0.3, floor: 0.29 }, { hip: [-0.36, 0.58, -1.0], lean: 0.3, floor: 0.29 }],
  wheel: { at: [0.4, 0.955, 0.14], r: 0.2, tilt: 0.52, rim: 0.013 }, gas: [0.29, 0.4, 0.62], rest: [-0.4, 0.38, 0.6], door: [0.82, 0.93, -0.2], mirror: [0, 1.27, 0.44],
};
