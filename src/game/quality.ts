// The touch-only query also controls which keyboard hints the HUD shows.
export const TOUCH_ONLY_QUERY = "(hover: none) and (pointer: coarse)";

// Keep the same phone classification as the default play mode.
export function isPhoneDevice(): boolean {
  if (typeof window === "undefined") return false;
  const touch = (window.navigator?.maxTouchPoints ?? 0) > 0 || "ontouchstart" in window;
  const screen = window.screen;
  return touch && ((screen && Math.min(screen.width, screen.height) < 600) || window.innerWidth < 600);
}

export function reducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export function richFx(): boolean {
  return typeof window !== "undefined" && !isPhoneDevice()
    && !window.matchMedia?.(TOUCH_ONLY_QUERY).matches && !reducedMotion();
}
