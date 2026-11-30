import { expect, it, vi } from "vitest";
import { Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Vector3 } from "three";
import { BARISTA_ORDERS, type Row } from "../src/content/barista";
import { loadSituation } from "../src/content/situations/catalog";
import { COUNTER_SEAT, MIA_ASIDE, MIA_INTRO, welcomeShot } from "../src/game/barista/framing";
import { createBaristaMode, BARISTA_PROMPT } from "../src/game/barista/mode";
import { CUP_AT, CUP_SERVED } from "../src/game/barista/props";
import { useBarista } from "../src/game/barista/store";
import { createCharacter, type GameCharacter } from "../src/game/characters";
import { FrameFade } from "../src/game/kit/frameFade";
import type { ModeHost } from "../src/game/kit/host";
import { ModeRegistry, type ModeScreen } from "../src/game/kit/modes";
import { coachVoice, npcVoice } from "../src/content/voices";
import { NPCS } from "../src/content/npcs";
import { EDITION } from "../src/edition";
import { useStore } from "../src/state/store";

const es = EDITION.id === "es";
const playback = vi.hoisted(() => vi.fn(async (..._args: unknown[]) => true));
const sfx = vi.hoisted(() => vi.fn());
const motionReduced = vi.hoisted(() => vi.fn(() => false));
vi.mock("../src/game/quality", async (load) => ({
  ...await load<typeof import("../src/game/quality")>(), reducedMotion: motionReduced,
}));
vi.mock("../src/game/audio", () => ({
  audio: { sfx, clipDuration: () => 1, play: playback, stop: () => {}, getState: () => "playing" },
}));
vi.mock("../src/game/characters", async () => {
  const { Group } = await import("three");
  return { createCharacter: (look: (typeof NPCS)[string]["look"]) => {
    const root = new Group();
    const rightHand = new Group();
    const arm = new Group(), fore = new Group();
    arm.position.set(0.31, 1.20, 0);
    fore.position.y = -0.27;
    rightHand.position.set(0.025, -0.235, 0.075);
    root.add(arm);
    arm.add(fore);
    fore.add(rightHand);
    return {
      root, rightHand, height: 1.75 * (look.height ?? 1), anim: "idle", update() { arm.rotation.set(0, 0, 0); fore.rotation.set(0, 0, 0); }, talk() {},
      joint(name: string) { return name === "foreR" ? fore : arm; },
      setAnim(this: GameCharacter, anim: GameCharacter["anim"]) { this.anim = anim; },
    };
  } };
});

it.each([false, true])("runs the counter shift and cleanup (reduced motion: %s)", async (reduced) => {
  motionReduced.mockReturnValue(reduced);
  sfx.mockClear();
  useStore.getState().updateProgress((p) => { delete p.sits["s72-cafe"]; });
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const player = createCharacter(NPCS.rosa.look);
  const mia = createCharacter(NPCS.mia.look);
  const staff = new Vector3(-1.2, 0, -4.2);
  mia.root.position.copy(staff);
  mia.busy = "wipe";
  const worktop = { x0: -5.56, x1: 1.56, z0: -3.81, z1: -2.59, top: 1.08, rest: true };
  mia.handSurface = worktop;
  const room = new Group(), oldProps = new Group();
  oldProps.name = "sunny-cup-counter-props";
  room.add(oldProps);
  let screen: ModeScreen | null = null;
  const registry = new ModeRegistry({ read: () => screen, set: (value) => { screen = value; } });
  let opacity = 0;
  const fade = new FrameFade((value) => { opacity = value; });
  const rig = { stage: null, mode: "interior", stageSnap() {}, cam: new PerspectiveCamera() };
  const host = {
    player: () => player, rig, prepare() {}, updatePose() {}, canStart: () => !fade.active,
    entered: (id: string) => registry.entered(id), left: (id: string) => registry.left(id), owns: (id: string) => registry.owns(id),
    fade: (fn: () => void) => { fade.start(fn); return true; },
  } as unknown as ModeHost;
  const place = (x: number, z: number, yaw = 0) => {
    player.root.position.set(x, 0, z);
    player.root.rotation.y = yaw;
    rig.mode = "interior";
  };
  const savedPlace = vi.fn();
  const mode = createBaristaMode(host, { place, room: () => room, mia: () => mia, savePlace: savedPlace });
  registry.register(mode);
  place(BARISTA_PROMPT.x, BARISTA_PROMPT.z);
  const ui = useBarista.getState;
  let time = 0;
  const frame = async () => {
    time += 0.05;
    fade.update(0.05);
    registry.tick(0.05, false);
    registry.update({ dt: 0.05, time, x: 0, y: 0, brake: false, blocked: fade.active });
    await Promise.resolve();
  };
  const until = async (ready: () => boolean) => {
    for (let i = 0; i < 150 && !ready(); i++) await frame();
    expect(ready(), JSON.stringify(mode.state())).toBe(true);
  };
  const choose = async (key: string) => {
    await until(() => ui().choices.some((line) => line.key === key));
    mode.action("choose", key);
  };
  const pick = (row: Row, id: string) => mode.action(row, id);
  const views = [[390, 664, 419], [390, 844, 606], [1280, 800, 461], [844, 390, 240]];
  const aimAtStage = (width: number, height: number) => {
    const { cam, stage } = host.rig;
    cam.fov = width / height < 0.87 ? 62 : 55;
    cam.position.copy(stage!.pos);
    cam.lookAt(stage!.look);
    return cam;
  };
  const pixel = (point: Vector3, cam: PerspectiveCamera, width: number, height: number) => {
    const { x, y } = point.clone().project(cam);
    return { x: (1 + x) * width / 2, y: (1 - y) * height / 2 };
  };
  try {
    expect(registry.prompt(BARISTA_PROMPT.x, BARISTA_PROMPT.z, Infinity, true)).toBeNull();
    useStore.getState().updateProgress((p) => { p.sits["s72-cafe"] = { visits: 1, completions: 1, used: [], twists: [], memory: {} }; });
    expect(registry.offer("s72-cafe")).toMatchObject({ id: "barista" });
    expect(registry.prompt(BARISTA_PROMPT.x, BARISTA_PROMPT.z, Infinity, true)?.kind).toBe("barista");
    expect(registry.start("barista")).toBe(true);
    if (!reduced) expect(ui().line).toBeNull();
    await loadSituation("s72-cafe");
    await until(() => ui().line?.key === "bs_offer");
    expect(mode.offerLine()).toBe(ui().line);
    if (EDITION.helper === "lt") expect(ui().line?.sentence.nat).toBe("Norite pabandyti pabūti už prekystalio?");
    place(0, 4);
    await until(() => mode.state() === null);
    place(BARISTA_PROMPT.x, BARISTA_PROMPT.z);
    expect(registry.start("barista")).toBe(true);
    // The clip can stall even while the browser reports it playing. Intro still advances on frames.
    playback.mockImplementationOnce(() => new Promise(() => {}));
    mode.action("start");
    expect(mode.state()).toEqual({ step: "starting" });
    for (let i = 0; i < 5; i++) await frame();
    expect(player.root.position.z).toBe(BARISTA_PROMPT.z);
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThan(1);
    await until(() => mode.active);
    expect(opacity).toBe(1);
    expect(player.root.position).toEqual(staff);
    expect(player.root.rotation.y).toBe(0);
    expect(rig.mode).toBe("stage");
    const rosa = room.getObjectByName("barista-rosa")!;
    expect(rosa.position).toEqual(COUNTER_SEAT);
    const { cam, stage } = host.rig;
    expect(stage?.pos).toEqual(welcomeShot().pos);
    expect(mia.root.position).toEqual(MIA_INTRO);
    cam.position.copy(stage!.pos);
    cam.lookAt(stage!.look);
    mode.frameView(390, 664, 664);
    const introduction = cam.projectionMatrix.toArray();
    await until(() => ui().step === "arrive");
    const working = host.rig.stage!;
    // The lens clears the learner's hat and stays on the staff side of the counter.
    expect(working.pos.z).toBeGreaterThan(player.root.position.z + 0.25);
    expect(working.pos.z).toBeLessThan(-3.2);
    expect(working.pos.y).toBeGreaterThan(player.height);
    cam.position.copy(working.pos);
    cam.lookAt(working.look);
    mode.frameView(390, 664, 664);
    const workingProjection = cam.projectionMatrix.toArray();
    expect(workingProjection).not.toEqual(introduction);
    await until(() => ui().choices[0]?.key === "bs_a_hi");
    mode.frameView(390, 664, 664);
    expect(cam.projectionMatrix.toArray()).toEqual(workingProjection);
    const menu = ui().menu!;
    expect([...menu.dine.map(({ lt }) => lt), menu.milk.find(({ id }) => id === "none")?.lt])
      .toEqual(EDITION.helper === "lt" ? ["čia", "išsinešti", "be pieno"] : ["for here", "to go", "no milk"]);
    expect(opacity).toBe(0);
    expect(screen).toMatchObject({ id: "barista", kind: "menu" });
    expect(oldProps.visible).toBe(false);
    expect(mia.root.visible && player.root.visible).toBe(true);
    await until(() => mia.root.position.equals(MIA_ASIDE));
    expect(rosa.position).toEqual(COUNTER_SEAT);
    expect(Math.cos(rosa.rotation.y)).toBeLessThan(-0.99);

    for (const [i, order] of BARISTA_ORDERS.entries()) {
      await until(() => ui().choices.some((line) => line.key === "bs_a_hi"));
      await choose("bs_a_hi");
      if (i < 4) {
        for (const [j, piece] of order.pieces.entries()) {
          let finishVoice: ((ok: boolean) => void) | undefined;
          if (i === 0 && j === 0) {
            // Let the greeting finish, then hold the recorded drink while the learner works.
            await until(() => ui().choices.length === 0);
            playback.mockImplementationOnce(() => new Promise((resolve) => { finishVoice = resolve; }));
          }
          await until(() => ui().step === "order" && ui().ready && mode.state()?.piece === j);
          expect(ui().highlight).toBeNull(); // the row is shown, the answer chip is not lit
          expect(ui().row).toBe(piece.row);
          const cueCount = sfx.mock.calls.length;
          pick(piece.row, piece.id);
          if (piece.row === "milk" && piece.id === "none") expect(sfx).toHaveBeenCalledTimes(cueCount);
          if (finishVoice) {
            const serving = room.getObjectByName("barista-serving")!;
            expect(mode.state()?.piece).toBe(j);
            expect(mode.state()?.built?.drink).toBe("latte");
            expect(ui().ready).toBe(false);
            await frame();
            const fill = serving.getObjectByName("barista-cup-fill")!;
            expect(fill.visible).toBe(true);
            if (reduced) expect(fill.scale.y).toBeGreaterThan(0.15);
            else expect(fill.scale.y).toBeLessThan(0.06);
            pick(piece.row, "americano");
            expect(mode.state()?.built?.drink).toBe("latte");
            finishVoice(true);
          }
        }
        await until(() => ui().step === "build");
      } else {
        await until(() => ui().step === "order" && ui().ready);
        mode.action("row", "drink");
        const key = (key: string) => mode.input({ kind: "key", key, repeat: false, keys: new Set() });
        key("arrowright");
        await until(() => ui().step === "build" && ui().ready);
        expect(ui()).toMatchObject({ row: "drink", page: 1 });
        expect(ui()).toMatchObject({ tray: true, revealed: false, line: null });
        expect(ui().menu?.drink).toHaveLength(es ? 7 : 8);
        expect(ui().hiddenOrder).toHaveLength(order.pieces.length);
        mode.action("show");
        expect(ui().revealed).toBe(true);
        mode.action("hear");
        expect(ui().step).toBe("order");
        await until(() => ui().step === "build" && ui().ready);
        expect(ui()).toMatchObject({ row: "drink", page: 1 });
        key("1");
        expect(ui().built.drink).toBe(ui().menu!.drink[4].id);
        expect(ui()).toMatchObject({ row: "drink", page: 1 });
        for (const piece of order.pieces) pick(piece.row, piece.id);
      }
      if (i === 0) {
        const { cam, stage } = host.rig;
        const cup = room.getObjectByName("barista-serving")!.position;
        const customerFace = rosa.position.clone().setY(1.75 * (NPCS.rosa.look.height ?? 1) * 0.91);
        expect(stage!.pos).toEqual(working.pos);
        for (const [width, height, freeBottom] of [[1280, 800, 461], [390, 664, 419], [390, 844, 606], [844, 390, 240]]) {
          cam.fov = width < height ? 62 : 55;
          cam.position.copy(stage!.pos);
          cam.lookAt(stage!.look);
          mode.frameView(width, height, height);
          const estimated = cam.projectionMatrix.toArray();
          mode.frameView(width, height, freeBottom, undefined, undefined, undefined, freeBottom);
          if (width === 1280) expect(cam.projectionMatrix.toArray()).not.toEqual(estimated);
          const project = (point: Vector3) => {
            const p = point.clone().project(cam);
            return [(1 + p.x) * width / 2, (1 - p.y) * height / 2];
          };
          const [faceX, faceY] = project(customerFace);
          const [cupX, cupY] = project(cup);
          const rim = Math.abs(project(cup.clone().add(new Vector3(0.145, 0.284, 0)))[0]
            - project(cup.clone().add(new Vector3(-0.145, 0.284, 0)))[0]);
          expect(faceX).toBeGreaterThan(0);
          expect(faceX).toBeLessThan(width);
          expect(faceY).toBeGreaterThan(width > height && height <= 520 ? 42 : 56);
          expect(cupY).toBeGreaterThan(faceY);
          expect(cupY).toBeLessThan(freeBottom - 12);
          expect(cupX).toBeGreaterThan(20);
          expect(cupX).toBeLessThan(width - 20);
          expect(rim, `${width}×${height}`).toBeGreaterThanOrEqual(30);
          if (es) {
            const display = room.getObjectByName("barista-pastry-display")!;
            const [concha, cuernito, dona] = [-0.31, 0, 0.31].map((offset) =>
              project(display.position.clone().add(new Vector3(offset, 0.09, 0))));
            for (const [x, y] of [concha, cuernito, dona]) {
              expect(x).toBeGreaterThan(20);
              expect(x).toBeLessThan(width - 20);
              expect(y).toBeGreaterThan(faceY);
              expect(y).toBeLessThan(freeBottom - 12);
            }
            expect(Math.abs(dona[0] - concha[0]) / 2).toBeGreaterThan(22);
          }
        }
        pick("size", "large");
        mode.action("give");
        expect(ui().line?.key).toBe("bs_c_sorry");
        await until(() => ui().step === "correction" && ui().ready);
        expect(ui().highlight?.id).toBe("medium");
        pick("size", "medium");
        expect(ui().highlight).toBeNull();
        expect(ui().step).toBe("correction");
        mode.action("give");
        expect(mode.state()?.served).toBe(0);
        await until(() => ui().step === "build");
        expect(mode.state()?.wrong).toBe(1);
      }
      if (i === 5) {
        const before = room.getObjectsByProperty("name", "barista-serving").find((item) => item.position.equals(CUP_AT))!;
        pick("milk", "whole");
        mode.action("give");
        await until(() => ui().step === "correction" && ui().ready);
        expect(ui().highlight).toMatchObject({ row: "milk", id: "oat" });
        pick("milk", "oat");
        await until(() => ui().step === "build");
        const fill = before.getObjectByName("barista-cup-fill") as Mesh<never, MeshStandardMaterial>;
        await until(() => fill.material.color.getHexString() === "d3a36d");
        expect(room.getObjectsByProperty("name", "barista-serving").find((item) => item.position.equals(CUP_AT))).toBe(before);
      }
      const drink = room.getObjectsByProperty("name", "barista-serving").find((item) => item.position.equals(CUP_AT))!;
      expect(drink).toBeDefined();
      const [width, height, trayTop] = views[i % views.length];
      const cam = aimAtStage(width, height);
      mode.frameView(width, height, trayTop, undefined, undefined, undefined, trayTop);
      const orderLens = cam.projectionMatrix.toArray();
      if (i === 5) {
        const recipient = (mode as unknown as { run: { customer: { ch: GameCharacter } } }).run.customer.ch;
        await until(() => recipient.root.position.equals(COUNTER_SEAT));
        const restHand = recipient.rightHand.getWorldPosition(new Vector3());
        let angle = 0;
        const handle = { style: { setProperty(name: string, value: string) {
          if (name === "--serve-angle") angle = parseFloat(value);
        } } } as unknown as HTMLElement;
        mode.frameView(width, height, trayTop, undefined, undefined, handle, trayTop);
        const drag = (phase: Parameters<typeof mode.dragServing>[0], pixels: number) =>
          mode.dragServing(phase, Math.cos(angle) * pixels, Math.sin(angle) * pixels);
        const start = drink!.position.clone();
        drag("move", -30);
        expect(drink!.position).toEqual(start);
        drag("move", 12);
        expect(drink!.position.distanceTo(CUP_SERVED)).toBeLessThan(start.distanceTo(CUP_SERVED));
        const partial = drink!.position.clone();
        await frame();
        expect(recipient.rightHand.getWorldPosition(new Vector3()).equals(restHand)).toBe(reduced);
        drag("release", 12);
        if (!reduced) {
          expect(drink!.position).toEqual(partial);
          await frame();
          expect(drink!.position.distanceTo(start)).toBeGreaterThan(0);
          expect(drink!.position.distanceTo(start)).toBeLessThan(partial.distanceTo(start));
          await frame();
          expect(drink!.position.equals(start)).toBe(false);
          await frame();
        }
        expect(drink!.position).toEqual(start);
        drag("move", 50);
        const pushed = drink!.position.clone();
        drag("cancel", 50);
        if (!reduced) expect(drink!.position).toEqual(pushed);
        await until(() => drink!.position.equals(start));
        drag("release", 50);
        expect(drink!.position).toEqual(pushed);
        await frame();
        if (reduced) expect(drink!.position).toEqual(pushed);
        else expect(drink!.position.distanceTo(CUP_SERVED)).toBeLessThan(pushed.distanceTo(CUP_SERVED));
      } else if (i === 1) {
        expect(mode.input({ kind: "key", key: "enter", keys: new Set(), repeat: false })).toBe(true);
      } else mode.action("give");
      expect(ui().step).toBe("handover");
      mode.frameView(width, height, height);
      expect(cam.projectionMatrix.toArray()).toEqual(orderLens);

      await until(() => ui().handed);
      const beforeCollection = sfx.mock.calls.filter(([key, intensity]) => key === "cupTap" && intensity === 0.85);
      expect(beforeCollection).toHaveLength(i + 1);
      for (let frameIndex = 0; frameIndex < 10; frameIndex++) await frame();
      expect(ui().handed).toBe(true);
      for (let frameIndex = 0; frameIndex < 3; frameIndex++) await frame();
      expect(ui().handed).toBe(false);
      mode.frameView(width, height, height);
      const slideLens = cam.projectionMatrix.toArray();
      expect(slideLens).toEqual(orderLens);
      const run = (mode as unknown as { run: { serving: Group; customer: { serving: Group; ch: GameCharacter; leaving?: boolean };
        queued?: { path: Vector3[]; ch: GameCharacter }; mia: { path: Vector3[]; ch: GameCharacter } } }).run;
      expect(run.customer.serving).toBe(drink);
      expect(run.serving).toBe(drink);
      const hand = run.customer.ch.rightHand.getWorldPosition(new Vector3());
      expect(drink!.position.clone().add(new Vector3(-0.135, 0.18, 0.018)).distanceTo(hand)).toBeLessThan(0.001);
      expect(drink!.position.distanceTo(CUP_SERVED),
        `${order.npc}: ${drink!.position.toArray()} with guest at ${run.customer.ch.root.position.toArray()}`).toBeLessThan(0.06);
      await until(() => ui().price === order.price);
      mode.frameView(width, height, height - 140);
      expect(cam.projectionMatrix.toArray()).toEqual(slideLens);
      await choose(order.priceLine);
      await until(() => ui().choices.some(({ key }) => key === "bs_a_welcome"));
      expect(run.customer.leaving ?? false).toBe(i > 0);
      if (i === 0) {
        expect(run.queued?.path.at(-1)).not.toEqual(COUNTER_SEAT);
        await choose("bs_a_welcome");
      } else {
        const next = run.queued ?? run.mia;
        const approaching = next.ch.root.position.clone();
        expect(next.path.at(-1)).toEqual(COUNTER_SEAT);
        await frame();
        expect(next.ch.root.position.distanceTo(COUNTER_SEAT)).toBeLessThan(approaching.distanceTo(COUNTER_SEAT));
        expect(ui().step).toBe("reply");
        if (i === 1) {
          let finishReply: ((ok: boolean) => void) | undefined;
          playback.mockImplementationOnce(() => new Promise((resolve) => { finishReply = resolve; }));
          await choose("bs_a_welcome");
          for (let elapsed = 0; elapsed < 40; elapsed++) await frame();
          expect(ui().step).toBe("reply");
          expect(run.queued).toBe(next);
          expect(next.ch.root.position).toEqual(COUNTER_SEAT);
          expect(finishReply).toBeDefined();
          finishReply?.(true);
        }
      }
      if (i > 1) {
        const paidCustomer = run.customer;
        expect(ui().price).toBeNull();
        await until(() => run.customer !== paidCustomer || ui().step === "closing");
      }
    }

    await until(() => ui().result?.served === 6);
    expect(ui().result).toMatchObject({ firstTime: 4, served: 6, cards: es ? 30 : 32 });
    expect(ui().result?.review).toEqual(expect.arrayContaining([
      expect.objectContaining({ situationId: "s72-cafe", sentence: expect.objectContaining({ en: es ? "Para aquí" : "For here" }) }),
    ]));
    expect(mia.root.position).toEqual(COUNTER_SEAT);
    for (const [width, height] of views) {
      const cardTop = width > height && height <= 520 ? height * 0.42 : height - 300;
      const cam = aimAtStage(width, height);
      mode.frameView(width, height, cardTop);
      const { x, y } = pixel(mia.root.position.clone().setY(mia.height * 0.91), cam, width, height);
      expect(x).toBeGreaterThan(width * 0.25);
      expect(x).toBeLessThan(width * 0.75);
      expect(y).toBeGreaterThan(60);
      expect(y + 32).toBeLessThan(cardTop);
    }
    expect(sfx.mock.calls.filter(([key]) => key === "baristaRegister")).toHaveLength(6);
    expect(sfx.mock.calls.filter(([key]) => key === "baristaIce")).toHaveLength(1);
    expect(playback).toHaveBeenCalledWith(npcVoice(NPCS.mia), 1, es ? "¿Quiere probar de este lado de la barra?" : "Want to try my side of the counter?", expect.anything());
    expect(playback).toHaveBeenCalledWith(coachVoice("f"), 1, es ? "Ay, perdón, eso no es lo que pedí." : "Oh, sorry, that's not what I ordered.", expect.anything());
    expect(playback).toHaveBeenCalledWith(coachVoice("m"), 1, es ? "Quisiera un capuchino, por favor." : "I'd like a cappuccino, please.", expect.anything());
    expect(playback).toHaveBeenCalledWith(coachVoice("m"), 1, es ? "¡Muchas gracias!" : "Thank you very much!", expect.anything());
    mode.action("again");
    await until(() => ui().choices[0]?.key === "bs_a_hi");
    expect(ui().result).toBeNull();
    expect(mode.state()).toMatchObject({ customer: 1, wrong: 0, served: 0, help: 0 });
    await choose("bs_a_hi");
    let completeLate: ((ok: boolean) => void) | undefined;
    playback.mockImplementationOnce(() => new Promise((resolve) => { completeLate = resolve; }));
    await until(() => ui().step === "order" && ui().ready);
    pick("drink", "latte");
    const interrupted = room.getObjectByName("barista-serving")!;
    await frame();
    expect(interrupted.getObjectByName("barista-cup-fill")!.visible).toBe(true);
    registry.exit();
    await until(() => !fade.active);
    completeLate?.(true);
    await frame();
    expect(mode.state()).toBeNull();
    expect(screen).toBeNull();
    expect(room.children).toEqual([oldProps]);
    expect(oldProps.visible && mia.root.visible && player.root.visible).toBe(true);
    expect(player.root.position.z).toBe(BARISTA_PROMPT.z);
    expect(mia.root.position).toEqual(staff);
    expect(mia.busy).toBe("wipe");
    expect(mia.handSurface).toBe(worktop);
    expect(rig.mode).toBe("interior");
    expect(rig.cam.zoom).toBe(1);
    expect(savedPlace).toHaveBeenCalledOnce();
  } finally {
    registry.dispose();
    vi.unstubAllGlobals();
  }
});
