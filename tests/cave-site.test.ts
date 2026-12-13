import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { BEACH_Z, ROADS, SEA_Z, WORLD } from "../src/game/world/layout";
import { BAY, floorY, sandY } from "../src/game/water";
import { Color, Group, Mesh, PerspectiveCamera, Raycaster, Vector3, type BufferGeometry, type ShaderMaterial } from "three";
import { collisionRanges } from "../src/game/collisionGeometry";
import { buildTown, HILL_MARGIN, type Town } from "../src/game/world/town";
import { NavGrid } from "../src/game/nav";
import {
  COVE_APPROACH, COVE_DOORS, RING_MAPLES, RING_STAIRS, RING_STONES, RING_TARGET, RING_WALL_CIRCLES,
  SLATE_COVE, STONE_RING, filterSlateCoveNav, inSlateCove,
} from "../src/game/world/slateCovePlan";
import { Colliders } from "../src/game/world/util";
import { ROAD_EDGES } from "../src/content/road";
import { SlateCoveArt } from "../src/game/world/slateCoveArt";
import { approachZ, exitCoordinates, exitHalf, frameFor, roadCenter } from "../src/game/world/roadExit";
import { buildSlateCove } from "../src/game/world/slateCove";
import { Ledges } from "../src/game/ledges";
import * as caveCode from "../src/game/cave/zone";
import { applyCaveEvent, buildCaveZone, caveRouting, caveRules, countCaveVisit, type CaveZone } from "../src/game/cave/zone";
import { CaveLoader, CaveTravel, coveDoorNear } from "../src/game/cave/travel";
import { EXITS, SPAWNS, floorY as caveFloorY } from "../src/game/cave/plan";
import { CHAMBERS, GATES } from "../src/game/world/slateCave";
import { emptyCave } from "../src/game/cave/progress";
import { Hop } from "../src/game/movement";
import { CameraRig } from "../src/game/camera";
import { readPlayStats } from "../src/state/playStats";
import { useStore } from "../src/state/store";

describe("Harbor Road and the west shore", () => {
  it("keeps the town and bay footprints and the two western road ends", () => {
    expect(WORLD).toEqual({ minX: -112, maxX: 182, minZ: -104, maxZ: 96 });
    expect([BEACH_Z, SEA_Z, HILL_MARGIN]).toEqual([-64, -72, 40]);
    expect(ROADS[0]).toMatchObject({ x1: -104, z1: -55, name: "Harbor Road" });
    expect(ROADS[1]).toMatchObject({ x1: -112, z1: -8 });
    expect(BAY).toEqual({ x0: -106, x1: 176, z0: -146 });
  });

  it("uses the dry terrain at the Harbor Road turn and the north lip", () => {
    for (const [x, z] of [[-101, -55], [-108, -59], [-112, -59], [-140, -68]]) {
      expect(sandY(x, z)).toBe(0);
      expect(floorY(x, z)).toBe(0);
    }
  });
});

const canvasMock = () => {
  const canvas = { width: 0, height: 0 } as HTMLCanvasElement;
  const context = new Proxy({
    canvas, measureText: (text: string) => ({ width: text.length * 8 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }, { get: (o, k) => Reflect.get(o, k) ?? (() => undefined) });
  canvas.getContext = (() => context) as unknown as typeof canvas.getContext;
  return canvas;
};

describe("the dry headland and ring", () => {
  let town: Town, nav: NavGrid;
  beforeAll(() => {
    vi.stubGlobal("document", { createElement: canvasMock });
    town = buildTown();
    nav = new NavGrid(SLATE_COVE.minX, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, town.colliders, 0.45);
    filterSlateCoveNav(nav, town.colliders);
  });
  afterAll(() => vi.unstubAllGlobals());

  it("keeps a landmark on the cold Harbor Road approach and swaps to detail before the bend", async () => {
    const parent = new Group(), cove = new SlateCoveArt();
    const exit = ROAD_EDGES.find(({ id }) => id === "harbor-west")!;
    try {
      cove.update(parent, true, -35, -55);
      const outline = parent.getObjectByName("slate-cove-silhouette")!;
      expect(outline.visible).toBe(true);
      expect(parent.getObjectByName("slate-cove-footpath-sign")?.visible).toBe(true);
      cove.update(parent, true, -50, -55);
      expect(outline.visible).toBe(true);
      await vi.waitFor(() => expect(cove.ready).toBe(true));
      const detail = parent.getObjectByName("slate-cove")!;
      const crest = frameFor(exit).origin;
      for (let x = -56; x >= crest.x; x -= 0.1) {
        cove.update(parent, true, x, approachZ(exit, x));
        expect(outline.visible).not.toBe(detail.visible);
        if (x < exit.bend!.from) expect(detail.visible).toBe(true);
      }
      for (const door of Object.values(COVE_DOORS)) {
        cove.update(parent, true, door.out.x, door.out.z);
        expect(detail.visible).toBe(true);
        expect(cove.prompt(door.id)).toBeDefined();
      }
    } finally { cove.dispose(); }
    expect(parent.children).toHaveLength(0);
  });

  it("keeps the mouth and stair relief in the single Slate Cove draw and off its sampling surface", () => {
    const cove = buildSlateCove(), { geometry } = cove;
    const authored = collisionRanges(geometry).reduce((n, [lo, hi]) => n + hi - lo, 0) / 3;
    const triangles = geometry.drawRange.count / 3;
    expect(authored).toBe(9354);
    expect(triangles - authored).toBe(40 + 26 + 96);
    expect(geometry.groups).toHaveLength(0);
    expect(cove.castShadow).toBe(false);
    expect(cove.material.vertexColors).toBe(true);
    const { position, color } = geometry.attributes, sample = new Color();
    const joint: Vector3[] = [], cheek: Vector3[] = [], threshold: Vector3[] = [], trail: Vector3[] = [];
    for (let i = 0; i < geometry.drawRange.count; i++) {
      const hex = sample.fromBufferAttribute(color, i).getHexString();
      if (hex === "607079") joint.push(new Vector3().fromBufferAttribute(position, i));
      if (hex === "43545b") cheek.push(new Vector3().fromBufferAttribute(position, i));
      if (hex === "777e75") threshold.push(new Vector3().fromBufferAttribute(position, i));
      if (hex === "bebfb0") trail.push(new Vector3().fromBufferAttribute(position, i));
    }
    expect(joint.some(v => Math.abs(v.z + 52.7) < 0.001 && Math.abs(v.y - 1.81) < 0.001)).toBe(true);
    const main = COVE_DOORS.main;
    const foot = new Vector3(main.x + 0.23, 0.023, main.z - (main.width / 2 + 0.22 - 0.45));
    expect(cheek.some(v => Math.abs(v.x - foot.x) < 0.001 && Math.abs(v.z - foot.z) < 0.001
      && threshold.some(w => v.equals(w)))).toBe(true);
    const apron = threshold.filter(v => Math.abs(v.x - (main.x + 0.35)) < 0.001);
    expect(new Set(apron.map(v => v.z)).size).toBe(2);
    expect(apron.every(v => trail.some(w => v.equals(w)))).toBe(true);
    geometry.dispose(); cove.material.dispose();
  });

  const checkRoute = (goal: { x: number; z: number }, start = COVE_APPROACH, radius = 0.38) => {
    const path = nav.path(start.x, start.z, goal.x, goal.z);
    expect(path, JSON.stringify(goal)).not.toBeNull();
    expect(path!.at(-1)).toEqual([goal.x, goal.z]);
    const p = new Vector3(start.x, floorY(start.x, start.z), start.z), hop = new Hop();
    hop.land(p.y);
    for (const [x, z] of path!.slice(1)) {
      for (let i = 0; i < 900 && Math.hypot(x - p.x, z - p.z) > 0.18; i++) {
        const d = Math.hypot(x - p.x, z - p.z);
        p.x += (x - p.x) / d * 0.073;
        p.z += (z - p.z) / d * 0.073;
        town.colliders.resolve(p, radius, true);
        hop.update(1 / 60, floorY(p.x, p.z));
      }
      expect(Math.hypot(x - p.x, z - p.z), JSON.stringify({ x, z, p })).toBeLessThan(0.19);
    }
    return hop.y;
  };

  it("walks from Harbor Road through the real town to both mouths and the lawn", () => {
    for (const door of Object.values(COVE_DOORS)) {
      checkRoute(door.out);
      checkRoute({ x: door.x + door.dx * 1.7, z: door.z + door.dz * 1.7 });
      expect(coveDoorNear(door.out, -door.dx, -door.dz)).toBeUndefined();
      expect(town.walkableAt(door.out.x, door.out.z)).toBe(true);
      expect(coveDoorNear({ x: door.x + door.dx * 2, z: door.z + door.dz * 2 }, -door.dx, -door.dz)).toBe(door.id);
      expect(coveDoorNear({ x: door.x + door.dx * 2, z: door.z + door.dz * 2 }, door.dx, door.dz)).toBeUndefined();
    }
    checkRoute(RING_TARGET);
    checkRoute({ x: -117, z: -48 });
  });

  it("closes the round wall around the lawn except at the east gateway and south breach", () => {
    const wall = new Colliders(), { x, z, radius, gateZ, gateWidth } = STONE_RING;
    wall.circles = town.colliders.circles.filter((c) => c.tag === "ring-wall");
    wall.boxes = town.colliders.boxes.filter((b) => b.tag === "ring-edge");
    const clearance = (a: { x: number; z: number; r: number }, b: typeof a) =>
      Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r;
    for (const arc of RING_WALL_CIRCLES) {
      for (let i = 1; i < arc.length; i++) expect(clearance(arc[i - 1], arc[i])).toBeLessThan(0);
    }
    for (const stone of RING_STONES) {
      const obstacle = { ...stone, r: Math.hypot(stone.w, stone.d) / 2 };
      expect(Math.min(...wall.circles.map((c) => clearance(c, obstacle)))).toBeGreaterThanOrEqual(1.2);
    }
    const open: number[] = [];
    for (let deg = 0; deg < 360; deg++) {
      const angle = deg * Math.PI / 180;
      const crossesWall = Array.from({ length: 81 }, (_, i) => radius - 0.9 + i * 0.025).some((r) =>
        wall.blocked(x + r * Math.cos(angle), z + r * Math.sin(angle), 0));
      if (!crossesWall) open.push(deg);
    }
    expect(open).toEqual([
      ...Array.from({ length: 26 }, (_, i) => i + 6),
      ...Array.from({ length: 69 }, (_, i) => i + 54),
    ]);
    const [south, west, east] = RING_WALL_CIRCLES;
    expect(south[0].z - south[0].r - (east.at(-1)!.z + east.at(-1)!.r)).toBeCloseTo(gateWidth);
    expect(clearance(south.at(-1)!, west[0])).toBeGreaterThanOrEqual(1.6);
    for (let z = -43.5; z >= -48; z -= 0.025) expect(town.colliders.blocked(-126, z, 0.45)).toBe(false);

    const gateX = x + Math.sqrt(radius ** 2 - (gateZ - z) ** 2);
    const crossesGate = (from: typeof RING_TARGET, to: typeof from) => {
      const route = nav.path(from.x, from.z, to.x, to.z, true)!;
      expect(route.at(-1)).toEqual([to.x, to.z]);
      const i = route.findIndex(([x], i) => i > 0 && (x > gateX) !== (route[i - 1][0] > gateX));
      expect(i).toBeGreaterThan(0);
      const [ax, az] = route[i - 1], [bx, bz] = route[i];
      expect(Math.abs(az + (bz - az) * (gateX - ax) / (bx - ax) - gateZ)).toBeLessThan(gateWidth / 2);
    };
    crossesGate(COVE_APPROACH, RING_TARGET);
    crossesGate({ x: RING_STAIRS.x, z: RING_STAIRS.foot + 2 }, { x: -108, z: -59 });
    const outside = { x: -118.5, z: gateZ };
    const approaches = [[-122.5, -51.5], [-129.5, -51.5], [-129.5, -50.5], [-129.5, -48.5],
      [-127.5, -46.5], [-125.5, -46.5], [-123.5, -47.5]];
    for (const [i, [x, z]] of approaches.entries()) {
      expect(Math.hypot(x - RING_STONES[i].x, z - RING_STONES[i].z)).toBeLessThan(1.8);
      checkRoute({ x, z }, outside, 0.45);
      checkRoute(outside, { x, z }, 0.45);
    }
    const foot = { x: RING_STAIRS.x, z: RING_STAIRS.foot + 1.2 };
    checkRoute(foot, outside, 0.45);
    checkRoute(outside, foot, 0.45);
    const art = buildSlateCove();
    expect(Ledges.build(art, wall).things).toHaveLength(0);
    art.geometry.dispose(); art.material.dispose();
  });

  it("keeps the full Harbor Road crest clear of the grove and the slate headland", () => {
    const exit = ROAD_EDGES.find(({ id }) => id === "harbor-west")!;
    for (const [x, z, scale] of RING_MAPLES) {
      const p = exitCoordinates(x, z, exit);
      expect(Math.abs(p.x - roadCenter(p.s)) - 0.35 * scale).toBeGreaterThan(exitHalf(p.s) + 1);
    }
    const cove = buildSlateCove();
    try {
      for (let s = -29; s <= 28; s++) {
        for (const side of [-1, 0, 1]) {
          const eye = new Vector3(roadCenter(s) + side * exitHalf(s), 20, -s).applyMatrix4(frameFor(exit).toTown);
          expect(new Raycaster(eye, new Vector3(0, -1, 0)).intersectObject(cove), `at ${eye.x}, ${eye.z}`).toHaveLength(0);
        }
      }
    } finally { cove.geometry.dispose(); cove.material.dispose(); }
  });

  it("keeps the ring's maples out of reach: beyond the town's edge, south of the cove and clear of the desert road", () => {
    const road = ROADS[1], half = road.w / 2;
    expect(RING_MAPLES.length).toBeGreaterThan(20);
    for (const [x, z, scale] of RING_MAPLES) {
      const r = 0.35 * scale;
      expect(x + r, `${x},${z}`).toBeLessThan(WORLD.minX - 0.5);
      expect(z - r, `${x},${z}`).toBeGreaterThan(SLATE_COVE.maxZ + 6);
      expect(z + r, `${x},${z}`).toBeLessThan(road.z1 - half - 5);
      expect(inSlateCove(x, z)).toBe(false);
      expect(nav.free(nav.idx(x, z))).toBe(false);
    }
    expect(Math.min(...RING_MAPLES.map(([, z]) => z))).toBeGreaterThan(STONE_RING.z + STONE_RING.radius + 6);
  });

  it("seals the pocket and leaves the old road exit outside pedestrian navigation", () => {
    for (let i = 0; i < nav.blocked.length; i++) {
      const [x, z] = nav.center(i);
      if (x < WORLD.minX && !inSlateCove(x, z)) expect(nav.blocked[i]).toBe(1);
    }
    for (const [x, z] of [[-140.1, -52], [-126, -68.1], [-126, -42.9], [-112.1, -62], [-112.1, -56.3], [-113, -8]]) {
      expect(town.walkableAt(x, z)).toBe(false);
      expect(town.colliders.blocked(x, z, 0.15)).toBe(true);
    }
    expect(town.walkableAt(-112, -59)).toBe(true);
  });

  it("walks up eighteen treads on a continuous floor and walks back down", () => {
    const { x, foot, top, back, treads, half, rise } = RING_STAIRS;
    expect(floorY(x, foot)).toBe(0);
    expect(floorY(x, (foot + top) / 2)).toBeCloseTo(1.8, 8);
    expect(floorY(x, top - 0.3)).toBeCloseTo(3.6, 8);
    expect(checkRoute({ x, z: -56 }, RING_TARGET, 0.45)).toBeCloseTo(3.6, 1);
    expect(checkRoute(RING_TARGET, { x, z: -56 }, 0.45)).toBeCloseTo(0, 1);
    expect(nav.free(nav.idx(x, -56.9))).toBe(false);
    expect(town.colliders.blocked(x, -56.9, 0.38)).toBe(true);
    const art = buildSlateCove();
    const ray = new Raycaster(), origin = new Vector3(), down = new Vector3(0, -1, 0);
    for (let i = 0; i <= treads; i++) {
      const z = i === treads ? top + (back - top) / 3 : foot + (top - foot) * (i + 0.5) / treads;
      const y = Math.min(i + 1, treads) * rise / treads - 0.045;
      ray.set(origin.set(x, 8, z), down);
      expect(ray.intersectObject(art)[0]?.point.y).toBeCloseTo(y, 4);
      for (const dx of [-half + 0.46, 0, half - 0.46]) {
        expect(town.colliders.blocked(x + dx, z, 0.45)).toBe(false);
      }
    }
    art.geometry.dispose(); art.material.dispose();
  });
});

describe("the shared cave", () => {
  let zone: CaveZone;
  beforeAll(() => {
    vi.stubGlobal("document", { createElement: canvasMock });
    zone = buildCaveZone(undefined, () => {});
  });
  afterAll(() => { zone?.view.dispose(); vi.unstubAllGlobals(); });

  it("builds every chamber and has a dry route between the two exits", () => {
    expect(zone.group).toBeInstanceOf(Group);
    expect(CHAMBERS.map((room) => !!zone.group.getObjectByName("cave-" + room.id))).toEqual([true, true, true, true, true]);
    for (const spawn of Object.values(SPAWNS)) {
      expect(caveFloorY(spawn.x, spawn.z)).toBe(0);
      expect(zone.safeSpawn(spawn)).toBe(spawn);
      for (const exit of EXITS) expect(zone.nav.path(spawn.x, spawn.z, exit.x, exit.z)).not.toBeNull();
    }
    expect(caveFloorY(0, EXITS[0].z)).toBe(0);
    expect(caveFloorY(2, 8.6)).toBeLessThan(0);
    expect(zone.interior.npcs.map((actor) => actor.npc)).toEqual(["cave_bram", "cave_fern"]);
    expect(zone.view.fog.density).toBe(0.0185);
  });

  it.each([
    ["Bram's hut and the Tide stone ledge", "tide", 12335, 30, 40],
    ["west pool roots", "root", 16930, 25, 64],
    ["Fern's bridge", "river", 10070, 60, 60],
    ["Star Hall inscription", "star", 10119, 150, 224],
    ["old oak", "oak", 11956, 0, 112],
  ])("keeps %s inside its original cave chamber pass", (_place, id, base, added, limit) => {
    const [mesh] = zone.group.getObjectsByProperty("name", "cave-" + id) as Mesh[];
    expect(zone.group.getObjectsByProperty("name", "cave-" + id)).toHaveLength(1);
    const delta = mesh.geometry.attributes.position.count / 3 - base;
    expect(delta).toBe(added);
    expect(delta).toBeLessThanOrEqual(limit);
    expect(mesh.geometry.groups).toHaveLength(0);
    expect(mesh.material).toBe((zone.group.getObjectByName("cave-tide") as Mesh).material);
    expect(mesh.castShadow).toBe(false);
  });

  it("shelves the three west wall facets above the first Tide stone and tapers the lip into the wall", () => {
    const tide = zone.group.getObjectByName("cave-tide") as Mesh;
    const ray = new Raycaster();
    const hit = (x: number, y: number, z: number, dx: number, dy: number) => {
      ray.set(new Vector3(x, y, z), new Vector3(dx, dy, 0));
      return ray.intersectObject(tide)[0];
    };
    for (const [z, y, front] of [[-26, 3.65, -16.838], [-24.5, 3.59, -16.779], [-23.55, 3.41, -16.746]]) {
      const lip = hit(-15, y, z, -1, 0);
      expect(lip.point.x).toBeCloseTo(front, 2);
      expect(lip.face!.normal.x).toBeGreaterThan(0.94);
      expect(lip.face!.normal.y).toBeCloseTo(0, 5);
    }
    const top = hit(-16.84, 3.75, -24.5, 0, -1);
    expect(top.point.y).toBeCloseTo(3.664, 2);
    expect(top.face!.normal.y).toBeGreaterThan(0.96);
    expect(hit(-15, 3.49, -24.5, -1, 0).point.x).toBeLessThan(-16.9);
  });

  it("takes the rail toes below the bank and brings the west root elbow up along the rim", () => {
    const river = (zone.group.getObjectByName("cave-river") as Mesh).geometry.attributes.position;
    for (const x of [-7.78, -4.22]) {
      let buried = false;
      for (let i = 0; i < river.count; i++) if (Math.abs(river.getX(i) - x) < 0.06 &&
          Math.abs(river.getZ(i) + 97.59) < 0.06 && Math.abs(river.getY(i) + 0.05) < 0.056) buried = true;
      expect(buried).toBe(true);
    }
    const roots = (zone.group.getObjectByName("cave-root") as Mesh).geometry.attributes.position;
    let elbow = false;
    for (let i = 0; i < roots.count; i++) if (Math.abs(roots.getX(i) + 23.45) < 0.001 &&
        Math.abs(roots.getZ(i) + 70.08) < 0.001 && Math.abs(roots.getY(i) - 0.39) < 0.001) elbow = true;
    expect(elbow).toBe(true);
  });

  it("blocks inward crossings and leaves the return side traversable at each closed gate", () => {
    zone.quest.replace(emptyCave());
    const at = new Vector3(), previous = new Vector3();
    for (const gate of GATES) {
      const n = Math.sin(gate.rot), m = Math.cos(gate.rot);
      const a = { x: gate.x + n * 1.6, z: gate.z + m * 1.6 }, b = { x: gate.x - n * 1.6, z: gate.z - m * 1.6 };
      expect(caveRouting.firstClosedGate(a, b, zone.quest.save)?.id).toBe(gate.id);
      expect(caveRouting.firstClosedGate(b, a, zone.quest.save)).toBeUndefined();
      expect(zone.nav.path(a.x, a.z, b.x, b.z), gate.id + " inward").toBeNull();
      expect(zone.nav.path(b.x, b.z, a.x, a.z), gate.id + " outward").not.toBeNull();
      at.set(gate.x - n * 0.05, 0, gate.z - m * 0.05);
      previous.set(gate.x + n * 0.48, 0, gate.z + m * 0.48);
      zone.resolveStep(at, previous, 0.38);
      expect((at.x - gate.x) * n + (at.z - gate.z) * m).toBeCloseTo(0.46, 7);
      at.set(gate.x + n * 0.48, 0, gate.z + m * 0.48);
      previous.set(gate.x - n * 0.05, 0, gate.z - m * 0.05);
      zone.resolveStep(at, previous, 0.38);
      expect((at.x - gate.x) * n + (at.z - gate.z) * m).toBeCloseTo(0.48, 7);
    }
  });

  it("opens the five-stone route with the two keeper releases and validates restores", () => {
    const quest = zone.quest;
    quest.replace(emptyCave());
    expect(quest.mask).toBe(0);
    expect(caveRouting.target(SPAWNS.cleft, quest.save)?.id).toBe("cave_bram");
    const completed = (id: string) => ({ active: true, sit: { id }, conv: { completed: true } });
    expect(applyCaveEvent(quest, completed("x06-bram"), "cave_bram", false, "cave-pass", { gate: "bram" })).toBe(true);
    for (const id of ["tide-1", "tide-2"]) expect(quest.light(id)).toBe(true);
    expect(quest.light("tide-2")).toBe(false);
    expect(quest.light("bad")).toBe(false);
    expect(quest.mask).toBe(1);
    quest.light("tide-3");
    expect(quest.mask).toBe(3);
    quest.light("root-1");
    expect(quest.mask).toBe(7);
    expect(quest.save.heart).toBe(false);
    quest.light("root-2");
    expect(quest.save.heart).toBe(true);
    expect(quest.mask).toBe(7);
    expect(quest.treeHeard()).toBe(false);
    expect(caveRouting.target(SPAWNS.cleft, quest.save)?.id).toBe("cave_fern");
    applyCaveEvent(quest, completed("x07-fern"), "cave_fern", false, "cave-pass", { gate: "fern" });
    expect(quest.mask).toBe(63);
    expect(caveRouting.target(SPAWNS.cleft, quest.save)?.id).toBe("cave_oak");
    const nav = zone.nav;
    expect(nav.path(0, 2.2, 6, -176.8)).not.toBeNull();
    expect(nav.path(6, -176.8, 9.2, -2.2)).not.toBeNull();
    for (const room of CHAMBERS) for (const stone of room.stones) {
      const x = stone.x + Math.sin(stone.rot) * 1.35, z = stone.z + Math.cos(stone.rot) * 1.35;
      expect(nav.path(0, 2.2, x, z), stone.id).not.toBeNull();
    }
    expect(quest.treeHeard()).toBe(true);
    expect(quest.treeHeard()).toBe(false);
    const restored = caveRules.normalize({ ...quest.save, lit: [...quest.save.lit, "bad", "tide-1"], passed: [...quest.save.passed, "bram"] });
    expect(restored).toEqual(quest.save);
    expect(caveRules.gateMask(restored)).toBe(63);
  });

  it("fits the four engraving corners against the actual quiz on both screens", () => {
    const { space } = zone.view, stone = CHAMBERS[0].stones[0];
    const normal = new Vector3(Math.sin(stone.rot), 0, Math.cos(stone.rot));
    const face = new Vector3(stone.x, 1.45, stone.z).addScaledVector(normal, 0.235);
    for (const [width, height, left, top] of [[390, 844, 16, 350], [1280, 800, 878, 220], [844, 390, 205, 135]]) {
      const portrait = width < height, lens = new PerspectiveCamera(50, width / height);
      lens.position.set(-12, 2.2, -24.1);
      const shot = caveCode.aimStone(space, stone, lens, { width, height }, { left, top }, portrait);
      expect(shot).not.toBeNull();
      expect(space.inside(shot!.pos)).toBe(false);
      expect(shot!.pos.clone().sub(face).dot(normal)).toBeGreaterThan(0);
      lens.position.copy(shot!.pos);
      lens.lookAt(shot!.look);
      lens.updateMatrixWorld();
      for (const x of [-0.37, 0.37]) for (const y of [-0.37, 0.37]) {
        const corner = face.clone().add(new Vector3(normal.z * x, y, -normal.x * x));
        expect(space.free(lens.position, corner)).toBeCloseTo(1);
        const image = corner.project(lens);
        const px = (1 + image.x) * width / 2, py = (1 - image.y) * height / 2;
        expect(px).toBeGreaterThanOrEqual(16);
        expect(px).toBeLessThanOrEqual((portrait ? width : left) - 16);
        if (portrait) expect(py).toBeLessThanOrEqual(top - 16);
      }
    }
  });

  it("adds three staggered accents to the existing batch and fades the gate over 1.4 seconds", () => {
    const demo = buildCaveZone({ lit: ["tide-1", "tide-2"], passed: ["bram"] }, () => {});
    try {
      const stone = CHAMBERS[0].stones[2], camera = new PerspectiveCamera(50, 390 / 844);
      const veil = demo.group.getObjectByName("gate-g2") as Mesh<BufferGeometry, ShaderMaterial>;
      const sparks = demo.group.getObjectByName("cave-sparks") as Mesh<BufferGeometry, ShaderMaterial>;
      const seeds = sparks.geometry.attributes.aSeed;
      const positions = sparks.geometry.attributes.position;
      const at = new Vector3(stone.x, 0, stone.z);
      const before = demo.group.children.length;
      demo.view.setGate("g2", true);
      demo.view.celebrateGate!("g2", stone);
      const pulses = [];
      for (let i = 0; i < seeds.count; i++) if (seeds.getW(i) === 6 && positions.getY(i) > -90) {
        pulses.push([seeds.getZ(i), positions.getX(i), positions.getZ(i)]);
      }
      expect(pulses.map(([delay]) => Math.round(delay * 1000))).toEqual([0, 180, 360]);
      expect(Math.hypot(pulses[0][1] - stone.x, pulses[0][2] - stone.z)).toBeLessThan(2);
      const gate = caveRules.config.gates.find(({ id }) => id === "g2");
      camera.position.set(2.05, 2.2, -32);
      const shot = caveCode.aimStone(demo.view.space, stone, camera, { width: 390, height: 844 },
        { left: 16, top: 355 }, true, gate);
      expect(shot).not.toBeNull();
      camera.position.copy(shot!.pos);
      camera.lookAt(shot!.look);
      camera.updateMatrixWorld();
      const first = new Vector3(pulses[0][1], 0.62, pulses[0][2]);
      expect(demo.view.space.free(camera.position, first)).toBeCloseTo(1);
      const visible = first.project(camera);
      expect(Math.abs(visible.x)).toBeLessThan(0.92);
      expect((1 - visible.y) * 844 / 2).toBeLessThan(602);
      expect(demo.group.children).toHaveLength(before);
      demo.view.update(0.7, 0.7, camera, at, 844);
      expect(veil.material.uniforms.uOpen.value).toBeCloseTo(0.5);
      expect(veil.visible).toBe(true);
      demo.view.update(1.4, 0.7, camera, at, 844);
      expect(veil.material.uniforms.uOpen.value).toBe(1);
      expect(veil.visible).toBe(false);
    } finally { demo.quest.dispose(); }
  });

  it("leads into the first hall on the tree's left when the slab is hidden", () => {
    const { space } = zone.view;
    const stone = CHAMBERS[0].stones[0];
    const shot = caveCode.aimBramDirection(space, { x: 0.3, z: -2.5 }, stone);
    expect(shot.cue).toBeDefined();
    expect(shot.cue!.x).toBeLessThan(0);
    expect(shot.cue!.z).toBeGreaterThan(stone.z);
    expect(space.free(shot.pos, shot.cue!)).toBeCloseTo(1);
  });

  it("keeps the gate, first light and learner's pack clear in the first shoulder view", () => {
    const { space } = zone.view;
    const gate = caveRules.config.gates.find(({ id }) => id === "g2")!;
    const stone = CHAMBERS[0].stones[2], at = new Vector3(2.05, 0, -37.6);
    for (const [width, height, dockTop] of [[390, 844, 614], [1280, 800, 752]]) {
      const lens = new PerspectiveCamera(50, width / height);
      const shot = caveCode.aimGatePassage(space, at, 1.75, stone, gate, lens, { width, height }, dockTop);
      expect(shot).toBeDefined();
      lens.fov = shot!.fov;
      lens.updateProjectionMatrix();
      lens.position.copy(shot!.pos);
      lens.lookAt(shot!.look);
      lens.updateMatrixWorld();
      expect(space.inside(lens.position)).toBe(false);
      expect(lens.position.distanceTo(at)).toBeLessThan(8);
      const pack = at.clone().addScaledVector(new Vector3(at.x - gate.x, 0, at.z - gate.z).normalize(), 0.42).setY(0.46 * 1.75);
      for (const p of [pack, new Vector3(0.57, 0.62, -39.58), new Vector3(-6, 0.52, -40),
        new Vector3(gate.x, 0.52, gate.z), new Vector3(gate.x, 1.8, gate.z)]) {
        expect(space.free(lens.position, p)).toBe(1);
        p.project(lens);
        expect(Math.abs(p.x)).toBeLessThan(1 - 32 / width);
        expect((1 - p.y) * height / 2).toBeLessThan(dockTop - 16);
      }
    }
  });

  it("restores a position beyond a closed gate and follows behind both dry spawns", () => {
    const saved = { x: 6, z: -176.8, rot: 0 };
    const resumed = buildCaveZone({ lit: ["tide-1", "tide-2"], passed: ["bram"] }, () => {});
    try {
      expect(resumed.quest.mask).toBe(1);
      expect(resumed.safeSpawn(saved)).toBe(saved);
      expect(resumed.safeSpawn({ ...saved, x: NaN })).toBe(SPAWNS.main);
      expect(resumed.nav.path(saved.x, saved.z, EXITS[0].x, EXITS[0].z)).not.toBeNull();
      for (const [width, height] of [[390, 844], [1280, 800]]) {
        for (const spawn of Object.values(SPAWNS)) {
          const rig = new CameraRig(width / height);
          rig.space = resumed.view.space;
          rig.mode = "follow";
          rig.pitch = rig.homePitch = 0.3;
          rig.dist = 9.5;
          rig.target.set(spawn.x, 0, spawn.z);
          rig.yaw = spawn.rot;
          rig.snap();
          rig.update(1 / 60, spawn.rot, false, true, true);
          expect(rig.cam.position.z).toBeGreaterThan(spawn.z);
          expect(resumed.view.space.inside(rig.cam.position)).toBe(false);
        }
      }
    } finally { resumed.view.dispose(); }
  });

  it("rechecks a dry crossing at fade commit and restores with the requested spawn", async () => {
    const loader = new CaveLoader();
    const enter = vi.spyOn(zone.quest, "enter").mockImplementation(() => {});
    const count = vi.fn(), build = vi.fn(() => zone);
    loader.code = { ...caveCode, buildCaveZone: build, countCaveVisit: count };
    const mouth = COVE_DOORS.cleft;
    let position: { x: number; z: number } = mouth;
    let commit: () => void = () => {};
    const saved = { x: 6, z: -176.8, rot: 0 }, progress = emptyCave();
    const ending = {
      ready: () => true, position: () => position, fade: (run: () => void) => { commit = run; },
      save: () => progress, mount: vi.fn(() => true), entered: vi.fn(),
    };
    const crossing = { door: mouth.id, instant: false, crossing: true };
    try {
      await loader.open(crossing, ending);
      expect(loader.pending).toBe(true);
      position = { x: mouth.x + 4, z: mouth.z };
      commit();
      expect(loader.pending).toBe(false);
      expect(build).not.toHaveBeenCalled();
      expect(count).not.toHaveBeenCalled();

      position = { x: mouth.x, z: mouth.z };
      await loader.open(crossing, ending);
      commit();
      commit();
      expect(build).toHaveBeenCalledExactlyOnceWith(progress);
      expect(ending.mount).toHaveBeenCalledExactlyOnceWith(zone, SPAWNS.cleft);
      expect(ending.entered).toHaveBeenCalledTimes(1);
      expect(count).toHaveBeenCalledTimes(1);

      await loader.open({ door: mouth.id, saved, instant: true, crossing: false }, ending);
      expect(ending.mount).toHaveBeenLastCalledWith(zone, saved);
      expect(count).toHaveBeenCalledTimes(1);
      expect(enter).toHaveBeenCalledTimes(2);
    } finally { enter.mockRestore(); }
  });

  it("counts once at a successful dry transition and skips cancelled, failed and restored entries", () => {
    const travel = new CaveTravel();
    const before = readPlayStats(useStore.getState().progress).games["slate-cove-cave"] ?? 0;
    const count = vi.fn(countCaveVisit);
    const cancelled = travel.start();
    travel.cancel();
    const valid = travel.start();
    expect(travel.arrive(cancelled, () => true, count)).toBe(false);
    expect(travel.arrive(valid, () => true, count)).toBe(true);
    expect(travel.arrive(valid, () => true, count)).toBe(false);
    expect(travel.arrive(travel.start(), () => false, count)).toBe(false);
    expect(travel.arrive(travel.start(), () => true)).toBe(true);
    expect(count).toHaveBeenCalledTimes(1);
    expect(readPlayStats(useStore.getState().progress).games["slate-cove-cave"]).toBe(before + 1);
  });
});
