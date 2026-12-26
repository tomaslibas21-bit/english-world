// One bad reply for each matching URL, or a slow line, during a built game's start. Use separately from loads.mjs for the ordinary byte count.
// GAME_PORT=5311 DIR=dist node tools/real/bad_line.mjs 404 '/real/.*webp$' [--pc] [--man] [--require-cinematic]   (500, cut, html, slow). Use 404 . --sweep for every path across restarts.
import fs from "node:fs";
import path from "node:path";
import { open } from "./browser.mjs";

const [how, pattern] = process.argv.slice(2), pc = process.argv.includes("--pc");
if (!["404", "500", "cut", "html", "slow"].includes(how)) throw Error("choose 404, 500, cut, html or slow");
const sweep = process.argv.includes("--sweep") && how !== "slow";
const only = new RegExp(pattern && !pattern.startsWith("--") ? pattern : "."), seen = new Map(), start = Date.now();
const { page, close } = await open("about:blank", { mobile: !pc, width: pc ? 1440 : 430, height: pc ? 810 : 932, dpr: pc ? 1 : 3, ready: null, wait: +(process.env.WAIT ?? 360000) });
const note = (...args) => console.log(Math.round((Date.now() - start) / 1000), ...args);
try {
  if (how === "slow") {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: 125000, uploadThroughput: 125000 });
  } else await page.route("**/*", async (route) => {
    const url = new URL(route.request().url()), name = url.pathname;
    if (url.hostname !== "localhost" || !only.test(name)) return route.continue();
    const n = seen.get(name) ?? 0;
    seen.set(name, n + 1);
    note(n ? "again" : how, name);
    if (n) return route.continue();
    if (how === "cut") {
      const file = path.join(process.env.DIR ?? "dist", name === "/" ? "index.html" : name);
      if (!fs.existsSync(file)) { seen.delete(name); return route.continue(); }
      const b = fs.readFileSync(file);
      const contentType = ({ js: "text/javascript", css: "text/css", html: "text/html", json: "application/json", webp: "image/webp" })[path.extname(file).slice(1)];
      return route.fulfill({ contentType, body: b.subarray(0, Math.floor(b.length / 2)) });
    }
    return route.fulfill({ status: how === "html" ? 200 : +how, contentType: "text/html", body: "<!doctype html><body>Offline</body>" });
  });
  // Keep the fault count across fresh visits. A missing entry script needs a
  // reload before we can even reach the first file of the game.
  for (let visit = 1; ; visit++) {
    try {
      const film = await play();
      if (!sweep && process.argv.includes("--require-cinematic")) {
        if (how !== "slow" && !seen.size) throw Error("No matching request to interrupt");
        if (!film) throw Error("Reached the airport without the Cinematic camera");
      }
      if (film || !sweep) break;
    } catch (e) {
      if (!sweep) throw e;
      note("stopped", e.message.slice(0, 130));
    }
    if (visit >= 9) throw Error("No Cinematic airport after nine visits");
    note("new visit", visit + 1);
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  }
} finally {
  if (sweep) note(seen.size, "paths,", [...seen.values()].filter((n) => n > 1).length, "requested again including restarts");
  note("last screen", await page.evaluate(() => document.body.innerText.slice(0, 140)).catch(() => "closed"));
  await close();
}

async function play() {
  const response = await page.goto(`http://localhost:${process.env.GAME_PORT ?? 5311}/?style=cinematic`, { waitUntil: "commit" });
  if (!response.ok()) throw Error("Document " + response.status());
  await page.locator("input").first().fill("Tomas", sweep ? { timeout: 15000 } : {});
  await page.getByText(process.argv.includes("--man") ? /^(Man|Vyras)$/ : /^(Woman|Moteris)$/).first().click();
  await page.locator('[aria-describedby="ts-mode-town"]').click();
  note("Go");
  await page.locator("button.ts-go").click();
  for (let i = 0; ; i++) {
    await page.waitForFunction(() => document.querySelector(".startup-error") ||
      window.__ew?.game?.initialDrawn && !window.__ew.game.lookWaits && !window.__ew.game.transitioning && document.querySelector(".flight"));
    if (!await page.locator(".startup-error").count()) break;
    if (i >= (sweep ? 4 : 1)) throw Error("Still at startup alert");
    note("try again");
    await page.locator(".startup-error button").first().click();
  }
  if (!await page.evaluate(() => !!window.__ew.game.flight)) throw Error("flight button left over after retry, but no flight to skip");
  note("flight");
  await page.locator(".flight").click();
  await page.waitForFunction(() => window.__ew?.game?.zoneId === "airport" && !window.__ew.game.lookWaits && !document.querySelector(".flight"));
  // The new camera may start drawing a frame after the zone changes.
  await page.waitForFunction(() => !window.__ew.game.cinematic || window.__ew.game.cinematic.eye(), null, { timeout: 10000 }).catch(() => {});
  const film = await page.evaluate(() => !!window.__ew.game.cinematic?.eye());
  note("airport", film ? "cinematic" : "blocks");
  return film;
}
