// What stands at the ends of the town's streets, for whoever walks there (ends.ts builds it).
import type { P2 } from "./plan";
/** The lookout: its middle, its turn, half its length and width, how high its boards lie (over the road). */
export const MIRADOR = { x: -107, z: -7.5, rot: -Math.PI / 2, a: 2, b: 1.5, top: 0.5 };
/** Stone posts across the end of avenida Juárez (the way out for cars bends off before it: drive/exits.ts) (x, z): one goes round them. */
export const POSTS: P2[] = [[-109.15, -12.0], [-109.2, -10.3], [-109.15, -4.75], [-109.25, -3.6]];
