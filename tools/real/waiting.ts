// The players' hands in a stand, including the way into it and out again, at 60 pictures a second.
//   npx tsx tools/real/waiting.ts   (also VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/waiting.ts)
import assert from "node:assert/strict";
import * as THREE from "three";
import { BALL, BODY, HAND, HEAD, LOW, PEL, S3, SIDE, type Pose } from "../../src/game/real/hero-move";
import { mover } from "./gait";

for (const who of ["man", "woman"]) {
  const m = await mover(who), root = new THREE.Object3D(), tick = () => m.update(1 / 60, root, 0, 0);
  m.busy = true; // only the poses asked for here
  for (let i = 0; i < 60; i++) tick();
  for (const pose of ["back", "hip", "cross", "hold", "clasp", "chin", "phone", "watch", "shade", "rest", "heart", "pocket"] as Pose[]) {
    m.desk = pose === "rest" ? new THREE.Vector3(-0.2, 1.05, 0.42) : null;
    m.pose = pose;
    let bend = 0, forward = -1, step = 0;
    for (let i = 0; i < 640; i++) {
      if (pose === "shade" && (i === 90 || i === 300)) m.glance = { p: new THREE.Vector3(i === 90 ? -4 : 4, 1.85, 5), kind: "far" };
      if (i === 600) { m.pose = null; m.glance = null; }
      const from = [m.P[HAND].clone(), m.P[HAND + SIDE].clone()];
      tick();
      if (pose === "chin" && i >= 45 && i < 600) {
        const d = m.P[HAND + SIDE].clone().sub(m.P[HEAD]).applyQuaternion(m.G[HEAD].clone().invert());
        assert.ok(d.z > 0.145 && d.y < -0.14, who + " knuckles clear of the cheek");
        const support = m.P[LOW + SIDE].y - m.P[HAND].y;
        assert.ok(support > 0.06 && support < 0.11, who + " hand under elbow");
      }
      if ((pose === "hold" || pose === "clasp") && i >= 45 && i < 600) {
        const d = m.P[HAND + SIDE].clone().sub(m.P[HAND]).applyQuaternion(m.G[PEL].clone().invert());
        const depth = pose === "hold" ? -d.z : d.z;
        assert.ok(depth > 0.04 && depth < 0.055 && Math.abs(d.x) < 0.13, who + " hands in " + pose);
      }
      if (pose === "cross" && i >= 45 && i < 600) {
        const height = (h: number) => {
          const a = m.P[h], b = m.P[h - 1];
          return a.y + (b.y - a.y) * (m.P[PEL].x - a.x) / (b.x - a.x);
        };
        assert.ok(height(HAND) - height(HAND + SIDE) > 0.06, "space for both forearms");
      }
      for (const s of [0, 1]) {
        const h = HAND + s * SIDE, wrist = m.P[h];
        step = Math.max(step, from[s].distanceTo(wrist));
        if (i < 45 || i >= 600) continue;
        const hand = m.palms[s].f.clone().applyQuaternion(m.G[h]), palm = m.palms[s].n.clone().applyQuaternion(m.G[h]);
        bend = Math.max(bend, hand.angleTo(wrist.clone().sub(m.P[LOW + s * SIDE])) * 180 / Math.PI);
        if (pose === "watch" && who === "man" && s === 0 && i < 145) {
          const dial = m.palms[0].n.clone().negate().applyQuaternion(m.G[LOW]);
          const eyes = m.P[HEAD].clone().sub(wrist).add(new THREE.Vector3(0, 0.05, 0.056));
          assert.ok(dial.angleTo(eyes) < Math.PI / 3, "the wearer should see the dial");
        }
        if ((pose === "shade" || pose === "rest") && s === 1) {
          const q = m.L[h], axis = m.rest[h].clone().normalize();
          const roll = 2 * Math.atan2(Math.abs(q.x * axis.x + q.y * axis.y + q.z * axis.z), Math.abs(q.w));
          assert.ok(roll < 1, who + " twisting the wrist in " + pose);
        }
        if (pose === "phone" && s === 1) {
          // The screen faces out from this palm. A video call looks over the left shoulder.
          const view = m.P[HEAD].clone().add(new THREE.Vector3(0.23, 0.155, -0.02)).sub(wrist).addScaledVector(hand, -0.12);
          for (let f = 1; f < 4; f++) {
            const tip = m.P[BODY + 15 + f * 3 + 2].clone().sub(wrist);
            assert.ok(tip.dot(palm) < 0.03, who + " finger through phone");
          }
          assert.ok(palm.angleTo(view) < Math.PI / 6, who + " phone screen");
        }
        if (pose === "back") forward = Math.max(forward, palm.applyQuaternion(m.G[PEL].clone().invert()).z);
      }
    }
    console.log(who, pose, "largest wrist bend", bend.toFixed(1), "degrees, largest step", (1000 * step).toFixed(1), "mm");
    // The hand in the shorts stays tucked as the hip rolls away (up to 39 degrees).
    assert.ok(step < 0.08 && bend < (pose === "pocket" ? 40 : 35), who + " " + pose);
    if (pose === "back") assert.ok(forward < -0.95, who + ": both palms must face away from the back");
  }
}

// Let them stand freely for a minute. Their weight moves and their chest rises, with both feet planted.
for (const who of ["man", "woman"]) {
  const m = await mover(who), root = new THREE.Object3D();
  m.busy = true;
  for (let i = 0; i < 90; i++) m.update(1 / 60, root, 0, 0);
  const feet = [m.P[BALL].clone(), m.P[BALL + SIDE].clone()];
  let shifts = 0, side = Math.sign(m.P[PEL].x), low = Infinity, high = -Infinity;
  for (let i = 90; i < 3600; i++) {
    m.update(1 / 60, root, 0, 0);
    for (const s of [0, 1]) assert.ok(feet[s].distanceTo(m.P[BALL + s * SIDE]) < 0.001, who + " sliding while standing");
    const x = m.P[PEL].x;
    if (Math.abs(x) > 0.02 && Math.sign(x) !== side) { shifts++; side = Math.sign(x); }
    low = Math.min(low, m.P[S3].y); high = Math.max(high, m.P[S3].y);
  }
  console.log(who, shifts, "weight shifts, chest travel", ((high - low) * 1000).toFixed(1), "mm");
  assert.ok(shifts >= 3 && high - low > 0.002, who + " standing rigid");
}

// Long waits, with and without a counter, in a talk, and on being put in one place after another.
for (const who of ["man", "woman"]) {
  const m = await mover(who), root = new THREE.Object3D();
  let last: Pose | null = null, since = m.time, count = 0, shortest = 99, longest = 0;
  for (const where of ["street", "desk", "talk", "place"]) {
    m.desk = where === "desk" ? new THREE.Vector3(-0.2, 1.05, 0.36) : null; m.chat = where === "talk";
    for (let i = 0; i < 1200; i++) {
      if (where === "place" && i % 120 === 0) root.position.z += 5;
      const before = m["act"];
      m.update(0.1, root, 0, 0);
      const a = m["act"];
      assert.ok(m.time - since <= 25.001, who + " stopped changing pose");
      if (!a || a === before) continue;
      assert.notEqual(a.p, last, who + " repeated " + last);
      shortest = Math.min(shortest, m.time - since); longest = Math.max(longest, m.time - since);
      assert.ok(shortest >= 7.999, who + " changed too soon");
      last = a.p; since = m.time; count++;
    }
  }
  console.log(who, count, "gestures, seconds between starts", shortest.toFixed(1), "to", longest.toFixed(1));
  for (const speed of [0, 0.04]) {
    const n = await mover(who);
    n.update(0.1, root, 0, 0); n["waited"] = n["idle"]; n.toTurn = speed ? 0 : 1.5;
    n.update(1 / 60, root, speed, 0);
    assert.equal(n["act"], null, "starting to turn or move");
  }
}

// A counter disappears as soon as the player steps away. A call may come in at any time.
for (const who of ["man", "woman"]) {
  const m = await mover(who), root = new THREE.Object3D(), tick = (v = 0) => m.update(1 / 60, root, v, 0);
  for (const pose of ["rest", "shade", "phone"] as const) {
    m.pose = null;
    for (let i = 0; i < 60; i++) tick();
    m.desk = new THREE.Vector3(-0.2, 1.05, 0.42);
    m["startIdle"](pose, 7);
    for (let i = 0; i < 60; i++) tick();
    const wrist = m.P[HAND + SIDE].clone();
    m.desk = null;
    if (pose !== "rest") m.pose = "call";
    for (let i = 0; i < 40; i++) {
      tick(pose === "rest" ? 0.04 : 0);
      assert.ok(wrist.distanceTo(m.P[HAND + SIDE]) < (i ? 0.08 : 0.01), who + " interrupted " + pose);
      wrist.copy(m.P[HAND + SIDE]);
      if (pose === "phone") assert.ok(m.holding >= 0.5, "the phone should stay in the hand");
    }
    assert.equal(m["act"], null);
  }
}
