// Pictures of the town's animals (src/game/real/life/) on an empty street: REAL_PORT=5211 node tools/real/life.mjs OUT_DIR [--phone] '{"name":"dog","who":"dog","from":60,"n":6,"set":{"v":1.2}}' …
// What a picture may ask for: the head of src/game/real/sample/life.ts.
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [out, ...jobs] = process.argv.slice(2).filter((a) => !a.startsWith("--")); fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-life.html${process.argv.includes("--phone") ? "?tier=phone" : ""}`, { width: 960, height: 720 }); console.log("triangles", JSON.stringify(await page.evaluate(() => S.tris)));
for (const j of jobs) { const s = JSON.parse(j), r = await page.evaluate((s) => S.row(s), s); save(`${out}/${s.name}.jpg`, r.url); console.log(s.name, JSON.stringify({ ...r, url: undefined })); }
await close();
