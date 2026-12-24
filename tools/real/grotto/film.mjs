// A slow walk down the old road through the grotto, as pictures for a film:
//   node tools/real/grotto/film.mjs OUT_DIR FROM_METRES SECONDS [query]     (24 pictures a second, 1280x720; W, H, FPS, PACE)
import fs from "node:fs"; import { open, save } from "../browser.mjs";
const [out, from = "0", secs = "10", query = "open=1"] = process.argv.slice(2), E = process.env, w = +(E.W ?? 1280), h = +(E.H ?? 720), fps = +(E.FPS ?? 24), every = +(E.EVERY ?? 1); fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(`http://localhost:${E.REAL_PORT ?? 5221}/real-grotto.html?w=64&h=64&cells=0,1,2,3,4&${query}`, { ready: "window.S" }); await page.evaluate(([f, v]) => S.walk({ from: f, speed: v }), [+from, +(E.PACE ?? 1.4)]);
for (let i = 0, n = Math.round(+secs * fps); i < n; i++) { const keep = i % every === 0, r = await page.evaluate(([dt, w, h, k]) => { const q = S.next(dt, k ? w : 32, k ? h : 18); return k ? q : { at: q.at, metres: q.metres }; }, [1 / fps, w, h, keep]); if (keep) { save(`${out}/${String(i).padStart(5, "0")}.jpg`, r.url); if (i % (fps * 2) === 0 || every > 1) console.log(i, r.metres.toFixed(1), "of", r.of.toFixed(1), "m", r.calls, "calls", Math.round(r.tris / 1000) + "k"); } }
await close();
