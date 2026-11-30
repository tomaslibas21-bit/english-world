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

function shoulderProbe(actor: Actor, side: "L" | "R") {
  const mesh = skinOf(actor);
  actor.root.updateMatrixWorld(true);
  const body = actor.joint("body"), arm = actor.joint(side === "L" ? "armL" : "armR");
  const bodyIndex = mesh.skeleton.bones.indexOf(body as Bone), armIndex = mesh.skeleton.bones.indexOf(arm as Bone);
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
  const margin = Math.min(...rooted.map(({ x, y, z }) => {
    ray.origin.set(0, y, z);
    const distances = triangles.flatMap(([a, b, c]) => {
      const surface = ray.intersectTriangle(a, b, c, false, hit);
      return surface ? [sign * surface.x] : [];
    });
    return Math.max(...distances) - sign * x;
  }));
  expect(margin, `shoulder ${side} starts inside the baked torso`).toBeGreaterThan(0.001);

  // A connected row of actual mesh faces links the fixed rim to the two blended rows and then to the arm.
  const ring = new Set(root), middle = new Set(blend), attached = new Set<number>();
  const { index } = mesh.geometry;
  for (let i = 0; i < index!.count; i += 3) {
    const face = [index!.getX(i), index!.getX(i + 1), index!.getX(i + 2)];
    if (face.some(v => middle.has(v))) for (const v of face) {
      if (ring.has(v) || (skinIndex.getX(v) === armIndex && skinWeight.getX(v) === 1)) attached.add(v);
    }
  }
  expect(root.every(i => attached.has(i))).toBe(true);
  expect(attached.size).toBeGreaterThan(root.length);

  const mid = blend[root.length], before = mesh.getVertexPosition(mid, new Vector3()).applyMatrix4(inBody);
  const pos = new Vector3();
  return () => {
    const matrix = toBody();
    let drift = 0;
    for (const [i, vertex] of root.entries()) {
      drift = Math.max(drift, mesh.getVertexPosition(vertex, pos).applyMatrix4(matrix).distanceTo(rooted[i]));
    }
    expect(drift).toBeLessThan(0.0001);
    return mesh.getVertexPosition(mid, pos).applyMatrix4(matrix).distanceTo(before);
  };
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
