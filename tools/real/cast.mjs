// Pictures of the people one talks to (src/game/real/sample/cast.ts, its head says what each picture can ask for):
//   REAL_PORT=5211 node tools/real/cast.mjs OUT_DIR '{"name":"face","put":"mia","from":15,"dist":1}' '{"name":"says","row":8,"every":0.12,"talk":true}' ...
// or files with a list of them (shots.json). TIER=phone: the phone's.
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [dir, ...jobs] = process.argv.slice(2), L = jobs.flatMap((j) => (j.endsWith(".json") ? JSON.parse(fs.readFileSync(j, "utf8")) : [JSON.parse(j)])), t0 = Date.now(); fs.mkdirSync(dir, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-cast.html?${process.env.TIER === "phone" ? "tier=phone" : ""}`, { ready: "window.S" }); console.log("open", ((Date.now() - t0) / 1000).toFixed(1), "s");
for (const [i, { name = "p" + i, put, row, ...s }] of L.entries()) { const r = await page.evaluate(async ({ put, row, s }) => { const t = performance.now(), who = put && (await window.S.put(put)), made = Math.round(performance.now() - t), p = row ? await window.S.row({ ...s, n: row }) : await window.S.shot(s); return { ...p, who, made }; }, { put, row, s }); save(`${dir}/${name}.jpg`, r.url); if (s.at_ && r.at) fs.writeFileSync(`${dir}/${name}.json`, JSON.stringify(r.at)); console.log(name, r.who ? JSON.stringify(r.who) + " made in " + r.made + " ms" : "", r.tris, "triangles", r.calls, "calls", r.ms, "ms"); }
await close(); process.exit(0);
