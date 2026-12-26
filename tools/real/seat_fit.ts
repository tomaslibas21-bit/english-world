// Seat both packed learners at each wheel. Measure reach, knee to rim and crown to roof (mm).
// npx tsx tools/real/seat_fit.ts
import { gunzipSync } from "node:zlib";
import { readFileSync, readdirSync } from "node:fs";
import * as THREE from "three";
import { HeroPack, type HeroInfo } from "../../src/game/real/hero-pack";
import type { CarInfo } from "../../src/game/real/cars/pack";
import { fingersOf } from "../../src/game/real/cars/fingers";
import { Puppet } from "../../src/game/real/cars/puppet";
import { Sitter } from "../../src/game/real/cars/seat";

function data(file: string) {
  const b = gunzipSync(readFileSync("public/real/" + file)), start = 4 + b.readUInt32LE(0);
  return { header: JSON.parse(b.toString("utf8", 4, start)), b, start };
}
for (const who of ["man", "woman"]) {
  const { header, b, start } = data("hero-" + who + ".bin"), I: HeroInfo = header;
  const pack = Object.assign(Object.create(HeroPack.prototype), { info: I, at: start, b: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }) as HeroPack;
  const skin = new THREE.SkinnedMesh(), g = skin.geometry;
  skin.skeleton = new THREE.Skeleton(I.bones.map(name => { const bone = new THREE.Bone(); bone.name = name; return bone; }));
  g.setAttribute("position", new THREE.BufferAttribute(pack.points("skin"), 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(pack.bytes("skin_wi"), 3));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(pack.bytes("skin_ww"), 3, true));
  const p = new Puppet(I.joints.slice(0,22), I.parents.slice(0,22));
  p.hands = [9,17].map(i => fingersOf(skin, I.joints, i).paw);
  for (const file of readdirSync("public/real/cars").filter(f => f.endsWith(".bin") && !f.endsWith("-s.bin"))) {
    const { info: C }: { info: CarInfo } = data("cars/" + file).header;
    const W = C.wheel, ct = Math.cos(W.tilt), st = Math.sin(W.tilt);
    let reach = 0, neutral = 0, knee = 1, roof = 1;
    const sit = new Sitter(p, who === "man", who === "man" ? 1 : 2);
    for (let i=0; i<270; i++) {
      const t = i/30, steer = Math.max(-1,Math.min(1,Math.sin(Math.max(0,t-1)*1.25)*1.4));
      sit.update(1/30,C,"driver",{ going:{v:5,steer},side:5*steer,ahead:t>7?-6:0 },steer*2.25);
      reach = Math.max(reach,sit["lack"]);
      if (t <= 1) neutral = Math.max(neutral,sit["lack"]);
      for (const j of [11,19]) {
        const a = p.P[j].clone().add(sit.o).sub(new THREE.Vector3(...W.at));
        knee = Math.min(knee, Math.hypot(Math.hypot(a.x, a.y*ct+a.z*st)-W.r, a.y*st-a.z*ct)-W.rim-0.07);
      }
      const top = new THREE.Vector3(0,I.head.hi[1],(I.head.hi[2]+I.head.lo[2])/2).sub(p.J[5]).applyQuaternion(p.G[5]).add(p.P[5]).add(sit.o);
      if (C.roofed) roof = Math.min(roof, C.size[2]-top.y);
    }
    if (knee < 0 || roof < 0 || neutral > 0.01 || reach > 0.06) process.exitCode = 1;
    console.log(who, file, ...[neutral,reach,knee,roof].map(n=>Math.round(n*1000)));
  }
}
