// The camera in every room, without a picture: npx tsx tools/real/check_camera.ts [room,room]
// The learner stands on a net of places and is looked round once, and walks through the room; on an upright phone and on a computer. Says how near the camera gets,
// how often it is nearer than it should be, and whether it ever jumps (metres and degrees from one picture to the next at 60 a second) or sees past the room.
import * as THREE from "three";
import { Follow } from "../../src/game/real/play";
import { ROOMS } from "../../src/game/real/rooms/index";
import { buildRoom, PLANS, roomGround } from "../../src/game/real/rooms/room";
const only = process.argv[2]?.split(","), D = 1 / 60; let bad = 0;
for (const id of Object.keys(ROOMS)) {
  if (only && !only.includes(id)) continue; const spec = await ROOMS[id](), R = buildRoom(spec), P = PLANS[id], G = roomGround(P, R.h, R.solids, R.tall, undefined, R.wide);
  for (const [kind, aspect, least] of [["phone", 390 / 844, 1.8], ["computer", 16 / 9, 1.5]] as [string, number, number][]) {
    let hops = 0, near = 9, close = 0, all = 0, hop = 0, turn = 0, out = 0, where = ""; const f = new Follow(), cam = new THREE.PerspectiveCamera(), at = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion(); f.inside = G; f.reach = kind === "phone" ? 0.72 : 0.76;
    const one = (yaw: number, v: number, first: boolean) => { p.copy(cam.position); q.copy(cam.quaternion); f.yaw = yaw; f.pitch = 0.1; f.update(D, cam, at, 1.72, yaw, v, aspect, G.free); const d = Math.hypot(cam.position.x - at.x, cam.position.y - 1.5, cam.position.z - at.z); all++; if (d < least) close++; if (d < near) { near = d; where = `${at.x.toFixed(1)},${at.z.toFixed(1)} yaw ${((yaw % 6.283) * 57.3).toFixed(0)}`; } const a = Math.tan((cam.fov * Math.PI) / 360); if (G.cut!(cam.position, yaw, Math.asin(-new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).y), a * aspect * 0.96, a * 0.96) < 0) out++; if (!first) { if (p.distanceTo(cam.position) > 0.35) hops++; hop = Math.max(hop, p.distanceTo(cam.position)); turn = Math.max(turn, q.angleTo(cam.quaternion) * 57.3); } };
    const free = (x: number, z: number) => { at.set(x, 0, z); p.copy(at); G.resolve(at, 0.3); return Math.hypot(at.x - p.x, at.z - p.z) < 0.02 && Math.abs(x) < P.w / 2 - 0.45 && Math.abs(z) < P.d / 2 - 0.45; };
    for (let x = -P.w / 2 + 0.6; x < P.w / 2; x += 1.7) for (let z = -P.d / 2 + 0.6; z < P.d / 2; z += 1.7) if (free(x, z)) { f.snap(); for (let i = 0; i < 200; i++) one((i / 200) * 6.2832, 0, i === 0); }
    // (from the door to the back wall and along it, at a walk)
    f.snap(); let x = P.spawn.x, z = P.spawn.z, yaw = Math.PI; for (let i = 0; i < 900; i++) { const to = i < 350 ? Math.PI : i < 600 ? Math.PI / 2 : i < 800 ? -Math.PI / 2 : 0; yaw += Math.max(-0.03, Math.min(0.03, Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)))); at.set(x + Math.sin(yaw) * 1.5 * D, 0, z + Math.cos(yaw) * 1.5 * D); G.resolve(at, 0.3); at.x = Math.max(-P.w / 2 + 0.5, Math.min(P.w / 2 - 0.5, at.x)); at.z = Math.max(-P.d / 2 + 0.5, Math.min(P.d / 2 - 0.5, at.z)); x = at.x; z = at.z; one(yaw, 1.5, i === 0); }
    const wrong = hop > 1.2 || turn > 6.5 || out > all * 0.002; if (wrong) bad++; console.log(`${wrong ? "!" : " "} ${id.padEnd(15)} ${kind.padEnd(9)} nearest ${near.toFixed(2)} m (${where}), too near ${((close / all) * 100).toFixed(1)} %, quickest ${hop.toFixed(2)} m and ${turn.toFixed(1)} degrees a picture (${hops} quick ones of ${all}), past the room ${out}`);
  }
}
console.log(bad ? `${bad} to look at` : "all right"); process.exit(0);
