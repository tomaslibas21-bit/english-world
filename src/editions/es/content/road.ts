import { ROAD_EDGES as BASE_EDGES, roadEdge, type RoadEdge } from "../../../content/road";

export { ROAD_CONES, ROAD_UI, WORD_GATE_UI } from "../../../content/road";
export type { RoadEdge } from "../../../content/road";

const label = "Carretera del Desierto";
const south: RoadEdge = {
  ...roadEdge("center-south", "Center Street", 0, 93.7, 9, 0, label),
  sign: { x: -7, z: 91, rot: Math.PI },
  return: { x: 1.65, z: 88.5, rot: Math.PI },
};

// The cenote canopy and the ruins wall occupy the north shoulders of these two exits.
const mainWest: RoadEdge = {
  ...roadEdge("main-west", "Main Street", -109.7, 25, 10, -Math.PI / 2, label, { from: -94, to: -109.4, streetZ: -8, radius: 7.5 }),
  mirrorTurnout: true,
  sign: { x: -109, z: 32.5, rot: Math.PI / 2 },
  return: { x: -108, z: 23.35, rot: Math.PI / 2 },
};

const harborWest: RoadEdge = {
  ...roadEdge("harbor-west", "Harbor Road", -109.7, -51, 9, -Math.PI / 2, label, { from: -99, to: -109, streetZ: -55 }),
  mirrorTurnout: true,
};
const overrides = [south, mainWest, harborWest];

export const ROAD_EDGES = BASE_EDGES.map((edge) =>
  overrides.find(({ id }) => id === edge.id) ?? { ...edge, label });

export const ROAD_EDITION = {
  id: "puerto-colibri",
  driver: { npc: "vinnie", situation: "s66-taxi" },
  edge: south,
} as const;
