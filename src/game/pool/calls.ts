import { standaloneGloss } from "../../content/phrase-context";
import { HL, L } from "../../ui/i18n";
import type { Direction } from "./logic";
import type { PoolVoiceSample } from "../soundscape";
import type { PoolKid } from "../world/pool";

export const POOL_EXIT = HL === "es" ? "Salir" : HL === "en" ? L("pool:Baigti") : L("Baigti");

export const poolCalls = {
  left: { speaker: "santi", text: "¡A la izquierda!", en: "Left!", lt: "Kairėn!", sample: "poolCallLeft", duration: 0.75 },
  right: { speaker: "vale", text: "¡A la derecha!", en: "Right!", lt: "Dešinėn!", sample: "poolCallRight", duration: 0.77 },
  forward: { speaker: "diego", text: "¡Adelante!", en: "Forward!", lt: "Pirmyn!", sample: "poolCallForward", duration: 0.66 },
  back: { speaker: "santi", text: "¡Atrás!", en: "Back!", lt: "Atgal!", sample: "poolCallBack", duration: 0.57 },
  catch: { speaker: "vale", text: "¡Atrápala!", en: "Catch it!", lt: "Pagauk!", sample: "poolCallCatch", duration: 0.48 },
  good: { speaker: "diego", text: "¡Bien!", en: "Good!", lt: "Gerai!", sample: "poolCallGood", duration: 0.51 },
  no: { speaker: "vale", text: "¡No!", en: "No!", lt: "Ne!", sample: "poolCallNo", duration: 0.48 },
} as const satisfies Record<Direction | "catch" | "good" | "no", {
  speaker: PoolKid; text: string; en: string; lt: string; sample: PoolVoiceSample; duration: number;
}>;

export type PoolCall = keyof typeof poolCalls;

export function poolCallGloss(key: PoolCall) {
  const call = poolCalls[key];
  return standaloneGloss(call.text, HL === "lt" ? call.lt : call.en);
}
