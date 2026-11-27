export const CABINETS = {
  road: { x: 3.20, title: "Desert Road", lt: "Kelias per dykumą", action: "Vairuoti" },
  billiards: { x: 4.20, title: "Pool", lt: "Biliardas", action: "Žaisti biliardą" },
} as const;
export type Cabinet = keyof typeof CABINETS;
export const CABINET_Z = 2.63;
export const CABINET_ANGLE = -Math.PI / 12;
export const CABINET_FOOTPRINT = { width: 0.84, depth: 0.82 };

export function cabinetPoint(id: Cabinet, x: number, z: number) {
  const sin = Math.sin(CABINET_ANGLE), cos = Math.cos(CABINET_ANGLE);
  return { x: CABINETS[id].x + cos * x + sin * z, z: CABINET_Z - sin * x + cos * z };
}

export const cabinetPose = (id: Cabinet) => ({ ...cabinetPoint(id, 0, 1), rot: Math.PI + CABINET_ANGLE });

export function cabinetNear(x: number, z: number) {
  let best: { id: Cabinet; distance: number } | null = null;
  for (const id of ["road", "billiards"] as const) {
    const mark = cabinetPose(id);
    const front = (x - CABINETS[id].x) * Math.sin(CABINET_ANGLE) + (z - CABINET_Z) * Math.cos(CABINET_ANGLE);
    const distance = Math.hypot(x - mark.x, z - mark.z);
    if (front >= 0.4 && distance <= 1.65 && (!best || distance < best.distance)) best = { id, distance };
  }
  return best;
}

export type TownGame = "taxi" | "sea" | "surf" | "photowalk" | "gofish" | "barista" | "gym";
export const TOWN_GAMES: Record<Cabinet, readonly TownGame[]> = {
  road: ["taxi", "sea", "surf", "photowalk"],
  billiards: ["gofish", "barista", "gym"],
};
