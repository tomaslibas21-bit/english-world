import { describe, expect, it, vi } from "vitest";
import { Bone, Matrix4, Ray, SkinnedMesh, Vector3 } from "three";
import { NPCS, type Look } from "../src/content/npcs";
import { Character } from "../src/game/characters/Character";
import type { StyledCharacter } from "../src/game/characters/StyledCharacter";
import { withBackpack } from "../src/game/characters";

const base = { skin: "#bd835e", top: "#447a79", bottom: "#474e58", hair: { style: "short", color: "#1b1916" } } as const;
const outfits: [string, Partial<Look>][] = [
  ["long sleeves", {}],
  ["short sleeves", { sleeves: "short" }],
  ["rolled sleeves", { sleeves: "rolled" }],
  ["tank top", { sleeves: "none" }],
  ["swimsuit", { swim: "suit" }],
  ["rash guard", { swim: "trunks", rash: true, sleeves: "short" }],
  ["cover-up", { swim: "suit", acc: ["coverup"] }],
  ["cardigan", { acc: ["cardigan"] }],
  ["apron", { acc: ["apron"], sleeves: "short" }],
  ["player jacket", withBackpack(base)],
];
const builds = [
  { height: 0.50, build: 1.2 },
  { height: 0.80, build: 0.76 },
  { height: 1.00, build: 1.00 },
  { height: 1.18, build: 1.32 },
];

type Actor = Character | StyledCharacter;
const fps = 1 / 15;

function skinOf(actor: Actor) {
  const meshes = actor.root.children.filter((o): o is SkinnedMesh => (o as SkinnedMesh).isSkinnedMesh && o.visible);
  expect(meshes).toHaveLength(1);
  expect(meshes[0].geometry.groups).toHaveLength(0);
  expect(meshes[0].material).not.toBeInstanceOf(Array);
  return meshes[0];
}

/** Take the fixed torso surface straight from the final, indexed skin. */
function torsoTriangles(mesh: SkinnedMesh, bodyIndex: number, inBody: Matrix4) {
  const { skinIndex, skinWeight } = mesh.geometry.attributes;
  const { index } = mesh.geometry;
  const rigid = (i: number) => skinIndex.getX(i) === bodyIndex && skinWeight.getX(i) === 1;
  const vertices = new Map<number, Vector3>();
  const vertex = (i: number) => {
    if (!vertices.has(i)) vertices.set(i, mesh.getVertexPosition(i, new Vector3()).applyMatrix4(inBody));
    return vertices.get(i)!;
  };
  const triangles: [Vector3, Vector3, Vector3][] = [];
  for (let i = 0; i < index!.count; i += 3) {
    const a = index!.getX(i), b = index!.getX(i + 1), c = index!.getX(i + 2);
    if (rigid(a) && rigid(b) && rigid(c)) triangles.push([vertex(a), vertex(b), vertex(c)]);
  }
  return triangles;
}

export function shoulderProbe(actor: Actor, side: "L" | "R", checkCap = false) {
  const mesh = skinOf(actor);
  actor.root.updateMatrixWorld(true);
  const body = actor.joint("body"), arm = actor.joint(side === "L" ? "armL" : "armR");
  const bones = mesh.skeleton.bones;
  const sleeve = bones.find(bone => bone.name === `sleeve-${side}`);
  const bodyIndex = bones.indexOf(body as Bone), armIndex = bones.indexOf(sleeve ?? (arm as Bone));
  const toBody = () => new Matrix4().copy(body.matrixWorld).invert().multiply(mesh.matrixWorld);
  const inBody = toBody();
  const triangles = torsoTriangles(mesh, bodyIndex, inBody);
  const { skinIndex, skinWeight } = mesh.geometry.attributes;
  const root: number[] = [], blend: number[] = [];
  for (let i = 0; i < skinIndex.count; i++) {
    if (skinIndex.getX(i) !== armIndex || skinIndex.getY(i) !== bodyIndex) continue;
    const weight = skinWeight.getY(i);
    if (weight === 1) root.push(i);
    else if (weight > 0) blend.push(i);
  }
  expect(root.length).toBeGreaterThanOrEqual(4);
  expect(blend).toHaveLength(root.length * 2);
  const rooted = root.map(i => mesh.getVertexPosition(i, new Vector3()).applyMatrix4(inBody));
  const sign = side === "L" ? -1 : 1;
  const ray = new Ray(new Vector3(), new Vector3(sign, 0, 0)), hit = new Vector3();
  const inside = ({ x, y, z }: Vector3) => {
    ray.origin.set(0, y, z);
    let outside = -Infinity;
    for (const [a, b, c] of triangles) {
      const surface = ray.intersectTriangle(a, b, c, false, hit);
      if (surface) outside = Math.max(outside, sign * surface.x);
    }
    return outside - sign * x;
  };
  const margin = Math.min(...rooted.map(inside));
  expect(margin, `shoulder ${side} starts inside the baked torso`).toBeGreaterThan(0.001);

  // A connected row of actual mesh faces links the fixed rim to the two blended rows and then to the arm.
  const ring = new Set(root), middle = new Set(blend), attached = new Set<number>();
  const cap: number[][] = [];
  const { index } = mesh.geometry;
  for (let i = 0; i < index!.count; i += 3) {
    const face = [index!.getX(i), index!.getX(i + 1), index!.getX(i + 2)];
    if (!face.some(v => middle.has(v))) continue;
    if (checkCap) cap.push(face);
    for (const v of face) {
      if (ring.has(v) || (skinIndex.getX(v) === armIndex && skinWeight.getX(v) === 1)) attached.add(v);
    }
  }
  expect(root.every(i => attached.has(i))).toBe(true);
  expect(attached.size).toBeGreaterThan(root.length);

  const mid = blend[root.length], before = mesh.getVertexPosition(mid, new Vector3()).applyMatrix4(inBody);
  const pos = new Vector3();
  const assertCap = checkCap ? capProbe(cap, inside, side) : undefined;
  return (phase = "") => {
    const matrix = toBody();
    let drift = 0;
    for (const [i, vertex] of root.entries()) {
      drift = Math.max(drift, mesh.getVertexPosition(vertex, pos).applyMatrix4(matrix).distanceTo(rooted[i]));
    }
    expect(drift).toBeLessThan(0.0001);
    assertCap?.(mesh, matrix, phase);
    return mesh.getVertexPosition(mid, pos).applyMatrix4(matrix).distanceTo(before);
  };
}

function capProbe(faces: number[][], inside: (p: Vector3) => number, side: "L" | "R") {
  const points = new Map(faces.flat().map(i => [i, new Vector3()]));
  const normals = faces.map(() => new Vector3());
  const visible = faces.map(() => false);
  const edges = new Map<string, number>();
  const adjacent: { a: number; b: number; u: number; v: number }[] = [];
  for (const [b, face] of faces.entries()) {
    for (let i = 0; i < 3; i++) {
      const u = face[i], v = face[(i + 1) % 3];
      const key = u < v ? `${u}:${v}` : `${v}:${u}`;
      const a = edges.get(key);
      if (a === undefined) edges.set(key, b);
      else adjacent.push({ a, b, u, v });
    }
  }
  const sample = new Vector3(), edge = new Vector3();
  const exposed = (p: Vector3) => inside(p) < -0.003;
  return (mesh: SkinnedMesh, inBody: Matrix4, phase: string) => {
    for (const [i, point] of points) mesh.getVertexPosition(i, point).applyMatrix4(inBody);
    let area = Infinity, fold = 1, exposedFaces = 0, exposedEdges = 0;
    for (const [i, face] of faces.entries()) {
      const [a, b, c] = face.map(v => points.get(v)!);
      visible[i] = exposed(sample.copy(a).add(b).add(c).multiplyScalar(1 / 3));
      if (!visible[i]) continue;
      exposedFaces++;
      // The cross product and squared edge length give a triangle shape ratio independent of scale.
      const longest = Math.max(a.distanceToSquared(b), b.distanceToSquared(c), c.distanceToSquared(a));
      const normal = normals[i].subVectors(b, a).cross(edge.subVectors(c, a));
      area = Math.min(area, normal.length() / longest);
      normal.normalize();
    }
    for (const { a, b, u, v } of adjacent) {
      if (visible[a] && visible[b] && exposed(sample.lerpVectors(points.get(u)!, points.get(v)!, 0.5))) {
        exposedEdges++;
        fold = Math.min(fold, normals[a].dot(normals[b]));
      }
    }
    const pose = `shoulder ${side}, ${phase}`;
    expect(exposedFaces, pose).toBeGreaterThanOrEqual(8);
    expect(exposedEdges, pose).toBeGreaterThanOrEqual(4);
    expect(area, `${pose}: triangle shape`).toBeGreaterThan(0.06);
    expect(fold, `${pose}: adjacent faces fold back on each other`).toBeGreaterThan(-0.75);
  };
}

function exposedCaps(look: Look, pose: (actor: Character) => void, frames: number) {
  const actor = new Character(look);
  actor.fidgets = false;
  try {
    pose(actor);
    const probes = [shoulderProbe(actor, "L", true), shoulderProbe(actor, "R", true)];
    for (let i = 0; i < frames; i++) {
      actor.root.updateMatrixWorld(true);
      probes.forEach(probe => probe(`frame ${i}`));
      if (i + 1 < frames) pose(actor);
    }
  } finally { actor.dispose(); }
}

function verifyPoses(actor: Actor) {
  for (const anim of ["idle", "walk", "run", "talk", "wave", "sit"] as const) {
    actor.setAnim(anim);
    if (anim === "talk") {
      actor.talk(4);
      if (actor instanceof Character) actor.holdGesture("both");
    }
    const probes = [shoulderProbe(actor, "L"), shoulderProbe(actor, "R")];
    let motion = 0;
    for (let i = 0; i < 10; i++) {
      actor.update(fps);
      actor.root.updateMatrixWorld(true);
      for (const probe of probes) motion = Math.max(motion, probe());
    }
    if (anim === "walk" || anim === "wave") expect(motion).toBeGreaterThan(0.002);
  }

  if (!(actor instanceof Character)) return;
  for (const busy of ["wheel", "paper", "tiller"] as const) {
    actor.busy = busy;
    actor.steer = 0.8;
    actor.update(fps);
    shoulderProbe(actor, "L");
    shoulderProbe(actor, "R");
  }
  actor.setAnim("idle");
  actor.busy = null;
  const probes = [shoulderProbe(actor, "L"), shoulderProbe(actor, "R")];
  actor.swim = 1;
  actor.moveSpeed = 2;
  for (let i = 0; i < 20; i++) {
    actor.update(fps);
    actor.root.updateMatrixWorld(true);
    for (const probe of probes) probe();
  }
  actor.swim = 0;
  for (const poolPose of [
    { paddle: -1, reach: 0, surprise: 0, laugh: 0 },
    { paddle: 1, reach: 1, surprise: 0, laugh: 0 },
    { paddle: 0, reach: 0, surprise: 1, laugh: 0 },
    { paddle: 0, reach: 0, surprise: 0, laugh: 1 },
  ]) {
    actor.poolPose = poolPose;
    actor.update(fps);
    actor.root.updateMatrixWorld(true);
    for (const probe of probes) probe();
  }
}

describe("shoulders in the baked mesh", () => {
  it.each([false, true])("keeps the seated newspaper reader's sleeve cap open (female %s)", (female) => {
    exposedCaps({ ...base, female, carry: "paper" }, (actor) => {
      actor.setAnim("sit");
      actor.busy = "paper";
      actor.update(fps);
    }, 12);
  });

  it.each([0, 2])("keeps the rash guard open throughout a stroke at move speed %s", (speed) => {
    exposedCaps({ ...base, swim: "trunks", rash: true, sleeves: "short" }, (actor) => {
      actor.swim = actor.dive = 1;
      actor.moveSpeed = speed;
      actor.update(1 / 60);
    }, 150);
  });

  it.each(outfits)("%s attach across body proportions and poses", (_name, outfit) => {
    for (const build of builds) for (const female of [false, true]) {
      const actor = new Character({ ...base, ...outfit, ...build, female });
      actor.fidgets = false;
      try { verifyPoses(actor); } finally { actor.dispose(); }
    }
  });

  it("keeps the near and far shoulder attachment on every townsperson", () => {
    for (const def of Object.values(NPCS)) {
      const look = { ...def.look, female: def.gender === "f" };
      const near = new Character(look), far = Character.far(look);
      try {
        expect(near.attachFar(far)).toBe(true);
        near.setAnim("wave");
        for (const lod of [false, true]) {
          near.setFar(lod);
          const probes = [shoulderProbe(near, "L"), shoulderProbe(near, "R")];
          near.update(0.17);
          near.root.updateMatrixWorld(true);
          for (const probe of probes) probe();
        }
      } finally { near.dispose(); }
    }
  });

  it.each(["toon", "storybook", "realistic"])("uses the same attachment in the %s renderer", async (style) => {
    vi.resetModules();
    vi.stubGlobal("location", { search: `?style=${style}` });
    try {
      const { STYLE } = await import("../src/game/style");
      expect(STYLE).toBe(style);
      const { StyledCharacter } = await import("../src/game/characters/StyledCharacter");
      for (const [, outfit] of outfits) {
        const actor = new StyledCharacter({ ...base, ...outfit });
        verifyPoses(actor);
        actor.root.remove(skinOf(actor));
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
