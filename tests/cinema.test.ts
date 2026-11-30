import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Box3, Color, Frustum, Matrix4, Mesh, Vector3, type Object3D, type WebGLRenderer } from "three";
import { audioKey } from "../src/audio-key";
import { CinemaMode } from "../src/game/cinema/mode";
import { cinemaCalls } from "../src/game/cinema/calls";
import { ACCENTS, BEATS, CINEMA_SEAT, FILM_FPS, FILM_SECONDS, PICKUP, SHOTS, filmRect } from "../src/game/cinema/program";
import { useNpcCaption } from "../src/game/kit/npcCaption";
import { useCinema } from "../src/game/cinema/state";
import type { ModeHost } from "../src/game/kit/host";
import { ModeRegistry } from "../src/game/kit/modes";
import { townCanvasDocument } from "../tools/town-canvas-stub";

const { pose, draw, dispose, cut, radio, audio, conv } = vi.hoisted(() => {
  const cut = vi.fn();
  return { pose: vi.fn(), draw: vi.fn(), dispose: vi.fn(), cut, radio: { hold: vi.fn(), release: vi.fn() },
    audio: { pluck: vi.fn(() => cut), hush: vi.fn(), sampleShot: vi.fn(), prefetch: vi.fn(), play: vi.fn().mockResolvedValue(true) },
    conv: { active: false, completed: false } };
});
vi.mock("../src/game/cinema/film", () => ({ HarborFilm: class { pose = pose; draw = draw; dispose = dispose; target = () => ({ x: 180, y: 120, travel: 60 }); } }));
vi.mock("../src/radio", () => ({ radio }));
vi.mock("../src/game/audio", () => ({ audio }));
vi.mock("../src/state/store", () => ({ useStore: { getState: () => ({ conv, settings: {}, setHud: vi.fn() }) } }));

function silhouette(root: Object3D, camera: Parameters<Vector3["project"]>[0]) {
  const bounds = new Box3(), point = new Vector3();
  root.updateWorldMatrix(true, true);
  root.traverseVisible(node => {
    if (!(node instanceof Mesh)) return;
    const vertices = node.geometry.getAttribute("position");
    for (let i = 0; i < vertices.count; i++) {
      bounds.expandByPoint(point.fromBufferAttribute(vertices, i).applyMatrix4(node.matrixWorld).project(camera));
    }
  });
  return bounds;
}

function theater(reduced = false) {
  let museum = false;
  const page = { hidden: false };
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", { matchMedia: () => ({ matches: reduced }) });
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
  it("ships both of Maren's original catch recordings at their manifested keys", () => {
    const manifest = JSON.parse(readFileSync("public/audio-v2/manifest.json", "utf8"));
    for (const call of Object.values(cinemaCalls)) {
      const key = audioKey(call.voice, call.speed, call.text);
      expect(manifest[key]).toBeGreaterThan(0.6);
      const clip = readFileSync(`public/audio-v2/${key}.mp3`);
      expect(clip.subarray(0, 3).toString()).toBe("ID3");
      expect(clip.length).toBeGreaterThan(3000);
    }
  });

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

  it("keeps hand-to-beak and toss-to-hand contact continuous across 24 fps exposures", async () => {
    vi.stubGlobal("document", townCanvasDocument());
    const { HarborFilm } = await vi.importActual<typeof import("../src/game/cinema/film")>("../src/game/cinema/film");
    const film = new HarborFilm();
    const { renderer } = projector();
    const { width, height } = filmRect(390, 844);
    const hand = film["hand"], bill = film["bill"], lunch = film["lunch"];
    try {
      for (const [beat, shot] of [[BEATS.theft, 2], [BEATS.catch, 5]]) {
        film.pose(beat - 1 / FILM_FPS, shot, 1 / FILM_FPS);
        film.draw(renderer, 390, 844);
        const prev = film.target(filmRect(390, 844));
        film.pose(beat, shot, 1 / FILM_FPS);
        film.draw(renderer, 390, 844);
        const current = film.target(filmRect(390, 844));
        expect(Math.hypot(prev.x - current.x, prev.y - current.y)).toBeLessThan(6);
        expect(lunch.position.distanceTo(hand)).toBeLessThan(0.001);
        if (shot === 2) expect(lunch.position.distanceTo(bill)).toBeLessThan(0.001);
        expect(current.x).toBeGreaterThan(26);
        expect(current.x).toBeLessThan(width - 26);
        expect(current.y).toBeGreaterThan(26);
        expect(current.y).toBeLessThan(height - 26);
      }
      film.pose(BEATS.share, 7, 1 / FILM_FPS);
      expect(film["otherHalf"].getWorldPosition(new Vector3()).distanceTo(bill)).toBeLessThan(0.001);
      expect(lunch.position.distanceTo(bill)).toBeGreaterThan(0.45);
    } finally { film.dispose(); }
  });

  it("leads with the hand, keeps both feet on the pier and holds the sandwich still", async () => {
    vi.stubGlobal("document", townCanvasDocument());
    const { HarborFilm } = await vi.importActual<typeof import("../src/game/cinema/film")>("../src/game/cinema/film");
    const film = new HarborFilm();
    const { renderer } = projector();
    const keeper = film["keeper"];
    const feet = () => (["shinL", "shinR"] as const).map(name => {
      const shin = keeper.joint(name);
      return shin.localToWorld(new Vector3(0, shin.position.y, 0));
    });
    try {
      for (const side of [-1, 1] as const) {
        const held = (aim: number, weight: number) => film.pose(BEATS.catchReady, 5, 0, { side, aim, weight });
        held(0, 0);
        const planted = feet(), hanging = film["lunch"].position.clone();
        const hand = film["hand"].clone(), hip = keeper.root.position.x;
        held(side, 0);
        expect((film["hand"].x - hand.x) * side).toBeGreaterThan(0.17);
        expect(keeper.root.position.x).toBe(hip);
        held(side, side);
        expect((keeper.root.position.x - hip) * side).toBeGreaterThan(0.1);
        expect(Math.abs(film["hand"].x - hanging.x)).toBeLessThan(0.03);
        expect(film["lunch"].position.distanceTo(hanging)).toBeLessThan(0.001);
        film.draw(renderer, 844, 390);
        for (const [index, foot] of feet().entries()) {
          expect(foot.distanceTo(planted[index])).toBeLessThan(0.01);
          expect(foot.clone().project(film["camera"]).y).toBeGreaterThan(-0.96);
        }
        film.pose(BEATS.catch, 5, 0, { side, aim: side, weight: side, acknowledged: "catch" });
        const contact = film["hand"].clone();
        expect(contact.distanceTo(film["palm"](side, new Vector3()))).toBeLessThan(0.01);
        film.pose(BEATS.catch + 2 / FILM_FPS, 5, 0, { side, aim: side, weight: side, acknowledged: "catch" });
        expect(film["hand"].y).toBeLessThan(contact.y - 0.025);
      }
    } finally { film.dispose(); }
  });

  it("frames the striped tower in the wide shot and both characters at the comic beats in one pass", async () => {
    vi.stubGlobal("document", townCanvasDocument());
    vi.stubGlobal("window", { navigator: { maxTouchPoints: 1 }, screen: { width: 390, height: 844 } });
    const { HarborFilm } = await vi.importActual<typeof import("../src/game/cinema/film")>("../src/game/cinema/film");
    const film = new HarborFilm(), camera = film["camera"];
    const { renderer, render, setScissor } = projector();
    const inside = (point: Vector3) => {
      const { x, y } = point.clone().project(camera);
      return Math.abs(x) < 1 && Math.abs(y) < 1;
    };
    const stills = [BEATS.spot, BEATS.theft, BEATS.emptyHand, BEATS.emptyHandEnd, ...BEATS.hurdleLandings,
      BEATS.skid, BEATS.catchReady, BEATS.catch, BEATS.perch, BEATS.share];
    try {
      for (const time of stills) {
        const shot = SHOTS.findLastIndex(cut => time >= cut.start);
        film.pose(time, shot, 1 / FILM_FPS);
        film.draw(renderer, 390, 844);
        const keeper = film["keeper"];
        expect(inside(keeper.headJoint.getWorldPosition(new Vector3())), `keeper at ${time}`).toBe(true);
        expect(inside(film["bill"]), `gull at ${time}`).toBe(true);
        expect(inside(film["lunch"].position), `lunch at ${time}`).toBe(true);
        if (time === BEATS.spot) {
          for (const y of [-0.82, 3.34]) expect(inside(new Vector3(2.4, y, -15))).toBe(true);
        }
        if (time === BEATS.theft || time === BEATS.share) {
          const box = new Box3().setFromObject(film["half"], true);
          const width = (box.max.project(camera).x - box.min.project(camera).x) * 390 / 2;
          expect(width).toBeGreaterThanOrEqual(28);
        }
        const frustum = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        let calls = 0;
        film["scene"].traverseVisible(node => {
          if (!(node instanceof Mesh) || (node.frustumCulled && !frustum.intersectsObject(node))) return;
          calls += Array.isArray(node.material) ? node.geometry.groups.length : 1;
        });
        expect(calls).toBeLessThanOrEqual(9);
      }
      expect(render).toHaveBeenCalledTimes(stills.length);
      for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
        film.draw(renderer, w, h);
        const rect = filmRect(w, h);
        expect(setScissor).toHaveBeenLastCalledWith(rect.left, rect.bottom, rect.width, rect.height);
        expect(rect.top + rect.height + rect.bottom).toBe(h);
        expect(rect.bottom - 10).toBeGreaterThanOrEqual(44);
      }
    } finally { film.dispose(); }
  });

  it("keeps all three hurdles in one computer shot and banks the gull across the stripe", async () => {
    vi.stubGlobal("document", townCanvasDocument());
    const { HarborFilm } = await vi.importActual<typeof import("../src/game/cinema/film")>("../src/game/cinema/film");
    const film = new HarborFilm(), camera = film["camera"];
    const { renderer } = projector();
    let crossing = false;
    try {
      for (let t = BEATS.crates; t < BEATS.turn; t += 1 / FILM_FPS) {
        film.pose(t, 3, 1 / FILM_FPS);
        film.draw(renderer, 1280, 800);
        for (const x of [-2.9, 3.8]) expect(Math.abs(new Vector3(x, 0.25, 0.42).project(camera).x)).toBeLessThan(1);
        const bird = film["bird"];
        if (Math.abs(bird.position.x - 2.4) < 0.05) {
          crossing = true;
          const center = bird.localToWorld(new Vector3(0, 0.18, 0)).project(camera);
          const band = [11, 13.8].map(y => new Vector3(2.4, y * 0.19 - 0.82, -14.6).project(camera).y);
          expect(center.y).toBeGreaterThan(band[0]);
          expect(center.y).toBeLessThan(band[1]);
        }
      }
      expect(crossing).toBe(true);
    } finally { film.dispose(); }
  });

  it.each([[390, 844], [844, 390], [1280, 800]])("keeps the gull and lunch clear over the whole film at %sx%s", async (w, h) => {
    vi.stubGlobal("document", townCanvasDocument());
    const phone = Math.min(w, h) < 500;
    vi.stubGlobal("window", { navigator: { maxTouchPoints: +phone }, screen: { width: w, height: h } });
    const { HarborFilm } = await vi.importActual<typeof import("../src/game/cinema/film")>("../src/game/cinema/film");
    const film = new HarborFilm(), camera = film["camera"];
    const { renderer } = projector();
    try {
      for (const side of [-1, 1] as const) {
        for (let shot = 1; shot < SHOTS.length; shot++) {
          for (let frame = SHOTS[shot].start * FILM_FPS; frame < (SHOTS[shot + 1]?.start ?? FILM_SECONDS) * FILM_FPS; frame++) {
            const t = frame / FILM_FPS;
            const aim = t >= BEATS.catchReady ? side : 0;
            film.pose(t, shot, 1 / FILM_FPS, { side, aim, acknowledged: shot === 2 ? "take" : "catch" });
            film.draw(renderer, w, h);
            const bird = silhouette(film["bird"], camera), lunch = silhouette(film["lunch"], camera);
            const at = `${t}, side ${side}`;
            expect(bird.max.y, `gull headroom at ${at}`).toBeLessThanOrEqual(0.9);
            expect(Math.max(bird.max.x, -bird.min.x, -bird.min.y), `gull silhouette at ${at}`).toBeLessThanOrEqual(1);
            expect(Math.max(lunch.max.x, -lunch.min.x, lunch.max.y, -lunch.min.y), `lunch frame at ${at}`).toBeLessThanOrEqual(1);
            if (w < h) expect((lunch.max.x - lunch.min.x) * w / 2, `lunch width at ${at}`).toBeGreaterThanOrEqual(28);
            if (t === BEATS.toss) expect(film["lunch"].position.distanceTo(film["bill"])).toBeLessThan(0.001);
            if (t === BEATS.catchReady) {
              const rect = filmRect(w, h);
              const hit = film.target(rect);
              expect(Math.min(hit.x, hit.y, rect.width - hit.x, rect.height - hit.y)).toBeGreaterThanOrEqual(30);
            }
            if (shot === 5) {
              const head = film["keeper"].headJoint;
              for (const [x, y] of [[-0.1, 0.05], [0.1, 0.05], [0, 0.13], [0, -0.12]]) {
                const face = head.localToWorld(new Vector3(x, y, 0.2)).project(camera);
                expect(lunch.containsPoint(new Vector3(face.x, face.y, lunch.min.z)), `lunch over face at ${at}`).toBe(false);
                expect(bird.containsPoint(new Vector3(face.x, face.y, bird.min.z)), `gull over face at ${at}`).toBe(false);
              }
            }
            if (t >= BEATS.share) {
              const bill = film["bill"], hand = film["hand"];
              expect(film["otherHalf"].getWorldPosition(new Vector3()).distanceTo(bill)).toBeLessThan(0.001);
              expect(film["lunch"].position.distanceTo(hand)).toBeLessThan(0.001);
              expect(bill.distanceTo(hand)).toBeGreaterThan(0.45);
            }
          }
        }
      }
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

  it("plays each theft accent note only once across a dropped frame, and cuts it when hidden", () => {
    const { mode, page, frame } = theater();
    mode.start();
    frame(0);
    frame(BEATS.theft - 0.14);
    audio.pluck.mockClear(); cut.mockClear();
    frame(0.29); frame(0.04);
    const cue = ACCENTS.find(cue => cue.at === BEATS.theft)!;
    expect(audio.pluck.mock.calls).toEqual(cue.notes.map(n => [n.hz, n.length, n.level, n.delay]));
    page.hidden = true; frame(10);
    expect(cut).toHaveBeenCalledTimes(2);
    page.hidden = false; frame(0);
    expect(audio.pluck).toHaveBeenCalledTimes(2);
    mode.exit();
  });

  it.each([false, true])("holds the next sandwich indefinitely and returns to autoplay (reduced %s)", reduced => {
    const { mode, frame } = theater(reduced);
    mode.start(); frame(0);
    if (reduced) frame(BEATS.theftShot);
    mode.action("play-along");
    frame(BEATS.takeReady - mode["elapsed"]);
    const before = pose.mock.lastCall?.[0];
    expect(useCinema.getState().target?.id).toBe("take");
    const draws = draw.mock.calls.length;
    frame(300);
    expect(draw).toHaveBeenCalledTimes(draws);
    mode.action("sandwich", "take");
    mode.action("sandwich", "take");
    frame(0);
    expect(pose.mock.lastCall?.[0]).toBe(before + 1 / FILM_FPS);
    expect(useCinema.getState().target).toBeNull();
    frame(BEATS.catchReady - mode["elapsed"] + 0.01);
    expect(useCinema.getState().target?.id).toBe("catch");
    mode.action("play-along");
    frame(BEATS.share - BEATS.catchReady);
    expect(useCinema.getState()).toMatchObject({ playAlong: false, target: null });
    frame(BEATS.fade + 0.15 - mode["elapsed"]);
    expect(useCinema.getState().fade).toBeCloseTo(0.5, 1);
    frame(1);
    expect(mode.active).toBe(false);
  });

  it("calls the toss once and waits silently for the correct steer or a direct tap", () => {
    const { mode, frame } = theater();
    let previousSide: number | undefined;
    for (const shortcut of [false, true]) {
      mode.start(); frame(0);
      frame(BEATS.takeReady + 0.2);
      mode.action("play-along");
      frame(BEATS.catchReady - mode["elapsed"] + 1);
      const receiving = useCinema.getState().target!.catch!;
      const { side } = receiving;
      if (previousSide) expect(side).toBe(-previousSide);
      previousSide = side;
      const call = cinemaCalls[side];
      expect(audio.play).toHaveBeenLastCalledWith(call.voice, call.speed, call.text,
        expect.objectContaining({ optional: true, recordingOnly: true }));
      expect(useNpcCaption.getState().caption?.line).toMatchObject({ key: call.key, sentence: call.sentence });
      expect(receiving).toMatchObject({ aim: 0, ready: false });
      audio.pluck.mockClear(); audio.play.mockClear();
      mode.action("aim", String(-side)); frame(300);
      expect(useCinema.getState().target?.catch).toMatchObject({ aim: -side, ready: false });
      mode.action("sandwich", "catch"); frame(0);
      expect(mode["elapsed"]).toBe(BEATS.catchReady);
      expect(audio.play).not.toHaveBeenCalled();
      expect(audio.pluck).not.toHaveBeenCalled();
      if (shortcut) mode.action("tap-sandwich", "catch");
      else {
        const key = side < 0 ? "left" : "right";
        for (let i = 0; i < 8; i++) mode.action("aim", key);
        frame(0);
        expect(useCinema.getState().target?.catch).toMatchObject({ aim: side, ready: true });
        mode.action("sandwich", "catch");
      }
      frame(0);
      expect(pose.mock.lastCall?.[0]).toBe(BEATS.catchReady + 1 / FILM_FPS);
      expect(pose.mock.lastCall?.[3]).toMatchObject({ side, acknowledged: "catch" });
      expect(audio.pluck.mock.calls).toEqual([[PICKUP.hz, PICKUP.length, PICKUP.level]]);
      frame(BEATS.catch - mode["elapsed"]);
      expect(audio.pluck).toHaveBeenCalledTimes(2);
      mode.exit();
    }
  });

  it.each([false, true])("settles a reach at a held exposure and gates release by alignment (reduced %s)", reduced => {
    const { mode, frame } = theater(reduced);
    try {
      mode.start(); frame(0); frame(BEATS.takeReady + 0.2);
      mode.action("play-along"); frame(BEATS.catchReady - mode["elapsed"]);
      const { side } = useCinema.getState().target!.catch!;
      mode.action("aim", side < 0 ? "left" : "right"); frame(0);
      expect(useCinema.getState().target?.catch).toMatchObject({ aim: side * 0.25, ready: false });
      expect(pose.mock.lastCall?.[3].weight).toBe(reduced ? side * 0.25 : 0);
      mode.action("sandwich", "catch"); frame(1 / FILM_FPS);
      expect(mode["elapsed"]).toBe(BEATS.catchReady);
      expect(useCinema.getState().target?.catch?.aim).toBe(side * 0.25);
      if (!reduced) expect(Math.abs(pose.mock.lastCall?.[3].weight)).toBeGreaterThan(0);
      frame(2 / FILM_FPS);
      expect(pose.mock.lastCall?.[3].weight).toBe(side * 0.25);
      mode.action("aim", String(side)); frame(0);
      expect(useCinema.getState().target?.catch?.ready).toBe(true);
      mode.action("sandwich", "catch"); frame(0);
      expect(mode["elapsed"]).toBeCloseTo(BEATS.catchReady + 1 / FILM_FPS);
      expect(useCinema.getState().target).toBeNull();
    } finally { mode.exit(); }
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
