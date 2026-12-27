// What hands do while somebody stands behind a counter or sits at a table: how they lie there (both, one on the other, only one while the other arm hangs), how
// they go from one to the other, and the small gestures of whoever speaks: an open palm, a hand to the chest, one that counts, none of them twice in a row.
import * as THREE from "three";
import type { Grip, Hand } from "../hands";
import { ss } from "./face";

/** A hand led somewhere: the wrist's place (their own room: x their left, z ahead), the hand's turn, how its fingers lie; which way the elbow points. */
export interface Arm { to: THREE.Vector3; q: THREE.Quaternion; g: Grip; pole: THREE.Vector3 }
/** both apart; the right one on the left; only the left one there, or only the right one; none (both arms hang); on their thighs, whatever stands before them */
export type Rest = "both" | "fold" | "left" | "right" | "down" | "knees";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), LOOSE: Grip = [-14, -6, -18, -2, -16, -8, -18, -8, 4, 0, 4, 6], ELBOW = (s: number) => V(s * 0.36, -0.82, -0.42);
/** How a hand lies: its wrist (across, above the top, in from the edge; m, for a hand of size 1), the way it points, the way its palm looks, its fingers. Found once by tools/real/rests.ts (heel of the hand on the wood,
 *  each finger bent until its own skin touches, neighbours alike; for "fold" the right hand on the left one, nothing inside anything): everybody's hand has the same shape. Nobody's two hands lie alike. */
interface Lie { at: number[]; f: number[]; n: number[]; g: Grip }
const LIES: Record<Rest, [Lie | null, Lie | null]> = {
  both: [{ at: [0.150, 0.0168, 0.044], f: [-0.43, 0.21, 0.88], n: [-0.10, -0.99, 0.10], g: [-12, -4.8, -20, -2.8, -22, -12.4, -26, -12.4, -20, 0, 10, 6] }, { at: [-0.132, 0.0167, 0.058], f: [0.35, 0.23, 0.91], n: [0.30, -0.95, 0.04], g: [-10, 10.8, -22, 9.2, -30, 0, -38, -3.6, -8, 10, 0, 8] }],
  fold: [{ at: [0.092, 0.0171, 0.076], f: [-0.89, 0.15, 0.43], n: [0.01, -0.99, -0.12], g: [-18, -8.8, -26, -6.8, -30, -16.4, -38, -16.4, -28, 10, 10, 7.5] }, { at: [-0.063, 0.0418, 0.0995], f: [0.89, 0.14, 0.43], n: [0.13, -0.91, -0.39], g: [-8, -2.8, -12, -0.8, -16, -4.8, -24, -8.4, -12, 10, 0, 7] }],
  left: [{ at: [0.104, 0.0168, 0.058], f: [-0.58, 0.23, 0.78], n: [-0.09, -0.99, 0.09], g: [-12, -0.8, -20, 1.2, -22, -6.4, -24, -6.4, -20, 0, 10, 6] }, null],
  down: [null, null], knees: [null, null],
  right: [null, { at: [-0.096, 0.0170, 0.062], f: [0.53, 0.17, 0.83], n: [0.15, -0.99, 0.08], g: [-22, 7.2, -30, 5.6, -34, 0, -38, -3.6, -28, 10, 10, 8] }],
};
/** Hands on a top `y` high whose edge begins at `z`; null: that arm hangs. `k`: how large they are. */
export function laid(style: Rest, L: Hand, R: Hand, k: number, y: number, z: number): [Arm | null, Arm | null] {
  const on = (h: Hand, p: Lie | null): Arm | null => p && { to: V(p.at[0] * k, y + p.at[1] * k, z + p.at[2] * k), q: h.turn(V(...(p.f as [number, number, number])), V(...(p.n as [number, number, number])), Q()), g: p.g, pole: ELBOW(h.sd) }; return [on(L, LIES[style][0]), on(R, LIES[style][1])];
}
/** Where a hand is on its way from one rest to the next: over the table, not along it. */
export class Way {
  private a: Arm | null = null; private b: Arm | null = null; private t = 1; private T = 1; private high = 0; readonly now: Arm = { to: V(), q: Q(), g: LOOSE, pole: ELBOW(1) };
  /** on its way still */ get busy() { return this.t < this.T; } get goal() { return this.b; }
  go(b: Arm, T = 0.9, high = 0.028) { if (this.b) this.a = { to: this.now.to.clone(), q: this.now.q.clone(), g: this.now.g, pole: this.now.pole.clone() }; this.b = b; this.t = this.a ? 0 : T; this.T = T; this.high = high; }
  step(dt: number): Arm { const { a, b, now } = this; if (!b) return now; this.t = Math.min(this.T, this.t + dt); const x = this.T > 0 ? this.t / this.T : 1, u = x * x * x * (x * (6 * x - 15) + 10); if (!a || u >= 1) { now.to.copy(b.to); now.q.copy(b.q); now.g = b.g; now.pole.copy(b.pole); return now; } now.to.lerpVectors(a.to, b.to, u); now.to.y += this.high * Math.sin(Math.PI * u); now.q.slerpQuaternions(a.q, b.q, u); const lift = 0.35 * Math.sin(Math.PI * u); now.g = a.g.map((v, i) => { const w = v + (b.g[i] - v) * u; return i < 8 && i % 2 === 0 ? w + (6 - w) * lift : w; }) as unknown as Grip; now.pole.lerpVectors(a.pole, b.pole, u); return now; }
}

export type Sign = "offer" | "you" | "me" | "count" | "both" | "there" | "shrug";
/* (bends count from the hand's own shape, whose knuckles are bent by 27 to 43 degrees already, its middle joints by 37 to 54, its fingers 34 degrees apart, which the last number closes) */ const OPEN: Grip = [-14, -10, -18, -8, -16, -16, -16, -16, 4, -10, 0, 4.5], FLAT: Grip = [-16, -16, -22, -14, -20, -20, -22, -20, 6, 0, 2, 7.5], FINE: Grip = [16, 20, 14, 22, 21, 20, 18, 21, 26, 6, 14, 7];
/** Small signs of the hands while somebody speaks. */
export class Signs {
  /** how far each hand is on its way (0 to 1), left and right, and where it goes */ readonly share = [0, 0]; readonly arm: [Arm, Arm] = [{ to: V(), q: Q(), g: OPEN, pole: V() }, { to: V(), q: Q(), g: OPEN, pole: V() }];
  private kind: Sign | null = null; private last: Sign | null = null; private t = 0; private up = 0.4; private hold = 0.5; private back = 0.6; private sd: 1 | -1 = -1; private free = 0; private stroke = 9; private amp = 1; private fingers = [0, 0, 0, 0, 0];
  constructor(private r: () => number) {}
  /** A word counts now: a sign goes with it, if it is time for one. `may`: which hands are free (left, right). */
  word(kind: Sign | null, may: [boolean, boolean], lively: number) {
    this.stroke = 0; if (this.kind) { if (this.t > this.up + this.hold * 0.5 && this.t < this.up + this.hold) this.hold = Math.max(this.hold, this.t - this.up + 0.25); /* (one that is on its way back goes back: held again it would be up at once, from one picture to the next) */ return; } if (this.free > 0 || !(may[0] || may[1]) || this.r() > 0.35 + 0.65 * lively) return;
    let k = kind ?? (["offer", "count", "both", "offer", "you"] as Sign[])[Math.floor(this.r() * 5)]; if (k === this.last) k = k === "offer" ? "count" : "offer"; if ((k === "both" || k === "shrug") && !(may[0] && may[1])) k = "offer";
    this.kind = this.last = k; this.t = 0; this.sd = !may[1] ? 1 : !may[0] ? -1 : this.r() < 0.72 ? -1 : 1; this.up = 0.34 + this.r() * 0.10; this.hold = 0.30 + this.r() * 0.45; this.back = 0.55 + this.r() * 0.20; this.amp = 0.72 + 0.3 * lively; this.free = 1.5 + (1 - lively) * 2.2 + this.r() * 1.6;
  }
  /** `y`, `z`: the table's top and edge, or the height of the waist and how far the belly reaches; `chest`: where the breastbone is. */
  update(dt: number, L: Hand, R: Hand, k: number, y: number, z: number, chest: THREE.Vector3, speaks: boolean) {
    this.stroke += dt; if (!this.kind) { this.free -= dt; this.share[0] = this.share[1] = 0; return; } const t = (this.t += dt); if (!speaks && t < this.up + this.hold) this.hold = Math.max(0, t - this.up);
    const all = this.up + this.hold + this.back; if (t >= all) { this.kind = null; this.share[0] = this.share[1] = 0; return; } const x = Math.min(1, t / this.up), v = x * x * x * (x * (6 * x - 15) + 10), w = Math.min(1, Math.max(0, (t - this.up - this.hold) / this.back)), s = v * (1 - w * w * w * (w * (6 * w - 15) + 10)), two = this.kind === "both" || this.kind === "shrug";
    // (the fingers open one after the other)
    for (let i = 0; i < 5; i++) this.fingers[i] = ss(this.up * 0.35 + i * 0.055, this.up + i * 0.055, t); const hit = this.stroke < 0.30 ? Math.sin((Math.PI * this.stroke) / 0.30) : 0;
    for (const h of [0, 1]) { const sd = h ? -1 : 1, on = two || sd === this.sd; this.share[h] = on ? s : 0; if (!on) continue; const H = h ? R : L, A = this.arm[h], c = this.kind; let p: THREE.Vector3, f: THREE.Vector3, n: THREE.Vector3, g = OPEN, e = V(sd * 0.40, -0.88, -0.30);
      if (c === "me") { p = V(sd * 0.112 * k, chest.y - 0.028, chest.z + 0.052); f = V(-sd * 0.88, 0.42, 0.10); n = V(-sd * 0.06, -0.10, -1); g = FLAT; e = V(sd * 0.75, -0.65, 0.05); }
      else if (c === "count") { p = V(sd * 0.140 * k, y + 0.155 * k, z + 0.085); f = V(-sd * 0.36, 0.34, 0.87); n = V(-sd * 0.80, -0.50, 0.25); g = FINE; }
      else if (c === "you") { p = V(sd * 0.150 * k, y + 0.120 * k, z + 0.150); f = V(-sd * 0.06, 0.12, 0.99); n = V(-sd * 0.34, 0.92, 0.02); }
      else if (c === "there") { p = V(sd * 0.275 * k, y + 0.150 * k, z + 0.040); f = V(sd * 0.52, 0.22, 0.82); n = V(-sd * 0.36, 0.86, 0.04); }
      else if (c === "shrug") { p = V(sd * 0.215 * k, y + 0.105 * k, z + 0.075); f = V(sd * 0.30, 0.12, 0.95); n = V(-sd * 0.16, 0.97, 0.02); }
      else { p = V(sd * (two ? 0.175 : 0.190) * k, y + (two ? 0.110 : 0.145) * k, z + 0.080); f = V(sd * 0.10, 0.18, 0.97); n = V(-sd * 0.56, 0.78, -0.02); }
      p.y -= hit * (c === "count" ? 0.022 : 0.012) * this.amp; p.z += hit * 0.010; A.to.copy(p); H.turn(f, n, A.q); A.g = g.map((v2, i) => { const q = i < 8 ? this.fingers[1 + (i >> 1)] : i < 11 ? this.fingers[0] : this.fingers[2]; return FLAT[i] + (v2 - FLAT[i]) * q; }) as unknown as Grip; A.pole.copy(e); }
  }
}
