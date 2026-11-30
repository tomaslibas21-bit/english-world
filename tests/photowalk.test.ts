import { PHOTO_CLUES, PHOTO_TEXT } from "../src/content/photo-reading";
import { PerspectiveCamera, Vector3 } from "three";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { parse } from "postcss";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PHOTO_GUIDANCE, PHOTO_TARGET_NAMES, PHOTO_THINGS, PHOTO_WALK_LINES, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION } from "../src/content/photo-walk-lines";
import { audio } from "../src/game/audio";
import { conversationLine } from "../src/game/kit/lines";
import type { PhotoSpot } from "../src/content/townQuests";
import type { ModeHost } from "../src/game/kit/host";
import { framedSubject, photoFrame, photoGuidePoint, photoHintLine, photoPixels, photoSightline } from "../src/game/photowalk/finder";
import { TownQuests } from "../src/game/photowalk/mode";
import { photoComposition } from "../src/game/photowalk/subjects";
import { readPhoto, takePhoto } from "../src/game/photowalk/photos";
import { EMPTY_QUEST_UI, reservePhotoLayout, useTownQuests } from "../src/game/photowalk/store";
import { PROGRESS_KEY } from "../src/state/progress";
import { migrateSettings, useStore } from "../src/state/store";
import { PhotoChip, PhotoTargetCard, PhotoTalkShortcut, photoCopy, photoWalkTalkLabel } from "../src/ui/PhotoWalkHud";
import { PhotoWalkOverlay } from "../src/ui/PhotoWalk";
import { HL, L, TL } from "../src/ui/i18n";

// React's server renderer uses the initial snapshot. Read the live fixture stores for these HUD checks.
vi.mock("../src/state/store", async (load) => {
  const actual = await load<typeof import("../src/state/store")>();
  type State = ReturnType<typeof actual.useStore.getState>;
  return { ...actual, useStore: Object.assign((select: (state: State) => unknown) => select(actual.useStore.getState()), actual.useStore) };
});
vi.mock("../src/game/photowalk/store", async (load) => {
  const actual = await load<typeof import("../src/game/photowalk/store")>();
  type State = ReturnType<typeof actual.useTownQuests.getState>;
  return { ...actual, useTownQuests: Object.assign((select?: (state: State) => unknown) =>
    select ? select(actual.useTownQuests.getState()) : actual.useTownQuests.getState(), actual.useTownQuests) };
});

// The natural tooltip is covered in the browser. The static HUD fixture has no portal container.
vi.mock("../src/ui/Interlinear", async (load) => ({
  ...await load<typeof import("../src/ui/Interlinear")>(), NatTip: () => null,
}));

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
const nextAfterMailbox = PHOTO_THINGS[2].id;
const largeSubject = TL === "es" ? "kiosco" : "gazebo";
const firstTarget = TL === "es" ? PHOTO_THINGS[0].id : "mailbox";
const mailboxSpoken = TL === "es" ? "Es el buzón" : "It's a mailbox";
const jpeg = "data:image/jpeg;base64,cHJpbnQ=";
const drawImage = vi.fn();
const stored = new Map<string, string>();
const setItem = vi.fn((key: string, value: string) => stored.set(key, value));
const original = useStore.getState().progress;
const originalHud = useStore.getState().hud;
const originalSettings = useStore.getState().settings;

function fixture(spots = [mailbox], options?: { available?(): boolean; visible?(): boolean; zone?(): string }) {
  const camera = new PerspectiveCamera(55, 4 / 3, 0.1, 100);
  const player = { root: { position: new Vector3() }, anim: "idle" };
  const host = {
    player: () => player, canStart: () => true,
    entered: vi.fn(), left: vi.fn(),
  } as unknown as ModeHost;
  const mode = new TownQuests(host, {
    spots, available: options?.available ?? (() => true), zone: options?.zone ?? (() => "town"),
    guide() {}, guidePhoto() {}, walkable: () => true, visible: options?.visible ?? (() => true),
    returnTo: () => undefined, actor: () => undefined,
  });
  return { mode, camera, host, player };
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
  useStore.setState({ progress: { ...original, photoWalk: { status: "on", found: [] } }, hud: originalHud });
  useTownQuests.setState({ pinned: "mailbox" });
});

afterEach(() => {
  useStore.setState({ progress: original, hud: originalHud, settings: originalSettings });
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("keeps the photo CSS parseable so its portrait reservations reach the browser", () => {
  const css = readFileSync(new URL("../src/ui/townQuests.css", import.meta.url), "utf8");
  expect(() => parse(css)).not.toThrow();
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

it.each([
  [390, 844, 237, 606],
  [390, 844, 231, 606],
  [1280, 800, 340, 694],
  [1280, 800, 240, 694],
])("reserves all four corners beside the %i × %i card ending at %i px", (width, height, bottom, controlsTop) => {
  const card = { left: 8, top: 8, right: width > height ? 354 : 278, bottom };
  const frame = photoPixels(photoFrame(width, height, card, controlsTop), width, height);
  expect(frame.x >= card.right + 16 || frame.y >= card.bottom + 16).toBe(true);
  expect(frame.width / frame.height).toBeCloseTo(4 / 3);
  expect(frame.x).toBeGreaterThanOrEqual(0);
  expect(frame.x + frame.width).toBeLessThanOrEqual(width);
  expect(frame.y + frame.height).toBeLessThanOrEqual(controlsTop - 16);
});

it("uses the crop reserved by the card at both shutter-down and capture", () => {
  const { mode, camera } = fixture();
  camera.aspect = 390 / 844;
  camera.updateProjectionMatrix();
  useTownQuests.setState({ cardBounds: { left: 8, top: 8, right: 278, bottom: 237 }, controlsTop: 606 });
  mode.observe(camera, 390, 844);
  const crop = useTownQuests.getState().frame!;
  expect(mode.start("camera")).toBe(true);
  useTownQuests.setState({ cardBounds: { left: 8, top: 8, right: 278, bottom: 209 } });
  mode.capture({ width: 780, height: 1688 } as HTMLCanvasElement);
  const pixels = photoPixels(crop, 780, 1688);
  expect(drawImage).toHaveBeenCalledWith(expect.anything(), pixels.x, pixels.y, pixels.width, pixels.height, 0, 0, 160, 120);
});

it("reserves a steady phone finder in the first layout and keeps it after intro dismissal", () => {
  const { mode, camera } = fixture();
  mode.observe(camera, 390, 844);
  reservePhotoLayout(390, 844, { cardBounds: { left: 8, top: 8, right: 278, bottom: 173 }, controlsTop: 606 });
  const beforeGuide = useTownQuests.getState().frame!;
  reservePhotoLayout(390, 844, { cardBounds: { left: 8, top: 8, right: 278, bottom: 237 } });
  const displayed = useTownQuests.getState().frame!;
  expect(displayed).toBe(beforeGuide);
  expect(displayed.y * 844).toBe(254);
  expect(renderToStaticMarkup(createElement(PhotoChip))).toContain(`top:${displayed.y * 100}%`);
  reservePhotoLayout(390, 844, { cardBounds: { left: 8, top: 8, right: 278, bottom: 231 } });
  expect(useTownQuests.getState().frame).toBe(displayed);
});

it("reports distance, off-center aim, obstruction and a clear composition", () => {
  const { camera } = fixture();
  const crop = photoFrame(800, 600);
  const frame = (spot: PhotoSpot, distance: number, visible = () => true) =>
    framedSubject(camera, crop, spot, distance, 14, null, visible);
  expect(frame(mailbox, 15)).toBe("far");
  expect(frame({ ...mailbox, x: 4 }, 7)).toBe("aim");
  expect(frame({ ...mailbox, z: 3 }, 3)).toBe("aim");
  expect(frame({ ...mailbox, z: -0.05 }, 0.05)).toBe("aim");
  expect(frame(mailbox, 6, () => false)).toBe("blocked");
  expect(frame(mailbox, 6)).toBe("ready");
});

it("accepts a close-up of a large subject with both edges outside the frame", () => {
  const { camera } = fixture();
  const crop = photoFrame(800, 600);
  const distance = TL === "es" ? 6.5 : 5; // Keep the camera outside the subject's own footprint.
  const gazebo: PhotoSpot = { id: largeSubject, x: 0, y: 0, z: -distance };
  for (const x of [-3.6, 3.6]) {
    const projected = new Vector3(x, 0, gazebo.z).project(camera);
    expect(Math.abs(projected.x)).toBeGreaterThan(crop.width);
  }
  const from = new Vector3();
  expect(photoSightline(from, gazebo, (_x, _y, z) => z < -1.5)).toBe(true);
  expect(photoSightline(from, gazebo, (_x, _y, z) => z < -0.4)).toBe(false);
  expect(framedSubject(camera, crop, gazebo, distance, 22, null, () => true)).toBe("ready");
});

it("uses a clear, walkable approach with room to aim at the tracked subject", () => {
  const point = photoGuidePoint({ x: 0, z: 12 }, mailbox, 14,
    (x) => x >= 3, (eye) => eye.z < mailbox.z);
  expect(point?.x).toBeCloseTo(3.536);
  expect(point?.z).toBeCloseTo(-9.536);
  expect(Math.sin(point!.rot)).toBeCloseTo(-Math.SQRT1_2);
  expect(Math.cos(point!.rot)).toBeCloseTo(Math.SQRT1_2);
});

it("holds each finder hint for 600 ms and applies range and framing hysteresis", () => {
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  let visible = true;
  const { mode, camera, player } = fixture([mailbox], { visible: () => visible });
  const hint = () => { mode.observe(camera, 800, 600); return useTownQuests.getState().hint; };
  player.root.position.z = 9;
  expect(hint()).toBe("far");
  player.root.position.z = 8.4; // Still too far when entering range
  now.mockReturnValue(1700);
  expect(hint()).toBe("far");
  player.root.position.z = 7.9;
  expect(hint()).toBe("ready");
  player.root.position.z = 8.4; // Within the exit margin
  now.mockReturnValue(2100);
  expect(hint()).toBe("ready");
  camera.rotation.y = Math.PI;
  now.mockReturnValue(2299);
  expect(hint()).toBe("ready");
  now.mockReturnValue(2300);
  expect(hint()).toBe("aim");
  player.root.position.z = 9;
  now.mockReturnValue(3500);
  expect(hint()).toBe("far");

  camera.rotation.y = 0;
  player.root.position.z = 0;
  visible = false;
  now.mockReturnValue(4100);
  expect(hint()).toBe("blocked");
  expect(useTownQuests.getState().near).toBeNull();
  const crop = photoFrame(800, 600);
  const edge = { ...mailbox, x: 2.92 };
  expect(framedSubject(camera, crop, edge, 7, 14, "aim", () => true)).toBe("aim");
  expect(framedSubject(camera, crop, edge, 7, 14, "ready", () => true)).toBe("ready");
});

it("keeps the viewfinder and shutter when seated, and gives a reason when shooting is unavailable", () => {
  let available = true, zone = "town";
  const { mode, camera, player } = fixture([mailbox], { available: () => available, zone: () => zone });
  mode.observe(camera, 800, 600);
  const frame = useTownQuests.getState().frame;
  player.anim = "sit";
  mode.observe(camera, 800, 600);
  expect(useTownQuests.getState()).toMatchObject({ frame, hint: "ready", near: "mailbox" });
  expect(mode.start("camera")).toBe(true);
  mode.exit();
  available = false;
  mode.observe(camera, 800, 600);
  expect(useTownQuests.getState()).toMatchObject({ frame: null, hint: "waiting" });
  zone = "post-office";
  mode.observe(camera, 800, 600);
  expect(useTownQuests.getState()).toMatchObject({ frame: null, hint: "outside" });
});

it("gives a seated player the current target in the genitive and keeps a shootable composition ready", () => {
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  const foodTruck: PhotoSpot = { id: nextAfterMailbox, x: 0, y: 0, z: -30 };
  const { mode, camera, player } = fixture([foodTruck]);
  useTownQuests.setState({ pinned: nextAfterMailbox });
  player.anim = "sit";
  mode.observe(camera, 800, 600);
  expect(useTownQuests.getState()).toMatchObject({ camera: true, hint: "seated", near: null });
  expect(photoHintLine(useTownQuests.getState().hint, nextAfterMailbox)?.lt).toBe(`Atsistok ir eik prie ${PHOTO_TARGET_NAMES[nextAfterMailbox].at.lt}.`);
  player.root.position.z = -24;
  now.mockReturnValue(1600);
  mode.observe(camera, 800, 600);
  expect(useTownQuests.getState()).toMatchObject({ camera: true, hint: "ready", near: nextAfterMailbox });
});

it.each([
  ["car", "unavailable", "Išlipk, kad galėtum fotografuoti"],
  ["swim", "swimming", "Išlipk į krantą, kad galėtum fotografuoti"],
  [null, "waiting", "Palauk akimirką, tada fotografuok"],
] as const)("explains the real shooting restriction for %s", (ride, hint, line) => {
  useStore.getState().setHud({ ride });
  const { mode, camera } = fixture([mailbox], { available: () => false });
  mode.observe(camera, 800, 600);
  expect(useTownQuests.getState()).toMatchObject({ camera: false, frame: null, hint });
  expect(photoHintLine(hint, "mailbox")?.lt).toBe(TL === "es" ? line + "." : line);
});

it("keeps a saveable literal clue visible while walking, with or without the intro", () => {
  useStore.getState().setHud({ walking: true });
  for (const { id } of PHOTO_THINGS) {
    const clue = PHOTO_CLUES[id];
    expect(clue.units.map((unit) => unit.en).join(" ")).toBe(clue.en);
    expect(clue.units.every((unit) => !!unit.lt.trim())).toBe(true);
    for (const help of [true, false]) {
      useTownQuests.setState({ pinned: id, help, bearing: { dist: 42, angle: 0 } });
      const card = renderToStaticMarkup(createElement(PhotoTargetCard));
      expect(card).toContain(`data-photo-clue="${id}"`);
      expect(card).toContain('class="photo-clue-tap"');
      expect(card).toContain('class="photo-direction"');
      expect(card).toContain('class="lt"');
      expect(card.includes('class="photo-intro"')).toBe(help);
    }
  }
});

it("remembers the three reading modes and exposes the phone exit even without a finder frame", () => {
  vi.stubGlobal("window", { navigator: { maxTouchPoints: 1 }, screen: { width: 390, height: 844 }, innerWidth: 390 });
  expect(migrateSettings().photoReading).toBe("both");
  useTownQuests.setState({ pinned: "mailbox", help: true, camera: false, frame: null });
  for (const photoReading of ["both", "target", "helper"] as const) {
    const settings = migrateSettings({ photoReading });
    expect(settings.photoReading).toBe(photoReading);
    useStore.setState({ settings });
    const card = renderToStaticMarkup(createElement(PhotoTargetCard));
    expect(card).toContain('data-phone="true" data-help="true"');
    expect(card).toContain('class="game-exit game-exit-icon photo-finder-exit"');
    expect(card).toContain('aria-keyshortcuts="Escape"');
    expect(card).toContain(`value="${photoReading}" selected=""`);
    expect(card.includes('class="lt"')).toBe(photoReading === "both");
  }
});
it("names the talk action only during the photo walk", () => {
  const prompt = { kind: "talk", label: L("Kalbėtis: {name}", { name: "Hana" }) } as const;
  expect(photoWalkTalkLabel(true, prompt)).toBe(photoCopy(PHOTO_GUIDANCE.talkTo("Hana")));
  expect(photoWalkTalkLabel(false, prompt)).toBeNull();
  expect(photoWalkTalkLabel(true, { kind: "read", label: "Skaityti" })).toBeNull();
});

it.each(["keyboard", "gamepad"] as const)("keeps the secondary talk shortcut actionable with %s", (input) => {
  const shortcut = renderToStaticMarkup(createElement(PhotoTalkShortcut, {
    prompt: { kind: "talk", label: "Kalbėtis: Hana" }, input, onClick: () => {},
  }));
  expect(shortcut).toContain('class="prompt photo-talk-shortcut"');
  expect(shortcut).toContain("Kalbėtis: Hana");
  expect(shortcut).toContain(`<kbd aria-hidden="true">${input === "gamepad" ? "X" : "E"}</kbd>`);
  expect(shortcut.includes('aria-keyshortcuts="E"')).toBe(input === "keyboard");
});

it("reassures the learner about a gazebo close-up while highlighting the shutter", () => {
  const gazebo: PhotoSpot = { id: largeSubject, x: 0, y: 0, z: -5 };
  const { mode, camera } = fixture([gazebo]);
  useTownQuests.setState({ pinned: largeSubject });
  mode.observe(camera, 390, 844);
  const finder = renderToStaticMarkup(createElement(PhotoChip));
  expect(finder).toContain('class="photo-finder-hint"');
  expect(finder).toContain(`>${PHOTO_TEXT.partial.units.at(-1)?.en}`);
  expect(finder).toContain('data-ready="true"');
  expect(finder).toContain(`data-near="${largeSubject}"`);
  expect(finder).toContain('class="photo-subject-highlight"');
  expect(useTownQuests.getState().composition?.paths).toHaveLength(10);
  expect(photoHintLine("ready", "mailbox")?.lt).toBe("Gerai! Spausk 📷");
});

it("groups the gazebo roof and posts in a close-up and drops the highlight when it fits", () => {
  const { camera } = fixture();
  const gazebo: PhotoSpot = { id: largeSubject, x: 0, y: 2.4, z: -5 };
  camera.aspect = 390 / 844;
  camera.position.set(0, 2.55, -0.3);
  camera.lookAt(gazebo.x, gazebo.y, gazebo.z);
  camera.updateProjectionMatrix();
  const crop = photoFrame(390, 844, { left: 8, top: 8, right: 278, bottom: 209 }, 606);
  const partial = photoComposition(camera, crop, gazebo);
  expect(partial?.partial).toBe(true);
  expect(partial?.paths).toHaveLength(10);
  expect(partial?.paths.join("")).not.toMatch(/NaN|Infinity/);
  camera.aspect = 4 / 3;
  camera.position.set(0, 4, 35);
  camera.lookAt(gazebo.x, gazebo.y, gazebo.z);
  camera.updateProjectionMatrix();
  expect(photoComposition(camera, photoFrame(800, 600), gazebo)).toEqual({ partial: false, paths: [] });
});

it.each([false, true])("outlines the mailbox body and legs when ready on phone=%s, including a forgiving crop", (phone) => {
  const { mode, camera } = fixture([{ id: "mailbox", x: 0, y: 1.15, z: -6 }]);
  camera.aspect = phone ? 390 / 844 : 1280 / 800;
  camera.position.set(0, 1.35, -1);
  camera.lookAt(0, 1.15, -6);
  camera.updateProjectionMatrix();
  if (phone) useTownQuests.setState({
    cardBounds: { left: 8, top: 8, right: 278, bottom: 231 }, controlsTop: 606,
  });
  mode.observe(camera, phone ? 390 : 1280, phone ? 844 : 800);
  expect(useTownQuests.getState()).toMatchObject({
    near: "mailbox", composition: { partial: false, outlineOnly: true },
  });
  expect(useTownQuests.getState().composition?.paths).toHaveLength(3);
  const html = renderToStaticMarkup(createElement(PhotoChip));
  expect(html).toContain('data-highlighted="true"');
  expect(html).toContain('class="photo-subject-highlight"');
  expect(html).toContain('slope="0"');
  expect(mode.start("camera")).toBe(true);
});

it.each([false, true])("frames the whole mailbox at the 5 m player position and saves that crop on phone=%s", (phone) => {
  const spot = { id: "mailbox", x: 0, y: 1.15, z: -6 } as const;
  const { mode, camera, player } = fixture([spot]);
  const width = phone ? 390 : 1280, height = phone ? 844 : 800;
  player.root.position.set(0, 0, -1);
  // The follow camera is behind the player, as in the reviewed 5 m viewpoint.
  camera.aspect = width / height;
  camera.position.set(0, 4, 10);
  camera.lookAt(spot.x, spot.y, spot.z);
  camera.updateProjectionMatrix();
  const originalProjection = camera.projectionMatrix.clone();
  if (phone) useTownQuests.setState({
    cardBounds: { left: 8, top: 8, right: 278, bottom: 231 }, controlsTop: 606,
  });
  mode.observe(camera, width, height);
  const { frame, composition, near } = useTownQuests.getState();
  expect(near).toBe("mailbox");
  if (phone) {
    const points = [...composition!.paths.join(" ").matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)];
    expect(points.length).toBeGreaterThan(8);
    expect(points.every(([, x, y]) => Number(x) >= 0 && Number(x) <= 100 && Number(y) >= 0 && Number(y) <= 100)).toBe(true);
  } else expect(camera.projectionMatrix.equals(originalProjection)).toBe(true);
  expect(mode.start("camera")).toBe(true);
  mode.capture({ width: width * 2, height: height * 2 } as HTMLCanvasElement);
  expect(useTownQuests.getState().quiz).toMatchObject({ crop: frame, jpeg });
  const crop = photoPixels(frame!, width * 2, height * 2);
  expect(drawImage).toHaveBeenCalledWith(expect.anything(), crop.x, crop.y, crop.width, crop.height, 0, 0, 160, 120);
  const quiz = renderToStaticMarkup(createElement(PhotoWalkOverlay));
  expect(quiz).toContain(`class="photo-quiz-preview" src="${jpeg}"`);
});

it.each(PHOTO_THINGS.map(({ id }) => id))(
  "uses the genitive for a partial photo of %s", (id) => {
    expect(photoHintLine("ready", id, true)?.lt).toBe(`Gali ${TL === "es" ? "nu" : ""}fotografuoti ir ${PHOTO_TARGET_NAMES[id].at.lt} dalį.`);
  },
);

it.each([false, true])("puts the ready action on the shutter for phone=%s and keeps keyboard hints off the phone", (phone) => {
  if (phone) vi.stubGlobal("window", {
    navigator: { maxTouchPoints: 1 }, screen: { width: 390, height: 844 }, innerWidth: 390,
    matchMedia: () => ({ matches: true }),
  });
  const { mode, camera, player } = fixture();
  mode.observe(camera, 800, 600);
  const ready = renderToStaticMarkup(createElement(PhotoChip));
  expect(ready).toContain(`aria-label="${PHOTO_TEXT.shutter.en}"`);
  expect(ready.includes('<kbd aria-hidden="true">C</kbd>')).toBe(!phone);
  expect(ready).not.toContain('class="photo-finder-hint"');
  player.anim = "sit";
  player.root.position.z = 30;
  vi.spyOn(performance, "now").mockReturnValue(performance.now() + 1000);
  mode.observe(camera, 800, 600);
  const seated = renderToStaticMarkup(createElement(PhotoChip));
  expect(seated).toContain('class="photo-finder-hint"');
  expect(seated).toContain(`>${(phone ? PHOTO_TEXT.seated : PHOTO_TEXT.standKey).units[0].en}<`);
  expect(seated.includes(">E<")).toBe(!phone);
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

it("requires a name before filing the assigned shot and allows later speech practice", () => {
  const { mode, camera } = fixture();
  mode.observe(camera, 800, 600);
  expect(mode.start("camera")).toBe(true);
  expect(mode.start("camera")).toBe(false);
  const canvas = { width: 800, height: 600 } as HTMLCanvasElement;
  mode.capture(canvas);
  mode.capture(canvas);
  expect(useTownQuests.getState()).toMatchObject({ pinned: "mailbox", screen: "quiz", quiz: { id: "mailbox", jpeg, got: false }, filed: null });
  expect(useStore.getState().progress.photoWalk?.found).toEqual([]);
  mode.action("mic");
  speech.commit!(mailboxSpoken, []);
  expect(useTownQuests.getState()).toMatchObject({
    pinned: nextAfterMailbox, quiz: { got: true, jpeg }, filed: { id: "mailbox", jpeg },
  });
  mode.action("book");
  mode.action("practice", "mailbox");
  mode.action("mic");
  speech.commit!(mailboxSpoken, []);
  expect(useTownQuests.getState().quiz).toMatchObject({ got: true, jpeg, practice: true });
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
  late(mailboxSpoken, []);
  expect(useTownQuests.getState().quiz).toBeNull();
  expect(useStore.getState().progress.photoWalk?.found).toEqual([]);
  expect(readPhoto("mailbox")).toBeNull();
});

const voiced = (key: string) => conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, key, PHOTO_WALK_LINES, false)!.say;

it("flashes once, files after a correct answer and continues with the next target", () => {
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  const { mode, camera, host } = fixture([mailbox, lighthouse, { id: nextAfterMailbox, x: 6, y: 0, z: 0 }]);
  mode.observe(camera, 800, 600);
  expect(mode.start("camera")).toBe(true);
  expect(host.entered).toHaveBeenCalledTimes(1);
  mode.capture({ width: 800, height: 600 } as HTMLCanvasElement);
  expect(useTownQuests.getState().feedback).toMatchObject({ kind: "exposure", crop: photoFrame(800, 600) });
  now.mockReturnValue(1099);
  mode.tick(0.016);
  expect(useTownQuests.getState().feedback?.kind).toBe("exposure");
  now.mockReturnValue(1100);
  mode.tick(0.016);
  expect(useTownQuests.getState().feedback).toBeNull();
  mode.action("pick", "mailbox");
  mode.action("pick", "mailbox");
  expect(useTownQuests.getState()).toMatchObject({ pinned: nextAfterMailbox, quiz: { got: true } });
  expect(vi.mocked(audio.sfx).mock.calls.filter(([cue]) => cue === "photoFile")).toHaveLength(1);
  expect(vi.mocked(audio.play).mock.calls.at(-1)?.[2]).toBe(voiced("pw_n_mailbox"));
  mode.action("close");
  camera.rotation.y = -Math.PI / 2;
  mode.observe(camera, 800, 600);
  expect(mode.start("camera")).toBe(true);
  mode.capture({ width: 800, height: 600 } as HTMLCanvasElement);
  mode.action("pick", nextAfterMailbox);
  expect(useStore.getState().progress.photoWalk?.found).toEqual(["mailbox", nextAfterMailbox]);
});

it("skips completed pages and lets an album choice replace the follow-up", () => {
  const { mode, camera } = fixture();
  useStore.setState({ progress: { ...original, photoWalk: { status: "on", found: [PHOTO_THINGS[2].id, PHOTO_THINGS[3].id] } } });
  useTownQuests.setState({ pinned: "mailbox" });
  mode.observe(camera, 800, 600);
  expect(mode.start("camera")).toBe(true);
  mode.capture({ width: 800, height: 600 } as HTMLCanvasElement);
  mode.action("pick", "mailbox");
  mode.exit();
  expect(useTownQuests.getState().pinned).toBe(PHOTO_THINGS[4].id);
  mode.start("book");
  mode.action("pin", "lighthouse");
  mode.exit();
  mode.replayClue();
  expect(useTownQuests.getState().pinned).toBe("lighthouse");
  expect(vi.mocked(audio.play).mock.calls.at(-1)?.[2]).toBe(voiced("pw_w_lighthouse"));
});

it("pins the first target clue and waits for the conversation to release the street", async () => {
  useStore.setState({ progress: { ...original, photoWalk: undefined } });
  let walking = false;
  const { mode, camera } = fixture([mailbox], { available: () => walking });
  mode.event("photowalk", {});
  expect(useTownQuests.getState()).toMatchObject({ pinned: firstTarget, help: true });
  mode.tick(0.016);
  expect(audio.play).not.toHaveBeenCalled();
  useTownQuests.setState({ help: false });
  walking = true;
  mode.observe(camera, 800, 600);
  mode.tick(0.016);
  mode.event("photowalk", {});
  await Promise.resolve();
  mode.tick(0.016);
  expect(vi.mocked(audio.play).mock.calls.map((call) => call[2])).toEqual([voiced(`pw_w_${firstTarget}`)]);
  expect(vi.mocked(audio.play).mock.calls[0][3]).toMatchObject({ optional: true, localVoiceOnly: true });
  mode.replayClue();
  expect(vi.mocked(audio.play).mock.calls.map((call) => call[2])).toEqual(Array(2).fill(voiced(`pw_w_${firstTarget}`)));
  mode.start("book");
  mode.action("pin", PHOTO_THINGS[2].id);
  mode.exit();
  mode.replayClue();
  expect(vi.mocked(audio.play).mock.calls.at(-1)?.[2]).toBe(voiced(`pw_w_${PHOTO_THINGS[2].id}`));
  mode.start("book");
  mode.action("quit");
  mode.event("photowalk", {});
  expect(useTownQuests.getState().help).toBe(false);
  mode.dispose();
  fixture().mode.event("photowalk", {});
  expect(useTownQuests.getState().help).toBe(false);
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
  mode.action("pick", "mailbox");
  mode.exit();
  mode.observe(camera, 800, 600);
  expect(useStore.getState().progress.photoWalk?.status).toBe("found");
  expect(useTownQuests.getState()).toMatchObject({ camera: true, frame: null, screen: null, filed: { jpeg, crop: null } });
  expect(mode.active).toBe(false);
  expect(mode.start("book")).toBe(true);
});


it("pauses the completed walk outside the finder and restores all twelve photos on resume", () => {
  const { mode } = fixture([mailbox], { available: () => false });
  const found = PHOTO_THINGS.map(({ id }) => id);
  useStore.setState({ progress: { ...original, photoWalk: { status: "found", found } } });
  expect(mode.start("pause-finder")).toBe(true);
  expect(useStore.getState().progress.photoWalk).toEqual({ status: "paused", found });
  expect(mode.start("book")).toBe(true);
  mode.action("resume");
  expect(useStore.getState().progress.photoWalk).toEqual({ status: "found", found });
});
