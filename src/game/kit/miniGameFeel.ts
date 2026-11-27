import { richFx } from "../quality";
import { useStore } from "../../state/store";

export const PORTRAIT_PHONE = "(max-width: 600px) and (orientation: portrait)";
export const SIDEWAYS_PHONE = "(max-height: 520px) and (orientation: landscape)";

export function richMiniGame() {
  return richFx() && useStore.getState().settings.quality === "high"
    && !window.matchMedia?.(PORTRAIT_PHONE).matches && !window.matchMedia?.(SIDEWAYS_PHONE).matches;
}
