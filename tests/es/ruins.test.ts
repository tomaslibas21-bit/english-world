// Puerto Colibrí's ruins, walked into (18 Nov 2026; src/game/world/mexican.ts RUINS, ruinsWalk): the plan holds
// together (the gateway has a cell of the way-finding grid to walk through, the stairs rise evenly to the landing, the
// people stand on the lawn with a way to each from the beach's end), and the people's chats are short and off the route.
import { describe, expect, it } from "vitest";
import { Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Scene, Vector3 } from "three";
import { RUINS, ruins, ruinsBounds, ruinsGround, ruinsStairY, ruinsWalk, type Part } from "@/game/world/mexican";
import { Colliders } from "@/game/world/util";
import { NavGrid } from "@/game/nav";
import { WORLD } from "@/game/world/layout";
import { FLOORS, floorY } from "@/game/water";
import { THEME } from "@/game/world/theme";
import { SITUATION_BY_ID } from "@/content/situations";
import { ROUTE } from "@/content/route";
import { NPCS } from "@/content/npcs";
import { LOCATIONS } from "@/content/locations";

import { isRuinsChat } from "@/content/ruinsChats";
import { ruinsTalkReferent } from "@/game/world/talkNatural";
import { createCharacter } from "@/game/characters";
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

  it("shows the easel doorway from the lawn ahead of its supports", () => check((parts) => {
    const [door] = sizes(parts, "#594636");
    const target = door.getCenter(new Vector3()), eye = new Vector3(-124.2, 1.68, -60.8);
    const material = new MeshBasicMaterial();
    const easel = parts.filter(([g]) => {
      g.computeBoundingBox();
      return g.boundingBox!.min.x > R.x + RUINS.easel.x - 0.5
        && g.boundingBox!.max.x < R.x + RUINS.easel.x + 0.5
        && Math.abs(g.boundingBox!.min.z - (R.z + RUINS.easel.z)) < 0.55;
    }).map(([g, color]) => Object.assign(new Mesh(g, material), { name: String(color) }));
    try {
      const [hit] = new Raycaster(eye, target.sub(eye).normalize()).intersectObjects(easel);
      expect(hit.object.name).toBe("#594636");
    } finally { material.dispose(); }
  }));
});

/** The precinct's ground plan with the town's west edge as town.ts lays it (open at the gateway only). */
function plan() {
  FLOORS.length = 0;
  const col = new Colliders();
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

  it("there is no other way out: every wall is an edge, and the walls close round the lawn", () => {
    const { col } = plan();
    // (with the gateway shut, nothing beyond the walls is reached from the lawn: not the selva, the sea or the town)
    col.addBox(R.x + RUINS.e + 0.7, R.z + RUINS.gate, 1.4, RUINS.gateHalf * 2);
    const nav = new NavGrid(WORLD.minX - 50, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, col);
    expect(nav.path(R.x, R.z + 9, R.x - 6, R.z + 12), "the lawn itself").not.toBeNull();
    for (const [x, z] of [[R.x + RUINS.w - 4, R.z + 10], [R.x, R.z + RUINS.s + 4], [R.x - 6, R.z - 6], [R.x + 6, R.z - 9], [WORLD.minX + 5, R.z + RUINS.gate]]) expect(nav.path(R.x, R.z + 9, x, z), `${x},${z}`).toBeNull();
    const edges = col.boxes.filter((bx) => bx.tag === "edge");
    expect(edges.length).toBeGreaterThanOrEqual(10);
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
    expect(stairs!.point.z - R.z).toBeCloseTo(RUINS.stairs.foot + 0.18);
    expect(brush!.point.x - R.x).toBeCloseTo(RUINS.easel.x);
    expect(brush!.point.z - R.z).toBeCloseTo(RUINS.easel.z + 0.38);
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
    for (const [geometry] of parts) scene.add(new Mesh(geometry, material));
    const learner = createCharacter(NPCS.custodio.look);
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
        lens.setViewOffset(width, height, screen.shiftX + shot!.dx, screen.shiftY + shot!.dy, width, height);
        lens.updateMatrixWorld();
        for (const p of [ch.headJoint.getWorldPosition(new Vector3()), referent.point, ...referent.frame]) {
          const ndc = p.clone().project(lens);
          const x = (ndc.x + 1) * width / 2, y = (1 - ndc.y) * height / 2;
          expect(x, `${id} x = ${x}, y = ${y}, pose = ${shot!.pos.toArray()}`).toBeGreaterThanOrEqual(picture.x0);
          expect(x, id).toBeLessThanOrEqual(picture.x1);
          expect(y, id).toBeGreaterThanOrEqual(picture.y0);
          expect(y, id).toBeLessThanOrEqual(picture.y1);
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
