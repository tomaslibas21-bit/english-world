// Pictures of the people in the cars (src/game/real/sample/riders.ts, its head says what each picture can ask for):
//   REAL_PORT=5231 node tools/real/riders.mjs OUT_DIR '{"name":"a","who":"woman","view":"kerb"}' '{"name":"b","row":8,"every":0.1}' ...   (or files with lists of them)
// `own`: the owners of a convertible (park, east, west), `go`: "out" or "back", `me`: where the learner stands; `hop`: getting in, so many pictures;
// `who`: puts somebody at the wheel (stays until the next one); `row`: so many pictures over time; `run`: code for the page; TIER=phone: the phone's.
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [dir, ...jobs] = process.argv.slice(2), L = jobs.flatMap((j) => (j.endsWith(".json") ? JSON.parse(fs.readFileSync(j, "utf8")) : [JSON.parse(j)])), t0 = Date.now(); fs.mkdirSync(dir, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-riders.html?${process.env.TIER === "phone" ? "tier=phone" : ""}`, { ready: "window.S" }); console.log("open", ((Date.now() - t0) / 1000).toFixed(1), "s");
try { for (const [i, { name = "p" + i, who, row, put, run, hop, own, go, traffic, taxi, take, ...s }] of L.entries()) {
  if (run) { console.log(JSON.stringify(await page.evaluate(run))); if (!who && !s.view && !s.cam) continue; }
  const r = await page.evaluate(async ({ who, put, row, hop, own, go, traffic, taxi, take, s }) => { if (take) return window.S.take({ ...s, who, id: take, n: row }); if (taxi) await window.S.taxi(taxi); if (traffic) console.log("error", JSON.stringify(await window.S.traffic(traffic, s.seed))); if (own) await window.S.own(own, s.me); if (go) return window.S.go({ ...s, n: row ?? 10, do: go }); if (!take && (who || put)) await window.S.put({ who, ...put }); return hop ? window.S.hop({ ...s, n: hop }) : row ? window.S.row({ ...s, n: row }) : window.S.shot(s); }, { who, put, row, hop, own, go, traffic, taxi, take, s }); save(`${dir}/${name}.jpg`, r.url); console.log(name, r.tris, "triangles", r.calls, "calls", r.ms, "ms"); } } finally { await close(); } process.exit(0);
