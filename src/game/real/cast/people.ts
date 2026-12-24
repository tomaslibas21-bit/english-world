// What is different from person to person: the short list for the one method in cast.ts. Bodies and features are in
// tools/real/cast_people.py. Everybody as in their portrait (public/scenes-es/ref/cast/<id>.webp).
import type { Fabric } from "./wear";

export interface Face {
  /** in the light, as a photograph would show it */ skin: string;
  /** how much of the lines of age (0 to 1) */ age?: number; spots?: number; pores?: number; blush?: number; eyeline?: number;
  /** painted lips: colour, how much */ lips?: [string, number]; stubble?: [string, number];
  /** iris: its edge, its middle */ eyes?: [string, string]; teeth?: string; scalp?: string;
  brow?: { color?: string; thick?: number; arch?: number; high?: number; long?: number; tilt?: number }; lash?: number;
}
export interface Hair {
  style: "curls" | "wavy" | "long" | "bob" | "braid" | "short" | "side" | "curly" | "buzz" | "fringe" | "none"; color: string; /** the ends, and how many locks have them */ tips?: string; lights?: number; /** how much of it is white */ grey?: number; white?: string;
  /** metres */ long?: number; volume?: number; /** where it is parted: metres to her left */ part?: number; /** how far a curl goes round, and the length of one turn */ curl?: number; wave?: number; wide?: number; locks?: number; single?: number; /** how many of the front locks fall before the shoulders */ front?: number;
  /** the hair's edge: higher, further back at the temples */ /** how untidy the parting is (m); how many locks fall over the forehead */ mess?: number; fringe?: number; up?: number; back?: number; ground?: number; /** a cap or a scarf from this height on */ cover?: number; shine?: number; seed?: number;
}
/** What covers the upper body. Heights are on the shared body of 1.66 m (cast.py): waist 1.0, chest 1.2, shoulder 1.30, neck 1.40. */
export interface Top {
  color: string; cloth?: Fabric; /** how far the sleeves reach: 0 none, 1 the elbow, 2 the wrist */ sleeves?: number; /** a turned-up sleeve: how wide */ roll?: number; band?: number; puff?: number; strap?: number; loose?: number; creases?: number;
  /** where it ends (without it: tucked in) */ hem?: number; /** `v`: how low it opens in front */ neck?: { v?: number; wide?: number; r?: number; front?: number; back?: number; square?: [number, number]; scoop?: [number, number] };
  collar?: "camp" | "shirt" | "polo" | "none"; lapel?: number; placket?: "full" | "short"; buttons?: string; pockets?: { x: number; y: number; w?: number; h?: number; flap?: boolean }[];
}
export interface Bottom { style: "trousers" | "skirt"; color: string; cloth?: Fabric; top?: number; leg?: number; long?: number; flare?: number; deep?: number; wrap?: boolean; sash?: string; belt?: string; buckle?: string }
export interface Apron { color: string; cloth?: Fabric; /** the bib's width above and below, and how high */ bib?: [number, number, number]; waist?: number; long?: number; round?: number; /** where it is tied: metres to their left */ knot?: number; bow?: boolean }
export interface Wear { top?: Top; bottom?: Bottom; apron?: Apron; shoes?: string }
export interface Look { face: Face; hair: Hair; wear: Wear; /** how much they smile, how much their hands speak (0 to 1) */ nature?: { warm?: number; lively?: number }; /** what they do until you come */ work?: "wipe" | "type" }
export const PEOPLE: Record<string, Look> = {
  // Mariana, the café
  mia: { face: { skin: "#86533a", lips: ["#8a453c", 0.35], blush: 0.45, brow: { color: "#120c09", thick: 0.95, arch: 1.1 }, eyes: ["#140a05", "#4b2814"], lash: 1.1 },
    hair: { style: "curls", color: "#1f1612", long: 0.47, volume: 0.060, part: 0.014, mess: 0.10, fringe: 0.06, curl: 0.0080, wave: 0.044, wide: 0.0125, locks: 620, single: 1, front: 0.62, shine: 1 },
    wear: { top: { color: "#efe6d8", sleeves: 1.22, roll: 0.05, neck: { v: 1.215, wide: 0.060 }, collar: "camp", lapel: 0.075, placket: "full", loose: 1.2, creases: 1.5 }, bottom: { style: "trousers", color: "#353d4a" }, apron: { color: "#2c4a47", bib: [0.235, 0.33, 1.215], long: 0.55, knot: 0.095 }, shoes: "#2b2623" }, nature: { warm: 0.8, lively: 0.7 }, work: "wipe" },
};
