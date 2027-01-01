import { Group, Mesh, Light, Raycaster, SkinnedMesh, Vector2, Vector3, type MeshBasicMaterial, type MeshLambertMaterial, type BufferGeometry, type ShaderMaterial } from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useStore } from "../src/state/store";
import { LIBRARY_COPY, hasLibraryShelf } from "../src/content/library";
import { LOCATIONS } from "../src/content/locations";
import { iconForEmoji } from "../src/ui/icons";
import { Game } from "../src/game/Game";
import { Character } from "../src/game/characters/Character";
import { readingHeadphones } from "../src/game/library/readingSeat";
import { Guidance } from "../src/game/guidance";
import { Gait, Hop, Steer } from "../src/game/movement";
import { audio } from "../src/game/audio";
import { coach } from "../src/game/coach";
import { buildTownField, buildTownLedges } from "../src/game/townCollision";
import { CameraRig } from "../src/game/camera";
import { NavGrid } from "../src/game/nav";
import { BUILDINGS, ROADS, WORLD } from "../src/game/world/layout";
import { SLATE_COVE, filterSlateCoveNav } from "../src/game/world/slateCovePlan";
import { buildTown } from "../src/game/world/town";
import { getInterior } from "../src/game/world/interiors";
import { furnishLibrary, LIBRARY_CHAIRS, LIBRARY_DISPLAY, LIBRARY_STOPS, LIBRARY_VIEW } from "../src/game/world/libraryRoom";
import { buildCaseBooks, buildDisplayPiles, buildDisplayShelf, buildDisplayStands, DISPLAY_JACKETS } from "../src/game/library/bookPiles";
import { Colliders } from "../src/game/world/util";
import { townCanvasDocument } from "../tools/town-canvas-stub";

vi.mock("../src/content/library", async (original) => ({
  ...await original<typeof import("../src/content/library")>(), LIBRARY_ENABLED: true,
}));

beforeEach(() => vi.stubGlobal("document", townCanvasDocument()));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("opens only for the Maple shelf in a course or private review build", () => {
  expect(hasLibraryShelf({})).toBe(false);
  expect(hasLibraryShelf({ VITE_RADIO_FILES: "https://audio.dvikalbesdainos.lt/fluent-steps" })).toBe(true);
  expect(hasLibraryShelf({ VITE_BOOK_REVIEW: "1", VITE_BOOK_PROFILE: "em-lt", VITE_RADIO_FILES: "/__files/em-lt" })).toBe(true);
  expect(hasLibraryShelf({ VITE_BOOK_REVIEW: "1", VITE_BOOK_PROFILE: "em-lt", VITE_RADIO_FILES: "/__files/sm-lt" })).toBe(false);
});

it("reaches the civic door from Union Station with an uninterrupted sidewalk and level approach", () => {
  const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
  const town = buildTown();
  expect(fetch).not.toHaveBeenCalled();
  expect(BUILDINGS.filter((b) => b.loc === "library")).toMatchObject([{ id: "house3", x: 22, z: 54, w: 12, d: 10, face: "n", roof: "gable" }]);
  expect(LOCATIONS.library).toMatchObject({ name: "Maple Harbor Public Library", lt: "Meipl Harboro viešoji biblioteka", district: "residential", kind: "interior" });
  expect(iconForEmoji(LOCATIONS.library.icon)).toBe("bookOpen");
  const doors = town.doors.filter((d) => d.loc === "library");
  expect(doors).toHaveLength(1);
  const [door] = doors, station = town.doors.find((d) => d.loc === "station")!;
  expect(door).toMatchObject({ x: 22, z: 49, outX: 22, outZ: 46.8, name: LOCATIONS.library.name });
  const nav = new NavGrid(SLATE_COVE.minX, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, town.colliders);
  for (const [x, z] of [[station.outX, station.outZ], [22, 44.5], [22, 45.8], [22, 45.3]]) {
    expect(town.walkableAt(x, z)).toBe(true);
    expect(nav.free(nav.idx(x, z)), `${x}, ${z}`).toBe(true);
    expect(nav.path(x, z, door.outX, door.outZ)?.at(-1)).toEqual([door.outX, door.outZ]);
  }
  for (const x of [20.9, 22, 23.1]) for (let z = 43; z <= 48.6; z += 0.2)
    expect(town.colliders.blocked(x, z, 0.38), `${x}, ${z}`).toBe(false);
  for (let x = 16; x < 28; x += 0.25) expect(town.walkableAt(x, 43.4)).toBe(true);
  const signs = town.group.getObjectByName("oak-civic-signs") as Mesh<BufferGeometry, MeshBasicMaterial>;
  expect(signs.userData.signQuads.map((q: { key: string }) => q.key)).toEqual([LOCATIONS.station.name, LOCATIONS.library.name]);
  expect(signs.geometry.groups).toHaveLength(0);
  expect(signs.geometry.index?.count).toBe(12);
  expect(signs.material.map!.image).toMatchObject({ width: 768, height: 190 });
  const mipBytes = (width: number, height: number): number => {
    const base = width * height * 4;
    return width === 1 && height === 1 ? base : base + mipBytes(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2)));
  };
  expect(mipBytes(768, 190) - mipBytes(768, 160)).toBeLessThanOrEqual(128 * 1024);
  const calls = (root: typeof town.group) => {
    let count = 0;
    root.traverse((o) => { if (o instanceof Mesh) count += Array.isArray(o.material) ? o.geometry.groups.length : 1; });
    return count;
  };
  const index = BUILDINGS.findIndex((b) => b.id === "house3"), parcel = BUILDINGS[index];
  try {
    BUILDINGS[index] = { ...parcel, loc: undefined, sign: "", color: "#d7c0e0", trim: "#ffffff", style: "house" };
    expect(calls(town.group) - calls(buildTown().group)).toBeLessThanOrEqual(1);
  } finally { BUILDINGS[index] = parcel; }
});


it("walks from the saved station start to the library using Game's own navigation and movement", () => {
  const town = buildTown();
  const nav = new NavGrid(SLATE_COVE.minX, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, town.colliders);
  filterSlateCoveNav(nav, town.colliders);
  for (const road of ROADS) {
    if (road.z1 === road.z2) nav.setCost(road.x1, road.z1 - road.w / 2, road.x2, road.z1 + road.w / 2, 5);
    else nav.setCost(road.x1 - road.w / 2, road.z1, road.x1 + road.w / 2, road.z2, 5);
  }
  const ledges = buildTownLedges(town, buildTownField(town));
  vi.spyOn(audio, "step").mockImplementation(() => {});
  vi.spyOn(coach, "stroll").mockImplementation(() => {});
  const planned = vi.spyOn(nav, "path");
  const door = town.doors.find((d) => d.loc === "library")!;
  const noop = () => {};
  for (const fps of [30, 60]) {
    // Use the production walking methods without constructing a renderer, actors or effects.
    const game: Game = Object.assign(Object.create(Game.prototype), {
      zone: { id: "town", group: town.group, nav, colliders: town.colliders }, town, ledges,
      player: { root: new Group(), setAnim: noop, update: noop },
      rig: new CameraRig(390 / 844), pointer: { down: false },
      rides: { list: [], riding: null, resolvePlayer: noop }, modes: { active: null }, npcs: [], staff: [], extras: [],
      ambient: { walkerRoots: [], checkBump: noop, resolvePlayer: noop, resolvePeople: noop, carAt: () => false },
      splashes: { update: noop }, dust: { update: noop, puff: noop }, pigeons: { update: noop },
      keys: new Set(), joy: { x: 0, y: 0 }, steer: new Steer(), gait: new Gait(), hop: new Hop(),
      vel: new Vector3(), moveVel: new Vector3(), tmpV: new Vector3(), walkWant: new Vector3(), walkFrom: new Vector3(),
      wading: { depth: 0 }, swimK: 0, diveK: 0, diveT: 0, swimming: false,
      gaitOn: false, jogT: 0, jogDir: null, heading: 0, lastHeading: 0, lastSpeed: 0,
      stepOut: 0, stepDist: 0.6, stepN: null, washT: 0, t: 0,
      applyHop: noop, checkCoveDoor: noop, underfoot: () => "pavement",
    });
    const enter = vi.spyOn(game as unknown as { enterDoor(loc: string): void }, "enterDoor").mockImplementation(noop);
    const walk = (x: number, z: number, kind: "point" | "door") => {
      game.walkTo(x, z, { kind, id: kind === "door" ? "library" : undefined, rot: 0 });
      expect(game["autoPath"]?.at(-1)).toEqual([x, z]);
      for (let frame = 0; frame < fps * 30 && game["autoPath"]?.length; frame++) {
        game["updatePlayer"](1 / fps, false);
        const p = game["player"].root.position;
        expect(town.walkableAt(p.x, p.z)).toBe(true);
      }
      const p = game["player"].root.position, distance = Math.hypot(p.x - x, p.z - z);
      expect(game["autoPath"]).toBeNull();
      expect(distance, JSON.stringify({ fps, position: p.toArray(), target: [x, z] })).toBeLessThan(0.35);
    };
    game["player"].root.position.set(45, 0, 46.8);
    walk(22, 44.4, "point");
    expect(planned).toHaveBeenCalledWith(45, 46.8, 22, 44.4, true);
    walk(door.outX, door.outZ, "point");
    game["player"].root.position.set(45, 0, 46.8);
    game["vel"].set(0, 0, 0);
    walk(door.outX, door.outZ, "door");
    expect(enter).toHaveBeenCalledExactlyOnceWith("library");
  }
});

it("keeps the center aisle, exit and all three approaches free at avatar width", () => {
  const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
  const room = getInterior("library")!;
  expect(fetch).not.toHaveBeenCalled();
  expect(room).toMatchObject({ w: 12, d: 10, spawn: { x: 0, z: 3.4, rot: Math.PI }, exit: { x: 0, z: 4.8 }, npcs: [] });
  const nav = new NavGrid(-7, -6, 7, 8, 0.5, room.colliders, 0.35);
  for (const { x, z } of [room.exit, { x: -4.3, z: -2.2 }, { x: -4.3, z: 0.98 }, ...LIBRARY_STOPS.map((s) => s.approach)]) {
    expect(room.colliders.blocked(x, z, 0.38)).toBe(false);
    expect(nav.free(nav.idx(x, z)), `${x}, ${z}`).toBe(true);
    expect(nav.path(0, 3.4, x, z)?.at(-1)).toEqual([x, z]);
    expect(nav.path(x, z, room.exit.x, room.exit.z)?.at(-1)).toEqual([0, 4.8]);
  }
  for (const chair of LIBRARY_CHAIRS) {
    expect(room.colliders.blocked(chair.x, chair.z, 0.1)).toBe(true);
    expect(room.colliders.blocked(chair.approach.x, chair.approach.z, 0.6)).toBe(false);
    expect(chair.seatY).toBeCloseTo(0.55);
    expect(Math.atan2(chair.approach.x - chair.x, chair.approach.z - chair.z)).toBeCloseTo(chair.rot);
  }
  for (let z = -2.7; z <= 3.5; z += 0.25) expect(room.colliders.blocked(0, z, 0.8)).toBe(false);
});


it("keeps the complete reading room composition on landscape phones and computers", () => {
  const room = getInterior("library")!;
  for (const [width, height] of [[844, 390], [1280, 800]]) {
    const rig = new CameraRig(width / height);
    rig.mode = "interior"; rig.interiorBounds = { w: room.w, d: room.d }; rig.interiorView = room.camera;
    rig.target.set(room.spawn.x, 0, room.spawn.z);
    rig.cam.fov = rig.fovFor(width, height, false);
    rig.cam.updateProjectionMatrix();
    rig.snap(); rig.applyPose(); rig.cam.updateMatrixWorld(true);
    for (const name of ["library-furniture", "library-lamps"]) {
      const geometry = (room.group.getObjectByName(name) as Mesh).geometry;
      const position = geometry.attributes.position;
      for (let i = 0; i < position.count; i++) {
        const p = new Vector3().fromBufferAttribute(position, i).project(rig.cam);
        expect(Math.abs(p.x), `${width}×${height} ${name} horizontal`).toBeLessThan(0.98);
        expect(Math.abs(p.y), `${width}×${height} ${name} vertical`).toBeLessThan(0.98);
        expect(Math.abs(p.z)).toBeLessThan(1);
      }
    }
  }
});

it("uses a closer 3.9 m portrait half-width and follows the reader across the room within ±1.8 m", () => {
  const room = getInterior("library")!, rig = new CameraRig(390 / 844);
  rig.mode = "interior"; rig.interiorView = room.camera;
  rig.cam.fov = rig.fovFor(390, 844, false); rig.cam.updateProjectionMatrix();
  const points = [
    { x: 0, z: room.spawn.z, features: [[-4.51, 1.8, -4.15], [2.7, 1.8, -1.6]] },
    { ...LIBRARY_CHAIRS[1].approach, features: [[4.1, 1.3, 1.1], [4.72, 1.9, 2.33]] },
  ];
  for (const { x, z, features } of points) {
    rig.target.set(x, 0, z); rig.snap(); rig.applyPose(); rig.cam.updateMatrixWorld(true);
    expect(rig.presentedLook.x).toBeCloseTo(Math.max(-1.8, Math.min(1.8, x)));
    const distance = rig.cam.position.distanceTo(rig.presentedLook);
    const tangent = Math.tan(rig.cam.fov * Math.PI / 360);
    expect(distance).toBeCloseTo(Math.max(LIBRARY_VIEW.portrait.distance, 3.9 / (tangent * rig.cam.aspect)));
    for (const feature of features) {
      const projected = new Vector3(feature[0], feature[1], feature[2]).project(rig.cam);
      expect(Math.abs(projected.x)).toBeLessThan(0.98);
      expect(Math.abs(projected.y)).toBeLessThan(0.98);
      expect(Math.abs(projected.z)).toBeLessThan(1);
    }
  }
  for (const x of [-8, 8]) {
    rig.target.x = x; rig.snap();
    expect(rig.presentedLook.x).toBeCloseTo(Math.sign(x) * 1.8);
  }
  // Rotating back to landscape restores the authored wide view without X tracking.
  rig.cam.aspect = 844 / 390; rig.cam.fov = rig.fovFor(844, 390, false); rig.cam.updateProjectionMatrix(); rig.snap(); rig.applyPose();
  expect(rig.presentedLook.toArray()).toEqual([...LIBRARY_VIEW.look]);
  expect(rig.cam.position.distanceTo(rig.presentedLook)).toBeCloseTo(LIBRARY_VIEW.distance);
});

it("blends over the last two metres to the separate portrait and landscape display shots", () => {
  const { display } = LIBRARY_VIEW;
  for (const [width, height] of [[390, 844], [844, 390], [1280, 800]]) {
    const rig = new CameraRig(width / height);
    rig.mode = "interior"; rig.interiorView = LIBRARY_VIEW;
    rig.cam.fov = rig.fovFor(width, height, false);
    rig.cam.updateProjectionMatrix();
    const aim = (distance: number) => {
      rig.target.set(display.approach.x, 0, display.approach.z + distance);
      rig.snap(); rig.applyPose(); rig.cam.updateMatrixWorld(true);
      return rig.presentedLook.clone();
    };
    const frame = width < height ? display.portrait : display;
    const far = aim(2);
    const halfway = aim(1.175);
    const near = aim(0.35);
    expect(near.toArray()).toEqual([...frame.look]);
    expect(halfway.distanceTo(far.clone().lerp(near, 0.5))).toBeCloseTo(0);
    const arm = rig.cam.position.clone().sub(near);
    const horizontal = Math.tan(rig.cam.fov * Math.PI / 360) * rig.cam.aspect;
    expect(arm.length()).toBeCloseTo(Math.max(frame.distance, frame.halfWidth / horizontal));
    expect(Math.atan2(arm.y, arm.z)).toBeCloseTo(frame.pitch);
    if (width >= height) {
      const table = LIBRARY_DISPLAY;
      const tabletop = [-1, 1].flatMap((x) => [-1, 1].map((z) =>
        new Vector3(table.x + x * table.w / 2, 1.06, table.z + z * table.d / 2).project(rig.cam)));
      const tableWidth = (Math.max(...tabletop.map((p) => p.x)) - Math.min(...tabletop.map((p) => p.x))) / 2;
      expect(tableWidth).toBeCloseTo(0.75, 2);
      const avatarHead = new Vector3(table.approach.x, 1.65, table.approach.z + 0.35).project(rig.cam);
      expect(avatarHead.y).toBeLessThan(Math.min(...tabletop.map((p) => p.y)));
    }
    expect(aim(1.175).distanceTo(halfway)).toBeCloseTo(0);
    expect(aim(2).distanceTo(far)).toBeCloseTo(0);
  }
});

function portraitFrame(room = getInterior("library")!) {
  const rig = new CameraRig(390 / 844);
  rig.mode = "interior"; rig.interiorView = room.camera;
  rig.cam.fov = rig.fovFor(390, 844, false);
  rig.cam.updateProjectionMatrix();
  const aim = (x: number, z: number) => {
    rig.target.set(x, 0, z);
    rig.snap(); rig.applyPose(); rig.cam.updateMatrixWorld(true);
  };
  return { rig, aim };
}

it("keeps the portrait view upright throughout the approach, with the wall and avatar at the edges on arrival", () => {
  const { rig, aim } = portraitFrame();
  const { x, approach } = LIBRARY_DISPLAY;
  for (let distance = 2; distance >= 0.3; distance -= 0.025) {
    aim(approach.x, approach.z + distance);
    const left = new Vector3(x - 0.2, 1.06, -4.0).project(rig.cam);
    const right = new Vector3(x + 0.2, 1.06, -4.0).project(rig.cam);
    const back = new Vector3(x, 1.06, -4.4).project(rig.cam);
    expect(right.x).toBeGreaterThan(left.x);
    expect(back.y).toBeGreaterThan(left.y);
  }
  aim(approach.x, approach.z + 0.35);
  const wallBase = new Vector3(x, 0, -5).project(rig.cam);
  expect((1 - wallBase.y) / 2).toBeLessThanOrEqual(0.45); // b21: an upright front view keeps some wall above the table

  for (const height of [0.9, 1, 1.1]) {
    const avatar = new Character({ skin: "#f2d3bd", hair: { style: "short", color: "#5a2b12" },
      top: "#2a9d8f", bottom: "#253542", height, female: true });
    avatar.root.position.set(approach.x, 0, approach.z + 0.35);
    avatar.root.rotation.y = Math.PI;
    avatar.root.updateMatrixWorld(true);
    const skin = avatar.root.children.flatMap((node) => [node, ...node.children]).find((node) => node instanceof SkinnedMesh)!;
    const p = new Vector3();
    let top = 1, bottom = 0;
    for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
      skin.getVertexPosition(i, p);
      if (p.y < 1.52 * height - 0.275) continue;
      const y = (1 - p.applyMatrix4(skin.matrixWorld).project(rig.cam).y) / 2;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    const headCenter = new Vector3(approach.x, 1.52 * height, approach.z + 0.35).project(rig.cam);
    expect((1 - headCenter.y) / 2).toBeGreaterThan(0.6);
    expect(top).toBeGreaterThan(0.5);
    expect(bottom).toBeLessThan(1);
    avatar.dispose();
  }
});

it("switches directly at the reduced-motion arrival margin and holds until retreat", () => {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("prefers-reduced-motion") }));
  const rig = new CameraRig(1.6), { display, look } = LIBRARY_VIEW;
  rig.mode = "interior"; rig.interiorView = LIBRARY_VIEW;
  const move = (distance: number) => {
    rig.target.set(display.approach.x, 0, display.approach.z + distance);
    rig.update(0.01, 0, false, false, false);
    return rig.presentedLook.toArray();
  };
  expect(move(0.44)).toEqual([...look]);
  expect(move(0.3)).toEqual([...display.look]);
  expect(move(0.44)).toEqual([...display.look]);
  expect(move(0.56)).toEqual([...look]);
});

it("leaves the library's 2.4 m entrance visibly open between both front-top caps", () => {
  const room = getInterior("library")!;
  let topTriangles = 0;
  room.group.traverse((mesh) => {
    if (!(mesh instanceof Mesh)) return;
    const g = mesh.geometry, p = g.attributes.position, count = g.index?.count ?? p.count;
    for (let i = 0; i < count; i += 3) {
      const triangle = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, g.index?.getX(i + k) ?? i + k));
      if (!triangle.every((v) => v.y > 0.88 && v.y < 1.02 && v.z > 4.94 && v.z < 5.36)) continue;
      topTriangles++;
      const xs = triangle.map((v) => v.x);
      expect(Math.max(...xs) <= -1.2 + 1e-5 || Math.min(...xs) >= 1.2 - 1e-5).toBe(true);
    }
  });
  expect(topTriangles).toBeGreaterThanOrEqual(24);
  for (const x of [-0.8, 0, 0.8]) expect(room.colliders.blocked(x, 4.5, 0.38)).toBe(false);
});

it("adds the navy divided fanlight above the civic fascia in the existing town detail batch", () => {
  const town = buildTown(), points: Vector3[] = [];
  town.group.traverse((mesh) => {
    if (!(mesh instanceof Mesh) || !mesh.geometry.attributes.color) return;
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new Vector3().fromBufferAttribute(p, i);
      if (Math.abs(v.x - 22) < 1.401 && v.y > 4.149 && v.y < 5.651 && v.z > 48.6 && v.z < 48.99) points.push(v);
    }
  });
  expect(points.length).toBeGreaterThan(100);
  expect(Math.min(...points.map((p) => p.x))).toBeCloseTo(22 - 1.4);
  expect(Math.max(...points.map((p) => p.x))).toBeCloseTo(22 + 1.4);
  expect(Math.min(...points.map((p) => p.y))).toBeCloseTo(4.9 - 0.75);
  expect(Math.max(...points.map((p) => p.y))).toBeCloseTo(4.9 + 0.75);
  expect(points.filter((p) => p.y > 5.55).every((p) => Math.abs(p.x - 22) < 1)).toBe(true);
});

it("lights the prompted chair and routes to the room exit without using its metres for the task", () => {
  const before = useStore.getState().hud;
  const room = getInterior("library")!, root = new Group(); root.position.set(0, 0, 3.4);
  const door = { loc: "library", outX: 22, outZ: 46.8, name: LOCATIONS.library.name };
  const game: Game = Object.assign(Object.create(Game.prototype), {
    zone: { id: "library", interior: room }, player: { root }, npcs: [], staff: [], hop: new Hop(),
    rides: { riding: null, near: () => null }, modes: { active: null, prompt: () => null },
    town: { doors: [door] }, coveArt: { ready: false }, caveGuide: { questTarget: () => null },
    quests: { guiding: false },
    objectiveTarget: () => ({ kind: "exit", x: 0, z: 4.4, label: "Išeiti į lauką" }),
    routeVisualTarget: () => null, heading: 0, saveT: 5,
  });
  vi.spyOn(audio, "sfx").mockImplementation(() => {});
  try {
    useStore.getState().setHud({ objective: {
      sitId: "s65a-passport", title: "Darbo reikalais ar poilsiui?", goal: "", where: "Oro uostas", dist: 1, angle: 0, inside: false,
    }, glyph: null, prompt: null, panel: null });
    game["updateHud"]();
    expect(useStore.getState().hud.prompt).toEqual({ kind: "library-exit", ...LIBRARY_COPY.exit });
    expect(useStore.getState().hud.objective).toMatchObject({ title: "Darbo reikalais ar poilsiui?", dist: null, angle: null });
    const glow = room.group.getObjectByName("library-chair-glow") as Mesh<BufferGeometry, ShaderMaterial>;
    expect(glow.visible).toBe(false);
    expect(glow.material.uniforms.amber.value.getHexString()).toBe("ffbd59");
    for (const chair of LIBRARY_CHAIRS) {
      root.position.set(chair.approach.x, 0, chair.approach.z);
      game["updateHud"]();
      expect(useStore.getState().hud.prompt).toMatchObject({ kind: "library", ...LIBRARY_COPY.sit });
      room.update!(0, 0.12);
      expect(glow.visible).toBe(true);
      expect(glow.material.uniforms.opacity.value).toBeCloseTo(0.285);
      expect(Math.hypot(glow.position.x - chair.x, glow.position.z - chair.z)).toBeCloseTo(0.612);
      room.update!(0.6, 0.2);
      expect(glow.material.uniforms.opacity.value).toBeCloseTo(0.76 * 1.13);
      room.update!(1.8, 0);
      expect(glow.material.uniforms.opacity.value).toBeCloseTo(0.76 * 0.87);
      root.position.set(0, 0, 3.4);
      game["updateHud"]();
      room.update!(2.4, 0.16);
      expect(glow.material.uniforms.opacity.value).toBeCloseTo(0.38);
      room.update!(2.4, 0.16);
      expect(glow.visible).toBe(false);
    }
    game.objectiveTarget = () => ({ kind: "door", x: 23, z: 46.8, label: "Oro uostas" });
    game["zone"] = { id: "town" } as Game["zone"];
    root.position.set(22, 0, 46.8);
    game["updateHud"]();
    expect(useStore.getState().hud.prompt).toEqual({ kind: "library-enter", ...LIBRARY_COPY.enter });
    expect(useStore.getState().hud.objective?.dist).toBe(1);
    // Another building keeps its ordinary enter prompt.
    door.loc = "bank"; door.name = "Bank";
    game["updateHud"]();
    expect(useStore.getState().hud.prompt?.kind).toBe("enter");
  } finally { useStore.setState({ hud: before }); }
});

const triangles = (g: BufferGeometry) => (g.index?.count ?? g.attributes.position.count) / 3;
const cloth = { bindings: ["navy", "sienna", "olive"], pages: "ivory", warmPages: "linen", ribbon: "red" };

it("builds eight hand-sized piles with a face-coloured box per buried book and angled top copies", () => {
  const parts: BufferGeometry[] = [];
  buildDisplayPiles((g) => parts.push(g), (g) => parts.push(g), cloth, false);
  expect(parts).toHaveLength(30 + 8 * 4);
  let part = 0;
  for (const { x, z, count } of [
    { x: -2.20, z: -0.12, count: 4 }, { x: -1.81, z: 0.12, count: 6 },
    { x: -1.05, z: -0.12, count: 3 }, { x: -0.32, z: 0.16, count: 6 },
    { x: 0.30, z: 0.16, count: 4 }, { x: 0.96, z: -0.12, count: 5 },
    { x: 1.77, z: 0.12, count: 6 }, { x: 2.18, z: -0.12, count: 4 },
  ]) {
    let bottom = 1.06;
    for (let layer = 0; layer < count; layer++) {
      const isTop = layer === count - 1;
      const base = parts[part], lid = isTop ? parts[part + 1] : base;
      part += isTop ? 4 : 1;
      base.computeBoundingBox(); lid.computeBoundingBox();
      const top = lid.boundingBox!.max.y;
      const center = lid.boundingBox!.getCenter(new Vector3());
      const size = lid.boundingBox!.getSize(new Vector3());
      expect(center.x).toBeCloseTo(x, 1);
      expect(center.z).toBeCloseTo(z, 1);
      expect(base.boundingBox!.min.y).toBeCloseTo(bottom);
      expect(top - bottom).toBeGreaterThanOrEqual(0.035);
      expect(top - bottom).toBeLessThanOrEqual(0.045);
      bottom = top;
      if (isTop) {
        const vertices = lid.attributes.position;
        const edge = new Vector3().fromBufferAttribute(vertices, 9).sub(new Vector3().fromBufferAttribute(vertices, 8));
        size.x = edge.length();
        size.z = new Vector3().fromBufferAttribute(vertices, 10).distanceTo(new Vector3().fromBufferAttribute(vertices, 8));
        const angle = Math.abs(Math.atan2(edge.z, Math.abs(edge.x))) * 180 / Math.PI;
        expect(angle).toBeGreaterThanOrEqual(3);
        expect(angle).toBeLessThanOrEqual(6);
      } else {
        expect(triangles(base)).toBe(12);
        expect(new Set(base.attributes.color.array).size).toBeGreaterThan(3);
      }
      expect(size.x).toBeGreaterThanOrEqual(0.20);
      expect(size.x).toBeLessThanOrEqual(0.22);
      expect(size.z).toBeGreaterThanOrEqual(0.28);
      expect(size.z).toBeLessThanOrEqual(0.30);
    }
  }
  for (const part of parts) part.dispose();
});

it("adds a two-piece wooden stand and a large-format page block to each centre pile", () => {
  const wood: BufferGeometry[] = [], books: BufferGeometry[] = [];
  buildDisplayStands((g) => wood.push(g), (g) => books.push(g), cloth, "sienna");
  expect(wood).toHaveLength(4);
  expect(books).toHaveLength(2);
  expect(DISPLAY_JACKETS.map(({ x }) => x)).toEqual([-0.32, 0.30]);
  for (const [i, { width, height, pileTop }] of DISPLAY_JACKETS.entries()) {
    expect(width).toBe(0.30);
    expect(height).toBe(0.44);
    wood[i * 2].computeBoundingBox();
    books[i].computeBoundingBox();
    expect(wood[i * 2].boundingBox!.min.y).toBeCloseTo(pileTop);
    expect(books[i].boundingBox!.max.y).toBeGreaterThan(pileTop + 0.38);
    expect(books[i].attributes.color).toBeDefined();
  }
  expect([...wood, ...books].reduce((count, g) => count + triangles(g), 0)).toBe(72);
  for (const g of [...wood, ...books]) g.dispose();
});

it("fills case shelves with three breathing runs of 8 + 7 + 5 and the display shelf with three runs of 12", () => {
  const boxes: BufferGeometry[] = [];
  const add = (g: BufferGeometry) => { g.computeBoundingBox(); boxes.push(g); };
  buildCaseBooks(add, cloth.bindings, 2.94, 0, 0.24, 2, false);
  expect(boxes).toHaveLength(20);
  const span = (first: number, last: number) => boxes[last].boundingBox!.max.x - boxes[first].boundingBox!.min.x;
  const gap = (last: number) => boxes[last + 1].boundingBox!.min.x - boxes[last].boundingBox!.max.x;
  const fill = (span(0, 7) + span(8, 14) + span(15, 19)) / 2.94;
  expect(fill).toBeGreaterThanOrEqual(0.65);
  expect(fill).toBeLessThanOrEqual(0.70);
  const bindings = boxes.reduce((sum, box) => sum + box.boundingBox!.max.x - box.boundingBox!.min.x, 0) / 2.94;
  expect(bindings).toBeGreaterThanOrEqual(0.65);
  expect(gap(7)).toBeGreaterThan(0.2);
  expect(gap(14)).toBeGreaterThan(0.2);
  for (const box of boxes.splice(0)) box.dispose();
  buildDisplayShelf(add, cloth.bindings, 0.28);
  expect(boxes).toHaveLength(36);
  expect(gap(11)).toBeGreaterThan(0.2);
  expect(gap(23)).toBeGreaterThan(0.2);
  for (const box of boxes) box.dispose();
});

it("merges phone and computer books into the same furniture material within budget", () => {
  const saved = useStore.getState().settings;
  const build = (width: number, fine: boolean, quality: "high" | "low") => {
    useStore.setState({ settings: { ...saved, quality } });
    vi.stubGlobal("innerWidth", width);
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: fine)" && fine }));
    const g = new Group();
    furnishLibrary({ g, col: new Colliders(), anim: [] });
    const furniture = g.getObjectByName("library-furniture") as Mesh<BufferGeometry, MeshLambertMaterial>;
    const count = triangles(furniture.geometry);
    expect(furniture.geometry.groups).toHaveLength(0);
    expect(furniture.material.vertexColors).toBe(true);
    expect(g.children.map(({ name }) => name)).toEqual(["library-furniture", "library-lamps", "library-chair-glow"]);
    for (const mesh of g.children as Mesh[]) {
      mesh.geometry.dispose();
      if (!Array.isArray(mesh.material)) mesh.material.dispose();
    }
    return count;
  };
  try {
    const phone = build(390, false, "high");
    const previousFurniture = 5572;
    expect(phone - previousFurniture).toBeLessThanOrEqual(300);
    expect(build(1280, false, "high")).toBe(phone);
    expect(build(1280, true, "low")).toBe(phone);
    expect(build(990, true, "high")).toBe(phone);
    const computer = build(1280, true, "high");
    expect(computer - phone).toBe(132);
    expect(computer - phone).toBeLessThanOrEqual(300);
  } finally { useStore.setState({ settings: saved }); }
});

const ids = ["BOOK-CANT", "BOOK-NOTE", "BOOK-OZ", "BOOK-JEKYLL"];
function shelfRequests(books = ids) {
  const fetch = vi.fn(async (url: string) => url === "/knygos/index.json"
    ? Response.json({ books: books.map((id) => ({ id })) })
    : new Response(new Blob(["cover"])));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

it("batches two propped jackets, fits the phone budgets and releases every visit's art", async () => {
  const room = getInterior("library")!, fetch = shelfRequests();
  const close = vi.fn();
  vi.stubGlobal("createImageBitmap", async () => ({ width: 160, height: 241, close }));
  const meshes = () => room.group.children.filter((o): o is Mesh => o instanceof Mesh);
  const baseCount = meshes().length;
  expect(room.group.getObjectByName("library-jackets")).toBeUndefined();
  for (let visit = 0; visit < 10; visit++) {
    const leave = room.onEnter!(room.group);
    await vi.waitFor(() => expect(room.group.getObjectByName("library-jackets")).toBeDefined());
    const jackets = room.group.getObjectByName("library-jackets") as Mesh<BufferGeometry, MeshBasicMaterial>;
    expect(fetch.mock.calls.filter(([url]) => url.endsWith(".160.webp"))).toHaveLength(2 * (visit + 1));
    expect(close).toHaveBeenCalledTimes(2 * (visit + 1));
    expect(jackets.userData.bookIds).toEqual(ids.slice(0, 2));
    expect(room.group.getObjectByName("library-pages")).toBeUndefined();
    expect(jackets.geometry.index!.count / 3).toBe(4);
    const { rig, aim } = portraitFrame(room);
    const cover = jackets.geometry.attributes.position;
    const projectedWidth = (offset: number) => {
      const corners = Array.from({ length: 4 }, (_, i) => new Vector3().fromBufferAttribute(cover, offset + i).project(rig.cam));
      for (const p of corners) expect(Math.max(Math.abs(p.x), Math.abs(p.y))).toBeLessThan(1);
      return (Math.max(...corners.map((p) => p.x)) - Math.min(...corners.map((p) => p.x))) * 390 / 2;
    };
    const ray = new Raycaster();
    const index = jackets.geometry.index!;
    for (const [i, book] of DISPLAY_JACKETS.entries()) {
      const bottom = new Vector3().fromBufferAttribute(cover, i * 4 + 2);
      const top = new Vector3().fromBufferAttribute(cover, i * 4);
      const angle = Math.atan2(top.y - bottom.y, bottom.z - top.z) * 180 / Math.PI;
      expect(angle).toBeCloseTo(55);
      expect(top.distanceTo(bottom)).toBeCloseTo(book.height - 0.004);
      aim(room.spawn.x, room.spawn.z);
      expect(projectedWidth(i * 4)).toBeGreaterThanOrEqual(12);
      aim(LIBRARY_DISPLAY.approach.x, LIBRARY_DISPLAY.approach.z + 0.35);
      expect(projectedWidth(i * 4)).toBeGreaterThanOrEqual(45);
      expect(projectedWidth(i * 4)).toBeLessThanOrEqual(85);
      for (const face of [i * 2, i * 2 + 1]) {
        const point = new Vector3();
        for (let v = 0; v < 3; v++) point.add(new Vector3().fromBufferAttribute(cover, index.getX(face * 3 + v)));
        point.multiplyScalar(1 / 3).project(rig.cam);
        ray.setFromCamera(new Vector2(point.x, point.y), rig.cam);
        const hit = ray.intersectObjects(room.group.children)[0];
        expect(hit.object).toBe(jackets);
        expect(hit.faceIndex).toBe(face);
        expect(jackets.userData.bookIds[Math.floor(hit.faceIndex! / 2)]).toBe(ids[i]);
      }
    }
    const map = jackets.material.map!, canvas = map.image as HTMLCanvasElement;
    expect(map.image).toMatchObject({ width: 512, height: 512 });
    expect(map.generateMipmaps).toBe(false);
    const library = meshes().filter((o) => o.visible && o.name.startsWith("library-"));
    const furniture = room.group.getObjectByName("library-furniture") as Mesh<BufferGeometry, MeshLambertMaterial>;
    const headphones = readingHeadphones(furniture.material);
    library.push(headphones);
    const materials = new Set(library.map((o) => o.material));
    let triangles = 0, bytes = canvas.width * canvas.height * 4;
    for (const { geometry: g } of library) {
      triangles += (g.index?.count ?? g.attributes.position.count) / 3;
      bytes += g.index?.array.byteLength ?? 0;
      for (const a of Object.values(g.attributes)) bytes += a.array.byteLength;
      expect(g.groups).toHaveLength(0);
    }
    expect(room.group.children.some((o) => o instanceof Light)).toBe(false);
    expect(library.length).toBeLessThanOrEqual(4);
    expect(materials.size).toBeLessThanOrEqual(4);
    expect(triangles).toBeLessThanOrEqual(6000);
    expect(bytes).toBeLessThanOrEqual(4 * 1024 ** 2);
    headphones.geometry.dispose();
    const disposed = vi.fn();
    for (const resource of [map, jackets.material, jackets.geometry]) resource.addEventListener("dispose", disposed);
    leave();
    expect(disposed).toHaveBeenCalledTimes(3);
    expect(meshes()).toHaveLength(baseCount);
    expect(canvas.width).toBe(0);
  }
});

it("closes a late bitmap after departure without attaching it to the next visit", async () => {
  const room = getInterior("library")!, close = vi.fn();
  shelfRequests(["BOOK-CANT", "BOOK-OZ"]);
  let resolve!: (image: unknown) => void;
  const decode = vi.fn(() => new Promise((r) => { resolve = r; }));
  vi.stubGlobal("createImageBitmap", decode);
  const old = room.onEnter!(room.group);
  await vi.waitFor(() => expect(decode).toHaveBeenCalledOnce());
  old();
  vi.stubGlobal("createImageBitmap", async () => ({ width: 160, height: 241, close() {} }));
  const leave = room.onEnter!(room.group);
  await vi.waitFor(() => expect(room.group.getObjectByName("library-jackets")?.userData.bookIds).toEqual(["BOOK-CANT", "BOOK-OZ"]));
  resolve({ width: 160, height: 241, close });
  await vi.waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(room.group.children.filter((o) => o.name === "library-jackets")).toHaveLength(1);
  leave();
});

it("features an unfinished book from the current catalog while requesting at most two thumbnails", async () => {
  const room = getInterior("library")!;
  const fetch = shelfRequests([...ids, "BOOK-FRANK"]);
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({
    v: 1, items: { "book/BOOK-FRANK/author": {
      lastChapter: "BOOK-FRANK-01", chapters: { "BOOK-FRANK-01": {
        sentence: "BOOK-FRANK-01-S001", leg: "lt", offsetSec: 2, fraction: 0.1,
        complete: false, audioVersion: "aabbcc", updatedAt: 1,
      } },
    } },
  }) });
  vi.stubGlobal("createImageBitmap", async () => ({ width: 160, height: 241, close() {} }));
  const leave = room.onEnter!(room.group);
  try {
    await vi.waitFor(() => expect(room.group.getObjectByName("library-jackets")?.userData.bookIds)
      .toEqual(["BOOK-FRANK", "BOOK-CANT"]));
    expect(fetch.mock.calls.filter(([url]) => url.endsWith(".160.webp"))).toHaveLength(2);
  } finally { leave(); }
});

it("keeps finished cloth books and the correct hit mapping when one thumbnail is missing", async () => {
  const room = getInterior("library")!;
  vi.stubGlobal("fetch", async (url: string) => url === "/knygos/index.json"
    ? Response.json({ books: [{ id: "BOOK-CANT" }, { id: "BOOK-OZ" }] })
    : new Response(new Blob(["cover"]), { status: url.includes("BOOK-CANT") ? 404 : 200 }));
  const close = vi.fn();
  vi.stubGlobal("createImageBitmap", async () => ({ width: 160, height: 241, close }));
  const leave = room.onEnter!(room.group);
  try {
    await vi.waitFor(() => expect(room.group.getObjectByName("library-jackets")?.userData.bookIds).toEqual(["BOOK-OZ"]));
    const jackets = room.group.getObjectByName("library-jackets") as Mesh;
    expect(jackets.geometry.index!.count / 3).toBe(2);
    expect(room.group.getObjectByName("library-furniture")).toBeDefined();
    expect(room.group.getObjectByName("library-pages")).toBeUndefined();
    expect(close).toHaveBeenCalledOnce();
  } finally { leave(); }
});

it("uses only the base room meshes if all illustrated art is unavailable", async () => {
  const room = getInterior("library")!;
  const count = room.group.children.length;
  const fetch = vi.fn(async (url: string) => url === "/knygos/index.json"
    ? Response.json({ books: ids.slice(0, 2).map((id) => ({ id })) })
    : new Response(null, { status: 404 }));
  vi.stubGlobal("fetch", fetch);
  const leave = room.onEnter!(room.group);
  try {
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(3));
    expect(room.group.children).toHaveLength(count);
    expect(room.group.getObjectByName("library-jackets")).toBeUndefined();
    expect(room.group.getObjectByName("library-pages")).toBeUndefined();
  } finally { leave(); }
});

it("uses a floor exit ring and zero vertical walking shift in the library, restoring the town beacon", () => {
  const guidance = new Guidance(), rig = new CameraRig(390 / 844);
  const game: Game = Object.assign(Object.create(Game.prototype), { guidance, rig, zone: { id: "library" } });
  rig.mode = "interior";
  game["showBeacon"]({ kind: "exit", x: 0, z: 4.4 });
  expect(guidance["beam"].visible).toBe(false);
  expect(guidance["gem"].visible).toBe(false);
  expect(guidance["ring"].scale.x).toBe(0.72);
  expect((guidance["ring"].material as MeshBasicMaterial).opacity).toBe(0.4);
  const shift = vi.spyOn(rig, "applyViewShift");
  game["applyWalkingViewShift"](390, 844, false);
  expect(shift).toHaveBeenLastCalledWith(390, 844, 0, 0);
  game["screenW"] = 844; game["screenH"] = 390;
  game["applyWalkingViewShift"](844, 390, false);
  expect(shift).toHaveBeenLastCalledWith(844, 390, 0, 0);
  game["zone"].id = "town";
  game["showBeacon"]({ kind: "door", x: 22, z: 46.8 });
  expect(guidance["beam"].visible).toBe(true);
  expect(guidance["gem"].visible).toBe(true);
  expect(guidance["ring"].scale.x).toBe(1);
  expect((guidance["ring"].material as MeshBasicMaterial).opacity).toBe(0.8);
});
