import { DirectionalLight, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { SunShadowAnchor } from "../../src/game/sunShadow";

function light() {
  const sun = new DirectionalLight();
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42 });
  sun.shadow.camera.updateProjectionMatrix();
  return sun;
}

function shadowUV(sun: DirectionalLight, point: Vector3) {
  sun.updateMatrixWorld(true);
  sun.target.updateMatrixWorld(true);
  sun.shadow.updateMatrices(sun);
  return point.clone().applyMatrix4(sun.shadow.matrix);
}

function follow(sun: DirectionalLight, player: Vector3, anchor: SunShadowAnchor, offset = new Vector3(-40, 70, 30)) {
  sun.target.position.copy(player);
  sun.position.copy(player).add(offset);
  anchor.snap(sun);
}

describe("sun shadow grid", () => {
  it("keeps the same world point at whole texel intervals while walking diagonally", () => {
    const sun = light(), anchor = new SunShadowAnchor(), point = new Vector3(4, 0, 3);
    follow(sun, new Vector3(), anchor);
    const first = shadowUV(sun, point);
    for (const metres of [0.001, 0.01, 0.02, 0.04, 0.08, 1.2]) {
      follow(sun, new Vector3(metres, 0, -metres * 0.37), anchor);
      const uv = shadowUV(sun, point).sub(first);
      expect(uv.x * 2048).toBeCloseTo(Math.round(uv.x * 2048), 8);
      expect(uv.y * 2048).toBeCloseTo(Math.round(uv.y * 2048), 8);
    }
  });

  it("preserves the light direction for the original sun and styled indoor sun", () => {
    const sun = light(), anchor = new SunShadowAnchor();
    for (const offset of [new Vector3(-40, 70, 30), new Vector3(-10, 34, 32)]) {
      follow(sun, new Vector3(1.234, 0, -5.678), anchor, offset);
      const direction = sun.position.clone().sub(sun.target.position);
      expect(direction.x).toBeCloseTo(offset.x, 10);
      expect(direction.y).toBeCloseTo(offset.y, 10);
      expect(direction.z).toBeCloseTo(offset.z, 10);
    }
  });

  it("uses the current shadow resolution and orthographic zoom", () => {
    const sun = light(), anchor = new SunShadowAnchor(), point = new Vector3(3, 0, 2);
    sun.shadow.mapSize.set(1024, 512);
    sun.shadow.camera.zoom = 1.5;
    sun.shadow.camera.updateProjectionMatrix();
    follow(sun, new Vector3(), anchor);
    const before = shadowUV(sun, point);
    follow(sun, new Vector3(0.36, 0, -0.12), anchor);
    const after = shadowUV(sun, point).sub(before);
    expect(after.x * 1024).toBeCloseTo(Math.round(after.x * 1024), 8);
    expect(after.y * 512).toBeCloseTo(Math.round(after.y * 512), 8);
  });
});
