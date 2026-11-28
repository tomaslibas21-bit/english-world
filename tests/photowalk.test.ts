import { PerspectiveCamera, Vector3 } from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PHOTO_THINGS, PHOTO_WALK_LINES, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION } from "../src/content/photo-walk-lines";
import { audio } from "../src/game/audio";
import { conversationLine } from "../src/game/kit/lines";
import type { PhotoSpot } from "../src/content/townQuests";
import { EDITION } from "../src/edition";
import type { ModeHost } from "../src/game/kit/host";
import { framedSubject, photoFrame, photoPixels } from "../src/game/photowalk/finder";
import { TownQuests } from "../src/game/photowalk/mode";
import { readPhoto, takePhoto } from "../src/game/photowalk/photos";
import { EMPTY_QUEST_UI, useTownQuests } from "../src/game/photowalk/store";
import { PROGRESS_KEY } from "../src/state/progress";
import { useStore } from "../src/state/store";

const voice = vi.hoisted(() => ({ commit: undefined as ((value: string, alternatives: string[]) => void) | undefined }));
vi.mock("../src/convo/speech", () => ({
  speechSupported: () => true,
  createSpeechAttempt: ({ onCommit }: { onCommit: typeof voice.commit }) => {
    voice.commit = onCommit;
    return { start: vi.fn(), dispose: vi.fn() };
  },
}));
vi.mock("../src/game/audio", () => ({
  audio: { sfx: vi.fn(), preload: vi.fn(), clipDuration: () => null, play: vi.fn<typeof audio.play>(async () => true), stop: vi.fn() },
}));

const mailbox: PhotoSpot = { id: "mailbox", x: 0, y: 0, z: -7 };
const lighthouse: PhotoSpot = { id: "lighthouse", x: 1, y: 0, z: -4 };
const jpeg = "data:image/jpeg;base64,cHJpbnQ=";
const drawImage = vi.fn();
const photos = new Map<string, string>();
const setItem = vi.fn((key: string, data: string) => photos.set(key, data));
const progress = useStore.getState().progress;
const spokenName = EDITION.id === "es" ? "Es el buzón" : "It's a mailbox";

function setup(spots = [mailbox], walking = () => true) {
  const camera = new PerspectiveCamera(55, 4 / 3, 0.1, 100);
  const host = {
    canStart: () => true, player: () => ({ root: { position: new Vector3() } }),
    entered: vi.fn(), left: vi.fn(),
  } as unknown as ModeHost;
  const walk = new TownQuests(host, {
    spots, walking, available: walking, zone: () => "town", guide() {}, actor: () => undefined,
  });
  return { camera, walk, host, canvas: { width: 1600, height: 1200 } as HTMLCanvasElement };
}

beforeEach(() => {
  vi.clearAllMocks();
  photos.clear();
  voice.commit = undefined;
  useTownQuests.setState(EMPTY_QUEST_UI);
  useStore.setState({ progress: { ...progress, photoWalk: { status: "on", found: [] } } });
  vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
  vi.stubGlobal("document", { hidden: false, createElement: () => ({ getContext: () => ({ drawImage }), toDataURL: () => jpeg }) });
  vi.stubGlobal("HTMLElement", class {});
  vi.stubGlobal("localStorage", { getItem: (key: string) => photos.get(key), setItem });
});

afterEach(() => {
  vi.unstubAllGlobals();
  useStore.setState({ progress });
});

it.each([1, 2])("reads the displayed crop at DPR %i", (dpr) => {
  const crop = photoFrame(844, 390);
  const { x, y, width, height } = photoPixels(crop, 844, 390);
  expect(width / height).toBeCloseTo(4 / 3);
  expect(width).toBeCloseTo(374.4);
  expect(x).toBeCloseTo(234.8);
  expect(y).toBeCloseTo(54.6);
  const canvas = { width: 844 * dpr, height: 390 * dpr } as HTMLCanvasElement;
  expect(takePhoto(canvas, crop)).toBe(jpeg);
  expect(drawImage).toHaveBeenCalledWith(canvas, x * dpr, y * dpr, width * dpr, height * dpr, 0, 0, 160, 120);
});

it("selects the closest subject to the center and excludes hidden and off-crop subjects", () => {
  const { camera } = setup();
  const crop = photoFrame(800, 600);
  const choose = (...spots: PhotoSpot[]) => framedSubject(camera, crop, { x: 0, z: 0 }, spots, () => 20);
  expect(choose(lighthouse, mailbox)).toBe("mailbox");
  expect(choose({ ...mailbox, visible: () => false }, lighthouse)).toBe("lighthouse");
  expect(choose(mailbox, { ...lighthouse, x: 0 })).toBe("lighthouse");
  expect(choose({ ...lighthouse, x: 2.3 }, { ...mailbox, z: 6 })).toBeNull();
});

it("checks rotation again on the shutter and freezes the camera until capture", () => {
  const { camera, walk, canvas } = setup();
  walk.observe(camera, 800, 600);
  expect(useTownQuests.getState().near).toBe("mailbox");
  camera.rotation.y = Math.PI;
  expect(walk.start("camera")).toBe(true);
  expect(useTownQuests.getState()).toMatchObject({ screen: null, feedback: { kind: "empty" } });
  camera.rotation.y = 0;
  expect(walk.start("camera")).toBe(true);
  camera.rotation.y = Math.PI;
  expect(walk.captureCamera?.rotation.y).toBe(0);
  walk.capture(canvas);
  expect(useTownQuests.getState().quiz).toMatchObject({ id: "mailbox", jpeg, got: false });
});

it("files one pinned page across shutter, choices and speech practice", () => {
  const { camera, walk, canvas } = setup();
  walk.start("book");
  walk.action("pin", "mailbox");
  walk.exit();
  walk.observe(camera, 800, 600);
  expect(walk.start("camera")).toBe(true);
  expect(walk.start("camera")).toBe(false);
  walk.capture(canvas);
  walk.capture(canvas);
  expect(useTownQuests.getState()).toMatchObject({ pinned: PHOTO_THINGS[2].id, screen: null, quiz: null, feedback: null, filed: { id: "mailbox", jpeg, crop: null } });
  expect(walk.active).toBe(false);
  expect(walk.start("book")).toBe(true);
  walk.action("practice", "mailbox");
  walk.action("mic");
  const late = voice.commit!;
  walk.action("pick", "mailbox");
  late(spokenName, []);
  walk.action("book");
  walk.action("practice", "mailbox");
  walk.action("mic");
  voice.commit!(spokenName, []);
  expect(useTownQuests.getState().quiz).toMatchObject({ got: true, jpeg });
  expect(useStore.getState().progress.photoWalk?.found).toEqual(["mailbox"]);
  expect(readPhoto("mailbox")).toBe(jpeg);
  expect(setItem.mock.calls.filter(([key]) => key === `${PROGRESS_KEY}-photowalk`)).toHaveLength(1);
});

it("drops an incidental naming callback after exiting", () => {
  const { walk, camera, canvas } = setup();
  walk.observe(camera, 800, 600);
  walk.start("camera");
  walk.capture(canvas);
  walk.action("mic");
  const late = voice.commit!;
  walk.exit();
  late(spokenName, []);
  expect(useTownQuests.getState().quiz).toBeNull();
  expect(useStore.getState().progress.photoWalk?.found).toEqual([]);
  expect(readPhoto("mailbox")).toBeNull();
});

it("lets the filing animation land before sounding one tick", () => {
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  const clock = vi.spyOn(performance, "now").mockReturnValue(5000);
  try {
    const { walk, camera, canvas, host } = setup();
    useTownQuests.setState({ pinned: "mailbox" });
    walk.observe(camera, 800, 600);
    walk.start("camera");
    expect(walk.active).toBe(false);
    expect(host.entered).not.toHaveBeenCalled();
    walk.capture(canvas);
    const crop = photoFrame(800, 600);
    expect(useTownQuests.getState()).toMatchObject({ pinned: "mailbox", screen: null, filed: { id: "mailbox", jpeg, crop }, feedback: { kind: "exposure", crop } });
    expect(audio.sfx).toHaveBeenCalledWith("photoFile", 0.55);
    clock.mockReturnValue(5099);
    walk.tick(0.016);
    expect(useTownQuests.getState().feedback?.kind).toBe("exposure");
    clock.mockReturnValue(5100);
    walk.tick(0.016);
    expect(useTownQuests.getState().feedback).toBeNull();
    clock.mockReturnValue(5399);
    walk.tick(0.016);
    expect(audio.sfx).not.toHaveBeenCalledWith("tick", 0.55);
    clock.mockReturnValue(5400);
    walk.tick(0.016);
    walk.tick(0.016);
    expect(useTownQuests.getState()).toMatchObject({ pinned: PHOTO_THINGS[2].id, screen: null, filed: { jpeg, crop: null } });
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(vi.mocked(audio.play).mock.calls[0][2]).toBe(voiced("pw_n_mailbox"));
    walk.start("book");
    walk.action("practice", "mailbox");
    expect(useTownQuests.getState()).toMatchObject({ quiz: { jpeg, practice: true }, feedback: null });
    expect(vi.mocked(audio.sfx).mock.calls.filter(([cue]) => cue === "tick")).toEqual([["tick", 0.55]]);
  } finally { clock.mockRestore(); }
});

const voiced = (key: string) => conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, key, PHOTO_WALK_LINES, false)!.say;

it("files two street compositions and replays the requested clue after the noun", async () => {
  const next = PHOTO_THINGS[2].id;
  const { walk, camera, canvas, host } = setup([mailbox, { id: next, x: 6, y: 0, z: 0 }]);
  useTownQuests.setState({ pinned: "mailbox" });
  walk.observe(camera, 800, 600);
  expect(walk.start("camera")).toBe(true);
  walk.capture(canvas);
  expect(useTownQuests.getState()).toMatchObject({ pinned: next, screen: null });
  walk.replayClue();
  expect(vi.mocked(audio.play).mock.calls.map((call) => call[2])).toEqual([voiced("pw_n_mailbox")]);
  await Promise.resolve();
  walk.tick(0.016);
  await vi.waitFor(() => expect(vi.mocked(audio.play).mock.calls.at(-1)?.[2]).toBe(voiced(`pw_w_${next}`)));
  camera.rotation.y = -Math.PI / 2;
  walk.observe(camera, 800, 600);
  expect(walk.start("camera")).toBe(true);
  walk.capture(canvas);
  expect(useStore.getState().progress.photoWalk?.found).toEqual(["mailbox", next]);
  expect(useTownQuests.getState()).toMatchObject({ pinned: PHOTO_THINGS[3].id, screen: null, filed: { id: next, jpeg, crop: null } });
  expect(host.entered).not.toHaveBeenCalled();
  expect(readPhoto("mailbox")).toBe(jpeg);
  expect(readPhoto(next)).toBe(jpeg);
});

it("skips completed subjects and keeps a replacement pin chosen in the album", () => {
  const { walk, camera, canvas } = setup();
  useStore.setState({ progress: { ...progress, photoWalk: { status: "on", found: [PHOTO_THINGS[2].id, PHOTO_THINGS[3].id] } } });
  useTownQuests.setState({ pinned: "mailbox" });
  walk.observe(camera, 800, 600);
  expect(walk.start("camera")).toBe(true);
  walk.capture(canvas);
  expect(useTownQuests.getState().pinned).toBe(PHOTO_THINGS[4].id);
  walk.start("book");
  walk.action("pin", "lighthouse");
  walk.exit();
  expect(useTownQuests.getState().pinned).toBe("lighthouse");
});

it("pins and plays the first mailbox clue only once after the street is released", async () => {
  useStore.setState({ progress: { ...progress, photoWalk: undefined } });
  let walking = false;
  const { walk, camera } = setup([mailbox], () => walking);
  walk.event("photowalk", {});
  expect(useTownQuests.getState().pinned).toBe("mailbox");
  walk.tick(0.016);
  expect(audio.play).not.toHaveBeenCalled();
  walking = true;
  walk.observe(camera, 800, 600);
  walk.tick(0.016);
  walk.event("photowalk", {});
  await Promise.resolve();
  walk.tick(0.016);
  expect(vi.mocked(audio.play).mock.calls.map((call) => call[2])).toEqual([voiced("pw_w_mailbox")]);
  expect(vi.mocked(audio.play).mock.calls[0][3]).toMatchObject({ optional: true, localVoiceOnly: true });
  walk.replayClue();
  expect(vi.mocked(audio.play).mock.calls.map((call) => call[2])).toEqual(Array(2).fill(voiced("pw_w_mailbox")));
  walk.start("book");
  walk.action("pin", "lighthouse");
  walk.exit();
  walk.replayClue();
  expect(vi.mocked(audio.play).mock.calls.at(-1)?.[2]).toBe(voiced("pw_w_lighthouse"));
});

it("acknowledges the empty shutter for 150 ms without firing or opening a result", () => {
  const { walk, camera, host } = setup([]);
  const clock = vi.spyOn(performance, "now").mockReturnValue(5000);
  try {
    walk.observe(camera, 844, 390);
    expect(walk.start("camera")).toBe(true);
    expect(walk.active).toBe(false);
    expect(walk.captureCamera).toBeUndefined();
    expect(host.entered).not.toHaveBeenCalled();
    expect(audio.sfx).not.toHaveBeenCalled();
    expect(audio.stop).not.toHaveBeenCalled();
    clock.mockReturnValue(5149);
    walk.tick(0.016);
    expect(useTownQuests.getState().feedback?.kind).toBe("empty");
    clock.mockReturnValue(5150);
    walk.tick(0.016);
    expect(useTownQuests.getState().feedback).toBeNull();
    expect(useStore.getState().progress.photoWalk?.found).toEqual([]);
  } finally { clock.mockRestore(); }
});

it("leaves the full album available in town after the final pinned print", () => {
  const { walk, camera } = setup();
  useStore.setState({ progress: { ...progress, photoWalk: {
    status: "on", found: PHOTO_THINGS.filter(({ id }) => id !== "mailbox").map(({ id }) => id),
  } } });
  useTownQuests.setState({ pinned: "mailbox" });
  walk.observe(camera, 800, 600);
  expect(walk.start("camera")).toBe(true);
  walk.capture({ width: 800, height: 600 } as HTMLCanvasElement);
  walk.observe(camera, 800, 600);
  expect(useStore.getState().progress.photoWalk?.status).toBe("found");
  expect(useTownQuests.getState()).toMatchObject({ camera: true, frame: null, screen: null, filed: { jpeg, crop: null } });
  expect(walk.active).toBe(false);
  expect(walk.start("book")).toBe(true);
});
