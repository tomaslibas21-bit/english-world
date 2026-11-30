import { Vector3, type Object3D } from "three";
import type { GameCharacter } from "../characters";

const point = new Vector3(), seat = new Vector3(), normal = new Vector3(), pole = new Vector3();
/** Grips are authored on the vehicle, then solved on the fully updated seated character. */
export function steeringHands(actor: GameCharacter, frame: Object3D, kind: "car" | "boat", steer = 0) {
  if (!actor.reachHand) return;
  actor.root.updateWorldMatrix(true, true);
  frame.updateWorldMatrix(true, false);
  frame.worldToLocal(actor.root.getWorldPosition(seat));
  for (const side of ["L", "R"] as const) {
    if (kind === "car") {
      const x = side === "L" ? -0.17 : 0.17, y = 0;
      const angle = steer * 0.6, u = x * Math.cos(angle) - y * Math.sin(angle), v = x * Math.sin(angle) + y * Math.cos(angle);
      point.set(0.43 + u, 0.98 + v * Math.cos(0.42), 0.36 - v * Math.sin(0.42));
      normal.set(-u,-v*Math.cos(0.42),v*Math.sin(0.42)).transformDirection(frame.matrixWorld);
    } else if (side === "R") {
      const town=frame.userData.rideBoat as {deck:number;helm:[number,number]}|undefined;
      if(town) point.set(0.05,town.deck+0.78,town.helm[1]-0.34);
      else point.set(0.05,0.98,-1.63);
      normal.set(0,-1,0).transformDirection(frame.matrixWorld);
    }
    else point.set(seat.x - 0.16, seat.y + 0.55, seat.z + 0.38);
    frame.localToWorld(point);
    // Tiller elbow stays below the shoulder instead of taking the raised IK branch.
    pole.set(side==="L"?-0.4:0.4,-1,0.1).transformDirection(frame.matrixWorld);
    actor.reachHand(side,point,1,kind==="car" ? 0.022 : side==="R" ? 0.025 : false,kind==="car" || side==="R" ? normal : undefined,undefined,kind==="boat" && side==="R" ? pole : undefined);
    if(kind==="car") actor.gripHand?.(side,0.022,"along");
  }
}
