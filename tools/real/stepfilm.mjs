// Films pieces of the game picture by picture with a clock of its own, so that a film runs smoothly however busy the computer is (the
// recorders in film.mjs and film-start.mjs take what the screen manages). Needs the development server, a graphics card and ffmpeg:
//   GAME_PORT=5403 node tools/real/stepfilm.mjs OUT_DIR shots.json [--woman] [--size=1920x1080] [--fps=60] [--only=name,name]
// shots.json: a list of { name, secs, setup?, keys?, cam?, track?, turn?, ui?, rest? }
//   setup: steps before it, in real time: ["at",[x,z,yaw,pitch?]] ["in","sunny-cup"] ["out"] ["talk",["mia","x"]] ["go","mia"] ["press","e"] ["down","w"] ["up","w"] ["wait",2] ["js","code"] ["click","text"]
//   keys: the same steps at a moment of the film, [seconds, "down", "w"]; cam: places of a camera of our own in town, [x,y,z, lookx,looky,lookz, fov?] each, gone through softly
//   track: the same, but seen from the learner: metres to their right, up, ahead of them (they look ahead), first where it stands, then where it looks; it goes along with them
//   --phone: as a phone draws it (much less memory: the only way on a small machine)
//   --sound: beside each film NAME.json, what one hears there (then: node tools/real/sound.mjs NAME.wav --log=NAME.json, and ffmpeg puts the two together)
//   turn: how far the look goes round during the shot (rad); ui: with the words over the picture (slower: 30 pictures a second); rest: clock runs this long (s) before the first picture
import fs from "node:fs"; import { spawn } from "node:child_process"; import { open } from "./browser.mjs";
const [out, list, ...flags] = process.argv.slice(2), opt = (n, d) => flags.find((f) => f.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, [w, h] = opt("size", "1920x1080").split("x").map(Number), FPS = +opt("fps", 60), only = opt("only", "")?.split(",").filter(Boolean); fs.mkdirSync(out, { recursive: true });
const PHONE = flags.includes("--phone"), { page: p, close } = await open("about:blank", { width: w, height: h, ready: null, mobile: PHONE });
await p.addInitScript(() => {
  const real = performance.now.bind(performance), date = Date.now.bind(Date), raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window); let on = false, t = 0, shift = 0, q = [], id = 1e6; const now = () => (on ? t : real() + shift);
  performance.now = now; Date.now = () => Math.round(date() - real() + now()); window.requestAnimationFrame = (f) => (on ? (q.push([++id, f]), id) : raf(() => f(now()))); window.cancelAnimationFrame = (i) => (i >= 1e6 ? void (q = q.filter((x) => x[0] !== i)) : caf(i));
  window.__clock = { hold() { t = now(); on = true; }, go() { shift = t - real(); on = false; const l = q; q = []; for (const [, f] of l) raf(() => f(now())); }, tick(ms) { t += ms; const l = q; q = []; for (const [, f] of l) try { f(t); } catch (e) { console.error("tick", e); } } };
});
p.on("pageerror", (e) => console.log("ERROR", String(e).slice(0, 200))); await p.goto(`http://localhost:${process.env.GAME_PORT ?? 5403}/?style=cinematic`, { waitUntil: "commit" }); await p.waitForTimeout(2500);
await p.locator("input").first().fill("Tomas"); await p.getByText(flags.includes("--woman") ? "Woman" : "Man", { exact: true }).first().click(); if (PHONE) await p.getByText("3D town", { exact: true }).first().click({ timeout: 4000 }).catch(() => {}); await p.locator("button.ts-go").click();
await p.waitForFunction(() => document.querySelector(".real-veil") && !document.documentElement.classList.contains("real-wait"), null, { timeout: 190000 }); await p.waitForTimeout(600);
const g = (f, x) => p.evaluate(f, x).catch((e) => console.log(String(e).slice(0, 300)));
if (!flags.includes("--flight")) { await p.keyboard.press("Escape"); await p.waitForFunction(() => window.__ew.game.zone.id === "airport", null, { timeout: 150000 }); await p.waitForTimeout(2000); await g(() => window.__ew.game.exitInterior()); await p.waitForTimeout(4000); await p.getByText("OK", { exact: true }).first().click({ timeout: 1500 }).catch(() => {}); }
async function step([what, a]) {
  if (what === "at") await g(([x, z, yaw, pitch]) => { const q = window.__ew.game; q.player.root.position.set(x, q.player.root.position.y, z); q.heading = q.player.root.rotation.y = yaw; q.rig.yaw = yaw; if (pitch !== undefined) q.rig.pitch = pitch; }, a);
  else if (what === "in") { await g((x) => window.__ew.game.enterZone(x, undefined, false, "in"), a); await p.waitForFunction((x) => window.__ew.game.zone.id === x, a, { timeout: 60000 }).catch(() => console.log("not in", a)); }
  else if (what === "out") await g(() => window.__ew.game.exitInterior()); else if (what === "talk") await g((x) => window.__ew.game.talkTo(...x), a); else if (what === "js") console.log("js", JSON.stringify(await g(a)));
  else if (what === "go") await g((id) => { const q = window.__ew.game, n = q.npcs.find((m) => m.id === id), t = n.approach ?? n.home; q.walkTo(t.x, t.z, { kind: "npc", id }); }, a); else if (what === "click") await p.getByText(a, { exact: false }).first().click({ timeout: 4000 }).catch((e) => console.log("no", a));
  else if (what === "down") await p.keyboard.down(a); else if (what === "up") await p.keyboard.up(a); else if (what === "press") { await p.keyboard.down(a); await p.waitForTimeout(110); await p.keyboard.up(a); } else if (what === "wait") await p.waitForTimeout(a * 1000); else console.log("what is", what);
}
for (const s of JSON.parse(fs.readFileSync(list, "utf8"))) {
  if (only.length && !only.includes(s.name)) continue; const t0 = Date.now(), fps = s.ui ? 30 : FPS, n = Math.round(s.secs * fps); for (const x of s.setup ?? []) await step(x);
  await g(({ cam, track, turn }) => { const smooth = (t) => t * t * (3 - 2 * t), G = window.__ew.game, r = G.rig; let last = 0, px, pz, ph; window.__shot = (t) => {
    if (cam ??= track) { const D = (window.__drive ??= {}), m = cam.length - 1, u = (0.25 * t + 0.75 * smooth(t)) * m, i = Math.min(m - 1, Math.floor(u)), f = u - i, P = (j) => cam[Math.max(0, Math.min(m, j))], c = (k) => { const a = P(i - 1)[k] ?? 45, b = P(i)[k] ?? 45, d = P(i + 1)[k] ?? 45, e = P(i + 2)[k] ?? 45; return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f); }; const v = [0, 1, 2, 3, 4, 5, 6].map(c); if (track) { const o = G.player.root, y = o.rotation.y, s = 0.12; px = px === undefined ? o.position.x : px + (o.position.x - px) * 0.35; pz = pz === undefined ? o.position.z : pz + (o.position.z - pz) * 0.35; ph = ph === undefined ? y : ph + Math.atan2(Math.sin(y - ph), Math.cos(y - ph)) * s;
        const S = Math.sin(ph), C = Math.cos(ph), at = (r, f) => [px - r * C + f * S, pz + r * S + f * C]; [v[0], v[2]] = at(v[0], v[2]); [v[3], v[5]] = at(v[3], v[5]); } D.from = v; }
    else if (window.__drive) window.__drive.from = null; if (turn) { const v = turn * smooth(t); r.yaw += v - last; last = v; } }; }, { cam: s.cam ?? null, track: s.track ?? null, turn: s.turn ?? 0 });
  await g((on) => { window.__clock.hold(); if (on) window.__heard = []; }, flags.includes("--sound")); for (let i = 0; i < Math.round((s.rest ?? 0.2) * 60); i++) await g(() => { window.__shot(0); window.__clock.tick(1000 / 60); });
  if (flags.includes("--sound")) await g(() => { window.__heard = []; });
  const file = `${out}/${s.name}.mp4`, ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "mjpeg", "-framerate", String(fps), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", file], { stdio: ["pipe", "inherit", "inherit"] }), keys = [...(s.keys ?? [])].sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < n; ) {
    while (keys.length && keys[0][0] * fps <= i) { const [, what, a] = keys.shift(); if (what === "press") { await p.keyboard.down(a); keys.unshift([i / fps + 0.1, "up", a]); } else await step([what, a]); }
    const upto = Math.min(n, keys.length ? Math.max(i + 1, Math.ceil(keys[0][0] * fps)) : n, i + (s.ui ? 1 : 8));
    if (s.ui) { await g(([t, ms]) => { window.__shot(t); window.__clock.tick(ms / 2); window.__clock.tick(ms / 2); }, [i / n, 1000 / fps]); ff.stdin.write(await p.screenshot({ type: "jpeg", quality: 92 })); }
    else for (const u of (await g(([a, b, n, ms]) => { const c = document.querySelector(".stage canvas") ?? window.__ew.game.renderer.domElement, r = []; for (let i = a; i < b; i++) { window.__shot(i / n); window.__clock.tick(ms); r.push(c.toDataURL("image/jpeg", 0.94).slice(23)); } return r; }, [i, upto, n, 1000 / fps])) ?? []) if (!ff.stdin.write(Buffer.from(u, "base64"))) await new Promise((ok) => ff.stdin.once("drain", ok));
    i = upto;
  }
  ff.stdin.end(); await new Promise((ok) => ff.once("close", ok)); if (flags.includes("--sound")) { const L = (await g(() => { const l = window.__heard ?? []; delete window.__heard; return l; })) ?? [], dt = s.secs / Math.max(1, L.length); fs.writeFileSync(`${out}/${s.name}.json`, JSON.stringify(L.map((f, i) => ({ ...f, t: i * dt, dt })))); } await g(() => { window.__clock.go(); if (window.__drive) window.__drive.from = null; }); for (const x of s.after ?? []) await step(x);
  console.log(s.name, `${n} pictures in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
}
await close(); process.exit(0);
