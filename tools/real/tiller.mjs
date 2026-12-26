// The tiller at both stops and in between, and in a swell. Tests both boats, riders and outfits in the studio.
// REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/tiller.mjs [--pc]    (sample.config.ts, either town)
import { open } from "./browser.mjs";

const tier = process.argv.includes("--pc") ? "pc" : "phone";
const { page, close } = await open("http://127.0.0.1:" + (process.env.REAL_PORT ?? 5211) + "/real-studio.html?tier=" + tier);
try {
  const result = await page.evaluate(async (tier) => {
    const { Boats, SEATS, LOCK } = await import("/src/game/real/sea/boats.ts");
    const { makeSeafarer } = await import("/src/game/real/sea/crew.ts");
    const { V3, Q4, HAND, LOW, UP, HEAD, SIDE, CALF } = await import("/src/game/real/cars/puppet.ts");
    const identity = Q4(), boats = new Boats(tier), sea = ["motor", "lancha"].map((m) => boats.add(m, "#923155"));
    const deg = (r) => r * 180 / Math.PI, up = V3(0, 1, 0), result = [];
    for (const who of ["man", "woman"]) {
      await S.put([{ who, swim: 0.2 }]);
      const { hero, swimmer } = S.here[0], skin = hero.root.getObjectByName("hero-skin");
      const sailor = makeSeafarer(hero), p = sailor.puppet, paw = p.hands[0];
      const bone = (i) => p.P[i].clone().sub(p.P[i - 1]);
      let worst = 0, tilt = 0, step = 0;
      for (const bare of [true, false]) for (const b of sea) {
        swimmer.wear(bare);
        const s = SEATS[b.model], h = { frame: b.group, seat: V3(...s.seat), floor: s.floor, grip: V3(), along: V3(), steer: 0, side: 0, ahead: 0, speed: 0, bump: 0 };
        let prev;
        for (let i = -20; i <= 20; i++) {
          const k = h.steer = i / 20, wave = Math.sin(i * 0.32);
          const check = (ok, msg) => { if (!ok) throw Error([who, bare ? "bare" : "shoes", b.model, k, msg].join(" ")); };
          h.side = -10 * k; h.speed = 8; h.bump = 1.8 * wave;
          b.group.rotation.set(-0.15 * wave, 1.3, 0.2 * wave, "YXZ");
          b.motor.rotation.y = k * LOCK; b.grip(h.grip, h.along);
          // Let him settle at left lock before sweeping through to the right.
          for (let j = 0; j < (i === -20 ? 30 : 1); j++) sailor.helm(1 / 30, 1, h, S.cam, 600);
          if (!bare && i === -20 && b.model === "motor") {
            // The inner edge of the gunwale beside the sleeve, including its rounded cap.
            const cloth = hero.root.getObjectByName("hero-clothes"), g = cloth.geometry, v = V3();
            for (const j of new Set(g.index.array)) {
              cloth.applyBoneTransform(j, v.fromBufferAttribute(g.attributes.position, j));
              check(v.y > 0.78 || v.x > -0.765, "sleeve through gunwale");
            }
          }
          const wrist = hero.root.worldToLocal(skin.skeleton.bones[HAND].getWorldPosition(V3()));
          const grip = h.grip.clone().sub(wrist).applyQuaternion(p.G[HAND].clone().invert());
          const reach = grip.dot(paw.along) / paw.deep, depth = grip.dot(paw.palm);
          check(reach > 0.68 && reach < 0.95 && depth > 0.038 && depth < 0.055 && Math.abs(grip.dot(paw.thumb)) < 0.01, "lost grip");
          check(paw.palm.clone().applyQuaternion(p.G[HAND]).y < -0.7 && paw.thumb.clone().applyQuaternion(p.G[HAND]).dot(h.along) > 0.9, "inverted palm");
          check(skin.boundingSphere.containsPoint(h.grip), "hand outside drawing bounds");
          const bend = deg(bone(HAND).angleTo(paw.along.clone().applyQuaternion(p.G[HAND])));
          check(bend < 30, "wrist " + bend); worst = Math.max(worst, bend);
          const free = p.hands[1].along.clone().applyQuaternion(p.G[HAND + SIDE]);
          check(deg(bone(HAND + SIDE).angleTo(free)) < 32, "free wrist");
          for (const side of [0, SIDE]) {
            check(deg(p.L[UP + side].angleTo(identity)) < 115, "shoulder");
            const elbow = deg(bone(HAND + side).angleTo(bone(LOW + side)));
            check(elbow > 25 && elbow < 155, "elbow " + elbow);
            if (prev) for (const j of [UP, LOW, HAND]) {
              const turn = deg(prev[j + side].angleTo(p.L[j + side]));
              check(turn < 20, "arm jump " + turn); step = Math.max(step, turn);
            }
          }
          prev = p.L.map((q) => q.clone());
          if (Math.abs(k) === 1) check(V3(0, 0, 1).applyQuaternion(p.G[HEAD]).x * k < 0, "looking away from turn");
          const head = up.clone().applyQuaternion(p.G[HEAD]).applyQuaternion(b.group.quaternion);
          const angle = deg(head.angleTo(up)); check(angle < 6, "head tilt " + angle); tilt = Math.max(tilt, angle);
          check(p.P[HAND + SIDE].distanceTo(p.P[CALF + SIDE]) < 0.21, "hand off knee");
        }
        sailor.leave();
      }
      result.push(who + " max degrees, wrist " + worst.toFixed(1) + ", head " + tilt.toFixed(1) + ", arm step " + step.toFixed(1));
    }
    return result;
  }, tier);
  for (const line of result) console.log(line);
} finally { await close(); }
