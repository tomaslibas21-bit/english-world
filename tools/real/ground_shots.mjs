// The town's ground (kerbs, gutters, drains, repairs, crossings, forecourts) at eye height: node tools/real/ground_shots.mjs OUT_DIR [name,name] [--phone] [--size=1280x720] [--sea=1|far] [--list='{"name":[[x,y,z],[x,y,z],angle]}']
//   REAL_PORT=5211 …
import fs from "node:fs"; import { open, save } from "./browser.mjs";
const [out, names] = process.argv.slice(2).filter((a) => !a.startsWith("--")), opt = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3), phone = process.argv.includes("--phone"), only = names?.split(","), [w, h] = (opt("size") ?? "1280x720").split("x").map(Number);
export const VIEWS = {
  "avenue": [[92, 1.7, -4.2], [80, 0.2, -4.6], 58], "corner": [[78, 1.75, -1.2], [68, 0.1, -5], 60], "pumps": [[104, 1.75, 0.6], [112, 0.4, 8], 60], "bricks": [[-10, 1.75, -6], [-40, 0.8, -10], 56], "cafe-kerb": [[-45, 1.7, -1.8], [-54, 0.1, -3.4], 58], "square-floor": [[20, 1.75, -20], [30, 0.1, -26], 58],
  "market-crossing": [[-60, 1.75, -51.5], [-70, 0.0, -56], 60], "sea-end": [[0, 1.75, -44], [0, 0.6, -66], 58], "promenade": [[24, 1.75, -62.6], [44, 0.5, -65], 60], "homes": [[-36, 1.75, 41], [-52, 0.1, 43.5], 58], "station-bays": [[24, 1.75, 40], [36, 0.1, 43], 58], "hidalgo": [[8, 1.75, 34.5], [-4, 0.0, 38], 60],
  "tree-pit": [[-65, 1.7, -14.8], [-60, 0.0, -15.5], 60], "alley": [[-66.8, 1.7, 14], [-66, 0.3, 2], 60], "hotel-kerb": [[-74.2, 1.7, -16], [-84, 0.1, -14.4], 58], "clinic-car-park": [[92, 1.75, 26], [84, 0.1, 18], 60],
};
if (process.argv[1]?.endsWith("ground_shots.mjs")) {
  fs.mkdirSync(out, { recursive: true }); const L = opt("list") ? JSON.parse(opt("list")) : VIEWS, { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-sample.html?who=none&folk=0${opt("light") ? "&light=" + opt("light") : ""}${opt("sea") ? "&sea=" + opt("sea") : ""}${phone ? "&tier=phone" : ""}`, { width: w, height: h, wait: 400000 }); await page.waitForTimeout(1500);
  for (const [n, [p, a, f]] of Object.entries(L)) if (!only || only.includes(n)) { const r = await page.evaluate(async ([p, a, f, w, h, phone]) => { for (let i = 0; i < 3; i++) { S.shot(p, a, f, 160, 90, { run: 0.3 }); await new Promise((ok) => setTimeout(ok, 120)); } return S.shot(p, a, f, w, h, { film: !phone, run: 0.4 }); }, [p, a, f, w, h, phone]); save(`${out}/${n}.jpg`, r.url); console.log(n, r.tris, "triangles", r.calls, "calls"); }
  await close();
}
