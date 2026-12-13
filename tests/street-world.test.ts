import { beforeAll, describe, expect, it, vi } from "vitest";
import { Mesh, MeshLambertMaterial, Raycaster, ShaderLib, Vector3, type Material, type WebGLRenderer } from "three";
import { ROAD_EDGES } from "../src/content/road";
import { STREET_MOMENTS } from "../src/content/street";
import { EDITION } from "../src/edition";
import { Ambient } from "../src/game/ambient";
import { CameraRig } from "../src/game/camera";
import { createCharacter } from "../src/game/characters";
import { boardBlocksView, CUT, withCutout } from "../src/game/cutout";
import { NavGrid } from "../src/game/nav";
import { BOARD } from "../src/game/noticeboard/prop";
import { OcclusionField } from "../src/game/occlusion";
import { Lift } from "../src/game/road/lift";
import { selectScript } from "../src/game/street/schedule";
import { STREET_PHONE_CARD_BOTTOM } from "../src/game/street/StreetLife";
import { TownStreet } from "../src/game/street/world";
import * as carModels from "../src/game/world/carModels";
import { BEACH_Z, DROPOFF, OUTDOOR_NPCS, SQUARE, WORLD } from "../src/game/world/layout";
import { buildTown } from "../src/game/world/town";

const sizes = [[390, 844], [390, 664], [844, 390], [1280, 800]];
const look = { skin: "#f2d3bd", hair: { style: "short" as const, color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653", female: true };
let town: ReturnType<typeof buildTown>, field: OcclusionField, nav: NavGrid, ambient: Ambient;
const musician = STREET_MOMENTS.find(({ kind, cast }) => kind === "regular" && cast.some(({ prop }) => prop === "guitar"))!;

beforeAll(() => {
  const draw = () => {};
  const gradient = () => ({ addColorStop: draw });
  const canvas = new Proxy({
    measureText: (text: string) => ({ width: text.length * 9 }), createLinearGradient: gradient, createRadialGradient: gradient,
  }, { get: (target, key) => Reflect.get(target, key) ?? draw });
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => canvas }) });
  try {
    town = buildTown();
    field = OcclusionField.fromObject(town.group, WORLD, {
      skip: (o) => o.userData.v !== undefined || o.userData.gull || o.userData.boat || o.userData.thin || o === town.parkedCars.group,
    });
    field.fillFootprints(town.colliders.boxes, town.colliders.circles);
    nav = new NavGrid(WORLD.minX, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, town.colliders);
    const doors: [number, number][] = town.doors.filter((d) => d.loc !== "airport").map((d) => [d.outX, d.outZ]);
    doors.push([22, -20], [40, -46], [16, -36], [-12, -62], [30, -63], [-30, -61], [96, -30], [-6, 46], [62, 44], [-42, 44], [118, 2]);
    ambient = new Ambient(nav, doors, "low", town.seats, town.colliders);
    ambient.obstacles = OUTDOOR_NPCS.map(({ x, z }) => [x, z]);
  } finally {
    vi.unstubAllGlobals();
  }
}, 20_000);

function frame(width: number, height: number, x: number, z: number, yaw: number) {
  const portrait = width <= 600 && height > width;
  const sideways = height <= 520 && width > height;
  const rig = new CameraRig(width / height);
  rig.space = { free: (a, b) => field.free(a, b), inside: (p) => field.solidAt(p.x, p.y, p.z), overSolid: (x, z) => field.overSolid(x, z) };
  rig.resize(width, height, sideways);
  rig.yaw = yaw;
  rig.target.set(x, 0, z);
  rig.snap();
  rig.update(0.05, yaw, false, true, true);
  rig.cam.fov = rig.fovFor(width, height, false);
  rig.cam.updateProjectionMatrix();
  rig.applyViewShift(width, height, 0, (portrait ? -0.12 : sideways ? -0.1 : 0) * height);

  const player = createCharacter(look);
  player.root.position.copy(rig.target);
  player.root.rotation.y = yaw;
  const phone = portrait || sideways;
  const street = new TownStreet(town.group, nav, town.colliders, ambient, rig.cam, () => player, () => look.top, field, () => phone);
  return { rig, player, street, phone };
}

function viewPair(walker: NonNullable<ReturnType<Ambient["walkerFor"]>>) {
  const other = ambient.walkerRoots.map((root) => ambient.walkerFor(root)).find((w) => w !== walker && w?.chat === walker.chat)!;
  const center = walker.ch.root.position.clone().lerp(other.ch.root.position, 0.5);
  for (let angle = 0; angle < 2 * Math.PI; angle += Math.PI / 4) {
    const view = frame(390, 844, center.x + 3.5 * Math.sin(angle), center.z + 3.5 * Math.cos(angle), angle + Math.PI);
    const pair = view.street.pairs(5).find(({ members }) => members.some(({ person }) => person === walker.ch));
    if (pair) return { ...view, pair };
    view.street.dispose();
    view.player.dispose?.();
  }
  throw new Error("Could not find a clear view of the Ambient pair");
}

it("plays the first walker's wave and a seated nod before handing off to speech", () => {
  const people = new Ambient(nav, [[0, 0]], "low", town.seats);
  const walkers = people.walkerRoots.map((root) => people.walkerFor(root)!);
  const walking = walkers.find(({ kind }) => kind === "walk")!;
  const sitting = walkers.find(({ kind }) => kind === "sit")!;
  const nod = vi.spyOn(sitting.ch, "react");
  const speak = vi.fn(), feet = new Vector3(0, 0, -100);
  const update = (steps: number) => { for (let i = 0; i < steps; i++) people.update(0.1, feet); };

  people.greet(walking, feet.x, feet.z, speak);
  expect(walking.ch.anim).toBe("wave");
  update(6);
  expect(speak).not.toHaveBeenCalled();
  update(5);
  expect(walking.ch.anim).toBe("idle");
  expect(speak).toHaveBeenCalledTimes(1);
  people.greet(walking, feet.x, feet.z, speak);
  expect(speak).toHaveBeenCalledTimes(2);
  expect(walking.ch.anim).toBe("idle");

  people.greet(sitting, feet.x, feet.z, speak);
  expect(nod).toHaveBeenCalledExactlyOnceWith("nod");
  expect(speak).toHaveBeenCalledTimes(2);
  update(9);
  expect(speak).toHaveBeenCalledTimes(3);
  expect(sitting.ch.anim).toBe("sit");
  for (const { ch } of walkers) ch.dispose?.();
});

it("injects one cutout per shader even when a material delegates to another patched material", () => {
  withCutout(town.group);
  const ground = (town.group.getObjectByName("ground") as Mesh).material as Material;
  const crest = (town.group.getObjectByName("desert-road-crest") as Mesh).material as Material;
  const wrapper = new MeshLambertMaterial();
  wrapper.onBeforeCompile = (shader, renderer) => ground.onBeforeCompile(shader, renderer);
  withCutout(new Mesh(undefined, [ground, wrapper]));

  for (const material of [ground, crest, wrapper]) {
    const shader = { ...ShaderLib.lambert, uniforms: {} } as Parameters<Material["onBeforeCompile"]>[0];
    material.onBeforeCompile(shader, {} as WebGLRenderer);
    expect(shader.vertexShader.match(/varying vec3 vCutW;/g)).toHaveLength(1);
    for (const declaration of ["varying vec3 vCutW;", "uniform vec3 uCutA;", "uniform vec3 uCutB;", "uniform float uCutR;"]) {
      expect(shader.fragmentShader.split(declaration)).toHaveLength(2);
    }
    expect(shader.fragmentShader.match(/if \(uCutR > 0\.0/g)).toHaveLength(1);
    expect(shader.uniforms.uCutR).toBe(CUT.r);
    if (material === crest) expect(shader.vertexShader).toContain("vTownSurface = townSurfaceWeight;");
  }
  expect(crest.customProgramCacheKey()).toBe("exit-surface:" + ground.customProgramCacheKey());
});

describe("street framing", () => {
  it.skipIf(EDITION.id !== "es").each(["main-west", "harbor-west"])("keeps the lift driver's face clear of scenery at %s", (id) => {
    const exit = ROAD_EDGES.find((edge) => edge.id === id)!;
    const rig = new CameraRig(1), player = createCharacter(look);
    const model = vi.spyOn(carModels, "loadCarModel").mockRejectedValueOnce(new Error("Use the procedural cab"));
    const lift = new Lift({
      rig, player: () => player, add: () => {}, roadSign: () => town.roadSigns.get(id),
      place: (x, z) => player.root.position.set(x, 0, z),
    }, { exit, x: exit.x, z: exit.z, inward: exit.outward + Math.PI });
    try {
      lift.arrive(1.35);
      town.group.updateMatrixWorld(true);
      const face = lift.driver.root.getWorldPosition(new Vector3());
      face.y += lift.driver.height - 0.19;
      for (const aspect of [390 / 844, 1440 / 900]) {
        rig.cam.aspect = aspect;
        lift.updateActors(0.05);
        const eye = rig.stage!.pos;
        const ray = new Raycaster(eye, face.clone().sub(eye).normalize(), 0, eye.distanceTo(face));
        expect(ray.intersectObject(town.group).map((hit) => hit.object.name)).toEqual([]);
      }
    } finally {
      model.mockRestore();
      lift.dispose();
      player.dispose?.();
    }
  });

  it.skipIf(EDITION.id !== "es").each(sizes)("shows the painted noticeboard from the zócalo approaches at %i×%i", (width, height) => {
    const board = town.noticeboard!;
    const dropoff = DROPOFF["town-square"];
    const face = new Vector3(BOARD.x, 1.63, BOARD.z);
    const poses = [[30, -18, 0], [dropoff.x, dropoff.z, dropoff.rot], [46, -14, Math.PI],
      [BOARD.readX, BOARD.readZ, BOARD.rot + Math.PI]];
    for (const [x, z, yaw] of poses) {
      const { rig, player, street } = frame(width, height, x, z, yaw);
      try {
        const eye = rig.cam.position;
        expect(boardBlocksView(board.bounds, eye, player.root.position)).toBe(false);
        const [hit] = new Raycaster(eye, face.clone().sub(eye).normalize()).intersectObject(board.mesh);
        expect(hit?.face?.normal.z).toBeCloseTo(1);
      } finally {
        street.dispose();
        player.dispose?.();
      }
    }
    const eye = new Vector3(BOARD.x - 2 * BOARD.frontX, 1.8, BOARD.z - 2 * BOARD.frontZ);
    expect(boardBlocksView(board.bounds, eye, new Vector3(BOARD.readX, 0, BOARD.readZ))).toBe(true);
  });

  it.skipIf(EDITION.id !== "es")("leaves room to walk and read at the edge of the zócalo", () => {
    const { x, z, readX, readZ } = BOARD;
    expect(Math.hypot(x - 30, z + 18)).toBeGreaterThanOrEqual(5);
    expect(town.colliders.blocked(readX, readZ, 0.75)).toBe(false);
    const dropoff = DROPOFF["town-square"];
    expect(nav.path(dropoff.x, dropoff.z, readX, readZ, true)?.at(-1)).toEqual([readX, readZ]);
  });

  it.skipIf(EDITION.id !== "es")("clips the chosen board's backdrop, sign and shadow in their existing draw batches", () => {
    withCutout(town.group);
    const signs = town.group.getObjectByName("town-signs") as Mesh;
    const quads = signs.userData.signQuads as { key: string; m: number[] }[];
    const index = quads.findIndex(({ key }) => key === "surf-report");
    const id = signs.geometry.getAttribute("boardId").getX(index * 4);
    expect(id).toBeGreaterThan(0);
    const backing = town.group.children.find((child): child is Mesh =>
      child instanceof Mesh && child.castShadow && child.geometry.getAttribute("boardId")?.array.includes(id))!;
    const compile = (material: Mesh["material"], shaders: typeof ShaderLib.basic) => {
      if (Array.isArray(material)) throw new Error("Expected one batched material");
      const uniforms: Record<string, { value: number }> = {};
      const shader = { ...shaders, uniforms };
      material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer);
      expect(shader.vertexShader).toContain("uHiddenBoards & (1 << int(boardId))");
      return shader;
    };
    const ink = compile(signs.material, ShaderLib.basic);
    const frame = compile(backing.material, ShaderLib.lambert);
    const shadow = compile(backing.customDepthMaterial!, ShaderLib.depth);
    expect(frame.fragmentShader).toContain("uCutR > 0.0 && vBoardId < 0.5");
    const transform = quads[index].m;
    const [, , , , , , , , nx, , nz, , x, , z] = transform;
    const surf = OUTDOOR_NPCS.find(({ npc }) => npc === "surf")!;
    for (const approachZ of [surf.az!, surf.az! + 2.5]) {
      expect((surf.ax! - x) * nx + (approachZ - z) * nz).toBeGreaterThan(0);
    }
    const feet = new Vector3(x, 0, z + 1.6), eye = new Vector3(x, 1.4, z - 1.6);
    try {
      town.boards.update(eye, feet, true);
      for (const { uniforms } of [ink, frame, shadow]) expect(uniforms.uHiddenBoards.value & (1 << id)).toBe(1 << id);
      eye.copy(feet).add(new Vector3(0, 1.4, 2));
      town.boards.update(eye, feet, true);
      expect(ink.uniforms.uHiddenBoards.value & (1 << id)).toBe(0);
    } finally {
      town.boards.update(eye, feet, false);
    }
  });

  it("can stage a callback while the same passer-by is still leaving", () => {
    const { player, street } = frame(390, 844, 28, -20, Math.PI);
    try {
      const dropped = STREET_MOMENTS.find((moment) => moment.id === "i_dropped")!;
      const first = selectScript(dropped, undefined, undefined, "a")!;
      const second = selectScript(dropped, { seen: 1, helped: 1, cast: { a: 1 } }, undefined, "a")!;
      const actor = street.prepare(first)!();
      actor.tick(2, true);
      actor.answer(true);
      for (let i = 0; i < 20; i++) actor.tick(0.05, false);
      actor.leave();
      street.tick(0.05);
      const root = (actor.person as ReturnType<typeof createCharacter>).root;
      expect(root.parent).not.toBeNull();

      const spawn = street.prepare(second);
      expect(spawn).toBeDefined();
      expect(root.parent).not.toBeNull();
      const returning = spawn!();
      try {
        expect(root.parent).toBeNull();
        expect(returning.projection().person.onScreen).toBe(true);
      } finally { returning.dispose(); }
    } finally {
      street.dispose();
      player.dispose?.();
    }
  });

  it.each(sizes)("keeps the dropped wallet and passerby visible during the entrance and wait at %i×%i", (width, height) => {
    const { player, street, phone } = frame(width, height, 28, -20, Math.PI);
    const dropped = STREET_MOMENTS.find((moment) => moment.id === "i_dropped")!;
    const spawn = street.prepare(selectScript(dropped, undefined, undefined, "a")!);
    expect(spawn).toBeDefined();
    const actor = spawn!();
    try {
      for (let frame = 0; frame < 65; frame++) {
        actor.tick(0.05, frame >= 45);
        const { person, prop } = actor.projection();
        for (const point of [person, prop]) {
          expect(point?.onScreen).toBe(true);
          expect(point?.y).toBeGreaterThan(phone ? STREET_PHONE_CARD_BOTTOM : 1 / 3);
        }
      }
      const position = (actor.person as ReturnType<typeof createCharacter>).root.position;
      expect(position.distanceTo(player.root.position)).toBeGreaterThanOrEqual(4);
      expect(position.distanceTo(player.root.position)).toBeLessThanOrEqual(8);
      expect(position.z).toBeLessThan(player.root.position.z);
    } finally {
      actor.dispose();
      street.dispose();
      player.dispose?.();
    }
  });

  it("walks a regular and an incident actor away immediately and removes them when the camera turns away", () => {
    const { rig, player, street } = frame(390, 844, 28, -20, Math.PI);
    try {
      const dropped = STREET_MOMENTS.find((moment) => moment.id === "i_dropped")!;
      const actors = [dropped, musician].map((moment) => {
        const actor = street.prepare(selectScript(moment, undefined, undefined, "a")!)!();
        actor.tick(2, true);
        actor.leave();
        return actor.person as ReturnType<typeof createCharacter>;
      });
      for (const person of actors) expect(person.anim).toBe("walk");
      const distance = () => actors.map((person) => person.root.position.distanceTo(player.root.position));
      const before = distance();
      street.tick(0.1);
      distance().forEach((value, i) => expect(value).toBeGreaterThan(before[i]));
      for (const person of actors) expect(person.root.parent).not.toBeNull();
      rig.cam.rotateY(Math.PI);
      street.tick(0.05);
      for (const person of actors) expect(person.root.parent).toBeNull();
    } finally {
      street.dispose();
      player.dispose?.();
    }
  });

  it("removes a departing person at the time limit", () => {
    const { player, street } = frame(390, 844, 28, -20, Math.PI);
    try {
      const actor = street.prepare(selectScript(musician)!)!();
      const person = actor.person as ReturnType<typeof createCharacter>;
      actor.leave();
      // Keep the same view and force the route to stay blocked so only the timer can remove the actor.
      const route = vi.spyOn(street, "departureHeading").mockReturnValue(undefined);
      try {
        street.tick(29.9);
        expect(person.root.parent).not.toBeNull();
        street.tick(0.11);
        expect(person.root.parent).toBeNull();
      } finally { route.mockRestore(); }
    } finally {
      street.dispose();
      player.dispose?.();
    }
  });

  it("classifies the town square, shoreline and outdoor café tables using world data", () => {
    const { player, street } = frame(390, 844, SQUARE.x1, SQUARE.z2, Math.PI);
    try {
      expect(street.near("square")).toBe(true);
      expect(street.near("water")).toBe(false);
      player.root.position.z = BEACH_Z;
      expect(street.near("square")).toBe(false);
      expect(street.near("water")).toBe(true);
    } finally {
      street.dispose();
      player.dispose?.();
    }
    const seated = ambient.walkerRoots.map((root) => ambient.walkerFor(root)).find((w) => w?.kind === "sit" && w.chat)!;
    const cafe = viewPair(seated);
    try {
      expect(cafe.pair.near).toBe("cafe");
    } finally {
      cafe.street.dispose();
      cafe.player.dispose?.();
    }
  });

  it("sees the square pair past its own walking colliders and excludes it when out of view", () => {
    const walker = ambient.walkerRoots.map((root) => ambient.walkerFor(root)).find((w) => w?.kind === "stand" && w.chat)!;
    const { rig, player, street, pair } = viewPair(walker);
    try {
      expect(pair.near).toBe("square");
      expect(street.pairs(2)).toHaveLength(0);
      rig.cam.rotateY(Math.PI / 3);
      expect(street.pairs(5)).toHaveLength(0);
      expect(street.pairs(25).some(({ members }) => members.some(({ person }) => person === walker.ch))).toBe(false);
    } finally {
      street.dispose();
      player.dispose?.();
    }
  });
});
