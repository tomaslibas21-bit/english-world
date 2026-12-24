// Pictures of the town from cameras of one's own: REAL_PORT=5211 node tools/real/town_at.mjs OUT_DIR '{"name":[[x,y,z],[x,y,z],angle], …}' [--phone] [--size=1280x720]
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [out, json] = process.argv.slice(2).filter((a) => !a.startsWith("--")), phone = process.argv.includes("--phone"), [w, h] = (process.argv.find((a) => a.startsWith("--size="))?.slice(7) ?? "1280x720").split("x").map(Number); fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-sample.html?who=none&folk=1${phone ? "&tier=phone&thrift=1" : ""}`, { width: 1280, height: 720, wait: 400000 }); await page.waitForTimeout(2500);
for (const [n, [p, a, f]] of Object.entries(JSON.parse(json))) { const r = await page.evaluate(async ([p, a, f, w, h, film]) => { await S.windows(p); S.shot(p, a, f, 160, 90, { run: 3 }); return S.shot(p, a, f, w, h, { film, run: 0.4 }); }, [p, a, f, w, h, !phone]); save(`${out}/${n}.jpg`, r.url); console.log(n, r.tris, "triangles", r.calls, "calls"); }
await close();
