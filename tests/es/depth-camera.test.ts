import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { CameraRig } from "../../src/game/camera";
import type { DepthMode } from "../../src/game/depth";

const eye = new Vector3(0, 4, 8), look = new Vector3(0, 1.3, 0);
function room(mode: DepthMode = "near") {
  const rig = new CameraRig(390 / 844, mode);
  rig.mode = "interior";
  rig.interiorBounds = { w: 44, d: 26 };
  rig.updateDepth(eye, look);
  return rig;
}

describe("PC room depth and camera handoffs", () => {
  it("budgets depth to the room and retreats when the arm comes close", () => {
    const rig = room();
    expect(rig.cam.near).toBe(0.35);
    expect(rig.cam.far).toBeCloseTo(Math.hypot(68, 64) + 30);
    rig.updateDepth(new Vector3(0, 1.3, 0.72), look);
    expect(rig.cam.near).toBe(0.1);
  });

  it.each<DepthMode>(["base", "log", "reversed"])("keeps the original room lens in %s comparisons", mode => {
    const rig = room(mode);
    expect([rig.cam.near, rig.cam.far]).toEqual([0.1, 900]);
  });

  it("keeps fitted counter, cabinet and display shots on their original lens", () => {
    for (const fitted of ["counter", "cabinet", "display", "stone"]) {
      const rig = room();
      if (fitted === "counter") rig.interiorBounds.counter = true;
      if (fitted === "cabinet") rig.interiorBounds.cabinetCorner = true;
      if (fitted === "display") rig.interiorView = { look: [0, 1.3, 0], pitch: 0.4, distance: 3, halfWidth: 2 };
      if (fitted === "stone") rig.frameStone({ pos: eye, look });
      rig.updateDepth(eye, look);
      expect([rig.cam.near, rig.cam.far], fitted).toEqual([0.1, 900]);
    }
  });

  it("restores the world lens before talk fitting, then presents its exact validated near", () => {
    const rig = room();
    rig.mode = "talk";
    rig.updateDepth();
    expect([rig.cam.near, rig.cam.far]).toEqual([0.1, 900]);
    rig.talk = { pos: new Vector3(0, 1.4, 1), look };
    rig.presentTalk(390, 844, 0, 45, 46, 0.045);
    expect(rig.cam.near).toBe(0.045);
    expect(rig.cam.position.distanceTo(rig.talk.pos)).toBeLessThan(1e-10);
  });

  it("preserves a validated talk lens even when presenting directly from a room", () => {
    const rig = room();
    rig.mode = "talk";
    rig.talk = { pos: new Vector3(0, 1.4, 1), look };
    rig.presentTalk(390, 844, 0, 45, 46, 0.045);
    expect([rig.cam.near, rig.cam.far]).toEqual([0.045, 900]);
  });

  it("restores the world range before an authored stage and restores a parked room lens", () => {
    const rig = room();
    const restore = rig.parkView(), far = rig.cam.far;
    rig.mode = "stage";
    rig.stage = { pos: eye, look, rate: 4 };
    rig.stageSnap();
    expect([rig.cam.near, rig.cam.far]).toEqual([0.1, 900]);
    restore();
    expect(rig.mode).toBe("interior");
    expect([rig.cam.near, rig.cam.far]).toEqual([0.35, far]);
    rig.mode = "follow";
    rig.snap();
    expect(rig.cam.far).toBe(900);
    expect(rig.cam.near).toBe(0.5);
  });
});
