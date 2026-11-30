import { describe, expect, it } from "vitest";
import { phraseFitsInline } from "../src/ui/phraseFit";

describe("guide phrase fit", () => {
  it("includes the gap and accepts an exact fit", () => {
    expect(phraseFitsInline(208, 200, 8)).toBe(true);
    expect(phraseFitsInline(207.75, 200, 8)).toBe(false);
  });

  it("fits a touch pair with a 4 px button gap and an 8 px phrase gap", () => {
    const controlsWidth = 44 + 4 + 44;
    expect(phraseFitsInline(300 - controlsWidth, 200, 8)).toBe(true);
    expect(phraseFitsInline(299.75 - controlsWidth, 200, 8)).toBe(false);
  });

  it("reserves the phrase gap alongside the natural-wording star's tap area", () => {
    expect(phraseFitsInline(228, 200, 8, 220)).toBe(true);
    expect(phraseFitsInline(227.75, 200, 8, 220)).toBe(false);
  });

  it("reserves the phrase gap alongside the saved-word dot when it extends farther", () => {
    expect(phraseFitsInline(233, 200, 8, 220, 225)).toBe(true);
    expect(phraseFitsInline(232.75, 200, 8, 220, 225)).toBe(false);
  });
});
