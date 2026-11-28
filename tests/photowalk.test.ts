import { PerspectiveCamera, Vector3 } from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PHOTO_THINGS, PHOTO_WALK_LINES, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION } from "../src/content/photo-walk-lines";
import { audio } from "../src/game/audio";
import { conversationLine } from "../src/game/kit/lines";
import type { PhotoSpot } from "../src/content/townQuests";
import type { ModeHost } from "../src/game/kit/host";
import { framedSubject, photoFrame, photoPixels } from "../src/game/photowalk/finder";
import { TownQuests } from "../src/game/photowalk/mode";
import { readPhoto, takePhoto } from "../src/game/photowalk/photos";
import { EMPTY_QUEST_UI, useTownQuests } from "../src/game/photowalk/store";
import { PROGRESS_KEY } from "../src/state/progress";
import { useStore } from "../src/state/store";

const speech = vi.hoisted(() => ({ commit: undefined as ((text: string, alternatives: string[]) => void) | undefined }));
vi.mock("../src/convo/speech", () => ({
  speechSupported: () => true,
  createSpeechAttempt: ({ onCommit }: { onCommit: typeof speech.commit }) => {
    speech.commit = onCommit;
    return { start: vi.fn(), dispose: vi.fn() };
  },
}));
vi.mock("../src/game/audio", () => ({
  audio: { sfx: vi.fn(), preload: vi.fn(), clipDuration: () => null, play: vi.fn<typeof audio.play>(async () => true), stop: vi.fn() },
}));

const mailbox: PhotoSpot = { id: "mailbox", x: 0, y: 0, z: -6 };
const lighthouse: PhotoSpot = { id: "lighthouse", x: 0.95, y: 0, z: -3 };
const jpeg = "data:image/jpeg;base64,cHJpbnQ=";
const drawImage = vi.fn();
const stored = new Map<string, string>();
const setItem = vi.fn((key: string, value: string) => stored.set(key, value));
const original = useStore.getState().progress;

function fixture(spots = [mailbox], walking = () => true) {
  const camera = new PerspectiveCamera(55, 4 / 3, 0.1, 100);
  const host = {
    player: () => ({ root: { position: new Vector3() } }), canStart: () => true,
    entered: vi.fn(), left: vi.fn(),
  } as unknown as ModeHost;
  const mode = new TownQuests(host, {
    spots, walking, available: walking, zone: () => "town", guide() {}, actor: () => undefined,
  });
  return { mode, camera, host };
}

beforeEach(() => {
  vi.clearAllMocks();
  stored.clear();
  speech.commit = undefined;
  vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) }); // reduced-motion filing swaps in place
  vi.stubGlobal("document", {
    hidden: false, createElement: () => ({ getContext: () => ({ drawImage }), toDataURL: () => jpeg }),
  });
  vi.stubGlobal("HTMLElement", class {});
  vi.stubGlobal("localStorage", { getItem: (key: string) => stored.get(key), setItem });
  useTownQuests.setState(EMPTY_QUEST_UI);
  useStore.setState({ progress: { ...original, photoWalk: { status: "on", found: [] } } });
});

afterEach(() => {
  useStore.setState({ progress: original });
  vi.unstubAllGlobals();
});

it.each([1, 2])("uses the same CSS and drawing-buffer crop at DPR %i", (dpr) => {
  const width = 390, height = 844, crop = photoFrame(width, height);
  const css = photoPixels(crop, width, height);
  expect(css.width).toBeCloseTo(280.8);
  expect(css.height).toBeCloseTo(210.6);
  expect(css.x).toBeCloseTo(54.6);
  expect(css.y).toBeCloseTo(316.7);
  const canvas = { width: width * dpr, height: height * dpr } as HTMLCanvasElement;
  expect(takePhoto(canvas, crop)).toBe(jpeg);
  expect(drawImage).toHaveBeenCalledWith(canvas, css.x * dpr, css.y * dpr, css.width * dpr, css.height * dpr, 0, 0, 160, 120);
});

it("ranks by the finder center, breaks a tie by distance and rejects off-frame or invalid depth", () => {
  const { camera } = fixture();
  const crop = photoFrame(800, 600), player = { x: 0, z: 0 };
  const choose = (spots: PhotoSpot[]) => framedSubject(camera, crop, player, spots, () => 20);
  expect(choose([lighthouse, mailbox])).toBe("mailbox");
  expect(choose([mailbox, { ...lighthouse, x: 0 }])).toBe("lighthouse");
  expect(choose([{ ...lighthouse, x: 1.6 }, { ...mailbox, z: 3 }, { ...mailbox, z: -0.05 }])).toBeNull();
});

it("revalidates aim at shutter-down after rotation and latches the camera and crop for the render", () => {
  const { camera, mode } = fixture();
  mode.observe(camera, 800, 600);
  expect(useTownQuests.getState().near).toBe("mailbox");
  camera.rotation.y = Math.PI;
  expect(mode.start("camera")).toBe(true);
  expect(useTownQuests.getState()).toMatchObject({ screen: null, feedback: { kind: "empty" } });
  camera.rotation.y = 0;
  expect(mode.start("camera")).toBe(true);
  camera.rotation.y = Math.PI;
  expect(mode.captureCamera?.rotation.y).toBe(0);
  mode.capture({ width: 1600, height: 1200 } as HTMLCanvasElement);
  expect(useTownQuests.getState().quiz).toMatchObject({ id: "mailbox", jpeg, got: false });
  expect(mode.captureCamera).toBeUndefined();
});

it("files a pinned composition once across rapid shutters and later speech practice", () => {
  const { mode, camera } = fixture();
  expect(mode.start("book")).toBe(true);
  mode.action("pin", "mailbox");
  mode.exit();
  mode.observe(camera, 800, 600);
  expect(mode.start("camera")).toBe(true);
  expect(mode.start("camera")).toBe(false);
  const canvas = { width: 800, height: 600 } as HTMLCanvasElement;
  mode.capture(canvas);
  mode.capture(canvas);
  expect(useTownQuests.getState()).toMatchObject({ pinned: "food_truck", screen: null, quiz: null, feedback: null, filed: { id: "mailbox", jpeg, crop: null } });
  expect(mode.active).toBe(false);
  expect(mode.start("book")).toBe(true);
  mode.action("practice", "mailbox");
  mode.action("mic");
  const late = speech.commit!;
  mode.action("pick", "mailbox");
  late("It's a mailbox", []);
  mode.action("book");
  mode.action("practice", "mailbox");
  mode.action("mic");
  speech.commit!("It's a mailbox", []);
  expect(useTownQuests.getState().quiz).toMatchObject({ got: true, jpeg });
  expect(useStore.getState().progress.photoWalk?.found).toEqual(["mailbox"]);
  expect(readPhoto("mailbox")).toBe(jpeg);
  expect(setItem.mock.calls.filter(([key]) => key === `${PROGRESS_KEY}-photowalk`)).toHaveLength(1);
});

it("ignores stale recognition after leaving an unfiled print", () => {
  const { mode, camera } = fixture();
  mode.observe(camera, 800, 600);
  mode.start("camera");
  mode.capture({ width: 800, height: 600 } as HTMLCanvasElement);
  mode.action("mic");
  const late = speech.commit!;
  mode.exit();
  late("It's a mailbox", []);
  expect(useTownQuests.getState().quiz).toBeNull();
  expect(useStore.getState().progress.photoWalk?.found).toEqual([]);
  expect(readPhoto("mailbox")).toBeNull();
});

it("lands the animated print after 400 ms with one quiet tick", () => {
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  try {
    const { mode, camera, host } = fixture();
    mode.observe(camera, 800, 600);
    useTownQuests.setState({ pinned: "mailbox" });
    mode.start("camera");
    expect(mode.active).toBe(false);
    expect(host.entered).not.toHaveBeenCalled();
    mode.capture({ width: 800, height: 600 } as HTMLCanvasElement);
    const crop = photoFrame(800, 600);
    expect(useTownQuests.getState()).toMatchObject({ pinned: "mailbox", screen: null, filed: { id: "mailbox", jpeg, crop }, feedback: { kind: "exposure", crop } });
    expect(audio.sfx).toHaveBeenCalledWith("photoFile", 0.55);
    now.mockReturnValue(1099);
    mode.tick(0.016);
    expect(useTownQuests.getState().feedback?.kind).toBe("exposure");
    now.mockReturnValue(1100);
    mode.tick(0.016);
    expect(useTownQuests.getState().feedback).toBeNull();
    now.mockReturnValue(1399);
    mode.tick(0.016);
    expect(audio.sfx).not.toHaveBeenCalledWith("tick", 0.55);
    now.mockReturnValue(1400);
    mode.tick(0.016);
    mode.tick(0.016);
    expect(useTownQuests.getState()).toMatchObject({ pinned: "food_truck", screen: null, filed: { jpeg, crop: null } });
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(vi.mocked(audio.play).mock.calls[0][2]).toBe(voiced("pw_n_mailbox"));
    mode.start("book");
    mode.action("practice", "mailbox");
    expect(useTownQuests.getState()).toMatchObject({ quiz: { jpeg, practice: true }, feedback: null });
    expect(vi.mocked(audio.sfx).mock.calls.filter(([cue]) => cue === "tick")).toEqual([["tick", 0.55]]);
  } finally { now.mockRestore(); }
});

const voiced = (key: string) => conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, key, PHOTO_WALK_LINES, false)!.say;

it("queues the next unfinished page without interrupting the filed name or requiring a sheet", async () => {
  const foodTruck: PhotoSpot = { id: "food_truck", x: 6, y: 0, z: 0 };
  const { mode, camera, host } = fixture([mailbox, foodTruck]);
  useTownQuests.setState({ pinned: "mailbox" });
  const canvas = { width: 800, height: 600 } as HTMLCanvasElement;
  mode.observe(camera, 800, 600);
  expect(mode.start("camera")).toBe(true);
  mode.capture(canvas);
  expect(useTownQuests.getState()).toMatchObject({ pinned: "food_truck", screen: null });
  mode.replayClue();
  expect(vi.mocked(audio.play).mock.calls.map((call) => call[2])).toEqual([voiced("pw_n_mailbox")]);
  await Promise.resolve();
  mode.tick(0.016);
  await vi.waitFor(() => expect(vi.mocked(audio.play).mock.calls.at(-1)?.[2]).toBe(voiced("pw_w_food_truck")));
  camera.rotation.y = -Math.PI / 2;
  mode.observe(camera, 800, 600);
  expect(mode.start("camera")).toBe(true);
  mode.capture(canvas);
  expect(useStore.getState().progress.photoWalk?.found).toEqual(["mailbox", "food_truck"]);
  expect(useTownQuests.getState()).toMatchObject({ pinned: "fountain", screen: null, filed: { id: "food_truck", jpeg, crop: null } });
  expect(host.entered).not.toHaveBeenCalled();
  expect(readPhoto("mailbox")).toBe(jpeg);
  expect(readPhoto("food_truck")).toBe(jpeg);
});

it("skips completed pages and lets an album choice replace the follow-up", () => {
  const { mode, camera } = fixture();
  useStore.setState({ progress: { ...original, photoWalk: { status: "on", found: ["food_truck", "fountain"] } } });
  useTownQuests.setState({ pinned: "mailbox" });
  mode.observe(camera, 800, 600);
  expect(mode.start("camera")).toBe(true);
  mode.capture({ width: 800, height: 600 } as HTMLCanvasElement);
  expect(useTownQuests.getState().pinned).toBe("hydrant");
  mode.start("book");
  mode.action("pin", "lighthouse");
  mode.exit();
  mode.replayClue();
  expect(useTownQuests.getState().pinned).toBe("lighthouse");
  expect(vi.mocked(audio.play).mock.calls.at(-1)?.[2]).toBe(voiced("pw_w_lighthouse"));
});

it("pins the first mailbox clue and waits for the conversation to release the street", async () => {
  useStore.setState({ progress: { ...original, photoWalk: undefined } });
  let walking = false;
  const { mode, camera } = fixture([mailbox], () => walking);
  mode.event("photowalk", {});
  expect(useTownQuests.getState().pinned).toBe("mailbox");
  mode.tick(0.016);
  expect(audio.play).not.toHaveBeenCalled();
  walking = true;
  mode.observe(camera, 800, 600);
  mode.tick(0.016);
  mode.event("photowalk", {});
  await Promise.resolve();
  mode.tick(0.016);
  expect(vi.mocked(audio.play).mock.calls.map((call) => call[2])).toEqual([voiced("pw_w_mailbox")]);
  expect(vi.mocked(audio.play).mock.calls[0][3]).toMatchObject({ optional: true, localVoiceOnly: true });
  mode.replayClue();
  expect(vi.mocked(audio.play).mock.calls.map((call) => call[2])).toEqual(Array(2).fill(voiced("pw_w_mailbox")));
  mode.start("book");
  mode.action("pin", "lighthouse");
  mode.exit();
  mode.replayClue();
  expect(vi.mocked(audio.play).mock.calls.at(-1)?.[2]).toBe(voiced("pw_w_lighthouse"));
});

it("acknowledges an empty shutter for 150 ms without taking a picture or ducking the clue", () => {
  const { mode, camera, host } = fixture([]);
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  try {
    mode.observe(camera, 844, 390);
    expect(mode.start("camera")).toBe(true);
    expect(mode.active).toBe(false);
    expect(mode.captureCamera).toBeUndefined();
    expect(host.entered).not.toHaveBeenCalled();
    expect(audio.sfx).not.toHaveBeenCalled();
    expect(audio.stop).not.toHaveBeenCalled();
    now.mockReturnValue(1149);
    mode.tick(0.016);
    expect(useTownQuests.getState().feedback?.kind).toBe("empty");
    now.mockReturnValue(1150);
    mode.tick(0.016);
    expect(useTownQuests.getState().feedback).toBeNull();
    expect(useStore.getState().progress.photoWalk?.found).toEqual([]);
  } finally { now.mockRestore(); }
});

it("leaves the full album available in town after the final pinned print", () => {
  const { mode, camera } = fixture();
  useStore.setState({ progress: { ...original, photoWalk: {
    status: "on", found: PHOTO_THINGS.filter(({ id }) => id !== "mailbox").map(({ id }) => id),
  } } });
  useTownQuests.setState({ pinned: "mailbox" });
  mode.observe(camera, 800, 600);
  expect(mode.start("camera")).toBe(true);
  mode.capture({ width: 800, height: 600 } as HTMLCanvasElement);
  mode.observe(camera, 800, 600);
  expect(useStore.getState().progress.photoWalk?.status).toBe("found");
  expect(useTownQuests.getState()).toMatchObject({ camera: true, frame: null, screen: null, filed: { jpeg, crop: null } });
  expect(mode.active).toBe(false);
  expect(mode.start("book")).toBe(true);
});
