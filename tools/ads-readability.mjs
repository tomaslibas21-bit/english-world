// WORLD_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs WORLD_TEST_URL=http://127.0.0.1:5188/
// node tools/ads-readability.mjs /path/to/screenshots
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { adsPage, enterAdsZone, launchAdsBrowser } from "./ads-browser.mjs";

const out = resolve(process.argv[2] || "ads-readability");
const ads = JSON.parse(await readFile(new URL("../src/editions/es/content/ads/ads-pc.json", import.meta.url), "utf8"));
const adsById = new Map(ads.map((ad) => [ad.id, ad]));
const targetPx = { headlineCapPx: 18, headlineGlossCapPx: 11, sublineCapPx: 12, sublineGlossCapPx: 9 };
await mkdir(out, { recursive: true });
const browser = await launchAdsBrowser();
const results = [], cards = [], trucks = [], reports = [];
const representatives = {
  "ceiba-stop": "pc-ad-043", "terminal-lightbox": "pc-ad-002", "desert-road-billboard": "pc-ad-043",
  "terminal-coach-back": "pc-ad-049", "library-door": "pc-ad-018", "karaoke-booth": "pc-ad-005",
  "cinema-entrance": "pc-ad-029", "la-ola": "pc-ad-017", "mar-azul-pool": "pc-ad-015",
  "cenote-hut": "pc-ad-008", "mercado-poster": "pc-ad-067",
  "trattoria-wall": "pc-ad-061", "pool-hall-wall": "pc-ad-061",
};
const touchReadSpots = new Set(["ceiba-stop", "library-door", "karaoke-booth", "desert-road-billboard", "terminal-coach-back"]);

async function approach(page, spot, faceBoard) {
  const [from, to] = spot.approach;
  if (!await enterAdsZone(page, spot.zone ?? "town", from, spot.view.heading)) return false;
  await page.evaluate(([x, z]) => window.__ew.game.walkTo(x, z, { kind: "point" }), to);
  try {
    await page.waitForFunction(({ x, z, faceBoard }) => {
      const { game } = window.__ew;
      const p = game.player.root.position;
      return !game.autoPath?.length && Math.hypot(p.x - x, p.z - z) < 0.6 && (!faceBoard || game.vel.lengthSq() === 0);
    }, { x: to[0], z: to[1], faceBoard }, { timeout: 12000 });
    if (faceBoard) {
      // Face the print from the point the learner actually reached.
      await page.evaluate(([x, , z]) => {
        const { game } = window.__ew;
        const { root } = game.player;
        const heading = Math.atan2(x - root.position.x, z - root.position.z);
        game.heading = root.rotation.y = game.rig.yaw = heading;
        game.gait.sync(heading, 0);
      }, spot.position);
    }
    return true;
  } catch { return false; }
}

async function photograph(page, spot, name, openToolbar) {
  await page.waitForFunction((id) => window.__ads.state().boards.find((board) => board.id === id)?.pictureSettled,
    spot.id, { timeout: 12000 });

  const curtain = page.locator(".toolbar .ride-menu");
  if (openToolbar) {
    if (await curtain.getAttribute("aria-expanded") !== "true") await curtain.tap();
    await page.waitForFunction(() => document.querySelector(".toolbar .ride-menu")?.getAttribute("aria-expanded") === "true");
  }
  const { result, originalFov } = await page.evaluate(({ id, view, distance, openToolbar }) => {
    const { game, store } = window.__ew;
    const { renderer, rig } = game;
    const { cam } = rig;
    renderer.setAnimationLoop(null);
    store.getState().setHud({ zoneBanner: null, coach: null });
    const originalFov = cam.fov;
    const board = () => window.__ads.state().boards.find((entry) => entry.id === id);
    const { center } = board();
    cam.clearViewOffset();
    cam.position.set(view.x, view.y, view.z);
    cam.lookAt(...center);
    cam.updateMatrixWorld(true);

    const canvas = renderer.domElement.getBoundingClientRect();
    const width = renderer.domElement.clientWidth, height = renderer.domElement.clientHeight;
    const visibleBoxes = (selectors) => [...document.querySelectorAll(selectors)].flatMap((element) => {
      const style = getComputedStyle(element);
      if (element.closest("[inert], [hidden]") || style.visibility === "hidden" || Number(style.opacity) < 0.1) return [];
      const r = element.getBoundingClientRect();
      if (!r.width || !r.height) return [];
      return [{ left: r.left - canvas.left, right: r.right - canvas.left, top: r.top - canvas.top, bottom: r.bottom - canvas.top,
        label: element.getAttribute("aria-label") || element.textContent.trim() || element.className }];
    });
    const controls = ".toolbar .icon-btn,.toolbar .toolbar-tooltip,.objective-card,.act-btn,.jump-btn";
    const hud = visibleBoxes(controls);
    const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

    // Compose around the expanded sign-side rail, preserving the eye and its distance.
    // A slight lens widening lets the entire frame fit left of the rail on narrow phones.
    const margin = openToolbar ? 6 : 9;
    const rail = openToolbar ? visibleBoxes(".toolbar .icon-btn:not(.phrasebook-tool)") : [];
    const rightEdge = openToolbar ? Math.min(width - 48, ...rail.map((box) => box.left - 5)) : width - margin;
    let face = board().face;
    const scale = Math.max(1, (face.right - face.left) / (rightEdge - margin));
    if (scale > 1) {
      cam.fov = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * scale) * 180 / Math.PI;
      cam.updateProjectionMatrix();
      face = board().face;
    }
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const x0 = margin - face.left, x1 = rightEdge - face.right;
    const y0 = margin - face.top, y1 = height - margin - face.bottom;
    const xs = [0, x0, x1, ...hud.flatMap((box) => [box.left - face.right - 5, box.right - face.left + 5])]
      .map((x) => clamp(x, x0, x1));
    const ys = [0, ...hud.flatMap((box) => [box.top - face.bottom - 5, box.bottom - face.top + 5])]
      .map((y) => clamp(y, y0, y1));
    const scores = xs.flatMap((x) => ys.map((y) => {
      const moved = { left: face.left + x, right: face.right + x, top: face.top + y, bottom: face.bottom + y };
      return { x, y, score: Math.hypot(x, y) + hud.filter((box) => overlaps(moved, box)).length * 10000 };
    }));
    scores.sort((a, b) => a.score - b.score);
    const { x, y } = scores[0];
    if (x || y) cam.setViewOffset(width, height, -x, -y, width, height);

    game.updateViewLights();
    game.updateTags();
    const { boards, calls, townCalls } = window.__ads.state(id);
    const row = boards.find((entry) => entry.id === id);
    const blockers = visibleBoxes(controls + ",.tag-layer .nametag");
    for (const part of [row.face, ...row.lines]) {
      part.hudOverlap = blockers.filter((box) => overlaps(part, box)).map(({ label }) => label);
    }
    const toolbarOpen = document.querySelector(".toolbar .ride-menu")?.getAttribute("aria-expanded") === "true";
    return { originalFov, result: { ...row, calls, townCalls, toolbarOpen, lensShift: [x, y],
      eye: cam.position.toArray(), distance,
      cameraDistance: Math.hypot(...center.map((coordinate, i) => coordinate - cam.position.toArray()[i])) } };
  }, { ...spot, distance: spot.distance ?? 5, openToolbar });

  try {
    await page.screenshot({ path: resolve(out, name), animations: "disabled" });
    return result;
  } finally {
    await page.evaluate((fov) => {
      const { game } = window.__ew;
      game.rig.cam.fov = fov;
      game.rig.cam.clearViewOffset();
      game.rig.cam.updateProjectionMatrix();
      game.renderer.setAnimationLoop(game.loop);
    }, originalFov);
    if (openToolbar && await curtain.getAttribute("aria-expanded") === "true") await curtain.tap();
  }
}

async function checkReadButton(page, spot, ad) {
  const expected = await page.locator("html").getAttribute("lang") === "lt" ? "Skaityti" : "Read";
  await page.evaluate(() => window.__ew.store.getState().setHud({ input: "touch", showTouch: true }));
  const target = await page.waitForFunction((id) => window.__ew.store.getState().hud.prompt?.adSpotId === id,
    spot, { timeout: 5000 }).then(() => true, () => false);
  const action = page.locator(".act-btn:visible");
  const label = (await action.allTextContents())[0]?.trim();
  const duplicate = await page.locator(".prompt:visible").count() > 0;
  if (!target || label !== expected || duplicate) return { label, target, duplicate, passes: false };
  await action.tap();
  const opened = await page.waitForFunction((id) => {
    const { hud } = window.__ew.store.getState();
    return hud.panel === "ad" && hud.ad?.id === id && document.querySelector(".ad-card")?.getClientRects().length;
  }, ad, { timeout: 5000 }).then(() => true, () => false);
  const close = page.locator(".ad-card .close-x");
  if (await close.isVisible()) await close.tap();
  if (!opened) return { label, target, duplicate, opened, passes: false };
  const restored = await page.waitForFunction(({ spot, expected }) => {
    const { hud } = window.__ew.store.getState();
    return hud.panel === null && hud.prompt?.adSpotId === spot &&
      document.querySelector(".act-btn")?.textContent.trim() === expected;
  }, { spot, expected }, { timeout: 5000 }).then(() => true, () => false);
  return { label, target, duplicate, opened, restored, passes: restored };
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
    cam.position.set(x + 6.7, y + 3.3, z + 7.8);
    cam.lookAt(x - 0.25, y + 1.6, z);
    cam.updateMatrixWorld(true);
    game.updateViewLights();
    const { calls } = window.__ads.state("perifoneo-truck");
    return { ...truck, calls };
  });
  const screenshot = `${width}x${height}-perifoneo-truck.png`;
  try {
    await page.screenshot({ path: resolve(out, screenshot), animations: "disabled" });
    await subtitle.tap();
    await page.waitForFunction((id) => {
      const { hud } = window.__ew.store.getState();
      return hud.panel === "ad" && hud.ad?.id === id && document.querySelector(".ad-card")?.getClientRects().length;
    }, sample.ad, { timeout: 5000 });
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
      const lastGloss = [...reading.querySelectorAll(":scope > div:last-child .lt, :scope > div:last-child .nat")];
      const scrollport = reading.getBoundingClientRect();
      const lastGlossVisible = lastGloss.length > 0 &&
        lastGloss.every((gloss) => gloss.getBoundingClientRect().bottom <= scrollport.bottom + 1);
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
        lastGlossVisible,
        readingScroll: { viewport: reading.clientHeight, content: reading.scrollHeight },
      };
    });
    const screenshot = `${width}x${height}-card-${ad.lines.length}-lines-${ad.id}.png`;
    await page.screenshot({ path: resolve(out, screenshot), animations: "disabled" });
    const passes = (width < height || height > 460 || metrics.lastGlossVisible) && !Object.values(metrics.clips).some((value) => Array.isArray(value) ? value.length > 0 : value);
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
          const ad = candidates.find((entry) => entry.id === representatives[spot.id])
            ?? candidates.find((entry) => entry.subject !== "tomas") ?? candidates[0];
          if (!ad) {
            reports.push(`${width}×${height} ${spot.id}: no eligible ad`);
            continue;
          }
          const checkTouch = phone && touchReadSpots.has(spot.id);
          const walked = await approach(page, spot, checkTouch);
          const shown = await page.evaluate(({ id, ad }) => window.__ads.show(id, ad), { id: spot.id, ad: ad.id });
          if (!shown) throw new Error(`Could not show ${ad.id} at ${spot.id}`);
          const touch = checkTouch && walked ? await checkReadButton(page, spot.id, ad.id) : undefined;
          const name = `${width}x${height}-${spot.id}.png`;
          const openToolbar = phone && spot.id === "desert-road-billboard";
          const row = await photograph(page, spot, name, openToolbar);
          const capSizes = Object.keys(targetPx).map((key) => row[key]);
          const readable = Object.entries(targetPx).every(([key, minimum]) => row[key] === null || row[key] >= minimum);
          const headlineClear = row.lines.length > 0
            && row.lines.every((line) => line.inFrame && !line.blocked.length && !line.hudOverlap.length);
          const posterClear = row.face.inFrame && !row.face.blocked.length && !row.face.hudOverlap.length;
          const clear = headlineClear && posterClear;
          const passes = walked && row.onScreen && clear && (touch?.passes ?? true) && (!phone || readable)
            && (!openToolbar || row.toolbarOpen) && row.calls.after - row.calls.before === 1;
          results.push({ frame: [width, height], dpr: phone ? 3 : 1, spot: spot.id, screenshot: name, walked, clear, headlineClear, posterClear, touch, passes, ...row });
          const touchReport = touch ? (touch.passes ? ` · ${touch.label} opens the ad` : " · touch Read failed") : "";
          reports.push(`${width}×${height} ${spot.id}: headline and gloss / subline and gloss: ${capSizes.map((value) => value?.toFixed(1) ?? "—").join(" / ")} CSS px at ${row.distance} m · draw calls ${row.calls.before} → ${row.calls.after}${walked ? "" : " · approach obstructed"}${headlineClear ? "" : " · print obstructed or clipped"}${posterClear ? "" : " · poster obstructed or clipped"}${touchReport}`);
        }
      }
      await captureCards(page, width, height, phone ? 3 : 1);
      if (width === 390) {
        await captureTruck(page, width, height).catch((error) => {
          const message = error.message.split("\n")[0];
          trucks.push({ frame: [width, height], error: message, passes: false });
          reports.push(`${width}×${height} truck: ${message}`);
        });
      }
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
