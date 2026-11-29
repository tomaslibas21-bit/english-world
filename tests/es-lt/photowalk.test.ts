import "../photowalk.test";
import { expect, it } from "vitest";
import { loadSituation } from "@/content/situations/catalog";
import { PHOTO_WALK_NPC, PHOTO_WALK_SITUATION } from "@/content/photo-walk-lines";
import { conversationLine } from "@/game/kit/lines";
import { HL, TL } from "@/ui/i18n";

it("keeps Renata's recorded Spanish clue and the Lithuanian helper gloss", async () => {
  await loadSituation(PHOTO_WALK_SITUATION);
  const line = conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, "pw_w_mailbox", undefined, false);
  expect([TL, HL]).toEqual(["es", "lt"]);
  expect(line?.say).toBe("Búscalo frente al correo.");
  expect(line?.nat).toMatch(/pašt/);
  const minibus = conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, "pw_w_colectivo", undefined, false);
  expect(minibus?.say).toBe("Búscalo en la calle Hidalgo.");
  expect(minibus?.nat).toBe("Paieškok Calle Hidalgo gatvėje.");
});
