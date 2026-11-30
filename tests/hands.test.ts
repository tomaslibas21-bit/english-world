import { afterEach, describe, expect, it, vi } from "vitest";
import { Box3, DoubleSide, FrontSide, Group, Mesh, MeshBasicMaterial, Raycaster, Scene, SkinnedMesh, Triangle, Vector3 } from "three";
import { Character } from "../src/game/characters/Character";
import { HAND, handGeometry, handWidth, nearbyHandSurface, seatCueGrip } from "../src/game/characters/hands";
import { NPCS, type Look } from "../src/content/npcs";
import { getInterior } from "../src/game/world/interiors";
import { steeringHands } from "../src/game/rides/handPose";
import { makeCue } from "../src/game/billiards/table";
import { BOAT_SEATS, CAR_SEATS } from "../src/game/rides/shapes";
import { townCanvasDocument } from "../tools/town-canvas-stub";

const sides = ["L", "R"] as const;
afterEach(() => vi.unstubAllGlobals());
const skinOf = (ch: Character) => ch.root.children.find((o): o is SkinnedMesh => o instanceof SkinnedMesh)!;

function closedGeometry(geometry: import("three").BufferGeometry) {
  const p=geometry.getAttribute("position"), ix=geometry.index!, a=new Vector3(), b=new Vector3(), c=new Vector3();
  const edges=new Map<string,number>(), key=(v:Vector3)=>v.toArray().map(n=>Math.round(n*1e7)).join(",");
  let volume=0;
  for(let i=0;i<ix.count;i+=3) {
    a.fromBufferAttribute(p,ix.getX(i)); b.fromBufferAttribute(p,ix.getX(i+1)); c.fromBufferAttribute(p,ix.getX(i+2));
    if(new Triangle(a,b,c).getArea()<1e-12) continue;
    volume+=a.dot(new Vector3().crossVectors(b,c))/6;
    const ids=[key(a),key(b),key(c)];
    for(let j=0;j<3;j++) {const edge=[ids[j],ids[(j+1)%3]].sort().join("|"); edges.set(edge,(edges.get(edge)??0)+1);}
  }
  expect(volume,"outward winding and a closed volume").toBeGreaterThan(1e-9);
  expect([...edges.values()].every(n=>n===2),"every welded edge has two faces").toBe(true);
}

function insideGeometry(geometry: import("three").BufferGeometry, point: Vector3) {
  const material=new MeshBasicMaterial({side:DoubleSide}), mesh=new Mesh(geometry,material);
  mesh.updateMatrixWorld();
  const ray=new Raycaster(point,new Vector3(0.83,0.37,0.41).normalize(),1e-7,1);
  const first=ray.intersectObject(mesh)[0];
  material.dispose();
  return !!first?.face && first.face.normal.dot(ray.ray.direction)>0;
}


for (const height of [0.5, 0.95, 1.12]) for (const build of [0.8, 1, 1.2]) {
  describe(`wrists at height ${height} build ${build}`, () => {
    it.each(["long", "short", "rolled", "none", "jacket", "cardigan"])("overlap with %s sleeves through motion and seated poses", (sleeve) => {
      const look: Look = { ...NPCS.vinnie.look, height, build, acc: sleeve === "cardigan" ? ["cardigan"] : [],
        sleeves: sleeve === "jacket" || sleeve === "cardigan" ? "long" : sleeve as Look["sleeves"] };
      const geometry = handGeometry(height, build, 1, look.skin, look.top, look.sleeves === "long");
      const forearm=geometry.find(p=>p.role==="forearm")!.geometry;
      const palm=geometry.find(p=>p.role==="mitten")?.geometry ?? forearm;
      const thumb=geometry.find(p=>p.role==="thumb")!.geometry;
      const width=handWidth(height,build,look.sleeves==="long");
      for(const part of geometry) closedGeometry(part.geometry);
      expect(geometry).toHaveLength(look.sleeves==="long"?3:2);
      // A front-face-only ray must hit the rounded, closed end from below. An inverted/open sleeve fails.
      forearm.computeBoundingBox(); palm.computeBoundingBox();
      const material=new MeshBasicMaterial({side:FrontSide}), mesh=new Mesh(forearm,material);
      mesh.updateMatrixWorld();
      const end=new Raycaster(new Vector3(0,-0.5*height,0),new Vector3(0,1,0)).intersectObject(mesh)[0];
      expect(end).toBeDefined();
      expect(end.point.y).toBeCloseTo(forearm.boundingBox!.min.y,6);
      material.dispose();
      if(look.sleeves==="long") {
        expect(palm.boundingBox!.max.y-forearm.boundingBox!.min.y).toBeGreaterThan(0.025*height);
        const sleevePoints=forearm.getAttribute("position"), handPoints=palm.getAttribute("position");
        for(let i=0;i<sleevePoints.count;i++) {
          const v=new Vector3().fromBufferAttribute(sleevePoints,i);
          if(v.y<=-0.213*height+1e-7) expect(insideGeometry(palm,v),"rounded sleeve cap fully covered by wrist").toBe(true);
        }
        for(let i=0;i<handPoints.count;i++) {
          const v=new Vector3().fromBufferAttribute(handPoints,i);
          if(v.y>=-0.195*height-1e-7) expect(insideGeometry(forearm,v),"wrist stub starts inside sleeve").toBe(true);
        }
        const pp=forearm.getAttribute("position"), ix=forearm.index!, triangle=new Triangle();
        for(let i=0;i<ix.count;i+=3) {
          triangle.a.fromBufferAttribute(pp,ix.getX(i)); triangle.b.fromBufferAttribute(pp,ix.getX(i+1)); triangle.c.fromBufferAttribute(pp,ix.getX(i+2));
          if(triangle.getArea()<1e-12 || Math.max(triangle.a.y,triangle.b.y,triangle.c.y)>-0.197*height+1e-7) continue;
          expect(Math.max(triangle.a.y,triangle.b.y,triangle.c.y)-Math.min(triangle.a.y,triangle.b.y,triangle.c.y),"no flat cuff end disc").toBeGreaterThan(1e-6*height);
        }
      }
      const pp=palm.getAttribute("position"), distal:Vector3[]=[];
      for(let i=0;i<pp.count;i++) {const v=new Vector3().fromBufferAttribute(pp,i);if(v.y<=-0.234*height+1e-7) distal.push(v);}
      const palmBox=new Box3().setFromPoints(distal), size=palmBox.getSize(new Vector3());
      expect(size.y).toBeGreaterThan(0.08*height); expect(size.y).toBeLessThan(0.16*height);
      expect(size.x).toBeLessThan(size.z*0.75); // the palm faces the thigh, rather than the camera
      const tp=thumb.getAttribute("position"); let buried=0;
      for(let i=0;i<tp.count;i++) {
        const v=new Vector3().fromBufferAttribute(tp,i);
        if(i%5<3) {expect(insideGeometry(palm,v),"thumb base buried inside mitten").toBe(true);buried++;}
      }
      expect(buried).toBeGreaterThan(tp.count/2);
      const rootPoints:Vector3[]=[];
      for(let i=0;i<tp.count;i++) if(i%5<3) rootPoints.push(new Vector3().fromBufferAttribute(tp,i));
      thumb.computeBoundingBox();
      expect(new Box3().setFromPoints(rootPoints).getSize(new Vector3()).x,"over half the thumb length is buried")
        .toBeGreaterThan(thumb.boundingBox!.getSize(new Vector3()).x/2);
      for (const part of geometry) part.geometry.dispose();
      const actor = new Character(look);
      for (const pose of ["idle", "walk", "wave", "sit"] as const) {
        actor.setAnim(pose);
        for (const busy of [null, "cup", "paper", "wheel", "tiller", "type", "wipe", "doorL", "doorR"] as const) {
          actor.busy = busy; actor.update(0.1);
          for (const side of sides) {
            const center = actor.handCenter(side);
            expect(center.toArray().every(Number.isFinite)).toBe(true);
            const expected = actor.joint(`fore${side}`).localToWorld(new Vector3(0, -HAND * height, 0));
            expect(center.distanceTo(expected)).toBeLessThan(1e-8);
          }
        }
      }
      actor.talk(10, () => 0.7);
      for (const gesture of ["palm", "both", "chest", "explain", "shrug"]) { actor.holdGesture(gesture); actor.update(0.2); }
      expect(skinOf(actor).geometry.groups).toHaveLength(0);
      expect(actor.root.children.filter((o) => o instanceof SkinnedMesh)).toHaveLength(1);
      actor.dispose();
    });
  });
}

it("keeps all sixteen counter clerks above their authored top through work, gestures and waves", () => {
  vi.stubGlobal("document", townCanvasDocument());
  vi.stubGlobal("HTMLCanvasElement", class {});
  const rooms = ["sunny-cup", "threads", "pharmacy", "bank", "post-office", "hotel", "visitor-center", "museum", "station", "airport", "car-rental", "gas-station", "police", "market"];
  const ids = new Set(["mia", "chloe", "okafor", "aaron", "gloria", "olivia", "chuck", "ben", "walter", "priya", "kevin", "nina", "jake", "dot", "tienda", "reyes", "marcus"]);
  let tested = 0;
  for (const id of rooms) {
    const room = getInterior(id)!;
    for (const spot of room.npcs.filter((spot) => ids.has(spot.npc))) {
      const def = NPCS[spot.npc];
      const actor = new Character({ ...def.look, female: def.gender === "f" });
      actor.root.position.set(spot.x, 0, spot.z); actor.root.rotation.y = spot.rot;
      actor.handSurface = nearbyHandSurface(room.group, actor.root);
      expect(actor.handSurface, `${id} ${spot.npc} worktop`).toBeDefined();
      for (const pose of ["idle", "wave"] as const) {
        actor.setAnim(pose); actor.busy = "type"; actor.holdMoment("type");
        for (let i = 0; i < 12; i++) {
          actor.update(1 / 12);
          for (const side of sides) expect(actor.handCenter(side).y, `${spot.npc} ${pose} ${side}`).toBeGreaterThan(actor.handSurface!.top + 0.05);
        }
      }
      actor.talk(10, () => 0.8); actor.holdGesture("both"); actor.update(0.3);
      for (const side of sides) expect(actor.handCenter(side).y).toBeGreaterThan(actor.handSurface!.top + 0.05);
      actor.dispose(); tested++;
    }
  }
  expect(tested).toBeGreaterThanOrEqual(16);
});

it("uses the same wrist silhouette and skeleton for the far twin", () => {
  const actor = new Character(NPCS.vinnie.look), twin = Character.far(NPCS.vinnie.look);
  expect(actor.attachFar(twin)).toBe(true);
  const near = skinOf(actor);
  actor.setFar(true);
  const far = actor.root.children.find((o): o is SkinnedMesh => o instanceof SkinnedMesh && o.visible)!;
  expect(far.skeleton).toBe(near.skeleton);
  expect(far.geometry.index!.count).toBeLessThan(near.geometry.index!.count);
  actor.dispose();
});


it("places both grips on the wheel and the steering hand on the tiller", () => {
  const frame = new Group();
  for (const kind of ["car", "boat"] as const) for (const recline of kind === "car" ? [0.12, 0.3] : [0]) {
    const actor = new Character(NPCS.vinnie.look);
    actor.seatY = 0.3; actor.recline = recline;
    actor.root.position.set(kind === "car" ? 0.43 : -0.22, 0.2, kind === "car" ? CAR_SEATS.driver[1] : BOAT_SEATS.helm[1]);
    actor.busy = kind === "car" ? "wheel" : "tiller"; actor.setAnim("sit"); actor.update(0);
    steeringHands(actor, frame, kind);
    if (kind === "boat") {
      const target = new Vector3(0.05, 0.98, -1.63);
      expect(actor.rightHand.getWorldPosition(new Vector3()).distanceTo(target),JSON.stringify({shoulder:actor.joint("armR").getWorldPosition(new Vector3()),hand:actor.rightHand.getWorldPosition(new Vector3()),bodyScale:actor.joint("body").scale,target})).toBeLessThan(0.02);
      expect(actor.handCenter("R").y).toBeGreaterThan(0.98+0.025);
      expect(actor.joint("foreR").getWorldPosition(new Vector3()).y,"tiller elbow below shoulder").toBeLessThan(actor.joint("armR").getWorldPosition(new Vector3()).y-0.04);
      const lap = actor.root.worldToLocal(actor.handCenter("L"));
      expect(lap.z).toBeGreaterThan(0.30); // clear of the jacket/hip, above the thigh
    } else for (const side of sides) {
      const grip=actor.handGrip(side);
      const facing=new Vector3(side==="L"?1:-1,0,0).transformDirection(actor.joint(`fore${side}`).matrixWorld);
      const inward=new Vector3(0.43,0.98,0.36).sub(grip).normalize();
      expect(facing.dot(inward),"palm faces the side of the rim").toBeGreaterThan(0.35);
      const wrist=new Vector3(0,-1,0).transformDirection(actor.joint(`fore${side}`).matrixWorld);
      expect(Math.abs(wrist.dot(new Vector3(0,-Math.cos(0.42),Math.sin(0.42)))),"wrist tangent to the rim").toBeGreaterThan(0.65);
      expect(grip.distanceTo(new Vector3(0.43 + (side === "L" ? -0.17 : 0.17), 0.98, 0.36))).toBeLessThan(0.02);
    }
    actor.dispose();
  }
});

it.runIf(!!NPCS.beto)("keeps the Lotería caller's wrist and elbow above the podium during every card blend", async () => {
  const { DealArm, poseCallerCard, callerPalm } = await import("../src/game/loteria/dealPose");
  const { BETOS_STAND, CALLER_CARD } = await import("../src/game/loteria/location");
  const { BETO_STAGE_YAW, BETO_DEAL_Z, HOLDER_AT } = await import("../src/game/loteria/framing");
  const actor = new Character({ ...NPCS.beto.look, female: false });
  actor.root.position.set(BETOS_STAND.x, 0, BETO_DEAL_Z); actor.root.rotation.y = BETO_STAGE_YAW;
  const holder = new Group(), home = new Vector3(CALLER_CARD.x,CALLER_CARD.y,CALLER_CARD.z);
  const pose = new DealArm();
  for (const lift of [0, 0.25, 0.5, 1]) for (const hidden of [false, true]) for (const weight of [0, 0.25, 0.5, 0.75, 1]) {
    actor.update(0.1);
    const showing = poseCallerCard(holder, home, BETO_STAGE_YAW, hidden, { lift, turn: 1 - lift });
    pose.pose(actor, holder, weight, showing);
    expect(actor.handCenter("R").distanceTo(callerPalm(new Vector3(),weight))).toBeLessThan(0.008);
    expect(actor.handCenter("R").y).toBeGreaterThan(1.12);
    expect(actor.joint("foreR").getWorldPosition(new Vector3()).y).toBeGreaterThan(1.12);
    const fore=actor.joint("foreR"), geo=actor["parts"].find(p=>p.bone===fore)!.geo!, pp=geo.getAttribute("position");
    for(let i=0;i<pp.count;i++) {
      const point=fore.localToWorld(new Vector3().fromBufferAttribute(pp,i));
      if(point.x>BETOS_STAND.x-0.81 && point.x<BETOS_STAND.x+0.81 && point.z>BETOS_STAND.z+0.36 && point.z<BETOS_STAND.z+0.98)
        expect(point.y,"entire forearm clears podium and box").toBeGreaterThan(1.09);
    }
  }
  actor.dispose();
});

it.runIf(!!NPCS.santi)("places Santi's palms above his ring throughout gestures and pool strokes", () => {
  const actor = new Character(NPCS.santi.look);
  for (const reach of [0, 0.5, 1]) {
    actor.poolPose = { reach, paddle: 0.6, surprise: 0.4, laugh: 0.2 };
    actor.talk(2, () => 0.7); actor.holdGesture("both"); actor.update(0.2);
    for (const side of sides) {
      const hand = actor.handCenter(side);
      actor.joint("body").worldToLocal(hand);
      expect(hand.y).toBeGreaterThan((actor.look.height ?? 1) + 0.13);
      expect(Math.abs(hand.x)).toBeGreaterThan(0.27);
    }
  }
  actor.dispose();
});

it("releases a worktop when a mode walks the clerk away", () => {
  const actor = new Character(NPCS.mia.look);
  actor.handSurface = {x0:-1, x1:1, z0:0.3, z1:0.8, top:1.08, rest:true};
  actor.update(0);
  expect(actor.handCenter("R").y).toBeGreaterThan(1.13);
  actor.root.position.x = 10; actor.update(0);
  expect(actor.handCenter("R").y).toBeLessThan(1.08);
  actor.dispose();
});

it.runIf(!!NPCS.tona)("keeps the Lotería neighbours above the board and table through their gestures", async () => {
  const { TABLE_SEAT } = await import("../src/game/loteria/location");
  for (const [id, x, yaw] of [["tona",22.75,-2.9], ["chloe",25.1,Math.PI-0.3], ["sam",26.2,Math.PI-0.25], ["sara",27.15,Math.PI+0.1]] as const) {
    const actor = new Character(NPCS[id].look);
    actor.root.position.set(x,0,-26.02); actor.root.rotation.y=yaw;
    actor.seatY=TABLE_SEAT; actor.setAnim("sit");
    actor.handSurface={x0:20.325,x1:27.575,z0:-27.5,z1:-26.5,top:0.998,rest:true};
    for (const gesture of ["rest","palm","both","chest","explain","shrug"]) {
      actor.talk(3,()=>0.6); actor.holdGesture(gesture); actor.update(0.2);
      for (const side of sides) expect(actor.handCenter(side).y).toBeGreaterThan(1.05);
    }
    actor.dispose();
  }
});

it("grips cups from the wall or handle, with contact at the palm/thumb on small and broad builds", () => {
  for (const height of [0.66, 1.12]) for (const build of [0.8, 1.2]) for (const carry of ["coffee", "cup"] as const) {
    const actor = new Character({...NPCS.vinnie.look, height, build, carry, acc:[], phone:false});
    const fore = actor.joint("foreR"), width = build * Math.sqrt(height);
    const hand = actor["parts"].find((part) => part.bone === fore)!.geo!;
    const prop = actor["parts"].find((part) => part.geo && part.bone.parent === fore && !part.bone.name.startsWith("grip-thumb-"))!.geo!;
    prop.computeBoundingBox();
    // The container is on the thumb side; the palm centre cannot be buried in its base.
    expect(prop.boundingBox!.max.x).toBeLessThan(-0.020 * width);
    const hp = hand.getAttribute("position"), pp = prop.getAttribute("position"), ix = prop.index!;
    const point = new Vector3(), nearest = new Vector3(), triangle = new Triangle();
    let distance = Infinity;
    for (let i=0; i<hp.count; i++) {
      point.fromBufferAttribute(hp,i);
      if (point.y > -0.21 * height) continue;
      for (let j=0; j<ix.count; j+=3) {
        triangle.a.fromBufferAttribute(pp,ix.getX(j));
        triangle.b.fromBufferAttribute(pp,ix.getX(j+1));
        triangle.c.fromBufferAttribute(pp,ix.getX(j+2));
        if (triangle.getArea() > 1e-12) distance=Math.min(distance,triangle.closestPointToPoint(point,nearest).distanceTo(point));
      }
    }
    expect(distance, `${carry} ${height}/${build} contact`).toBeLessThan(0.015 * width);
    actor.dispose();
  }
});

it("pinches the cue shaft against the palm/thumb instead of leaving air beside it", () => {
  const actor = new Character(NPCS.vinnie.look), cue=makeCue();
  actor.rightHand.add(cue); seatCueGrip(actor.rightHand,cue); actor.update(0);
  const fore=actor.joint("foreR"), grip=fore.worldToLocal(cue.localToWorld(new Vector3(0,-0.61,0)));
  const hand=actor["parts"].find((part)=>part.bone===fore)!.geo!;
  const pp=hand.getAttribute("position"), ix=hand.index!, triangle=new Triangle(), nearest=new Vector3();
  let distance=Infinity;
  for(let j=0;j<ix.count;j+=3) {
    triangle.a.fromBufferAttribute(pp,ix.getX(j)); triangle.b.fromBufferAttribute(pp,ix.getX(j+1)); triangle.c.fromBufferAttribute(pp,ix.getX(j+2));
    if(triangle.a.y> -0.21 || triangle.b.y> -0.21 || triangle.c.y> -0.21) continue;
    if (triangle.getArea() > 1e-12) distance=Math.min(distance,triangle.closestPointToPoint(grip,nearest).distanceTo(grip));
  }
  expect(distance).toBeLessThan(0.01); // the actual shaft radius is 6–9 mm at this mark
  cue.traverse((part)=> { if("isMesh" in part) { const mesh=part as import("three").Mesh; mesh.geometry.dispose(); for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) material.dispose(); } });
  actor.dispose();
});

it("keeps newspaper ink within the sheet and grips its margins from behind on small builds", () => {
  const actor=new Character({...NPCS.vinnie.look, height:0.66, build:0.72, carry:"paper", phone:false, acc:[]});
  const body=actor.joint("body");
  const paper=actor["parts"].filter((part)=>part.geo && part.bone.parent===body).map((part)=>part.geo!).find((geo)=> {
    geo.computeBoundingBox(); return geo.boundingBox!.min.y > 0.4;
  })!;
  expect(paper).toBeDefined();
  expect(paper.boundingBox!.max.x).toBeLessThanOrEqual(0.27 * 0.72 + 1e-6);
  actor.setAnim("sit"); actor.update(0);
  for(const side of sides) {
    const hand=body.worldToLocal(actor.handCenter(side));
    expect(Math.abs(hand.x)).toBeGreaterThan(0.27 * 0.72);
    expect(Math.abs(hand.x)).toBeLessThan(0.35 * 0.72);
    expect(hand.z).toBeLessThan(0.4 * 0.72 + 0.01 * 0.66);
  }
  actor.dispose();
});

it("keeps the microphone alongside the palm, with the handle end exposed below the fist", async () => {
  const {makeKaraokeMic,poseKaraokeSinger}=await import("../src/game/karaoke/stage");
  const actor=new Character(NPCS.vinnie.look), mic=makeKaraokeMic(); actor.rightHand.add(mic);
  for(const hand of [0,0.65,1]) {
    actor.update(0); poseKaraokeSinger(actor,mic,{hand}); actor.root.updateMatrixWorld(true);
    const grip=mic.getWorldPosition(new Vector3()), base=mic.localToWorld(new Vector3(0,-0.11,0));
    const local=actor.joint("foreR").worldToLocal(grip.clone());
    expect(local.x).toBeLessThan(-0.05);
    expect(base.y).toBeLessThan(grip.y-0.01);
    const localBase=actor.joint("foreR").worldToLocal(base.clone());
    expect(localBase.z).toBeLessThan(-0.06);
    const axis=mic.localToWorld(new Vector3(0,1,0)).sub(grip).normalize();
    const normal=new Vector3(-1,0,0).transformDirection(actor.joint("foreR").matrixWorld);
    expect(Math.abs(normal.dot(axis))).toBeLessThan(1e-6);
  }
  actor.dispose(); mic.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});
});

it("measures closed and continuous hands without losing small-build capture spots", async () => {
  const THREE=await import("three");
  const {installHandsMetrics}=await import(new URL("../tools/hands-metrics.mjs",import.meta.url).href);
  vi.stubGlobal("window",{}); installHandsMetrics();
  const metrics=(window as any).__handsMetrics(THREE);
  for(const [height,build,sleeves] of [[1,1,"long"],[0.42,0.75,"long"],[0.47,0.8,"none"]] as const) {
    const actor=new Character({...NPCS.vinnie.look,height,build,sleeves,acc:[]}),scene=new Scene(); scene.add(actor.root);actor.update(0);
    const row=metrics.measure(scene,actor);
    expect(row.drawCalls).toBe(1);
    for(const side of sides) {
      expect(row.hands[side].gapCm).toBeLessThanOrEqual(0);
      expect(new Vector3().fromArray(row.hands[side].center).distanceTo(actor.handCenter(side))).toBeLessThan(0.0002);
    }
    actor.dispose();
  }
});

it("keeps the palm proportional to the cuff on short, tall, slim and broad long-sleeved builds", () => {
  for(const height of [0.5,0.66,1,1.12]) for(const build of [0.8,1.2]) {
    const parts=handGeometry(height,build,1,"#ac7351","#79a9a4",true);
    const palm=parts.find(p=>p.role==="mitten")!.geometry, fore=parts[0].geometry;
    const width=handWidth(height,build,true);
    const section=(geo:import("three").BufferGeometry,y:number)=>{
      const pp=geo.attributes.position, points:Vector3[]=[];
      for(let i=0;i<pp.count;i++) if(Math.abs(pp.getY(i)-y*height)<1e-6) points.push(new Vector3().fromBufferAttribute(pp,i));
      return new Box3().setFromPoints(points).getSize(new Vector3());
    };
    const heel=section(palm,-0.210), cuff=section(fore,-0.197);
    expect(heel.x/cuff.x).toBeGreaterThan(0.80);
    expect(heel.z/cuff.z).toBeGreaterThan(0.85);
    // Short builds retain the sleeve's transverse build instead of narrowing with their height.
    expect(width/build).toBeGreaterThanOrEqual(0.92);
    if(height<0.7) {
      palm.computeBoundingBox();
      expect(-0.197*height-palm.boundingBox!.min.y,"enough hand exposed below a short broad cuff").toBeGreaterThan(0.065*width);
    }
    for(const p of parts) p.geometry.dispose();
  }
});

it("wraps the thumb pad onto the opposite side of round props without opening its buried root", () => {
  for(const height of [0.5,1,1.12]) for(const build of [0.8,1.2]) {
    const actor=new Character({...NPCS.vinnie.look,height,build,carry:undefined,phone:false,acc:[]});
    const w=handWidth(height,build,true);
    for(const side of sides) for(const radius of [0.003,0.008,0.022,0.025,0.038,0.04*w]) for(const alongWrist of [false,true]) {
      actor.gripHand(side,radius,alongWrist?"along":"across");
      const fore=actor.joint(`fore${side}`), part=actor["parts"].find(p=>p.bone.name===`grip-thumb-${side}`)!;
      const pp=part.geo!.attributes.position;
      part.bone.updateMatrix();
      const posed=(i:number)=>{
        const p=new Vector3().fromBufferAttribute(pp,i), transformed=p.clone().applyMatrix4(part.bone.matrix);
        return p.lerp(transformed,1-part.blend!.w[i]);
      };
      const sign=side==="L"?1:-1;
      const axis=new Vector3(sign*(0.034*w+radius),-HAND*height,0);
      const pad=posed(4), knuckle=posed(3);
      expect((pad.x-axis.x)*sign,"thumb pad beyond prop axis").toBeCloseTo(radius,5);
      expect(Math.abs(pad.y-axis.y)).toBeLessThan(1e-5);
      expect(Math.hypot(knuckle.x-axis.x,alongWrist?knuckle.z:knuckle.y-axis.y),"knuckle wraps outside the shaft").toBeGreaterThan(radius+0.002*height);
      for(let i=0;i<pp.count;i++) if(i%5<3)
        expect(posed(i).distanceTo(new Vector3().fromBufferAttribute(pp,i)),"root stays on the forearm").toBeLessThan(1e-8);
      const bent=part.geo!.clone(), positions=bent.attributes.position;
      for(let i=0;i<pp.count;i++) { const point=posed(i); positions.setXYZ(i,point.x,point.y,point.z); }
      closedGeometry(bent); bent.dispose();
      expect(part.bone.parent).toBe(fore);
    }
    actor.dispose();
  }
});

it("retains thumb skinning and a closed wrist after seated rebakes and on the far rig", () => {
  const actor=new Character(NPCS.vinnie.look), far=Character.far(NPCS.vinnie.look);
  actor.attachFar(far);
  for(const seated of [false,true,false]) {
    actor.setAnim(seated?"sit":"idle"); actor.update(0);
    actor.gripHand("R",0.025);
    const skin=skinOf(actor), thumb=actor["parts"].find(p=>p.bone.name==="grip-thumb-R")!;
    const thumbIndex=skin.skeleton.bones.indexOf(thumb.bone as import("three").Bone);
    const foreIndex=skin.skeleton.bones.indexOf(actor.joint("foreR") as import("three").Bone);
    const ids=skin.geometry.attributes.skinIndex, weights=skin.geometry.attributes.skinWeight;
    let mixed=0, fixed=0;
    for(let i=0;i<ids.count;i++) if(ids.getX(i)===thumbIndex) {
      if(ids.getY(i)===foreIndex && weights.getY(i)>0.9) fixed++;
      if(weights.getX(i)>0.5 && weights.getY(i)>0.1) mixed++;
    }
    expect(fixed).toBeGreaterThan(0); expect(mixed).toBeGreaterThan(0);
    expect(skin.geometry.groups).toHaveLength(0);
  }
  actor.dispose();
});

it.runIf(!!NPCS.beto)("shows Beto's palm and wrist outside the card from the unchanged game camera", async () => {
  const {DealArm,poseCallerCard}=await import("../src/game/loteria/dealPose");
  const {BETOS_STAND,CALLER_CARD}=await import("../src/game/loteria/location");
  const {BETO_STAGE_YAW,BETO_DEAL_Z,HOLDER_AT,loteriaShot}=await import("../src/game/loteria/framing");
  const {BoxGeometry,Color}=await import("three");
  const actor=new Character(NPCS.beto.look), holder=new Group(), pose=new DealArm();
  actor.root.position.set(BETOS_STAND.x,0,BETO_DEAL_Z);actor.root.rotation.y=BETO_STAGE_YAW;
  const card=new Mesh(new BoxGeometry(0.39,0.5,0.056),new MeshBasicMaterial({side:DoubleSide}));holder.add(card);
  for(const lift of [0,0.5,1]) {
    actor.update(0);
    const showing=poseCallerCard(holder,new Vector3(CALLER_CARD.x,CALLER_CARD.y,CALLER_CARD.z),BETO_STAGE_YAW,false,{lift,turn:1});
    pose.pose(actor,holder,1,showing);
    actor.root.updateMatrixWorld(true);holder.updateMatrixWorld(true);skinOf(actor).skeleton.update();
    const eye=loteriaShot().pos, fore=actor.joint("foreR"), local=holder.worldToLocal(actor.handCenter("R"));
    expect(actor.handCenter("R").x,"presentation stays beside the display").toBeLessThan(holder.position.x-0.30);
    expect(holder.getWorldDirection(new Vector3()).dot(eye.clone().sub(holder.position).normalize()),"printed face towards audience").toBeGreaterThan(0.9);
    let seen=0,wristSeen=0; const rays:any[]=[];
    const expectedSkin=new Color(NPCS.beto.look.skin), colors=skinOf(actor).geometry.attributes.color;
    const seesSkin=(hit:ReturnType<Raycaster["intersectObjects"]>[number]|undefined)=>!!hit?.face && hit.object!==card &&
      Math.abs(colors.getX(hit.face.a)-expectedSkin.r)<1e-4 &&
      Math.abs(colors.getY(hit.face.a)-expectedSkin.g)<1e-4 &&
      Math.abs(colors.getZ(hit.face.a)-expectedSkin.b)<1e-4;
    // Rays at the centre and exposed palm/wrist strip; an intervening card or sleeve fails.
    for(const y of [-0.29,-0.27,-0.24,-0.225]) for(const x of [-0.02,0,0.02]) {
      const point=fore.localToWorld(new Vector3(x,y,0)), distance=point.distanceTo(eye);
      const ray=new Raycaster(eye,point.clone().sub(eye).normalize(),0,distance);
      const first=ray.intersectObjects([skinOf(actor),card])[0];
      if(seesSkin(first) && first.point.distanceTo(point)<0.09) { seen++; if(y===-0.225) wristSeen++; }
      rays.push({y,x,hit:first?.object===card?"card":first?"body":"none",delta:first?.point.distanceTo(point),local:holder.worldToLocal(point.clone()).toArray()});
    }
    expect(seen,JSON.stringify({lift,local,fore:holder.worldToLocal(fore.getWorldPosition(new Vector3())),rays})).toBeGreaterThanOrEqual(9);
    expect(wristSeen,"exposed skin strip below the sleeve").toBeGreaterThan(0);
    const thumb=actor["parts"].find(p=>p.bone.name==="grip-thumb-R")!;
    const tip=fore.worldToLocal(thumb.bone.localToWorld(new Vector3().fromBufferAttribute(thumb.geo!.attributes.position,4)));
    const hand=handGeometry(1,NPCS.beto.look.build??1,1,NPCS.beto.look.skin,NPCS.beto.look.top,true,1,false,true);
    const palm=hand.find(p=>p.role==="mitten")!.geometry;palm.computeBoundingBox();
    expect(palm.boundingBox!.containsPoint(tip),"relaxed thumb follows the palm rather than projecting beside the cuff").toBe(true);
    hand.forEach(part=>part.geometry.dispose());
  }
  actor.dispose();card.geometry.dispose();(card.material as MeshBasicMaterial).dispose();
});


it("turns surface rests towards the worktop after all room yaws", () => {
  for(const yaw of [0,1.2,-2.3]) {
    const actor=new Character(NPCS.mia.look);actor.root.rotation.y=yaw;
    actor.handSurface={x0:-0.8,x1:0.8,z0:0.15,z1:0.7,top:1.04,rest:true};
    actor.update(0);
    for(const side of sides) {
      const normal=new Vector3(side==="L"?1:-1,0,0).transformDirection(actor.joint(`fore${side}`).matrixWorld);
      expect(normal.dot(new Vector3(0,-1,0)),"palm towards the work surface").toBeGreaterThan(0.6);
      expect(actor.handCenter(side).y).toBeGreaterThan(1.09);
    }
    actor.dispose();
  }
});

it("uses the same skin colour across Jordan's exposed upper arm, forearm and hand",()=>{
  if(NPCS.jordan.look.sleeves!=="none") return; // PC keeps her existing blue long sleeves.
  const actor=new Character(NPCS.jordan.look);
  const sleeve=actor.joint("armR").getObjectByName("sleeve-R");
  const upper=actor["parts"].find(p=>p.bone===sleeve)!.geo!.attributes.color;
  const fore=actor["parts"].find(p=>p.bone===actor.joint("foreR"))!.geo!.attributes.color;
  for(let i=0;i<fore.count;i++) for(const axis of ["X","Y","Z"] as const)
    expect(fore[`get${axis}`](i)).toBeCloseTo(upper[`get${axis}`](0),7);
  actor.dispose();
});


it("gathers only opted-in long sleeves onto the wrist without changing mesh cost",()=>{
  const enabled=Object.entries(NPCS).filter(([,npc])=>npc.look.gatheredCuffs).map(([id])=>id);
  expect(enabled).toEqual(NPCS.beto?["beto"]:[]);
  for(const detail of [1,0.45]) {
    const loose=handGeometry(1,1.13,1,"#ac7351","#79a9a4",true,detail);
    const fitted=handGeometry(1,1.13,1,"#ac7351","#79a9a4",true,detail,false,true);
    expect(fitted.reduce((n,p)=>n+p.geometry.index!.count,0)).toBe(loose.reduce((n,p)=>n+p.geometry.index!.count,0));
    fitted.forEach(p=>closedGeometry(p.geometry));
    const sleeve=fitted.find(p=>p.role==="forearm")!.geometry.attributes.position;
    const hand=fitted.find(p=>p.role==="mitten")!.geometry.attributes.position;
    const distal:Vector3[]=[],wrist:Vector3[]=[],palm:Vector3[]=[];
    for(let i=0;i<sleeve.count;i++) if(sleeve.getY(i)<=-0.115+1e-6) distal.push(new Vector3().fromBufferAttribute(sleeve,i));
    for(let i=0;i<hand.count;i++) {
      if(Math.abs(hand.getY(i)+0.195)<1e-6) wrist.push(new Vector3().fromBufferAttribute(hand,i));
      if(Math.abs(hand.getY(i)+0.264)<1e-6) palm.push(new Vector3().fromBufferAttribute(hand,i));
    }
    const cuffSize=new Box3().setFromPoints(distal).getSize(new Vector3());
    const wristSize=new Box3().setFromPoints(wrist).getSize(new Vector3());
    const palmSize=new Box3().setFromPoints(palm).getSize(new Vector3());
    expect(cuffSize.x/wristSize.x).toBeLessThanOrEqual(1.3);
    expect(cuffSize.z/wristSize.z).toBeLessThanOrEqual(1.3);
    expect(cuffSize.x/palmSize.x,"end-on sleeve is proportionate to the palm").toBeLessThanOrEqual(1.3);
    for(const side of [-1,1]) expect(insideGeometry(fitted[1].geometry,new Vector3(side*0.02,-0.21,0))).toBe(true);
    for(const part of [...loose,...fitted]) part.geometry.dispose();
  }
});
