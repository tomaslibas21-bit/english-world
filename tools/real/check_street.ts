// The camera in the streets, without a picture: npx tsx tools/real/check_street.ts [how many places] [seed]     or: FROM=x,z,yaw npx tsx tools/real/check_street.ts
// The learner is put down at places picked at random (more of them by walls, under roofs, between things), stands there a while, is looked round once and walks on.
// Says how often the camera is nearer than it should be, how often the learner is seen through, whether it ever shakes while nobody moves, and its quickest moves.
import * as THREE from "three";
import { buildTrunks } from "../../src/game/real/plants";
import { Follow, Walk } from "../../src/game/real/play";
import { SEE } from "../../src/game/real/see";
import { townGround, townWays } from "../../src/game/real/town/solid";
import { buildTown } from "../../src/game/real/town/town";
import { View } from "../../src/game/real/view";
import { CELL } from "../../src/game/real/walkable";
const view = new View(Object.values(buildTown(buildTrunks))), g = townGround(() => [], () => [], () => view), m = townWays().m, N = +(process.argv[2] ?? 300), D = 1 / 60; let s = +(process.argv[3] ?? 7); const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const cam = new THREE.PerspectiveCamera(), p = new THREE.Vector3(), q = new THREE.Quaternion(), from = process.env.FROM?.split(",").map(Number);
for (const [kind, aspect, least] of [["phone", 390 / 844, 1.8], ["computer", 16 / 9, 1.5]] as [string, number, number][]) {
  const S = { all: 0, close: 0, glass: 0, still: 0, shake: 0, hop: 0, quick: 0, turn: 0, up: 0, cut: 0 }, bad: { x: number; z: number; yaw: number; d: number; why: string }[] = []; const f = new Follow(), me = new Walk(g, f);
  const look = (v: number, first = false) => { p.copy(cam.position); q.copy(cam.quaternion); f.update(D, cam, me.at, 1.72, me.heading, v, aspect, g.free, 0, g.aside); const d = Math.hypot(cam.position.x - me.at.x, cam.position.y - me.at.y - 1.48, cam.position.z - me.at.z); S.all++; if (d < least - 0.15) S.close++; if (SEE.me.value.z < 0.7) S.glass++; if (cam.position.y - me.at.y > 2.9) S.up++; if (f.clip > 0.3) S.cut++; const h = first ? 0 : p.distanceTo(cam.position), t = first ? 0 : q.angleTo(cam.quaternion) * 57.3; S.hop = Math.max(S.hop, h); if (h > 0.35) S.quick++; S.turn = Math.max(S.turn, t); return { d, h, t }; };
  for (let n = 0; n < (from ? 1 : N); n++) {
    let x = 0, z = 0; if (from) [x, z] = from; else for (;;) { const i = Math.floor(rnd() * m.w * m.h); if (m.wall[i] < 34 || m.high[i] > 90 || (m.wall[i] > 60 && rnd() < 0.96)) continue; x = m.x0 + ((i % m.w) + 0.5) * CELL; z = m.z0 + (Math.floor(i / m.w) + 0.5) * CELL; if (x > -100 && x < 140 && z > -66 && z < 66) break; }
    const yaw = from ? from[2] : rnd() * 6.283; me.put(x, z, yaw); let shake = 0, r = look(0, true); for (let i = 0; i < 240; i++) { r = look(0); if (from && i % 12 === 0 && kind === (process.env.KIND ?? "phone")) console.log(i, `d ${r.d.toFixed(2)} high ${(cam.position.y - me.at.y).toFixed(2)} clip ${f.clip.toFixed(2)} yaw ${f.yaw.toFixed(2)} seen ${SEE.me.value.z.toFixed(2)} moved ${r.h.toFixed(3)}`); if (i > 180) { S.still++; if (r.h > 0.006 || r.t > 0.3) shake++; } }
    S.shake += shake; if (r.d < least - 0.15 || shake > 8 || SEE.me.value.z < 0.7) bad.push({ x: me.at.x, z: me.at.z, yaw, d: r.d, why: shake > 8 ? "shakes" : SEE.me.value.z < 0.7 ? "glassy" : "near" });
    for (let i = 0; i < 200; i++) { f.look(0.0314, 0); look(0); } for (let i = 0; i < 150; i++) { me.step(D, 0, 1, n % 2 === 0); look(me.speed); }
  }
  const pc = (n: number, of = S.all) => ((n / of) * 100).toFixed(1) + " %"; console.log(`${kind}: nearer than wanted ${pc(S.close)}, seen through ${pc(S.glass)}, high above ${pc(S.up)}, through a wall ${pc(S.cut)}, shakes while nobody moves ${pc(S.shake, S.still)}; quickest ${S.hop.toFixed(2)} m, ${S.turn.toFixed(1)} degrees a picture; quick ones ${pc(S.quick)}`);
  for (const b of bad.slice(0, 14)) console.log(`   ${b.why} at FROM=${b.x.toFixed(1)},${b.z.toFixed(1)},${b.yaw.toFixed(2)}: ${b.d.toFixed(2)} m`); console.log(`   ${bad.length} of ${N} places where it stands badly`);
}
process.exit(0);
