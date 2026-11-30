import { afterEach, describe, expect, it, vi } from "vitest";
import { TOWN_GAMES } from "../src/game/arcade/cabinets";
import { REVIEW_GO, REVIEW_START, takeReviewGo } from "../src/game/arcade/reviewGo";

const at = (search: string) => ({ href: `http://localhost:8344/${search}` });
const historySpy = () => ({ state: { keep: 1 }, replaceState: vi.fn() });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("?go= review links", () => {
  it("are off unless the build is a review build: the address is not even read", () => {
    const loc = { get href(): string { throw new Error("read the address"); } };
    for (const env of [{}, { VITE_BOOK_REVIEW: "0" }, { VITE_BOOK_REVIEW: 1 }, { VITE_BOOK_REVIEW: "" }, { DEV: true }]) {
      const hist = historySpy();
      const read = vi.spyOn(loc, "href", "get");
      expect(takeReviewGo(env, loc, hist)).toBeNull();
      expect(read).not.toHaveBeenCalled();
      expect(hist.replaceState).not.toHaveBeenCalled();
      read.mockRestore();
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

  it("maps every review link to the picker or the activity it starts", () => {
    expect(Object.keys(REVIEW_START).sort()).toEqual([...REVIEW_GO].sort());
    expect(REVIEW_START).toEqual({
      arcade: { kind: "picker" },
      road: { kind: "cabinet", id: "road" },
      billiards: { kind: "cabinet", id: "billiards" },
      taxi: { kind: "mode", id: "taxi" },
      sea: { kind: "sea", id: "sea" },
      surf: { kind: "mode", id: "surf", option: "beginner" },
      photowalk: { kind: "photo", id: "photowalk", option: "visit" },
      loteria: { kind: "mode", id: "loteria", option: "review" },
      barista: { kind: "mode", id: "barista", option: "review" },
      gym: { kind: "mode", id: "gym" },
      pool: { kind: "mode", id: "pool", option: "review" },
      cenote: { kind: "cenote", id: "cenote-tour", situation: "x14-cenote", option: "board" },
      grotto: { kind: "glyph" },
      ruins: { kind: "conversation", situation: "x06-custodio" },
      karaoke: { kind: "mode", id: "karaoke" },
      cinema: { kind: "conversation", situation: "x15-taquilla" },
    });
    for (const go of REVIEW_GO) expect(takeReviewGo({ VITE_BOOK_REVIEW: "1" }, at(`?go=${go}`), historySpy())).toBe(go);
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

  it("Game.reviewGo does nothing outside a review build", { timeout: 15_000 }, async () => {
    const { Game } = await import("../src/game/Game");
    const fake = { disposed: false, enterZone: vi.fn(), visitArcadeGame: vi.fn(), modes: { exit: vi.fn(), start: vi.fn() } };
    for (const go of REVIEW_GO) Game.prototype.reviewGo.call(fake as never, go);
    expect(fake.enterZone).not.toHaveBeenCalled();
    expect(fake.visitArcadeGame).not.toHaveBeenCalled();
    expect(fake.modes.exit).not.toHaveBeenCalled();
  });

  it("waits for the initial transition and the arrival fade before starting a game", { timeout: 15_000 }, async () => {
    vi.stubEnv("VITE_BOOK_REVIEW", "1");
    const { Game } = await import("../src/game/Game");
    const tasks: (() => void)[] = [];
    const game = Object.assign(Object.create(Game.prototype), {
      transitioning: true,
      afterZoneDelay: vi.fn((run: () => void) => { tasks.push(run); }),
      enterZone: vi.fn((_zone, _spawn, _instant, _via, arrived: () => void) => {
        game.transitioning = true;
        arrived();
      }),
      modes: { exit: vi.fn(), start: vi.fn() },
    });

    game.reviewGo("pool");
    expect(game.enterZone).not.toHaveBeenCalled();
    expect(game.afterZoneDelay).toHaveBeenLastCalledWith(expect.any(Function), 200);
    game.transitioning = false;
    tasks.shift()!();
    expect(game.enterZone).toHaveBeenCalledWith("town", expect.any(Object), true, undefined, expect.any(Function));
    expect(game.modes.start).not.toHaveBeenCalled();

    tasks.shift()!();
    expect(game.modes.start).not.toHaveBeenCalled();
    game.transitioning = false;
    tasks.shift()!();
    expect(game.modes.start).toHaveBeenCalledExactlyOnceWith("pool", "review");
    expect(tasks).toHaveLength(0);
  });
});
