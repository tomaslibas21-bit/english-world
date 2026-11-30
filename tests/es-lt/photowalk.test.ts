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
  expect(minibus?.nat).toBe("Paieškok Hidalgo gatvėje.");
});

it("pairs the Mexican Spanish task clue with Lithuanian literal units and a natural translation in tu", async () => {
  const { PHOTO_CLUES } = await import("@/content/photo-reading");
  expect(PHOTO_CLUES.lighthouse.en).toBe("Está en las rocas, al este del malecón.");
  expect(PHOTO_CLUES.lighthouse.units.find((unit) => unit.en === "las")?.lt).toBe("—");
  expect(PHOTO_CLUES.pinata.units[0]).toEqual({ en: "Busca", lt: "Ieškok" });
  expect(PHOTO_CLUES.pinata.nat).toContain("šiaurinėje centrinės aikštės pusėje");
});
