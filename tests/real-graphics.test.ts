import * as THREE from "three";
import { afterEach, expect, it, vi } from "vitest";
import { materials } from "../src/game/real/materials";
import { leafMaterial, barkMaterial } from "../src/game/real/green/look";
import { Pictures } from "../src/game/real/green/pictures";
import { Film } from "../src/game/real/stage";
import { halfSamples } from "../src/game/real/thrift";
import { View } from "../src/game/real/view";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderer(counts: number[]) {
  return { getContext: () => ({ getInternalformatParameter: () => Int32Array.from(counts) }) } as unknown as THREE.WebGLRenderer;
}

it("only asks for multisampling that the half-float format can supply", () => {
  expect(halfSamples(renderer([]), 4)).toBe(0);
  expect(halfSamples(renderer([2]), 4)).toBe(2);
  expect(halfSamples(renderer([8, 4, 2]), 4)).toBe(4);
});

it("keeps half-sized targets nonempty and releases all ten film targets", () => {
  vi.stubGlobal("location", { search: "" });
  const targets = new Set<THREE.WebGLRenderTarget>();
  vi.spyOn(THREE.WebGLRenderTarget.prototype, "dispose").mockImplementation(function(this: THREE.WebGLRenderTarget) {
    targets.add(this);
  });
  const film = new Film(renderer([]), 640, 480);
  film.size(1, 0);
  targets.clear();
  film.dispose();
  expect(targets.size).toBe(10);
  for (const t of targets) { expect(t.width).toBeGreaterThan(0); expect(t.height).toBeGreaterThan(0); }
});

it("keeps a sheet's neighbours until after the material and normal reads", () => {
  const map = new THREE.Texture();
  const make = materials({ tier: "phone", paint: map, paintAt: new THREE.Vector4(), time: { value: 0 },
    lightMap: map, lightScale: 1, sheets: { pic: map }, surfaces: { plain: { map, normal: map, s: 1 } } });
  const m = make("pic");
  const sh = { ...THREE.ShaderLib.standard, uniforms: {} } as Parameters<THREE.Material["onBeforeCompile"]>[0];
  m.onBeforeCompile(sh, renderer([]));
  const src = sh.fragmentShader;
  expect(src).toContain("bool cutPixel = false");
  expect(src.indexOf("texture2D(map, vMapUv)")).toBeGreaterThan(0);
  expect(src.indexOf("#include <normal_fragment_maps>")).toBeGreaterThan(0);
  expect(src.indexOf("discard;")).toBeGreaterThan(src.indexOf("#include <normal_fragment_maps>"));
});

it("calculates texture gradients before pruning near and distant plants", () => {
  const map = new THREE.Texture();
  const light = { tier: "phone" as const, time: { value: 0 }, field: null, at: new THREE.Vector4() };
  const far = Object.assign(Object.create(Pictures.prototype) as Pictures, { map, look: map, rows: 1, views: 8 });
  for (const m of [leafMaterial(light, { map, relief: map }, {}), barkMaterial(light, { map, normal: map, s: 1 }, "smooth"), far.material(light)]) {
    const sh = { ...THREE.ShaderLib.standard, uniforms: {} } as Parameters<THREE.Material["onBeforeCompile"]>[0];
    m.onBeforeCompile(sh, renderer([]));
    const src = sh.fragmentShader;
    expect(src.indexOf("#include <lights_physical_fragment>")).toBeGreaterThan(0);
    expect(src.indexOf("discard;")).toBeGreaterThan(src.indexOf("#include <lights_physical_fragment>"));
    m.dispose();
  }
});

it("a zero-length line of sight has no obstruction", () => {
  const scene = new View([], -2, -2, 2, 2);
  expect(scene.way([0, 0, 0], [0, 0, 0])).toBe(1);
  const a = new THREE.Vector3(), out = { x: 1, z: 2 };
  scene.aside(a, a, out, out);
  expect(out).toEqual({ x: 0, z: 0 });
});
