// A film of the surf lesson from its own page, picture by picture (so it runs smoothly however slow the machine is):
//   REAL_PORT=5213 QUERY="town=1&who=woman" node tools/real/surf-film.mjs OUT.mp4 '{"play":{"level":"beginner","to":{"phase":"catch","t":6}},"seconds":20}'
// (w, h: 1280, 720; fps: 30; `js`: code that runs once before, S is the page's; needs ffmpeg, FFMPEG=path)
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { open, save } from "./browser.mjs";
const [out, job = "{}"] = process.argv.slice(2), J = { seconds: 20, fps: 30, w: 1280, h: 720, ...JSON.parse(job) }, dir = fs.mkdtempSync(path.join(os.tmpdir(), "surf-film-"));
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5213}/real-surf.html?${process.env.TIER === "phone" ? "tier=phone&" : ""}${process.env.QUERY ?? ""}`, { ready: "window.S", wait: 900000 });
await page.evaluate(async (J) => { if (J.play) await window.S.play({ ...J.play, w: J.w, h: J.h }); if (J.js) await (0, eval)(`(async () => { ${J.js} })()`); }, J); const t0 = Date.now(), N = Math.round(J.seconds * J.fps);
for (let i = 0; i < N; i++) { const r = await page.evaluate((J) => window.S.shot({ w: J.w, h: J.h, t: 1 / J.fps }), J); save(`${dir}/${String(i).padStart(5, "0")}.jpg`, r.url); if (i % 60 === 0) console.log(i, "of", N, ((Date.now() - t0) / 1000) | 0, "s"); }
await close(); execFileSync(process.env.FFMPEG ?? "ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(J.fps), "-i", `${dir}/%05d.jpg`, "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]); if (!process.env.KEEP) fs.rmSync(dir, { recursive: true }); else console.log(dir); process.exit(0);
