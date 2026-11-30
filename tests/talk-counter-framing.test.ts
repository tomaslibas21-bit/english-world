import * as THREE from "three";
import { afterEach, expect, it, vi } from "vitest";
import { NPCS } from "../src/content/npcs";
import { backpackColor } from "../src/content/backpack";
import { SITUATION_BY_ID } from "../src/content/situations/catalog";
import { createCharacter, withBackpack } from "../src/game/characters";
import { Character } from "../src/game/characters/Character";
import { CINEMA_SEAT } from "../src/game/cinema/program";
import { CameraRig } from "../src/game/camera";
import { Game } from "../src/game/Game";
import { NavGrid } from "../src/game/nav";
import { TalkFraming } from "../src/game/talkFraming";
import type { TalkLayout } from "../src/game/talkLayout";
import { buildTownField } from "../src/game/townCollision";
import { OUTDOOR_NPCS } from "../src/game/world/layout";
import { THEME } from "../src/game/world/theme";
import { buildTown } from "../src/game/world/town";
import { townCanvasDocument } from "../tools/town-canvas-stub";
import { LOOKS } from "../src/ui/Title";
import { roomFixture, screenFor } from "./fixtures/talk-counter-room";

const sizes = [[390, 844, 390, 211], [390, 664, 390, 132.796875], [844, 390, 211, 390], [1280, 800, 766, 800]];
const register = new THREE.Box3(new THREE.Vector3(-2.406, 1.144, 1.499), new THREE.Vector3(-2.034, 1.376, 1.601));

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

/** Use the actual checkout triangles. Their convex outline is the bezel's silhouette. */
function registerVertices(room: THREE.Group) {
  const vertices: THREE.Vector3[] = [];
  room.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const pos = obj.geometry.getAttribute("position");
    if (!pos) return;
    const corners = Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld));
    const indices = obj.geometry.index;
    for (let i = 0; i < (indices?.count ?? pos.count); i += 3) {
      const tri = [0, 1, 2].map((j) => corners[indices?.getX(i + j) ?? i + j]);
      if (tri.every((v) => register.containsPoint(v))) vertices.push(...tri);
    }
  });
  const unique = [...new Map(vertices.map((p) => [p.toArray().join(","), p])).values()];
  expect(unique.length).toBeGreaterThanOrEqual(8);
  return unique;
}

function outline(points: THREE.Vector3[]) {
  const cross = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) =>
    (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const sorted = points.sort((a, b) => a.x - b.x || a.y - b.y);
  const chain = (side: THREE.Vector3[]) => {
    const edge: THREE.Vector3[] = [];
    for (const p of side) {
      while (edge.length > 1 && cross(edge.at(-2)!, edge.at(-1)!, p) <= 0) edge.pop();
      edge.push(p);
    }
    return edge.slice(0, -1);
  };
  return [...chain(sorted), ...chain(sorted.reverse())];
}

function cheekClearance(ch: ReturnType<typeof createCharacter>, corners: THREE.Vector3[], cam: THREE.PerspectiveCamera, screen: TalkLayout) {
  const { width, height } = screen;
  const project = (v: THREE.Vector3) => {
    const p = v.clone().project(cam);
    return p.set((1 + p.x) * width / 2, (1 - p.y) * height / 2, p.z);
  };
  const bezel = outline(corners.map(project));
  const far = Math.max(...bezel.map(({ z }) => z));
  const inverse = ch.headJoint.matrixWorld.clone().invert();
  const lens = cam.position.clone().applyMatrix4(inverse);
  let gap = Infinity, samples = 0;
  ch.root.traverseVisible((mesh) => {
    if (!(mesh instanceof THREE.SkinnedMesh)) return;
    const { position, skinIndex } = mesh.geometry.attributes;
    const joint = mesh.skeleton.bones.indexOf(ch.headJoint as THREE.Bone);
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) !== joint) continue;
      const world = mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
      const p = world.clone().applyMatrix4(inverse);
      // Lower, forward skin of the posed head. Retain only the visible side of the rounded face.
      if (p.y > -0.045 || p.y < -0.278 || p.z < 0.02 || p.dot(lens.clone().sub(p)) < 0) continue;
      const pixel = project(world);
      if (pixel.z <= far) continue;
      let outside = false, nearest = Infinity;
      for (let j = 0; j < bezel.length; j++) {
        const a = bezel[j], b = bezel[(j + 1) % bezel.length];
        const dx = b.x - a.x, dy = b.y - a.y, x = pixel.x - a.x, y = pixel.y - a.y;
        const t = THREE.MathUtils.clamp((x * dx + y * dy) / (dx * dx + dy * dy), 0, 1);
        nearest = Math.min(nearest, Math.hypot(x - t * dx, y - t * dy));
        outside ||= dx * y < dy * x;
      }
      gap = Math.min(gap, outside ? nearest : -nearest);
      samples++;
    }
  });
  expect(samples).toBeGreaterThan(30);
  return gap;
}

/** Find eye and mouth triangles that the actor's own head does not hide. */
function visibleFeatures(ch: Character, cam: THREE.PerspectiveCamera, obstacles: THREE.Object3D[]) {
  const skin = ch["skin"], head = ch.headJoint;
  if (!skin) throw new Error("Expected the baked actor mesh");
  const { position, skinIndex } = skin.geometry.attributes;
  const iris = skin.skeleton.bones.indexOf(ch["iris"] as THREE.Bone);
  const mouth = [ch["smile"], ch["corners"], ch["mouth"]].filter((bone) => bone.scale.x > 0.01)
    .map((bone) => skin.skeleton.bones.indexOf(bone as THREE.Bone));
  const inverse = head.matrixWorld.clone().invert();
  const samples: THREE.Vector3[][] = [[], [], []];
  for (let i = 0; i < position.count; i++) {
    const joint = skinIndex.getX(i);
    if (joint !== iris && !mouth.includes(joint)) continue;
    const world = skin.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(skin.matrixWorld);
    const local = world.clone().applyMatrix4(inverse);
    samples[joint === iris ? Number(local.x > 0) : 2].push(world);
  }
  return samples.map((points, i) => {
    const ray = new THREE.Raycaster();
    ray.camera = cam;
    // Test the nearest vertices first to find a painted part of each feature.
    return points.sort((a, b) => a.distanceToSquared(cam.position) - b.distanceToSquared(cam.position)).slice(0, 24).some((p) => {
      const delta = p.clone().sub(cam.position);
      ray.far = delta.length() + 0.001;
      ray.set(cam.position, delta.normalize());
      const first = ray.intersectObject(skin, false)[0]?.face;
      if (!first) return false;
      const joint = skinIndex.getX(first.a);
      if (!(i < 2 ? joint === iris : mouth.includes(joint))) return false;
      ray.far *= 0.97;
      return ray.intersectObjects(obstacles, true).length === 0;
    });
  });
}

it.each([
  ["s32-supermarket", 0], ["s91b-police", 0], ["s91b-police", -0.7], ["s91b-police", 0.7],
  ["x09-box-office", 0], ["x09-box-office", -0.7], ["x09-box-office", 0.7], ["s70-museum", 0],
] as const)("holds a readable counter view for %s at approach %s", (id, approach) => {
  const misses: string[] = [];
  for (const dims of sizes) {
    const { room, scene, learner, speaker, people, step, dispose } = roomFixture(id, approach);
    try {
      const screen = screenFor(dims);
      const { width, height } = screen;
      const lens = new THREE.PerspectiveCamera(50, width / height, 0.1, 900);
      const shot = new TalkFraming().fit({ room, scene, learner, speaker, people, lens, screen, max: 30 })!;
      expect(shot.clear).toBe(true);
      lens.fov = shot.fov;
      lens.setViewOffset(width, height, screen.shiftX + shot.dx, screen.shiftY + shot.dy, width, height);
      const corners = id === "s32-supermarket" ? registerVertices(room.group) : [];
      speaker.ch.talk(5, () => null);
      for (let frame = 0; frame <= 90; frame++) {
        if (frame) step(true);
        if (![0, 6, 12, 18, 24, 36, 60, 90].includes(frame)) continue;
        const t = Math.min(1, frame / 24);
        lens.position.lerpVectors(shot.pos, shot.near ?? shot.pos, t * t * (3 - 2 * t));
        lens.lookAt(shot.look);
        lens.updateMatrixWorld();
        const label = `${width}x${height} frame ${frame}`;
        if (corners.length) {
          const clearance = cheekClearance(speaker.ch, corners, lens, screen);
          if (clearance < 3) misses.push(`${label}: bezel gap ${clearance.toFixed(1)}px`);
          if (width === 1280 && frame === 60) {
            const shoulder = learner.root.position.clone().add(new THREE.Vector3(0, learner.height * 0.72, 0)).project(lens);
            const x = (1 + shoulder.x) * width / 2, y = (1 - shoulder.y) * height / 2;
            if (shoulder.z < -1 || shoulder.z > 1 || x <= 0 || x >= dims[2] || y <= 0 || y >= height) {
              misses.push(`${label}: learner shoulder outside the desktop opening`);
            }
          }
        } else {
          const head = speaker.ch.headJoint;
          const angle = THREE.MathUtils.radToDeg(lens.position.clone().sub(head.getWorldPosition(new THREE.Vector3())).angleTo(head.getWorldDirection(new THREE.Vector3())));
          if (angle > 55) misses.push(`${label}: head angle ${angle.toFixed(1)}°`);
          if (id === "s91b-police" && lens.position.z < -2.075) misses.push(`${label}: lens is beyond the customer side of the pane`);
        }
        if (frame === 60 && speaker.ch instanceof Character) {
          const visible = visibleFeatures(speaker.ch, lens, [room.group]);
          if (!visible.every(Boolean)) misses.push(`${label}: visible irises and mouth ${visible.join(", ")}`);
        }
      }
    } finally {
      dispose();
    }
  }
  expect(misses).toEqual([]);
}, 30_000);

it("holds Mrs. Lee's flower stall hint through the first line at all four openings", () => {
  vi.stubGlobal("document", townCanvasDocument());
  vi.spyOn(Math, "random").mockReturnValue(0.43);
  const town = buildTown(), field = buildTownField(town);
  const sit = SITUATION_BY_ID["s91a-lost-wallet"];
  const spot = OUTDOOR_NPCS.find(({ npc }) => npc === sit.npc)!;
  const hint = new THREE.Vector3(...THEME.talkCamera!.hints!.town[sit.npc][0]);
  const crowns = town.group.getObjectByName("maple-crowns") as THREE.InstancedMesh;
  const roadCrowns: THREE.Matrix4[] = [];
  for (let i = 0; i < crowns.count; i++) {
    const matrix = new THREE.Matrix4();
    crowns.getMatrixAt(i, matrix);
    const x = matrix.elements[12], z = matrix.elements[14];
    if (Math.abs(z + 61.8) < 0.01 && Math.abs(x - spot.x) < 30) roadCrowns.push(matrix);
  }
  expect(roadCrowns.length).toBeGreaterThan(0);
  for (const dims of sizes) {
    const screen = screenFor(dims), label = `${screen.width}×${screen.height}`;
    const scene = new THREE.Scene();
    const def = NPCS[spot.npc];
    const ch = createCharacter({ ...def.look, female: true });
    const learner = createCharacter(withBackpack({ skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" }));
    learner.root.position.set(spot.ax!, 0, spot.az!);
    learner.root.rotation.y = Math.PI;
    ch.root.position.set(spot.x, 0, spot.z);
    ch.root.rotation.y = spot.rot;
    ch.busy = "type";
    const learnerAt = new THREE.Vector3();
    ch.watch = learnerAt;
    const speaker = { id: spot.npc, ch, rot: spot.rot, home: ch.root.position.clone(), waved: true };
    scene.add(town.group, learner.root, ch.root);
    const game: Game = Object.assign(Object.create(Game.prototype), {
      player: learner, npcs: [speaker], extras: [], extraChats: [], talkNpc: speaker,
      learnerAt, talkAt: new THREE.Vector3(), session: { sit },
    });
    const step = (talking: boolean) => {
      game["updateNpcs"](1 / 60, talking, null);
      learner.update(1 / 60);
      scene.updateMatrixWorld(true);
    };
    try {
      for (let i = 0; i < 9; i++) step(false);
      step(true);
      const lens = new THREE.PerspectiveCamera(50, screen.width / screen.height, 0.1, 900);
      const shot = new TalkFraming().fit({ field, scene, learner, speaker, people: [ch], lens, screen, hint, max: 30 })!;
      expect(shot.clear, label).toBe(true);
      expect(shot.pos.toArray(), label).toEqual(hint.toArray());
      lens.fov = shot.fov;
      lens.setViewOffset(screen.width, screen.height, screen.shiftX + shot.dx, screen.shiftY + shot.dy, screen.width, screen.height);
      ch.talk(5, () => null);
      for (let frame = 0; frame <= 90; frame++) {
        if (frame) step(true);
        if (![0, 6, 12, 18, 24, 36, 60, 90].includes(frame)) continue;
        const t = Math.min(1, frame / 24);
        lens.position.lerpVectors(shot.pos, shot.near ?? shot.pos, t * t * (3 - 2 * t));
        lens.lookAt(shot.look);
        lens.updateMatrixWorld();
        const head = ch.headJoint, cameraDirection = lens.position.clone().sub(head.getWorldPosition(new THREE.Vector3()));
        const angle = THREE.MathUtils.radToDeg(cameraDirection.angleTo(head.getWorldDirection(new THREE.Vector3())));
        expect(angle, `${label} frame ${frame}`).toBeLessThanOrEqual(45);
        if (frame === 60 && ch instanceof Character) {
          expect(visibleFeatures(ch, lens, [town.group, learner.root]), label).toEqual([true, true, true]);
          expect(lens.getWorldDirection(new THREE.Vector3()).y, label).toBeGreaterThan(-Math.sin(THREE.MathUtils.degToRad(12)));

          const skin = ch["skin"]!;
          const joint = skin.skeleton.bones.indexOf(head as THREE.Bone);
          const { position, skinIndex } = skin.geometry.attributes;
          const point = new THREE.Vector3();
          const headFrame = new THREE.Box3(), crownFrame = new THREE.Box3();
          for (let i = 0; i < position.count; i++) {
            if (skinIndex.getX(i) === joint) headFrame.expandByPoint(skin.getVertexPosition(i, point).applyMatrix4(skin.matrixWorld).project(lens));
          }
          const vertices = crowns.geometry.getAttribute("position");
          for (const matrix of roadCrowns) {
            crownFrame.makeEmpty();
            for (let i = 0; i < vertices.count; i++) {
              crownFrame.expandByPoint(point.fromBufferAttribute(vertices, i).applyMatrix4(matrix).project(lens));
            }
            const xGap = Math.max(crownFrame.min.x - headFrame.max.x, headFrame.min.x - crownFrame.max.x) * screen.width / 2;
            const yGap = Math.max(crownFrame.min.y - headFrame.max.y, headFrame.min.y - crownFrame.max.y) * screen.height / 2;
            const treeX = matrix.elements[12].toFixed(2);
            expect(Math.hypot(Math.max(0, xGap), Math.max(0, yGap)), `${label} crown at x=${treeX}`).toBeGreaterThan(8);
          }
        }
      }
    } finally {
      ch.dispose?.();
      learner.dispose?.();
    }
  }
}, 30_000);

it("fits the same unobstructed Rosa shot with the original backpack and the hero outfit", () => {
  vi.stubGlobal("document", townCanvasDocument());
  vi.spyOn(Math, "random").mockReturnValue(0.43);
  const town = buildTown(), field = buildTownField(town);
  const spot = OUTDOOR_NPCS.find(({ npc }) => npc === "rosa")!;
  const look = LOOKS.find(({ id }) => id === "m3")!.look;
  for (const dims of [[390, 844, 390, 211], [1280, 800, 766, 800]]) {
    const shots = [];
    for (const identity of [{ ...look, backpack: backpackColor(look.top) }, withBackpack(look)]) {
      const learner = new Character(identity), rosa = new Character({ ...NPCS.rosa.look, female: true });
      const scene = new THREE.Scene(), screen = screenFor(dims);
      const lens = new THREE.PerspectiveCamera(50, screen.width / screen.height, 0.1, 900);
      learner.root.position.set(spot.ax!, 0, spot.az!);
      learner.root.rotation.y = Math.PI;
      learner.fidgets = false;
      rosa.root.position.set(spot.x, 0, spot.z);
      rosa.root.rotation.y = spot.rot;
      rosa.seatY = spot.seat!;
      rosa.setAnim("sit");
      rosa.watch = learner.root.position.clone().add(new THREE.Vector3(0, learner.height * 0.8, 0));
      rosa.attentive = true;
      scene.add(town.group, learner.root, rosa.root);
      try {
        for (let frame = 0; frame < 30; frame++) { learner.update(1 / 60); rosa.update(1 / 60); }
        const shot = new TalkFraming().fit({
          field, scene, learner, speaker: { ch: rosa, rot: spot.rot, sit: true },
          people: [rosa], lens, screen, max: 30,
        })!;
        expect(shot.clear, `${dims[0]}×${dims[1]}`).toBe(true);
        shots.push(shot);
      } finally {
        learner.dispose();
        rosa.dispose();
      }
    }
    expect(shots[1], `${dims[0]}×${dims[1]}`).toEqual(shots[0]);
  }
}, 30_000);

it("keeps the museum ticket counter and partition solid with open paths to Ben and the seats", () => {
  const { room, dispose } = roomFixture("x09-box-office", 0);
  try {
    const { colliders, w, d, spawn } = room;
    // The museum has its own colliders and navigation grid, separate from the baked exterior field.
    const nav = new NavGrid(-w / 2 - 1, -d / 2 - 1, w / 2 + 1, d / 2 + 3, 0.5, colliders, 0.35);
    const desk = room.npcs.filter(spot => spot.npc === "ben");
    expect(desk).toEqual([{ npc: "ben", x: -7, z: 2.5, rot: 0, ax: -7, az: 4.6 }]);
    expect(colliders.blocked(-7, 3.5, 0.35)).toBe(true);
    expect(colliders.blocked(-8.5, 2.7, 0.05)).toBe(true);
    expect(colliders.blocked(6, -3, 0.35)).toBe(true);
    expect(colliders.blocked(CINEMA_SEAT.x, CINEMA_SEAT.z, 0.1)).toBe(true);
    const approach = [-7, 4.6] as const;
    const aisle = [CINEMA_SEAT.approachX, CINEMA_SEAT.z] as const;
    expect(colliders.blocked(...approach, 0.35)).toBe(false);
    expect(colliders.blocked(...aisle, 0.35)).toBe(false);
    expect(nav.path(spawn.x, spawn.z, ...approach)?.at(-1)).toEqual(approach);
    expect(nav.path(...approach, ...aisle)?.at(-1)).toEqual(aisle);
  } finally {
    dispose();
  }
});

it.each([[390, 844], [1280, 800]])("keeps the full ticket sign readable at Ben's talk spot at %i × %i", (width, height) => {
  const { room, learner, dispose } = roomFixture("x09-box-office", 0);
  try {
    const rig = new CameraRig(width / height);
    rig.mode = "interior";
    rig.interiorBounds = { w: room.w, d: room.d };
    rig.target.copy(learner.root.position);
    rig.snap();
    rig.applyPose();
    rig.cam.fov = rig.fovFor(width, height, false);
    rig.cam.updateProjectionMatrix();
    rig.cam.updateMatrixWorld();
    const sign = room.group.getObjectByName("museum-ticket-sign") as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    expect(sign.position.x).toBeCloseTo(-8.15);
    expect(sign.position.y).toBeCloseTo(0.55);
    expect(sign.position.z).toBeCloseTo(4.055);
    expect(sign.geometry.parameters.width).toBeCloseTo(1.55);
    expect(sign.geometry.parameters.height).toBeCloseTo(0.84);
    expect(sign.material.map?.name).toBe("Tickets · Audio Guides");
    const { width: plaqueWidth, height: plaqueHeight } = sign.geometry.parameters;
    const positions = sign.geometry.getAttribute("position");
    const corners = Array.from({ length: positions.count }, (_, i) =>
      new THREE.Vector3().fromBufferAttribute(positions, i).applyMatrix4(sign.matrixWorld));
    const projected = corners.map(point => point.clone().project(rig.cam));
    expect(projected.every(({ x, y, z }) => Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(z) < 1)).toBe(true);
    const xs = projected.map(({ x }) => x);
    expect((Math.max(...xs) - Math.min(...xs)) * width / 2).toBeGreaterThan(68);
    expect(Math.max(...corners.map(point => point.x))).toBeLessThan(learner.root.position.x - 0.35);
    // Sample the painted face inside the texture's transparent rounded corners.
    for (const x of [-0.45, -0.25, 0, 0.25, 0.45]) {
      for (const y of [-0.4, 0, 0.4]) {
        const point = new THREE.Vector3(x * plaqueWidth, y * plaqueHeight, 0).applyMatrix4(sign.matrixWorld);
        const delta = point.sub(rig.cam.position);
        const ray = new THREE.Raycaster(rig.cam.position, delta.clone().normalize(), 0, delta.length() - 0.001);
        expect(ray.intersectObjects([room.group, learner.root], true)).toHaveLength(0);
      }
    }
  } finally {
    dispose();
  }
});

function townDrawFixture() {
  return {
    town: { noticeboard: { mesh: new THREE.Group(), bounds: new THREE.Box3() } },
    quests: {},
    player: { root: new THREE.Group() },
  };
}

it("omits the plaque only while drawing Ben's desktop talk shot", () => {
  const { room, dispose } = roomFixture("x09-box-office", 0);
  try {
    const plaque = room.group.getObjectByName("museum-ticket-sign")!;
    const seen: boolean[] = [];
    const rig = new CameraRig(1280 / 800);
    const game: Game = Object.assign(Object.create(Game.prototype), {
      ...townDrawFixture(),
      zone: { id: room.id, interior: room, group: room.group },
      rig, screenW: 1280, screenH: 800,
      talkSpeaker: { id: "ben" },
      renderer: { render: () => seen.push(plaque.visible) },
      presentWorld: vi.fn(),
    });
    rig.mode = "talk";
    game["drawTown"]();
    rig.mode = "interior";
    game["drawTown"]();
    rig.mode = "talk";
    Object.assign(game, { screenW: 390, screenH: 844 });
    game["drawTown"]();
    Object.assign(game, { screenW: 1280, screenH: 800, talkSpeaker: { id: "harold" } });
    game["drawTown"]();
    expect(seen).toEqual([false, true, true, true]);
    expect(plaque.visible).toBe(true);
  } finally {
    dispose();
  }
});

it("dims the shared surf lettering only while drawing Maren's 3D talk shot", () => {
  const surfLettering = new THREE.MeshLambertMaterial();
  const rig = new CameraRig(1280 / 800);
  const observed: number[] = [];
  const game: Game = Object.assign(Object.create(Game.prototype), {
    ...townDrawFixture(),
    zone: { id: "town" }, firstExteriorAt: 0, rig, surfLettering,
    modes: { get: (id: string) => id === "surf" ? { content: { npc: "maren" } } : undefined },
    talkSpeaker: { id: "maren" },
    renderer: { render: () => observed.push(surfLettering.color.r) },
    presentWorld: vi.fn(),
  });
  try {
    rig.mode = "talk";
    game["drawTown"]();
    expect(surfLettering.color.toArray()).toEqual([1, 1, 1]);
    Object.assign(game, { covered: true });
    game["drawTown"]();
    Object.assign(game, { covered: false, talkSpeaker: { id: "mrs_lee" } });
    game["drawTown"]();
    Object.assign(game, { talkSpeaker: null });
    rig.mode = "follow";
    game["drawTown"]();
    expect(observed).toEqual([0.6, 1, 1, 1]);
  } finally {
    surfLettering.dispose();
  }
});
