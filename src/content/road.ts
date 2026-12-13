export const ROAD_CONES = ["cone.glb", "cone-flat.glb"] as const;

export const WORD_GATE_UI = {
  heading: "Kaip žaisime?",
  words: { title: "Žodžiai", line: "Išgirskite ispaniškai, pasirinkite reikšmę" },
  phrases: { title: "Frazės", line: "Išgirskite lietuviškai, pasirinkite ispaniškai" },
  recovered: "Šįkart pataikėte!",
} as const;

export const ROAD_UI = {
  title: "Kelias per dykumą", hint: "Pasirink vertimą ir važiuok pro atitinkamus vartus",
  hear: "Ką išgirdote?", gap: "Kurio žodžio trūksta?", replay: "Klausyti dar kartą",
  right: "Teisingai!", wrong: "Ne visai. Teisingai:", streak: "Serija",
  ghost: "Geriausias važiavimas", time: "Laikas",
  controls: "Vairuok rodyklėmis · Tarpas – driftas · H – signalas",
  drift: "Driftas", horn: "Signalas", drive: "Vairuoti",
  finish: "Važiavimas baigtas", points: "Taškai", correct: "Teisingi vartai",
  bestStreak: "Ilgiausia serija", distance: "Nuvažiuota", record: "Naujas rekordas!",
  missed: "Šiuos žodžius verta pakartoti", from: "Šis žodis skamba čia:", guide: "Nuvesk mane",
  again: "Dar kartą", town: "Atgal į miestą",
  cards: "Frazių kortelės", micOn: "Įjungti mikrofoną", micOff: "Išjungti mikrofoną",
  unavailable: "Pirmiausia pakalbėk su žmonėmis mieste, tada čia atsiras žodžių.",
} as const;

export interface RoadEdge {
  id: string;
  street: string;
  x: number;
  z: number;
  width: number;
  outward: number;
  label: string;
  sign: { x: number; z: number; rot: number };
  return: { x: number; z: number; rot: number };
  /** Stage the lift on the opposite shoulder when scenery blocks the usual one. */
  mirrorTurnout?: boolean;
  /** For a street that bends around an existing building before the town boundary. */
  bend?: { from: number; to: number; streetZ: number; radius?: number };
}

export function roadEdge(id: string, street: string, x: number, z: number, width: number, outward: number,
  label: string, bend?: RoadEdge["bend"]): RoadEdge {
  const nx = Math.sin(outward), nz = Math.cos(outward);
  const signSide = width / 2 + 3.1;
  return {
    id, street, x, z, width, outward, label, bend,
    sign: { x: x - nx * 2.7 - nz * signSide, z: z - nz * 2.7 + nx * signSide, rot: outward + Math.PI },
    return: { x: x - nx * 11 - nz * 1.65, z: z - nz * 11 + nx * 1.65, rot: outward + Math.PI },
  };
}

const desertRoad = "Desert Road";
const west = -Math.PI / 2, east = Math.PI / 2;
const mainWest: RoadEdge = { ...roadEdge("main-west", "Main Street", -109.7, -8, 10, west, desertRoad),
  sign: { x: -107, z: -1, rot: Math.PI / 2 }, return: { x: -104.5, z: -9.65, rot: Math.PI / 2 } };

export const ROAD_EDGES = [
  mainWest,
  roadEdge("main-east", "Main Street", 179.7, -39, 10, east, desertRoad, { from: 101, to: 133, streetZ: -8 }),
  roadEdge("harbor-west", "Harbor Road", -109.7, -55, 9, west, desertRoad),
  roadEdge("harbor-east", "Harbor Road", 179.7, -67.5, 9, east, desertRoad, { from: 115, to: 135, streetZ: -55 }),
  roadEdge("oak-west", "Oak Avenue", -109.7, 38, 9, west, desertRoad),
  roadEdge("oak-east", "Oak Avenue", 179.7, 38, 9, east, desertRoad),
  roadEdge("center-south", "Center Street", 0, 93.7, 9, 0, desertRoad),
];
export const ROAD_EDITION = {
  id: "maple-harbor",
  walkAnywhere: true,
  sign: "Desert Road",
  driver: { npc: "vinnie", situation: "s66-taxi" },
  edge: mainWest,
} as const;
