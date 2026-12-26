// What every piece of the town's small life (animals, wind and smoke, bicycles and boats) gets to work with, and what it gives back.
import type * as THREE from "three";
import type { Folk, One } from "../folk";
import type { Tier } from "../materials";
import type { Field } from "../person";
import type { Stage } from "../stage";

export interface LifeKit { renderer: THREE.WebGLRenderer; tier: Tier; stage: Stage; /** where the files lie (".../real/"), and what shapes are called there ("bin"; "json" on the published sample page) */ at: string; ext?: string; field?: Field; /** the townspeople, once they are there */ folk(): Folk | null; /** how high the floor is */ ground(x: number, z: number): number; /** the game's own cars near the learner (their middle, heading, half length and width, speed), where it has any */ cars?(): readonly Box[]; /** the dogs the game's own passers-by lead: who holds the lead, where the dog is and what it does */ leads?(): readonly Leash[]; /** the finer sea near the learner, while it is there */ sea?(): { at(x: number, z: number): { y: number } } | null }
export interface Leash { visitor?: boolean; o: One | null; at: { x: number; z: number }; heading: number; sit: number; sniff: boolean; size: number; coat: number }
export interface Box { x: number; z: number; h: number; hl: number; hw: number; v: number }
/** One moment: where one looks from, where the learner is and how fast they go (m/s). */
export interface Now { dt: number; /** seconds since it began */ t: number; eye: THREE.Vector3; cam: THREE.PerspectiveCamera | null; me: THREE.Vector3; speed: number }
export interface Part { /** what is seen */ group: THREE.Object3D; /** what throws a shade near the learner (drawn with one plain material for all, stage.ts `moving`; bones and instances work, own shaders don't) */ shade?: THREE.Object3D; update(n: Now): void; dispose(): void }
