// Pictures of a room of the realistic look (src/game/real/sample/room.ts explains what each one can say):
//   REAL_PORT=5202 node tools/real/room.mjs OUT_DIR ROOM '{"name":"door","cam":[0,1.7,5.4],"look":[-0.5,1.5,-4]}' '{"name":"walk","at":[0,3],"yaw":3.14}'
// before a {...}: --phone, --raw (without the baked light), --hero=woman, --guests, --only=ID (nobody but this one of those one talks to: less to load); --shapes writes what room_bake.py needs to OUT_DIR.
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [out, id, ...rest] = process.argv.slice(2), flags = rest.filter((a) => a.startsWith("--")), shots = rest.filter((a) => a.startsWith("{")).map((a) => JSON.parse(a)), has = (f) => flags.includes("--" + f), hero = flags.find((f) => f.startsWith("--hero="))?.slice(7), only = flags.find((f) => f.startsWith("--only="))?.slice(7); fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-room.html?room=${id}${has("phone") ? "&tier=phone" : ""}${has("raw") || has("shapes") ? "&raw=1" : ""}${only ? "&only=" + only : ""}`, { width: 1280, height: 720 });
console.log(await page.evaluate(() => `${S.spec.id}: open in ${S.ms} ms, ${Math.round(S.tris)} triangles, light map ${S.density.toFixed(2)}, lit ${S.lit}`));
if (has("shapes")) { const r = await page.evaluate(() => S.shapes()); for (const k of ["pos", "col", "uv"]) fs.writeFileSync(`${out}/${id}.${k}.f32`, Buffer.from(r[k], "base64")); fs.writeFileSync(`${out}/${id}.json`, JSON.stringify(r.info)); console.log("shapes", r.info.lamps.length, "lamps", r.info.glass.length, "windows"); }
if (hero) await page.evaluate((w) => S.hero(w), hero); if (has("guests")) await page.evaluate(() => S.guests());
for (const [i, s] of shots.entries()) { const r = await page.evaluate((x) => S.shot(x), s); save(`${out}/${s.name ?? i}.jpg`, r.url); console.log(s.name ?? i, r.tris, "triangles", r.calls, "calls", r.ms, "ms"); }
await close();
