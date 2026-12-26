import * as THREE from "three";
import { afterEach, expect, it, vi } from "vitest";
import { materials } from "../src/game/real/materials";
import { leafMaterial, barkMaterial } from "../src/game/real/green/look";
import { palm } from "../src/game/real/green/trees";
import { Plants } from "../src/game/real/green/herd";
import { card, shape, strip, type Card } from "../src/game/real/green/shape";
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
  expect(src).toMatch(/bool cutPixel ?=/);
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

it("town foliage uses a single transition between fine and coarse shade on both tiers", () => {
  const map = new THREE.Texture();
  for (const tier of ["pc", "phone"] as const) {
    const light = { tier, town: true, time: { value: 0 }, field: null, at: new THREE.Vector4() };
    for (const m of [leafMaterial(light, { map, relief: map }), barkMaterial(light, { map, normal: map, s: 1 }, "smooth")]) {
      const sh = { ...THREE.ShaderLib.standard, uniforms: {} } as Parameters<THREE.Material["onBeforeCompile"]>[0];
      m.onBeforeCompile(sh, renderer([]));
      // Fail too if a change in three.js leaves our replacement unapplied.
      expect(sh.fragmentShader).toContain("mix(f, a, e)");
      expect(sh.fragmentShader).not.toContain("float fsun = farSun");
      m.dispose();
    }
  }
  map.dispose();
});

it("town plants change over one second and reverse the same pattern when we turn back", () => {
  const map = new THREE.Texture(), leaf = shape();
  strip(leaf, [[0, 0, 0], [1, 1, 0]], () => .1, 0, [1, 1, 1], { s: () => [0, 0, 0, 0] });
  const plants = new Plants({ tier: "phone", town: true, time: { value: 0 }, field: null, at: new THREE.Vector4() }, { map, relief: map }, {});
  const k = plants.kind("twig", { lods: [{ leaf }, { leaf }], reach: [20], places: [{ p: [0, 0, 0], s: 1, yaw: 0 }] })!;
  const from = (z: number, dt = .2) => plants.update(null, new THREE.Vector3(0, 0, z), dt);
  from(22, 0);
  from(15);
  from(15);
  expect(k.lod[0].I.getX(0)).toBeCloseTo(.4);
  expect(k.lod[1].I.getX(0)).toBeCloseTo(-.4);
  from(22);
  expect(k.lod[0].I.getX(0)).toBeCloseTo(.2);
  from(22);
  expect(k.lod[0].mesh[0].count).toBe(0);
  for (let i = 1; i <= 5; i++) {
    from(15);
    expect(k.lod[0].I.getX(0)).toBeCloseTo(i / 5);
  }
  expect(k.lod[1].mesh[0].count).toBe(0);
  map.dispose();
});

it("a bigger twig in the middle model stays centred on the twig it replaces", () => {
  const twig: Card = { at: [3, 5, 6], way: [1, 2, 1], out: [1, 0, 0], size: .7, wide: .9, pic: 0, c: [1, 1, 1], open: 1, s: [0, 0, 0, 0], roll: .3 };
  const near = shape(), mid = shape();
  card(near, twig, false, 1.8);
  card(mid, twig, false, 2.4, 1, 1.8);
  for (let i = 0; i < 3; i++) expect(mid.p[i] + mid.p[9 + i]).toBeCloseTo(near.p[i] + near.p[9 + i], 8);
  expect(mid.i).toEqual(near.i);
});

it("a palm keeps the tips of its fronds when leaflets replace the strips", () => {
  const strips = palm(2, 0).leaf;
  for (const tier of [1, 2] as const) {
    const ribs = palm(2, tier).leaf, point = new THREE.Vector3(), tip = new THREE.Vector3();
    // Each strip has six rows of three vertices. Its last centre belongs inside
    // the corresponding rib, whose vertices have plain colour instead of a leaf UV.
    for (let i = 16; i < strips.p.length / 3; i += 18) {
      tip.fromArray(strips.p, 3 * i);
      let nearest = Infinity;
      for (let j = 0; j < ribs.t.length / 2; j++) if (!ribs.t[2 * j] && !ribs.t[2 * j + 1]) {
        nearest = Math.min(nearest, point.fromArray(ribs.p, 3 * j).distanceTo(tip));
      }
      expect(nearest).toBeLessThan(.005);
    }
  }
});
