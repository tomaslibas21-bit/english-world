// The learner in and on the water: wading, swimming and diving (the strokes themselves: hero-swim-move.ts), and
// at the helm of a small boat with one hand on the tiller. The poses are worked out in their own room (x: their left, y: up,
// z: ahead; for a swimmer y 0 is the water's surface) as places for hips, hands and feet; the turns of the bones follow
// (cars/puppet.ts), and one pose goes over into the next.
import * as THREE from "three";
import type { Hero } from "../hero";
import { SEASON } from "../hero-season";
import { fingersOf } from "../cars/fingers";
import { BALL, CALF, CLA, FOOT, HAND, HEAD, LOW, NECK, Puppet, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, clamp, drift, frame, near, ss, turn, type V } from "../cars/puppet";
import { Strokes, blank, wiping, type N3, type Pose } from "../hero-swim-move";
import { LOOSE, OPEN, REST } from "../cars/seat";

export interface Helm { /** the boat: its middle at the waterline, z to the bow */ frame: THREE.Object3D; /** the seat, floor, grip and its direction in the boat's room */ seat: V; floor: number; grip: V; along: V; steer: number; /** how hard it goes to the left, speeds up, and how fast it goes up or down (m/s², m/s² and m/s) */ side: number; ahead: number; bump: number; speed: number }
export interface Swim { /** how fast (m/s), how fast they turn (rad/s) */ v: number; turn: number; /** the surface's height there */ water: number; /** 0 to 1: how far down in a dive, and how fast they go down (m/s) */ dive: number; sink: number; /** how deep their body is under the surface when diving (m) */ deep: number; /** how much water there is (m) */ bed?: number }
export interface Seafarer { readonly hero: Hero; readonly puppet: Puppet; /** a full stroke has just begun its pull: which hand (0 left, 1 right, 2 both), else -1 */ stroke: number; /** where hands and feet are in the world */ hands: [V, V]; feet: [V, V]; chest: V; mouth: V; /** in the water (or on the way there: `k` 0 to 1 how much) */ swim(dt: number, k: number, s: Swim, cam: THREE.PerspectiveCamera, h: number): void; /** on foot in shallow water, `depth` m of it over their feet */ wade(depth: number): void; /** at the tiller; `u`: 0 standing where the game has them, 1 sitting */ helm(dt: number, u: number, H: Helm, cam: THREE.PerspectiveCamera, h: number): void; leave(): void; /** the puppet's pose goes to the figure (pool/, which poses it by itself) */ send(): void }

export function makeSeafarer(hero: Hero): Seafarer {
  const move = hero.move, J = move.J.map((j) => [j.x, j.y, j.z]), p = new Puppet(J.slice(0, 22), (move.parents as number[]).slice(0, 22)), skin = hero.root.getObjectByName("hero-skin") as THREE.SkinnedMesh, F = [0, 1].map((s) => fingersOf(skin, J, HAND + s * SIDE)); p.hands = F.map((f) => f.paw);
  const K = hero.height / 1.75, now = blank(), flow = new Strokes(hero.who, K), v1 = V3(), v2 = V3(), v3 = V3(), v4 = V3(), q1 = Q4(), q2 = Q4(), q3 = Q4(), m4 = new THREE.Matrix4(), one = V3(1, 1, 1), wind = V3();
  let mode: "" | "swim" | "helm" = "", amount = 0, S: Swim | null = null, H: Helm | null = null, time = hero.who === "man" ? 1 : 4, lean = 0, roll = 0, push = 0, give = 0, settle = 0, look = 0, shallow = 0, grip: number[][] | undefined;
  const torso = (P: Pose, rollK: number, look: number, hull?: THREE.Euler) => {
    turn(P.body[0], P.body[1], P.body[2], q1); q1.multiply(q2.setFromAxisAngle(v1.set(0, 1, 0), -rollK)); p.sit(v1.set(...P.hip), q1); const [bx, by, bz] = P.bend; for (const i of [S1, S2, S3]) turn(bx / 3, by / 3, bz / 3, p.L[i]); p.L[NECK].identity(); p.L[HEAD].identity(); p.fk(0, 5);
    // the head looks where they go, as far as a neck lets it
    turn(P.head[0], P.head[1] + look, 0, q2); if (P.head[2]) q2.premultiply(q3.setFromAxisAngle(v1.set(0, 0, 1), P.head[2]));
    // Invert most of the hull's pitch and roll (YXZ), leaving the heading alone.
    if (hull) q2.premultiply(turn(-0.88 * hull.x, 0, -0.88 * hull.z, q3, "ZXY"));
    q3.copy(p.G[S3]).invert().multiply(q2); const ang = 2 * Math.acos(Math.min(1, Math.abs(q3.w))), most = 1.25; if (ang > most) q3.slerp(Q0, 1 - most / ang); p.L[NECK].identity().slerp(q3, 0.45); p.L[HEAD].copy(q2.copy(p.L[NECK]).invert().multiply(q3)); p.fk(0, p.n - 1);
  };
  const put = (P: Pose, rollK: number, look: number) => {
    torso(P, rollK, look);
    for (const s of [0, 1]) { const i = s * SIDE; p.limb(THIGH + i, v1.set(...P.foot[s]), v2.set(...P.knee[s])); q2.setFromAxisAngle(v3.set(1, 0, 0), P.toe[s]); p.L[FOOT + i].copy(q2); const H = p.hands[s], f = P.fing[s], n = P.palm[s]; let at = v1.set(...P.hand[s]), po = v2.set(...P.elbow[s]); if (H && f[0] * f[0] + f[1] * f[1] + f[2] * f[2] > 0.01) { v3.set(...f).normalize(); v4.set(...n); H.turn(v3, v4, q2); const w = P.wipe[0] * (hero.who === "man" && s === 0 ? 0 : 1); if (w > 0.001) { wiping(hero.who === "man", s, P.wipe[1], wa, wf, wn); v5.set(...wf).applyQuaternion(p.G[HEAD]).normalize(); v6.set(...wn).applyQuaternion(p.G[HEAD]); H.turn(v5, v6, q3); v7.set(...wa).applyQuaternion(p.G[HEAD]).add(p.P[HEAD]).addScaledVector(v5, -H.deep * 0.9); at.lerp(v7, w); q2.slerp(q3, w); po.lerp(v7.set(s ? -0.8 : 0.8, -0.7, 0.35), w); } p.limb(UP + i, at, po, q2); H.lay(REST, P.open[s] > 0.4 ? LOOSE : OPEN, 0.5); } else { p.limb(UP + i, at, po); p.L[HAND + i].identity(); H?.lay(REST, P.open[s] > 0.4 ? LOOSE : OPEN, 0.5); } } p.fk();
  };
  const Q0 = Q4(), v5 = V3(), v6 = V3(), v7 = V3(), wa: N3 = [0, 0, 0], wf: N3 = [0, 0, 0], wn: N3 = [0, 0, 0];
  const send = () => { for (let i = 0; i < p.n; i++) move.L[i].copy(p.L[i]); move.hip.copy(p.hip).sub(p.J[0]); F.forEach((f, s) => p.hands[s]!.turns.forEach((q, i) => q.forEach((t, k) => { f.bones[i][k].quaternion.copy(t); if (f.at) move.L[f.at[i][k]].copy(t); }))); };
  const over = (dt: number) => {
    time += dt; const stand = { L: move.L.slice(0, p.n).map((q) => q.clone()), hip: move.hip.clone().add(p.J[0]) };
    if (mode === "swim" && S) {
      flow.swim(dt, S, now); self.stroke = flow.stroke; lean = near(lean, clamp(S.turn * 0.22, -0.4, 0.4) * flow.go, dt, 4); now.body[2] -= lean; now.body[1] += lean * 0.4; put(now, flow.roll, lean * 1.6 * (1 - flow.fast));
      if (amount < 1) p.blend(stand.L, v4.copy(stand.hip), 1 - amount);
    } else if (mode === "helm" && H) {
      // A right turn (positive steer) takes the tiller to port, the eyes to starboard.
      const h = H, s = h.seat, man = hero.who === "man", sp = ss(1, 9, h.speed);
      // Flex at the hips as the seat rises. The spine follows more slowly.
      const hull = h.frame.rotation;
      give = near(give, clamp(h.bump * 0.06 - hull.x * 0.24, -0.045, 0.075), dt, 14);
      settle = near(settle, give, dt, 4);
      roll = near(roll, clamp(h.side * 0.008 - hull.z * 0.28, -0.09, 0.09), dt, 4);
      push = near(push, clamp(-h.ahead * 0.012, -0.05, 0.08), dt, 4);
      look = near(look, -h.steer * 0.22 + 0.035 * drift(time * 0.6, 2), dt, 4);
      // Sit across the bench, shoulders further round than the hips. Brace against the turn.
      const bare = hero.root.userData.bareLift ?? 0, high = s.y - h.floor > 0.31;
      // From the sitting surface of the clothes to the hip joints. The
      // higher thwart opens the knees a little, changing what rests on it.
      const pad = man ? (bare ? 0.071 : SEASON ? 0.079 : 0.093) : (bare || SEASON ? 0.088 : 0.085);
      const rise = man && !bare ? (SEASON ? 0.005 : 0.001) : 0.006;
      now.hip = [s.x + (man ? 0 : 0.035), s.y + pad + (high ? rise : 0), s.z + 0.015];
      now.body = [-0.08 + give, man ? 0.41 : 0.48, 0];
      // He has less room to lean to starboard before his sleeve meets the gunwale.
      const brace = clamp(roll - 0.17 * h.steer, -0.26, man ? 0.11 : 0.26);
      now.bend = [0.19 + 0.045 * sp + push - 0.9 * give + 0.28 * settle, man ? 0.48 : 0.44, brace];
      now.head = [0.02, 0.02, 0];
      for (const i of [0, SIDE]) { p.L[CLA + i].identity(); p.L[BALL + i].identity(); }
      torso(now, 0, look, hull);
      // Flat on the boards, left foot forward and turned out. Leave half
      // a millimetre between the flat soles and the planks.
      const deck = h.floor + (bare ? -bare : 0.0005);
      for (const i of [0, SIDE]) {
        const a = i ? -0.03 : man ? 0.68 : 0.58, foot = FOOT + i;
        v1.set(s.x + (i ? -0.06 : man ? 0.50 : 0.42), deck + p.J[foot].y, s.z + (i ? 0.49 : 0.53) * K);
        p.limb(THIGH + i, v1, v2.set(Math.sin(a), 1, Math.cos(a)), turn(0, a, 0, q1));
      }
      // Rest the other hand over the right knee.
      const right = p.hands[1]!, knee = p.P[CALF + SIDE];
      right.turn(v1.set(0.42 - 0.09 * h.steer, -0.16 - 0.07 * h.steer, 1), v2.set(0.08, -1, 0), q3);
      const cap = man ? (bare ? 0.069 : 0.095) : (!bare && SEASON ? 0.096 : 0.079);
      v1.copy(knee).add(v3.set(-0.02, cap * K + (high ? 0.007 : 0), -0.015)).addScaledVector(v4.copy(right.along).applyQuaternion(q3), -right.deep);
      p.limb(UP + SIDE, v1, v2.set(-0.74, -0.85, -0.58), q3, 0.9); right.lay(REST, OPEN, 0.28);

      // Incline the hand about the tiller, keeping the thumb towards the bow.
      const left = p.hands[0]!, d = h.along;
      if (!grip) {
        // The middle knuckles sit over the rubber. Allow for the pads of
        // the fingers as they close on the raised rings of the handle.
        gd.copy(left.thumb).addScaledVector(left.along, 0.16).normalize();
        ga.copy(left.along).multiplyScalar(left.deep * (man ? 0.82 : 0.75)).addScaledVector(left.palm, left.thick + (man ? 0.034 : 0.030));
        const thumb = ga.clone().addScaledVector(gd, 0.46 * left.deep).addScaledVector(left.along, -0.03).addScaledVector(left.palm, 0.009);
        grip = left.close(ga, gd, man ? 0.030 : 0.029, thumb); frame(hold, gd, left.palm).invert();
      }
      left.lay(grip);
      frame(q3, d, v1.set(0, -1, 0)).multiply(hold);
      // With the wrist straight the elbow lies on a circle about the bar. Intersect
      // that circle with the sphere of the upper arm, taking the lower elbow.
      const R = v1.subVectors(h.grip, p.P[UP]), arm = v2.copy(ga).addScaledVector(left.along, p.rest[HAND].length()).applyQuaternion(q3);
      const above = arm.dot(d), dot = (R.lengthSq() + arm.lengthSq() - p.rest[LOW].lengthSq()) / 2 - above * R.dot(d);
      arm.addScaledVector(d, -above);
      const x = R.dot(arm), y = R.dot(v3.crossVectors(d, arm));
      const angle = Math.atan2(y, x) + Math.acos(clamp(dot / Math.hypot(x, y), -1, 1));
      q3.premultiply(q2.setFromAxisAngle(d, clamp(angle, -0.32, 0.58)));
      // At the limit of palm roll, choose the elbow nearest the straight wrist.
      p.limb(UP, v1.copy(h.grip).sub(v3.copy(ga).applyQuaternion(q3)), v2.copy(left.along).applyQuaternion(q3).negate());
      // Swing the upper arm from its rest direction. Carry the turn of the palm
      // along the forearm, so the wrist cannot flip as the elbow opens.
      v1.copy(p.rest[LOW]).applyQuaternion(p.G[CLA]).normalize(); v2.subVectors(p.P[LOW], p.P[UP]).normalize();
      p.face(UP, q1.setFromUnitVectors(v1, v2).multiply(p.G[CLA]));
      v1.copy(p.rest[HAND]).applyQuaternion(q3).normalize(); v2.subVectors(p.P[HAND], p.P[LOW]).normalize();
      p.face(LOW, q1.setFromUnitVectors(v1, v2).multiply(q3)); p.face(HAND, q3);
      p.fk();
      if (amount < 1) { stand.L[0].premultiply(q1.setFromRotationMatrix(standM)); p.blend(stand.L, v4.copy(stand.hip).applyMatrix4(standM), 1 - amount); }
    }
    send(); if (mode === "helm" && H) { move.hip.y += (hero.root.userData.bareLift ?? 0) * amount; H.frame.updateWorldMatrix(true, false); m4.copy(H.frame.matrixWorld).decompose(hero.root.position, hero.root.quaternion, one); }
  };
  const hold = Q4(), gd = V3(), ga = V3(), standM = new THREE.Matrix4(), out = (dt: number, x: number, y: number, z: number) => { wind.x = near(wind.x, x, dt, 3); wind.y = near(wind.y, y, dt, 3); wind.z = near(wind.z, z, dt, 3); hero.wind = wind; };
  const wide = (on: boolean) => { for (const o of hero.root.children) { const q = (o as THREE.SkinnedMesh).boundingSphere; if ((o as THREE.SkinnedMesh).isSkinnedMesh && q) q.radius = on ? 4 : 1.6; } };
  const places = () => { hero.root.updateMatrixWorld(true); for (const s of [0, 1] as const) { self.hands[s].copy(p.P[HAND + s * SIDE]).applyMatrix4(hero.root.matrixWorld); self.feet[s].copy(p.P[FOOT + s * SIDE]).applyMatrix4(hero.root.matrixWorld); } self.chest.copy(p.P[S3]).applyMatrix4(hero.root.matrixWorld); self.mouth.copy(hero.head).addScaledVector(v1.set(0, 0, 0.1).applyQuaternion(hero.root.quaternion), 1); };
  const self: Seafarer = {
    hero, puppet: p, send, stroke: -1, hands: [V3(), V3()], feet: [V3(), V3()], chest: V3(), mouth: V3(),
    swim(dt, k, s, cam, h) { if (mode !== "swim") { wide(true); flow.begin(); } mode = "swim"; amount = k; S = s; hero.over = over; hero.air = null; out(dt, 0, 0, 0); hero.update(dt, k < 1 ? s.v * (1 - k) : 0, 0, cam, h); places(); },
    wade(depth) { if (mode) self.leave(); shallow = ss(0.25, 0.75, depth); if (shallow < 0.01) { hero.over = null; return; } hero.over = (dt, m) => { time += dt; /* (leaning into it, the body turning with each step) */ { const w = Math.sin(m.phase * 2 * Math.PI) * m.go; m.L[S1].premultiply(q1.setFromEuler(new THREE.Euler(0.09 * shallow * m.go, 0.10 * shallow * w, 0))); m.L[S3].premultiply(q1.setFromEuler(new THREE.Euler(0.03 * shallow, -0.05 * shallow * w, 0))); } /* (the arms are held out over the water, the more the deeper) */ for (const s of [0, 1]) { const g = s ? -1 : 1, i = s * SIDE, w = 0.06 * Math.sin(m.phase * 2 * Math.PI + s * Math.PI); q1.setFromEuler(new THREE.Euler(-0.32 * shallow + w, 0, g * 0.42 * shallow)); m.L[UP + i].premultiply(q1); q2.setFromEuler(new THREE.Euler(-0.55 * shallow, 0, 0)); m.L[UP + 1 + i].multiply(q2); } }; },
    helm(dt, u, h, cam, ht) { if (mode !== "helm") { wide(true); mode = "helm"; roll = push = give = settle = look = 0; } H = h; amount = ss(0, 1, u); hero.over = over; hero.air = null; if (u < 1) { h.frame.updateWorldMatrix(true, false); standM.copy(h.frame.matrixWorld).invert().multiply(hero.root.matrixWorld); } out(dt, -h.side * 0.2, 0, -h.speed * 0.75); hero.update(dt, 0, 0, cam, ht); places(); },
    leave() { wide(false); mode = ""; S = null; H = null; hero.over = null; hero.wind = null; hero.root.rotation.set(0, new THREE.Euler().setFromQuaternion(hero.root.quaternion, "YXZ").y, 0); F.forEach((f) => f.bones.forEach((q) => q.forEach((t) => t.quaternion.identity()))); },
  }; return self;
}
