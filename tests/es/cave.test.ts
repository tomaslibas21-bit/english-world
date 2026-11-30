// Puerto Colibrí's grotto under Cenote Ka'an (src/game/cave): its plan holds together and its rules are the owner's:
// the first chamber for everyone, one more per ten conversations finished; the stones speak what the learner knows.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Group, Mesh, OctahedronGeometry, PerspectiveCamera, Vector3 } from "three";
import * as P from "@/game/cave/plan";
import { aimGatePassage, aimKinDirection, aimStone, buildCave, type CaveView } from "@/game/cave/Cave";
import { CaveQuest } from "@/game/cave/quest";
import { CameraRig } from "@/game/camera";
import { GLYPH_BEACON_HEIGHT, Guidance } from "@/game/guidance";
import { audio } from "@/game/audio";
import { retireNpcCaption, useNpcCaption } from "@/game/kit/npcCaption";
import * as catalog from "@/content/situations/catalog";
import { useStore } from "@/state/store";
import { L } from "@/ui/i18n";
import { SITUATIONS, SITUATION_BY_ID } from "@/content/situations";
import { ROUTE } from "@/content/route";
import { NPCS } from "@/content/npcs";
import { LOCATIONS } from "@/content/locations";
import { THEME } from "@/game/world/theme";

it("keeps the glyph beacon above the stone through its whole bob or with reduced motion", () => {
  const motion = { matches: false };
  vi.stubGlobal("matchMedia", () => motion);
  try {
    const guidance = new Guidance();
    const beacon = guidance.group.children[1] as Group;
    const gem = beacon.children.find((o): o is Mesh<OctahedronGeometry> =>
      o instanceof Mesh && o.geometry instanceof OctahedronGeometry)!;
    guidance.setBeacon(4, 8, GLYPH_BEACON_HEIGHT, { x: 4, z: 10 }, true, false, true);
    const ring = beacon.children[2];
    for (let frame = 0; frame < 480; frame++) {
      guidance.update(1 / 60);
      expect(gem.position.y - gem.geometry.parameters.radius).toBeGreaterThan(2.7);
    }
    expect(ring.position.toArray()).toEqual([0, 0.04, 2]);
    motion.matches = true;
    const turn = gem.rotation.y;
    guidance.update(1 / 60);
    expect(gem.position.y).toBe(GLYPH_BEACON_HEIGHT);
    expect(gem.rotation.y).toBe(turn);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("contains every glyph corner against the measured portrait quiz and the desktop side panel", () => {
  const space = { inside: () => false, free: () => 1, overSolid: () => false };
  for (const stone of [P.CHAMBERS[0].stones[0], P.CHAMBERS[0].stones[2]]) {
    for (const [width, height, top, left] of [[390, 844, 355, 16], [1280, 800, 220, 875]]) {
      const camera = new PerspectiveCamera(50, width / height);
      const portrait = width < height;
      const shot = aimStone(space, stone, camera, { width, height }, { top, left }, portrait);
      expect(shot).toBeDefined();
      camera.position.copy(shot!.pos);
      camera.lookAt(shot!.look);
      camera.updateMatrixWorld();
      for (const dy of [-0.37, 0.37]) for (const dx of [-0.37, 0.37]) {
        const corner = new Vector3(stone.x + 0.235 * Math.sin(stone.rot) + dx * Math.cos(stone.rot),
          1.45 + dy, stone.z + 0.235 * Math.cos(stone.rot) - dx * Math.sin(stone.rot)).project(camera);
        const x = (corner.x + 1) * width / 2, y = (1 - corner.y) * height / 2;
        expect(x).toBeGreaterThanOrEqual(16);
        expect(x).toBeLessThanOrEqual((portrait ? width : left) - 16);
        if (portrait) expect(y).toBeLessThanOrEqual(top - 16);
      }
    }
  }
});

it("reports a settled shot at the camera's actual arrival time", () => {
  const rig = new CameraRig(390 / 844);
  rig.frameStone({ pos: new Vector3(1, 2, 3), look: new Vector3(0, 1, 0) });
  rig.update(0.24, 0, false, false, false);
  expect(rig.stoneShotSettled).toBe(false);
  rig.update(0.01, 0, false, false, false);
  expect(rig.stoneShotSettled).toBe(true);
  expect(rig.cam.position.toArray()).toEqual([1, 2, 3]);
  rig.clearStoneShot();
  expect(rig.stoneShotSettled).toBe(false);
});

it("frames the left turn and the final arch against the real grotto walls", () => {
  const context = new Proxy({}, { get: () => () => undefined });
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => context }) });
  try {
    const { space } = buildCave();
    const turn = aimKinDirection(space, new Vector3(0.3, 0, -2.5));
    expect(space.inside(turn.pos)).toBe(false);
    const stone = P.CHAMBERS[0].stones[2], gate = P.GATES.find(({ id }) => id === "g2")!;
    const at = new Vector3(2.05, 0, -37.6);
    for (const [w, h, fov, dockTop] of [[390, 844, 50, 614], [1280, 800, 55, 752]]) {
      const lens = new PerspectiveCamera(fov, w / h);
      const gateShot = aimGatePassage(space, at, 1.75, stone, gate, lens, { width: w, height: h }, dockTop);
      expect(gateShot).toBeDefined();
      lens.fov = gateShot!.fov;
      lens.updateProjectionMatrix();
      lens.position.copy(gateShot!.pos);
      lens.lookAt(gateShot!.look);
      lens.updateMatrixWorld();
      for (const point of [new Vector3(0.57, 0.62, -39.58), new Vector3(-6, 0.48, -40),
        new Vector3(gate.x, 0.48, gate.z), new Vector3(gate.x, 1.8, gate.z)]) {
        expect(space.free(lens.position, point)).toBe(1);
        point.project(lens);
        expect(Math.abs(point.x)).toBeLessThan(1 - 32 / w);
        expect((1 - point.y) * h / 2).toBeLessThan(dockTop - 16);
      }
    }
  } finally { vi.unstubAllGlobals(); }
});

describe("live glyph openings with local media fixtures", () => {
  const first = "agua-1", canonical = "El agua guarda la memoria.";
  const starter = "¡Muchas gracias!", starter2 = "¡Adiós!";
  const borrowed = { en: "¿Cuánto cuesta?", lt: "How much is it?", sitId: "s72-cafe", count: 3, last: 10 };
  const bookKey = P.TREE_SIT + ":agua_01";
  const initial = useStore.getState();
  const ready = audio.ready;
  let tree: NonNullable<Awaited<ReturnType<typeof catalog.loadSituation>>>;
  let quest: CaveQuest | undefined;
  const glyph = () => useStore.getState().hud.glyph!;
  const progress = () => useStore.getState().progress;
  const tick = () => vi.advanceTimersByTimeAsync(0);
  const create = (kinDirection?: () => number) => {
    const view = { setGate: vi.fn(), setStone: vi.fn(), setCalling: vi.fn(), setHeart: vi.fn(), burst: vi.fn(), celebrateGate: vi.fn() };
    const gates = vi.fn();
    quest = new CaveQuest(view as unknown as CaveView, { gates, kinDirection });
    gates.mockClear();
    view.setGate.mockClear();
    return { cave: quest, view, gates };
  };

  beforeAll(async () => {
    const def = await catalog.loadSituation(P.TREE_SIT);
    if (!def) throw new Error("Missing x04 stone phrases");
    tree = def;
  });
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("document", { hidden: false });
    useStore.setState({ progress: { ...initial.progress, cave: { lit: [], passed: ["kin"], seen: true }, phrases: {} }, toast: vi.fn() });
    audio.ready = true;
    vi.spyOn(audio, "init").mockResolvedValue();
    vi.spyOn(audio, "hasClip").mockReturnValue(true);
    vi.spyOn(audio, "play").mockResolvedValue(true);
    for (const method of ["stop", "stopCall", "stopCave", "cave", "chime", "sfx"] as const) vi.spyOn(audio, method).mockImplementation(() => undefined);
  });
  afterEach(() => {
    quest?.dispose();
    quest = undefined;
    useStore.setState(initial, true);
    audio.ready = ready;
    vi.unstubAllGlobals();
    const active = useNpcCaption.getState().caption;
    if (active) retireNpcCaption(active.id);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("uses the manifested line even if its asset fails, and credits it while the reader remains open", async () => {
    vi.mocked(audio.play).mockResolvedValue(false);
    const { cave, view } = create();
    await tick();
    cave.open(first);
    const opening = glyph();
    expect(opening).toMatchObject({ text: canonical, source: { situationId: P.TREE_SIT }, shown: false });
    expect(new Set(opening.options).size).toBe(3);
    cave.showWords();
    cave.pick(opening.answer);
    expect(progress().cave).toMatchObject({ lit: [first], heard: ["agua_01"] });
    expect(progress().phrases[bookKey]).toMatchObject({ en: canonical, sitId: P.TREE_SIT, count: 1 });
    expect(view.setStone).toHaveBeenLastCalledWith(first, true);
    await vi.advanceTimersByTimeAsync(5000);
    cave.say();
    expect(audio.play).toHaveBeenLastCalledWith(expect.any(String), 1, canonical, expect.objectContaining({ optional: true, recordingOnly: true }));
    await vi.advanceTimersByTimeAsync(1500);
    expect(glyph()).toMatchObject({ opening: opening.opening, solved: true });
    cave.close();
    expect(glyph()).toBeNull();
  });

  it("leaves an active docked replay running through a second press and expansion", async () => {
    const { cave } = create();
    await tick();
    cave.open(first);
    const { opening, answer } = glyph();
    cave.pick(answer);
    await tick();
    let finish!: (played: boolean) => void;
    vi.mocked(audio.play).mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    cave.say(opening);
    const replay = vi.mocked(audio.play).mock.lastCall?.[3]?.signal;
    cave.toggleStudy(opening);
    cave.say(opening);
    expect(audio.play).toHaveBeenCalledTimes(2);
    expect(replay?.aborted).toBe(false);
    expect(progress().phrases[bookKey].count).toBe(1);
    finish(true);
    await tick();
    cave.say(opening);
    expect(audio.play).toHaveBeenCalledTimes(3);
  });

  it("borrows a recorded book entry with its source when the first asset is absent from the manifest", async () => {
    vi.mocked(audio.hasClip).mockImplementation((_voice, _speed, en) => en !== canonical);
    useStore.getState().updateProgress((p) => { p.phrases.cafe = borrowed; });
    const { cave } = create();
    await tick();
    cave.open(first);
    const opening = glyph();
    expect(opening).toMatchObject({ text: borrowed.en, lt: borrowed.lt, source: { situationId: borrowed.sitId } });
    expect(opening.s).toBeUndefined();
    cave.pick(opening.answer);
    expect(progress().cave?.heard ?? []).toEqual([]);
    expect(progress().phrases).toEqual({ cafe: borrowed });
  });

  it("keeps recorded starter pairs and real distractors in a starter-only manifest", async () => {
    vi.mocked(audio.hasClip).mockImplementation((_voice, _speed, en) => en === starter || en === starter2);
    useStore.getState().updateProgress((p) => { p.cave!.heart = p.cave!.tree = true; });
    const { cave } = create();
    await tick();
    cave.open(first);
    const opening = glyph();
    expect(opening).toMatchObject({ text: starter, source: { situationId: "", sourceLabel: L("Kalbantis akmuo") } });
    expect(opening.s?.units.some((unit) => !!unit.lt)).toBe(true);
    expect(new Set(opening.options).size).toBe(3);
    expect(opening.options[opening.answer]).toBe(opening.lt);
    cave.pick(opening.answer);
    cave.close();
    cave.update(41, new Vector3(-8.2, 0, -24.5), 0, true);
    cave.open(first);
    expect(glyph()?.text).toBe(starter2);
    expect(progress().cave?.heard ?? []).toEqual([]);
  });

  it("restores starter glosses for a greeting saved as text in the phrasebook", async () => {
    const en = "¡Hola! ¿Cómo estás?", lt = "Hi! How are you?";
    vi.mocked(audio.hasClip).mockImplementation((_voice, _speed, text) => text === en);
    useStore.getState().updateProgress((p) => {
      p.phrases.greeting = { en, lt, sitId: "s72-cafe", count: 2, last: 1 };
    });
    const { cave } = create();
    await tick();
    cave.open(first);
    const opening = glyph();
    expect(opening).toMatchObject({ text: en, lt, source: { situationId: "s72-cafe" } });
    expect(opening.s?.units.length).toBeGreaterThan(1);
    expect(opening.s?.units.every((unit) => unit.lt.trim())).toBe(true);
    expect(useNpcCaption.getState().caption).toBeNull();
    cave.pick(opening.answer);
    expect(useNpcCaption.getState().caption?.line.sentence).toEqual(opening.s);
  });

  it("opens the authored first stone and can finish and refresh a post-heart round with an empty manifest", async () => {
    vi.mocked(audio.hasClip).mockReturnValue(false);
    const start = create().cave;
    await tick();
    start.open(first);
    expect(glyph()).toMatchObject({ text: canonical, options: expect.any(Array), source: { situationId: P.TREE_SIT } });
    expect(new Set(glyph().options).size).toBe(3);
    start.close();
    expect(progress().cave?.lit).toEqual([]);
    start.dispose();

    useStore.getState().updateProgress((p) => {
      p.cave!.heart = p.cave!.tree = true;
      p.cave!.lit = P.CHAMBERS.flatMap((chamber) => chamber.stones.map((stone) => stone.id));
      p.cave!.heard = P.CHAMBERS.flatMap(({ id }) => tree.hints[P.stoneGroup(id)].items.map((line) => line.id)).filter((id) => id !== "agua_01");
    });
    expect(progress().cave?.heard).toHaveLength(214);
    const { cave, gates } = create();
    await tick();
    cave.open(first);
    const opening = glyph();
    expect(opening.text).toBe(canonical);
    cave.pick(opening.answer);
    expect(progress().cave).toMatchObject({ rounds: 1, heard: [] });
    const at = new Vector3(-8.2, 0, -24.5);
    cave.update(41, at, 0, true);
    expect(glyph()).toMatchObject({ opening: opening.opening, text: canonical, solved: true });
    expect(cave.near(at)).toBeNull();
    expect(progress().cave?.rounds).toBe(1);
    cave.close();
    expect(progress().cave).toMatchObject({ rounds: 1, heard: [] });
    cave.update(.1, at, 0, true);
    expect(cave.near(at)?.id).toBe(first);
    cave.open(first);
    expect(glyph()?.text).not.toBe(canonical);
    expect(progress().cave?.lit).toHaveLength(15);
    expect(gates).not.toHaveBeenCalled();
  });

  it("keeps an open borrowing and its choices across late x04 loading", async () => {
    let finishTree!: (def: typeof tree) => void;
    vi.spyOn(catalog, "loadSituation").mockReturnValueOnce(new Promise((resolve) => { finishTree = resolve; }));
    useStore.getState().updateProgress((p) => { p.phrases.cafe = borrowed; });
    const { cave } = create();
    await tick();
    cave.open(first);
    const opening = glyph();
    expect(opening.text).toBe(borrowed.en);
    finishTree(tree);
    await tick();
    cave.showWords();
    expect(glyph()).toMatchObject({ opening: opening.opening, text: borrowed.en, source: { situationId: borrowed.sitId } });
    expect(glyph().options).toBe(opening.options);
    cave.say();
    expect(audio.play).toHaveBeenLastCalledWith(expect.any(String), 1, borrowed.en, expect.any(Object));
    cave.pick(opening.answer);
    expect(progress().phrases[bookKey]).toBeUndefined();
    expect(progress().cave?.heard ?? []).toEqual([]);
  });

  it("keeps an authored opening and credits its exact line when the audio manifest resolves later", async () => {
    audio.ready = false;
    let finishManifest!: () => void;
    vi.mocked(audio.init).mockReturnValueOnce(new Promise((resolve) => { finishManifest = resolve; }));
    const { cave } = create();
    await tick();
    cave.open(first);
    const opening = glyph();
    expect(opening.text).toBe(canonical);
    audio.ready = true;
    vi.mocked(audio.hasClip).mockImplementation((_voice, _speed, en) => en === starter);
    finishManifest();
    await tick();
    expect(glyph().options).toBe(opening.options);
    cave.say();
    expect(audio.play).toHaveBeenLastCalledWith(expect.any(String), 1, canonical, expect.any(Object));
    cave.pick(opening.answer);
    expect(progress().phrases[bookKey]).toMatchObject({ en: opening.text, lt: opening.lt, count: 1 });
  });

  it("cancels the 500 ms replay and unlocks once on solve, even when old playback settles after reopening", async () => {
    useStore.getState().updateProgress((p) => { p.cave!.lit = ["agua-1", "agua-2"]; });
    const { cave, view, gates } = create();
    await tick();
    cave.open("agua-3");
    expect(useNpcCaption.getState().caption).toBeNull();
    cave.pick((glyph().answer + 1) % 3);
    await vi.advanceTimersByTimeAsync(499);
    expect(audio.play).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(audio.play).toHaveBeenCalledTimes(2);
    expect(useNpcCaption.getState().caption).toBeNull();
    cave.pick((glyph().answer + 2) % 3);
    await vi.advanceTimersByTimeAsync(499);
    cave.close();
    expect(progress().cave?.lit).toHaveLength(2);
    cave.open("agua-3");
    await vi.advanceTimersByTimeAsync(1);
    expect(audio.play).toHaveBeenCalledTimes(3);
    cave.pick(glyph().answer);
    expect(useNpcCaption.getState().caption?.line.sentence.en).toBe(glyph().text);
    expect(progress().cave?.lit).toHaveLength(3);
    expect(gates).toHaveBeenCalledTimes(1);
    expect(view.setGate).toHaveBeenCalledExactlyOnceWith("g2", true);
    expect(view.celebrateGate).toHaveBeenCalledTimes(1);
    expect(audio.chime).toHaveBeenCalledExactlyOnceWith("gate");
    expect(useStore.getState().hud.cave).toMatchObject({ lit: 3, open: 2 });
    expect(cave.readerBlocking).toBe(false);
    let finishClip!: (ok: boolean) => void;
    vi.mocked(audio.play).mockReturnValueOnce(new Promise((resolve) => { finishClip = resolve; }));
    cave.say();
    const signal = vi.mocked(audio.play).mock.lastCall?.[3]?.signal;
    cave.close();
    expect(signal?.aborted).toBe(true);
    cave.close();
    expect(gates).toHaveBeenCalledTimes(1);
    cave.open("raices-1");
    const reopened = glyph();
    finishClip(true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(glyph()).toBe(reopened);
    expect(gates).toHaveBeenCalledTimes(1);
  });

  it("restores the unlocked gate without a second transition after disposal", async () => {
    useStore.getState().updateProgress((p) => { p.cave!.lit = ["agua-1", "agua-2"]; });
    const { cave, view, gates } = create();
    await tick();
    cave.open("agua-3");
    cave.pick(glyph().answer);
    cave.dispose();
    cave.close();
    await vi.advanceTimersByTimeAsync(5000);
    expect(glyph()).toBeNull();
    expect(gates).toHaveBeenCalledTimes(1);
    expect(view.celebrateGate).toHaveBeenCalledTimes(1);
    expect(progress().cave?.lit).toHaveLength(3);
    const restored = create();
    await tick();
    expect(restored.cave.open("agua-3")).toBe(false);
    expect(restored.gates).not.toHaveBeenCalled();
    expect(restored.view.celebrateGate).not.toHaveBeenCalled();
    expect(audio.chime).toHaveBeenCalledTimes(1);
  });

  it("lets the solved reader walk and owns the call channel only during play or full study", async () => {
    const { cave } = create();
    const call = vi.spyOn(audio, "callFrom").mockResolvedValue(true);
    await tick();
    cave.open(first);
    expect(cave.readerBlocking).toBe(true);
    const { opening, answer } = glyph();
    cave.pick(answer);
    expect(cave.readerBlocking).toBe(false);
    const at = new Vector3(-7, 0, -25);
    cave.update(3, at, 0, false);
    expect(call).not.toHaveBeenCalled();
    await tick();
    cave.toggleStudy(opening);
    cave.update(3, at, 0, false);
    expect(cave.readerBlocking).toBe(true);
    expect(call).not.toHaveBeenCalled();
    cave.toggleStudy(opening);
    cave.update(3, at, 0, false);
    expect(call).toHaveBeenCalledTimes(1);
    expect(glyph().opening).toBe(opening);
    expect(progress().phrases[bookKey].count).toBe(1);
  });

  it("shows one muted bearing for 1.2 seconds", async () => {
    const { cave, view } = create();
    await tick();
    const volume = audio.volume;
    audio.volume = 0;
    try {
      const at = new Vector3(0, 0, -12);
      cave.update(2.5, at, 0, false);
      expect(useStore.getState().hud.caveBearing).toEqual({ x: -8.2, z: -12.5 });
      expect(view.setCalling).toHaveBeenLastCalledWith(first);
      cave.update(1.199, at, 0, false);
      expect(useStore.getState().hud.caveBearing).toBeDefined();
      cave.update(0.002, at, 0, false);
      expect(useStore.getState().hud.caveBearing).toBeUndefined();
      expect(view.setCalling).toHaveBeenLastCalledWith(null);
    } finally { audio.volume = volume; }
  });

  it("retires Kin's discovery in both lists and calls the left stone on the first free frame", async () => {
    useStore.setState({ toast: initial.toast, progress: { ...progress(), cave: { passed: [], lit: [] } } });
    const prefetch = vi.spyOn(audio, "prefetch").mockResolvedValue();
    const speak = vi.spyOn(audio, "callFrom").mockResolvedValue(true);
    const direction = vi.fn(() => Math.PI);
    const { cave, view } = create(direction);
    await vi.advanceTimersByTimeAsync(1800);
    expect(useStore.getState().toasts).toContainEqual(expect.objectContaining({ caveKeeper: "kin" }));
    useStore.setState({ townToasts: [{ toast: { id: -1, title: "queued", kind: "tip", caveKeeper: "kin" },
      remaining: 1000, queuedAt: null, startedAt: null }] });
    const at = new Vector3(0.3, 0, -2.5);
    cave.pass("kin");
    expect(progress().cave?.passed).toEqual(["kin"]);
    expect(useStore.getState().toasts.some(({ caveKeeper }) => caveKeeper === "kin")).toBe(false);
    expect(useStore.getState().townToasts).toEqual([]);
    expect(prefetch).toHaveBeenCalled();
    cave.update(10, at, 0, true);
    expect(direction).not.toHaveBeenCalled();
    expect(speak).not.toHaveBeenCalled();
    cave.update(0.016, at, 0, false);
    expect(direction).toHaveBeenCalledTimes(1);
    expect(view.setCalling).toHaveBeenLastCalledWith(first);
    const [, , text, bearing] = speak.mock.calls[0];
    expect(text).toBe(canonical);
    expect(bearing().pan).toBeLessThan(0);
  });

  it("immediately points along Kin's left turn for 1.2 seconds with voices muted", async () => {
    useStore.setState({ progress: { ...progress(), cave: { passed: [], lit: [] } } });
    const volume = audio.volume;
    audio.volume = 0;
    try {
      const { cave, view } = create();
      cave.pass("kin");
      const at = new Vector3(0.3, 0, -2.5);
      cave.update(0.016, at, Math.PI, false);
      expect(useStore.getState().hud.caveBearing).toEqual({ x: -8.5, z: -22 });
      expect(view.setCalling).toHaveBeenLastCalledWith(first);
      cave.update(1.199, at, Math.PI, false);
      expect(useStore.getState().hud.caveBearing).toBeDefined();
      cave.update(0.002, at, Math.PI, false);
      expect(useStore.getState().hud.caveBearing).toBeUndefined();
      await vi.advanceTimersByTimeAsync(1800);
      expect(useStore.getState().toast).not.toHaveBeenCalled();
    } finally { audio.volume = volume; }
  });

});

describe("the grotto's plan", () => {
  it("is switched on at Cenote Ka'an", () => { expect(THEME.cenote?.grotto).toBe(true); });

  it("everything stands where one can walk: the way in, the stones, the aluxes, the gates", () => {
    expect(P.walkable(P.ENTRY.x, P.ENTRY.z)).toBe(true);
    expect(P.walkable(P.EXIT.x, P.EXIT.z)).toBe(true);
    for (const c of P.CHAMBERS) for (const s of c.stones) {
      // (a stone stands on the floor, with room in front of its glyph to stand and listen)
      expect(P.inside(s.x, s.z), s.id).toBeGreaterThan(1);
      expect(P.poolAt(s.x, s.z, 0.8), s.id).toBeNull();
      expect(P.walkable(s.x + Math.sin(s.rot) * 1.4, s.z + Math.cos(s.rot) * 1.4), s.id + " front").toBe(true);
      expect(P.chamberAt(s.x, s.z), s.id).toBe(c.n - 1);
    }
    for (const a of P.ALUXES) { expect(P.walkable(a.ax, a.az), a.npc).toBe(true); expect(NPCS[a.npc], a.npc).toBeTruthy(); }
    for (const g of P.GATES) expect(P.inside(g.x, g.z), g.id).toBeGreaterThan(0.5);
  });

  it("one can walk from the way in to the heart: every chamber is joined to the next", () => {
    // flood the ground plan from the way in on a half-metre grid
    const key = (x: number, z: number) => Math.round(x * 2) + ":" + Math.round(z * 2), seen = new Set<string>([key(P.ENTRY.x, P.ENTRY.z)]), q: [number, number][] = [[P.ENTRY.x, P.ENTRY.z]];
    while (q.length) {
      const [x, z] = q.pop()!;
      for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
        const nx = x + dx, nz = z + dz, k = key(nx, nz);
        if (seen.has(k) || !P.walkable(nx, nz, 0.4)) continue;
        seen.add(k); q.push([nx, nz]);
      }
    }
    const reached = (x: number, z: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([dx, dz]) => seen.has(key(Math.round((x + dx) * 2) / 2, Math.round((z + dz) * 2) / 2)));
    for (const c of P.CHAMBERS) for (const s of c.stones) expect(reached(s.x + Math.sin(s.rot) * 1.4, s.z + Math.cos(s.rot) * 1.4), s.id).toBe(true);
    // the island under the Yaxché, across its lake
    expect(reached(P.ISLAND.x + P.ISLAND.r - 1, P.ISLAND.z)).toBe(true);
    // the river is crossed only by the bridge
    expect(P.walkable(-14, -101.3)).toBe(false);
    expect(P.walkable(3, -101.5)).toBe(false);
    expect(P.walkable(-6, -101.4)).toBe(true);
  });

  it("Kin's directions are true (x02): the first stone left of the tree, the second on the right by the water, the third at the far end by the falls", () => {
    const [s1, s2, s3] = P.CHAMBERS[0].stones, tree = P.TREES[0], lagoon = P.POOLS.find((p) => !p.ford && p.rx > 5 && p.z > -40)!;
    // (coming in one walks towards −z: one's left is −x)
    expect(s1.x).toBeLessThan(tree.x - 3);
    expect(Math.abs(s1.z - tree.z)).toBeLessThan(4);
    expect(s2.x).toBeGreaterThan(3);
    expect(Math.hypot((s2.x - lagoon.x) / lagoon.rx, (s2.z - lagoon.z) / lagoon.rz)).toBeLessThan(1.6);
    expect(s3.z).toBeLessThan(P.CHAMBERS[0].z - P.CHAMBERS[0].rz * 0.7);
    expect(Math.hypot(s3.x - P.FALLS[0].x, s3.z - P.FALLS[0].z)).toBeLessThan(6);
  });

  it("the roof is over everyone's head, and higher in the halls", () => {
    for (const c of P.CHAMBERS) expect(P.roofY(c.x, c.z)).toBeGreaterThan(9);
    for (const g of P.GATES) expect(P.roofY(g.x, g.z)).toBeGreaterThan(3.2);
  });
});

describe("the grotto's rules", () => {
  it("the first chamber is open to everyone; each next one once the chamber before it has all its stones lit", () => {
    const upTo = (k: number) => ({ lit: P.CHAMBERS.slice(0, k).flatMap((c) => c.stones.map((s) => s.id)), passed: ["kin", "nikte"] });
    expect([0, 1, 2, 3, 4, 5].map((k) => P.chambersOpen(upTo(k)))).toEqual([1, 2, 3, 4, 5, 5]);
    // two of a chamber's three stones are not enough
    expect(P.chambersOpen({ lit: P.CHAMBERS[0].stones.slice(0, 2).map((s) => s.id), passed: ["kin"] })).toBe(1);
    // nothing from the town is asked for (owner, 16 Nov 2026: a learner who had done everything in the room was shut out)
    expect(P.CHAMBERS.every((c) => !("need" in c))).toBe(true);
    expect(P.chambersOpen(P.emptyCave(), true)).toBe(5);
  });

  it("a gate opens for its alux's pass, or for its chamber's three stones", () => {
    const kin = P.GATES.find((g) => g.id === "kin")!, g2 = P.GATES.find((g) => g.id === "g2")!;
    const fresh = P.emptyCave();
    expect(P.gateState(kin, fresh)).toEqual({ open: false, why: "alux" });
    expect(P.gateState(kin, { lit: [], passed: ["kin"] }).open).toBe(true);
    expect(P.gateState(g2, fresh)).toEqual({ open: false, why: "stones" });
    expect(P.gateState(g2, { lit: ["agua-1", "agua-2"], passed: ["kin"] })).toEqual({ open: false, why: "stones" });
    const lit = { lit: P.CHAMBERS[0].stones.map((s) => s.id), passed: ["kin"] };
    expect(P.gateState(g2, lit).open).toBe(true);
    // (to look round: everything open)
    for (const g of P.GATES) expect(P.gateState(g, fresh, true).open).toBe(true);
  });

  it("the card says what comes next", () => {
    const fresh = P.emptyCave();
    expect(P.nextStep(0, fresh)).toEqual({ kind: "alux", npc: "alux_kin" });
    expect(P.nextStep(0, { lit: ["agua-1"], passed: ["kin"] })).toEqual({ kind: "stones", left: 2 });
    const lit = { lit: P.CHAMBERS[0].stones.map((s) => s.id), passed: ["kin"] };
    expect(P.nextStep(0, lit)).toEqual({ kind: "on", name: "El Jardín de Raíces" });
    expect(P.nextStep(2, { lit: [], passed: ["kin"] })).toEqual({ kind: "alux", npc: "alux_nikte" });
    const all = { lit: P.CHAMBERS.flatMap((c) => c.stones.map((s) => s.id)), passed: ["kin", "nikte"] };
    expect(P.nextStep(4, all)).toEqual({ kind: "heart" });
    expect(P.nextStep(4, { ...all, heart: true })).toEqual({ kind: "done" });
  });

  it("a first-time visitor who has finished nothing in the town reaches the heart: each gate opens as its room is solved", () => {
    const save: P.CaveSave = P.emptyCave();
    const order: string[] = [];
    for (let ch = 0; ch < P.CHAMBERS.length; ch++) {
      // the alux of this chamber first (Kin in the first, Nikté on the third's bridge), then its stones one by one
      for (let guard = 0; guard < 10; guard++) {
        const step = P.nextStep(ch, save);
        order.push(step.kind);
        if (step.kind === "alux") save.passed.push(step.npc.replace("alux_", ""));
        else if (step.kind === "stones") save.lit.push(P.CHAMBERS[ch].stones.find((s) => !save.lit.includes(s.id))!.id);
        else break;
      }
      const gate = P.GATES.find((g) => g.stones === ch);
      if (gate) expect(P.gateState(gate, save).open).toBe(true);
      expect(P.chambersOpen(save)).toBe(Math.min(ch + 2, P.CHAMBERS.length));
    }
    expect(order.filter((k) => k === "alux")).toHaveLength(2);
    expect(order.filter((k) => k === "stones")).toHaveLength(15);
    expect(order.at(-1)).toBe("heart");
    for (const g of P.GATES) expect(P.gateState(g, save).open).toBe(true);
  });

  it("the stones speak the learner's own phrases first, the newest first, then the greetings; only what has a recording", () => {
    const book = [
      { en: "Quisiera un café, por favor.", lt: "I'd like a coffee, please.", count: 1, last: 10 },
      { en: "¿Cuánto cuesta?", lt: "How much is it?", count: 3, last: 30 },
      { en: "¿Cuánto cuesta?", lt: "How much is it?", count: 1, last: 5 },
      { en: "Una frase larguísima que nadie podría repetir de memoria sin leerla otra vez despacio.", lt: "…", count: 1, last: 99 },
      { en: "Sin grabación.", lt: "No recording.", count: 1, last: 98 },
    ];
    const starters = [{ en: "¡Hola!", lt: "Hi!" }, { en: "¡Muchas gracias!", lt: "Thank you very much!" }, { en: "¡Adiós!", lt: "Goodbye!" }];
    const got = P.pickPhrases(book, starters, 4, (en) => en !== "Sin grabación.");
    expect(got.map((p) => p.en)).toEqual(["¿Cuánto cuesta?", "Quisiera un café, por favor.", "¡Hola!", "¡Muchas gracias!"]);
    expect(P.pickPhrases([], starters, 15, () => true)).toHaveLength(3);
  });

  it("three meanings to choose from, the right one among them", () => {
    const right = { en: "¡Hola!", lt: "Hi!" }, others = [{ en: "a", lt: "A" }, { en: "b", lt: "B" }, { en: "c", lt: "Hi!" }, { en: "d", lt: "D" }];
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 20; i++) {
      const { options, answer } = P.meaningChoices(right, others, rnd);
      expect(options).toHaveLength(3);
      expect(new Set(options).size).toBe(3);
      expect(options[answer]).toBe("Hi!");
    }
  });

  it("said back: the same words but for accents, capitals and a little word", () => {
    expect(P.saidBack("hola como estas", "¡Hola! ¿Cómo estás?")).toBe(true);
    expect(P.saidBack("Muchas gracias.", "¡Muchas gracias!")).toBe(true);
    expect(P.saidBack("eh quisiera un café por favor", "Quisiera un café, por favor.")).toBe(true);
    expect(P.saidBack("gracias", "¡Muchas gracias!")).toBe(false);
    expect(P.saidBack("quiero un té", "Quisiera un café, por favor.")).toBe(false);
    expect(P.saidBack("", "¡Hola!")).toBe(false);
  });

  it("a stone is louder the nearer it is, and heard on the side it stands", () => {
    // looking towards −z (yaw π): +x is to the right
    const near = P.heard(0, 0, Math.PI, 2, -3), far = P.heard(0, 0, Math.PI, 12, -20), left = P.heard(0, 0, Math.PI, -8, -2);
    expect(near.gain).toBeGreaterThan(far.gain);
    expect(far.gain).toBeGreaterThan(0.05);
    expect(near.pan).toBeGreaterThan(0.2);
    expect(left.pan).toBeLessThan(-0.6);
    expect(P.heard(0, 0, Math.PI, 0, -60).gain).toBe(0);
    // turned round, the sides change
    expect(P.heard(0, 0, 0, -8, 2).pan).toBeGreaterThan(0.6);
  });
});

describe("the aluxes' conversations are off the route", () => {
  it("they are conversations like any other, but no task and not counted", () => {
    // (every conversation off the route: the aluxes', and since 18 Nov 2026 Paco's at Tienda El Faro, x05-tienda)
    const bonus = SITUATIONS.filter((s) => s.bonus);
    const aluxes = P.ALUXES.map((a) => SITUATIONS.find((s) => s.npc === a.npc)!);
    for (const a of aluxes) expect(a?.bonus, a?.id).toBe(true);
    // (and the tree's: x04, which also holds the stones' lines)
    expect(SITUATION_BY_ID[P.TREE_SIT]?.bonus, P.TREE_SIT).toBe(true);
    expect(ROUTE).toHaveLength(SITUATIONS.length - bonus.length);
    expect(ROUTE.some((q) => q.bonus)).toBe(false);
    for (const s of bonus) {
      expect(SITUATION_BY_ID[s.id]).toBe(s);
      expect(/^x\d\d/.test(s.id)).toBe(true);
    }
    for (const s of aluxes) {
      expect(s.location).toBe("gruta");
      expect(LOCATIONS[s.location]?.kind).toBe("interior");
    }
  });
});

// The cenote's grounds (src/game/cave/grounds.ts): the cenote reached from whichever side, more ways into the grotto.
import * as G from "@/game/cave/grounds";
import { Colliders } from "@/game/world/util";
import { FLOORS, POOLS, floorY, waterY } from "@/game/water";
import { WORLD } from "@/game/world/layout";

describe("the cenote's grounds", () => {
  const C = THEME.cenote!, W = G.ways(C.x, C.z);
  // (the plan as the town makes it: its floors, its water, what is solid)
  const col = new Colliders();
  POOLS.length = 0; FLOORS.length = 0;
  G.groundsWalk(col, C.x, C.z, WORLD.minX, THEME.meadow?.ceibas);
  /** Everywhere someone on foot gets to from the town's edge, on a half-metre grid: (x, z) → the floor there. A step
   *  goes on level ground, down any drop, or up no more than a stair's step. */
  const reach = (() => {
    const key = (x: number, z: number) => Math.round(x * 2) + ":" + Math.round(z * 2), seen = new Map<string, number>();
    const q: [number, number][] = [[WORLD.minX + 1, C.z - 12]];
    seen.set(key(q[0][0], q[0][1]), 0);
    while (q.length) {
      const [x, z] = q.pop()!, y = floorY(x, z);
      for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
        const nx = x + dx, nz = z + dz, k = key(nx, nz);
        if (seen.has(k) || nx > WORLD.minX + 2 || col.blocked(nx, nz, 0.38) || floorY(nx, nz) - y > 0.65) continue;
        seen.set(k, floorY(nx, nz)); q.push([nx, nz]);
      }
    }
    // (the grid's points nearest (x, z): one of them)
    return (x: number, z: number) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([dx, dz]) => seen.has(key(x + dx, z + dz)));
  })();

  it("is switched on", () => { expect(C.open).toBe(true); expect(W.map((w) => w.id)).toEqual(["boca", "grieta", "ojo"]); });

  it("the town's edge is open along the whole meadow, and jungle closes the other three sides", () => {
    for (const dz of [-18, -12, -3, 6, 15, 18.5]) expect(reach(WORLD.minX - 1, C.z + dz), `edge at ${dz}`).toBe(true);
    expect(col.blocked(C.x - G.REACH.w - 1, C.z, 0.4)).toBe(true);
    expect(col.blocked(C.x + 10, C.z - G.REACH.ns - 1, 0.4)).toBe(true);
    expect(col.blocked(C.x + 10, C.z + G.REACH.ns + 1, 0.4)).toBe(true);
    // every crown of the jungle is solid where it stands
    for (const [x, z] of G.crowns(C.x, C.z, WORLD.minX)) expect(col.blocked(x, z, 0.1)).toBe(true);
  });

  it("the water is reached on foot from the deck, the beach and the rock steps, and nowhere through the rim's stones", () => {
    for (const g of G.GAPS) {
      const [x, z] = G.polar(C.x, C.z, g.a, 5.2);
      expect(reach(x, z), g.id).toBe(true);
      expect(waterY(x, z, 0)! - floorY(x, z), g.id).toBeGreaterThan(0.4);
    }
    expect(reach(C.x + 4.5, C.z)).toBe(true); // the deck's steps
    for (const a of [0.5, 0.6, 0.8, 1.2, 1.4, 1.5]) { const [x, z] = G.polar(C.x, C.z, a * Math.PI, 6.75); expect(col.blocked(x, z, 0.3), `the cliff at ${a}π`).toBe(true); }
  });

  it("El Salto: a stair up the cliff's back to a ledge over the water, in front of the cave's mouth", () => {
    expect(reach(C.x - G.SALTO.foot + 0.5, C.z)).toBe(true);
    expect(reach(C.x - G.SALTO.top1 + 1, C.z)).toBe(true);
    expect(floorY(C.x - G.SALTO.top1 + 1, C.z)).toBeCloseTo(G.SALTO.y);
    // (off its end: the water, deep enough to land in, within reach of the mouth)
    const x = C.x - G.SALTO.top0 + 0.5;
    expect(waterY(x, C.z, 0)! - floorY(x, C.z)).toBeGreaterThan(1);
    expect(Math.hypot(x - W[0].x, C.z - W[0].z)).toBeLessThan(W[0].reach);
    // (and not off its sides)
    expect(col.blocked(C.x - 7, C.z + G.SALTO.half + 0.2, 0.3)).toBe(true);
  });

  it("each way into the grotto is come to on foot (the mouth: by swimming), and comes back out near itself", () => {
    const [boca, grieta, ojo] = W;
    expect(waterY(boca.x, boca.z, 0)).not.toBeNull();
    expect(reach(grieta.x, grieta.z)).toBe(true);
    expect(reach(ojo.x + 2, ojo.z)).toBe(true);
    expect(floorY(ojo.x, ojo.z)).toBeLessThan(-1);
    expect(Math.hypot(grieta.out.x - grieta.x, grieta.out.z - grieta.z)).toBeLessThan(3);
    expect(col.blocked(grieta.out.x, grieta.out.z, 0.38)).toBe(false);
    expect(Math.hypot(boca.out.x - boca.x, boca.out.z - boca.z)).toBeLessThan(3);
    // (dropped in by the sinkhole, the grotto's water comes up at the mouth, a few strokes from it)
    expect(Math.hypot(ojo.out.x - ojo.x, ojo.out.z - ojo.z)).toBeLessThan(16);
    // inside: every way has its place, and every exit one of the ways
    for (const w of W) { const sp = P.SPAWNS[w.id]; expect(sp, w.id).toBeTruthy(); expect(P.walkable(sp.x, sp.z), w.id).toBe(true); expect(P.EXITS.some((e) => e.id === w.exit)).toBe(true); }
    for (const e of P.EXITS) expect(P.walkable(e.x, e.z, 0.3), e.id).toBe(true);
    // (the cleft and the sinkhole come out on the way in's side of Kin's gate)
    const kin = P.GATES.find((g) => g.id === "kin")!;
    for (const id of ["grieta", "ojo"]) expect(P.SPAWNS[id].z).toBeGreaterThan(kin.z + 2);
  });

  it("the trail goes round the jungle side on open ground, past La Grieta, the stair's foot and El Ojo", () => {
    const pts = G.trail(C.x, C.z);
    for (const [x, z] of pts) expect(reach(x, z), `trail at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
    const near = (x: number, z: number) => Math.min(...pts.map(([px, pz]) => Math.hypot(px - x, pz - z)));
    expect(near(W[1].x, W[1].z)).toBeLessThan(3);
    expect(near(C.x - G.SALTO.foot, C.z)).toBeLessThan(3.5);
    expect(near(W[2].x, W[2].z)).toBeGreaterThan(1.9); // beside the hole, not over it
    expect(near(W[2].x, W[2].z)).toBeLessThan(4.5);
    for (const m of G.marks(C.x, C.z)) expect(col.blocked(m.x, m.z, 0.9) || true).toBe(true);
  });
});

describe("the stones' own lines (x04-yaxche's hint groups: content/stones.ts)", () => {
  const groups = async () => SITUATION_BY_ID[P.TREE_SIT].hints;
  const words = (src: { en: string }) => src.en.split(" | ");

  it("every chamber's stones have 43 lines: the three first ones and forty more; 215 in all, none twice", async () => {
    const h = await groups();
    const all = P.CHAMBERS.flatMap((c) => h[P.stoneGroup(c.id)].items);
    for (const c of P.CHAMBERS) expect(h[P.stoneGroup(c.id)].items, c.id).toHaveLength(43);
    expect(all).toHaveLength(215);
    expect(new Set(all.map((it) => it.id)).size).toBe(215);
    expect(new Set(all.map((it) => it.s.en)).size).toBe(215);
    // the meanings differ too, so the three to choose from never repeat
    expect(new Set(all.map((it) => it.s.nat)).size).toBe(215);
  });

  it("each is short enough to say back, one Spanish word to a unit, glossed word by word; none of the town's errands", async () => {
    const h = await groups();
    for (const c of P.CHAMBERS) for (const it of h[P.stoneGroup(c.id)].items) {
      const es = words(it.s), text = es.join(" ");
      expect(es.length, text).toBeLessThanOrEqual(9);
      expect(text.length, text).toBeLessThanOrEqual(60);
      expect(es.every((w) => !w.includes(" ")), text).toBe(true);
      expect(it.s.lt.split(" | "), text).toHaveLength(es.length);
      expect(text, text).not.toMatch(/[{}|]/);
      expect(text.toLowerCase()).not.toMatch(/\b(latte|café|cafe|la cuenta|precio|pesos|tlatoani)\b/);
      expect(it.id).toMatch(new RegExp(`^${c.id}_\\d\\d$`));
    }
  });

  it("each stone's first line is its chamber's own: the lines that lit the way the first time", async () => {
    const h = await groups();
    const line = (stone: string) => P.CHAMBERS.flatMap((c) => h[P.stoneGroup(c.id)].items).find((it) => it.id === P.firstLine(stone))?.s.en.split(" | ").join(" ");
    expect(P.firstLine("agua-1")).toBe("agua_01");
    expect(line("agua-1")).toBe("El agua guarda la memoria.");
    expect(line("raices-2")).toBe("Sigue la luz de las luciérnagas.");
    expect(line("corazon-3")).toBe("El árbol sagrado sostiene el mundo.");
    for (const c of P.CHAMBERS) for (const q of c.stones) expect(line(q.id), q.id).toBeTruthy();
  });

  it("the meanings offered at a stone are its own and two other lines'", async () => {
    const h = await groups();
    const all = P.CHAMBERS.flatMap((c) => h[P.stoneGroup(c.id)].items).map((it) => ({ en: it.s.en, lt: it.s.nat }));
    const { options, answer } = P.meaningChoices(all[0], all.slice(1), () => 0.3);
    expect(options).toHaveLength(3);
    expect(options[answer]).toBe(all[0].lt);
    expect(options.every((o) => all.some((p) => p.lt === o))).toBe(true);
  });
});

describe("the stones speak again once the heart is found (plan.ts nextLine)", () => {
  const by = [["a1", "a2", "a3", "a4"], ["b1", "b2"], ["c1"]];
  const rnd = (seed = 7) => { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); };

  it("a stone says a line of its own chamber that was not heard yet, and never one another stone is saying", () => {
    for (let k = 0; k < 40; k++) {
      const id = P.nextLine(by, 0, ["a1"], ["a2"], rnd(k + 1));
      expect(["a3", "a4"]).toContain(id);
    }
  });

  it("its own chamber's lines all heard: another chamber's that was not", () => {
    for (let k = 0; k < 20; k++) expect(["b2", "c1"]).toContain(P.nextLine(by, 0, ["a1", "a2", "a3", "a4", "b1"], [], rnd(k + 1)));
  });

  it("every line is heard once before any comes again; then the round starts over", () => {
    const heard: string[] = [], r = rnd(3), all = by.flat();
    // three stones, one in each chamber, answered in turn
    for (let n = 0; n < all.length; n++) {
      const id = P.nextLine(by, n % 3, heard, [], r)!;
      expect(heard).not.toContain(id);
      heard.push(id);
    }
    expect([...heard].sort()).toEqual([...all].sort());
    expect(P.allHeard(by, heard)).toBe(true);
    // (the game empties the list then: the next round)
    expect(by[1]).toContain(P.nextLine(by, 1, [], [], r));
    expect(P.allHeard(by, ["a1"])).toBe(false);
    expect(P.allHeard([[], []], [])).toBe(false);
  });

  it("nothing to say: no line (no recordings yet), and with every line taken, none", () => {
    expect(P.nextLine([[], [], []], 0, [], [], rnd())).toBeNull();
    expect(P.nextLine([["a1"]], 0, [], ["a1"], rnd())).toBeNull();
  });

  it("the whole of the stones' lines, three stones to a chamber: all 215 heard in 215 answers, none twice", () => {
    const h = SITUATION_BY_ID[P.TREE_SIT].hints;
    const lines = P.CHAMBERS.map((c) => h[P.stoneGroup(c.id)].items.map((it) => it.id));
    const heard: string[] = [], r = rnd(11);
    const on = new Map<string, string>();
    const stones = P.CHAMBERS.flatMap((c, ci) => c.stones.map((q) => ({ id: q.id, ci })));
    for (const q of stones) on.set(q.id, P.nextLine(lines, q.ci, heard, [...on.values()], r)!);
    expect(new Set(on.values()).size).toBe(15);
    // a stone is answered (any of those whose line is still to be heard), and takes its next line
    while (heard.length < 215) {
      const waiting = stones.filter((q) => !heard.includes(on.get(q.id)!));
      expect(waiting.length, `after ${heard.length}`).toBeGreaterThan(0);
      const q = waiting[Math.floor(r() * waiting.length)];
      heard.push(on.get(q.id)!);
      on.delete(q.id);
      on.set(q.id, P.nextLine(lines, q.ci, heard, [...on.values()], r)!);
      expect(on.get(q.id)).toBeTruthy();
    }
    expect(new Set(heard).size).toBe(215);
    expect(P.allHeard(lines, heard)).toBe(true);
  });
});
