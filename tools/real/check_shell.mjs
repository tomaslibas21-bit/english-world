// Check title reflow and reduced motion, then the cinematic wait and its hidden HUD, without building the town.
// CHROME=/usr/bin/chromium GAME_PORT=5311 node tools/real/check_shell.mjs (game's Vite dev server)
import assert from "node:assert/strict";
import { open } from "./browser.mjs";

const { page, close } = await open("about:blank", { ready: null, mobile: true, width: 360, height: 740 });
try {
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
  await page.goto(`http://localhost:${process.env.GAME_PORT ?? 5311}/?style=cinematic`);
  await page.locator(".ts-card").waitFor();
  await page.locator(".film-pictures img").first().waitFor();
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await page.locator(".film-pictures > div").first().evaluate((el) => getComputedStyle(el).transform), "none");
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready;
    document.documentElement.style.setProperty("--scale", "2");
    const bad = [...document.querySelectorAll(".ts-field, .ts-pills, .ts-pill, .ts-mode")]
      .filter((el) => el.scrollWidth > el.clientWidth + 2).map((el) => el.className);
    document.documentElement.style.removeProperty("--scale");
    return bad;
  });
  assert.deepEqual(overflow, []);
  await page.evaluate(async () => {
    const { Veil } = await import("/src/game/real/veil.ts");
    document.querySelector(".ts").inert = true;
    const host = document.createElement("div");
    host.innerHTML = '<div class="stage"></div><div class="hud"><button class="icon-btn">Map</button></div>';
    document.body.append(host);
    window.veil = new Veil(host.firstChild, "/real/", "Town", false);
    window.veil.step(0.12);
  });
  const button = () => page.evaluate(() => {
    const b = document.querySelector(".hud button");
    b.focus();
    return [document.activeElement === b, document.elementFromPoint(18, 18) === b];
  });
  assert.deepEqual(await button(), [false, false]);
  const status = page.locator(".real-veil [role=status]");
  assert.ok(await status.isVisible() && await status.textContent());
  await page.evaluate(() => window.veil.lift());
  assert.equal(await status.isVisible(), false);
  assert.deepEqual(await button(), [true, true]);
  console.log("Waiting and ready: keyboard and touch OK");
} finally { await close(); }
