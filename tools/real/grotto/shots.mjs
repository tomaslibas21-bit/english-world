// Pictures of the grotto's page: node tools/real/grotto/shots.mjs OUT_DIR shots.json [query]
//   shots.json: [{ name, pos, at, fov, w, h, o }]   (REAL_PORT: the page's server, 5221)
import fs from "node:fs"; import { open, save } from "../browser.mjs";
const [out, list, query = ""] = process.argv.slice(2), shots = JSON.parse(list.trim().startsWith("[") ? list : fs.readFileSync(list, "utf8")); fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5221}/real-grotto.html?w=64&h=64&${query}`, { ready: "window.S" }); console.log("open in", Math.round(await page.evaluate(() => S.ms)), "ms");
for (const s of shots) { const t = Date.now(), r = await page.evaluate((s) => S.shot(s.pos, s.at, s.fov ?? 55, s.w ?? 640, s.h ?? 360, s.o ?? {}), s); save(`${out}/${s.name}.jpg`, r.url); console.log(s.name, r.calls, "calls", Math.round(r.tris / 1000) + "k", "in view", Math.round(r.seen / 1000) + "k", "mirror", Math.round(r.mirror / 1000) + "k", Date.now() - t, "ms"); }
await close();
