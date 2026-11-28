import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Box3, Color, DirectionalLight, Group, HemisphereLight, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, Vector3,
  type BufferGeometry, type MeshLambertMaterial, type Object3D } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { boardFaces, projectFace } from "../src/game/kit/boardFaces";
import { OpenSky } from "../src/game/kit/openSky";
import { audio } from "../src/game/audio";
import { CameraRig } from "../src/game/camera";
import { Rides, type RideHost } from "../src/game/rides/Rides";
import { CRUISE_SPEED } from "../src/game/sea/course";
import type { SeaHost } from "../src/game/sea/entry";
import { SEA_VIEW, seaHorizon } from "../src/game/sea/look";
import { prepareSea, SeaMode } from "../src/game/sea/mode";
import { useSea } from "../src/game/sea/store";
import { SeaGate } from "../src/game/sea/buoys";
import { BAY } from "../src/game/water";
import { LIGHTHOUSE, SEA_Z } from "../src/game/world/layout";
import { RIDES } from "../src/game/world/rides";
import { makeBoats } from "../src/game/world/town";
import { useStore } from "../src/state/store";

vi.mock("../src/convo/speech", async (load) => ({
  ...await load<typeof import("../src/convo/speech")>(),
  speechSupported: () => true,
}));

vi.mock("../src/game/sea/store", async (load) => {
  const store = await load<typeof import("../src/game/sea/store")>();
  return { ...store, useSea: Object.assign(() => store.useSea.getState(), store.useSea) };
});

vi.mock("../src/state/store", async (load) => {
  const store = await load<typeof import("../src/state/store")>();
  type State = ReturnType<typeof store.useStore.getState>;
  return { ...store, useStore: Object.assign((select: (state: State) => unknown) => select(store.useStore.getState()), store.useStore) };
});

describe("rendering the first sea approach", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("colours the correct buoy panel only on a frame that displays its word", () => {
    const gate = new SeaGate(0, {} as ConstructorParameters<typeof SeaGate>[1], 0, 0);
    gate.cross(1, true);
    const panel = gate.mesh.children[2] as Mesh<BufferGeometry, MeshLambertMaterial>;
    try {
      expect(panel.material.color.getHex()).toBe(0xffffff);
      gate.presentAnswer({ isWordInFrame: (id, lane) => id === gate.id && lane === 1 });
      expect(panel.material.color.getHex()).toBe(0xa2ff9b);
      gate.presentAnswer({ isWordInFrame: () => false });
      expect(panel.material.color.getHex()).toBe(0xffffff);
      expect(panel.material.emissiveIntensity).toBe(0);
    } finally { gate.dispose(); }
  });

  it("keeps the seeded Maple Harbor coast in one draw with its original landmark bounds", () => {
    const sky = new OpenSky(2300, SEA_VIEW.sky, SEA_VIEW.sunAzimuth, 0);
    const shore = { x0: BAY.x0, x1: BAY.x1, z: SEA_Z, lighthouse: LIGHTHOUSE };
    const offshore = seaHorizon(sky), a = seaHorizon(sky, shore), b = seaHorizon(sky, shore);
    try {
      expect(a.name).toBe("sea-horizon");
      expect(a.children).toHaveLength(0);
      expect(Array.isArray(a.material)).toBe(false);
      for (const key of ["position", "normal", "color"]) {
        const bytes = (mesh: typeof a) => Buffer.from(mesh.geometry.getAttribute(key).array.buffer);
        expect(bytes(a).equals(bytes(b)), key).toBe(true);
      }
      const first = offshore.geometry.getAttribute("position").count;
      const pos = a.geometry.getAttribute("position"), colors = a.geometry.getAttribute("color");
      // B1's same coast: 2 shore slabs, 7 hills, 14 houses, 2 pines, steeple and lighthouse.
      expect((pos.count - first) / 3).toBeLessThanOrEqual(804 + 480);
      const lamp = new Box3(), wharf = new Box3(), shed = new Box3(), p = new Vector3(), color = new Color();
      const walls = new Set(SEA_VIEW.coast.walls.map((wall) => new Color(wall).getHex()));
      const wharfX = (shore.x0 + shore.x1) / 2 - (shore.x1 - shore.x0) * 0.16;
      const towerX = (shore.x0 + shore.x1) / 2 + (shore.x1 - shore.x0) * 0.12;
      let steeple = false;
      for (let i = first; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i);
        color.setRGB(colors.getX(i), colors.getY(i), colors.getZ(i));
        if (color.getHex() === 0x3d4a57) lamp.expandByPoint(p);
        if (color.getHex() === 0x556272) wharf.expandByPoint(p);
        if (walls.has(color.getHex()) && Math.abs(p.x - wharfX) < 10 && p.z < shore.z + 18) shed.expandByPoint(p);
        if (Math.abs(p.x - towerX) < 0.001 && p.y === 27 && p.z === shore.z + 44) steeple = true;
      }
      expect(steeple).toBe(true);
      expect(lamp.min.toArray()).toEqual([LIGHTHOUSE.x - 2, 19.5, LIGHTHOUSE.z - 2]);
      expect(lamp.max.x).toBe(LIGHTHOUSE.x + 2);
      expect(lamp.max.y).toBeCloseTo(21.7);
      expect(lamp.max.z).toBe(LIGHTHOUSE.z + 2);
      expect(wharf.max.y).toBeCloseTo(4.2);
      expect(wharf.min.z).toBe(shore.z - 11);
      expect(shed.isEmpty()).toBe(false);
      expect(shed.min.z).toBeLessThan(shore.z + 8);
    } finally {
      for (const mesh of [a, b, offshore]) { mesh.geometry.dispose(); mesh.material.dispose(); }
      sky.dispose();
    }
  });

  it.each([[1280, 800], [390, 844], [390, 664], [844, 390]])("draws three boards and mounts three controls at 25 m on %ix%i", async (w, h) => {
    vi.stubGlobal("location", { search: "" });
    const { Hud } = await import("../src/ui/Hud");
    vi.spyOn(audio, "init").mockResolvedValue(undefined);
    const prepared = await prepareSea();
    vi.stubGlobal("window", { matchMedia: (query: string) => ({ matches: query.includes("900px") ? w >= 900 : w < h }) });
    vi.stubGlobal("document", {
      documentElement: {},
      createElement: () => ({ getContext: () => ({ measureText: (text: string) => ({ width: text.length * 45 }) }) }),
    });
    vi.spyOn(audio, "play").mockResolvedValue(true);
    let time = 10;

    const rig = new CameraRig(w / h), player = { root: new Group(), update() {} };
    const rides = new Rides({ ambient: { rideBoxes: [] } } as unknown as RideHost,
      { ...RIDES, cars: [], boats: [] }, [makeBoats()[0]]);
    const source = rides.list[0];
    const z = BAY.z0 + 2.64;
    source.m.set(-10, z, Math.PI);
    source.m.speed = CRUISE_SPEED;
    source.mesh.position.set(-10, 0, z);
    source.mesh.rotation.y = Math.PI;
    player.root.position.set(-10, 0.62, z + 2.16);
    rig.cam.position.set(-10, 7.4, z + 13.6);
    rig.cam.lookAt(-10, 1.6, z);
    if (w < h) rig.cam.setViewOffset(w, h, 0, -0.12 * h, w, h);
    const sea = new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { uTime: { value: 0 } } }));
    const env = { sky: new Mesh(), sea, fog: null, hemi: new HemisphereLight(), sun: new DirectionalLight() };
    const hud = useStore.getState().hud;
    const host = {
      player: () => player, rig, rides, time: () => time, environment: () => env, portrait: () => w < h,
      entered: () => useStore.getState().setHud({ modeScreen: { kind: "menu", id: "sea" }, showTouch: w < h }),
      left: () => useStore.getState().setHud(hud),
      clearTownHud() {}, returnBoat() {},
    } as unknown as SeaHost;
    const word = { en: "boat", lt: "valtis", situation: "s66-taxi", clip: { say: "boat", voice: "", speed: 1, male: false } };
    // The boat sails down the center, so desktop exercises a correct pass and the phones exercise a miss.
    const prompt = { word, options: ["Jis oranžinis", "Jis sidabrinis", "Jis violetinis"], right: w >= 900 ? 1 : 0 };
    const mode = new SeaMode(host, source, { ...prepared, first: prompt });
    const renderer = { render: (scene: Object3D) => scene.updateMatrixWorld() };

    function sailFor(seconds: number) {
      const frames = Math.ceil(seconds / 0.05), dt = seconds / frames;
      for (let frame = 0; frame < frames; frame++) {
        time += dt;
        mode.update({ dt, time, x: 0, y: 0, brake: false, blocked: false });
        mode.render(renderer, w, h);
      }
    }

    function expectMastClear() {
      const { boards, projection, view } = boardFaces.sea.debug();
      const viewProjection = new Matrix4().fromArray(projection).multiply(new Matrix4().fromArray(view));
      const boardPoints = (lane: number) => {
        const board = boards.find((face) => face.lane === lane)!;
        return projectFace("sea", { ...board, world: new Matrix4().fromArray(board.world) }, viewProjection, w, h)!.points;
      };
      const middle = boardPoints(1), right = boardPoints(2);
      const leftEdge = Math.max(...middle.map((p) => p.x));
      const rightEdge = Math.min(...right.map((p) => p.x));
      const top = Math.min(...middle.map((p) => p.y), ...right.map((p) => p.y));
      const bottom = Math.max(...middle.map((p) => p.y), ...right.map((p) => p.y));
      for (const x of [-0.05, 0.05]) {
        const [base, tip] = [0.5, 5.5].map((y) => new Vector3(x, y, 0.4)
          .applyMatrix4(source.mesh.matrixWorld).applyMatrix4(viewProjection));
        for (const y of [top, bottom]) {
          const progress = (1 - 2 * y / h - base.y) / (tip.y - base.y);
          const mastX = (1 + base.x + (tip.x - base.x) * progress) * w / 2;
          expect(mastX).toBeGreaterThan(leftEdge);
          expect(mastX).toBeLessThan(rightEdge);
        }
      }
    }

    try {
      mode.start();
      expect(renderToStaticMarkup(createElement(Hud))).toContain("Kaip žaisime?");
      mode.action("start", "words");
      await Promise.resolve();
      mode.render(renderer, w, h);
      expect(renderToStaticMarkup(createElement(Hud))).toContain('<header class="road-header"');

      for (let i = 0; i < 7 * 60 && (mode.debug().gateDistance ?? Infinity) > 25; i++) sailFor(1 / 60);
      expect(mode.debug().gateDistance).toBeCloseTo(25, 0);
      const { boards, gateId, width, height, renderSerial } = boardFaces.sea.debug();
      expect(gateId).toBe(useSea.getState().gateId);
      expect([width, height]).toEqual([w, h]);
      expect(renderSerial).toBeGreaterThan(10);
      expect(boards.map(({ lane }) => lane)).toEqual([0, 1, 2]);
      expect(boards.every(({ visible, opacity, world }) => visible && opacity === 1 && world.length === 16)).toBe(true);
      expectMastClear();

      const html = renderToStaticMarkup(createElement(Hud));
      expect(html.match(/<button[^>]*class="road-gate"/g)).toHaveLength(3);
      expect(html).toContain('class="say-it-mic"');
      expect(html).toContain('aria-label="Jis sidabrinis"');

      sailFor(13 / CRUISE_SPEED);
      expectMastClear();
      for (let i = 0; i < 4 * 60 && useSea.getState().sayIt; i++) sailFor(1 / 60);
      const passed = renderToStaticMarkup(createElement(Hud));
      expect(useSea.getState().feedback?.correct).toBe(w >= 900);
      expect(useSea.getState().sayIt).toBeUndefined();
      expect(passed).not.toContain('class="say-it-mic"');
      expect(passed).toMatch(/<button type="button" class="road-gate" data-lane="1" aria-label="Jis sidabrinis"/);
      expect(passed.match(/class="road-gate"/g)).toHaveLength(1);
    } finally {
      mode.exit(true);
    }
  }, 15_000);
});
