import { beforeAll, describe, expect, it, vi } from "vitest";
import { Material, Mesh, MeshLambertMaterial, Raycaster, ShaderLib, Vector3, type WebGLRenderer } from "three";
import { ROAD_EDGES } from "../src/content/road";
import { STREET_MOMENTS } from "../src/content/street";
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
import { buildSlateCove } from "../src/game/world/slateCove";
import { DROPOFF, OUTDOOR_NPCS, WORLD } from "../src/game/world/layout";
import { buildTown } from "../src/game/world/town";
import { townCanvasDocument } from "../tools/town-canvas-stub";

const sizes = [[390, 844], [390, 664], [844, 390], [1280, 800]];
const look = { skin: "#f2d3bd", hair: { style: "short" as const, color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653", female: true };
let town: ReturnType<typeof buildTown>, field: OcclusionField, nav: NavGrid, ambient: Ambient;

beforeAll(() => {
  vi.stubGlobal("document", townCanvasDocument());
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

it("keeps the street surfaces within their mesh and canvas budgets", () => {
  for (const [name, limit] of [["ground", 2352], ["markings", 2054], ["brick-walk", 16]] as const) {
    const objects = town.group.getObjectsByProperty("name", name);
    expect(objects, name).toHaveLength(1);
    const mesh = objects[0] as Mesh;
    expect(mesh, name).toBeInstanceOf(Mesh);
    expect(mesh.material, name).toBeInstanceOf(Material);
    const { geometry } = mesh;
    const triangles = (geometry.index?.count ?? geometry.getAttribute("position").count) / 3;
    expect(triangles, name).toBeGreaterThan(0);
    expect(triangles, name).toBeLessThanOrEqual(limit);
  }
  expect([town.groundCanvas.width, town.groundCanvas.height]).toEqual([1764, 1020]);
  expect(town.group.children.filter(({ name }) => name.startsWith("town-solid-")).length).toBeLessThanOrEqual(26);
});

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

it("plays the first walker's wave and a seated nod before handing off to the greeting line", () => {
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
  nod.mockRestore();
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
  it.each(ROAD_EDGES)("keeps the lift driver's face clear of scenery at $id", (exit) => {
    const { id } = exit;
    const cove = id === "harbor-west" ? buildSlateCove() : undefined;
    const rig = new CameraRig(1), player = createCharacter(look);
    const model = vi.spyOn(carModels, "loadCarModel").mockRejectedValueOnce(new Error("Use the procedural cab"));
    const lift = new Lift({
      rig, player: () => player, add: () => {}, roadSign: () => town.roadSigns.get(id),
      place: (x, z) => player.root.position.set(x, 0, z),
    }, { exit, x: exit.x, z: exit.z, inward: exit.outward + Math.PI });
    try {
      lift.arrive(1.35);
      town.group.updateMatrixWorld(true);
      if (cove) {
        const feet = player.root.position.clone().setY(2);
        expect(new Raycaster(feet, new Vector3(0, -1, 0)).intersectObject(cove)).toHaveLength(0);
      }
      const face = lift.driver.root.getWorldPosition(new Vector3());
      face.y += lift.driver.height - 0.19;
      for (const aspect of [390 / 844, 1440 / 900]) {
        rig.cam.aspect = aspect;
        lift.updateActors(0.05);
        const eye = rig.stage!.pos;
        const ray = new Raycaster(eye, face.clone().sub(eye).normalize(), 0, eye.distanceTo(face));
        expect(ray.intersectObject(town.group).map((hit) => hit.object.name)).toEqual([]);
        if (cove) expect(ray.intersectObject(cove)).toHaveLength(0);
      }
    } finally {
      cove?.geometry.dispose();
      cove?.material.dispose();
      model.mockRestore();
      lift.dispose();
      player.dispose?.();
    }
  });

  it("keeps the noticeboard footprint and reading mark out of the square's main routes", () => {
    const { x, z, read } = BOARD;
    expect(Math.hypot(x - 30, z + 18)).toBeGreaterThan(5);
    expect(town.colliders.blocked(x, z + 0.8, 0.05)).toBe(true);
    expect(town.colliders.blocked(x + 0.8, z, 0.05)).toBe(false);
    expect(town.colliders.blocked(read.x, read.z, 0.38)).toBe(false);
    expect(nav.free(nav.idx(read.x, read.z))).toBe(true);
    expect(nav.lineFree(30, -18, 30, -13)).toBe(true);
    expect(nav.lineFree(30, -18, 22, -20)).toBe(true);
    expect(nav.lineFree(31.5, -14.6, 41, -14.6)).toBe(true);
    expect(nav.lineFree(31.5, read.z, read.x, read.z)).toBe(true);
  });

  it.each(sizes)("faces the usual approaches and keeps the reading view clear at %i×%i", (width, height) => {
    const { mesh, bounds } = town.noticeboard;
    const approaches = [{ x: 30, z: -18, rot: 0 }, DROPOFF["town-square"], BOARD.read];
    for (const { x, z, rot } of approaches) {
      const { rig, player, street } = frame(width, height, x, z, rot);
      expect(mesh.worldToLocal(rig.cam.position.clone()).z).toBeGreaterThan(BOARD.depth / 2);
      expect(boardBlocksView(bounds, rig.cam.position, player.root.position)).toBe(false);
      if (x === BOARD.read.x || width === 1280) {
        expect(street.projection(new Vector3(BOARD.x, 1.63, BOARD.z)).onScreen).toBe(true);
      }
      street.dispose();
      player.dispose?.();
    }
    const eye = new Vector3(BOARD.x - 2 * BOARD.front.x, 1.8, BOARD.z - 2 * BOARD.front.z);
    expect(boardBlocksView(bounds, eye, new Vector3(BOARD.read.x, 0, BOARD.read.z))).toBe(true);
  });

  it.each([Math.PI, Math.PI - 0.9, Math.PI + 0.9])("faces the painter's easel towards the arrival at yaw %f", (yaw) => {
    const { rig, player, street } = frame(1280, 800, 27, -59.5, yaw);
    const painter = STREET_MOMENTS.find(({ id }) => id === "r_painter")!;
    const actor = street.prepare(selectScript(painter, undefined, undefined, "a")!)!();
    try {
      const easel = town.group.getObjectByName("street-easel")!;
      expect(easel.visible).toBe(true);
      expect(easel.position.distanceTo(actor.person.root.position)).toBeGreaterThan(1);
      expect(easel.position.distanceTo(player.root.position)).toBeGreaterThan(3);
      expect(easel.worldToLocal(rig.cam.position.clone()).z).toBeGreaterThan(0.09);
      const camera = rig.cam.position.clone();
      const arrival = player.root.position.clone();
      player.root.position.copy(easel.localToWorld(new Vector3(0, 0, 1)));
      rig.cam.position.copy(easel.localToWorld(new Vector3(0, 1.25, -1)));
      actor.tick(0.05, true);
      expect(easel.visible).toBe(false);
      rig.cam.position.copy(camera);
      player.root.position.copy(arrival);
      actor.tick(0.05, true);
      expect(easel.visible).toBe(true);
    } finally {
      actor.dispose();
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
      const musician = STREET_MOMENTS.find((moment) => moment.id === "r_musician")!;
      const dropped = STREET_MOMENTS.find((moment) => moment.id === "i_dropped")!;
      const actors = [musician, dropped].map((moment) => {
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
      const musician = STREET_MOMENTS.find((moment) => moment.id === "r_musician")!;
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

  it("sees the square pair past its own walking colliders and excludes it when out of view", () => {
    const walker = ambient.walkerRoots.map((root) => ambient.walkerFor(root)).find((w) => w?.kind === "stand" && w.chat)!;
    const { x, z } = walker.ch.root.position;
    const yaw = Math.atan2(-3.3, -1.8);
    const { rig, player, street } = frame(390, 844, x + 3.3, z + 1.8, yaw);
    try {
      expect(street.pairs(5).some(({ members }) => members.some(({ person }) => person === walker.ch))).toBe(true);
      expect(street.pairs(2, true)).toHaveLength(0);
      const center = walker.ch.root.position;
      rig.cam.lookAt(new Vector3(center.x + 9, 1.5, center.z));
      expect(street.pairs(5)).toHaveLength(0);
      expect(street.pairs(25, true).some(({ members }) => members.some(({ person }) => person === walker.ch))).toBe(true);
    } finally {
      street.dispose();
      player.dispose?.();
    }
  });
});
