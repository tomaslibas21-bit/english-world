// Pictures of the west by itself (real-west.html):  REAL_PORT=5211 node tools/real/west.mjs OUT_DIR shots.json [query]
// shots: [{"name":"path","stand":[-117,-6.5,-1.57],"o":{"pitch":0.1}}, {"name":"rim","pos":[-124,2,-6],"at":[-140,2,-6],"fov":55,"o":{"hero":[…]}}], each "w", "h" if not 960x540.
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [dir, file, query = ""] = process.argv.slice(2), L = JSON.parse(file.trim().startsWith("[") ? file : fs.readFileSync(file, "utf8")), t0 = Date.now(); fs.mkdirSync(dir, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-west.html?${query}`, { ready: "window.S" }); console.log("open", ((Date.now() - t0) / 1000).toFixed(1), "s, made in", await page.evaluate(() => Math.round(window.S.ms)), "ms");
await page.evaluate(() => { window.STILL = true; try { window.S.shot([-129, 2.6, -6], [-136, 1, -6], 60, 64, 36); } catch { /* (a first small one: the water looks round only once there are shades) */ } }); for (const s of L) { const r = await page.evaluate((s) => (s.stand ? window.S.stand(s.stand, s.w ?? 960, s.h ?? 540, s.o) : window.S.shot(s.pos, s.at, s.fov ?? 55, s.w ?? 960, s.h ?? 540, s.o)), s); save(`${dir}/${s.name}.jpg`, r.url); console.log(s.name, r.tris, "triangles", r.calls, "calls"); }
await close(); process.exit(0);
