import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { adCardClosesOnKey } from "../src/game/ads/cardKeys";

// b41: the owner walked up to a board holding W, pressed E (or clicked „Skaityti“) and nothing happened: the card opened
// and the held key's auto-repeat closed it in the same moment.
describe("the reading card and the movement keys", () => {
  it("stays open for a key held from the walk up and for auto-repeats", () => {
    const held = new Set(["w"]);
    expect(adCardClosesOnKey("w", false, held)).toBe(false);
    expect(adCardClosesOnKey("w", true, held)).toBe(false);
    expect(adCardClosesOnKey("arrowup", true, new Set())).toBe(false);
  });
  it("closes on a new movement press, and only for movement keys", () => {
    expect(adCardClosesOnKey("w", false, new Set())).toBe(true);
    expect(adCardClosesOnKey("arrowleft", false, new Set(["w"]))).toBe(true);
    expect(adCardClosesOnKey("e", false, new Set())).toBe(false);
  });
  it("is wired into the game: the open halts held keys and the stick, keydown asks adCardClosesOnKey", () => {
    const game = readFileSync(new URL("../src/game/Game.ts", import.meta.url), "utf8");
    expect(game).toMatch(/loadTownAds\(this\.scene, \(\) => this\.haltForAd\(\)/);
    expect(game).toMatch(/adCardClosesOnKey\(k, e\.repeat, this\.adHeldKeys\)/);
    expect(game).toMatch(/this\.adHeldKeys\.delete\(key\)/);
    expect(game).toMatch(/this\.adStickHeld && useStore\.getState\(\)\.hud\.panel === "ad"\) x = y = 0/);
  });
});
