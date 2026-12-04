import { createElement } from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Box3, Color, DirectionalLight, Group, HemisphereLight, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, Vector3,
  type BufferGeometry, type MeshLambertMaterial, type Object3D } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { boardFaces, projectFace } from "../src/game/kit/boardFaces";
import { OpenSky } from "../src/game/kit/openSky";
import { audio } from "../src/game/audio";
import { CameraRig } from "../src/game/camera";
import { Rides, type RideHost } from "../src/game/rides/Rides";
import { FIRST_GATE_SECONDS } from "../src/game/road/pacer";
import { SPEED_BONUS } from "../src/game/road/run";
import { TITLE_SECONDS } from "../src/game/sea/crossing";
import { CRUISE_SPEED } from "../src/game/sea/course";
import type { SeaHost } from "../src/game/sea/entry";
import { SEA_VIEW, seaHorizon } from "../src/game/sea/look";
import { prepareSea, SeaMode } from "../src/game/sea/mode";
import { seaPointsAnchor, useSea } from "../src/game/sea/store";
import { SeaGate } from "../src/game/sea/buoys";
import { BAY } from "../src/game/water";
import { LIGHTHOUSE, SEA_Z } from "../src/game/world/layout";
import { RIDES } from "../src/game/world/rides";
import { makeBoats } from "../src/game/world/town";
import { useStore } from "../src/state/store";

// These assertions cover the original buoy drop, opening row and loading-time hurry.
vi.mock("../src/game/road/pacer", async (load) => ({
  ...await load<typeof import("../src/game/road/pacer")>(),
  EARLY_GATE_PHRASES: false,
}));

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

  it.each([[1280, 800, false], [390, 844, false], [375, 667, false], [390, 664, false], [844, 390, false],
    [1280, 800, true], [390, 844, true]] as const)("draws the sea approach at %ix%i (hurry %s)", async (w, h, hurry) => {
    vi.stubGlobal("location", { search: "" });
    const { Hud } = await import("../src/ui/Hud");
    vi.spyOn(audio, "init").mockResolvedValue(undefined);
    const prepared = await prepareSea();
    vi.stubGlobal("window", { matchMedia: (query: string) => ({ matches: query.includes("900px") ? w >= 900 : w < h }) });
    vi.stubGlobal("document", {
      documentElement: {},
      createElement: () => ({ getContext: () => ({ measureText: (text: string) => ({ width: text.length * 45 }) }) }),
    });
    if (hurry) {
      vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: fine)" && w >= 900 }));
      vi.stubGlobal("innerWidth", w);
      vi.stubGlobal("innerHeight", h);
      vi.stubGlobal("navigator", { hardwareConcurrency: 8 });
      useStore.setState({ settings: { ...useStore.getState().settings, quality: w >= 900 ? "high" : "low" } });
    }
    let time = 10;
    let nextFrame = 0;
    const animationFrames = new Map<number, FrameRequestCallback>();
    vi.spyOn(performance, "now").mockImplementation(() => time * 1000);
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      animationFrames.set(++nextFrame, callback);
      return nextFrame;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => animationFrames.delete(id));
    vi.spyOn(audio, "clipDuration").mockReturnValue(0.35);
    vi.spyOn(audio, "playGateClip").mockImplementation((_clip, role) => {
      if (role === "cue") return { status: "loading", currentTime: 0, managedLoad: hurry, stop() {} };
      const began = time, duration = 0.35;
      return {
        get status() { return time - began < duration ? "playing" : "ended"; },
        get currentTime() { return Math.min(duration, time - began); },
        stop() {},
      };
    });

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
    // Exercise both rewards and misses, including a reward on the shorter phone.
    const correct = w >= 900 || w === 375;
    const prompt = { word, options: ["Jis oranžinis", "Jis sidabrinis", "Jis violetinis"], right: correct ? 1 : 0 };
    const mode = new SeaMode(host, source, { ...prepared, pool: { listen: [prompt], gaps: [] }, first: prompt });
    const renderer = { render: (scene: Object3D) => scene.updateMatrixWorld() };

    function sailFor(seconds: number) {
      const frames = Math.ceil(seconds / 0.05), dt = seconds / frames;
      for (let frame = 0; frame < frames; frame++) {
        time += dt;
        mode.update({ dt, time, x: 0, y: 0, brake: false, blocked: false });
        mode.render(renderer, w, h);
        const frames = [...animationFrames.values()];
        animationFrames.clear();
        for (const draw of frames) draw(time * 1000);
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

      if (hurry) {
        expect(useSea.getState().hurryAvailable).toBe(false);
        while (!useSea.getState().prompt) sailFor(1 / 60);
        const debug = mode.debug();
        expect("tier" in debug && debug.tier).toBe(w >= 900 ? "rich" : "lite");
        const cue = useSea.getState().cue!;
        // The real loader owns a wall-clock deadline. Virtual frames cannot finish this mocked load.
        sailFor(1);
        expect(cue.end).toBeUndefined();
        expect(useSea.getState().hurryAvailable).toBe(true);
        const html = renderToStaticMarkup(createElement(Hud));
        expect(html.includes('data-hurry="sea"')).toBe(w < h);
        const began = time;
        const keys = new Set<string>();
        expect(mode.input({ kind: "key", key: "arrowup", repeat: false, keys })).toBe(true);
        while (useSea.getState().answeredLane === undefined && time - began < 3) sailFor(1 / 60);
        expect(time - began).toBeGreaterThanOrEqual(1);
        expect(time - began).toBeLessThan(3);
        expect(useSea.getState().hurryAvailable).toBe(false);
        expect(renderToStaticMarkup(createElement(Hud))).not.toContain('data-hurry="sea"');
        expect(useSea.getState().feedback?.correct).toBe(correct);
        expect(useSea.getState().points).toBe(correct ? 100 + SPEED_BONUS : 0);
        process.stdout.write(`sea ${w >= 900 ? "rich keyboard" : "lite keyboard"}: hurry available during loading, gate ${(time - began).toFixed(3)} s\n`);
        return;
      }

      while (!useSea.getState().prompt) sailFor(1 / 60);
      const openingCue = useSea.getState().cue!;
      const firstOptions = renderToStaticMarkup(createElement(Hud));
      expect(firstOptions).toContain('class="sea-opening-choices"');
      expect(firstOptions.match(/data-pad-answer="[012]"/g)?.length).toBeGreaterThanOrEqual(3);
      expect(openingCue.elapsed).toBeLessThan(0.05);
      expect(useSea.getState().steered).toBe(false);
      mode.steer(1);
      expect(renderToStaticMarkup(createElement(Hud))).toContain('class="road-controls" data-steered="true"');

      let firstFallY: number | undefined, landedY: number | undefined;
      for (let i = 0; i < (TITLE_SECONDS + FIRST_GATE_SECONDS) * 60 && (mode.debug().gateDistance ?? Infinity) > 25; i++) {
        sailFor(1 / 60);
        const debug = mode.debug();
        const drop = "boardDrop" in debug ? debug.boardDrop : undefined;
        const labels = boardFaces.sea.debug();
        const face = labels.boards.find((board) => board.lane === 1);
        if (drop?.age === undefined || !face) continue;
        const viewProjection = new Matrix4().fromArray(labels.projection).multiply(new Matrix4().fromArray(labels.view));
        const quad = projectFace("sea", { ...face, world: new Matrix4().fromArray(face.world) }, viewProjection, w, h)!;
        firstFallY ??= quad.points[4].y;
        if (drop.age >= drop.duration) landedY ??= quad.points[4].y;
      }
      expect(landedY! - firstFallY!).toBeGreaterThan(45);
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
      expect(html).not.toContain('class="road-gate-card"');
      expect(html).not.toContain('class="gate-ink"');
      expect(html).toContain('class="road-points-value">0</b>');
      expect(html.match(/data-sea-lane=/g) ?? []).toHaveLength(w < h ? 2 : 0);
      expect(html.includes('data-hurry="sea"')).toBe(w < h);
      expect(html).toContain('class="say-it-mic"');
      expect(html).toContain('aria-label="Jis sidabrinis"');
      if (w === 375) mode.update({ dt: 0, time, x: 1, y: 0, brake: false, blocked: false });
      else if (w === 390) {
        mode.action("hold-lane", "-1");
        mode.action("hold-lane", "0");
      } else if (w >= 900) {
        const keys = new Set<string>();
        mode.input({ kind: "key", key: "arrowleft", repeat: false, keys });
        keys.clear();
      }
      mode.steer(1);
      expect(useSea.getState().steered).toBe(true);

      sailFor(13 / CRUISE_SPEED);
      expectMastClear();
      for (let i = 0; i < 4 * 60 && useSea.getState().sayIt; i++) sailFor(1 / 60);
      expect(openingCue.elapsed).toBeGreaterThanOrEqual(FIRST_GATE_SECONDS - 1e-8);
      const passed = renderToStaticMarkup(createElement(Hud));
      expect(passed).not.toContain("sea-opening-choices");
      expect(useSea.getState().feedback?.correct).toBe(correct);
      expect(useSea.getState().sayIt).toBeUndefined();
      expect(passed).not.toContain('class="say-it-mic"');
      expect(passed).toMatch(/<button type="button" class="road-gate" data-lane="1" aria-label="Jis sidabrinis"/);
      expect(passed.match(/class="road-gate"/g)).toHaveLength(1);
      if (correct) {
        expect(passed).toMatch(/class="road-points-value"[^>]*>100<\/b>/);
        expect(passed).toContain('class="road-points-pop">+100</b>');
        const anchor = { style: {} } as HTMLElement, previous = seaPointsAnchor.node;
        seaPointsAnchor.node = anchor;
        try {
          mode.render(renderer, w, h);
          const [x, y] = anchor.style.transform.match(/[-\d.]+(?=px)/g)!.map(Number);
          const labels = boardFaces.sea.debug();
          const head = player.root.position.clone().add(new Vector3(0, 1.35, 0))
            .applyMatrix4(new Matrix4().fromArray(labels.view))
            .applyMatrix4(new Matrix4().fromArray(labels.projection));
          expect(Math.abs(x - (1 + head.x) * w / 2)).toBeGreaterThan(50);
          const face = labels.boards[0];
          const viewProjection = new Matrix4().fromArray(labels.projection).multiply(new Matrix4().fromArray(labels.view));
          const quad = projectFace("sea", { ...face, world: new Matrix4().fromArray(face.world) }, viewProjection, w, h)!;
          expect(y - Math.max(...quad.points.map((point) => point.y))).toBeGreaterThan(30);
        } finally { seaPointsAnchor.node = previous; }
        mode.jumpTimer();
        for (let i = 0; i < 4 * 60 && useSea.getState().phase !== "result"; i++) sailFor(1 / 60);
        sailFor(0.2);
        const end = renderToStaticMarkup(createElement(Hud));
        expect(end).toContain('class="mode-score-line"');
        expect(end).toContain("<small>Taškai</small>");
        expect(useSea.getState().result?.points).toBe(100);
        if (w === 375) {
          mode.action("again");
          mode.action("start", "words");
          for (let i = 0; i < 12 && useSea.getState().phase !== "drive"; i++) await Promise.resolve();
          expect(useSea.getState().phase).toBe("drive");
          const css = readFileSync(new URL("../src/ui/sea.css", import.meta.url), "utf8");
          const rule = /\.sea-overlay \.road-controls\[data-ride-gesture\] \{([^}]+)\}/.exec(css)![1];
          const width = Number(/width: ([\d.]+)px/.exec(rule)![1]);
          const height = Number(/height: ([\d.]+)px/.exec(rule)![1]);
          const bottom = Number(/bottom: calc\(([\d.]+)px/.exec(rule)![1]);
          const hint = { left: 18, right: 18 + width, top: h - bottom - height, bottom: h - bottom };
          const overlaps = (box: { left: number; right: number; top: number; bottom: number }) =>
            hint.right > box.left && hint.left < box.right && hint.bottom > box.top && hint.top < box.bottom;
          let minHullGap = Infinity;
          const checkHintClearance = () => {
            const debug = mode.debug();
            if (!("hullFrame" in debug)) throw new Error("Sea view is unavailable");
            const hull = debug.hullFrame;
            const boat = { left: hull.left * w, right: hull.right * w, top: hull.top * h, bottom: hull.bottom * h };
            expect(overlaps(boat), `hint clear boat ${JSON.stringify({ hint, boat })}`).toBe(false);
            minHullGap = Math.min(minHullGap, Math.max(boat.left - hint.right, hint.top - boat.bottom, boat.top - hint.bottom));
            const labels = boardFaces.sea.debug();
            const projection = new Matrix4().fromArray(labels.projection).multiply(new Matrix4().fromArray(labels.view));
            for (const board of labels.boards) {
              const face = projectFace("sea", { ...board, world: new Matrix4().fromArray(board.world) }, projection, w, h);
              if (!face) continue;
              const points = face.points.slice(0, 4);
              expect(overlaps({ left: Math.min(...points.map((p) => p.x)), right: Math.max(...points.map((p) => p.x)),
                top: Math.min(...points.map((p) => p.y)), bottom: Math.max(...points.map((p) => p.y)) }), "hint clear full gate lettering").toBe(false);
            }
          };
          for (let i = 0; i < 30; i++) sailFor(1 / 60);
          checkHintClearance();
          expect(hint.bottom + 8).toBe(h - 18 - 112);
          const text = renderToStaticMarkup(createElement(Hud));
          expect(text).toContain("Laikyk ↑, kad greitėtum</span><span>↓ Į krantą");
          mode.action("step-lane", "-1");
          for (let i = 0; i < 12; i++) { sailFor(1 / 60); checkHintClearance(); }
          expect(useSea.getState().steered).toBe(true);
          for (let i = 0; i < 60; i++) sailFor(1 / 60);
          mode.action("step-lane", "1");
          let rightAt: number | undefined;
          for (let i = 0; i < 12; i++) {
            sailFor(1 / 60);
            const debug = mode.debug();
            // Use the presented sea camera matrices from board registration.
            const inverse = new Matrix4().fromArray(boardFaces.sea.debug().view);
            const direction = new Vector3(0, 0, 1).transformDirection(source.mesh.matrixWorld).transformDirection(inverse);
            if (direction.x > 0.005) rightAt ??= (i + 1) / 60;
            expect("hullFrame" in debug && debug.hullFrame.left * w).toBeGreaterThanOrEqual(7.5);
          }
          expect(rightAt).toBeLessThanOrEqual(0.12);
          process.stdout.write(`Sea 375×667 hint clear boat=yes, full text=yes, minimum hull gap ${minHullGap.toFixed(1)} px, reversal reads right in ${rightAt!.toFixed(3)} s\n`);
        }
      }
    } finally {
      mode.exit(true);
    }
  }, 15_000);
});
