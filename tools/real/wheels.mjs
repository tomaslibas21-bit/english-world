// Pictures of who goes by on wheels (src/game/real/life/wheels.ts) on an empty street: REAL_PORT=5213 node tools/real/wheels.mjs OUT_DIR [--phone] '{"name":"trike","of":0,"from":60,"dist":2.4,"n":4}' …
// What a picture may ask for: the head of src/game/real/sample/wheels.ts.
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [out, ...jobs] = process.argv.slice(2).filter((a) => !a.startsWith("--")); fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-wheels.html${process.argv.includes("--phone") ? "?tier=phone" : ""}`, { width: 960, height: 720 }); console.log("triangles (near, far, rider near, far)", JSON.stringify(await page.evaluate(() => S.tris)));
for (const j of jobs) { const s = JSON.parse(j), r = await page.evaluate((s) => S.row(s), s); save(`${out}/${s.name}.jpg`, r.url); console.log(s.name, JSON.stringify({ ...r, url: undefined })); }
await close();
