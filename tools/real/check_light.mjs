// Does each part of town still have the light that belongs to its shapes? The light map's rectangles depend on the size
// and the order of a part's pieces, so a change anywhere in a part means: bake that part again.
//   node tools/real/check_light.mjs               lists the parts whose shapes have changed since their light was made
//   node tools/real/check_light.mjs --save east   after baking a part: notes down that it is right again
// (the sample server has to run; REAL_PORT as in sample.config.ts)
import fs from "node:fs";
import { open } from "./browser.mjs";
const FILE = new URL("./light.json", import.meta.url), was = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {}, save = process.argv.includes("--save") ? process.argv.slice(process.argv.indexOf("--save") + 1) : null;
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-sample.html?tier=phone&light=0&w=64&h=64&who=none&folk=0`);
const now = await page.evaluate(() => Object.fromEntries(Object.entries(window.S.stage.kits).map(([z, k]) => { let h = 0; for (const q of k.pieces) for (const v of [q.x, q.y, q.pw, q.ph]) h = (h * 31 + v) | 0; return [z, `${k.pieces.length}:${h}`]; }))); await close();
if (save) { for (const z of save.length ? save : Object.keys(now)) was[z] = now[z]; fs.writeFileSync(FILE, JSON.stringify(was, null, 1) + "\n"); console.log("noted", JSON.stringify(was)); }
else for (const [z, h] of Object.entries(now)) console.log(z.padEnd(8), was[z] === h ? "right" : `CHANGED: bake it again (${was[z] ?? "never noted"} -> ${h})`);
process.exit(0);
