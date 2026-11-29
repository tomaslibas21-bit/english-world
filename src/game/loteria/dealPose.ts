import { Quaternion, Vector3, type Object3D } from "three";
import { CALLER_CARD } from "./location";
import type { GameCharacter } from "../characters";

export const DEAL_LIFT = 0.16;
const down = new Vector3(0, -1, 0);
const ease = (t: number) => { const p = Math.max(0, Math.min(1, t)); return p * p * (3 - 2 * p); };

export function dealPoseAt(time: number, dealt: number, named: number, still: boolean) {
  if (!Number.isFinite(dealt)) return { lift: 0, reach: 0, turn: 0 };
  const rise = still ? 1 : ease((time - dealt) / DEAL_LIFT);
  const lower = still ? Number(time >= named) : ease((time - named) / DEAL_LIFT);
  const release = still ? lower : ease((time - named - DEAL_LIFT) / DEAL_LIFT);
  return { lift: still ? 0 : rise * (1 - lower), reach: rise * (1 - release), turn: lower };
}

export function poseCallerCard(holder: Object3D, home: Vector3, yaw: number, hidden: boolean,
  { lift, turn }: Pick<ReturnType<typeof dealPoseAt>, "lift" | "turn">, inHand = true) {
  const flip = hidden ? Math.PI * (1 - turn) : 0;
  const showing = Math.cos(flip);
  holder.position.set(home.x - 0.06 * lift + (inHand ? 0.10 : 0), home.y + 0.08 * lift, home.z + 0.02 * lift - (inHand ? 0.26 : 0));
  holder.rotation.set(-0.14, yaw + flip - 0.14 * lift - (inHand ? 0.3 : 0), 0.11 * lift * showing);
  return showing;
}

/** An open presentation beside the display; fixed in town space so a flip cannot sweep through the hand. */
export function callerPalm(out: Vector3, weight: number) {
  return out.set(CALLER_CARD.x-0.33,1.23+0.14*Math.max(0,Math.min(1,weight)),CALLER_CARD.z-0.43);
}

export class DealArm {
  private grip = new Vector3();
  private direction = new Vector3();
  private elbow = new Vector3();
  private pole = new Vector3();
  private aim = new Quaternion();
  private normal = new Vector3();

  pose(beto: GameCharacter, _holder: Object3D, weight: number, _showing: number) {
    if (beto.reachHand) {
      // Keep the entire forearm above the box, including the idle-to-deal blend.
      callerPalm(this.direction,weight);
      beto.root.updateWorldMatrix(true,false);
      this.normal.set(0,0,1).transformDirection(beto.root.matrixWorld);
      this.pole.set(1,0.1,0).transformDirection(beto.root.matrixWorld);
      beto.reachHand("R",this.direction,1,false,this.normal,1.19,this.pole);
      beto.gripHand?.("R",false);
      return;
    }
    if (weight <= 0) return;
    const arm = beto.joint("armR"), fore = beto.joint("foreR");
    const grip = callerPalm(this.grip, weight);
    arm.parent!.worldToLocal(grip).sub(arm.position);
    const upper = fore.position.length(), lower = Math.abs(beto.rightHand.position.y);
    const distance = Math.min(grip.length(), upper + lower - 0.001);
    const direction = this.direction.copy(grip).normalize();
    const along = (upper ** 2 + distance ** 2 - lower ** 2) / (2 * distance);
    const bend = Math.sqrt(Math.max(0, upper ** 2 - along ** 2));
    const pole = this.pole.set(0.45, -1, 0);
    pole.addScaledVector(direction, -pole.dot(direction)).normalize();
    const elbow = this.elbow.copy(direction).multiplyScalar(along).addScaledVector(pole, bend);
    arm.quaternion.slerp(this.aim.setFromUnitVectors(down, this.pole.copy(elbow).normalize()), weight);
    const foreDirection = grip.sub(elbow).applyQuaternion(this.aim.copy(arm.quaternion).invert()).normalize();
    fore.quaternion.slerp(this.aim.setFromUnitVectors(down, foreDirection), weight);
  }
}
