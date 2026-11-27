import { expect, it, vi } from "vitest";
import { Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Vector3 } from "three";
import { BARISTA_ORDERS, type Row } from "../src/content/barista";
import { loadSituation } from "../src/content/situations/catalog";
import { COUNTER_SEAT, MIA_ASIDE } from "../src/game/barista/framing";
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

it("runs the counter offer, guided correction, concealed order, scoring and cleanup through the mode registry", async () => {
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const player = createCharacter(NPCS.rosa.look);
  const mia = createCharacter(NPCS.mia.look);
  const staff = new Vector3(-1.2, 0, -4.2);
  mia.root.position.copy(staff);
  mia.busy = "wipe";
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
  const views = [[390, 664, 419], [390, 844, 606], [1280, 800, 478], [844, 390, 240]];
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
    expect(ui().line).toBeNull();
    await loadSituation("s72-cafe");
    await until(() => ui().line?.key === "bs_offer");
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
    expect(rosa.position.z).toBe(5.8);
    await until(() => ui().choices[0]?.key === "bs_a_hi");
    const menu = ui().menu!;
    expect([...menu.dine.map(({ lt }) => lt), menu.milk.find(({ id }) => id === "none")?.lt])
      .toEqual(EDITION.helper === "lt" ? ["čia", "išsinešti", "be pieno"] : ["for here", "to go", "no milk"]);
    expect(opacity).toBe(0);
    expect(screen).toMatchObject({ id: "barista", kind: "menu" });
    expect(oldProps.visible).toBe(false);
    expect(mia.root.visible && player.root.visible).toBe(true);
    expect(mia.root.position).toEqual(MIA_ASIDE);
    expect(rosa.position).toEqual(COUNTER_SEAT);
    expect(Math.cos(rosa.rotation.y)).toBeLessThan(-0.99);

    for (const [i, order] of BARISTA_ORDERS.entries()) {
      await until(() => ui().choices.some((line) => line.key === "bs_a_hi"));
      if (i > 0) expect(room.getObjectByName(`barista-${order.npc}`)?.position.equals(COUNTER_SEAT)).toBe(false);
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
          expect(ui().highlight?.id).toBe(i < 2 ? piece.id : undefined);
          pick(piece.row, piece.id);
          if (finishVoice) {
            const serving = room.getObjectByName("barista-serving")!;
            expect(mode.state()?.piece).toBe(j);
            expect(mode.state()?.built?.drink).toBe("latte");
            expect(ui().ready).toBe(false);
            await frame();
            const fill = serving.getObjectByName("barista-cup-fill")!;
            expect(fill.visible).toBe(true);
            expect(fill.scale.y).toBeLessThan(0.06);
            pick(piece.row, "americano");
            expect(mode.state()?.built?.drink).toBe("latte");
            finishVoice(true);
          }
        }
        await until(() => ui().step === "build");
      } else {
        await until(() => ui().step === "build" && ui().ready);
        expect(ui()).toMatchObject({ tray: true, revealed: false, line: null });
        expect(ui().menu?.drink).toHaveLength(es ? 7 : 8);
        expect(ui().hiddenOrder).toHaveLength(order.pieces.length);
        mode.action("show");
        expect(ui().revealed).toBe(true);
        mode.action("hear");
        expect(ui().step).toBe("order");
        await until(() => ui().step === "build" && ui().ready);
        for (const piece of order.pieces) pick(piece.row, piece.id);
      }
      if (i === 0) {
        const { cam, stage } = host.rig;
        const cup = room.getObjectByName("barista-serving")!.position;
        const customerFace = rosa.position.clone().setY(1.75 * (NPCS.rosa.look.height ?? 1) * 0.91);
        expect(stage!.pos.z).toBeLessThan(staff.z);
        for (const [width, height, freeBottom] of [[1280, 800, 478], [390, 664, 419], [390, 844, 606], [844, 390, 240]]) {
          cam.fov = width < height ? 62 : 55;
          cam.position.copy(stage!.pos);
          cam.lookAt(stage!.look);
          mode.frameView(width, height, freeBottom);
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
          expect(faceY).toBeGreaterThan(56);
          expect(cupY).toBeGreaterThan(faceY);
          expect(cupY).toBeLessThan(freeBottom - 10);
          expect(cupX).toBeGreaterThan(20);
          expect(cupX).toBeLessThan(width - 20);
          expect(rim, `${width}×${height}`).toBeGreaterThanOrEqual(30);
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
      mode.frameView(width, height, trayTop);
      const orderLens = cam.projectionMatrix.toArray();
      mode.action("give");
      expect(ui().step).toBe("handover");
      mode.frameView(width, height, height);
      expect(cam.projectionMatrix.toArray()).toEqual(orderLens);

      await until(() => ui().handed);
      mode.frameView(width, height, height);
      const slideLens = cam.projectionMatrix.toArray();
      if (width > 600) expect(slideLens).toEqual(orderLens);
      const run = (mode as unknown as { run: { serving: Group; customer: { serving: Group; ch: GameCharacter; leaving?: boolean } } }).run;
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
      await choose("bs_a_welcome");
      expect(run.customer.leaving ?? false).toBe(i > 0);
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
    expect(sfx.mock.calls.filter(([key]) => key === "coin")).toHaveLength(6);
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
    expect(rig.mode).toBe("interior");
    expect(rig.cam.zoom).toBe(1);
    expect(savedPlace).toHaveBeenCalledOnce();
  } finally {
    registry.dispose();
    vi.unstubAllGlobals();
  }
});
