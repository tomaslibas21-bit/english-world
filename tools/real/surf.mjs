// Pictures of the surf lesson's sea (src/game/real/sample/surf.ts says what each can ask for):
//   REAL_PORT=5212 node tools/real/surf.mjs OUT_DIR '{"name":"face","cam":[5,1,2]}' '{"name":"time","n":6,"every":0.1}'      TIER=phone, QUERY="town=1"
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [dir, ...jobs] = process.argv.slice(2), L = jobs.flatMap((j) => (j.endsWith(".json") ? JSON.parse(fs.readFileSync(j, "utf8")) : [JSON.parse(j)])); fs.mkdirSync(dir, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5212}/real-surf.html?${process.env.TIER === "phone" ? "tier=phone&" : ""}${process.env.QUERY ?? ""}`, { ready: "window.S", wait: 600000 });
for (const [i, { name = "p" + i, js, ...s }] of L.entries()) { const r = await page.evaluate(async ({ js, s }) => { if (js) await (0, eval)(`(async () => { ${js} })()`); return s.n ? window.S.row(s) : window.S.shot(s); }, { js, s }); save(`${dir}/${name}.jpg`, r.url); console.log(name, r.tris, "triangles", r.ms, "ms"); }
await close(); process.exit(0);
