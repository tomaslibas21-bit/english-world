// How far the eye opens in each room, measured: rooms with white walls and many lamps came out so bright that nothing was left to be light.
// Looks at every room from its door and two corners, asks how bright the picture is in the middle (geometric mean, linear), and writes into
// src/game/real/rooms/exposure.json how much wider or narrower than the room's own `exposure` it has to be to come near AIM (most of the way there, not all of it: a clinic stays lighter than a cantina).
//   REAL_PORT=5402 node tools/real/expose.mjs [room,room]      (after a room has changed much; with the light that belongs to it)
import fs from "node:fs";
import { open } from "./browser.mjs";
const AIM = 0.155, WAY = 0.72, FILE = "src/game/real/rooms/exposure.json", plans = JSON.parse(fs.readFileSync("src/game/real/rooms/plans.json", "utf8")), names = process.argv[2], all = [...fs.readFileSync("src/game/real/rooms/index.ts", "utf8").matchAll(/^\s*"?([\w-]+)"?: \(\) => import/gm)].map((m) => m[1]).filter((id) => fs.existsSync(`public/real/rooms/${id}.webp`)), out = JSON.parse(fs.readFileSync(FILE, "utf8"));
for (const id of names ? names.split(",") : all) {
  const { w, d, spawn } = plans[id], views = [[[spawn.x, 1.75, spawn.z + 0.5], [0, 1.3, -d / 2], 64], [[-w / 2 + 0.7, 1.95, d / 2 - 0.9], [w * 0.2, 0.9, -d * 0.25], 62], [[w / 2 - 0.7, 1.95, -d / 2 + 1.6], [-w * 0.2, 0.9, d * 0.2], 62]].map(([cam, look, fov]) => ({ cam, look, fov, w: 640, h: 360 }));
  try {
    const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-room.html?room=${id}&ev=1`, { width: 640, height: 360 });
    const g = await page.evaluate(async (views) => {
      const c = document.createElement("canvas"); c.width = 96; c.height = 54; const x = c.getContext("2d", { willReadFrequently: true }), lin = (v) => (v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), E = S.room.exposure;
      const at = async (k) => { let s = 0, n = 0; for (const v of views) { const r = await S.shot({ ...v, ev: E * k }), i = new Image(); i.src = r.url; await i.decode(); x.drawImage(i, 0, 0, 96, 54); const p = x.getImageData(0, 0, 96, 54).data; for (let j = 0; j < p.length; j += 4) { s += Math.log(0.2126 * lin(p[j] / 255) + 0.7152 * lin(p[j + 1] / 255) + 0.0722 * lin(p[j + 2] / 255) + 0.004); n++; } } return s / n; };
      return [await at(1), await at(0.7)];
    }, views); await close();
    const slope = (g[0] - g[1]) / Math.log(1 / 0.7), k = Math.exp(((Math.log(AIM) - g[0]) * WAY) / slope); out[id] = +Math.max(0.42, Math.min(1.1, k)).toFixed(3); console.log(id.padEnd(16), "middle", Math.exp(g[0]).toFixed(3), "->", out[id]);
  } catch (e) { console.log(id, String(e).slice(0, 200)); }
}
fs.writeFileSync(FILE, JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + "\n");
