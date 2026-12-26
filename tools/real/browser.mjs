// A browser of one's own for a few pictures of a page, closed again afterwards. At most two run at a time (each takes
// some 600 MB and the machine has two cores): the next one waits its turn.
//   import { open } from "./browser.mjs"; const { page, close } = await open("http://localhost:5202/real-sample.html");
import fs from "node:fs";
import { chromium, webkit } from "playwright-core";
// (the machine's own Chrome where Playwright's is another version; WEBKIT=…/pw_run.sh: Safari's engine instead)
const CHROME = process.env.CHROME ?? fs.globSync?.("/opt/pw-browsers/chromium-*/chrome-linux64/chrome")[0];
const SLOTS = +(process.env.BROWSERS ?? 2), alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
async function slot() {
  for (let said = false; ; ) {
    for (let i = 0; i < SLOTS; i++) { const f = `/tmp/browser-slot-${i}`; try { fs.writeFileSync(f, String(process.pid), { flag: "wx" }); return f; } catch { try { const p = +fs.readFileSync(f, "utf8"); if (p && !alive(p)) fs.unlinkSync(f); } catch { /* (gone already) */ } } }
    if (!said) { console.log("waiting for a free browser"); said = true; } await new Promise((ok) => setTimeout(ok, 700));
  }
}
/** `ready`: what has to be true in the page before it is handed over (a string of code). */
export async function open(url, { width = 1280, height = 720, dpr = 1, mobile = false, ready = "window.S || window.READY", wait = 240000 } = {}) {
  const f = await slot(), free = () => { try { fs.unlinkSync(f); } catch { /* (gone already) */ } }; process.on("exit", free); for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(1));
  const b = process.env.WEBKIT ? await webkit.launch({ executablePath: process.env.WEBKIT }) : await chromium.launch({ headless: !process.env.WINDOW /* (WINDOW=1: a real window, whose pictures come as a visitor sees them) */, ...(CHROME ? { executablePath: CHROME } : {}), args: ["--enable-unsafe-swiftshader", "--disable-gpu-watchdog", "--ignore-gpu-blocklist", "--hide-scrollbars", ...(process.env.CHROME_ARGS?.split(" ") ?? [])] }), c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile }), page = await c.newPage(); page.setDefaultTimeout(wait);
  page.on("console", (m) => { const t = m.text(); if (/error|warn|THREE/i.test(t) && !/DevTools|GPU stall|Automatic fallback/.test(t)) console.log("LOG", t.slice(0, 1500)); }); let broke = null; const stop = new Promise((ok) => { broke = ok; }); page.on("pageerror", (e) => { console.log("ERR", String(e).slice(0, 800)); setTimeout(() => broke(String(e)), 3000); });
  await page.goto(url, { waitUntil: "commit" }); if (ready) { const r = await Promise.race([page.waitForFunction(ready, null, { timeout: wait }).then(() => null), stop.then((e) => e)]); if (r && !(await page.evaluate(`!!(${ready})`).catch(() => false))) { await b.close(); free(); throw new Error("the page broke while it opened: " + r); } }
  return { page, async close() { await b.close(); free(); } };
}
/** Saves a data: URL. */
export const save = (file, url) => fs.writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
