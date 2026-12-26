// How birds stand, walk, peck, look about, beat their wings, glide and land: worked out from their bones (tools/real/life_birds.py).
import * as THREE from "three";
import type { Beast } from "./zoo";
import { mix, ss } from "./legs";

export interface Fly { t: number; /** 0: on its feet, wings folded; 1: in the air */ fly: number; /** where the wings are in their beat (radians), how far they beat (0: they glide) */ beat: number; amp: number; /** climbing (up is more than 0) and leaning into a bend, radians */ pitch: number; roll: number; /** walking: m/s, and the way so far */ v: number; way: number; peck: number; yaw: number; nod: number; /** legs reach for the ground, wings brake */ land: number; /** feathers puffed up, head drawn in: resting */ rest: number; /** one wing stretched */ preen: number; /** wings half open, drying (pelicans) */ open: number }
export const calm = (): Fly => ({ t: Math.random() * 50, fly: 0, beat: 0, amp: 1, pitch: 0, roll: 0, v: 0, way: 0, peck: 0, yaw: 0, nod: 0, land: 0, rest: 0, preen: 0, open: 0 });
/** `step`: how long a step is (m), `bob`: how far the head goes back and forth with each step, `glide`: how high the wings are held gliding (radians), `tuck`: the neck drawn in while flying */
export interface Wing { step: number; bob: number; glide: number; tuck?: [number, number, number]; /** walks by hopping */ hop?: boolean; /** how much lower it stands than it was made (m): its legs are bent */ low: number }
const E = new THREE.Euler(), foot = new THREE.Vector3(), pole = new THREE.Vector3(0, 0, -1), q = new THREE.Quaternion();
export function wingPose(b: Beast, p: Fly, s: Wing) {
  b.rest(); const J = b.K.J, at = b.K.at, T = p.t, fly = p.fly, on = 1 - fly, open = Math.max(fly, p.open), go = ss(0.02, 0.12, p.v) * on, ph = p.way / b.size / (s.step * 2), y0 = J[at.root * 3 + 1];
  // the body: level in the air, up at the front when it brakes; on the ground it bows down to peck
  const pk = p.peck, bow = pk * 0.95; b.tilt.setFromEuler(E.set((on * bow - fly * p.pitch - p.land * 0.55 * fly + p.preen * 0.1), 0, p.roll * fly, "YXZ")); const flap = Math.sin(p.beat), lift = -flap * p.amp * 0.045 * fly * (y0 / 0.15); b.hip.set(0, lift - s.low * on - pk * on * y0 * 0.10 - p.rest * on * y0 * 0.06, 0); const breathe = Math.sin(T * 5) * 0.004;
  // the neck: the head stays where it is while the body walks on under it, then darts ahead
  const u = ((ph * 2) % 1 + 1) % 1, dart = (u < 0.55 ? mix(1, -1, u / 0.55) : mix(-1, 1, ss(0.55, 0.85, u))) * s.bob * go, tk = s.tuck ?? [0.5, 0.15, -0.55], n = (k: string, x: number, y = 0, z = 0) => b.turn(k, x, y, z);
  n("neck1", fly * tk[0] + pk * 0.75 * on + dart * 1.5 + p.rest * on * -0.25 + breathe - p.preen * 0.2, p.yaw * 0.25 + p.preen * 1.0); n("neck2", fly * tk[1] + pk * 0.35 * on - dart * 0.9 + p.rest * on * 0.35, p.yaw * 0.30 + p.preen * 1.0); n("head", fly * tk[2] - pk * 0.35 * on - dart * 0.6 - p.nod + p.preen * 0.7, p.yaw * 0.45 + p.preen * 0.5, 0); n("jaw", Math.max(0, Math.sin(p.peck * 9)) * 0.12 * pk);
  n("tail", fly * 0.05 - p.land * 0.5 * fly + on * (Math.sin(T * 0.7) > 0.96 ? Math.sin(T * 22) * 0.06 : 0) + go * Math.sin(ph * 12.566) * 0.03, 0, p.roll * -0.3 * fly);
  // the wings: folded ones on the ground, spread ones in the air; the hand comes a little after the arm, and folds in on the way up
  const w = open > 0.02 ? Math.max(0.05, open) : 0, vis = w ? mix(0.55, 1, ss(0.05, 0.6, w)) : 0.0001; for (const [e, sd] of [["L", 1], ["R", -1]] as const) {
    const i = at["wing1" + e], f = at["fold" + e]; b.S[f] = w > 0.12 ? 0.0001 : 1; for (const k of [i, at["wing2" + e], at["wing3" + e]]) b.S[k] = vis; if (!w) continue; const A = p.amp * fly, up = flap * 0.95 * A + s.glide * (1 - A * 0.4) + p.land * 0.35, late = Math.sin(p.beat - 0.75) * A, rise = Math.max(0, Math.cos(p.beat)) * A, shut = (1 - w) * 1.1;
    b.turn("wing1" + e, late * -0.10 - p.land * 0.35, sd * (shut * 0.9 + rise * 0.22), sd * (up + p.open * 0.15)); b.turn("wing2" + e, 0, sd * -(shut * 1.5 + rise * 0.55), sd * (late * 0.35 - s.glide * 0.9 - A * 0.10)); b.turn("wing3" + e, late * -0.12, sd * (shut * 1.8 + rise * 0.75), sd * (late * 0.42 - s.glide * 0.3)); }
  b.solve();
  // the legs: put down one after the other; in the air drawn up behind, reaching out before it lands
  for (const [e, sd, off] of [["L", 1, 0], ["R", -1, 0.5]] as const) {
    const a = at["leg" + e], c = at["shank" + e], t = at["toe" + e], k = s.hop ? ph : ph + off, v = ((k % 1) + 1) % 1, down = v < 0.6, r = s.step * 0.6, z = (down ? mix(r, -r, v / 0.6) : mix(-r, r, ss(0.6, 1, v))) * go, h = (down ? 0 : Math.sin(((v - 0.6) / 0.4) * Math.PI) * s.step * 0.4) * go;
    foot.set(J[t * 3] * (1 - go * 0.35), J[t * 3 + 1] + h, J[t * 3 + 2] + z); if (fly > 0) { const P = b.P[at.root], tuck = 1 - p.land; E.set(0, 0, 0); q.copy(b.tilt); const F = air.set(J[t * 3], J[a * 3 + 1] - y0 - mix(0.75, 0.20, tuck) * (J[a * 3 + 1] - J[t * 3 + 1]), J[a * 3 + 2] + mix(0.25, -0.75, tuck) * (J[a * 3 + 1])).applyQuaternion(q); F.x += P.x; F.y += P.y; F.z += P.z - J[at.root * 3 + 2]; foot.lerp(F, fly); }
    b.reach(a, c, t, foot, pole, pole); q.setFromEuler(E.set(down ? 0 : go * 0.7 * Math.sin(((v - 0.6) / 0.4) * Math.PI) + fly * (1 - p.land) * 1.3 - fly * p.land * 0.4, 0, 0)); if (fly > 0 || !down) b.whole(t, q); else b.whole(t, q.identity()); void sd; }
  b.done();
}
const air = new THREE.Vector3();
