import { stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { seedFramingPage } from "./talk-framing-browser.mjs";

export const worldUrl = new URL(process.env.WORLD_TEST_URL || "http://127.0.0.1:5188/");
export const timeout = 180_000;
const coursePublic = process.env.WORLD_COURSE_PUBLIC ?? join(homedir(), "fluent-steps", "public");

export async function launchAdsBrowser() {
  const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
  return chromium.launch({
    channel: "chromium", headless: true, timeout,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--mute-audio"],
  });
}

export async function adsPage(browser, width, height, phone = false) {
  const context = await browser.newContext({
    viewport: { width, height }, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 3 : 1,
    reducedMotion: "reduce", serviceWorkers: "block",
  });
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== worldUrl.origin) return route.abort();
    // The standalone dev server has no course artwork. Serve the actual local covers at their usual URLs.
    if (/^\/(art\/s\/(songs|books|stories)|atlasas\/images\/zodynas)\/[\w.-]+\.webp$/.test(url.pathname)) {
      const file = join(coursePublic, url.pathname.slice(1));
      if (await stat(file).then((entry) => entry.isFile(), () => false)) return route.fulfill({ path: file });
    }
    return route.continue();
  });
  const page = await context.newPage();
  await seedFramingPage(page, "english-world", { quietTexts: true });
  await page.goto(worldUrl.href, { timeout, waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__ads?.state().zone && window.__ew?.store.getState().screen === "play",
    null, { timeout });
  await page.evaluate(() => {
    const { store } = window.__ew;
    store.getState().setHud({ panel: null, coach: null, zoneBanner: null });
    store.getState().setSettings({ phoneCalls: false, textMessages: false });
  });
  return { page, context };
}

export async function enterAdsZone(page, zone, spawn, rot = Math.PI) {
  const exists = await page.evaluate(({ zone, spawn, rot }) => {
    const { game, store } = window.__ew;
    if (zone !== "gruta" && !game.getZone(zone)) return false;
    store.getState().setHud({ panel: null });
    void game.enterZone(zone, spawn && { x: spawn[0], z: spawn[1], rot }, true);
    return true;
  }, { zone, spawn, rot });
  if (!exists) return false;
  // First exit from the airport loads the exterior even with instant entry. Leave the game loop running until the fade finishes.
  await page.waitForFunction(({ zone, spawn }) => {
    const { game } = window.__ew, p = game.player.root.position;
    return game.zoneId === zone && !game.enteringFirstExterior && !game.transitioning
      && window.__ads.state().zone === zone && (!spawn || Math.hypot(spawn[0] - p.x, spawn[1] - p.z) < 1);
  }, { zone, spawn }, { timeout });
  await page.evaluate(() => window.__ew.store.getState().setHud({ zoneBanner: null, coach: null }));
  return true;
}
