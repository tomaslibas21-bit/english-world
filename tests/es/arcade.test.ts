import { afterEach, describe, expect, it, vi } from "vitest";
import { HL } from "../../src/ui/i18n";
import { PHOTO_THINGS } from "../../src/content/photo-walk-lines";
import { CABINETS, cabinetNear, cabinetPoint, cabinetPose, TOWN_GAMES, type Cabinet } from "../../src/game/arcade/cabinets";
import { ArcadeMode, useArcade } from "../../src/game/arcade/mode";
import { paintBilliardsPreview, paintDestination } from "../../src/game/arcade/art";
import { audio } from "../../src/game/audio";
import { arcadeRecord, formatArcadeMetric, prerequisite, TOWN_DETAILS } from "../../src/game/arcade/records";
import type { ModeHost } from "../../src/game/kit/host";
import { ModeRegistry, type ModeScreen } from "../../src/game/kit/modes";
import { saveBest } from "../../src/game/road/ghost";
import { Vector3 } from "three";
import { Rides, type RideHost } from "../../src/game/rides/Rides";
import { NavGrid } from "../../src/game/nav";
import { RIDES } from "../../src/game/world/rides";
import { Colliders } from "../../src/game/world/util";
import { CameraRig } from "../../src/game/camera";
import { TABLE_X, TABLE_Z, TINA_HOME } from "../../src/game/billiards/table";
import { emptyPlayStats } from "../../src/state/playStats";
import { useStore } from "../../src/state/store";
import { type Progress } from "../../src/state/progress";
import { getInterior } from "../../src/game/world/interiors";
import { townCanvasDocument } from "../../tools/town-canvas-stub";

const oldSave = () => ({ sits: {} }) as Progress;

afterEach(() => { vi.unstubAllGlobals(); });

it("resolves two independent front approaches and leaves the table, host and exit clear", () => {
  vi.stubGlobal("document", townCanvasDocument());
  vi.stubGlobal("HTMLCanvasElement", class {});
  const room = getInterior("pool-hall")!;
  for (const id of ["road", "billiards"] as const) {
    const { x, z } = cabinetPose(id);
    expect(x).toBeLessThan(CABINETS[id].x);
    expect(cabinetNear(x, z)).toEqual({ id, distance: 0 });
    expect(cabinetNear(x, 2)).toBeNull();
    expect(room.colliders.blocked(x, z, 0.38)).toBe(false);
    const front = cabinetPoint(id, 0, 0.38);
    expect(room.colliders.blocked(front.x, front.z, 0.38)).toBe(true);
  }
  for (const [x, z] of [[0, 1.58], [1.55, 1.28], [0, 4.1]]) expect(cabinetNear(x, z)).toBeNull();
});

it.each([[390, 844], [390, 664], [844, 390], [1280, 800]])("frames the hall doorway at %i by %i", (w, h) => {
  const rig = new CameraRig(w / h);
  rig.mode = "interior";
  rig.interiorBounds = { w: 11, d: 10, cabinetCorner: true };
  rig.target.set(0, 0, 3.4); // The hall spawn is 1.6 m inside its open front.
  rig.cam.fov = rig.fovFor(w, h, false);
  rig.cam.updateProjectionMatrix();
  rig.snap();
  rig.update(1 / 60, Math.PI, false, true, true);
  rig.cam.updateMatrixWorld();
  const landmarks = [new Vector3(TINA_HOME.x, 1.7, TINA_HOME.z)];
  for (const x of [-TABLE_X, TABLE_X]) for (const z of [-TABLE_Z, TABLE_Z]) landmarks.push(new Vector3(x, 0.9, z));
  for (const x of [3.20 - 0.39, 4.20 + 0.39]) for (const y of [0, 2.34]) landmarks.push(new Vector3(x, y, 2.98));
  for (const point of landmarks) {
    const ndc = point.project(rig.cam);
    expect(Math.abs(ndc.x)).toBeLessThan(1);
    expect(Math.abs(ndc.y)).toBeLessThan(1);
  }
});

it("visits a reachable boat even when the beach lancha is offshore", () => {
  const colliders = new Colliders();
  const nav = new NavGrid(-30, -72, 30, -50, 1, colliders);
  const host = { colliders, nav, ambient: { rideBoxes: [] } } as unknown as RideHost;
  const rides = new Rides(host, { ...RIDES, cars: [] }, []);
  const beach = rides.find("playa")!;
  for (const id of ["playa", "muelle"]) {
    const step = rides.boatApproach(beach.home.x, beach.home.z + 3)!;
    expect(nav.free(nav.idx(step.x, step.z))).toBe(true);
    expect(rides.near(step.x, step.z)?.id).toBe(id);
    rides.resetPosition(rides.find(id)!, { x: 0, z: -120, rot: Math.PI });
  }
  expect(rides.boatApproach(beach.home.x, beach.home.z + 3)).toBeUndefined();
});

it("shows this town's titles and the current helper", () => {
  expect(CABINETS.road.title).toBe("Carretera del Desierto");
  expect(CABINETS.billiards.title).toBe("Billar");
  expect(TOWN_GAMES.billiards).toEqual(["loteria", "barista", "gym", "pool"]);
  for (const rows of Object.values(TOWN_GAMES)) {
    expect(new Set(rows).size).toBe(4);
    expect(rows.every((id) => TOWN_DETAILS[id].title && TOWN_DETAILS[id].place)).toBe(true);
  }
  expect(TOWN_DETAILS.pool.title).toBe("Juego de pelota en la alberca");
  expect(CABINETS.billiards.helper).toBe(HL === "lt" ? "Biliardas" : "Billiards");
});

it("keeps the number with the correctly inflected unit in this learner layer", () => {
  const lt = HL === "lt";
  const points = [0, 1, 2, 11, 21, 100];
  const units = lt ? ["taškų", "taškas", "taškai", "taškų", "taškas", "taškų"]
    : ["points", "point", "points", "points", "points", "points"];
  expect(points.map((n) => formatArcadeMetric("road", n))).toEqual(points.map((n, i) => n + "\u00a0" + units[i]));
  expect(formatArcadeMetric("billiards", 1)).toBe(lt ? "1\u00a0žaidimas" : "1\u00a0game");
  expect(formatArcadeMetric("barista", 2)).toBe(lt ? "2\u00a0pamainos" : "2\u00a0shifts");
  expect(formatArcadeMetric("surf", 11)).toBe(lt ? "11\u00a0bangų" : "11\u00a0waves");
  expect(formatArcadeMetric("pool", 2)).toBe(lt ? "2\u00a0perdavimai" : "2\u00a0passes");
  expect(formatArcadeMetric("photowalk", "2 / 12")).toBe("2 / 12");
});

it("reads separate Road and Sea bests, ignoring damaged ghosts and preserving a higher score", () => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => values.get(k), setItem: (k: string, v: string) => values.set(k, v) });
  const progress = oldSave();
  const town = "puerto-colibri";
  saveBest("maple-harbor", { points: 1000, frames: [] });
  const empty = HL === "lt" ? "Rezultato dar nėra" : "No score yet";
  expect(arcadeRecord("road", progress).value).toBe(empty);
  values.set("english-world-sea-v1:puerto-colibri", '{"points":9,"frames":[null]}');
  expect(arcadeRecord("sea", progress).value).toBe(empty);
  saveBest(town, { points: 300, frames: [] });
  saveBest(town, { points: 99, frames: [] }, undefined, undefined, "sea");
  expect(saveBest(town, { points: 200, frames: [] })).toBe(false);
  expect(arcadeRecord("road", progress).value).toBe(300);
  expect(arcadeRecord("sea", progress).value).toBe(99);
});

it("counts only distinct album finds, surf waves and native starts, including in an older save", () => {
  const p = oldSave();
  expect(arcadeRecord("barista", p).value).toBe(0);
  expect(arcadeRecord("pool", p).value).toBe(HL === "lt" ? "Rezultato dar nėra" : "No score yet");
  p.pool = { best: 8, rounds: 5, rulesHeard: true };
  p.play = { ...emptyPlayStats(), games: { billiards: 4, barista: 3, taxi: 2, pool: 12, loteria: 6 } };
  p.taxi = { nextRoute: 11 } as Progress["taxi"];
  p.surf = { waves: 7, seconds: 90 } as Progress["surf"];
  p.photoWalk = { status: "paused", found: [PHOTO_THINGS[1].id, PHOTO_THINGS[1].id, "unknown"] } as Progress["photoWalk"];
  const original = structuredClone(p);
  expect((["billiards", "barista", "taxi", "pool", "loteria", "surf", "photowalk"] as const).map((id) =>
    arcadeRecord(id, p).value)).toEqual([4, 3, 2, 8, 6, 7, `1 / ${PHOTO_THINGS.length}`]);
  expect(p).toEqual(original);
  expect(prerequisite("loteria", p)).toBeUndefined();
  expect(prerequisite("pool", p)).toMatch(/Vale/);
  expect(prerequisite("billiards", p)).toBeUndefined();
  expect(prerequisite("barista", p)).toMatch(/kavinėje|café/);
  for (const id of ["x09-alberca", "s72-cafe"]) p.sits[id] = { completions: 1 } as Progress["sits"][string];
  expect(prerequisite("pool", p)).toBeUndefined();
  expect(prerequisite("barista", p)).toBeUndefined();
});

describe("cabinet handoff", () => {
  function session(id: Cabinet) {
    let screen: ModeScreen | null = null;
    const modes = new ModeRegistry({ read: () => screen, set: (next) => { screen = next; } });
    let position = cabinetPose(id);
    let starts = 0, active = false;
    const host = { player: () => ({ root: { position } }), prepare() {}, canStart: () => true,
      entered: (id: string) => modes.entered(id),
      left: (id: string) => { modes.left(id); arcade.returnedFrom(id); } } as unknown as ModeHost;
    const room = { here: () => true, place: vi.fn((p) => { position = p; }), start: modes.start.bind(modes),
      refocus: vi.fn(), visit: vi.fn(), holdRadio: vi.fn() };
    const arcade = new ArcadeMode(host, room);
    modes.register(arcade);
    modes.register({ id, cleanScreen: "menu", get active() { return active; },
      start() { active = true; ++starts; host.entered(id); return true; },
      update() {}, input: () => false, exit() { active = false; host.left(id); }, dispose() {} });
    return { modes, arcade, room, screen: () => screen?.id, starts: () => starts };
  }

  it.each(["road", "billiards"] as const)("restores %s only for a cabinet start", (id) => {
    const { modes, arcade, room, screen, starts } = session(id);
    for (let n = 1; n <= 10; n++) {
      expect(modes.start("arcade")).toBe(true);
      arcade.action("play"); arcade.action("play");
      expect(screen()).toBe(id);
      expect(starts()).toBe(n);
      modes.exit();
      expect(room.place).toHaveBeenLastCalledWith(cabinetPose(id));
      expect(screen()).toBe("arcade");
      expect(useArcade.getState()).toMatchObject({ cabinet: id, page: "featured", playing: null });
      modes.exit();
      expect(room.holdRadio.mock.calls.slice(-2)).toEqual([[true], [false]]);
    }
    modes.start(id); modes.exit();
    expect(screen()).toBeUndefined();
    expect(room.place).toHaveBeenCalledTimes(10);
  });

  it.each(["road", "billiards"] as const)("browses every %s directory item without starting it", (id) => {
    const { modes, arcade, room, screen, starts } = session(id);
    for (const selected of TOWN_GAMES[id]) {
      modes.start("arcade"); arcade.action("list"); arcade.action("select", selected);
      arcade.action("back");
      expect(useArcade.getState()).toMatchObject({ page: "list", selected });
      arcade.action("select", selected);
      expect(room.visit).not.toHaveBeenCalledWith(selected);
      arcade.action("visit", selected); arcade.action("visit", selected);
      expect(room.visit).toHaveBeenLastCalledWith(selected);
      expect(screen()).toBeUndefined();
    }
    expect(starts()).toBe(0);
    expect(room.visit).toHaveBeenCalledTimes(4);
    expect(room.holdRadio).not.toHaveBeenCalled();
  });

  it("ticks once per adjacent notch or direct hotel selection without visiting", () => {
    const { modes, arcade, room, starts } = session("billiards");
    const sample = vi.spyOn(audio, "sample").mockReturnValue(true);
    const press = (key: string, repeat = false) => modes.input({ kind: "key", key, repeat, keys: new Set() });
    try {
      modes.start("arcade");
      expect(press("arrowdown")).toBe(true);
      expect(useArcade.getState()).toMatchObject({ page: "detail", selected: "loteria", selection: 1 });
      press("arrowdown", true);
      press("arrowup");
      expect(useArcade.getState().selection).toBe(1);
      press("arrowdown");
      expect(useArcade.getState()).toMatchObject({ selected: "barista", selection: 2 });
      press("arrowup");
      arcade.action("select", "pool");
      press("arrowdown");
      expect(useArcade.getState()).toMatchObject({ selected: "pool", selection: 4 });
      expect(sample.mock.calls).toEqual(Array.from({ length: 4 }, () => ["arcadeSelect", .30]));
      expect(room.visit).not.toHaveBeenCalled();
      expect(starts()).toBe(0);
      modes.exit();
    } finally {
      sample.mockRestore();
    }
  });

  it("browses Spanish rows one notch at a time and confirms Surf only once", () => {
    const { modes, arcade, room, screen, starts } = session("road");
    const sample = vi.spyOn(audio, "sample").mockReturnValue(true);
    try {
      modes.start("arcade");
      for (const selected of ["taxi", "sea", "surf"]) {
        expect(modes.input({ kind: "key", key: "arrowdown", repeat: false, keys: new Set() })).toBe(true);
        expect(useArcade.getState()).toMatchObject({ page: "detail", selected });
      }
      expect(room.visit).not.toHaveBeenCalled();
      arcade.action("confirm", "surf");
      arcade.action("confirm", "surf");
      expect(room.visit.mock.calls).toEqual([["surf"]]);
      expect(sample.mock.calls).toEqual(Array.from({ length: 3 }, () => ["arcadeSelect", .30]));
      expect(screen()).toBeUndefined();
      expect(starts()).toBe(0);
    } finally {
      sample.mockRestore();
    }
  });

  it("freezes the outgoing Billar count and highlights its own increment after a hotel preview", () => {
    const { modes, arcade, room, screen } = session("billiards");
    const saved = useStore.getState().progress;
    const plays = { ...emptyPlayStats(), games: { pool: 7, billiards: 0 } };
    try {
      useStore.setState({ progress: { ...saved, play: plays, pool: { best: 8, rounds: 5, rulesHeard: true } } });
      modes.start("arcade");
      arcade.action("select", "pool"); arcade.action("visit", "loteria");
      expect(screen()).toBe("arcade");
      arcade.action("play");
      expect(screen()).toBe("billiards");
      expect(room.visit).not.toHaveBeenCalled();
      useStore.setState({ progress: { ...saved, play: { ...plays, games: { pool: 7, billiards: 1 } },
        pool: { best: 11, rounds: 6, rulesHeard: true } } });
      expect(useArcade.getState()).toMatchObject({ handoff: "waiting", launchValue: 0, change: null });
      modes.exit();
      expect(useArcade.getState()).toMatchObject({ handoff: null, launchValue: null });
      expect(useArcade.getState().change).toEqual({ id: "billiards", previous: 0, value: 1, best: false });
      expect(arcadeRecord("pool", useStore.getState().progress).value).toBe(11);
      modes.exit();
    } finally {
      useStore.setState({ progress: saved });
    }
  });

  it("does not decorate a return with an unchanged Road best or the new Sea best", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => values.get(k), setItem: (k: string, v: string) => values.set(k, v) });
    const { modes, arcade } = session("road");
    saveBest("puerto-colibri", { points: 65, frames: [] });
    modes.start("arcade"); arcade.action("play");
    saveBest("puerto-colibri", { points: 137, frames: [] }, undefined, undefined, "sea");
    modes.exit();
    expect(useArcade.getState().change).toBeNull();
    arcade.action("play");
    saveBest("puerto-colibri", { points: 76, frames: [] });
    modes.exit();
    expect(useArcade.getState().change).toEqual({ id: "road", previous: 65, value: 76, best: true });
    modes.exit();
  });
});

it("paints Billar's cabinet rack and both layers of every town destination", () => {
  const fill = vi.fn();
  const ctx = townCanvasDocument().createElement().getContext() as unknown as CanvasRenderingContext2D;
  ctx.fill = fill;
  paintBilliardsPreview(ctx);
  expect(fill.mock.calls.length).toBeGreaterThanOrEqual(21); // Six pockets and a fifteen-ball rack.
  for (const id of Object.values(TOWN_GAMES).flat()) {
    for (const layer of ["scene", "prop"] as const) {
      fill.mockClear();
      paintDestination(ctx, id, layer);
      expect(fill, `${id} ${layer}`).toHaveBeenCalled();
    }
  }
});
