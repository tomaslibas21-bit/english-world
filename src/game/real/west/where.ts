// What stands at the ends of the town's streets, for whoever walks there. Maple Harbor has no lookout and no stone posts; what one can jump onto in Slate Cove is the game's own.
import type { Ground } from "../play";
import { base, type P2 } from "./plan";
export const MIRADOR = { x: 1e5, z: 1e5, rot: 0, a: 0.1, b: 0.1, top: 0 };
export const POSTS: P2[] = [];
export const LEAPS: Ground = { resolve() {}, free: () => 1, room: () => 1, height: (x, z) => base(x, z), floor: (x, z) => base(x, z) };
