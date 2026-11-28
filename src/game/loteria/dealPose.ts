import { Quaternion, Vector3, type Object3D } from "three";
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

/** Reach for the lower edge, allowing the card to pivot into the palm. */
export class DealArm {
  private grip = new Vector3();
  private direction = new Vector3();
  private elbow = new Vector3();
  private pole = new Vector3();
  private aim = new Quaternion();

  pose(beto: GameCharacter, holder: Object3D, weight: number, side: number) {
    if (weight <= 0) return;
    const arm = beto.joint("armR"), fore = beto.joint("foreR");
    const grip = holder.localToWorld(this.grip.set(0.18 * side, -0.12, 0));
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
