// What stands at the ends of the town's streets, for whoever walks there (ends.ts builds it).
import type { Ground } from "../play";
import { RU, base, floor, type P2 } from "./plan";
/** The lookout: its middle, its turn, half its length and width, how high its boards lie (over the road). */
export const MIRADOR = { x: -107, z: -7.5, rot: -Math.PI / 2, a: 2, b: 1.5, top: 0.5 };
/** Stone posts across the end of avenida Juárez (the way out for cars bends off before it: drive/exits.ts) (x, z): one goes round them. */
export const POSTS: P2[] = [[-109.15, -12.0], [-109.2, -10.3], [-109.15, -4.75], [-109.25, -3.6]];
/** What one can jump onto out there, as the game's own walls have it (world/mexican.ts): from x, z, to x, z, how high over the ground. */
const TOPS: [number, number, number, number, number][] = [[RU.x + RU.platform.x - RU.platform.w / 2, RU.z + RU.platform.z - RU.platform.w / 2, RU.x + RU.platform.x + RU.platform.w / 2, RU.z + RU.platform.z + RU.platform.w / 2, RU.platform.h], [RU.x + RU.platform.x + RU.platform.w / 2 - 0.65, RU.z + RU.platform.z + RU.platform.w / 2 + 0.05, RU.x + RU.platform.x + RU.platform.w / 2 + 0.25, RU.z + RU.platform.z + RU.platform.w / 2 + 0.95, 0.3], [RU.x + RU.w, RU.z + RU.n - 0.6, RU.x - 2.3, RU.z + RU.n, 0.41], [RU.x + 2.3, RU.z + RU.n - 0.6, RU.x + RU.e, RU.z + RU.n, 0.41]];
/** The ground out there for a jump's strength (play.ts `leap`): how high what lies ahead is. */
export const LEAPS: Ground = { resolve() {}, free: () => 1, room: () => 1, height: (x, z) => base(x, z), floor: (x, z) => { const t = TOPS.find((q) => x > q[0] && z > q[1] && x < q[2] && z < q[3]); return base(x, z) + (t ? t[4] : Math.max(0, floor(x, z) ?? 0)); } };
