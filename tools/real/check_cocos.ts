// Sweep Don Polo's actual joints through both orders and short and long readings without a browser.
// From the repository root: npx tsx tools/real/check_cocos.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Bone } from "three";
import { HAND, SIDE, V3 } from "../../src/game/real/cars/puppet";
import type { One } from "../../src/game/real/folk";
import { Life } from "../../src/game/real/folk/doing";
import { BOARD, CUT, EDGE, Polo, type Cue } from "../../src/game/real/town/polo";

const pack = gunzipSync(readFileSync("public/real/folk.bin"));
const { parents, folk: { st_polo: f } } = JSON.parse(pack.toString("utf8", 4, 4 + pack.readUInt32LE(0)));
const life = new Life(f, parents, new Uint8Array(1200), { do: "free" },
  { size: 1, exact: true, seed: 0, walks: false, m: null!, x: 0, z: 0, rot: 0 });
const one = { f, K: { parents }, live: () => life, bones: f.joints.map(() => new Bone()) } as One;
let short = 0, clearance = 1, free = 1, frames = 0;
for (const large of [false, true]) {
  const m = new Polo(one, large), p = m.p, reach = p.limb.bind(p);
  p.limb = (...args) => { const gap = reach(...args); short = Math.max(short, gap); return gap; };
  // Include the 4.77 s count in the Spanish lesson.
  for (const speechDuration of [0.9, 1.2, 2.4, 4.1, 4.77]) for (const straw of [false, true]) {
    const pose = (phase: Cue["phase"], elapsed: number) => m.pose({ phase, elapsed, speechDuration, straw, large });
    for (const phase of ["machete", "show", "chops", "straw_show", "named"] as const) {
      if (phase === "straw_show" && !straw) continue;
      for (let i = 0; i <= 60 * Math.max(2, speechDuration + 0.7); i++) {
        pose(phase, i / 60); frames++;
        assert.ok(V3(1, 0, 0).applyQuaternion(m.turn).x > 0 && Math.abs(V3(1, 0, 0).applyQuaternion(m.turn).z) < 1e-6);
        const tip = V3(0.406, 0.031, 0).applyQuaternion(m.turn).add(m.knife);
        if (phase === "show" || phase === "machete") assert.ok(tip.x < -0.10, "Keep the raised point to the side of his face");
        if (phase === "chops" && tip.y > 1.54) assert.ok(tip.x < -0.06, "Clear the chin on the way down and back");
        const inverse = m.turn.clone().invert();
        for (const s of [0, 1]) {
          const h = p.hands[s]!, b = HAND + s * SIDE;
          for (let finger = 0; finger < 5; finger++) for (const v of h.chain(finger)) {
            v.applyQuaternion(p.G[b]).add(p.P[b]).sub(m.knife).applyQuaternion(inverse);
            // Bound the entire blade, including the part behind the brass guard and the bevel.
            const gap = Math.hypot(Math.max(0, 0.062 - v.x, v.x - 0.406), Math.max(0, -EDGE - v.y, v.y - 0.049), Math.max(0, Math.abs(v.z) - 0.0018));
            if (s === 0 && phase === "chops" && m.since >= 0 && m.since <= 1 / 60) free = Math.min(free, gap);
            clearance = Math.min(clearance, gap);
          }
        }
      }
    }
    const speed = Math.min(1, speechDuration / 1.82), base = BOARD + 0.084 * m.scale;
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      pose("show", (0.52 + f * 0.57) * speed);
      assert.ok(Math.abs(m.fruit.y - base - 0.18 - 0.398 * 4 * f * (1 - f)) < 1e-6);
      assert.ok(Math.abs(m.lid.distanceTo(m.fruit) - CUT * m.scale) < 1e-6);
    }
    pose("show", 1.82 * speed);
    assert.ok(!m.open && Math.abs(m.fruit.y - base) < 1e-6);
    for (const [i, fraction] of [0.13, 0.4, 0.86].entries()) {
      pose("chops", speechDuration * fraction);
      assert.equal(m.hit, i + 1); assert.equal(m.open, i === 2);
      assert.ok(Math.abs(m.knife.y - EDGE - m.fruit.y - CUT * m.scale) < 1e-6);
      assert.equal(m.knife.z, m.fruit.z);
    }
    pose("chops", speechDuration * 0.86 + 0.41);
    assert.ok(m.lid.x - m.fruit.x > 0.16 * m.scale && V3(0, 1, 0).applyQuaternion(m.roll).y < -0.99);
    if (straw) {
      pose("straw_show", 0.55 * Math.min(speechDuration, 1.8));
      assert.ok(m.straw.y > m.fruit.y + CUT * m.scale && Math.abs(m.straw.x - m.fruit.x) < 1e-6);
      pose("straw_show", speechDuration);
      assert.ok(m.straw.y < m.fruit.y + CUT * m.scale && Math.abs(m.straw.x - m.fruit.x) < 1e-6);
    }
    pose("named", 2);
    assert.ok(m.open && m.fruit.y > BOARD + 0.22 && m.lid.x > m.fruit.x);
    assert.ok(m.straw.y > m.fruit.y && m.straw.y < m.fruit.y + CUT * m.scale);
  }
}
console.log(frames, "poses, worst shortfall", short * 1000, "mm, finger joints to blade", Math.floor(clearance * 1000), "mm");
console.log("Free hand at impact", Math.floor(free * 1000), "mm");
assert.ok(short < 1e-5 && clearance > 0.015 && free > 0.08 && free < 1);
