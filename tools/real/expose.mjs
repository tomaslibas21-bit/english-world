// How far the eye opens in each room, measured: rooms with white walls and many lamps came out so bright that nothing was left to be light.
// Looks at every room from its door and two corners, asks how bright the picture is in the middle (geometric mean, linear), and writes into
// src/game/real/rooms/exposure.json how much wider or narrower than the room's own `exposure` it has to be to come near AIM (most of the way there, not all of it: a clinic stays lighter than a cantina).
// And how yellow it is: eyes and cameras get used to a room's light, so white.json says how far this one does (blue against green, to the power of USED; checked on photographs of such rooms).
//   REAL_PORT=5402 node tools/real/expose.mjs [room,room]      (after a room has changed much; with the light that belongs to it)
import fs from "node:fs";
import { open } from "./browser.mjs";
const LIKE = JSON.parse(fs.readFileSync("tools/real/like.json", "utf8")); /* (how much lighter than that a photograph of the same room is, from its door: 24 Dec, 22:10, briefs/targets) */
const AIM = 0.155, WAY = 0.72, FILE = "src/game/real/rooms/exposure.json", CAST = "src/game/real/rooms/white.json", USED = 0.8, plans = JSON.parse(fs.readFileSync("src/game/real/rooms/plans.json", "utf8")), names = process.argv[2], all = [...fs.readFileSync("src/game/real/rooms/index.ts", "utf8").matchAll(/^\s*"?([\w-]+)"?: \(\) => import/gm)].map((m) => m[1]).filter((id) => fs.existsSync(`public/real/rooms/${id}.webp`)), out = JSON.parse(fs.readFileSync(FILE, "utf8")), white = fs.existsSync(CAST) ? JSON.parse(fs.readFileSync(CAST, "utf8")) : {};
for (const id of names ? names.split(",") : all) {
  const { w, d, spawn } = plans[id], views = [[[spawn.x, 1.75, spawn.z + 0.5], [0, 1.3, -d / 2], 64], [[-w / 2 + 0.7, 1.95, d / 2 - 0.9], [w * 0.2, 0.9, -d * 0.25], 62], [[w / 2 - 0.7, 1.95, -d / 2 + 1.6], [-w * 0.2, 0.9, d * 0.2], 62]].map(([cam, look, fov]) => ({ cam, look, fov, w: 640, h: 360 }));
  try {
    const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-room.html?room=${id}&ev=1`, { width: 640, height: 360 });
    const g = await page.evaluate(async ([views, AIM, WAY]) => {
      const c = document.createElement("canvas"); c.width = 96; c.height = 54; const x = c.getContext("2d", { willReadFrequently: true }), lin = (v) => (v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), E = S.room.exposure;
      const at = async (k, white = 0) => { let s = 0, n = 0, b = 0, g = 0; for (const v of views) { const r = await S.shot({ ...v, ev: E * k, white }), i = new Image(); i.src = r.url; await i.decode(); x.drawImage(i, 0, 0, 96, 54); const p = x.getImageData(0, 0, 96, 54).data; for (let j = 0; j < p.length; j += 4) { s += Math.log(0.2126 * lin(p[j] / 255) + 0.7152 * lin(p[j + 1] / 255) + 0.0722 * lin(p[j + 2] / 255) + 0.004); n++; g += lin(p[j + 1] / 255); b += lin(p[j + 2] / 255); } } return [s / n, Math.log(b / g)]; };
      const a = await at(1), half = await at(0.7), want = Math.exp(((Math.log(AIM) - a[0]) * WAY) / ((a[0] - half[0]) / Math.log(1 / 0.7))), k = Math.max(0.42, Math.min(1.1, want)), y0 = (await at(k))[1], y1 = (await at(k, 0.8))[1];
      return [a[0], k, y0, y1];
    }, [views, AIM, WAY]); await close();
    out[id] = +(g[1] * (LIKE[id] ?? 1)).toFixed(3); const need = Math.exp(((USED - 1) * g[2]) / ((g[3] - g[2]) / Math.log(1.48))); white[id] = +Math.max(0, Math.min(1, (need - 1) / 0.6)).toFixed(2);
    console.log(id.padEnd(16), "middle", Math.exp(g[0]).toFixed(3), "->", out[id], " blue to green", Math.exp(g[2]).toFixed(2), "-> used to it", white[id]);
  } catch (e) { console.log(id, String(e).slice(0, 200)); }
}
for (const [f, o] of [[FILE, out], [CAST, white]]) fs.writeFileSync(f, JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + "\n");
