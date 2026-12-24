// Pictures of people from the studio (src/game/real/sample/studio.ts, its head says what each picture can ask for):
//   REAL_PORT=5211 node tools/real/studio.mjs OUT_DIR '{"name":"back","put":"woman","v":1.55,"view":"game"}' '{"name":"steps","row":8,"every":0.12,"from":90}' ...
// or a file with a list of them (shots.json). `row`: so many pictures side by side; `keys`: steered like the game; TIER=phone: the phone's.
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [dir, ...jobs] = process.argv.slice(2), L = jobs.flatMap((j) => (j.endsWith(".json") ? JSON.parse(fs.readFileSync(j, "utf8")) : [JSON.parse(j)])), t0 = Date.now(); fs.mkdirSync(dir, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-studio.html?${process.env.TIER === "phone" ? "tier=phone" : ""}${process.env.PLACE ? "&place=" + process.env.PLACE : ""}`, { ready: "window.S" }); console.log("open", ((Date.now() - t0) / 1000).toFixed(1), "s");
for (const [i, { name = "p" + i, put, row, keys, check, rates, from: go, ...s0 }] of L.entries()) { const s = go === undefined ? s0 : { ...s0, from: go };
  if (check) { const T = await page.evaluate(async ({ put, check, rates, s, go, keys }) => { if (put) await window.S.put(put); return window.S.check(check === true ? undefined : check, rates, !!s.steps, go, keys, !!s.game); }, { put, check, rates, s: s0, go, keys }); for (const t of T) console.log(`${t.move.padEnd(18)} ${String(t.fps).padStart(3)}/s  in the ground ${t.sink}${t.sink > 0.5 ? ` (${t.when.sink})` : ""}  floating ${t.float}${t.float > 1 ? ` (${t.when.float})` : ""}  sliding ${t.slide}${t.slide > 0.8 ? ` (${t.when.slide})` : ""}  hands ${t.hands.join(" ")} (${t.at})  bob ${t.bob}`); continue; }
  const r = await page.evaluate(async ({ put, row, keys, s }) => { if (put) await window.S.put(put); return keys ? window.S.walk(keys, s) : row ? window.S.row({ ...s, n: row }) : window.S.shot(s); }, { put, row, keys, s }); save(`${dir}/${name}.jpg`, r.url); console.log(name, r.tris, "triangles", r.calls, "calls", r.ms, "ms"); }
await close(); process.exit(0);
