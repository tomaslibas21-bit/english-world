// The scene card (src/ui/SceneIntro.tsx) shows each conversation's intro before its first line: every one speaks to
// the learner in the scene's register, so it says who and where they are (the owner couldn't tell in p28, 13 Nov 2026).
import { describe, expect, it } from "vitest";
import { ASK_WAY_META, ASK_WAY_SITUATION } from "../src/content/ask-way-lines";
import { PHOTO_WALK_META, PHOTO_WALK_SITUATION } from "../src/content/photo-walk-lines";
import { SITUATIONS } from "../src/content/situations";

describe("scene intros", () => {
  const authoredIntros = new Map([
    [PHOTO_WALK_SITUATION, PHOTO_WALK_META.intro],
    [ASK_WAY_SITUATION, ASK_WAY_META.intro],
    // “Atėjai” already addresses the learner in the informal singular.
    ["x09-box-office", "Su draugu atėjai į muziejaus kino salę. Šio vakaro filmukas prasideda septintą."],
  ]);
  it("keeps the supplied wording of the quest and box-office intros", () => {
    for (const [id, intro] of authoredIntros) expect(SITUATIONS.find((s) => s.id === id)?.intro).toBe(intro);
  });

  it("the other conversations speak to the learner in the intro (tu, the app's register)", () => {
    const informalYou = /(?<![\p{L}])(tu|tau|tave|tavęs|tavo|tavimi|tavyje)(?![\p{L}])/iu;
    const politeYou = /(?<![\p{L}\p{M}\p{N}_])(Jūs|Jus|Jums|Jūsų)(?![\p{L}\p{M}\p{N}_])/u;
    for (const { id, intro } of SITUATIONS) {
      if (authoredIntros.has(id)) continue;
      expect(intro ?? "", id).toMatch(informalYou);
      expect(intro ?? "", id).not.toMatch(politeYou);
    }
  });

});
