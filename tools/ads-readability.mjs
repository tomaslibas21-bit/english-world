// WORLD_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs WORLD_TEST_URL=http://127.0.0.1:5188/
// node tools/ads-readability.mjs /path/to/screenshots
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { adsPage, launchAdsBrowser } from "./ads-browser.mjs";

const out = resolve(process.argv[2] || "ads-readability");
const ads = JSON.parse(await readFile(new URL("../src/content/ads/ads-mh.json", import.meta.url), "utf8"));
const adsById = new Map(ads.map((ad) => [ad.id, ad]));
const targetPx = 14;
await mkdir(out, { recursive: true });
const browser = await launchAdsBrowser();
const results = [];
const reports = [];

async function approach(page, spot) {
  const isPlane = spot.kind === "plane";
  const distance = spot.distance ?? 5;
  const [x, , z] = spot.position;
  const dx = Math.sin(spot.facing), dz = Math.cos(spot.facing);
  const walkDistance = spot.id === "oak-stop" ? 1.65 : distance * 0.75;
  const stand = isPlane ? { x: -35, z: -66 } : { x: x + dx * walkDistance, z: z + dz * walkDistance };
  await page.evaluate(({ zone, stand, dx, dz, heading }) => {
    const { game, store } = window.__ew;
    store.getState().setHud({ panel: null });
    game.enterZone(zone, { x: stand.x + dx, z: stand.z + dz, rot: heading }, true);
    game.walkTo(stand.x, stand.z, { kind: "point" });
  }, { zone: spot.zone ?? "town", stand, dx, dz, heading: spot.view.heading });
  try {
    await page.waitForFunction(({ x, z }) => {
      const p = window.__ew.game.player.root.position;
      return Math.hypot(p.x - x, p.z - z) < 0.6;
    }, stand, { timeout: 4500 });
    return true;
  } catch { return false; }
}

async function photograph(page, spot, ad, name) {
  if (spot.kind === "plane") {
    const ready = await page.evaluate(([spotId, adId]) => window.__ads.show(spotId, adId) && window.__ads.planeNow(), [spot.id, ad]);
    if (!ready) throw new Error("The plane cannot take off in the current scene");
    await page.waitForFunction(() => window.__ads.state().plane);
  } else if (!await page.evaluate(([spotId, adId]) => window.__ads.show(spotId, adId), [spot.id, ad])) {
    throw new Error(`Could not show ${ad} at ${spot.id}`);
  }

  const result = await page.evaluate(({ id, facing, kind, distance }) => {
    const { game } = window.__ew;
    const { renderer, rig } = game;
    const { cam } = rig;
    renderer.setAnimationLoop(null);
    const { center } = window.__ads.state().boards.find((board) => board.id === id);
    cam.clearViewOffset();
    cam.position.set(center[0] + Math.sin(facing) * distance, kind === "plane" ? 3.5 : Math.max(2.4, center[1] + 0.45),
      center[2] + Math.cos(facing) * distance);
    cam.lookAt(...center);
    cam.updateMatrixWorld(true);
    game.updateViewLights();
    const { boards, calls } = window.__ads.state(true);
    return { ...boards.find((board) => board.id === id), calls, distance };
  }, { ...spot, distance: spot.distance ?? 5 });

  try {
    await page.screenshot({ path: resolve(out, name) });
    return result;
  } finally {
    await page.evaluate(() => {
      const { game } = window.__ew;
      game.renderer.setAnimationLoop(game.loop);
    });
  }
}

try {
  for (const [width, height, phone] of [[390, 844, true], [1440, 900, false]]) {
    const { page, context } = await adsPage(browser, width, height, phone);
    try {
      const spots = await page.evaluate(() => window.__ads.spots().filter((spot) => spot.kind !== "radio"));
      for (const spot of spots) {
        const candidates = spot.eligible.map((id) => adsById.get(id));
        candidates.sort((a, b) => b.headline.en.length - a.headline.en.length);
        const ad = candidates.find((candidate) => candidate.subject !== "tomas") ?? candidates[0];
        if (!ad) {
          reports.push(`${width}×${height} ${spot.id}: no eligible ad`);
          continue;
        }
        const walked = await approach(page, spot);
        const name = `${width}x${height}-${spot.id}.png`;
        const row = await photograph(page, spot, ad.id, name);
        const passes = row.onScreen && (!phone || row.headlineCapPx >= targetPx);
        results.push({ frame: [width, height], dpr: phone ? 3 : 1, spot: spot.id, screenshot: name, walked, passes, ...row });
        reports.push(`${width}×${height} ${spot.id}: ${row.headlineCapPx.toFixed(1)} CSS px at ${row.distance} m · draw calls ${row.calls.before} → ${row.calls.after}${walked ? "" : " · approach obstructed"}`);
      }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log(reports.join("\n"));
await writeFile(resolve(out, "report.json"), JSON.stringify({ targetPx, results }, null, 2) + "\n");
if (results.some((row) => !row.passes)) process.exitCode = 1;
