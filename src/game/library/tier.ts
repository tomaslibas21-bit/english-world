import { useStore } from "../../state/store";

export function libraryExtras() {
  return useStore.getState().settings.quality === "high"
    && globalThis.innerWidth >= 1000
    && globalThis.matchMedia?.("(pointer: fine)").matches === true;
}
