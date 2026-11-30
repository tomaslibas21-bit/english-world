import { Group, Plane, Raycaster, Vector2, Vector3 } from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { audio } from "../src/game/audio";
import { BilliardsMode } from "../src/game/billiards/mode";
import { useBilliards, type Phase } from "../src/game/billiards/store";
import { FELT_Y, TABLE_X, type TableView } from "../src/game/billiards/table";
import { POCKETS, RADIUS } from "../src/game/billiards/physics";
import { CameraRig } from "../src/game/camera";
import type { GameCharacter } from "../src/game/characters";
import type { ModeHost } from "../src/game/kit/host";
import { PadButton } from "../src/game/padButtons";

function game() {
  const noop = () => {};
  const player = { root: new Group(), height: 1.7 } as GameCharacter;
  const tina = { root: new Group(), height: 1.65, rightHand: new Group(), talk: noop, update: noop } as unknown as GameCharacter;
  const rig = new CameraRig(1280 / 800);
  const drawCue = vi.fn<TableView["drawCue"]>();
  const mode = new BilliardsMode({
    player: () => player, rig, canStart: () => true, prepare: noop, entered: noop, left: noop,
    scoreShot: () => null, updatePose: noop, time: () => 1,
  } as unknown as ModeHost, {
    table: () => ({ setRack: noop, hideAim: noop, indicate: noop, markCall: noop, sync: noop, drawAim: noop, drawCue }) as unknown as TableView,
    tina: () => tina, place: (x, z, rot) => { player.root.position.set(x, 0, z); player.root.rotation.y = rot; }, save: noop,
  });
  const debug = mode.debug()!;
  async function clockUntil(...phases: Phase[]) {
    for (let i = 0; i < 250 && !phases.includes(useBilliards.getState().phase); i++) {
      mode.update({ dt: 0.05, blocked: false, time: i * 0.05, x: 0, y: 0, brake: false });
      await Promise.resolve();
    }
    expect(phases).toContain(useBilliards.getState().phase);
    return debug.state()!;
  }
  return { mode, debug, clockUntil, rig, player, tina, drawCue };
}

beforeEach(() => {
  vi.stubGlobal("document", { hidden: false });
  vi.stubGlobal("window", { innerWidth: 1280, innerHeight: 800, navigator: { maxTouchPoints: 0 } });
  vi.spyOn(audio, "play").mockResolvedValue(true);
  vi.spyOn(audio, "stop").mockImplementation(() => {});
  vi.spyOn(audio, "sfx").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("uses the Shift-arrow aim increment while LB is held", async () => {
  const { mode, debug, clockUntil } = game();
  const angle = () => debug.state()!.angle;
  const degrees = (from: number) => (angle() - from) * 180 / Math.PI;
  try {
    mode.start("solids");
    await clockUntil("break");
    const start = angle();
    mode.padTick(null, PadButton.LB, 0, 0, 0, PadButton.LB);
    expect(angle()).toBe(start);
    mode.padTick(null, 0, 0, 0, PadButton.Right, PadButton.LB);
    expect(degrees(start)).toBeCloseTo(-0.1);
    mode.input({ kind: "key", key: "arrowleft", repeat: false, keys: new Set(), shift: true });
    expect(angle()).toBeCloseTo(start);
    mode.padTick(null, 0, PadButton.LB, 0, PadButton.Left, 0);
    expect(degrees(start)).toBeCloseTo(0.5);
  } finally {
    mode.exit();
  }
});

it("releases a shot from its own input and cancels only the pad charge on pad loss", async () => {
  const { mode, clockUntil } = game();
  const space = () => mode.input({ kind: "key", key: " ", repeat: false, keys: new Set() });
  const pad = (down: boolean) => mode.padTick(null, down ? PadButton.A : 0, down ? 0 : PadButton.A, 0, 0);
  const charge = () => mode.update({ dt: 0.35, time: 1, x: 0, y: 0, brake: false, blocked: false });
  try {
    mode.start("solids");
    await clockUntil("break");

    pad(true);
    charge();
    expect(useBilliards.getState().power).toBeGreaterThan(0);
    space();
    expect(mode.release(" ")).toBe(false);
    mode.padCancel();
    pad(false);
    expect(useBilliards.getState()).toMatchObject({ phase: "break", power: 0 });

    space();
    charge();
    pad(true);
    mode.padCancel();
    pad(false);
    expect(useBilliards.getState().phase).toBe("break");
    expect(useBilliards.getState().power).toBeGreaterThan(0);
    expect(mode.release(" ", true)).toBe(true);

    pad(true);
    charge();
    space();
    expect(mode.release(" ")).toBe(false);
    pad(false);
    expect(useBilliards.getState().phase).toBe("rolling");
  } finally {
    mode.exit();
  }
});

it("chooses a group by tapping a voiced example and plays Tina's two call pieces in order", async () => {
  const { mode, debug, clockUntil } = game();
  try {
    expect(mode.conversation).toEqual({ situation: "x01-pool-hall", label: "Žaisti biliardą" });
    expect(mode.event("billiards", { group: "solids" })).toBe("solids");
    expect(mode.start()).toBe(true);
    expect((await clockUntil("group")).choices.map(({ key }) => key)).toEqual(["h_solids", "h_stripes"]);
    mode.action("choice", "h_stripes");
    expect(await clockUntil("break")).toMatchObject({ group: "stripes", shots: 0 });
    debug.shoot(0.08);
    debug.settle();
    const listening = await clockUntil("listen");
    expect(listening).toMatchObject({ side: "tina", reveal: true, shots: 0 });
    expect(listening.call?.pieces).toHaveLength(2);
    expect(vi.mocked(audio.play).mock.calls.slice(-2).map((args) => args[2])).toEqual(listening.call?.pieces?.map((piece) => piece.say));
    mode.action("ball", String(listening.ai!.ball));
    mode.action("pocket", listening.ai!.pocket);
    expect(debug.state()?.correct).toBe(true);
    await clockUntil("rolling");
    debug.settle();
    await clockUntil("call", "listen");
  } finally {
    mode.exit();
  }
  expect(debug.state()).toBeNull();
});

it("fits the entire rail box and clears the actors while aiming at all three sizes", async () => {
  const { mode, debug, rig, player, tina, clockUntil } = game();
  try {
    mode.start("solids");
    await clockUntil("break");
    rig.update(0.05, 0, false, true, true);
    for (const [w, h, footer] of [[1280, 800, 173], [390, 844, 248], [390, 664, 264]]) {
      Object.assign(window, { innerWidth: w, innerHeight: h });
      rig.cam.aspect = w / h;
      const rect = { left: 14, top: 98, width: w - 70, height: h - 98 - footer };
      expect(mode.frameView(w, h, undefined)).toBe(false);
      expect(mode.frameView(w, h, { ...rect, height: 0 } as DOMRect)).toBe(false);
      expect(mode.frameView(w, h, rect as DOMRect)).toBe(true);
      const { table } = debug.state()!;
      expect(table.left).toBeGreaterThan(rect.left);
      expect(table.right).toBeLessThan(rect.left + rect.width);
      expect(table.top).toBeGreaterThan(rect.top);
      expect(table.bottom).toBeLessThan(h - footer);
      expect(table.height).toBeGreaterThan(table.width);
      // Simulate a character crossing the table-facing camera ray during a slide.
      player.root.position.set(0, 0, 0.85);
      tina.root.position.set(0.6, 0, 0.85);
      mode.frameView(w, h, rect as DOMRect);
      expect(player.root.visible).toBe(false);
      expect(tina.root.visible).toBe(false);
    }
  } finally {
    mode.exit();
  }
  expect(player.root.visible && tina.root.visible).toBe(true);
});

it("publishes the current Space charge on both sides of the peak and fires on release", async () => {
  const { mode, debug, clockUntil } = game();
  try {
    mode.start("solids");
    await clockUntil("break");
    expect(mode.input({ kind: "key", key: " ", repeat: false, keys: new Set() })).toBe(true);
    const step = (frames: number) => {
      for (let i = 0; i < frames; i++) mode.update({ dt: 0.05, time: i * 0.05, x: 0, y: 0, brake: false, blocked: false });
      return useBilliards.getState().power;
    };
    expect(step(12)).toBeCloseTo(0.5);
    expect(step(12)).toBeCloseTo(1);
    expect(step(12)).toBeCloseTo(0.5);
    expect(mode.release(" ")).toBe(true);
    expect(debug.state()?.phase).toBe("rolling");
  } finally {
    mode.exit();
  }
});

it.each([
  ["correct", 0.8],
  ["wrong ball", 1.4],
  ["wrong pocket", 1.4],
] as const)("corrects %s on the felt and strikes once at %ss", async (kind, contact) => {
  const { mode, debug, clockUntil, rig } = game();
  const advance = (dt: number) => mode.update({ dt, time: 1, x: 0, y: 0, brake: false, blocked: false });
  const rect = { left: 240, right: 860, top: 20, bottom: 780, width: 620, height: 760 } as DOMRect;
  const pockets = () => {
    expect(mode.frameView(1280, 800, rect)).toBe(true);
    return rig.cam.projectionMatrix.toArray();
  };
  try {
    mode.start("solids");
    await clockUntil("break");
    const initial = pockets();
    debug.shoot(0.08);
    debug.settle();
    const { ai, available, call } = await clockUntil("listen");
    expect(pockets()).toEqual(initial);
    const answer = {
      ball: kind === "wrong ball" ? available.find((id) => id !== ai!.ball)! : ai!.ball,
      pocket: kind === "wrong pocket" ? ai!.pocket === "fl" ? "nr" : "fl" : ai!.pocket,
    };
    mode.action("ball", String(answer.ball));
    mode.action("ball", String(answer.ball));
    mode.action("pocket", answer.pocket);
    expect(useBilliards.getState()).toMatchObject({ phase: "feedback", correct: kind === "correct",
      correction: { answer, actual: ai }, reveal: true, call });
    expect(vi.mocked(audio.sfx).mock.calls.filter(([name]) => name === "tick")).toHaveLength(2);
    expect(pockets()).toEqual(initial);
    for (let elapsed = 0; elapsed < contact * 100 - 1; elapsed++) advance(0.01);
    expect(pockets()).toEqual(initial);
    expect(useBilliards.getState()).toMatchObject({ phase: "rolling", correction: null, call });
    const strikes = () => vi.mocked(audio.sfx).mock.calls.filter(([name]) => name === "cueStrike").length;
    expect(strikes()).toBe(0);
    advance(0.02);
    expect(strikes()).toBe(1);
    advance(0.04);
    advance(0.04);
    expect(strikes()).toBe(1);
  } finally {
    mode.exit();
  }
});

it("charges from zero and cancels a pointer pull without releasing a shot", async () => {
  const { mode, clockUntil } = game();
  try {
    mode.start("solids");
    await clockUntil("break");
    mode.action("power-start");
    expect(useBilliards.getState().power).toBe(0);
    mode.action("power", "0.25");
    mode.padTick(null, PadButton.A, 0, 0, 0);
    expect(useBilliards.getState().power).toBe(0.25);
    mode.action("power-end");
    mode.action("shoot");
    expect(useBilliards.getState()).toMatchObject({ phase: "break", power: 0 });
    mode.action("power-start");
    mode.action("power", "0.12");
    mode.action("shoot");
    expect(useBilliards.getState().phase).toBe("rolling");
  } finally {
    mode.exit();
  }
});

it("selects the nearest 22px felt target even when the tap is outside the rail", async () => {
  const { mode, debug, clockUntil, rig } = game();
  const pixel = ({ x, z }: { x: number; z: number }, y: number) => {
    const p = new Vector3(x, y, z).project(rig.cam);
    return [(p.x + 1) * 640, (1 - p.y) * 400];
  };
  const tap = (x: number, y: number) => mode.action("tap", `${x},${y}`);
  try {
    mode.start("solids");
    await clockUntil("break");
    debug.shoot(0.08);
    debug.settle();
    const { available } = await clockUntil("listen");
    const ball = { id: available[0], x: -0.45, z: 0 };
    debug.layout([ball]);
    const area = { left: 220, top: 22, right: 845, bottom: 252, width: 625, height: 230 } as DOMRect;
    rig.update(0.05, 0, false, true, true);
    mode.frameView(1280, 800, area);
    const [x, y] = pixel(POCKETS.ls, FELT_Y);
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((x - 21) / 640 - 1, 1 - y / 400), rig.cam);
    const felt = new Plane(new Vector3(0, 1, 0), -FELT_Y);
    expect(ray.ray.intersectPlane(felt, new Vector3())!.x).toBeLessThan(-TABLE_X - 0.055);
    tap(x - 23, y);
    expect(debug.state()?.selection).toEqual({});
    tap(x - 21, y);
    expect(debug.state()?.selection).toEqual({ pocket: "ls" });
    const p = pixel(ball, FELT_Y + RADIUS);
    expect(Math.hypot(p[0] - x, p[1] - y)).toBeLessThan(19);
    tap(p[0], p[1]);
    expect(debug.state()?.correction?.answer).toEqual({ ball: ball.id, pocket: "ls" });
  } finally { mode.exit(); }
});

it("sets the phone cue on Tina's announced line and limits withdrawal at the far rail", async () => {
  vi.stubGlobal("window", { innerWidth: 390, innerHeight: 844, screen: { width: 390, height: 844 }, navigator: { maxTouchPoints: 1 } });
  const { mode, debug, clockUntil, rig, drawCue } = game();
  const area = { left: 10, right: 330, top: 86, bottom: 535, width: 320, height: 449 } as DOMRect;
  try {
    mode.start("solids");
    await clockUntil("break");
    debug.shoot(0.08);
    debug.settle();
    await clockUntil("tina");
    debug.layout([
      { id: 0, x: 0.2, z: -0.91 }, { id: 10, x: -0.22, z: -0.36 },
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15].map((id, i) =>
        ({ id, x: -0.40 + i % 5 * 0.19, z: 0.65 + Math.floor(i / 5) * 0.13 })),
    ]);
    expect((await clockUntil("listen")).ai).toEqual({ ball: 10, pocket: "ls" });
    rig.resize(390, 844, false);
    rig.update(0.05, 0, false, true, true);
    mode.frameView(390, 844, area);
    mode.action("ball", "10");
    mode.action("pocket", "rs");
    expect(useBilliards.getState()).toMatchObject({ correct: false, phase: "feedback" });
    const [cue, angle, pull] = drawCue.mock.lastCall!;
    expect(angle).toBe(debug.state()?.angle);
    expect(pull).toBeLessThan(RADIUS + 0.16);
    const tip = new Vector3(cue.x - Math.sin(angle) * pull, FELT_Y + RADIUS, cue.z - Math.cos(angle) * pull).project(rig.cam);
    expect((1 - tip.y) * 422).toBeGreaterThan(area.top + 5);
  } finally { mode.exit(); }
});
