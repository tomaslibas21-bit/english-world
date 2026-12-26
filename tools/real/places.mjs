// Small pictures of the places in the realistic look, for the lists of tasks, the picker and the end of a talk (src/game/real/ui/look.ts):
//   REAL_PORT=5211 node tools/real/places.mjs [place,place]      writes public/real/places/PLACE.webp (240 x 160)
// Rooms from the door (or as said in ROOMS), places in the open from the street. Run it again when a room or a corner of the town has changed.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { open } from "./browser.mjs";
const only = process.argv[2]?.split(",");
const picked = (id) => !only || only.includes(id);
const port = process.env.REAL_PORT ?? 5202;
const out = "public/real/places", tmp = process.env.PLACES_TMP ?? "/tmp/places";
for (const d of [out, tmp]) fs.mkdirSync(d, { recursive: true });
const plans = JSON.parse(fs.readFileSync("src/game/real/rooms/plans.json", "utf8"));
/** place: camera, looks at, angle (a room without an entry: from its door) */
const ROOMS = {
  "hotel": [[0, 1.58, 3.7], [0, 2.1, -5.6], 48],
  "market": [[0.4, 1.83, 6.6], [-4, 1.65, -4], 55],
};
/** In the open. Keep a street view even if the place gets a room of its own. */
const TOWN = {
  "taxi-stand": [[118.5, 1.7, -2.6], [126, 1.5, 1.5], 46],
  "bus-stop": [[-16, 1.7, 41.2], [-8.6, 1.5, 45], 44],
  "cedar-lane": [[94, 1.7, 42.5], [102, 1.8, 50], 50],
  "town-square": [[16, 1.8, -19], [31, 2.2, -32], 52],
  "sophies-house": [[-44, 1.7, 43], [-54, 2.6, 51], 52],
  "harbor-surf": [[-103.55, 1.7, -75.5], [-101.72, 1.51, -67.1], 41],
  "lighthouse": [[71, 6, -71.8], [100, 6.45, -86], 46],
  "gruta": [[-127.65, 1.55, -65.6], [-135, 2.25, -63.38], 46],
  "town-hall": [[83, 3.25, 36], [90.25, 5.6, 50], 54],
  "the-pier": [[-58, 4.2, -90.5], [-31, 2.8, -81.4], 31],
};
function save(n, url) {
  const shot = `${tmp}/${n}.jpg`;
  fs.writeFileSync(shot, Buffer.from(url.split(",")[1], "base64"));
  const webp = execFileSync("python3", ["-c", `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB").resize((240, 160), Image.LANCZOS)
im.save(sys.stdout.buffer, "WEBP", quality=80, method=6)
`, shot]);
  if (webp.length >= 14000) throw new Error(`${n}: ${webp.length} bytes, must be under 14 KB`);
  fs.writeFileSync(`${out}/${n}.webp`, webp);
  console.log(n, webp.length, "bytes");
}
const towns = Object.keys(TOWN).filter(picked);
const index = fs.readFileSync("src/game/real/rooms/index.ts", "utf8");
const rooms = [...index.matchAll(/^\s*"?([\w-]+)"?: \(\) => import/gm)]
  .map((m) => m[1])
  .filter((id) => picked(id) && !(id in TOWN) && fs.existsSync(`public/real/rooms/${id}.webp`));
if (towns.length) {
  const { page, close } = await open(`http://localhost:${port}/real-sample.html?who=none&folk=1&tier=phone&exits=1&cove=1`, { width: 960, height: 640, wait: 400000 });
  try {
    for (const n of towns) {
      const r = await page.evaluate(async ([p, a, f]) => {
        // Load the view through nearby windows and give the people time to come into focus.
        await S.windows(p);
        S.shot(p, a, f, 150, 100, { run: 4.2 });
        await new Promise((ok) => setTimeout(ok, 2000));
        return S.shot(p, a, f, 720, 480, { film: true, run: 0.4 });
      }, TOWN[n]);
      save(n, r.url);
    }
  } finally { await close(); }
}
for (const id of rooms) {
  const { w, d, spawn } = plans[id], [cam, look, fov] = ROOMS[id] ?? [[spawn.x, 1.72, spawn.z + 0.4], [w * 0.03, 1.15, -d / 2], 58];
  const { page, close } = await open(`http://localhost:${port}/real-room.html?room=${id}&tier=phone`, { width: 720, height: 480, wait: 120000 });
  try {
    await page.evaluate(() => S.guests());
    const r = await page.evaluate((x) => S.shot(x), { cam, look, fov, w: 720, h: 480, t: 0.5 });
    save(id, r.url);
  } finally { await close(); }
}
const places = fs.readdirSync(out).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)).sort();
fs.writeFileSync("src/game/real/ui/places.json", JSON.stringify(places) + "\n");
