import { afterEach, describe, expect, it, vi } from "vitest";
import { TOWN_GAMES } from "../../src/game/arcade/cabinets";
import { REVIEW_GO, takeReviewGo } from "../../src/game/arcade/reviewGo";

const at = (search: string) => ({ href: `http://localhost:8344/${search}` });
const historySpy = () => ({ state: { keep: 1 }, replaceState: vi.fn() });

afterEach(() => {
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

  it("playMode never takes ?go= in a course build, and does in a review build", async () => {
    const hist = historySpy();
    vi.stubGlobal("location", { ...at("?go=arcade"), search: "?go=arcade" });
    vi.stubGlobal("history", hist);
    const course = await import("../../src/ui/playMode");
    expect(course.reviewGoLink()).toBeNull();
    expect(course.takeReviewGoLink()).toBeNull();
    expect(hist.replaceState).not.toHaveBeenCalled();

    vi.resetModules();
    vi.stubEnv("VITE_BOOK_REVIEW", "1");
    const review = await import("../../src/ui/playMode");
    expect(review.reviewGoLink()).toBe("arcade");
    expect(hist.replaceState).toHaveBeenCalledTimes(1);
    expect(review.takeReviewGoLink()).toBe("arcade");
    expect(review.takeReviewGoLink()).toBeNull();
  });

  it("Game.reviewGo does nothing outside a review build", async () => {
    const { Game } = await import("../../src/game/Game");
    const fake = { disposed: false, enterZone: vi.fn(), visitArcadeGame: vi.fn(), modes: { exit: vi.fn(), start: vi.fn() } };
    for (const go of REVIEW_GO) Game.prototype.reviewGo.call(fake as never, go);
    expect(fake.enterZone).not.toHaveBeenCalled();
    expect(fake.visitArcadeGame).not.toHaveBeenCalled();
    expect(fake.modes.exit).not.toHaveBeenCalled();
  });
});
