import { Vector3, type Object3D } from "three";
import type { GameCharacter } from "../characters";

const point = new Vector3(), seat = new Vector3();
/** Grips are authored on the vehicle, then solved on the fully updated seated character. */
export function steeringHands(actor: GameCharacter, frame: Object3D, kind: "car" | "boat", steer = 0) {
  if (!actor.reachHand) return;
  actor.root.updateWorldMatrix(true, true);
  frame.updateWorldMatrix(true, false);
  frame.worldToLocal(actor.root.getWorldPosition(seat));
  for (const side of ["L", "R"] as const) {
    if (kind === "car") {
      const x = side === "L" ? -0.145 : 0.145, y = 0.089;
      const angle = steer * 0.6, u = x * Math.cos(angle) - y * Math.sin(angle), v = x * Math.sin(angle) + y * Math.cos(angle);
      point.set(0.43 + u, 0.98 + v * Math.cos(0.42), 0.36 - v * Math.sin(0.42));
    } else if (side === "R") point.set(0.05, seat.y + 0.78, seat.z - 0.43);
    else point.set(seat.x - 0.16, seat.y + 0.55, seat.z + 0.38);
    frame.localToWorld(point);
    actor.reachHand(side, point, 1, kind === "car" || side === "R");
  }
}
