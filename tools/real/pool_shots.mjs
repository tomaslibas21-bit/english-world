// The ball game in the hotel's pool as the game's camera sees it (sample/dev.ts ?pool=1): REAL_PORT=5211 node tools/real/pool_shots.mjs OUT_DIR ['{"name":[[x,y,z],[x,y,z],angle,seconds,{aim,drop,laugh,oh}]}'] [--phone]
import fs from "node:fs"; import { open, save } from "./browser.mjs";
const [out, list] = process.argv.slice(2).filter((a) => !a.startsWith("--")), phone = process.argv.includes("--phone"); fs.mkdirSync(out, { recursive: true });
const eye = phone ? [-103.2, 5.4, -23.95] : [-103.2, 4.9, -24.8], at = phone ? [-106, 0.4, -29.85] : [-106, 0.6, -29.85], L = list ? JSON.parse(list) : { a: [eye, at, 50, 3], b: [eye, at, 50, 1.4, { aim: true }], c: [eye, at, 50, 1.1], d: [eye, at, 50, 0.7, { drop: true, laugh: 1, oh: 1 }], low: [[-101.6, 1.3, -26.6], [-106, 0.4, -30.2], 46, 2] };
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-sample.html?who=man&folk=0&pool=1${phone ? "&tier=phone" : ""}`, { width: 1280, height: 720, wait: 400000, ready: "window.S && window.S.pool" }); await page.waitForTimeout(26000);
for (const [n, [p, a, f, sec, o]] of Object.entries(L)) { const r = await page.evaluate(([p, a, f, sec, o, w, h]) => S.pool(sec, p, a, f, w, h, o ?? {}), [p, a, f, sec, o, phone ? 430 : 1280, phone ? 932 : 720]); save(`${out}/${n}.jpg`, r.url); console.log(n, r.tris, "triangles", r.calls, "calls"); }
await close();
