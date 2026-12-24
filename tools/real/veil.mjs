// The pictures one sees while the look is being made ready (src/game/real/veil.ts): node tools/real/veil.mjs [sea,square,avenue,cafe]
//   REAL_PORT=5402 … ; wide ones 1600 x 900, upright ones (-s) 780 x 1500, drawn twice as large and made smaller. Make them again when the town or the main characters look better.
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { open, save } from "./browser.mjs";
const K = +(process.env.VEIL_K ?? 2), only = process.argv[2]?.split(","), OUT = "public/real/veil", TMP = fs.mkdtempSync("/tmp/veil-"), base = `http://localhost:${process.env.REAL_PORT ?? 5202}`; fs.mkdirSync(OUT, { recursive: true });
// name: { wide / tall: [camera, looks at, angle], who, hero: [x, z, turn, speed] }
const PLACES = {
  sea: { wide: [[-86, 2.1, -158], [-40, 4.2, -92], 46], tall: [[-86, 2.1, -158], [-40, 4.2, -92], 46] }, // (exactly where the flight begins, arrival.ts KEYS: the last waiting picture goes over into it)
  square: { wide: [[11.5, 8.8, -52], [40, 3.2, -26.5], 50], tall: [[14, 8, -48.5], [38, 4.4, -25.5], 62] },
  "avenue-w": { who: "woman", hero: [84.2, -8.8, Math.PI / 2, 1.5, 2.1], wide: [[79.4, 1.72, -7.9], [98, 1.9, -9.2], 46], tall: [[79.6, 1.75, -8.2], [98, 2.6, -8.8], 60] },
  avenue: { who: "man", hero: [84.2, -8.8, Math.PI / 2, 1.5, 2.1], wide: [[79.4, 1.72, -7.9], [98, 1.9, -9.2], 46], tall: [[79.6, 1.75, -8.2], [98, 2.6, -8.8], 60] },
};
/** (as good as fits into its size: the title page waits for `sea`; a phone 88 KB for that one, 135 for the others; computers 130 and 240) */
const most = (dst) => (/sea-s/.test(dst) ? 88 : /sea/.test(dst) ? 130 : /-s\.webp/.test(dst) ? 135 : 240) * 1024;
const webp = (src, dst, w, h, q) => execFileSync(process.env.PYTHON ?? "python3", ["-c", "import sys, os; from PIL import Image; a, b, w, h, q, m = sys.argv[1:]; q = int(q); i = Image.open(a).convert('RGB').resize((int(w), int(h)), Image.LANCZOS); i.save(b, quality=q, method=6)\nwhile os.path.getsize(b) > int(m) and q > 40: q -= 3; i.save(b, quality=q, method=6)", src, dst, String(w), String(h), String(q), String(most(dst))], { env: { ...process.env, ...(process.env.PYLIB ? { PYTHONPATH: process.env.PYLIB } : {}) } });
if (process.env.AGAIN) { for (const d of fs.readdirSync("/tmp").filter((x) => x.startsWith("veil-")).map((x) => `/tmp/${x}`).sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs)) for (const x of fs.readdirSync(d)) { const m = /^(.*)-(wide|tall)\.(png|jpg)$/.exec(x), o = m && `${OUT}/${m[1]}${m[2] === "tall" ? "-s" : ""}.webp`; if (o) { webp(`${d}/${x}`, o, ...(m[2] === "tall" ? [780, 1500, 70] : [1600, 900, 74])); console.log(o, Math.round(fs.statSync(o).size / 1024), "KB"); } } process.exit(0); } // (AGAIN=1: packs the last ones once more)
for (const [n, P] of Object.entries(PLACES)) if (!only || only.includes(n)) {
  const { page, close } = await open(`${base}/real-sample.html?who=${P.who ?? "none"}&folk=1`, { width: 1600, height: 900, wait: 400000 }); await page.waitForTimeout(2500);
  for (const [k, w, h, q] of [["wide", 1600, 900, 74], ["tall", 780, 1500, 70]]) { const [p, a, f] = P[k], r = await page.evaluate(([p, a, f, w, h, hero]) => S.shot(p, a, f, w, h, { film: true, run: 0.6, type: "image/png", ...(hero ? { hero } : {}) }), [p, a, f, w * K, h * K, P.hero]); save(`${TMP}/${n}-${k}.png`, r.url); webp(`${TMP}/${n}-${k}.png`, `${OUT}/${n}${k === "tall" ? "-s" : ""}.webp`, w, h, q); console.log(n, k, r.tris, "triangles", Math.round(fs.statSync(`${OUT}/${n}${k === "tall" ? "-s" : ""}.webp`).size / 1024), "KB"); }
  await close();
}
if (!only || only.includes("cafe")) for (const [k, W, H, w, h, q, cam, look, fov] of [["wide", 1600, 900, 1600, 900, 74, [-3.7, 1.62, 5.1], [1.4, 1.3, -3], 60], ["tall", 780, 1500, 780, 1500, 70, [-1.2, 1.7, 5.4], [0.4, 1.35, -3], 66]]) {
  const r = spawnSync("node", ["tools/real/room.mjs", TMP, "sunny-cup", "--guests", JSON.stringify({ name: `cafe-${k}`, cam, look, fov, w: W, h: H })], { encoding: "utf8" }), f = fs.readdirSync(TMP).find((x) => x.startsWith(`cafe-${k}`)); if (!f) { console.log("cafe", k, "failed", (r.stdout + r.stderr).slice(-400)); continue; }
  webp(`${TMP}/${f}`, `${OUT}/cafe${k === "tall" ? "-s" : ""}.webp`, w, h, q); console.log("cafe", k, Math.round(fs.statSync(`${OUT}/cafe${k === "tall" ? "-s" : ""}.webp`).size / 1024), "KB");
}
process.exit(0);
