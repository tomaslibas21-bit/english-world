import { seedFramingPage } from "./talk-framing-browser.mjs";

export const worldUrl = new URL(process.env.WORLD_TEST_URL || "http://127.0.0.1:5188/");
export const timeout = 180_000;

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
    serviceWorkers: "block",
  });
  await context.route("**/*", (route) => new URL(route.request().url()).origin === worldUrl.origin
    ? route.continue() : route.abort());
  const page = await context.newPage();
  await seedFramingPage(page, "english-world", { quietTexts: true });
  await page.goto(worldUrl.href, { timeout, waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__ads?.state().zone && window.__ew?.store.getState().screen === "play",
    null, { timeout });
  await page.evaluate(() => {
    const { store } = window.__ew;
    store.getState().setHud({ panel: null });
    store.getState().setSettings({ phoneCalls: false, textMessages: false });
  });
  return { page, context };
}
