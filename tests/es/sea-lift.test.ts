import "../sea-lift.test";
import { InstancedMesh, Matrix4, PerspectiveCamera, Vector3 } from "three";
import { expect, it } from "vitest";
import { OpenSky } from "../../src/game/kit/openSky";
import { SeaBirds, seaBirdSpecies } from "../../src/game/sea/birds";
import { SEA_STACKS, SEA_VIEW, seaHorizon } from "../../src/game/sea/look";
import { BAY } from "../../src/game/water";
import { SEA_Z } from "../../src/game/world/layout";

it.each([["lite", 4, 2], ["rich", 8, 4]] as const)("batches %s pelicans and frigatebirds with two rock perches", (tier, pelicans, frigatebirds) => {
  const birds = new SeaBirds(tier), camera = new PerspectiveCamera(), boat = new Vector3();
  const matrix = new Matrix4(), position = new Vector3();
  const read = (i: number) => {
    birds.mesh.getMatrixAt(i, matrix);
    return position.setFromMatrixPosition(matrix);
  };
  birds.begin(0, 0);
  expect(birds.mesh).toBeInstanceOf(InstancedMesh);
  expect(birds.mesh.geometry.groups).toHaveLength(0);
  const species = Array.from({ length: birds.count }, (_, i) => seaBirdSpecies(i));
  expect(species.filter((bird) => bird === "pelican")).toHaveLength(pelicans);
  expect(species.filter((bird) => bird === "frigatebird")).toHaveLength(frigatebirds);
  let min = Infinity, max = -Infinity;
  for (let age = 0; age < 40; age += 0.25) {
    birds.present(camera, boat, age, 1, false);
    for (let i = 0; i < 2; i++) {
      const [out, side] = SEA_STACKS[i];
      expect(species[i]).toBe("pelican");
      expect(read(i).x).toBeCloseTo(side);
      expect(position.z).toBeCloseTo(-out);
    }
    for (let i = 2; i < birds.count; i++) {
      const y = read(i).y;
      if (species[i] === "frigatebird") expect(y).toBeGreaterThan(16);
      else { min = Math.min(min, y); max = Math.max(max, y); }
    }
  }
  expect(min).toBeCloseTo(2.6);
  expect(max).toBeCloseTo(13.6);
  birds.present(camera, boat, 1, 1, true);
  const still = birds.mesh.instanceMatrix.array.slice();
  birds.present(camera, boat, 15, 1, true);
  expect(birds.mesh.instanceMatrix.array).toEqual(still);
  process.stdout.write(`Caribbean birds ${tier}: ${pelicans} pelicans (2 perched), ${frigatebirds} frigatebirds, pelican flight ${min.toFixed(1)}–${max.toFixed(1)} m\n`);
  birds.dispose();
});

it("keeps the original harbor batch geometry when adding Rich offshore scenery", () => {
  const sky = new OpenSky(2300, SEA_VIEW.sky, SEA_VIEW.sunAzimuth, 0);
  const shore = { x0: BAY.x0, x1: BAY.x1, z: SEA_Z };
  const meshes = [false, true].flatMap((rich) => [seaHorizon(sky, undefined, SEA_VIEW, rich), seaHorizon(sky, shore, SEA_VIEW, rich)]);
  const [lite, liteShore, rich, richShore] = meshes.map((m) => m.geometry);
  try {
    for (const mesh of meshes) expect(mesh.geometry.groups).toHaveLength(0);
    expect(rich.attributes.position.count).toBeGreaterThan(lite.attributes.position.count);
    for (const attr of ["position", "normal", "color"]) {
      const original = liteShore.attributes[attr].array.subarray(lite.attributes[attr].array.length);
      const dense = richShore.attributes[attr].array.subarray(rich.attributes[attr].array.length);
      expect(original.length).toBe(dense.length);
      expect(original.every((value, i) => value === dense[i])).toBe(true);
    }
    process.stdout.write(`Caribbean offshore: ${lite.attributes.position.count / 3} Lite / ${rich.attributes.position.count / 3} Rich triangles (one mesh each)\n`);
  } finally {
    for (const mesh of meshes) { mesh.geometry.dispose(); mesh.material.dispose(); }
    sky.dispose();
  }
});
