// What is different from person to person: the short list for the one method in cast.ts. Bodies and features are in
// tools/real/cast_people.py. Everybody as in their portrait (public/scenes-es/ref/cast/<id>.webp).
import type { Extra } from "./extras";
import type { Stand } from "./life";
import type { Yarn } from "./prints";
import type { Fabric } from "./wear";

export interface Face {
  /** in the light, as a photograph would show it */ skin: string; /** their loose hair is a picture of its own (relief.ts): what grows at the hairline lies in its shade */ under?: boolean; /** there is a sheet of how the light lies on them in a photograph of their talk (ID-light.webp, tools/real/head_light.py) */ lit?: boolean;
  /** how much of the lines of age (0 to 1) */ age?: number; spots?: number; pores?: number; blush?: number; eyeline?: number;
  /** painted lips: colour, how much */ lips?: [string, number]; stubble?: [string, number];
  /** iris: its edge, its middle */ eyes?: [string, string]; teeth?: string; scalp?: string;
  beard?: { style: "moustache" | "beard" | "goatee"; color: string; grey?: number; white?: string; long?: number; full?: number; curl?: number }[];
  brow?: { color?: string; thick?: number; /** how dense */ full?: number; arch?: number; /** mm */ high?: number; gap?: number; long?: number; tilt?: number }; lash?: number; /** the iris (share of the ball's radius); the teeth's size */ iris?: number; bite?: number;
  /** for heads after photo-like pictures (photo.ts): the iris' edge, its middle, its rays; how wide it is (mm) */ irises?: [string, string, string]; wide?: number; /** whose hands: "woman", "man" or "old" */ hands?: string;
}
export interface Hair {
  style: "curls" | "wavy" | "long" | "bob" | "braid" | "tail" | "short" | "side" | "slick" | "curly" | "buzz" | "fringe" | "none"; color: string; /** the ends, and how many locks have them */ tips?: string; lights?: number; /** how much of it is white */ grey?: number; white?: string; /** one white lock: metres from the middle */ streak?: number;
  /** metres */ long?: number; volume?: number; /** where it is parted: metres to her left */ part?: number; /** the side (1: her left) where it lies behind the ear, off the cheek */ tuck?: 1 | -1; /** how far a curl goes round, and the length of one turn */ curl?: number; wave?: number; wide?: number; locks?: number; single?: number; /** how many of the front locks fall before the shoulders */ front?: number;
  /** a braid: over which shoulder (1 their left), how thick (m), how full on the head, its tie, how many hairs are loose by the face */ over?: 1 | -1; thick?: number; full?: number; tie?: string; bow?: boolean; loose?: number; /** how low it sweeps over the temples */ dip?: number; /** how loosely it is drawn back, with locks by the face (0 to 1) */ easy?: number; /** short hair: how long at the sides (share of the top) */ fade?: number; /** short curls: how many turns */ turns?: number;
  /** the hair's edge: higher, further back at the temples */ /** how untidy the parting is (m); how many locks fall over the forehead */ mess?: number; fringe?: number; up?: number; back?: number; ground?: number; /** a cap or a scarf from this height on */ cover?: number; shine?: number; seed?: number; /** long loose hair whose locks were hung beforehand (cast_hair.py): `<id>-hair.bin`; how many flat plies a lock has */ hung?: boolean; /** the same on bands that wear pictures of real locks (hair_cards.py) */ bands?: boolean; /** … or in curls of their own shape (curls.ts) */ curled?: boolean; /** … or just as it is in their photo-like views (relief.ts) */ seen?: boolean; plies?: number;
}
/** What covers the upper body. Heights are on the shared body of 1.66 m (cast.py): waist 1.0, chest 1.2, shoulder 1.30, neck 1.40. */
export interface Top {
  color: string; cloth?: Fabric; /** how far the sleeves reach: 0 none, 1 the elbow, 2 the wrist */ sleeves?: number; /** a turned-up sleeve: how wide */ roll?: number; band?: number; puff?: number; strap?: number; loose?: number; creases?: number;
  /** where it ends (without it: tucked in) */ hem?: number; /** `v`: how low it opens in front */ neck?: { v?: number; wide?: number; r?: number; front?: number; back?: number; square?: [number, number]; scoop?: [number, number] };
  collar?: "camp" | "shirt" | "polo" | "stand" | "none"; /** a sewn band round the neck instead */ rib?: number; /** thin straps: how far from the middle, from which height */ cords?: [number, number]; lapel?: number; /** how long a collar's points are */ points?: number; placket?: "full" | "short"; buttons?: string; pockets?: { x: number; y: number; w?: number; h?: number; flap?: boolean }[];
  /** buttoned twice, as cooks wear it: how far the rows are from the middle, at which heights */ double?: { x: number; ys: number[]; color?: string };
  /** rows of narrow pleats, metres from the middle */ pleats?: number[]; /** printed cloth: its colours, the ground first */ print?: ["flowers" | "plaid" | "stripe", string[]];
  /** flowers sewn round the neck: how wide, from which height, how high; the opening in it */ sewn?: { at: [number, number, number]; hole?: [number, number]; yarn?: Partial<Yarn> }; /** sewn vines beside a slit: thread, buds */ vine?: [string, string];
}
/** Worn over the top. `open`: how wide at the neck, down to which height it narrows, how wide from there on (metres each side). */
export interface Over {
  color: string; cloth?: Fabric; sleeves?: number; roll?: number; hem?: number; open?: [number, number, number]; round?: number; neck?: Top["neck"]; loose?: number; creases?: number; waist?: number; lapel?: number; collar?: "shirt"; band?: number;
  buttons?: [number[], string, number?]; pockets?: { x: number; y: number; w?: number; h?: number; flat?: boolean; flap?: boolean; puff?: number; one?: 1 | -1 }[]; /** over the apron too */ last?: boolean;
}
export interface Bottom { style: "trousers" | "skirt"; color: string; /** made for sport: a broad band at the waist, seams down the legs, folds behind the knees and at the hip */ gym?: boolean; cloth?: Fabric; top?: number; leg?: number; /** shorts: how high they end */ knee?: number; long?: number; flare?: number; deep?: number; wrap?: boolean; sash?: string; belt?: string; buckle?: string }
export interface Apron { color: string; cloth?: Fabric; /** the bib's width above and below, and how high */ bib?: [number, number, number]; waist?: number; long?: number; round?: number; /** where it is tied: metres to their left */ knot?: number; bow?: boolean }
export interface Wear { /** top and apron were hung beforehand (cast_wear.py): `<id>-wear.bin` */ draped?: boolean; top?: Top; bottom?: Bottom; over?: Over; apron?: Apron; /** "": barefoot */ shoes?: string; /** trainers instead of leather shoes: the sole's colour, the stripes', the laces' */ sport?: [string, string, string]; with?: Extra[] }
export interface Look { /** whose body and features they have (`<id>.bin`), if not their own */ body?: string; face: Face; hair: Hair; wear: Wear; /** how much they smile, how much their hands speak (0 to 1) */ nature?: { warm?: number; lively?: number; /** how much of the smile shows the teeth, and how far the mouth opens for it */ beam?: number; laugh?: number; wake?: number }; /** what they do until you come */ work?: "wipe" | "type" | null; /** a mug of their own on the counter, their hand round it: its colour, its rim's */ holds?: [string, string]; /** what the hands of whoever stands free do; what they hold (its colour); by which arm (1 the left one) */ stand?: Stand; thing?: ["menus" | "board" | "folder" | "pad" | "cup", string?]; side?: 1 | -1 }

/** What eyes, lashes and teeth are like if nothing else is said (`face`). */
const WOMEN: Partial<Face> = { iris: 0.55, lash: 1.2, eyeline: 1.15, bite: 1.08 }, MEN: Partial<Face> = { iris: 0.525, lash: 0.9, bite: 1.05 };
export const features = (l: Look, man: boolean): Face => ({ ...(man ? MEN : WOMEN), ...l.face });

// ---- what several people share, so that each one's own list stays short
const curls = (color: string, o: Partial<Hair> = {}): Hair => ({ style: "curls", color, long: 0.36, volume: 0.050, part: 0.012, mess: 0.08, fringe: 0.05, curl: 0.0080, wave: 0.046, wide: 0.0115, locks: 640, single: 1, front: 0.6, ...o });
const wavy = (color: string, o: Partial<Hair> = {}): Hair => ({ style: "wavy", color, long: 0.60, volume: 0.026, part: 0.016, mess: 0.02, curl: 0.0110, wave: 0.125, wide: 0.0185, locks: 700, single: 2, front: 0.7, ...o });
const long = (color: string, o: Partial<Hair> = {}): Hair => ({ style: "long", color, long: 0.60, volume: 0.011, part: 0.006, wide: 0.0250, locks: 640, single: 3, front: 0.6, ...o });
const braid = (color: string, o: Partial<Hair> = {}): Hair => ({ style: "braid", color, long: 0.42, part: 0.006, thick: 0.0205, full: 1.1, over: -1, locks: 420, wide: 0.021, loose: 4, curl: 0.0040, wave: 0.100, ...o });
const lady = (color: string, o: Partial<NonNullable<Face["brow"]>> = {}) => ({ color, arch: 1, full: 1, ...o, thick: (o.thick ?? 0.95) * 1.36 }), man = (color: string, o: Partial<NonNullable<Face["brow"]>> = {}) => ({ color, full: 1, ...o, thick: (o.thick ?? 1.15) * 1.22 });
/** a shirt with a collar: open at the neck, tucked in */
const shirt = (color: string, o: Partial<Top> = {}): Top => ({ color, sleeves: 1.9, band: 0.045, loose: 1.1, creases: 1.1, neck: { v: 1.278, wide: 0.045, r: 0.067, front: 1.352 }, collar: "shirt", placket: "full", ...o });
const rolled = (color: string, o: Partial<Top> = {}): Top => shirt(color, { sleeves: 1.24, band: undefined, roll: 0.048, creases: 1.3, ...o });
const short = (color: string, o: Partial<Top> = {}): Top => shirt(color, { sleeves: 0.70, band: 0.024, collar: "camp", lapel: 0.050, ...o });
const polo = (color: string, o: Partial<Top> = {}): Top => ({ color, cloth: "knit", sleeves: 0.62, band: 0.020, loose: 1.0, creases: 0.9, neck: { v: 1.275, wide: 0.040 }, collar: "polo", placket: "short", buttons: "#5a4a58", ...o });
const guayabera = (color: string, o: Partial<Top> = {}): Top => short(color, { cloth: "linen", neck: { v: 1.300, wide: 0.040, r: 0.064, front: 1.356 }, hem: 0.86, loose: 1.4, band: 0.028, pleats: [-0.080, 0.080], pockets: [{ x: 0.094, y: 1.165, w: 0.086, h: 0.10 }, { x: -0.094, y: 1.165, w: 0.086, h: 0.10 }], ...o });
/** the breast pockets of a uniform */
const two = [{ x: 0.090, y: 1.155, w: 0.094, h: 0.105, flap: true }, { x: -0.090, y: 1.155, w: 0.094, h: 0.105, flap: true }];
const trousers = (color: string, belt?: string, o: Partial<Bottom> = {}): Bottom => ({ style: "trousers", color, belt, ...o });
const blazer = (color: string, o: Partial<Over> = {}): Over => ({ color, cloth: "twill", sleeves: 1.93, hem: 0.83, open: [0.055, 1.08, 0.050], lapel: 0.058, waist: 0.36, pockets: [{ x: 0.112, y: 0.925, w: 0.105, flat: true }], ...o });
const coat = (color: string, o: Partial<Over> = {}): Over => ({ color, cloth: "cotton", sleeves: 1.93, hem: 0.52, open: [0.045, 1.06, 0.052], lapel: 0.062, loose: 1.3, waist: 0.6, pockets: [{ x: 0.112, y: 0.90, w: 0.125, h: 0.15 }, { x: 0.100, y: 1.165, w: 0.088, h: 0.10, one: 1 }], ...o });
const studs = { kind: "earrings", style: "stud" } as const, hoops = { kind: "earrings", style: "hoop" } as const, card = (name: string, y = 1.11) => ({ kind: "lanyard", name, y, color: "#1f5a63" }) as const, tag = (name: string, x = 0.088, y = 1.232) => ({ kind: "tag", name, x, y }) as const;
const BLUE: [string, string] = ["#26343c", "#6f8f9a"], GREEN: [string, string] = ["#2c3323", "#7d8a55"], LIGHT: [string, string] = ["#2a1509", "#8a5628"];

export const PEOPLE: Record<string, Look> = {
  // Mariana, the café
  mia: { face: { skin: "#c89474", irises: ["#140e0a", "#2b1e15", "#36281b"], wide: 11.9, lash: 1.0, lit: true },
    hair: { style: "curls", hung: true, bands: true, seen: true, color: "#110f0f", tips: "#454040", ground: 1 },
    wear: { draped: true, top: { color: "#efe6d8", sleeves: 1.22, roll: 0.05, neck: { v: 1.215, wide: 0.060 }, collar: "camp", lapel: 0.075, placket: "full", loose: 1.2, creases: 1.5 }, bottom: trousers("#353d4a"), apron: { color: "#2e3f37", bib: [0.235, 0.33, 1.215], long: 0.55, knot: 0.095 }, shoes: "#2b2623", with: [{ ...hoops, size: 0.60, color: "#c4a05a" }] }, nature: { warm: 0.75, lively: 0.7, beam: 0, laugh: 0, wake: 0.10 }, work: "wipe", holds: ["#e9e0cf", "#2f5a4c"] },
  // Lucía, at the restaurant's door
  marco_host: { face: { skin: "#96623f", lips: ["#8f4038", 0.45], blush: 0.45, brow: lady("#17110d", { thick: 1.38, arch: 1.15, long: -0.2 }) },
    hair: { style: "braid", hung: true, color: "#17100d", tips: "#1f1713", curl: 0.006, wave: 0.075, single: 6, tie: "#5a1828" },
    wear: { draped: true, top: { color: "#741f33", sleeves: 0.72, loose: 1.5, creases: 1.3, puff: 0.15, neck: { square: [0.086, 1.288] }, sewn: { at: [0.335, 1.205, 0.165], hole: [0.53, 0.47], yarn: { ground: "#671b2e" } } }, bottom: { style: "skirt", color: "#1f4d57", wrap: true, sash: "#1f4d57", long: 0.20, flare: 0.06 }, shoes: "#5a3a26", with: [{ kind: "earrings", style: "disc", size: 1.05 }] }, nature: { warm: 0.85, lively: 0.75, beam: 0.62, laugh: 0.27 }, stand: "board", side: -1, thing: ["menus", "#5a1f2b"] },
  // Luis, the waiter
  marco: { face: { skin: "#a8724c", blush: 0.2, brow: man("#17110d", { thick: 1.25 }), stubble: ["#1a1512", 0.18], lash: 0.9 },
    hair: { style: "curly", hung: true, color: "#15100e", tips: "#1d1512", curl: 0.0078, wave: 0.032, single: 6 },
    wear: { draped: true, top: short("#f3f1ec", { cloth: "linen", band: 0.028, loose: 1.35, creases: 1.2, neck: { v: 1.262, wide: 0.050 }, pleats: [-0.070, 0.070], pockets: [{ x: 0.092, y: 1.165, w: 0.082, h: 0.095 }] }), bottom: trousers("#26262c"), apron: { color: "#232327", long: 0.50, knot: 0.105 }, shoes: "#1d1a19" }, nature: { warm: 0.8, lively: 0.7, beam: 0.95 }, stand: "pad", thing: ["pad", "#2a2320"] },

  // ================================================================ behind a counter
  // Valeria, the clothes shop
  chloe: { face: { skin: "#d9a582", lips: ["#b8544a", 0.45], blush: 0.6, brow: lady("#5a3a22", { thick: 0.9 }), eyes: LIGHT, lash: 1.15 },
    hair: long("#5e4632", { tips: "#ab8a62", lights: 0.70, part: 0.004, volume: 0.016, curl: 0.004, wave: 0.30, front: 0.75 }),
    wear: { top: { color: "#dc9390", cloth: "silk", sleeves: 1.86, band: 0.030, puff: 0.75, loose: 1.3, creases: 1.2, neck: { v: 1.215, wide: 0.034 }, collar: "stand", placket: "full", buttons: "#d79a94", vine: ["#7a4a44", "#f3e6d2"] }, bottom: trousers("#24443f"), shoes: "#6b4a3a", with: [hoops, tag("Valeria")] }, nature: { warm: 0.85, lively: 0.7, beam: 0.9 }, work: "type" },
  // Don Héctor, the pharmacist
  okafor: { face: { skin: "#865537", age: 0.45, blush: 0.15, brow: man("#2b2624"), stubble: ["#4a4644", 0.25], beard: [{ style: "goatee", color: "#6e6a66", grey: 0.62, long: 0.006 }] },
    hair: { style: "buzz", color: "#4c4845", grey: 0.45, white: "#b9b5b0", long: 0.006 },
    wear: { top: shirt("#93bbe8", { sleeves: 1.9, neck: { v: 1.290, wide: 0.050 } }), bottom: trousers("#26344a", "#17171a"), over: coat("#f0f0ee"), shoes: "#2a211c", with: [{ kind: "glasses", style: "square" }, tag("Héctor", 0.096, 1.200)] }, nature: { warm: 0.6, lively: 0.45, beam: 0 }, work: "type" },
  // Ricardo, the bank
  aaron: { face: { skin: "#b57c52", blush: 0.25, brow: man("#1b1310", { thick: 1.2 }), lash: 0.9 }, hair: { style: "side", hung: true, color: "#1d1410", tips: "#2a1d16", curl: 0.0016, wave: 0.09, single: 6 },
    wear: { top: shirt("#c3dcf2", { neck: {} }), bottom: trousers("#22304a", "#1b1a1d"), shoes: "#2a1f19", with: [{ kind: "tie", color: "#22355a" }, tag("Ricardo", 0.100, 1.235)] }, nature: { warm: 0.75, lively: 0.55, beam: 0.9 }, work: "type" },
  // Gloria, the post office
  gloria: { face: { skin: "#87583a", age: 0.3, lips: ["#a04438", 0.5], blush: 0.35, brow: lady("#2a2220") }, hair: curls("#2b2725", { grey: 0.30, white: "#96908b", long: 0.36, volume: 0.052, curl: 0.0086, wave: 0.050, front: 0.55, locks: 720 }),
    wear: { top: short("#4c7cbc", { pockets: [{ x: 0.092, y: 1.165, w: 0.088, h: 0.10 }], buttons: "#3c5f96" }), bottom: trousers("#26375a", "#26375a", { buckle: "#7f8894" }), shoes: "#22242c", with: [{ kind: "glasses", style: "cat", color: "#8e2220" }, { kind: "earrings", style: "stud", color: "#e9e2d4" }, tag("Gloria", 0.095, 1.262)] }, nature: { warm: 0.8, lively: 0.65, beam: 0.9 }, work: "type" },
  // Fernanda, the hotel's reception
  olivia: { face: { skin: "#c08d69", irises: ["#1a130d", "#3d2c1e", "#4d3825"], wide: 11.7, lash: 1.0, lit: true }, hair: { style: "curls", hung: true, bands: true, seen: true, color: "#1b1310", tips: "#4a3120", ground: 1 },
    wear: { top: { color: "#f3ead8", cloth: "silk", sleeves: 0, neck: { v: 1.195, wide: 0.048 }, placket: undefined, loose: 1.1 }, bottom: trousers("#1f4557"), over: blazer("#215064"), shoes: "#2a2420", with: [{ kind: "earrings", style: "stud", color: "#f4efe6", size: 1.3 }, tag("Fernanda", 0.104, 1.222)] }, nature: { warm: 0.65, lively: 0.6, laugh: 0, wake: 0.10 }, work: "type" },
  // Don Chuy, the visitors' centre
  chuck: { face: { skin: "#a56a43", age: 0.75, spots: 0.4, blush: 0.4, brow: man("#6b635c", { thick: 1.3 }), scalp: "#a56a43", beard: [{ style: "moustache", color: "#dcd7cf", long: 0.016, full: 1.3 }] }, hair: { style: "fringe", color: "#dcd7cf", long: 0.046, volume: 0.95, locks: 1500, ground: 0.35 },
    wear: { top: guayabera("#efe6d2", { hem: 0.88, pockets: undefined }), bottom: trousers("#3a3a3c"), over: { color: "#5f6a45", cloth: "twill", sleeves: 0, hem: 0.945, open: [0.022, 1.10, 0.066], loose: 1.2, pockets: [{ x: 0.118, y: 1.185, w: 0.076, h: 0.085, flap: true, puff: 0.007 }, { x: 0.122, y: 1.035, w: 0.092, h: 0.115, flap: true, puff: 0.009 }] }, shoes: "#4a3a2c", with: [{ kind: "glasses", style: "round", color: "#2a211b" }] }, nature: { warm: 0.9, lively: 0.8, beam: 0.9 }, work: "type" },
  // Iván, the museum's tickets
  ben: { face: { skin: "#ab744c", blush: 0.15, brow: man("#15100d", { thick: 1.3 }), beard: [{ style: "moustache", color: "#1d1613", long: 0.005, full: 0.35 }] }, hair: { style: "short", color: "#1b1512", long: 0.030, fade: 0.16, volume: 0.70, up: -0.004 },
    wear: { top: polo("#5e3458", { buttons: "#4a2846" }), bottom: trousers("#2c2c34"), shoes: "#26221f", with: [card("Iván", 1.10)] }, nature: { warm: 0.6, lively: 0.6, beam: 0.05 }, work: "type" },
  // Don Raúl, the bus station's tickets
  walter: { face: { skin: "#c08a63", age: 0.85, spots: 0.35, blush: 0.35, brow: man("#8a847e"), beard: [{ style: "moustache", color: "#a29c95", grey: 0.35, long: 0.011, full: 1.05 }] }, hair: { style: "side", color: "#a39d97", grey: 0.4, white: "#cfcac4", long: 0.056, volume: 0.42, back: 0.006 },
    wear: { top: short("#f1f0ec", { collar: "shirt", neck: { v: 1.290, wide: 0.050 }, loose: 1.2 }), bottom: trousers("#3d454d"), over: { color: "#5c2028", cloth: "knit", sleeves: 0, hem: 0.955, neck: { v: 1.205, wide: 0.064, r: 0.072, front: 1.345, back: 1.385 }, band: 0.016 }, shoes: "#3a2a20", with: [{ kind: "glasses", style: "round", color: "#6b5a44", wide: 0.0235 }, tag("Raúl", 0.080, 1.215)] }, nature: { warm: 0.75, lively: 0.4, beam: 0.05 }, work: "type" },
  // Itzel, the airport's baggage
  priya: { face: { skin: "#8f5c3c", lips: ["#9a4238", 0.45], blush: 0.4, brow: lady("#100b09", { thick: 1.05 }), lash: 1.2 }, hair: long("#14100f", { long: 0.66, shine: 1.35, part: 0.003, volume: 0.013 }),
    wear: { top: { color: "#cf5140", cloth: "cotton", sleeves: 0.62, loose: 1.3, neck: { v: 1.225, wide: 0.050 }, collar: "camp", lapel: 0.060 }, bottom: trousers("#23454f"), shoes: "#3a2a22", with: [{ kind: "earrings", style: "hoop", color: "#b9bcc2", size: 0.75 }, card("Itzel", 1.09)] }, nature: { warm: 0.85, lively: 0.75, beam: 0.9 }, work: "type" },
  // Emilio, the airline's check-in
  kevin: { face: { skin: "#a87045", blush: 0.2, brow: man("#1a120e", { thick: 1.25 }), stubble: ["#1a1512", 0.10] }, hair: { style: "side", color: "#2a1c15", long: 0.068, volume: 0.36, curl: 0.004, fade: 0.50 },
    wear: { top: shirt("#f2f1ed", { neck: {} }), bottom: trousers("#22304d"), over: blazer("#263a60", { open: [0.060, 1.10, 0], waist: 0.55, buttons: [[1.080, 0.985], "#c99a4a", 0.004] }), shoes: "#2a1d16", with: [{ kind: "tie", color: "#dca042", long: 1.09 }, tag("Emilio", 0.104, 1.228)] }, nature: { warm: 0.8, lively: 0.6, beam: 0.9 }, work: "type" },
  // Daniela, the gate
  nina: { face: { skin: "#dba888", lips: ["#b5524c", 0.45], blush: 0.6, brow: lady("#4a2f1f"), eyes: LIGHT, lash: 1.1 }, hair: braid("#5f3f29", { tips: "#8a5d3a", lights: 0.3, long: 0.40, tie: "#d99a35", bow: true }),
    wear: { top: { color: "#f3f1ea", sleeves: 0, neck: { scoop: [0.070, 1.270] } }, bottom: trousers("#26365a"), over: blazer("#2a3d64", { open: [0.052, 1.08, 0], buttons: [[1.060, 0.975], "#22304e", 0.004] }), shoes: "#22242c", with: [{ kind: "scarf", color: "#dc9b3c", side: 1 }, { kind: "earrings", style: "stud", color: "#efe9dc" }, tag("Daniela", 0.106, 1.205)] }, nature: { warm: 0.8, lively: 0.6, beam: 0.9 }, work: "type" },
  // Andrés, the car rental
  jake: { face: { skin: "#dba785", blush: 0.5, brow: man("#6a4226", { thick: 1.05 }), eyes: LIGHT, stubble: ["#7a5030", 0.10] }, hair: { style: "side", color: "#543c29", tips: "#86654a", lights: 0.4, long: 0.060, fade: 0.45, volume: 0.42, part: -0.02, curl: 0.003 },
    wear: { top: polo("#1f5d68", { buttons: "#184a53" }), bottom: trousers("#b99c74", "#4a3426"), shoes: "#5a4230", with: [tag("Andrés", 0.090, 1.215)] }, nature: { warm: 0.8, lively: 0.6, beam: 0.95 }, work: "type" },
  // Paco, the corner shop
  tienda: { face: { skin: "#a06a43", blush: 0.2, brow: man("#14100e", { thick: 1.15 }) }, hair: { style: "side", color: "#17161a", long: 0.056, volume: 0.30, fade: 0.45, up: -0.004 },
    wear: { top: polo("#bd2e25", { buttons: "#a2261f" }), bottom: trousers("#26344c", "#26344c"), shoes: "#26221f", with: [{ kind: "tag", name: "Paco", x: 0.086, y: 1.225, edge: "#d8d4cc" }] }, nature: { warm: 0.6, lively: 0.55, beam: 0.05 }, work: "type" },
  // Officer Reyes, the police station
  reyes: { face: { skin: "#7f5133", blush: 0.12, brow: man("#130e0c", { thick: 1.25 }), stubble: ["#14100e", 0.18], beard: [{ style: "moustache", color: "#171210", long: 0.009, full: 0.85 }] }, hair: { style: "buzz", color: "#181310", long: 0.007, up: -0.004 },
    wear: { top: short("#2b3c5e", { band: undefined, loose: 1.0, pockets: two, buttons: "#22304c" }), bottom: trousers("#283654", "#17181c", { buckle: "#9aa0a8" }), shoes: "#17161a", with: [{ kind: "patch", color: "#3a4a6c" }, { kind: "boards", color: "#24324f" }, { kind: "shield", x: 0.090, y: 1.256 }, { kind: "tag", name: "Reyes", x: -0.090, y: 1.245, back: "#c4c8ce", edge: "#8f959e" }] }, nature: { warm: 0.35, lively: 0.4, beam: 0 }, work: "type" },
  // Doña Licha, fruit and vegetables
  marcus: { face: { skin: "#93603f", age: 0.55, spots: 0.25, blush: 0.4, lips: ["#8c4238", 0.35], brow: lady("#2c2522", { thick: 1.05, arch: 1.3 }) }, hair: braid("#4a423d", { grey: 0.34, white: "#8f8982", long: 0.42, part: 0.02, thick: 0.0225, full: 1.3, tie: "#2f8f88", bow: true, loose: 5 }),
    wear: { top: { color: "#c94c3a", sleeves: 0.60, loose: 1.6, puff: 0.35, creases: 1.2, neck: { v: 1.262, wide: 0.070, r: 0.078 }, rib: 0.014 }, bottom: { style: "skirt", color: "#7a2430", long: 0.18, flare: 0.07 }, apron: { color: "#d9a63a", bib: [0.27, 0.36, 1.225], long: 0.42 }, shoes: "#4a3022", with: [hoops] }, nature: { warm: 0.9, lively: 0.75, beam: 0.1 }, work: "type" },
  // Chef Villanueva
  whitaker: { face: { skin: "#7d5033", age: 0.45, blush: 0.15, brow: man("#2a2421", { thick: 1.2 }), beard: [{ style: "beard", color: "#7a756f", grey: 0.6, long: 0.008 }] }, hair: { style: "curly", color: "#6a655f", grey: 0.4, white: "#a5a099", long: 0.034, curl: 0.0062, turns: 1.2, fade: 0.30, volume: 0.5 },
    wear: { top: { color: "#efefec", cloth: "twill", sleeves: 1.30, roll: 0.05, loose: 1.3, neck: { r: 0.088, front: 1.378, back: 1.420 }, collar: "stand", hem: 0.94, double: { x: 0.058, ys: [1.285, 1.205, 1.125, 1.045], color: "#e4e2da" } }, bottom: trousers("#3a3b40"), apron: { color: "#eeeeea", long: 0.50, knot: 0.105 }, shoes: "#1d1a19" }, nature: { warm: 0.6, lively: 0.5, beam: 0.1 }, stand: "hang" },

  // ================================================================ at desks and tables
  // Licenciada Salinas, human resources
  // (Doña Carmen, the café's first guest: tools/real/cast_mix.py)
  rosa: { face: { skin: "#a06f49", scalp: "#cbbfb2", age: 0.85, spots: 0.3, blush: 0.35, lash: 0.35, lips: ["#8d5548", 0.22], brow: lady("#857a6f", { thick: 0.8, full: 0.6 }) }, hair: braid("#a39c93", { grey: 0.6, white: "#cbc4ba", long: 0.40, part: 0.004, thick: 0.0205, full: 1.15, over: -1, tie: "#d81f73", bow: true, loose: 5 }), nature: { warm: 0.8, lively: 0.5 },
    wear: { top: { color: "#f7f1e8", cloth: "cotton", sleeves: 0.72, band: 0.02, loose: 1.6, creases: 1.1, hem: 0.80, neck: { square: [0.075, 1.315] }, sewn: { at: [0.40, 1.165, 0.17], yarn: { ground: "#f7f1e8", big: ["#cf2430", "#e2436f", "#cf2430"], small: ["#e8608a", "#cf2430", "#e2436f"], leaf: ["#2f7a4a", "#1f5f4a"], edge: "#c8202c" } } }, over: { color: "#e2a03a", cloth: "cotton", sleeves: 0.30, hem: 0.86, open: [0.105, 1.12, 0.105], loose: 1.7, creases: 1.2 }, bottom: { style: "skirt", color: "#f3ece1", cloth: "cotton", long: 0.30, flare: 0.05 }, shoes: "#6a4630", with: [{ kind: "glasses", style: "round", color: "#3a2a20" }, { kind: "earrings", style: "drop", size: 0.8, color: "#d9a548" }] } },
  brooks: { face: { skin: "#dfb296", age: 0.5, blush: 0.45, lips: ["#b0584e", 0.4], brow: lady("#6b625c"), eyes: LIGHT }, hair: wavy("#66625f", { grey: 0.4, white: "#8b8783", volume: 0.028, part: -0.016 }),
    wear: { top: { color: "#f4efe6", cloth: "silk", sleeves: 0, neck: { scoop: [0.078, 1.292] } }, bottom: trousers("#26344e"), over: blazer("#2a3b5e", { open: [0.050, 1.05, 0.040] }), shoes: "#22242c", with: [{ kind: "glasses", style: "cat", color: "#1c1c22" }, { kind: "earrings", style: "stud", color: "#efe9dc" }] }, nature: { warm: 0.7, lively: 0.5, beam: 0.9 }, work: "type" },
  // Gerardo, the team's manager
  greg: { face: { skin: "#d8a27c", age: 0.6, spots: 0.2, blush: 0.4, brow: man("#5c544c", { thick: 1.15 }), beard: [{ style: "beard", color: "#8a837b", grey: 0.62, long: 0.009 }] }, hair: { style: "short", color: "#7f7972", grey: 0.45, white: "#bab5ae", long: 0.036, fade: 0.40, volume: 0.6, back: 0.004 },
    wear: { top: rolled("#7f8a7c", { cloth: "linen", pockets: [{ x: 0.092, y: 1.165, w: 0.090, h: 0.105 }] }), bottom: trousers("#2a3346"), shoes: "#4a3426", with: [{ kind: "glasses", style: "square", up: true }] }, nature: { warm: 0.6, lively: 0.5, beam: 0.1 }, work: "type" },
  // Sofía, the team's lead
  kate: { face: { skin: "#dfb08f", spots: 0.55, blush: 0.6, lips: ["#b5564c", 0.4], brow: lady("#5c3d28", { thick: 0.9 }), eyes: LIGHT, lash: 1.1 }, hair: long("#57412f", { tips: "#85684c", lights: 0.4, volume: 0.014 }),
    wear: { top: rolled("#5b86d0", { neck: { v: 1.250, wide: 0.050 }, buttons: "#3f66ab" }), bottom: trousers("#23424d"), shoes: "#4a3a30", with: [{ kind: "headphones" }] }, nature: { warm: 0.8, lively: 0.7, beam: 0.9 }, work: "type" },
  // Pablo, a colleague
  paul: { face: { skin: "#946040", blush: 0.25, brow: man("#17100d", { thick: 1.25 }), beard: [{ style: "beard", color: "#1f1713", long: 0.009, full: 1.2 }] }, hair: { style: "curly", color: "#231913", long: 0.050, curl: 0.0085, wide: 0.010, turns: 1.7, fade: 0.50, volume: 0.55, up: -0.004 },
    wear: { top: rolled("#83452a", { pockets: [{ x: 0.092, y: 1.165, w: 0.090, h: 0.105 }], hem: 0.88 }), bottom: trousers("#30343c"), shoes: "#3a2a20", with: [{ kind: "glasses", style: "round" }] }, nature: { warm: 0.6, lively: 0.55, beam: 0.1 }, work: "type" },
  // Elena, your boss
  emily: { face: { skin: "#a16a43", lips: ["#a14a3f", 0.4], blush: 0.4, brow: lady("#2a1a12"), lash: 1.15 }, hair: long("#3a231a", { long: 0.66, tips: "#4e3022", lights: 0.4, volume: 0.013 }),
    wear: { top: rolled("#d08a2c", { cloth: "silk", neck: { v: 1.235, wide: 0.046 }, buttons: "#b87a28" }), bottom: trousers("#22474f"), shoes: "#4a3226", with: [studs, card("Elena", 1.09)] }, nature: { warm: 0.85, lively: 0.65, beam: 0.9 }, work: "type" },
  // Santiago, your date
  sam: { face: { skin: "#b3794f", blush: 0.35, brow: man("#33211a", { thick: 1.15 }), stubble: ["#33211a", 0.40], beard: [{ style: "beard", color: "#3a261b", long: 0.0055, full: 0.8 }], eyes: LIGHT }, hair: { style: "curly", color: "#4a3020", tips: "#6b472d", lights: 0.4, long: 0.062, curl: 0.0080, wide: 0.0105, turns: 1.25, fade: 0.55, volume: 0.55, up: -0.003 },
    wear: { top: rolled("#2f567e", { cloth: "linen", neck: { v: 1.225, wide: 0.054 }, hem: 0.88, pockets: [{ x: 0.092, y: 1.165, w: 0.090, h: 0.105 }] }), bottom: trousers("#3a4250"), shoes: "#4a3426" }, nature: { warm: 0.8, lively: 0.6, beam: 0.9 }, work: null },
  // Camila, your date
  emma: { face: { skin: "#a56c45", lips: ["#a03038", 0.6], blush: 0.45, brow: lady("#1a110d", { thick: 1.05, arch: 1.25 }), eyeline: 1, lash: 1.3 }, hair: long("#211612", { volume: 0.014, part: -0.020, curl: 0.004, wave: 0.30, front: 0.45 }),
    wear: { top: { color: "#9b1f30", cloth: "silk", sleeves: 0, strap: 0.150, hem: 0.985, neck: { square: [0.30, 1.236] }, cords: [0.084, 1.236], loose: 0.3, creases: 0.4 }, bottom: { style: "skirt", color: "#9b1f30", cloth: "silk", long: 0.42, flare: 0.05 }, shoes: "#7a1f2a", with: [studs] }, nature: { warm: 0.75, lively: 0.6, beam: 0.9 }, work: null },

  // ================================================================ standing
  // Paty, the hairdresser
  jessie: { face: { skin: "#c48e69", lips: ["#a2343c", 0.6], blush: 0.5, brow: lady("#3a1a18", { arch: 1.3 }), eyeline: 1, lash: 1.35 }, hair: wavy("#5a161c", { tips: "#7d2226", lights: 0.4, long: 0.52, volume: 0.036, curl: 0.0105, wave: 0.085, wide: 0.0150 }),
    wear: { top: { color: "#29282c", cloth: "knit", sleeves: 0.55, neck: { scoop: [0.074, 1.300] }, rib: 0.012 }, bottom: trousers("#2a2a32"), apron: { color: "#96295a", bib: [0.225, 0.33, 1.235], long: 0.48, knot: 0.095, bow: true }, shoes: "#26221f", with: [{ kind: "earrings", style: "hoop", size: 1.7 }] }, nature: { warm: 0.9, lively: 0.85, beam: 1 }, work: null, stand: "clasp" },
  // Don Arturo, the museum's guard
  harold: { face: { skin: "#d7a283", age: 0.8, spots: 0.35, blush: 0.6, brow: man("#cfc9c0", { thick: 1.3, tilt: -0.4 }), eyes: BLUE, beard: [{ style: "moustache", color: "#e4e0d8", long: 0.015, full: 1.3 }] }, hair: { style: "slick", color: "#dedad3", long: 0.050, volume: 0.36 },
    wear: { top: shirt("#2d4a78", { neck: {}, pockets: two, buttons: "#c9ccd2" }), bottom: trousers("#263654", "#17181c", { buckle: "#a4aab2" }), shoes: "#17161a", with: [{ kind: "tie", color: "#1c1f28" }, { kind: "boards", color: "#1f2a42" }, { kind: "shield", x: 0.096, y: 1.248 }] }, nature: { warm: 0.3, lively: 0.35, beam: 0 }, work: null, stand: "clasp" },
  // Ana, the bus driver
  denise: { face: { skin: "#744a30", lips: ["#8c3c38", 0.45], blush: 0.3, age: 0.2, brow: lady("#17100d") }, hair: long("#2a1d17", { white: "#8d8782", streak: -0.030, part: -0.022, volume: 0.018, curl: 0.004, wave: 0.28 }),
    wear: { top: short("#6f9ad6", { pockets: [{ x: 0.092, y: 1.165, w: 0.088, h: 0.10 }], buttons: "#4f74ad" }), bottom: trousers("#26375a", "#17181c", { buckle: "#7f8894" }), shoes: "#22242c", with: [{ kind: "boards", color: "#26375a" }, { kind: "earrings", style: "stud", color: "#e9e2d4" }, tag("Ana", 0.095, 1.258)] }, nature: { warm: 0.55, lively: 0.5, beam: 0.05 }, work: null, stand: "clasp" },
  // Officer Ramírez, immigration
  diaz: { face: { skin: "#d09b74", irises: ["#17110d", "#2f241c", "#3a2d23"], wide: 11.7, lash: 0.8, lit: true },
    hair: { style: "curls", hung: true, bands: true, seen: true, color: "#0f0e0e", tips: "#3a3636", ground: 1 },
    wear: { draped: true, top: short("#b3c4e0", { band: undefined, pockets: two, buttons: "#8a99b5" }), bottom: trousers("#1b2338", "#15171d", { buckle: "#8d929a" }), shoes: "#17161a", with: [{ kind: "shield", x: 0.095, y: 1.302, plain: true }, { kind: "tag", name: "Ramírez", x: -0.082, y: 1.285, back: "#b9bcc1", edge: "#8f959e" }, { ...studs, size: 0.7, color: "#c4a05a" }] }, nature: { warm: 0.45, lively: 0.45, beam: 0, laugh: 0, wake: 0.13 }, work: "type" },
  // Officer Torres, the airport's security
  grant: { face: { skin: "#68422c", blush: 0.1, brow: man("#120d0b", { thick: 1.2 }), scalp: "#5e3a26", stubble: ["#120e0c", 0.45], beard: [{ style: "beard", color: "#15100e", long: 0.0052, full: 1.3 }] }, hair: { style: "none", color: "#15100e", ground: 0 },
    wear: { top: short("#eeeeec", { band: undefined, pockets: two, buttons: "#d4d2cc", loose: 0.9 }), bottom: trousers("#26304a", "#1b1b1f", { buckle: "#6f757e" }), shoes: "#17161a", with: [{ kind: "boards", color: "#26324e", stripe: "#dfe2e6" }, { kind: "shield", x: 0.096, y: 1.250 }, { kind: "tag", name: "Torres", x: -0.094, y: 1.248, back: "#c4c8ce", edge: "#8f959e" }] }, nature: { warm: 0.45, lively: 0.4, beam: 0 }, work: null, stand: "clasp" },
  // Doña Lupita, the neighbour
  rita: { face: { skin: "#dba382", spots: 0.6, blush: 0.65, lips: ["#b04c40", 0.45], brow: lady("#7a3a1c"), eyes: GREEN }, hair: curls("#9a3c18", { tips: "#c25a24", lights: 0.4, long: 0.38, volume: 0.070, curl: 0.0095, wave: 0.052, locks: 640 }),
    wear: { top: rolled("#d9622a", { print: ["flowers", ["#d9622a", "#f0cfa4", "#22444f", "#d98a1e"]], collar: "camp", neck: { v: 1.225, wide: 0.050 }, sleeves: 1.15 }), bottom: trousers("#22474f"), shoes: "#4a3226", with: [{ kind: "earrings", style: "drop", color: "#d98a1e", size: 1.1 }] }, nature: { warm: 1, lively: 0.9, beam: 1 }, work: null, stand: "cup", thing: ["cup", "#d9a441"] },
  // Don Ernesto, the landlord
  patel: { face: { skin: "#8f5d3d", age: 0.6, blush: 0.3, brow: man("#5a534d", { thick: 1.25 }), beard: [{ style: "moustache", color: "#a8a29b", grey: 0.5, long: 0.014, full: 1.25 }] }, hair: { style: "side", color: "#7a746e", grey: 0.45, white: "#b9b4ad", long: 0.058, volume: 0.55, curl: 0.004, fade: 0.45 },
    wear: { top: guayabera("#e8dcc2", { loose: 1.2 }), bottom: trousers("#3a3a3c"), shoes: "#4a3426", with: [{ kind: "glasses", style: "square" }, { kind: "pen", x: 0.108, y: 1.212 }] }, nature: { warm: 0.75, lively: 0.6, beam: 0.1 }, work: null, stand: "hang" },
  // Diego, your friend
  dan: { face: { skin: "#5f3d28", blush: 0.12, brow: man("#100c0a", { thick: 1.15 }) }, hair: { style: "curly", color: "#15100e", long: 0.026, curl: 0.0048, wide: 0.0062, turns: 1.8, locks: 2100, fade: 0.40, volume: 0.6 },
    wear: { top: rolled("#a9c6ea", { pockets: [{ x: 0.092, y: 1.165, w: 0.090, h: 0.105 }] }), bottom: trousers("#23404c", "#4a3022", { buckle: "#b0a488" }), shoes: "#4a3022", with: [{ kind: "glasses", style: "square" }] }, nature: { warm: 0.85, lively: 0.65, beam: 0.9 }, work: null, stand: "cup", thing: ["cup", "#3f6f8a"] },
  // Natalia, Diego's wife
  nora: { face: { skin: "#cd9a78", lips: ["#b85c50", 0.4], blush: 0.6, brow: lady("#7a5836", { thick: 0.9 }), eyes: LIGHT, lash: 1.1 }, hair: wavy("#84603f", { tips: "#c49a6a", lights: 0.55, volume: 0.024, front: 0.5, tuck: 1 }),
    wear: { top: rolled("#8f3a26", { cloth: "linen", neck: { v: 1.235, wide: 0.044 }, points: 0.050, creases: 1.5 }), bottom: trousers("#22474f", "#1d3c43", { leg: 0.86 }), shoes: "#4a3226", with: [studs] }, nature: { warm: 0.85, lively: 0.65, beam: 0.9 }, work: null, stand: "hang" },
  // María, a colleague
  maria: { face: { skin: "#ab7549", lips: ["#a5503f", 0.35], blush: 0.4, brow: lady("#2e1d14") }, hair: curls("#38241a", { tips: "#7a5030", lights: 0.35, long: 0.215, volume: 0.036, curl: 0.0100, wave: 0.062, wide: 0.0150, locks: 480, front: 0.35 }),
    wear: { top: rolled("#dca038", { neck: { v: 1.240, wide: 0.050 } }), bottom: trousers("#22474f"), shoes: "#4a3226", with: [studs, card("María", 1.11)] }, nature: { warm: 0.85, lively: 0.7, beam: 0.9 }, work: null, stand: "board", side: 1, thing: ["folder", "#2f6a63"] },
  // Vanessa, marketing
  vanessa: { face: { skin: "#dfac8c", lips: ["#b03a38", 0.6], blush: 0.5, brow: lady("#2a1a13", { arch: 1.25 }), eyeline: 1, lash: 1.25 }, hair: curls("#2e1f18", { long: 0.21, volume: 0.046, fringe: 0, curl: 0.0090, wave: 0.050, locks: 520, front: 0.3 }),
    wear: { top: { color: "#26262a", cloth: "silk", sleeves: 0, strap: 0.100, neck: { square: [0.080, 1.265] }, loose: 0.7 }, bottom: trousers("#26272c"), over: blazer("#bf3527", { open: [0.050, 1.06, 0.052], sleeves: 1.55, creases: 1.2, roll: 0.03 }), shoes: "#1d1a19", with: [{ kind: "earrings", style: "drop", color: "#c99355", size: 1.1 }, card("Vanessa", 1.10)] }, nature: { warm: 0.9, lively: 0.8, beam: 1 }, work: null },
  // Fátima, the young cook
  russo: { face: { skin: "#8e5d3c", lips: ["#9a4a3e", 0.3], blush: 0.4, brow: lady("#14100e", { tilt: 0.3 }) }, hair: braid("#171210", { long: 0.40, thick: 0.0225, tie: "#efe9dc", bow: true, loose: 5 }),
    wear: { top: { color: "#f0ece2", cloth: "twill", sleeves: 1.28, roll: 0.045, loose: 1.2, neck: { r: 0.088, front: 1.378, back: 1.420 }, collar: "stand", double: { x: 0.056, ys: [1.290, 1.215], color: "#e0dccf" } }, bottom: trousers("#3a3b40"), apron: { color: "#26375a", bib: [0.235, 0.33, 1.225], long: 0.46, knot: 0.100, bow: true }, shoes: "#22201f", with: [studs, { kind: "kerchief", color: "#2a3f66" }] }, nature: { warm: 0.7, lively: 0.7, beam: 0.9 }, stand: "clasp" },
  // Doctor Herrera
  carter: { face: { skin: "#946040", lips: ["#a04c42", 0.35], blush: 0.35, brow: lady("#120d0b") }, hair: braid("#151110", { long: 0.38, tie: "#eef0f2", bow: true }),
    wear: { top: { color: "#26436a", sleeves: 0.6, neck: { v: 1.235, wide: 0.060, r: 0.070 }, rib: 0.022, hem: 0.90, loose: 1.2 }, bottom: trousers("#26436a"), over: coat("#f1f1ef"), shoes: "#dcdcd8", with: [{ kind: "glasses", style: "round", color: "gold" }, studs, { kind: "stethoscope" }, tag("Herrera", 0.112, 1.175)] }, nature: { warm: 0.75, lively: 0.55, beam: 0.9 }, stand: "board", side: 1, thing: ["board"] },
  // Mónica, the trainer
  jordan: { face: { skin: "#b87f56", lips: ["#a5524a", 0.2], blush: 0.45, brow: lady("#2e1f17") }, hair: braid("#2e1d15", { long: 0.36, thick: 0.0215, tie: "#d9762e", bow: true, easy: 1, full: 1.4, dip: 0.36, loose: 6, up: -0.005, shine: 0.55, lights: 0.25, tips: "#4a2f20" }),
    wear: { top: { color: "#184f61", cloth: "knit", sleeves: 0, strap: 0.118, neck: { scoop: [0.080, 1.262] }, hem: 0.915, loose: 0.42, creases: 0.95, rib: 0.008 }, bottom: trousers("#232833", undefined, { leg: 0.55, gym: true, cloth: "knit" }), shoes: "#2b3038", sport: ["#8f918f", "#2f6f76", "#a9aeb2"], with: [studs, tag("Mónica", 0.082, 1.225)] }, nature: { warm: 0.72, lively: 0.8, beam: 0.18 }, work: null, stand: "hang" },
  // Toño, the founder
  tyler: { face: { skin: "#b9825a", blush: 0.35, brow: man("#1f1612", { thick: 1.25 }), stubble: ["#1f1612", 0.40], beard: [{ style: "beard", color: "#241a15", long: 0.0075, full: 0.9 }] }, hair: { style: "curly", color: "#231913", long: 0.074, curl: 0.0095, wide: 0.0135, turns: 0.85, fade: 0.62, volume: 0.42, up: -0.004 },
    wear: { top: { color: "#46502f", cloth: "knit", sleeves: 0.55, neck: { r: 0.074, front: 1.352, back: 1.395 }, rib: 0.016, hem: 0.90 }, bottom: trousers("#b09a78"), over: { color: "#dccfb6", cloth: "linen", sleeves: 1.24, roll: 0.05, hem: 0.945, open: [0.010, 1.20, 0.070], round: 0.012, collar: "shirt", loose: 1.4, creases: 1.2, pockets: [{ x: 0.120, y: 1.170, w: 0.086, h: 0.10 }] }, shoes: "#5a4230" }, nature: { warm: 0.85, lively: 0.7, beam: 0.9 }, stand: "cup", thing: ["cup", "#5a7a4a"] },
  // Medina, the customs
  aduana: { face: { skin: "#c08b62", lips: ["#a5564a", 0.2], blush: 0.45, brow: lady("#3a2417") }, hair: braid("#4a2f1f", { long: 0.40, over: 1, tie: "#26365a", bow: true, tips: "#6b472d", lights: 0.3 }),
    wear: { top: short("#33486a", { band: undefined, pockets: two, buttons: "#26365a" }), bottom: trousers("#2a3a56", "#1d1f26", { buckle: "#a4aab2" }), shoes: "#17161a", with: [{ kind: "patch", color: "#4a5a7c" }, { kind: "boards", color: "#8a93a4", stripe: "#26365a" }, { kind: "shield", x: 0.094, y: 1.248 }, { kind: "tag", name: "Medina", x: -0.094, y: 1.245, back: "#c4c8ce", edge: "#8f959e" }, studs] }, nature: { warm: 0.4, lively: 0.45, beam: 0.05 }, work: null },
  // Don Memo, the cantina (he has no portrait: as npcs.ts says)
  memo: { face: { skin: "#99653f", age: 0.55, blush: 0.3, brow: man("#5e5751", { thick: 1.2 }), beard: [{ style: "moustache", color: "#857f6e", grey: 0.35, long: 0.013, full: 1.15 }] }, hair: { style: "short", color: "#8a847d", grey: 0.45, white: "#bdb8b1", long: 0.032, fade: 0.40, volume: 0.5, back: 0.004 },
    wear: { top: guayabera("#e6d8ba"), bottom: trousers("#363330"), shoes: "#3a2a20" }, nature: { warm: 0.75, lively: 0.6, beam: 0.1 }, work: null, stand: "hang" },

  // Sara, a colleague one sees on the video call: long black hair, gold hoops, a raspberry sweater
  sara: { face: { skin: "#91603f", lips: ["#9a4038", 0.45], blush: 0.35, brow: lady("#17110d", { thick: 1.05 }), lash: 1.15, eyeline: 0.6 }, hair: long("#17120f", { volume: 0.013, part: 0.002, front: 0.55 }),
    wear: { top: { color: "#b93a5b", cloth: "knit", sleeves: 1.62, loose: 0.7, creases: 1.0, rib: 0.014, neck: { scoop: [0.066, 1.352] }, hem: 0.95 }, bottom: trousers("#24455a"), shoes: "#3a2a20", with: [hoops] }, nature: { warm: 0.9, lively: 0.7 }, work: null },
  // Andrea, the friend who rings one up: red curls down to her shoulders, freckles, a green T-shirt and jeans
  lizzie: { face: { skin: "#e6b795", spots: 1, blush: 0.6, lips: ["#b8564a", 0.4], brow: lady("#8a4324", { thick: 1.0 }), lash: 1.15, eyeline: 0.8 }, hair: curls("#6e3617", { tips: "#a9652f", lights: 0.55, long: 0.27, volume: 0.034, curl: 0.0095, wave: 0.055, wide: 0.0135, locks: 560, front: 0.45, part: 0.020 }) ,
    wear: { top: { color: "#46705f", cloth: "knit", sleeves: 0.60, loose: 0.5, creases: 0.8, rib: 0.012, neck: { scoop: [0.066, 1.352] }, hem: 0.93 }, bottom: trousers("#2c567c"), shoes: "#e9e4da", with: [studs] }, nature: { warm: 1, lively: 0.85 }, work: null },
  // ================================================================ in the hotel's pool: three children with a ball (swim shirts, long shorts, no shoes)
  vale: { face: { skin: "#c08a63", blush: 0.38, lash: 0.7, brow: { color: "#4a3428", thick: 0.62 }, eyes: ["#241510", "#6a4326"], pores: 0.2 }, hair: { style: "tail", color: "#2f2019", long: 0.24, shine: 1.4 },
    wear: { top: { color: "#ee5c77", cloth: "knit", sleeves: 0.62, loose: 0.45, creases: 0.5, rib: 0.014, neck: { scoop: [0.058, 1.350] }, hem: 0.90 }, bottom: trousers("#d9405e", undefined, { knee: 0.56, leg: 0.8, cloth: "knit" }), shoes: "" }, nature: { warm: 1, lively: 0.9 }, work: null },
  diego: { face: { skin: "#a06a45", blush: 0.25, lash: 0.55, brow: { color: "#2c211b", thick: 0.75 }, pores: 0.2 }, hair: { style: "short", color: "#17120f", long: 0.034, volume: 0.35, fade: 0.55, shine: 1.5 },
    wear: { top: { color: "#27b5aa", cloth: "knit", sleeves: 0.66, loose: 0.45, creases: 0.5, rib: 0.014, neck: { scoop: [0.058, 1.350] }, hem: 0.89 }, bottom: trousers("#2a6389", undefined, { knee: 0.52, leg: 1.6, cloth: "cotton" }), shoes: "" }, nature: { warm: 0.85, lively: 0.9 }, work: null },
  santi: { face: { skin: "#c08a63", blush: 0.42, lash: 0.65, brow: { color: "#4a3428", thick: 0.58 }, eyes: ["#241510", "#6a4326"], pores: 0.1 }, hair: { style: "curly", color: "#2b1d16", long: 0.052, curl: 0.0085, wide: 0.0120, turns: 0.9, fade: 0.7, volume: 0.42, shine: 1.3 },
    wear: { top: { color: "#f5bb43", cloth: "knit", sleeves: 0.66, loose: 0.5, creases: 0.5, rib: 0.014, neck: { scoop: [0.058, 1.350] }, hem: 0.90 }, bottom: trousers("#ec7752", undefined, { knee: 0.54, leg: 1.6, cloth: "cotton" }), shoes: "" }, nature: { warm: 1, lively: 0.9 }, work: null },
  // ================================================================ the lotería on the square (games/loteria.ts)
  // Don Beto, who calls the cards: a guayabera the colour of the sea, a moustache; his palm hat is made there
  beto: { body: "patel", face: { skin: "#a86e4b", age: 0.62, spots: 0.2, blush: 0.3, brow: man("#4a423c", { thick: 1.35 }), beard: [{ style: "moustache", color: "#5b534b", grey: 0.35, white: "#a39d95", long: 0.013, full: 1.2 }] }, hair: { style: "buzz", color: "#5b534b", grey: 0.35, white: "#8f8981", long: 0.010 },
    wear: { top: guayabera("#79a9a4", { loose: 1.25, buttons: "#f1ead8" }), bottom: trousers("#534338"), shoes: "#3f2c20" }, nature: { warm: 0.85, lively: 0.9, beam: 0.35 }, work: null },
  // Doña Toña, who never misses a Friday: short grey curls, a rebozo over a rose blouse
  tona: { body: "gloria", face: { skin: "#9c6a4b", age: 0.7, spots: 0.35, lips: ["#a0483f", 0.45], blush: 0.45, brow: lady("#9b948c", { thick: 0.8 }) }, hair: { style: "curly", color: "#746e67", grey: 0.35, white: "#a09a92", long: 0.052, curl: 0.0055, wide: 0.0066, turns: 1.7, locks: 2300, fade: 0.80, volume: 0.48 },
    wear: { top: short("#d5a2ba", { cloth: "cotton", neck: { v: 1.28, wide: 0.056 }, collar: "none", rib: 0.012, placket: undefined, hem: 0.90 }), bottom: { style: "skirt", color: "#4b2a47", long: 0.36, flare: 0.05 }, over: { color: "#5b4a7c", cloth: "knit", sleeves: 1.05, hem: 0.93, open: [0.050, 1.10, 0.062], loose: 1.7, creases: 1.8 }, shoes: "#4a2f26", with: [{ ...hoops, size: 0.8 }] }, nature: { warm: 1, lively: 0.8, beam: 0.6 }, work: null },
};
