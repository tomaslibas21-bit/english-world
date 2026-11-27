// WORLD_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs WORLD_TEST_URL=http://127.0.0.1:5188/
// node tools/ads-readability.mjs /path/to/screenshots
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { adsPage, enterAdsZone, launchAdsBrowser } from "./ads-browser.mjs";

const out = resolve(process.argv[2] || "ads-readability");
const ads = JSON.parse(await readFile(new URL("../src/editions/es/content/ads/ads-pc.json", import.meta.url), "utf8"));
const adsById = new Map(ads.map((ad) => [ad.id, ad]));
const targetPx = 14;
await mkdir(out, { recursive: true });
const browser = await launchAdsBrowser();
const results = [], cards = [], trucks = [], reports = [];
async function approach(page, spot) {
  const [from, to] = spot.approach;
  if (!await enterAdsZone(page, spot.zone ?? "town", from, spot.view.heading)) return false;
  await page.evaluate(([x, z]) => window.__ew.game.walkTo(x, z, { kind: "point" }), to);
  try {
    await page.waitForFunction(([x, z]) => {
      const { game } = window.__ew;
      const p = game.player.root.position;
      return Math.hypot(p.x - x, p.z - z) < 0.6;
    }, to, { timeout: 12000 });
    return true;
  } catch { return false; }
}

async function photograph(page, spot, ad, name, openToolbar) {
  const shown = await page.evaluate(({ id, ad }) => window.__ads.show(id, ad), { id: spot.id, ad });
  if (!shown) throw new Error(`Could not show ${ad} at ${spot.id}`);
  await page.waitForFunction((id) => window.__ads.state().boards.find((board) => board.id === id)?.pictureSettled,
    spot.id, { timeout: 12000 });

  const curtain = page.locator(".toolbar .ride-menu");
  if (openToolbar) {
    if (await curtain.getAttribute("aria-expanded") !== "true") await curtain.click();
    await page.waitForFunction(() => document.querySelector(".toolbar .ride-menu")?.getAttribute("aria-expanded") === "true");
  }
  const result = await page.evaluate(({ id, view, distance }) => {
    const { game, store } = window.__ew;
    const { renderer, rig } = game;
    const { cam } = rig;
    renderer.setAnimationLoop(null);
    store.getState().setHud({ zoneBanner: null, coach: null });
    const live = window.__ads.state();
    const { center } = live.boards.find((board) => board.id === id);
    cam.clearViewOffset();
    cam.position.set(view.x, view.y, view.z);
    cam.lookAt(...center);
    cam.updateMatrixWorld(true);
    game.updateViewLights();
    game.updateTags();
    const { boards, calls, townCalls } = window.__ads.state(id);
    const row = boards.find((board) => board.id === id);
    const blockers = [...document.querySelectorAll(".toolbar .icon-btn,.objective-card,.tag-layer .nametag")].flatMap((element) => {
      if (element.closest("[inert], [hidden]") || getComputedStyle(element).visibility === "hidden" ||
          Number(getComputedStyle(element).opacity) <= 0.1) return [];
      const r = element.getBoundingClientRect();
      if (!r.width || !r.height) return [];
      return [{ r, label: element.getAttribute("aria-label") || element.textContent.trim() || element.className }];
    });
    const canvas = renderer.domElement.getBoundingClientRect();
    for (const line of row.lines) {
      line.hudOverlap = blockers.filter(({ r }) => r.left < line.right + canvas.left && r.right > line.left + canvas.left
        && r.top < line.bottom + canvas.top && r.bottom > line.top + canvas.top).map(({ label }) => label);
    }
    const toolbarOpen = document.querySelector(".toolbar .ride-menu")?.getAttribute("aria-expanded") === "true";
    return { ...row, calls, townCalls, toolbarOpen, eye: cam.position.toArray(), distance,
      cameraDistance: Math.hypot(...center.map((coordinate, i) => coordinate - cam.position.toArray()[i])) };
  }, { ...spot, distance: spot.distance ?? 5 });

  try {
    await page.screenshot({ path: resolve(out, name), animations: "disabled" });
    return result;
  } finally {
    await page.evaluate(() => {
      const { game } = window.__ew;
      game.renderer.setAnimationLoop(game.loop);
    });
    if (openToolbar && await curtain.getAttribute("aria-expanded") === "true") await curtain.click();
  }
}

async function captureTruck(page, width, height) {
  if (!await enterAdsZone(page, "town", [4.8, 16], Math.PI / 2)) throw new Error("Town is unavailable");
  if (!await page.evaluate(() => window.__ads.truckNow())) throw new Error("Could not start a street pass");
  const subtitle = page.locator(".truck-ad-caption");
  await subtitle.waitFor({ state: "visible", timeout: 24000 });
  const sample = await page.evaluate(() => {
    const { game } = window.__ew;
    const { renderer, rig } = game;
    const { cam } = rig;
    const truck = window.__ads.state().truck;
    if (!truck) throw new Error("The pickup has left the street");
    renderer.setAnimationLoop(null);
    const [x, y, z] = truck.position;
    cam.clearViewOffset();
    cam.position.set(x + 5, y + 2.7, z + 6);
    cam.lookAt(x, y + 1, z);
    cam.updateMatrixWorld(true);
    game.updateViewLights();
    const { calls } = window.__ads.state("perifoneo-truck");
    return { ...truck, calls };
  });
  const screenshot = `${width}x${height}-perifoneo-truck.png`;
  try {
    await page.screenshot({ path: resolve(out, screenshot), animations: "disabled" });
    await subtitle.click();
    await page.locator(".ad-card").waitFor({ state: "visible" });
    const seen = await page.evaluate((id) => window.__ads.seen().includes(id), sample.ad);
    const delta = sample.calls.after - sample.calls.before;
    trucks.push({ frame: [width, height], screenshot, ...sample, seen, passes: seen && delta >= 1 && delta <= 2 });
    reports.push(`${width}×${height} truck: draw calls ${sample.calls.before} → ${sample.calls.after} · card ${seen ? "opened and seen" : "not recorded"}`);
  } finally {
    await page.evaluate(() => {
      const { game, store } = window.__ew;
      store.getState().setHud({ panel: null });
      game.renderer.setAnimationLoop(game.loop);
    });
  }
}

async function captureCards(page, width, height, dpr) {
  // Exercise the longest three-line and one-line bodies in this batch.
  const course = await page.locator("html").getAttribute("lang") === "lt" ? "sm" : "sme";
  const featured = [3, 1].map((count) => ads.filter((ad) => ad.courses.includes(course) && ad.lines.length === count && ad.subject !== "tomas")
    .sort((a, b) => cardLength(b) - cardLength(a))[0]);
  const sheet = page.locator(".ad-card");
  for (const ad of featured.filter(Boolean)) {
    if (!await page.evaluate((id) => window.__ads.open(id), ad.id)) throw new Error(`Could not open reading card for ${ad.id}`);
    await sheet.waitFor({ state: "visible" });
    const metrics = await sheet.evaluate((card) => {
      const rect = card.getBoundingClientRect(), reading = card.querySelector(".ad-card-reading");
      const { width, height } = window.visualViewport ?? { width: innerWidth, height: innerHeight };
      const outside = (r) => r.left < -1 || r.right > width + 1 || r.top < -1 || r.bottom > height + 1;
      const controls = [...card.querySelectorAll("button, a[href]")].filter((control) =>
        !reading.contains(control) && control.getClientRects().length);
      return {
        viewport: { width, height }, card: rect.toJSON(),
        clips: {
          cardOutsideViewport: outside(rect),
          cardHorizontalOverflow: card.scrollWidth > card.clientWidth + 1,
          cardVerticalOverflow: card.scrollHeight > card.clientHeight + 1,
          readingHorizontalOverflow: reading.scrollWidth > reading.clientWidth + 1,
          readingCollapsed: reading.clientHeight < 44,
          controlsOutsideViewport: controls.filter((control) => outside(control.getBoundingClientRect()))
            .map((control) => control.getAttribute("aria-label") || control.textContent),
        },
        readingScroll: { viewport: reading.clientHeight, content: reading.scrollHeight },
      };
    });
    const screenshot = `${width}x${height}-card-${ad.lines.length}-lines-${ad.id}.png`;
    await page.screenshot({ path: resolve(out, screenshot), animations: "disabled" });
    const passes = !Object.values(metrics.clips).some((value) => Array.isArray(value) ? value.length > 0 : value);
    cards.push({ frame: [width, height], dpr, ad: ad.id, bodyLines: ad.lines.length, screenshot, passes, ...metrics });
    const { viewport, content } = metrics.readingScroll;
    reports.push(`${width}×${height} card ${ad.id}: ${passes ? "fits" : "overflow or clipping"}${content > viewport + 1 ? ` · reading scroll ${viewport}/${content} px` : ""}`);
    // The closing path is part of the card check.
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "hidden" });
  }
}

function cardLength(ad) {
  return ad.lines.reduce((length, line) => length + line.es.length + Math.max(line.lt.length, line.en.length), ad.headline.es.length);
}

try {
  for (const [width, height, phone] of [[390, 844, true], [1440, 900, false], [844, 390, true]]) {
    const { page, context } = await adsPage(browser, width, height, phone);
    try {
      if (height > 390) {
        const spots = await page.evaluate(() => window.__ads.spots().filter((spot) => spot.approach));
        for (const spot of spots) {
          const candidates = spot.eligible.map((id) => adsById.get(id));
          candidates.sort((a, b) => b.headline.es.length - a.headline.es.length);
          const ad = candidates.find((entry) => entry.subject !== "tomas") ?? candidates[0];
          if (!ad) {
            reports.push(`${width}×${height} ${spot.id}: no eligible ad`);
            continue;
          }
          const walked = await approach(page, spot);
          const name = `${width}x${height}-${spot.id}.png`;
          const openToolbar = phone && spot.kind === "billboard";
          const row = await photograph(page, spot, ad.id, name, openToolbar);
          const clear = Boolean(row.lines.length > 0
            && row.lines.every((line) => line.inFrame && !line.blocked.length && !line.hudOverlap.length));
          const passes = walked && row.onScreen && clear && (!phone || row.headlineCapPx >= targetPx)
            && (!openToolbar || row.toolbarOpen) && row.calls.after - row.calls.before === 1;
          results.push({ frame: [width, height], dpr: phone ? 3 : 1, spot: spot.id, screenshot: name, walked, clear, passes, ...row });
          reports.push(`${width}×${height} ${spot.id}: ${row.headlineCapPx.toFixed(1)} CSS px at ${row.distance} m · draw calls ${row.calls.before} → ${row.calls.after}${walked ? "" : " · approach obstructed"}${clear ? "" : " · headline obstructed or clipped"}`);
        }
      }
      await captureCards(page, width, height, phone ? 3 : 1);
      if (width === 390) await captureTruck(page, width, height);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log(reports.join("\n"));
await writeFile(resolve(out, "report.json"), JSON.stringify({ targetPx, results, cards, trucks }, null, 2) + "\n");
if ([...results, ...cards, ...trucks].some((row) => !row.passes)) process.exitCode = 1;
