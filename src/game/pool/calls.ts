import { HL, L } from "../../ui/i18n";
import type { Direction } from "./logic";
import type { PoolKid } from "../world/pool";

export const POOL_EXIT = HL === "es" ? "Salir" : HL === "en" ? L("pool:Baigti") : L("Baigti");

export const poolCalls = {
  left: { speaker: "santi", text: "¡A la izquierda!", en: "Left!", lt: "Kairėn!" },
  right: { speaker: "vale", text: "¡A la derecha!", en: "Right!", lt: "Dešinėn!" },
  forward: { speaker: "diego", text: "¡Adelante!", en: "Forward!", lt: "Pirmyn!" },
  back: { speaker: "santi", text: "¡Atrás!", en: "Back!", lt: "Atgal!" },
  catch: { speaker: "vale", text: "¡Atrápala!", en: "Catch it!", lt: "Pagauk!" },
  good: { speaker: "diego", text: "¡Bien!", en: "Good!", lt: "Gerai!" },
  no: { speaker: "vale", text: "¡No!", en: "No!", lt: "Ne!" },
} as const satisfies Record<Direction | "catch" | "good" | "no", { speaker: PoolKid; text: string; en: string; lt: string }>;

export type PoolCall = keyof typeof poolCalls;
