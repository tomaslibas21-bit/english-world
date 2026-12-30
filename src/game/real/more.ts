// What a material is made of (materials.ts), and the ones that places add themselves. In a file of its own, so that whoever only builds shapes (town/worker.ts, beside the page) doesn't bring all
// materials along.
import type * as THREE from "three";
import type { Look } from "./materials";

export interface Def { surf: string; k?: number; metal?: number; rough?: number; env?: number; bump?: number; special?: "road" | "wall" | "ground" | "mark" | "sand" | "in" | "floor"; /** three colours of the room's go where the surface's masks say */ palette?: boolean; mural?: number; /** indoors: lines in the floor every so many metres, of brass or cut with a saw */ seams?: { m: number; of: "brass" | "saw" }; /** seen from both sides */ two?: boolean; /** large faces with a light map of their own: no look at the light over the ground (one picture less; more than 16 don't build on most computers and phones) */ whole?: boolean; /** what a place of its own adds to the shader (west/, grotto/): `alb` changes the colour \`alb\`, `rough` the roughness \`roughnessFactor\` (GLSL; \`vW\`: the point in the world, \`gH\`: the relief), `edit` anything else */ more?: { key: string; head?: string; alb?: string; rough?: string; edit?: (sh: THREE.WebGLProgramParametersWithUniforms, L: Look) => void } }
/** Materials of places outside the town (each place adds its own; the town never paints their surfaces). */
export const MORE: Record<string, Def> = {};
/** The town's own among them, kept apart: a room may bring a surface with the same name, and the town doesn't paint that one. */
export const OUT: Record<string, Def> = {};
