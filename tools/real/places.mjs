// Small pictures of the places in the realistic look, for the lists of tasks, the picker and the end of a talk (src/game/real/ui/look.ts):
//   REAL_PORT=5202 node tools/real/places.mjs [place,place]      writes public/real/places/PLACE.webp (240 x 160)
// Rooms from the door (or as said in ROOMS), places in the open from the street. Run it again when a room or a corner of the town has changed.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { open } from "./browser.mjs";
const only = process.argv[2]?.split(","), port = process.env.REAL_PORT ?? 5202, out = "public/real/places", tmp = process.env.PLACES_TMP ?? "/tmp/places"; for (const d of [out, tmp]) fs.mkdirSync(d, { recursive: true });
const plans = JSON.parse(fs.readFileSync("src/game/real/rooms/plans.json", "utf8"));
/** place: camera, looks at, angle (a room without an entry: from its door) */
const ROOMS = {};
/** in the open: camera, looks at, angle, or the picture's name in town_shots.mjs' way */
const TOWN = { "taxi-stand": [[118.5, 1.7, -2.6], [126, 1.5, 1.5], 46], "bus-stop": [[-16, 1.7, 41.2], [-8.6, 1.5, 45], 44], "cedar-lane": [[94, 1.7, 42.5], [102, 1.8, 50], 50], "town-square": [[16, 1.8, -19], [31, 2.2, -32], 52], "surf-palapa": [[-41, 1.2, -73.5], [-47.5, 1.3, -69], 50], cocos: [[-17.4, 1.7, -60.6], [-13.8, 1.3, -64], 44], "sophies-house": [[-44, 1.7, 43], [-54, 2.6, 51], 52] };
const webp = (from, to) => spawnSync("python3", ["-c", "import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB').resize((240,160),Image.LANCZOS); im.save(sys.argv[2],quality=80,method=6)", from, to], { stdio: "inherit" });
const save = (n, url) => { fs.writeFileSync(`${tmp}/${n}.jpg`, Buffer.from(url.split(",")[1], "base64")); webp(`${tmp}/${n}.jpg`, `${out}/${n}.webp`); console.log(n); };
const towns = Object.keys(TOWN).filter((n) => !only || only.includes(n)), rooms = [...fs.readFileSync("src/game/real/rooms/index.ts", "utf8").matchAll(/^\s*"?([\w-]+)"?: \(\) => import/gm)].map((m) => m[1]).filter((n) => fs.existsSync(`public/real/rooms/${n}.webp`) && (!only || only.includes(n)));
if (towns.length) { const { page, close } = await open(`http://localhost:${port}/real-sample.html?who=none&folk=1&tier=phone`, { width: 960, height: 640, wait: 400000 }); await page.waitForTimeout(2500); for (const n of towns) { const r = await page.evaluate(async ([p, a, f]) => { for (let i = 0; i < 14; i++) { S.shot(p, a, f, 150, 100, { run: 0.3 }); await new Promise((ok) => setTimeout(ok, 300)); } return S.shot(p, a, f, 720, 480, { film: true, run: 0.4 }); }, TOWN[n]).catch((e) => { console.log(n, String(e).slice(0, 120)); return null; }); if (r) save(n, r.url); } await close(); }
for (const id of rooms) { try { const { w, d, spawn } = plans[id], [cam, look, fov] = ROOMS[id] ?? [[spawn.x, 1.72, spawn.z + 0.4], [w * 0.03, 1.15, -d / 2], 58], { page, close } = await open(`http://localhost:${port}/real-room.html?room=${id}&tier=phone`, { width: 720, height: 480, wait: 120000 }); await page.evaluate(() => S.guests()); const r = await page.evaluate((x) => S.shot(x), { cam, look, fov, w: 720, h: 480, t: 0.5 }); save(id, r.url); await close(); } catch (e) { console.log(id, String(e).slice(0, 140)); } }
fs.writeFileSync("src/game/real/ui/places.json", JSON.stringify(fs.readdirSync(out).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)).sort()) + "\n"); // (which there are)
