// WORLD_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs WORLD_TEST_URL=http://127.0.0.1:5188/
// node tools/ads-readability.mjs /path/to/screenshots
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { adsPage, enterAdsZone, launchAdsBrowser } from "./ads-browser.mjs";

const out = resolve(process.argv[2] || "ads-readability");
const ads = JSON.parse(await readFile(new URL("../src/content/ads/ads-mh.json", import.meta.url), "utf8"));
const adsById = new Map(ads.map((ad) => [ad.id, ad]));
const hotelArtAvailable = await access(new URL("../public/ads/pictures/mh-ad-003.webp", import.meta.url)).then(() => true, () => false);
const targetPx = { headlineCapPx: 18, headlineGlossCapPx: 11, sublineCapPx: 12, sublineGlossCapPx: 9 };
const planeTargetPx = { headlineCapPx: 14 };
const touchReadSpots = new Set(["oak-stop", "station-bus-back", "surf-school"]);
await mkdir(out, { recursive: true });
const browser = await launchAdsBrowser();
const results = [], cards = [], reports = [];
const references = {
  "oak-stop": "mh-ad-037", "library-door": "mh-ad-014", "cafe-window": "mh-ad-005",
  "main-street-billboard": "mh-ad-002", "station-bus-back": "mh-ad-004",
  "karaoke-booth": "mh-ad-005", "cinema-entrance": "mh-ad-004",
  "hotel-lobby": "mh-ad-012", "beach-plane": "mh-ad-001", "airport-lightbox": "mh-ad-002",
  "station-lightbox": "mh-ad-017", "town-hall-door": "mh-ad-039",
};

async function approach(page, spot, faceBoard) {
  const [from, to] = spot.approach;
  if (!await enterAdsZone(page, spot.zone ?? "town", from, spot.view.heading)) return false;
  const [x, z] = to;
  const rot = faceBoard ? Math.atan2(spot.position[0] - x, spot.position[2] - z) : undefined;
  await page.evaluate(({ x, z, rot }) => window.__ew.game.walkTo(x, z, { kind: "point", rot, alignCamera: true }), { x, z, rot });
  try {
    await page.waitForFunction(({ x, z, faceBoard }) => {
      const { game } = window.__ew;
      const p = game.player.root.position;
      return Math.hypot(p.x - x, p.z - z) < 0.6 &&
        (!faceBoard || (!game.autoPath?.length && game.vel.lengthSq() === 0));
    }, { x, z, faceBoard }, { timeout: 12000 });
    return true;
  } catch { return false; }
}

async function photograph(page, spot, ad, name, openToolbar) {
  if (spot.kind === "plane") {
    const captureX = spot.approach[1][0] - 3;
    await page.waitForFunction(({ id, adId, x }) => {
      const state = window.__ads.state();
      const board = state.boards.find((entry) => entry.id === id);
      return state.plane && board?.ad === adId && Math.abs(board.center[0] - x) < 0.65;
    }, { id: spot.id, adId: ad, x: captureX }, { timeout: 24000 });
  } else {
    // Finish the local art request, including a clean fallback when it returns 404.
    await page.waitForFunction((id) => window.__ads.state().boards.find((board) => board.id === id)?.pictureSettled,
      spot.id, { timeout: 12000 });
  }

  const curtain = page.locator(".toolbar .ride-menu");
  if (openToolbar) {
    if (await curtain.getAttribute("aria-expanded") !== "true") await curtain.click();
    await page.waitForFunction(() => document.querySelector(".toolbar .ride-menu")?.getAttribute("aria-expanded") === "true");
  }
  const { result, fov } = await page.evaluate(({ id, kind, view, distance, approach }) => {
    const { game, store } = window.__ew;
    const { renderer, rig } = game;
    const { cam } = rig;
    renderer.setAnimationLoop(null);
    store.getState().setHud({ zoneBanner: null, coach: null });
    const live = window.__ads.state();
    const { center } = live.boards.find((board) => board.id === id);
    const fov = cam.fov;
    let towFrame;
    cam.clearViewOffset();
    if (kind === "plane") {
      const [x] = approach[1], y = view.y;
      const z = center[2] + Math.sqrt(distance ** 2 - (x - center[0]) ** 2 - (y - center[1]) ** 2);
      cam.position.set(x, y, z);
      towFrame = window.__ads.framePlane();
    } else {
      cam.position.set(view.x, view.y, view.z);
      cam.lookAt(...center);
      cam.updateMatrixWorld(true);
      const { clientWidth: width, clientHeight: height } = renderer.domElement;
      const face = window.__ads.state().boards.find((board) => board.id === id).face;
      const scale = Math.max(1, (face.right - face.left) / (width - 18), (face.bottom - face.top) / (height - 18));
      if (scale > 1) {
        cam.fov = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * scale) * 180 / Math.PI;
        cam.updateProjectionMatrix();
      }
    }
    cam.updateMatrixWorld(true);
    game.updateViewLights();
    game.updateTags();
    const { boards, calls, townCalls, aircraftView } = window.__ads.state(id);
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
    return { fov, result: { ...row, calls, townCalls, toolbarOpen, eye: cam.position.toArray(), distance,
      cameraDistance: Math.hypot(...center.map((coordinate, i) => coordinate - cam.position.toArray()[i])),
      aircraft: live.aircraft, aircraftView, towFrame } };
  }, { ...spot, distance: spot.distance ?? 5 });

  try {
    await page.screenshot({ path: resolve(out, name), animations: "disabled" });
    return result;
  } finally {
    await page.evaluate((fov) => {
      const { game } = window.__ew;
      game.rig.cam.fov = fov;
      game.rig.cam.clearViewOffset();
      game.renderer.setAnimationLoop(game.loop);
    }, fov);
    if (openToolbar && await curtain.getAttribute("aria-expanded") === "true") await curtain.click();
  }
}

async function checkReadButton(page, spot, ad) {
  await page.waitForFunction((id) => window.__ew.store.getState().hud.prompt?.adSpotId === id,
    spot, { timeout: 5000 }).catch(() => {});
  const action = page.locator(".act-btn:visible");
  const label = (await action.allTextContents())[0]?.trim();
  const duplicate = await page.locator(".prompt:visible").count() > 0;
  const target = await page.evaluate(() => window.__ew.store.getState().hud.prompt?.adSpotId ?? window.__ew.game.nearest?.id);
  if (label !== "Skaityti" || duplicate || target !== spot) return { label, duplicate, target, passes: false };
  await action.tap();
  const opened = await page.waitForFunction((id) => {
    const { hud } = window.__ew.store.getState();
    return hud.panel === "ad" && hud.ad?.id === id && document.querySelector(".ad-card[role=dialog]")?.getClientRects().length;
  }, ad, { timeout: 5000 }).then(() => true, () => false);
  if (!opened) {
    const afterTap = await page.evaluate(() => {
      const { hud } = window.__ew.store.getState();
      return { panel: hud.panel, ad: hud.ad?.id, prompt: hud.prompt?.label, target: window.__ew.game.nearest?.id };
    });
    if (afterTap.panel === "ad") await page.locator(".ad-card .close-x").tap();
    return { label, duplicate, target, opened, afterTap, passes: false };
  }
  await page.locator(".ad-card .close-x").tap();
  const restored = await page.waitForFunction((id) => {
    const { hud } = window.__ew.store.getState();
    return hud.panel === null && hud.prompt?.adSpotId === id &&
      document.querySelector(".act-btn")?.textContent.trim() === "Skaityti";
  }, spot, { timeout: 5000 }).then(() => true, () => false);
  return { label, duplicate, target, opened, restored, passes: restored };
}

async function captureCards(page, width, height, dpr) {
  // Exercise the longest three-line and one-line bodies in this batch.
  const featured = [3, 1].map((count) => ads.filter((ad) => ad.lines.length === count && ad.subject !== "tomas")
    .sort((a, b) => cardLength(b) - cardLength(a))[0]);
  const hotelCard = adsById.get("mh-ad-003");
  if (!featured.includes(hotelCard)) featured.push(hotelCard);
  await page.evaluate(() => window.__ew.store.getState().setSettings({ lt: true, ipa: false, ltNatural: false }));
  const sheet = page.locator(".ad-card");
  for (const ad of featured.filter(Boolean)) {
    if (!await page.evaluate((id) => window.__ads.open(id), ad.id)) throw new Error(`Could not open reading card for ${ad.id}`);
    await sheet.waitFor({ state: "visible" });
    if (ad === hotelCard && hotelArtAvailable) {
      await sheet.locator(".ad-card-picture img").waitFor({ state: "attached", timeout: 5000 });
    }
    const metrics = await sheet.evaluate(async (card) => {
      const art = card.querySelector(".ad-card-picture img");
      if (art) await art.decode().catch(() => {});
      const rect = card.getBoundingClientRect(), reading = card.querySelector(".ad-card-reading");
      const readingRect = reading.getBoundingClientRect();
      const finalGloss = [...reading.lastElementChild.querySelectorAll(".lt")];
      const { width, height } = window.visualViewport ?? { width: innerWidth, height: innerHeight };
      const outside = (r) => r.left < -1 || r.right > width + 1 || r.top < -1 || r.bottom > height + 1;
      const controls = [...card.querySelectorAll("button, a[href]")].filter((control) =>
        !reading.contains(control) && control.getClientRects().length);
      return {
        viewport: { width, height }, card: rect.toJSON(), pictureReady: Boolean(art?.naturalWidth),
        clips: {
          cardOutsideViewport: outside(rect),
          cardHorizontalOverflow: card.scrollWidth > card.clientWidth + 1,
          cardVerticalOverflow: card.scrollHeight > card.clientHeight + 1,
          readingHorizontalOverflow: reading.scrollWidth > reading.clientWidth + 1,
          readingCollapsed: reading.clientHeight < 44,
          finalGlossClipped: !finalGloss.length || finalGloss.some((gloss) => gloss.getBoundingClientRect().bottom > readingRect.bottom + 1),
          controlsOutsideViewport: controls.filter((control) => outside(control.getBoundingClientRect()))
            .map((control) => control.getAttribute("aria-label") || control.textContent),
          smallControls: controls.filter((control) => {
            const { width, height } = control.getBoundingClientRect();
            return width < 43.5 || height < 43.5;
          }).map((control) => control.getAttribute("aria-label") || control.textContent),
        },
        readingScroll: { viewport: reading.clientHeight, content: reading.scrollHeight },
      };
    });
    const screenshot = `${width}x${height}-card-${ad.lines.length}-lines-${ad.id}.png`;
    await page.screenshot({ path: resolve(out, screenshot), animations: "disabled" });
    const missingHotelPicture = ad === hotelCard && hotelArtAvailable && !metrics.pictureReady;
    const passes = !missingHotelPicture && !Object.values(metrics.clips).some((value) => Array.isArray(value) ? value.length > 0 : value);
    cards.push({ frame: [width, height], dpr, ad: ad.id, bodyLines: ad.lines.length, screenshot, passes, ...metrics });
    const { viewport, content } = metrics.readingScroll;
    reports.push(`${width}×${height} card ${ad.id}: ${passes ? "fits" : missingHotelPicture ? "hotel picture unavailable" : "overflow or clipping"}${content > viewport + 1 ? ` · reading scroll ${viewport}/${content} px` : ""}`);
    // The closing path is part of the card check.
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "hidden" });
  }
}

function cardLength(ad) {
  return ad.lines.reduce((length, line) => length + line.en.length + line.lt.length, ad.headline.en.length);
}

try {
  for (const [width, height, phone] of [[390, 844, true], [1440, 900, false], [844, 390, true]]) {
    const { page, context } = await adsPage(browser, width, height, phone);
    try {
      if (height > 390) {
        const spots = await page.evaluate(() => window.__ads.spots().filter((spot) => spot.kind !== "radio"));
        for (const spot of spots) {
          const candidates = spot.eligible.map((id) => adsById.get(id));
          candidates.sort((a, b) => b.headline.en.length - a.headline.en.length);
          const ad = candidates.find((entry) => entry.id === references[spot.id])
            ?? candidates.find((entry) => entry.sponsor === spot.near && entry.subject !== "tomas")
            ?? candidates.find((entry) => entry.subject !== "tomas") ?? candidates[0];
          if (!ad) {
            reports.push(`${width}×${height} ${spot.id}: no eligible ad`);
            continue;
          }
          const checkTouch = phone && touchReadSpots.has(spot.id);
          const walked = await approach(page, spot, checkTouch);
          const shown = await page.evaluate(({ id, ad, plane }) =>
            window.__ads.show(id, ad) && (!plane || window.__ads.planeNow()),
          { id: spot.id, ad: ad.id, plane: spot.kind === "plane" });
          if (!shown) throw new Error(`Could not show ${ad.id} at ${spot.id}`);
          // Exercise the live HUD before freezing the lens and renderer for the photograph.
          const touch = checkTouch && walked ? await checkReadButton(page, spot.id, ad.id) : undefined;
          const name = `${width}x${height}-${spot.id}.png`;
          const openToolbar = phone && spot.kind === "billboard";
          const row = await photograph(page, spot, ad.id, name, openToolbar);
          const planeClear = spot.kind !== "plane" || (row.towFrame?.inFrame &&
            row.aircraftView?.every((point) => point.inFrame && !point.blocked));
          const clear = Boolean(planeClear && row.lines.length > 0
            && row.lines.every((line) => line.inFrame && !line.blocked.length && !line.hudOverlap.length));
          const drawBudget = spot.kind === "plane" ? 2 : 1;
          const minimumPx = spot.kind === "plane" ? planeTargetPx : targetPx;
          const capSizes = Object.keys(targetPx).map((key) => row[key]);
          const readable = Object.entries(minimumPx).every(([key, minimum]) => row[key] === null || row[key] >= minimum);
          const passes = walked && row.onScreen && clear && (!phone || readable) && (touch?.passes ?? true)
            && (!openToolbar || row.toolbarOpen) && row.calls.after - row.calls.before === drawBudget;
          results.push({ frame: [width, height], dpr: phone ? 3 : 1, spot: spot.id, screenshot: name, walked, clear, minimumPx, touch, passes, ...row });
          reports.push(`${width}×${height} ${spot.id}: headline and gloss / subline and gloss: ${capSizes.map((value) => value?.toFixed(1) ?? "—").join(" / ")} CSS px at ${row.distance} m · draw calls ${row.calls.before} → ${row.calls.after}${walked ? "" : " · approach obstructed"}${clear ? "" : " · print obstructed or clipped"}${touch ? (touch.passes ? " · Skaityti opens the ad" : " · touch action failed") : ""}`);
        }
      }
      await captureCards(page, width, height, phone ? 3 : 1);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log(reports.join("\n"));
await writeFile(resolve(out, "report.json"), JSON.stringify({ targetPx, planeTargetPx, results, cards }, null, 2) + "\n");
if ([...results, ...cards].some((row) => !row.passes)) process.exitCode = 1;
