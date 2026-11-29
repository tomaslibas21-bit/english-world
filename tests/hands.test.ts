import { afterEach, describe, expect, it, vi } from "vitest";
import { Group, SkinnedMesh, Triangle, Vector3 } from "three";
import { Character } from "../src/game/characters/Character";
import { HAND, handGeometry, nearbyHandSurface, seatCueGrip } from "../src/game/characters/hands";
import { NPCS, type Look } from "../src/content/npcs";
import { getInterior } from "../src/game/world/interiors";
import { steeringHands } from "../src/game/rides/handPose";
import { makeCue } from "../src/game/billiards/table";
import { CAR_SEATS } from "../src/game/rides/shapes";
import { townCanvasDocument } from "../tools/town-canvas-stub";

const sides = ["L", "R"] as const;
afterEach(() => vi.unstubAllGlobals());
const skinOf = (ch: Character) => ch.root.children.find((o): o is SkinnedMesh => o instanceof SkinnedMesh)!;

for (const height of [0.5, 0.95, 1.12]) for (const build of [0.8, 1, 1.2]) {
  describe(`wrists at height ${height} build ${build}`, () => {
    it.each(["long", "short", "rolled", "none", "jacket", "cardigan"])("overlap with %s sleeves through motion and seated poses", (sleeve) => {
      const look: Look = { ...NPCS.vinnie.look, height, build, acc: sleeve === "cardigan" ? ["cardigan"] : [],
        sleeves: sleeve === "jacket" || sleeve === "cardigan" ? "long" : sleeve as Look["sleeves"] };
      const geometry = handGeometry(height, build, 1, look.skin, look.top, look.sleeves === "long");
      geometry[0].geometry.computeBoundingBox();
      const fore = geometry[0].geometry.boundingBox!;
      geometry.at(-2)!.geometry.computeBoundingBox();
      const palm = geometry.at(-2)!.geometry.boundingBox!;
      expect(palm.max.y - fore.min.y).toBeGreaterThan(0.012 * height);
      expect(palm.max.x - palm.min.x).toBeGreaterThan(0.11 * build * Math.sqrt(height));
      for (const part of geometry) part.geometry.dispose();
      const actor = new Character(look);
      for (const pose of ["idle", "walk", "wave", "sit"] as const) {
        actor.setAnim(pose);
        for (const busy of [null, "cup", "paper", "wheel", "tiller", "type", "wipe", "doorL", "doorR"] as const) {
          actor.busy = busy; actor.update(0.1);
          for (const side of sides) {
            const center = actor.handCenter(side);
            expect(center.toArray().every(Number.isFinite)).toBe(true);
            const expected = actor.joint(`fore${side}`).localToWorld(new Vector3(0, -HAND * height, 0.008 * build * Math.sqrt(height)));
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
    actor.root.position.set(kind === "car" ? 0.43 : -0.22, 0.2, kind === "car" ? CAR_SEATS.driver[1] : -1.2);
    actor.busy = kind === "car" ? "wheel" : "tiller"; actor.setAnim("sit"); actor.update(0);
    steeringHands(actor, frame, kind);
    if (kind === "boat") {
      const target = new Vector3(0.05, 0.98, -1.63);
      expect(actor.rightHand.getWorldPosition(new Vector3()).distanceTo(target)).toBeLessThan(0.02);
      expect(actor.handCenter("R").y).toBeGreaterThan(0.82);
      const lap = actor.root.worldToLocal(actor.handCenter("L"));
      expect(lap.z).toBeGreaterThan(0.30); // clear of the jacket/hip, above the thigh
    } else for (const side of sides) {
      const grip = side === "R" ? actor.rightHand.getWorldPosition(new Vector3()) : actor.joint("foreL").localToWorld(new Vector3(0, -HAND, 0.079 * (actor.look.build ?? 1) * Math.sqrt(actor.look.height ?? 1)));
      expect(grip.distanceTo(new Vector3(0.43 + (side === "L" ? -0.145 : 0.145), 0.98 + 0.089 * Math.cos(0.42), 0.36 - 0.089 * Math.sin(0.42)))).toBeLessThan(0.02);
    }
    actor.dispose();
  }
});

it.runIf(!!NPCS.beto)("keeps the Lotería caller's wrist and elbow above the podium during every card blend", async () => {
  const { DealArm, poseCallerCard, callerGrip } = await import("../src/game/loteria/dealPose");
  const { BETOS_STAND, CALLER_CARD } = await import("../src/game/loteria/location");
  const { BETO_STAGE_YAW, BETO_DEAL_Z, HOLDER_AT } = await import("../src/game/loteria/framing");
  const actor = new Character({ ...NPCS.beto.look, female: false });
  actor.root.position.set(BETOS_STAND.x, 0, BETO_DEAL_Z); actor.root.rotation.y = BETO_STAGE_YAW;
  const holder = new Group(), home = HOLDER_AT.clone();
  const pose = new DealArm();
  for (const lift of [0, 0.25, 0.5, 1]) for (const hidden of [false, true]) for (const weight of [0, 0.25, 0.5, 0.75, 1]) {
    actor.update(0.1);
    const showing = poseCallerCard(holder, home, BETO_STAGE_YAW, hidden, { lift, turn: 1 - lift });
    pose.pose(actor, holder, weight, showing);
    if (weight === 1) expect(actor.rightHand.getWorldPosition(new Vector3()).distanceTo(
      holder.localToWorld(callerGrip(new Vector3(), showing)))).toBeLessThan(0.025);
    expect(actor.handCenter("R").y).toBeGreaterThan(1.12);
    expect(actor.joint("foreR").getWorldPosition(new Vector3()).y).toBeGreaterThan(1.12);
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
    const prop = actor["parts"].find((part) => part.geo && part.bone.parent === fore)!.geo!;
    prop.computeBoundingBox();
    // The container is on the thumb side; the palm centre cannot be buried in its base.
    expect(prop.boundingBox!.max.x).toBeLessThan(-0.025 * width);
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
    expect(hand.z).toBeLessThan(0.4 * 0.72);
  }
  actor.dispose();
});
