import "../photowalk.test";
import { expect, it } from "vitest";
import { PHOTO_WALK_LINES, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION } from "@/content/photo-walk-lines";
import { conversationLine } from "@/game/kit/lines";
import { HL, TL } from "@/ui/i18n";

it("keeps Renata's recorded Spanish clue and the English helper gloss", () => {
  const line = conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, "pw_w_mailbox", PHOTO_WALK_LINES, false);
  expect([TL, HL]).toEqual(["es", "en"]);
  expect(line?.say).toBe("Búscalo frente al correo.");
  expect(line?.nat).toBe("Look in front of the post office.");
});
