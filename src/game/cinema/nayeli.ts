import * as T from "three";
import { NPCS } from "../../content/npcs";
import { Character } from "../characters/Character";
import type { Delivery } from "./speech";

export function facePose() {
  return {
    x: .25, y: .62, scale: .98, yaw: .44, pitch: .12, roll: -.06, lean: 0, braid: 0,
    glance: .01, down: .005, cross: 0, brow: .004, doubt: 0, smile: .02, oh: 0, eyes: 1, peek: false, palm: 0,
  };
}
export type FacePose = ReturnType<typeof facePose>;

export class Nayeli {
  actor = new Character(NPCS.surf.look);
  private face = this.actor.portraitRig();
  private rig = this.actor.naturalRig()!;
  nose = new T.Vector3();
  tie = new T.Vector3();

  private inverse = new T.Quaternion();
  private peek = false;
  private wink: number[] = [];
  private index: T.BufferAttribute;
  private original: T.TypedArray;

  constructor() {
    this.face.shadow.visible = false;
    // The town rig blinks both eyes together. For the one-eye peek omit
    // the left white and iris and the opposite lid on this instance only.
    const skin = this.actor.root.children.find(o => o instanceof T.SkinnedMesh)!;
    const { position, skinIndex } = skin.geometry.attributes;
    this.index = skin.geometry.index!;
    this.original = this.index.array.slice();
    for (let i=0; i<this.original.length; i+=3) {
      const v = this.original[i];
      const bone: T.Object3D = skin.skeleton.bones[skinIndex.getX(v)];
      if (position.getX(v) < 0 ? bone === this.face.eyes || bone === this.rig.eye : bone === this.face.lids)
        this.wink.push(i);
    }
  }

  pose(p: FacePose, aspect: number, delivery?: Delivery) {
    const { root } = this.actor;
    root.visible = p.scale > 0;
    if (!root.visible) return;
    const { head, eye, hair, browL, browR, mouth, corners, upperL, upperR, foreL, foreR } = this.rig;
    const { smile, lids, eyes, browY } = this.face;
    // The head is the mark. Pivot the torso round it when she comes
    // down onto the sand. Keep the hair in shoulder space, with lag.
    root.scale.setScalar(p.scale);
    const prone = p.lean > 0;
    root.rotation.set(0, prone ? -1.62 : p.yaw * .45, p.lean, "ZYX");
    root.position.set(0, -head.position.y * p.scale, 0).applyQuaternion(root.quaternion);
    root.position.x += (p.x - .5) * aspect;
    root.position.y += p.y;
    root.position.z -= .29;
    head.rotation.set(p.pitch, p.yaw, p.roll, "YXZ");
    head.quaternion.premultiply(this.inverse.copy(root.quaternion).invert());
    hair!.rotation.set(-.04, 0, p.braid);
    if (prone) {
      // The near shoulder faces the lens. Bring both elbows under the
      // chin and turn the wrists in, one hand resting over the other.
      upperR.rotation.set(-.02, 1.777, -1.79, "YXZ");
      foreR.rotation.set(.535, .011, -.901, "YXZ");
      upperL.rotation.set(-.008, 1.946, -1.994, "YXZ");
      foreL.rotation.set(-.889, -.447, .05, "YXZ");
    } else {
      upperL.rotation.set(-.27, 0, -.2, "XYZ");
      foreL.rotation.set(-.47, 0, -.21, "XYZ");
      upperR.rotation.set(-.08 - .73*p.palm, 0, .13 + .85*p.palm, "XYZ");
      foreR.rotation.set(-.17 - 1.24*p.palm, -.61*p.palm, .4*p.palm, "XYZ");
    }

    // Both irises share a bone about the bridge of the nose.
    eye.position.set(p.glance * (1 - p.cross), -p.down, .009*p.cross);
    eye.scale.x = 1 - .24*p.cross;
    eyes.scale.set(1,p.eyes,1);
    if (p.eyes < .1) eyes.scale.setScalar(.00001);
    lids.scale.setScalar(p.eyes < .1 || p.peek ? 1 : .00001);
    if (p.peek !== this.peek) {
      this.peek = p.peek;
      for (const i of this.wink) this.index.setXYZ(i,this.original[i],this.original[p.peek?i:i+1],this.original[p.peek?i:i+2]);
      this.index.needsUpdate = true;
    }
    const open = delivery?.mouth ?? p.oh;
    const round = delivery?.round ?? .96;
    browL.position.y = browY + p.brow + p.doubt * .022 + open*.007;
    browR!.position.y = browY + p.brow - p.doubt * .012 + open*.007;
    browL.rotation.z = .24 * p.doubt;
    browR!.rotation.z = -.16 * p.doubt;
    if (open > .06) {
      smile.scale.setScalar(.00001);
      corners!.scale.setScalar(.00001);
      mouth.scale.set(1.06 - .46*round, (.2 + .8*open) * (.9 + .22*round), 1);
    } else {
      mouth.scale.setScalar(.00001);
      smile.scale.set(1 + 4.5*p.smile, 1, 1);
      corners!.scale.copy(smile.scale);
      corners!.position.y = p.smile;
    }
    head.localToWorld(this.nose.set(0, -.034, .295));
    hair!.localToWorld(this.tie.set(.15, -.63 * (this.actor.look.height ?? 1) - .045, .18));
  }
}
