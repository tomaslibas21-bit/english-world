// How the people one talks to stand or sit in their rooms, for cast_wear.py: clothes are draped over them as they really are there.
//   REAL_PORT=5211 node tools/real/cast_pose.mjs OUT_DIR ROOM [ROOM ...]     writes OUT_DIR/<id>-pose.json: every bone's place (from the feet's middle), the counter
import fs from "node:fs";
import { open } from "./browser.mjs";
const [out, ...rooms] = process.argv.slice(2);
for (const r of rooms) {
  const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-room.html?room=${r}&raw=1&tier=phone`, { width: 640, height: 360 }); await page.evaluate(() => S.guests()); await page.evaluate(() => S.shot({ cam: [0, 3, 6], look: [0, 1, 0], w: 320, h: 180, t: 3 }));
  const L = await page.evaluate(() => { const got = []; S.scene.traverse((o) => { if (!/^cast-/.test(o.name) || o.isMesh || !o.children.some((c) => c.isBone)) return; const inv = o.matrixWorld.clone().invert(), bones = {}; o.traverse((b) => { if (b.isBone) bones[b.name] = inv.clone().multiply(b.matrixWorld).elements.map((v) => +v.toFixed(6)); }); got.push({ id: o.name.slice(5), bones, ...(S.talkers?.get(o.name.slice(5)) ? { place: S.talkers.get(o.name.slice(5)).place } : {}) }); }); return got; });
  for (const p of L) { fs.writeFileSync(`${out}/${p.id}-pose.json`, JSON.stringify(p)); console.log(r, p.id, JSON.stringify(p.place ?? null)); } await close();
}
