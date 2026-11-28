import { PerspectiveCamera, Vector3 } from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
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
  audio: { sfx: vi.fn(), sample: vi.fn(), clipDuration: () => null, play: async () => true, stop: vi.fn() },
}));

const mailbox: PhotoSpot = { id: "mailbox", x: 0, y: 0, z: -6 };
const lighthouse: PhotoSpot = { id: "lighthouse", x: 0.95, y: 0, z: -3 };
const jpeg = "data:image/jpeg;base64,cHJpbnQ=";
const drawImage = vi.fn();
const stored = new Map<string, string>();
const setItem = vi.fn((key: string, value: string) => stored.set(key, value));
const original = useStore.getState().progress;

function fixture(spots = [mailbox]) {
  const camera = new PerspectiveCamera(55, 4 / 3, 0.1, 100);
  const host = {
    player: () => ({ root: { position: new Vector3() } }), canStart: () => true,
    entered: vi.fn(), left: vi.fn(),
  } as unknown as ModeHost;
  const mode = new TownQuests(host, {
    spots, walking: () => true, available: () => true, zone: () => "town", guide() {}, actor: () => undefined,
  });
  return { mode, camera };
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
  expect(mode.start("camera")).toBe(false);
  expect(useTownQuests.getState().screen).toBeNull();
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
  expect(useTownQuests.getState()).toMatchObject({ pinned: null, quiz: { got: true, filing: false, jpeg } });
  mode.action("practice");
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

it("lands the animated print after 400 ms with one quiet tick", async () => {
  const { audio } = await import("../src/game/audio");
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  try {
    const { mode, camera } = fixture();
    mode.observe(camera, 800, 600);
    useTownQuests.setState({ pinned: "mailbox" });
    mode.start("camera");
    mode.capture({ width: 800, height: 600 } as HTMLCanvasElement);
    expect(useTownQuests.getState().quiz?.filing).toBe(true);
    now.mockReturnValue(1399);
    mode.tick(0.016);
    expect(audio.sfx).not.toHaveBeenCalledWith("tick", 0.55);
    now.mockReturnValue(1400);
    mode.tick(0.016);
    mode.tick(0.016);
    expect(useTownQuests.getState().quiz?.filing).toBe(false);
    expect(vi.mocked(audio.sfx).mock.calls.filter(([cue]) => cue === "tick")).toEqual([["tick", 0.55]]);
  } finally { now.mockRestore(); }
});
