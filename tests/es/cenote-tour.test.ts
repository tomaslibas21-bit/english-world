import { Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { NPCS } from "../../src/content/npcs";
import { EDITION } from "../../src/edition";
import { loadSituation } from "../../src/content/situations/catalog";
import { CameraRig } from "../../src/game/camera";
import { CenoteAnimals } from "../../src/game/cenoteTour/animals";
import { CenoteTourEntry, type CenoteTourHost } from "../../src/game/cenoteTour/entry";
import { CenoteTourMode, FIRST_DECK_LINE, SNORKEL_FOV } from "../../src/game/cenoteTour/mode";
import { aimSwim, approachFocus, GAZE_LIMIT, swimAt, turtleAt, viewHalfWidth } from "../../src/game/cenoteTour/route";
import { useCenoteTour } from "../../src/game/cenoteTour/store";
import type { GameCharacter } from "../../src/game/characters";
import { Character } from "../../src/game/characters/Character";
import { ModeRegistry, type ModeScreen } from "../../src/game/kit/modes";
import { Undersea } from "../../src/game/rides/undersea";
import { BAY, FLOORS, floorY, POOLS, SEA_LEVEL, SHORE, waterY } from "../../src/game/water";
import { CENOTE_ROUTE } from "../../src/game/world/cenoteTour";
import { cenoteWalk, cenoteWater, type Part } from "../../src/game/world/mexican";
import { THEME } from "../../src/game/world/theme";
import { RIDES } from "../../src/game/world/rides";
import { WORLD } from "../../src/game/world/layout";
import { Colliders } from "../../src/game/world/util";
import { useCards } from "../../src/state/cards";
import { readPlayStats } from "../../src/state/playStats";
import { useStore } from "../../src/state/store";

const audio = vi.hoisted(() => ({ play: vi.fn(), cenoteEntry: vi.fn(), stop: vi.fn(), clipDuration: vi.fn<() => number | null>(() => null) }));
vi.mock("../../src/game/audio", () => ({ audio }));
const id = "x14-cenote";
const lt = EDITION.helper === "lt";
const savedAnswers: Record<string, [string, string]> = {
  see_yes: ["Yes, I see them.", "Taip, matau."],
  see_where: ["Where are they?", "Kur jos?"],
  see_one: ["I see one.", "Matau vieną."],
  see_two: ["I see two.", "Matau du."],
};
const route = CENOTE_ROUTE!;
beforeAll(() => loadSituation(id).then(() => undefined));
afterEach(() => { vi.clearAllMocks(); vi.unstubAllGlobals(); });
const tick = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const playCount = () => readPlayStats(useStore.getState().progress).games["cenote-tour"] ?? 0;

function character() {
  const root = new Group();
  const headJoint = new Group();
  headJoint.position.y = 1.7;
  root.add(headJoint);
  const ch: GameCharacter = {
    root, headJoint, joint: () => root, rightHand: new Group(), height: 1.7, anim: "idle", update: vi.fn(), talk: vi.fn(),
    setAnim: (anim) => { ch.anim = anim; },
  };
  return ch;
}

function hostFixture(guide: GameCharacter = character()) {
  let screen: ModeScreen | null = null;
  const modes = new ModeRegistry({ read: () => screen, set: (value) => { screen = value; } });
  const world = new Group(), player = character(), rig = new CameraRig(390 / 844);
  const dry = [-120.65, 0, -1.4] as const;
  guide.root.position.set(-122.4, 0, -1.4);
  guide.root.rotation.y = Math.PI / 2;
  let time = 0, paused = false, curtain = 0;
  const host = {
    player: () => player, guide: () => guide, rig, paused: () => paused,
    curtain: (amount: number) => { curtain = amount; }, canStart: () => true, time: () => time,
    entered: (mode: string) => modes.entered(mode), left: (mode: string) => modes.left(mode),
    place: (x: number, z: number, rot: number) => {
      player.root.position.set(x, floorY(x, z), z);
      player.root.rotation.y = rot;
      rig.mode = "follow";
    },
    dry: vi.fn(() => host.place(dry[0], dry[2], -Math.PI / 2)),
    failed: vi.fn(),
    add: (node: Group) => world.add(node),
  } as unknown as CenoteTourHost;
  return {
    host, modes, player, guide, world, dry, screen: () => screen, curtain: () => curtain,
    pause: (value: boolean) => { paused = value; },
    time: () => time,
    frames: async (count: number, w = 390, h = 844) => {
      for (let i = 0; i < count; i++) {
        time += 1 / 60;
        modes.update({ dt: 1 / 60, time, blocked: false, x: 0, y: 0, brake: false });
        rig.update(1 / 60, 0, false, true, false);
        modes.active?.frameStage?.(w, h);
        rig.cam.updateMatrixWorld();
        // Settle the same asynchronous play/expect handoff that runs between browser frames.
        await tick();
      }
    },
  };
}

it("keeps Inés's crown and waving hand inside the wide deck shots", async () => {
  const guide = new Character({ ...NPCS.ines.look, female: true });
  const f = hostFixture(guide);
  const entry = new CenoteTourEntry(f.host, id, async () => ({ CenoteTourMode }));
  const floors = FLOORS.length, pools = POOLS.length;
  const { x: poolX, z: poolZ } = THEME.cenote!;
  try {
    cenoteWalk(new Colliders(), poolX, poolZ, WORLD.minX);
    f.modes.register(entry);
    f.modes.event("cenote-tour", undefined);
    f.modes.launchQueued();
    await tick();
    await f.frames(Math.round(FIRST_DECK_LINE * 60));
    expect(guide.anim).toBe("wave");
    const rig = f.host.rig;
    const [x, z] = route.deck;
    expect(rig.stage?.pos.toArray()).toEqual([x, 2.39, z]);
    expect(rig.stage?.look.toArray()).toEqual([route.deckLook[0], 0.85, route.deckLook[2]]);
    const skin = guide["skin"]!;
    const vertex = new Vector3();
    for (let frame = 0; frame <= 48; frame += 6) {
      guide.root.updateMatrixWorld(true);
      for (const [w, h] of [[1280, 800], [1440, 900], [1920, 1080], [844, 390]]) {
        rig.resize(w, h, h === 390);
        entry.frameStage(w, h);
        rig.update(1 / 60, 0, false, true, false);
        rig.cam.updateMatrixWorld();
        expect(rig.stage?.look.toArray()).toEqual([route.deckLook[0], 1.45, route.deckLook[2]]);
        expect(new Vector3(...route.deckLook).project(rig.cam).y).toBeGreaterThan(-0.8);
        let top = -Infinity, edge = 0;
        for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
          skin.getVertexPosition(i, vertex).applyMatrix4(skin.matrixWorld).project(rig.cam);
          top = Math.max(top, vertex.y);
          edge = Math.max(edge, Math.abs(vertex.x));
        }
        const label = `${w}×${h}, wave frame ${frame}`;
        expect(top, label).toBeLessThan(0.9);
        expect(edge, label).toBeLessThan(0.95);
      }
      rig.resize(390, 844, false);
      await f.frames(6);
    }
    rig.resize(390, 664, false);
    entry.frameStage(390, 664);
    expect(rig.stage?.look.toArray()).toEqual([route.deckLook[0], 0.85, route.deckLook[2]]);
    expect(rig.stage?.shiftY).toBe(0.04);
  } finally {
    f.modes.exit();
    guide.dispose();
    FLOORS.length = floors;
    POOLS.length = pools;
  }
});

type Runtime = { CenoteTourMode: typeof CenoteTourMode };
function deferred() {
  let resolve!: (runtime: Runtime) => void, reject!: () => void;
  const promise = new Promise<Runtime>((yes, no) => { resolve = yes; reject = () => no(new Error("test load error")); });
  return { promise, resolve, reject };
}

describe("cenote tour ownership", () => {
  it("queues only the positive event, coalesces starts, discards stale loads and clears failed owners", async () => {
    const f = hostFixture(), first = deferred(), second = deferred(), third = deferred(), fourth = deferred();
    const load = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
      .mockReturnValueOnce(third.promise).mockReturnValueOnce(fourth.promise);
    const entry = new CenoteTourEntry(f.host, id, load);
    const count = playCount();
    f.modes.register(entry);
    expect(entry.snapshot()).toMatchObject({ state: "idle", animalCount: 0, run: 0 });
    expect(f.modes.offer(id)).toBeNull();
    f.modes.event("declined", { plan: "turtle_plan" });
    f.modes.launchQueued();
    expect(load).not.toHaveBeenCalled();
    expect(f.modes.start(entry.id)).toBe(false);
    const start = (plan?: string) => { f.modes.event("cenote-tour", { plan }); f.modes.launchQueued(); };
    expect(entry.event("cenote-tour", { plan: "fish_plan" })).toBe("fish_plan");
    expect(entry.event("cenote-tour", { plan: "turtle_plan" })).toBe("turtle_plan");
    expect(entry.event("cenote-tour", { plan: "invalid" })).toBe("board");
    start("turtle_plan"); start(); f.modes.launchQueued();
    expect(entry.snapshot()).toMatchObject({ state: "loading", animalCount: 0, run: 1 });
    expect(f.screen()).toMatchObject({ id: "cenote-tour" });
    expect(load).toHaveBeenCalledTimes(1);
    expect(f.modes.input({ kind: "key", key: "escape", repeat: false, keys: new Set() })).toBe(true);
    expect(f.modes.active).toBeNull();
    start();
    first.resolve({ CenoteTourMode });
    await tick();
    expect(entry.snapshot()).toMatchObject({ state: "loading", run: 2 });
    second.reject();
    await tick();
    expect(f.host.failed).toHaveBeenCalledOnce();
    expect(entry.snapshot()).toMatchObject({ state: "idle", lastExit: "failed" });
    expect(f.screen()).toBeNull();

    start();
    class BrokenMode extends CenoteTourMode { start() { throw new Error("test stage error"); } }
    third.resolve({ CenoteTourMode: BrokenMode });
    await tick();
    expect(f.host.failed).toHaveBeenCalledTimes(2);
    expect(f.modes.engaged).toBe(false);

    start();
    f.modes.dispose();
    fourth.resolve({ CenoteTourMode });
    await tick();
    expect(f.host.failed).toHaveBeenCalledTimes(2);
    expect(entry.snapshot()).toMatchObject({ state: "idle", lastExit: "left", run: 4 });
    expect(f.player.root.position.toArray()).toEqual(f.dry);
    expect(f.screen()).toBeNull();
    expect(f.modes.hasQueued).toBe(false);
    expect(playCount()).toBe(count);
  });

  it("cancels a fade and a pending recording without letting late callbacks resume the tour", async () => {
    const f = hostFixture(), entry = new CenoteTourEntry(f.host, id, async () => ({ CenoteTourMode }));
    f.modes.register(entry);
    const start = () => { f.modes.event("cenote-tour", undefined); f.modes.launchQueued(); };
    start();
    await tick();
    await f.frames(10);
    expect(f.curtain()).toBeGreaterThan(0);
    f.modes.exit(true);
    await f.frames(30);
    expect(f.curtain()).toBe(0);
    expect(f.player.root.position.toArray()).toEqual(f.dry);

    let settle!: (ok: boolean) => void;
    audio.clipDuration.mockReturnValue(2.5);
    audio.play.mockImplementation(() => new Promise<boolean>((resolve) => { settle = resolve; }));
    try {
      start();
      await tick();
      const onset = Math.round(FIRST_DECK_LINE * 60);
      await f.frames(onset - 1);
      expect(entry.snapshot().lineKey).toBeNull();
      await f.frames(1);
      expect(entry.snapshot().lineKey).toBe("ct_fresh");
      expect(FIRST_DECK_LINE - 0.3).toBeCloseTo(2);
      await f.frames(6 * 60 - onset);
      expect(audio.play).toHaveBeenCalledWith(expect.any(String), 1, expect.any(String),
        expect.objectContaining({ optional: true, recordingOnly: true }));
      f.modes.dispose();
      expect(audio.stop).toHaveBeenCalledOnce();
      settle(true);
      await f.frames(120);
      expect(entry.snapshot()).toMatchObject({ state: "idle", lastExit: "left", lineKey: null, animalCount: 0 });
      expect(f.guide.root.position.toArray()).toEqual([-122.4, 0, -1.4]);
      expect(f.player.root.visible).toBe(true);
    } finally {
      audio.clipDuration.mockReturnValue(null);
      audio.play.mockReset();
    }
  });

  it("starts the walk after the recording and a quiet beat, then fades as soon as the walk line ends", async () => {
    const f = hostFixture(), entry = new CenoteTourEntry(f.host, id, async () => ({ CenoteTourMode }));
    const settings = useStore.getState().settings;
    useStore.setState({ settings: { ...settings, volume: 1 } });
    const endings: (() => void)[] = [];
    audio.clipDuration.mockReturnValue(10);
    audio.play.mockImplementation(() => new Promise<boolean>((resolve) => endings.push(() => resolve(true))));
    try {
      f.modes.register(entry);
      f.modes.event("cenote-tour", undefined);
      f.modes.launchQueued();
      await tick();
      await f.frames(8 * 60);
      expect(entry.snapshot()).toMatchObject({ state: "deck", lineKey: "ct_fresh" });
      const freshEnd = f.time();
      endings[0]();
      await tick();
      await f.frames(45);
      expect(entry.snapshot().lineKey).toBe("ct_fresh");
      await f.frames(11);
      expect(entry.snapshot()).toMatchObject({ state: "transit", lineKey: "ct_walk" });
      expect(f.time() - freshEnd).toBeCloseTo(0.93, 1);
      expect(f.guide.watch).toMatchObject({ x: route.shore[0], z: route.shore[1] });
      await f.frames(3 * 60);
      expect(entry.snapshot().lineKey).toBe("ct_walk");
      expect(f.curtain()).toBe(0);
      endings[1]();
      await tick();
      await f.frames(8);
      expect(f.curtain()).toBeGreaterThan(0);
      expect(entry.snapshot().lineKey).toBe("ct_walk");
      await f.frames(13);
      expect(entry.snapshot().lineKey).toBeNull();
    } finally {
      f.modes.dispose();
      audio.clipDuration.mockReturnValue(null);
      audio.play.mockReset();
      useStore.setState({ settings });
    }
  });

  it.each([["see_yes", "see_two", "ct_together", "ct_pair"], ["see_where", "see_one", "ct_ahead", "ct_second"]])(
    "plays both observations at 60 Hz with %s and %s, then restores the same dry pose",
    async (fishAnswer, turtleAnswer, fishAck, turtleAck) => {
      const f = hostFixture();
      const entry = new CenoteTourEntry(f.host, id, async () => ({ CenoteTourMode }));
      const count = playCount();
      useStore.setState({ settings: { ...useStore.getState().settings, volume: 1 } });
      f.modes.register(entry);
      const plan = turtleAnswer === "see_one" ? "turtle_plan" : "fish_plan";
      f.modes.event("cenote-tour", { plan });
      f.modes.launchQueued();
      await tick();
      expect(entry.snapshot().plan).toBe(plan);
      expect(playCount()).toBe(count + 1);
      expect(entry.snapshot()).toMatchObject({ state: "deck", animalCount: 0 });
      const onset = Math.round(FIRST_DECK_LINE * 60);
      await f.frames(onset - 1);
      expect(entry.snapshot().lineKey).toBeNull();
      await f.frames(1);
      expect(entry.snapshot().lineKey).toBe("ct_fresh");
      expect(FIRST_DECK_LINE - 0.3).toBeCloseTo(2);
      for (let i = 0; entry.snapshot().lineKey !== "ct_walk" && i < 360; i++) await f.frames(1);
      expect(entry.snapshot()).toMatchObject({ state: "transit", stopIndex: -1, lineKey: "ct_walk", animalCount: 0 });
      expect(f.guide.watch).toMatchObject({ x: route.shore[0], z: route.shore[1] });
      f.pause(true);
      await f.frames(60);
      expect(entry.snapshot().lineKey).toBe("ct_walk");
      expect(audio.cenoteEntry).not.toHaveBeenCalled();
      f.pause(false);
      for (let i = 0; entry.snapshot().lineKey !== "ct_fish" && i < 720; i++) await f.frames(1);
      expect(audio.cenoteEntry).toHaveBeenCalledOnce();
      expect(entry.snapshot()).toMatchObject({ state: "swim", lineKey: "ct_fish", viewer: { submerged: true } });
      await f.frames(18 * 60);
      const fish = entry.snapshot();
      expect(fish).toMatchObject({ state: "turn", stopIndex: 1, elapsed: 42, lineKey: "ct_see" });
      expect(useCenoteTour.getState().line?.sentence).toMatchObject({
        en: "¿Ve los peces?", nat: lt ? "Ar matote žuvis?" : "Can you see the fish?",
      });
      expect(useCenoteTour.getState().line?.sentence.units[0].lt).toBe(lt ? "Ar matote" : "Do-you-see");
      expect(fish.animals).toHaveLength(12);
      expect(fish.animals.every(({ species }) => species === "fish")).toBe(true);
      await f.frames(60);
      expect(entry.snapshot().elapsed).toBe(42);
      const before = entry.snapshot().viewer!;
      const arrow = (key: string, repeat = false) => f.modes.input({ kind: "key", key, repeat, keys: new Set() });
      for (let i = 0; i < 10; i++) expect(arrow("arrowleft", i > 0)).toBe(true);
      await f.frames(40);
      expect(entry.snapshot().gaze).toBeCloseTo(GAZE_LIMIT, 4);
      expect(entry.snapshot().viewer).toMatchObject({ x: before.x, z: before.z });
      expect(entry.snapshot().elapsed).toBe(42);
      entry.action("look", "-200");
      await f.frames(40);
      expect(entry.snapshot().gaze).toBeCloseTo(-GAZE_LIMIT, 4);
      entry.action("look", "8");
      await f.frames(40);
      const movedFish = entry.snapshot().animals;
      expect(movedFish.map(({ id }) => id)).toEqual(fish.animals.map(({ id }) => id));
      expect(Math.hypot(movedFish[0].x - fish.animals[0].x, movedFish[0].z - fish.animals[0].z)).toBeGreaterThan(0.025);
      for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
        f.host.rig.resize(w, h, h === 390);
        await f.frames(4, w, h);
        for (const { screen } of entry.snapshot().animals) {
          expect(screen.left).toBeGreaterThan(4 / w);
          expect(screen.right).toBeLessThan(1 - 4 / w);
          expect(screen.top).toBeGreaterThan(4 / h);
          // The guide card takes at most 36dvh at the unanswered observation.
          expect(screen.bottom).toBeLessThan(0.64 - 12 / h);
        }
      }
      f.host.rig.resize(390, 844, false);
      f.pause(true);
      await f.frames(10);
      expect(entry.snapshot().elapsed).toBe(42);
      f.pause(false);
      await f.frames(1);
      entry.action("choose", fishAnswer);
      await f.frames(75);
      expect(entry.snapshot().lineKey).toBe(fishAck);
      const ack = useCenoteTour.getState().answer;
      expect(ack?.key).toBe(fishAnswer);
      await f.frames(23 * 60);
      expect(entry.snapshot()).toMatchObject({ state: "turn", stopIndex: 2, elapsed: 62, lineKey: "ct_howmany" });
      const turtles = entry.snapshot().animals;
      expect(turtles).toHaveLength(2);
      expect(turtles.every(({ species }) => species === "turtle")).toBe(true);
      await f.frames(60);
      const movedTurtles = entry.snapshot().animals;
      expect(movedTurtles.map(({ id }) => id)).toEqual(turtles.map(({ id }) => id));
      for (const [i, turtle] of turtles.entries())
        expect(Math.hypot(movedTurtles[i].x - turtle.x, movedTurtles[i].z - turtle.z)).toBeGreaterThan(0.025);
      entry.action("choose", turtleAnswer);
      await f.frames(75);
      expect(entry.snapshot().lineKey).toBe(turtleAck);
      expect(entry.snapshot().secondPass).toBe(turtleAnswer === "see_one");
      expect(entry.snapshot().animals).toHaveLength(2);
      expect(audio.cenoteEntry).toHaveBeenCalledOnce();
      const countAnswer = useCenoteTour.getState().answer;
      expect(countAnswer?.key).toBe(turtleAnswer);
      await f.frames(17 * 60);
      expect(entry.snapshot()).toMatchObject({ state: "idle", lastExit: "finished", elapsed: 76, animalCount: 0 });
      expect(f.player.root.visible).toBe(true);
      expect(f.host.rig.stage).toBeNull();
      expect(f.host.rig.mode).toBe("follow");
      expect(f.world.children).toHaveLength(0);
      expect(f.player.root.position.toArray()).toEqual(f.dry);
      expect(f.guide.root.position.toArray()).toEqual([-122.4, 0, -1.4]);
      expect(f.curtain()).toBe(0);
      expect(f.screen()).toBeNull();
      expect(playCount()).toBe(count + 1);
      expect(audio.play).not.toHaveBeenCalled();
      for (const line of [ack!, countAnswer!])
        expect(useCards.getState().cards).toContainEqual(expect.objectContaining({
          en: line.sentence.en, lt: savedAnswers[line.key][lt ? 1 : 0], situationId: id,
        }));

      f.modes.event("cenote-tour", undefined);
      f.modes.launchQueued();
      await tick();
      expect(entry.snapshot().plan).toBeNull();
      await f.frames(36 * 60);
      expect(useCenoteTour.getState().choices).toHaveLength(2);
      f.modes.exit(true);
      await f.frames(120);
      expect(entry.snapshot()).toMatchObject({ state: "idle", lastExit: "left", animalCount: 0 });
      expect(f.world.children).toHaveLength(0);
      expect(useCenoteTour.getState()).toMatchObject({ line: null, answer: null, choices: [], mic: { status: "off" } });
      expect(f.player.root.position.toArray()).toEqual(f.dry);
      expect(playCount()).toBe(count + 2);
    },
  );
});

describe("cenote tour route and meshes", () => {
  it("covers the original rim once, from the bathing steps to the deep water under the mouth", () => {
    const { x, z } = THEME.cenote!, parts: Part[] = [];
    cenoteWater(parts, x, z);
    const material = new MeshBasicMaterial();
    const faces = parts.map(([geometry, color]) => Object.assign(new Mesh(geometry, material), { name: String(color) }));
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    const at = (dx: number, dz: number) => {
      ray.ray.origin.set(x + dx, 1, z + dz);
      return ray.intersectObjects(faces, false);
    };
    try {
      let area = 0, triangles = 0;
      for (const { geometry } of faces) {
        const pos = geometry.attributes.position, index = geometry.index;
        const count = index?.count ?? pos.count;
        for (let i = 0; i < count; i += 3) {
          const [a, b, c] = [i, i + 1, i + 2].map(k => index?.getX(k) ?? k);
          const twiceArea = (pos.getZ(b) - pos.getZ(a)) * (pos.getX(c) - pos.getX(a))
            - (pos.getX(b) - pos.getX(a)) * (pos.getZ(c) - pos.getZ(a));
          expect(twiceArea).toBeGreaterThan(0);
          area += twiceArea / 2;
        }
        triangles += count / 3;
      }
      expect(area).toBeCloseTo(36 * 6.5 ** 2 * Math.sin(Math.PI / 18) / 2, 3);
      expect(triangles - 186).toBe(-2);
      for (const [dx, dz, color] of [
        [3.075, 0, "#88C6B9"], [2.938, 0, "#C2E1D2"],
        [-0.865, 2.25, "#C2E1D2"], [-0.98, 2.25, "#63ABA4"],
        [-0.31, 0.18, "#63ABA4"], [-4.8, 0.23, "#216C72"],
      ] as const) {
        const hits = at(dx, dz);
        expect(hits).toHaveLength(1);
        expect(hits[0].point.y).toBeCloseTo(0.04, 6);
        expect(hits[0].object.name).toBe(color);
      }
      for (let sector = 0; sector < 36; sector++) {
        const a = (sector + 0.43) * Math.PI / 18;
        for (const r of [0.5, 2.7, 4.5, 5.9, 6.45]) {
          const hits = at(r * Math.cos(a), r * Math.sin(a));
          expect(hits).toHaveLength(1);
          expect(hits[0].point.y).toBeGreaterThanOrEqual(0.03 - 1e-6);
          expect(hits[0].point.y).toBeLessThanOrEqual(0.04 + 1e-6);
        }
        expect(at(6.51 * Math.cos(a), 6.51 * Math.sin(a))).toHaveLength(0);
      }
    } finally {
      for (const [geometry] of parts) geometry.dispose();
      material.dispose();
    }
  });

  it("keeps the moving envelopes clear of the real bay, seeded reef and wave extremes", () => {
    expect(route).not.toBeNull();
    const world = new Group(), animals = new CenoteAnimals(route), undersea = new Undersea(RIDES.deep, RIDES.rocks);
    const eye = new Vector3(), aim = new Vector3(), target = new Vector3();
    const camera = new PerspectiveCamera(82, 390 / 844, 0.1, 260);
    world.add(animals.group, undersea.group);
    undersea.update(0, 0, true, eye, 0, SEA_LEVEL);
    const reef = (undersea.group.getObjectByName("seabed-things") as Mesh).geometry.attributes.position;
    const localReef: [number, number, number][] = [];
    for (let i = 0; i < reef.count; i++) {
      const x = reef.getX(i), z = reef.getZ(i);
      if (x > -69 && x < -54 && z > -110 && z < -97) localReef.push([x, reef.getY(i), z]);
    }
    expect(animals.design.draws).toBe(4);
    expect(animals.design.triangles).toBeLessThanOrEqual(2500);
    const count = { fish: 0, turtle: 0 };
    let gapAbove = Infinity, gapBelow = Infinity, turtleGap = Infinity, fishGap = Infinity, schoolDiameter = 0, reefGap = Infinity;
    try {
      for (let n = 0; n <= 1400; n++) {
        const elapsed = 22 + (n % 101) * 0.5, time = n * 0.32;
        const surface = swimAt(route, elapsed, time, eye);
        expect(surface).toBe(waterY(eye.x, eye.z, time));
        expect(eye.y).toBeGreaterThanOrEqual(floorY(eye.x, eye.z) + 0.45);
        if (elapsed <= 68) expect(eye.y).toBeLessThanOrEqual(surface - 0.2);
        aimSwim(route, elapsed, time, time, eye, aim, target);
        camera.position.copy(eye);
        camera.lookAt(aim);
        camera.updateMatrixWorld();
        animals.update(eye.y < surface, time, time, eye, elapsed);
        const active = animals.inspect(camera, time);
        if (active[0]?.species === "fish") {
          for (let a = 0; a < route.fish.count; a++) for (let b = a + 1; b < route.fish.count; b++) {
            const first = active[a], other = active[b];
            const dx = first.x - other.x, dz = first.z - other.z;
            fishGap = Math.min(fishGap, Math.hypot(dx, dz) - first.radius - other.radius);
            schoolDiameter = Math.max(schoolDiameter, Math.hypot(dx, first.y - other.y, dz));
          }
        }
        const pair = active.filter(({ species }) => species === "turtle");
        if (pair.length === 2) {
          const [a, b] = pair;
          turtleGap = Math.min(turtleGap, Math.hypot(a.x - b.x, a.z - b.z) - a.radius - b.radius);
        }
        for (const a of active) {
          count[a.species]++;
          expect(a.x - a.radius).toBeGreaterThan(BAY.x0);
          expect(a.x + a.radius).toBeLessThan(BAY.x1);
          expect(a.z - a.radius).toBeGreaterThan(BAY.z0);
          expect(a.z + a.radius).toBeLessThan(SHORE.limit);
          for (const [x, z, r] of RIDES.rocks) expect(Math.hypot(a.x - x, a.z - z) - a.radius).toBeGreaterThan(r);
          for (let direction = 0; direction < Math.PI * 2; direction += Math.PI / 4) {
            const x = a.x + Math.cos(direction) * a.radius, z = a.z + Math.sin(direction) * a.radius;
            gapAbove = Math.min(gapAbove, waterY(x, z, time)! - a.top);
            gapBelow = Math.min(gapBelow, a.bottom - floorY(x, z));
          }
          // The reef's largest scattering meshes in this corridor are < 3 m across.
          for (const [x, y, z] of localReef) {
            if (Math.hypot(x - a.x, z - a.z) <= a.radius + 3) reefGap = Math.min(reefGap, a.bottom - y);
          }
        }
      }
      expect(count.fish).toBeGreaterThan(7500);
      expect(count.turtle).toBeGreaterThan(1200);
      expect(gapAbove).toBeGreaterThanOrEqual(0.12);
      expect(gapBelow).toBeGreaterThanOrEqual(1.55);
      expect(turtleGap).toBeGreaterThan(0);
      expect(fishGap).toBeGreaterThan(0);
      expect(schoolDiameter).toBeLessThan(1.45);
      expect(reefGap).toBeGreaterThanOrEqual(0.15);
      console.log({ ...animals.design, count, gapAbove, gapBelow, turtleGap, reefGap });
    } finally {
      animals.dispose();
      undersea.dispose();
    }
    expect(world.children).toHaveLength(0);
  }, 15_000);
  it.each([[390, 844, SNORKEL_FOV.portrait], [1280, 800, SNORKEL_FOV.wide]])("keeps the turtle silhouettes clear of the caption at %s×%s", (w, h, fov) => {
    const world = new Group(), animals = new CenoteAnimals(route);
    const eye = new Vector3(), aim = new Vector3(), target = new Vector3();
    const camera = new PerspectiveCamera(fov, w / h, 0.1, 260);
    camera.setViewOffset(w, h, 0, h * 0.15, w, h);
    world.add(animals.group);
    let left = 1, right = 0, top = 1, bottom = 0, overlap = 0;
    try {
      for (let n = 0; n <= 4370; n += 4) {
        const t = n / 10;
        swimAt(route, 58, t, eye);
        aimSwim(route, 58, t, t, eye, aim, target);
        camera.position.copy(eye);
        camera.lookAt(aim);
        camera.updateMatrixWorld();
        animals.update(true, t, t, eye, 58);
        const turtles = animals.inspect(camera, t).filter(({ species }) => species === "turtle");
        expect(turtles).toHaveLength(2);
        const [a, b] = turtles.map(({ screen }) => screen);
        left = Math.min(left, a.left, b.left);
        right = Math.max(right, a.right, b.right);
        top = Math.min(top, a.top, b.top);
        bottom = Math.max(bottom, a.bottom, b.bottom);
        overlap = Math.max(overlap, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      }
      console.log({ w, h, left, right, top, bottom, overlap });
      expect(left).toBeGreaterThan(0.12);
      expect(right).toBeLessThan(0.88);
      expect(top).toBeGreaterThan(0.22);
      expect(bottom).toBeLessThan(0.54);
      expect(overlap).toBe(0);
    } finally {
      animals.dispose();
    }
  });

});

it("seeds independent fish motion and eases occasional turns", () => {
  const first = new CenoteAnimals(route);
  const replay = new CenoteAnimals(route);
  vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
  const calm = new CenoteAnimals(route);
  const eye = new Vector3(route.fish.center[0], 0, route.fish.center[1]);
  const body = new Matrix4(), tail = new Matrix4();
  const mesh = (school: CenoteAnimals, name: string) => school.group.getObjectByName(name) as InstancedMesh;
  const pose = (school: CenoteAnimals, i: number) => {
    mesh(school, "cenote-fish").getMatrixAt(i, body);
    mesh(school, "cenote-fish-tails").getMatrixAt(i, tail);
    const e = body.elements;
    const yaw = Math.atan2(e[8], e[10]);
    const tailYaw = Math.atan2(tail.elements[8], tail.elements[10]);
    return { x: e[12], z: e[14], yaw, beat: angleBetween(yaw, tailYaw) };
  };
  const angleBetween = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  let offset = 0;
  let previous: ReturnType<typeof pose>[] = [];
  try {
    for (let frame = 0; frame <= 270; frame++) {
      const time = frame / 30;
      first.update(true, time, time, eye, 25);
      calm.update(true, time, time, eye, 25);
      const poses = Array.from({ length: route.fish.count }, (_, i) => pose(first, i));
      if (frame === 0) expect(new Set(poses.map(({ beat }) => beat.toFixed(3))).size).toBeGreaterThan(8);
      else for (let i = 0; i < poses.length; i++) {
        expect(Math.abs(angleBetween(previous[i].yaw, poses[i].yaw))).toBeLessThan(0.2);
        offset = Math.max(offset, Math.abs(angleBetween(pose(calm, i).yaw, poses[i].yaw)));
      }
      previous = poses;
    }
    expect(offset).toBeGreaterThan(0.5); // a turn is apparent within the first nine seconds
    replay.update(true, 9, 9, eye, 25);
    expect(Array.from({ length: route.fish.count }, (_, i) => pose(replay, i))).toEqual(previous);
  } finally {
    first.dispose();
    replay.dispose();
    calm.dispose();
  }
});

it("brings only the chosen species closer and preserves the observation poses", () => {
  for (const [plan, at, stop, center] of [
    ["fish_plan", 30, 32, route.fish.center],
    ["turtle_plan", 50, 52, route.turtles.center],
  ] as const) {
    const plain = new Vector3(), close = new Vector3();
    const subject = new Vector3(center[0], 0, center[1]);
    swimAt(route, at, 0, plain);
    swimAt(route, at, 0, close, plan, approachFocus(at, plan));
    const distance = (p: Vector3) => Math.hypot(p.x - subject.x, p.z - subject.z);
    expect(distance(plain) / distance(close)).toBeCloseTo(plan === "fish_plan" ? 1.166 : 1.126, 2);
    expect(approachFocus(stop, plan)).toBe(0);
  }
});

it("uses the second turtle's path for the closer acknowledgment while keeping both animals apart", () => {
  const first = new Vector3(), base = new Vector3(), closer = new Vector3();
  for (let time = 0; time < 60; time += 0.25) {
    turtleAt(route, time, time, 0, first, 1);
    turtleAt(route, time, time, 1, base);
    turtleAt(route, time, time, 1, closer, 1);
    expect(closer.x).toBeCloseTo(base.x - 0.62);
    expect(Math.abs(closer.z - first.z)).toBeGreaterThan(1.3);
    expect(closer.y).toBeGreaterThan(base.y - 0.02);
  }
});

it("keeps both full turtles in portrait and wide shots throughout the count and the closer pass", () => {
  const fauna = new CenoteAnimals(route), scene = new Group();
  scene.add(fauna.group);
  const eye = new Vector3(), look = new Vector3(), target = new Vector3();
  try {
    for (const [w, h] of [[390, 844], [1280, 800]]) {
      const fov = w < h ? SNORKEL_FOV.portrait : SNORKEL_FOV.wide;
      const camera = new PerspectiveCamera(fov, w / h, 0.1, 260);
      camera.setViewOffset(w, h, 0, h * 0.15, w, h);
      for (let t = 35; t <= 105; t += 0.5) {
        swimAt(route, 62, t, eye);
        for (const reaction of [0, 0.5, 1]) for (const gaze of [-GAZE_LIMIT, 0, GAZE_LIMIT]) {
          aimSwim(route, 62, t, t, eye, look, target, reaction, gaze, viewHalfWidth(fov, w / h));
          camera.position.copy(eye);
          camera.lookAt(look);
          camera.updateMatrixWorld();
          fauna.update(true, t, t, eye, 62, reaction);
          const [a, b] = fauna.inspect(camera, t).map(({ screen }) => screen);
          const label = `${w}×${h}, t=${t}, pass=${reaction}, gaze=${gaze}`;
          for (const bounds of [a, b]) {
            expect(bounds.left, label).toBeGreaterThan(4 / w);
            expect(bounds.right, label).toBeLessThan(1 - 4 / w);
            expect(bounds.top, label).toBeGreaterThan(4 / h);
            expect(bounds.bottom, label).toBeLessThan((reaction ? 0.54 : 0.64) - 12 / h);
          }
          expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, label).toBe(true);
        }
      }
    }
  } finally { fauna.dispose(); }
});

it.each([[390, 844, SNORKEL_FOV.portrait], [1280, 800, SNORKEL_FOV.wide]])(
  "increases the projected size of the chosen wildlife at %s×%s", (w, h, fov) => {
    const fauna = new CenoteAnimals(route), scene = new Group();
    scene.add(fauna.group);
    const camera = new PerspectiveCamera(fov, w / h, 0.1, 260);
    camera.setViewOffset(w, h, 0, h * 0.15, w, h);
    const eye = new Vector3(), aim = new Vector3(), target = new Vector3();
    const gain = (at: number, time: number, species: string, plan: "fish_plan" | "turtle_plan") => {
      const measure = (focus: number) => {
        swimAt(route, at, time, eye, plan, focus);
        aimSwim(route, at, time, time, eye, aim, target);
        camera.position.copy(eye);
        camera.lookAt(aim);
        camera.updateMatrixWorld();
        fauna.update(true, time, time, eye, at);
        return fauna.inspect(camera, time).filter((animal) => animal.species === species);
      };
      const base = measure(0), close = measure(1);
      expect(base.length).toBeGreaterThan(0);
      const scale = ({ screen }: typeof base[number]) => Math.hypot((screen.right - screen.left) * w, (screen.bottom - screen.top) * h);
      return close.reduce((sum, a, i) => sum + scale(a) / scale(base[i]), 0) / close.length;
    };
    try {
      for (const [at, species, plan] of [[30, "fish", "fish_plan"], [50, "turtle", "turtle_plan"]] as const) {
        const sizes = species === "fish"
          ? Array.from({ length: 13 }, (_, i) => gain(at, at - 18.4 - 0.1 * i, species, plan))
          : Array.from({ length: 53 }, (_, i) => gain(at, 31 + 0.25 * i, species, plan));
        const median = sizes.sort((a, b) => a - b)[Math.floor(sizes.length / 2)];
        expect(sizes[0], species).toBeGreaterThanOrEqual(1.10);
        expect(sizes.at(-1), species).toBeLessThanOrEqual(1.15);
        expect(median, species).toBeGreaterThan(1.11);
      }
    } finally { fauna.dispose(); }
  },
);
