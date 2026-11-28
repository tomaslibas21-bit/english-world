import { PerspectiveCamera, Vector3 } from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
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
  audio: { sfx: vi.fn(), sample: vi.fn(), clipDuration: () => null, play: async () => true, stop: vi.fn() },
}));

const mailbox: PhotoSpot = { id: "mailbox", x: 0, y: 0, z: -7 };
const lighthouse: PhotoSpot = { id: "lighthouse", x: 1, y: 0, z: -4 };
const jpeg = "data:image/jpeg;base64,cHJpbnQ=";
const drawImage = vi.fn();
const photos = new Map<string, string>();
const setItem = vi.fn((key: string, data: string) => photos.set(key, data));
const progress = useStore.getState().progress;
const spokenName = EDITION.id === "es" ? "Es el buzón" : "It's a mailbox";

function setup() {
  const camera = new PerspectiveCamera(55, 4 / 3, 0.1, 100);
  const host = {
    canStart: () => true, player: () => ({ root: { position: new Vector3() } }),
    entered: vi.fn(), left: vi.fn(),
  } as unknown as ModeHost;
  const walk = new TownQuests(host, {
    spots: [mailbox], walking: () => true, available: () => true, zone: () => "town", guide() {}, actor: () => undefined,
  });
  return { camera, walk, canvas: { width: 1600, height: 1200 } as HTMLCanvasElement };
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
  expect(walk.start("camera")).toBe(false);
  expect(useTownQuests.getState().screen).toBeNull();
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
  expect(useTownQuests.getState()).toMatchObject({ pinned: null, quiz: { jpeg, got: true, filing: false } });
  walk.action("practice");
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

it("lets the filing animation land before sounding one tick", async () => {
  const { audio } = await import("../src/game/audio");
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  const clock = vi.spyOn(performance, "now").mockReturnValue(5000);
  try {
    const { walk, camera, canvas } = setup();
    useTownQuests.setState({ pinned: "mailbox" });
    walk.observe(camera, 800, 600);
    walk.start("camera");
    walk.capture(canvas);
    expect(useTownQuests.getState().quiz?.filing).toBe(true);
    clock.mockReturnValue(5399);
    walk.tick(0.016);
    expect(audio.sfx).not.toHaveBeenCalledWith("tick", 0.55);
    clock.mockReturnValue(5400);
    walk.tick(0.016);
    walk.tick(0.016);
    expect(useTownQuests.getState().quiz?.filing).toBe(false);
    expect(vi.mocked(audio.sfx).mock.calls.filter(([cue]) => cue === "tick")).toEqual([["tick", 0.55]]);
  } finally { clock.mockRestore(); }
});
