import "../photowalk.test";
import { expect, it } from "vitest";
import { PHOTO_WALK_LINES, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION } from "@/content/photo-walk-lines";
import { conversationLine } from "@/game/kit/lines";
import { THEME } from "@/game/world/theme";
import { TRAFFIC_LANES } from "@/game/world/layout";
import { HL, TL } from "@/ui/i18n";

it("keeps Renata's recorded Spanish clue and the English helper gloss", () => {
  const line = conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, "pw_w_mailbox", PHOTO_WALK_LINES, false);
  expect([TL, HL]).toEqual(["es", "en"]);
  expect(line?.say).toBe("Búscalo frente al correo.");
  expect(line?.nat).toBe("Look in front of the post office.");
});

it("locates the moving colectivo on Calle Hidalgo in both the clue and the town", () => {
  const index = THEME.traffic.indexOf("colectivo");
  expect(index).toBeGreaterThanOrEqual(0);
  expect(TRAFFIC_LANES[index % TRAFFIC_LANES.length].z).toBeGreaterThan(33.5);
  expect(TRAFFIC_LANES[index % TRAFFIC_LANES.length].z).toBeLessThan(42.5);
  const line = conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, "pw_w_colectivo", PHOTO_WALK_LINES, false);
  expect(line?.say).toBe("Búscalo en la calle Hidalgo.");
  expect(line?.nat).toBe("Look on Calle Hidalgo.");
});
