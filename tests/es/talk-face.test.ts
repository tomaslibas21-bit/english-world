import * as THREE from "three";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { NPCS } from "../../src/content/npcs";
import { loadSituation } from "../../src/content/situations/catalog";
import { classifyTalk } from "../../src/content/talkNatural";
import { compose } from "../../src/convo/compose";
import { bindConversationPose } from "../../src/game/talkNatural/pose";
import { Character } from "../../src/game/characters/Character";
import { withBackpack } from "../../src/game/characters";
import { OcclusionField } from "../../src/game/occlusion";
import { TalkFraming, type Framing } from "../../src/game/talkFraming";
import type { TalkLayout } from "../../src/game/talkLayout";
import { getInterior } from "../../src/game/world/interiors";
import { OUTDOOR_NPCS } from "../../src/game/world/layout";
import { buildTown } from "../../src/game/world/town";
import { floorY } from "../../src/game/water";

afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// Inspect the posed triangles independently of the fitter's head landmarks.
function readFace(actor: Character, lens: THREE.PerspectiveCamera, sceneMeshes: { mesh: THREE.Mesh; bounds: THREE.Box3 }[], screen: TalkLayout) {
  const skin = actor["skin"]!;
  const { index } = skin.geometry;
  const joint = skin.geometry.attributes.skinIndex;
  const bones = skin.skeleton.bones;
  const iris = bones.indexOf(actor["iris"] as THREE.Bone);
  const mouth = [actor["smile"], actor["mouth"]].filter((bone) => bone.scale.x > 0.01)
    .map((bone) => bones.indexOf(bone as THREE.Bone));
  const headLocal = actor.headJoint.matrixWorld.clone().invert();
  const samples: THREE.Vector3[][] = [[], [], []];
  const point = new THREE.Vector3(), vertex = new THREE.Vector3();
  for (let i = 0; i < index!.count; i += 3) {
    const a = index!.getX(i), id = joint.getX(a);
    if (id !== iris && !mouth.includes(id)) continue;
    point.copy(skin.getVertexPosition(a, vertex));
    for (let k = 1; k < 3; k++) point.add(skin.getVertexPosition(index!.getX(i + k), vertex));
    point.multiplyScalar(1 / 3).applyMatrix4(skin.matrixWorld);
    const feature = id === iris ? Number(vertex.copy(point).applyMatrix4(headLocal).x > 0) : 2;
    samples[feature].push(point.clone());
  }
  const ray = new THREE.Raycaster();
  ray.camera = lens;
  return samples.map((points, feature) => {
    points.sort((a, b) => a.distanceToSquared(lens.position) - b.distanceToSquared(lens.position));
    let exposed = 0;
    for (const p of points.slice(0, 24)) {
      const pixel = p.clone().project(lens);
      const x = (pixel.x + 1) * screen.width / 2, y = (1 - pixel.y) * screen.height / 2;
      const { picture } = screen;
      if (x < picture.x0 || x > picture.x1 || y < picture.y0 || y > picture.y1
        || screen.obstacles.some((box) => x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1)) continue;
      const delta = p.clone().sub(lens.position), distance = delta.length();
      ray.set(lens.position, delta.normalize());
      ray.far = distance + 0.001;
      const first = ray.intersectObject(skin, false)[0]?.face;
      if (!first || !(feature === 2 ? mouth.includes(joint.getX(first.a)) : joint.getX(first.a) === iris)) continue;
      ray.far = distance - 0.006;
      if (sceneMeshes.some(({ mesh, bounds }) => {
        const hit = ray.ray.intersectBox(bounds, vertex);
        return (bounds.containsPoint(lens.position) || (hit && hit.distanceToSquared(lens.position) < ray.far ** 2))
          && ray.intersectObject(mesh, false).some(({ face }) => {
            const material = Array.isArray(mesh.material) ? mesh.material[face?.materialIndex ?? -1] : mesh.material;
            return material?.visible && material.colorWrite && material.opacity > 0;
          });
      })) continue;
      if (++exposed >= 3) return true;
    }
    return false;
  });
}

function presentShot(lens: THREE.PerspectiveCamera, shot: Framing, screen: TalkLayout) {
  const { width, height } = screen;
  lens.position.copy(shot.near ?? shot.pos);
  lens.lookAt(shot.look);
  lens.fov = shot.fov;
  lens.near = shot.nearPlane;
  lens.setViewOffset(width, height, screen.shiftX + shot.dx, screen.shiftY + shot.dy, width, height);
  lens.updateMatrixWorld();
}

const spot = OUTDOOR_NPCS.find((npc) => npc.npc === "mrs_lee")!;
const scene = new THREE.Scene();
const meshes: { mesh: THREE.Mesh; bounds: THREE.Box3 }[] = [];
let field: OcclusionField;
beforeAll(() => {
  const context = new Proxy({
    measureText: (s: string) => ({ width: s.length * 10 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    getImageData: () => ({ data: new Uint8ClampedArray(4 * 128 ** 2) }),
  }, { get: (target, key) => Reflect.get(target, key) ?? (() => {}) });
  class Canvas {
    width = 0;
    height = 0;
    getContext() { return context; }
  }
  vi.stubGlobal("HTMLCanvasElement", Canvas);
  vi.stubGlobal("document", { createElement: () => new Canvas() });
  vi.spyOn(Math, "random").mockReturnValue(0.47);
  const town = buildTown({ movableParking: true });
  scene.add(town.group);
  expect(scene.getObjectByName("tianguis-lonas")).toBeDefined();
  field = OcclusionField.fromObject(town.group, { minX: 8, maxX: 20, minZ: -50, maxZ: -36 },
    { skip: (node) => !!node.userData.thin || !!node.userData.boat || !!node.userData.gull || node.userData.v !== undefined || node === town.parkedCars.group });
  field.fillFootprints(town.colliders.boxes, town.colliders.circles);
  town.group.traverseVisible((part) => {
    if ((part as THREE.Mesh).isMesh) meshes.push({ mesh: part as THREE.Mesh, bounds: new THREE.Box3().setFromObject(part) });
  });
});

it.each([0, 0.7, -0.7])("keeps both eyes and the speaking mouth clear at the tianguis, offset %s m", (side) => {
  const def = NPCS[spot.npc];
  const ch = new Character({ ...def.look, female: true });
  const speaker = { ch, rot: spot.rot };
  ch.root.position.set(spot.x, 0, spot.z);
  ch.steady = true;
  ch.fidgets = false;
  const learner = new Character(withBackpack({ skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" }));
  learner.fidgets = false;
  scene.add(ch.root, learner.root);
  const framing = new TalkFraming();
  const x = spot.ax! + side, z = spot.az!;
  learner.root.position.set(x, floorY(x, z), z);
  const facing = Math.atan2(x - spot.x, z - spot.z);
  learner.root.rotation.y = facing + Math.PI;
  ch.watch = learner.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
  try {
    for (const [width, height, right, bottom] of [[390, 844, 390, 211], [390, 664, 390, 132.8], [844, 390, 211, 390], [1280, 800, 766, 800]]) {
      const screen = { width, height, viewportHeight: height, shiftX: (width - right) / 2, shiftY: height / 2 - bottom * 0.46,
        picture: { x0: 10, x1: right - 10, y0: 10, y1: bottom - 10 },
        obstacles: [{ x0: right - 88, x1: right - 4, y0: bottom - 64, y1: bottom - 2 }] };
      // Exercise a preview tip crossing the head's left edge while leaving its centre open.
      if (height === 664) screen.obstacles.push({ x0: 12, x1: 174, y0: 68, y1: 124 });
      const lens = new THREE.PerspectiveCamera(50, width / height, 0.1, 900);
      const label = `${width}x${height} at ${x},${z}`;
      ch.root.rotation.y = spot.rot;
      ch.talk(5, () => 0.7, () => 0);
      ch.update(1 / 60);
      learner.update(1 / 60);
      const shot = framing.fit({ scene, speaker, learner, people: [ch], screen, lens, field, max: 30,
        report: (stats) => expect(stats.tested, label).toBeLessThanOrEqual(8) });
      expect(shot?.clear, label).toBe(true);
      if (!shot) continue;
      presentShot(lens, shot, screen);
      for (let step = 1; step <= 90; step++) {
        ch.root.rotation.y += (facing - ch.root.rotation.y) * 7 / 60;
        ch.update(1 / 60);
        if (step !== 12 && step !== 90) continue;
        scene.updateMatrixWorld(true);
        const eyeLine = lens.position.clone().sub(ch.headJoint.getWorldPosition(new THREE.Vector3()));
        const angle = eyeLine.angleTo(ch.headJoint.getWorldDirection(new THREE.Vector3()));
        expect(THREE.MathUtils.radToDeg(angle), label).toBeLessThanOrEqual(55);
        const body = { mesh: learner["skin"]!, bounds: new THREE.Box3().setFromObject(learner.root) };
        expect(readFace(ch, lens, [...meshes, body], screen), label).toEqual([true, true, true]);
      }
    }
  } finally {
    ch.root.removeFromParent();
    learner.root.removeFromParent();
    ch.dispose();
    learner.dispose();
  }
});

it.each([
  { place: "sunny-cup", id: "mia", opening: undefined },
  { place: "bank", id: "aaron", opening: undefined },
  { place: "sunny-cup", id: "mia", opening: "greet_howareyou" },
  { place: "sunny-cup", id: "mia", opening: "greet_order" },
])("keeps the face clear and the phone camera at eye level in $place ($opening)", async ({ place, id, opening }) => {
  const room = getInterior(place)!;
  const spot = room.npcs.find((npc) => npc.npc === id)!;
  const def = NPCS[id];
  const ch = new Character({ ...def.look, female: def.look.female ?? def.gender === "f" });
  const learner = new Character(withBackpack({ skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" }));
  const scene = new THREE.Scene();
  scene.add(room.group, ch.root, learner.root);
  ch.root.position.set(spot.x, 0, spot.z);
  ch.root.rotation.y = spot.rot;
  learner.root.position.set(spot.ax!, 0, spot.az!);
  learner.root.rotation.y = spot.rot + Math.PI;
  ch.watch = learner.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
  ch.steady = true;
  ch.fidgets = learner.fidgets = false;
  learner.update(1 / 60);
  scene.updateMatrixWorld(true);
  const roomMeshes: typeof meshes = [];
  for (const root of [room.group, learner.root]) root.traverseVisible((part) => {
    if ((part as THREE.Mesh).isMesh) roomMeshes.push({ mesh: part as THREE.Mesh, bounds: new THREE.Box3().setFromObject(part) });
  });
  const framing = new TalkFraming();
  try {
    const sizes = opening ? [[390, 664, 390, 132.796875]]
      : [[390, 844, 390, 211], [390, 664, 390, 132.8], [844, 390, 211, 390], [1280, 800, 766, 800]];
    for (const [width, height, right, bottom] of sizes) {
      const desktop = width === 1280;
      const screen = {
        width, height, viewportHeight: height, shiftX: (width - right) / 2, shiftY: height / 2 - bottom * 0.46,
        picture: { x0: 10, x1: right - 10, y0: 10, y1: bottom - 10 },
        obstacles: [{ x0: right - 79, x1: right - 4, y0: bottom - 64, y1: bottom - 2 }],
      };
      const lens = new THREE.PerspectiveCamera(50, width / height, 0.1, 900);
      const label = `${width}x${height}`;
      if (opening) {
        // Use the short EN audit's panel edge and each greeting's opening pose.
        const cafe = (await loadSituation("s72-cafe"))!;
        const line = compose(cafe.lines[opening][0], {}, { look: () => undefined });
        const cue = classifyTalk(line.say, place, true);
        const pose = bindConversationPose(ch, { counterY: 1.08 })!;
        pose.watch = ch.watch;
        pose.speak(opening, null, { kind: cue.family === "greeting" ? "headGreeting" : "question" });
        for (let frame = 0; frame < 20; frame++) ch.update(1 / 60);
      } else ch.talk(5, () => 0.7, () => 0);
      ch.update(1 / 60);
      const fit = () => framing.fit({ scene, speaker: { id, ch, rot: spot.rot }, learner, people: [ch], room, screen, lens, max: 30,
        report: ({ tested }) => expect(tested, label).toBeLessThanOrEqual(8) });
      const shot = fit();
      expect(shot?.clear, label).toBe(true);
      if (!shot) continue;
      presentShot(lens, shot, screen);
      if (place === "sunny-cup" && width === 844) {
        const sizeBefore = 13.905;
        expect(shot).toMatchObject({ size: expect.closeTo(sizeBefore * 1.15, 2) });
        const eyeY = ch["iris"].getWorldPosition(new THREE.Vector3()).project(lens).y;
        expect(eyeY).toBeCloseTo(0.06725, 2);
      }
      if (!desktop) {
        expect(shot, label).toMatchObject({ kind: "counter-phone" });
        const direction = lens.getWorldDirection(new THREE.Vector3());
        const pitch = THREE.MathUtils.radToDeg(Math.asin(-direction.y));
        expect(pitch, label).toBeGreaterThanOrEqual(0);
        expect(pitch, label).toBeLessThanOrEqual(8);
      }
      if (opening === "greet_howareyou") {
        const obstruction = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.025), new THREE.MeshBasicMaterial());
        obstruction.position.copy(shot.pos).lerp(shot.look, -0.08);
        scene.add(obstruction);
        try {
          const fallback = fit();
          expect(fallback).toMatchObject({ kind: "counter-phone-fallback", clear: true });
          const delta = fallback!.pos.clone().sub(fallback!.look);
          expect(Math.hypot(delta.x, delta.z)).toBeCloseTo(0.98);
          expect(delta.y).toBeCloseTo(0.31);
        } finally {
          scene.remove(obstruction);
          obstruction.geometry.dispose();
          obstruction.material.dispose();
        }
      }
      for (let step = 1; step <= 90; step++) {
        ch.update(1 / 60);
        if (step !== 12 && step !== 90) continue;
        scene.updateMatrixWorld(true);
        if (!desktop) {
          const eyeLine = lens.position.clone().sub(ch.headJoint.getWorldPosition(new THREE.Vector3()));
          const angle = eyeLine.angleTo(ch.headJoint.getWorldDirection(new THREE.Vector3()));
          expect(THREE.MathUtils.radToDeg(angle), label).toBeLessThan(45);
        }
        const visible = readFace(ch, lens, roomMeshes, screen);
        expect(opening ? visible.slice(0, 2) : visible, label).toEqual(opening ? [true, true] : [true, true, true]);
      }
    }
  } finally {
    scene.remove(room.group);
    ch.dispose();
    learner.dispose();
  }
});
