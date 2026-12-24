// Films a small game picture by picture out of its page (sample/games.ts), 30 pictures for each second of the game however slow the computer is:
//   REAL_PORT=5211 node tools/real/gamefilm.mjs OUT.mp4 barista '{"secs":4,"first":[["work"],["wait",3]],"at":[[0.5,"pick","drink","latte"],[1.6,"pick","milk","oat"]]}' [--woman] [--size=1920x1080] [--as=2]
// first: what is done before the film (as in games.mjs), at: [second, action ...] while it runs; cam, look, fov: a camera of one's own. --as: a small picture framed as one so many times its size (the game's
// panels are so many pixels high; 960x540 with --as=2 is what 1920x1080 shows, in a quarter of the time). Needs ffmpeg.
import { spawn } from "node:child_process";
import { open } from "./browser.mjs";
const [out, id, ...rest] = process.argv.slice(2), a = JSON.parse(rest.find((x) => x.startsWith("{")) ?? "{}"), [w, h] = (rest.find((x) => x.startsWith("--size="))?.slice(7) ?? "1920x1080").split("x").map(Number), secs = a.secs ?? 4;
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-games.html?game=${id}${rest.includes("--woman") ? "&who=woman" : ""}${rest.filter((x) => x.startsWith("--as=")).map((x) => "&" + x.slice(2)).join("")}`, { width: 1280, height: 720 });
const shot = (s) => page.evaluate((x) => S.shot(x).then((r) => r.url), { w, h, cam: a.cam, look: a.look, fov: a.fov, ...s }), t0 = Date.now(); await shot({ do: a.first ?? [], t: 0.3 });
const f = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p", out], { stdio: ["pipe", "inherit", "inherit"] });
for (let i = 0, n = Math.round(secs * 30), todo = [...(a.at ?? [])]; i < n; i++) { const now = []; while (todo.length && todo[0][0] <= i / 30) now.push(todo.shift().slice(1)); for (const x of now) await page.evaluate((x) => S.act(...x), x); const u = await shot({}); if (!f.stdin.write(Buffer.from(u.slice(u.indexOf(",") + 1), "base64"))) await new Promise((ok) => f.stdin.once("drain", ok)); }
f.stdin.end(); await new Promise((ok) => f.on("close", ok)); console.log(out, Math.round(secs * 30), "pictures in", Math.round((Date.now() - t0) / 1000), "s"); await close(); process.exit(0);
