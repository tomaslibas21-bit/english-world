// Starts under bad conditions, one browser each, and what a learner is left with: the look, the usual look, or nothing?
//   GAME_PORT=5413 node tools/real/hard_starts.mjs OUT_DIR [slow,drop,cold404,hang,lost,flight,lostlong,room] [--pc] [--wait=300]        (a built version)
//   small: maximum texture size 2048. The game must fall back and release held movement when typing.
//   slow: 1.5 Mbit/s and 300 ms · crawl: 0.5 Mbit/s · drop: every fourth file of the look is lost the first time · cold404: the clouds' picture and one light map answer 404 · hang: they never answer · lost: the graphics context goes twice while the town
//   is being made, two seconds each · flight: it goes in the flight · lostlong: it goes in the town for twenty seconds (after fifteen a note with a button must stand there) · room: the bank's light never answers
import fs from "node:fs"; import { open } from "./browser.mjs";
const [out, ...rest] = process.argv.slice(2), flags = rest.filter((a) => a.startsWith("--")), names = (rest.find((a) => !a.startsWith("--")) ?? "slow,drop,cold404,hang,lost,flight,lostlong,room").split(","), pc = flags.includes("--pc"), WAIT = +(flags.find((a) => a.startsWith("--wait="))?.slice(7) ?? 300) * 1000; fs.mkdirSync(out, { recursive: true });
for (const name of names) {
  const { page: p, close } = await open("about:blank", { ...(pc ? { width: 1280, height: 720 } : { width: 428, height: 926 }), mobile: !pc, ready: null }), t0 = Date.now(), s = () => +((Date.now() - t0) / 1000).toFixed(1), said = [], bad = /real\/(clouds|light-centre)[\w-]*\.webp|real\/rooms\/bank[\w-]*\.webp/;
  p.on("pageerror", (e) => said.push("ERROR " + String(e).slice(0, 160))); p.on("console", (m) => { const t = m.text(); if (/cinematic|too long|timed out|room|behind the title/i.test(t) && m.type() !== "log") said.push(t.slice(0, 160)); });
  if (name === "small") await p.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype, get = gl.getParameter;
    gl.getParameter = function (n) { return n === this.MAX_TEXTURE_SIZE ? 2048 : get.call(this, n); };
  });
  if (name === "slow" || name === "crawl") { const c = await p.context().newCDPSession(p); await c.send("Network.enable"); await c.send("Network.emulateNetworkConditions", { offline: false, latency: 300, downloadThroughput: (name === "slow" ? 1.5e6 : 0.5e6) / 8, uploadThroughput: 5e5 / 8 }); }
  if (name === "drop") { let n = 0; const seen = new Set(); await p.route(/\/real\//, (r) => { const u = r.request().url(); if (!seen.has(u)) { seen.add(u); if (++n % 4 === 0) return r.abort("connectionreset"); } return r.continue(); }); }
  let off = false; if (name === "cold404" || name === "hang" || name === "room") await p.route(name === "room" ? /real\/rooms\/bank[\w-]*\.webp/ : bad, (r) => (off ? r.continue() : name === "cold404" ? r.fulfill({ status: 404, body: "" }) : undefined));
  const g = (f, x) => p.evaluate(f, x).catch(() => undefined), state = () => g(() => { const q = window.__ew?.game, d = document; return { look: !!q?.cinematic, wait: !!q?.lookWaits, flight: q?.flight ? +q.flight.t.toFixed(1) : null, zone: q?.zone?.id ?? null, note: d.querySelector(".startup-error")?.innerText?.replace(/\s+/g, " ") ?? null, veil: !!d.querySelector(".real-veil:not(.gone)") }; });
  const until = async (f, ms) => { const e = Date.now() + ms; while (Date.now() < e) { const q = await state(); if (q && f(q)) return true; await p.waitForTimeout(250); } return false; }, lose = (ms) => g((ms) => { const e = window.__ew.game.renderer.getContext().getExtension("WEBGL_lose_context"); e.loseContext(); setTimeout(() => e.restoreContext(), ms); }, ms), note = [];
  await p.goto(`http://localhost:${process.env.GAME_PORT ?? 5413}/?style=cinematic`, { waitUntil: "commit", timeout: 120000 }); await p.locator("input").first().waitFor({ timeout: 200000 }).catch(() => said.push("no title page")); note.push(`title ${s()} s`);
  await p.locator("input").first().fill("Robin").catch(() => {}); await p.getByText("Man", { exact: true }).first().click({ timeout: 5000 }).catch(() => {}); if (!pc) await p.getByText(/^3D (town|miestas)$/).first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(2500); await p.locator("button.ts-go").click({ timeout: 30000 }).catch(() => said.push("no start button")); if (!pc) await p.getByText("Open the 3D town").first().click({ timeout: 6000 }).catch(() => {}); note.push(`Go ${s()} s`);
  await until((q) => q.zone, 120000); note.push(`game ${s()} s`);
  if (name === "lost") { await p.waitForTimeout(1500); await lose(2000); note.push(`lost ${s()} s`); await p.waitForTimeout(3500); await lose(2000); note.push(`lost ${s()} s`); }
  const there = await until((q) => !q.wait, WAIT); note.push(`${there ? "the cover lifts" : "THE COVER STAYS"} ${s()} s`);
  if (name === "flight") { await p.waitForTimeout(4000); await lose(2000); note.push(`lost ${s()} s`); await p.waitForTimeout(1500); note.push(`${await until((q) => !q.wait, 120000) ? "back" : "NOT BACK"} ${s()} s`); }
  for (let i = 0; i < 40; i++) { await g(() => window.__ew.game.endFlight?.()); await p.waitForTimeout(700); if (await g(() => !window.__ew.game.flight && window.__ew.game.rig.mode === "follow" && !window.__ew.store.getState().hud.fade)) break; } note.push(`down ${s()} s`);
  if (name === "small") {
    const ok = await g(() => {
      const q = window.__ew.game, input = document.createElement("input");
      document.body.append(input); q.keys.add("w"); input.focus();
      const clear = document.activeElement === input && !q.keys.has("w");
      input.remove(); q.keys.delete("w");
      return clear && !q.lookWaits && !q.cinematic;
    });
    note.push(ok ? "typing stops movement after fallback" : "CHECK KEYS AFTER FALLBACK");
  }
  if (name === "lostlong") { await lose(20000); note.push(`lost ${s()} s`); note.push(`${await until((q) => q.note, 19000) ? "note stands" : "NO NOTE"} ${s()} s`); note.push(`${await until((q) => !q.note && !q.wait && q.look, 90000) ? "back" : "NOT BACK"} ${s()} s`); }
  if (name === "room") { await g(() => window.__ew.game.enterZone("bank", undefined, false, "in")); await p.waitForTimeout(9000); await p.screenshot({ path: `${out}/${name}-9s.jpg`, type: "jpeg", quality: 82 }).catch(() => {}); off = true; }
  await p.waitForTimeout(4000); const end = await state(); await p.screenshot({ path: `${out}/${name}.jpg`, type: "jpeg", quality: 82, timeout: 60000 }).catch(() => said.push("no picture"));
  console.log(`${name.padEnd(9)} ${note.join(" · ")}\n          ${JSON.stringify(end)}${said.length ? "\n          " + [...new Set(said)].slice(0, 8).join("\n          ") : ""}`); await Promise.race([close(), new Promise((ok) => setTimeout(ok, 8000))]);
}
process.exit(0);
