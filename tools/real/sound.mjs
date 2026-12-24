// The sound of the look as numbers and files (npx vite --config tools/real/sample.config.ts first; REAL_PORT, REAL_CHROME as elsewhere):
//   node tools/real/sound.mjs OUT_DIR [names] [--phone] [--woman]    walks made up below and every room, each a .wav with its loudness
//   node tools/real/sound.mjs OUT.wav --log=FRAMES.json              a walk that was written down in the game (window.__heard, sound/index.ts)
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { open } from "./browser.mjs";
const [out, ...a] = process.argv.slice(2), flag = (n) => a.find((q) => q.startsWith(`--${n}`)), names = a.filter((q) => !q.startsWith("--")), phone = !!flag("phone"), shoe = flag("woman") ? "sandal" : "sneaker", log = flag("log=")?.slice(6);
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-sound.html`, { width: 300, height: 200, ready: null }); page.on("console", (m) => { if (/error|warn/.test(m.type())) console.log("page:", m.text().slice(0, 300)); }); page.on("pageerror", (e) => console.log("page:", String(e).slice(0, 300))); await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
const SQUARE = [[24, -30], [23, -26], [25, -26], [26, -26], [21, -28], [22, -35], [23, -35]];
const WALKS = {
  "steps-paving": [[-20, -14.5], [{ to: [-8, -14.5], pace: 1.5 }, { to: [22, -14.5], pace: 4.4 }], { cars: false }],
  beach: [[0, -60], [{ to: [0, -69.5], pace: 1.5 }, { stay: 40 }], { cars: false }],
  promenade: [[-10, -62], [{ stay: 30 }], {}],
  square: [[20, -22], [{ stay: 20 }, { to: [30, -25], pace: 1.4 }, { stay: 30 }], { people: SQUARE }],
  juarez: [[-20, -13.8], [{ stay: 60 }], {}],
  park: [[98, -30], [{ stay: 60 }], {}],
  south: [[60, 80], [{ stay: 60 }], {}],
  market: [[-52, -49], [{ stay: 40 }], {}],
  pier: [[-30, -64], [{ to: [-30, -76], pace: 1.5 }, { stay: 10 }], {}],
  hour: [[40, -30], [{ stay: 25 }], { clock: [12, 0] }],
  long: [[-20, -13.8], [{ stay: 125 }], { cars: false }],
};

const loud = (f) => { const t = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", f, "-af", "ebur128=peak=sample", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 }).stderr, M = [...t.matchAll(/M:\s*(-?[\d.]+)/g)].map((q) => +q[1]).filter((q) => q > -100), end = t.slice(t.lastIndexOf("Summary")); return `whole ${/I:\s*(-?[\d.]+)/.exec(end)?.[1]} LUFS, loudest moment ${M.length ? Math.max(...M) : "-"}, peak ${/Peak:\s*(-?[\d.]+)/.exec(end)?.[1]} dB`; };
const save = async (f, L, why) => { const r = await page.evaluate(([L, shoe, phone]) => (typeof L === "string" ? window.play(JSON.parse(L), shoe, phone) : Array.isArray(L) ? window.play(window.walk(...L), shoe, phone) : 0), [L, shoe, phone]); writeFileSync(f, Buffer.from(r.wav, "base64")); console.log(why.padEnd(18), loud(f), `· ${r.most} at once, ${r.steps} steps, ${(r.bytes / 1e6).toFixed(1)} MB`); };
if (log) await save(out, readFileSync(log, "utf8"), "the walk"); else {
  mkdirSync(out, { recursive: true }); for (const [n, w] of Object.entries(WALKS)) if (!names.length || names.includes(n)) await save(`${out}/${n}.wav`, w, n);
  for (const r of await page.evaluate(() => window.rooms)) if (!names.length || names.includes("rooms") || names.includes(r)) await save(`${out}/room-${r}.wav`, [[0, 0], [{ stay: 45, room: r }], { cars: false }], r);
}
await close(); process.exit(0);
