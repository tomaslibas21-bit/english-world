// Pictures of the surf lesson at moments of one's own (the film of the same: surf-film.mjs):
//   REAL_PORT=5211 node tools/real/surf_at.mjs OUT_DIR '{"play":{"level":"beginner","to":{"phase":"catch","t":6}},"times":[0,0.5,1,2],"cam":[5.6,1.15,2.2],"look":[-0.8,0.75,0]}' [--phone] [--woman] [--town] [--size=1280x720]
// play: how far the lesson is played first (the head of src/game/real/sample/surf.ts); times: seconds after that; cam, look (from the rider), fov: a camera of one's own instead of the lesson's.
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [out, json = "{}"] = process.argv.slice(2).filter((a) => !a.startsWith("--")), has = (f) => process.argv.includes("--" + f), [w, h] = (process.argv.find((a) => a.startsWith("--size="))?.slice(7) ?? "1280x720").split("x").map(Number), J = JSON.parse(json); fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5213}/real-surf.html?${has("phone") ? "tier=phone&" : ""}${has("town") ? "town=1&" : ""}who=${has("woman") ? "woman" : "man"}`, { ready: "window.S", wait: 400000 });
if (J.play) console.log("in", await page.evaluate((p) => S.play(p), { level: "beginner", ...J.play, w, h })); let at = 0;
for (const t of (J.times ?? [0]).map(Number).sort((a, b) => a - b)) { const n = Math.max(0, Math.round((t - at) * 30)); at = t; const r = await page.evaluate(([n, s]) => { for (let i = 1; i < n; i++) S.shot({ w: 64, h: 36, t: 1 / 30 }); return S.shot({ ...s, t: n ? 1 / 30 : 0.001 }); }, [n, { w, h, cam: J.cam, look: J.look, fov: J.fov }]); const name = `t${String(t).replace(".", "_")}`; save(`${out}/${name}.jpg`, r.url); console.log(name, r.tris, "triangles", r.ms, "ms"); }
await close();
