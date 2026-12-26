// The small games one plays in a room (barista, billiards, arcade), as far as their picture goes. The rules, words, scores
// and controls stay the game's own: it hands over what is going on (`Play`), a scene here draws it with the room.
import type * as THREE from "three";
import type { Folk } from "../folk";
import type { Hero } from "../hero";
import type { Tier } from "../materials";
import type { Actor } from "../rooms/inside";
import type { RoomStage } from "../rooms/room";
import type { Talkers } from "../rooms/talkers";
import type { ArcadeView } from "../../arcade/mode";
import type { BaristaView } from "../../barista/mode";
import type { BilliardsView } from "../../billiards/mode";
import type { GoFishView } from "../../gofish/mode";
import type { KaraokeView } from "../../karaoke/mode";
import type { GymScene } from "../../gym/drawn";
import type { ReadingView } from "./reading";

/** What is being played: `now` is what that game tells (null: it is only offered, or about to begin). */
export type Play = { id: "gofish"; now: GoFishView | null } | { id: "barista"; now: BaristaView | null } | { id: "billiards"; now: BilliardsView | null } | { id: "arcade"; now: ArcadeView | null } | { id: "karaoke"; now: KaraokeView | null } | { id: "gym"; now: GymScene | null } | { id: "reading"; now: ReadingView | null };
export type PlayId = Play["id"];
/** What a scene has to work with. */
export interface Stage { r: THREE.WebGLRenderer; tier: Tier; at: string; room: RoomStage; hero: Hero; /** those one talks to in this room */ cast: Talkers; time: { value: number }; /** the guests */ folk?: Folk | null }
export interface Frame<N> { dt: number; /** the first picture after something else */ fresh: boolean; now: N; /** the game's own camera; a scene may take another */ cam: THREE.PerspectiveCamera; size: THREE.Vector2; actors: Actor[]; /** with the first picture: the camera of the one before it */ from?: THREE.PerspectiveCamera }
/** How the film looks at it: what is sharp (m from the eye, 0: all), how strongly the rest is not. */
export interface Lens { focus?: number; aperture?: number; /** how far the eye closes (1: as the room has it): from high above, where a lamp lights all one sees */ stop?: number }
export interface Scene<N = unknown> {
  /** done when the first picture can be drawn; more may follow meanwhile */ ready: Promise<void>;
  /** the game begins, and is over */ enter(): void; leave(): void;
  /** before each picture: moves everything, places the learner and the camera. Whom of the room's people it moves itself: see `own` */ update(f: Frame<N>): Lens | void;
  /** people of the room the scene moves by itself */ readonly own?: ReadonlySet<string>;
  /** whose feet touch the floor where: x, z, turn, sitting (for the soft shade under them) */ feet?(): [number, number, number, boolean][];
  /** true while the scene draws the shade under the learner's feet by itself */ readonly mine?: boolean;
  /** once everybody's own shade is drawn, right before the picture */ shades?(): void;
  /** the camera and the learner go back to the walk softly */ readonly soft?: boolean;
  /** before each picture in which this game is not played: what goes on by itself */ idle?(): void;
  /** which of the room's guests may stay where they are */ keep?(x: number, z: number): boolean;
  dispose(): void;
}
