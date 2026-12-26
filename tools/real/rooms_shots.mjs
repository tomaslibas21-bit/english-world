// Three pictures of each finished room, from the door and from two corners, with its guests: node tools/real/rooms_shots.mjs OUT_DIR [room,room] [--phone]
//   (REAL_PORT as for room.mjs; without names: all rooms that have their light)
import fs from "node:fs";
import { spawnSync } from "node:child_process";
const [out, names] = process.argv.slice(2).filter((a) => !a.startsWith("--")), plans = JSON.parse(fs.readFileSync("src/game/real/rooms/plans.json", "utf8")), all = [...fs.readFileSync("src/game/real/rooms/index.ts", "utf8").matchAll(/^\s*"?([\w-]+)"?: \(\) => import/gm)].map((m) => m[1]).filter((id) => fs.existsSync(`public/real/rooms/${id}.webp`)); fs.mkdirSync(out, { recursive: true });
for (const id of names ? names.split(",") : all) {
  const { w, d, spawn } = plans[id], shots = [["door", [spawn.x, 1.75, spawn.z + 0.5], [0, 1.3, -d / 2], 64], ["left", [-w / 2 + 0.7, 1.95, d / 2 - 0.9], [w * 0.2, 0.9, -d * 0.25], 62], ["right", [w / 2 - 0.7, 1.95, -d / 2 + 1.6], [-w * 0.2, 0.9, d * 0.2], 62]].map(([n, cam, look, fov]) => JSON.stringify({ name: `${id}-${n}`, cam, look, fov }));
  const r = spawnSync("node", ["tools/real/room.mjs", out, id, "--guests", ...(process.argv.includes("--phone") ? ["--phone"] : []), ...shots], { encoding: "utf8" }); console.log((r.stdout + r.stderr).split("\n").filter((l) => /open in|triangles|rror/.test(l)).join("\n"));
}
