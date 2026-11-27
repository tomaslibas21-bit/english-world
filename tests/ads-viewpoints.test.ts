import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { AD_SPOTS, adView } from "../src/game/ads/spots";
import { buildTown } from "../src/game/world/town";
import { getInterior } from "../src/game/world/interiors";
import { NavGrid } from "../src/game/nav";
import { WORLD } from "../src/game/world/layout";
import { SLATE_COVE, filterSlateCoveNav } from "../src/game/world/slateCovePlan";
import { townCanvasDocument } from "../tools/town-canvas-stub";
import { opaqueAdScenery } from "../src/game/ads/audit";

it("keeps the audit walks and the headline sightlines clear in the real town and rooms", () => {
  vi.stubGlobal("document", townCanvasDocument());
  try {
    const town = buildTown();
    const walk = new NavGrid(SLATE_COVE.minX, WORLD.minZ, WORLD.maxX, WORLD.maxZ, 1, town.colliders);
    filterSlateCoveNav(walk, town.colliders);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
    const ray = new THREE.Raycaster();
    for (const spot of AD_SPOTS) {
      if (!spot.approach) continue;
      const room = spot.zone ? getInterior(spot.zone) : undefined;
      const nav = room ? new NavGrid(-room.w / 2 - 1, -room.d / 2 - 1, room.w / 2 + 1, room.d / 2 + 3, 0.5, room.colliders, 0.35) : walk;
      const [from, to] = spot.approach;
      expect(nav.free(nav.idx(...from)), spot.id + " walk start").toBe(true);
      expect(nav.free(nav.idx(...to)), spot.id + " walk destination").toBe(true);
      expect(nav.path(...from, ...to, true)?.at(-1), spot.id + " walk path").toEqual([...to]);

      scene.clear();
      scene.add(room?.group ?? town.group);
      const meshes = opaqueAdScenery(scene, camera);
      const view = adView(spot);
      const eye = spot.kind === "plane" ? new THREE.Vector3(to[0], view.y, to[1]) : new THREE.Vector3(view.x, view.y, view.z);
      const center = new THREE.Vector3(...spot.position);
      if (spot.kind === "plane") {
        center.x = to[0] - 3;
        center.y -= 0.62;
      }
      const normal = new THREE.Vector3(Math.sin(spot.facing), 0, Math.cos(spot.facing));
      const right = new THREE.Vector3(normal.z, 0, -normal.x);
      for (const x of [-0.39, 0, 0.39]) for (const y of [0.075, 0.25, 0.43]) {
        const point = center.clone().addScaledVector(normal, 0.05).addScaledVector(right, x * spot.size[0]);
        point.y += y * spot.size[1];
        const direction = point.sub(eye);
        ray.far = direction.length() - 0.025;
        ray.set(eye, direction.normalize());
        const obstruction = ray.intersectObjects(meshes, false)[0]?.object;
        expect(obstruction?.name ?? obstruction?.type, spot.id + " headline sightline").toBeUndefined();
      }
    }
  } finally { vi.unstubAllGlobals(); }
}, 15000);
