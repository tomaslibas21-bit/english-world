// Puerto Colibrí's ruins, walked into (18 Nov 2026; src/game/world/mexican.ts RUINS, ruinsWalk): the plan holds
// together (the gateway has a cell of the way-finding grid to walk through, the stairs rise evenly to the landing, the
// people stand on the lawn with a way to each from the beach's end), and the people's chats are short and off the route.
import { describe, expect, it } from "vitest";
import { Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Scene, Vector3 } from "three";
import { RUINS, ruins, ruinsBounds, ruinsGround, ruinsStairY, ruinsWalk, type Part } from "@/game/world/mexican";
import { OcclusionField } from "@/game/occlusion";
import { CameraRig } from "@/game/camera";
import { Colliders } from "@/game/world/util";
import { NavGrid } from "@/game/nav";
import { OUTDOOR_NPCS, WORLD } from "@/game/world/layout";
import { FLOORS, floorY } from "@/game/water";
import { THEME } from "@/game/world/theme";
import { Conversation } from "@/convo/dialogue";
import { GLOBAL } from "@/content/global";
import { loadSituation } from "@/content/situations/catalog";
import { SITUATION_BY_ID } from "@/content/situations";
import { ROUTE } from "@/content/route";
import { NPCS } from "@/content/npcs";
import { LOCATIONS } from "@/content/locations";

import { RuinsSummitView } from "@/game/ruinsCamera";
import { PepeDiscovery } from "@/game/ruinsDiscovery";
import { covers } from "@/game/talkShot";
import { isRuinsChat, isRuinsTopic } from "@/content/ruinsChats";
import { ruinsTalkReferent } from "@/game/world/talkNatural";
import { createCharacter, withBackpack } from "@/game/characters";
import { bindConversationPose } from "@/game/talkNatural/pose";
import { TalkFraming } from "@/game/talkFraming";
import type { TalkLayout } from "@/game/talkLayout";

const CHATS = ["x06-custodio", "x07-pintora", "x08-rosario"];
const R = THEME.ruins!;

describe("the ruins' scenery", () => {
  function check(run: (parts: Part[]) => void) {
    const parts: Part[] = [];
    ruins(parts, R.x, R.z, undefined, true);
    try { run(parts); } finally { for (const [g] of parts) g.dispose(); }
  }
  const sizes = (parts: Part[], ink: string) => parts.filter(([, color]) => color === ink).map(([g]) => {
    g.computeBoundingBox();
    return g.boundingBox!;
  });

  it.each([375, 1280])("keeps Efraín and an upcoming flagstone clear at %ipx through the arch", (width) => check((parts) => {
    const gate = { x: R.x + RUINS.e + 0.7, z: R.z + RUINS.gate, halfWidth: RUINS.gateHalf };
    const height = width === 375 ? 667 : 800;
    const material = new MeshBasicMaterial();
    const meshes = parts.map(([g, ink]) => Object.assign(new Mesh(g, material), { name: String(ink) }));
    const flagstones = [...sizes(parts, "#cfc6ad"), ...sizes(parts, "#c2b89e")].map((b) => b.getCenter(new Vector3()).setY(0.06));
    const rig = new CameraRig(width / height);
    const lens = rig.cam;
    lens.fov = width === 375 ? 50 : 55;
    rig.applyViewShift(width, height, 0, width === 375 ? -height * 0.12 : 0);
    const npc = THEME.outdoorNpcs.find((n) => n.npc === "custodio")!;
    const head = new Vector3(npc.x, 1.63, npc.z);
    const player = new Vector3(-106, 0, gate.z);
    const direction = new Vector3(npc.ax!, 0, npc.az!).sub(player).normalize();
    const dt = 1 / 60;
    const scene = new Scene();
    scene.add(...meshes);
    const field = OcclusionField.fromObject(scene, { minX: R.x - 19, maxX: R.x + 22, minZ: R.z - 15, maxZ: R.z + 20 });
    rig.space = { free: (a, b) => field.free(a, b), inside: (p) => field.solidAt(p.x, p.y, p.z, 0.15),
      overSolid: (x, z) => field.overSolid(x, z) };
    rig.gateway = gate;
    rig.target.copy(player);
    rig.motion.dir = rig.yaw = Math.atan2(direction.x, direction.z);
    rig.motion.speed = 4.4;
    rig.snap();
    const frames = [];
    try {
      while (player.x > gate.x - 3.1) {
        player.addScaledVector(direction, 4.4 * dt);
        rig.target.lerp(player, 10 * dt);
        rig.motion.next.copy(player).addScaledVector(direction, 4.4 * 0.3);
        rig.update(dt, rig.motion.dir, true, true, true, width === 375);
        const dx = player.x - gate.x;
        if (dx > 0.2) continue;
        const visible = (point: Vector3) => {
          const ndc = point.clone().project(lens);
          if (Math.abs(ndc.x) > 0.94 || Math.abs(ndc.y) > 0.94) return "frame " + ndc.toArray();
          if (covers(lens.position, point, { x: player.x, y: player.y, z: player.z, top: 1.94, r: 0.38 })) return "learner";
          const direction = point.clone().sub(lens.position);
          return new Raycaster(lens.position, direction.clone().normalize(), lens.near, direction.length() - 0.04)
            .intersectObjects(meshes)[0]?.object.name ?? "clear";
        };
        const ahead = flagstones.filter((p) => p.x < player.x - 0.65 && p.x > player.x - 2.6 && Math.abs(p.z - gate.z) < 0.4);
        frames.push({ dx, efra: visible(head), stones: ahead.map((p) => [-0.2, 0, 0.2].filter((dx) =>
          visible(p.clone().setX(p.x + dx).setZ(p.z + 0.29)) === "clear").length) });
      }
      expect(frames.filter(({ efra, stones }) => efra !== "clear" || stones.every((samples) => samples < 2))).toEqual([]);
    } finally { material.dispose(); }
  }));

  it("adds recessed lime joints and opens the register inside the table footprint", () => check((parts) => {
    const cores = sizes(parts, "#968F79");
    expect(cores).toHaveLength(2);
    expect(cores.every((b) => b.max.z - b.min.z < 0.6)).toBe(true);
    for (const color of ["#FFF0D0", "#EAD7B0"]) {
      const [page] = parts.filter(([, ink]) => ink === color);
      expect(page[0].index?.count).toBe(6);
      const tilt = new Vector3().fromBufferAttribute(page[0].getAttribute("normal"), 0);
      expect(tilt.dot(new Vector3(-1, 0, -1).normalize())).toBeGreaterThan(0.4);
      const [bounds] = sizes(parts, color);
      expect(bounds.min.x).toBeGreaterThan(R.x + RUINS.table.x - 0.575);
      expect(bounds.max.z).toBeLessThan(R.z + RUINS.table.z + 0.34);
    }
  }));

  it("joins the two pages above the cover's V from the flagstone approach", () => check((parts) => {
    const material = new MeshBasicMaterial(), axis = new Vector3(0, 1, 0);
    const center = new Vector3(R.x + RUINS.table.x - 0.245, 0, R.z + RUINS.table.z);
    const eye = new Vector3(-123.2, 1.7, -67.4);
    const book = parts.filter(([, ink]) => ["#824735", "#FFF0D0", "#EAD7B0"].includes(String(ink)))
      .map(([g, ink]) => Object.assign(new Mesh(g, material), { name: String(ink) }));
    expect(book.map(({ geometry: g }) => g.index!.count / 3)).toEqual([20, 2, 2]);
    try {
      for (const u of [-0.245, -0.002, 0.002, 0.245]) {
        const y = 0.821 + 0.17 * Math.tan(25 * Math.PI / 180) + Math.abs(u) * 0.025 / 0.27;
        const target = new Vector3(u, y, 0).applyAxisAngle(axis, -2.34).add(center);
        const [hit] = new Raycaster(eye, target.clone().sub(eye).normalize()).intersectObjects(book);
        expect(hit?.object.name).toBe(u < 0 ? "#FFF0D0" : "#EAD7B0");
        expect(hit.point.distanceTo(target)).toBeLessThan(1e-4);
      }
      const edge = (mesh: Mesh) => {
        const local = new Vector3(), points: number[][] = [];
        const p = mesh.geometry.getAttribute("position");
        for (let i = 0; i < p.count; i++) {
          local.fromBufferAttribute(p, i).sub(center).applyAxisAngle(axis, 2.34);
          if (Math.abs(local.x) < 1e-4) points.push([local.y, local.z]);
        }
        return points.sort((a, b) => a[1] - b[1]);
      };
      expect(edge(book[1])).toHaveLength(2);
      expect(edge(book[1])).toEqual(edge(book[2]));
    } finally { material.dispose(); }
  }));

  it("seats both stucco remnants on the outward temple faces", () => check((parts) => {
    const patches = sizes(parts, "#a8553e").filter((b) => b.min.y > 6);
    expect(patches).toHaveLength(2);
    expect(patches[0].min.z - R.z).toBeCloseTo(-1.646, 3);
    expect(patches[1].min.z - R.z).toBeCloseTo(-1.796, 3);
    expect(patches[0].max.x - patches[0].min.x).toBeCloseTo(0.86);
  }));

  it("builds the painted temple, three colored threads and the raised iguana in the ruins parts", () => check((parts) => {
    expect(sizes(parts, "#C88752")).toHaveLength(1);
    expect(sizes(parts, "#795339")).toHaveLength(2);
    for (const ink of ["#D95442", "#E5AE39", "#278D84"]) {
      const [thread] = sizes(parts, ink);
      expect(thread.max.y).toBeGreaterThan(0.73);
    }
    expect(sizes(parts, "#526940")).toHaveLength(3);
  }));

  it("shows the easel doorway from the lawn and the painter's arrival spot", () => check((parts) => {
    const [door] = sizes(parts, "#594636");
    const target = door.getCenter(new Vector3());
    const painter = OUTDOOR_NPCS.find(({ npc }) => npc === "pintora")!;
    const eyes = [new Vector3(-124.2, 1.68, -60.8), new Vector3(painter.ax!, 1.68, painter.az!)];
    const material = new MeshBasicMaterial();
    const easel = parts.filter(([g]) => {
      g.computeBoundingBox();
      return g.boundingBox!.min.x > R.x + RUINS.easel.x - 0.5
        && g.boundingBox!.max.x < R.x + RUINS.easel.x + 0.5
        && Math.abs(g.boundingBox!.min.z - (R.z + RUINS.easel.z)) < 0.55;
    }).map(([g, color]) => Object.assign(new Mesh(g, material), { name: String(color) }));
    try {
      for (const eye of eyes) {
        const [hit] = new Raycaster(eye, target.clone().sub(eye).normalize()).intersectObjects(easel);
        expect(hit?.object.name).toBe("#594636");
      }
    } finally { material.dispose(); }
  }));
});

/** The precinct's ground plan with the town's west edge as town.ts lays it (open at the gateway only). */
function plan() {
  FLOORS.length = 0;
  const col = new Colliders();
  const parts: Part[] = [];
  ruins(parts, R.x, R.z, undefined, true, undefined, col);
  for (const [geometry] of parts) geometry.dispose();
  ruinsWalk(col, R.x, R.z);
  const g0 = R.z + RUINS.gate - RUINS.gateHalf, g1 = R.z + RUINS.gate + RUINS.gateHalf;
  col.addBox(WORLD.minX - 1, (g0 - 110) / 2, 2, g0 + 110);
  col.addBox(WORLD.minX - 1, (g1 + 20) / 2, 2, 20 - g1);
  return { col, nav: new NavGrid(WORLD.minX - 50, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, col) };
}

describe("the ruins' plan", () => {
  it("is switched on, with the cenote's opening of the town's west edge", () => {
    expect(R.walk).toBe(true);
    expect(THEME.cenote?.walk).toBe(true);
  });

  it("the stairs rise evenly from the lawn to the landing", () => {
    const S = RUINS.stairs;
    expect(ruinsStairY(S.foot)).toBe(0);
    expect(ruinsStairY(S.top)).toBeCloseTo(S.rise, 6);
    expect(ruinsStairY(S.foot + 2)).toBe(0);
    expect(ruinsStairY(S.top - 2)).toBe(S.rise);
    let last = -1;
    for (let dz = S.foot; dz >= S.top; dz -= 0.1) { const y = ruinsStairY(dz); expect(y).toBeGreaterThanOrEqual(last); expect(y - Math.max(0, last)).toBeLessThan(0.12); last = y; }
    plan();
    // (the floors the town lists: the stairs' middle and the landing, as high as they are built)
    expect(floorY(R.x, R.z + (S.foot + S.top) / 2)).toBeCloseTo(S.rise / 2, 2);
    expect(floorY(R.x + RUINS.landing.half - 0.3, R.z + (RUINS.landing.back + S.top) / 2)).toBe(S.rise);
    expect(floorY(R.x + 5, R.z + 10)).toBe(0);
  });

  it("distinguishes the actual treads, landing and lawn from nearby shore", () => {
    const { stairs, landing } = RUINS;
    expect(ruinsGround(0, stairs.foot)).toBe("stairs");
    expect(ruinsGround(stairs.half, stairs.top + 0.5)).toBe("stairs");
    expect(ruinsGround(landing.half, landing.back)).toBe("landing");
    expect(ruinsGround(4, stairs.foot + 1)).toBe("lawn");
    expect(ruinsGround(stairs.half + 1, stairs.top + 1)).toBeUndefined();
    expect(ruinsGround(0, landing.back - 0.1)).toBeUndefined();
  });

  it("from the beach's end there is a way in through the gateway to each of the people, to the foot of the stairs and up to the landing", () => {
    const { nav } = plan();
    const from: [number, number] = [WORLD.minX + 5, R.z + RUINS.gate];
    const people = THEME.outdoorNpcs.filter((n) => ["custodio", "pintora", "rosario"].includes(n.npc));
    expect(people.map((p) => p.npc).sort()).toEqual(["custodio", "pintora", "rosario"]);
    const b = ruinsBounds(R.x, R.z, WORLD.minX);
    for (const p of people) {
      // on the lawn, the place to stand and talk a step or two before them, in the direction they face
      expect(p.x > R.x + RUINS.w && p.x < R.x + RUINS.e && p.z > R.z + RUINS.n && p.z < R.z + RUINS.s, p.npc).toBe(true);
      expect(Math.hypot(p.ax! - p.x, p.az! - p.z), p.npc).toBeGreaterThan(1.4);
      expect(Math.hypot(p.ax! - p.x, p.az! - p.z), p.npc).toBeLessThan(2.2);
      expect(Math.hypot(Math.sin(p.rot) - (p.ax! - p.x) / 1.8, Math.cos(p.rot) - (p.az! - p.z) / 1.8), p.npc + " faces the spot").toBeLessThan(0.1);
      const path = nav.path(from[0], from[1], p.ax!, p.az!);
      expect(path, p.npc + ": a way").not.toBeNull();
      expect(path!.every(([x, z]) => x > b.minX && x < b.maxX + 6 && z > b.minZ && z < b.maxZ), p.npc + ": inside the walls all the way").toBe(true);
    }
    expect(nav.path(from[0], from[1], R.x, R.z + RUINS.stairs.foot + 1)).not.toBeNull();
    expect(nav.path(from[0], from[1], R.x, R.z + RUINS.stairs.top + 0.04)).not.toBeNull();
  });

  it("the physical walls and terrain limits close the lawn to walking", () => {
    const { col } = plan();
    // (with the gateway shut, nothing beyond the walls is reached from the lawn: not the selva, the sea or the town)
    col.addBox(R.x + RUINS.e + 0.7, R.z + RUINS.gate, 1.4, RUINS.gateHalf * 2);
    const nav = new NavGrid(WORLD.minX - 50, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, col);
    expect(nav.path(R.x, R.z + 9, R.x - 6, R.z + 12), "the lawn itself").not.toBeNull();
    for (const [x, z] of [[R.x + RUINS.w - 4, R.z + 10], [R.x, R.z + RUINS.s + 4], [R.x - 6, R.z - 6], [R.x + 6, R.z - 9], [WORLD.minX + 5, R.z + RUINS.gate]]) expect(nav.path(R.x, R.z + 9, x, z), `${x},${z}`).toBeNull();
    const tops = col.boxes.flatMap((box) => box.top === undefined ? [] : [box.top]);
    expect(tops.length).toBeGreaterThan(20);
    expect(tops.some((top) => top > 1.3 && top < 2.5)).toBe(true);
    // (what one jumps onto is not an edge: the platform, the bench)
    expect(col.boxes.some((bx) => !bx.tag && Math.abs((bx.minX + bx.maxX) / 2 - (R.x + RUINS.platform.x)) < 0.01)).toBe(true);
  });
});

describe("the people of the ruins", () => {
  it("each has a short chat off the route, at the ruins", () => {
    expect(LOCATIONS.ruinas.kind).toBe("outdoor");
    for (const id of CHATS) {
      const s = SITUATION_BY_ID[id];
      expect(s, id).toBeTruthy();
      expect(s.bonus, id).toBe(true);
      expect(ROUTE.some((r) => r.id === id), id).toBe(false);
      expect(s.location, id).toBe("ruinas");
      expect(NPCS[s.npc], id).toBeTruthy();
      expect(THEME.outdoorNpcs.some((n) => n.npc === s.npc), id).toBe(true);
      // short: two things to do, a handful of lines of theirs, a few of the learner's
      expect(s.steps.length, id).toBe(2);
      expect(Object.keys(s.lines).length, id).toBeLessThanOrEqual(20);
      expect(Object.values(s.hints ?? {}).flatMap((g) => g.items).length, id).toBeLessThanOrEqual(10);
    }
  });

  it("uses the three authored line keys and their props only at the ruins", () => {
    const [stairs, brush, pepe] = CHATS.map(ruinsTalkReferent);
    expect([stairs, brush, pepe].map((ref) => [ref?.lines, ref?.kind, ref?.prop])).toEqual([
      [["climb", "up"], "point", "stairs"], [["greet"], "brush", "canvas"], [["is_iguana"], "look", "stone"],
    ]);
    for (const [i, id] of CHATS.entries()) {
      expect(isRuinsChat(id)).toBe(true);
      const ref = [stairs, brush, pepe][i]!;
      for (const line of ref.lines) expect(SITUATION_BY_ID[id].lines[line]).toBeDefined();
    }
    expect(stairs!.point.x).toBe(R.x);
    const S = RUINS.stairs;
    expect(stairs!.point.z - R.z).toBeCloseTo(S.foot - (S.foot - S.top) / S.treads / 2);
    expect(stairs!.point.y).toBeCloseTo(S.rise / S.treads + 0.02);
    expect(brush!.point.x - R.x).toBeCloseTo(RUINS.easel.x);
    expect(brush!.point.z - brush!.silhouette!.samples[4].z).toBeCloseTo(0.055);
    expect(pepe!.point.x - R.x).toBeCloseTo(RUINS.rock.x + 0.05);
    expect(pepe!.point.z - R.z).toBeCloseTo(RUINS.rock.z);
    expect(isRuinsChat("s72-cafe")).toBe(false);
    expect(ruinsTalkReferent("s72-cafe")).toBeUndefined();
  });

  it("the keeper and the weaver say usted, the young painter tú", () => {
    expect(NPCS.custodio.informal).toBeFalsy();
    expect(NPCS.rosario.informal).toBeFalsy();
    expect(NPCS.pintora.informal).toBe(true);
    expect(NPCS.pintora.gender).toBe("f");
    expect(NPCS.rosario.gender).toBe("f");
    expect(NPCS.custodio.gender).toBe("m");
  });
});


describe("the ruins conversations' camera", () => {
  const widths = [375, 1280];
  it.each(widths)("fits each speaker and physical referent at %ipx", (width) => {
    const height = width === 375 ? 667 : 800;
    const picture = { x0: 10, x1: width === 375 ? 365 : 755, y0: 10, y1: width === 375 ? 177 : 790 };
    const screen: TalkLayout = { width, height, viewportHeight: height, picture,
      shiftX: width / 2 - (picture.x0 + picture.x1) / 2,
      shiftY: height / 2 - (picture.y0 + (picture.y1 - picture.y0) * 0.46),
      obstacles: width === 375 ? [{ x0: 290, x1: 375, y0: 114, y1: 167 }] : [] };
    const parts: Part[] = [];
    ruins(parts, R.x, R.z, undefined, true);
    const material = new MeshBasicMaterial(), scene = new Scene();
    for (const [geometry, ink] of parts) scene.add(Object.assign(new Mesh(geometry, material), { name: String(ink) }));
    const learner = createCharacter(withBackpack({ female: true, skin: "#f2d3bd",
      hair: { style: "long", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" }));
    scene.add(learner.root);
    const actors = CHATS.map((id) => {
      const npc = SITUATION_BY_ID[id].npc;
      const { x, z, rot, ax, az } = THEME.outdoorNpcs.find((a) => a.npc === npc)!;
      const ch = createCharacter(NPCS[npc].look);
      ch.root.position.set(x, 0, z);
      ch.root.rotation.y = rot;
      ch.update(0);
      scene.add(ch.root);
      return { id, ch, ax: ax!, az: az!, rot };
    });
    const lens = new PerspectiveCamera(50, width / height, 0.1, 900);
    try {
      for (const { id, ch, ax, az, rot } of actors) {
        learner.root.position.set(ax, 0, az);
        learner.root.rotation.y = rot + Math.PI;
        learner.update(0);
        const referent = ruinsTalkReferent(id)!;
        const shot = new TalkFraming().fit({ speaker: { ch, rot }, learner, people: actors.map((a) => a.ch),
          scene, screen, lens, max: 30, referent, allowNear: false });
        expect(shot, id).not.toBeNull();
        lens.position.copy(shot!.pos);
        lens.lookAt(shot!.look);
        lens.fov = shot!.fov;
        lens.near = shot!.nearPlane;
        lens.setViewOffset(width, height, screen.shiftX + shot!.dx, screen.shiftY + shot!.dy, width, height);
        lens.updateMatrixWorld();
        for (const p of [ch.headJoint.getWorldPosition(new Vector3()), referent.point, ...referent.frame]) {
          const ndc = p.clone().project(lens);
          const x = (ndc.x + 1) * width / 2, y = (1 - ndc.y) * height / 2;
          expect(x, `${id} x = ${x}, y = ${y}, pose = ${shot!.pos.toArray()}`).toBeGreaterThanOrEqual(picture.x0);
          expect(x, `${id} ${lens.position.toArray()}`).toBeLessThanOrEqual(picture.x1);
          expect(y, id).toBeGreaterThanOrEqual(picture.y0);
          expect(y, id).toBeLessThanOrEqual(picture.y1);
        }
        if (referent.kind === "point") {
          const pose = bindConversationPose(ch)!;
          const rig = ch.naturalRig!()!;
          pose.referTo(1, referent, 0);
          const learnerMeshes: Mesh[] = [];
          learner.root.traverseVisible((object) => { if ((object as Mesh).isMesh) learnerMeshes.push(object as Mesh); });
          for (let n = 1; n <= 39; n++) {
            ch.update(1 / 60);
            if (n < 8) continue;
            ch.root.updateMatrixWorld(true);
            const arms = [[rig.upperL, rig.foreL], [rig.upperR, rig.foreR]].map(([upper, fore]) => {
              const shoulder = upper.getWorldPosition(new Vector3());
              const tip = fore.localToWorld(new Vector3(0, -rig.handLength, 0));
              return { tip, aim: tip.clone().sub(shoulder).normalize().dot(referent.point.clone().sub(shoulder).normalize()) };
            });
            const { tip, aim } = arms.sort((a, b) => b.aim - a.aim)[0];
            expect(aim).toBeGreaterThan(0.85);
            for (let sample = 0; sample <= 12; sample++) {
              const point = tip.clone().lerp(referent.point, sample / 12);
              const direction = point.clone().sub(lens.position);
              const ray = new Raycaster(lens.position, direction.clone().normalize(), lens.near, direction.length() - 0.02);
              expect(ray.intersectObjects(learnerMeshes), `point at frame ${n}, sample ${sample}, from ${lens.position.toArray()}`).toHaveLength(0);
              const ndc = point.project(lens);
              expect((ndc.x + 1) * width / 2).toBeGreaterThanOrEqual(picture.x0);
              expect((ndc.x + 1) * width / 2).toBeLessThanOrEqual(picture.x1);
              expect((1 - ndc.y) * height / 2).toBeGreaterThanOrEqual(picture.y0);
              expect((1 - ndc.y) * height / 2).toBeLessThanOrEqual(picture.y1);
            }
          }
          pose.interrupt();
          ch.update(0);
        }
        if (referent.silhouette) {
          const palette = referent.kind === "brush" ? ["#DBE5CE", "#54AFB2", "#9DB678", "#C88752", "#594636"]
            : ["#526940", "#6c7a4d", "#788c52", "#b8a652", "#302c20"];
          const hits = referent.silhouette.samples.filter((p) => {
            const direction = p.clone().sub(lens.position);
            const ray = new Raycaster(lens.position, direction.clone().normalize(), lens.near, direction.length() + 0.05);
            return palette.includes(ray.intersectObjects(scene.children, true)[0]?.object.name);
          }).map((p) => p.clone().project(lens));
          expect(hits.length, `${id} visible colors from ${shot!.pos.toArray()}`).toBeGreaterThanOrEqual(6);
          const span = Math.max(...hits.flatMap((a) => hits.map((b) => Math.hypot((a.x - b.x) * width / 2, (a.y - b.y) * height / 2))));
          expect(span, id).toBeGreaterThanOrEqual(referent.silhouette.minSpan);
          if (referent.kind === "brush") {
            const pose = bindConversationPose(ch)!;
            const rig = ch.naturalRig!()!;
            pose.referTo(1, referent, 0);
            const wrist = () => {
              ch.root.updateMatrixWorld();
              return [rig.foreL, rig.foreR].map((fore) =>
                fore.localToWorld(new Vector3(0, -rig.handLength * 0.9, 0)).project(lens));
            };
            for (let n = 0; n < 22; n++) ch.update(1 / 60);
            const early = wrist();
            for (let n = 0; n < 15; n++) ch.update(1 / 60);
            const late = wrist();
            const minX = Math.min(...hits.map((p) => p.x)) - 26 / width;
            const maxX = Math.max(...hits.map((p) => p.x)) + 26 / width;
            const minY = Math.min(...hits.map((p) => p.y)) - 26 / height;
            const maxY = Math.max(...hits.map((p) => p.y)) + 26 / height;
            const onPaint = (p: Vector3) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;
            expect(early.some((p, j) => onPaint(p) && onPaint(late[j]) && Math.abs(p.x - late[j].x) * width / 2 >= (width === 375 ? 5 : 7)),
              JSON.stringify({ early, late, minX, maxX, minY, maxY })).toBe(true);
            pose.interrupt();
            ch.update(0);
          }
        }
      }
    } finally {
      learner.dispose?.();
      for (const { ch } of actors) ch.dispose?.();
      for (const [geometry] of parts) geometry.dispose();
      material.dispose();
    }
  });
});

describe("Pepe on the lawn", () => {
  const point = ruinsTalkReferent("x08-rosario")!.point;
  const viewer = point.clone().add(new Vector3(1.75, -point.y, 0));
  const cam = new PerspectiveCamera(50, 375 / 667, 0.1, 900);
  cam.position.copy(viewer).add(new Vector3(2.5, 2, 0));
  cam.lookAt(point);
  cam.updateMatrixWorld();
  const visible = () => true;

  it("replays only once per invitation after a continuous half-second of facing and seeing Pepe", () => {
    const discovery = new PepeDiscovery(point);
    const face = -Math.PI / 2;
    const tick = (dt: number, heading = face, onLawn = true, clear = visible) =>
      discovery.update(dt, viewer, heading, cam, onLawn, clear);
    expect(tick(1)).toBe(false);
    discovery.arm();
    expect(tick(0.49)).toBe(false);
    expect(tick(1, Math.PI)).toBe(false);
    expect(tick(0.49)).toBe(false);
    expect(tick(1, face, false)).toBe(false);
    expect(tick(0.49)).toBe(false);
    expect(tick(1, face, true, () => false)).toBe(false);
    expect(tick(0.49)).toBe(false);
    expect(tick(0.01)).toBe(true);
    expect(tick(1)).toBe(false);
    discovery.arm();
    expect(tick(0.5)).toBe(true);
  });

  it("rejects a distant player or an iguana outside the walking camera", () => {
    const discovery = new PepeDiscovery(point);
    discovery.arm();
    expect(discovery.update(1, viewer.clone().add(new Vector3(0.26, 0, 0)), -Math.PI / 2, cam, true, visible)).toBe(false);
    const away = cam.clone();
    away.lookAt(viewer.clone().setX(viewer.x + 10));
    away.updateMatrixWorld();
    expect(discovery.update(1, viewer, -Math.PI / 2, away, true, visible)).toBe(false);
  });

  it("is visible from the bench approach with the walking camera over one shoulder", () => {
    const { nav } = plan(), from = THEME.outdoorNpcs.find((n) => n.npc === "rosario")!;
    const player = new Vector3(R.x - 9.7, 0, R.z + 6.95);
    expect(nav.path(from.ax!, from.az!, player.x, player.z)).not.toBeNull();
    const heading = Math.atan2(point.x - player.x, point.z - player.z);
    const rig = new CameraRig(375 / 667);
    rig.target.copy(player);
    rig.yaw = heading - 0.7;
    rig.applyViewShift(375, 667, 0, -0.12 * 667);
    const parts: Part[] = [];
    const material = new MeshBasicMaterial(), scene = new Scene();
    ruins(parts, R.x, R.z, undefined, true);
    for (const [g] of parts) scene.add(new Mesh(g, material));
    try {
      const field = OcclusionField.fromObject(scene, { minX: R.x - 20, maxX: R.x + 20, minZ: R.z - 15, maxZ: R.z + 20 });
      rig.space = { free: (a, b) => field.free(a, b), inside: (p) => field.solidAt(p.x, p.y, p.z, 0.15),
        overSolid: (x, z) => field.overSolid(x, z) };
      rig.snap();
      rig.applyPose();
      const clear = (eye: Vector3, target: Vector3) => {
        const torso = { x: player.x, y: 0, z: player.z, top: 1.8, r: 0.3 };
        const near = target.clone().lerp(eye, 0.18 / target.distanceTo(eye));
        return (eye !== rig.cam.position || !covers(eye, target, torso)) && field.free(eye, near) >= 0.999;
      };
      const discovery = new PepeDiscovery(point);
      discovery.arm();
      expect(discovery.update(0.5, player, heading, rig.cam, true, clear)).toBe(true);
    } finally {
      material.dispose();
      for (const [g] of parts) g.dispose();
    }
  });

  it("arms after the stone line and leaves the familiar answer alone", async () => {
    const sit = (await loadSituation("x08-rosario"))!;
    for (const [answer, first] of [["¿Quién es Pepe?", "is_iguana"], ["Sí, es la iguana.", "king"]]) {
      const chat = new Conversation(sit, { global: GLOBAL, npcs: NPCS, player: { name: "Ana", surname: "", gender: "f" }, visits: 0, seed: 1 });
      chat.start();
      chat.input("Sí, mucho calor.");
      const out = chat.input(answer);
      expect(out.lines.slice(0, 2).map((line) => line.lineId)).toEqual([first, "sun"]);
      expect(out.events).toEqual(first === "is_iguana" ? [{ name: "ruins-pepe", at: 1, data: undefined }] : []);
    }
  });

  it("recognizes each resident's authored question or observation as the visit's subject", () => {
    for (const [sit, intent] of [["x06-custodio", "q_up"], ["x07-pintora", "like_it"], ["x08-rosario", "who_q"]]) {
      expect(isRuinsTopic(sit, [{ intent }])).toBe(true);
      expect(isRuinsTopic(sit, [{ intent: "g_thanks" }])).toBe(false);
    }
  });
});

describe("the summit view", () => {
  const { stairs } = RUINS;
  const topZ = R.z + stairs.top;
  const config = { x: R.x, topZ, height: stairs.rise, onLanding: false, wide: true };
  const clear = { inside: () => false, free: () => 1 };

  it("finds a clear shoulder before the last tread and holds it through the 0.8 s desktop reveal", () => {
    const view = new RuinsSummitView();
    const where = (remaining: number) => new Vector3(R.x, ruinsStairY(stairs.top + remaining), topZ + remaining);
    view.update(1 / 60, where(2), config, clear, false);
    expect(view.weight).toBe(0);
    const west = { ...clear, free: (_: Vector3, lens: Vector3) => lens.x < R.x ? 1 : 0 };
    view.update(1 / 60, where(1.5), config, west, false);
    expect(view.weight).toBeGreaterThan(0);
    expect(view.position.x).toBeLessThan(R.x);
    view.update(1 / 60, where(0.24), config, clear, false);
    expect(view.weight).toBe(1);
    expect(view.position.x).toBeLessThan(R.x);
    const at = where(-0.4), landing = { ...config, onLanding: true };
    view.update(0, at, landing, clear, false);
    const opening = view.look.x;
    view.update(0.4, at, landing, clear, false);
    expect(opening - view.look.x).toBeCloseTo(2.35 / 2);
    view.update(0.4, at, landing, clear, false);
    expect(opening - view.look.x).toBeCloseTo(2.35);
    view.update(1, at, landing, clear, false);
    expect(opening - view.look.x).toBeCloseTo(2.35);
  });

  it("lets manual look take over and uses a steady phone shot at the top", () => {
    const view = new RuinsSummitView(), at = new Vector3(R.x, stairs.rise, topZ - 0.5);
    const phone = { ...config, onLanding: true, wide: false };
    view.update(0, at, phone, clear, false);
    const opening = view.look.clone();
    view.update(1, at, phone, clear, false);
    expect(view.look.toArray()).toEqual(opening.toArray());
    view.release();
    expect(view.weight).toBe(0);
    view.update(1, at, phone, clear, false);
    expect(view.weight).toBe(0);
    view.update(0, at, undefined, clear, false);
    view.update(0, at, phone, clear, false);
    expect(view.weight).toBe(1);
  });

  it.each([[375, 667], [1280, 800]])("keeps the feet and a doorway clear on the actual stairs at %i px", (width, height) => {
    const parts: Part[] = [];
    ruins(parts, R.x, R.z, undefined, true);
    const material = new MeshBasicMaterial(), scene = new Scene();
    for (const [g] of parts) scene.add(new Mesh(g, material));
    const field = OcclusionField.fromObject(scene, { minX: R.x - 20, maxX: R.x + 20, minZ: R.z - 15, maxZ: R.z + 20 });
    const rig = new CameraRig(width / height);
    rig.space = { free: (a, b) => field.free(a, b), inside: (p) => field.solidAt(p.x, p.y, p.z, 0.15),
      overSolid: (x, z) => field.overSolid(x, z) };
    rig.yaw = Math.PI;
    rig.target.set(R.x, ruinsStairY(stairs.top + 2.3), topZ + 2.3);
    rig.snap();
    rig.cam.fov = rig.fovFor(width, height, false);
    rig.applyViewShift(width, height, 0, width < height ? -0.12 * height : 0);
    rig.cam.updateProjectionMatrix();
    const door = new Vector3(R.x, stairs.rise + 1.06, topZ - 1.16);
    try {
      for (let i = 0; i < 140; i++) {
        const remaining = Math.max(-0.72, 2.3 - i / 60 * 2.4);
        const p = new Vector3(R.x, ruinsStairY(stairs.top + remaining), topZ + remaining);
        rig.target.lerp(p, 1 / 6);
        rig.motion.dir = Math.PI;
        rig.motion.speed = remaining > -0.72 ? 2.4 : 0;
        rig.motion.next.copy(rig.target).z -= remaining > -0.72 ? 0.72 : 0;
        rig.summit = { ...config, onLanding: remaining <= 0, wide: width > height };
        rig.update(1 / 60, Math.PI, remaining > -0.72, true, true);
        rig.cam.updateMatrixWorld();
        if (p.y < 4.7) continue;
        if (width < height) {
          const feet = p.clone().project(rig.cam);
          const x = (feet.x + 1) * width / 2, y = (1 - feet.y) * height / 2;
          expect(Math.hypot(x - 88, y - (height - 88)), `joystick clearance at ${remaining} m, foot at ${x}, ${y}`).toBeGreaterThan(73);
        }
        for (const target of [p.clone().add(new Vector3(0, 0.25, 0)), door]) {
          const ndc = target.clone().project(rig.cam);
          expect(Math.max(Math.abs(ndc.x), Math.abs(ndc.y)), `tread ${remaining}, ${ndc.toArray()}`).toBeLessThan(0.96);
          const direction = target.clone().sub(rig.cam.position);
          const ray = new Raycaster(rig.cam.position, direction.clone().normalize(), rig.cam.near, direction.length() - 0.06);
          const hits = ray.intersectObjects(scene.children);
          const at = hits[0]?.point.toArray();
          expect(hits.length, `tread ${remaining}, ${target.toArray()}, camera ${rig.cam.position.toArray()}, hit ${at}`).toBe(0);
        }
      }
      const before = rig.cam.quaternion.clone();
      rig.drag(66, 4);
      expect(before.angleTo(rig.cam.quaternion)).toBeGreaterThan(0.2);
      for (let i = 0; i < 6; i++) rig.update(1 / 60, Math.PI, false, true, true);
      expect(before.angleTo(rig.cam.quaternion)).toBeGreaterThan(0.035);
    } finally {
      material.dispose();
      for (const [g] of parts) g.dispose();
    }
  });

});
