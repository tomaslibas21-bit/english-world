import { DirectionalLight, ShaderChunk, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { SunShadowAnchor, installStableSunShadowFilter } from "../../src/game/sunShadow";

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

  it("holds depth and rotation stable through PC's cart walk while XY moves only by whole texels", () => {
    const sun = light(), anchor = new SunShadowAnchor(), point = new Vector3(33.35, 0.7, -17.5);
    const offset = new Vector3(-52, 46, 38), direction = new Vector3(-0.57952378636, 0, 0.81495532457);
    Object.assign(sun.shadow.camera, { near: 1, far: 200, top: 26.9986206544, bottom: -26.9986206544 });
    sun.shadow.camera.updateProjectionMatrix();
    follow(sun, new Vector3(29, 0, -20.5), anchor, offset);
    const first = shadowUV(sun, point);
    const rotation = () => Array.from(new Float32Array(sun.shadow.camera.matrixWorldInverse.elements.filter((_, i) => i % 4 < 3 && i < 12)));
    const initialRotation = rotation();
    for (const metres of [0.001, 0.01, 0.02, 0.04, 0.08]) {
      follow(sun, new Vector3(29, 0, -20.5).addScaledVector(direction, metres), anchor, offset);
      const uv = shadowUV(sun, point).sub(first);
      expect(uv.x * 2048).toBeCloseTo(Math.round(uv.x * 2048), 8);
      expect(uv.y * 2048).toBeCloseTo(Math.round(uv.y * 2048), 8);
      expect(uv.z).toBeCloseTo(0, 12);
      expect(rotation()).toEqual(initialRotation);
    }
  });

  it("keeps five hardware-PCF samples and removes the screen-noise rotation and hard map cutoff", () => {
    const pcf = (source: string) => source.slice(source.indexOf("float getShadow( sampler2DShadow"), source.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )"));
    const before = pcf(ShaderChunk.shadowmap_pars_fragment);
    installStableSunShadowFilter();
    const after = pcf(ShaderChunk.shadowmap_pars_fragment);
    expect(before.match(/texture\( shadowMap/g)).toHaveLength(5);
    expect(after.match(/texture\( shadowMap/g)).toHaveLength(5);
    expect(after).not.toContain("interleavedGradientNoise( gl_FragCoord.xy )");
    expect(after).toContain("shadowIntensity * coverage");
    const installed = ShaderChunk.shadowmap_pars_fragment;
    installStableSunShadowFilter();
    expect(ShaderChunk.shadowmap_pars_fragment).toBe(installed);
  });
});
