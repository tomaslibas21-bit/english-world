import { describe, expect, it } from "vitest";
import type { Bed } from "../../src/game/soundscape";
import { TOWN_SOUNDS } from "../../src/game/townSounds";
import { STRINGS } from "../../src/editions/es/ui/strings";

// Puerto Colibrí's own sounds (src/editions/es/game/townSounds.ts; docs/SOUNDS.md): tropical birds and a marimba's
// far-off notes, and a market hall heard from the street. The Sounds setting has its English words.
describe("Puerto Colibrí's sounds", () => {
  it("is the tropical town with a market hall", () => {
    const { beds, ...town } = TOWN_SOUNDS as typeof TOWN_SOUNDS & { beds?: Record<string, Bed> };
    expect(town).toEqual({ tropical: true, marketOutdoors: true });
    expect(Object.keys(beds ?? {}).sort()).toEqual(["arcade", "barista", "billiards", "gym", "loteria", "pool", "sea"]);
    expect(beds?.barista.room).toMatchObject({ file: "cafe-ambience-loop.mp3", gain: 0.085 });
  });
  it("the Sounds setting is in English", () => {
    expect(STRINGS["Garsai"]).toBe("Sounds");
    expect(STRINGS["Žingsniai, jūra, miestelio garsai – tyliau už balsus."]).toMatch(/quieter than the voices/);
  });
});
