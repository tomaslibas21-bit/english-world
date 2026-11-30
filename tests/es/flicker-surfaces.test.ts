import * as THREE from "three";
import { expect, it } from "vitest";
import { facadeWindowGeometry, filterFacadeWindows } from "../../src/game/world/facadeWindows";
import { pastryGlass, pastryTray } from "../../src/game/world/cafePastries";
import { withoutGroundFaces } from "../../src/game/world/surfaceGeometry";
import { TownMerger } from "../../src/game/world/townMerger";
import { colourMerge } from "../../src/game/world/util";

it("removes an arcade's competing floor cap while preserving the upright arch", () => {
  const shape = new THREE.Shape().moveTo(0, 0).lineTo(4, 0).lineTo(4, 5).lineTo(0, 5).closePath();
  const hole = new THREE.Path().moveTo(0.6, 0).lineTo(0.6, 3).absarc(2, 3, 1.4, Math.PI, 0, true).lineTo(3.4, 0).closePath();
  shape.holes.push(hole);
  const geometry = withoutGroundFaces(new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false }));
  const p = geometry.attributes.position, index = geometry.index!;
  for (let i = 0; i < index.count; i += 3) {
    expect([0, 1, 2].every(j => Math.abs(p.getY(index.getX(i + j))) < 1e-6)).toBe(false);
  }
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
  const ray = (x: number) => new THREE.Raycaster(new THREE.Vector3(x, 1, 1), new THREE.Vector3(0, 0, -1)).intersectObject(mesh);
  expect(ray(0.3)).toHaveLength(1);
  expect(ray(2)).toHaveLength(0);
});

it("gives the pastry tray one top surface and keeps glass off the opaque side faces", () => {
  const geometry = colourMerge(pastryTray(1.84, 0.68, "#f0ddba", "#486c87"));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
  for (const x of [0.1, 0.914]) {
    const hits = new THREE.Raycaster(new THREE.Vector3(x, 1, 0.1), new THREE.Vector3(0, -1, 0)).intersectObject(mesh);
    expect(hits).toHaveLength(1);
    expect(hits[0].point.y).toBeCloseTo(0.0435);
  }
  const glass = pastryGlass(1.84, 0.68, 0.35);
  const ray = new THREE.Raycaster(new THREE.Vector3(0.1, 0.02, 1), new THREE.Vector3(0, 0, -1));
  expect(ray.intersectObject(mesh)).toHaveLength(1);
  expect(ray.intersectObject(glass)).toHaveLength(0);
});

it("merges filtered panes and ordinary glass into the same existing material draw", () => {
  const material = filterFacadeWindows(new THREE.MeshLambertMaterial({ color: "#5f8fb0", emissive: "#0e2233" }));
  const merger = new TownMerger(50), group = new THREE.Group();
  merger.add("glass", material, facadeWindowGeometry(1.9, 2.6, true), false);
  merger.add("glass", material, new THREE.BoxGeometry(2, 2, 0.08).translate(4, 0, 0), false);
  merger.build(group);
  expect(group.children).toHaveLength(1);
  const mesh = group.children[0] as THREE.Mesh;
  expect(mesh.material).toBe(material);
  const spec = mesh.geometry.getAttribute("facadeSpec");
  expect(spec.count).toBe(mesh.geometry.attributes.position.count);
  expect(spec.getW(0)).toBe(1);
  expect(spec.getW(spec.count - 1)).toBe(0);
  expect(mesh.geometry.groups).toHaveLength(0);
});
