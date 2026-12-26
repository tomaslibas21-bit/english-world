import { EDITION } from "../../edition";
import { L } from "../../ui/i18n";

const en = EDITION.id === "en";

export const CABINETS = {
  road: { x: 3.20, yaw: -0.19, title: en ? "Desert Road" : "Carretera del Desierto", helper: L("Kelias per dykumą"), action: L("Vairuoti") },
  billiards: { x: 4.20, yaw: -0.23, title: en ? "Pool" : "Billar", helper: L("Biliardas"), action: L("Žaisti biliardą") },
} as const;
export type Cabinet = keyof typeof CABINETS;
export const CABINET_Z = 2.63;
export function cabinetPoint(id: Cabinet, x: number, z: number) {
  const cabinet = CABINETS[id];
  const c = Math.cos(cabinet.yaw), s = Math.sin(cabinet.yaw);
  return { x: cabinet.x + x * c + z * s, z: CABINET_Z - x * s + z * c };
}

export const cabinetPose = (id: Cabinet) => ({ ...cabinetPoint(id, 0, 1), rot: Math.PI + CABINETS[id].yaw });

export function cabinetNear(x: number, z: number) {
  let best: { id: Cabinet; distance: number } | null = null;
  for (const id of ["road", "billiards"] as const) {
    const cabinet = CABINETS[id];
    const front = (x - cabinet.x) * Math.sin(cabinet.yaw) + (z - CABINET_Z) * Math.cos(cabinet.yaw);
    const mark = cabinetPose(id);
    const distance = Math.hypot(x - mark.x, z - mark.z);
    if (front >= 0.4 && distance <= 1.15 && (!best || distance < best.distance)) best = { id, distance };
  }
  return best;
}

export type TownGame = "taxi" | "sea" | "surf" | "photowalk" | "loteria" | "pool" | "barista" | "gym";
export const TOWN_GAMES: Record<Cabinet, readonly TownGame[]> = {
  road: ["taxi", "sea", "surf", "photowalk"],
  billiards: ["loteria", "barista", "gym", "pool"],
};
