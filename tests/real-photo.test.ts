import * as THREE from "three";
import { expect, it, vi } from "vitest";
import { PHOTO_THINGS } from "../src/content/photo-walk-lines";
import type { PhotoSpot } from "../src/content/townQuests";
import { photoThings } from "../src/game/real/finder";
import { treeAt } from "../src/game/real/maple/planting";
import { fleet } from "../src/game/real/maple/s2-fleet";
import { photoSmall } from "../src/game/real/maple/s9-small";
import { HERON, photoSquare } from "../src/game/real/maple/s9-square";
import { SURFACES_USED, type Look } from "../src/game/real/materials";
import { buildTown } from "../src/game/real/town/build";
import { townGround } from "../src/game/real/town/solid";
import { buildTown as gameTown } from "../src/game/world/town";
import { townCanvasDocument } from "../tools/town-canvas-stub";

// Run the actual builders without a GPU. Only the texture pixels are immaterial.
const look: Look = {
  tier: "phone", time: { value: 0 }, paint: new THREE.Texture(), paintAt: new THREE.Vector4(), lightMap: null, lightScale: 1,
  surfaces: Object.fromEntries(SURFACES_USED.map(name => [name, { map: new THREE.Texture(), normal: new THREE.Texture(), s: 1 }])),
};

it("has a shape for every mark in Hana's book", { timeout: 180_000 }, () => {
  vi.stubGlobal("document", townCanvasDocument());
  vi.stubGlobal("HTMLCanvasElement", class {});
  try {
    const spots = gameTown().photoSpots;
    const pieces = Object.values(buildTown()).flatMap(k => k.pieces).filter(p => !p.o.gone && !p.o.pc);
    const small = photoSmall(look), fountain = photoSquare(look);
    const boats = fleet(look.tier, look.time).group.children.filter(b => b.name.startsWith("lobster-"));
    photoThings(spots);
    expect(new Set(spots.map(s => s.id))).toEqual(new Set(PHOTO_THINGS.map(t => t.id)));

    // Distinguish landmarks from the pavement and other furniture near the mark.
    function present({ id, x, y, z }: PhotoSpot) {
      const centre = new THREE.Vector3(x, y, z);
      const vertices = (material: string, radius: number, minY: number, maxY: number) => {
        let n = 0;
        for (const { mat, pos } of pieces) {
          if (mat !== material) continue;
          for (let i = 0; i < pos.length; i += 3)
            if (pos[i+1] >= minY && pos[i+1] <= maxY && Math.hypot(pos[i]-x, pos[i+2]-z) <= radius) n++;
        }
        return n;
      };
      for (const m of small.children as THREE.InstancedMesh[]) {
        if (m.name !== "real-photo-" + id) continue;
        m.geometry.computeBoundingBox();
        for (let i = 0; i < m.count; i++) {
          const matrix = new THREE.Matrix4();
          m.getMatrixAt(i, matrix);
          if (m.geometry.boundingBox!.clone().applyMatrix4(matrix).containsPoint(centre)) return true;
        }
      }
      switch (id) {
        case "fountain": return new THREE.Box3().setFromObject(fountain).containsPoint(centre)
          && fountain.children.some(m => m.name.startsWith("real-spill"));
        case "gazebo": return vertices("trim", 5.1, 4, 8.2) > 250 && vertices("wood", 5, 4, 7) > 200;
        case "lighthouse": return vertices("stucco", 2.6, 12, 17) > 30;
        case "food_truck": return vertices("chrome", 3, 0.2, 3) > 300;
        case "bus_stop": return vertices("poste", 2.4, 0.2, 3) > 100;
        case "mailbox": return vertices("steel", 0.45, 0.2, 1.4) > 300;
        case "trash_can": return vertices("steel", 0.3, 0.2, 1) > 400;
        case "hydrant": return vertices("steel", 0.25, 0.2, 0.9) > 600;
        case "umbrella": return vertices("buntingCloth", 1.55, 1.85, 2.8) > 250;
        case "pumpkin": return vertices("trim", 0.45, 0.2, 0.75) > 90;
        case "maple": return treeAt(x, z)?.[2] === "maple";
        // live-harbor owns the two berth positions. Check the actual hulls here.
        case "boat": return boats.filter(b => new THREE.Box3().setFromObject(b).getSize(new THREE.Vector3()).length() > 5).length >= 2;
      }
    }
    expect(spots.filter(s => !present(s))).toEqual([]);
  } finally { vi.unstubAllGlobals(); }
});

it("blocks the basin but leaves a walk all around it", () => {
  photoSquare(look);
  const g = townGround();
  for (let i = 0; i < 32; i++) {
    const x = Math.cos(i * Math.PI / 16), z = Math.sin(i * Math.PI / 16);
    const p = new THREE.Vector3(HERON.x + 2.2 * x, 0.152, HERON.z + 2.2 * z);
    expect(g.floor!(p.x, p.z)).toBeCloseTo(0.15);
    expect(g.room!(p.x, p.z, p.y, 0.3)).toBeGreaterThan(0.3);
    g.move!(p, -3 * x, -3 * z, 0.3, 0.3, 0.4);
    expect(Math.hypot(p.x - HERON.x, p.z - HERON.z)).toBeCloseTo(1.86, 1);
  }
});
