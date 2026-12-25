// Change styles between two saves in a passport conversation. Serve the built game with VITE_WORLD_STYLES=1 at /.
// CHROME=/usr/bin/chromium node tools/real/change_look.mjs es 5311   (or en and the other game's port)
import assert from "node:assert/strict";
import { open } from "./browser.mjs";

const [edition, port] = process.argv.slice(2);
const save = (edition === "es" ? "puerto-colibri" : "english-world") + "-progress-v1";
const { page, close } = await open("about:blank", { width: 700, height: 430, mobile: true, ready: null, wait: 360000 });
try {
  await page.addInitScript((key) => {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, JSON.stringify({
      version: 1, started: 1, phrases: {}, seenIntro: {}, coach: { done: true, run: true, view: true },
      profile: { name: "Test", gender: "f", lookId: "f1", look: { female: true, skin: "#f2d3bd", hair: { style: "long", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
      settings: { v: 6, play: "town", worldStyle: "cinematic", quality: "low", volume: 0, sounds: 0, phoneCalls: false, cameraFollow: true },
      sits: { "s72-cafe": { visits: 2, completions: 1, used: ["one"], twists: [], memory: {} } },
      place: { zone: "airport", x: 0, z: 1, rot: 3.14 },
    }));
  }, save);
  await page.goto("http://localhost:" + port + "/?style=blocks&sit=s65a-passport");
  const ready = () => page.waitForFunction(() => window.__ew?.game?.initialDrawn && !window.__ew.game.lookWaits);
  await ready();
  for (const style of ["cinematic", "blocks"]) {
    if (style === "blocks") await page.evaluate(() => window.__ew.game.startScenario("s65a-passport"));
    await page.waitForFunction(() => window.__ew.store.getState().conv.active);
    await page.evaluate(() => window.__ew.store.getState().setHud({ panel: "settings" }));
    const buttons = page.getByText("Cinematic", { exact: true }).locator("..").locator("button");
    assert.match(await buttons.nth(style === "cinematic" ? 0 : 4).getAttribute("class"), /\bon\b/);
    const reload = page.waitForNavigation({ waitUntil: "domcontentloaded" });
    const [x, visits] = await buttons.nth(style === "cinematic" ? 4 : 0).evaluate((b) => {
      const { game, store } = window.__ew;
      game.saveT = 5;
      game.player.root.position.x += 0.25;
      store.getState().setSettings({ textSize: 1.3 });
      b.click();
      return [game.player.root.position.x, store.getState().progress.sits["s65a-passport"].visits];
    });
    await reload;
    await page.locator("button.ts-go").waitFor();
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), save);
    console.log(style, x, saved.place, saved.settings.textSize, saved.sits["s65a-passport"].visits);
    assert.equal(new URL(page.url()).searchParams.has("style"), false);
    assert.equal(saved.settings.worldStyle, style);
    assert.equal(saved.settings.textSize, 1.3);
    assert.equal(saved.sits["s72-cafe"].completions, 1);
    assert.equal(saved.sits["s65a-passport"].visits, visits);
    assert.equal(saved.place.zone, "airport");
    assert.ok(Math.abs(saved.place.x - x) <= 0.01);
    await page.locator("button.ts-go").click();
    await ready();
    const state = await page.evaluate(() => [!!window.__ew.game.cinematic, window.__ew.game.player.root.position.x, window.__ew.store.getState().conv.active]);
    console.log("after Continue", state);
    assert.equal(state[0], style === "cinematic");
    assert.ok(Math.abs(state[1] - x) <= 0.01);
  }
} finally { await close(); }
