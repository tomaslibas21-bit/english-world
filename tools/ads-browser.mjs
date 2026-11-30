import { stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { seedFramingPage } from "./talk-framing-browser.mjs";

export const worldUrl = new URL(process.env.WORLD_TEST_URL || "http://127.0.0.1:5188/");
if (!["127.0.0.1", "localhost", "[::1]"].includes(worldUrl.hostname) || !["http:", "https:"].includes(worldUrl.protocol)) {
  throw new Error("WORLD_TEST_URL must point to the local Vite server");
}
worldUrl.searchParams.set("gruta", "all");
export const timeout = 180_000;
const learner = process.env.WORLD_LEARNER || process.env.VITE_LEARNER || "en";
const course = learner === "lt" ? "spanish-master" : "spanish-master-english";
const coursePublic = process.env.WORLD_COURSE_PUBLIC ?? join(homedir(), "claude-work", course, "public");

export async function launchAdsBrowser() {
  const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
  return chromium.launch({
    channel: process.env.WORLD_BROWSER_CHANNEL || "chromium", headless: true, timeout,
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
  await seedFramingPage(page, "puerto-colibri", { quietTexts: true });
  await page.goto(worldUrl.href, { timeout, waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__ads?.state().zone && window.__ew?.store.getState().screen === "play",
    null, { timeout });
  await page.evaluate(() => {
    const { store } = window.__ew;
    store.getState().setHud({ panel: null, coach: null, zoneBanner: null });
    store.getState().setSettings({ phoneCalls: false, textMessages: false });
  });
  if (await page.locator("html").getAttribute("lang") !== learner) {
    await context.close();
    throw new Error(`Expected learner language ${learner}. Match WORLD_LEARNER to the Vite build.`);
  }
  return { page, context };
}

export async function enterAdsZone(page, zone, [x, z], rot = Math.PI) {
  const exists = await page.evaluate(async ({ zone, x, z, rot }) => {
    const { game, store } = window.__ew;
    if (zone !== "gruta" && !game.getZone(zone)) return false;
    store.getState().setHud({ panel: null });
    await game.enterZone(zone, { x, z, rot }, true);
    return true;
  }, { zone, x, z, rot });
  if (!exists) return false;
  // First exit from the airport loads the exterior even with instant entry. Leave the game loop running until the fade finishes.
  await page.waitForFunction(({ zone, x, z }) => {
    const { game } = window.__ew, p = game.player.root.position;
    return game.zoneId === zone && !game.enteringFirstExterior && !game.transitioning
      && window.__ads.state().zone === zone && Math.hypot(x - p.x, z - p.z) < 1;
  }, { zone, x, z }, { timeout });
  await page.evaluate(() => window.__ew.store.getState().setHud({ zoneBanner: null, coach: null }));
  return true;
}
