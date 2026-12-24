// A short film of a small game from its test page (sample/games.ts), picture by picture, however slow the computer is:
//   REAL_PORT=5211 node tools/real/gamesfilm.mjs OUT.mp4 barista 20 '[[0,"says","mia"],[2.5,"work"],[4,"pick","drink","latte"]]' [--phone] [--woman] [--size=960x540]
// The list: at which second what is done (the driver of that game, sample/games-….ts, says what there is). 30 pictures a second; needs ffmpeg.
import { spawn } from "node:child_process"; import { open } from "./browser.mjs";
const [out, id, sec, list, ...F] = process.argv.slice(2), phone = F.includes("--phone"), [w, h] = (F.find((f) => f.startsWith("--size="))?.slice(7) ?? (phone ? "428x926" : "960x540")).split("x").map(Number), todo = JSON.parse(list).sort((a, b) => a[0] - b[0]);
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-games.html?game=${id}${phone ? "&tier=phone" : ""}${F.includes("--woman") ? "&who=woman" : ""}`, { width: w, height: h });
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] }), n = Math.round(+sec * 30);
for (let i = 0; i < n; i++) { while (todo.length && todo[0][0] <= i / 30) { const [, ...a] = todo.shift(); await page.evaluate((x) => S.act(...x), a); } const r = await page.evaluate((x) => S.shot(x), { w, h }); if (!ff.stdin.write(Buffer.from(r.url.split(",")[1], "base64"))) await new Promise((ok) => ff.stdin.once("drain", ok)); if (i % 60 === 0) console.log(i, "of", n, r.ms, "ms"); }
ff.stdin.end(); await new Promise((ok) => ff.on("close", ok)); await close(); console.log("done", out);
