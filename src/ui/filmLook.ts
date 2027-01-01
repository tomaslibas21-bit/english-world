import { useSyncExternalStore } from "react";

/** Whether the interface wears the realistic look's clothes (game/real/ui/look.ts puts them on and takes them off). */
const on = () => document.documentElement.dataset.look === "film";
const watch = (tell: () => void) => {
  const observer = new MutationObserver(tell);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-look"] });
  return () => observer.disconnect();
};
export const useFilmLook = () => useSyncExternalStore(watch, on, () => false);
