import { describe, expect, it } from "vitest";
import { Box3, Color, Mesh, SkinnedMesh, Vector3, type Bone } from "three";
import { NPCS } from "../../src/content/npcs";
import { Character } from "../../src/game/characters/Character";
import { DealArm, dealPoseAt, poseCallerCard } from "../../src/game/loteria/dealPose";
import { BETO_DEAL_Z, BETO_STAGE_YAW } from "../../src/game/loteria/framing";
import { BETOS_STAND, LOTERIA_HOLDER } from "../../src/game/loteria/location";
import { CallerCardFace, loteriaTables } from "../../src/game/loteria/scene";
import { Colliders } from "../../src/game/world/util";

// Bounds enclose the whole caller's table, cloth, deck stack and card box (scene.ts), including the space beneath.
const podium = new Box3(new Vector3(BETOS_STAND.x-0.81,0,BETOS_STAND.z+0.335),
  new Vector3(BETOS_STAND.x+0.81,1.09,BETOS_STAND.z+0.995));

describe.each([false,true])("Beto's real display, far mesh %s",far=>{
describe.each([false,true])("reduced motion %s",still=>{
  it.each([false,true])("keeps both hands and forearms outside all prop boxes, face-down %s",hidden=>{
    const actor=new Character(NPCS.beto.look);
    if(far) {actor.attachFar(Character.far(NPCS.beto.look));actor.setFar(true);}
    const scene=loteriaTables(new Colliders()), arm=new DealArm();
    actor.root.position.set(BETOS_STAND.x,0,BETO_DEAL_Z);actor.root.rotation.y=BETO_STAGE_YAW;
    actor.fidgets=false;
    const holder=scene.getObjectByName(LOTERIA_HOLDER) as Mesh;
    const home=holder.position.clone();
    const face=new CallerCardFace(holder); // Geometry only; no image loading or browser.
    const card=holder.getObjectByName("loteria-card-face") as Mesh;
    const skin=actor.root.children.find((p):p is SkinnedMesh=>p instanceof SkinnedMesh && p.visible)!;
    const ids=skin.geometry.attributes.skinIndex, colours=skin.geometry.attributes.color;
    const skinColour=new Color(NPCS.beto.look.skin), point=new Vector3();
    const regions:{name:string;indices:number[];box:Box3}[]=[];
    for(const side of ["L","R"] as const) {
      const fore=skin.skeleton.bones.indexOf(actor.joint(`fore${side}`) as Bone);
      const thumb=skin.skeleton.bones.findIndex(b=>b.name===`grip-thumb-${side}`);
      const hand:number[]=[],sleeve:number[]=[];
      for(let i=0;i<ids.count;i++) {
        if(ids.getX(i)===thumb) hand.push(i);
        else if(ids.getX(i)===fore) {
          const bare=Math.abs(colours.getX(i)-skinColour.r)<1e-4 && Math.abs(colours.getY(i)-skinColour.g)<1e-4 && Math.abs(colours.getZ(i)-skinColour.b)<1e-4;
          (bare?hand:sleeve).push(i);
        }
      }
      expect(hand.length).toBeGreaterThan(0);expect(sleeve.length).toBeGreaterThan(0);
      regions.push({name:`${side} hand + thumb`,indices:hand,box:new Box3()},{name:`${side} forearm`,indices:sleeve,box:new Box3()});
    }
    try {
      // 80 Hz covers the whole rise, hold, flip, show and release, including the exact transition instants.
      const times=[...Array.from({length:225},(_,i)=>0.8+i/80),1,1.08,1.16,3,3.08,3.16,3.32];
      let minimum=Infinity;
      for(const time of times.sort((a,b)=>a-b)) {
        actor.update(1/80);
        const pose=dealPoseAt(time,1,3,still), showing=poseCallerCard(holder,home,BETO_STAGE_YAW,hidden,pose);
        arm.pose(actor,holder,pose.reach,showing);
        actor.root.updateMatrixWorld(true);skin.skeleton.update();holder.updateMatrixWorld(true);
        // The real merged red frame includes its back decoration; the print is a separate plane on its front.
        const holderBox=new Box3().setFromObject(holder), cardBox=new Box3().setFromObject(card);
        for(const region of regions) {
          region.box.makeEmpty();
          for(const i of region.indices) region.box.expandByPoint(skin.getVertexPosition(i,point).applyMatrix4(skin.matrixWorld));
          for(const [name,box] of [["holder",holderBox],["card",cardBox],["podium/box",podium]] as const) {
            const padded=box.clone().expandByScalar(0.02);
            expect(region.box.intersectsBox(padded),JSON.stringify({time,hidden,still,part:region.name,prop:name,partBox:region.box,propBox:box})).toBe(false);
            const dx=Math.max(0,box.min.x-region.box.max.x,region.box.min.x-box.max.x);
            const dy=Math.max(0,box.min.y-region.box.max.y,region.box.min.y-box.max.y);
            const dz=Math.max(0,box.min.z-region.box.max.z,region.box.min.z-box.max.z);
            minimum=Math.min(minimum,Math.hypot(dx,dy,dz));
          }
        }
      }
      expect(minimum,"at least two centimetres of conservative box clearance").toBeGreaterThan(0.02);
    } finally {
      actor.dispose();face.dispose();
      scene.traverse(p=>{if(p instanceof Mesh){p.geometry.dispose();for(const m of Array.isArray(p.material)?p.material:[p.material])m.dispose();}});
    }
  });
});

});
