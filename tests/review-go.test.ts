import { afterEach, describe, expect, it, vi } from "vitest";
import { TOWN_GAMES } from "../src/game/arcade/cabinets";
import { REVIEW_GO, REVIEW_START, takeReviewGo, type ReviewGo } from "../src/game/arcade/reviewGo";

const at = (search: string) => ({ href: `http://localhost:8344/${search}` });
const historySpy = () => ({ state: { keep: 1 }, replaceState: vi.fn() });

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("?go= review links", () => {
  it("are off unless the build is a review build: the address is not even read", () => {
    for (const env of [{}, { VITE_BOOK_REVIEW: "0" }, { VITE_BOOK_REVIEW: 1 }, { VITE_BOOK_REVIEW: "" }, { DEV: true }]) {
      const hist = historySpy();
      expect(takeReviewGo(env, at("?go=arcade"), hist)).toBeNull();
      expect(hist.replaceState).not.toHaveBeenCalled();
    }
  });

  it("in a review build: read once, taken out of the address, unknown values ignored", () => {
    const hist = historySpy();
    expect(takeReviewGo({ VITE_BOOK_REVIEW: "1" }, at("?x=1&go=arcade#top"), hist)).toBe("arcade");
    expect(hist.replaceState).toHaveBeenCalledWith({ keep: 1 }, "", "/?x=1#top");
    const other = historySpy();
    expect(takeReviewGo({ VITE_BOOK_REVIEW: "1" }, at("?go=nowhere"), other)).toBeNull();
    expect(other.replaceState).toHaveBeenCalledWith({ keep: 1 }, "", "/");
    const none = historySpy();
    expect(takeReviewGo({ VITE_BOOK_REVIEW: "1" }, at("?sit=s72-cafe"), none)).toBeNull();
    expect(none.replaceState).not.toHaveBeenCalled();
  });

  it("names the arcade, both cabinets and every game the arcade list reaches", () => {
    expect(REVIEW_GO).toEqual(expect.arrayContaining(["arcade", "road", "billiards", ...TOWN_GAMES.road, ...TOWN_GAMES.billiards]));
    expect(new Set(REVIEW_GO).size).toBe(REVIEW_GO.length);
  });

  it("dispatches every review link after arrival and the first fade", async () => {
    vi.stubEnv("VITE_BOOK_REVIEW", "1");
    vi.stubEnv("DEV", false);
    vi.useFakeTimers();
    const { Game } = await import("../src/game/Game");
    const { loadSituation } = await import("../src/content/situations/catalog");
    await loadSituation("x09-box-office");

    const expected = {
      arcade: [],
      road: [["mode", "arcade"], ["cabinet", "play"]],
      billiards: [["mode", "arcade"], ["cabinet", "play"]],
      taxi: [["mode", "taxi"]],
      sea: [["sea"]],
      surf: [["mode", "surf", "beginner"]],
      photowalk: [["photowalk"]],
      gofish: [["mode", "gofish", "review"]],
      barista: [["mode", "barista", "review"]],
      gym: [["mode", "gym"]],
      cave: [["openCave", "cleft", true], ["cave"]],
      ring: [],
      karaoke: [["mode", "karaoke"]],
      cinema: [["conversation", "x09-box-office", "ben", true]],
    } satisfies Record<ReviewGo, (string | boolean)[][]>;
    expect(Object.keys(REVIEW_START).sort()).toEqual([...REVIEW_GO].sort());
    expect(Object.keys(expected).sort()).toEqual([...REVIEW_GO].sort());

    for (const go of REVIEW_GO) {
      const launch = vi.fn();
      const arrive = () => { fake.transitioning = true; fake.zoneRevision++; };
      const fake = Object.assign(Object.create(Game.prototype), {
        disposed: false, transitioning: false, zoneRevision: 0, zoneTimers: new Set(),
        npcs: [{ id: "ben" }],
        scenarioArrival: vi.fn(() => ({ zone: "museum", spawn: { x: 1, z: 2, rot: 3 } })),
        startSession: (def: { id: string }, actor: { id: string }, _intro: unknown, firstChoice: boolean) =>
          launch("conversation", def.id, actor.id, firstChoice),
        enterZone: vi.fn((_zone, _spawn, _instant, _via, entered: () => void) => { arrive(); entered(); }),
        visitArcadeGame: vi.fn((_game, _instant, entered: () => void) => { arrive(); entered(); }),
        modes: { exit: vi.fn(), start: (id: string, option?: string) => {
          launch("mode", id, ...(option ? [option] : []));
          return true;
        } },
        arcade: { action: (action: string) => launch("cabinet", action) },
        observeStreetAndPhone: vi.fn(),
        openCave: (door: string, _spawn: unknown, instant: boolean, _crossing: boolean, entered: () => void) => {
          launch("openCave", door, instant);
          entered();
        },
        startReviewCave: () => launch("cave"),
        startReviewSea: () => launch("sea"),
        startReviewPhotoWalk: () => launch("photowalk"),
      });

      fake.reviewGo(go);
      expect(fake.zoneRevision, go).toBe(1);
      await vi.advanceTimersByTimeAsync(200);
      expect(launch, go).not.toHaveBeenCalled();
      fake.transitioning = false;
      await vi.advanceTimersByTimeAsync(200);
      expect(launch.mock.calls, go).toEqual(expected[go]);
      if (go === "cinema") {
        expect(fake.scenarioArrival).toHaveBeenCalledWith(expect.objectContaining({ id: "x09-box-office" }));
        expect(fake.enterZone).toHaveBeenCalledWith("museum", { x: 1, z: 2, rot: 3 }, true, undefined, expect.any(Function));
      }
    }
  });

  it("opens the box office at its first learner choice without the scene card or greeting playback", async () => {
    vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "hidden" }));
    const { loadSituation } = await import("../src/content/situations/catalog");
    const { Session } = await import("../src/game/session");
    const { audio } = await import("../src/game/audio");
    const { useStore, EMPTY_CONV } = await import("../src/state/store");
    const { emptyProgress } = await import("../src/state/progress");
    await loadSituation("x09-box-office");
    useStore.setState({ progress: emptyProgress(), conv: { ...EMPTY_CONV } });
    const playback = vi.spyOn(audio, "play").mockResolvedValue(true);
    vi.spyOn(audio, "prefetch").mockResolvedValue(undefined);
    const session = new Session("x09-box-office", { npcTalk() {}, onEvent() {}, onEnd() {} });
    try {
      await session.begin(true);
      expect(useStore.getState().conv).toMatchObject({
        active: true, sitId: "x09-box-office", npcId: "ben", phase: "you", stepId: "order", introOpen: false,
      });
      expect(useStore.getState().conv.suggest.length).toBeGreaterThan(0);
      expect(useStore.getState().conv.transcript).toHaveLength(1);
      expect(useStore.getState().conv.transcript[0]).toMatchObject({ who: "npc", npc: "ben" });
      expect(playback).not.toHaveBeenCalled();
    } finally { session.close(); }
  });

  it("playMode never takes ?go= in a course build, and does in a review build", async () => {
    const hist = historySpy();
    vi.stubGlobal("location", { ...at("?go=arcade"), search: "?go=arcade" });
    vi.stubGlobal("history", hist);
    const course = await import("../src/ui/playMode");
    expect(course.reviewGoLink()).toBeNull();
    expect(course.takeReviewGoLink()).toBeNull();
    expect(hist.replaceState).not.toHaveBeenCalled();

    vi.resetModules();
    vi.stubEnv("VITE_BOOK_REVIEW", "1");
    const review = await import("../src/ui/playMode");
    expect(review.reviewGoLink()).toBe("arcade");
    expect(hist.replaceState).toHaveBeenCalledTimes(1);
    expect(review.takeReviewGoLink()).toBe("arcade");
    expect(review.takeReviewGoLink()).toBeNull();
  });

  it("Game.reviewGo does nothing outside a review build", async () => {
    const { Game } = await import("../src/game/Game");
    const fake = { disposed: false, enterZone: vi.fn(), visitArcadeGame: vi.fn(), modes: { exit: vi.fn(), start: vi.fn() } };
    for (const go of REVIEW_GO) Game.prototype.reviewGo.call(fake as never, go);
    expect(fake.enterZone).not.toHaveBeenCalled();
    expect(fake.visitArcadeGame).not.toHaveBeenCalled();
    expect(fake.modes.exit).not.toHaveBeenCalled();
  });
});
