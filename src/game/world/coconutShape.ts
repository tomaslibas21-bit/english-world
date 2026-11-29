import { SphereGeometry } from "three";

export const COCONUT_GREEN = "#6aa84f";

/** Same low-poly fruit on the cart and on Don Polo's chopping block. */
export function coconutShell(start = 0, length = Math.PI) {
  return new SphereGeometry(0.15, 6, 4, 0, Math.PI * 2, start, length).scale(1, 1.08, 1);
}
