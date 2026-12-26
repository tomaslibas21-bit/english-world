// Don Polo at work. Metres from his feet, +x to his left. Everything here is a function of the line
// and its playback position, including the fruit in the air and the lid once it leaves the blade.
import { HEAD, NECK, Q4, S1, S2, S3, SIDE, UP, V3, clamp, dress, mix, puppetOf, ss, turn, type Q, type V } from "../cars/puppet";
import type { One } from "../folk";
import type { Life } from "../folk/doing";
import type { TownView } from "../cinematic";

export type Cue = NonNullable<ReturnType<TownView["cocos"]>>;
type Grip = ReturnType<Life["bar"]>;
export const BOARD = 1.10, X = 0.058, Z = 0.34, CUT = 0.054, EDGE = 0.024;
const Y = V3(0, 1, 0), SIDEWAYS = V3(1, 0, 0);
const place = (h: Grip, at: V, q: Q) => ({ w: h.w.clone().applyQuaternion(q).add(at), q: q.clone().multiply(h.q), D: h.D });
const between = (a: Grip, b: Grip, k: number): Grip => k <= 0 ? a : k >= 1 ? b : {
  w: a.w.clone().lerp(b.w, k), q: a.q.clone().slerp(b.q, k),
  D: a.D.map((v, i) => v.map((d, j) => mix(d, b.D[i][j] ?? 0, k))),
};

export class Polo {
  readonly p;
  readonly fruit = V3(); readonly spin = Q4();
  readonly knife = V3(); readonly turn = Q4();
  readonly straw = V3(); readonly tilt = Q4();
  readonly lid = V3(); readonly roll = Q4();
  readonly scale: number;
  private readonly handle: Grip; private readonly hold: Grip; private readonly pipe: Grip; private readonly rest: Grip;
  open = false; since = -1; hit = 0;
  constructor(readonly one: One, large: boolean) {
    const l = one.live()!, k = this.scale = large ? 1.14 : 1;
    this.p = puppetOf(one.f, one.K.parents);
    // Fit the fingers just once, using the same measurements as when he holds a glass.
    this.handle = l.bar(1, V3(), SIDEWAYS, V3(0, -1, 0.35), 0.016, 0.94, 0.49);
    this.hold = l.bar(0, V3(0, -0.006, 0), Y, V3(-1, 0, -0.28), 0.082 * k, 0.94, 0.06);
    // A round husk falls away above the palm. Bring the thumb in to meet the shoulder.
    this.hold.D[0][0] = large ? 4 : 9;
    this.pipe = l.bar(0, V3(0, 0.115, 0), Y, V3(-1, 0, -0.25), 0.005);
    this.rest = l.air(0, V3(0.300, 1.208, 0.215), V3(-0.19, 0.14, 1), V3(-1, -0.42, 0));
  }
  pose({ phase, elapsed: t, speechDuration: d, straw }: Cue) {
    const p = this.p, k = this.scale, base = BOARD + k * 0.084, cut = base + k * CUT;
    const after = phase === "named" || phase === "straw_show", offer = phase === "named" ? ss(0.30, Math.min(1.6, d), t) : 0;
    this.fruit.set(X, base, Z); this.spin.identity();
    let air = 0, angle = 0.98, take = 0, cup = 0, pitch = 0.42, yaw = 0.11, lean = 0.08, away = after ? 1 : 0;
    this.knife.set(-0.33, 1.26, Z);
    this.hit = 0; this.since = -1; this.open = after;
    if (phase === "machete") {
      const lift = Math.sin(Math.PI * ss(0.06, Math.min(d, 1.65), t));
      this.knife.y += 0.115 * lift; angle += 0.13 * lift; yaw = -0.26 * lift; pitch = 0.10;
    }
    if (phase === "show") {
      // A little dip, a push from below, free flight, then the hand gives with the catch.
      const u = t * Math.max(1, 1.82 / d), up = ss(0.15, 0.52, u) * ss(1.50, 1.09, u);
      const f = clamp((u - 0.52) / 0.57, 0, 1); air = 4 * f * (1 - f);
      take = ss(0, 0.15, u) * ss(1.78, 1.50, u);
      cup = ss(0.20, 0.49, u) * ss(1.46, 1.12, u);
      this.fruit.x += 0.115 * up; this.fruit.y += 0.18 * up + 0.398 * air;
      this.spin.copy(turn(0.20 * air, Math.PI * 2 * f, -0.14 * air));
      pitch -= 0.58 * air; yaw += 0.15 * up;
    }
    if (phase === "chops") {
      // Same three accents as CocosShow.pose. Lift clear between them, even on a short reading.
      const width = Math.min(0.18, 0.13 * d);
      for (const fraction of [0.13, 0.40, 0.86]) {
        const since = t - d * fraction;
        if (since >= 0) { this.since = since; this.hit++; }
        const down = ss(width, 0, Math.abs(since));
        this.knife.lerp(V3(-0.246, cut + EDGE, Z), ss(0.35, 1, down));
        // Draw the wrist out a little on the way down so the point clears his chin in the picture.
        this.knife.x -= 0.040 * Math.sin(Math.PI * down);
        angle *= 1 - down; lean += 0.09 * down;
      }
      this.open = this.hit === 3;
      away = ss(0.86 * d + width, 0.86 * d + width + 0.48, t);
    }
    // Rest the cutting edge on the far end of the board. The blade always runs across the counter.
    this.knife.lerp(V3(-0.35, BOARD + EDGE, 0.226), away);
    this.turn.copy(turn(0, 0, angle * (1 - away)));
    if (this.open) {
      const f = after ? 1 : clamp(this.since / 0.40, 0, 1);
      this.lid.set(X + 0.232 * f, mix(cut, BOARD + 0.035 * k, f) + 0.72 * f * (1 - f), Z + 0.04 * f);
      this.roll.copy(turn(0, 0, -Math.PI * f));
    } else {
      this.lid.set(0, CUT * k, 0).applyQuaternion(this.spin).add(this.fruit); this.roll.copy(this.spin);
    }
    if (phase === "named") {
      take = ss(0, 0.29, t); this.fruit.x += 0.04 * offer; this.fruit.y += 0.158 * offer;
      this.fruit.z += 0.16 * offer; pitch -= 0.42 * offer; lean += 0.08 * offer;
    }
    // The straw starts upright in the holder beside the block. First lift it out, then lower it into the opening.
    const u = phase === "straw_show" ? t / Math.min(d, 1.8) : phase === "named" ? 1 : 0;
    const over = ss(0.31, 0.55, u), lift = ss(0.14, 0.31, u) * ss(0.77, 0.55, u);
    this.straw.set(0.397, BOARD + 0.012, 0.339).lerp(this.fruit.clone().addScaledVector(Y, 0.013), over);
    this.straw.y += 0.157 * lift; this.tilt.copy(turn(0, 0, -0.12 * over));
    const grip = this.fruit.clone();
    grip.y -= 0.36 * air + 0.005 * cup;
    let left = place(this.hold, grip, turn(0, 0, -1.05 * cup));
    left = between(this.rest, left, take);
    if (straw && phase === "straw_show") {
      const pick = ss(0, 0.14, u), leave = ss(0.78, 1, u);
      left = between(this.rest, place(this.pipe, this.straw, this.tilt), pick * (1 - leave));
      if (leave > 0 && leave < 1) left.w.y += 0.060 * Math.sin(Math.PI * leave);
    }
    if (phase === "named" && take > 0 && take < 1) left.w.y += 0.030 * Math.sin(Math.PI * take);
    // Keep his feet planted and his eyes on the work until he offers it.
    p.hip.copy(p.J[0]); for (const q of p.L) q.identity();
    for (const b of [S1, S2, S3]) p.L[b].copy(turn(lean / 3, 0, 0));
    for (const b of [NECK, HEAD]) p.L[b].copy(turn((pitch - lean) / 2, yaw / 2, 0));
    p.fk();
    this.arm(0, left); this.arm(1, place(this.handle, this.knife, this.turn));
    dress(p, this.one.bones);
  }
  private arm(s: number, h: Grip) {
    const p = this.p, hand = p.hands[s]!;
    h.D.forEach((v, i) => hand.set(i, v, i && v[2] ? v[2] / (i - 2.3) : 0));
    p.limb(UP + SIDE * s, h.w, V3(s ? -0.72 : 0.72, -1, -0.4), h.q);
  }
}
