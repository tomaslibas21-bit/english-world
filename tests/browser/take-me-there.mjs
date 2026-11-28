// WORLD_TEST_URL=http://127.0.0.1:8096 WORLD_STORAGE=puerto-colibri WORLD_PLAYWRIGHT_MODULE=playwright node tests/browser/take-me-there.mjs
import assert from "node:assert/strict";
import { openQuestTown, questBrowser } from "./quests-harness.mjs";

const cases = [
  { start: "post-office", objective: "s69-local", via: ["town"], host: "rosa" },
  { start: "town", objective: "s68-hotel", via: ["hotel"], host: "olivia" },
  { start: "hotel", objective: "s75-pharmacy", via: ["town", "pharmacy"], host: "okafor" },
];

const browser = await questBrowser();
try {
  for (const { start, objective, via, host } of cases) {
    const { page, context } = await openQuestTown(browser, 1280, 800, false, { objective });
    try {
      await page.waitForFunction(() => {
        const { game } = window.__ew;
        return game.zone.id === "town" && !game.transitioning && !game.enteringFirstExterior;
      });
      if (start !== "town") {
        await page.evaluate((zone) => window.__ew.game.enterZone(zone, undefined, false, "in"), start);
      }
      await page.waitForFunction((zone) => {
        const { game, store } = window.__ew;
        return game.zone.id === zone && !game.transitioning && !store.getState().conv.active;
      }, start);
      assert.deepEqual(await page.evaluate(() => {
        const { game, store } = window.__ew;
        game.autoWalkToObjective();
        return {
          objective: store.getState().progress.objective,
          walking: !!game.autoPath?.length,
        };
      }), { objective, walking: true });

      for (const zone of via) {
        await page.waitForFunction((id) => {
          const { game } = window.__ew;
          return game.zone.id === id && !!game.autoPath?.length;
        }, zone, { timeout: 90000 });
      }

      await page.waitForFunction(() => window.__ew.store.getState().conv.active, null, { timeout: 90000 });
      assert.deepEqual(await page.evaluate(() => {
        const { game, store } = window.__ew;
        const { sitId, hostId } = store.getState().conv;
        return { zone: game.zone.id, path: game.autoPath, sitId, hostId };
      }), { zone: via.at(-1), path: null, sitId: objective, hostId: host });
      console.log(`${start} → ${objective} passed`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
