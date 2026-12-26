// Pictures of the small games as src/game/real/sample/games.ts draws them:
//   REAL_PORT=5211 node tools/real/games.mjs OUT_DIR barista '{"name":"a","do":[["work"],["wait",3],["pick","drink","latte"]],"t":1}' …
// before a {...}: --phone, --woman. Each picture goes on from the one before it.
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [out, id, ...rest] = process.argv.slice(2), has = (f) => rest.includes("--" + f), shots = rest.filter((a) => a.startsWith("{") || a.startsWith("[")).flatMap((a) => JSON.parse(a)); fs.mkdirSync(out, { recursive: true });
const phone = has("phone"), { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-games.html?game=${id}${phone ? "&tier=phone" : ""}${has("woman") ? "&who=woman" : ""}`, { width: 1280, height: 720 });
console.log("open in", await page.evaluate(() => S.ms), "ms"); for (const [i, s] of shots.entries()) { const r = await page.evaluate((x) => S.shot(x), { w: phone ? 428 : 1280, h: phone ? 926 : 720, ...s }); save(`${out}/${s.name ?? i}.jpg`, r.url); console.log(s.name ?? i, Math.round(r.tris / 1000) + "k triangles", r.calls, "calls", r.ms, "ms", s.ask ? JSON.stringify(await page.evaluate(s.ask)) : ""); }
await close();
