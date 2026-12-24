// A room's picture for the street: what one sees of it through the windows of its house (src/game/real/town/peek.ts). Take it when the room has its last light:
//   REAL_PORT=5202 node tools/real/peek.mjs ROOM        → public/real/rooms/ROOM-in.webp and -in-s.webp (phones); then add the room and its height to PEEKS in rooms/index.ts
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { open } from "./browser.mjs";
const [id, out = "public/real/rooms"] = process.argv.slice(2), { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-room.html?room=${id}`, { width: 960, height: 540 });
console.log("lit", await page.evaluate(() => S.lit), "guests", await page.evaluate(() => S.guests())); const url = await page.evaluate(() => S.pano()), png = `/tmp/peek-${id}.png`; fs.writeFileSync(png, Buffer.from(url.split(",")[1], "base64")); await close();
execFileSync(process.env.PYTHON ?? "python3", ["-c", `from PIL import Image; import sys, os
im = Image.open(sys.argv[1]).convert("RGB"); im.save(sys.argv[2] + ".webp", quality=70, method=6); im.resize((768, 256), Image.LANCZOS).save(sys.argv[2] + "-s.webp", quality=64, method=6); print(sys.argv[2], os.path.getsize(sys.argv[2] + ".webp") // 1024, "kB, phones", os.path.getsize(sys.argv[2] + "-s.webp") // 1024, "kB")`, png, `${out}/${id}-in`], { stdio: "inherit", env: { ...process.env, PYTHONPATH: process.env.PYLIB ?? "" } });
