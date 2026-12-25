// What a player downloads until each stage of the start: node tools/real/loads.mjs [--pc] [--off] [--skip] [--top=40] [--list]   (GAME_PORT=5413, a built version; DIR=its folder)
//   starts in the 3D town, waits for the flight and the airport (--skip: land as soon as possible). Sizes as a server sends them: code, words and lists packed (gzip), everything else as it lies there.
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { open } from "./browser.mjs";
const has = (f) => process.argv.includes("--" + f), top = +(process.argv.find((a) => a.startsWith("--top="))?.slice(6) ?? 40), DIR = process.env.DIR ?? "dist", pc = has("pc"), off = has("off");
const { page: p, close } = await open("about:blank", { width: pc ? 1440 : 430, height: pc ? 810 : 932, dpr: pc ? 1 : 3, mobile: !pc, ready: null }), got = new Map(); let stage = "1 title page"; const t0 = Date.now(), at = {};
const size = (u, len) => { const f = path.join(DIR, new URL(u).pathname === "/" ? "index.html" : decodeURIComponent(new URL(u).pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return len; const b = fs.readFileSync(f); return /\.(js|css|json|html|svg|txt|vtt)$/.test(f) ? zlib.gzipSync(b, { level: 7 }).length : b.length; };
p.on("response", async (r) => { const u = r.url(); if (!/^http/.test(u) || got.has(u)) return; got.set(u, { stage, t: Date.now() - t0, status: r.status() }); });
await p.goto(`http://localhost:${process.env.GAME_PORT ?? 5413}/?${off ? "" : "style=cinematic"}`, { waitUntil: "commit" });
await p.waitForTimeout(6000);
await p.locator("input").first().fill("Tomas");
await p.getByText(/^(Woman|Moteris)$/).first().click();
// Fresh phones start in Light mode. Without this there is no town to measure.
await p.locator('[aria-describedby="ts-mode-town"]').click();
await p.waitForTimeout(3000);
at.go = Date.now() - t0; stage = "2 until the flight begins"; await p.locator("button.ts-go").click();
const timeout = +(process.env.WAIT ?? 240000);
try {
  await p.waitForFunction((off) => document.querySelector(".flight") && (off || document.querySelector(".real-veil")) && !document.documentElement.classList.contains("real-wait"), off, { timeout });
  at.flight = Date.now() - t0; stage = "3 during the flight";
  if (has("skip")) await p.locator(".flight").click();
  await p.waitForFunction(() => window.__ew?.game?.zoneId === "airport" && !document.querySelector(".flight") && !document.documentElement.classList.contains("real-wait"), null, { timeout });
  at.inside = Date.now() - t0; stage = "4 first 25 s in the airport"; await p.waitForTimeout(25000);
} catch (e) {
  console.error(stage, await p.evaluate(() => document.body.innerText.slice(0, 300)));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  await close(); throw e;
}
const kind = (u) => { const f = new URL(u).pathname; return /\/real\//.test(f) ? "new look: " + (/\.(webp|jpg|png)$/.test(f) ? "pictures" : /\.(mp3|ogg|m4a|opus|wav)$/.test(f) ? "sounds" : /\.js$/.test(f) ? "code" : "shapes") : /\.js$/.test(f) ? "code" : /\.css$/.test(f) ? "styles" : /\.(mp3|ogg|m4a|opus|wav)$/.test(f) ? "sounds" : /\.(webp|jpg|png|avif|svg)$/.test(f) ? "pictures" : /\.(glb|gltf|bin|ktx2)$/.test(f) ? "shapes" : "other"; };
const rows = [...got].map(([u, g]) => ({ u, ...g, n: size(u, 0), kind: kind(u) })), S = {}, kb = (n) => (n / 1024).toFixed(0).padStart(6) + " KB"; for (const r of rows) { const s = (S[r.stage] ??= { all: 0, files: 0 }); s.all += r.n; s.files++; s[r.kind] = (s[r.kind] ?? 0) + r.n; }
console.log(`${pc ? "computer" : "phone"}, ${off ? "the old look" : "the new look"}; pressed Go after ${at.go} ms, flight after ${at.flight - at.go} ms more, airport after ${at.inside - at.go} ms`); let sum = 0; for (const k of Object.keys(S).sort()) { sum += S[k].all; console.log(`${k}: ${kb(S[k].all)} in ${S[k].files} files (so far ${kb(sum)}): ` + Object.entries(S[k]).filter(([a]) => a !== "all" && a !== "files").sort((a, b) => b[1] - a[1]).map(([a, n]) => `${a} ${kb(n).trim()}`).join(", ")); }
for (const r of rows.sort((a, b) => b.n - a.n).slice(0, has("list") ? 999 : top)) console.log(kb(r.n), r.stage.slice(0, 1), (r.t / 1000).toFixed(1).padStart(5), new URL(r.u).pathname, r.status === 200 || r.status === 206 ? "" : r.status);
await close(); process.exit(0);
