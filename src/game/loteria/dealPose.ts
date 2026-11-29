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
  { lift, turn }: Pick<ReturnType<typeof dealPoseAt>, "lift" | "turn">) {
  const flip = hidden ? Math.PI * (1 - turn) : 0;
  const showing = Math.cos(flip);
  holder.position.set(home.x - 0.06 * lift, home.y + 0.08 * lift, home.z + 0.02 * lift);
  holder.rotation.set(-0.14, yaw + flip - 0.14 * lift, 0.11 * lift * showing);
  return showing;
}

/** The near lower corner, including the thickness of the card, sits against the palm. */
export function callerGrip(out: Vector3, showing: number) {
  return out.set(-0.184 * showing, -0.25, 0.048 * showing);
}

export class DealArm {
  private grip = new Vector3();
  private direction = new Vector3();
  private elbow = new Vector3();
  private pole = new Vector3();
  private aim = new Quaternion();

  pose(beto: GameCharacter, holder: Object3D, weight: number, showing: number) {
    if (beto.reachHand) {
      // Keep the entire forearm above the box, including the idle-to-deal blend.
      const target = holder.localToWorld(callerGrip(this.grip, showing));
      this.direction.set(CALLER_CARD.x - 0.08, 1.23, CALLER_CARD.z - 0.1).lerp(target, weight);
      this.direction.y = Math.max(1.23, this.direction.y);
      beto.reachHand("R", this.direction, 1, true);
      return;
    }
    if (weight <= 0) return;
    const arm = beto.joint("armR"), fore = beto.joint("foreR");
    const grip = holder.localToWorld(callerGrip(this.grip, showing));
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
