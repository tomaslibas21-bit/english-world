// Where the camera stands behind the learner in every room, on a net of places and looking eight ways, for blocked.mjs:
//   npx tsx tools/real/camera_poses.ts OUT.json [room,room] [--step=1.3]
import fs from "node:fs"; import * as THREE from "three";
import { Follow } from "../../src/game/real/play";
import { ROOMS } from "../../src/game/real/rooms/index";
import { buildRoom, PLANS, roomGround } from "../../src/game/real/rooms/room";
const only = process.argv[3]?.startsWith("--") ? undefined : process.argv[3]?.split(","), step = +(process.argv.find((a) => a.startsWith("--step="))?.slice(7) ?? 1.3), out: Record<string, number[][]> = {}, r3 = (x: number) => Math.round(x * 1000) / 1000;
for (const id of Object.keys(ROOMS)) {
  if (only && !only.includes(id)) continue; const spec = await ROOMS[id](), R = buildRoom(spec), P = PLANS[id], G = roomGround(P, R.h, R.solids, R.tall, undefined, R.wide), L: number[][] = (out[id] = []), at = new THREE.Vector3(), p = new THREE.Vector3();
  const free = (x: number, z: number) => { at.set(x, 0, z); p.copy(at); G.resolve(at, 0.3); return Math.hypot(at.x - p.x, at.z - p.z) < 0.25 && Math.abs(at.x) < P.w / 2 - 0.4 && Math.abs(at.z) < P.d / 2 - 0.4; };
  /* (only where one can walk to from the door) */ const C = 0.25, key = (x: number, z: number) => `${Math.round(x / C)},${Math.round(z / C)}`, been = new Set<string>(), go: [number, number][] = [[P.spawn.x, P.spawn.z]]; been.add(key(P.spawn.x, P.spawn.z)); for (let i = 0; i < go.length; i++) for (const [dx, dz] of [[C, 0], [-C, 0], [0, C], [0, -C]]) { const x = go[i][0] + dx, z = go[i][1] + dz, k = key(x, z); if (been.has(k) || Math.abs(x) > P.w / 2 - 0.4 || Math.abs(z) > P.d / 2 - 0.4) continue; at.set(x, 0, z); G.resolve(at, 0.3); if (Math.hypot(at.x - x, at.z - z) > 0.12) continue; been.add(k); go.push([x, z]); } const reached = (x: number, z: number) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (been.has(key(x + i * C, z + j * C))) return true; return false; };
  for (const [kind, aspect] of [[1, 430 / 932], [0, 16 / 9]]) for (let x = -P.w / 2 + 0.6; x < P.w / 2; x += step) for (let z = -P.d / 2 + 0.6; z < P.d / 2; z += step) for (let i = 0; i < 8; i++) if (free(x, z) && reached(x, z)) {
    const f = new Follow(), cam = new THREE.PerspectiveCamera(), yaw = (i / 8) * Math.PI * 2; f.inside = G; f.reach = kind ? 0.77 : 0.76; f.snap(); for (let n = 0; n < 50; n++) { f.yaw = yaw; f.pitch = 0.1; f.update(1 / 25, cam, at, 1.72, yaw, 0, aspect, G.free); }
    // (kind, learner x, z, way they look, camera x, y, z, its turn x, y, z, w, angle, where the picture begins)
    L.push([kind, r3(at.x), r3(at.z), r3(yaw), ...cam.position.toArray().map(r3), ...cam.quaternion.toArray().map((q) => Math.round((q as number) * 1e5) / 1e5), r3(cam.fov), r3(Math.max(0.06, f.clip))]);
  }
  console.log(id, L.length);
}
fs.writeFileSync(process.argv[2], JSON.stringify(out)); process.exit(0);
