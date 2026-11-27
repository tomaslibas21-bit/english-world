import { afterEach, describe, expect, it, vi } from "vitest";
import { Box3, Color, Vector3, type WebGLRenderer } from "three";
import { CinemaMode } from "../src/game/cinema/mode";
import { CINEMA_SEAT, FILM_SECONDS, SHOTS } from "../src/game/cinema/program";
import { useCinema } from "../src/game/cinema/state";
import type { ModeHost } from "../src/game/kit/host";
import { ModeRegistry } from "../src/game/kit/modes";
import { townCanvasDocument } from "../tools/town-canvas-stub";

const { pose, draw, dispose, cut, radio, audio, conv } = vi.hoisted(() => {
  const cut = vi.fn();
  return { pose: vi.fn(), draw: vi.fn(), dispose: vi.fn(), cut, radio: { hold: vi.fn(), release: vi.fn() },
    audio: { pluck: vi.fn(() => cut), hush: vi.fn() }, conv: { active: false, completed: false } };
});
vi.mock("../src/game/cinema/film", () => ({ HarborFilm: class { pose = pose; draw = draw; dispose = dispose; } }));
vi.mock("../src/radio", () => ({ radio }));
vi.mock("../src/game/audio", () => ({ audio }));
vi.mock("../src/state/store", () => ({ useStore: { getState: () => ({ conv, setHud: vi.fn() }) } }));

function theater(reduced = false) {
  let museum = false;
  const page = { hidden: false };
  vi.stubGlobal("document", page);
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
  const player = { setAnim: vi.fn(), seatY: 0.5 };
  const host = { player: () => player, canStart: () => true, entered: vi.fn(), left: vi.fn(), place: vi.fn(),
    prepare: vi.fn(), rides: {} };
  const mode = new CinemaMode(host as unknown as ModeHost, () => museum);
  expect(mode.start()).toBe(false);
  museum = true;
  const renderer = { getPixelRatio: () => 1 } as WebGLRenderer;
  return { mode, host, page, player, frame: (dt: number, width = 390) => mode.project(renderer, width, 664, dt) };
}

function projector() {
  const render = vi.fn(), setScissor = vi.fn();
  const renderer = { getClearColor: (color: Color) => color, getClearAlpha: () => 1,
    setClearColor() {}, clear() {}, setViewport() {}, setScissorTest() {}, setScissor, render } as unknown as WebGLRenderer;
  return { renderer, render, setScissor };
}

afterEach(() => {
  conv.active = conv.completed = false;
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("the museum theater", () => {
  it("offers the cartoon on completion and launches it when the lesson closes", () => {
    const { mode, host } = theater();
    const registry = new ModeRegistry({ read: () => null, set: vi.fn() });
    registry.register(mode);
    const id = "x09-box-office";
    conv.active = true;
    expect(registry.offer(id)).toBeNull();
    expect(registry.queue("cinema")).toBe(false);
    conv.completed = true;
    expect(registry.offer("s70-museum")).toBeNull();
    expect(registry.offer(id)).toEqual({ id: "cinema", label: "Žiūrėti filmuką", labelEn: "Watch the cartoon" });
    expect(registry.queue("cinema")).toBe(true);
    expect(mode.active).toBe(false);
    conv.active = false;
    registry.launchQueued();
    expect(mode.active).toBe(true);
    expect(conv.completed).toBe(true);
    expect(host.place).toHaveBeenCalledWith(CINEMA_SEAT.x, CINEMA_SEAT.z, CINEMA_SEAT.heading);
    registry.dispose();
  });

  it("holds the approaching gull clear of the lighthouse and uses the red band at chase crossings", async () => {
    vi.stubGlobal("document", townCanvasDocument());
    const { HarborFilm } = await vi.importActual<typeof import("../src/game/cinema/film")>("../src/game/cinema/film");
    const film = new HarborFilm();
    const bird = film["bird"], camera = film["camera"];
    const { renderer } = projector();
    try {
      for (const time of [5, SHOTS[1].still, 13.9]) {
        film.pose(time, 1, 0);
        expect(bird.position.x - 0.3).toBeGreaterThan(-0.3);
        expect(bird.position.x + 0.5).toBeLessThan(1.9);
      }
      for (const [shot, time] of [[2, 20.6], [3, 29.7], [4, SHOTS[4].still], [5, 58]]) {
        film.pose(time, shot, 0);
        film.draw(renderer, 1280, 800);
        camera.updateMatrixWorld();
        expect(Math.abs(bird.position.x - 2.4)).toBeLessThan(0.64);
        const body = bird.localToWorld(new Vector3(0, 0.18, 0)).project(camera);
        const band = [11, 13.8].map(y => new Vector3(2.4, y * 0.19 - 0.82, -14.6).project(camera).y);
        expect(body.y).toBeGreaterThan(band[0]);
        expect(body.y).toBeLessThan(band[1]);
      }
    } finally { film.dispose(); }
  });

  it("frames the keeper's hand, lunch, gull and whole lighthouse in every portrait shot with one render", async () => {
    vi.stubGlobal("document", townCanvasDocument());
    const { HarborFilm } = await vi.importActual<typeof import("../src/game/cinema/film")>("../src/game/cinema/film");
    const film = new HarborFilm(), camera = film["camera"];
    const { renderer, render, setScissor } = projector();
    const bounds = new Box3();
    const tower = new Box3(new Vector3(1.76, -0.86, -15.64), new Vector3(3.04, 3.34, -14.36));
    const inside = (point: Vector3) => {
      const { x, y } = point.clone().project(camera);
      return Math.abs(x) < 1 && Math.abs(y) < 1;
    };
    const fits = ({ min, max }: Box3) => [min.x, max.x].every(x => [min.y, max.y].every(y =>
      [min.z, max.z].every(z => inside(new Vector3(x, y, z)))));
    try {
      for (let frame = SHOTS[1].start * 24; frame < FILM_SECONDS * 24; frame++) {
        const time = frame / 24;
        const shot = SHOTS.findLastIndex(cut => time >= cut.start);
        film.pose(time, shot, 1 / 24);
        film.draw(renderer, 390, 844);
        camera.updateMatrixWorld();
        expect(inside(film["hand"]), `hand at ${time}s`).toBe(true);
        expect(fits(bounds.setFromObject(film["lunch"], true)), `lunch at ${time}s`).toBe(true);
        const gull = film["flying"].visible ? film["flying"] : film["perched"];
        bounds.setFromObject(gull, true);
        expect(fits(bounds), `gull at ${time}s: ${bounds.min.toArray()} to ${bounds.max.toArray()}`).toBe(true);
        expect(fits(tower), `lighthouse at ${time}s`).toBe(true);
      }
      expect(render).toHaveBeenCalledTimes((FILM_SECONDS - SHOTS[1].start) * 24);
      expect(setScissor).toHaveBeenLastCalledWith(0, 301, 390, 293);
      film.draw(renderer, 844, 390);
      expect(setScissor).toHaveBeenLastCalledWith(157, 72, 529, 298);
      expect(camera.top / camera.right).toBeCloseTo(9 / 16);
      film.draw(renderer, 1280, 800);
      expect(setScissor).toHaveBeenLastCalledWith(11, 72, 1258, 708);
      expect(camera.position.x).toBe(0.1);
    } finally { film.dispose(); }
  });

  it("starts from the bench and releases the seat, scene and sound on skip or completion", () => {
    const { mode, host, player, frame } = theater();
    expect(mode.prompt(0, 0)).toBeNull();
    expect(mode.prompt(CINEMA_SEAT.approachX, CINEMA_SEAT.z)).toMatchObject({
      kind: "cinema", label: "Atsisėsti ir žiūrėti filmuką", touchLabel: "Atsisėsti", foldTask: true,
    });
    expect(mode.conversation.situation).toBe("x09-box-office");
    for (const skip of [true, false]) {
      expect(mode.start()).toBe(true);
      expect(mode.start()).toBe(false);
      expect(player.setAnim).toHaveBeenLastCalledWith("sit");
      expect(radio.hold).toHaveBeenLastCalledWith("cinema", true);
      frame(0);
      if (skip) mode.input({ kind: "key", key: "escape", repeat: false, keys: new Set() });
      else frame(FILM_SECONDS);
      expect(mode.active).toBe(false);
      expect(player.seatY).toBe(0.5);
      expect(host.place).toHaveBeenLastCalledWith(CINEMA_SEAT.approachX, CINEMA_SEAT.z, CINEMA_SEAT.heading);
      expect(radio.release).toHaveBeenLastCalledWith("cinema");
      expect(mode.prompt(CINEMA_SEAT.approachX, CINEMA_SEAT.z)?.foldTask).toBe(false);
      expect(mode.prompt(0, 0)).toBeNull();
      expect(mode.prompt(CINEMA_SEAT.approachX, CINEMA_SEAT.z)?.foldTask).toBe(true);
    }
    mode.dispose();
    expect(dispose).toHaveBeenCalledTimes(2);
    expect(host.left).toHaveBeenCalledTimes(2);
    expect(cut).toHaveBeenCalledTimes(2);
  });

  it("holds each storyboard pose, repaints on rotation and freezes the clock while paused or hidden", () => {
    const { mode, page, frame } = theater(true);
    mode.start(); frame(0); frame(1); frame(1);
    expect(draw).toHaveBeenCalledTimes(1);
    frame(0, 844);
    expect(draw).toHaveBeenCalledTimes(2);
    mode.action("pause"); frame(85);
    expect(useCinema.getState().title).toBe(true);
    page.hidden = true; mode.action("pause"); frame(85);
    page.hidden = false; frame(3);
    expect(pose.mock.lastCall?.slice(0, 2)).toEqual([SHOTS[1].still, 1]);
    expect(useCinema.getState().title).toBe(false);
    frame(1);
    expect(pose).toHaveBeenCalledTimes(2);
    frame(70);
    expect(mode.active).toBe(false);
  });
});
