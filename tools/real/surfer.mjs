// Pictures of the surf lesson's people and boards (src/game/real/sample/surfer.ts says what each can ask for):
//   REAL_PORT=5212 node tools/real/surfer.mjs OUT_DIR '{"name":"ride","put":{"who":"man","pose":"stand"},"from":60,"dist":6}' '{"name":"up","row":8,"every":0.08,"play":[[0.05,{"pose":"stand"}]]}'
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [dir, ...jobs] = process.argv.slice(2), L = jobs.flatMap((j) => (j.endsWith(".json") ? JSON.parse(fs.readFileSync(j, "utf8")) : [JSON.parse(j)])); fs.mkdirSync(dir, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5212}/real-surfer.html${process.env.TIER === "phone" ? "?tier=phone" : ""}`, { ready: "window.S" });
for (const [i, { name = "p" + i, put, row, stroke, ...s }] of L.entries()) { const r = await page.evaluate(async ({ put, row, stroke, s }) => { if (put) { const m = await window.S.put(put); console.warn("made error " + JSON.stringify(m)); } window.S.glide.stroke = stroke ?? 0; return row ? window.S.row({ ...s, n: row }) : window.S.shot(s); }, { put, row, stroke, s }); save(`${dir}/${name}.jpg`, r.url); console.log(name, r.tris, "triangles", r.calls, "calls"); }
await close(); process.exit(0);
