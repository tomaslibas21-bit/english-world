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
  holder.position.set(home.x - 0.06 * lift, home.y + 0.08 * lift, home.z + 0.02 * lift - (inHand ? 0.26 : 0));
  holder.rotation.set(-0.14, yaw + flip - 0.14 * lift - (inHand ? 0.3 : 0), 0.11 * lift * showing);
  return showing;
}

/** Follow the border during a flip: down one side, across the bottom, up the other side. */
export function callerGrip(out: Vector3, showing: number) {
  const face=Math.abs(showing), side=showing<0?-1:1;
  if(face>=0.65) return out.set(0.195*side,-0.17-0.075*ease((1-face)/0.35),0.035*showing);
  return out.set(0.195*showing/0.65,-0.245,0.035*showing);
}

function gripNormal(out:Vector3,showing:number) {
  const side=showing<0?-1:1, amount=ease((Math.abs(showing)-0.65)/0.2);
  return out.set(-0.35*side*amount,1-amount,showing*amount).normalize();
}

export class DealArm {
  private grip = new Vector3();
  private direction = new Vector3();
  private elbow = new Vector3();
  private pole = new Vector3();
  private aim = new Quaternion();
  private normal = new Vector3();

  pose(beto: GameCharacter, holder: Object3D, weight: number, showing: number) {
    if (beto.reachHand) {
      // Keep the entire forearm above the box, including the idle-to-deal blend.
      const target = holder.localToWorld(callerGrip(this.grip, showing));
      this.direction.set(CALLER_CARD.x - 0.08, 1.23, CALLER_CARD.z - 0.1).lerp(target, weight);
      this.direction.y = Math.max(1.23, this.direction.y);
      gripNormal(this.normal,showing).transformDirection(holder.matrixWorld);
      this.pole.set(showing<0?-1:1,-0.4,0).transformDirection(holder.matrixWorld);
      beto.reachHand("R",this.direction,1,0,this.normal,1.19,this.pole);
      beto.gripHand?.("R",0);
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
